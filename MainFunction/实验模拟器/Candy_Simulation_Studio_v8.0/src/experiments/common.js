import {Frame} from '../render/renderer.js';import {add,scale,sub,len} from '../core/math.js';
export const number=(id,label,value,min,max,step=0.1)=>({id,label,value,min,max,step,type:'number'});
export const choice=(id,label,value,options)=>({id,label,value,options,type:'select'});
export const defaults=d=>Object.fromEntries(d.params.map(p=>[p.id,p.value]));
export function worldFrame(world,{debug=true,selected=0}={}){const f=new Frame();for(const b of world.bodies){const c=b.id===selected?'#f8d07b':b.color,alpha=b.trigger?.18:1;if(b.shape==='sphere')f.sphere(b.p,b.r,c,alpha);else f.box(b.p,b.h,c,b.q,alpha);}if(debug){for(const c of world.contacts)for(const p of c.points){f.sphere(p,.045,'#ff9d6e');f.arrow(p,add(p,scale(c.n,.4)),'#ff9d6e');}for(const j of [...world.joints,...world.forces])if(j.a&&j.b)f.rod(j.a.p,j.b.p,.025,'#d6bc81');}return f;}
export const ground=w=>w.add({name:'地面',shape:'box',type:'static',p:[0,-.25,0],h:[9,.25,9],color:'#344b60',friction:.8,restitution:.65});
export const trail=(f,points,c='#6bdbdd')=>{for(let i=1;i<points.length;i++)f.line(points[i-1],points[i],c);};
