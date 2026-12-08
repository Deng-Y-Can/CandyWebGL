/* 教学说明 3.14 · 萤火粒子
 * 原理：粒子按生命周期重生，速度受重力影响，位置通过时间步积分，点精灵在片元阶段成形。
 * 阅读重点：gl.POINTS / gl.bufferSubData
 * 验证：发射率、重力与混合模式影响轨迹和亮度。
 */
'use strict';
(() => {
    const L = Lab(), { gl, mat, object, dark, gold, jade } = L;
    const rate = L.control('每秒发射数', 20, 600, 10, 240), gravity = L.control('重力', -2, 3, .1, .25), size = L.control('粒子大小', 3, 18, 1, 9), add = L.toggle('加法混合', true);
    const N = 2400, particles = [], data = new Float32Array(N * 5), vao = gl.createVertexArray(), buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    for (const [i, n, o] of [[0, 3, 0], [1, 1, 12], [2, 1, 16]]) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, n, gl.FLOAT, false, 20, o);
    }
    const p = L.program(`#version 300 es
layout(location=0)in vec3 aPos;layout(location=1)in float aLife;layout(location=2)in float aHue;uniform mat4 uVP;uniform float uSize;out float vLife,vHue;void main(){gl_Position=uVP*vec4(aPos,1);gl_PointSize=clamp(uSize*9./max(gl_Position.w,.1),1.,42.);vLife=aLife;vHue=aHue;}`, `#version 300 es
precision highp float;in float vLife,vHue;out vec4 frag;void main(){float r=length(gl_PointCoord-.5)*2.;float a=pow(max(1.-r,0.),2.)*sin(vLife*3.14159);vec3 c=mix(vec3(.25,.95,.68),vec3(1.,.73,.23),vHue);frag=vec4(c,a);}`);
    function spawn(age = 0) { let a = Math.random() * 6.283, v = .4 + Math.random() * 1.1, life = 2 + Math.random() * 2; return { p: [0, .35, 0], v: [Math.cos(a) * v, .8 + Math.random() * 1.8, Math.sin(a) * v], age, life, h: Math.random() }; }
    for (let i = 0; i < 300; i++) {
        let q = spawn(Math.random() * 2);
        q.p = q.p.map((x, j) => x + q.v[j] * q.age);
        particles.push(q);
    }
    let carry = 0;
    L.run((t, dt) => { carry += dt * rate(); while (carry >= 1 && particles.length < N) {
        particles.push(spawn());
        carry--;
    } carry = Math.min(carry, 1); for (let i = particles.length - 1; i >= 0; i--) {
        let q = particles[i];
        q.age += dt;
        if (q.age >= q.life) {
            particles.splice(i, 1);
            continue;
        }
        q.v[1] -= gravity() * dt;
        for (let j = 0; j < 3; j++)
            q.p[j] += q.v[j] * dt;
        if (q.p[1] < .1) {
            q.p[1] = .1;
            q.v[1] = Math.abs(q.v[1]) * .45;
        }
    } let cam = L.orbit(10, [0, 2, 0]); L.clear(); object(L.floor, mat([0, 0, 0], [0, 0, 0], [14, 1, 14]), dark, cam); object(L.tube, mat([0, .15, 0], [0, 0, 0], [1, .3, 1]), gold, cam); let sorted = add() ? particles : particles.slice().sort((a, b) => L.viewDepth(a.p, cam) - L.viewDepth(b.p, cam)); sorted.forEach((q, i) => data.set([...q.p, q.age / q.life, q.h], i * 5)); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, add() ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); L.use(p); L.uniform(p, 'uVP', cam.vp); L.uniform(p, 'uSize', size()); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, sorted.length * 5)); gl.drawArrays(gl.POINTS, 0, sorted.length); gl.depthMask(true); gl.disable(gl.BLEND); return `活跃粒子 ${particles.length} / ${N} · CPU 积分 + GPU 点精灵`; });
})();
