/* 教学说明 5.3 · 长廊纹样
 * 原理：MipMap 是逐级缩小的纹理，GPU 根据采样足迹选择层级并过滤。
 * 阅读重点：gl.generateMipmap / TEXTURE_MIN_FILTER
 * 验证：远处高频纹样在合适过滤下更稳定。
 */
'use strict';
const L=Lab(),{gl,program,V,mesh,mat,object,orbit,clear,run,control,select,tex2d,sampler,use,uniform,draw}=L;
const mode=select('缩小过滤',['最近邻','线性','三线性 MipMap','各向异性（可选扩展）']),repeat=control('纹样重复次数',4,90,1,45),angle=control('观察高度',.8,5,.1,1.6);
const ext=gl.getExtension('EXT_texture_filter_anisotropic');const data=new Uint8Array(256*256*4);for(let y=0;y<256;y++)for(let x=0;x<256;x++){let a=(x>>4)%2===(y>>4)%2,k=(y%64<3||x%64<3),i=(y*256+x)*4,c=k?[220,180,95]:a?[30,86,83]:[220,226,188];data.set([...c,255],i);}const tex=tex2d(256,256,data);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);gl.generateMipmap(gl.TEXTURE_2D);
const p=program(V,`#version 300 es
precision highp float;in vec2 vUV;uniform sampler2D image;uniform float uRepeat;out vec4 frag;void main(){frag=texture(image,vUV*uRepeat);}`);
run(t=>{clear();const cam=L.camera([Math.sin(t*.15)*1.5,angle(),6],[0,0,-7]);use(p);sampler(p,'image',0,tex);const m=mode();gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,m==='最近邻'?gl.NEAREST:m==='线性'?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,m==='最近邻'?gl.NEAREST:gl.LINEAR);if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,m.startsWith('各向异性')?Math.min(8,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):1);uniform(p,'uRepeat',repeat());object(L.floor,mat([0,0,-10],[0,0,0],[12,1,35]),[1,1,1],cam,p,{uRepeat:repeat()});return `${m} · 256² 自制纹理 · ${ext?'各向异性扩展可用':'扩展不可用，使用三线性回退'}`;});
