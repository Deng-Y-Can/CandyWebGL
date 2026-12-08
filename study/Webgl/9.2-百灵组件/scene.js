/* 教学说明 9.2 · 百灵组件 · ECS 实体组件系统
 * 原理：组件独立存储，系统查询具有所需组件组合的实体，不依赖复杂继承层级。
 * 阅读重点：ECS / query
 * 验证：关闭运动系统时渲染仍运行，查询数量随实体数量变化。
 */
'use strict';
const L=Lab(),E=Engine9,{mat,object,ball,box,orbit,run,clear}=L;const count=L.control('实体数',12,120,12,48),moving=L.toggle('运动系统',true),rotate=L.toggle('旋转系统',true),show=E.info(),world=new E.ECS();const ids=[];for(let i=0;i<120;i++){let id=world.create();ids.push(id);world.set(id,'transform',{p:[(i%12-5.5)*.64,.5,Math.floor(i/12)*.65-3],r:0,base:.5}).set(id,'render',{mesh:i%2?box:ball,color:i%3?L.jade:L.gold});if(i%3!==0)world.set(id,'velocity',{phase:i*.43,speed:1+i%4*.3,time:0});if(i%2===0)world.set(id,'spin',1+i%3*.3);}
let updates=0,spins=0;world.systems.push((w,dt)=>{updates=0;if(moving())for(let [id,tr,v] of w.query('transform','velocity'))if(id<=count()){v.time+=dt*v.speed;tr.p[1]=tr.base+Math.sin(v.time+v.phase)*.34;updates++;}},(w,dt)=>{spins=0;if(rotate())for(let [id,tr,s] of w.query('transform','spin'))if(id<=count()){tr.r+=dt*s;spins++;}});
run((t,dt)=>{world.step(dt);clear();let cam=orbit(10,[0,.5,(Math.ceil(count()/12)-1)*.325-3]);E.gallery(L,cam);let drawn=0;for(let [id,tr,r] of world.query('transform','render'))if(id<=count()){object(r.mesh,mat(tr.p,[0,tr.r,0],[.46,.46,.46]),r.color,cam);drawn++;}show(`实体总库 ${world.entities.size}\n激活 ${drawn}\n运动查询 ${updates}\n旋转查询 ${spins}\n组件存储 ${world.components.size}`);return `ECS · ${drawn} 个实体绘制`;});
