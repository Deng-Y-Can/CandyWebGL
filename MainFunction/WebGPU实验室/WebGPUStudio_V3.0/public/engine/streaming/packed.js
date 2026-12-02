// WGOC v1: binary leaf payloads, UTF-8 JSON index, 16-byte footer (magic + u32 length + u32 version).
const MAGIC='WGOC0001', MAX_INDEX=32*1024**2, MAX_TILE=16*1024**2;
const validBounds=b=>b&&Array.isArray(b.min)&&Array.isArray(b.max)&&b.min.length===3&&b.max.length===3&&b.min.every((x,i)=>Number.isFinite(x)&&Number.isFinite(b.max[i])&&x<=b.max[i]);
export class BlobRangeSource {
    constructor(blob){this.blob=blob;this.size=blob.size;}
    async read(offset,length,signal){if(signal?.aborted)throw signal.reason;if(offset<0||length<0||offset+length>this.size)throw Error('Range outside file');const data=await this.blob.slice(offset,offset+length).arrayBuffer();if(signal?.aborted)throw signal.reason;return data;}
}
export class HttpRangeSource {
    constructor(url){this.url=new URL(url,globalThis.location?.href);if(!['https:','http:'].includes(this.url.protocol))throw Error('Only HTTP(S) sources');this.size=0;}
    async initialize(signal){const r=await fetch(this.url,{method:'HEAD',signal});this.size=Number(r.headers.get('content-length'));if(!r.ok||!Number.isSafeInteger(this.size)||this.size<16)throw Error('HTTP source needs Content-Length');this.etag=r.headers.get('etag');return this;}
    async read(offset,length,signal){if(!Number.isSafeInteger(offset)||!Number.isSafeInteger(length)||offset<0||length<=0||offset+length>this.size)throw Error('Invalid range');const headers={Range:`bytes=${offset}-${offset+length-1}`};if(this.etag&&!this.etag.startsWith('W/'))headers['If-Range']=this.etag;const r=await fetch(this.url,{headers,signal});if(r.status!==206||r.headers.get('content-range')!==`bytes ${offset}-${offset+length-1}/${this.size}`){await r.body?.cancel();throw Error('Server must return exact HTTP 206 range; refusing full download');}if(this.etag&&r.headers.get('etag')!==this.etag){await r.body?.cancel();throw Error('Remote file changed');}const data=await r.arrayBuffer();if(data.byteLength!==length)throw Error('Truncated range');return data;}
}
export function footer(length){const a=new Uint8Array(16);a.set(new TextEncoder().encode(MAGIC));const d=new DataView(a.buffer);d.setUint32(8,length,true);d.setUint32(12,1,true);return a;}
export async function readPackedIndex(source,signal){
    if(source.size<16)throw Error('WGOC truncated');const f=await source.read(source.size-16,16,signal),d=new DataView(f),n=d.getUint32(8,true);if(new TextDecoder().decode(f.slice(0,8))!==MAGIC||d.getUint32(12,true)!==1||!n||n>MAX_INDEX||n>source.size-16)throw Error('Invalid WGOC footer');
    const end=source.size-16-n, index=JSON.parse(new TextDecoder().decode(await source.read(end,n,signal)));
    if(index.version!==1||!validBounds(index.bounds)||!Array.isArray(index.nodes)||!index.nodes.length||index.nodes.length>500000||!['point-list','triangle-list'].includes(index.topology))throw Error('Invalid WGOC index');
    const nodes=index.nodes,visited=new Set(),ranges=[];let total=0;
    const inside=(b,a)=>b.min.every((x,i)=>x>=a.min[i]&&b.max[i]<=a.max[i]);
    function visit(i,parent,depth){if(depth>32||!Number.isInteger(i)||i<0||i>=nodes.length||visited.has(i))throw Error('Invalid octree');visited.add(i);const v=nodes[i];if(!validBounds(v.bounds)||!inside(v.bounds,parent))throw Error('Invalid node bounds');if(v.children){if(!Array.isArray(v.children)||!v.children.length||v.children.length>8)throw Error('Invalid child list');v.children.forEach(j=>visit(j,v.bounds,depth+1));}else{const stride=index.topology==='point-list'?24:44;if(!Number.isSafeInteger(v.offset)||!Number.isSafeInteger(v.count)||v.offset<0||v.count<=0||(index.topology==='triangle-list'&&v.count%3)||v.length!==v.count*stride||v.length>MAX_TILE||v.offset+v.length>end)throw Error('Invalid tile');ranges.push([v.offset,v.offset+v.length]);total+=v.count;}}
    visit(0,index.bounds,0);if(visited.size!==nodes.length||total!==index.count)throw Error('Invalid octree counts');
    if(index.texture){const t=index.texture;if(!Number.isSafeInteger(t.offset)||!Number.isSafeInteger(t.length)||t.offset<0||t.length<=0||t.length>64*1024**2||t.offset+t.length>end||!['image/png','image/jpeg','image/webp'].includes(t.type))throw Error('Invalid texture segment');ranges.push([t.offset,t.offset+t.length]);}
    ranges.sort((a,b)=>a[0]-b[0]);for(let i=1;i<ranges.length;i++)if(ranges[i][0]<ranges[i-1][1])throw Error('Overlapping WGOC payload');return index;
}
