/* 教学说明 9.3 · 藏珍资源 · Resource Manager 资源管理
 * 原理：资源按键缓存并维护引用计数，最后一个使用者释放时删除 GPU 对象。
 * 阅读重点：Resources / acquire / release
 * 验证：共享模式资源数量较少，引用总数与使用者数量对应。
 */
'use strict';
const L=Lab(),E=Engine9,{gl,mat,object,orbit,run,clear}=L;const count=L.control('展品数量',3,30,3,12),mode=L.select('资源模式',['共享网格与纹理','独占网格与纹理']),show=E.info(),cache=new E.Resources();let items=[],last='';const p=L.program(L.V,`#version 300 es
precision highp float;in vec2 vUV;in vec3 vNormal;uniform sampler2D image;out vec4 frag;void main(){vec3 c=texture(image,vUV).rgb;frag=vec4(c*(.3+.7*max(dot(normalize(vNormal),normalize(vec3(-1,2,1))),0.)),1);}`);
function make(){let data=new Uint8Array(16*16*4);for(let y=0;y<16;y++)for(let x=0;x<16;x++){let k=(y*16+x)*4;data.set((x>>2^y>>2)&1?[210,169,92,255]:[45,137,127,255],k);}return {mesh:L.cube(),tex:L.tex2d(16,16,data,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,gl.NEAREST)};}
function release(x){L.dispose(x.mesh);gl.deleteTexture(x.tex);}
run(t=>{let key=mode();if(key!==last){items.forEach(a=>cache.release(a.key));items=[];last=key;}while(items.length>count())cache.release(items.pop().key);while(items.length<count()){let k=mode()==='共享网格与纹理'?'shared':'item'+items.length;items.push({key:k,value:cache.acquire(k,make,release)});}clear();let cam=orbit(8,[0,.5,(Math.ceil(count()/6)-1)*.525-2]);E.gallery(L,cam);for(let i=0;i<items.length;i++){let {mesh,tex}=items[i].value;L.use(p);L.sampler(p,'image',0,tex);object(mesh,mat([(i%6-2.5)*1.05,.5,Math.floor(i/6)*1.05-2],[0,t*.25,0],[.76,.76,.76]),L.jade,cam,p);}show(`活跃网格/纹理组 ${cache.entries.size}\n引用数 ${items.length}\n累计创建 ${cache.created}\n累计释放 ${cache.deleted}`);return '引用计数归零时真正释放 VAO、VBO 与纹理';});
