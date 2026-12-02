import {buildBVH} from './bvh.js';
self.onmessage=e=>{try{const result=buildBVH(e.data);self.postMessage({result},[result.nodes,result.triangles.buffer,result.order.buffer]);}catch(err){self.postMessage({error:err.message});}};
