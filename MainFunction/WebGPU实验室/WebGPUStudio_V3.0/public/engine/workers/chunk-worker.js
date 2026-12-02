import {buildChunks} from '../performance/spatial.js';
self.onmessage=e=>{const {id,geometry,maxBytes}=e.data;try{const parts=buildChunks(geometry,maxBytes),transfer=[];for(const p of parts){transfer.push(p.vertices.buffer,p.uvs.buffer);if(p.indices)transfer.push(p.indices.buffer);}self.postMessage({id,parts},[...new Set(transfer)]);}catch(e){self.postMessage({id,error:e.message});}};
