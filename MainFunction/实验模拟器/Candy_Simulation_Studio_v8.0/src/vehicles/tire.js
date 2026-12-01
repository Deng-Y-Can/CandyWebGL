import {clamp} from '../core/math.js';
export function magic(s,B,C,D,E){const x=B*s;return D*Math.sin(C*Math.atan(x-E*(x-Math.atan(x))));}
// Calibratable simplified MF, load sensitivity and combined slip ellipse (not a full MF-Tyre dataset).
export function tireForces({slip,angle,camber=0,load,mu=1,reference=3000,Bx=10,Cx=1.65,Ex=.35,By=7,Cy=1.35,Ey=-.3,loadSensitivity=.12,camberGain=.12,trail=.05}){if(load<=0||mu<=0)return {fx:0,fy:0,mz:0,capacity:0};const D=mu*load*clamp(1-loadSensitivity*(load/reference-1),.5,1.4),x=magic(slip,Bx,Cx,D,Ex),y=magic(-angle+camberGain*camber,By,Cy,D,Ey),scale=Math.min(1,D/Math.max(1e-12,Math.hypot(x,y)));return {fx:x*scale,fy:y*scale,mz:-y*scale*trail*Math.exp(-3*Math.abs(angle)),capacity:D};}
