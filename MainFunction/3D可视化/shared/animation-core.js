/* 公共时间轴：绝对时间求值，无帧累积误差；支持数值及 RGB 三通道，便于以后扩展。 */
(()=>{'use strict';const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));const easing={linear:t=>t,smooth:t=>t*t*(3-2*t),sine:t=>(1-Math.cos(Math.PI*t))/2,hold:t=>0};function evaluate(keys,time){if(!keys.length)throw Error('轨道不能为空');if(time<=keys[0].t)return keys[0].v;if(time>=keys.at(-1).t)return keys.at(-1).v;let i=1;while(keys[i].t<time)i++;const a=keys[i-1],b=keys[i],u=clamp((time-a.t)/(b.t-a.t),0,1),f=u===1?1:easing[a.ease||'linear'](u);return Array.isArray(a.v)?a.v.map((v,j)=>v+(b.v[j]-v)*f):a.v+(b.v-a.v)*f;}
function put(keys,key){return [...keys.filter(k=>Math.abs(k.t-key.t)>1e-6),key].sort((a,b)=>a.t-b.t);}
function interval(keys,t){if(t<=keys[0].t)return [keys[0],keys[0],0];if(t>=keys.at(-1).t)return [keys.at(-1),keys.at(-1),0];let i=1;while(keys[i].t<t)i++;const a=keys[i-1],b=keys[i],u=(t-a.t)/(b.t-a.t);return [a,b,u===1?1:easing[a.ease||'linear'](u)];}
window.StudioAnimation=Object.freeze({evaluate,put,interval,easing});})();
