/* 教学说明 4.9 · 青铜 G-buffer
 * 原理：MRT 允许一次片元处理输出多个颜色附件，分别存储颜色、位置编码和法线等数据。
 * 阅读重点：gl.drawBuffers / layout(location)
 * 验证：切换缓冲预览时能看到不同属性分量而非同一原图。
 */
'use strict';
const L=Lab(),P=Pass(L),{gl,canvas,program,V,mat,object,box,ball,tube,floor,orbit,run,select,control,uniform,use,sampler,jade,gold,red,dark,white}=L;
const view=select('显示通道',['四分屏','世界位置','法线','颜色','深度','最终光照']),count=control('光源数量',1,6,1,3),ambient=control('环境光',0,.6,.02,.2),speed=control('旋转速度',0,1,.05,.3);
const g=P.sized(P.mrt),gb=program(V,`#version 300 es
precision highp float;in vec3 vWorld,vNormal;uniform vec3 uColor;layout(location=0)out vec4 pos;layout(location=1)out vec4 norm;layout(location=2)out vec4 albedo;
void main(){pos=vec4(vWorld/16.+.5,1);norm=vec4(normalize(vNormal)*.5+.5,1);albedo=vec4(uColor,1);}`);
const lighting=P.shader(`#version 300 es
precision highp float;in vec2 uv;uniform sampler2D posTex,normTex,colorTex,depthTex;uniform float uMode,uCount,uAmbient,uTime;uniform vec3 uEye;out vec4 frag;
vec3 lightingAt(vec2 p){vec4 encodedPos=texture(posTex,p);if(encodedPos.a<.5)return vec3(.04,.075,.09);vec3 w=(encodedPos.rgb-.5)*16.,n=normalize(texture(normTex,p).rgb*2.-1.),albedo=texture(colorTex,p).rgb,acc=albedo*uAmbient;
for(int i=0;i<6;i++){if(float(i)>=uCount)break;float a=float(i)*6.2831853/6.+uTime;vec3 light=vec3(cos(a)*3.,2.6+sin(a*.7),sin(a)*3.);vec3 delta=light-w;float d=length(delta);vec3 l=delta/max(d,.001),h=normalize(l+normalize(uEye-w));vec3 lc=mix(vec3(1.,.63,.34),vec3(.35,.83,1.),float(i%2));float ndl=max(dot(n,l),0.);acc+=(albedo*ndl+.25*pow(max(dot(n,h),0.),32.)*step(.001,ndl))*lc*2.4/(1.+d*d*.45);}return acc;}
vec3 channel(vec2 p,int m){vec4 a=texture(posTex,p);if(a.a<.5)return vec3(.04,.075,.09);if(m==0)return a.rgb;if(m==1)return texture(normTex,p).rgb;if(m==2)return texture(colorTex,p).rgb;if(m==3){float z=texture(depthTex,p).r*2.-1.;float linear=.2*100./(100.1-z*99.9);return vec3(clamp(1.-linear/20.,0.,1.));}return lightingAt(p);}
void main(){int m=int(uMode+.5);if(m==5){int cell=int(uv.x>.5)+2*int(uv.y>.5);frag=vec4(channel(fract(uv*2.),cell),1);}else frag=vec4(channel(uv,m),1);}`);
run(t=>{const b=g(),cam=orbit(8,[0,.75,0]);gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
object(floor,mat([0,0,0],[0,0,0],[7,1,7]),dark,cam,gb);object(box,mat([-1.7,.95,0],[.1,t*speed(),.15],[1.5,1.8,1.5]),jade,cam,gb);object(ball,mat([0,1.1,0],[0,0,0],[1.9,1.9,1.9]),gold,cam,gb);object(tube,mat([1.8,.85,0],[0,t*.25,.2],[1.35,1.7,1.35]),red,cam,gb);
const modes=['世界位置','法线','颜色','深度','最终光照','四分屏'];P.full(lighting,{posTex:b.colors[0],normTex:b.colors[1],colorTex:b.colors[2],depthTex:b.depth},{uMode:modes.indexOf(view()),uCount:count(),uAmbient:ambient(),uTime:t*speed(),uEye:cam.eye});return `${view()} · RGBA8 ×3 + 深度24 · 位置范围 ±8 世界单位 · ${count()} 个点光源（最终光照模式）`;});
