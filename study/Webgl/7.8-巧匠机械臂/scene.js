/* 教学说明 7.8 · 巧匠机械臂 · IK 逆向运动学
 * 原理：FABRIK 交替从末端向根部、从根部向末端调整关节，同时保持每段骨骼长度。
 * 阅读重点：fabrik / target
 * 验证：可达目标误差随迭代趋小，不可达目标沿方向伸展。
 */
'use strict';
const L=Lab(),G=Geo7,H=G.setup(L),{control,toggle,run,clear,orbit,object,mat}=L;
const x=control('目标 X',-3.8,3.8,.05,2.1),y=control('目标 Y',.1,4,.05,1.9),z=control('目标 Z',-3.8,3.8,.05,.6),iterations=control('迭代上限',1,40,1,18),animate=toggle('自动移动目标',false),show=toggle('显示目标误差',true);const initial=[[0,0,0],[.5,1.1,0],[1.05,2.05,.3],[1.6,2.75,.6]];
run(t=>{clear();let cam=orbit(10,[0,1.4,0]),target=animate()?[2.2*Math.cos(t),1.8+.6*Math.sin(t*1.3),2.2*Math.sin(t)]:[x(),y(),z()],res=G.fabrik(initial,target,iterations());object(L.floor,mat([0,-.06,0],[0,0,0],[9,1,9]),L.dark,cam);for(let i=1;i<res.points.length;i++)H.rod(res.points[i-1],res.points[i],cam,i%2?L.jade:L.gold,.24);H.markers(res.points,cam,L.gold,.29);H.markers([target],cam,L.red,.32);if(show())H.line([res.points.at(-1),target],cam,L.red);return `FABRIK · ${res.reachable?'目标在最大臂展内':'目标超出臂展'} · ${res.iterations} 次迭代 · 末端误差 ${res.error.toFixed(4)}`;});
