/* 教学说明 7.2 · 青瓷曲面 · B 样条与曲面
 * 原理：De Boor 根据节点向量在局部控制点之间插值，两参数方向构成张量积曲面。
 * 阅读重点：bspline / knots
 * 验证：移动中央控制点使邻近曲面改变，采样密度控制网格精细程度。
 */
'use strict';
const L=Lab(),G=Geo7,H=G.setup(L),{control,toggle,run,clear,orbit,object,mat}=L;
const degree=control('样条次数',1,3,1,3),height=control('中央控制点高度',-.7,2.6,.1,1.7),resolution=control('曲面细分',8,48,4,24),show=toggle('显示控制网格',true);let cache=H.dynamic(),last='',data,points;
run(()=>{clear();let cam=orbit(10,[0,.2,0]),key=[degree(),height(),resolution()].join('/');if(key!==last){points=Array.from({length:5},(_,j)=>Array.from({length:5},(_,i)=>[(i-2)*1.05,(i===2&&j===2?height():.25*Math.cos(i*1.2+j*.7)),(j-2)*1.05]));let f=(u,v)=>G.bspline(points.map(row=>G.bspline(row,degree(),u)),degree(),v);data=G.grid(resolution(),resolution(),f);last=key;}object(cache.get(data,key),mat(),L.jade,cam);if(show()){for(let j=0;j<5;j++){H.line(points[j],cam,L.gold);H.line(points.map(row=>row[j]),cam,L.gold);}H.markers(points.flat(),cam,L.red,.12);}return `De Boor · ${degree()} 次张量积样条 · ${data.length/24} 三角形`;});
