/* V0.5.1 原生 WebGL2 粒子渲染器。复用 StudioGL 的上下文、着色器编译、截图和生命周期。
   旧编辑器仅保留数据和动画逻辑，所有背景、投影、粒子光效由 GPU 完成。 */
(()=>{'use strict';
 const VERT=`#version 300 es
 precision highp float;
 layout(location=0) in vec3 pos;layout(location=1) in vec3 color;layout(location=2) in float size;layout(location=3) in vec3 fx;
 uniform vec3 rot,offset,scale;uniform vec4 camera;uniform float aspect,dpr,maxSize,pointScale;out vec3 col;out vec3 effect;
 void main(){vec3 p=pos*scale;vec3 c=cos(rot),s=sin(rot);p=vec3(p.x*c.z-p.y*s.z,p.x*s.z+p.y*c.z,p.z);p=vec3(p.x*c.y+p.z*s.y,p.y,-p.x*s.y+p.z*c.y);p=vec3(p.x,p.y*c.x-p.z*s.x,p.y*s.x+p.z*c.x)+offset;float d=camera.x-p.z;float near=camera.z,far=camera.w;float fit=min(1.,aspect);gl_Position=vec4(p.x*camera.y/aspect*fit,p.y*camera.y*fit,((far+near)*d-2.*far*near)/(far-near),d);gl_PointSize=clamp(size*pointScale/max(1.,d)*dpr,1.,maxSize);col=color;effect=fx;}`;
 const FRAG=`#version 300 es
 precision highp float;in vec3 col,effect;uniform float opacity,glow,time,mode,ambient;out vec4 frag;
 void main(){float r=length(gl_PointCoord-.5)*2.;if(r>=1.)discard;float edge=1.-smoothstep(.72,1.,r);float core=exp(-r*r*18.);float halo=exp(-r*r*4.5);float a=(core*.88+halo*(.18+min(glow,2.)*.16))*edge*opacity*effect.x;float flicker=1.-(.5+.5*sin((time+effect.y*10.)*5.))*effect.z;vec3 rgb=mix(col,vec3(1.),core*min(.5,.16+glow*.16))*flicker*ambient;frag=vec4(rgb,clamp(a,0.,1.));}`;
 const BACK=`#version 300 es
 precision highp float;in vec2 uv;out vec4 frag;uniform vec3 top,bottom;void main(){frag=vec4(mix(bottom,top,clamp(uv.y,0.,1.)),1.);}`;
 function create({id,mount,scene,camera,clearColor=0}){
  const canvas=document.createElement('canvas');canvas.style.cssText='display:block;width:100%;height:100%;touch-action:none';mount.append(canvas);
  const gpu=StudioGL.create(canvas,id),gl=gpu.gl,prog=gpu.make(VERT,FRAG),back=gpu.make(StudioGL.VS,BACK);const stream=StudioGraphics.stream(gl,[3,3,1,3]);const loc=Object.fromEntries(['rot','offset','scale','camera','aspect','dpr','maxSize','pointScale','opacity','glow','time','mode','ambient'].map(k=>[k,gl.getUniformLocation(prog,k)]));const maxSize=gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1];let dpr=1,gradient=null,disposed=false,fx=new Float32Array(0);const cleanup=[];let active=true;
  function render(s=scene,c=camera){if(disposed||!active||gl.isContextLost())return;const [w,h]=gpu.resize();const base=s.background||new ParticleCore.Color(clearColor);gpu.beginCustom(back,{top:gradient?.[0].toArray()||base.toArray(),bottom:gradient?.[1].toArray()||base.toArray()});gl.useProgram(prog);stream.bind();gl.enable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.depthMask(false);const n1=(k,v)=>gl.uniform1f(loc[k],v),v3=(k,v)=>gl.uniform3fv(loc[k],v);gl.uniform4fv(loc.camera,[c.position.z,StudioGraphics.focal(c.fov),c.near,c.far]);n1('aspect',w/h);n1('dpr',Math.min(w,h)/Math.max(1,Math.min(canvas.clientWidth,canvas.clientHeight)));n1('maxSize',Math.min(maxSize,96));let total=0,calls=1;
   // 使用同一组可增长的 GPU 缓冲区绘制每个对象，避免逐粒子 WebGL 调用。
   for(const o of s.children){const a=o.geometry.attributes,p=a.position;if(!o.visible||!p)continue;const n=Math.min(p.count,o.geometry.drawRange.count);if(!n)continue;if(n>stream.capacity){stream.reserve(n);fx=new Float32Array(stream.capacity*3);}
    for(let i=0;i<n;i++){fx[i*3]=a.alpha?.array[i]??a.opacity?.array[i]??1;fx[i*3+1]=a.random?.array[i]??0;fx[i*3+2]=a.flicker?.array[i]??0;}
    [p.array,a.color.array,a.size.array,fx].forEach((data,j)=>stream.upload(j,data,n));const m=o.material;v3('rot',o.rotation.toArray());v3('offset',o.position.toArray());v3('scale',o.scale.toArray());n1('pointScale',m.mode==='drone'?200:300);n1('opacity',m.uniforms.opacity.value);n1('glow',m.uniforms.glowIntensity.value);n1('time',m.uniforms.globalTime.value);n1('mode',m.mode==='drone'?1:0);n1('ambient',m.mode==='text'?.6+.5*s.ambient:1);StudioGraphics.material(gl,m.mode==='star'||m.mode==='drone'||m.uniforms.glowIntensity.value>0?'add':'alpha');gl.drawArrays(gl.POINTS,0,n);total+=n;calls++;
   }gl.depthMask(true);gpu.end([{id:'camera',name:'透视相机',type:c.type,position:c.position.toArray(),rotation:c.rotation.toArray(),visible:true,extra:`FOV ${c.fov}°`},...s.children.map(o=>({id:String(o.id),name:o.name,type:o.type,position:o.position.toArray(),rotation:o.rotation.toArray(),visible:o.visible,extra:`${Math.min(o.geometry.attributes.position?.count||0,o.geometry.drawRange.count)} 个点`}))],{calls,points:total,geometries:s.children.length,textures:0});}
  gpu.onDispose(()=>{disposed=true;for(const fn of cleanup){try{fn();}catch(e){console.warn(e);}}stream.dispose();});
  function dispose(){if(!disposed)gpu.dispose();}
  window.addEventListener('studio:inactive',()=>active=false);window.addEventListener('studio:active',()=>{active=true;render();});window.addEventListener('pagehide',e=>{if(!e.persisted)dispose();});
  return {render,setSize(){},setPixelRatio(v){dpr=v;},setClearColor(v){clearColor=v;},setGradient(a,b){gradient=a&&b?[new ParticleCore.Color(a),new ParticleCore.Color(b)]:null;},onDispose(fn){cleanup.push(fn);},screenshot(){render();return gpu.screenshot();},dispose};
 }
 window.StudioRender=Object.freeze({create});
})();
