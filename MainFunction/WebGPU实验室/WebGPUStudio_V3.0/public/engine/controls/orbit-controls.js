export class OrbitControls {
    constructor(engine) {
        this.engine = engine;
        this.canvas = engine.canvas;
        this.drag = null;
        this.enabled = true;
        this.serial = 0;
        this.abort = new AbortController();
        const on = (type, fn, opts = {}) => this.canvas.addEventListener(type, fn, { ...opts, signal: this.abort.signal });
        on('contextmenu', e => e.preventDefault());
        on('pointerdown', e => this.down(e));
        on('pointermove', e => this.move(e));
        on('pointerup', e => this.up(e));
        on('pointercancel', () => {
            this.drag = null;
        });
        on('lostpointercapture', () => {
            this.drag = null;
        });
        on('wheel', e => {
            if (!this.enabled || !engine.ready)
                return;
            e.preventDefault();
            this.serial++;
            engine.camera.zoom(e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 200 : 1));
            engine.invalidate();
        }, { passive: false });
    }
    down(e) {
        if (!this.enabled || !this.engine.ready || this.drag || e.button > 2)
            return;
        this.serial++;
        this.canvas.setPointerCapture(e.pointerId);
        this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, button: e.button, moved: false, pan: e.button === 1 || e.button === 2 || e.shiftKey };
    }
    move(e) {
        const d = this.drag;
        if (!d || d.id !== e.pointerId)
            return;
        let dx = e.clientX - d.x, dy = e.clientY - d.y;
        if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 4)
            return;
        d.moved = true;
        d.x = e.clientX;
        d.y = e.clientY;
        if (d.pan)
            this.engine.camera.pan(dx, dy, this.canvas.clientHeight);
        else
            this.engine.camera.orbit(dx, dy);
        this.engine.invalidate();
    }
    async up(e) {
        let d = this.drag;
        if (!d || d.id !== e.pointerId)
            return;
        this.drag = null;
        if (this.canvas.hasPointerCapture(e.pointerId))
            this.canvas.releasePointerCapture(e.pointerId);
        if (!d.moved && d.button === 0 && !d.pan) {
            const serial = this.serial;
            try {
                if(this.onClick){await this.onClick(e,serial);return;}
                const obj = await this.engine.pick(e.clientX, e.clientY);
                if (serial === this.serial)
                    this.engine.select(obj);
            }
            catch (err) {
                this.engine.emit('error', err.message);
            }
        }
    }
    dispose() {
        this.abort.abort();
        this.drag = null;
        this.serial++;
    }
}
