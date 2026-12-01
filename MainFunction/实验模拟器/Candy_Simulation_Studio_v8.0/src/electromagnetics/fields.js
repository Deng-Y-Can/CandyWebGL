import {add,sub,scale,cross,dot,len} from '../core/math.js';
export const K=8.9875517923e9,MU0=4*Math.PI*1e-7;
export function electricField(p,charges,softening=.12){let E=[0,0,0];for(const c of charges){const r=sub(p,c.p),d2=dot(r,r)+softening**2;E=add(E,scale(r,K*c.q/d2**1.5));}return E;}
// Circular loop in XZ plane; current orientation +Y. Midpoint Biot-Savart quadrature.
export function loopField(p,{center=[0,0,0],radius=1,current=1,segments=64,softening=.08}={}){let B=[0,0,0];const da=2*Math.PI/segments;for(let i=0;i<segments;i++){const a=(i+.5)*da,c=add(center,[radius*Math.cos(a),0,-radius*Math.sin(a)]),dl=[-radius*Math.sin(a)*da,0,-radius*Math.cos(a)*da],r=sub(p,c);B=add(B,scale(cross(dl,r),1e-7*current/(dot(r,r)+softening**2)**1.5));}return B;}
export function boris(v,E,B,qm,dt){const v0=add(v,scale(E,qm*dt/2)),t=scale(B,qm*dt/2),s=scale(t,2/(1+dot(t,t))),prime=add(v0,cross(v0,t));return add(add(v0,cross(prime,s)),scale(E,qm*dt/2));}
export function particleStep(p,v,field,qm,dt){const mid=add(p,scale(v,dt/2)),{E,B}=field(mid),next=boris(v,E,B,qm,dt);return {p:add(mid,scale(next,dt/2)),v:next};}
