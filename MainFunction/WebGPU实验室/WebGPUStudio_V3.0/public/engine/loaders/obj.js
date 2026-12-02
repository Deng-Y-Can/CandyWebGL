import { meshGeometry, fan } from './mesh-utils.js';
export function parseOBJ(source){
    const p=[],n=[],uv=[],groups=new Map(),libraries=[];let name='Mesh',mat='';
    const get=()=>{const k=JSON.stringify([name,mat]);if(!groups.has(k))groups.set(k,{name,material:mat,positions:[],normals:[],uvs:[],indices:[],map:new Map(),hasN:true,hasUV:false});return groups.get(k);};
    function index(s,a){let i=Number(s);i=i<0?a.length+i:i-1;if(!Number.isInteger(i)||i<0||i>=a.length)throw Error('OBJ 索引越界');return i;}
    for(let line of source.replace(/\\\r?\n/g,' ').split(/\r?\n/)){
        const [cmd,...args]=line.replace(/#.*$/,'').trim().split(/\s+/);
        if(cmd==='v')p.push(args.slice(0,3).map(Number));else if(cmd==='vn')n.push(args.slice(0,3).map(Number));else if(cmd==='vt')uv.push([Number(args[0]),1-Number(args[1]??0)]);
        else if(cmd==='o'||cmd==='g')name=args.join(' ')||'Mesh';else if(cmd==='usemtl')mat=args.join(' ');else if(cmd==='mtllib')libraries.push(args.join(' '));
        else if(cmd==='f'){
            const g=get(),poly=[];for(const a of args){const [pi,ti,ni]=a.split('/');const ii=index(pi,p),jj=ti?index(ti,uv):-1,kk=ni?index(ni,n):-1,key=`${ii}/${jj}/${kk}`;if(!g.map.has(key)){g.map.set(key,g.positions.length/3);g.positions.push(...p[ii]);g.uvs.push(...(uv[jj]||[0,0]));g.normals.push(...(n[kk]||[0,0,0]));g.hasN&&=kk>=0;g.hasUV||=jj>=0;}poly.push(g.map.get(key));}if(poly.length<3)throw Error('OBJ 面顶点不足');fan(poly,g.indices);
        }
    }
    const meshes=[...groups.values()].map(g=>({name:g.name,material:g.material,geometry:meshGeometry(g.positions,g.indices,g.hasN?g.normals:null,null,g.hasUV?g.uvs:null)}));
    if(!meshes.length&&p.length)meshes.push({name,material:mat,geometry:meshGeometry(p.flat(),null,null,null,null,'point-list')});
    if(!meshes.length)throw Error('OBJ 无有效顶点');return {meshes,libraries};
}
export function parseMTL(source){const out=new Map();let m;for(const line of source.split(/\r?\n/)){const [cmd,...args]=line.replace(/#.*$/,'').trim().split(/\s+/);if(cmd==='newmtl'){m={color:[1,1,1,1],opacity:1};out.set(args.join(' '),m);}else if(m){if(cmd==='Kd')m.color=[...args.slice(0,3).map(Number),1];if(cmd==='d'||cmd==='Tr'){m.opacity=cmd==='d'?Number(args[0]):1-Number(args[0]);m.opacity=Math.max(0,Math.min(1,m.opacity));}if(cmd==='map_Kd'&&!args[0]?.startsWith('-'))m.map=args.join(' ');if(cmd==='Pr')m.roughness=Number(args[0]);if(cmd==='Pm')m.metallic=Number(args[0]);}}return out;}
