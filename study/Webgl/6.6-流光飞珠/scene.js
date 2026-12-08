/* 教学说明 6.6 · 流光飞珠 · Motion Blur
 * 原理：由当前和前一帧的位置计算屏幕速度，在速度方向采样颜色并结合深度抑制串色。
 * 阅读重点：velocity buffer / motion blur
 * 验证：高速物体沿运动方向拖影，静止物体变化较少。
 */
'use strict';
const L=Lab(),P=Pass(L),A=Advanced(L,P),{orbit,run,control,select}=L;
const mode=select('显示通道',['运动模糊','原始图像','速度缓冲','线性深度']),speed=control('飞珠运动速度',0,3,.1,1.6),shutter=control('快门强度',0,6,.1,4.0),samples=control('采样数量',4,24,4,16);
const blur=P.shader(A.header+A.reconstruct+`uniform sampler2D colorTex,motionTex;uniform float shutter,samples,mode;uniform vec2 res;vec2 velocity(vec2 p){if(texture(depthTex,p).r>=1.)return vec2(0);return (texture(motionTex,p).rg-128./255.)*.25;}
void main(){vec3 c=texture(colorTex,uv).rgb;float d=texture(depthTex,uv).r;vec2 v=velocity(uv);if(mode==1.){frag=vec4(c,1);return;}if(mode==2.){frag=vec4(abs(v)*26.,0.,1.);return;}
// Approximate neighborhood-max velocity: expands the moving silhouette so the blur can cross its edge.
float z=linearDepth(uv,d),front=z;vec2 chosen=v;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 p=uv+vec2(x,y)*6./res;if(!inside(p))continue;vec2 q=velocity(p);float zz=linearDepth(p,texture(depthTex,p).r);if(length(q)>length(chosen)&&zz<front+.4){chosen=q;front=zz;}}
v=chosen*shutter;if(length(v*res)<.5){frag=vec4(c,1);return;}float w=1.;vec3 sum=c;for(int i=0;i<24;i++){if(float(i)>=samples)break;vec2 p=uv-v*((float(i)+.5)/samples-.5);if(!inside(p))continue;float zz=linearDepth(p,texture(depthTex,p).r);vec2 sv=velocity(p);float moving=1.-smoothstep(.005,.025,length(sv-chosen));float k=zz<front-.35?0.:mix(.65,1.,moving);sum+=texture(colorTex,p).rgb*k;w+=k;}frag=vec4(sum/w,1.);}`);
let previous=null,itemsOld=null,clock=0;
run((t,dt)=>{clock+=dt*speed();const cam=orbit(8.5,[0,1,0]),items=A.scene(clock,'motion'),b=A.getG();A.geometry(b,cam,items,previous||cam,itemsOld||items);previous=cam;itemsOld=items;if(mode()==='线性深度')A.showDepth(b);else P.full(blur,A.textures(b),{...A.values(cam),shutter:shutter(),samples:samples(),mode:['运动模糊','原始图像','速度缓冲'].indexOf(mode())});return `Motion Blur · 物体 + 相机速度 · ${samples()} 次采样 · ${mode()}`;});
