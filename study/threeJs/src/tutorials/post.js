import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';
import {BokehPass} from 'three/addons/postprocessing/BokehPass.js';
import {OutlinePass} from 'three/addons/postprocessing/OutlinePass.js';
import {SSAOPass} from 'three/addons/postprocessing/SSAOPass.js';
import {mesh,std,lights,range,toggle,rotate,palette,select,color} from '../core/helpers.js';
import {fxaaResolution} from '../core/math.js';
export const postPresets={glow:{ao:false,dof:false,bloom:true,outline:false,fxaa:true},cinema:{ao:true,dof:true,bloom:true,outline:false,fxaa:true},technical:{ao:true,dof:false,bloom:false,outline:true,fxaa:true},all:{ao:true,dof:true,bloom:true,outline:true,fxaa:true},none:{ao:false,dof:false,bloom:false,outline:false,fxaa:false}};
export const postOrder=['render','ao','dof','outline','bloom','output','fxaa'];
// Compare the same full-size camera image, not two squashed viewports. The scissor only clips the raw half.
export function renderComparison(renderer,scene,camera,composer,dt,width,height,split){
 const viewport=renderer.getViewport(new THREE.Vector4()),scissor=renderer.getScissor(new THREE.Vector4()),enabled=renderer.getScissorTest(),target=renderer.getRenderTarget();
 try{renderer.setRenderTarget(null);renderer.setViewport(0,0,width,height);renderer.setScissorTest(false);composer.render(dt);renderer.setRenderTarget(null);renderer.setViewport(0,0,width,height);renderer.setScissor(0,0,Math.round(width*Math.max(0,Math.min(1,split))),height);renderer.setScissorTest(true);renderer.clear(true,true,true);renderer.render(scene,camera);}
 finally{renderer.setRenderTarget(target);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(enabled);}
}
export function create(rt){
 rt.scene.background.set(0x080c18);rt.fitSphere(9,[0,1,0],[.3,.25,1]);lights(rt,{ambient:.65,main:2.1});
 const ground=mesh(rt,new THREE.BoxGeometry(18,.3,15),std(0x45536c,{roughness:.8}),[0,-.25,0]);ground.receiveShadow=true;
 const geometries=[new THREE.BoxGeometry(1.8,1.8,1.8),new THREE.SphereGeometry(1.15,48,32),new THREE.TorusKnotGeometry(.95,.28,100,16),new THREE.ConeGeometry(1,2.5,32),new THREE.IcosahedronGeometry(1.15,1)];
 const positions=[[-4,1,2],[0,1.15,0],[4,1.4,-2],[-2,1.25,-4],[2,1.2,3]];
 const objects=geometries.map((g,i)=>mesh(rt,g,std(palette[i],{emissive:palette[i],emissiveIntensity:i%2===0?1.5:.12,roughness:.38}),positions[i]));
 for(let i=0;i<7;i++)mesh(rt,new THREE.BoxGeometry(1.25,1.1,1.25),std(0x71839a,{roughness:.8}),[-4.5+i*1.5,.55,-6]);
 for(let i=0;i<4;i++)mesh(rt,new THREE.SphereGeometry(.45,24,16),std(0x7f8fa3),[-1.2+i*.8,.45,4.6]);
 const composer=new EffectComposer(rt.renderer),render=new RenderPass(rt.scene,rt.camera),ao=new SSAOPass(rt.scene,rt.camera,1,1,16),dof=new BokehPass(rt.scene,rt.camera,{focus:20,aperture:.005,maxblur:.012}),outline=new OutlinePass(new THREE.Vector2(1,1),rt.scene,rt.camera,[objects[0],objects[2]]),bloom=new UnrealBloomPass(new THREE.Vector2(1,1),1.25,.4,.75),output=new OutputPass(),fxaa=new ShaderPass(FXAAShader);
 ao.kernelRadius=10;ao.minDistance=.003;ao.maxDistance=.15;outline.edgeStrength=4;outline.edgeThickness=1.5;outline.visibleEdgeColor.set('#8efff2');outline.hiddenEdgeColor.set('#ac4a4a');
 const passes={render,ao,dof,outline,bloom,output,fxaa};for(const key of postOrder)composer.addPass(passes[key]);
 rt.onDispose(()=>{for(const p of Object.values(passes))p.dispose?.();/* r180 SSAOPass omits these resources in its dispose method */ao.ssaoMaterial.dispose();ao.noiseTexture?.dispose();composer.dispose();});
 let active=true,mode='compare',split=.5,strength=1.25,animate=false,spin=true,focusAuto=true,preset='glow';
 const applyPreset=v=>{preset=v;for(const [key,enabled] of Object.entries(postPresets[v]))passes[key].enabled=enabled;};applyPreset(preset);
 select(rt,'组合预设',preset,[['glow','霓虹发光'],['cinema','电影景深'],['technical','技术轮廓'],['all','全部效果'],['none','仅基础渲染']],applyPreset);
 rt.param({type:'boolean',label:'后期处理总开关',value:true,apply:v=>active=v});select(rt,'显示方式',mode,[['compare','左原图 / 右后期'],['processed','仅后期'],['raw','仅原图']],v=>mode=v);range(rt,'对比位置',split,.05,.95,.01,v=>split=v);
 for(const [id,label] of [['ao','SSAO 环境光遮蔽'],['dof','Bokeh 景深'],['outline','Outline 描边'],['bloom','Bloom 发光'],['fxaa','FXAA 抗锯齿']])rt.param({type:'boolean',label,value:passes[id].enabled,live:()=>passes[id].enabled,apply:v=>passes[id].enabled=v});
 range(rt,'AO 半径（像素）',10,1,32,1,v=>ao.kernelRadius=v);range(rt,'AO 最大距离',.15,.03,.5,.01,v=>ao.maxDistance=v);
 rt.param({type:'boolean',label:'焦点跟随相机中心',value:true,live:()=>focusAuto,apply:v=>focusAuto=v});range(rt,'手动焦距',20,1,100,.5,v=>{focusAuto=false;dof.uniforms.focus.value=v;});range(rt,'景深光圈',.005,0,.04,.001,v=>dof.uniforms.aperture.value=v);range(rt,'最大模糊',.012,0,.04,.001,v=>dof.uniforms.maxblur.value=v);
 range(rt,'描边强度',4,0,10,.1,v=>outline.edgeStrength=v);range(rt,'描边粗细',1.5,1,4,.1,v=>outline.edgeThickness=v);color(rt,'描边颜色','#8efff2',v=>outline.visibleEdgeColor.set(v));select(rt,'描边对象','pair',[['pair','立方体和圆环结'],['all','全部彩色物体'],['first','立方体']],v=>outline.selectedObjects=v==='all'?objects:v==='first'?[objects[0]]:[objects[0],objects[2]]);
 range(rt,'发光强度',strength,0,3,.05,v=>{strength=v;bloom.strength=v;});range(rt,'发光半径',.4,0,1,.05,v=>bloom.radius=v);range(rt,'发光阈值',.75,0,3,.05,v=>bloom.threshold=v);range(rt,'自发光强度',1.5,0,5,.05,v=>objects.forEach((o,i)=>o.material.emissiveIntensity=i%2===0?v:v*.08));toggle(rt,'动态发光',false,v=>{animate=v;if(!v)bloom.strength=strength;});toggle(rt,'物体旋转',true,v=>spin=v);
 const marker=document.createElement('div');marker.className='post-divider';marker.innerHTML='<span>原始画面</span><span>后期处理</span>';rt.host.append(marker);rt.onDispose(()=>marker.remove());
 const focusPoint=new THREE.Vector3(0,1,0),camSpace=new THREE.Vector3();
 rt.readout('渲染通道（执行顺序）',()=>postOrder.filter(k=>passes[k].enabled).map(k=>({render:'RenderPass',ao:'SSAO',dof:'Bokeh',outline:'Outline',bloom:'Bloom',output:'Output',fxaa:'FXAA'})[k]).join(' → ')+'\n'+(active&&mode!=='raw'?'后期已启用':'原图直出'));
 return{resize:(w,h,dpr)=>{composer.setPixelRatio(dpr);composer.setSize(w,h);fxaa.material.uniforms.resolution.value.set(...fxaaResolution(w,h,dpr));},update:(dt,t)=>{if(spin)rotate(objects,dt,.35);if(animate)bloom.strength=strength*(.75+.25*Math.sin(t*1.8));},render:dt=>{if(focusAuto){rt.camera.updateMatrixWorld();camSpace.copy(focusPoint).applyMatrix4(rt.camera.matrixWorldInverse);dof.uniforms.focus.value=Math.max(.1,-camSpace.z);}const compare=active&&mode==='compare';marker.hidden=!compare;marker.style.left=`${split*100}%`;const info=rt.renderer.info,oldAutoReset=info.autoReset;info.autoReset=false;info.reset();try{if(!active||mode==='raw')rt.renderer.render(rt.scene,rt.camera);else if(compare)renderComparison(rt.renderer,rt.scene,rt.camera,composer,dt,rt.width,rt.height,split);else composer.render(dt);}finally{info.autoReset=oldAutoReset;}}};
}
