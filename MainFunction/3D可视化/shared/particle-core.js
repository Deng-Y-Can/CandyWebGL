/* 原生粒子数据层：仅管理 CPU 数据，不依赖任何渲染库。 */
(()=>{'use strict';
 class Vec3{constructor(x=0,y=0,z=0){this.set(x,y,z);}set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}toArray(){return [this.x,this.y,this.z];}}
 class Color{constructor(v=0xffffff){const n=typeof v==='string'?parseInt(v.replace('#',''),16):v;this.r=((n>>16)&255)/255;this.g=((n>>8)&255)/255;this.b=(n&255)/255;}clone(){const c=new Color();Object.assign(c,this);return c;}lerp(c,t){this.r+=(c.r-this.r)*t;this.g+=(c.g-this.g)*t;this.b+=(c.b-this.b)*t;return this;}setHSL(h,s,l){[this.r,this.g,this.b]=StudioGraphics.hsl(h,s,l);return this;}toArray(){return [this.r,this.g,this.b];}}
 class Attribute{constructor(data,size){this.array=data instanceof Float32Array?data:new Float32Array(data);this.itemSize=size;this.count=this.array.length/size;this.needsUpdate=true;}setXYZ(i,x,y,z){this.array[i*3]=x;this.array[i*3+1]=y;this.array[i*3+2]=z;}setX(i,x){this.array[i*this.itemSize]=x;}}
 class Geometry{constructor(){this.attributes={};this.drawRange={start:0,count:Infinity};}setAttribute(k,v){this.attributes[k]=v;return this;}setDrawRange(start,count){this.drawRange={start,count};}dispose(){this.attributes={};}}
 let seq=0;
 class PointSet{constructor(geometry,material){Object.assign(this,{id:++seq,name:'粒子对象',type:'Points',geometry,material,visible:true,position:new Vec3(),rotation:new Vec3(),scale:new Vec3(1,1,1),userData:{}});}}
 class Scene{constructor(){this.children=[];this.background=null;this.ambient=.8;}add(o){if(!this.children.includes(o))this.children.push(o);}remove(o){const i=this.children.indexOf(o);if(i>=0)this.children.splice(i,1);}}
 class Camera{constructor(fov,aspect,near,far){Object.assign(this,{fov,aspect,near,far,position:new Vec3(),rotation:new Vec3(),type:'PerspectiveCamera'});}updateProjectionMatrix(){/* 投影参数每次绘制直接传入 GPU。 */}}
 function step(w,h,density,budget){return Math.max(1,Math.ceil(density),Math.ceil(Math.sqrt(w*h/budget)));}
 function* samples(data,w,h,stride,threshold=10){for(let y=0;y<h;y+=stride)for(let x=0;x<w;x+=stride)if(data[(y*w+x)*4+3]>threshold)yield [x,y];}
 function geometry(fields){const g=new Geometry();for(const [name,data,size] of fields)g.setAttribute(name,new Attribute(data,size));return g;}
 function buffer(count,fields){const capacity=Math.max(256,2**Math.ceil(Math.log2(Math.max(1,count))));return {capacity,geometry:geometry(fields.map(([name,size])=>[name,new Float32Array(capacity*size),size]))};}
 function material({mode='text',opacity=1,glow=0,time=0}={}){return {mode,opacity,uniforms:{opacity:{value:opacity},glowIntensity:{value:glow},globalTime:{value:time}},dispose(){}};}
 function dispose(scene,points){if(!points)return;scene.remove(points);points.geometry.dispose();points.material.dispose();}
 window.ParticleCore=Object.freeze({Vec3,Color,Attribute,Geometry,PointSet,Scene,Camera,step,samples,geometry,buffer,material,dispose});
})();
