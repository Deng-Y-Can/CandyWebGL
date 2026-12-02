// Only split when a single GPU buffer exceeds device limits; preserve one scene object and ID.
export function* geometryParts(g,maxBytes){
    if(g.vertices.byteLength<=maxBytes&&g.uvs.byteLength<=maxBytes&&(!g.indices||g.indices.byteLength<=maxBytes)){yield g;return;}
    const stride={'triangle-list':3,'line-list':2,'point-list':1}[g.topology],maxV=Math.min(1000000,Math.floor(maxBytes/36)),maxI=Math.min(3000000,Math.floor(maxBytes/4));
    if(maxV<stride||maxI<stride)throw Error('GPU buffer limit too small for a primitive');
    if(!g.indices){const chunk=Math.floor(maxV/stride)*stride;for(let start=0;start<g.count;start+=chunk){const end=Math.min(g.count,start+chunk);yield {vertices:g.vertices.subarray(start*9,end*9),uvs:g.uvs.subarray(start*2,end*2),indices:null,count:end-start};}return;}
    const map=new Int32Array(g.count).fill(-1),used=new Uint32Array(maxV),v=new Float32Array(maxV*9),uv=new Float32Array(maxV*2),ix=new Uint32Array(maxI);let n=0,k=0;
    const part=()=>({vertices:v.subarray(0,n*9),uvs:uv.subarray(0,n*2),indices:ix.subarray(0,k),count:n});
    for(let start=0;start<g.indices.length;start+=stride){let need=0;for(let j=0;j<stride;j++)if(map[g.indices[start+j]]<0)need++;
        if(k&&(n+need>maxV||k+stride>maxI)){yield part();for(let j=0;j<n;j++)map[used[j]]=-1;n=0;k=0;}
        for(let j=0;j<stride;j++){const id=g.indices[start+j];if(map[id]<0){map[id]=n;used[n]=id;v.set(g.vertices.subarray(id*9,id*9+9),n*9);uv.set(g.uvs.subarray(id*2,id*2+2),n*2);n++;}ix[k++]=map[id];}
    }
    if(k)yield part();
}
