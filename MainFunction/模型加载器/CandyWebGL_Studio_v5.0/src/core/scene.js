import {bounds,mergeBounds,add} from './math.js';
let serial=0;
export class SceneStore extends EventTarget{
 constructor(){super();this.models=[];this.selected=null;}
 add(name,meshes,meta={}){const model={id:++serial,name,meshes,visible:true,offset:[0,0,0],opacity:1,meta,bounds:mergeBounds(meshes.map(m=>m.bounds||bounds(m.positions)))};this.models.push(model);this.selected=model.id;this.changed();return model;}
 get active(){return this.models.find(m=>m.id===this.selected);}
 select(id){this.selected=id;this.changed();}
 worldBounds(model){return {min:add(model.bounds.min,model.offset),max:add(model.bounds.max,model.offset)};}
 get bounds(){return mergeBounds(this.models.filter(m=>m.visible).map(m=>this.worldBounds(m)));}
 remove(id){const i=this.models.findIndex(m=>m.id===id);if(i<0)return;const [m]=this.models.splice(i,1);m.stream?.dispose();for(const mesh of m.meshes)mesh.dispose();if(this.selected===id)this.selected=this.models.at(-1)?.id??null;this.changed();}
 clear(){for(const m of this.models){m.stream?.dispose();for(const mesh of m.meshes)mesh.dispose();}this.models=[];this.selected=null;this.changed();}
 replace(models,selected){for(const m of this.models){m.stream?.dispose();for(const x of m.meshes)x.dispose();}this.models=models.map(m=>({...m,bounds:m.bounds||mergeBounds(m.meshes.map(x=>x.bounds))}));serial=Math.max(serial,...models.map(m=>m.id),0);this.selected=this.models.some(m=>m.id===selected)?selected:this.models.at(-1)?.id??null;this.changed();}
 changed(){this.dispatchEvent(new Event('change'));}
}
