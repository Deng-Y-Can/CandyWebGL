import { meshGeometry,text } from './mesh-utils.js';
export function parseSTL(buffer){
    const d=new DataView(buffer),p=[],n=[];const count=buffer.byteLength>=84?d.getUint32(80,true):0;
    if(buffer.byteLength>=84 && count>0 && 84+count*50===buffer.byteLength){
        for(let i=0;i<count;i++){let o=84+i*50;const normal=[0,4,8].map(j=>d.getFloat32(o+j,true));for(let j=0;j<3;j++){for(let k=0;k<3;k++)p.push(d.getFloat32(o+12+j*12+k*4,true));n.push(...normal);}}
    }else{
        const s=text(buffer);if(!/^\s*solid\b/i.test(s))throw Error('STL 二进制长度无效');
        const facets=s.matchAll(/facet\s+normal\s+(\S+)\s+(\S+)\s+(\S+)([\s\S]*?)endfacet/gi);
        for(const f of facets){const v=[...f[4].matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/gi)];if(v.length!==3)throw Error('STL 面必须有三个顶点');for(const a of v){p.push(...a.slice(1,4).map(Number));n.push(...f.slice(1,4).map(Number));}}
    }
    if(!p.length||!n.every(Number.isFinite))throw Error('STL 无有效三角面');
    // STL normals are frequently zero or stale; derive normals from geometry when needed.
    return meshGeometry(p,null,n.every((v,i)=>i%3!==0||Math.hypot(...n.slice(i,i+3))>1e-8)?n:null);
}
