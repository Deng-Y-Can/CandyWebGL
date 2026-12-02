import {M4} from '../math/math.js';
// GPU writes compacted instance matrices and indexed indirect arguments. No visibility readback.
export function packInstances(group){const a=new Float32Array(group.length*32);for(let i=0;i<group.length;i++){a.set(group[i].worldMatrix,i*32);a.set(M4.transpose(M4.inverse(group[i].worldMatrix)||M4.identity()),i*32+16);}return a;}
export function indirectArguments(counts){const a=new Uint32Array(15);counts.forEach((n,i)=>{a[i*5]=n;});return a;}
export const CULL_WGSL=`
struct Instance { model:mat4x4f, normal:mat4x4f };
struct Args { indexCount:u32, instanceCount:atomic<u32>, firstIndex:u32, baseVertex:i32, firstInstance:u32 };
struct Params { vp:mat4x4f, lo:vec4f, hi:vec4f, viewport:vec4f, flags:vec4u };
@group(0) @binding(0) var<storage,read> src:array<Instance>;
@group(0) @binding(1) var<storage,read_write> dst:array<Instance>;
@group(0) @binding(2) var<storage,read_write> args:array<Args>;
@group(0) @binding(3) var<uniform> p:Params;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3u){
 let i=id.x; if(i>=p.flags.x){return;} let inst=src[i];let m=p.vp*inst.model;
 var outside=63u;var mn=vec2f(1e20);var mx=vec2f(-1e20);var behind=false;
 for(var k=0u;k<8u;k++){let v=m*vec4f(select(p.lo.x,p.hi.x,(k&1u)!=0u),select(p.lo.y,p.hi.y,(k&2u)!=0u),select(p.lo.z,p.hi.z,(k&4u)!=0u),1.0);
 var bits=0u;if(v.x < -v.w){bits|=1u;}if(v.x>v.w){bits|=2u;}if(v.y< -v.w){bits|=4u;}if(v.y>v.w){bits|=8u;}if(v.z<0.0){bits|=16u;}if(v.z>v.w){bits|=32u;}outside &= bits;
 if(v.w<=0.000001){behind=true;}else{mn=min(mn,v.xy/v.w);mx=max(mx,v.xy/v.w);}}
 if(p.flags.y!=0u && outside!=0u){return;}var level=0u;
 if(p.flags.z!=0u && !behind){let sz=(mx-mn)*p.viewport.xy*0.5;let pixels=max(sz.x,sz.y);if(pixels<70.0){level=2u;}else if(pixels<200.0){level=1u;}}
 let slot=atomicAdd(&args[level].instanceCount,1u);dst[level*p.flags.x+slot]=inst;
}`;
export class GPUDriven {
 constructor(resources){this.r=resources;this.d=resources.device;this.slots=[];this.cursor=0;}
 async initialize(){const m=this.d.createShaderModule({label:'GPU frustum and LOD',code:CULL_WGSL});const info=await m.getCompilationInfo();if(info.messages.some(x=>x.type==='error'))throw Error(info.messages.map(x=>x.message).join('\n'));this.pipeline=await this.d.createComputePipelineAsync({layout:'auto',compute:{module:m,entryPoint:'main'}});}
 begin(){this.cursor=0;}
 prepare(encoder,group,parts,camera,width,height,options){const n=group.length,bytes=n*128;if(!this.pipeline||!n||parts.length!==3||parts.some(p=>!p?.index)||bytes*3>Math.min(this.d.limits.maxBufferSize,this.d.limits.maxStorageBufferBindingSize)||Math.ceil(n/64)>this.d.limits.maxComputeWorkgroupsPerDimension)return null;
 let s=this.slots[this.cursor++];if(!s||s.capacity<bytes){if(s)this.release(s);s={capacity:bytes};this.slots[this.cursor-1]=s;try{s.input=this.r.buffer('GPU driven input',bytes,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST);s.output=this.r.buffer('GPU driven compacted',bytes*3,GPUBufferUsage.STORAGE|GPUBufferUsage.VERTEX);s.args=this.r.buffer('GPU driven indirect',60,GPUBufferUsage.STORAGE|GPUBufferUsage.INDIRECT|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC);s.params=this.r.buffer('GPU driven params',128,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST);}catch(e){this.release(s);this.slots[this.cursor-1]=null;throw e;}}
 const data=new ArrayBuffer(128),f=new Float32Array(data),u=new Uint32Array(data);f.set(camera.vp,0);f.set(group[0].geometry.bounds.min,16);f.set(group[0].geometry.bounds.max,20);f.set([width,height,0,0],24);u.set([n,+options.culling,+options.lod,0],28);
 this.d.queue.writeBuffer(s.input,0,packInstances(group));this.d.queue.writeBuffer(s.args,0,indirectArguments(parts.map(p=>p.count)));this.d.queue.writeBuffer(s.params,0,data);
 const bind=this.d.createBindGroup({layout:this.pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:s.input,size:bytes}},{binding:1,resource:{buffer:s.output,size:bytes*3}},{binding:2,resource:{buffer:s.args}},{binding:3,resource:{buffer:s.params}}]});
 const p=encoder.beginComputePass({label:'GPU frustum + LOD'});p.setPipeline(this.pipeline);p.setBindGroup(0,bind);p.dispatchWorkgroups(Math.ceil(n/64));p.end();return {s,parts,n,bytes};}
 draw(pass,b){for(let l=0;l<3;l++){const p=b.parts[l];pass.setVertexBuffer(0,p.vertex);pass.setVertexBuffer(1,p.uv);pass.setVertexBuffer(2,b.s.output,l*b.bytes,b.bytes);pass.setIndexBuffer(p.index,'uint32');pass.drawIndexedIndirect(b.s.args,l*20);}return 3;}
 release(s){if(s)for(const k of ['input','output','args','params'])this.r.release(s[k]);}
 end(){for(const s of this.slots.splice(this.cursor))this.release(s);}
 dispose(){for(const s of this.slots)this.release(s);this.slots=[];}
}
// A single dispatch selects one LOD and one indirect command per resident geometry chunk.
export const CHUNK_CULL_WGSL=`
struct Job { mvp:mat4x4f, lo:vec4f, hi:vec4f, viewport:vec4f, flags:vec4u };
@group(0) @binding(0) var<storage,read> jobs:array<Job>;
@group(0) @binding(1) var<storage,read_write> args:array<u32>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3u){
 let i=id.x;if(i>=arrayLength(&jobs)){return;}let p=jobs[i];var outside=63u;var mn=vec2f(1e20);var mx=vec2f(-1e20);var behind=false;
 for(var k=0u;k<8u;k++){let v=p.mvp*vec4f(select(p.lo.x,p.hi.x,(k&1u)!=0u),select(p.lo.y,p.hi.y,(k&2u)!=0u),select(p.lo.z,p.hi.z,(k&4u)!=0u),1.0);
 var bits=0u;if(v.x < -v.w){bits|=1u;}if(v.x>v.w){bits|=2u;}if(v.y< -v.w){bits|=4u;}if(v.y>v.w){bits|=8u;}if(v.z<0.0){bits|=16u;}if(v.z>v.w){bits|=32u;}outside &= bits;
 if(v.w<=0.000001){behind=true;}else{mn=min(mn,v.xy/v.w);mx=max(mx,v.xy/v.w);}}
 if(p.flags.x!=0u&&outside!=0u){return;}var level=0u;if(p.flags.y!=0u&&!behind){let sz=(mx-mn)*p.viewport.xy*0.5;let px=max(sz.x,sz.y);if(px<70.0){level=2u;}else if(px<200.0){level=1u;}}args[i*15u+level*5u+1u]=1u;
}`;
export class GPUChunkCommands {
 constructor(resources){this.r=resources;this.d=resources.device;this.capacity=0;}
 async initialize(){const m=this.d.createShaderModule({label:'GPU chunk culling',code:CHUNK_CULL_WGSL}),info=await m.getCompilationInfo();if(info.messages.some(x=>x.type==='error'))throw Error(info.messages.map(x=>x.message).join('\n'));this.pipeline=await this.d.createComputePipelineAsync({layout:'auto',compute:{module:m,entryPoint:'main'}});}
 get maxJobs(){return Math.min(4096,Math.floor(Math.min(this.d.limits.maxBufferSize,this.d.limits.maxStorageBufferBindingSize)/128),this.d.limits.maxComputeWorkgroupsPerDimension*64);}
 encode(encoder,jobs){const n=jobs.length;if(!n)return;if(n>this.maxJobs)throw Error('Chunk command limit');if(n>this.capacity){this.disposeBuffers();this.input=this.r.buffer('GPU chunk jobs',n*128,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST);try{this.args=this.r.buffer('GPU chunk indirect',n*60,GPUBufferUsage.STORAGE|GPUBufferUsage.INDIRECT|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC);this.capacity=n;}catch(e){this.disposeBuffers();throw e;}}
 const data=new ArrayBuffer(n*128),f=new Float32Array(data),u=new Uint32Array(data),a=new Uint32Array(n*15);jobs.forEach((j,i)=>{const k=i*32;f.set(j.mvp,k);f.set(j.bounds.min,k+16);f.set(j.bounds.max,k+20);f.set([j.width,j.height,0,0],k+24);u.set([+j.culling,+j.lod,0,0],k+28);a.set(indirectArguments(j.parts.map(p=>p.count)),i*15);j.offset=i*60;});this.d.queue.writeBuffer(this.input,0,data);this.d.queue.writeBuffer(this.args,0,a);
 const bind=this.d.createBindGroup({layout:this.pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.input,size:n*128}},{binding:1,resource:{buffer:this.args,size:n*60}}]});const p=encoder.beginComputePass({label:'GPU chunks frustum + LOD'});p.setPipeline(this.pipeline);p.setBindGroup(0,bind);p.dispatchWorkgroups(Math.ceil(n/64));p.end();}
 draw(pass,jobs){for(const j of jobs)for(let l=0;l<3;l++){const p=j.parts[l];pass.setVertexBuffer(0,p.vertex);pass.setVertexBuffer(1,p.uv);if(p.index){pass.setIndexBuffer(p.index,'uint32');pass.drawIndexedIndirect(this.args,j.offset+l*20);}else pass.drawIndirect(this.args,j.offset+l*20);}return jobs.length*3;}
 disposeBuffers(){this.r.release(this.input);this.r.release(this.args);this.input=this.args=null;this.capacity=0;}
 dispose(){this.disposeBuffers();}
}
