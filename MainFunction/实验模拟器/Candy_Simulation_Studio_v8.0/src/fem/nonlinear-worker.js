import {solveNonlinearTask} from './nonlinear-task.js';
self.onmessage=({data})=>{try{self.postMessage({result:solveNonlinearTask(data)});}catch(e){self.postMessage({error:e.message});}};
