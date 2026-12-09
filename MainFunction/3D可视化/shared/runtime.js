/* V0.5.2 生命周期：前台、页面可见性、上下文状态共同控制 RAF；释放后不再调度。 */
(()=>{'use strict';
 const embedded=parent!==window,nativeRequest=window.requestAnimationFrame.bind(window),nativeCancel=window.cancelAnimationFrame.bind(window);let selected=true,blocked=false,disposed=false,active=true,next=1;const pending=new Map();
 function schedule(id,item){if(!active||item.native!==null)return;item.native=nativeRequest(t=>{item.native=null;if(!pending.has(id)||!active)return;pending.delete(id);item.cb(t);});}
 window.requestAnimationFrame=cb=>{if(disposed)return 0;const id=next++,item={cb,native:null};pending.set(id,item);schedule(id,item);return id;};
 window.cancelAnimationFrame=id=>{const item=pending.get(id);if(item?.native!=null)nativeCancel(item.native);pending.delete(id);};
 function update(){const value=selected&&!blocked&&!disposed&&!document.hidden;if(active===value)return;active=value;if(!active){for(const i of pending.values()){if(i.native!==null)nativeCancel(i.native);i.native=null;}window.dispatchEvent(new Event('studio:inactive'));}else{for(const [id,item] of pending)schedule(id,item);window.dispatchEvent(new Event('resize'));window.dispatchEvent(new Event('studio:active'));}}
 function dispose(){if(disposed)return;disposed=true;update();pending.clear();}
 window.StudioRuntime=Object.freeze({block(v){blocked=!!v;update();},dispose,get active(){return active;},get pending(){return pending.size;}});
 if(embedded)window.addEventListener('message',e=>{if(e.source!==parent||e.data?.studio!==1)return;if(e.data.type==='active'){selected=!!e.data.value;update();}if(e.data.type==='visual')window.dispatchEvent(new CustomEvent('studio:visual',{detail:e.data.value}));if(e.data.type==='quality')window.dispatchEvent(new CustomEvent('studio:quality',{detail:e.data.value}));});
 if(embedded)window.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey)return;const k=e.key.toLowerCase(),code=k==='s'?(e.shiftKey?'shot':'save'):k==='o'?'open':null;if(code){e.preventDefault();parent.postMessage({studio:1,type:'shortcut',code},'*');}});
 document.addEventListener('visibilitychange',update);window.addEventListener('pagehide',e=>{if(!e.persisted)dispose();});update();
 window.addEventListener('load',()=>{if(embedded)parent.postMessage({studio:1,type:'ready'},'*');});
 window.addEventListener('error',e=>{if(embedded&&e.message)parent.postMessage({studio:1,type:'error',message:e.message},'*');});
})();
