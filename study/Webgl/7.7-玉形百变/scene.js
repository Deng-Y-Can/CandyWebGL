/* 教学说明 7.7 · 玉形百变 · Morph Target
 * 原理：保持顶点对应与拓扑一致，在基础形状和目标形状之间按权重插值位置和法线。
 * 阅读重点：morph / weight
 * 验证：权重 0 与 1 对应两端形状，中间连续过渡。
 */
'use strict';
const L=Lab(),G=Geo7,H=G.setup(L),{control,toggle,select,run,clear,orbit,object,mat}=L;
const blend=control('Morph 权重',0,1,.01,.55),animate=toggle('自动混合',false),show=toggle('显示端点模型',true),target=select('目标形状',['圆角方体','四瓣花体']),cache=H.dynamic();let last='',data;const geo=power=>G.grid(36,48,(u,v)=>{let a=u*Math.PI*2,b=(v-.5)*Math.PI,p=[Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a)];return power===1?p:power===0?G.mul(p,1+.18*Math.cos(4*a)*Math.cos(b)**2):p.map(x=>Math.sign(x)*Math.abs(x)**power);},true),base=geo(1),targets={'圆角方体':geo(.37),'四瓣花体':geo(0)},meshes={'base':L.mesh(base),'圆角方体':L.mesh(targets['圆角方体']),'四瓣花体':L.mesh(targets['四瓣花体'])};
run(t=>{clear();let cam=orbit(11,[0,0,0]),w=animate()?.5+.5*Math.sin(t*1.3):blend(),k=[target(),w].join('/');if(k!==last){data=G.morph(base,targets[target()],w);last=k;}object(cache.get(data,k),mat(),L.jade,cam);if(show()){object(meshes.base,mat([-2.7,0,0],[0,0,0],[.7,.7,.7]),L.gold,cam);object(meshes[target()],mat([2.7,0,0],[0,0,0],[.7,.7,.7]),L.red,cam);}return `CPU Morph · 权重 ${w.toFixed(2)} · ${data.length/24} 三角形 · 拓扑固定`;});
