import {ComputeJob} from './dispatch.js';import {cg} from '../fem/sparse.js';
export const pcgWGSL=`struct Params{n:u32,mode:u32,a:f32,b:f32};
@group(0) @binding(0) var<storage,read_write> rows:array<u32>;
@group(0) @binding(1) var<storage,read_write> cols:array<u32>;
@group(0) @binding(2) var<storage,read_write> vals:array<f32>;
@group(0) @binding(3) var<storage,read_write> diag:array<f32>;
@group(0) @binding(4) var<storage,read_write> v:array<vec4<f32>>;
@group(0) @binding(5) var<storage,read_write> partial:array<vec2<f32>>;
@group(0) @binding(6) var<uniform> u:Params;
@group(0) @binding(7) var<storage,read_write> ap:array<f32>;
var<workgroup> work:array<vec2<f32>,128>;
@compute @workgroup_size(128) fn spmv(@builtin(global_invocation_id) id:vec3<u32>){let i=id.x;if(i>=u.n){return;}var s=0.0;for(var j=rows[i];j<rows[i+1u];j++){s+=vals[j]*v[cols[j]].z;}ap[i]=s;}
@compute @workgroup_size(128) fn reduce(@builtin(global_invocation_id) id:vec3<u32>,@builtin(local_invocation_index) l:u32,@builtin(workgroup_id) group:vec3<u32>){let i=id.x;var s=vec2<f32>(0);if(i<u.n){let q=v[i];if(u.mode==0u){s.x=q.z*ap[i];}else{s=vec2<f32>(q.y*q.y,q.y*q.y/diag[i]);}}work[l]=s;workgroupBarrier();for(var k=64u;k>0u;k=k/2u){if(l<k){work[l]+=work[l+k];}workgroupBarrier();}if(l==0u){partial[group.x]=work[0];}}
@compute @workgroup_size(128) fn update(@builtin(global_invocation_id) id:vec3<u32>){let i=id.x;if(i<u.n){let q=v[i];v[i]=vec4<f32>(q.x+u.a*q.z,q.y-u.a*ap[i],q.z,0.0);}}
@compute @workgroup_size(128) fn direction(@builtin(global_invocation_id) id:vec3<u32>){let i=id.x;if(i<u.n){v[i].z=v[i].y/diag[i]+u.b*v[i].z;}}`;
// Validate SPD assumptions via positive diagonals and curvature; final residual recomputed in FP64.
export async function solveGPU(A,b,{tol=1e-5,max=1500}={}){const n=b.length;if(n!==A.n||!n||n>500000||!b.every(Number.isFinite)||A.diag.some(v=>!(v>0))||!(tol>0&&tol<1)||!Number.isInteger(max)||max<1||max>10000)throw Error('PCG参数无效');const norm=Math.sqrt(b.reduce((s,x)=>s+x*x,0));if(!norm)return {x:new Float64Array(n),iterations:0,residual:0,converged:true};const job=await ComputeJob.create();try{const init=new Float32Array(n*4);let rz=0;for(let i=0;i<n;i++){init[4*i+1]=b[i];init[4*i+2]=b[i]/A.diag[i];rz+=b[i]**2/A.diag[i];}const v=job.buffer(init),p=job.buffer(Math.ceil(n/128)*8),u=job.buffer(16,true);await job.setup(pcgWGSL,[job.buffer(A.offset),job.buffer(A.col),job.buffer(Float32Array.from(A.val)),job.buffer(Float32Array.from(A.diag)),v,p,u,job.buffer(n*4)],6,['spmv','reduce','update','direction']);const set=(mode,a=0,b=0)=>{const q=new ArrayBuffer(16);new Uint32Array(q).set([n,mode]);new Float32Array(q).set([a,b],2);job.d.queue.writeBuffer(u,0,q);},sum=async()=>{const z=await job.read(p);let a=0,b=0;for(let i=0;i<z.length;i+=2){a+=z[i];b+=z[i+1];}return [a,b];};let iterations=0;for(;iterations<max;){set(0);job.dispatch([['spmv',n],['reduce',n]]);const [den]=await sum();if(!(den>0&&Number.isFinite(den)))break;set(1,rz/den);job.dispatch([['update',n],['reduce',n]]);const [rr,next]=await sum();iterations++;if(!Number.isFinite(rr)||!Number.isFinite(next))throw Error('GPU PCG非有限残差');if(Math.sqrt(rr)/norm<tol||next<=0)break;set(1,0,next/rz);job.dispatch([['direction',n]]);rz=next;}const q=await job.read(v),x=Float64Array.from({length:n},(_,i)=>q[4*i]),Ax=A.mul(x),residual=Math.sqrt(b.reduce((s,t,i)=>s+(t-Ax[i])**2,0))/norm;return {x,iterations,residual,converged:residual<tol};}finally{job.destroy();}}
export function solveCPU(A,b,opts){return cg(A,b,opts);}
