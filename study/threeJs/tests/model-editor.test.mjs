import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import * as THREE from 'three';import {chooseModel,loadLocalModel,normalizeModel,modelStats,indexFiles,resolveFile,localFilePool} from '../src/core/model-io.js';import {CommandHistory,transformState,applyTransform,sameTransform} from '../src/core/editor-history.js';import {disposeTree} from '../src/core/resources.js';
if(!globalThis.ProgressEvent)globalThis.ProgressEvent=class extends Event{constructor(type,opts={}){super(type);Object.assign(this,opts);}};
const file=(name,text,relativePath)=>{const f=new File([text],name);if(relativePath)Object.defineProperty(f,'relativePath',{value:relativePath});return f;};
const obj='o Triangle\nv 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n';
const stl='solid triangle\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\nendloop\nendfacet\nendsolid triangle';
const ply=face=>`ply\nformat ascii 1.0\nelement vertex 3\nproperty float x\nproperty float y\nproperty float z\n${face?'element face 1\nproperty list uchar int vertex_indices\n':''}end_header\n0 0 0\n1 0 0\n0 1 0\n${face?'3 0 1 2\n':''}`;
const fbx=`; FBX 7.4.0 project file
FBXHeaderExtension:  {
\tFBXHeaderVersion: 1003
\tFBXVersion: 7400
}
Objects:  {
\tGeometry: 1, "Geometry::Triangle", "Mesh" {
\t\tVertices: *9 {
\t\t\ta: 0,0,0,1,0,0,0,1,0
\t\t}
\t\tPolygonVertexIndex: *3 {
\t\t\ta: 0,1,-3
\t\t}
\t}
\tModel: 2, "Model::Triangle", "Mesh" {
\t\tVersion: 232
\t}
}
Connections:  {
\tC: "OO",1,2
\tC: "OO",2,0
}
`;
async function load(f,files=[f]){const r=await loadLocalModel(files,f);const s=modelStats(r.root);assert.ok(s.vertices>0);return {r,s,close:()=>{disposeTree(r.root);r.disposeURLs();}};}
test('local file resolution respects directory and rejects ambiguous names',()=>{const a=file('same.bin','a','root/a/same.bin'),b=file('same.bin','b','root/b/same.bin'),idx=indexFiles([a,b]);assert.equal(resolveFile(idx,'same.bin','root/a'),a);assert.throws(()=>resolveFile(idx,'same.bin'),/同名/);assert.throws(()=>resolveFile(idx,'missing.png'),/缺少/);const pool=localFilePool([a,b]);assert.match(pool.manager.resolveURL('https://invalid.test/not-provided.png'),/^data:/);assert.equal(pool.missing.size,1);pool.dispose();});
test('OBJ and MTL material import',async()=>{const f=file('triangle.obj','mtllib tri.mtl\nusemtl green\n'+obj),m=file('tri.mtl','newmtl green\nKd 0.2 0.8 0.3\n');const a=await load(f,[f,m]);assert.equal(a.s.triangles,1);assert.equal(a.r.warnings.length,0);a.close();});
test('STL ASCII and PLY face / point formats',async()=>{for(const [f,count] of [[file('t.stl',stl),1],[file('t.ply',ply(true)),1],[file('p.ply',ply(false)),0]]){const a=await load(f);assert.equal(a.s.triangles,count);if(!count)assert.equal(a.s.points,3);a.close();}});
test('FBX ASCII mesh parses',async()=>{const a=await load(file('t.fbx',fbx));assert.equal(a.s.triangles,1);a.close();});
test('GLB bundled model and GLTF external BIN parse',async()=>{const f=file('robot.glb',await readFile(new URL('../assets/lab-robot.glb',import.meta.url)));const a=await load(f);assert.ok(a.s.meshes>0);a.close();const bytes=new Float32Array([0,0,0,1,0,0,0,1,0]);const g={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0}}]}],buffers:[{uri:'data.bin',byteLength:36}],bufferViews:[{buffer:0,byteOffset:0,byteLength:36}],accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3',min:[0,0,0],max:[1,1,0]}]};const main=file('t.gltf',JSON.stringify(g),'folder/t.gltf'),bin=file('data.bin',bytes,'folder/data.bin');const b=await load(main,[main,bin]);assert.equal(b.s.triangles,1);b.close();await assert.rejects(()=>loadLocalModel([main],main),/缺少|Failed/);});
test('model normalization centers x/z and grounds y, preserves source geometry',()=>{const m=new THREE.Mesh(new THREE.BoxGeometry(2,4,8),new THREE.MeshStandardMaterial());m.position.set(8,12,-9);const n=normalizeModel(m);const b=new THREE.Box3().setFromObject(n.group),s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());assert.ok(Math.abs(Math.max(...s.toArray())-3)<1e-8);assert.ok(Math.abs(b.min.y)<1e-8);assert.ok(Math.abs(c.x)<1e-8&&Math.abs(c.z)<1e-8);assert.deepEqual(m.position.toArray(),[8,12,-9]);disposeTree(n.group);});
test('editor history add, delete, transforms, redo invalidation and cap',()=>{const h=new CommandHistory(2),g=new THREE.Group(),m=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());h.execute({redo:()=>g.add(m),undo:()=>g.remove(m)});assert.equal(g.children.length,1);const before=transformState(m);m.position.x=3;const after=transformState(m);h.record({redo:()=>applyTransform(m,after),undo:()=>applyTransform(m,before)});assert.ok(h.undo());assert.ok(sameTransform(before,transformState(m)));assert.ok(h.redo());assert.equal(m.position.x,3);h.undo();h.execute({redo:()=>g.remove(m),undo:()=>g.add(m)});assert.equal(h.canRedo,false);assert.equal(g.children.length,0);h.undo();assert.equal(g.children.length,1);h.execute({redo:()=>m.position.setX(7),undo:()=>m.position.setX(0)});assert.equal(h.undoStack.length,2);disposeTree(g);});
test('scene JSON ObjectLoader roundtrip preserves hierarchy, geometry, material and transform',async()=>{const g=new THREE.Group();g.name='编辑场景';const sub=new THREE.Group(),m=new THREE.Mesh(new THREE.BoxGeometry(1,2,3),new THREE.MeshStandardMaterial({color:0x123456}));m.name='box';m.position.set(2,3,4);sub.add(m);g.add(sub);g.updateMatrixWorld(true);const json=JSON.parse(JSON.stringify(g.toJSON())),r=await new THREE.ObjectLoader().parseAsync(json);const o=r.getObjectByName('box');assert.deepEqual(o.position.toArray(),[2,3,4]);assert.equal(o.material.color.getHex(),0x123456);assert.equal(o.geometry.parameters.depth,3);disposeTree(g);disposeTree(r);});
test('GLTFExporter creates a GLB and GLTFLoader reopens exported primitive',async()=>{const old=globalThis.FileReader;globalThis.FileReader=class{readAsArrayBuffer(blob){blob.arrayBuffer().then(result=>{this.result=result;this.onloadend?.();});}readAsDataURL(blob){blob.arrayBuffer().then(buf=>{this.result=`data:${blob.type};base64,${Buffer.from(buf).toString('base64')}`;this.onloadend?.();});}};const g=new THREE.Group();const m=new THREE.Mesh(new THREE.BoxGeometry(1,2,3),new THREE.MeshStandardMaterial({color:0x82afcc}));m.name='test-box';m.position.set(2,1,4);g.add(m);g.updateMatrixWorld(true);try{const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');const binary=await new GLTFExporter().parseAsync(g,{binary:true});assert.equal(new DataView(binary).getUint32(0,true),0x46546c67);const a=await load(file('export.glb',binary));assert.equal(a.s.triangles,12);assert.deepEqual(a.r.root.getObjectByName('test-box').position.toArray(),[2,1,4]);a.close();}finally{disposeTree(g);globalThis.FileReader=old;}});
