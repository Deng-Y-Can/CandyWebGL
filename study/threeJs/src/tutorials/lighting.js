import * as THREE from 'three';
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {RectAreaLightHelper} from 'three/addons/helpers/RectAreaLightHelper.js';
import {mesh,std,range,toggle,select} from '../core/helpers.js';
import {environmentLab} from '../core/appearance.js';
export function create(rt){
 RectAreaLightUniformsLib.init();
 const floor=mesh(rt,new THREE.PlaneGeometry(28,28),std(0x596173,{roughness:.8}),[0,-2.6,0]);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;
 const items=[mesh(rt,new THREE.BoxGeometry(2,2,2),std(0x49cfd1),[-4.5,-1.6,-2]),mesh(rt,new THREE.SphereGeometry(1.4,48,32),std(0xffdd75),[0,-1.2,-2]),mesh(rt,new THREE.TorusGeometry(1.1,.35,24,64),std(0xff727c),[4.5,-1.1,-2]),mesh(rt,new THREE.CylinderGeometry(.85,.85,2.5,32),std(0xa995ff),[0,-1.35,3])];items.forEach(o=>{o.castShadow=true;o.receiveShadow=true;});
 const ambient=new THREE.AmbientLight(0xb9dcff,.35),hemi=new THREE.HemisphereLight(0xa8d7ff,0x6a4532,.55);
 const directional=new THREE.DirectionalLight(0xffe5b3,2.2);directional.position.set(5,9,5);directional.castShadow=true;Object.assign(directional.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.5,far:35});directional.shadow.camera.updateProjectionMatrix();
 const point=new THREE.PointLight(0xff727c,75,30);point.position.set(4.5,3,-2);point.castShadow=true;
 const spot=new THREE.SpotLight(0xb49bff,170,35,Math.PI/6,.35,2);spot.position.set(0,8,2);spot.target.position.set(0,-2.6,3);spot.castShadow=true;
 const area=new THREE.RectAreaLight(0xffebdb,5,5,3);area.position.set(-4,5,4);area.lookAt(0,-1,0);
 const shadowLights=[directional,point,spot];for(const l of shadowLights){l.shadow.mapSize.set(1024,1024);l.shadow.normalBias=.025;l.shadow.bias=-.0001;}
 const marker=mesh(rt,new THREE.SphereGeometry(.18,16,12),new THREE.MeshBasicMaterial({color:0xff727c}));const dh=new THREE.DirectionalLightHelper(directional,1.4),sh=new THREE.SpotLightHelper(spot),hh=new THREE.HemisphereLightHelper(hemi,1.2),ah=new RectAreaLightHelper(area);hemi.position.set(0,4,-5);area.add(ah);
 rt.add(ambient,hemi,directional,directional.target,point,spot,spot.target,area,dh,sh,hh);const env=environmentLab(rt);env.enabled(false);
 let show=true,move=false,preset='combo',shadow=true;const entries=[['环境光',ambient,5,.05],['半球光',hemi,5,.05],['方向光',directional,8,.05],['点光源',point,250,1],['聚光灯',spot,500,1],['矩形面光源',area,20,.1]];
 const active={combo:[0,1,2,3,4],ambient:[0],hemisphere:[1],directional:[2],point:[3],spot:[4],area:[5],studio:[1,2,5],night:[3,4]};
 function sync(){rt.scene.updateMatrixWorld(true);marker.position.copy(point.position);marker.material.color.copy(point.color);marker.visible=show&&point.visible;dh.visible=show&&directional.visible;sh.visible=show&&spot.visible;hh.visible=show&&hemi.visible;ah.visible=show&&area.visible;dh.update();sh.update();hh.update();}
 function setPreset(v){preset=v;entries.forEach((e,i)=>e[1].visible=active[v].includes(i));sync();}
 select(rt,'光照预设',preset,[['combo','多光源组合'],['ambient','仅环境光'],['hemisphere','仅半球光'],['directional','仅方向光'],['point','仅点光源'],['spot','仅聚光灯'],['area','仅矩形面光源'],['studio','摄影棚组合'],['night','夜间组合']],setPreset);
 for(const [label,l,max,step] of entries){rt.param({type:'boolean',label:`启用${label}`,value:true,live:()=>l.visible,apply:v=>{l.visible=v;sync();}});range(rt,`${label}强度`,l.intensity,0,max,step,v=>l.intensity=v);rt.param({type:'color',label:`${label}颜色`,value:'#'+l.color.getHexString(),apply:v=>{l.color.set(v);sync();}});}
 range(rt,'点光源距离（0=无限）',30,0,60,1,v=>point.distance=v);range(rt,'点光源衰减',2,0,3,.1,v=>point.decay=v);range(rt,'聚光角度 °',30,5,85,1,v=>{spot.angle=v*Math.PI/180;sync();});range(rt,'聚光边缘柔度',.35,0,1,.05,v=>{spot.penumbra=v;sync();});range(rt,'面光源宽度',5,1,12,.25,v=>{area.width=v;sync();});range(rt,'面光源高度',3,1,10,.25,v=>{area.height=v;sync();});
 toggle(rt,'光源助手',true,v=>{show=v;sync();});toggle(rt,'光源运动',false,v=>move=v);
 toggle(rt,'阴影',true,v=>{shadow=v;rt.renderer.shadowMap.enabled=v;items.concat(floor).forEach(o=>o.material.needsUpdate=true);});
 select(rt,'阴影算法','pcf',[['basic','Basic 硬阴影'],['pcf','PCF 过滤阴影'],['vsm','VSM 方差阴影']],v=>{rt.renderer.shadowMap.type={basic:THREE.BasicShadowMap,pcf:THREE.PCFShadowMap,vsm:THREE.VSMShadowMap}[v];for(const l of shadowLights){l.shadow.map?.dispose();l.shadow.map=null;l.shadow.mapPass?.dispose();l.shadow.mapPass=null;l.shadow.needsUpdate=true;}rt.renderer.shadowMap.needsUpdate=true;items.concat(floor).forEach(o=>o.material.needsUpdate=true);});rt.renderer.shadowMap.type=THREE.PCFShadowMap;
 select(rt,'阴影分辨率','1024',[['256','256'],['512','512'],['1024','1024'],['2048','2048']],v=>{for(const l of shadowLights){l.shadow.mapSize.setScalar(Number(v));l.shadow.map?.dispose();l.shadow.map=null;l.shadow.mapPass?.dispose();l.shadow.mapPass=null;l.shadow.needsUpdate=true;}});
 range(rt,'阴影法线偏移',.025,0,.15,.005,v=>shadowLights.forEach(l=>l.shadow.normalBias=v));range(rt,'阴影过滤半径',1,0,6,.25,v=>shadowLights.forEach(l=>l.shadow.radius=v));
 toggle(rt,'HDR 环境光',false,env.enabled);select(rt,'HDR 环境','studio',[['studio','摄影棚'],['day','晴空'],['sunset','日落']],env.preset);toggle(rt,'显示天空环境',false,env.sky);range(rt,'环境强度',1,0,4,.05,v=>rt.scene.environmentIntensity=v);
 range(rt,'曝光',1,.2,3,.05,v=>rt.renderer.toneMappingExposure=v);rt.readout('光照状态',()=>`已启用：${entries.filter(e=>e[1].visible).map(e=>e[0]).join('、')||'无'}\n阴影：${shadow?'开启':'关闭'}；仅方向、点、聚光支持直接投影\n矩形面光源使用 PBR 材质，不直接产生阴影。`);
 rt.grid.position.y=-2.59;rt.fitSphere(8.8,[0,0,0],[1,.8,1]);setPreset('combo');return {update:(dt,t)=>{if(move){point.position.y=3+Math.sin(t)*1.7;spot.position.x=Math.sin(t*.65)*4;spot.target.position.x=Math.sin(t*.65)*3;}sync();}};
}
