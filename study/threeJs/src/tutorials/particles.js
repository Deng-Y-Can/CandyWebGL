import * as THREE from 'three';
import {range,toggle,select} from '../core/helpers.js';
export const particleModes=[['stars','星空'],['galaxy','螺旋银河'],['fireworks','烟花'],['fire','火焰'],['rain','雨'],['snow','雪'],['smoke','烟雾'],['text','粒子文字']];
export const particleModeIndex=Object.fromEntries(particleModes.map(([id],i)=>[id,i]));
export function seededRandom(seed=921){return()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};}
export function textSamples(text){const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#fff';ctx.font='bold 156px system-ui, sans-serif';const width=ctx.measureText(text).width;ctx.font=`bold ${Math.floor(156*Math.min(1,960/Math.max(1,width)))}px system-ui, sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,512,128);const data=ctx.getImageData(0,0,1024,256).data,points=[];for(let y=0;y<256;y+=3)for(let x=0;x<1024;x+=3)if(data[(y*1024+x)*4+3]>128)points.push([(x-512)/42,(128-y)/42,0]);return points;}
export function particleGeometry(mode,count,samples=[]){if(!(mode in particleModeIndex))throw new Error('未知粒子模式');count=Math.max(1,Math.floor(count));const r=seededRandom(),p=new Float32Array(count*3),a=new Float32Array(count*4);for(let i=0;i<count;i++){const u=r(),v=r(),w=r(),q=r();let x=0,y=0,z=0;
 if(mode==='stars'){const theta=u*6.2831853,cos=v*2-1,rad=8+25*w,k=Math.sqrt(1-cos*cos);x=rad*k*Math.cos(theta);y=rad*cos;z=rad*k*Math.sin(theta);}
 if(mode==='galaxy'){const radius=Math.sqrt(u)*13,angle=(i%5)*6.2831853/5+radius*.42+(v-.5)*(.25+radius*.04);x=Math.cos(angle)*radius;y=(w-.5)*(1.2-radius*.06);z=Math.sin(angle)*radius;}
 if(mode==='fireworks'){const theta=u*6.2831853,cos=v*2-1,k=Math.sqrt(1-cos*cos);x=k*Math.cos(theta);y=cos;z=k*Math.sin(theta);}
 if(mode==='fire'||mode==='smoke'){x=(u-.5)*2;y=0;z=(v-.5)*2;}
 if(mode==='rain'||mode==='snow'){x=(u-.5)*28;y=w*22-11;z=(v-.5)*20;}
 if(mode==='text'){const point=samples.length?samples[Math.floor(u*samples.length)]:[(u-.5)*16,(v-.5)*4,0];[x,y,z]=point;z+=(w-.5)*.35;}
 p.set([x,y,z],i*3);a.set([u,v,w,q],i*4);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('aSeed',new THREE.BufferAttribute(a,4));return g;}
export const particleVertex=`attribute vec4 aSeed;
uniform float uTime,uMode,uSize,uDpr,uMax,uTwinkle,uWind,uSpread;
uniform vec3 uColor;
varying vec3 vColor; varying float vAlpha;
void main(){
 vec3 p=position; float t=uTime; float life=fract(t*.33+aSeed.w); float s=uSize; vAlpha=1.; vColor=uColor;
 if(uMode<.5){float pulse=mix(1.,.6+.4*sin(t*2.6+aSeed.w*38.),uTwinkle);vAlpha=pulse;s*=.45+aSeed.w*1.1;vColor=mix(uColor,vec3(1.,.64,.3),smoothstep(.83,1.,aSeed.x));}
 else if(uMode<1.5){float r=length(p.xz);float a=t*.3/(1.+r*.12);p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;vColor=mix(vec3(1.,.45,.15),uColor,smoothstep(0.,12.,r));s*=.65+aSeed.w;vAlpha=.65;}
 else if(uMode<2.5){float group=floor(aSeed.w*6.);float age=mod(t+group*.53,3.5);float angle=group*2.39996+floor((t+group*.53)/3.5)*1.7;vec3 center=vec3(cos(angle)*7.,2.+group*.75,sin(angle)*4.);p=center+position*(age*.5+age*5.)*(.55+aSeed.z*.45)*uSpread;p.y-=age*age*1.6;vAlpha=pow(max(0.,1.-age/3.5),1.5);vColor=mix(uColor,.55+.45*cos(vec3(0.,2.094,4.188)+angle),.85);s*=.7+aSeed.x;}
 else if(uMode<3.5){life=fract(t*(.45+aSeed.z*.25)+aSeed.w);p.xz*=mix(1.6,.25,life)*uSpread;p.y=life*8.-4.;p.x+=sin(life*10.+aSeed.x*6.)*life*.7+uWind*life;vAlpha=sin(life*3.14159)*.75;vColor=mix(vec3(1.,.78,.12),vec3(1.,.055,.005),life);vColor=mix(vColor,uColor,.15);s*=mix(2.4,.65,life);}
 else if(uMode<4.5){p.y=mod(position.y+11.-t*(13.+aSeed.w*9.),22.)-11.;p.x=mod(position.x+14.+t*uWind,28.)-14.;s*=.6;vAlpha=.7;}
 else if(uMode<5.5){p.y=mod(position.y+11.-t*(1.+aSeed.w*2.),22.)-11.;p.x+=sin(t*.8+aSeed.x*22.)*.8+sin(t*.3)*uWind;s*=.6+aSeed.z;vAlpha=.85;}
 else if(uMode<6.5){life=fract(t*.17+aSeed.w);p.xz*=mix(.6,5.,life)*uSpread;p.y=life*13.-6.;p.x+=uWind*life*2.+sin(life*7.+aSeed.z*7.)*life;vAlpha=sin(life*3.14159)*.18;s*=mix(3.,12.,life);vColor=mix(uColor,vec3(.22,.27,.34),life);}
 else{p+=vec3(sin(t+aSeed.x*22.),cos(t*.8+aSeed.z*12.),sin(t*.7+aSeed.w*18.))*.15*uSpread;vAlpha=.75+.25*sin(t*2.+aSeed.w*32.);s*=.8;}
 vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(s*uDpr*clamp(30./max(1.,-mv.z),.4,3.),1.,uMax);
 if(uMode>3.5&&uMode<4.5)gl_PointSize=min(gl_PointSize*3.,uMax);
}`;
export const particleFragment=`uniform float uMode; varying vec3 vColor; varying float vAlpha;
void main(){vec2 q=gl_PointCoord-.5;float d=length(q);float a=1.-smoothstep(.03,.5,d);
 if(uMode>3.5&&uMode<4.5) a=(1.-smoothstep(.055,.16,abs(q.x+q.y*.15)))*(1.-smoothstep(.32,.5,abs(q.y)));
 if(uMode>5.5&&uMode<6.5)a=exp(-d*d*17.)*(1.-smoothstep(.38,.5,d));
 if(a<.003)discard;gl_FragColor=vec4(vColor,a*vAlpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export function create(rt){rt.scene.background.set(0x050917);rt.fitSphere(17,[0,0,0],[0,.12,1]);rt.controls.minDistance=3;let mode='stars',count=12000,text='THREE.JS',spin=.08;
 const gl=rt.renderer.getContext(),uniforms={uTime:{value:0},uMode:{value:0},uSize:{value:4},uDpr:{value:1},uMax:{value:gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1]},uTwinkle:{value:1},uWind:{value:.5},uSpread:{value:1},uColor:{value:new THREE.Color('#9acbff')}};
 const mat=new THREE.ShaderMaterial({uniforms,vertexShader:particleVertex,fragmentShader:particleFragment,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
 const points=new THREE.Points(particleGeometry(mode,count),mat);points.frustumCulled=false;rt.add(points);
 const colors={stars:'#9acbff',galaxy:'#a1b5ff',fireworks:'#ffda99',fire:'#ff842b',rain:'#8fbcff',snow:'#e0f5ff',smoke:'#9aa6b5',text:'#61f7d1'};
 function rebuild(){const old=points.geometry;points.geometry=particleGeometry(mode,count,mode==='text'?textSamples(text):[]);old.dispose();}
 select(rt,'粒子特效',mode,particleModes,v=>{mode=v;uniforms.uMode.value=particleModeIndex[v];uniforms.uColor.value.set(colors[v]);mat.blending=v==='smoke'?THREE.NormalBlending:THREE.AdditiveBlending;mat.needsUpdate=true;points.rotation.set(0,0,0);rebuild();rt.fitSphere(v==='stars'?17:15,[0,0,0],v==='galaxy'?[0,.85,1]:[0,.08,1]);});
 select(rt,'粒子数量',String(count),[['2000','2,000'],['6000','6,000'],['12000','12,000'],['30000','30,000'],['60000','60,000'],['100000','100,000']],v=>{count=Number(v);rebuild();});
 range(rt,'粒子大小',4,1,16,.25,v=>uniforms.uSize.value=v);range(rt,'星空旋转速度',spin,0,.5,.01,v=>spin=v);range(rt,'风力',.5,-3,3,.1,v=>uniforms.uWind.value=v);range(rt,'扩散范围',1,0,2,.05,v=>uniforms.uSpread.value=v);toggle(rt,'星空闪烁',true,v=>uniforms.uTwinkle.value=+v);
 rt.param({type:'color',label:'粒子色调',value:colors.stars,live:()=>`#${uniforms.uColor.value.getHexString()}`,apply:v=>uniforms.uColor.value.set(v)});
 rt.param({type:'text',label:'粒子文字（最多 24 字）',value:text,when:()=>mode==='text',apply:v=>{text=Array.from(v.trim()||'THREE.JS').slice(0,24).join('');if(mode==='text')rebuild();}});
 rt.readout('GPU 粒子数据',()=>`${particleModes[particleModeIndex[mode]][1]} · ${count.toLocaleString()} 点\n静态 position + aSeed：${(count*28/1024).toFixed(1)} KiB\n每帧仅更新 Uniform 与对象变换`);
 return{resize:(w,h,dpr)=>uniforms.uDpr.value=dpr,update:(dt,t)=>{uniforms.uTime.value=t;if(mode==='stars')points.rotation.y+=dt*spin;}};
}
