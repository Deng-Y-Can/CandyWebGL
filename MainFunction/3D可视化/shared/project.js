/* Versioned, data-only project format and module bridge. */
(()=>{'use strict';
 const ids=['particles','drone','poetry','universe','taiji','lab','director','music','geometry','shader','fluid','physics','terrain','fireworks'], MAX_FRAMES=32, MAX_BYTES=2*1024*1024;
 function assert(ok,message='作品数据格式不正确'){if(!ok)throw Error(message);}
 function object(x){assert(x&&typeof x==='object'&&!Array.isArray(x));return x;}
 function num(v,min,max){assert(typeof v==='number'&&Number.isFinite(v),'无效数值');return Math.min(max,Math.max(min,v));}
 function str(v,max=400){assert(typeof v==='string','无效文本');return v.slice(0,max);}
 function choice(v,values){assert(values.includes(v),'不支持的选项');return v;}
 function bool(v){assert(typeof v==='boolean','无效开关');return v;}
 function color(v){assert(typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v),'无效颜色');return v;}
 function index(v,n){return Math.round(num(v,0,n-1));}
 function frames(v,parse){assert(Array.isArray(v)&&v.length>0&&v.length<=MAX_FRAMES,`帧数必须在 1–${MAX_FRAMES} 之间`);return v.map(x=>parse(object(x)));}
 function field(el,v){if(el.type==='color')return color(v);if(el.tagName==='SELECT')return choice(v,Array.from(el.options,o=>o.value));if(el.type==='number'||el.type==='range')return num(v,el.min===''?-100000:Number(el.min),el.max===''?100000:Number(el.max));return str(v);}
 function pack(module,state){choice(module,ids);object(state);return {format:'3d-visual-studio',version:1,module,savedAt:new Date().toISOString(),state};}
 function unpack(x){object(x);assert(x.format==='3d-visual-studio'&&x.version===1,'不支持的作品文件或版本');choice(x.module,ids);object(x.state);return x;}
 let adapter=null;
 function register(a){adapter=a;if(parent!==window)parent.postMessage({studio:1,type:'project-ready'},'*');}
 async function invoke(action,value){
 // 生命周期命令不依赖业务适配器，初始化失败也可以释放资源。
 if(action==='release'){window.StudioGL?.disposeAll();window.StudioRuntime?.dispose();return {released:true,contexts:window.StudioGL?.stats().length||0};}
 if(action.startsWith('export-'))return window.StudioExport.invoke(action,value);
 if(action==='stats')return window.StudioGL?.stats()||[];
 if(action==='control'){if(value==='play'){const play=document.getElementById('playBtn'),pause=document.getElementById('pauseBtn');if(play&&pause){const target=play.disabled?pause:play;assert(!target.disabled,'当前没有可播放的内容');target.click();return true;}const target=['play','toggle-rotate','autoRotateBtn'].map(id=>document.getElementById(id)).find(Boolean);assert(target&&!target.disabled,'当前模块不支持播放');target.click();return true;}if(value==='reset'&&!document.getElementById('resetViewBtn')&&document.getElementById('seek')){const seek=document.getElementById('seek');seek.value=0;seek.dispatchEvent(new Event('input'));return true;}const map={reset:['resetViewBtn','resetBtn','reset-camera','reset'],advanced:['panelToggle','editBtn']};assert(Object.hasOwn(map,value),'不支持的控制命令');const el=map[value].map(id=>document.getElementById(id)).find(Boolean);assert(el,'该模块没有此操作');el.click();return true;}
 assert(adapter,'模块尚未准备好');assert(['capture','restore','preview','screenshot'].includes(action)&&typeof adapter[action]==='function','该模块不支持此操作');return await adapter[action](value);}
 if(parent!==window)window.addEventListener('message',async e=>{const d=e.data;if(e.source!==parent||d?.studio!==1||d.type!=='project-request')return;try{const value=await invoke(d.action,d.value);parent.postMessage({studio:1,type:'project-response',requestId:d.requestId,ok:true,value},'*');}catch(err){parent.postMessage({studio:1,type:'project-response',requestId:d.requestId,ok:false,error:String(err.message||err)},'*');}});
 window.StudioProject=Object.freeze({ids,MAX_FRAMES,MAX_BYTES,assert,object,num,str,choice,bool,color,index,frames,field,pack,unpack,register,invoke});
})();
