/* 教学说明 7.9 · 古亭载入 · OBJ 模型加载
 * 原理：OBJ 面可以独立引用位置、UV、法线索引；解析后将组合索引展开为渲染网格。
 * 阅读重点：parseOBJ / v vt vn f
 * 验证：切换模型时网格和包围盒更新，负索引可指向先前顶点。
 */
'use strict';
const L=Lab(),G=Geo7,H=G.setup(L),{control,toggle,select,run,clear,orbit,object,mat,dispose}=L;
const sample=select('示例模型',['古亭','印章']),scale=control('展示尺寸',2,5,.1,3.5),spin=toggle('自动转动',false),uv=toggle('显示 UV 测试色',false);let source='',custom=null,mesh,info,fit,error='';
const p=L.program(L.V,`#version 300 es
precision highp float;in vec2 vUV;in vec3 vNormal;out vec4 frag;void main(){vec2 q=floor(vUV*8.);float c=mod(q.x+q.y,2.);frag=vec4(mix(vec3(.14,.36,.43),vec3(.91,.72,.38),c)*(.45+.55*abs(normalize(vNormal).y)),1);}`);
function load(text){let parsed=G.parseOBJ(text),b=G.bounds([{data:parsed.data}]),m=L.mesh(parsed.data);if(mesh)dispose(mesh);mesh=m;info=parsed;fit=b;error='';}
const input=document.createElement('input');input.type='file';input.accept='.obj';const label=document.createElement('label');label.append('本地 OBJ（凸多边形/三角面）',input);document.querySelector('#controls').append(label);input.onchange=async()=>{try{const f=input.files[0];if(!f)return;if(f.size>8e6)throw Error('文件超过 8 MB 教学限制');let s=await f.text();load(s);custom=f.name;source=sample();}catch(e){error=e.message;}};
const reset=document.createElement('button');reset.textContent='恢复内置示例';reset.onclick=()=>{custom=null;source='';error='';input.value='';};document.querySelector('#controls').append(reset);
run(t=>{if(source!==sample()||!mesh){source=sample();custom=null;load(ObjFixtures[source]);}clear();let cam=orbit(9,[0,.15,0]),s=scale()/fit.size,model=L.mul(mat([0,0,0],[0,spin()?t*.45:0,0],[s,s,s]),L.T(...fit.center.map(x=>-x)));object(mesh,model,L.jade,cam,uv()?p:L.solid);return `${custom||source} · OBJ 顶点 ${info.vertices} · 原始面 ${info.faces} · 展开三角形 ${info.data.length/24}${error?' ｜ 导入失败：'+error:''}`;});
