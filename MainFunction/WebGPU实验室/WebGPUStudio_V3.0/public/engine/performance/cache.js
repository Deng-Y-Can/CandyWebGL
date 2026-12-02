// GPU-resident geometry chunks, with progressive uploads and LRU eviction of idle chunks.
export class ChunkCache {
    constructor(resources, options){this.resources=resources;this.options=options;this.frame=0;this.bytes=0;this.uploaded=0;this.pending=false;this.live=new Set();}
    begin(){this.frame++;this.uploaded=0;this.pending=false;}
    release(p){if(!p.gpu)return;for(const b of [p.gpu.vertex,p.gpu.uv,...p.gpu.levels.values()].map(x=>x?.buffer??x))this.resources.release(b);this.bytes-=p.gpu.bytes;p.gpu=null;this.live.delete(p);}
    evict(limit,includeCurrent=false){for(const p of [...this.live].sort((a,b)=>a.last-b.last)){if(this.bytes<=limit)break;if(includeCurrent||p.last!==this.frame)this.release(p);}}
    prepare(p,level,indices,force=false){
        const extraIndex=indices?.byteLength??0, base=p.gpu?0:p.vertices.byteLength+p.uvs.byteLength;
        const needed=base+(p.gpu?.levels.has(level)?0:extraIndex);
        if(!force&&needed>0&&this.uploaded&&this.uploaded+needed>this.options.uploadBytes){this.pending=true;return null;}
        p.last=this.frame;
        if(!p.gpu){const r={vertex:null,uv:null,levels:new Map(),bytes:0};p.gpu=r;this.live.add(p);try{r.vertex=this.resources.buffer('Chunk vertices',p.vertices.byteLength,GPUBufferUsage.VERTEX,p.vertices);r.uv=this.resources.buffer('Chunk UV',p.uvs.byteLength,GPUBufferUsage.VERTEX,p.uvs);r.bytes=base;this.bytes+=base;}catch(e){this.release(p);throw e;}}
        const g=p.gpu;
        if(!g.levels.has(level)){const buffer=indices?this.resources.buffer('Chunk indices LOD '+level,indices.byteLength,GPUBufferUsage.INDEX,indices):null;g.levels.set(level,{buffer,count:indices?.length??p.count});g.bytes+=extraIndex;this.bytes+=extraIndex;}
        this.uploaded+=needed;return {vertex:g.vertex,uv:g.uv,index:g.levels.get(level).buffer,count:g.levels.get(level).count};
    }
    dispose(){for(const p of [...this.live])this.release(p);}
}
