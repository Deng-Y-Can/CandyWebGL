export class GPUContext {
    constructor(canvas, { maxDpr = 2, onError = console.error, onLost = () => {
    } } = {}) {
        this.canvas = canvas;
        this.maxDpr = maxDpr;
        this.onError = onError;
        this.onLost = onLost;
        this.device = null;
        this.context = null;
        this.generation = 0;
    }
    async initialize() {
        if (this.device)
            throw Error('GPU already initialized');
        if (!globalThis.isSecureContext)
            throw Error('WebGPU 需要 HTTPS 或 localhost 安全上下文。');
        if (!navigator.gpu)
            throw Error('浏览器或显卡环境不支持 WebGPU。');
        const gen = ++this.generation;
        let adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }) ?? await navigator.gpu.requestAdapter();
        if(gen!==this.generation)throw Error("Initialization cancelled");
        if (!adapter)
            throw Error('无法获取 GPU Adapter');
        const requiredLimits = {};
        for (const [key,cap] of [['maxBufferSize',512*1024*1024],['maxTextureDimension2D',16384]]) {
            if(Number.isFinite(adapter.limits[key])) requiredLimits[key]=Math.min(adapter.limits[key],cap);
        }
        let device;try{device=await adapter.requestDevice({requiredLimits});}catch(e){if(gen!==this.generation)throw e;const fallback=await navigator.gpu.requestAdapter();if(!fallback)throw e;device=await fallback.requestDevice();adapter=fallback;}
        if (gen !== this.generation) {
            device.destroy();
            throw Error('Initialization cancelled');
        }
        this.adapter = adapter;
        this.device = device;
        this.info = this.adapter.info;
        this.format = navigator.gpu.getPreferredCanvasFormat();
        this.context = this.canvas.getContext('webgpu');
        if (!this.context) {
            this.dispose();
            throw Error('无法创建 WebGPU Canvas');
        }
        this.context.configure({ device, format: this.format, alphaMode: 'opaque' });
        device.addEventListener('uncapturederror', e => {
            if (gen === this.generation)
                this.onError(e.error);
        });
        device.lost.then(info => {
            if (gen === this.generation && info.reason !== 'destroyed')
                this.onLost(info);
        });
        this.resize();
        return this;
    }
    resize() {
        if (!this.device)
            return false;
        const rect = this.canvas.getBoundingClientRect(), dpr = Math.min(this.maxDpr, window.devicePixelRatio || 1), max = this.device.limits.maxTextureDimension2D;
        let w = Math.max(1, Math.round(rect.width * dpr)), h = Math.max(1, Math.round(rect.height * dpr)), scale = Math.min(1, max / w, max / h);
        w = Math.max(1, Math.floor(w * scale));
        h = Math.max(1, Math.floor(h * scale));
        const changed = w !== this.canvas.width || h !== this.canvas.height;
        if (changed) {
            this.canvas.width = w;
            this.canvas.height = h;
        }
        return changed;
    }
    dispose() {
        this.generation++;
        try{this.context?.unconfigure();}catch{}
        try{this.device?.destroy();}catch{}
        this.context = null;
        this.device = null;
        this.adapter = null;
    }
}
