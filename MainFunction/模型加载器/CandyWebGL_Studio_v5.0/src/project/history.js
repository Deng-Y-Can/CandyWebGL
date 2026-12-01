// Snapshots share immutable geometry buffers; limit retained CPU geometry to a byte budget.
export class History{
 constructor(limit=12,byteBudget=768*1024*1024){this.limit=limit;this.byteBudget=byteBudget;this.states=[];this.index=-1;}
 bytes(){const seen=new Set();let bytes=0;const walk=v=>{if(!v||typeof v!=='object'||seen.has(v))return;seen.add(v);if(ArrayBuffer.isView(v)){if(!seen.has(v.buffer)){seen.add(v.buffer);bytes+=v.buffer.byteLength;}return;}if(v instanceof Blob){bytes+=v.size;return;}for(const x of Object.values(v))walk(x);};for(const s of this.states)walk(s);return bytes;}
 push(s){this.states.splice(this.index+1);this.states.push(s);this.index=this.states.length-1;while(this.states.length>1&&(this.states.length>this.limit||this.bytes()>this.byteBudget)){this.states.shift();this.index--;}}
 get canUndo(){return this.index>0;}get canRedo(){return this.index+1<this.states.length;}
 async step(delta,restore){const next=this.index+delta;if(next<0||next>=this.states.length)return false;await restore(this.states[next]);this.index=next;return true;}
}
