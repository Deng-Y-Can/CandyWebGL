/* 教学说明 5.1 · 玉印拾取台
 * 原理：将对象 ID 编码为无光照颜色绘制到离屏目标，读取鼠标对应像素并解码对象。
 * 阅读重点：gl.readPixels / ID buffer
 * 验证：点击物体后高亮应对应 ID 缓冲的编码区域。
 */
'use strict';
const L=Lab({antialias:false}),P=Pass(L),{gl,canvas,program,V,mat,object,box,ball,tube,floor,orbit,clear,run,select,jade,gold,red,dark,target}=L;
const view=select('显示模式',['正常渲染','ID 缓冲']),pick=P.sized((w,h)=>{const b=target(w,h);gl.bindTexture(gl.TEXTURE_2D,b.color);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);return b;});
const idShader=program(V,`#version 300 es
precision highp float;uniform vec3 uColor;out vec4 frag;void main(){frag=vec4(uColor,1);}`);
const items=[[box,[-1.65,1,0],jade,'玉方印'],[ball,[0,1,0],gold,'金珠'],[tube,[1.65,1,0],red,'朱砂柱']];let selected=0,pending=null,down=null;
canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];});canvas.addEventListener('pointerup',e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<5){const r=canvas.getBoundingClientRect();pending=[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height];}down=null;});
run(t=>{const b=pick(),cam=orbit(7,[0,1,0]);const models=items.map((it,i)=>mat(it[1],[0,t*.35,.1*i],[1.4,1.5,1.4]));gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);clear([0,0,0]);gl.disable(gl.DITHER);object(floor,mat([0,0,0],[0,0,0],[7,1,7]),[0,0,0],cam,idShader);items.forEach((it,i)=>object(it[0],models[i],[(i+1)/255,0,0],cam,idShader));if(pending){const x=Math.min(b.w-1,Math.max(0,Math.floor(pending[0]*b.w))),y=Math.min(b.h-1,Math.max(0,b.h-1-Math.floor(pending[1]*b.h)));const pixel=new Uint8Array(4);gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);selected=pixel[0]<=items.length?pixel[0]:0;pending=null;}gl.enable(gl.DITHER);
if(view()==='ID 缓冲'){P.full(show,{image:b.color});}else{gl.bindFramebuffer(gl.FRAMEBUFFER,null);clear();object(floor,mat([0,0,0],[0,0,0],[7,1,7]),dark,cam);items.forEach((it,i)=>{if(selected===i+1)object(tube,mat([it[1][0],.055,0],[0,0,0],[1.7,.1,1.7]),gold,cam);object(it[0],models[i],selected===i+1?[1,.85,.35]:it[2],cam);});}return `点击物体 · 当前选择：${selected?items[selected-1][3]:'无'} · ID ${selected}`;});
const show=P.shader(`#version 300 es
precision highp float;in vec2 uv;uniform sampler2D image;out vec4 frag;void main(){float id=floor(texture(image,uv).r*255.+.5);vec3 c=id==1.?vec3(.2,.85,.7):id==2.?vec3(1,.75,.2):id==3.?vec3(.9,.25,.18):vec3(.03,.06,.08);frag=vec4(c,1);}`);
