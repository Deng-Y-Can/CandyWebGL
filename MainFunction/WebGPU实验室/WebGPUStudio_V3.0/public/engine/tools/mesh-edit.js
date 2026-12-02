import {Geometry} from '../geometry/geometry.js';
import {M4} from '../math/math.js';
const vertexIndex=(g,i)=>g.indices?g.indices[i]:i;
export function primitiveCount(g){return (g.indices?.length??g.count)/({'triangle-list':3,'line-list':2,'point-list':1}[g.topology]);}
function checked(i,n){if(!Number.isInteger(i)||i<0||i>=n)throw Error(`索引范围 0–${n-1}`);}
export function recalculateNormals(g){
    if(g.topology!=='triangle-list')throw Error('此操作仅支持三角网格');const v=new Float32Array(g.vertices),count=g.indices?.length??g.count;
    for(let i=0;i<v.length;i+=9)v[i+3]=v[i+4]=v[i+5]=0;
    for(let i=0;i<count;i+=3){const a=vertexIndex(g,i)*9,b=vertexIndex(g,i+1)*9,c=vertexIndex(g,i+2)*9;const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2],X=v[c]-v[a],Y=v[c+1]-v[a+1],Z=v[c+2]-v[a+2];const nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X;for(const k of [a,b,c]){v[k+3]+=nx;v[k+4]+=ny;v[k+5]+=nz;}}
    for(let i=0;i<v.length;i+=9){const l=Math.hypot(v[i+3],v[i+4],v[i+5]);if(l>1e-12){v[i+3]/=l;v[i+4]/=l;v[i+5]/=l;}else v[i+4]=1;}
    return new Geometry(v,g.indices,g.topology,g.uvs);
}
export function flipUV(g){const uv=new Float32Array(g.uvs);for(let i=1;i<uv.length;i+=2)uv[i]=1-uv[i];return new Geometry(g.vertices,g.indices,g.topology,uv);}
export function reverseFaces(g){if(g.topology!=='triangle-list')throw Error('仅支持三角网格');const v=new Float32Array(g.vertices),idx=g.indices?new Uint32Array(g.indices):Uint32Array.from({length:g.count},(_,i)=>i);for(let i=0;i<idx.length;i+=3){let x=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=x;}for(let i=0;i<v.length;i+=9)for(let j=3;j<6;j++)v[i+j]*=-1;return new Geometry(v,idx,g.topology,g.uvs);}
export function editVertex(g,index,position){checked(index,g.count);if(position.length!==3||!position.every(Number.isFinite))throw Error('坐标无效');const v=new Float32Array(g.vertices);v.set(position,index*9);const result=new Geometry(v,g.indices,g.topology,g.uvs);return g.topology==='triangle-list'?recalculateNormals(result):result;}
// Compact surviving primitives; preserve per-vertex attributes, UVs and shared indices.
export function filterPrimitives(g,keep){const stride={'triangle-list':3,'line-list':2,'point-list':1}[g.topology],count=primitiveCount(g),map=new Int32Array(g.count).fill(-1),outV=new Float32Array(g.vertices.length),outUV=new Float32Array(g.uvs.length),outI=new Uint32Array(count*stride);let n=0,k=0;
    for(let i=0;i<count;i++){if(!keep(i,stride))continue;for(let j=0;j<stride;j++){const id=vertexIndex(g,i*stride+j);if(map[id]===-1){map[id]=n;outV.set(g.vertices.subarray(id*9,id*9+9),n*9);outUV.set(g.uvs.subarray(id*2,id*2+2),n*2);n++;}outI[k++]=map[id];}}
    if(!k)throw Error('操作将删除全部图元，请直接删除对象或调整条件');return new Geometry(outV.subarray(0,n*9),outI.subarray(0,k),g.topology,outUV.subarray(0,n*2));
}
export function deletePrimitive(g,index){checked(index,primitiveCount(g));return filterPrimitives(g,i=>i!==index);}
export function trimByPlane(g,matrix,plane){const local=M4.vec4(M4.transpose(matrix),plane),keep=new Uint8Array(g.count);for(let i=0;i<g.count;i++){const k=i*9;keep[i]=+(local[0]*g.vertices[k]+local[1]*g.vertices[k+1]+local[2]*g.vertices[k+2]+local[3]>=0);}return filterPrimitives(g,(i,stride)=>{for(let j=0;j<stride;j++)if(keep[vertexIndex(g,i*stride+j)])return true;return false;});}
