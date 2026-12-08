/* 工作台与独立实验之间只共享界面状态，不代理或修改 WebGL 指令。 */
(() => {
 const embedded=new URLSearchParams(location.search).get('embed')==='1' && window.parent!==window;
 if(!embedded)return;
 document.documentElement.classList.add('candy-embedded');
 document.addEventListener('DOMContentLoaded',()=>{
  const aside=document.querySelector('body>main>aside');
  if(aside){let hide=false;for(const n of aside.children){if(n.tagName==='H2'&&/知识点|动手实验/.test(n.textContent))hide=true;if(hide)n.classList.add('beta-duplicate');}}
 });
})();
