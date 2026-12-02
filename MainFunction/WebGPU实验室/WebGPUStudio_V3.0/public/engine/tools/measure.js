import {V3,clamp} from '../math/math.js';
export const distance=(a,b)=>V3.len(V3.sub(a,b));
export function angle(a,b,c){const u=V3.sub(a,b),v=V3.sub(c,b),l=V3.len(u)*V3.len(v);return l>1e-12?Math.acos(clamp(V3.dot(u,v)/l,-1,1))*180/Math.PI:null;}
export const triangleArea=(a,b,c)=>.5*V3.len(V3.cross(V3.sub(b,a),V3.sub(c,a)));
export function measurement(mode,points){const [a,b,c]=points;if(mode==='point')return `XYZ ${a.map(v=>v.toFixed(4)).join(', ')}`;if(mode==='distance')return `距离 ${distance(a,b).toFixed(4)} u`;if(mode==='angle'){const x=angle(a,b,c);return x===null?'无效角度（点重合）':`角度 ${x.toFixed(2)}°`;}if(mode==='area')return `三角面积 ${triangleArea(a,b,c).toFixed(4)} u²`;return '';}
export function validMark(m){return m&&['point','distance','angle','area','note'].includes(m.mode)&&typeof m.label==='string'&&m.label.length<=200&&Array.isArray(m.points)&&m.points.length===({point:1,distance:2,angle:3,area:3,note:1}[m.mode])&&m.points.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite));}
