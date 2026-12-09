/* V0.5.2 GPU 资源登记、计数、统一回收。通过代理保留原生 WebGL API；不修改浏览器原型。 */
(()=>{'use strict';
 const types=['Buffer','Texture','VertexArray','Program','Shader','Framebuffer','Renderbuffer','Sampler','Query','TransformFeedback','Sync'];
 function track(raw){const owned=new Map(types.map(t=>[t,new Set()])),wrappers=new Map(),locations=new WeakMap(),sizes=new Map(),bound=new Map(),elementBindings=new Map();let currentVAO=null;let dead=false,uploads=0,bytes=0,peak=0;
 function release(t,obj){if(!obj||!owned.get(t).delete(obj))return;if(t==='VertexArray'){elementBindings.delete(obj);if(currentVAO===obj)currentVAO=null;}if(t==='Buffer'){for(const [vao,b] of elementBindings)if(b===obj)elementBindings.delete(vao);for(const [target,b] of bound)if(b===obj)bound.delete(target);bytes-=sizes.get(obj)||0;sizes.delete(obj);}raw['delete'+t](obj);}
 const api=new Proxy(raw,{get(target,key){if(wrappers.has(key))return wrappers.get(key);const v=Reflect.get(target,key,target);if(typeof v!=='function')return v;let fn;
 const type=typeof key==='string'&&types.find(t=>key==='create'+t||key==='delete'+t||(t==='Sync'&&key==='fenceSync'));
 if(type){if(key.startsWith('delete'))fn=obj=>release(type,obj);else fn=(...a)=>{if(dead)throw Error('GPU资源已释放');const obj=v.apply(target,a);if(!obj)throw Error("无法创建 GPU 资源: "+type);owned.get(type).add(obj);return obj;};}
 else if(key==='getUniformLocation')fn=(p,n)=>{let map=locations.get(p);if(!map)locations.set(p,map=new Map());if(!map.has(n))map.set(n,v.call(target,p,n));return map.get(n);};
 else if(key==='linkProgram')fn=p=>{locations.delete(p);return v.call(target,p);};
 else if(key==='bindVertexArray')fn=b=>{currentVAO=b;return v.call(target,b);};
 else if(key==='bindBuffer')fn=(t,b)=>{if(t===raw.ELEMENT_ARRAY_BUFFER)elementBindings.set(currentVAO,b);else bound.set(t,b);return v.call(target,t,b);};
 else if(key==='bufferData')fn=(t,data,...args)=>{const b=t===raw.ELEMENT_ARRAY_BUFFER?elementBindings.get(currentVAO):bound.get(t);if(b&&owned.get('Buffer').has(b)){const size=typeof data==='number'?data:data?.byteLength||0;bytes+=size-(sizes.get(b)||0);sizes.set(b,size);peak=Math.max(peak,bytes);}return v.call(target,t,data,...args);};
 else if(key==='bufferSubData')fn=(...a)=>{uploads+=a[2]?.byteLength||0;return v.apply(target,a);};
 else fn=v.bind(target);wrappers.set(key,fn);return fn;}});
 function stats(){return {...Object.fromEntries(types.map(t=>[t,owned.get(t).size])),bufferBytes:bytes,peakBufferBytes:peak,uploadBytes:uploads};}
 function dispose(){if(dead)return;try{raw.useProgram(null);raw.bindVertexArray(null);raw.bindBuffer(raw.ARRAY_BUFFER,null);}catch(e){}for(const type of ['VertexArray','Framebuffer','TransformFeedback','Query','Sync','Sampler','Texture','Renderbuffer','Buffer','Program','Shader'])for(const obj of [...owned.get(type)]){try{release(type,obj);}catch(e){console.warn('GPU资源释放',type,e);}}dead=true;bound.clear();elementBindings.clear();sizes.clear();}
 return {gl:api,stats,dispose};}
 window.StudioGPU=Object.freeze({track});
})();
