/* 教学说明 5.4 · 共享灯室
 * 原理：Uniform Block 使用规定的 std140 内存布局，将一组共享参数存入缓冲并绑定到多个程序。
 * 阅读重点：gl.bindBufferBase / std140
 * 验证：修改共享灯光时多个程序读取同一份数据。
 */
'use strict';
const L=Lab(),{gl,program,V,mat,object,box,ball,tube,floor,orbit,clear,run,control,jade,gold,red,dark}=L;
const height=control('共享光源高度',.5,6,.1,3.5),power=control('共享光强',0,3,.05,1.2),speed=control('光源旋转速度',0,1,.05,.4);
// std140 two vec4, 32 bytes; both shader programs bind the same block to point 0.
const fs=(specular)=>`#version 300 es
precision highp float;in vec3 vWorld,vNormal;uniform vec3 uColor,uEye;layout(std140)uniform SharedLight{vec4 lightPos;vec4 lightColorPower;};out vec4 frag;void main(){vec3 n=normalize(vNormal),d=lightPos.xyz-vWorld,l=normalize(d),h=normalize(l+normalize(uEye-vWorld));float s=${specular?'pow(max(dot(n,h),0.),45.)':'0.'};frag=vec4(uColor*.14+(uColor*max(dot(n,l),0.)+s*.5)*lightColorPower.rgb*lightColorPower.a/(1.+dot(d,d)*.15),1);}`;
const matte=program(V,fs(false)),shiny=program(V,fs(true));const ubo=gl.createBuffer();gl.bindBuffer(gl.UNIFORM_BUFFER,ubo);gl.bufferData(gl.UNIFORM_BUFFER,32,gl.DYNAMIC_DRAW);gl.bindBufferBase(gl.UNIFORM_BUFFER,0,ubo);for(const p of [matte,shiny]){const idx=gl.getUniformBlockIndex(p.p,'SharedLight');if(idx===gl.INVALID_INDEX)throw Error('SharedLight block missing');gl.uniformBlockBinding(p.p,idx,0);}
run(t=>{clear();const cam=orbit(7,[0,1,0]),a=t*speed(),pos=[3*Math.cos(a),height(),3*Math.sin(a)];gl.bindBuffer(gl.UNIFORM_BUFFER,ubo);gl.bufferSubData(gl.UNIFORM_BUFFER,0,new Float32Array([...pos,1,1,.88,.66,power()]));object(floor,mat([0,0,0],[0,0,0],[7,1,7]),dark,cam,matte);object(box,mat([-1.2,1,0],[.2,t*.3,0],[1.5,1.8,1.5]),jade,cam,matte);object(ball,mat([1.2,1,0],[0,0,0],[1.8,1.8,1.8]),gold,cam,shiny);object(ball,mat(pos,[0,0,0],[.23,.23,.23]),red,cam);return 'std140 · 32 字节 UBO · 同一绑定点 0 → 漫反射与高光两个独立程序';});
