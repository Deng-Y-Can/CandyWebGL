/* 教学说明 8.7 · 等值浮雕 · Marching Cubes 等值面
 * 原理：根据立方体八个角的标量与等值比较生成案例编号，用查找表连接插值边交点。
 * 阅读重点：marchingCubes / iso
 * 验证：阈值改变曲面范围，分辨率改变网格数量与逼近误差。
 */
'use strict';
const L=Lab(),G=Science8,{control,select,run,orbit,clear,object,mat}=L;const res=control('网格分辨率',12,40,4,24),iso=control('等值阈值',-.35,.4,.025,0),shape=select('标量场',['双球融合','环形玉佩','波纹球']);let key='',m,data;
const fields=[(x,y,z)=>{let a=Math.hypot(x+.68,y,z)-.92,b=Math.hypot(x-.68,y,z)-.92,k=.42,h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;},(x,y,z)=>Math.hypot(Math.hypot(x,z)-1.08,y)-.44,(x,y,z)=>Math.hypot(x,y,z)-1.25+.12*Math.sin(7*x)*Math.sin(7*y)*Math.sin(7*z)];
run(()=>{clear();let k=[res(),iso(),shape()].join('/');if(k!==key){data=G.marchingCubes(fields[['双球融合','环形玉佩','波纹球'].indexOf(shape())],res(),iso(),MC_TABLE);if(m)L.dispose(m);m=L.mesh(data);key=k;}object(m,mat(),L.jade,orbit(6,[0,0,0]));return `Marching Cubes · ${res()**3} 立方体 · ${data.length/24} 三角形 · iso=${iso().toFixed(3)}`;});
