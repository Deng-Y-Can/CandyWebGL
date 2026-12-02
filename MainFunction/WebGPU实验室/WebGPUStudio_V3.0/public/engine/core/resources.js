// Central ownership of renderer-created buffers/textures; released on deletion or device loss.
export class ResourceManager {
    constructor(device) {
        this.device = device;
        this.resources = new Map();
        this.bytes = 0;
        this.closed=false;this.peakBytes=0;
    }
    track(resource, bytes = 0) {
        if(this.closed){resource.destroy();throw Error("Resource manager disposed");}
        if(this.resources.has(resource))return resource;
        this.resources.set(resource, bytes);
        this.bytes += bytes;this.peakBytes=Math.max(this.peakBytes,this.bytes);
        return resource;
    }
    buffer(label, size, usage, data = null) {
        const n = Math.max(4, Math.ceil(size / 4) * 4);
        if (n > this.device.limits.maxBufferSize)
            throw Error(`Buffer ${label} exceeds maxBufferSize`);
        const b = this.track(this.device.createBuffer({ label, size: n, usage, mappedAtCreation: !!data }), n);
        if (data) {
            try{new Uint8Array(b.getMappedRange()).set(new Uint8Array(data.buffer, data.byteOffset, data.byteLength));b.unmap();}catch(e){this.release(b);throw e;}
        }
        return b;
    }
    texture(label, width, height, format, usage, bytesPerPixel = 4, mipLevelCount=1) {
        let pixels=0;for(let i=0;i<mipLevelCount;i++)pixels+=Math.max(1,Math.floor(width/2**i))*Math.max(1,Math.floor(height/2**i));
        return this.track(this.device.createTexture({ label, size: [width, height, 1], format, usage, mipLevelCount }), pixels * bytesPerPixel);
    }
    release(r) {
        if (!r || !this.resources.has(r))
            return;
        this.bytes -= this.resources.get(r);
        this.resources.delete(r);
        r.destroy();
    }
    dispose() {
        this.closed=true;
        for (const r of [...this.resources.keys()])
            this.release(r);
    }
}
export class PipelineManager {
    constructor(device) {
        this.device = device;
        this.cache = new Map();
    }
    get(key, descriptor) {
        if (!this.cache.has(key))
            {const promise=this.device.createRenderPipelineAsync(descriptor);this.cache.set(key,promise);promise.catch(()=>{if(this.cache.get(key)===promise)this.cache.delete(key);});}
        return this.cache.get(key);
    }
    clear() {
        this.cache.clear();
    }
}
