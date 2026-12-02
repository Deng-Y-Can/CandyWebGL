import {M4, boundsCorners, boundsFromVertices} from '../math/math.js';
const strideOf=g=>({'point-list':1,'line-list':2,'triangle-list':3}[g.topology]);
export function intersectsFrustum(bounds,mvp){
    const p=boundsCorners(bounds).map(v=>M4.vec4(mvp,[...v,1]));
    return ![v=>v[0]+v[3],v=>v[3]-v[0],v=>v[1]+v[3],v=>v[3]-v[1],v=>v[2],v=>v[3]-v[2]].some(f=>p.every(v=>f(v)<0));
}
export function projectedPixels(bounds,mvp,w,h){
    const p=boundsCorners(bounds).map(v=>M4.vec4(mvp,[...v,1]));
    if(p.some(v=>v[3]<=1e-6))return Infinity;
    let x=p.map(v=>v[0]/v[3]),y=p.map(v=>v[1]/v[3]);
    return Math.max((Math.max(...x)-Math.min(...x))*w/2,(Math.max(...y)-Math.min(...y))*h/2);
}
// Spatial bins of whole primitives. Original attributes/indices are preserved at full resolution.
export function buildChunks(g,maxBytes=8*1024*1024){
    const stride=strideOf(g), count=(g.indices?.length??g.count)/stride;
    if(maxBytes<stride*36)throw Error('GPU chunk limit too small for a primitive');
    if(count<50000 && g.vertices.byteLength<=maxBytes && g.uvs.byteLength<=maxBytes && (!g.indices||g.indices.byteLength<=maxBytes))return [{...g,bounds:g.bounds}];
    const n=4, bins=n**3, sizes=new Uint32Array(bins), ids=new Uint8Array(count), b=g.bounds;
    const dim=b.max.map((v,i)=>v-b.min[i]);
    for(let i=0;i<count;i++){
        let x=0,y=0,z=0;
        for(let j=0;j<stride;j++){const k=(g.indices?g.indices[i*stride+j]:i*stride+j)*9;x+=g.vertices[k];y+=g.vertices[k+1];z+=g.vertices[k+2];}
        const c=[x,y,z].map((v,k)=>dim[k]>0?Math.min(n-1,Math.max(0,Math.floor((v/stride-b.min[k])*n/dim[k]))):0);
        const bin=c[0]+n*c[1]+n*n*c[2];ids[i]=bin;sizes[bin]+=stride;
    }
    const offsets=new Uint32Array(bins+1);for(let i=0;i<bins;i++)offsets[i+1]=offsets[i]+sizes[i];
    const cursor=offsets.slice(), order=new Uint32Array(count*stride);
    for(let i=0;i<count;i++){const k=cursor[ids[i]];for(let j=0;j<stride;j++)order[k+j]=g.indices?g.indices[i*stride+j]:i*stride+j;cursor[ids[i]]+=stride;}
    // geometryParts must remap even when source buffers fit; force by own bounded local remap.
    const parts=[], maxV=Math.max(stride,Math.min(180000,Math.floor(maxBytes/44))),maxI=Math.max(stride,Math.min(300000,Math.floor(maxBytes/4)));
    const map=new Int32Array(g.count).fill(-1), used=new Uint32Array(maxV),v=new Float32Array(maxV*9),uv=new Float32Array(maxV*2),ix=new Uint32Array(maxI);
    let nv=0,ni=0;
    const flush=()=>{if(!ni)return;const vertices=v.slice(0,nv*9),uvs=uv.slice(0,nv*2);parts.push({vertices,uvs,indices:ix.slice(0,ni),count:nv,topology:g.topology,bounds:boundsFromVertices(vertices)});for(let i=0;i<nv;i++)map[used[i]]=-1;nv=ni=0;};
    for(let bin=0;bin<bins;bin++){
        for(let i=offsets[bin];i<offsets[bin+1];i+=stride){if(ni&&(nv+stride>maxV||ni+stride>maxI))flush();for(let j=0;j<stride;j++){const id=order[i+j];if(map[id]<0){map[id]=nv;used[nv]=id;v.set(g.vertices.subarray(id*9,id*9+9),nv*9);uv.set(g.uvs.subarray(id*2,id*2+2),nv*2);nv++;}ix[ni++]=map[id];}}
        flush();
    }
    return parts;
}
// Point LOD: deterministic distributed sampling, never modifies original geometry.
// Mesh LOD: vertex clustering, preserving coarse normal directions; not used on textured meshes.
export function lodIndices(part,level){
    if(level<=0)return part.indices;
    const src=part.indices, n=src?.length??part.count;
    if(part.topology==='point-list'){
        const step=level===1?4:16,out=new Uint32Array(Math.ceil(n/step));for(let i=0,j=0;i<n;i+=step)out[j++]=src?src[i]:i;return out;
    }
    if(part.topology!=='triangle-list'||n<300)return src;
    const v=part.vertices,b=part.bounds, resolution=level===1?40:16,dim=b.max.map((x,i)=>Math.max(1e-12,x-b.min[i]));
    const reps=new Map(),map=new Uint32Array(part.count);
    for(let i=0;i<part.count;i++){
        const k=i*9;let key='';for(let j=0;j<3;j++)key+=Math.min(resolution-1,Math.floor((v[k+j]-b.min[j])*resolution/dim[j]))+',';
        for(let j=3;j<6;j++)key+=Math.round(v[k+j]*2)+',';
        if(!reps.has(key))reps.set(key,i);map[i]=reps.get(key);
    }
    const out=new Uint32Array(n);let j=0;const seen=new Set();
    for(let i=0;i<n;i+=3){const a=map[src?src[i]:i],b=map[src?src[i+1]:i+1],c=map[src?src[i+2]:i+2];if(a===b||b===c||a===c)continue;const k=[a,b,c].sort((x,y)=>x-y).join(',');if(seen.has(k))continue;seen.add(k);out[j++]=a;out[j++]=b;out[j++]=c;}
    return j?out.slice(0,j):src;
}
export function chooseLOD(part,mvp,w,h,options,mesh){
    if(!options.lod||mesh.helper||mesh===options.selected||mesh.material.baseTexture||mesh.material.metallicRoughnessTexture||mesh.material.normalTexture||part.topology==='line-list')return 0;
    if(part.topology==='triangle-list'&&!options.meshLOD)return 0;
    if((part.indices?.length??part.count)<1000)return 0;
    const p=projectedPixels(part.bounds,mvp,w,h);return p<70?2:p<200?1:0;
}

// Compact point LOD stores only sampled vertex/UV records in the GPU cache.
export function compactPointLOD(part,level){
    if(part.topology!=='point-list'||level<=0)return part;const ids=lodIndices(part,level),vertices=new Float32Array(ids.length*9),uvs=new Float32Array(ids.length*2);
    for(let i=0;i<ids.length;i++){const j=ids[i];vertices.set(part.vertices.subarray(j*9,j*9+9),i*9);uvs.set(part.uvs.subarray(j*2,j*2+2),i*2);}
    return {vertices,uvs,indices:null,count:ids.length,topology:'point-list',bounds:part.bounds,gpu:null};
}
