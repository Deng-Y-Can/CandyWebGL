/* P6: common presentation mode, independent of renderer and project state. */
(()=>{'use strict';
 const embedded=parent!==window, root=document.documentElement;
 let clean=false, fallback=false, beforeFull=false, entered=false;
 const type=root.dataset.studioModule;
 const css=document.createElement('style');css.textContent=`
 .studio-clean body{overflow:hidden!important}
 .studio-clean body[data-studio-layout="grid"]{display:grid!important;grid-template: minmax(0,1fr) / minmax(0,1fr)!important;height:100dvh!important;min-height:0!important}
 .studio-clean body[data-studio-layout="grid"] > main{grid-area:1/1!important;min-height:0!important;height:100%!important;width:100%!important}
 .studio-clean [data-studio-chrome]{display:none!important}
 .studio-clean #layout,.studio-clean body[data-studio-layout="poetry"] > main{display:grid!important;grid-template:minmax(0,1fr) / minmax(0,1fr)!important;height:100dvh!important;min-height:0!important;gap:0!important}
 .studio-clean #layout > #view,.studio-clean body[data-studio-layout="poetry"] .stage{grid-area:1/1!important;min-height:0!important;width:100%!important;height:100%!important}
 .studio-clean body[data-studio-module="shader"] main{grid-template:minmax(0,1fr) / minmax(0,1fr)!important}
 .studio-clean body[data-studio-module="taiji"] main{min-height:0!important}
 #studioLocalPresentation{position:fixed;right:10px;bottom:10px;display:flex;gap:5px;z-index:2147483646;padding:5px;background:#111b2cde;border:1px solid #58708b;border-radius:8px;color:#eaf2ff;font:12px system-ui;transition:opacity .18s}
 #studioLocalPresentation button{font:inherit;color:inherit;background:#26374c;border:1px solid #58708b;border-radius:5px;padding:6px 9px;cursor:pointer}
 .studio-clean #studioLocalPresentation{opacity:0}.studio-clean #studioLocalPresentation:hover,.studio-clean #studioLocalPresentation:focus-within{opacity:1}
 @media(hover:none){.studio-clean #studioLocalPresentation{opacity:.5}}
 `;document.head.append(css);
 const common={particles:'.main-controls,#panelToggle,#editorPanel,#status',drone:'.top-controls,#statusHint,#overlay,#editorDrawer',universe:'#stats,#info,#controls,#explorePanel,#exploreCross',lab:'#panel,#transport,#view>.hud,#view>.hint',music:'#layout>aside,#transport,#view>.hud,#view>.hint',poetry:'main>aside,main>footer,.stage>.overlay,.stage>.line,.stage>.stage-actions',director:'body>aside,body>.timeline,main>.hud',taiji:'body>aside,main>.top,main>.hint',shader:'body>aside,main>.controls,.viewport>.tag'};
 function init(){document.body.dataset.studioModule=type;document.body.dataset.studioLayout=['particles','drone','universe','lab','music','poetry'].includes(type)?type:'grid';document.querySelectorAll(common[type]||'body>aside,main>.overlay,main>.bottom').forEach(el=>el.dataset.studioChrome='');
 if(!embedded){const bar=document.createElement('div');bar.id='studioLocalPresentation';bar.innerHTML='<button type="button" data-mode="clean">隐藏参数 (F8)</button><button type="button" data-mode="full">全屏 (F9)</button>';bar.querySelector('[data-mode=clean]').onclick=()=>setClean(!clean,true);bar.querySelector('[data-mode=full]').onclick=full;document.body.append(bar);update();}}
 function update(){root.classList.toggle('studio-clean',clean);const b=document.getElementById('studioLocalPresentation');if(b){const c=b.querySelector('[data-mode=clean]'),f=b.querySelector('[data-mode=full]');c.textContent=clean?'显示参数 (F8)':'隐藏参数 (F8)';c.setAttribute('aria-pressed',String(clean));f.textContent=document.fullscreenElement||fallback?'退出全屏 (F9)':'全屏 (F9)';}window.dispatchEvent(new Event('resize'));}
 function focusView(){const canvas=document.querySelector('canvas');if(canvas){if(!canvas.hasAttribute('tabindex'))canvas.tabIndex=0;canvas.focus({preventScroll:true});}}
 function setClean(v,focus=false){clean=!!v;update();if(clean&&focus)focusView();}
 async function full(){if(document.fullscreenElement||fallback){if(document.fullscreenElement)await document.exitFullscreen();else{fallback=false;entered=false;setClean(beforeFull);}return;}beforeFull=clean;entered=true;setClean(true,true);try{if(!root.requestFullscreen)throw Error('unsupported');await root.requestFullscreen();}catch{fallback=true;update();const b=document.querySelector('#studioLocalPresentation [data-mode=full]');if(b)b.title='浏览器拒绝系统全屏，已切换网页沉浸模式';}}
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&entered&&!fallback){entered=false;setClean(beforeFull);}else update();});
 window.addEventListener('message',e=>{if(embedded&&e.source===parent&&e.data?.studio===1&&e.data.type==='presentation')setClean(e.data.clean,e.data.focus);});
 window.addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;const key=e.key;if(!['F8','F9'].includes(key)&&!(key==='Escape'&&(clean||fallback)))return;if(key==='Escape'&&document.fullscreenElement)return;e.preventDefault();e.stopImmediatePropagation();if(embedded){parent.postMessage({studio:1,type:'presentation-command',command:key==='F9'?'full':key==='F8'?'toggle':'escape'},'*');return;}if(key==='F9')full();else if(key==='Escape'&&fallback)full();else setClean(key==='F8'?!clean:false,true);},true);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
 window.StudioPresentation=Object.freeze({setClean,get clean(){return clean;}});
})();
