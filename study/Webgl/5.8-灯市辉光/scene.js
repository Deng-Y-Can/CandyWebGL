/* 教学说明 5.8 · 灯市辉光
 * 原理：浮点颜色保留超过 1 的亮度；提取亮部、分离模糊后合成，再进行色调映射。
 * 阅读重点：HDR / bloom / FBO
 * 验证：阈值决定哪些亮部发光，曝光改变整体亮度映射。
 */
'use strict';
const L=Lab(),P=Pass(L),{gl,canvas,program,V,mat,object,box,ball,tube,floor,orbit,clear,run,control,select,tex2d,jade,gold,red,dark}=L;
const ext=gl.getExtension('EXT_color_buffer_float');const strength=control('Bloom 强度',0,2,.05,.9),threshold=control('亮部阈值',.1,4,.1,1),exposure=control('曝光',.2,3,.05,1),view=select('显示通道',[ext?'最终 HDR':'最终 LDR','原始颜色','亮部提取','模糊纹理']);
// RGBM fallback is not used: without the float extension this is explicitly LDR bloom.
function make(w,h,depth){const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);const c=tex2d(w,h,null,ext?gl.RGBA16F:gl.RGBA8,gl.RGBA,ext?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,gl.LINEAR);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,c,0);let z=null;if(depth){z=tex2d(w,h,null,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,gl.NEAREST);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,z,0);}P.checked();gl.bindFramebuffer(gl.FRAMEBUFFER,null);return {f,color:c,w,h,dispose(){gl.deleteFramebuffer(f);gl.deleteTexture(c);if(z)gl.deleteTexture(z);}};}
const base=P.sized((w,h)=>make(w,h,true)),bright=P.sized((w,h)=>make(w,h,false)),tmp=P.sized((w,h)=>make(w,h,false)),blurred=P.sized((w,h)=>make(w,h,false));
const emitter=program(V,`#version 300 es
precision highp float;uniform vec3 uColor;uniform float intensity;out vec4 frag;void main(){frag=vec4(uColor*intensity,1);}`);
const extract=P.shader(`#version 300 es
precision highp float;in vec2 uv;uniform sampler2D image;uniform float threshold;out vec4 frag;void main(){vec3 c=texture(image,uv).rgb;float b=max(max(c.r,c.g),c.b);frag=vec4(c*max(b-threshold,0.)/max(b,.0001),1);}`);
const blur=P.shader(`#version 300 es
precision highp float;in vec2 uv;uniform sampler2D image;uniform vec2 direction;out vec4 frag;void main(){vec3 c=texture(image,uv).rgb*.227027;for(int i=1;i<=4;i++){float w=i==1?.1945946:i==2?.1216216:i==3?.054054:.016216;c+=(texture(image,uv+direction*float(i)).rgb+texture(image,uv-direction*float(i)).rgb)*w;}frag=vec4(c,1);}`);
const combine=P.shader(`#version 300 es
precision highp float;in vec2 uv;uniform sampler2D image,bloom;uniform float strength,exposure;out vec4 frag;void main(){vec3 c=texture(image,uv).rgb+texture(bloom,uv).rgb*strength;frag=vec4(pow(1.-exp(-c*exposure),vec3(1./2.2)),1);}`);
run(t=>{const b=base(),w=Math.max(1,b.w>>1),h=Math.max(1,b.h>>1),a=bright(w,h),x=tmp(w,h),y=blurred(w,h),cam=orbit(8,[0,1,0]);gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);clear([.02,.035,.055],b.w,b.h);object(floor,mat([0,0,0],[0,0,0],[8,1,8]),dark,cam);for(let i=0;i<5;i++){const x=i-2,py=1+.3*Math.sin(t+i);object(tube,mat([x*1.1,.35,0],[0,0,0],[.65,.7,.65]),jade,cam);object(ball,mat([x*1.1,py,0],[0,0,0],[.72,.72,.72]),i%2?red:gold,cam,emitter,{intensity:ext?4+i*.5:1});}const th=ext?threshold():Math.min(.75,threshold()*.2);P.full(extract,{image:b.color},{threshold:th},a.f,w,h);P.full(blur,{image:a.color},{direction:[1/w,0]},x.f,w,h);P.full(blur,{image:x.color},{direction:[0,1/h]},y.f,w,h);if(view().startsWith('最终'))P.full(combine,{image:b.color,bloom:y.color},{strength:strength(),exposure:exposure()});else P.full(P.copy,{image:view()==='原始颜色'?b.color:view()==='亮部提取'?a.color:y.color});return `${ext?'RGBA16F HDR':'无浮点颜色扩展：RGBA8 LDR 回退'} · 亮部提取 → 横向/纵向高斯模糊 → 合成及色调映射`;});
