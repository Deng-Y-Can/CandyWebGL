/* 教学说明 7.6 · 青铜柔臂 · 骨骼蒙皮
 * 原理：把绑定姿态顶点经过骨骼逆绑定与当前变换，按权重求和得到变形坐标。
 * 阅读重点：skin / inverse bind matrix
 * 验证：渐变权重让关节过渡更连续，硬权重易出现折痕。
 */
'use strict';
const L=Lab(),G=Geo7,H=G.setup(L),{control,toggle,select,run,clear,orbit,object,mat,M,mul,T,Z}=L;
const angle=control('肘关节角度',-95,95,1,55),shoulder=control('肩关节角度',-45,45,1,-15),weight=select('权重模式',['渐变蒙皮','硬权重']),animate=toggle('自动摆动',false),show=toggle('显示骨骼',true),rest=toggle('显示绑定姿态',false),cache=H.dynamic();const base=G.grid(48,32,(u,v)=>{let a=u*2*Math.PI,r=.36+.035*Math.sin(v*18);return [r*Math.cos(a),v*3,r*Math.sin(a)];},true);let key='',data;
run(t=>{clear();let cam=orbit(8,[0,1.35,0]),a=(animate()?Math.sin(t*1.6)*angle():angle())*Math.PI/180,b=shoulder()*Math.PI/180,j0=Z(b),world1=mul(mul(j0,T(0,1.5,0)),Z(a)),j1=mul(world1,T(0,-1.5,0)),joints=[j0,j1],k=[a,b,weight(),rest()].join('/');if(k!==key){data=rest()?base:G.skin(base,joints,p=>{let w=weight()==='硬权重'?(p[1]>=1.5?1:0):G.clamp((p[1]-1.05)/.9,0,1);return [1-w,w];});key=k;}object(cache.get(data,k),mat(),L.jade,cam);if(show()){let pts=rest()?[[0,0,0],[0,1.5,0],[0,3,0]]:[[0,0,0],G.transform(j0,[0,1.5,0]),G.transform(world1,[0,1.5,0])];L.gl.disable(L.gl.DEPTH_TEST);H.rod(pts[0],pts[1],cam,L.gold,.075);H.rod(pts[1],pts[2],cam,L.red,.075);H.markers(pts,cam,L.gold,.17);L.gl.enable(L.gl.DEPTH_TEST);}return `CPU LBS · 2 骨骼 · 逆绑定矩阵 · ${weight()} · ${rest()?'绑定姿态':'变形姿态'}`;});
