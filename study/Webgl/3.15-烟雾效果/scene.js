/* 教学说明 3.15 · 香炉烟流
 * 原理：将面片朝向相机并采样透明烟雾纹理；按观察深度排序后混合。
 * 阅读重点：Billboard / gl.blendFunc
 * 验证：关闭排序时重叠烟雾可能出现不正确叠色。
 */
'use strict';
(() => {
    const L = Lab(), { gl, mat, object, dark, gold, jade, white } = L;
    const wind = L.control('风力', -1.5, 1.5, .05, .35), amount = L.control('烟量', 8, 65, 1, 42), opacity = L.control('透明度', .05, .65, .01, .28), sort = L.toggle('从远到近排序', true);
    const n = 128, data = new Uint8Array(n * n * 4);
    // 自制烟雾 Alpha 纹理：软边径向包络叠加多频正弦噪声。
    for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
            let u = (x + .5) / n * 2 - 1, v = (y + .5) / n * 2 - 1, r = Math.hypot(u, v), noise = .72 + .12 * Math.sin(u * 13 + Math.sin(v * 8)) + .10 * Math.cos(v * 17 - u * 5) + .06 * Math.sin((u + v) * 31), i = (y * n + x) * 4;
            data.set([214, 225, 219, Math.round(255 * Math.max(0, 1 - r) ** 1.5 * Math.max(0, noise))], i);
        }
    const tex = L.tex2d(n, n, data);
    let a = [];
    L.quad([-.5, -.5, 0], [.5, -.5, 0], [.5, .5, 0], [-.5, .5, 0], [0, 0, 1], a);
    let quad = L.mesh(a), bowl = L.cylinder(.5, .34), p = L.program(`#version 300 es
layout(location=0)in vec3 aPos;layout(location=2)in vec2 aUV;uniform mat4 uVP;uniform vec3 uCenter,uRight,uUp;uniform float uSize,uAngle;out vec2 vUV;void main(){vec2 q=mat2(cos(uAngle),sin(uAngle),-sin(uAngle),cos(uAngle))*aPos.xy;gl_Position=uVP*vec4(uCenter+(uRight*q.x+uUp*q.y)*uSize,1);vUV=aUV;}`, `#version 300 es
precision highp float;in vec2 vUV;uniform sampler2D uSmoke;uniform float uAlpha;out vec4 frag;void main(){vec4 c=texture(uSmoke,vUV);frag=vec4(c.rgb,c.a*uAlpha);}`);
    L.run(t => {
        let cam = L.orbit(9, [0, 2.2, 0]);
        L.clear([.055, .10, .13]);
        object(L.floor, mat([0, 0, 0], [0, 0, 0], [12, 1, 12]), dark, cam);
        for (let i = 0; i < 3; i++) {
            let a = i * 6.283 / 3;
            object(L.tube, mat([Math.cos(a) * .43, .24, Math.sin(a) * .43], [0, 0, 0], [.23, .48, .23]), gold, cam);
        }
        object(bowl, mat([0, .62, 0], [0, 0, 0], [1.9, .64, 1.9]), jade, cam);
        object(L.tube, mat([0, .96, 0], [0, 0, 0], [1.96, .12, 1.96]), gold, cam);
        object(L.tube, mat([0, 1.03, 0], [0, 0, 0], [1.5, .04, 1.5]), dark, cam);
        for (let x of [-.16, 0, .16])
            object(L.tube, mat([x, 1.28, 0], [0, 0, .08], [.035, .52, .035]), gold, cam);
        let count = amount(), list = [];
        for (let i = 0; i < count; i++) {
            let age = (t * .19 + i / count) % 1, center = [wind() * age * age * 2 + .24 * Math.sin(i * 2.4 + age * 7) * age, 1.56 + age * 3.3, .30 * Math.cos(i * 3.1 + age * 5) * age];
            list.push({ center, age, i });
        }
        if (sort())
            list.sort((a, b) => L.viewDepth(a.center, cam) - L.viewDepth(b.center, cam));
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        L.use(p);
        L.uniform(p, 'uVP', cam.vp);
        L.uniform(p, 'uRight', Array.from(cam.world.slice(0, 3)));
        L.uniform(p, 'uUp', Array.from(cam.world.slice(4, 7)));
        L.sampler(p, 'uSmoke', 0, tex);
        for (let q of list) {
            L.uniform(p, 'uCenter', q.center);
            L.uniform(p, 'uSize', .36 + q.age * 1.8);
            L.uniform(p, 'uAlpha', opacity() * Math.sin(q.age * Math.PI));
            L.uniform(p, 'uAngle', q.i * 1.13 + t * .15);
            L.draw(quad);
        }
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        return `烟雾 ${count} 张面向相机的四边形 · ${sort() ? '深度排序' : '未排序'}`;
    });
})();
