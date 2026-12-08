/* 教学说明 7.10 · 玉阁场景 · glTF 模型加载
 * 原理：glTF 用 accessor 描述元素格式，bufferView 描述字节区域，节点 TRS 决定场景变换。
 * 阅读重点：gltf / parseGLB
 * 验证：同一场景的 glTF 与 GLB 应显示相同静态几何。
 */
'use strict';
const L=Lab(),G=Geo7,H=G.setup(L),{control,toggle,select,run,clear,orbit,object,mat,M,mul,T,dispose}=L;
const sample=select('容器格式',['glTF JSON + Base64','GLB 二进制']),scale=control('展示尺寸',2,5,.1,3.5),spin=toggle('自动转动',false),nodes=toggle('显示节点原点',true);let source='',custom=null,items=[],info,fit,error='';
function load(json,bin){let parsed=G.gltf(json,G.buffers(json,bin),M),b=G.bounds(parsed.items);let next=parsed.items.map(o=>({...o,mesh:L.mesh(o.data)}));items.forEach(o=>dispose(o.mesh));items=next;info=parsed;fit=b;error='';}
function loadGLB(buffer){let {json,bin}=G.parseGLB(buffer);load(json,bin);}
const input=document.createElement('input');input.type='file';input.accept='.gltf,.glb';let label=document.createElement('label');label.append('本地静态自包含 glTF / GLB',input);document.querySelector('#controls').append(label);input.onchange=async()=>{try{let f=input.files[0];if(!f)return;if(f.size>12e6)throw Error('文件超过 12 MB 教学限制');if(f.name.toLowerCase().endsWith('.glb'))loadGLB(await f.arrayBuffer());else load(JSON.parse(await f.text()));custom=f.name;source=sample();}catch(e){error=e.message;}};const reset=document.createElement('button');reset.textContent='恢复内置示例';reset.onclick=()=>{custom=null;source='';error='';input.value='';};document.querySelector('#controls').append(reset);
run(t=>{if(source!==sample()||!items.length){source=sample();custom=null;if(source.startsWith('GLB'))loadGLB(Uint8Array.from(atob(GlbFixture),c=>c.charCodeAt(0)).buffer);else load(GltfFixture);}clear();let cam=orbit(9,[0,.15,0]),s=scale()/fit.size,root=mul(mat([0,0,0],[0,spin()?t*.45:0,0],[s,s,s]),T(...fit.center.map(x=>-x)));for(let o of items)object(o.mesh,mul(root,o.model),o.color,cam);if(nodes())H.markers(items.map(o=>G.transform(mul(root,o.model),[0,0,0])),cam,L.red,.10);return `${custom||source} · ${info.nodes} 场景节点 · ${items.length} 图元 · ${items.reduce((a,o)=>a+o.data.length/24,0)} 三角形${error?' ｜ 导入失败：'+error:''}`;});
