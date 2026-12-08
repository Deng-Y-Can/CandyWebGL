/* 教学说明 3.17 · 镜湖展台
 * 原理：使用镜像视图将反射场景写入 FBO，再将其作为镜面表面的投影纹理。
 * 阅读重点：gl.bindFramebuffer / reflect
 * 验证：关闭反射时镜像消失，反射纹理预览仍可检查离屏内容。
 */
'use strict';
(() => {
    const L = Lab(), { gl, canvas, mat, mul, S, object, jade, gold, red, dark } = L;
    const strength = L.control('镜面反射权重', 0, 1, .02, .75), on = L.toggle('启用 FBO 反射', true), preview = L.toggle('显示反射纹理', false), speed = L.control('转动速度', 0, 2, .05, .6);
    let fbo = null;
    const mirror = L.program(L.V, `#version 300 es
precision highp float;in vec2 vUV;uniform sampler2D uReflection;uniform vec2 uResolution;uniform float uStrength;out vec4 frag;void main(){vec3 c=texture(uReflection,gl_FragCoord.xy/uResolution).rgb;vec2 grid=abs(fract(vUV*8.)-.5);float line=smoothstep(.47,.5,max(grid.x,grid.y));vec3 base=mix(vec3(.07,.23,.26),vec3(.15,.35,.35),line);frag=vec4(mix(base,c,uStrength),1);}`), screen = L.program(`#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0,1);}`, `#version 300 es
precision highp float;uniform sampler2D uTex;uniform vec2 uResolution;out vec4 frag;void main(){frag=texture(uTex,gl_FragCoord.xy/uResolution);}`);
    function scene(cam, t) { object(L.tube, mat([-1, .15, 0], [0, 0, 0], [1.7, .3, 1.7]), gold, cam); object(L.box, mat([-1, 1.15, 0], [.2, t * speed(), .15], [1.2, 1.65, 1.2]), jade, cam); object(L.ball, mat([1.1, 1.15 + .28 * Math.sin(t * 2), .1], [0, 0, 0], [1.35, 1.35, 1.35]), red, cam); object(L.tube, mat([1.1, .23, .1], [0, 0, 0], [1.5, .46, 1.5]), dark, cam); for (let x of [-2.4, 2.4])
        object(L.box, mat([x, 1.05, -1.6], [0, 0, 0], [.18, 2.1, .18]), gold, cam); object(L.box, mat([0, 2.14, -1.6], [0, 0, 0], [5, .16, .18]), gold, cam); }
    L.run(t => {
        let cam = L.orbit(9, [0, .75, 0]);
        if (!fbo || fbo.w !== canvas.width || fbo.h !== canvas.height) {
            if (fbo)
                fbo.dispose();
            fbo = L.target(canvas.width, canvas.height);
        } // Pass 1: view * reflection, 不绘制镜面自身，避免 FBO 反馈。
        let reflected = { ...cam, vp: mul(cam.vp, S(1, -1, 1)), eye: [cam.eye[0], -cam.eye[1], cam.eye[2]] };
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.f);
        L.clear([.06, .14, .18], fbo.w, fbo.h);
        scene(reflected, t); // Pass 2: normal camera, sample FBO at screen coordinate.
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        L.clear([.06, .14, .18]);
        if (preview()) {
            gl.disable(gl.DEPTH_TEST);
            L.use(screen);
            L.sampler(screen, 'uTex', 0, fbo.color);
            L.uniform(screen, 'uResolution', [canvas.width, canvas.height]);
            gl.bindVertexArray(null);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        else {
            L.use(mirror);
            L.sampler(mirror, 'uReflection', 0, fbo.color);
            object(L.floor, mat([0, 0, 0], [0, 0, 0], [7, 1, 7]), dark, cam, mirror, { uResolution: [canvas.width, canvas.height], uStrength: on() ? strength() : 0 });
            scene(cam, t);
        }
        return '两遍渲染 · 反射矩阵 Y→−Y · ' + (preview() ? 'FBO 颜色纹理' : '最终合成');
    });
})();
