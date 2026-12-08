/* 仅在用户主动检查时创建临时画布，读取真实能力后立即释放。 */
(()=>{
'use strict';
function inspect(){const lines=[],add=(k,v)=>lines.push([k,String(v)]);let c,g;
try{c=document.createElement('canvas');g=c.getContext('webgl2');add('WebGL 2',g?'可用':'不可用');if(g){add('GLSL',g.getParameter(g.SHADING_LANGUAGE_VERSION));add('最大纹理尺寸',g.getParameter(g.MAX_TEXTURE_SIZE));add('最大3D纹理尺寸',g.getParameter(g.MAX_3D_TEXTURE_SIZE));add('最大颜色附件',g.getParameter(g.MAX_COLOR_ATTACHMENTS));add('最大MSAA样本',g.getParameter(g.MAX_SAMPLES));add('浮点颜色缓冲（8.9、8.10）',g.getExtension('EXT_color_buffer_float')?'支持':'不支持');add('GPU计时（9.9）',g.getExtension('EXT_disjoint_timer_query_webgl2')?'支持':'不支持');add('上下文丢失模拟（9.12）',g.getExtension('WEBGL_lose_context')?'支持':'不支持');}}catch(e){add('WebGL 2 检查异常',e.message)}finally{try{g?.getExtension('WEBGL_lose_context')?.loseContext()}catch{}}
try{c=document.createElement('canvas');g=c.getContext('webgl')||c.getContext('experimental-webgl');add('WebGL 1',g?'可用':'不可用');}catch(e){add('WebGL 1 检查异常',e.message)}finally{try{g?.getExtension('WEBGL_lose_context')?.loseContext()}catch{}}
add('Worker / OffscreenCanvas 接口',typeof Worker==='function'&&typeof OffscreenCanvas==='function'&&typeof HTMLCanvasElement.prototype.transferControlToOffscreen==='function'?'存在（非实际线程验收）':'不完整');add('运行协议',location.protocol==='file:'?'file:（请改用本地 HTTP）':location.protocol);try{const k='candy.webgl.probe';localStorage.setItem(k,'1');localStorage.removeItem(k);add('本地学习记录','可用')}catch{add('本地学习记录','不可用，可手动导出')};return lines;}
window.CandyCompat={inspect};
})();
