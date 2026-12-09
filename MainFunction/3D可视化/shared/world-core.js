/* RC2.1 世界空间：列主序 TRS、统一相机与灯光、确定性对象动画。角度存储为度。 */
(()=>{'use strict';
const G=StudioGraphics,rad=x=>x*Math.PI/180;
function rotateZ(m,t){const c=Math.cos(t),s=Math.sin(t);for(let i=0;i<4;i++){const a=m[i],b=m[4+i];m[i]=a*c+b*s;m[4+i]=b*c-a*s;}return m;}
function model(o,t,local,duration){const f=o.animate?G.clamp(local/duration,0,1):0,p=o.position.map((v,i)=>v+(o.endPosition[i]-v)*f),r=o.rotation;return G.scale(rotateZ(G.rotateY(G.rotateX(G.translate(G.identity(),...p),rad(r[0])),rad(r[1]+o.spin*t)),rad(r[2])),o.scale,o.scale,o.scale);}
function camera(c,w,h){const x=rad(c.pitch),y=rad(c.yaw),view=G.view(x,y,c.distance),vp=G.multiply(G.fitPerspective(rad(c.fov),w/h,.1,100),view);return {view,vp,eye:[-Math.sin(y)*Math.cos(x)*c.distance,Math.sin(x)*c.distance,Math.cos(y)*Math.cos(x)*c.distance],light:c.light};}
// 顺序分为不透明实体与半透明粒子；所有对象共享同一深度附件。
function ordered(layers,assets){const rank=l=>['lab','director'].includes(assets.get(l.asset)?.work.module)?1:0;return layers.filter(l=>l.world&&l.visible).slice().sort((a,b)=>rank(a)-rank(b));}
window.StudioWorld=Object.freeze({model,camera,ordered,rotateZ});})();
