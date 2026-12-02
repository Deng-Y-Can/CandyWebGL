import { Geometry } from '../geometry/geometry.js';
import { V3 } from '../math/math.js';
export function meshGeometry(positions, indices = null, normals = null, colors = null, uvs = null, topology = 'triangle-list') {
    const count = positions.length / 3;
    if (!Number.isInteger(count) || !count || count > 10000000) throw Error('无效或过大的顶点数量');
    if (indices && indices.some(i => !Number.isInteger(i) || i < 0 || i >= count)) throw Error('顶点索引越界');
    if (normals && normals.length !== count*3 || colors && colors.length !== count*3 || uvs && uvs.length !== count*2) throw Error('顶点属性数量不匹配');
    if (!normals && topology === 'triangle-list') {
        normals = new Float32Array(count*3);
        for (let i=0;i<(indices?.length ?? count);i+=3) {
            const a=indices?indices[i]:i,b=indices?indices[i+1]:i+1,c=indices?indices[i+2]:i+2;
            const p=k=>[positions[k*3],positions[k*3+1],positions[k*3+2]];
            const n=V3.cross(V3.sub(p(b),p(a)),V3.sub(p(c),p(a)));
            for(const k of [a,b,c]) for(let j=0;j<3;j++) normals[k*3+j]+=n[j];
        }
    }
    const out=new Float32Array(count*9);
    for(let i=0;i<count;i++) {
        for(let j=0;j<3;j++) {out[i*9+j]=positions[i*3+j];out[i*9+6+j]=colors?colors[i*3+j]:1;}
        let n=normals?V3.norm(Array.from(normals.slice(i*3,i*3+3))):[0,1,0];
        if(V3.len(n)<1e-8)n=[0,1,0];out.set(n,i*9+3);
    }
    return new Geometry(out,indices,topology,uvs);
}
export const text = b => new TextDecoder().decode(b);
export const ext = name => name.split('.').pop().toLowerCase();
export const linearToSrgb = x => x<=.0031308 ? 12.92*x : 1.055*Math.pow(x,1/2.4)-.055;
export function fan(poly, out) { for(let i=1;i+1<poly.length;i++)out.push(poly[0],poly[i],poly[i+1]); }
