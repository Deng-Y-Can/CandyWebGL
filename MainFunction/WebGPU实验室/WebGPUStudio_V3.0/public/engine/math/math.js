// 右手坐标系，Y-up；列主序矩阵，列向量；WebGPU NDC z ∈ [0,1]。
export const EPS = 1e-8, DEG = Math.PI / 180;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const V3 = {
    add: (a, b) => a.map((x, i) => x + b[i]), sub: (a, b) => a.map((x, i) => x - b[i]), scale: (a, s) => a.map(x => x * s),
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: a => Math.hypot(...a), norm: a => {
        let l = Math.hypot(...a);
        return l > EPS ? a.map(x => x / l) : [0, 0, 0];
    },
};
export const Q = {
    identity: () => [0, 0, 0, 1], norm: q => {
        let l = Math.hypot(...q);
        return l > EPS ? q.map(x => x / l) : [0, 0, 0, 1];
    },
    mul: (a, b) => Q.norm([a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]),
    axis: (a, t) => {
        let n = V3.norm(a), s = Math.sin(t / 2);
        return [n[0] * s, n[1] * s, n[2] * s, Math.cos(t / 2)];
    },
    // Euler XYZ displayed in degrees; R = Rz * Ry * Rx.
    fromEuler: e => Q.mul(Q.axis([0, 0, 1], e[2] * DEG), Q.mul(Q.axis([0, 1, 0], e[1] * DEG), Q.axis([1, 0, 0], e[0] * DEG))),
    toEuler: q => {
        const [x, y, z, w] = q;
        return [Math.atan2(2 * (w * x + y * z), 1 - 2 * (x * x + y * y)), Math.asin(clamp(2 * (w * y - z * x), -1, 1)), Math.atan2(2 * (w * z + x * y), 1 - 2 * (y * y + z * z))].map(v => v / DEG);
    }
};
export const M4 = {
    identity: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
    mul: (a, b) => {
        const o = new Float32Array(16);
        for (let c = 0; c < 4; c++)
            for (let r = 0; r < 4; r++)
                for (let k = 0; k < 4; k++)
                    o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
        return o;
    },
    trs: (p, q, s) => {
        const [x, y, z, w] = Q.norm(q), [a, b, c] = s;
        return new Float32Array([
            (1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0,
            2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0,
            2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, ...p, 1
        ]);
    },
    lookAt: (eye, target, up = [0, 1, 0]) => {
        const z = V3.norm(V3.sub(eye, target));
        let x = V3.norm(V3.cross(up, z));
        if (V3.len(x) < EPS)
            x = V3.norm(V3.cross([0, 0, 1], z));
        const y = V3.cross(z, x);
        return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V3.dot(x, eye), -V3.dot(y, eye), -V3.dot(z, eye), 1]);
    },
    perspective: (fov, aspect, n, f) => {
        let a = 1 / Math.tan(fov / 2);
        return new Float32Array([a / aspect, 0, 0, 0, 0, a, 0, 0, 0, 0, f / (n - f), -1, 0, 0, n * f / (n - f), 0]);
    },
    ortho: (h, aspect, n, f) => {
        return new Float32Array([2 / (h * aspect), 0, 0, 0, 0, 2 / h, 0, 0, 0, 0, 1 / (n - f), 0, 0, 0, n / (n - f), 1]);
    },
    vec4: (m, v) => [0, 1, 2, 3].map(r => m[r] * v[0] + m[r + 4] * v[1] + m[r + 8] * v[2] + m[r + 12] * v[3]),
    point: (m, v) => {
        const a = M4.vec4(m, [...v, 1]);
        return a.slice(0, 3).map(x => x / a[3]);
    },
    direction: (m, v) => M4.vec4(m, [...v, 0]).slice(0, 3),
    transpose: m => new Float32Array(Array.from({ length: 16 }, (_, i) => m[(i % 4) * 4 + Math.floor(i / 4)])),
    inverse: m => {
        let a = Array.from({ length: 4 }, (_, r) => Array.from({ length: 8 }, (_, c) => c < 4 ? m[c * 4 + r] : +(c - 4 === r)));
        for (let i = 0; i < 4; i++) {
            let k = i;
            for (let r = i + 1; r < 4; r++)
                if (Math.abs(a[r][i]) > Math.abs(a[k][i]))
                    k = r;
            if (Math.abs(a[k][i]) < EPS)
                return null;
            [a[k], a[i]] = [a[i], a[k]];
            let d = a[i][i];
            a[i] = a[i].map(v => v / d);
            for (let r = 0; r < 4; r++)
                if (r !== i) {
                    d = a[r][i];
                    a[r] = a[r].map((v, c) => v - d * a[i][c]);
                }
        }
        return new Float32Array(Array.from({ length: 16 }, (_, i) => a[i % 4][4 + Math.floor(i / 4)]));
    },
};
export function project(p, m, w, h) {
    const q = M4.vec4(m, [...p, 1]);
    if (q[3] <= EPS)
        return null;
    return [(q[0] / q[3] + 1) * w / 2, (1 - q[1] / q[3]) * h / 2, q[2] / q[3]];
}
export function screenRay(x, y, w, h, vp) {
    const inv = M4.inverse(vp);
    if (!inv)
        return null;
    const a = M4.point(inv, [x / w * 2 - 1, 1 - y / h * 2, 0]), b = M4.point(inv, [x / w * 2 - 1, 1 - y / h * 2, 1]);
    return { origin: a, dir: V3.norm(V3.sub(b, a)) };
}
export function boundsFromVertices(v, stride = 9) {
    let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < v.length; i += stride)
        for (let k = 0; k < 3; k++) {
            min[k] = Math.min(min[k], v[i + k]);
            max[k] = Math.max(max[k], v[i + k]);
        }
    return { min, max };
}
export function boundsCorners(b) {
    return Array.from({ length: 8 }, (_, i) => [0, 1, 2].map(k => i & (1 << k) ? b.max[k] : b.min[k]));
}
