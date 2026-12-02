import {Mesh,Object3D,Geometries} from '../engine/index.js';
// Example of a trusted plugin registered by the application, not arbitrary remote code.
export const instanceGridPlugin={id:'instance-grid',name:'实例化压力测试',version:'1.0.0',install(api){
    api.command('create', (count=1000)=>{count=Math.min(10000,Math.max(1,Math.floor(Number(count)||1000)));const group=new Object3D('实例网格 '+count),geo=Geometries.cube(.7),side=Math.ceil(Math.sqrt(count));for(let i=0;i<count;i++){const m=new Mesh('Cube '+(i+1),geo,[.32,.65,.87,1]);m.position=[(i%side-side/2)*1.05,.35,(Math.floor(i/side)-side/2)*1.05];m.material.castShadow=false;group.add(m);}api.engine.scene.add(group);api.engine.select(null);api.engine.changed();api.engine.fit();return group;});
    return ()=>{}; // created scene data intentionally survives disabling the command.
}};
