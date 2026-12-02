import { boundsFromVertices } from '../math/math.js';
// Interleaved: position xyz, normal xyz, RGB multiplier. Immutable CPU copy for GPU recovery.
export class Geometry {
    constructor(vertices, indices = null, topology = 'triangle-list', uvs = null, takeOwnership = false) {
        this.vertices = takeOwnership && vertices instanceof Float32Array ? vertices : new Float32Array(vertices);
        if(indices && indices.some(i=>!Number.isSafeInteger(i)||i<0||i>4294967295))throw Error('Invalid index value');
        this.indices = indices ? (takeOwnership && indices instanceof Uint32Array ? indices : new Uint32Array(indices)) : null;
        this.topology = topology;
        if (!this.vertices.length || this.vertices.length % 9 || !this.vertices.every(Number.isFinite))
            throw Error('Invalid vertices');
        if (!['point-list', 'line-list', 'triangle-list'].includes(topology))
            throw Error('Invalid topology');
        this.count = this.vertices.length / 9;
        this.uvs = uvs ? (takeOwnership && uvs instanceof Float32Array ? uvs : new Float32Array(uvs)) : new Float32Array(this.count * 2);
        if (this.uvs.length !== this.count * 2 || !this.uvs.every(Number.isFinite)) throw Error('Invalid UVs');
        let n = this.indices?.length ?? this.count;
        if (n % ({ 'point-list': 1, 'line-list': 2, 'triangle-list': 3 }[topology]) || this.indices?.some(i => i >= this.count))
            throw Error('Invalid indices or primitive count');
        this.bounds = boundsFromVertices(this.vertices);
    }
}
const add = (a, p, n = [0, 1, 0], c = [1, 1, 1]) => a.push(...p, ...n, ...c);
export function cube(size = 1) {
    const h = size / 2, v = [], idx = [], uv = [];
    const faces = [[[1, 0, 0], [[h, -h, -h], [h, h, -h], [h, h, h], [h, -h, h]]], [[-1, 0, 0], [[-h, -h, h], [-h, h, h], [-h, h, -h], [-h, -h, -h]]], [[0, 1, 0], [[-h, h, -h], [-h, h, h], [h, h, h], [h, h, -h]]], [[0, -1, 0], [[-h, -h, h], [-h, -h, -h], [h, -h, -h], [h, -h, h]]], [[0, 0, 1], [[h, -h, h], [h, h, h], [-h, h, h], [-h, -h, h]]], [[0, 0, -1], [[-h, -h, -h], [-h, h, -h], [h, h, -h], [h, -h, -h]]]];
    for (const [n, ps] of faces) {
        let k = v.length / 9;
        for (const p of ps)
            add(v, p, n);
        idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
        uv.push(0,1,0,0,1,0,1,1);
    }
    return new Geometry(v, idx, "triangle-list", uv);
}
export function sphere(radius = .75, segments = 32, rings = 20) {
    const v = [], idx = [], uv = [];
    segments = Math.max(3, Math.floor(segments));
    rings = Math.max(2, Math.floor(rings));
    for (let j = 0; j <= rings; j++) {
        let t = Math.PI * j / rings;
        for (let i = 0; i <= segments; i++) {
            let p = 2 * Math.PI * i / segments, n = [Math.sin(t) * Math.cos(p), Math.cos(t), Math.sin(t) * Math.sin(p)];
            add(v, n.map(x => x * radius), n);
            uv.push(i / segments, j / rings);
        }
    }
    for (let j = 0; j < rings; j++)
        for (let i = 0; i < segments; i++) {
            let a = j * (segments + 1) + i, b = a + segments + 1;
            if (j > 0)
                idx.push(a, a + 1, b);
            if (j < rings - 1)
                idx.push(a + 1, b + 1, b);
        }
    return new Geometry(v, idx, "triangle-list", uv);
}
export function triangle() {
    const v = [];
    add(v, [-.8, -.5, 0], [0, 0, 1], [1, .3, .25]);
    add(v, [.8, -.5, 0], [0, 0, 1], [.3, 1, .4]);
    add(v, [0, .85, 0], [0, 0, 1], [.35, .6, 1]);
    return new Geometry(v, null, "triangle-list", [0,1,1,1,.5,0]);
}
export function plane(size = 2) {
    const h = size / 2, v = [];
    for (const p of [[-h, 0, -h], [-h, 0, h], [h, 0, h], [h, 0, -h]])
        add(v, p);
    return new Geometry(v, [0, 1, 2, 0, 2, 3], "triangle-list", [0,0,0,1,1,1,1,0]);
}
export function lines(points, colors = null) {
    const v = [];
    points.forEach((p, i) => add(v, p, [0, 1, 0], colors?.[i] ?? [1, 1, 1]));
    return new Geometry(v, null, 'line-list');
}
export function points(positions, colors = null) {
    const v = [];
    positions.forEach((p, i) => add(v, p, [0, 1, 0], colors?.[i] ?? [1, 1, 1]));
    return new Geometry(v, null, 'point-list');
}
export function demoPoints(count = 2500) {
    let p = [], c = [];
    for (let i = 0; i < count; i++) {
        let y = 1 - 2 * (i + .5) / count, r = Math.sqrt(1 - y * y), a = i * 2.39996323;
        p.push([r * Math.cos(a) * .85, y * .85, r * Math.sin(a) * .85]);
        c.push([.35 + .65 * (y + 1) / 2, .55 + .4 * r, 1]);
    }
    return points(p, c);
}
export function grid(size = 20) {
    const p = [], c = [];
    for (let i = -size / 2; i <= size / 2; i++) {
        let color = i === 0 ? [.36, .42, .49] : [.19, .24, .31];
        p.push([i, 0, -size / 2], [i, 0, size / 2], [-size / 2, 0, i], [size / 2, 0, i]);
        c.push(color, color, color, color);
    }
    return lines(p, c);
}
export function axes(size = 1) {
    return lines([[0, 0, 0], [size, 0, 0], [0, 0, 0], [0, size, 0], [0, 0, 0], [0, 0, size]], [[1, .2, .2], [1, .2, .2], [.2, 1, .4], [.2, 1, .4], [.25, .55, 1], [.25, .55, 1]]);
}
export function boxLines(bounds) {
    let v = [];
    for (let i = 0; i < 8; i++)
        for (let k = 0; k < 3; k++)
            if (!(i & (1 << k))) {
                let a = [0, 1, 2].map(j => i & (1 << j) ? bounds.max[j] : bounds.min[j]), b = [...a];
                b[k] = bounds.max[k];
                v.push(a, b);
            }
    return lines(v);
}
