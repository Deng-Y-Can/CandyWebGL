/* 教学说明 5.5 · 流光轨迹
 * 原理：Transform Feedback 将顶点着色器输出写回另一个缓冲，交换读写缓冲实现连续 GPU 更新。
 * 阅读重点：gl.beginTransformFeedback / gl.RASTERIZER_DISCARD
 * 验证：暂停后粒子停止推进，继续后从已有状态演化。
 */
'use strict';
const L=Lab(),{gl,canvas,run,control,clear,program,use,uniform}=L;
const speed=control('流速',0,3,.05,1),force=control('旋流强度',0,4,.05,1.4),size=control('粒子尺寸',1,8,.5,3),N=1800;
const updateVS=`#version 300 es
layout(location=0)in vec2 aPos;layout(location=1)in vec2 aVel;uniform float dt,force;out vec2 nextPos,nextVel;
void main(){vec2 f=vec2(-aPos.y,aPos.x)*force-aPos*.42;nextVel=(aVel+f*dt)*exp(-dt*.18);nextPos=aPos+nextVel*dt;if(length(nextPos)>1.05){nextPos=normalize(nextPos)*1.05;nextVel-=2.*dot(nextVel,normalize(nextPos))*normalize(nextPos);}gl_Position=vec4(0,0,0,1);}`;
const frag=`#version 300 es
precision highp float;out vec4 frag;void main(){frag=vec4(0);}`;
function shader(k,s){let sh=gl.createShader(k);gl.shaderSource(sh,s);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;}
const vs=shader(gl.VERTEX_SHADER,updateVS),fs=shader(gl.FRAGMENT_SHADER,frag),up=gl.createProgram();gl.attachShader(up,vs);gl.attachShader(up,fs);gl.transformFeedbackVaryings(up,['nextPos','nextVel'],gl.INTERLEAVED_ATTRIBS);gl.linkProgram(up);if(!gl.getProgramParameter(up,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(up));gl.deleteShader(vs);gl.deleteShader(fs);
const display=program(`#version 300 es
layout(location=0)in vec2 aPos;layout(location=1)in vec2 aVel;uniform float size,aspect;out float s;void main(){vec2 p=aPos*.85;if(aspect>1.)p.x/=aspect;else p.y*=aspect;gl_Position=vec4(p,0,1);gl_PointSize=size;s=min(length(aVel),1.);}`,`#version 300 es
precision highp float;in float s;out vec4 frag;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;frag=vec4(mix(vec3(.18,.78,.66),vec3(1,.69,.22),s),1.-smoothstep(.1,.5,r));}`);
const init=new Float32Array(N*4);for(let i=0;i<N;i++){let a=i*2.399963,r=.1+.8*Math.sqrt(i/N);init.set([Math.cos(a)*r,Math.sin(a)*r,-Math.sin(a)*.3,Math.cos(a)*.3],i*4);}const buffers=[],vaos=[];for(let i=0;i<2;i++){const b=gl.createBuffer(),v=gl.createVertexArray();buffers.push(b);vaos.push(v);gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,init,gl.DYNAMIC_COPY);for(let k=0;k<2;k++){gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,2,gl.FLOAT,false,16,k*8);}}gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);const tf=gl.createTransformFeedback();let src=0;
run((t,delta)=>{gl.useProgram(up);gl.uniform1f(gl.getUniformLocation(up,'dt'),delta*speed());gl.uniform1f(gl.getUniformLocation(up,'force'),force());gl.bindVertexArray(vaos[src]);gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,tf);gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buffers[1-src]);gl.enable(gl.RASTERIZER_DISCARD);gl.beginTransformFeedback(gl.POINTS);gl.drawArrays(gl.POINTS,0,N);gl.endTransformFeedback();gl.disable(gl.RASTERIZER_DISCARD);gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,null);gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,null);src=1-src;clear();gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);use(display);uniform(display,'size',size());uniform(display,'aspect',canvas.width/canvas.height);gl.bindVertexArray(vaos[src]);gl.drawArrays(gl.POINTS,0,N);gl.disable(gl.BLEND);return `${N} 粒子 · Transform Feedback · GPU 双缓冲 ${src} → ${1-src} · 无 CPU 粒子回读`;});
