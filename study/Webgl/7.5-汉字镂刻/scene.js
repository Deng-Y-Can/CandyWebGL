/* 教学说明 7.5 · 汉字镂刻 · 轮廓三角剖分
 * 原理：按轮廓顶点高度划分条带，使用奇偶规则确定填充区，再将梯形拆成三角形并挤出侧壁。
 * 阅读重点：triangulate / extrude
 * 验证：中、田的孔洞不应被填充，凹轮廓仍生成有效网格。
 */
'use strict';
const L=Lab(),G=Geo7,H=G.setup(L),{control,toggle,select,run,clear,orbit,object,mat}=L;
const glyph=select('轮廓',['中','田','山']),depth=control('挤出厚度',.05,1.2,.05,.5),show=toggle('显示轮廓边界',true),flat=toggle('平面剖分模式',false),cache=H.dynamic();let last='',rings,data;
const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];const shapes={'中':[[[-.22,-1.65],[.22,-1.65],[.22,-.85],[1.25,-.85],[1.25,.85],[.22,.85],[.22,1.65],[-.22,1.65],[-.22,.85],[-1.25,.85],[-1.25,-.85],[-.22,-.85]],rect(-.95,-.55,.73,1.1).reverse(),rect(.22,-.55,.73,1.1).reverse()],'田':[rect(-1.3,-1.25,2.6,2.5),...[-.98,.15].flatMap(x=>[-.93,.15].map(y=>rect(x,y,.83,.78).reverse()))],'山':[[[-1.4,-1.1],[1.4,-1.1],[1.4,.7],[1.02,.75],[1.02,-.68],[.22,-.68],[.22,1.5],[-.22,1.4],[-.22,-.68],[-1.02,-.68],[-1.02,.55],[-1.4,.45]]]};
run(()=>{clear();let cam=orbit(7,[0,0,0]),d=flat()?0:depth(),k=[glyph(),d].join('/');if(k!==last){rings=shapes[glyph()];data=G.extrude(rings,d);last=k;}object(cache.get(data,k),mat(),L.jade,cam);if(show())for(let r of rings)H.line(r.map(p=>[...p,d/2+.012]),cam,L.gold,true);return `“${glyph()}” · ${rings.length-1} 个孔洞 · ${G.triangulate(rings).length} 个正面三角形 · 水平分带奇偶填充`;});
