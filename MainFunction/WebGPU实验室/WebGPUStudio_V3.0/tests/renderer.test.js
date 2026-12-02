// Fake GPU checks JS resource ownership and command wiring, not WGSL compilation / GPU correctness.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Renderer } from '../public/engine/render/renderer.js';
import { ResourceManager } from '../public/engine/core/resources.js';
import { Scene, Mesh } from '../public/engine/scene/scene.js';
import { cube, points } from '../public/engine/geometry/geometry.js';
import { OrbitCamera } from '../public/engine/camera/camera.js';
import { readFile } from 'node:fs/promises';
const assign = (name, obj) => Object.defineProperty(globalThis, name, { value: obj, configurable: true, writable: true });
assign('GPUBufferUsage', { VERTEX: 1, INDEX: 2, UNIFORM: 4, COPY_DST: 8, MAP_READ: 16, STORAGE:32, INDIRECT:64, COPY_SRC:128 });
assign('GPUTextureUsage', { RENDER_ATTACHMENT: 1, COPY_SRC: 2, TEXTURE_BINDING: 4, COPY_DST: 8 });
assign('GPUShaderStage', { VERTEX: 1, FRAGMENT: 2 });
assign('GPUMapMode', { READ: 1 });
function fake() {
    const calls = [], descriptors = [], allocated = [];
    let pickId = 0;
    const d = { limits: { maxBufferSize: 1e8, maxStorageBufferBindingSize:1e8,maxComputeWorkgroupsPerDimension:65535 }, queue: { writeBuffer(b, offset, data) {
                assert.ok(!b.destroyed);
                assert.ok(data.byteLength <= b.data.byteLength);
            }, writeTexture() {}, copyExternalImageToTexture() {}, submit() {
                calls.push('submit');
            } }, createBuffer(opts) {
            let b = { data: new ArrayBuffer(opts.size), destroyed: false, getMappedRange() {
                    return this.data;
                }, unmap() {
                }, async mapAsync() {
                }, destroy() {
                    this.destroyed = true;
                } };
            allocated.push(b);
            return b;
        }, createSampler(opts) {return opts;}, createTexture(opts) {
            const t = { format:opts.format, destroyed: false, createView() {
                    return {};
                }, destroy() {
                    this.destroyed = true;
                } };
            allocated.push(t);
            return t;
        }, createShaderModule() {
            return { async getCompilationInfo() {
                    return { messages: [] };
                } };
        }, createBindGroupLayout(x) {
            return x;
        }, createPipelineLayout(x) {
            return x;
        }, createBindGroup(x) {
            return x;
        }, async createRenderPipelineAsync(x) {
            descriptors.push(x);
            return {...x,getBindGroupLayout(){return {};}};
        }, async createComputePipelineAsync(x){return {...x,getBindGroupLayout(){return {};}};}, createCommandEncoder() {
            return { beginComputePass(){return {setPipeline(){},setBindGroup(){},dispatchWorkgroups(n){calls.push(['dispatch',n]);},end(){}};},beginRenderPass() {
                    return { setPipeline() {
                        }, setBindGroup() {
                        }, setVertexBuffer() {
                        }, setIndexBuffer() {
                        }, draw(n) {
                            calls.push(['draw', n]);
                        }, drawIndexedIndirect(b,o){calls.push(['indexed-indirect',o]);},drawIndirect(b,o){calls.push(['indirect',o]);}, drawIndexed(n, instances=1) {
                            calls.push(['indexed', n,instances]);
                        }, end() {
                        } };
                }, copyTextureToBuffer(src, dst, size) {
                    const ids = new Uint32Array(dst.buffer.data);
                    const x = Math.floor(size[0] / 2), y = Math.floor(size[1] / 2);
                    if(src.texture.format==='r32float')new Float32Array(dst.buffer.data)[y*64+x]=.5;else ids[y * 64 + x] = pickId;
                }, finish() {
                    return {};
                } };
        } };
    return { d, calls, allocated, descriptors, setPick: id => pickId = id };
}
test('GPU resource manager tracks allocation and releases once', () => {
    const f = fake(), r = new ResourceManager(f.d);
    const b = r.buffer('test', 12, 1, new Float32Array([1, 2, 3]));
    assert.equal(r.bytes, 12);
    assert.deepEqual([...new Float32Array(b.data)], [1, 2, 3]);
    r.release(b);
    r.release(b);
    assert.equal(r.bytes, 0);
    assert.equal(b.destroyed, true);
});
test('renderer pipeline, depth, draw, ID readback, removal and disposal (mock)', async () => {
    const f = fake();
    const oldFetch = globalThis.fetch;
    globalThis.fetch = async (url) => ({ ok: true, text: () => readFile(url, 'utf8') });
    try {
        const gpu = { device: f.d, format: 'bgra8unorm', canvas: { width: 640, height: 480, getBoundingClientRect: () => ({ left: 0, top: 0, right: 640, bottom: 480, width: 640, height: 480 }) }, context: { getCurrentTexture: () => ({ createView: () => ({}) }) } };
        const r = new Renderer(gpu);
        await r.initialize();
        assert.equal(f.descriptors.length, 18);
        assert.equal(f.descriptors.filter(p => p.depthStencil && !p.depthStencil.depthWriteEnabled).length,6);
        assert.equal(f.descriptors.filter(p => p.fragment.targets[0]?.blend).length,6);
        assert.equal(f.descriptors.filter(p => p.fragment.targets.length===0).length,1);
        assert.equal(f.descriptors.filter(p => p.fragment.targets[0]?.format === 'r32uint').length, 3);
        const s = new Scene(), m = new Mesh('cube', cube()), p = new Mesh('point', points([[0, 0, 0]]));
        s.add(m);
        s.add(p);
        const c = new OrbitCamera();
        let stats = r.render(s, c, null);
        assert.equal(stats.calls, 2);
        assert.equal(stats.triangles, 12);
        assert.equal(stats.points, 1);
        f.setPick(m.id);
        assert.equal(await r.pick(s, c, 320, 240), m.id);
        const hit=await r.pick(s,c,320,240,true);
        assert.equal(hit.id,m.id);assert.ok(hit.point.every(Number.isFinite));
        f.setPick(0);
        assert.equal(await r.pick(s, c, 320, 240), 0);
        assert.equal(await r.pick(s,c,320,240,true),null);
        s.remove(m);
        stats = r.render(s, c, null);
        assert.equal(stats.calls, 1);
        assert.equal(r.geometryCache.has(m.geometry), false);
        r.dispose();
        assert.equal(r.resources.bytes, 0);
        assert.ok(f.allocated.every(x => x.destroyed));
    }
    finally {
        globalThis.fetch = oldFetch;
    }
});

