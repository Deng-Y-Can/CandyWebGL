/* 教学说明 9.1 · 层阁场景 · Scene Graph 场景树
 * 原理：节点局部矩阵沿父子树传播为世界矩阵；重挂接时需要检查循环引用。
 * 阅读重点：Node / world matrix
 * 验证：改变吊灯父节点后，其局部参数不变而世界位置可能变化。
 */
'use strict';
const L=Lab(),E=Engine9,{mat,mul,object,box,ball,orbit,run,clear,jade,gold,red}=L;const yaw=L.control('展台旋转角度',-180,180,1,25),spin=L.toggle('自动旋转',true),parent=L.select('吊灯父节点',['屋檐','展台','根节点']),show=E.info();const root=new E.Node('根节点',mat()),base=root.attach(new E.Node('展台',mat())),roof=base.attach(new E.Node('屋檐',mat([0,2.7,0]))),lamp=roof.attach(new E.Node('吊灯',mat([.85,-.95,0])));let nodes=[root,base,roof];
run(t=>{clear();let cam=orbit(9,[0,1.2,0]);base.local=mat([0,.35,0],[0,yaw()*Math.PI/180+(spin()?t*.35:0),0]);let dst=nodes.find(n=>n.name===parent());if(lamp.parent!==dst)dst.attach(lamp);root.update(mul);E.gallery(L,cam);object(box,mul(base.world,mat([0,0,0],[0,0,0],[3,.5,3])),jade,cam);for(let x of [-1.2,1.2])for(let z of [-1.2,1.2])object(box,mul(base.world,mat([x,1.4,z],[0,0,0],[.2,2.5,.2])),red,cam);object(box,mul(roof.world,mat([0,0,0],[0,0,0],[3.5,.35,3.5])),gold,cam);object(ball,mul(lamp.world,mat([0,0,0],[0,0,0],[.72,.72,.72])),gold,cam);let lines=[];root.walk(n=>lines.push('  '.repeat((()=>{let d=0;for(let p=n.parent;p;p=p.parent)d++;return d;})())+n.name+' ['+n.world.slice(12,15).map(x=>x.toFixed(2)).join(', ')+']'));show(lines.join('\n'));return '场景树 4 节点 · 吊灯局部矩阵不变';});
