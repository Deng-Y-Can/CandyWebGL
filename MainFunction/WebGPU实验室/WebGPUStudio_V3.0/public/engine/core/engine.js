import {Timeline} from '../animation/animation.js';
import {normalizePost} from '../render/post.js';
import {OctreeStream} from '../streaming/octree-stream.js';
import { PluginManager } from '../platform/plugins.js';
import { ViewportManager } from '../platform/views.js';
import { GPUContext } from './gpu-context.js';
import { Renderer } from '../render/renderer.js';
import { Scene } from '../scene/scene.js';
import { OrbitCamera } from '../camera/camera.js';
export class Engine extends EventTarget {
    constructor(canvas, options = {}) {
        super();
        this.canvas = canvas;
        this.scene = new Scene();
        this.timeline = new Timeline(this.scene,t=>{this.emit('animation',t);this.invalidate();});
        this.streaming=new OctreeStream(this);this.recoveryTimer=null;this.recoveryAttempts=0;this.autoRecover=options.autoRecover!==false;this.errorLog=[];this.renderFailures=0;this.gpuState="initial";
        this.plugins=new PluginManager(this);this.views=new ViewportManager(this);this.performanceOptions={};
        this.camera = new OrbitCamera();
        this.selected = null;
        this.renderer = null;
        this.ready = false;
        this.pending = 0;
        this.continuous = false;
        this.initializing = null;
        this.disposed = false;
        this.gpu = new GPUContext(canvas, { ...options, onError: e => this.emit('error', e.message || String(e)), onLost: info => this.handleLost(info) });
        this.resizeObserver = new ResizeObserver(() => this.invalidate());
        this.resizeObserver.observe(canvas);
        this.onResize = () => this.invalidate();
        window.addEventListener('resize', this.onResize);
        this.lastRender = 0;
        this.frameIntervals = [];
    }
    emit(name, detail) {
        if(name==='error'){const message=String(detail);const last=this.errorLog.at(-1);if(last?.message===message&&Date.now()-last.time<1000){last.count++;return;}this.errorLog.push({message,time:Date.now(),count:1});if(this.errorLog.length>50)this.errorLog.shift();}
        this.dispatchEvent(new CustomEvent(name, { detail }));
    }
    handleLost(info){if(this.disposed)return;this.ready=false;this.timeline?.pause();this.gpuState='lost';cancelAnimationFrame(this.pending);this.pending=0;this.emit('status',`GPU 设备丢失：${info.message||info.reason}。${this.autoRecover?'自动重试中':'请手动重连'}`);this.scheduleRecovery();}
    scheduleRecovery(){if(!this.autoRecover||this.disposed||this.recoveryTimer!==null||this.recoveryAttempts>=3)return;const delay=500*2**this.recoveryAttempts++;this.recoveryTimer=setTimeout(async()=>{this.recoveryTimer=null;if(this.disposed||this.ready||!this.autoRecover)return;try{await this.initialize(true);}catch{this.scheduleRecovery();}},delay);}
    async initialize(automatic=false) {
        if (this.disposed)
            throw Error('Engine disposed');
        if (this.initializing)
            return this.initializing;
        if(!automatic){clearTimeout(this.recoveryTimer);this.recoveryTimer=null;this.recoveryAttempts=0;}
        this.initializing = this.start();
        try {
            return await this.initializing;
        }
        finally {
            this.initializing = null;
        }
    }
    async start() {
        this.ready = false;cancelAnimationFrame(this.pending);this.pending=0;
        const previous=this.renderer;if(previous)this.savedRenderSettings={light:{...previous.light,direction:[...previous.light.direction]},background:[...previous.background],post:{...previous.post.settings}};
        this.views.invalidateDevice();previous?.dispose();this.renderer=null;this.gpu.dispose();this.gpuState='initializing';
        this.emit('status', '正在初始化 WebGPU…');
        try {
            await this.gpu.initialize();
            this.gpu.renderFormat='rgba16float';const r = new Renderer(this.gpu);
            this.renderer = r;
            r.onInvalidate=()=>this.invalidate();r.onError=e=>this.emit('error',e.message||String(e));
            const device=this.gpu.device;const scoped=typeof device.pushErrorScope==='function';if(scoped)device.pushErrorScope('validation');
            let initError;try{await r.initialize();}catch(e){initError=e;}finally{if(scoped){try{const validation=await device.popErrorScope();if(validation&&!initError)initError=Error(validation.message);}catch(e){initError??=e;}}}if(initError)throw initError;
            Object.assign(r.performance,this.performanceOptions);
            if(r.performance.gpuDriven){try{await r.enableGPUDriven();}catch(e){r.performance.gpuDriven=false;this.performanceOptions.gpuDriven=false;this.emit('error',e.message);}}
            if(this.savedRenderSettings){Object.assign(r.light,this.savedRenderSettings.light);r.background=this.savedRenderSettings.background;Object.assign(r.post.settings,this.savedRenderSettings.post);}
            if(this.gpuState==='lost')throw Error('Device lost during initialization');
            if (this.disposed)
                throw Error('Engine disposed');
            this.ready = true;this.gpuState='ready';this.recoveryAttempts=0;this.renderFailures=0;
            this.emit('status', 'WebGPU Ready');
            this.emit('gpu', { info: this.gpu.info, limits: this.gpu.device.limits });
            this.invalidate();
        }
        catch (e) {
            this.renderer?.dispose();
            this.renderer = null;
            this.gpu.dispose();
            this.ready = false;this.gpuState='failed';
            this.emit('error', e.message);
            throw e;
        }
    }
    invalidate() {
        if (this.pending || !this.ready || this.disposed)
            return;
        this.pending = requestAnimationFrame(t => {
            this.pending = 0;
            this.draw(t);
            if (this.continuous || this.timeline.playing || this.renderer?.particles?.running || this.renderer?.chunks?.pending) this.invalidate();
        });
    }
    /** Enable continuous animation frames, or return to on-demand rendering. */
    setContinuousRendering(enabled) {
        this.continuous = !!enabled;
        this.invalidate();
    }
    draw(t = performance.now()) {
        if (!this.ready || this.disposed)
            return;
        try {
            this.timeline.tick(t);
            this.gpu.resize();
            this.camera.aspect=this.canvas.width/this.canvas.height;const cams=[this.camera];for(const v of this.views.views.values())if(this.views.configure(v)){v.camera.aspect=v.canvas.width/v.canvas.height;cams.push(v.camera);}this.streaming.update(cams);
            const start=performance.now(),r=this.renderer;let stats;
            r.deferEviction=true;
            try{stats=r.render(this.scene,this.camera,this.selected);const views=this.views.render(r);for(const v of views){for(const k of ['calls','triangles','lines','points','instances','culled','lodDraws','drivenCandidates'])stats[k]=(stats[k]||0)+(v[k]||0);}stats.views=1+views.length;}finally{r.deferEviction=false;r.chunks.evict(r.performance.cacheBytes);}
            this.renderFailures=0;stats.streaming=this.streaming.stats;stats.peakBytes=r.resources.peakBytes;stats.resources=r.resources.resources.size;stats.bytes=r.resources.bytes;stats.chunkBytes=r.chunks.bytes;stats.chunkCount=r.chunks.live.size;stats.pending=r.chunks.pending;stats.building=[...r.geometryCache.values()].filter(g=>g.building).length;
            const cpuMs=performance.now()-start;
            let dt = t - this.lastRender;
            if (dt > 0 && dt < 250) {
                this.frameIntervals.push(dt);
                if (this.frameIntervals.length > 30)
                    this.frameIntervals.shift();
            }
            else
                this.frameIntervals = [];
            this.lastRender = t;
            this.emit('frame', { ...stats, cpuMs, fps: this.frameIntervals.length ? 1000 * this.frameIntervals.length / this.frameIntervals.reduce((a, b) => a + b, 0) : null });
        }
        catch (e) {
            this.emit('error', e.message);if(++this.renderFailures>=3){this.ready=false;this.gpuState='failed';this.emit('status','连续渲染异常，已暂停，请重连 GPU');}
        }
    }
    select(obj) {
        if (obj?.helper||obj?.streamTile)
            obj = null;
        if (obj === this.selected)
            return;
        this.selected = obj;
        this.emit('selection', obj);
        this.invalidate();
    }
    configurePost(options={}){if(!this.renderer)throw Error('GPU 尚未初始化');this.renderer.post.settings=normalizePost({...this.renderer.post.settings,...options});this.invalidate();return {...this.renderer.post.settings};}
    configureQuality({maxDpr}={}){if(Number.isFinite(maxDpr))this.gpu.maxDpr=Math.max(.5,Math.min(2,maxDpr));this.invalidate();}
    async configureGPUDriven(enabled=true){const ticket=(this.drivenRequest??0)+1;this.drivenRequest=ticket;const r=this.renderer;if(enabled&&r){await r.enableGPUDriven();}if(ticket!==this.drivenRequest||this.disposed)return;if(r!==this.renderer&&enabled)throw Error('GPU device changed; retry GPU Driven');this.performanceOptions.gpuDriven=!!enabled;if(this.renderer)this.renderer.performance.gpuDriven=!!enabled;this.invalidate();}
    configurePerformance(options={}){
        for(const k of ['lod','meshLOD','culling','instancing'])if(typeof options[k]==='boolean')this.performanceOptions[k]=options[k];
        for(const k of ['cacheBytes','uploadBytes'])if(Number.isFinite(options[k]))this.performanceOptions[k]=Math.max(1048576,Math.min(4*1024**3,Math.floor(options[k])));
        if(this.renderer)Object.assign(this.renderer.performance,this.performanceOptions);this.invalidate();
    }
    async pickInView(view,x,y){if(!this.ready||!this.views.configure(view))return null;const r=this.renderer;const id=await r.withSurface(view,()=>r.pick(this.scene,view.camera,x,y));this.invalidate();return r===this.renderer&&this.ready?this.scene.find(id):null;}
    async pick(x, y) {
        if (!this.ready)
            return null;
        const r = this.renderer;
        this.gpu.resize();
        const id = await r.pick(this.scene, this.camera, x, y);
        this.invalidate();
        return r === this.renderer && this.ready ? this.scene.find(id) : null;
    }
    async pickPosition(x,y) {
        if(!this.ready)return null;
        const r=this.renderer;this.gpu.resize();const hit=await r.pick(this.scene,this.camera,x,y,true);this.invalidate();
        if(!hit||r!==this.renderer||!this.ready)return null;
        const object=this.scene.find(hit.id);return object?{object,point:hit.point}:null;
    }
    fit(obj = this.scene) {
        this.gpu.resize();
        this.camera.aspect = this.canvas.width / this.canvas.height;
        this.camera.fit(this.scene.bounds(obj));
        if(obj===this.scene)this.views.fit();
        this.invalidate();
    }
    changed() {
        this.emit('scenechange', null);
        this.invalidate();
    }
    dispose() {
        this.disposed = true;
        this.timeline.pause();
        this.ready = false;clearTimeout(this.recoveryTimer);this.recoveryTimer=null;this.streaming.close();
        cancelAnimationFrame(this.pending);
        this.pending = 0;
        this.resizeObserver.disconnect();
        window.removeEventListener('resize', this.onResize);
        this.views.dispose();
        void this.plugins.dispose();
        this.renderer?.dispose();
        this.gpu.dispose();
    }
}
