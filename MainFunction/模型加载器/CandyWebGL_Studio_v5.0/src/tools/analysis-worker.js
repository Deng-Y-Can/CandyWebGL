import {analyzeModel,sectionModel} from './geometry-analysis.js';
self.onmessage=({data})=>{try{const r=data.kind==='stats'?analyzeModel(data.model):sectionModel(data.model,data.options.axis,data.options.plane,{tolerance:data.options.tolerance});self.postMessage({result:r},r.segments?[r.segments.buffer,r.points.buffer]:[]);}catch(e){self.postMessage({error:e.message});}};
