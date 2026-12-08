/* 教学说明 9.6 · 琉璃队列 · Render Queue 渲染队列
 * 原理：不透明物体先绘制；透明物体关闭深度写入，按观察空间深度从远到近混合。
 * 阅读重点：queue / gl.depthMask / gl.blendFunc
 * 验证：反向排序可能改变玻璃叠色，正确顺序更符合层叠关系。
 */
'use strict';
const L=Lab(),E=Engine9,{gl,mat,object,orbit,run,clear}=L;const sort=L.select('透明排序',['正确：远到近','错误：近到远','不排序']),alpha=L.control('玻璃透明度',.1,.9,.05,.48),show=E.info(),p=E.solidMaterial(L);let colors=[L.red,L.jade,L.gold],panel=[];L.quad([-.5,-.5,0],[.5,-.5,0],[.5,.5,0],[-.5,.5,0],[0,0,1],panel);const glass=L.mesh(panel);
run(t=>{clear();let cam=orbit(9,[0,1,0]);E.gallery(L,cam);let items=[{name:'底座',mesh:L.box,pos:[0,.15,0],size:[3,.3,3],material:0,transparent:false,color:L.dark}];for(let i=0;i<3;i++)items.push({name:['朱砂玻璃','青玉玻璃','金色玻璃'][i],mesh:glass,pos:[(i-1)*.85,1.45,(i-1)*.53],size:[2.25,2.5,.13],material:i+1,transparent:true,color:colors[i]});for(let x of items)x.depth=-(cam.view[2]*x.pos[0]+cam.view[6]*x.pos[1]+cam.view[10]*x.pos[2]+cam.view[14]);let ordered=E.queue(items);if(sort()==='错误：近到远')ordered=[...ordered.filter(x=>!x.transparent),...ordered.filter(x=>x.transparent).reverse()];if(sort()==='不排序')ordered=items;for(let x of ordered){if(x.transparent){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);}else{gl.disable(gl.BLEND);gl.depthMask(true);}object(x.mesh,mat(x.pos,[0,.15,0],x.size),x.color,cam,p,{roughness:.4,metallic:.1,alpha:x.transparent?alpha():1});}gl.depthMask(true);gl.disable(gl.BLEND);show(ordered.map(x=>`${x.name} · ${x.depth.toFixed(2)}`).join('\n'));return '不透明先绘制 · 透明禁用深度写入';});
