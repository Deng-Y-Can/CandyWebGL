import {M4,V3} from '../math/math.js';
export const isTransparent=m=>m.material.mode==='blend'||(m.material.mode!=='mask'&&(m.material.opacity<.999||m.color[3]<.999));
export function buildRenderQueue(meshes,camera,selection=null){
    const view=camera.view, depth=m=>{const b=m.geometry.bounds;return M4.point(view,M4.point(m.worldMatrix,V3.scale(V3.add(b.min,b.max),.5)))[2];};
    const opaque=[],transparent=[],overlay=[];
    for(const m of meshes){if(m===selection)overlay.push(m);else if(isTransparent(m))transparent.push({m,z:depth(m)});else opaque.push(m);}
    // Preserve opaque insertion order to keep existing instancing groups and helper behavior.
    transparent.sort((a,b)=>a.z-b.z);return {opaque,transparent:transparent.map(v=>v.m),overlay,ordered:[...opaque,...transparent.map(v=>v.m),...overlay]};
}
