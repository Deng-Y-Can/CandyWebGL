/* 教学说明 8.4 · 城郭裁剪 · Frustum Culling 视锥体剔除
 * 原理：从视图投影矩阵提取六个裁剪平面，检查 AABB 是否完全位于任一平面外。
 * 阅读重点：planes / visible
 * 验证：转动剔除相机时可见建筑数量变化，被剔除的对象不提交绘制。
 */
'use strict';
const L=Lab(),G=Science8,H=G.setup(L),{gl,control,select,run,clear,orbit,object,mat,M,mul,box}=L;const mode=select('渲染方式',['剔除相机画面','总览与剔除分类','不剔除（同一相机）']),yaw=control('剔除相机方向',-180,180,5,0),fov=control('视场角',20,90,5,45),rng=G.random(84),buildings=[];
for(let i=0;i<15;i++)for(let j=0;j<15;j++){let x=(i-7)*1.05,z=(j-7)*1.05,h=.4+rng()*1.8;buildings.push({p:[x,h/2,z],s:[.64,h,.64],box:{lo:[x-.32,0,z-.32],hi:[x+.32,h,z+.32]}});}
const fr=H.dynamic(gl.LINES);run(()=>{clear();let a=yaw()*Math.PI/180,eye=[0,3,8],at=[Math.sin(a)*8,1,8-Math.cos(a)*8],c=L.camera(eye,at),proj=M.perspective(fov()*Math.PI/180,L.canvas.width/L.canvas.height,.1,22);c.vp=mul(proj,c.view);let ps=G.planes(c.vp),vis=buildings.map(b=>G.visible(b.box,ps)),overview=mode()==='总览与剔除分类',cam=overview?orbit(26,[0,0,0]):c;for(let i=0;i<buildings.length;i++){if(!vis[i]&&mode()==='剔除相机画面')continue;let b=buildings[i];object(box,mat(b.p,[0,0,0],b.s),overview&&!vis[i]?L.dark:L.jade,cam);}if(overview){let inv=M.inverse(c.vp),p=[];for(let k=0;k<8;k++){let v=[k&1?1:-1,k&2?1:-1,k&4?1:-1,1],q=[0,1,2,3].map(i=>inv[i]*v[0]+inv[i+4]*v[1]+inv[i+8]*v[2]+inv[i+12]);p.push(q.slice(0,3).map(x=>x/q[3]));}let lines=[];for(let k=0;k<8;k++)for(let j=0;j<3;j++)if(!(k&(1<<j)))lines.push(p[k],p[k|(1<<j)]);H.lines(fr.get(lines,[yaw(),fov(),L.canvas.width,L.canvas.height].join('/')),cam,L.gold);}let n=vis.filter(Boolean).length;return `总数 ${buildings.length} · 视锥内 ${n} · 实际建筑绘制 ${mode()==='剔除相机画面'?n:buildings.length}`;});
