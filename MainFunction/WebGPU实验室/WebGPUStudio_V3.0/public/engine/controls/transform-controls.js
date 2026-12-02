import { M4, Q, V3, project, screenRay, clamp } from '../math/math.js';
const NS = 'http://www.w3.org/2000/svg', axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], colors = ['#f47777', '#75d69a', '#75afff'];
const svg = (name, attrs) => {
    const e = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs))
        e.setAttribute(k, v);
    return e;
};
function planeHit(ray, p, n) {
    if (!ray)
        return null;
    let d = V3.dot(ray.dir, n);
    if (Math.abs(d) < 1e-5)
        return null;
    let t = V3.dot(V3.sub(p, ray.origin), n) / d;
    return t >= 0 ? V3.add(ray.origin, V3.scale(ray.dir, t)) : null;
}
export class TransformControls {
    constructor(engine, overlay, orbit) {
        this.engine = engine;
        this.overlay = overlay;
        this.orbit = orbit;
        this.mode = 'select';
        this.drag = null;
        this.abort = new AbortController();
        engine.addEventListener('frame', () => this.update(), { signal: this.abort.signal });
        engine.addEventListener('selection', () => {
            this.cancel();
            this.update();
        }, { signal: this.abort.signal });
        overlay.addEventListener('pointerdown', e => this.down(e), { signal: this.abort.signal });
        for (const [name, fn] of [['pointermove', e => this.move(e)], ['pointerup', () => this.end()], ['pointercancel', () => this.cancel()], ['lostpointercapture', () => this.cancel()]])
            overlay.addEventListener(name, fn, { signal: this.abort.signal });
    }
    setMode(mode) {
        if (!['select', 'move', 'rotate', 'scale'].includes(mode))
            return;
        this.cancel();
        this.mode = mode;
        this.update();
    }
    geometry() {
        const obj = this.engine.selected;
        if (!obj || this.mode === 'select' || !this.engine.ready)
            return null;
        for (let p = obj; p; p = p.parent)
            if (!p.visible)
                return null;
        this.engine.scene.updateWorld();
        const w = this.overlay.clientWidth, h = this.overlay.clientHeight;
        if (!w || !h)
            return null;
        const world = obj.worldMatrix, center = M4.point(world, [0, 0, 0]), vp = this.engine.camera.vp, c = project(center, vp, w, h);
        if (!c || c[2] < 0 || c[2] > 1)
            return null;
        const cam = this.engine.camera, depth = -M4.point(cam.view, center)[2];
        const unit = (cam.projection === 'orthographic' ? cam.orthoHeight : 2 * Math.max(.01, depth) * Math.tan(cam.fov / 2)) / h;
        const length = unit * 76;
        const parent = obj.parent?.worldMatrix || M4.identity();
        const orientation = M4.mul(parent, M4.trs([0, 0, 0], obj.rotation, [1, 1, 1]));
        const dirs = axes.map(a => V3.norm(M4.direction(this.mode === 'move' ? parent : orientation, a)));
        return { obj, w, h, center, vp, c, unit, length, dirs, parent };
    }
    update() {
        if (this.drag)
            return;
        this.overlay.replaceChildren();
        const g = this.geometry();
        if (!g)
            return;
        const { c, center, vp, w, h, length, dirs } = g;
        this.overlay.append(svg('circle', { cx: c[0], cy: c[1], r: 4, fill: '#edf3ff', 'pointer-events': 'none' }));
        for (let i = 0; i < 3; i++) {
            const color = colors[i], dir = dirs[i];
            if (this.mode === 'rotate') {
                let helper = Math.abs(dir[1]) > .9 ? [1, 0, 0] : [0, 1, 0], a = V3.norm(V3.cross(dir, helper)), b = V3.cross(dir, a), ps = [];
                for (let k = 0; k <= 64; k++) {
                    let t = k * Math.PI * 2 / 64, p = V3.add(center, V3.scale(V3.add(V3.scale(a, Math.cos(t)), V3.scale(b, Math.sin(t))), length * .82)), s = project(p, vp, w, h);
                    if (s)
                        ps.push(`${s[0]},${s[1]}`);
                }
                if (ps.length !== 65)
                    continue;
                let path = svg('polyline', { points: ps.join(' '), stroke: color, 'stroke-width': 2.3, fill: 'none', 'pointer-events': 'none' }), hit = svg('polyline', { points: ps.join(' '), stroke: 'transparent', 'stroke-width': 14, fill: 'none', 'data-axis': i, class: 'gizmo-hit' });
                this.overlay.append(path, hit);
            }
            else {
                let p = project(V3.add(center, V3.scale(dir, length)), vp, w, h);
                if (!p || Math.hypot(p[0] - c[0], p[1] - c[1]) < 8)
                    continue;
                this.overlay.append(svg('line', { x1: c[0], y1: c[1], x2: p[0], y2: p[1], stroke: color, 'stroke-width': 2.7, 'pointer-events': 'none' }), svg('line', { x1: c[0], y1: c[1], x2: p[0], y2: p[1], stroke: 'transparent', 'stroke-width': 15, 'data-axis': i, class: 'gizmo-hit' }));
                const tip = this.mode === 'scale' ? svg('rect', { x: p[0] - 5, y: p[1] - 5, width: 10, height: 10, rx: 1, fill: color, 'data-axis': i, class: 'gizmo-hit' }) : svg('circle', { cx: p[0], cy: p[1], r: 5, fill: color, 'data-axis': i, class: 'gizmo-hit' });
                this.overlay.append(tip);
                const text = svg('text', { x: p[0] + 8, y: p[1] - 5, fill: color, 'font-size': 11, 'pointer-events': 'none' });
                text.textContent = 'XYZ'[i];
                this.overlay.append(text);
            }
        }
    }
    local(e) {
        const r = this.overlay.getBoundingClientRect();
        return [e.clientX - r.left, e.clientY - r.top];
    }
    down(e) {
        const raw = e.target.getAttribute('data-axis');
        if (raw === null || e.button !== 0 || this.drag)
            return;
        const g = this.geometry();
        if (!g)
            return;
        const i = Number(raw), xy = this.local(e), dir = g.dirs[i], endpoint = project(V3.add(g.center, V3.scale(dir, g.length)), g.vp, g.w, g.h);
        if (!endpoint)
            return;
        const s = [endpoint[0] - g.c[0], endpoint[1] - g.c[1]], pixels = Math.hypot(...s), ray = screenRay(...xy, g.w, g.h, g.vp), hit = planeHit(ray, g.center, dir), startVector = hit ? V3.norm(V3.sub(hit, g.center)) : null;
        if (this.mode === 'rotate' && (!startVector || V3.len(startVector) < 1e-6))
            return;
        if (this.mode !== 'rotate' && pixels < 8)
            return;
        e.preventDefault();
        e.stopPropagation();
        this.orbit.serial++;
        this.orbit.enabled = false;
        this.drag = { ...g, i, dir, xy, s, pixels, startVector, id: e.pointerId, position: [...g.obj.position], rotation: [...g.obj.rotation], scale: [...g.obj.scale] };
        this.overlay.setPointerCapture(e.pointerId);
    }
    move(e) {
        let d = this.drag;
        if (!d || e.pointerId !== d.id)
            return;
        const xy = this.local(e), delta = [xy[0] - d.xy[0], xy[1] - d.xy[1]], along = (delta[0] * d.s[0] + delta[1] * d.s[1]) / Math.max(1, d.pixels);
        if (this.mode === 'move') {
            const inv = M4.inverse(d.parent);
            if (!inv)
                return;
            let local = M4.direction(inv, V3.scale(d.dir, along * d.length / d.pixels));
            d.obj.position = V3.add(d.position, local);
        }
        else if (this.mode === 'scale') {
            const s = [...d.scale];
            s[d.i] = Math.sign(d.scale[d.i]||1)*clamp(Math.abs(d.scale[d.i]) * Math.exp(clamp(along / 75, -5, 5)), .01, 1000);
            d.obj.scale = s;
        }
        else {
            const hit = planeHit(screenRay(...xy, d.w, d.h, d.vp), d.center, d.dir);
            if (!hit)
                return;
            const v = V3.norm(V3.sub(hit, d.center)), angle = Math.atan2(V3.dot(d.dir, V3.cross(d.startVector, v)), V3.dot(d.startVector, v));
            d.obj.rotation = Q.mul(d.rotation, Q.axis(axes[d.i], angle));
        }
        this.engine.emit('transform', d.obj);
        this.engine.invalidate();
    }
    end() {
        const d = this.drag;
        if (!d)
            return;
        this.drag = null;
        this.orbit.enabled = true;
        if (this.overlay.hasPointerCapture(d.id))
            this.overlay.releasePointerCapture(d.id);
        this.engine.emit('transformend', { object: d.obj, before: { position: d.position, rotation: d.rotation, scale: d.scale } });
        this.update();
        this.engine.invalidate();
    }
    cancel() {
        const d = this.drag;
        if (!d)
            return;
        this.drag = null;
        this.orbit.enabled = true;
        d.obj.position = d.position;
        d.obj.rotation = d.rotation;
        d.obj.scale = d.scale;
        if (this.overlay.hasPointerCapture(d.id))
            this.overlay.releasePointerCapture(d.id);
        this.engine.emit('transform', d.obj);
        this.engine.invalidate();
    }
    dispose() {
        this.cancel();
        this.abort.abort();
        this.overlay.replaceChildren();
    }
}
