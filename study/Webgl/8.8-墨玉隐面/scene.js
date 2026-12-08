/* 教学说明 8.8 · 墨玉隐面 · Ray Marching 隐式曲面
 * 原理：SDF 表示空间点到表面的有符号距离，球面追踪按距离推进并用有限差分计算法线。
 * 阅读重点：SDF / sphere tracing
 * 验证：步进热图反映计算负载，融合参数改变隐式曲面连接形态。
 */
'use strict';
const L=Lab(),P=Pass(L),{control,select,run,orbit,M}=L;const mode=select('显示通道',['隐式曲面','步数热图','法线']),smooth=control('光滑并集半径',.02,1,.02,.38),steps=control('最大步数',16,128,8,80),offset=control('球体间距',.4,1.8,.05,1.05);
const shader=P.shader(`#version 300 es
precision highp float;in vec2 uv;out vec4 frag;uniform mat4 invVP;uniform vec3 eye;uniform float smoothK,steps,offset,mode;float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}float scene(vec3 p){float a=length(p-vec3(-offset*.5,.22,0))-.84,b=length(p-vec3(offset*.5,.22,0))-.84;float ring=length(vec2(length(p.xz)-.87,p.y+.55))-.23;return smin(smin(a,b,smoothK),ring,smoothK);}vec3 normal(vec3 p){vec2 e=vec2(.002,0);return normalize(vec3(scene(p+e.xyy)-scene(p-e.xyy),scene(p+e.yxy)-scene(p-e.yxy),scene(p+e.yyx)-scene(p-e.yyx)));}void main(){vec4 h=invVP*vec4(uv*2.-1.,1,1);vec3 d=normalize(h.xyz/h.w-eye);float t=0.,cnt=0.;bool hit=false;vec3 p;for(int i=0;i<128;i++){if(float(i)>=steps)break;p=eye+d*t;float s=scene(p);cnt+=1.;if(s<.0015){hit=true;break;}t+=max(s,.0005);if(t>25.)break;}vec3 bg=mix(vec3(.035,.07,.10),vec3(.09,.15,.18),uv.y);if(mode==1.){frag=vec4(mix(vec3(.07,.22,.38),vec3(1.,.38,.10),cnt/steps),1);return;}if(!hit){frag=vec4(bg,1);return;}vec3 n=normal(p);if(mode==2.){frag=vec4(n*.5+.5,1);return;}vec3 l=normalize(vec3(-3,5,4)-p),v=normalize(eye-p);float diffuse=max(dot(n,l),0.),spec=pow(max(dot(n,normalize(l+v)),0.),45.);vec3 col=mix(vec3(.06,.33,.29),vec3(.28,.65,.51),smoothstep(-.7,.8,p.y));frag=vec4(col*(.22+.78*diffuse)+spec*.45,1);}`);
run(()=>{let cam=orbit(6,[0,0,0]);P.full(shader,{}, {invVP:M.inverse(cam.vp),eye:cam.eye,smoothK:smooth(),steps:steps(),offset:offset(),mode:['隐式曲面','步数热图','法线'].indexOf(mode())});return `SDF sphere tracing · ${steps()} 步上限 · 无三维网格 · ${mode()}`;});