test('actual instanced draw command wiring and secondary surface cache sharing (mock)',async()=>{
 const f=fake(),oldFetch=globalThis.fetch;globalThis.fetch=async url=>({ok:true,text:()=>readFile(url,'utf8')});
 try{const context={getCurrentTexture:()=>({createView:()=>({})})},gpu={device:f.d,format:'bgra8unorm',canvas:{width:640,height:480},context},r=new Renderer(gpu);await r.initialize();r.light.shadows=false;
 const s=new Scene(),g=cube(),a=new Mesh('a',g),b=new Mesh('b',g);s.add(a);s.add(b);b.position=[1.5,0,0];const c=new OrbitCamera();c.fit(s.bounds());let stats=r.render(s,c,null);assert.equal(stats.calls,1);assert.equal(stats.triangles,24);assert.equal(stats.instances,2);assert.ok(f.calls.some(x=>Array.isArray(x)&&x[0]==='indexed'&&x[2]===2));const part=r.geometryCache.get(g).parts[0].gpu.vertex;const depth=r.depth;
 const view={canvas:{width:320,height:200},context};const cam=new OrbitCamera();cam.preset('front');cam.fit(s.bounds());r.withSurface(view,()=>r.render(s,cam,null,{secondary:true}));assert.equal(r.gpu,gpu);assert.equal(r.depth,depth);assert.equal(r.geometryCache.get(g).parts[0].gpu.vertex,part);assert.equal(r.surfaceTargets.get(view).width,320);r.releaseSurface(view);assert.equal(r.surfaceTargets.size,0);r.dispose();assert.equal(r.resources.bytes,0);assert.ok(f.allocated.every(x=>x.destroyed));
 }finally{globalThis.fetch=oldFetch;}
});

