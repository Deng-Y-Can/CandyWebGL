import {parsePLYDetailed} from '../public/engine/loaders/ply.js';
import assert from 'node:assert/strict';
const n=1556322,f=3111358;
const h=new TextEncoder().encode(`ply\nformat binary_little_endian 1.0\ncomment TextureFile mesh30.png\nelement vertex ${n}\nproperty float32 x\nproperty float32 y\nproperty float32 z\nelement face ${f}\nproperty list uint8 uint32 vertex_indices\nproperty list uint8 float32 texcoord\nend_header\n`);
// Repeated synthetic triangles, not the user's model. Same element counts and binary property layout.
const b=new ArrayBuffer(h.length+n*12+f*38),d=new DataView(b);new Uint8Array(b).set(h);let p=h.length;
for(let i=0;i<n;i++){d.setFloat32(p,i%3===1?1:0,true);d.setFloat32(p+4,i%3===2?1:0,true);d.setFloat32(p+8,Math.floor(i/3)*.0001,true);p+=12;}
for(let i=0;i<f;i++){const j=i%(n/3)*3;d.setUint8(p,3);d.setUint32(p+1,j,true);d.setUint32(p+5,j+1,true);d.setUint32(p+9,j+2,true);d.setUint8(p+13,6);d.setFloat32(p+14,(i%7===0)?.25:0,true);d.setFloat32(p+18,0,true);d.setFloat32(p+22,1,true);d.setFloat32(p+26,0,true);d.setFloat32(p+30,0,true);d.setFloat32(p+34,1,true);p+=38;}
const t=performance.now(),r=parsePLYDetailed(b);assert.equal(r.faceCount,f);assert.equal(r.sourceVertexCount,n);assert.equal(r.geometry.indices.length,f*3);assert.equal(r.textureFiles[0],'mesh30.png');console.log(JSON.stringify({sourceVertices:n,faces:f,outputVertices:r.geometry.count,indexCount:r.geometry.indices.length,sourceMiB:b.byteLength/1048576,parseMs:performance.now()-t,rssMiB:process.memoryUsage().rss/1048576},null,2));
