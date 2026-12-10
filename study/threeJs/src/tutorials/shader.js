import * as THREE from 'three';
import {range,select,toggle,color} from '../core/helpers.js';

export const shaderVertex=`uniform float uTime, uFrequency, uAmplitude, uMode;
varying vec2 vUv;
varying vec3 vPosition;
void main(){
  vUv = uv;
  vec3 p = position;
  if(uMode > 3.5 && uMode < 4.5){
    p += normal * sin(p.x*uFrequency+uTime)*cos(p.y*uFrequency-uTime*.7)*uAmplitude;
  }
  vPosition = p;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0);
}`;
export const shaderFragment=`uniform float uTime, uFrequency, uAmplitude, uThreshold, uMode;
uniform vec3 uColorA, uColorB;
varying vec2 vUv;
varying vec3 vPosition;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
void main(){
  float n=noise(vUv*uFrequency*3.0+vec2(uTime*.13,0));
  float k=vUv.y;
  vec3 c=mix(uColorA,uColorB,k);
  if(uMode>.5 && uMode<1.5) c=mix(uColorA,uColorB,n);
  if(uMode>1.5 && uMode<2.5){
    float band=1.0-smoothstep(.02,.13,abs(vUv.y-fract(uTime*.2)));
    c=mix(uColorA*.18,uColorB,band)+uColorB*band*.6;
  }
  if(uMode>2.5 && uMode<3.5){
    if(n<uThreshold) discard;
    c=mix(uColorB*2.0,c,smoothstep(uThreshold,uThreshold+.09,n));
  }
  if(uMode>3.5 && uMode<4.5) c=mix(uColorA,uColorB,.5+.5*sin(vPosition.x*uFrequency+uTime));
  if(uMode>4.5 && uMode<5.5){
    float f=sin(vUv.x*uFrequency*6.283+uTime)*sin(vUv.y*uFrequency*6.283-uTime);
    c=mix(uColorA,uColorB,smoothstep(-.1,.1,f));
  }
  gl_FragColor=vec4(c,1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export const shaderModes=[['0','UV 渐变'],['1','二维值噪声'],['2','扫描光带'],['3','噪声溶解'],['4','顶点变形'],['5','程序化棋盘波纹']];
export function makeShaderUniforms(){return {uTime:{value:0},uFrequency:{value:4},uAmplitude:{value:.35},uThreshold:{value:.35},uMode:{value:0},uColorA:{value:new THREE.Color('#123c91')},uColorB:{value:new THREE.Color('#56f5d0')}};}
export function makeShaderMaterial(uniforms,vertexShader=shaderVertex,fragmentShader=shaderFragment){return new THREE.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:THREE.DoubleSide});}
// Render candidate into a tiny offscreen target. Keep the old live shader on compilation/link failure.
export function validateShader(renderer,geometry,material){
 const probe=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,1,.1,20),target=new THREE.WebGLRenderTarget(16,16);
 const object=new THREE.Mesh(geometry,material);object.frustumCulled=false;probe.add(object);camera.position.z=7;
 const oldTarget=renderer.getRenderTarget(),oldHandler=renderer.debug.onShaderError,oldCheck=renderer.debug.checkShaderErrors;
 let error='';renderer.debug.checkShaderErrors=true;
 renderer.debug.onShaderError=(gl,program,vs,fs)=>{error=[gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].filter(Boolean).join('\n')||'GLSL 编译或链接失败';};
 try{renderer.setRenderTarget(target);renderer.render(probe,camera);return error;}
 catch(e){return e.message;}
 finally{renderer.setRenderTarget(oldTarget);renderer.debug.onShaderError=oldHandler;renderer.debug.checkShaderErrors=oldCheck;target.dispose();probe.clear();}
}
export function create(rt){
 rt.scene.background.set(0x080e1c);rt.fitSphere(3.2,[0,0,0],[.3,.23,1]);
 const uniforms=makeShaderUniforms();let material=makeShaderMaterial(uniforms),spin=true,mode='0',message='内置 GLSL 已载入';
 const object=new THREE.Mesh(new THREE.SphereGeometry(2,96,64),material);object.frustumCulled=false;rt.add(object);
 select(rt,'效果预设',mode,shaderModes,v=>{mode=v;uniforms.uMode.value=Number(v);});
 select(rt,'实验几何体','sphere',[['sphere','球体'],['plane','平面'],['torus','圆环'],['box','细分立方体']],v=>{const old=object.geometry;object.geometry=v==='plane'?new THREE.PlaneGeometry(4,4,100,100):v==='torus'?new THREE.TorusGeometry(1.55,.55,64,128):v==='box'?new THREE.BoxGeometry(3,3,3,40,40,40):new THREE.SphereGeometry(2,96,64);old.dispose();});
 range(rt,'空间频率',4,.5,16,.1,v=>uniforms.uFrequency.value=v);range(rt,'顶点振幅',.35,0,1,.01,v=>uniforms.uAmplitude.value=v);range(rt,'溶解阈值',.35,0,1,.01,v=>uniforms.uThreshold.value=v);
 color(rt,'颜色 A','#123c91',v=>uniforms.uColorA.value.set(v));color(rt,'颜色 B','#56f5d0',v=>uniforms.uColorB.value.set(v));toggle(rt,'自动旋转',true,v=>spin=v);
 rt.readout('Uniform 实时数据',()=>`uTime = ${uniforms.uTime.value.toFixed(2)}\nuFrequency = ${uniforms.uFrequency.value.toFixed(2)}\nuMode = ${mode}\n${message}`);
 if(rt.panel){const panel=document.createElement('details');panel.className='shader-editor';panel.open=true;const summary=document.createElement('summary');summary.textContent='GLSL 实时代码编辑器';panel.append(summary);
 const makeField=(name,value)=>{const label=document.createElement('label');label.textContent=name;const input=document.createElement('textarea');input.value=value;input.rows=9;input.spellcheck=false;input.wrap='off';label.append(input);panel.append(label);return input;};
 const vertex=makeField('Vertex Shader',shaderVertex),fragment=makeField('Fragment Shader',shaderFragment);const result=document.createElement('pre');result.className='shader-log';result.setAttribute('role','status');result.textContent='修改代码后点击编译；错误时保留上一版。';
 function apply(){const candidate=makeShaderMaterial(uniforms,vertex.value,fragment.value);const error=validateShader(rt.renderer,object.geometry,candidate);if(error){candidate.dispose();message='编译失败，保留上一版';result.textContent=message+'\n'+error;return;}const old=material;object.material=material=candidate;old.dispose();message='编译成功';result.textContent=message;}
 const buttons=document.createElement('div');for(const [name,fn] of [['编译并应用',apply],['恢复内置代码',()=>{vertex.value=shaderVertex;fragment.value=shaderFragment;apply();}]]){const b=document.createElement('button');b.textContent=name;b.type='button';b.onclick=fn;buttons.append(b);}panel.append(buttons,result);rt.panel.append(panel);rt.onDispose(()=>panel.remove());}
 return{update:(dt,t)=>{uniforms.uTime.value=t;if(spin)object.rotation.y+=dt*.22;}};
}
