import {runJob} from './jobs.js';self.onmessage=e=>{try{self.postMessage({result:runJob(e.data)});}catch(err){self.postMessage({error:err.message});}};
