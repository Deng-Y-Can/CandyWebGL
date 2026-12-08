/* 教学说明 7.3 · 青花瓷瓶 · Lathe 旋转成型
 * 原理：二维母线的半径与高度绕轴旋转形成曲面，按相邻角度和母线采样连接三角形。
 * 阅读重点：lathe / grid
 * 验证：旋转角小于 360° 时留下开放边界，细分增加使曲面更圆滑。
 */
'use strict';
const L=Lab(),G=Geo7,H=G.setup(L),{control,toggle,run,clear,orbit,object,mat,program,V}=L;
const arc=control('旋转角度',30,360,15,360),width=control('瓶腹宽度',.5,1.5,.05,1),segments=control('周向细分',8,96,4,48),show=toggle('显示母线',true),spin=toggle('自动转动',false);const cache=H.dynamic();let last='',data,profile;
const ceramic=program(V,`#version 300 es
precision highp float;in vec3 vWorld,vNormal;in vec2 vUV;uniform vec3 uEye;out vec4 frag;void main(){vec3 N=normalize(vNormal),D=normalize(vec3(-4,7,5)-vWorld);float stripes=smoothstep(.08,.18,abs(sin(vUV.y*32.)))*smoothstep(.03,.12,abs(sin(vUV.x*50.+sin(vUV.y*22.)*2.)));vec3 c=mix(vec3(.08,.30,.46),vec3(.76,.88,.82),stripes);float s=pow(max(dot(N,normalize(D+normalize(uEye-vWorld))),0.),45.);frag=vec4(c*(.3+.7*max(dot(N,D),0.))+.25*s,1.);}`);
run(t=>{clear();let cam=orbit(8,[0,1.3,0]),k=[arc(),width(),segments()].join('/');if(k!==last){profile=[[.58,0],[.72,.18],[1.15*width(),.7],[1.02*width(),1.6],[.43,2.0],[.34,2.55],[.53,2.72]];data=G.lathe(profile,48,segments(),arc()*Math.PI/180);last=k;}let r=spin()?t*.45:0;object(cache.get(data,k),mat([0,0,0],[0,r,0]),L.jade,cam,ceramic);if(show()){let p=G.sample(u=>{let [x,y]=G.bspline(profile,3,u);return [x*Math.cos(r),y,-x*Math.sin(r)];},48);H.line(p,cam,L.gold);H.markers(profile.map(([x,y])=>[x*Math.cos(r),y,-x*Math.sin(r)]),cam,L.red,.13);}object(L.floor,mat([0,-.04,0],[0,0,0],[4,1,4]),L.dark,cam);return `Lathe · ${arc()}° · ${segments()} 周向细分 · ${data.length/24} 三角形 · 开口薄壳`;});
