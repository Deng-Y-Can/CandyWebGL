/* 引擎架构：场景树、组件查询、资源生命周期、程序缓存、队列及异步 GPU 查询。 */
/* Candy Alpha 9 — minimal reusable engine primitives. */
'use strict';
(function(root){
// 节点只保存局部状态与父子关系；世界矩阵由遍历时的父矩阵计算。
class Node {
 constructor(name,local){this.name=name;this.local=local;this.world=null;this.parent=null;this.children=[];}
 attach(child){for(let n=this;n;n=n.parent)if(n===child)throw Error('场景树循环');if(child.parent)child.parent.children.splice(child.parent.children.indexOf(child),1);child.parent=this;this.children.push(child);return child;}
 update(multiply,parent=null){this.world=parent?multiply(parent,this.local):this.local;for(const c of this.children)c.update(multiply,this.world);}
 walk(fn){fn(this);this.children.forEach(c=>c.walk(fn));}
}
// 实体只作为 ID；各类组件独立存储，系统通过所需组件查询实体。
class ECS {
 constructor(){this.next=1;this.entities=new Set();this.components=new Map();this.systems=[];}
 create(){let id=this.next++;this.entities.add(id);return id;}
 set(id,type,value){if(!this.entities.has(id))throw Error('未知实体');if(!this.components.has(type))this.components.set(type,new Map());this.components.get(type).set(id,value);return this;}
 remove(id){this.entities.delete(id);for(const c of this.components.values())c.delete(id);}
 *query(...types){for(const id of this.entities){const maps=types.map(t=>this.components.get(t));if(maps.every(m=>m&&m.has(id)))yield [id,...maps.map(m=>m.get(id))];}}
 step(dt){for(const s of this.systems)s(this,dt);}
}
// 只有引用计数从 1 变为 0 时才销毁 GPU 资源，防止共享对象被提前释放。
class Resources {
 constructor(){this.entries=new Map();this.created=0;this.deleted=0;}
 acquire(key,create,dispose){let e=this.entries.get(key);if(!e){e={value:create(),dispose,refs:0};this.entries.set(key,e);this.created++;}e.refs++;return e.value;}
 release(key){let e=this.entries.get(key);if(!e)throw Error('资源未持有: '+key);if(--e.refs===0){e.dispose(e.value);this.entries.delete(key);this.deleted++;}}
 clear(){for(const [key,e] of this.entries){e.dispose(e.value);this.deleted++;}this.entries.clear();}
}
// 先排序宏名称生成稳定缓存键，相同变体直接复用已链接的 Program。
class ShaderCache {
 constructor(compile,dispose){this.compile=compile;this.dispose=dispose;this.map=new Map();this.hits=0;this.misses=0;}
 get(defines={}){let names=Object.keys(defines).sort();if(names.some(k=>!/^\w+$/.test(k)||!/^[-\w.]+$/.test(String(defines[k]))))throw Error('非法宏');let key=JSON.stringify(names.map(k=>[k,defines[k]]));if(this.map.has(key)){this.hits++;return this.map.get(key);}let p=this.compile(names.map(k=>`#define ${k} ${defines[k]}`).join('\n'));this.map.set(key,p);this.misses++;return p;}
 clear(){for(let p of this.map.values())this.dispose(p);this.map.clear();}
}
function queue(items){return [...items.filter(x=>!x.transparent).sort((a,b)=>a.material-b.material||a.depth-b.depth),...items.filter(x=>x.transparent).sort((a,b)=>b.depth-a.depth)];}
// 依赖先于节点运行，并检测循环；仅遍历指定输出所需的节点。
class Graph {
 constructor(){this.passes=new Map();}
 add(name,deps,run){if(this.passes.has(name))throw Error('重复 pass');this.passes.set(name,{deps,run});return this;}
 order(output){let done=new Set(),active=new Set(),result=[];const visit=n=>{if(done.has(n))return;if(active.has(n))throw Error('渲染图循环');let p=this.passes.get(n);if(!p)throw Error('缺少 pass: '+n);active.add(n);p.deps.forEach(visit);active.delete(n);done.add(n);result.push(n);};visit(output);return result;}
 execute(output,ctx){let order=this.order(output);for(let n of order)this.passes.get(n).run(ctx);return order;}
}
// 查询结果异步返回；不可用或时钟异常的结果不能作为真实 GPU 时间。
class Timer {
 constructor(gl){this.gl=gl;this.ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');this.pending=[];this.active=null;this.ms=null;}
 poll(){let g=this.gl,e=this.ext;if(!e)return;if(g.getParameter(e.GPU_DISJOINT_EXT)){this.ms=null;this.pending.forEach(q=>g.deleteQuery(q));this.pending=[];return;}while(this.pending.length&&g.getQueryParameter(this.pending[0],g.QUERY_RESULT_AVAILABLE)){let q=this.pending.shift();this.ms=g.getQueryParameter(q,g.QUERY_RESULT)/1e6;g.deleteQuery(q);}}
 begin(){let g=this.gl;if(!this.ext||this.active||this.pending.length>=4)return;this.active=g.createQuery();if(this.active)g.beginQuery(this.ext.TIME_ELAPSED_EXT,this.active);}
 end(){if(this.active){this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);this.pending.push(this.active);this.active=null;}}
}
// PBO 接收 GPU 像素结果；Fence 完成后再从缓冲区读取，避免每帧强制等待。
class PixelReader {
 constructor(gl){this.gl=gl;this.pending=null;}
 start(x,y){let g=this.gl;if(this.pending)return false;let b=g.createBuffer();g.bindBuffer(g.PIXEL_PACK_BUFFER,b);g.bufferData(g.PIXEL_PACK_BUFFER,4,g.STREAM_READ);g.readPixels(x,y,1,1,g.RGBA,g.UNSIGNED_BYTE,0);let fence=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0);g.bindBuffer(g.PIXEL_PACK_BUFFER,null);if(!fence){g.deleteBuffer(b);throw Error('无法创建同步对象');}g.flush();this.pending={b,fence};return true;}
 poll(){let g=this.gl,p=this.pending;if(!p)return null;let r=g.clientWaitSync(p.fence,0,0);if(r===g.TIMEOUT_EXPIRED)return null;let data=null;try{if(r===g.WAIT_FAILED)throw Error('Fence 等待失败');data=new Uint8Array(4);g.bindBuffer(g.PIXEL_PACK_BUFFER,p.b);g.getBufferSubData(g.PIXEL_PACK_BUFFER,0,data);return data;}finally{g.bindBuffer(g.PIXEL_PACK_BUFFER,null);g.deleteSync(p.fence);g.deleteBuffer(p.b);this.pending=null;}}
}
function button(name,fn){let b=document.createElement('button');b.textContent=name;b.type='button';b.onclick=fn;document.querySelector('#controls').append(b);return b;}
function info(){let el=document.createElement('pre');el.className='engine-info';document.querySelector('#controls').append(el);return text=>{if(el.textContent!==text)el.textContent=text;};}
function gallery(L,cam){L.object(L.floor,L.mat([0,-.04,0],[0,0,0],[12,1,12]),L.dark,cam);}
function solidMaterial(L,defines=''){let fragment=`#version 300 es\n${defines}\nprecision highp float;in vec3 vWorld,vNormal;in vec2 vUV;uniform vec3 uColor,uLight,uEye;uniform float roughness,metallic,alpha;out vec4 frag;
void main(){vec3 n=normalize(vNormal),l=normalize(uLight-vWorld),h=normalize(l+normalize(uEye-vWorld));float d=max(dot(n,l),0.),s=pow(max(dot(n,h),0.),mix(110.,4.,roughness))*step(.001,d);vec3 c=uColor;\n#if defined(CHECKER) && CHECKER\nc*=mix(.38,1.,mod(floor(vUV.x*8.)+floor(vUV.y*8.),2.));\n#endif\n#if defined(NORMAL) && NORMAL\nc=n*.5+.5;\n#else\nc=c*(.25+.75*d)*(1.-metallic*.35)+mix(vec3(.25),uColor,metallic)*s;\n#endif\nfrag=vec4(c,alpha);}`;return L.program(L.V,fragment);}
root.Engine9={Node,ECS,Resources,ShaderCache,queue,Graph,Timer,PixelReader,button,info,gallery,solidMaterial};
})(typeof window==='undefined'?globalThis:window);
