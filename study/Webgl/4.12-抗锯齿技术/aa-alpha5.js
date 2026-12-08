/* 教学说明 4.12 · 曲面边缘实验
 * 原理：MSAA 对边缘覆盖进行多样本采样并解析，FXAA 在已渲染图像中检测并平滑边缘。
 * 阅读重点：gl.renderbufferStorageMultisample / gl.blitFramebuffer
 * 验证：放大斜边可比较无抗锯齿、多采样和后期滤波结果。
 */
'use strict';
const L=Lab({antialias:false}),P=Pass(L),{gl,canvas,mat,object,box,ball,tube,floor,orbit,clear,run,control,select,jade,gold,red,dark,target}=L;
const mode=select('抗锯齿',['无抗锯齿','MSAA','FXAA']), zoom=control('局部放大',1,4,.1,1), speed=control('旋转速度',0,1,.05,.25);
// Alpha 5: independent entry, no external geometry generator or stacks/slices.
// 颜色与深度附件必须支持相同的采样数，取设备共同支持的 2× 或 4×。
const supportedSamples=format=>Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,format,gl.SAMPLES)||[]);
const depthSamples=supportedSamples(gl.DEPTH_COMPONENT24);
const sampleCounts=supportedSamples(gl.RGBA8).filter(n=>n>1&&n<=4&&depthSamples.includes(n));
const samples=sampleCounts.length?Math.max(...sampleCounts):0;
// 单采样颜色目标既用于普通渲染，也用于多采样 resolve 后的纹理采样。
const resolved=P.sized((w,h)=>target(w,h));
// 多采样目标使用 renderbuffer，尺寸变化时由公共模块重建并释放旧附件。
const multi=P.sized((w,h)=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);const color=gl.createRenderbuffer(),depth=gl.createRenderbuffer();for(const [b,format,attachment] of [[color,gl.RGBA8,gl.COLOR_ATTACHMENT0],[depth,gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT]]){gl.bindRenderbuffer(gl.RENDERBUFFER,b);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,format,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,attachment,gl.RENDERBUFFER,b);}P.checked();gl.bindFramebuffer(gl.FRAMEBUFFER,null);return {f,w,h,dispose(){gl.deleteFramebuffer(f);gl.deleteRenderbuffer(color);gl.deleteRenderbuffer(depth);}};});
// FXAA 通过邻域亮度差估计边缘方向，再沿该方向过滤；关闭时仅复制纹理。
const fx=P.shader(`#version 300 es
precision highp float;in vec2 uv;uniform sampler2D image;uniform float uFX,uZoom;uniform vec2 uTexel;out vec4 frag;
float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){vec2 p=(uv-.5)/uZoom+.5;vec3 m=texture(image,p).rgb;if(uFX<.5){frag=vec4(m,1);return;}
vec3 nw=texture(image,p+vec2(-1,1)*uTexel).rgb,ne=texture(image,p+vec2(1,1)*uTexel).rgb,sw=texture(image,p+vec2(-1,-1)*uTexel).rgb,se=texture(image,p+vec2(1,-1)*uTexel).rgb;
float a=luma(nw),b=luma(ne),c=luma(sw),d=luma(se),e=luma(m),lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));if(hi-lo<max(.035,hi*.08)){frag=vec4(m,1);return;}vec2 dir=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float reduce=max((a+b+c+d)*.03125,.0078125);dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+reduce),-8.,8.)*uTexel;vec3 A=.5*(texture(image,p+dir*(-1./6.)).rgb+texture(image,p+dir*(1./6.)).rgb);vec3 B=A*.5+.25*(texture(image,p+dir*(-.5)).rgb+texture(image,p+dir*.5).rgb);float l=luma(B);frag=vec4(l<lo||l>hi?A:B,1);}`);
function drawScene(t,w,h){clear([.04,.075,.09],w,h);const cam=orbit(7,[0,1,0]);object(floor,mat([0,-.05,0],[0,0,0],[8,1,8]),dark,cam);object(ball,mat([-1.1,1.2,0],[0,t,0],[1.9,1.9,1.9]),jade,cam);object(box,mat([1,1.2,0],[.4,t,.25],[1.6,1.6,1.6]),gold,cam);for(let i=0;i<8;i++)object(box,mat([-2.2+i*.6,.15,.95],[0,.35,0],[.13,.3,.9]),i%2?red:gold,cam);object(tube,mat([0,.35,-1.7],[0,0,.25],[.7,.7,.7]),red,cam);}
// 每帧选择真实的目标缓冲；MSAA 必须先 blit 解析，再进入全屏后处理。
run(t=>{const w=canvas.width,h=canvas.height,b=resolved(),isMS=mode()==='MSAA'&&samples>1;const dest=isMS?multi():b;gl.bindFramebuffer(gl.FRAMEBUFFER,dest.f);drawScene(t*speed(),w,h);if(isMS){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,dest.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,b.f);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);}P.full(fx,{image:b.color},{uFX:mode()==='FXAA'?1:0,uZoom:zoom(),uTexel:[1/w,1/h]});return `${mode()} · ${isMS?samples+'× 多采样并 resolve':mode()==='MSAA'?'设备不支持 2×/4×，回退无 AA':mode()==='FXAA'?'亮度边缘方向滤波':'单采样离屏缓冲'} · 局部放大 ${zoom().toFixed(1)}×`;});
