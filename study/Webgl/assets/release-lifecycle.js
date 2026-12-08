/* 每个课程拥有独立的 GPU 上下文。离开课程时停止提交并主动释放上下文，
 * 不在课程仍运行时强制删除其资源；9.12 主动丢失实验也不受影响。 */
(()=>{
'use strict';
const contexts=new Set(), nativeGet=HTMLCanvasElement.prototype.getContext;
const raf=window.requestAnimationFrame.bind(window), cancel=window.cancelAnimationFrame.bind(window);
const pending=new Set();let disposed=false;
window.requestAnimationFrame=function(cb){if(disposed)return 0;let id=raf(t=>{pending.delete(id);if(!disposed)cb(t);});pending.add(id);return id;};
window.cancelAnimationFrame=function(id){pending.delete(id);cancel(id);};
HTMLCanvasElement.prototype.getContext=function(type,...args){if(disposed&&/^(experimental-)?webgl2?$/.test(type))return null;const gl=nativeGet.call(this,type,...args);if(gl&&/^(experimental-)?webgl2?$/.test(type))contexts.add(gl);return gl;};
function dispose(){if(disposed)return;disposed=true;for(const id of pending)cancel(id);pending.clear();window.dispatchEvent(new Event('candy:dispose'));for(const gl of contexts){try{if(!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext();}catch{}}contexts.clear();}
window.CandyLifecycle={dispose,get disposed(){return disposed;},get contextCount(){return contexts.size;}};
window.addEventListener('pagehide',e=>{if(!e.persisted)dispose();});
// 若浏览器历史缓存恢复了曾被工作台显式释放的页面，重新初始化 GPU 资源。
window.addEventListener('pageshow',e=>{if(e.persisted&&disposed)location.reload();});
})();
