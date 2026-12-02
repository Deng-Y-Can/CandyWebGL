import {GPUDriven,GPUChunkCommands} from '../gpu-driven/driver.js';
import {PostProcessor} from './post.js';
import {studioEnvironment,rgbaHalf} from '../materials/hdr.js';
import {RenderGraph} from './render-graph.js';
import {buildRenderQueue} from './render-queue.js';
import {ReadbackPool,RenderTargetPool} from '../core/resource-pool.js';
import {MipmapGenerator,mipLevelCount} from '../performance/mipmap.js';
import { M4, V3 } from '../math/math.js';
import { ResourceManager, PipelineManager } from '../core/resources.js';
import { Mesh } from '../scene/scene.js';
import { boxLines } from '../geometry/geometry.js';
import { buildChunks, intersectsFrustum, chooseLOD, lodIndices, compactPointLOD } from '../performance/spatial.js';
import { ChunkCache } from '../performance/cache.js';
const UNIFORM_BYTES = 368;
export class Renderer {
    constructor(gpu) {
        this.gpu = gpu;
        this.device = gpu.device;
        this.resources = new ResourceManager(this.device);
        this.pipelines = new PipelineManager(this.device);
        this.readbacks=new ReadbackPool(this.resources);this.targets=new RenderTargetPool(this.resources);
        this.geometryCache = new Map();
        this.performance = {lod:true,meshLOD:false,culling:true,instancing:true,gpuDriven:false,cacheBytes:512*1048576,uploadBytes:24*1048576};
        this.chunks = new ChunkCache(this.resources,this.performance);
        this.gpuDriven=null;this.gpuChunks=null;this.drivenChunks=new Map();this.drivenBatches=new Map();this.instanceSlots=[];this.surfaceTargets=new Map();this.chunkJobs=new Map();this.chunkJobId=0;this.chunkWorker=null;this.onInvalidate=()=>{};this.onError=()=>{};
        this.instanceCursor=0;
        this.instanceCount=0;
        this.culled=0;this.lodDraws=0;
        this.objectCache = new Map();
        this.renderPipelines = new Map();
        this.pickPipelines = new Map();
        this.transparentPipelines = new Map();this.oitPipelines=new Map();this.post=new PostProcessor(this);this.environment=null;this.environmentSource=undefined;this.environmentStrength=0;this.environmentTexture=null;this.hdr=null;this.accum=null;this.reveal=null;
        this.textureCache = new Map();
        this.light = { direction: [.45,.85,.55], intensity: 3, ambient: .32, shadows: true, shadowStrength: .8, shadowSize: 2048 };
        this.shadowSize = 0;this.shadowKey=null;this.shadowIncomplete=false;this.shadowRefs=new WeakMap();this.shadowRefId=0;
        this.shadowMap = null;
        this.lightVP = M4.identity();
        this.clip = {enabled:false,plane:[1,0,0,0]};
        this.width = 0;
        this.height = 0;
        this.depth = null;
        this.pickDepth = null;
        this.pickTexture = null;
        this.pickPositionDepth = null;
        this.selectionBox = null;
        this.selectionGeometry = null;
        this.background = [.065, .085, .115, 1];
        this.stats = {};
        this.disposed = false;
    }
    async initialize() {
        const d = this.device;
        const response = await fetch(new URL('../../shaders/basic.wgsl', import.meta.url));
        if (!response.ok)
            throw Error('WGSL load failed');
        const shader = d.createShaderModule({ label: 'Basic / Picking WGSL', code: await response.text() });
        const info = await shader.getCompilationInfo();
        const errors = info.messages.filter(m => m.type === 'error');
        if (errors.length)
            throw Error(errors.map(m => `${m.lineNum}: ${m.message}`).join('\n'));
        const visibility = GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT;
        this.bindLayout = d.createBindGroupLayout({ entries: [
            { binding:0,visibility,buffer:{type:'uniform',minBindingSize:UNIFORM_BYTES}},
            { binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:'float'}},
            { binding:2,visibility:GPUShaderStage.FRAGMENT,sampler:{type:'filtering'}},
            { binding:3,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:'float'}},
            { binding:4,visibility:GPUShaderStage.FRAGMENT,sampler:{type:'filtering'}},
            { binding:5,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:'float'}},
            { binding:6,visibility:GPUShaderStage.FRAGMENT,sampler:{type:'filtering'}}
        ] });
        this.shadowLayout=d.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:'depth'}},{binding:1,visibility:GPUShaderStage.FRAGMENT,sampler:{type:'comparison'}},{binding:2,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:'float'}},{binding:3,visibility:GPUShaderStage.FRAGMENT,sampler:{type:'filtering'}}]});
        const layout=d.createPipelineLayout({bindGroupLayouts:[this.bindLayout,this.shadowLayout]});
        const objectLayout=d.createPipelineLayout({bindGroupLayouts:[this.bindLayout]});
        const vertex={module:shader,entryPoint:'vsMain',buffers:[{arrayStride:36,attributes:[{shaderLocation:0,offset:0,format:'float32x3'},{shaderLocation:1,offset:12,format:'float32x3'},{shaderLocation:2,offset:24,format:'float32x3'}]},{arrayStride:8,attributes:[{shaderLocation:3,offset:0,format:'float32x2'}]}]};
        for(const topology of ['point-list','line-list','triangle-list']) {
            for(const mode of ['opaque','blend','pick','oit']) {
                const pick=mode==='pick',blend=mode==='blend',oit=mode==='oit';
                const target={format:pick?'r32uint':'rgba16float'};
                if(blend)target.blend={color:{srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha',operation:'add'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'}};
                const oitTargets=[{format:'rgba16float',blend:{color:{srcFactor:'one',dstFactor:'one'},alpha:{srcFactor:'one',dstFactor:'one'}}},{format:'rgba16float',blend:{color:{srcFactor:'zero',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'zero',dstFactor:'one-minus-src-alpha'}}}];
                const pipeline=await this.pipelines.get(`${topology}:${mode}`,{label:`${topology}:${mode}`,layout:pick?objectLayout:layout,vertex,fragment:{module:shader,entryPoint:pick?'fsPick':oit?'fsOIT':'fsMain',targets:pick?[target,{format:'r32float'}]:oit?oitTargets:[target]},primitive:{topology,cullMode:'none'},depthStencil:{format:'depth24plus',depthWriteEnabled:!blend&&!oit,depthCompare:'less-equal'}});
                (pick?this.pickPipelines:oit?this.oitPipelines:blend?this.transparentPipelines:this.renderPipelines).set(topology,pipeline);
            }
        }
        const iv={...vertex,entryPoint:'vsInstanced',buffers:[...vertex.buffers,{arrayStride:128,stepMode:'instance',attributes:Array.from({length:8},(_,i)=>({shaderLocation:4+i,offset:i*16,format:'float32x4'}))}]};
        this.instancePipeline=await this.pipelines.get('instanced',{layout,vertex:iv,fragment:{module:shader,entryPoint:'fsMain',targets:[{format:'rgba16float'}]},primitive:{topology:'triangle-list',cullMode:'none'},depthStencil:{format:'depth24plus',depthWriteEnabled:true,depthCompare:'less-equal'}});
        this.shadowPipeline=await this.pipelines.get('shadow',{layout:objectLayout,vertex:{...vertex,entryPoint:'vsShadow'},fragment:{module:shader,entryPoint:'fsShadow',targets:[]},primitive:{topology:'triangle-list',cullMode:'none'},depthStencil:{format:'depth24plus',depthWriteEnabled:true,depthCompare:'less',depthBias:1,depthBiasSlopeScale:1}});
        this.mipmap=new MipmapGenerator(d);await this.mipmap.initialize();
        this.defaultSampler=d.createSampler({magFilter:'linear',minFilter:'linear',addressModeU:'repeat',addressModeV:'repeat'});
        this.shadowSampler=d.createSampler({compare:'less-equal',magFilter:'linear',minFilter:'linear',addressModeU:'clamp-to-edge',addressModeV:'clamp-to-edge'});
        this.whiteTexture=this.resources.texture('Default white',1,1,'rgba8unorm-srgb',GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST);
        this.whiteLinear=this.resources.texture('Default MR',1,1,'rgba8unorm',GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST);
        for(const t of [this.whiteTexture,this.whiteLinear])d.queue.writeTexture({texture:t},new Uint8Array([255,255,255,255]),{bytesPerRow:4},[1,1,1]);
        this.envSampler=d.createSampler({magFilter:'linear',minFilter:'linear',mipmapFilter:'linear',addressModeU:'repeat',addressModeV:'clamp-to-edge'});
        this.postDummy=this.resources.texture('Unused OIT binding',1,1,'rgba16float',GPUTextureUsage.TEXTURE_BINDING,8);
        this.envDefault=studioEnvironment();this.updateEnvironment(null);await this.post.initialize();
    }
    updateEnvironment(source){if(this.environmentTexture&&this.environmentSource===source)return;const src=source??this.envDefault,w=src.width,h=src.height;if(w>(this.device.limits.maxTextureDimension2D??8192)||h>(this.device.limits.maxTextureDimension2D??8192))throw Error('HDR 超过设备纹理尺寸限制');const levels=mipLevelCount(w,h),next=this.resources.texture('HDR environment',w,h,'rgba16float',GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT,8,levels);try{this.device.queue.writeTexture({texture:next},rgbaHalf(src.data),{bytesPerRow:w*8},[w,h,1]);this.mipmap.generate(next,'rgba16float',levels);}catch(e){this.resources.release(next);throw e;}this.resources.release(this.environmentTexture);this.environmentTexture=next;this.environmentSource=source;if(this.shadowMap)this.updateShadowBind();}
    updateShadowBind(){this.shadowBind=this.device.createBindGroup({layout:this.shadowLayout,entries:[{binding:0,resource:this.shadowMap.createView()},{binding:1,resource:this.shadowSampler},{binding:2,resource:this.environmentTexture.createView()},{binding:3,resource:this.envSampler}]});}
    textureResource(source,linear=false) {
        if(!source?.image)return {view:(linear?this.whiteLinear:this.whiteTexture).createView(),sampler:this.defaultSampler};
        let entry=this.textureCache.get(source);if(!entry){entry={};this.textureCache.set(source,entry);}
        const key=linear?'linear':'srgb';if(!entry[key]){
            const im=source.image,w=im.width,h=im.height;
            if(w>this.device.limits.maxTextureDimension2D||h>this.device.limits.maxTextureDimension2D)throw Error(`Texture exceeds device limits: ${source.name}`);
            const format=linear?'rgba8unorm':'rgba8unorm-srgb',levels=mipLevelCount(w,h);
            const texture=this.resources.texture(source.name||'Image',w,h,format,GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT,4,levels);
            try{this.device.queue.copyExternalImageToTexture({source:im},{texture,premultipliedAlpha:false,colorSpace:'srgb'},[w,h]);this.mipmap.generate(texture,format,levels);}catch(e){this.resources.release(texture);throw e;}
            entry[key]={texture,view:texture.createView(),sampler:this.device.createSampler({mipmapFilter:'linear',...source.sampler})};
        }return entry[key];
    }
    shadowSignature(meshes){
        const id=x=>{if(!x)return 0;if(!this.shadowRefs.has(x))this.shadowRefs.set(x,++this.shadowRefId);return this.shadowRefs.get(x);};
        return JSON.stringify([this.light.shadows,this.light.shadowSize,this.light.direction,this.clip,this.streamBoundsKey,meshes.filter(m=>!m.helper&&!m.streamTile).map(m=>[m.id,id(m.geometry),Array.from(m.worldMatrix),m.material.castShadow,m.material.mode,m.material.opacity,m.color[3],m.material.alphaCutoff,id(m.material.baseTexture)])]);
    }
    ensureShadow(scene) {
        const size=Math.min(this.device.limits.maxTextureDimension2D||2048,this.light.shadowSize);
        if(size!==this.shadowSize){this.resources.release(this.shadowMap);this.shadowSize=size;this.shadowMap=this.resources.texture('Directional shadow',size,size,'depth24plus',GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING);this.updateShadowBind();}
        const b=scene.bounds();const center=b?.center??[0,0,0],radius=Math.max(.5,b?.radius??1),dir=V3.norm(this.light.direction);const eye=V3.add(center,V3.scale(V3.len(dir)>0?dir:[0,1,0],radius*2.5));
        this.lightVP=M4.mul(M4.ortho(radius*2.2,1,.01,radius*5),M4.lookAt(eye,center));
    }
    withSurface(view,fn){
        const keys=['width','height','depth','pickDepth','pickTexture','pickPositionDepth','hdr','accum','reveal'],old=Object.fromEntries(keys.map(k=>[k,this[k]])),gpu=this.gpu;
        const next=this.surfaceTargets.get(view)??{width:0,height:0,depth:null,pickDepth:null,pickTexture:null,pickPositionDepth:null,hdr:null,accum:null,reveal:null};
        Object.assign(this,next);this.gpu={...gpu,canvas:view.canvas,context:view.context};
        try{return fn();}finally{this.surfaceTargets.set(view,Object.fromEntries(keys.map(k=>[k,this[k]])));Object.assign(this,old);this.gpu=gpu;}
    }
    releaseSurface(view){const r=this.surfaceTargets.get(view);if(r){for(const k of ['depth','pickDepth','pickTexture','pickPositionDepth','hdr','accum','reveal'])this.targets.release(r[k]);this.surfaceTargets.delete(view);}}
    resize() {
        const { width: w, height: h } = this.gpu.canvas;
        if (w === this.width && h === this.height && this.depth)
            return;
        for (const r of [this.depth, this.pickDepth, this.pickTexture,this.pickPositionDepth,this.hdr,this.accum,this.reveal])
            this.targets.release(r);
        this.width = w;
        this.height = h;
        this.depth = null;this.pickDepth=null;this.pickTexture=null;this.pickPositionDepth=null;
        this.depth = this.targets.acquire('Main depth', w, h, 'depth24plus', GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING);
        const usage=GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_SRC;this.hdr=this.targets.acquire('HDR color',w,h,'rgba16float',usage);this.accum=this.reveal=null;
        this.pickDepth = null;
        this.pickTexture = null;
        this.pickPositionDepth = null;
    }
    ensurePickTargets() {
        if (!this.pickTexture||!this.pickDepth||!this.pickPositionDepth) {
            for(const t of [this.pickDepth,this.pickTexture,this.pickPositionDepth])this.targets.release(t);this.pickDepth=this.pickTexture=this.pickPositionDepth=null;
            this.pickDepth = this.targets.acquire('Picking depth', this.width, this.height, 'depth24plus', GPUTextureUsage.RENDER_ATTACHMENT);
            this.pickTexture = this.targets.acquire('Picking IDs', this.width, this.height, 'r32uint', GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC);
            this.pickPositionDepth = this.targets.acquire('Picking hit depth', this.width, this.height, 'r32float', GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC);
        }
    }
    buildGeometry(geo,entry,max){
        const install=parts=>{entry.parts=parts.map(p=>({...p,gpu:null,levels:new Map()}));entry.building=false;};
        const size=geo.vertices.byteLength+geo.uvs.byteLength+(geo.indices?.byteLength??0);
        if(size<8*1048576||typeof Worker==='undefined'||this.workerUnavailable){install(buildChunks(geo,max));return;}
        try{
            if(!this.chunkWorker){const worker=new Worker(new URL('../workers/chunk-worker.js',import.meta.url),{type:'module'});this.chunkWorker=worker;
                worker.onmessage=e=>{const job=this.chunkJobs.get(e.data.id);if(!job)return;this.chunkJobs.delete(e.data.id);if(this.geometryCache.get(job.geo)!==job.entry)return;try{if(e.data.error)throw Error(e.data.error);job.install(e.data.parts);}catch(err){job.entry.building=false;this.onError(err);}this.onInvalidate();};
                worker.onerror=e=>{worker.terminate();if(this.chunkWorker===worker)this.chunkWorker=null;for(const job of this.chunkJobs.values()){job.entry.building=false;this.geometryCache.delete(job.geo);}this.chunkJobs.clear();this.workerUnavailable=true;this.onError(Error('空间分块 Worker 不可用，将回退至主线程：'+e.message));this.onInvalidate();};}
            if(this.workerUnavailable){install(buildChunks(geo,max));return;}
            const id=++this.chunkJobId;entry.jobId=id;entry.building=true;this.chunkJobs.set(id,{geo,entry,install});this.chunkWorker.postMessage({id,geometry:geo,maxBytes:max});
        }catch(e){if(entry.jobId)this.chunkJobs.delete(entry.jobId);entry.building=false;install(buildChunks(geo,max));}
    }
    meshResources(mesh) {
        let g = this.geometryCache.get(mesh.geometry);
        if(!g){const geo=mesh.geometry,max=Math.min(8*1048576,this.device.limits.maxBufferSize);g={parts:[],building:false};this.geometryCache.set(geo,g);try{if(mesh.streamTile&&geo.vertices.byteLength<=this.device.limits.maxBufferSize&&geo.uvs.byteLength<=this.device.limits.maxBufferSize){g.parts=[{...geo,gpu:null,levels:new Map()}];}else this.buildGeometry(geo,g,max);}catch(e){this.geometryCache.delete(geo);throw e;}}
        let o = this.objectCache.get(mesh);
        if (!o) {
            const buffer = this.resources.buffer(`Object ${mesh.id}`, UNIFORM_BYTES, GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST);
            o = { buffer, bind:null, base:undefined, mr:undefined, data:new ArrayBuffer(UNIFORM_BYTES) };
            this.objectCache.set(mesh, o);
        }
        const base=mesh.material.baseTexture,mr=mesh.material.metallicRoughnessTexture,normal=mesh.material.normalTexture;
        if(!o.bind||o.base!==base||o.mr!==mr||o.normal!==normal){const b=this.textureResource(base),m=this.textureResource(mr,true),n=this.textureResource(normal,true);o.bind=this.device.createBindGroup({layout:this.bindLayout,entries:[{binding:0,resource:{buffer:o.buffer}},{binding:1,resource:b.view},{binding:2,resource:b.sampler},{binding:3,resource:m.view},{binding:4,resource:m.sampler},{binding:5,resource:n.view},{binding:6,resource:n.sampler}]});o.base=base;o.mr=mr;o.normal=normal;}
        return { g, o };
    }
    collect(scene, selected) {
        scene.updateWorld();
        const all = [], visible = [];
        scene.traverse(m => {
            if (m.geometry)
                all.push(m);
        });
        scene.traverse(m => {
            if (m.geometry)
                visible.push(m);
        }, true);
        if (selected?.geometry && visible.includes(selected)) {
            if (!this.selectionBox || this.selectionGeometry !== selected.geometry) {
                this.selectionGeometry = selected.geometry;
                this.selectionBox = new Mesh('Selection bounds', boxLines(selected.geometry.bounds), [.35, .8, 1, 1]);
                this.selectionBox.helper = true;
                this.selectionBox.pickable = false;
            }
            this.selectionBox.worldMatrix = selected.worldMatrix;
            all.push(this.selectionBox);
            visible.push(this.selectionBox);
        }
        else {
            this.selectionBox = null;
            this.selectionGeometry = null;
        }
        const keep = new Set(all), geos = new Set(all.map(m => m.geometry));
        for (const [m, r] of this.objectCache)
            if (!keep.has(m)) {
                this.resources.release(r.buffer);
                this.objectCache.delete(m);
            }
        for (const [g, r] of this.geometryCache)
            if (!geos.has(g)) {
                for(const p of r.parts){this.chunks.release(p);for(const l of p.pointLODs?.values()??[])this.chunks.release(l);}
                if(r.jobId)this.chunkJobs.delete(r.jobId);
                this.geometryCache.delete(g);
            }
        const textures=new Set(all.flatMap(m=>[m.material.baseTexture,m.material.metallicRoughnessTexture,m.material.normalTexture]));
        for(const [t,r] of this.textureCache)if(!textures.has(t)){for(const v of Object.values(r))this.resources.release(v.texture);this.textureCache.delete(t);}
        return visible;
    }
    writeUniform(m,o,camera,alphaMode,instanced=false){
        const vp=camera.vp,mat=m.material;
        const f = new Float32Array(o.data);
            f.set(instanced?vp:M4.mul(vp, m.worldMatrix), 0);
            f.set(M4.transpose(M4.inverse(m.worldMatrix) || M4.identity()), 16);
            f.set(m.worldMatrix,32);f.set(this.lightVP,48);f.set(m.color,64);
            f.set([mat.metallic,mat.roughness,mat.opacity,mat.alphaCutoff],68);
            f.set([...camera.eye,this.environmentStrength],72);f.set([...this.light.direction,this.light.intensity],76);f.set([this.light.ambient,this.light.shadowStrength,this.clip.enabled&&!m.helper?1:0,mat.normalTexture?(mat.normalStrength??1):0],80);f.set(this.clip.plane,88);
            const flags=new Uint32Array(o.data,336,4);flags[0]=m.id;flags[1]=m.geometry.topology==='triangle-list'&&!mat.unlit?1:0;flags[2]=alphaMode;flags[3]=this.light.shadows&&mat.receiveShadow&&!m.helper?1:0;
            this.device.queue.writeBuffer(o.buffer,0,o.data);
    }
    readyParts(m,g,camera,mode){
        const matrix=M4.mul(mode==='shadow'?this.lightVP:camera.vp,m.worldMatrix),parts=[];
        for(const p of g.parts){
            if(mode!=='instance'&&this.performance.culling&&!m.helper&&!intersectsFrustum(p.bounds,matrix)){if(mode==='color')this.culled++;continue;}
            // Pick the same LOD as the color view; shadow stays full-resolution.
            const level=mode==='shadow'||mode==='instance'?0:chooseLOD(p,matrix,this.width,this.height,this.performance,m);
            let r,actual=level;
            if(p.topology==='point-list'){
                p.pointLODs??=new Map();const get=l=>l===0?p:p.pointLODs.get(l);
                if(level&&!get(level)&&mode!=='pick')p.pointLODs.set(level,compactPointLOD(p,level));
                const target=get(level);if(target&&(mode!=='pick'||target.gpu?.levels.has(0)))r=this.chunks.prepare(target,0,target.indices,mode==='pick');
                // While finer data uploads, keep displaying a resident level instead of a hole.
                if(!r)for(const l of [level+1,level+2,level-1,level-2]){if(l<0||l>2)continue;const f=get(l);if(f?.gpu?.levels.has(0)){r=this.chunks.prepare(f,0,f.indices,true);actual=l;break;}}
            }else{
                if(!p.levels.has(level))p.levels.set(level,lodIndices(p,level));
                if(mode==='pick'&&!p.gpu?.levels.has(level))continue;
                r=this.chunks.prepare(p,level,p.levels.get(level),mode==='pick');
            }
            if(r){parts.push(r);if(actual&&mode==='color')this.lodDraws++;}
        }return parts;
    }
    drawParts(pass,parts,instances=1){let count=0;for(const part of parts){pass.setVertexBuffer(0,part.vertex);pass.setVertexBuffer(1,part.uv);if(part.index){pass.setIndexBuffer(part.index,'uint32');pass.drawIndexed(part.count,instances);}else pass.draw(part.count,instances);count+=part.count*instances;}return count;}
    instanceGroups(meshes){
        const groups=new Map(), ids=new Map(), id=v=>{if(!v)return 0;if(!ids.has(v))ids.set(v,ids.size+1);return ids.get(v);};
        for(const m of meshes){const a=m.material;if(m.helper||m===this.performance.selected||m.geometry.topology!=='triangle-list'||m.geometry.count>10000||(this.performance.meshLOD&&!this.performance.gpuDriven)||a.mode!=='opaque'||a.opacity<.999||m.color[3]<.999)continue;
            const key=JSON.stringify([id(m.geometry),m.color,a.metallic,a.roughness,a.opacity,a.alphaCutoff,a.unlit,a.receiveShadow,id(a.baseTexture),id(a.metallicRoughnessTexture),id(a.normalTexture),a.normalStrength]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(m);}
        return [...groups.values()].filter(g=>g.length>=2);
    }
    async enableGPUDriven(){if(this.gpuDriven?.pipeline)return;if(this.drivenInit)return this.drivenInit;const driver=new GPUDriven(this.resources);this.drivenInit=(async()=>{try{await driver.initialize();const chunks=new GPUChunkCommands(this.resources);await chunks.initialize();if(this.disposed)throw Error('Renderer disposed');this.gpuDriven=driver;this.gpuChunks=chunks;}catch(e){driver.dispose();throw e;}finally{this.drivenInit=null;}})();return this.drivenInit;}
    prepareDriven(encoder,meshes,camera){
        this.drivenBatches.clear();this.drivenChunks.clear();this.gpuDriven?.begin();if(!this.performance.gpuDriven||!this.gpuDriven?.pipeline)return;const grouped=new Set();
        for(const group of this.performance.instancing?this.instanceGroups(meshes):[]){
            const m=group[0],{g}=this.meshResources(m);if(g.parts.length!==1)continue;const p=g.parts[0];if(!p.indices)continue;
            const lod=this.performance.lod&&this.performance.meshLOD&&!m.material.baseTexture&&!m.material.metallicRoughnessTexture&&!m.material.normalTexture;
            const parts=[];for(let l=0;l<3;l++){const level=lod?l:0;if(!p.levels.has(level))p.levels.set(level,lodIndices(p,level));parts.push(this.chunks.prepare(p,level,p.levels.get(level)));}
            if(parts.some(p=>!p))continue;const b=this.gpuDriven.prepare(encoder,group,parts,camera,this.width,this.height,{culling:this.performance.culling,lod});if(b){this.drivenBatches.set(m,b);for(const member of group)grouped.add(member);}
        }
        const jobs=[];for(const m of meshes){if(grouped.has(m)||m.helper||m.streamTile||m===this.performance.selected)continue;const {g}=this.meshResources(m);if(!g.parts.length||jobs.length+g.parts.length>this.gpuChunks.maxJobs)continue;
            const entries=[];let complete=true;const mvp=M4.mul(camera.vp,m.worldMatrix);
            for(const p of g.parts){const lod=this.performance.lod&&(p.topology==='point-list'||(p.topology==='triangle-list'&&this.performance.meshLOD))&&!m.material.baseTexture&&!m.material.metallicRoughnessTexture&&!m.material.normalTexture&&(p.indices?.length??p.count)>=1000;
                const parts=[];for(let l=0;l<3;l++){const level=lod?l:0;let r;if(p.topology==='point-list'&&level){p.pointLODs??=new Map();if(!p.pointLODs.has(level))p.pointLODs.set(level,compactPointLOD(p,level));const q=p.pointLODs.get(level);r=this.chunks.prepare(q,0,q.indices);}else{if(!p.levels.has(level))p.levels.set(level,lodIndices(p,level));r=this.chunks.prepare(p,level,p.levels.get(level));}parts.push(r);}
                if(parts.some(p=>!p)){complete=false;break;}entries.push({parts,bounds:p.bounds,mvp,width:this.width,height:this.height,culling:this.performance.culling,lod});}
            if(complete&&entries.length){jobs.push(...entries);this.drivenChunks.set(m,entries);}
        }this.gpuChunks.encode(encoder,jobs);
    }
    drawDriven(pass,group,camera,batch){
        const m=group[0];let slot=this.instanceSlots[this.instanceCursor++];if(!slot){slot={buffer:this.resources.buffer('Driven uniform',UNIFORM_BYTES,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST),data:new ArrayBuffer(UNIFORM_BYTES)};this.instanceSlots.push(slot);}
        this.writeUniform(m,slot,camera,0,true);const b=this.textureResource(m.material.baseTexture),r=this.textureResource(m.material.metallicRoughnessTexture,true),n=this.textureResource(m.material.normalTexture,true);
        slot.bind=this.device.createBindGroup({layout:this.bindLayout,entries:[{binding:0,resource:{buffer:slot.buffer}},{binding:1,resource:b.view},{binding:2,resource:b.sampler},{binding:3,resource:r.view},{binding:4,resource:r.sampler},{binding:5,resource:n.view},{binding:6,resource:n.sampler}]});
        pass.setPipeline(this.instancePipeline);pass.setBindGroup(0,slot.bind);pass.setBindGroup(1,this.shadowBind);this.drivenCandidates+=batch.n;return {calls:this.gpuDriven.draw(pass,batch),triangles:0};
    }
    drawInstances(pass,group,camera){
        const driven=this.drivenBatches.get(group[0]);if(driven)return this.drawDriven(pass,group,camera,driven);
        const m=group[0],visible=group.filter(x=>!this.performance.culling||intersectsFrustum(x.geometry.bounds,M4.mul(camera.vp,x.worldMatrix)));
        if(!visible.length)return {calls:0,triangles:0};
        const {g}=this.meshResources(m);const parts=this.readyParts(m,g,camera,'instance');
        if(!parts.length)return {calls:0,triangles:0};
        const limit=Math.max(1,Math.floor(this.device.limits.maxBufferSize/128));let calls=0,triangles=0;
        for(let i=0;i<visible.length;i+=limit){const batch=visible.slice(i,i+limit),size=batch.length*128;let slot=this.instanceSlots[this.instanceCursor++];
            if(!slot){slot={buffer:this.resources.buffer('Instance uniform',UNIFORM_BYTES,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST),data:new ArrayBuffer(UNIFORM_BYTES)};this.instanceSlots.push(slot);}
            if(!slot.instances||slot.capacity<size){this.resources.release(slot.instances);slot.capacity=size;slot.instances=this.resources.buffer('Instance matrices',size,GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST);}
            const a=new Float32Array(batch.length*32);for(let j=0;j<batch.length;j++){a.set(batch[j].worldMatrix,j*32);a.set(M4.transpose(M4.inverse(batch[j].worldMatrix)||M4.identity()),j*32+16);}
            this.device.queue.writeBuffer(slot.instances,0,a);this.writeUniform(m,slot,camera,0,true);
            const b=this.textureResource(m.material.baseTexture),r=this.textureResource(m.material.metallicRoughnessTexture,true),n=this.textureResource(m.material.normalTexture,true);
            slot.bind=this.device.createBindGroup({layout:this.bindLayout,entries:[{binding:0,resource:{buffer:slot.buffer}},{binding:1,resource:b.view},{binding:2,resource:b.sampler},{binding:3,resource:r.view},{binding:4,resource:r.sampler},{binding:5,resource:n.view},{binding:6,resource:n.sampler}]});
            pass.setPipeline(this.instancePipeline);pass.setBindGroup(0,slot.bind);pass.setBindGroup(1,this.shadowBind);pass.setVertexBuffer(2,slot.instances);triangles+=this.drawParts(pass,parts,batch.length)/3;calls+=parts.length;this.instanceCount+=batch.length;
        }return {calls,triangles};
    }
    draw(pass, meshes, camera, mode = "color") {
        const pick=mode==='pick',shadow=mode==='shadow',oit=mode==='oit',vp=camera.vp;
        let calls = 0, triangles = 0, lines = 0, points = 0;
        const groups=mode==='color'&&this.performance.instancing?this.instanceGroups(meshes).filter(g=>this.drivenBatches.has(g[0])||(!this.performance.meshLOD&&!g.some(m=>this.drivenChunks.has(m)))):[],batched=new Set(groups.flat());
        for(const group of groups){const r=this.drawInstances(pass,group,camera);calls+=r.calls;triangles+=r.triangles;}
        for (const m of meshes) {
            if(batched.has(m))continue;
            const driven=mode==='color'?this.drivenChunks.get(m):null;
            if(!driven&&this.performance.culling&&!m.helper&&!intersectsFrustum(m.geometry.bounds,M4.mul(shadow?this.lightVP:vp,m.worldMatrix))){if(mode==='color')this.culled++;continue;}
            const mat=m.material, alphaMode=mat.mode==='mask'?1:mat.mode==='blend'||mat.opacity<.999||m.color[3]<.999?2:0;
            if (shadow && (m.helper||!mat.castShadow||m.geometry.topology!=='triangle-list'||alphaMode===2))continue;
            if (pick && (!m.pickable||!this.geometryCache.has(m.geometry)))
                continue;
            const { g, o } = this.meshResources(m);
            const parts=driven?null:this.readyParts(m,g,camera,mode);if(!driven&&!parts.length)continue;
            this.writeUniform(m,o,camera,alphaMode);
            pass.setPipeline(shadow?this.shadowPipeline:(pick?this.pickPipelines:oit?this.oitPipelines:alphaMode===2?this.transparentPipelines:this.renderPipelines).get(m.geometry.topology));
            pass.setBindGroup(0,o.bind);if(!pick&&!shadow)pass.setBindGroup(1,this.shadowBind);
            if(driven){calls+=this.gpuChunks.draw(pass,driven);this.drivenCandidates+=driven.length;continue;}
            const count=this.drawParts(pass,parts);calls+=parts.length;
            if (m.geometry.topology === 'triangle-list')
                triangles += count / 3;
            else if (m.geometry.topology === 'line-list')
                lines += count / 2;
            else
                points += count;
        }
        return { calls, triangles, lines, points };
    }
    render(scene, camera, selected, {secondary=false}={}) {
        if (this.disposed)
            return;
        this.resize();
        if(!secondary)this.chunks.begin();this.instanceCursor=0;this.instanceCount=0;this.culled=0;this.lodDraws=0;this.performance.selected=selected;this.drivenCandidates=0;
        camera.aspect = this.width / this.height;
        if(scene.clip)this.clip=scene.clip;
        this.updateEnvironment(scene.environment??null);this.environmentStrength=scene.environmentStrength??0;
        const meshes = this.collect(scene, selected);
        const encoder = this.device.createCommandEncoder({ label: 'Frame' });
        const graph=new RenderGraph();let stats;
        graph.add('shadow',{writes:['shadow'],run:()=>{
            if(!secondary){this.streamBoundsKey=scene.streamBounds;const key=this.shadowSignature(meshes);const dirty=!this.shadowMap||this.shadowKey!==key||this.shadowIncomplete;
                if(dirty){this.ensureShadow(scene);this.shadowKey=key;
                    if(this.light.shadows){const p=encoder.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:this.shadowMap.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'store'}});this.draw(p,meshes,camera,'shadow');p.end();this.shadowIncomplete=this.chunks.pending||[...this.geometryCache.values()].some(g=>g.building);}
                    else this.shadowIncomplete=false;
                }
            }else if(!this.shadowMap)this.ensureShadow(scene);
        }});
        graph.add('compute',{writes:['particles'],enabled:!secondary&&!!this.particles,run:()=>this.particles.encode(encoder,camera,this.width,this.height)});
        const queue=buildRenderQueue(meshes,camera,this.selectionBox),oit=this.post.settings.oit&&queue.transparent.length>0;
        if(oit&&!this.accum){const usage=GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_SRC;this.accum=this.targets.acquire('OIT accum',this.width,this.height,'rgba16float',usage);this.reveal=this.targets.acquire('OIT reveal',this.width,this.height,'rgba16float',usage);}else if(!oit&&this.accum){this.targets.release(this.accum);this.targets.release(this.reveal);this.accum=this.reveal=null;}
        const clear=this.background.slice(0,3).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).concat(1);
        graph.add('gpu-driven',{reads:['shadow'],writes:['indirect'],enabled:!!this.gpuDriven?.pipeline&&this.performance.gpuDriven,run:()=>this.prepareDriven(encoder,queue.opaque,camera)});
        if(!this.performance.gpuDriven||!this.gpuDriven?.pipeline){this.drivenBatches.clear();this.drivenChunks.clear();this.gpuDriven?.begin();this.gpuChunks?.disposeBuffers();}
        graph.add('color',{reads:['shadow','particles','indirect'],writes:['color','depth'],run:()=>{
            const pass=encoder.beginRenderPass({colorAttachments:[{view:this.hdr.createView(),clearValue:clear,loadOp:'clear',storeOp:'store'}],depthStencilAttachment:{view:this.depth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'store'}});
            stats=this.draw(pass,oit?[...queue.opaque,...queue.overlay]:queue.ordered,camera);
            if(this.particles&&!secondary){const n=this.particles.draw(pass);stats.particles=n;if(n)stats.calls++;}pass.end();
        }});
        graph.add('oit',{reads:['depth'],writes:['accum','reveal'],enabled:oit,run:()=>{
            const pass=encoder.beginRenderPass({colorAttachments:[{view:this.accum.createView(),clearValue:[0,0,0,0],loadOp:'clear',storeOp:'store'},{view:this.reveal.createView(),clearValue:[1,1,1,1],loadOp:'clear',storeOp:'store'}],depthStencilAttachment:{view:this.depth.createView(),depthLoadOp:'load',depthStoreOp:'store'}});
            if(oit){const t=this.draw(pass,queue.transparent,camera,'oit');for(const k of ['calls','triangles','lines','points'])stats[k]+=t[k];}pass.end();
        }});
        graph.add('post',{reads:['color','depth','accum','reveal'],writes:['canvas'],run:()=>this.post.draw(encoder,camera,{hdr:this.hdr,depth:this.depth,accum:this.accum??this.postDummy,reveal:this.reveal??this.postDummy},this.gpu.context.getCurrentTexture().createView(),oit)});
        const passes=graph.execute();
        stats.passes=passes;stats.poolBytes=this.readbacks.idleBytes+this.targets.idleBytes;stats.poolHits=this.readbacks.hits+this.targets.hits;
        this.device.queue.submit([encoder.finish()]);this.gpuDriven?.end();this.drivenBatches.clear();this.drivenChunks.clear();
        for(const slot of this.instanceSlots.splice(this.instanceCursor)){this.resources.release(slot.instances);this.resources.release(slot.buffer);}
        // Idle geometry eviction is performed once all views have submitted.
        if(!this.deferEviction)this.chunks.evict(this.performance.cacheBytes);
        this.stats = { ...stats, bytes: this.resources.bytes, objects: meshes.filter(m => !m.helper).length, instances:this.instanceCount, drivenCandidates:this.drivenCandidates, culled:this.culled,lodDraws:this.lodDraws,chunkBytes:this.chunks.bytes,chunkCount:this.chunks.live.size,pending:this.chunks.pending,building:[...this.geometryCache.values()].filter(g=>g.building).length };
        return this.stats;
    }
    async pick(scene, camera, clientX, clientY, withPosition=false) {
        if (this.disposed)
            return 0;
        this.resize();
        camera.aspect = this.width / this.height;
        const rect = this.gpu.canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0 || clientX < rect.left || clientX >= rect.right || clientY < rect.top || clientY >= rect.bottom)
            return 0;
        const x = Math.min(this.width - 1, Math.floor((clientX - rect.left) * this.width / rect.width)), y = Math.min(this.height - 1, Math.floor((clientY - rect.top) * this.height / rect.height));
        this.ensurePickTargets();
        this.chunks.begin();
        if(scene.clip)this.clip=scene.clip;
        const inverseVP=withPosition?M4.inverse(camera.vp):null, width=this.width,height=this.height;
        const radius = Math.max(1, Math.min(5, Math.round(2 * this.width / rect.width)));
        const left = Math.max(0, x - radius), top = Math.max(0, y - radius), rw = Math.min(this.width, x + radius + 1) - left, rh = Math.min(this.height, y + radius + 1) - top;
        const meshes = [];
        scene.updateWorld();
        scene.traverse(m => {
            if (m.geometry && m.pickable)
                meshes.push(m);
        }, true);
        const read = this.readbacks.acquire(256 * rh, GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ);
        let depthRead=null,reusable=false;
        try {
            if(withPosition)depthRead=this.readbacks.acquire(256*rh,GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ);
            const encoder = this.device.createCommandEncoder({ label: 'Picking' });
            const pass = encoder.beginRenderPass({ colorAttachments: [{ view: this.pickTexture.createView(), clearValue: { r: 0, g: 0, b: 0, a: 0 }, loadOp: 'clear', storeOp: 'store' },{view:this.pickPositionDepth.createView(),clearValue:{r:1,g:0,b:0,a:0},loadOp:'clear',storeOp:'store'}], depthStencilAttachment: { view: this.pickDepth.createView(), depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'discard' } });
            this.draw(pass, meshes, camera, "pick");
            pass.end();
            encoder.copyTextureToBuffer({ texture: this.pickTexture, origin: [left, top, 0] }, { buffer: read, bytesPerRow: 256 }, [rw, rh, 1]);
            if(depthRead)encoder.copyTextureToBuffer({texture:this.pickPositionDepth,origin:[left,top,0]},{buffer:depthRead,bytesPerRow:256},[rw,rh,1]);
            this.device.queue.submit([encoder.finish()]);
            await Promise.all([read.mapAsync(GPUMapMode.READ),...(depthRead?[depthRead.mapAsync(GPUMapMode.READ)]:[])]);
            const ids = new Uint32Array(read.getMappedRange());
            let id = 0, best = Infinity, hitRow=0,hitCol=0;
            for (let row = 0; row < rh; row++)
                for (let col = 0; col < rw; col++) {
                    const v = ids[row * 64 + col], dist = (left + col - x) ** 2 + (top + row - y) ** 2;
                    if (v && dist < best) {
                        id = v;
                        best = dist;hitRow=row;hitCol=col;
                    }
                }
            read.unmap();
            if(!withPosition){reusable=true;return id;}
            const z=new Float32Array(depthRead.getMappedRange())[hitRow*64+hitCol];depthRead.unmap();reusable=true;
            if(!id||!inverseVP||!Number.isFinite(z)||z<0||z>1)return null;
            const point=M4.point(inverseVP,[(left+hitCol+.5)*2/width-1,1-(top+hitRow+.5)*2/height,z]);
            return point.every(Number.isFinite)?{id,point}:null;
        }
        finally {
            this.readbacks.release(read,reusable);this.readbacks.release(depthRead,reusable);
        }
    }
    dispose() {
        if (this.disposed)
            return;
        this.disposed = true;
        this.particles?.dispose();this.gpuDriven?.dispose();this.gpuChunks?.dispose();
        this.chunkWorker?.terminate();this.chunkWorker=null;this.chunkJobs.clear();
        this.chunks.dispose();
        this.readbacks.dispose();this.targets.dispose();
        this.resources.dispose();
        this.pipelines.clear();
        this.geometryCache.clear();
        this.objectCache.clear();
        this.textureCache.clear();this.surfaceTargets.clear();
    }
}
