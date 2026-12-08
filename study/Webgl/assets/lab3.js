/* 公共渲染基础：初始化 WebGL、编译着色器、建立几何缓冲、相机和参数控制。场景模块只负责组织每帧绘制。 */
/* Candy Alpha 3: small WebGL2 teaching utilities, not a scene engine. */
'use strict';
window.Lab = function (contextOptions = {}) {
    const canvas = document.querySelector('canvas'), gl = canvas.getContext('webgl2', { antialias: true, alpha: false, ...contextOptions });
    const status = document.getElementById('status');
    if (!gl) {
        status.textContent = '此实验需要 WebGL 2，请启用硬件加速或使用支持的浏览器。';
        status.className = 'error';
        throw Error('WebGL2 unavailable');
    }
    const M = m4, mul = M.multiply, T = M.translation, S = M.scaling, X = M.xRotation, Y = M.yRotation, Z = M.zRotation;
    const rgb = h => [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
    const jade = rgb('52b5a2'), gold = rgb('dcb66a'), red = rgb('c76151'), dark = rgb('344b52'), white = rgb('e0e1d1');
    const mat = (p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => [T(...p), Y(r[1]), X(r[0]), Z(r[2]), S(...s)].reduce((a, b) => mul(a, b));
    const norm = v => { let l = Math.hypot(...v) || 1; return v.map(x => x / l); }, sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const camera = (eye, at = [0, 1, 0], aspect = canvas.width / canvas.height) => { const world = M.lookAt(eye, at, [0, 1, 0]), view = M.inverse(world), proj = M.perspective(Math.PI / 4, aspect, .1, 100); return { eye, world, view, proj, vp: mul(proj, view) }; };
    function program(vs, fs) { function shader(type, s) { let sh = gl.createShader(type); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(sh)); return sh; } let v = shader(gl.VERTEX_SHADER, vs), f = shader(gl.FRAGMENT_SHADER, fs), p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p); gl.deleteShader(v); gl.deleteShader(f); if (!gl.getProgramParameter(p, gl.LINK_STATUS))
        throw Error(gl.getProgramInfoLog(p)); return { p, loc: {} }; }
    const use = p => gl.useProgram(p.p);
    function uniform(p, n, val) { let l = p.loc[n] ?? (p.loc[n] = gl.getUniformLocation(p.p, n)); if (l === null)
        return; if (typeof val === 'number')
        gl.uniform1f(l, val);
    else if (val.length === 16)
        gl.uniformMatrix4fv(l, false, val);
    else if (val.length === 3)
        gl.uniform3fv(l, val);
    else if (val.length === 4)
        gl.uniform4fv(l, val);
    else if (val.length === 2)
        gl.uniform2fv(l, val); }
    function sampler(p, n, unit, tex, target = gl.TEXTURE_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(target, tex); gl.uniform1i(gl.getUniformLocation(p.p, n), unit); }
    function mesh(data, mode = gl.TRIANGLES) { let vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); for (const [i, n, o] of [[0, 3, 0], [1, 3, 12], [2, 2, 24]]) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o);
    } gl.bindVertexArray(null); return { vao, b, count: data.length / 8, mode, data }; }
    function dispose(m) { gl.deleteVertexArray(m.vao); gl.deleteBuffer(m.b); }
    function draw(m) { gl.bindVertexArray(m.vao); gl.drawArrays(m.mode, 0, m.count); }
    function quad(a, b, c, d, n, arr) { for (const [p, uv] of [[a, [0, 0]], [b, [1, 0]], [c, [1, 1]], [a, [0, 0]], [c, [1, 1]], [d, [0, 1]]])
        arr.push(...p, ...n, ...uv); }
    const cube = () => { let a = [], l = -.5, h = .5; quad([l, l, h], [h, l, h], [h, h, h], [l, h, h], [0, 0, 1], a); quad([h, l, l], [l, l, l], [l, h, l], [h, h, l], [0, 0, -1], a); quad([h, l, h], [h, l, l], [h, h, l], [h, h, h], [1, 0, 0], a); quad([l, l, l], [l, l, h], [l, h, h], [l, h, l], [-1, 0, 0], a); quad([l, h, h], [h, h, h], [h, h, l], [l, h, l], [0, 1, 0], a); quad([l, l, l], [h, l, l], [h, l, h], [l, l, h], [0, -1, 0], a); return mesh(a); };
    const plane = () => { let a = []; quad([-.5, 0, .5], [.5, 0, .5], [.5, 0, -.5], [-.5, 0, -.5], [0, 1, 0], a); return mesh(a); };
    const sphere = (rows = 18, cols = 28) => { let a = []; function v(i, j) { let t = i * Math.PI / rows, p = j * 2 * Math.PI / cols, n = [Math.sin(t) * Math.cos(p), Math.cos(t), Math.sin(t) * Math.sin(p)]; return [...n.map(x => x * .5), ...n, j / cols, i / rows]; } for (let i = 0; i < rows; i++)
        for (let j = 0; j < cols; j++)
            a.push(...v(i, j), ...v(i + 1, j), ...v(i + 1, j + 1), ...v(i, j), ...v(i + 1, j + 1), ...v(i, j + 1)); return mesh(a); };
    const cylinder = (top = .5, bottom = .5, n = 48) => { let a = []; for (let i = 0; i < n; i++) {
        let p = 2 * Math.PI * i / n, q = 2 * Math.PI * (i + 1) / n;
        let pos = (r, y, t) => [r * Math.cos(t), y, r * Math.sin(t)];
        let b = pos(bottom, -.5, p), c = pos(bottom, -.5, q), d = pos(top, .5, q), e = pos(top, .5, p), np = norm([Math.cos(p), bottom - top, Math.sin(p)]), nq = norm([Math.cos(q), bottom - top, Math.sin(q)]);
        for (const [v, N, uv] of [[b, np, [0, 0]], [e, np, [0, 1]], [d, nq, [1, 1]], [b, np, [0, 0]], [d, nq, [1, 1]], [c, nq, [1, 0]]])
            a.push(...v, ...N, ...uv);
        for (const [v, N] of [[[0, .5, 0], [0, 1, 0]], [d, [0, 1, 0]], [e, [0, 1, 0]], [[0, -.5, 0], [0, -1, 0]], [b, [0, -1, 0]], [c, [0, -1, 0]]])
            a.push(...v, ...N, 0, 0);
    } return mesh(a); };
    const V = `#version 300 es
 layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNormal;layout(location=2) in vec2 aUV;
 uniform mat4 uModel,uVP,uNormal;out vec3 vWorld,vNormal;out vec2 vUV;
 void main(){vec4 w=uModel*vec4(aPos,1);vWorld=w.xyz;vNormal=mat3(uNormal)*aNormal;vUV=aUV;gl_Position=uVP*w;}`;
    const F = `#version 300 es
 precision highp float;in vec3 vWorld,vNormal;in vec2 vUV;uniform vec3 uColor,uLight,uEye;out vec4 frag;
 void main(){vec3 N=normalize(vNormal),L=normalize(uLight-vWorld),H=normalize(L+normalize(uEye-vWorld));float d=max(dot(N,L),0.),s=pow(max(dot(N,H),0.),40.)*step(.001,d);frag=vec4(uColor*(.28+.72*d)+.22*s,1);}`;
    const solid = program(V, F);
    function object(m, model, color, cam, p = solid, extra = {}) { use(p); for (const [k, v] of Object.entries({ uModel: model, uVP: cam.vp, uNormal: M.transpose(M.inverse(model)), uColor: color, uLight: [-4, 7, 5], uEye: cam.eye, ...extra }))
        uniform(p, k, v); draw(m); }
    const box = cube(), ball = sphere(), floor = plane(), tube = cylinder();
    function clear(color = [.045, .095, .12], w = canvas.width, h = canvas.height) { gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.clearColor(...color, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
    function tex2d(w, h, data, internal = gl.RGBA8, format = gl.RGBA, type = gl.UNSIGNED_BYTE, filter = gl.LINEAR) { let t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, data); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
        gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
        gl.texParameteri(gl.TEXTURE_2D, k, filter); return t; }
    function target(w, h, depthOnly = false) { let f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); let color = null, depth = tex2d(w, h, null, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0); if (depthOnly) {
        gl.drawBuffers([gl.NONE]);
        gl.readBuffer(gl.NONE);
    }
    else {
        color = tex2d(w, h, null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0);
    } if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
        throw Error('FBO incomplete'); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { f, color, depth, w, h, dispose() { gl.deleteFramebuffer(f); gl.deleteTexture(depth); if (color)
            gl.deleteTexture(color); } }; }
    function control(name, min, max, step, value) { let el = document.createElement('label'); el.innerHTML = `<span>${name}<output></output></span><input type="range" min="${min}" max="${max}" step="${step}" value="${value}">`; document.querySelector('#controls').append(el); let input = el.querySelector('input'), out = el.querySelector('output'); const sync = () => out.textContent = input.value; input.oninput = sync; sync(); return () => +input.value; }
    function toggle(name, value = true) { let el = document.createElement('label'), i = document.createElement('input'); i.type = 'checkbox'; i.checked = value; el.append(i, ' ' + name); document.querySelector('#controls').append(el); return () => i.checked; }
    function select(name, values) { let el = document.createElement('label'), s = document.createElement('select'); el.append(name, s); for (const v of values) {
        let o = document.createElement('option');
        o.value = v;
        o.textContent = v;
        s.append(o);
    } document.querySelector('#controls').append(el); return () => s.value; }
    let yaw = .55, pitch = .34, zoom = 1, drag = null, paused = false, t = 0, last = null;
    canvas.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { if (!drag)
        return; yaw += (e.clientX - drag[0]) * .008; pitch = Math.max(.08, Math.min(1.25, pitch + (e.clientY - drag[1]) * .006)); drag = [e.clientX, e.clientY]; });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
        canvas.addEventListener(ev, () => drag = null);
    canvas.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(.55, Math.min(2.3, zoom * Math.exp(e.deltaY * .001))); }, { passive: false });
    document.getElementById('pause').onclick = e => { paused = !paused; e.target.textContent = paused ? '继续动画' : '暂停动画'; };
    document.getElementById('reset').onclick = () => { yaw = .55; pitch = .34; zoom = 1; t = 0; last = null; };
    const orbit = (r = 8, at = [0, 1, 0]) => { r *= Math.max(1, 1.15 / (canvas.width / canvas.height)); return camera([at[0] + r * zoom * Math.sin(yaw) * Math.cos(pitch), at[1] + r * zoom * Math.sin(pitch), at[2] + r * zoom * Math.cos(yaw) * Math.cos(pitch)], at); };
    const viewDepth = (p, cam) => cam.view[2] * p[0] + cam.view[6] * p[1] + cam.view[10] * p[2] + cam.view[14];
    function run(frame) { function tick(ms) { try {
        let w = Math.max(1, Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 2))), h = Math.max(1, Math.round(canvas.clientHeight * Math.min(devicePixelRatio || 1, 2)));
        if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
        }
        let dt = last === null ? 0 : Math.min(.05, (ms - last) / 1000);
        last = ms;
        if (!paused)
            t += dt;
        let msg = frame(t, paused ? 0 : dt);
        let err = gl.getError();
        if (err !== gl.NO_ERROR)
            throw Error('WebGL error 0x' + err.toString(16));
        status.textContent = (msg || 'WebGL 2 · 实时渲染') + ' ｜ ' + w + ' × ' + h;
        requestAnimationFrame(tick);
    }
    catch (e) {
        status.className = 'error';
        status.textContent = e.message;
        console.error(e);
    } } requestAnimationFrame(tick); }
    return { gl, canvas, M, mul, T, S, X, Y, Z, mat, rgb, jade, gold, red, dark, white, norm, sub, cross, camera, program, use, uniform, sampler, mesh, dispose, draw, quad, cube, sphere, cylinder, plane, V, F, solid, object, box, ball, floor, tube, clear, tex2d, target, control, toggle, select, orbit, viewDepth, run };
};
