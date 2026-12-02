import { Mesh,Object3D } from '../scene/scene.js';
import { Geometry } from '../geometry/geometry.js';
import { parsePLY,parsePLYDetailed } from './ply.js';
import { parseOBJ,parseMTL } from './obj.js';
import { parseSTL } from './stl.js';
import { decodeGLB,loadGLTF } from './gltf.js';
import { ext,text } from './mesh-utils.js';
export {parsePLY,parsePLYDetailed,parseOBJ,parseMTL,parseSTL,decodeGLB,loadGLTF};
const MODEL=new Set(['ply','obj','stl','gltf','glb']);
const basename=p=>p.split('/').at(-1);
const normalize=p=>{const a=[];for(const s of p.replaceAll('\\','/').split('/')){if(!s||s==='.')continue;if(s==='..'){if(!a.length)throw Error('资源路径超出目录');a.pop();}else a.push(s);}return a.join('/');};
const filePath=f=>f.webkitRelativePath||f.name;
export class LocalFiles{
    constructor(files){this.files=[...files];this.paths=new Map(this.files.map(f=>[normalize(filePath(f)),f]));}
    async resolve(uri,owner=''){
        if(uri.startsWith('data:')){const m=/^data:([^,]*),(.*)$/s.exec(uri);if(!m)throw Error('无效 data URI');const meta=m[1],data=m[2];let bytes;if(meta.endsWith(';base64')){const s=atob(data);bytes=Uint8Array.from(s,c=>c.charCodeAt(0));}else{const a=[];for(let i=0;i<data.length;i++){if(data[i]==='%'){const n=parseInt(data.slice(i+1,i+3),16);if(!Number.isFinite(n))throw Error('无效 data URI');a.push(n);i+=2;}else a.push(...new TextEncoder().encode(data[i]));}bytes=new Uint8Array(a);}return new Blob([bytes],{type:meta.split(';')[0]});}
        if(/^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(uri))throw Error('只允许导入本地配套资源');
        let decoded;try{decoded=decodeURIComponent(uri);}catch{decoded=uri;} let dir=owner.includes('/')?owner.slice(0,owner.lastIndexOf('/')+1):'';const p=normalize(dir+decoded);if(this.paths.has(p))return this.paths.get(p);const byName=this.files.filter(f=>basename(filePath(f).replaceAll('\\','/')).toLowerCase()===basename(decoded.replaceAll('\\','/')).toLowerCase());if(byName.length===1)return byName[0];throw Error(`缺少或存在重名配套资源: ${uri}`);
    }
}
export async function decodeTexture(blob,name=blob.name??'Texture'){
    const image=await createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none'});
    if(!image.width||!image.height){image.close();throw Error('无效图片');}
    return {name,image,blob,sampler:{addressModeU:'repeat',addressModeV:'repeat',magFilter:'linear',minFilter:'linear'}};
}
async function parsePlyAsync(buffer){
    if(typeof Worker==='undefined')return parsePLYDetailed(buffer);
    const worker=new Worker(new URL('../workers/ply-worker.js',import.meta.url),{type:'module'});
    try{return await new Promise((resolve,reject)=>{worker.onmessage=e=>{const r=e.data;if(r.error){reject(Error(r.error));return;}try{const g=r.geometry;resolve({...r,geometry:new Geometry(g.vertices,g.indices,g.topology,g.uvs,true)});}catch(err){reject(err);}};worker.onerror=e=>reject(Error(e.message||'PLY Worker 解析失败'));worker.postMessage(buffer,[buffer]);});}finally{worker.terminate();}
}
export async function loadModels(files){
    const set=new LocalFiles(files),warnings=[],objects=[];
    for(const f of set.files.filter(x=>MODEL.has(ext(x.name)))){
        const b=await f.arrayBuffer(),e=ext(f.name),owner=filePath(f);
        if(e==='ply'){
            const r=await parsePlyAsync(b),o=new Mesh(f.name,r.geometry,[1,1,1,1]);
            if(r.textureFiles.length){if(r.textureFiles.length>1)warnings.push(f.name+'：暂仅支持单张 TextureFile，使用第一张纹理。');if(!r.hasUV)warnings.push(f.name+'：存在纹理文件声明，但没有 UV。');else try{const name=r.textureFiles[0],blob=await set.resolve(name,owner);o.material.baseTexture=await decodeTexture(blob,name);o.material.unlit=true;}catch(err){warnings.push(f.name+'：'+err.message+'；可在属性面板手动加载纹理。');}}
            objects.push(o);continue;
        }
        if(e==='stl'){objects.push(new Mesh(f.name,parseSTL(b),[1,1,1,1]));continue;}
        if(e==='obj'){
            const data=parseOBJ(text(b)),mats=new Map(),group=new Object3D(f.name);
            for(const lib of data.libraries){try{const mf=await set.resolve(lib,owner);for(const [k,m] of parseMTL(await mf.text())){if(m.map){try{const blob=await set.resolve(m.map,mf.name?filePath(mf):owner);m.baseTexture=await decodeTexture(blob,m.map);}catch(err){warnings.push(err.message);}}mats.set(k,m);}}catch(err){warnings.push(err.message);}}
            for(const p of data.meshes){const m=mats.get(p.material),o=new Mesh(p.name,p.geometry,m?.color??[1,1,1,1]);if(m){o.material.opacity=Number.isFinite(m.opacity)?m.opacity:1;o.material.mode=o.material.opacity<1?'blend':'opaque';o.material.baseTexture=m.baseTexture??null;if(Number.isFinite(m.metallic))o.material.metallic=Math.max(0,Math.min(1,m.metallic));if(Number.isFinite(m.roughness))o.material.roughness=Math.max(.04,Math.min(1,m.roughness));}group.add(o);}objects.push(group);continue;
        }
        const {json,bin}=e==='glb'?decodeGLB(b):{json:JSON.parse(text(b)),bin:null};objects.push(await loadGLTF(json,bin,uri=>set.resolve(uri,owner),decodeTexture,f.name,warnings));
    }
    if(!objects.length)throw Error('请选择 PLY / OBJ / STL / glTF / GLB 模型文件');return {objects,warnings:[...new Set(warnings)]};
}
