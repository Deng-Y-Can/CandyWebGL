/* 教学说明 9.8 · 映纹渲染图 · Render Graph 渲染图
 * 原理：渲染图根据输出递归解析依赖，拓扑排序后仅运行所需的 Pass，并拒绝循环。
 * 阅读重点：Graph / pass / FBO
 * 验证：切换原图、边缘图或最终输出时实际执行节点数改变。
 */
'use strict';
const L=Lab(),E=Engine9,P=Pass(L),{gl,canvas,mat,object,orbit,run,clear}=L;const mode=L.select('输出节点',['合成','边缘','原图']),strength=L.control('描边强度',0,3,.1,1.4),show=E.info(),a=P.sized((w,h)=>L.target(w,h)),b=P.sized((w,h)=>L.target(w,h));const edge=P.shader(`#version 300 es
precision highp float;in vec2 uv;uniform sampler2D image;uniform vec2 pixel;out vec4 frag;void main(){vec3 a=texture(image,uv+vec2(pixel.x,0)).rgb-texture(image,uv-vec2(pixel.x,0)).rgb;vec3 b=texture(image,uv+vec2(0,pixel.y)).rgb-texture(image,uv-vec2(0,pixel.y)).rgb;frag=vec4(vec3(clamp(length(a)+length(b),0.,1.)),1);}`),mix=P.shader(`#version 300 es
precision highp float;in vec2 uv;uniform sampler2D image,edges;uniform float strength;out vec4 frag;void main(){vec3 c=texture(image,uv).rgb;float e=texture(edges,uv).r;frag=vec4(mix(c,vec3(1.,.75,.3),clamp(e*strength,0.,1.)),1);}`);let g=new E.Graph();g.add('原图',[],c=>{gl.bindFramebuffer(gl.FRAMEBUFFER,c.a.f);clear();E.gallery(L,c.cam);for(let i=0;i<3;i++)object(i===1?L.box:L.ball,mat([(i-1)*1.8,1,0],[0,c.t*.4,0],[1.5,1.5,1.5]),i===1?L.gold:L.jade,c.cam);}).add('边缘',['原图'],c=>P.full(edge,{image:c.a.color},{pixel:[1/c.a.w,1/c.a.h]},c.b.f)).add('合成',['原图','边缘'],c=>P.full(mix,{image:c.a.color,edges:c.b.color},{strength:strength()}));
run(t=>{let c={a:a(),b:b(),cam:orbit(9,[0,1,0]),t};let order=g.execute(mode(),c);if(mode()!=='合成')P.full(P.copy,{image:mode()==='原图'?c.a.color:c.b.color});show(order.map((n,i)=>`${i+1}. ${n}`).join('\n')+`\n实际执行 ${order.length} 个图节点`);return '拓扑依赖排序 · 未被请求的节点不执行';});
