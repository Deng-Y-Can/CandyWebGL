/* 教学说明 5.6 · 金玉材质馆
 * 原理：Cook–Torrance 模型结合 GGX 分布、几何遮蔽和 Fresnel 项描述微表面反射。
 * 阅读重点：GGX / Fresnel
 * 验证：粗糙度增大时高光扩散，金属度改变漫反射与镜面比例。
 */
'use strict';
const L=Lab(),{gl,program,V,mat,object,ball,floor,orbit,clear,run,control,jade,gold,red,dark}=L;
const rough=control('粗糙度',.06,1,.02,.3),metal=control('金属度',0,1,.02,.85),power=control('光强',1,25,.5,11);
const p=program(V,`#version 300 es
precision highp float;in vec3 vWorld,vNormal;uniform vec3 uColor,uEye;uniform float roughness,metallic,power;out vec4 frag;const float PI=3.14159265;
float ggx(float nh,float a){float a2=a*a;float x=nh*nh*(a2-1.)+1.;return a2/max(PI*x*x,.00001);}float g1(float nv,float k){return nv/(nv*(1.-k)+k);}vec3 fresnel(float vh,vec3 f0){return f0+(1.-f0)*pow(1.-vh,5.);}
void main(){vec3 N=normalize(vNormal),Vv=normalize(uEye-vWorld),f0=mix(vec3(.04),uColor,metallic),outc=uColor*.035;float nv=max(dot(N,Vv),.001);for(int i=0;i<3;i++){vec3 light=i==0?vec3(-3,4,3):i==1?vec3(3,3,2):vec3(0,4,-4);vec3 d=light-vWorld,L=normalize(d),H=normalize(Vv+L);float nl=max(dot(N,L),0.),nh=max(dot(N,H),0.),vh=max(dot(Vv,H),0.);vec3 F=fresnel(vh,f0),ks=F,kd=(1.-ks)*(1.-metallic);float a=roughness*roughness,k=(roughness+1.)*(roughness+1.)/8.;vec3 spec=ggx(nh,a)*g1(nv,k)*g1(nl,k)*F/max(4.*nv*nl,.001);vec3 lc=i==1?vec3(.52,.75,1.):vec3(1.,.88,.65);outc+=(kd*uColor/PI+spec)*lc*power/max(dot(d,d),.1)*nl;}outc=outc/(1.+outc);frag=vec4(pow(outc,vec3(1./2.2)),1);}`);
run(t=>{clear();const cam=orbit(7,[0,1,0]);object(floor,mat([0,0,0],[0,0,0],[7,1,7]),dark,cam);for(let i=0;i<3;i++)object(ball,mat([-1.7+i*1.7,1,0],[0,0,0],[1.55,1.55,1.55]),[jade,gold,red][i],cam,p,{roughness:i===0?.12:i===1?rough():.85,metallic:metal(),power:power()});return `Cook–Torrance · GGX / Schlick / Smith 近似 · 左光滑 / 中可调 / 右粗糙 · 直接光照（无 IBL）`;});
