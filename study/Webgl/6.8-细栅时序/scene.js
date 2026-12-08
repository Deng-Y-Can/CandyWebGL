/* 教学说明 6.8 · 细栅时序 · TAA
 * 原理：抖动投影矩阵产生亚像素采样，重投影历史颜色并做邻域限制与拒绝。
 * 阅读重点：Halton / history
 * 验证：稳定帧累积后细线更平滑，视角变化时历史需要重新匹配。
 */
'use strict';
const L=Lab({antialias:false}),P=Pass(L),A=Advanced(L,P),{canvas,M,orbit,run,control,select,target}=L;
const mode=select('显示通道',['TAA 历史累积','无抗锯齿','抖动当前帧','历史拒绝遮罩']),weight=control('历史权重',0,.97,.01,.88),amp=control('抖动幅度（像素）',0,1.5,.05,1),enabled=L.toggle('启用深度拒绝',true);
const g=[P.sized(P.mrt),P.sized(P.mrt)],history=[P.sized(target),P.sized(target)];let frame=0,prev=null,lastSize='',lastMode='',lastAmp=-1,lastTime=0;
function halton(i,b){let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b);}return r;}
const resolve=P.shader(A.header+A.reconstruct+`uniform sampler2D colorTex,historyTex,prevDepth;uniform mat4 prevVP;uniform vec2 res;uniform float valid,weight,mode,rejectDepth;
void main(){vec3 cur=texture(colorTex,uv).rgb;float d=texture(depthTex,uv).r;bool ok=valid>.5&&d<.999999;vec2 prevUV=uv;if(ok){vec4 p=prevVP*vec4(worldAt(uv,d),1.);vec3 n=p.xyz/p.w*.5+.5;prevUV=n.xy;ok=p.w>0.&&inside(prevUV)&&n.z>0.&&n.z<1.;if(ok&&rejectDepth>.5){float pd=texture(prevDepth,prevUV).r;ok=abs(pd-n.z)<.0012;}}
vec3 low=cur,high=cur;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 c=texture(colorTex,uv+vec2(x,y)/res).rgb;low=min(low,c);high=max(high,c);}vec3 hist=clamp(texture(historyTex,prevUV).rgb,low,high);vec3 c=mix(cur,hist,ok?weight:0.);frag=vec4(mode>2.5?vec3(ok?0.:1.):c,1.);}`);
run(t=>{let m=mode(),size=canvas.width+'x'+canvas.height;let invalid=size!==lastSize||m!==lastMode||amp()!==lastAmp||t<lastTime;let i=frame%2,j=1-i,b=g[i](),old=g[j](),h=history[i](),hOld=history[j](),cam=orbit(9,[0,1.1,0]);if(m!=='无抗锯齿'){let k=frame%8+1;cam.proj=Array.from(cam.proj);cam.proj[8]+=2*(halton(k,2)-.5)*amp()/canvas.width;cam.proj[9]+=2*(halton(k,3)-.5)*amp()/canvas.height;cam.vp=M.multiply(cam.proj,cam.view);}A.geometry(b,cam,A.scene(0,'taa'));let vals={...A.values(cam),prevVP:(prev||cam).vp,valid:prev&&!invalid?1:0,weight:weight(),mode:0,rejectDepth:enabled()?1:0},tex={...A.textures(b),historyTex:hOld.color,prevDepth:old.depth};P.full(resolve,tex,vals,h.f);if(m==='历史拒绝遮罩')P.full(resolve,tex,{...vals,mode:3});else P.full(P.copy,{image:m==='TAA 历史累积'?h.color:b.colors[0]});prev=cam;frame++;lastSize=size;lastMode=m;lastAmp=amp();lastTime=t;return `TAA · 8 点 Halton 抖动 · 静态网格深度重投影 · ${invalid?'历史重置':m}`;});
