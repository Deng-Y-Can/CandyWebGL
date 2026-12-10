export class CommandHistory{
 constructor(limit=80){this.limit=limit;this.undoStack=[];this.redoStack=[];}
 execute(command){command.redo();this.record(command);}
 record(command){this.undoStack.push(command);if(this.undoStack.length>this.limit)this.undoStack.shift();this.redoStack=[];}
 undo(){const c=this.undoStack.pop();if(!c)return false;c.undo();this.redoStack.push(c);return true;}
 redo(){const c=this.redoStack.pop();if(!c)return false;c.redo();this.undoStack.push(c);return true;}
 clear(){this.undoStack=[];this.redoStack=[];}
 get canUndo(){return this.undoStack.length>0;}get canRedo(){return this.redoStack.length>0;}
}
export function transformState(o){return {position:o.position.toArray(),quaternion:o.quaternion.toArray(),scale:o.scale.toArray()};}
export function applyTransform(o,state){o.position.fromArray(state.position);o.quaternion.fromArray(state.quaternion);o.scale.fromArray(state.scale);o.updateMatrixWorld(true);}
export function sameTransform(a,b){return ['position','quaternion','scale'].every(k=>a[k].every((v,i)=>Math.abs(v-b[k][i])<1e-8));}
