/* 教学说明 3.16 · 暮色天幕
 * 原理：立方体贴图根据三维方向选择对应面，天空盒移除视图平移以表现无限远环境。
 * 阅读重点：samplerCube / reflect
 * 验证：相机转动改变天空方向，环境反射随观察方向变化。
 */
'use strict';
(() => {
    const L = Lab(), { gl, M, mul, mat, object, jade, gold, red } = L;
    const debug = L.toggle('六面方向颜色', false), move = L.control('相机绕行半径', 3, 12, .1, 6), spin = L.control('展品旋转速度', 0, 2, .05, .5);
    // 根据立方体面和像素位置还原方向，六面共用同一连续天空函数。
    const sides = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], colors = [[.85, .22, .20], [.24, .65, .42], [.25, .48, .85], [.75, .48, .17], [.65, .30, .72], [.21, .68, .73]];
    function cubeMap(mark) { let tex = gl.createTexture(), n = 256; gl.bindTexture(gl.TEXTURE_CUBE_MAP, tex); for (let f = 0; f < 6; f++) {
        let pixels = new Uint8Array(n * n * 4);
        for (let y = 0; y < n; y++)
            for (let x = 0; x < n; x++) {
                let s = 2 * (x + .5) / n - 1, t = 2 * (y + .5) / n - 1, d = L.norm([[1, -t, -s], [-1, -t, s], [s, 1, t], [s, -1, -t], [s, -t, 1], [-s, -t, -1]][f]), h = d[1], az = Math.atan2(d[2], d[0]), mount = -.22 + .08 * Math.sin(az * 5) + .03 * Math.sin(az * 11), sun = Math.pow(Math.max(0, d[0] * .78 + d[1] * .32 + d[2] * .536), 350);
                let k = Math.max(0, h), c = h < mount ? [.07 + .06 * Math.max(0, h + .3), .16, .19] : [.45 * (1 - k) + .045 * k, .33 * (1 - k) + .12 * k, .28 * (1 - k) + .25 * k];
                if (h >= mount)
                    c = c.map((v, i) => Math.min(1, v + sun * [.85, .63, .31][i]));
                if (mark)
                    c = colors[f].map(v => v * ((Math.abs(s) > .91 || Math.abs(t) > .91) ? .35 : 1));
                pixels.set([...c.map(v => Math.round(v * 255)), 255], (y * n + x) * 4);
            }
        gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    } for (let k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R])
        gl.texParameteri(gl.TEXTURE_CUBE_MAP, k, gl.CLAMP_TO_EDGE); for (let k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
        gl.texParameteri(gl.TEXTURE_CUBE_MAP, k, gl.LINEAR); return tex; }
    const sky = cubeMap(false), marked = cubeMap(true), p = L.program(`#version 300 es
layout(location=0)in vec3 aPos;uniform mat4 uSkyVP;out vec3 vDir;void main(){vDir=aPos;vec4 q=uSkyVP*vec4(aPos,1);gl_Position=q.xyww;}`, `#version 300 es
precision highp float;in vec3 vDir;uniform samplerCube uSky;out vec4 frag;void main(){frag=texture(uSky,normalize(vDir));}`), reflect = L.program(L.V, `#version 300 es
precision highp float;in vec3 vWorld,vNormal;uniform vec3 uEye,uColor;uniform samplerCube uSky;out vec4 frag;void main(){vec3 R=reflect(normalize(vWorld-uEye),normalize(vNormal));frag=vec4(mix(uColor,texture(uSky,R).rgb,.72),1);}`);
    L.run(t => { let cam = L.orbit(move(), [0, .9, 0]), tex = debug() ? marked : sky; L.clear(); let view = new Float32Array(cam.view); view[12] = view[13] = view[14] = 0; gl.depthFunc(gl.LEQUAL); gl.depthMask(false); L.use(p); L.uniform(p, 'uSkyVP', mul(cam.proj, view)); L.sampler(p, 'uSky', 0, tex, gl.TEXTURE_CUBE_MAP); L.draw(L.box); gl.depthMask(true); gl.depthFunc(gl.LESS); L.use(reflect); L.sampler(reflect, 'uSky', 0, tex, gl.TEXTURE_CUBE_MAP); object(L.ball, mat([0, 1.05, 0], [0, t * spin(), 0], [1.65, 1.65, 1.65]), jade, cam, reflect); object(L.tube, mat([0, .17, 0], [0, 0, 0], [1.9, .34, 1.9]), gold, cam); object(L.box, mat([1.35, .58, 0], [.2, t * spin(), .2], [.7, .7, .7]), red, cam, reflect); return 'CubeMap · 6 张 256×256 纹理 · 天空深度固定为 1'; });
})();
