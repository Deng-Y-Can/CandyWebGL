/* 教学说明 6.4 · 青砖浮雕 · POM
 * 原理：沿切线空间视线分层采样高度场，寻找视线穿入表面的交点并调整 UV。
 * 阅读重点：TBN / POM
 * 验证：掠射角时浮雕深度更明显，但网格本身不改变。
 */
'use strict';
const L=Lab(),{gl,program,V,object,mat,floor,orbit,clear,run,control,select,tex2d,use,sampler}=L;
const mode=select('映射算法',['POM 逐层求交','普通法线贴图','单次视差','高度图']),scale=control('高度比例',0,.18,.005,.085),layers=control('最大层数',8,64,4,40),repeat=control('纹样重复',1,5,1,2);
// Tileable brick relief. Height=1 on brick tops, 0 in mortar.
const n=256,data=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let v=y/n*4,row=Math.floor(v),u=x/n*3+(row%2)*.5;let fx=u-Math.floor(u),fy=v-row;let e=Math.min(fx,1-fx,fy,1-fy),h=Math.max(0,Math.min(1,(e-.025)/.085));h=h*h*(3-2*h);h*=.95+.05*Math.sin(x*.19)*Math.sin(y*.17);let k=(y*n+x)*4;data.set([h*255,h*255,h*255,255],k);}const height=tex2d(n,n,data);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
const p=program(V,`#version 300 es
precision highp float;in vec3 vWorld,vNormal;in vec2 vUV;uniform sampler2D heightMap;uniform vec3 uEye;uniform float scale,layers,repeat,mode;out vec4 frag;
float h(vec2 p){return textureLod(heightMap,p,0.).r;}float depthAt(vec2 p){return 1.-h(p);}void main(){vec3 N=normalize(vNormal);vec3 q1=dFdx(vWorld),q2=dFdy(vWorld);vec2 st1=dFdx(vUV),st2=dFdy(vUV);float det=st1.x*st2.y-st1.y*st2.x;vec3 T=normalize((q1*st2.y-q2*st1.y)*sign(det)),B=normalize((q2*st1.x-q1*st2.x)*sign(det));mat3 tbn=mat3(T,B,N);vec3 Vv=transpose(tbn)*normalize(uEye-vWorld);vec2 uv=vUV*repeat,shift=Vv.xy/max(Vv.z,.12)*scale;vec2 pos=uv;
if(mode<.5){float steps=mix(layers,max(8.,layers*.3),abs(Vv.z)),dz=1./steps;vec2 delta=shift/steps;float z=0.,mapD=depthAt(pos);for(int i=0;i<64;i++){if(z>=mapD||float(i)>=steps)break;pos-=delta;z+=dz;mapD=depthAt(pos);}vec2 before=pos+delta;float a=mapD-z,b=depthAt(before)-z+dz;float f=clamp(a/(a-b-.00001),0.,1.);pos=mix(pos,before,f);}else if(mode>1.5&&mode<2.5)pos-=shift*depthAt(uv);
float ht=h(pos);float dx=h(pos+vec2(.004,0))-h(pos-vec2(.004,0)),dy=h(pos+vec2(0,.004))-h(pos-vec2(0,.004));vec3 nn=normalize(tbn*normalize(vec3(-dx*scale*70.,-dy*scale*70.,1.)));vec3 col=mix(vec3(.09,.14,.14),vec3(.38,.62,.55),smoothstep(.05,.8,ht));float d=max(dot(nn,normalize(vec3(-.6,.9,1.))),0.);frag=vec4(mode>2.5?vec3(ht):col*(.25+.75*d),1.);}`);
run(()=>{clear();const cam=orbit(6.5,[0,0,0]);use(p);sampler(p,'heightMap',0,height);object(floor,mat([0,0,0],[0,0,0],[5.5,1,5.5]),L.jade,cam,p,{scale:scale(),layers:layers(),repeat:repeat(),mode:['POM 逐层求交','普通法线贴图','单次视差','高度图'].indexOf(mode())});return `POM · 最高 ${layers()} 层 · 高度场交点插值 · ${mode()}`;});
