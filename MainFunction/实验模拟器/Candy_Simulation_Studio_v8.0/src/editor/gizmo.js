import {add,sub,scale,dot,len,unit,rot,qmul,qaxis,qnorm} from '../core/math.js';
export const axisList=[[1,0,0],[0,1,0],[0,0,1]];export const colors=['#ed7274','#83d595','#6a9fee'];
// closest parameter on world axis and closest forward ray point; robust near-parallel rejection.
export function axisRay(p,a,ray){const d=unit(ray.d),w=sub(ray.o,p),k=dot(d,a),den=1-k*k;if(den<1e-5)return null;const u=(dot(w,a)-k*dot(w,d))/den,t=k*u-dot(w,d);if(t<0)return null;return {u,t,distance:len(sub(add(p,scale(a,u)),add(ray.o,scale(d,t))))};}
export function gizmoHit(p,q,ray,size,mode){let hit=null;for(let i=0;i<3;i++){const axis=mode==='translate'?axisList[i]:rot(q,axisList[i]),h=axisRay(p,axis,ray);if(h&&h.u>=size*.28&&h.u<=size*1.18&&h.distance<size*.13&&(!hit||h.distance<hit.distance))hit={...h,axis,i};}return hit;}
export function transformDrag(start,mode,delta,size){if(mode==='translate')return {p:add(start.p,scale(start.axis,delta)),q:start.q,s:start.s};if(mode==='rotate')return {p:start.p,q:qnorm(qmul(qaxis(start.axis,delta/size*Math.PI),start.q)),s:start.s};const s=[...start.s];s[start.i]=Math.max(.02,Math.min(1000,s[start.i]*Math.exp(delta/size)));return {p:start.p,q:start.q,s};}
