'use strict';
// Round03: local line constraints and geometry-derived annotations / object snapping.
window.Constraints=(()=>{
 const {v,add,sub,mul,dot,len,unit}=WG, EPS=1e-7;
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 function line(points, axis='free', length=null){
  if(!['free','horizontal','vertical'].includes(axis)||points.length!==2)throw Error('直线约束无效');
  let [a,b]=points,d=sub(b,a),l=len(d);
  if(l<EPS)throw Error('零长度直线');
  if(length!==null&&(!Number.isFinite(length)||length<=EPS||length>1e6))throw Error('长度必须为正且不超过 1000000 mm');
  let u=axis==='horizontal'?v(d[0]<0?-1:1,0):axis==='vertical'?v(0,d[1]<0?-1:1):unit(d);
  let p=add(a,mul(u,length??l));if(p.some(x=>!Number.isFinite(x)||Math.abs(x)>1e6))throw Error('约束结果超出范围');return [a.slice(),p];
 }
 function valid(o){if(o.dimensioned!==undefined&&typeof o.dimensioned!=='boolean')throw Error('尺寸标注属性无效');if(o.constraint===undefined)return;if(o.kind!=='line'||!o.constraint||!Object.hasOwn(o.constraint,'axis')||!Object.hasOwn(o.constraint,'length'))throw Error('约束对象无效');let p=line(o.points,o.constraint.axis,o.constraint.length);if(dist(p[1],o.points[1])>1e-6*Math.max(1,len(sub(...o.points))))throw Error('几何与直线约束不一致');}
 function center(p){if(p.length<3)return null;let a=p[0],b=p[Math.floor(p.length/2)],c=p.at(-1),u=sub(b,a),w=sub(c,a),d=2*(u[0]*w[1]-u[1]*w[0]);if(Math.abs(d)<EPS)return null;return add(a,v((dot(u,u)*w[1]-dot(w,w)*u[1])/d,(u[0]*dot(w,w)-w[0]*dot(u,u))/d));}
 function intersection(a,b,c,d){let u=sub(b,a),w=sub(d,c),det=(x,y)=>x[0]*y[1]-x[1]*y[0],den=det(u,w);if(Math.abs(den)<EPS*Math.max(1,len(u)*len(w)))return null;let t=det(sub(c,a),w)/den,s=det(sub(c,a),u)/den;return t>=-EPS&&t<=1+EPS&&s>=-EPS&&s<=1+EPS?add(a,mul(u,t)):null;}
 function snap(objects,project,screen,tol,types){let best=null,lines=[];function consider(p,type,id){if(!p||!types[type])return;let d=dist(project(p),screen);if(d<=tol&&(!best||d<best.distance-1e-6))best={p,type,id,distance:d};}
  for(let o of objects){if(!o.visible||o.kind==='solid'||Math.abs(o.offset[2])>EPS)continue;let p=o.points.map(q=>add(q,o.offset));if(o.kind==='circle'||o.kind==='arc'){consider(center(p),'center',o.id);if(o.kind==='arc'){consider(p[0],'end',o.id);consider(p.at(-1),'end',o.id);consider(p[Math.floor(p.length/2)],'mid',o.id);}continue;}for(let q of p)consider(q,'end',o.id);let n=p.length-(o.kind==='line'?1:0);if(p.length>1)for(let i=0;i<n;i++){let a=p[i],b=p[(i+1)%p.length];consider(mul(add(a,b),.5),'mid',o.id);if(o.kind==='line'&&types.intersection){let x=project(a),y=project(b);if(screen[0]>=Math.min(x[0],y[0])-tol&&screen[0]<=Math.max(x[0],y[0])+tol&&screen[1]>=Math.min(x[1],y[1])-tol&&screen[1]<=Math.max(x[1],y[1])+tol)lines.push([a,b,o.id]);}}}
  // Bound intersection work in dense scenes; endpoints/midpoints are still scanned.
  if(lines.length<=128)for(let i=0;i<lines.length;i++)for(let j=i+1;j<lines.length;j++){let a=lines[i],b=lines[j];consider(intersection(a[0],a[1],b[0],b[1]),'intersection',a[2]);}return best;
 }
 return {line,valid,center,intersection,snap};
})();
