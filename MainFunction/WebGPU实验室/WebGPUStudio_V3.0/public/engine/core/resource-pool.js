// Readback pool: only return buffers after mapAsync has completed and they are unmapped.
export class ReadbackPool {
    constructor(resources,{budget=4*1024*1024}={}){this.resources=resources;this.budget=budget;this.idle=[];this.active=new Map();this.idleBytes=0;this.hits=0;this.misses=0;this.closed=false;}
    acquire(size,usage){if(this.closed)throw Error('Pool disposed');size=Math.ceil(size/4)*4;const i=this.idle.findIndex(x=>x.size===size&&x.usage===usage);let item;if(i>=0){[item]=this.idle.splice(i,1);this.idleBytes-=size;this.hits++;}else{item={buffer:this.resources.buffer('Pooled readback',size,usage),size,usage};this.misses++;}this.active.set(item.buffer,item);return item.buffer;}
    release(buffer,reusable=true){const item=this.active.get(buffer);if(!item)return;this.active.delete(buffer);if(!reusable||this.closed||item.size>this.budget){this.resources.release(buffer);return;}this.idle.push(item);this.idleBytes+=item.size;while(this.idleBytes>this.budget){const x=this.idle.shift();this.idleBytes-=x.size;this.resources.release(x.buffer);}}
    dispose(){this.closed=true;for(const x of this.idle)this.resources.release(x.buffer);for(const b of this.active.keys())this.resources.release(b);this.idle=[];this.active.clear();this.idleBytes=0;}
}
// Only render targets returned after their command buffers have been submitted.
// GPU queue ordering makes later use safe; no mapped buffers are involved.
export class RenderTargetPool {
    constructor(resources,{budget=32*1024**2}={}){this.resources=resources;this.budget=budget;this.idle=[];this.active=new Map();this.idleBytes=0;this.hits=0;this.closed=false;}
    acquire(label,w,h,format,usage){if(this.closed)throw Error('Pool disposed');const key=[w,h,format,usage].join(':'),bpp=format==='rgba16float'?8:4,size=w*h*bpp;const i=this.idle.findIndex(x=>x.key===key);let item;if(i>=0){[item]=this.idle.splice(i,1);this.idleBytes-=item.size;this.hits++;}else item={texture:this.resources.texture(label,w,h,format,usage,bpp),key,size};this.active.set(item.texture,item);return item.texture;}
    release(texture){const item=this.active.get(texture);if(!item)return;this.active.delete(texture);if(item.size>this.budget||this.closed){this.resources.release(texture);return;}this.idle.push(item);this.idleBytes+=item.size;while(this.idleBytes>this.budget){const t=this.idle.shift();this.idleBytes-=t.size;this.resources.release(t.texture);}}
    dispose(){this.closed=true;for(const t of this.idle)this.resources.release(t.texture);for(const t of this.active.keys())this.resources.release(t);this.idle=[];this.active.clear();this.idleBytes=0;}
}
