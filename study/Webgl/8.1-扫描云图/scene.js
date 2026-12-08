/* 教学说明 8.1 · 扫描云图 · Point Cloud 点云渲染
 * 原理：将每个扫描点作为独立顶点，用标量映射颜色并按轴向位置筛选截面。
 * 阅读重点：gl.POINTS / gl_PointSize
 * 验证：截面模式保留指定区域，点数与点大小改变密度观感。
 */
'use strict';
const L=Lab(),G=Science8,H=G.setup(L),{gl,control,toggle,select,run,clear,orbit}=L;
const count=control('点数量',2000,60000,1000,24000),size=control('点大小',1,7,1,3),mode=select('显示方式',['高度着色','统一颜色','截面扫描']),slice=control('截面位置',-3,3,.1,0),cache=H.dynamic(gl.POINTS),rng=G.random(81),cloud=[];
// Synthetic tunnel scan: independent samples of an irregular wall, a local depression and floor returns.
for(let i=0;i<60000;i++){let z=rng()*6-3,a=rng()*Math.PI*2,r=1.65+.08*Math.sin(a*3+z*2)-.24*Math.exp(-((z-.8)**2+(a-1.3)**2)*5);cloud.push([r*Math.cos(a),r*Math.sin(a),z]);}
run(()=>{clear();let cam=orbit(9,[0,0,0]),p=cloud.slice(0,count());if(mode()==='截面扫描')p=p.filter(v=>Math.abs(v[2]-slice())<.22);H.points(cache.get(p,[count(),mode(),slice()].join('/')),cam,size(),L.jade,mode()==='统一颜色'?0:1);return `合成管廊扫描 · ${p.length.toLocaleString()} 个实际顶点 · ${mode()}`;});
