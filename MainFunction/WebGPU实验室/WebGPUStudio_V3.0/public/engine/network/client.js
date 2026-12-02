const root='/api/platform/';
export class ResourceClient {
 constructor(base=root){this.base=new URL(base,globalThis.location?.href??'http://localhost/');}
 url(path){return new URL(path,this.base).href;}
 async request(path,{method='GET',data,body,signal}={}){const options={method,signal,credentials:'same-origin'};if(data!==undefined){options.headers={'Content-Type':'application/json'};options.body=JSON.stringify(data);}else if(body!==undefined)options.body=body;const r=await fetch(this.url(path),options);if(!r.ok){let message;try{message=(await r.json()).error;}catch{}throw Object.assign(Error(message||`HTTP ${r.status}`),{status:r.status});}return r.json();}
 login(token){return this.request('session',{method:'POST',data:{token}});}
 status(){return this.request('session');}
 upload(blob,signal){return this.request('blobs',{method:'POST',body:blob,signal});}
 blobURL(hash){if(!/^[a-f0-9]{64}$/.test(hash))throw Error('Invalid resource hash');return this.url('blobs/'+hash);}
 async downloadURL(url,{signal,onProgress=()=>{},maxBytes=1024**3}={}){const u=new URL(url,globalThis.location?.href??this.base);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error('Only HTTP(S) URLs');const r=await fetch(u,{signal,credentials:'same-origin'});if(!r.ok)throw Error('Download failed: '+r.status);const raw=r.headers.get('content-length'),total=raw===null?null:Number(raw);if(total!==null&&(!Number.isSafeInteger(total)||total<=0||total>maxBytes)){await r.body?.cancel();throw Error('Invalid or excessive file size');}const reader=r.body.getReader(),chunks=[];let loaded=0;try{while(true){const {done,value}=await reader.read();if(done)break;loaded+=value.byteLength;if(loaded>maxBytes)throw Error('File too large');chunks.push(value);onProgress(loaded,total);}if(!loaded||total!==null&&!r.headers.get('content-encoding')&&loaded!==total)throw Error('Incomplete download');return new Blob(chunks,{type:r.headers.get('content-type')||'application/octet-stream'});}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}}
 async download(hash,{signal,onProgress=()=>{},maxBytes=1024**3}={}){const r=await fetch(this.blobURL(hash),{signal,credentials:'same-origin'});if(!r.ok)throw Error('Download failed: '+r.status);const total=Number(r.headers.get('Content-Length'));if(!Number.isSafeInteger(total)||total<=0||total>maxBytes){await r.body?.cancel();throw Error('Invalid or excessive file size');}const reader=r.body.getReader(),chunks=[];let loaded=0;try{while(true){const {done,value}=await reader.read();if(done)break;loaded+=value.byteLength;if(loaded>total)throw Error('Length mismatch');chunks.push(value);onProgress(loaded,total);}if(loaded!==total)throw Error('Incomplete download');return new Blob(chunks);}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}}
 async uploadBundle(name,files,{signal,onProgress=()=>{}}={}){const result=[];for(const file of files){if(signal?.aborted)throw signal.reason;const b=await this.upload(file,signal);result.push({name:file.webkitRelativePath||file.name,hash:b.hash});onProgress(result.length,files.length);}return this.request('bundles',{method:'POST',data:{name,files:result},signal});}
 bundles(){return this.request('bundles');}
 async downloadBundle(bundle,{signal,onProgress=()=>{}}={}){const files=[];let n=0;const total=bundle.files.reduce((a,b)=>a+b.size,0);if(total>1024**3)throw Error('Ordinary bundle exceeds 1 GiB; use WGOC paging');for(const f of bundle.files){const b=await this.download(f.hash,{signal,onProgress:(loaded)=>onProgress(n+loaded,total)});const name=f.name.split('/').at(-1),file=new File([b],name);Object.defineProperty(file,'webkitRelativePath',{value:f.name});files.push(file);n+=b.size;}return files;}
 rooms(){return this.request('rooms');}
 createRoom(name){return this.request('rooms',{method:'POST',data:{name}});}
 room(id){return this.request('rooms/'+encodeURIComponent(id));}
 presence(id,client,name){return this.request('rooms/'+encodeURIComponent(id)+'/presence',{method:'POST',data:{client,name}});}
 commit(id,data){return this.request('rooms/'+encodeURIComponent(id)+'/commit',{method:'POST',data});}
 events(id,callback,onError){const es=new EventSource(this.url('rooms/'+encodeURIComponent(id)+'/events'));es.addEventListener('revision',e=>callback(JSON.parse(e.data).head));es.onerror=onError;return ()=>es.close();}
 apps(){return this.request('apps');}
 publish(data){return this.request('apps',{method:'POST',data});}
 app(id){return this.request('apps/'+encodeURIComponent(id));}
}
