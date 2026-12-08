/* 教学说明 9.4 · 金玉材质 · Material System 材质系统
 * 原理：材质保存共享着色器及参数，每个物体可在绘制时提供独立覆盖值。
 * 阅读重点：Material / uniform
 * 验证：改变共享参数影响共享对象，覆盖对象可保持独立外观。
 */
'use strict';
const L=Lab(),E=Engine9,{mat,object,ball,orbit,run,clear}=L;const rough=L.control('共享粗糙度',0,1,.01,.3),metal=L.control('共享金属度',0,1,.01,.55),override=L.toggle('右侧独立覆盖',true),p=E.solidMaterial(L),show=E.info();const shared={uColor:L.gold,roughness:.3,metallic:.55,alpha:1};
run(t=>{clear();let cam=orbit(9,[0,1,0]);E.gallery(L,cam);shared.roughness=rough();shared.metallic=metal();for(let i=0;i<3;i++){let m=i===2&&override()?{...shared,uColor:L.jade,roughness:.85,metallic:.05}:shared;object(ball,mat([(i-1)*2.1,1.15,0],[0,t*.2,0],[1.85,1.85,1.85]),m.uColor,cam,p,m);}show(`着色器：1\n材质对象：${override()?2:1}\n左/中：共享材质\n右：${override()?'覆盖颜色与高光参数':'共享材质'}`);return '参数化材质 · 教学版 Blinn–Phong，非完整 PBR';});
