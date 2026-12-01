import {kernelCAD} from './cad-kernel.js';
import {tessellated} from './cad-step.js';
export async function load(file,ctx){const full=await kernelCAD(file,ctx);if(full)return full;const m=tessellated(await file.text(),true);if(!m.length)throw Error('IFC 仅支持 IFC4 IFCTRIANGULATEDFACESET 显式网格；实体扫掠/BRep需要IFC几何内核');ctx.warn('IFC4 三角网格预览：局部坐标，未应用 IFCLOCALPLACEMENT、单位及构件关系。非完整BIM模型。');return m;}
