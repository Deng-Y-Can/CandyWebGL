/* 教学说明 5.2 · 朱印描边
 * 原理：第一遍绘制时写入模板值，第二遍绘制放大轮廓，仅在模板比较通过的位置显示描边。
 * 阅读重点：gl.stencilFunc / gl.stencilOp
 * 验证：描边宽度改变，内部表面不被轮廓色覆盖。
 */
'use strict';
const L=Lab({stencil:true}),{gl,mat,object,box,ball,tube,floor,orbit,clear,run,toggle,control,program,V,jade,gold,red,dark}=L;
if(gl.getParameter(gl.STENCIL_BITS)<1)throw Error('当前上下文没有模板缓冲');
const enable=toggle('开启模板描边',true),width=control('描边宽度',.01,.18,.01,.08),speed=control('旋转速度',0,1,.05,.3);
const flat=program(V,`#version 300 es
precision highp float;uniform vec3 uColor;out vec4 frag;void main(){frag=vec4(uColor,1);}`);
run(t=>{clear();gl.stencilMask(0xff);gl.clearStencil(0);gl.clear(gl.STENCIL_BUFFER_BIT);const cam=orbit(7,[0,1,0]);object(floor,mat([0,0,0],[0,0,0],[8,1,8]),dark,cam);const items=[[box,[-1.5,1,0],[.1,t*speed(),.1],jade],[ball,[0,1.15,0],[0,0,0],gold],[tube,[1.5,1,0],[0,t*speed(),.2],red]];gl.enable(gl.STENCIL_TEST);gl.stencilFunc(gl.ALWAYS,1,0xff);gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);for(const [mesh,p,rot,c] of items)object(mesh,mat(p,rot,[1.4,1.65,1.4]),c,cam);
if(enable()){gl.stencilFunc(gl.NOTEQUAL,1,0xff);gl.stencilMask(0);gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP);gl.depthMask(false);let s=1+width();for(const [mesh,p,rot] of items)object(mesh,mat(p,rot,[1.4*s,1.65*s,1.4*s]),[.97,.85,.44],cam,flat);gl.depthMask(true);}gl.stencilMask(0xff);gl.disable(gl.STENCIL_TEST);return `Stencil ${gl.getParameter(gl.STENCIL_BITS)} bits · ${enable()?'两遍：模板写入 → NOTEQUAL 外轮廓':'关闭描边'}`;});
