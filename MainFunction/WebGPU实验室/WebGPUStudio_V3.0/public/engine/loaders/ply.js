import { Geometry } from '../geometry/geometry.js';
const types={char:['getInt8',1],int8:['getInt8',1],uchar:['getUint8',1],uint8:['getUint8',1],short:['getInt16',2],int16:['getInt16',2],ushort:['getUint16',2],uint16:['getUint16',2],int:['getInt32',4],int32:['getInt32',4],uint:['getUint32',4],uint32:['getUint32',4],float:['getFloat32',4],float32:['getFloat32',4],double:['getFloat64',8],float64:['getFloat64',8]};
const LIMIT=20000000;
class Grow {
    constructor(Type,capacity=16){this.Type=Type;this.a=new Type(Math.max(1,capacity));this.n=0;}
    reserve(n){if(n<=this.a.length)return;const a=new this.Type(Math.max(n,Math.ceil(this.a.length*1.5)));a.set(this.a);this.a=a;}
    push(x){this.reserve(this.n+1);this.a[this.n++]=x;}
    done(){return this.a.subarray(0,this.n);}
}
export function parsePLYDetailed(buffer){
    const bytes=new Uint8Array(buffer);let offset=0,lines=[],ended=false;
    while(offset<Math.min(bytes.length,1048576)){let e=bytes.indexOf(10,offset);if(e<0||e>1048576)break;const line=new TextDecoder().decode(bytes.subarray(offset,e)).trim();offset=e+1;if(line==='end_header'){ended=true;break;}lines.push(line);}
    if(lines[0]!=='ply'||!ended)throw Error('PLY 文件头无效');
    const elements=[],textureFiles=[];let format,current;
    for(const line of lines){const a=line.split(/\s+/);const m=/^comment\s+TextureFile\s+(.+)$/i.exec(line);if(m)textureFiles.push(m[1].trim().replace(/^"|"$/g,''));
        if(a[0]==='format')format=a[1];
        if(a[0]==='element'){current={name:a[1],count:Number(a[2]),props:[]};if(!Number.isSafeInteger(current.count)||current.count<0||current.count>LIMIT)throw Error('PLY 元素数量超限');elements.push(current);}
        if(a[0]==='property'){if(!current)throw Error('PLY 属性位置错误');const list=a[1]==='list',p={name:a[list?4:2],type:a[list?3:1],count:list?a[2]:null};if(!types[p.type]||(p.count&&!types[p.count]))throw Error('不支持的 PLY 属性类型');current.props.push(p);}
    }
    if(!['ascii','binary_little_endian','binary_big_endian'].includes(format))throw Error('不支持的 PLY 编码');
    const vert=elements.find(e=>e.name==='vertex'),face=elements.find(e=>e.name==='face');if(!vert?.count)throw Error('PLY 缺少顶点');
    if(face?.count&&elements.indexOf(face)<elements.indexOf(vert))throw Error('暂不支持 face 在 vertex 之前的 PLY');
    const names=new Set(vert.props.map(p=>p.name));if(!['x','y','z'].every(x=>names.has(x)))throw Error('PLY 缺少 XYZ');
    const hasN=['nx','ny','nz'].every(x=>names.has(x)),hasC=['red','green','blue'].every(x=>names.has(x)),hasUV=(names.has('u')&&names.has('v'))||(names.has('s')&&names.has('t'))||(names.has('texture_u')&&names.has('texture_v'));
    const cornerUV=!!face?.props.some(p=>p.count&&['texcoord','texcoords','texture_coordinates'].includes(p.name));
    const n=vert.count,src=new Float32Array(n*9),srcUV=new Float32Array(n*2),normal=hasN?null:new Float32Array(n*3);
    const idx=new Grow(Uint32Array,Math.max(16,(face?.count||0)*3));
    // One chain per original vertex, keyed by exact Float32 UV. Only seams create new vertices.
    const heads=cornerUV?new Int32Array(n).fill(-1):null,links=new Grow(Int32Array,cornerUV?n:1),original=new Grow(Uint32Array,cornerUV?n:1),uvs=new Grow(Float32Array,cornerUV?n*2:1);
    function vertexFor(id,u,v){u=Math.fround(u);v=Math.fround(v);for(let j=heads[id];j!==-1;j=links.a[j])if(uvs.a[j*2]===u&&uvs.a[j*2+1]===v)return j;const j=original.n;if(j>=LIMIT)throw Error('PLY UV 展开顶点超限');original.push(id);uvs.push(u);uvs.push(v);links.push(heads[id]);heads[id]=j;return j;}
    let ptr=offset,token=0;const tokens=format==='ascii'?new TextDecoder().decode(bytes.subarray(offset)).trim().split(/\s+/):null,dv=new DataView(buffer),little=format==='binary_little_endian';
    function read(t){let x;if(tokens)x=Number(tokens[token++]);else{const [method,size]=types[t];if(ptr+size>bytes.length)throw Error('PLY 数据截断');x=dv[method](ptr,little);ptr+=size;}if(!Number.isFinite(x))throw Error('PLY 数据截断或非有限值');return x;}
    const row=Object.create(null),lists=Object.create(null),colorKeys=['red','green','blue'];const colorTypes=['red','green','blue'].map(k=>vert.props.find(p=>p.name===k)?.type);
    function accumulate(a,b,c){if(!normal)return;let i=a*9,j=b*9,k=c*9;const x=src[j]-src[i],y=src[j+1]-src[i+1],z=src[j+2]-src[i+2],X=src[k]-src[i],Y=src[k+1]-src[i+1],Z=src[k+2]-src[i+2];const nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X;normal[a*3]+=nx;normal[a*3+1]+=ny;normal[a*3+2]+=nz;normal[b*3]+=nx;normal[b*3+1]+=ny;normal[b*3+2]+=nz;normal[c*3]+=nx;normal[c*3+1]+=ny;normal[c*3+2]+=nz;}
    for(const el of elements){for(const p of el.props){delete row[p.name];delete lists[p.name];if(p.count)lists[p.name]=[];}
        for(let i=0;i<el.count;i++){
            for(const p of el.props){if(!p.count){row[p.name]=read(p.type);continue;}const count=read(p.count);if(!Number.isInteger(count)||count<0||count>1000000)throw Error('PLY 列表长度无效');const a=lists[p.name];a.length=count;for(let j=0;j<count;j++)a[j]=read(p.type);row[p.name]=a;}
            if(el.name==='vertex'){let k=i*9;src[k]=row.x;src[k+1]=row.y;src[k+2]=row.z;if(hasN){src[k+3]=row.nx;src[k+4]=row.ny;src[k+5]=row.nz;}for(let j=0;j<3;j++){let x=hasC?row[colorKeys[j]]:1,t=colorTypes[j];src[k+6+j]=Math.max(0,Math.min(1,x/(['uchar','uint8','char','int8'].includes(t)?255:['ushort','uint16'].includes(t)?65535:x>1?255:1)));}if(hasUV){srcUV[i*2]=row.u??row.s??row.texture_u;srcUV[i*2+1]=1-(row.v??row.t??row.texture_v);}}
            if(el.name==='face'){const a=row.vertex_indices??row.vertex_index;if(!a)continue;for(const v of a)if(!Number.isInteger(v)||v<0||v>=n)throw Error('PLY 顶点索引越界');if(a.length<3)continue;const tc=row.texcoord??row.texcoords??row.texture_coordinates;if(cornerUV&&tc?.length!==a.length*2)throw Error(`PLY face ${i}: texcoord 必须为每个角点提供一对 UV`);let first=cornerUV?vertexFor(a[0],tc[0],1-tc[1]):a[0],prev=cornerUV?vertexFor(a[1],tc[2],1-tc[3]):a[1];for(let j=2;j<a.length;j++){const next=cornerUV?vertexFor(a[j],tc[j*2],1-tc[j*2+1]):a[j];idx.push(first);idx.push(prev);idx.push(next);accumulate(a[0],a[j-1],a[j]);prev=next;}}
        }
        for(const p of el.props)delete row[p.name];
    }
    for(let i=0;i<n;i++){const k=i*9,base=hasN?src:normal,j=hasN?k+3:i*3;const x=base[j],y=base[j+1],z=base[j+2],l=Math.hypot(x,y,z);src[k+3]=l>1e-12?x/l:0;src[k+4]=l>1e-12?y/l:1;src[k+5]=l>1e-12?z/l:0;}
    let vertices=src,uv=srcUV;if(cornerUV&&idx.n){vertices=new Float32Array(original.n*9);for(let i=0;i<original.n;i++){const k=original.a[i]*9;for(let j=0;j<9;j++)vertices[i*9+j]=src[k+j];}uv=uvs.done();}
    const geometry=new Geometry(vertices,idx.n?idx.done():null,idx.n?'triangle-list':'point-list',uv,true);
    return {geometry,textureFiles,hasUV:hasUV||cornerUV,sourceVertexCount:n,faceCount:face?.count||0};
}
export function parsePLY(buffer){return parsePLYDetailed(buffer).geometry;}
