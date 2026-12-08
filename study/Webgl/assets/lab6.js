/* 屏幕空间算法基础：记录颜色、法线、速度和深度；利用逆视图投影矩阵从深度重建空间位置。 */
/* Alpha 6: shared teaching scene and depth-reconstruction helpers. No external dependencies. */
'use strict';
window.Advanced = function(L,P){
 const {gl,canvas,M,mat,object,box,ball,tube,floor,program,tex2d,target}=L;
 const header=`#version 300 es
precision highp float;in vec2 uv;out vec4 frag;
`;
 // 使用深度与逆 VP 矩阵还原世界位置；齐次除法后才得到真实三维坐标。
 const reconstruct=`uniform sampler2D depthTex;uniform mat4 invVP,view,VP;
vec3 worldAt(vec2 p,float d){vec4 w=invVP*vec4(p*2.-1.,d*2.-1.,1.);return w.xyz/w.w;}
float linearDepth(vec2 p,float d){return -(view*vec4(worldAt(p,d),1.)).z;}
vec3 projectAt(vec3 w){vec4 p=VP*vec4(w,1.);return p.xyz/p.w*.5+.5;}
bool inside(vec2 p){return all(greaterThan(p,vec2(0.)))&&all(lessThan(p,vec2(1.)));}
`;
 const v=`#version 300 es
layout(location=0)in vec3 aPos;layout(location=1)in vec3 aNormal;layout(location=2)in vec2 aUV;
uniform mat4 uModel,uVP,uNormal,prevVP,prevModel;out vec3 vWorld,vNormal;out vec4 nowClip,oldClip;
void main(){vec4 w=uModel*vec4(aPos,1.);vWorld=w.xyz;vNormal=mat3(uNormal)*aNormal;nowClip=uVP*w;oldClip=prevVP*prevModel*vec4(aPos,1.);gl_Position=nowClip;}`;
 // 几何阶段分别输出颜色、编码法线、运动向量，供后续屏幕空间算法采样。
 const gb=program(v,`#version 300 es
precision highp float;in vec3 vWorld,vNormal;in vec4 nowClip,oldClip;uniform vec3 uColor,uEye,lightDir;uniform float reflectivity;layout(location=0)out vec4 color;layout(location=1)out vec4 normal;layout(location=2)out vec4 motion;
void main(){vec3 N=normalize(vNormal),L=length(lightDir)>.1?normalize(lightDir):normalize(vec3(-3.,7.,4.)-vWorld),H=normalize(L+normalize(uEye-vWorld));float nd=max(dot(N,L),0.);vec3 c=uColor*(.30+.7*nd)+.22*pow(max(dot(N,H),0.),42.)*step(.001,nd);color=vec4(c,1);normal=vec4(N*.5+.5,reflectivity);vec2 velocity=(nowClip.xy/nowClip.w-oldClip.xy/max(oldClip.w,.001))*.5;motion=vec4(clamp(velocity*4.+128./255.,0.,1.),clamp(oldClip.z/max(oldClip.w,.001)*.5+.5,0.,1.),1.);}`);
 function scene(t=0,kind='hall'){
  let a=[];const add=(mesh,p,s,c,r=[0,0,0],reflectivity=0)=>a.push({mesh,model:mat(p,r,s),c,reflectivity});
  const {jade,gold,red,dark,white}=L;
  if(kind==='valley'){
   add(floor,[0,0,-10],[22,1,55],[.28,.42,.35]);
   for(let i=0;i<11;i++){let z=5-i*4;for(let side of [-1,1]){let x=side*(3.2+.8*Math.sin(i*2));add(box,[x,.65,z],[1.8,1.3,1.8],i%2?jade:gold);add(tube,[x,2.1,z],[.9,2.5,.9],white);add(box,[x,3.5,z],[2.2,.35,2.2],red);}}
   return a;
  }
  if(kind==='lake'){
   add(floor,[0,-1,0],[20,1,20],[.20,.37,.36]);
   for(let i=0;i<9;i++){let x=(i-4)*2.1,z=-3.5-Math.abs(i-4)*.7,h=1.1+1.3*(.5+.5*Math.sin(i*2.4));add(box,[x,h/2-.15,z],[1.8,h,1.7],i%2?jade:dark,[0,.15*i,.08]);}
   for(let s of [-1,1]){add(box,[s*3.6,.55,0],[1.7,1.1,3.4],gold);add(tube,[s*3.6,1.9,0],[.45,1.8,.45],red);add(box,[s*3.6,3.,0],[2.1,.35,2.3],dark);}
   return a;
  }
  add(floor,[0,0,0],[12,1,12],kind==='ssr'?[.22,.36,.38]:[.36,.43,.39],[0,0,0],kind==='ssr'?.95:0);
  add(box,[0,1.7,-3.4],[8,3.4,.3],[.46,.49,.43]);
  for(let i=0;i<5;i++)add(box,[-3.1+i*1.55,1.55,-3.1],[.22,3.1,.3],red);
  add(box,[-1.9,.38,.0],[1.8,.76,1.8],dark);add(ball,[-1.9,1.55,0],[1.58,1.58,1.58],jade);
  add(box,[0,.24,-.5],[1.6,.48,1.6],dark);add(box,[0,1.28,-.5],[1.15,1.6,1.15],gold,[0,.45,0]);
  add(tube,[1.9,.95,.25],[1.38,1.9,1.38],red);
  if(kind==='motion')add(ball,[Math.sin(t*2.5)*2.8,1.65,1.7],[.75,.75,.75],white);
  if(kind==='taa')for(let i=0;i<18;i++)add(box,[-3.6+i*.42,1.25,2.25],[.035,2.5,.055],i%2?gold:jade,[0,0,.10]);
  return a;
 }
 const getG=P.sized(P.mrt);
 function geometry(b,cam,items,oldCam=cam,oldItems=items,lightDir=[0,0,0]){
  window.CandyGeometryDebug?.preferSource(gl,b.f);gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);L.clear([.045,.08,.1],b.w,b.h); // color alpha is not a validity marker: use depth=1
  items.forEach((o,i)=>object(o.mesh,o.model,o.c,cam,gb,{reflectivity:o.reflectivity,lightDir,prevVP:oldCam.vp,prevModel:oldItems[i]?.model||o.model}));
 }
 function forward(b,cam,items,p=L.solid,extra={}){if(b)window.CandyGeometryDebug?.preferSource(gl,b.f);gl.bindFramebuffer(gl.FRAMEBUFFER,b?b.f:null);L.clear([.10,.17,.22],b?b.w:canvas.width,b?b.h:canvas.height);items.forEach(o=>object(o.mesh,o.model,o.c,cam,p,extra));}
 function values(cam){return {VP:cam.vp,invVP:M.inverse(cam.vp),view:cam.view,eye:cam.eye,res:[canvas.width,canvas.height]};}
 function textures(b){return {colorTex:b.colors[0],normalTex:b.colors[1],motionTex:b.colors[2],depthTex:b.depth};}
 const depthShader=P.shader(header+`uniform sampler2D image;void main(){float d=texture(image,uv).r;float z=2.*.1*100./(100.1-(d*2.-1.)*99.9);frag=vec4(vec3(1.-clamp(z/25.,0.,1.)),1.);}`);
 function showDepth(b){P.full(depthShader,{image:b.depth});}
 return {header,reconstruct,gb,scene,getG,geometry,forward,values,textures,showDepth};
};
