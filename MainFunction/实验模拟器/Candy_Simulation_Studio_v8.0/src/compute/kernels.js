import {sphInitial,sphCPU,sphDensityWGSL,sphForceWGSL} from './sph-kernel.js';import {reactionInitial,reactionCPU,reactionWGSL} from './reaction-kernel.js';
// CPU reference kernels use Float32 storage, matching WGSL storage buffer layout.
import {rng} from '../core/math.js';
export function particleInitial(n,seed=42){if(!Number.isInteger(n)||n<1||n>131072)throw Error('粒子数量无效');const r=rng(seed),a=new Float32Array(n*8);for(let i=0;i<n;i++){a.set([(r()-.5)*5,.5+r()*4,(r()-.5)*5,1,(r()-.5)*3,r()*2,(r()-.5)*3,0],i*8);}return a;}
export function heatInitial(nx,ny){if(![nx,ny].every(n=>Number.isInteger(n)&&n>=2&&n<=512))throw Error('热网格无效');return Float32Array.from({length:nx*ny},(_,i)=>20+80*Math.exp(-((i%nx/nx-.5)**2+(Math.floor(i/nx)/ny-.5)**2)*70));}
export function particleCPU(a,dt){const b=new Float32Array(a.length);for(let i=0;i<a.length;i+=8){let p=[a[i],a[i+1],a[i+2]],v=[a[i+4],a[i+5]-9.81*dt,a[i+6]];for(let k=0;k<3;k++){const lo=k===1?.04:-3,hi=k===1?6:3;p[k]+=v[k]*dt;if(p[k]<lo){p[k]=lo;v[k]=Math.abs(v[k])*.8;}if(p[k]>hi){p[k]=hi;v[k]=-Math.abs(v[k])*.8;}}b.set([...p,1,...v,0],i);}return b;}
export function heatCPU(a,nx,ny,r){const b=new Float32Array(a.length);for(let i=0;i<a.length;i++){const x=i%nx,y=Math.floor(i/nx),v=a[i];b[i]=v+r*(a[x?i-1:i]+a[x<nx-1?i+1:i]+a[y?i-nx:i]+a[y<ny-1?i+nx:i]-4*v);}return b;}
export const particleWGSL=`struct Particle { p: vec4f, v: vec4f };
struct Params { n:u32, nx:u32, ny:u32, pad:u32, dt:f32, r:f32, a:f32, b:f32 };
@group(0) @binding(0) var<storage,read> inputData:array<Particle>;
@group(0) @binding(1) var<storage,read_write> outputData:array<Particle>;
@group(0) @binding(2) var<uniform> par:Params;
@compute @workgroup_size(128) fn main(@builtin(global_invocation_id) id:vec3u) {let i=id.x;if(i>=par.n){return;}var p=inputData[i].p.xyz;var v=inputData[i].v.xyz;v.y-=9.81*par.dt;p+=v*par.dt;let lo=vec3f(-3.,.04,-3.);let hi=vec3f(3.,6.,3.);for(var k:u32=0u;k<3u;k++){if(p[k]<lo[k]){p[k]=lo[k];v[k]=abs(v[k])*.8;}if(p[k]>hi[k]){p[k]=hi[k];v[k]=-abs(v[k])*.8;}}outputData[i]=Particle(vec4f(p,1.),vec4f(v,0.));}`;
export const heatWGSL=`struct Params { n:u32, nx:u32, ny:u32, pad:u32, dt:f32, r:f32, a:f32, b:f32 };
@group(0) @binding(0) var<storage,read> inputData:array<f32>;
@group(0) @binding(1) var<storage,read_write> outputData:array<f32>;
@group(0) @binding(2) var<uniform> par:Params;
@compute @workgroup_size(128) fn main(@builtin(global_invocation_id) id:vec3u){let i=id.x;if(i>=par.n){return;}let x=i%par.nx;let y=i/par.nx;let v=inputData[i];var l=v;var r=v;var b=v;var t=v;if(x>0u){l=inputData[i-1u];}if(x+1u<par.nx){r=inputData[i+1u];}if(y>0u){b=inputData[i-par.nx];}if(y+1u<par.ny){t=inputData[i+par.nx];}outputData[i]=v+par.r*(l+r+b+t-4.*v);}`;
export function kernelConfig(kind,{n=16384,nx=128,ny=128,dt=1/120,r=.2,feed=.0367,kill=.0649}={}){if(!(dt>0&&dt<=.05&&r>=0&&r<=.25))throw Error('步长或扩散系数超限');if(kind==='sph'){const initial=sphInitial(n),dt=.0025;return {kind,n,nx:0,ny:0,dt,r,initial,wgsls:[sphDensityWGSL,sphForceWGSL],cpu:a=>sphCPU(a,dt)};}if(kind==='reaction'){if(!(r>0))throw Error('Gray-Scott步长必须大于0');heatInitial(nx,ny);if(![feed,kill].every(x=>Number.isFinite(x)&&x>=0&&x<=.1))throw Error('Gray-Scott参数超限');return {kind,n:nx*ny,nx,ny,dt:r,r,a:feed,b:kill,initial:reactionInitial(nx,ny),wgsl:reactionWGSL,cpu:a=>reactionCPU(a,nx,ny,r,feed,kill)};}if(kind==='particles'){const initial=particleInitial(n);return {kind,n,nx:0,ny:0,dt,r,initial,wgsl:particleWGSL,cpu:a=>particleCPU(a,dt)};}if(kind!=='heat')throw Error('未知计算核');const initial=heatInitial(nx,ny);return {kind,n:nx*ny,nx,ny,dt,r,initial,wgsl:heatWGSL,cpu:a=>heatCPU(a,nx,ny,r)};}
