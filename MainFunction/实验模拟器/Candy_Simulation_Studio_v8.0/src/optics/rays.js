import {dot,scale,add,sub,unit,neg,clamp} from '../core/math.js';
export function reflect(d,n){return unit(sub(d,scale(n,2*dot(d,n))));}
export function refract(d,n,n1,n2){const c=clamp(-dot(d,n),0,1),eta=n1/n2,k=1-eta*eta*(1-c*c);return k<0?null:unit(add(scale(d,eta),scale(n,eta*c-Math.sqrt(k))));}
export function fresnel(d,n,n1,n2){const c=clamp(-dot(d,n),0,1),t=refract(d,n,n1,n2);if(!t)return 1;const ct=-dot(t,n),rs=(n1*c-n2*ct)/(n1*c+n2*ct),rp=(n2*c-n1*ct)/(n2*c+n1*ct);return .5*(rs*rs+rp*rp);}
// Sequential interface in homogeneous half spaces. Normal points into incident medium.
export function planeHit(o,d,p,n,max=100){const den=dot(d,n);if(Math.abs(den)<1e-10)return null;const t=dot(sub(p,o),n)/den;return t>1e-6&&t<=max?{distance:t,point:add(o,scale(d,t))}:null;}
