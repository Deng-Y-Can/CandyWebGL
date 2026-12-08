/* 教学说明 7.1 · 毛笔曲线 · 贝塞尔曲线
 * 原理：De Casteljau 逐层线性插值控制点，最终收敛为曲线上参数 t 对应的位置。
 * 阅读重点：casteljau / bezier
 * 验证：t=0 与 t=1 对应首尾控制点，中间点随控制多边形变化。
 */
'use strict';
const L=Lab(),G=Geo7,H=G.setup(L),{control,toggle,run,clear,orbit}=L;
const curveCache=H.dynamic();let curveKey="",curveData;const height=control('控制点高度',-.5,2.5,.05,1.6),t0=control('插值参数 t',0,1,.01,.43),count=control('曲线采样',8,128,8,48),show=toggle('显示控制多边形与插值层',true),animate=toggle('沿曲线运动',false);
run(t=>{clear();let cam=orbit(9,[0,.9,0]),p=[[-2.7,-.1,0],[-1.7,height(),.1],[.9,2.1,-.1],[2.7,.1,0]],u=animate()?.5+.5*Math.sin(t):t0(),levels=G.casteljau(p,u);let key=[height(),count()].join("/");if(key!==curveKey){curveData=G.sweep(G.sample(x=>G.bezier(p,x),count()),.04,8);curveKey=key;}L.object(curveCache.get(curveData,key),L.mat(),L.jade,cam);if(show()){H.line(p,cam,L.white);H.markers(p,cam,L.gold,.20);levels.slice(1,-1).forEach((a,i)=>{H.line(a,cam,i?L.red:L.gold);H.markers(a,cam,i?L.red:L.gold,.12);});}let pt=levels.at(-1)[0],d=G.norm(G.sub(G.bezier(p,Math.min(1,u+.001)),G.bezier(p,Math.max(0,u-.001))));H.markers([pt],cam,L.red,.25);H.line([G.sub(pt,G.mul(d,.55)),G.add(pt,G.mul(d,.55))],cam,L.red);return `De Casteljau · t=${u.toFixed(2)} · ${count()} 线段 · 四个控制点`;});
