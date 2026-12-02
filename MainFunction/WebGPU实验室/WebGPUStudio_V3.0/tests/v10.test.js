import test from 'node:test';import assert from 'node:assert/strict';
import {Geometry,cube,sphere,points} from '../public/engine/geometry/geometry.js';
import {buildChunks,intersectsFrustum,projectedPixels,lodIndices,chooseLOD,compactPointLOD} from '../public/engine/performance/spatial.js';
import {ChunkCache} from '../public/engine/performance/cache.js';
import {mipLevelCount} from '../public/engine/performance/mipmap.js';
import {ResourceManager} from '../public/engine/core/resources.js';
import {M4} from '../public/engine/math/math.js';
import {Scene,Mesh} from '../public/engine/scene/scene.js';
import {OrbitCamera} from '../public/engine/camera/camera.js';
import {saveProjectBinary,loadProjectFile} from '../public/engine/platform/project-binary.js';
import {saveProject} from '../public/engine/editor/project.js';
import {PluginManager} from '../public/engine/platform/plugins.js';
import {cameraState,restoreCamera} from '../public/engine/platform/views.js';
import {instanceGridPlugin} from '../public/plugins/instance-grid.js';

test('spatial chunks retain whole indexed triangles and all attributes, including UV seams',()=>{
 const g=sphere(2,18,10),parts=buildChunks(g,1100);assert.ok(parts.length>1);
 function keys(p){const src=p.indices??Uint32Array.from({length:p.count},(_,i)=>i),a=[];for(let i=0;i<src.length;i+=3){let r=[];for(let j=0;j<3;j++){const k=src[i+j];r.push(...p.vertices.subarray(k*9,k*9+9),...p.uvs.subarray(k*2,k*2+2));}a.push(r.join(','));}return a;}
 for(const p of parts){assert.ok(p.vertices.byteLength<=1100);assert.ok(p.indices.byteLength<=1100);assert.ok(p.uvs.byteLength<=1100);}
 assert.deepEqual(parts.flatMap(keys).sort(),keys(g).sort());
});
test('WebGPU frustum near/far and projected size, conservative intersection',()=>{
 const b={min:[-.5,-.5,.2],max:[.5,.5,.8]};assert.ok(intersectsFrustum(b,M4.identity()));assert.equal(intersectsFrustum({min:[2,0,.2],max:[3,1,.8]},M4.identity()),false);assert.equal(intersectsFrustum({min:[0,0,-2],max:[1,1,-1]},M4.identity()),false);assert.equal(intersectsFrustum({min:[0,0,2],max:[1,1,3]},M4.identity()),false);assert.equal(projectedPixels(b,M4.identity(),100,100),50);
});
test('point LOD samples across entire original order; mesh LOD is opt-in, textured mesh stays exact',()=>{
 const g=points(Array.from({length:2000},(_,i)=>[i%20*.001,Math.floor(i/20)*.001,0])),m=new Mesh('p',g),opts={lod:true,meshLOD:false};assert.equal(chooseLOD(g,M4.identity(),100,100,opts,m),2);const a=lodIndices(g,1),b=lodIndices(g,2);assert.equal(a.length,500);assert.equal(b.length,125);const compact=compactPointLOD(g,2);assert.equal(compact.count,125);assert.equal(compact.vertices.byteLength,g.vertices.byteLength/16);assert.deepEqual([...compact.vertices.subarray(9,18)],[...g.vertices.subarray(16*9,17*9)]);assert.equal(a.at(-1),1996);m.material.baseTexture={};assert.equal(chooseLOD(g,M4.identity(),100,100,opts,m),0);const mesh=sphere(.01,80,40),o=new Mesh('mesh',mesh);assert.equal(chooseLOD(mesh,M4.identity(),100,100,opts,o),0);opts.meshLOD=true;assert.equal(chooseLOD(mesh,M4.identity(),100,100,opts,o),2);const ix=lodIndices(mesh,2);assert.ok(ix.length<mesh.indices.length);assert.equal(ix.length%3,0);assert.ok(ix.every(i=>i<mesh.count));
});
test('GPU chunk cache progressively uploads, preserves current frame and evicts idle LRU',()=>{
 globalThis.GPUBufferUsage={VERTEX:1,INDEX:2};const device={limits:{maxBufferSize:1e6},createBuffer:({size})=>({data:new ArrayBuffer(size),getMappedRange(){return this.data},unmap(){},destroy(){this.dead=true}})},r=new ResourceManager(device),g=cube(),make=()=>({...g,gpu:null}),a=make(),b=make(),c=new ChunkCache(r,{uploadBytes:1300,cacheBytes:1300});c.begin();assert.ok(c.prepare(a,0,a.indices));assert.equal(c.prepare(b,0,b.indices),null);assert.ok(c.pending);c.begin();assert.ok(c.prepare(a,0,a.indices));assert.ok(c.prepare(b,0,b.indices));assert.ok(!c.pending);assert.equal(c.live.size,2);c.evict(1300);assert.equal(c.live.size,2);c.begin();c.prepare(b,0,b.indices);c.evict(1300);assert.equal(c.live.size,1);assert.equal(a.gpu,null);c.dispose();assert.equal(r.bytes,0);
});
test('mipmap levels include NPOT dimensions and byte accounting',()=>{assert.equal(mipLevelCount(1,1),1);assert.equal(mipLevelCount(3,9),4);const r=new ResourceManager({createTexture:()=>({destroy(){}})});const t=r.texture('mip',3,9,'rgba8unorm',1,4,4);assert.equal(r.bytes,4*(27+4+2+1));r.release(t);assert.equal(r.bytes,0);});
test('binary project restores shared geometry, texture bytes, annotation, camera, settings and old JSON',async()=>{
 const scene=new Scene(),g=cube(),a=new Mesh('a',g),b=new Mesh('b',g),blob=new Blob([new Uint8Array([1,2,3,4,5])],{type:'image/png'}),tex={name:'mesh30.png',blob,sampler:{addressModeU:'repeat'}};a.material.baseTexture=b.material.baseTexture=tex;scene.add(a);scene.add(b);scene.annotations=[{mode:'point',points:[[1,2,3]],label:'P'}];const c=new OrbitCamera(),settings={layout:'quad',views:[{id:'top',camera:cameraState(c)}]};const old=globalThis.createImageBitmap;globalThis.createImageBitmap=async()=>({width:1,height:1});try{const saved=await saveProjectBinary(scene,c,settings);assert.equal(await saved.slice(0,8).text(),'WGSTUDIO');const loaded=await loadProjectFile(saved);assert.equal(loaded.nodes[0].geometry,loaded.nodes[1].geometry);assert.equal(loaded.nodes[0].material.baseTexture,loaded.nodes[1].material.baseTexture);assert.deepEqual([...new Uint8Array(await loaded.nodes[0].material.baseTexture.blob.arrayBuffer())],[1,2,3,4,5]);assert.deepEqual(loaded.settings,settings);assert.deepEqual(loaded.annotations,scene.annotations);assert.deepEqual([...loaded.nodes[0].geometry.vertices],[...g.vertices]);const json=await saveProject(scene,c);assert.equal((await loadProjectFile(new Blob([JSON.stringify(json)]))).nodes.length,2);await assert.rejects(loadProjectFile(saved.slice(0,saved.size-1)),/segment/);}finally{globalThis.createImageBitmap=old;}
});
test('plugin registration, scoped event, command and disposal lifecycle',async()=>{
 const engine=new EventTarget(),p=new PluginManager(engine);let events=0,cleanup=0;const plugin={id:'test',install(api){api.on('update',()=>events++);api.command('sum',(a,b)=>a+b);return ()=>cleanup++;}};p.register(plugin);assert.throws(()=>p.register(plugin));await p.enable('test');engine.dispatchEvent(new Event('update'));assert.equal(events,1);assert.equal(await p.run('test:sum',2,3),5);await p.disable('test');engine.dispatchEvent(new Event('update'));assert.equal(events,1);assert.equal(cleanup,1);await assert.rejects(p.run('test:sum',2,3));await p.enable('test');await p.dispose();assert.equal(cleanup,2);
});
test('instance grid plugin creates shared immutable geometry and retains objects on disable',async()=>{const engine=new EventTarget();Object.assign(engine,{scene:new Scene(),select(){},changed(){},fit(){}});const p=new PluginManager(engine);p.register(instanceGridPlugin);await p.enable('instance-grid');const group=await p.run('instance-grid:create',100);assert.equal(group.children.length,100);assert.ok(group.children.every(m=>m.geometry===group.children[0].geometry));await p.disable('instance-grid');assert.equal(engine.scene.children[0],group);await p.dispose();});
test('independent camera snapshot and restore validates state',()=>{const a=new OrbitCamera(),b=new OrbitCamera();a.preset('top');a.projection='orthographic';const s=cameraState(a);assert.ok(restoreCamera(b,s));assert.deepEqual(cameraState(b),s);b.target[0]=99;assert.notEqual(a.target[0],99);assert.equal(restoreCamera(b,{...s,distance:-1}),false);});
