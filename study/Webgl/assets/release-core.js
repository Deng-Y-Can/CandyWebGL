/* 正式版公共逻辑：学习记录与课程路由的校验独立于 DOM，便于自动测试。 */
(function(root){
'use strict';
const version='1.0.0', storageKey='candy.webgl.beta1'; // 保留旧键，兼容 Beta 1 的本地记录。
function normalize(input, ids){
 const allowed=new Set(ids), data=input&&typeof input==='object'?input:{};
 const clean=a=>Array.isArray(a)?[...new Set(a.filter(x=>typeof x==='string'&&allowed.has(x)))]:[];
 return {done:clean(data.done),favorites:clean(data.favorites),theme:['jade','light','dark'].includes(data.theme)?data.theme:'jade'};
}
function parseBackup(text,ids){
 const data=JSON.parse(text);
 if(!data||data.format!=='candy-webgl-progress'||data.schema!==1||!Array.isArray(data.done)||!Array.isArray(data.favorites)||!['jade','light','dark'].includes(data.theme))throw new Error('不是有效的 Candy 学习记录文件');
 return normalize(data,ids);
}
function backup(data,ids){return JSON.stringify({format:'candy-webgl-progress',schema:1,...normalize(data,ids)},null,2);}
const api={version,storageKey,normalize,parseBackup,backup};
if(typeof module==='object'&&module.exports)module.exports=api;else root.CandyRelease=api;
})(typeof window==='object'?window:globalThis);
