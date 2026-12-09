/* Shader 编辑器只接受 GLSL 片元函数；统一注入坐标、时间及四个参数。 */
(()=>{'use strict';
const HEADER=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 frag;
uniform float uTime;
uniform vec2 uResolution, uMouse;
uniform vec4 uParams;
#define PI 3.14159265359
`;
const FOOTER=`
void main(){vec3 c=paint(uv);frag=vec4(clamp(c,0.,64.),1.);}`;
const nebula=`// 星云：分形噪声、旋转尘埃及星光
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*noise(p);p=mat2(.8,-.6,.6,.8)*p*2.03+7.;a*=.5;}return s;}
vec3 paint(vec2 uv){vec2 p=(uv-.5)*vec2(uResolution.x/uResolution.y,1.);p-=.15*(uMouse-.5);float r=length(p),a=atan(p.y,p.x)+r*5.+uTime*.11;vec2 q=vec2(cos(a),sin(a))*r*5.*uParams.x;float f=fbm(q+fbm(q+uTime*.025)*2.);float lane=exp(-abs(p.y+.18*sin(p.x*5.))*5.);vec3 c=vec3(.008,.012,.035)+mix(vec3(.055,.22,.78),vec3(.91,.12,.55),f)*pow(f,2.)*lane*3.*uParams.y;c+=vec3(.6,.3,.08)*pow(max(0.,1.-r*2.),5.)*3.;vec2 g=p*180.,z=fract(g)-.5;float h=hash(floor(g));c+=step(.986,h)*exp(-dot(z,z)*55.)*vec3(.8,1.,1.5)*(.5+.5*sin(uTime*1.7+h*70.))*uParams.z*2.;return c*uParams.w;}`;
const rings=`// 光环：多层连续能量环，输出允许超过 1.0
vec3 paint(vec2 uv){vec2 p=(uv-.5)*vec2(uResolution.x/uResolution.y,1.);p-=.17*(uMouse-.5);float r=length(p),a=atan(p.y,p.x);vec3 c=vec3(.006,.012,.028);for(int i=0;i<9;i++){float n=float(i);float rr=.10+n*.037+.012*sin(a*(3.+mod(n,3.))+uTime*(.6+n*.06)+n)*uParams.x;float d=abs(r-rr);float pulse=.45+.55*pow(.5+.5*cos(a*5.-uTime*1.2+n),3.);vec3 pal=.52+.48*cos(vec3(0,2,4)+n*.46+a*.65);c+=pal*(exp(-d*d*170000.)*2.8+exp(-d*d*4800.)*.18)*pulse*uParams.y;}c+=vec3(.08,.16,.5)*exp(-r*r*11.)*uParams.z;return c*uParams.w;}`;
const sculpture=`// 环面纽结式 SDF 雕塑：有界光线步进
mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
float map(vec3 p){p.xz=rot(uTime*.22+uMouse.x)*p.xz;p.xy=rot(.35+uMouse.y*.4)*p.xy;float a=atan(p.z,p.x);vec2 q=vec2(length(p.xz)-.83,p.y);q=rot(a*3.)*q;float d=1e3;for(int i=0;i<3;i++){float k=float(i)*2.094395;d=min(d,length(q-vec2(cos(k),sin(k))*.20*uParams.x)-.145);}return d;}
vec3 paint(vec2 uv){vec2 p=(uv-.5)*vec2(uResolution.x/uResolution.y,1.);vec3 ro=vec3(0,0,3.8),rd=normalize(vec3(p*1.3,-1.)),c=vec3(.012,.018,.04)+vec3(.05,.08,.13)*exp(-dot(p,p)*6.);float t=0.;bool hit=false;for(int i=0;i<96;i++){float d=map(ro+rd*t);if(d<.0015){hit=true;break;}t+=max(d*.72,.001);if(t>7.)break;}if(hit){vec3 q=ro+rd*t;float e=.002;vec3 n=normalize(vec3(map(q+vec3(e,0,0))-map(q-vec3(e,0,0)),map(q+vec3(0,e,0))-map(q-vec3(0,e,0)),map(q+vec3(0,0,e))-map(q-vec3(0,0,e))));vec3 l=normalize(vec3(-.65,.8,1.));float diff=max(0.,dot(n,l)),spec=pow(max(0.,dot(reflect(-l,n),-rd)),40.);float rim=pow(1.-max(0.,dot(n,-rd)),2.);vec3 pal=.5+.5*cos(vec3(.4,2.,4.)+q.y*2.+q.x);c=pal*(.14+.9*diff)*uParams.y+vec3(1.,.8,.55)*spec*3.+vec3(.22,.65,1.)*rim*uParams.z;}return c*uParams.w;}`;
const waves=`// 极光丝带：多条连续波面与颜色干涉
vec3 paint(vec2 uv){vec2 p=(uv-.5)*vec2(uResolution.x/uResolution.y,1.);p.y-=.16*(uMouse.y-.5);vec3 c=vec3(.008,.018,.035);for(int i=0;i<12;i++){float n=float(i),y=.17*sin(p.x*4.*uParams.x+uTime*.65+n*.2)+.055*sin(p.x*9.+n*.6-uTime*.45)+(n-5.5)*.018;float d=abs(p.y-y);vec3 pal=.5+.5*cos(vec3(.0,2.1,4.2)+n*.24+p.x*1.5);c+=pal*(exp(-d*d*20000.)*.8+exp(-d*d*1500.)*.08)*exp(-p.x*p.x*2.)*uParams.y;}c+=vec3(.025,.08,.14)*exp(-p.y*p.y*10.)*uParams.z;return c*uParams.w;}`;
const presets=Object.freeze({nebula,rings,sculpture,waves});
function source(body){if(typeof body!=='string'||!body.trim()||body.length>20000)throw Error('请输入 1–20000 字符的 GLSL 函数');return HEADER+'\n#line 1\n'+body+'\n#line 100001\n'+FOOTER;}
window.StudioShader=Object.freeze({presets,source});})();