test('HDR/OIT pass wiring and offscreen resource reuse (mock)',async()=>{
 const f=fake(),oldFetch=globalThis.fetch;globalThis.fetch=async url=>({ok:true,text:()=>readFile(url,'utf8')});
 try{const context={getCurrentTexture:()=>({createView:()=>({})})},gpu={device:f.d,format:'bgra8unorm',canvas:{width:320,height:200},context},r=new Renderer(gpu);await r.initialize();r.light.shadows=false;const s=new Scene(),m=new Mesh('glass',cube());m.material.mode='blend';m.material.opacity=.5;s.add(m);const cam=new OrbitCamera();cam.fit(s.bounds());let stats=r.render(s,cam,null);assert.ok(stats.passes.some(p=>p.name==='oit'));assert.ok(stats.passes.some(p=>p.name==='post'));assert.equal(r.hdr.format,'rgba16float');assert.equal(r.accum.format,'rgba16float');assert.equal(f.descriptors.filter(p=>p.fragment.entryPoint==='fsOIT').length,3);assert.ok(f.descriptors.filter(p=>p.fragment.entryPoint==='fsOIT').every(p=>p.fragment.targets.length===2&&!p.depthStencil.depthWriteEnabled));r.post.settings.oit=false;stats=r.render(s,cam,null);assert.equal(r.accum,null);assert.ok(!stats.passes.some(p=>p.name==='oit'));r.dispose();assert.equal(r.resources.bytes,0);assert.ok(f.allocated.every(x=>x.destroyed));}finally{globalThis.fetch=oldFetch;}
});
test('V2.1 renderer graph dispatches GPU-driven instance and chunk commands before raster pass (mock)',async()=>{const f=fake(),oldFetch=globalThis.fetch;globalThis.fetch=async url=>({ok:true,text:()=>readFile(url,'utf8')});try{const gpu={device:f.d,format:'bgra8unorm',canvas:{width:640,height:480},context:{getCurrentTexture:()=>({createView:()=>({})})}},r=new Renderer(gpu);await r.initialize();await r.enableGPUDriven();r.performance.gpuDriven=true;r.light.shadows=false;const s=new Scene(),g=cube(),a=new Mesh('a',g),b=new Mesh('b',g),p=new Mesh('points',points([[0,0,0],[0,0,1]]));b.position=[1,0,0];s.add(a);s.add(b);s.add(p);const c=new OrbitCamera();c.fit(s.bounds());const stats=r.render(s,c,null);assert.equal(stats.drivenCandidates,3);assert.ok(stats.passes.some(p=>p.name==='gpu-driven'));assert.equal(f.calls.filter(c=>c[0]==='dispatch').length,2);assert.ok(f.calls.findIndex(c=>c[0]==='dispatch')<f.calls.findIndex(c=>c[0]==='indexed-indirect'));assert.equal(f.calls.filter(c=>c[0]==='indexed-indirect').length,3);assert.equal(f.calls.filter(c=>c[0]==='indirect').length,3);r.dispose();assert.equal(r.resources.bytes,0);}finally{globalThis.fetch=oldFetch;}});
