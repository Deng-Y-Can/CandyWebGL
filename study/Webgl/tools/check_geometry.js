/* Node.js deterministic test of the actual geometry inspector, no real GL claims. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../assets/geometry-debug.js'),'utf8');
const E={ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963,FRAMEBUFFER:36160,DRAW_FRAMEBUFFER:36009,ACTIVE_ATTRIBUTES:35721,TRIANGLES:4,FLOAT:5126,UNSIGNED_SHORT:5123,COLOR_BUFFER_BIT:16384,RASTERIZER_DISCARD:35977,TRANSFORM_FEEDBACK_BUFFER:35982,COPY_READ_BUFFER:36662,COPY_READ_BUFFER_BINDING:36662};
function setup(lesson='3.20'){
 let frames=[],micro=[],drawCount=0,shaderSrc=new WeakMap(),programSrc=new WeakMap(),curAttrs=new WeakMap(),next={};
 const gl={...E,createBuffer:()=>({}),createVertexArray:()=>({}),createShader:()=>({}),createProgram:()=>({}),createFramebuffer:()=>({}),shaderSource:(sh,src)=>shaderSrc.set(sh,src),attachShader:(p,sh)=>{let src=shaderSrc.get(sh);if(src.includes('gl_Position'))programSrc.set(p,src);},linkProgram:p=>{let src=programSrc.get(p),a=[],i=0;for(const m of src.matchAll(/(?:layout\s*\(location\s*=\s*(\d+)\)\s*)?(?:\bin|\battribute)\s*(?:highp\s+)?(vec[234]|mat4)\s+(\w+)\s*;/g)){let loc=m[1]===undefined?i:+m[1];a.push({name:m[3],location:loc});i=loc+(m[2]==='mat4'?4:1);}curAttrs.set(p,a);},getProgramParameter:p=>curAttrs.get(p)?.length||0,getActiveAttrib:(p,i)=>curAttrs.get(p)[i],getAttribLocation:(p,n)=>curAttrs.get(p).find(a=>a.name===n)?.location??-1,getUniformLocation:()=>({}),drawArrays:()=>drawCount++,drawElements:()=>drawCount++,drawArraysInstanced:()=>drawCount++,drawElementsInstanced:()=>drawCount++,getExtension:()=>null};
 for(const n of ['useProgram','bindBuffer','bufferData','bufferSubData','deleteBuffer','bindVertexArray','vertexAttribPointer','vertexAttribIPointer','enableVertexAttribArray','disableVertexAttribArray','vertexAttribDivisor','bindFramebuffer','viewport','enable','disable','bindBufferBase','bindBufferRange','endTransformFeedback','clear','uniform1f','uniform1i','uniform2f','uniform2fv','uniform3fv','uniform4fv','uniformMatrix3fv','uniformMatrix4fv'])gl[n]=()=>{};
 class Canvas{constructor(){this.width=800;this.height=500;this.isConnected=true;}getContext(){return gl;}}
 const context={console,location:{pathname:`/${lesson}-test/index.html`},HTMLCanvasElement:Canvas,document:{readyState:'loading',addEventListener(){}},requestAnimationFrame:f=>{frames.push(f);},queueMicrotask:f=>micro.push(f),ArrayBuffer,Uint8Array,Uint16Array,Uint32Array,Float32Array,DataView,Math,WeakMap,WeakSet,Map,Set};context.window=context;vm.createContext(context);vm.runInContext(source,context);
 let canvas=new Canvas();canvas.getContext('webgl2');return {gl,D:context.CandyGeometryDebug,canvas,end(){micro.splice(0).forEach(f=>f());},drawCount:()=>drawCount};
}
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function program(gl,src,u){let sh=gl.createShader(),p=gl.createProgram();gl.shaderSource(sh,src);gl.attachShader(p,sh);gl.linkProgram(p);gl.useProgram(p);for(const [n,v] of Object.entries(u)){let l=gl.getUniformLocation(p,n);if(v.length===16)gl.uniformMatrix4fv(l,false,v);else if(v.length===9)gl.uniformMatrix3fv(l,false,v);else if(v.length===2)gl.uniform2fv(l,v);else gl.uniform1f(l,v);}return p;}
function attrib(gl,i,arr,size,stride=0,offset=0,divisor=0){let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,arr,35044);gl.vertexAttribPointer(i,size,gl.FLOAT,false,stride,offset);gl.enableVertexAttribArray(i);if(divisor)gl.vertexAttribDivisor(i,divisor);return b;}
{
 const {gl,D,end,drawCount}=setup();const {read,index,transform,normalLocal}=D._test;const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 const p=program(gl,'layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNormal;void main(){gl_Position=uVP*uModel*vec4(aPos,1);}',{uVP:I,uModel:I});
 let b=attrib(gl,0,new Float32Array([0,0,0,1,0,0,0,1,0]),3);attrib(gl,1,new Float32Array([0,0,1,0,0,1,0,0,1]),3);let e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array([2,0,1]),35044);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawElements(4,3,gl.UNSIGNED_SHORT,0);
 let s=D.states[0],r=s.records.get(null)[0];assert.equal(s.stats.triangles,1);assert.equal(index(r,0),2);assert.deepEqual(Array.from(read(r.p,2)),[0,1,0]);assert.deepEqual(Array.from(transform(r,0).project([0,1,0])),[0,1,0,1]);assert.deepEqual(Array.from(read(r.n,2)),[0,0,1]);
 gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferSubData(gl.ARRAY_BUFFER,0,new Float32Array([2,3,4]));assert.deepEqual(Array.from(read(r.p,0)),[0,0,0]);gl.drawElements(4,3,gl.UNSIGNED_SHORT,0);assert.deepEqual(Array.from(read(s.records.get(null)[1].p,0)),[2,3,4]);assert.equal(drawCount(),2);
 const M=[2,0,0,0,0,3,0,0,0,0,4,0,0,0,0,1],n=normalLocal(M,[1,1,0]);assert.ok(Math.abs(n[0]*2/(n[1]*3)-1.5)<1e-6);
 end();gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(4,0,3);assert.equal(s.stats.draws,1);assert.equal(s.records.get(null).length,1);
 let f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(4,0,3);assert.equal(s.stats.offscreen,1);assert.equal(s.records.get(f).length,1);
 console.log('PASS: indexed/array, VAO, normals, buffer snapshot, frame reset, FBO, draw count');
}
{
 const {gl,D}=setup('2.2');program(gl,'in vec2 a_position;void main(){gl_Position=vec4(clipSpace*vec2(1,-1),0,1);}',{u_resolution:[200,100],u_scale:[2,1],u_rotation:[0,1],u_translation:[50,25]});attrib(gl,0,new Float32Array([0,0,10,0,0,10]),2);gl.drawArrays(4,0,3);let r=D.states[0].records.get(null)[0],v=D._test.transform(r,0).project([0,0]);assert.deepEqual(Array.from(v),[-.5,.5,0,1]);console.log('PASS: pixel coordinates, 2D matrix/rotation/scale');
}
{
 const {gl,D}=setup('4.11');program(gl,'in vec4 a_position;in mat4 a_modelMatrix;void main(){gl_Position=u_projectionMatrix*u_viewMatrix*a_modelMatrix*a_position;}',{u_projectionMatrix:I,u_viewMatrix:I});attrib(gl,0,new Float32Array([0,0,0,1,0,0,0,1,0]),3);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);let M=I.slice();M[12]=3;gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([...I,...M]),35044);for(let j=0;j<4;j++){gl.vertexAttribPointer(j+1,4,gl.FLOAT,false,64,j*16);gl.enableVertexAttribArray(j+1);gl.vertexAttribDivisor(j+1,1);}gl.drawArraysInstanced(4,0,3,2);let s=D.states[0],r=s.records.get(null)[0];assert.equal(s.stats.triangles,2);assert.equal(s.stats.vertices,6);assert.deepEqual(Array.from(D._test.transform(r,1).project([0,0,0])),[3,0,0,1]);console.log('PASS: mat4 instancing and divisor');
}
{
 const {gl,D}=setup('4.10');program(gl,'void main(){gl_Position=vec4(float(gl_VertexID),0,0,1);}',{});gl.drawArrays(4,0,3);let r=D.states[0].records.get(null)[0];assert.equal(D._test.transform(r,0),null);console.log('PASS: shader-generated geometry is not invented');
}

{
 const {gl,D}=setup('9.7');program(gl,'layout(location=0) in vec3 aPos;layout(location=3) in vec4 aInstance;void main(){gl_Position=uVP*vec4(aPos*vec3(.36,aInstance.w,.36)+aInstance.xyz,1);}',{uVP:I});attrib(gl,0,new Float32Array([0,0,0,1,0,0,0,1,0]),3);attrib(gl,3,new Float32Array([2,1,3,4,-1,2,-3,6]),4,16,0,1);gl.drawArraysInstanced(4,0,3,2);let r=D.states[0].records.get(null)[0];assert.deepEqual(Array.from(D._test.transform(r,1).project([0,.5,0])),[-1,5,-3,1]);console.log('PASS: Alpha 10 compact building instance matrix');
}
