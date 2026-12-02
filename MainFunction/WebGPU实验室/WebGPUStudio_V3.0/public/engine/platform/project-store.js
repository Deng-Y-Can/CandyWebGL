// Optional local browser project storage. Data is scoped to the origin, not the server.
export class ProjectStore {
    constructor(name='WebGPUStudioProjects'){this.name=name;}
    async open(){return new Promise((resolve,reject)=>{if(!globalThis.indexedDB){reject(Error('IndexedDB unavailable'));return;}const q=indexedDB.open(this.name,1);q.onupgradeneeded=()=>q.result.createObjectStore('projects',{keyPath:'name'});q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error('Project database blocked'));});}
    async action(mode,fn){const db=await this.open();try{return await new Promise((resolve,reject)=>{const t=db.transaction('projects',mode);let result;try{const req=fn(t.objectStore('projects'));req.onsuccess=()=>result=req.result;req.onerror=()=>reject(req.error);}catch(e){t.abort();reject(e);}t.oncomplete=()=>resolve(result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error??Error('Project transaction aborted'));});}finally{db.close();}}
    async put(name,blob){if(!name?.trim()||!(blob instanceof Blob))throw Error('Invalid project');return this.action('readwrite',s=>s.put({name:name.trim(),blob,updated:Date.now()}));}
    async get(name){return (await this.action('readonly',s=>s.get(name)))?.blob??null;}
    async remove(name){return this.action('readwrite',s=>s.delete(name));}
    async names(){return this.action('readonly',s=>s.getAllKeys());}
}
