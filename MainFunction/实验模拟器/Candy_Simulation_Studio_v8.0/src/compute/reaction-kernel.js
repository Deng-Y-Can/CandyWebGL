// Dimensionless Gray-Scott reaction diffusion, periodic boundary, two float fields per cell.
export function reactionInitial(nx,ny){const a=new Float32Array(nx*ny*2);for(let i=0;i<nx*ny;i++){const x=i%nx/nx-.5,y=Math.floor(i/nx)/ny-.5,z=Math.abs(x)<.1&&Math.abs(y)<.1;a[2*i]=z?.5:1;a[2*i+1]=z?.25:0;}return a;}
export function reactionCPU(a,nx,ny,r,feed,kill){const b=new Float32Array(a.length);for(let i=0;i<nx*ny;i++){const x=i%nx,y=Math.floor(i/nx),ids=[(x+nx-1)%nx+y*nx,(x+1)%nx+y*nx,x+((y+ny-1)%ny)*nx,x+((y+1)%ny)*nx],u=a[i*2],v=a[i*2+1],s=u*v*v,du=ids.reduce((sum,j)=>sum+a[j*2],-4*u),dv=ids.reduce((sum,j)=>sum+a[j*2+1],-4*v);b[i*2]=Math.max(0,u+r*(du-s+feed*(1-u)));b[i*2+1]=Math.max(0,v+r*(.5*dv+s-(feed+kill)*v));}return b;}
export const reactionWGSL=`struct Params { n:u32,nx:u32,ny:u32,pad:u32,dt:f32,r:f32,a:f32,b:f32 };
@group(0) @binding(0) var<storage,read> inputData:array<vec2f>;
@group(0) @binding(1) var<storage,read_write> outputData:array<vec2f>;
@group(0) @binding(2) var<uniform> par:Params;
@compute @workgroup_size(128) fn main(@builtin(global_invocation_id) id:vec3u){let i=id.x;if(i>=par.n){return;}let x=i%par.nx;let y=i/par.nx;let c=inputData[i];let l=inputData[(x+par.nx-1u)%par.nx+y*par.nx];let r=inputData[(x+1u)%par.nx+y*par.nx];let b=inputData[x+((y+par.ny-1u)%par.ny)*par.nx];let t=inputData[x+((y+1u)%par.ny)*par.nx];let lap=l+r+b+t-4.*c;let s=c.x*c.y*c.y;outputData[i]=max(vec2f(0.),c+par.r*vec2f(lap.x-s+par.a*(1.-c.x),.5*lap.y+s-(par.a+par.b)*c.y));}`;
