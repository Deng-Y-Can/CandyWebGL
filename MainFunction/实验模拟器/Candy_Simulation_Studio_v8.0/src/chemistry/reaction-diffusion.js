// Closed reversible A+B ⇌ C reaction diffusion, reflective boundaries, positivity-CFL.
export class ReactionDiffusion{
 constructor({nx=40,ny=40,dx=.12,D=[.06,.04,.025],kf=1.2,kr=.15}={}){Object.assign(this,{nx,ny,dx,D,kf,kr});this.c=Array.from({length:3},()=>new Float64Array(nx*ny));for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=i+j*nx;this.c[0][k]=i<nx/2?1:.05;this.c[1][k]=j<ny/2?.05:1;}this.initial=this.totals();}
 totals(){const [a,b,c]=this.c.map(v=>v.reduce((s,x)=>s+x,0)*this.dx**2);return [a+c,b+c];}
 step(dt){const {nx,ny,dx,D,kf,kr}=this;let remaining=dt;while(remaining>1e-12){const h=Math.min(remaining,.23*dx*dx/Math.max(...D,1e-9),.025),next=this.c.map((a,k)=>{const b=new Float64Array(a.length),r=h*D[k]/dx**2;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=i+j*nx;b[x]=a[x]+r*(a[j*nx+Math.max(i-1,0)]+a[j*nx+Math.min(i+1,nx-1)]+a[Math.max(j-1,0)*nx+i]+a[Math.min(j+1,ny-1)*nx+i]-4*a[x]);}return b;});for(let i=0;i<next[0].length;i++){const [a,b,c]=next.map(x=>x[i]),r=Math.max(-c,Math.min(a,b,(kf*a*b-kr*c)*h));next[0][i]-=r;next[1][i]-=r;next[2][i]+=r;}this.c=next;remaining-=h;}}
}
