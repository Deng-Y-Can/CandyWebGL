import {validateTracks} from '../animation/animation.js';
import { meshGeometry, text, linearToSrgb } from './mesh-utils.js';
import { Object3D, Mesh } from '../scene/scene.js';
import { V3, Q } from '../math/math.js';
const components={5120:['getInt8',1,127,true],5121:['getUint8',1,255],5122:['getInt16',2,32767,true],5123:['getUint16',2,65535],5125:['getUint32',4,4294967295],5126:['getFloat32',4,1]};
const counts={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
export function decodeGLB(buffer){
    const d=new DataView(buffer);if(d.byteLength<20||d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==buffer.byteLength)throw Error('无效 GLB 2.0');
    let off=12,json,bin;while(off<d.byteLength){if(off+8>d.byteLength)throw Error('GLB chunk 截断');let n=d.getUint32(off,true),t=d.getUint32(off+4,true);off+=8;if(off+n>d.byteLength||n%4)throw Error('GLB chunk 长度无效');let b=buffer.slice(off,off+n);if(t===0x4e4f534a)json=JSON.parse(text(b));if(t===0x004e4942)bin=b;off+=n;}
    if(!json)throw Error('GLB 缺少 JSON');return {json,bin};
}
export function readAccessor(doc,buffers,index){
    const a=doc.accessors?.[index], c=components[a?.componentType], n=counts[a?.type];if(!c||!n||!Number.isInteger(a.count)||a.count<0||a.count>10000000)throw Error('不支持或无效的 glTF accessor');
    const out=new Float64Array(a.count*n);const [method,bytes,max,signed]=c;
    function values(viewIndex,offset,stride,count,width,component,normalized,put){
        const v=doc.bufferViews?.[viewIndex], b=buffers[v?.buffer], ct=components[component];if(!v||!b||!ct)throw Error('无效 bufferView');
        const [m,size,limit,sign]=ct, step=stride??v.byteStride??width*size, base=(v.byteOffset??0)+offset;
        if(!Number.isInteger(base)||base<0||offset<0||step<width*size||(count&&offset+(count-1)*step+width*size>v.byteLength)||base+(count?((count-1)*step+width*size):0)>b.byteLength)throw Error('glTF accessor 超出缓冲区');
        const dv=new DataView(b);for(let i=0;i<count;i++)for(let j=0;j<width;j++){let val=dv[m](base+i*step+j*size,true);if(normalized&&component!==5126)val=sign?Math.max(-1,val/limit):val/limit;put(i,j,val);}
    }
    if(a.bufferView!==undefined)values(a.bufferView,a.byteOffset??0,null,a.count,n,a.componentType,a.normalized,(i,j,v)=>out[i*n+j]=v);
    if(a.sparse){const s=a.sparse,idx=[];if(!Number.isInteger(s.count)||s.count<0||s.count>a.count||![5121,5123,5125].includes(s.indices.componentType))throw Error('无效 sparse accessor');values(s.indices.bufferView,s.indices.byteOffset??0,components[s.indices.componentType][1],s.count,1,s.indices.componentType,false,(i,j,v)=>idx[i]=v);values(s.values.bufferView,s.values.byteOffset??0,n*bytes,s.count,n,a.componentType,a.normalized,(i,j,v)=>{if(idx[i]>=a.count||(i&&idx[i]<=idx[i-1]))throw Error('sparse index 越界或乱序');out[idx[i]*n+j]=v;});}
    return {data:out,width:n};
}
function topology(mode,idx,count){
    const a=idx??Array.from({length:count},(_,i)=>i),r=[];
    if(mode===0)return ['point-list',idx];if(mode===1)return ['line-list',idx];if(mode===4||mode===undefined)return ['triangle-list',idx];
    if(mode===2||mode===3){for(let i=1;i<a.length;i++)r.push(a[i-1],a[i]);if(mode===2&&a.length>1)r.push(a.at(-1),a[0]);return ['line-list',r];}
    if(mode===5){for(let i=2;i<a.length;i++)r.push(...(i%2?[a[i-1],a[i-2],a[i]]:[a[i-2],a[i-1],a[i]]));return ['triangle-list',r];}
    if(mode===6){for(let i=2;i<a.length;i++)r.push(a[0],a[i-1],a[i]);return ['triangle-list',r];}throw Error('不支持的 glTF primitive mode');
}
function matrixTRS(m,o){
    if(m.length!==16||!m.every(Number.isFinite)||Math.abs(m[3])+Math.abs(m[7])+Math.abs(m[11])+Math.abs(m[15]-1)>1e-5)throw Error('无效 glTF 节点矩阵');
    o.position=m.slice(12,15);const cols=[m.slice(0,3),m.slice(4,7),m.slice(8,11)];o.scale=cols.map(V3.len);if(o.scale.some(s=>s<1e-8))throw Error('glTF 零缩放矩阵');if(V3.dot(V3.cross(cols[0],cols[1]),cols[2])<0)o.scale[0]*=-1;
    const [x,y,z]=cols.map((c,i)=>V3.scale(c,1/o.scale[i]));if(Math.abs(V3.dot(x,y))+Math.abs(V3.dot(x,z))+Math.abs(V3.dot(y,z))>1e-4)throw Error('不支持含剪切的 glTF 节点矩阵');
    const trace=x[0]+y[1]+z[2];let q;
    if(trace>0){let s=2*Math.sqrt(trace+1);q=[(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,s/4];}
    else if(x[0]>y[1]&&x[0]>z[2]){let s=2*Math.sqrt(1+x[0]-y[1]-z[2]);q=[s/4,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s];}
    else if(y[1]>z[2]){let s=2*Math.sqrt(1+y[1]-x[0]-z[2]);q=[(y[0]+x[1])/s,s/4,(z[1]+y[2])/s,(z[0]-x[2])/s];}
    else {let s=2*Math.sqrt(1+z[2]-x[0]-y[1]);q=[(z[0]+x[2])/s,(z[1]+y[2])/s,s/4,(x[1]-y[0])/s];}o.rotation=Q.norm(q);
}
export async function loadGLTF(doc,bin,resolve,decodeImage,name,warnings=[]){
    if(!doc.asset?.version?.startsWith('2.'))throw Error('只支持 glTF 2.x');
    const supported=['KHR_materials_unlit'];for(const e of doc.extensionsRequired??[])if(!supported.includes(e))throw Error(`不支持必要 glTF 扩展 ${e}`);
    for(const e of doc.extensionsUsed??[])if(!supported.includes(e))warnings.push(`忽略可选扩展 ${e}`);
    if(doc.skins?.length)warnings.push('glTF 外部蒙皮暂不支持，导入静态原始网格；普通 TRS 动画可导入');if(doc.animations?.length>1)warnings.push('仅导入 glTF 第一段动画');
    const buffers=await Promise.all((doc.buffers??[]).map(async (b,i)=>{let data=b.uri!==undefined?await (await resolve(b.uri)).arrayBuffer():i===0?bin:null;if(!data||data.byteLength<b.byteLength)throw Error(`glTF buffer ${i} 缺失或截断`);return data;}));
    const imgs=new Map(),textureCache=new Map();
    async function image(index){if(!imgs.has(index))imgs.set(index,(async()=>{const i=doc.images?.[index];if(!i)throw Error('glTF 图像缺失');let blob;if(i.uri!==undefined)blob=await resolve(i.uri);else{let v=doc.bufferViews?.[i.bufferView],b=buffers[v?.buffer];if(!v||!b||(v.byteOffset??0)+v.byteLength>b.byteLength)throw Error('glTF 图像缓冲区错误');blob=new Blob([b.slice(v.byteOffset??0,(v.byteOffset??0)+v.byteLength)],{type:i.mimeType});}return decodeImage(blob,i.name??`image_${index}`);})());return imgs.get(index);}
    async function texture(info){if(!info)return null;if((info.texCoord??0)!==0){warnings.push('仅支持 TEXCOORD_0；跳过其他纹理坐标');return null;}const idx=info.index;if(!textureCache.has(idx)){const t=doc.textures?.[idx];if(t?.source===undefined)throw Error('glTF 纹理缺少普通图片源');textureCache.set(idx,(async()=>{let im=await image(t.source);let s=doc.samplers?.[t.sampler]??{};const wrap=x=>({33071:'clamp-to-edge',33648:'mirror-repeat',10497:'repeat'}[x]??'repeat');return {...im, sampler:{addressModeU:wrap(s.wrapS),addressModeV:wrap(s.wrapT),magFilter:s.magFilter===9728?'nearest':'linear',minFilter:[9728,9984,9986].includes(s.minFilter)?'nearest':'linear'}};})());}return textureCache.get(idx);}
    const materials=await Promise.all((doc.materials??[]).map(async m=>{const p=m.pbrMetallicRoughness??{},c=p.baseColorFactor??[1,1,1,1];if(m.occlusionTexture||m.emissiveTexture||m.emissiveFactor?.some(x=>x!==0))warnings.push('暂忽略 AO、自发光纹理/因子');return {color:[...c.slice(0,3).map(linearToSrgb),1],material:{metallic:p.metallicFactor??1,roughness:p.roughnessFactor??1,opacity:m.alphaMode==='OPAQUE'||!m.alphaMode?1:c[3],mode:({MASK:'mask',BLEND:'blend'}[m.alphaMode]??'opaque'),alphaCutoff:m.alphaCutoff??.5,unlit:!!m.extensions?.KHR_materials_unlit,baseTexture:await texture(p.baseColorTexture),metallicRoughnessTexture:await texture(p.metallicRoughnessTexture),normalTexture:await texture(m.normalTexture),normalStrength:Math.max(0,Math.min(2,m.normalTexture?.scale??1))}};}));
    const meshes=(doc.meshes??[]).map(m=>(m.primitives??[]).map((p,i)=>{if(p.extensions?.KHR_draco_mesh_compression&&!p.attributes?.POSITION&&p.attributes?.POSITION!==0)throw Error('不支持 Draco 压缩');if(p.targets?.length)warnings.push('忽略 morph targets');const att=p.attributes??{},pos=readAccessor(doc,buffers,att.POSITION);if(pos.width!==3)throw Error('POSITION 必须为 VEC3');const attr=(k,w)=>{if(att[k]===undefined)return null;let a=readAccessor(doc,buffers,att[k]);if(a.width!==w)throw Error(`无效 ${k}`);return a.data;};let idx=null;if(p.indices!==undefined){let a=readAccessor(doc,buffers,p.indices);if(a.width!==1||![5121,5123,5125].includes(doc.accessors[p.indices].componentType))throw Error('无效 glTF indices');idx=a.data;}let col=null;if(att.COLOR_0!==undefined){let a=readAccessor(doc,buffers,att.COLOR_0);if(![3,4].includes(a.width))throw Error('无效 COLOR_0');col=new Float32Array(a.data.length/a.width*3);for(let i=0;i<col.length/3;i++)col.set(a.data.slice(i*a.width,i*a.width+3),i*3);if(a.width===4)warnings.push('顶点颜色 Alpha 暂不支持');}const [kind,indices]=topology(p.mode,idx,pos.data.length/3);return {name:m.name??`Primitive ${i+1}`,geometry:meshGeometry(pos.data,indices,attr('NORMAL',3),col,attr('TEXCOORD_0',2),kind),mat:materials[p.material]};}));
    const nodeMap=new Map();
    function node(i,anc=new Set()){if(anc.has(i))throw Error('glTF 节点循环');const n=doc.nodes?.[i];if(!n)throw Error('无效 glTF 节点');let next=new Set(anc).add(i),o=new Object3D(n.name??`Node ${i}`);if(!nodeMap.has(i))nodeMap.set(i,[]);nodeMap.get(i).push(o);if(n.matrix)matrixTRS(n.matrix,o);else{if(n.translation)o.position=[...n.translation];if(n.rotation)o.rotation=Q.norm(n.rotation);if(n.scale)o.scale=[...n.scale];}if(![...o.position,...o.rotation,...o.scale].every(Number.isFinite))throw Error('无效 glTF 节点变换');if(n.mesh!==undefined){if(!meshes[n.mesh])throw Error('glTF mesh 缺失');for(const p of meshes[n.mesh]){let x=new Mesh(p.name,p.geometry,p.mat?.color??[1,1,1,1]);Object.assign(x.material,p.mat?.material??{metallic:1,roughness:1});o.add(x);}}for(const child of n.children??[])o.add(node(child,next));return o;}
    const root=new Object3D(name),sc=doc.scenes?.[doc.scene??0];let roots=sc?.nodes;if(!roots){const children=new Set((doc.nodes??[]).flatMap(n=>n.children??[]));roots=(doc.nodes??[]).map((_,i)=>i).filter(i=>!children.has(i));}for(const i of roots)root.add(node(i));let count=0;root.traverse(o=>{if(o.geometry)count++;});if(!count)throw Error('glTF 场景没有可显示网格');
    const clip=doc.animations?.[0];if(clip){const tracks=new Map();for(const c of clip.channels??[]){const key={translation:'position',rotation:'rotation',scale:'scale'}[c.target?.path],targets=nodeMap.get(c.target?.node);if(!key||!targets){warnings.push('忽略不支持的 glTF 动画目标');continue;}const sampler=clip.samplers?.[c.sampler],interp=sampler?.interpolation??'LINEAR';if(!['LINEAR','STEP'].includes(interp)){warnings.push('忽略 CUBICSPLINE 动画轨道');continue;}try{const times=readAccessor(doc,buffers,sampler.input),values=readAccessor(doc,buffers,sampler.output),width=key==='rotation'?4:3;if(times.width!==1||values.width!==width||times.data.length*width!==values.data.length)throw Error('动画 accessor 维度无效');const list=Array.from(times.data,(time,i)=>({time,value:Array.from(values.data.subarray(i*width,(i+1)*width)),interpolation:interp==='STEP'?'step':'linear'}));const valid=validateTracks({[key]:list})[key];for(const target of targets){if(!tracks.has(target))tracks.set(target,{});tracks.get(target)[key]=valid;}}catch(e){warnings.push('忽略无效动画轨道：'+e.message);}}for(const [target,value] of tracks)target.animationTracks=value;}
    return root;
}
