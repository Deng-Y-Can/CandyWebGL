/* 教学说明 5.7 · 墨印距离场
 * 原理：有符号距离给出到边界的距离和内外关系，利用 fwidth 根据像素尺度平滑阈值。
 * 阅读重点：SDF / fwidth
 * 验证：缩放时平滑阈值比硬阈值更少锯齿。
 */
'use strict';
const L=Lab(),P=Pass(L),{canvas,run,control,select}=L;
const mode=select('显示模式',['导数抗锯齿','硬阈值','距离场']),zoom=control('缩放',.3,3,.05,1),edge=control('边缘柔化系数',.2,3,.1,1);
const p=P.shader(`#version 300 es
precision highp float;in vec2 uv;uniform vec2 resolution;uniform float zoom,mode,edge;out vec4 frag;
float sdBox(vec2 p,vec2 b){vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);}
float glyph(vec2 p){return min(min(sdBox(p-vec2(0,.36),vec2(.39,.065)),sdBox(p,vec2(.3,.065))),min(sdBox(p-vec2(0,-.36),vec2(.46,.065)),sdBox(p,vec2(.065,.36))));}
void main(){vec2 p=(uv-.5)*2.*vec2(resolution.x/resolution.y,1.)/zoom;float d=glyph(p);float aa=max(fwidth(d)*edge,.00001);float mask=mode<.5?1.-smoothstep(-aa,aa,d):step(d,0.);vec3 bg=vec3(.06,.13,.16),ink=vec3(.87,.31,.2);vec3 col=mix(bg,ink,mask);float ring=abs(sdBox(p,vec2(.57)))-.017;col=mix(col,vec3(.83,.63,.35),1.-smoothstep(-aa,aa,ring));if(mode>1.5){col=mix(vec3(.17,.68,.61),vec3(.92,.62,.25),smoothstep(-.04,.04,d));col*=.75+.25*cos(d*60.);col=mix(col,vec3(1),1.-smoothstep(0.,aa*2.,abs(d)));}frag=vec4(col,1);}`);
run(()=>{P.full(p,{}, {resolution:[canvas.width,canvas.height],zoom:zoom(),mode:['导数抗锯齿','硬阈值','距离场'].indexOf(mode()),edge:edge()});return `${mode()} · 4 个矩形 SDF 的并集 · GLSL fwidth 屏幕导数`;});
