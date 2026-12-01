// Mass action elementary reactions, stoichiometric vectors, positivity by bounded extents.
export class ReactionNetwork{
 constructor(concentrations,reactions){this.c=Float64Array.from(concentrations);if(!this.c.length||this.c.some(v=>!Number.isFinite(v)||v<0))throw Error('invalid concentrations');this.reactions=reactions.map(r=>{if(!Number.isFinite(r.k)||r.k<0||r.reactants.length!==this.c.length||r.products.length!==this.c.length||[...r.reactants,...r.products].some(v=>!Number.isInteger(v)||v<0))throw Error('invalid reaction');return r;});}
 rates(){return this.reactions.map(r=>r.reactants.reduce((s,n,i)=>s*this.c[i]**n,r.k));}
 step(dt){let t=dt;while(t>1e-12){const rates=this.rates(),loss=this.c.map((_,i)=>this.reactions.reduce((s,r,j)=>s+r.reactants[i]*rates[j],0));let h=t;for(let i=0;i<this.c.length;i++)if(loss[i]>0)h=Math.min(h,.08*this.c[i]/loss[i]);if(!(h>0))throw Error('反应步长退化');const delta=this.c.map((_,i)=>this.reactions.reduce((s,r,j)=>s+(r.products[i]-r.reactants[i])*rates[j]*h,0));for(let i=0;i<this.c.length;i++)this.c[i]=Math.max(0,this.c[i]+delta[i]);t-=h;}}
}
// A+B ⇌ C: solve equilibrium extent at fixed volume, K=C/(A B).
export function equilibrium(A,B,C,K){if(![A,B,C,K].every(Number.isFinite)||Math.min(A,B,C)<0||K<=0)throw Error('invalid equilibrium data');let lo=-C,hi=Math.min(A,B);for(let i=0;i<80;i++){const x=(lo+hi)/2;if(C+x-K*(A-x)*(B-x)>0)hi=x;else lo=x;}const x=(lo+hi)/2;return [A-x,B-x,C+x];}
