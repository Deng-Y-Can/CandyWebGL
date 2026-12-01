// Independent numerical/analytic teaching models in SI, or explicitly labeled normalized units.
export function reaction(a,b,k,dt){const d=Math.min(a,b,k*a*b*dt);return [a-d,b-d,d];}
export function heatStep(values,alpha,dx,dt){const c=alpha*dt/(dx*dx);if(c>0.5+1e-10||c<0)throw Error('显式热扩散不稳定：alpha*dt/dx² > 0.5');return values.map((x,i)=>i===0||i===values.length-1?x:x+c*(values[i-1]-2*x+values[i+1]));}
export function rcVoltage(v,source,R,C,dt){return source+(v-source)*Math.exp(-dt/(R*C));}
export function torricelli(h,a,A,g,dt){return Math.max(0,Math.sqrt(Math.max(0,h))-a/A*Math.sqrt(g/2)*dt)**2;}
export function phStrong(ca,cb,va,vb){const excess=(ca*va-cb*vb)/(va+vb),H=(excess+Math.sqrt(excess*excess+4e-14))/2;return excess<0?14+Math.log10((-excess+Math.sqrt(excess*excess+4e-14))/2):-Math.log10(H);}
