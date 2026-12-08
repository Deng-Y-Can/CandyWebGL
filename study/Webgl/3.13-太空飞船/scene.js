/* 教学说明 3.13 · 青鸾飞行器
 * 原理：组合模型共享根变换，机翼与引擎在局部空间动画，相机可跟随根节点。
 * 阅读重点：Lab / orbit
 * 验证：机翼围绕局部轴摆动，跟随模式保持飞行器在视野内。
 */
'use strict';
(() => {
    const L = Lab(), { gl, mat, mul, object, box, ball, tube, jade, gold, red, dark, white } = L;
    const speed = L.control('飞行速度', 0, 2, .05, .65), flap = L.control('机翼摆角', 0, .8, .02, .28), follow = L.toggle('跟随飞行器', true);
    // 独立的星空网格：一次 POINTS 绘制。
    let seed = 123;
    const rnd = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
    let stars = [];
    for (let i = 0; i < 650; i++) {
        let a = rnd() * 6.283, z = rnd() * 2 - 1, r = 22 + rnd() * 15, k = Math.sqrt(1 - z * z);
        stars.push(r * k * Math.cos(a), r * z, r * k * Math.sin(a), 0, 1, 0, 0, 0);
    }
    const star = L.mesh(stars, gl.POINTS), sp = L.program(`#version 300 es
layout(location=0)in vec3 aPos;uniform mat4 uVP;void main(){gl_Position=uVP*vec4(aPos,1);gl_PointSize=2.;}`, `#version 300 es
precision mediump float;out vec4 frag;void main(){if(length(gl_PointCoord-.5)>.5)discard;frag=vec4(.65,.79,.83,1);}`);
    // 三角翼：双面平面三角形，适合轻量化翼面演示。
    let wing = [];
    let a = [0, 0, .65], b = [2, 0, -.8], c = [0, 0, -.8];
    for (let p of [a, b, c])
        wing.push(...p, 0, 1, 0, 0, 0);
    for (let p of [c, b, a])
        wing.push(...p, 0, -1, 0, 0, 0);
    let wm = L.mesh(wing);
    L.run(t => {
        let ang = t * speed(), pos = [Math.sin(ang) * 2.1, 1.65 + Math.sin(ang * 2) * .22, Math.cos(ang) * 1.1], root = mat(pos, [.08 * Math.sin(ang * 2), ang + .3, .18 * Math.sin(ang)]), cam = L.orbit(8, follow() ? pos : [0, 1, 0]);
        L.clear([.025, .045, .085]);
        L.use(sp);
        L.uniform(sp, 'uVP', cam.vp);
        L.draw(star);
        const part = (m, p, s, c, r = [0, 0, 0], parent = root) => object(m, mul(parent, mat(p, r, s)), c, cam);
        part(ball, [0, 0, 0], [.95, .75, 2.7], jade);
        part(ball, [0, .32, .5], [.61, .38, .9], gold);
        part(ball, [0, 0, 1.3], [.52, .48, .85], red);
        for (let side of [-1, 1]) {
            let w = mul(root, mat([side * .34, 0, 0], [0, 0, side * Math.sin(t * 3) * flap()], [side, 1, 1]));
            part(wm, [0, 0, 0], [1, 1, 1], jade, [0, 0, 0], w);
            part(box, [.83, .025, -.42], [1.5, .06, .12], gold, [0, -.28, 0], w);
            part(tube, [side * .6, -.04, -.65], [.45, .8, .45], dark, [Math.PI / 2, 0, 0]);
            part(ball, [side * .6, -.04, -1.16], [.28, .28, .55 + .18 * Math.sin(t * 18)], gold);
        }
        part(box, [0, .43, -.74], [.12, .72, .57], red, [.32, 0, 0]);
        object(L.ball, mat([-5, -1.2, -3], [0, 0, 0], [3.5, 3.5, 3.5]), [.23, .38, .49], cam);
        return '组合飞行器 · 独立星空 · 机翼继承机身变换';
    });
})();
