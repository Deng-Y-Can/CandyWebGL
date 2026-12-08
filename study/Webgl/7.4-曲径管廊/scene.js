/* 教学说明 7.4 · 曲径管廊 · Sweep 路径扫掠
 * 原理：沿路径建立平行传输标架，将截面点变换到每个局部坐标系后连接网格。
 * 阅读重点：frames / sweep
 * 验证：圆形和方形截面沿中心线连续延展，扭转角改变截面朝向。
 */
'use strict';
const L=Lab(),G=Geo7,H=G.setup(L),{control,toggle,select,run,clear,orbit,object,mat}=L;
const section=select('截面',['圆管','方管']),radius=control('截面半径',.15,.75,.05,.38),bend=control('弯曲幅度',.2,1.6,.1,1),twist=control('截面扭转',0,360,15,60),show=toggle('显示中心线与标架',true),cache=H.dynamic();let last='',data,path,frames;
run(()=>{clear();let cam=orbit(10,[0,.4,0]),k=[section(),radius(),bend(),twist()].join('/');if(k!==last){path=G.sample(t=>[-2.7+5.4*t,bend()*Math.sin(t*2*Math.PI)*.8,bend()*Math.sin(t*Math.PI*1.5)],64);frames=G.frames(path);data=G.sweep(path,radius(),section()==='方管'?16:32,twist()*Math.PI/180,section()==='方管');last=k;}object(cache.get(data,k),mat(),L.jade,cam);if(show()){H.line(path,cam,L.gold);for(let i=0;i<frames.length;i+=8){let f=frames[i],angle=twist()*Math.PI/180*i/(frames.length-1),n=G.add(G.mul(f.n,Math.cos(angle)),G.mul(f.b,Math.sin(angle))),b=G.cross(f.t,n);H.line([f.p,G.add(f.p,G.mul(f.t,.65))],cam,L.red);H.line([f.p,G.add(f.p,G.mul(n,radius()+.3))],cam,L.gold);H.line([f.p,G.add(f.p,G.mul(b,radius()+.3))],cam,L.white);}}return `平行传输 · ${section()} · 65 个截面 · ${data.length/24} 三角形（开口）`;});
