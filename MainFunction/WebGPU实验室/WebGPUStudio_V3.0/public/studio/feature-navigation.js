// Functional navigation; all editor controls retain their original IDs.
export function installFeatureNavigation(root=document){
 const $=id=>root.getElementById(id);
 const go=id=>{const panel=$(id);if(!panel)return false;if(panel.hidden){$('emptyInspector')?.scrollIntoView({block:'start'});return false;}for(let p=panel;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;panel.scrollIntoView({block:'start',behavior:'smooth'});return true;};
 const routes={openClip:'clipPanel',openModeling:'modelingPanel',openPost:'postPanel',openStreamPanel:'streamPanel',openStability:'stabilityPanel'};
 for(const [button,panel] of Object.entries(routes))$(button).addEventListener('click',()=>go(panel));
 $('featureJump').addEventListener('change',e=>{if(e.target.value)go(e.target.value);e.target.value='';});
 return {go};
}
