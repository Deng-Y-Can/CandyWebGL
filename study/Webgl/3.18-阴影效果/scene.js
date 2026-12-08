/* 教学说明 3.18 · 日影展台
 * 原理：从光源视角记录深度，主场景把片元转换到光源空间进行深度比较，PCF 对多个比较结果平均。
 * 阅读重点：depth texture / PCF
 * 验证：偏移量影响自阴影和悬浮，PCF 影响边缘软化。
 */
'use strict';
(() => {
    const L = Lab(), { gl, M, mul, mat, object, jade, gold, red, dark } = L;
    const az = L.control('光源方位角', -180, 180, 1, -35), height = L.control('光源高度', 3, 10, .1, 6), bias = L.control('深度偏移', .0001, .012, .0001, .0035), radius = L.control('PCF 半径（像素）', 0, 4, .25, 1.5), enable = L.toggle('启用阴影', true), preview = L.toggle('查看深度纹理', false);
    const size = 1024, fbo = L.target(size, size, true);
    const depth = L.program(`#version 300 es
layout(location=0)in vec3 aPos;uniform mat4 uVP,uModel;void main(){gl_Position=uVP*uModel*vec4(aPos,1);}`, `#version 300 es
precision highp float;void main(){}`), lit = L.program(L.V, `#version 300 es
precision highp float;in vec3 vWorld,vNormal;uniform mat4 uLightVP;uniform vec3 uColor,uLight;uniform sampler2D uShadow;uniform float uBias,uRadius,uEnabled;out vec4 frag;
float shadow(vec3 N,vec3 L){vec4 q=uLightVP*vec4(vWorld,1);vec3 p=q.xyz/q.w*.5+.5;if(any(lessThan(p,vec3(0)))||any(greaterThan(p,vec3(1))))return 0.;float b=max(uBias*(1.-dot(N,L)),uBias*.3),s=0.;vec2 texel=1./vec2(textureSize(uShadow,0));for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float d=texture(uShadow,p.xy+vec2(x,y)*texel*uRadius).r;s+=step(d+b,p.z);}return s/9.*uEnabled;}
void main(){vec3 N=normalize(vNormal),L=normalize(uLight);float d=max(dot(N,L),0.),s=shadow(N,L);frag=vec4(uColor*(.26+.74*d*(1.-s)),1);}`), debug = L.program(`#version 300 es
out vec2 vUV;void main(){vUV=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(vUV*2.-1.,0,1);}`, `#version 300 es
precision highp float;in vec2 vUV;uniform sampler2D uDepth;out vec4 frag;void main(){float d=texture(uDepth,vUV).r;frag=vec4(vec3(d),1);}`);
    L.run(t => {
        let cam = L.orbit(10, [0, 1, 0]), a = az() * Math.PI / 180, eye = [5 * Math.sin(a), height(), 5 * Math.cos(a)], lc = { eye, vp: mul(M.orthographic(-5, 5, -5, 5, .1, 22), M.inverse(M.lookAt(eye, [0, 0, 0], [0, 1, 0]))) }, objs = [[L.floor, mat([0, 0, 0], [0, 0, 0], [10, 1, 10]), [.48, .53, .49]], [L.tube, mat([-1.4, .35, 0], [0, 0, 0], [1.8, .7, 1.8]), gold], [L.box, mat([-1.4, 1.55, 0], [.05, t * .45, .05], [1.2, 1.7, 1.2]), jade], [L.ball, mat([1.2, 1, .15], [0, 0, 0], [1.9, 1.9, 1.9]), red], [L.box, mat([.1, .65, -2], [0, .3, 0], [.65, 1.3, 1.2]), dark]];
        // Pass 1: 深度附件，无颜色输出。只绘制投影物体。
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.f);
        gl.viewport(0, 0, size, size);
        gl.enable(gl.DEPTH_TEST);
        gl.depthMask(true);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.POLYGON_OFFSET_FILL);
        gl.polygonOffset(1.5, 2);
        for (let [m, x, c] of objs.slice(1))
            object(m, x, c, lc, depth);
        gl.disable(gl.POLYGON_OFFSET_FILL);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        L.clear();
        if (preview()) {
            gl.disable(gl.DEPTH_TEST);
            L.use(debug);
            L.sampler(debug, 'uDepth', 0, fbo.depth);
            gl.bindVertexArray(null);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        else {
            L.use(lit);
            L.sampler(lit, 'uShadow', 0, fbo.depth);
            for (let [m, x, c] of objs)
                object(m, x, c, cam, lit, { uLightVP: lc.vp, uLight: eye, uBias: bias(), uRadius: radius(), uEnabled: +enable() });
            object(L.ball, mat(eye, [0, 0, 0], [.28, .28, .28]), gold, cam);
        }
        return '1024² 深度纹理 · 3×3 PCF · ' + (preview() ? '光源深度图' : '实时阴影');
    });
})();
