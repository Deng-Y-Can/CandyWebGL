import {parsePLYDetailed} from '../loaders/ply.js';
self.onmessage=e=>{try{const r=parsePLYDetailed(e.data),g=r.geometry;self.postMessage({...r,geometry:{vertices:g.vertices,indices:g.indices,topology:g.topology,uvs:g.uvs}},[g.vertices.buffer,g.uvs.buffer,...(g.indices?[g.indices.buffer]:[])]);}catch(err){self.postMessage({error:err.message});}};
