/* 音乐场景的纯数学层。固定粒子 ID、预分配数据，无逐帧对象分配。 */
(()=>{'use strict';
const TAU=2*Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const palettes={cosmic:[[.12,.55,1],[.73,.26,1],[.76,.96,1]],ember:[[1,.18,.12],[1,.58,.22],[1,.91,.65]],jade:[[.07,.72,.51],[.25,.55,1],[.65,1,.85]]};
function create(n){const p=new Float32Array(n*3),c=new Float32Array(n*3),s=new Float32Array(n*2),base=new Float32Array(n*3);for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),a=i*2.39996323;base[i*3]=Math.cos(a)*r;base[i*3+1]=y;base[i*3+2]=Math.sin(a)*r;}return {n,p,c,s,base};}
function update(b,settings,a,t,mouse={active:false,x:0,y:0}){const {n,p,c,s,base}=b,colors=palettes[settings.palette],gain=settings.sensitivity,bass=a.bass*gain,mid=a.mid*gain,high=a.high*gain,beat=a.beat*gain;const mode=settings.mode;
for(let i=0;i<n;i++){const j=i*3,k=i*2,frac=(i+.5)/n,band=i%64,v=a.spectrum[band]*gain,phase=frac*TAU;let x,y,z,weight=v,sz=.78+.58*(i%7)/6;
if(mode==='sphere'){const bx=base[j],by=base[j+1],bz=base[j+2],f=.88+Math.abs(by)*.07+v*.24+bass*.15+beat*.13+.035*Math.sin(t*2.2+by*12);x=bx*f;y=by*f;z=bz*f;weight=(v+Math.abs(by))*.5;}
else if(mode==='ring'){const ring=Math.floor(i/64),levels=Math.ceil(n/64),q=ring/Math.max(1,levels-1),angle=band*TAU/64+(.016*Math.sin(ring*2.4));const r=.62+q*(.18+v*.75)+bass*.10;x=r*Math.cos(angle);z=r*Math.sin(angle);y=(q-.5)*(.12+v*.24)+.045*Math.sin(phase*13+t);sz*=.82;}
else if(mode==='terrain'){const row=Math.floor(i/64),rows=Math.ceil(n/64),d=row/Math.max(1,rows-1),q=band/63;x=(q-.5)*2.7;z=(d-.5)*2.2;const envelope=.68+.32*Math.sin(d*9-t*2+q*5);y=-.53+v*.84*envelope+.10*Math.sin(q*12+d*9-t*2);sz*=.8;}
else if(mode==='galaxy'){const arm=i%4,r=Math.sqrt(frac)*(1.25+bass*.15),ang=arm*TAU/4+r*3.6+t*.25+v*.18;x=r*Math.cos(ang);z=r*Math.sin(ang);y=(base[j+1])*(.10+v*.26);weight=v+frac*.35;}
else if(mode==='helix'){const lane=i%2,q=Math.floor(i/2)/Math.max(1,Math.ceil(n/2)-1),ang=q*TAU*3+lane*Math.PI+t*.55,r=.38+v*.28+beat*.1;x=r*Math.cos(ang);z=r*Math.sin(ang);y=(q-.5)*2.7;weight=q+v*.25;}
else if(mode==='tunnel'){const ring=Math.floor(i/64),q=ring/Math.max(1,Math.ceil(n/64)-1),a2=band*TAU/64+t*.2,r=.65+.3*v+.12*beat;x=r*Math.cos(a2);y=r*Math.sin(a2);z=(q-.5)*3.2;weight=v+q*.4;}
else if(mode==='burst'){const q=(i%113)/112,r=.27+q*.69+beat*(.24+q*.4)+v*.2;x=base[j]*r;y=base[j+1]*r;z=base[j+2]*r;weight=clamp(q+beat*.3,0,1);}
else{const lane=i%12,q=Math.floor(i/12)/Math.max(1,Math.ceil(n/12)-1),idx=Math.min(a.wave.length-1,Math.floor(q*(a.wave.length-1))),amp=(a.wave[idx]-128)/128;x=(q-.5)*2.65;y=amp*1.45*gain+.13*Math.sin(q*TAU*3+t*1.8+lane*.23)+(lane-5.5)*.025;z=(lane-5.5)*.095;weight=Math.abs(amp)*gain+q*.5;sz*=.85;}
// 力场使用当前相机下的投影近似，由 UI 将屏幕坐标逆变换至对象空间。
if(mouse.active&&settings.force!=='none'){const dx=mouse.x-x,dy=mouse.y-y,dz=(mouse.z||0)-z,dist=dx*dx+dy*dy+dz*dz,fall=settings.strength*Math.exp(-dist*3);if(settings.force==='vortex'){x-=dy*fall*.65;y+=dx*fall*.65;}else{const sign=settings.force==='attract'?1:-1;x+=dx*fall*sign*.8;y+=dy*fall*sign*.8;z+=dz*fall*sign*.8;}}
p[j]=x;p[j+1]=y;p[j+2]=z;const mix=clamp(weight*.75+frac*.25,0,1),shine=clamp(beat*.22+high*.08,0,.4),brightness=.83+clamp(v*.4+beat*.18,0,.17);for(let k2=0;k2<3;k2++)c[j+k2]=(colors[0][k2]*(1-mix)+colors[1][k2]*mix)*(1-shine)*brightness+colors[2][k2]*shine;s[k]=sz*(1+v*.30+beat*.18);s[k+1]=0;
}return b;}
window.StudioMusicCore=Object.freeze({create,update,palettes});})();
