/* 教学说明 9.9 · 光时计 · GPU Timer Query
 * 原理：GPU 时间查询异步返回设备执行耗时，CPU 提交时间只记录发出命令的时间。
 * 阅读重点：EXT_disjoint_timer_query_webgl2
 * 验证：负载增加时 GPU 时间可能上升，扩展不支持时只显示 CPU 计时。
 */
'use strict';
const L=Lab(),E=Engine9,P=Pass(L),timer=new E.Timer(L.gl),load=L.control('片元迭代次数',8,192,8,48),show=E.info();let cpu=0;const p=P.shader(`#version 300 es
precision highp float;in vec2 uv;uniform float iterations,time;out vec4 frag;void main(){vec2 z=(uv-.5)*3.;float a=0.;for(int i=0;i<192;i++){if(float(i)>=iterations)break;z=vec2(sin(z.x*1.31+z.y+time*.1),cos(z.y*1.27-z.x));a+=sin(z.x*3.+z.y*4.+float(i)*.19);}float k=.5+.5*sin(a*.26);frag=vec4(mix(vec3(.06,.17,.2),vec3(.8,.66,.32),k),1);}`);L.run(t=>{timer.poll();let start=performance.now();timer.begin();P.full(p,{}, {iterations:load(),time:t});timer.end();cpu=performance.now()-start;show(`CPU 提交 ${cpu.toFixed(3)} ms\nGPU ${timer.ext?(timer.ms===null?'等待有效样本':timer.ms.toFixed(3)+' ms'):'扩展不支持'}\n待查询 ${timer.pending.length}\nCPU计时不等于GPU执行时间`);return `片元循环 ${load()} · ${timer.ext?'异步 GPU 查询':'CPU 计时回退'}`;});
