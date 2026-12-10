import * as THREE from 'three';
import {std,lights,range,toggle,color,select} from '../core/helpers.js';
import {fmt,lineSegments} from '../core/geometry-tools.js';
export function create(rt){
 lights(rt);rt.grid.position.y=0;rt.grid.visible=true;rt.axes.visible=true;rt.fitSphere(5.5,[0,1,0],[1,.75,1.35]);
 const parent=new THREE.Group();rt.add(parent);const mat=std(0x36d9a0),cube=new THREE.Mesh(new THREE.BoxGeometry(1.6,1.6,1.6),mat);parent.add(cube);cube.position.y=.8;
 const child=new THREE.Mesh(new THREE.BoxGeometry(.65,.65,.65),std(0xffcc66));child.position.set(2,.8,0);parent.add(child);
 const localAxes=new THREE.AxesHelper(1.8);parent.add(localAxes);const childAxes=new THREE.AxesHelper(.85);child.add(childAxes);
 const worldMarker=new THREE.Mesh(new THREE.SphereGeometry(.09,12,8),new THREE.MeshBasicMaterial({color:0xff8ab3}));rt.add(worldMarker);
 const trail=lineSegments([0,0,0,0,0,0],0xff8ab3);trail.frustumCulled=false;rt.add(trail);
 let spin=.35,angle=0,base=0,mode='hierarchy';const world=new THREE.Vector3(),back=new THREE.Vector3(),forward=new THREE.Vector3();
 function refresh(){parent.rotation.y=base+angle;parent.updateMatrixWorld(true);child.getWorldPosition(world);worldMarker.position.copy(world);forward.copy(child.position);parent.localToWorld(forward);back.copy(world);parent.worldToLocal(back);const p=trail.geometry.attributes.position;p.setXYZ(0,0,0,0);p.setXYZ(1,world.x,world.y,world.z);p.needsUpdate=true;}
 select(rt,'学习模式','hierarchy',[['hierarchy','父子层级'],['single','单个立方体']],v=>{mode=v;child.visible=worldMarker.visible=trail.visible=v==='hierarchy';refresh();});
 for(const [axis,label] of [['x','X'],['y','Y'],['z','Z']])range(rt,`父对象位移 ${label}`,0,-2,2,.1,v=>{parent.position[axis]=v;refresh();});
 range(rt,'父对象 Y 旋转°',0,-180,180,1,v=>{base=THREE.MathUtils.degToRad(v);refresh();});range(rt,'父对象统一缩放',1,.4,1.6,.05,v=>{parent.scale.setScalar(v);refresh();});range(rt,'子对象局部 X',2,-3,3,.1,v=>{child.position.x=v;refresh();});range(rt,'旋转速度',spin,0,2,.05,v=>spin=v);toggle(rt,'局部坐标轴',true,v=>{localAxes.visible=childAxes.visible=v;});toggle(rt,'线框模式',false,v=>mat.wireframe=v);color(rt,'父物体颜色','#36d9a0',v=>mat.color.set(v));
 rt.readout('世界坐标与局部坐标',()=>mode==='single'?`父对象位置 ${fmt(parent.position)}`:`子对象局部 ${fmt(child.position)}\n子对象世界 ${fmt(world)}\nlocalToWorld ${fmt(forward)}\nworldToLocal 还原 ${fmt(back)}\n粉色线：世界原点 → 子对象`);
 refresh();return {update:dt=>{angle=(angle+dt*spin)%(2*Math.PI);refresh();}};
}
