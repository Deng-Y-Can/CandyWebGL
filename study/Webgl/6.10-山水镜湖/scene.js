/* 教学说明 6.10 · 山水镜湖 · 水面渲染
 * 原理：分别渲染反射和折射目标，使用波纹法线扰动采样，并通过 Fresnel 混合。
 * 阅读重点：FBO / Fresnel
 * 验证：掠射角反射更强，波纹变化使倒影产生扰动。
 */
'use strict';
const L=Lab(),P=Pass(L),A=Advanced(L,P),{gl,M,program,V,object,mat,floor,orbit,run,control,select,target,clear,use,sampler}=L;
const mode=select('显示通道',['水面合成','反射纹理','折射纹理','波纹法线']),wave=control('波纹强度',0,.2,.005,.055),speed=control('波纹速度',0,2,.05,.65),reflect=control('反射强度',0,1,.05,.9),refract=control('折射扰动',0,.12,.005,.035);
const reflection=P.sized(target),refraction=P.sized(target);
const clip=program(V,`#version 300 es
precision highp float;in vec3 vWorld,vNormal;uniform vec3 uColor,uLight,uEye;uniform float clipSide;out vec4 frag;void main(){if(vWorld.y*clipSide<-.005)discard;vec3 N=normalize(vNormal),D=normalize(uLight-vWorld);frag=vec4(uColor*(.30+.70*max(dot(N,D),0.)),1.);}`);
const water=program(V,`#version 300 es
precision highp float;in vec3 vWorld;uniform sampler2D reflectionTex,refractionTex,refractionDepth;uniform mat4 uVP,invVP;uniform vec3 uEye;uniform float time,wave,reflectAmount,refractAmount,normalMode;out vec4 frag;
void main(){float a=dot(vWorld.xz,vec2(2.5,1.4))+time*1.7,b=dot(vWorld.xz,vec2(-1.2,3.1))-time*1.3,c=dot(vWorld.xz,vec2(4.,-2.1))+time;vec2 grad=wave*(vec2(2.5,1.4)*cos(a)*.65+vec2(-1.2,3.1)*cos(b)*.42+vec2(4.,-2.1)*cos(c)*.2);vec3 N=normalize(vec3(-grad.x,1.,-grad.y)),eye=normalize(uEye-vWorld);if(normalMode>.5){frag=vec4(N*.5+.5,1);return;}vec4 p=uVP*vec4(vWorld,1.);vec2 uv=p.xy/p.w*.5+.5,off=grad*refractAmount;vec2 ruv=clamp(uv+off,vec2(.001),vec2(.999)),tuv=clamp(uv-off,vec2(.001),vec2(.999));float d=texture(refractionDepth,tuv).r;vec4 wp=invVP*vec4(tuv*2.-1.,d*2.-1.,1.);float depth=max(0.,-wp.y/wp.w);vec3 rc=texture(reflectionTex,ruv).rgb,tc=texture(refractionTex,tuv).rgb;tc=mix(tc,vec3(.025,.26,.29),1.-exp(-depth*.65));float fres=.04+.96*pow(1.-max(dot(eye,N),0.),5.);vec3 col=mix(tc,rc,clamp(fres*reflectAmount,0.,1.));float spec=pow(max(dot(reflect(-normalize(vec3(-.6,1.,.5)),N),eye),0.),96.);frag=vec4(col+spec*.65,1.);}`);
run(t=>{let cam=orbit(13,[0,.6,-1]),items=A.scene(0,'lake'),r=reflection(),q=refraction(),rc={...cam,eye:[cam.eye[0],-cam.eye[1],cam.eye[2]],vp:M.multiply(cam.vp,L.S(1,-1,1))};A.forward(r,rc,items,clip,{clipSide:1});A.forward(q,cam,items,clip,{clipSide:-1});let m=mode();if(m==='反射纹理'||m==='折射纹理')P.full(P.copy,{image:m==='反射纹理'?r.color:q.color});else{A.forward(null,cam,items);use(water);sampler(water,'reflectionTex',0,r.color);sampler(water,'refractionTex',1,q.color);sampler(water,'refractionDepth',2,q.depth);object(floor,mat([0,0,0],[0,0,0],[20,1,20]),L.jade,cam,water,{invVP:M.inverse(cam.vp),time:t*speed(),wave:wave(),reflectAmount:reflect(),refractAmount:refract(),normalMode:m==='波纹法线'?1:0});}return `水面 · 平面反射 + 水下折射 FBO · Fresnel + 解析波纹法线 · ${m}`;});
