import {parseUSD} from './parsers/usd-importer.js';
export async function load(file,ctx){const r=await parseUSD(file);ctx.warn('USDA：基础 Mesh，未解析材质网络、组合及动画。');return r.submeshes.map(s=>({...s,mode:'triangles'}));}
