/* 多遍渲染辅助：离屏目标随画布尺寸更新，绘制完成后切换至目标帧缓冲进行后处理。 */
/* Candy Alpha 4: small multipass helpers. */
'use strict';
window.Pass = function(L) {
 const {gl,canvas,program,tex2d,target,use,sampler,uniform}=L;
 const vertex=`#version 300 es
 out vec2 uv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,0,1);}`;
 const vao=gl.createVertexArray();
 const shader=source=>program(vertex,source);
 const copy=shader(`#version 300 es
 precision highp float;in vec2 uv;uniform sampler2D image;out vec4 frag;void main(){frag=texture(image,uv);}`);
 function full(p,textures={},values={},fb=null,w=canvas.width,h=canvas.height){gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.STENCIL_TEST);gl.depthMask(false);use(p);let i=0;for(const [name,tex] of Object.entries(textures))sampler(p,name,i++,tex);for(const [name,value] of Object.entries(values))uniform(p,name,value);gl.bindVertexArray(vao);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);}
 function sized(make){let item;return (w=canvas.width,h=canvas.height)=>{if(!item||item.w!==w||item.h!==h){if(item)item.dispose();item=make(w,h);}return item;};}
 function checked(){let s=gl.checkFramebufferStatus(gl.FRAMEBUFFER);if(s!==gl.FRAMEBUFFER_COMPLETE)throw Error('FBO incomplete: 0x'+s.toString(16));}
 function mrt(w,h){const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);const colors=[0,1,2].map(i=>{const tex=tex2d(w,h,null,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,gl.NEAREST);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,tex,0);return tex;});const depth=tex2d(w,h,null,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,gl.NEAREST);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT0+1,gl.COLOR_ATTACHMENT0+2]);checked();gl.bindFramebuffer(gl.FRAMEBUFFER,null);return {f,colors,depth,w,h,dispose(){gl.deleteFramebuffer(f);[...colors,depth].forEach(t=>gl.deleteTexture(t));}};}
 return {shader,full,copy,sized,checked,mrt};
};
