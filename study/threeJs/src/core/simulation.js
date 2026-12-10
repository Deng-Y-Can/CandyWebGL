// Deterministic numerical teaching utilities. No browser or renderer required.
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function fixedStepper(step=1/120,max=36){let rest=0;return {advance(dt,fn){rest+=Math.max(0,Math.min(dt,step*max));let n=0;while(rest+1e-10>=step&&n<max){fn(step);rest-=step;n++;}return n;},reset(){rest=0;}};}
export function random(seed=1){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
function hash(x,y,seed){let v=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(seed,1442695041);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967295;}
export function noise(x,y,seed=1){let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const a=hash(i,j,seed),b=hash(i+1,j,seed),c=hash(i,j+1,seed),d=hash(i+1,j+1,seed);return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;}
export function fbm(x,z,seed=1,octaves=5){let a=.5,sum=0,norm=0;for(let i=0;i<octaves;i++){sum+=a*noise(x,z,seed+i*19);norm+=a;a*=.5;x*=2;z*=2;}return sum/norm;}
export function terrainHeight(x,z,{mode='mountain',seed=1,height=5,frequency=1,octaves=5}={}){const u=x*frequency*.22,v=z*frequency*.22,n=fbm(u,v,seed,octaves);if(mode==='island'){let r=Math.hypot(x,z)/9;return height*(n*1.05-.16-.8*r*r);}if(mode==='desert'){const warp=fbm(u*.8,v*.8,seed,3);return height*(.28*Math.sin(u*3+warp*5+v*.55)+.12*Math.sin(u*6+v*1.2)+.13*n+.18);}if(mode==='canyon')return height*(Math.pow(Math.abs(Math.sin(u*.65+fbm(u*.35,v*.4,seed,3)*2)),.65)*.8+n*.35-.22);return height*(Math.pow(1-Math.abs(2*n-1),2.6)*.9+n*.22-.25);}
// Verlet integration + distance constraints: structural, shear and bending springs.
export class Cloth {
 constructor(cols=19,rows=15,width=5,height=4,pin='corners'){this.cols=cols;this.rows=rows;this.p=new Float64Array(cols*rows*3);this.prev=new Float64Array(this.p.length);this.pins=new Map();this.links=[];this.time=0;for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const i=y*cols+x;this.p.set([width*(x/(cols-1)-.5),5-height*y/(rows-1),0],i*3);if(y===0&&(pin==='edge'||(pin==='corners'&&(x===0||x===cols-1))))this.pins.set(i,this.p.slice(i*3,i*3+3));for(const [dx,dy,k] of [[1,0,1],[0,1,1],[1,1,.8],[-1,1,.8],[2,0,.35],[0,2,.35]]){const xx=x+dx,yy=y+dy;if(xx>=0&&xx<cols&&yy<rows)this.links.push([i,yy*cols+xx,Math.hypot(dx*width/(cols-1),dy*height/(rows-1)),k]);}}this.prev.set(this.p);}
 step(dt,{gravity=9.8,wind=3,stiffness=.9,damping=.015,iterations=6}={}){this.time+=dt;const p=this.p,q=this.prev;for(let i=0;i<p.length;i+=3){if(this.pins.has(i/3))continue;for(let j=0;j<3;j++){const k=i+j,v=p[k],a=j===1?-gravity:j===2?wind*(.65+.35*Math.sin(this.time*2+p[i]*1.6+p[i+1])):0;p[k]+= (v-q[k])*(1-damping)+a*dt*dt;q[k]=v;}}
 for(let iter=0;iter<iterations;iter++){for(const [a,b,rest,k] of this.links){const i=a*3,j=b*3,x=p[j]-p[i],y=p[j+1]-p[i+1],z=p[j+2]-p[i+2],len=Math.hypot(x,y,z),wa=this.pins.has(a)?0:1,wb=this.pins.has(b)?0:1;if(len<1e-9||wa+wb===0)continue;const f=(len-rest)/len*stiffness*k/(wa+wb);for(let d=0;d<3;d++){const delta=[x,y,z][d]*f;p[i+d]+=wa*delta;p[j+d]-=wb*delta;}}for(let i=0;i<p.length;i+=3)if(!this.pins.has(i/3)){p[i+1]=Math.max(.08,p[i+1]);}for(const [i,v] of this.pins)p.set(v,i*3);}}
 maxStretch(){let m=1;for(const [a,b,r] of this.links)m=Math.max(m,Math.hypot(this.p[a*3]-this.p[b*3],this.p[a*3+1]-this.p[b*3+1],this.p[a*3+2]-this.p[b*3+2])/r);return m;}
}
// Damped 2D wave equation. Fixed boundary, CFL limit c*dt/dx <= 1/sqrt(2).
export class WaveGrid {
 constructor(n=65,size=14){this.n=n;this.size=size;this.dx=size/(n-1);this.h=new Float64Array(n*n);this.prev=new Float64Array(n*n);this.next=new Float64Array(n*n);}
 disturb(x,z,amount=.8,radius=.45){const n=this.n;for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){const d=((i*this.dx-this.size/2-x)**2+(j*this.dx-this.size/2-z)**2)/(radius*radius);const a=amount*Math.exp(-d*2);this.h[j*n+i]+=a;this.prev[j*n+i]+=a;}}
 step(dt,speed=3,damping=.6){const n=this.n,k=Math.min(.49,(speed*dt/this.dx)**2),d=clamp(damping*dt,0,.2),h=this.h,p=this.prev,q=this.next;for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){const t=j*n+i;q[t]=(2-d)*h[t]-(1-d)*p[t]+k*(h[t-1]+h[t+1]+h[t-n]+h[t+n]-4*h[t]);}this.prev=h;this.h=q;this.next=p;}
 peak(){let peak=0;for(const h of this.h)peak=Math.max(peak,Math.abs(h));return peak;}
}
export function analyticWave(x,z,t,a=.3,f=1){return a*(Math.sin(x*f+t*1.5)+.5*Math.sin(z*f*1.4-t*1.1)+.3*Math.sin((x+z)*f*.65+t*.8));}
// Linearized shallow-water equations on a staggered grid: eta at cells,
// u/v at faces. Closed, no-through-flow edges; drag damps horizontal velocity.
export class ShallowWater {
 constructor(n=65,size=14,depth=1){this.n=n;this.size=size;this.dx=size/(n-1);this.depth=depth;this.h=new Float64Array(n*n);this.u=new Float64Array(n*(n+1));this.v=new Float64Array(n*(n+1));}
 disturb(x,z,amount=.3,radius=.65){const n=this.n;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const d=((i*this.dx-this.size/2-x)**2+(j*this.dx-this.size/2-z)**2)/(radius*radius);this.h[j*n+i]+=amount*Math.exp(-d*2);}}
 step(dt,speed=3,damping=.6){const n=this.n,dx=this.dx,g=speed*speed/this.depth,a=Math.min(dt,.65*dx/Math.max(.01,speed))/dx,drag=Math.exp(-damping*dt),h=this.h,u=this.u,v=this.v;for(let j=0;j<n;j++)for(let i=1;i<n;i++){const k=j*(n+1)+i;u[k]=(u[k]-g*a*(h[j*n+i]-h[j*n+i-1]))*drag;}for(let j=1;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i;v[k]=(v[k]-g*a*(h[j*n+i]-h[(j-1)*n+i]))*drag;}for(let j=0;j<n;j++)for(let i=0;i<n;i++)h[j*n+i]-=this.depth*a*(u[j*(n+1)+i+1]-u[j*(n+1)+i]+v[(j+1)*n+i]-v[j*n+i]);}
 peak(){let peak=0;for(const h of this.h)peak=Math.max(peak,Math.abs(h));return peak;}
 volume(){return this.h.reduce((a,b)=>a+b,0)*this.dx*this.dx;}
 velocity(i,j){return [(this.u[j*(this.n+1)+i]+this.u[j*(this.n+1)+i+1])*.5,(this.v[j*this.n+i]+this.v[(j+1)*this.n+i])*.5];}
}
