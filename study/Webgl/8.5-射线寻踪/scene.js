/* 教学说明 8.5 · 射线寻踪 · BVH 层次包围盒
 * 原理：BVH 递归合并几何包围盒，通过射线盒求交筛选子树，再计算射线与三角形的最近交点。
 * 阅读重点：rayBox / rayTriangle / raycast
 * 验证：命中点与暴力求交一致，无关子树可提前剪枝。
 */
'use strict';
const L=Lab(),G=Science8,H=G.setup(L),{gl,control,toggle,run,clear,orbit,object,mat,ball}=L;const x=control('射线起点 X',-3,3,.1,.2),y=control('射线起点 Y',-2,2,.1,.2),show=toggle('显示访问的 BVH 盒',true),depth=control('盒显示上限',1,80,1,32),rng=G.random(85),tris=[];
for(let i=0;i<48;i++){let c=[(rng()-.5)*5,(rng()-.5)*3,(rng()-.5)*4],s=.18+rng()*.35;for(let face of [[0,1,2],[0,3,1],[0,2,3],[1,3,2]]){let p=[[s,s,s],[-s,-s,s],[-s,s,-s],[s,-s,-s]];tris.push(face.map(j=>G.add(c,p[j])));}}// Add a known central target.
tris.push([[-.8,-.7,0],[.8,-.7,0],[0,.8,0]]);let tree=G.bvh(tris),mesh=L.mesh(G.meshTriangles(tris)),lines=H.dynamic(gl.LINES),ray=H.dynamic(gl.LINES),hitMesh;let key='',hit;
run(()=>{clear();let cam=orbit(10,[0,0,0]),o=[x(),y(),5],d=[0,0,-1],k=[x(),y()].join('/');if(k!==key){hit=G.raycast(tree,tris,o,d);if(hitMesh)L.dispose(hitMesh);hitMesh=hit.id>=0?L.mesh(G.meshTriangles([tris[hit.id]])):null;key=k;}object(mesh,mat(),L.jade,cam);if(hitMesh){object(hitMesh,mat(),L.gold,cam);object(ball,mat(G.add(o,G.mul(d,hit.t)),[0,0,0],[.19,.19,.19]),L.red,cam);}H.lines(ray.get([o,G.add(o,G.mul(d,hit.id>=0?hit.t:10))],k),cam,L.red);if(show())H.lines(lines.get(hit.visited.slice(0,depth()).flatMap(n=>G.wire(n.box)),k+'/'+depth()),cam,L.gold);return `三角形 ${tris.length} · 实测 ${hit.tested} · 访问节点 ${hit.visited.length} · ${hit.id<0?'未命中':'最近命中 #'+hit.id+' / t='+hit.t.toFixed(2)}`;});
