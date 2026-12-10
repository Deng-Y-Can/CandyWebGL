import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {frameDelta,pixelRatio,fitDistance} from './math.js';
import {disposeTree} from './resources.js';
export class SceneRuntime {
 constructor(host,{status=()=>{},stats=()=>{},error=()=>{}}={}){
  this.host=host;this.status=status;this.stats=stats;this.error=error;this.dead=false;this.cleanup=[];this.extra=[];this.elapsed=0;this.last=null;this.playing=true;this.speed=1;this.cap=2;this.fit=null;this.userCamera=false;
  this.scene=new THREE.Scene();this.backgroundColor=new THREE.Color(0x101827);this.scene.background=this.backgroundColor;
  this.camera=new THREE.PerspectiveCamera(50,1,.1,1000);this.camera.position.set(0,3,8);
  this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFShadowMap;this.renderer.domElement.tabIndex=0;this.renderer.domElement.setAttribute('aria-label','三维实验视口');host.prepend(this.renderer.domElement);
  this.controls=new OrbitControls(this.camera,this.renderer.domElement);this.controls.enableDamping=true;this.controls.dampingFactor=.08;this.controls.addEventListener('start',()=>{this.userCamera=true;});
  this.grid=new THREE.GridHelper(20,20,0x50617b,0x29374a);this.grid.position.y=-2;this.grid.visible=false;this.axes=new THREE.AxesHelper(3);this.axes.visible=false;this.scene.add(this.grid,this.axes);
  this.params=[];this.readouts=[];this.lastStats=0;this.frames=0;this.statsStart=null;
  this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(host);this.onWindowResize=()=>this.resize();window.addEventListener('resize',this.onWindowResize);
  this.onVisibility=()=>{this.last=null;this.statsStart=null;this.frames=0;};document.addEventListener('visibilitychange',this.onVisibility);
  this.onLost=e=>{e.preventDefault();this.stop();this.error('WebGL 上下文丢失，请点击重置场景。');};this.renderer.domElement.addEventListener('webglcontextlost',this.onLost);
 }
 add(...objects){this.scene.add(...objects);return objects[0];}
 track(resource){this.extra.push(resource);return resource;}
 onDispose(fn){this.cleanup.push(fn);}
 readout(label,get){this.readouts.push({label,get});}
 param(spec){this.params.push(spec);return spec.value;}
 setActiveCamera(camera){this.camera=camera;this.controls.object=camera;this.controls.update();this.resize(true);}
 setCamera(position,target=[0,0,0]){this.camera.position.set(...position);this.controls.target.set(...target);this.controls.update();this.controls.saveState();}
 fitSphere(radius,center=[0,0,0],direction=[0,0,1]){this.fit={radius,center,direction};this.userCamera=false;this.applyFit();}
 applyFit(){if(!this.fit)return;const {radius,center,direction}=this.fit;const d=fitDistance(radius,this.camera.isPerspectiveCamera?this.camera.fov:50,this.width&&this.height?this.width/this.height:1);const target=new THREE.Vector3(...center);this.camera.position.copy(target).addScaledVector(new THREE.Vector3(...direction).normalize(),d);this.controls.target.copy(target);this.controls.maxDistance=Math.max(30,d*4);this.controls.update();this.controls.saveState();}
 resize(force=false){if(this.dead)return;const w=Math.max(1,this.host.clientWidth),h=Math.max(1,this.host.clientHeight),dpr=pixelRatio(window.devicePixelRatio,this.cap);if(!force&&this.width===w&&this.height===h&&this.dpr===dpr)return;this.width=w;this.height=h;this.dpr=dpr;this.renderer.setPixelRatio(dpr);this.renderer.setSize(w,h,false);if(this.camera.isPerspectiveCamera)this.camera.aspect=w/h;this.camera.updateProjectionMatrix();if(this.fit&&!this.userCamera)this.applyFit();this.lesson?.resize?.(w,h,dpr);}
 start(lesson){this.lesson=lesson||{};this.resize();this.lesson.resize?.(this.width,this.height,this.dpr);this.lesson.update?.(0,0);this.last=null;this.raf=requestAnimationFrame(this.tick);}
 tick=(now)=>{if(this.dead)return;try{const dt=frameDelta(now,this.last);this.last=now;if(this.playing){const step=dt*this.speed;this.elapsed+=step;this.lesson.update?.(step,this.elapsed);}this.lesson.frame?.(dt);if(this.controls.enabled)this.controls.update(dt);this.draw(dt);if(this.statsStart===null)this.statsStart=now;this.frames++;if(now-this.statsStart>=500){const info=(this.statsRenderer||this.renderer).info.render;this.stats({fps:Math.round(this.frames*1000/(now-this.statsStart)),calls:info.drawCalls??info.calls,triangles:info.triangles,points:info.points,dpr:this.dpr});this.statsStart=now;this.frames=0;}this.raf=requestAnimationFrame(this.tick);}catch(e){this.stop();this.error(`渲染失败：${e.message}`);}};
 draw(dt=0){if(this.lesson?.render)this.lesson.render(dt);else this.renderer.render(this.scene,this.camera);}
 resetView(){if(this.lesson?.resetView){this.lesson.resetView();return;}this.userCamera=false;if(this.fit)this.applyFit();else this.controls.reset();}
 setQuality(cap){this.cap=cap;this.resize();}
 screenshot(){this.draw();const canvas=this.captureCanvas||this.renderer.domElement;canvas.toBlob(blob=>{if(!blob){this.status('截图失败');return;}const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`threejs-${new Date().toISOString().replace(/[:.]/g,'-')}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);},'image/png');}
 stop(){cancelAnimationFrame(this.raf);}
 dispose(){if(this.dead)return;this.dead=true;this.stop();this.resizeObserver.disconnect();window.removeEventListener('resize',this.onWindowResize);document.removeEventListener('visibilitychange',this.onVisibility);this.renderer.domElement.removeEventListener('webglcontextlost',this.onLost);this.controls.dispose();for(const fn of this.cleanup.reverse()){try{fn();}catch(e){console.warn(e);}}disposeTree(this.scene,this.extra);this.renderer.renderLists.dispose();this.renderer.dispose();this.renderer.forceContextLoss();this.renderer.domElement.remove();}
}
