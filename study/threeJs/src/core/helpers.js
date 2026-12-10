import * as THREE from 'three';
export const palette=[0x36d9a0,0xff727c,0x49cfd1,0xffdd75,0xa995ff,0xf6a6c5];
export const std=(color,opts={})=>new THREE.MeshStandardMaterial({color,roughness:.45,metalness:.12,...opts});
export function mesh(rt,geometry,material,pos=[0,0,0]){const m=new THREE.Mesh(geometry,material);m.position.set(...pos);rt.add(m);return m;}
export function lights(rt,{ambient=.65,main=2.5}={}){rt.add(new THREE.HemisphereLight(0xe0eeff,0x4a3558,ambient));const d=new THREE.DirectionalLight(0xffffff,main);d.position.set(5,8,7);rt.add(d);const fill=new THREE.DirectionalLight(0x70aaff,.75);fill.position.set(-5,2,-4);rt.add(fill);return d;}
export const shapes=()=>[new THREE.BoxGeometry(2,2,2),new THREE.SphereGeometry(1.4,32,24),new THREE.ConeGeometry(1.3,2.6,32),new THREE.TorusGeometry(1.05,.43,20,64),new THREE.CylinderGeometry(1,1,2.5,32),new THREE.IcosahedronGeometry(1.4)];
export function rotate(objects,dt,speed=.4){for(const o of objects){o.rotation.x+=dt*speed;o.rotation.y+=dt*speed;}}
export function toggle(rt,label,value,apply){rt.param({type:'boolean',label,value,apply});}
export function range(rt,label,value,min,max,step,apply){rt.param({type:'range',label,value,min,max,step,apply});}
export function color(rt,label,value,apply){rt.param({type:'color',label,value,apply});}
export function select(rt,label,value,options,apply){rt.param({type:'select',label,value,options,apply});}
