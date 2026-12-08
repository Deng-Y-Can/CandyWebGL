/* Candy WebGL lesson diagnostics — no simulated rendering. */
(function () {
  "use strict";
  let panel;
  function report(message) {
    if (window.CandyLifecycle?.disposed) return;
    if (!document.body) { document.addEventListener('DOMContentLoaded', () => report(message), {once:true}); return; }
    if (!panel) {
      panel = document.createElement('div'); panel.setAttribute('role','alert'); panel.id='candy-render-error';
      panel.style.cssText='position:fixed;top:12px;left:12px;right:12px;max-width:760px;z-index:20000;padding:12px 16px;background:#fff1e7;color:#842b20;border:1px solid #b64d3b;border-radius:8px;font:14px/1.5 system-ui;white-space:pre-wrap;overflow-wrap:anywhere';
      document.body.appendChild(panel);
    }
    const version=document.querySelector('meta[name="candy-version"]')?.content||'未标记';
    window.dispatchEvent(new CustomEvent('candy:render-error',{detail:String(message)}));
    panel.textContent='渲染异常：'+message+'\n课程版本：'+version+'\n请打开 F12 → Console 查看详细错误及文件行号；建议使用 Chrome 或 Edge，并确认 WebGL 可用。';
  }
  window.addEventListener('error', function(e) {
    if (e.message) report(e.message+(e.filename?'\n来源：'+e.filename+':'+e.lineno+':'+e.colno:''));
    else if (e.target && e.target.tagName === 'SCRIPT') report('脚本加载失败：'+e.target.getAttribute('src'));
    else if (e.target && e.target.tagName === 'IMG') report('图片加载失败：'+e.target.getAttribute('src'));
  }, true);
  window.addEventListener('unhandledrejection', e => report(String(e.reason)));
  window.addEventListener('webglcontextcreationerror', e => report(e.statusMessage || '无法创建 WebGL 上下文'), true);
  window.addEventListener('webglcontextlost', e => { if (!document.body?.hasAttribute('data-recovery-demo')) report('WebGL 上下文已丢失，请刷新页面'); }, true);
})();
