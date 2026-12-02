import { M4, V3, DEG, clamp } from '../math/math.js';
export class OrbitCamera {
    constructor() {
        this.target = [0, .7, 0];
        this.distance = 8;
        this.yaw = .65;
        this.pitch = .45;
        this.fov = 45 * DEG;
        this.orthoHeight = 6;
        this.projection = 'perspective';
        this.aspect = 1;
        this.near = .01;
        this.far = 2000;
    }
    get eye() {
        let c = Math.cos(this.pitch);
        return V3.add(this.target, [this.distance * c * Math.sin(this.yaw), this.distance * Math.sin(this.pitch), this.distance * c * Math.cos(this.yaw)]);
    }
    get view() {
        return M4.lookAt(this.eye, this.target);
    }
    get vp() {
        let n = Math.max(.001, Math.min(this.near, this.distance * .01)), f = Math.max(this.far, this.distance * 10);
        return M4.mul(this.projection === 'orthographic' ? M4.ortho(this.orthoHeight, this.aspect, n, f) : M4.perspective(this.fov, this.aspect, n, f), this.view);
    }
    orbit(dx, dy) {
        this.yaw -= dx * .008;
        this.pitch = clamp(this.pitch + dy * .008, -Math.PI / 2 + .0001, Math.PI / 2 - .0001);
    }
    unitsPerPixel(h) {
        return (this.projection === 'orthographic' ? this.orthoHeight : 2 * this.distance * Math.tan(this.fov / 2)) / Math.max(1, h);
    }
    pan(dx, dy, h) {
        let m = this.view, s = this.unitsPerPixel(h);
        let right = [m[0], m[4], m[8]], up = [m[1], m[5], m[9]];
        this.target = V3.add(this.target, V3.add(V3.scale(right, -dx * s), V3.scale(up, dy * s)));
    }
    zoom(delta) {
        const factor = Math.exp(clamp(delta * .001, -2, 2));
        this.distance = clamp(this.distance * factor, .05, 1e6);
        this.orthoHeight = clamp(this.orthoHeight * factor, .01, 1e6);
    }
    fit(bounds) {
        if (!bounds)
            return;
        this.target = [...bounds.center];
        let half = Math.atan(Math.tan(this.fov / 2) * Math.min(1, this.aspect));
        this.distance = Math.max(.15, bounds.radius / Math.sin(half) * 1.15);
        this.orthoHeight = Math.max(.1, bounds.radius * 2.3 / Math.min(1, this.aspect));
    }
    setProjection(mode) {
        if (mode === this.projection)
            return;
        if (mode === 'orthographic')
            this.orthoHeight = 2 * this.distance * Math.tan(this.fov / 2);
        else
            this.distance = this.orthoHeight / (2 * Math.tan(this.fov / 2));
        this.projection = mode;
    }
    preset(name) {
        let a = { front: [0, 0], back: [Math.PI, 0], right: [Math.PI / 2, 0], left: [-Math.PI / 2, 0], top: [0, Math.PI / 2 - .0001], bottom: [0, -Math.PI / 2 + .0001], iso: [.65, .45] }[name];
        if (a)
            [this.yaw, this.pitch] = a;
    }
}
