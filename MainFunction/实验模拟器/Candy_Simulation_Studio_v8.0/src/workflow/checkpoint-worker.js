import {checkpointTask} from './checkpoint.js';self.onmessage=e=>{try{self.postMessage({result:checkpointTask(e.data)});}catch(e){self.postMessage({error:e.message});}};
