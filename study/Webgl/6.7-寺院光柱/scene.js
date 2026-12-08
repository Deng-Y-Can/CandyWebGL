/* 教学说明 6.7 · 寺院光柱 · 体积光
 * 原理：沿相机射线积分介质中的单次散射和消光，利用光源深度图判断可见性。
 * 阅读重点：ray marching / shadow map
 * 验证：遮挡物产生光柱边界，密度改变散射和透射。
 */
'use strict';
const L=Lab(),P=Pass(L),A=Advanced(L,P),{gl,M,program,V,object,mat,box,orbit,run,control,select,target,camera}=L;
const mode=select('显示通道',['体积光合成','原始场景','散射分量','光源深度']),density=control('介质密度',0,.5,.02,.18),power=control('光束亮度',0,8,.2,4.5),steps=control('步进次数',16,80,8,48),angle=control('光束半角',12,35,1,24);
const shadow=target(1024,1024,true),depthP=program(V,`#version 300 es
precision highp float;void main(){}`);
const volume=P.shader(A.header+A.reconstruct+`uniform sampler2D colorTex,shadowTex;uniform mat4 lightVP;uniform vec3 eye,light,axis;uniform float density,power,steps,cone,mode;
float visible(vec3 p){vec4 q=lightVP*vec4(p,1.);vec3 s=q.xyz/q.w*.5+.5;if(q.w<=0.||!inside(s.xy)||s.z<0.||s.z>1.)return 0.;return step(s.z-.0015,texture(shadowTex,s.xy).r);}
void main(){vec3 base=texture(colorTex,uv).rgb;if(mode==1.){frag=vec4(base,1);return;}float d=texture(depthTex,uv).r;vec3 end=worldAt(uv,min(d,.99995)),dir=normalize(end-eye);float len=min(length(end-eye),22.),dt=len/steps,T=1.;vec3 scattered=vec3(0);for(int i=0;i<80;i++){if(float(i)>=steps)break;vec3 p=eye+dir*(float(i)+.5)*dt;vec3 v=p-light;float dist=length(v);float mask=smoothstep(cone,min(.999,cone+.055),dot(normalize(v),axis));float sigma=density*mask;float trans=exp(-sigma*dt);float intensity=power/(1.+dist*dist*.12);scattered+=T*(1.-trans)*visible(p)*intensity*vec3(1.,.76,.37);T*=trans;}frag=vec4(mode==2.?scattered:base*T+scattered,1.);}`);
const light=[-2.5,6.3,2.8],at=[.1,.4,-.4];
run(()=>{let cam=orbit(10,[0,1.25,0]),items=A.scene();items.push({mesh:box,model:mat([-1.25,3.8,1.0],[0,.18,0],[1.2,.25,2.8]),c:L.dark,reflectivity:0});let lc=camera(light,at,1);lc.proj=M.perspective(angle()*Math.PI/90,1,.1,30);lc.vp=M.multiply(lc.proj,lc.view);gl.bindFramebuffer(gl.FRAMEBUFFER,shadow.f);gl.viewport(0,0,shadow.w,shadow.h);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);items.forEach(o=>object(o.mesh,o.model,o.c,lc,depthP));const b=A.getG();A.geometry(b,cam,items);if(mode()==='光源深度'){P.full(depthPreview,{image:shadow.depth});}else P.full(volume,{...A.textures(b),shadowTex:shadow.depth},{...A.values(cam),lightVP:lc.vp,light,axis:L.norm(L.sub(at,light)),density:density(),power:power(),steps:steps(),cone:Math.cos(angle()*Math.PI/180),mode:['体积光合成','原始场景','散射分量'].indexOf(mode())});return `体积光 · ${steps()} 步 · 单次散射 + Beer–Lambert 消光 · ${mode()}`;});
const depthPreview=P.shader(A.header+`uniform sampler2D image;void main(){float d=texture(image,uv).r;float z=6./(30.1-(d*2.-1.)*29.9);frag=vec4(vec3(1.-clamp(z/16.,0.,1.)),1.);}`);
