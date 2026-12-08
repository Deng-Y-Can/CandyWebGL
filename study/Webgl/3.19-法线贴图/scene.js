/* 教学说明 3.19 · 青铜浮雕
 * 原理：通过切线、副切线和法线构建 TBN，将纹理中的法线转换到光照计算空间。
 * 阅读重点：TBN / normalMap
 * 验证：凹凸光照随强度变化，但几何线框保持平面。
 */
'use strict';
(() => {
    const L = Lab(), { gl, mat, object, jade, gold, dark } = L;
    const power = L.control('法线强度', 0, 3, .05, 1.3), angle = L.control('光线角度', -180, 180, 1, -40), view = L.select('显示模式', ['左右对比', '法线纹理', '高度纹理']);
    // 程序化回纹高度图 -> 中心差分 -> 切线空间 RGB 法线纹理。
    const n = 256, height = new Float32Array(n * n), normal = new Uint8Array(n * n * 4), gray = new Uint8Array(n * n * 4);
    const fract = x => x - Math.floor(x);
    function h(x, y) { let u = fract(x * 4), v = fract(y * 4), r = Math.max(Math.abs(u - .5), Math.abs(v - .5)), rings = .5 + .5 * Math.cos(r * 56); return .57 * Math.pow(rings, 5) + .22 * Math.pow(.5 + .5 * Math.cos((u + v) * Math.PI * 4), 4); }
    for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++)
            height[y * n + x] = h(x / n, y / n);
    const at = (x, y) => height[((y + n) % n) * n + (x + n) % n];
    for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
            let d = L.norm([-(at(x + 1, y) - at(x - 1, y)) * 4, -(at(x, y + 1) - at(x, y - 1)) * 4, 1]), i = (y * n + x) * 4;
            normal.set([...d.map(v => Math.round((v * .5 + .5) * 255)), 255], i);
            gray.set([height[y * n + x] * 255, height[y * n + x] * 255, height[y * n + x] * 255, 255], i);
        }
    let nm = L.tex2d(n, n, normal), hm = L.tex2d(n, n, gray), arr = [];
    L.quad([-.5, -.5, 0], [.5, -.5, 0], [.5, .5, 0], [-.5, .5, 0], [0, 0, 1], arr);
    let plate = L.mesh(arr);
    const p = L.program(L.V, `#version 300 es
precision highp float;in vec3 vWorld,vNormal;in vec2 vUV;uniform mat4 uModel;uniform sampler2D uNormalMap;uniform vec3 uLight,uEye,uColor;uniform float uStrength;out vec4 frag;
void main(){vec3 N=normalize(vNormal);vec3 T=normalize(mat3(uModel)*vec3(1,0,0));T=normalize(T-N*dot(N,T));vec3 B=cross(N,T);vec3 tex=texture(uNormalMap,vUV).rgb*2.-1.;vec3 mapped=normalize(mat3(T,B,N)*normalize(vec3(tex.xy*uStrength,tex.z)));vec3 L=normalize(uLight-vWorld),H=normalize(L+normalize(uEye-vWorld));float d=max(dot(mapped,L),0.),s=pow(max(dot(mapped,H),0.),42.);frag=vec4(uColor*(.23+.77*d)+.48*s,1);}`), debug = L.program(L.V, `#version 300 es
precision mediump float;in vec2 vUV;uniform sampler2D uMap;out vec4 frag;void main(){frag=texture(uMap,vUV);}`);
    L.run(() => { let cam = L.orbit(8, [0, 1.5, 0]), a = angle() * Math.PI / 180, light = [Math.sin(a) * 4, 3.3, Math.cos(a) * 4]; L.clear(); if (view() !== '左右对比') {
        L.use(debug);
        L.sampler(debug, 'uMap', 0, view() === '法线纹理' ? nm : hm);
        object(plate, mat([0, 1.5, 0], [0, 0, 0], [3.5, 3.5, 1]), gold, cam, debug);
    }
    else {
        for (let side of [-1, 1]) {
            let x = side * 1.55;
            object(L.box, mat([x, 1.5, -.12], [0, 0, 0], [2.95, 2.95, .20]), dark, cam);
            L.use(p);
            L.sampler(p, 'uNormalMap', 0, nm);
            object(plate, mat([x, 1.5, 0], [0, 0, 0], [2.8, 2.8, 1]), gold, cam, p, { uLight: light, uStrength: side < 0 ? 0 : power() });
        }
        object(L.ball, mat(light, [0, 0, 0], [.22, .22, .22]), jade, cam);
    } return view() === '左右对比' ? '左：平面法线｜右：TBN 法线映射 · 两侧几何均为 2 个三角形' : view() + ' · 256×256 程序生成'; });
})();
