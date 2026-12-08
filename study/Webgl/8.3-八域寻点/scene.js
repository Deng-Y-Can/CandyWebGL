/* 教学说明 8.3 · 八域寻点 · Octree 八叉树
 * 原理：八叉树递归划分空间，范围查询先检查节点包围盒，仅访问与查询区域相交的子树。
 * 阅读重点：octree / queryOctree
 * 验证：查询命中应与全量遍历相同，候选点数量通常更少。
 */
'use strict';
const L=Lab(),G=Science8,H=G.setup(L),{gl,control,toggle,run,orbit,clear}=L;const depth=control('显示层级',0,5,1,3),qx=control('查询中心 X',-2,2,.1,.4),qy=control('查询中心 Y',-2,2,.1,0),qz=control('查询中心 Z',-2,2,.1,0),r=control('查询半径',.2,1.5,.1,.8),show=toggle('显示八叉树盒',true),rng=G.random(83),pts=Array.from({length:3600},(_,i)=>{let c=[[-1,-.5,.5],[1,.5,-.6],[.5,-1,1]][i%3];return c.map(x=>x+(rng()-.5)*1.8);}),tree=G.octree(pts),all=H.make(pts,gl.POINTS),boxes=H.dynamic(gl.LINES),query=H.dynamic(gl.LINES),hits=H.dynamic(gl.POINTS);let key='',result,b;
run(()=>{clear();let cam=orbit(9,[0,0,0]),k=[qx(),qy(),qz(),r()].join('/');if(k!==key){b={lo:[qx()-r(),qy()-r(),qz()-r()],hi:[qx()+r(),qy()+r(),qz()+r()]};result=G.queryOctree(tree,pts,b);key=k;}H.points(all,cam,2,L.dark,0);if(show())H.lines(boxes.get(G.nodes(tree,depth()).flatMap(n=>G.wire(n.box)),depth()),cam,L.jade);H.lines(query.get(G.wire(b),k),cam,L.red);H.points(hits.get(result.hits.map(i=>pts[i]),k),cam,5,L.gold,0);return `命中 ${result.hits.length} / ${pts.length} · 访问节点 ${result.visited} · 实际点测试 ${result.tested}`;});
