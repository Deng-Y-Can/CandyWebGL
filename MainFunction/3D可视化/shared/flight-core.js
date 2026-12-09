/* 公共六自由度相机。位置为 JS double，GPU 仅接收相机相对坐标。四元数 [x,y,z,w]。 */
(()=>{'use strict';
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),scale=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>Math.hypot(...a),unit=a=>scale(a,1/(norm(a)||1));
const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-dot(a.slice(0,3),b.slice(0,3))];
const axis=(a,t)=>[...scale(unit(a),Math.sin(t/2)),Math.cos(t/2)],conj=q=>[-q[0],-q[1],-q[2],q[3]];
function rotate(q,v){const t=scale(cross(q.slice(0,3),v),2);return add(add(v,scale(t,q[3])),cross(q.slice(0,3),t));}
function look(dir){const f=unit(dir);if(norm(f)<.5)return [0,0,0,1];const d=Math.max(-1,Math.min(1,-f[2]));if(d<-.999999)return [0,1,0,0];return unit([...cross([0,0,-1],f),1+d]);}
function create(position=[0,8,85]){return {position:position.slice(),q:look([0,-8,-85]),velocity:[0,0,0],speed:24};}
function turn(c,yaw,pitch,roll=0){c.q=unit(mul(mul(mul(c.q,axis([0,1,0],yaw)),axis([1,0,0],pitch)),axis([0,0,1],roll)));}
function step(c,local,dt,boost=1){dt=Math.max(0,Math.min(.1,dt));const v=scale(rotate(c.q,unit(local)),c.speed*boost*Math.min(1,norm(local))),a=1-Math.exp(-dt*5);c.velocity=c.velocity.map((x,i)=>x+(v[i]-x)*a);c.position=add(c.position,scale(c.velocity,dt));}
function view(q){const r=rotate(q,[1,0,0]),u=rotate(q,[0,1,0]),b=rotate(q,[0,0,1]);return new Float32Array([r[0],u[0],b[0],0,r[1],u[1],b[1],0,r[2],u[2],b[2],0,0,0,0,1]);}
function visible(p,r,q,tan,aspect,far){const v=rotate(conj(q),p),z=-v[2];return z+r>.03&&z-r<far&&Math.abs(v[0])<=Math.max(0,z)*tan*aspect+r*Math.hypot(1,tan*aspect)&&Math.abs(v[1])<=Math.max(0,z)*tan+r*Math.hypot(1,tan);}
function approach(c,target,stop,dt){const delta=sub(target,c.position),d=norm(delta);if(d<1e-8){c.velocity=[0,0,0];return true;}c.q=look(delta);const gap=d-stop,amount=Math.min(Math.abs(gap),Math.max(2,Math.min(5000,Math.abs(gap)*1.8))*dt);c.position=add(c.position,scale(unit(delta),Math.sign(gap)*amount));c.velocity=[0,0,0];return Math.abs(gap)<.05;}
window.StudioFlight=Object.freeze({add,sub,scale,dot,cross,norm,unit,mul,axis,conj,rotate,look,create,turn,step,view,visible,approach});
})();
