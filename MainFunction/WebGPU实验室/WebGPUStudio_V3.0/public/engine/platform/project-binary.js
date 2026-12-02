import {saveProject,loadProject} from '../editor/project.js';
const MAGIC='WGSTUDIO',enc=new TextEncoder(),dec=new TextDecoder();
const littleEndian=new Uint8Array(new Uint32Array([1]).buffer)[0]===1;
const limitMetadata=32*1024*1024;
// Binary format: 8-byte magic, u32 version, u32 JSON byte length (little endian),
// UTF-8 JSON metadata padded to 4 bytes, then raw geometry and image segments.
// Segment offsets are relative to the payload. All geometry arrays are 4-byte aligned.
export async function saveProjectBinary(scene,camera,settings=null){
    if(!littleEndian)throw Error('Binary save requires a little-endian host');
    const doc=await saveProject(scene,camera,{binary:true,settings}),parts=[];let offset=0;
    function segment(value,type){const pad=(4-offset%4)%4;if(pad){parts.push(new Uint8Array(pad));offset+=pad;}const size=value instanceof Blob?value.size:value.byteLength;const info={offset,length:size,type};parts.push(value);offset+=size;return info;}
    for(const g of doc.geometries){g.vertices=segment(g.vertices,'f32');g.indices=g.indices?segment(g.indices,'u32'):null;g.uvs=segment(g.uvs,'f32');}
    for(const t of doc.images){t.data=segment(t.blob,'blob');delete t.blob;}
    const meta=enc.encode(JSON.stringify(doc));if(meta.length>limitMetadata)throw Error('Project metadata too large');
    const header=new Uint8Array(16);header.set(enc.encode(MAGIC));const view=new DataView(header.buffer);view.setUint32(8,1,true);view.setUint32(12,meta.length,true);
    return new Blob([header,meta,new Uint8Array((4-meta.length%4)%4),...parts],{type:'application/octet-stream'});
}
export async function loadProjectFile(blob){
    if(!(blob instanceof Blob))throw Error('Expected a File or Blob');
    const header=await blob.slice(0,16).arrayBuffer();if(dec.decode(header.slice(0,8))!==MAGIC)return loadProject(JSON.parse(await blob.text()));
    if(!littleEndian||header.byteLength!==16)throw Error('Invalid binary project header');const view=new DataView(header),version=view.getUint32(8,true),n=view.getUint32(12,true);
    const start=16+Math.ceil(n/4)*4;if(version!==1||n>limitMetadata||start>blob.size)throw Error('Invalid binary project metadata');
    const doc=JSON.parse(await blob.slice(16,16+n).text());if(doc.format!=='WebGPUStudio'||doc.version!==1||!Array.isArray(doc.geometries)||!Array.isArray(doc.images)||!Array.isArray(doc.nodes))throw Error('Invalid project schema');
    const ranges=[];function validate(s,type){if(!s||s.type!==type||!Number.isSafeInteger(s.offset)||!Number.isSafeInteger(s.length)||s.offset<0||s.length<0||s.offset%4||s.offset>blob.size-start||s.length>blob.size-start-s.offset||(type!=='blob'&&s.length%4))throw Error('Invalid project segment');ranges.push([s.offset,s.offset+s.length]);return s;}
    for(const g of doc.geometries){validate(g.vertices,'f32');if(g.indices)validate(g.indices,'u32');validate(g.uvs,'f32');}for(const t of doc.images)validate(t.data,'blob');ranges.sort((a,b)=>a[0]-b[0]);for(let i=1;i<ranges.length;i++)if(ranges[i][0]<ranges[i-1][1])throw Error('Overlapping project segments');
    async function array(s){const b=await blob.slice(start+s.offset,start+s.offset+s.length).arrayBuffer();return s.type==='u32'?new Uint32Array(b):new Float32Array(b);}
    for(const g of doc.geometries){g.vertices=await array(g.vertices);g.indices=g.indices?await array(g.indices):null;g.uvs=await array(g.uvs);}
    for(const t of doc.images){t.blob=blob.slice(start+t.data.offset,start+t.data.offset+t.data.length,t.type);delete t.data;}
    return loadProject(doc);
}
