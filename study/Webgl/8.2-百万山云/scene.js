/* 教学说明 8.2 · 百万山云 · LOD 多级细节
 * 原理：按距离选择规则采样步长，使用 gl_VertexID 生成地形点，减少实际顶点提交量。
 * 阅读重点：gl_VertexID / LOD
 * 验证：步长翻倍时二维规则点阵提交数约变为四分之一。
 */
'use strict';
const L=Lab(),{gl,control,select,run,clear,orbit,program,use,uniform}=L;
const mode=select('细节策略',['距离自动 LOD','固定百万点','固定低细节']),bias=control('LOD 距离系数',.5,2,.1,1),size=control('点大小',1,4,1,2);
// A 1024 x 1024 virtual terrain grid; nested regular subsampling via stride.
const p=program(`#version 300 es
uniform mat4 uVP;uniform float stride,size;out float h;void main(){int s=int(stride),n=1024/s;ivec2 i=ivec2(gl_VertexID%n,gl_VertexID/n)*s;vec2 q=vec2(i)/1023.*8.-4.;h=.75*sin(q.x*1.2)*cos(q.y*1.3)+.35*sin(q.x*2.7+q.y*1.7)+1.1*exp(-dot(q-vec2(1.,-1.),q-vec2(1.,-1.))*.5);gl_Position=uVP*vec4(q.x,h,q.y,1);gl_PointSize=size;}`,`#version 300 es
precision highp float;in float h;out vec4 frag;void main(){vec3 c=mix(vec3(.12,.38,.40),vec3(.85,.76,.46),clamp(h*.37+.4,0.,1.));frag=vec4(c,1);}`),vao=gl.createVertexArray();
run(()=>{clear();let cam=orbit(10,[0,0,0]),dist=Math.hypot(...cam.eye)/bias(),s=mode()==='固定百万点'?1:mode()==='固定低细节'?16:dist<7?1:dist<11?2:dist<16?4:8,n=(1024/s)**2;use(p);uniform(p,'uVP',cam.vp);uniform(p,'stride',s);uniform(p,'size',size());gl.bindVertexArray(vao);gl.drawArrays(gl.POINTS,0,n);return `候选 1,048,576 · 实际提交 ${n.toLocaleString()} 点 · 采样步长 ${s} · GPU 程序化点，无 CPU 顶点缓冲`;});
