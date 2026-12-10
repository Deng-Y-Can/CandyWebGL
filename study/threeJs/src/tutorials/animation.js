import * as THREE from 'three';
import {std,lights,range,toggle} from '../core/helpers.js';
const duration=4;
export const easing=(t,kind)=>kind==='smooth'?t*t*(3-2*t):kind==='in'?t*t:kind==='out'?1-(1-t)**2:t;
export function makeRig(){
 const geometry=new THREE.CylinderGeometry(.45,.65,3,24,24);geometry.translate(0,1.5,0);
 const p=geometry.attributes.position,indices=[],weights=[];
 for(let i=0;i<p.count;i++){const y=THREE.MathUtils.clamp(p.getY(i),0,3),a=Math.min(1,Math.floor(y/1.5)),f=THREE.MathUtils.clamp((y-a*1.5)/1.5,0,1);indices.push(a,a+1,0,0);weights.push(1-f,f,0,0);}
 geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(indices,4));geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
 const bones=[new THREE.Bone(),new THREE.Bone(),new THREE.Bone()];bones.forEach((b,i)=>{b.name='Joint'+i;if(i){b.position.y=1.5;bones[i-1].add(b);}});
 const skin=new THREE.SkinnedMesh(geometry,std(0x49cfd1,{wireframe:false}));skin.add(bones[0]);skin.bind(new THREE.Skeleton(bones));skin.normalizeSkinWeights();skin.frustumCulled=false;
 const clips=[new THREE.AnimationClip('侧弯',duration,[new THREE.NumberKeyframeTrack('Joint1.rotation[z]',[0,1,2,3,4],[0,.85,0,-.85,0]),new THREE.NumberKeyframeTrack('Joint2.rotation[z]',[0,1,2,3,4],[0,.55,0,-.55,0])]),new THREE.AnimationClip('前后摆动',duration,[new THREE.NumberKeyframeTrack('Joint1.rotation[x]',[0,1,2,3,4],[0,.9,0,-.9,0]),new THREE.NumberKeyframeTrack('Joint2.rotation[x]',[0,1,2,3,4],[0,.5,0,-.5,0])])];
 // Both clips animate the same properties so their weights interpolate against each other, not a stale pose.
 for(const [i,axis] of ['x','z'].entries())for(const joint of ['Joint1','Joint2'])clips[i].tracks.push(new THREE.NumberKeyframeTrack(`${joint}.rotation[${axis}]`,[0,4],[0,0]));
 return {skin,bones,clips};
}
export function create(rt){
 const groups=Object.fromEntries(['key','tween','rig','path'].map(k=>[k,new THREE.Group()]));rt.add(...Object.values(groups));
 const add=(g,geo,col,pos=[0,0,0])=>{const o=new THREE.Mesh(geo,std(col));o.position.set(...pos);g.add(o);return o;};
 const key=groups.key,cube=add(key,new THREE.BoxGeometry(1.8,1.8,1.8),0x36d9a0,[-3,0,0]),sphere=add(key,new THREE.SphereGeometry(1,32,24),0xff727c),torus=add(key,new THREE.TorusGeometry(.9,.27,16,48),0x49cfd1,[3,0,0]);
 const clip=new THREE.AnimationClip('上下移动',duration,[new THREE.VectorKeyframeTrack('.position',[0,1,2,3,4],[0,0,0,0,1.7,0,0,0,0,0,-1.7,0,0,0,0])]);
 const mixer=new THREE.AnimationMixer(sphere),action=mixer.clipAction(clip).play();action.paused=true;
 const tween=add(groups.tween,new THREE.BoxGeometry(1,1,1),0xffc76b,[-3,0,0]);const ends=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-3,0,0),new THREE.Vector3(3,0,0)]),new THREE.LineBasicMaterial({color:0x7894a7}));groups.tween.add(ends);
 for(const x of [-3,3])add(groups.tween,new THREE.SphereGeometry(.12,12,8),0x8ba5bc,[x,0,0]);
 const {skin,bones,clips}=makeRig();skin.position.y=-1.5;groups.rig.add(skin);const skeletonHelper=new THREE.SkeletonHelper(skin);skeletonHelper.material.depthTest=false;skeletonHelper.renderOrder=2;groups.rig.add(skeletonHelper);
 const rigMixer=new THREE.AnimationMixer(skin),actions=clips.map(c=>{const a=rigMixer.clipAction(c).play();a.paused=true;return a;});
 const curve=new THREE.CatmullRomCurve3([[-3,0,0],[-1,1.5,-2],[2,.8,-1],[3,-.3,2],[0,-1,2]].map(p=>new THREE.Vector3(...p)),true);const route=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(curve.getSpacedPoints(100)),new THREE.LineBasicMaterial({color:0x64c8d8}));groups.path.add(route);const follower=add(groups.path,new THREE.ConeGeometry(.4,1.1,24),0xffc76b);const up=new THREE.Vector3(0,1,0);
 lights(rt);rt.grid.visible=true;rt.grid.position.y=-2;rt.fitSphere(6,[0,0,0],[0,.35,1]);
 let mode='key',time=0,rate=1,loop=true,playing=true,ease='smooth',blend=.5,rotation=1,amplitude=.3,keyEnabled=true,orient=true,autoBlend=false;
 const param=(s,when)=>rt.param({...s,when});const only=m=>()=>mode===m;
 const pose=()=>{const t=time/duration;action.time=keyEnabled?time:0;mixer.update(0);cube.rotation.set(time*rotation,time*rotation*.5,time*.2);torus.scale.setScalar(1+Math.sin(time*Math.PI)*amplitude);torus.rotation.z=time*rotation;
 const u=easing(t,ease);tween.position.x=-3+6*u;tween.position.y=Math.sin(Math.PI*u)*1.5;tween.rotation.y=u*Math.PI*2;tween.scale.setScalar(1+u*.5);
 const w=autoBlend?.5+.5*Math.sin(time*Math.PI/2):blend;actions.forEach((a,i)=>{a.time=time;a.setEffectiveWeight(i?w:1-w);});rigMixer.update(0);skin.updateMatrixWorld(true);
 follower.position.copy(curve.getPointAt(t));if(orient)follower.quaternion.setFromUnitVectors(up,curve.getTangentAt(t).normalize());else follower.quaternion.identity();};
 const seek=v=>{time=THREE.MathUtils.clamp(v,0,duration);pose();};
 param({type:'select',label:'动画实验',value:mode,options:[['key','关键帧与周期动画'],['tween','补间与缓动'],['rig','骨骼与动画混合'],['path','路径跟随']],apply:v=>{mode=v;for(const [k,g] of Object.entries(groups))g.visible=k===v;seek(0);}},undefined);
 param({type:'range',label:'时间轴 (秒)',value:0,min:0,max:4,step:.01,live:()=>time,apply:v=>{playing=false;seek(v);}});
 param({type:'boolean',label:'时间轴播放',value:true,live:()=>playing,apply:v=>{playing=v;if(v&&time>=duration)seek(0);}});
 range(rt,'播放速度',1,0,3,.1,v=>rate=v);toggle(rt,'循环播放',true,v=>loop=v);
 param({type:'range',label:'旋转速度',value:1,min:0,max:3,step:.05,apply:v=>{rotation=v;pose();}},only('key'));param({type:'range',label:'缩放振幅',value:.3,min:0,max:.65,step:.05,apply:v=>{amplitude=v;pose();}},only('key'));param({type:'boolean',label:'关键帧动画',value:true,apply:v=>{keyEnabled=v;pose();}},only('key'));
 param({type:'select',label:'缓动函数',value:ease,options:[['linear','Linear'],['smooth','Smoothstep'],['in','Ease In'],['out','Ease Out']],apply:v=>{ease=v;pose();}},only('tween'));
 param({type:'range',label:'动画混合 B 权重',value:blend,min:0,max:1,step:.01,live:()=>autoBlend?.5+.5*Math.sin(time*Math.PI/2):blend,apply:v=>{autoBlend=false;blend=v;pose();}},only('rig'));param({type:'boolean',label:'自动混合',value:false,live:()=>autoBlend,apply:v=>{autoBlend=v;pose();}},only('rig'));param({type:'boolean',label:'显示骨架',value:true,apply:v=>skeletonHelper.visible=v},only('rig'));param({type:'boolean',label:'沿切线定向',value:true,apply:v=>{orient=v;pose();}},only('path'));
 for(const [k,g] of Object.entries(groups))g.visible=k===mode;
 const timeline=document.createElement('div');timeline.className='lesson-timeline';timeline.innerHTML='<button type="button" aria-label="时间轴播放">暂停</button><button type="button" aria-label="时间轴归零">⏮</button><div class="time-track"><input type="range" min="0" max="4" step="0.01" value="0" aria-label="拖动时间轴"><div class="time-ticks"><span>0s</span><span>1s</span><span>2s</span><span>3s</span><span>4s</span></div></div><output>0.00 s</output>';rt.host.append(timeline);const [play,reset]=timeline.querySelectorAll('button'),slider=timeline.querySelector('input'),out=timeline.querySelector('output');play.onclick=()=>{playing=!playing;if(playing&&time>=duration)seek(0);};reset.onclick=()=>{playing=false;seek(0);};slider.oninput=()=>{playing=false;seek(Number(slider.value));};
 rt.readout('动画状态',()=>`时间 ${time.toFixed(2)} / 4.00 s\n${mode==='rig'?`A 权重 ${actions[0].getEffectiveWeight().toFixed(2)} · B 权重 ${actions[1].getEffectiveWeight().toFixed(2)}\n骨骼 ${bones.length} · 顶点 ${skin.geometry.attributes.position.count}`:mode==='path'?`路径长度 ${curve.getLength().toFixed(2)}\n位置 ${follower.position.toArray().map(x=>x.toFixed(2)).join(', ')}`:mode==='tween'?`缓动 t=${easing(time/4,ease).toFixed(3)}`:'关键帧：0 / 1 / 2 / 3 / 4 秒'}`);
 rt.onDispose(()=>{timeline.remove();for(const [m,o] of [[mixer,sphere],[rigMixer,skin]]){m.stopAllAction();m.uncacheRoot(o);}});pose();
 return {update:dt=>{if(playing){let next=time+dt*rate;if(next>duration){if(loop)next%=duration;else{next=duration;playing=false;}}seek(next);}},frame:()=>{play.textContent=playing?'暂停':'播放';if(!slider.matches(':active'))slider.value=time;out.value=time.toFixed(2)+' s';}};
}
