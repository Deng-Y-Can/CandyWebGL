/* V0.5.3 自有公共图形组件。列主序矩阵；角度为弧度；不依赖第三方库。 */
(()=>{'use strict';
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const identity=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
 function multiply(a,b){const r=new Float32Array(16);for(let c=0;c<4;c++)for(let i=0;i<4;i++)r[c*4+i]=a[i]*b[c*4]+a[4+i]*b[c*4+1]+a[8+i]*b[c*4+2]+a[12+i]*b[c*4+3];return r;}
 function translate(m,x,y,z){for(let i=0;i<4;i++)m[12+i]+=m[i]*x+m[4+i]*y+m[8+i]*z;return m;}
 function rotateX(m,t){const s=Math.sin(t),c=Math.cos(t);for(let i=0;i<4;i++){const a=m[4+i],b=m[8+i];m[4+i]=a*c+b*s;m[8+i]=b*c-a*s;}return m;}
 function rotateY(m,t){const s=Math.sin(t),c=Math.cos(t);for(let i=0;i<4;i++){const a=m[i],b=m[8+i];m[i]=a*c-b*s;m[8+i]=a*s+b*c;}return m;}
 function rotateZ(m,t){const s=Math.sin(t),c=Math.cos(t);for(let i=0;i<4;i++){const a=m[i],b=m[4+i];m[i]=a*c+b*s;m[4+i]=b*c-a*s;}return m;}
 function scale(m,x,y,z){for(let i=0;i<4;i++){m[i]*=x;m[4+i]*=y;m[8+i]*=z;}return m;}
 function perspective(fov,aspect,near=.1,far=1000){if(!(fov>0&&fov<Math.PI&&aspect>0&&near>0&&far>near))throw Error('无效透视投影参数');const f=1/Math.tan(fov/2),m=new Float32Array(16);m[0]=f/aspect;m[5]=f;m[10]=(far+near)/(near-far);m[11]=-1;m[14]=2*far*near/(near-far);return m;}
 // 短边适配：竖屏时扩大垂直视野，保持横向主体完整。
 function fitPerspective(fov,aspect,near=.1,far=1000){const m=perspective(fov,aspect,near,far),fit=Math.min(1,aspect);m[0]*=fit;m[5]*=fit;return m;}
 // object-fit:contain 时，真实图像范围并不等于 canvas CSS 边界。
 function viewportRect(canvas){const r=canvas.getBoundingClientRect();if(canvas.style.objectFit!=='contain'||!canvas.width||!canvas.height)return r;const k=Math.min(r.width/canvas.width,r.height/canvas.height),width=Math.min(r.width,canvas.width*k),height=Math.min(r.height,canvas.height*k);return {left:r.left+(r.width-width)/2,top:r.top+(r.height-height)/2,width,height};}
 function transform(v,m){return [0,1,2,3].map(i=>v[0]*m[i]+v[1]*m[4+i]+v[2]*m[8+i]+v[3]*m[12+i]);}
 function view(x,y,d){return rotateY(rotateX(translate(identity(),0,0,-d),x),y);}
 function focal(deg){return 1/Math.tan(deg*Math.PI/360);}
 function drag(x,y,dx,dy,{verticalSign=1,sensitivity=.005}={}){return {x:clamp(x+dy*sensitivity*verticalSign,-Math.PI/2,Math.PI/2),y:y+dx*sensitivity};}
 function wheelDelta(e){return e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?Math.max(1,window.innerHeight||800):1);}
 function zoom(v,delta,min=.3,max=3){return clamp(v*Math.exp(clamp(-delta,-300,300)*.0015),min,max);}
 // 动态几何缓冲：容量按 2 的幂增长；VAO 仅初始化一次。调用者仍负责更新动态数据。
 function stream(gl,sizes){const vao=gl.createVertexArray(),buffers=sizes.map(()=>gl.createBuffer());let capacity=0;gl.bindVertexArray(vao);sizes.forEach((size,i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,buffers[i]);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,0,0);});return {vao,buffers,get capacity(){return capacity;},reserve(n){if(!Number.isSafeInteger(n)||n<0||n>2000000)throw Error('无效顶点数量');if(n<=capacity)return;capacity=2**Math.ceil(Math.log2(Math.max(1,n)));sizes.forEach((s,i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,buffers[i]);gl.bufferData(gl.ARRAY_BUFFER,capacity*s*4,gl.DYNAMIC_DRAW);});},upload(i,data,n){if(!(data instanceof Float32Array)||data.length<n*sizes[i]||n>capacity)throw Error('顶点属性数据不足');gl.bindBuffer(gl.ARRAY_BUFFER,buffers[i]);gl.bufferSubData(gl.ARRAY_BUFFER,0,data.subarray(0,n*sizes[i]));},bind(){gl.bindVertexArray(vao);},dispose(){buffers.forEach(b=>gl.deleteBuffer(b));gl.deleteVertexArray(vao);}};}
 function material(gl,mode='add'){if(mode==='opaque'){gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);}else{gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,mode==='add'?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);if(mode==='solid')gl.enable(gl.DEPTH_TEST);else gl.disable(gl.DEPTH_TEST);gl.depthMask(mode==='solid');}}
 function texture2D(gl,source){const t=gl.createTexture();try{gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);}finally{gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);}gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;}catch(e){gl.deleteTexture(t);throw e;}}
 function hsl(h,s,l){h=((h%1)+1)%1;const f=n=>{const k=(n+h*12)%12;return l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1));};return [f(0),f(8),f(4)];}
 const quad=()=>({vertices:new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),indices:new Uint16Array([0,1,2,0,2,3])});
 window.StudioGraphics=Object.freeze({clamp,identity,multiply,translate,rotateX,rotateY,rotateZ,scale,perspective,fitPerspective,viewportRect,transform,view,focal,drag,zoom,wheelDelta,stream,material,texture2D,hsl,quad});
})();
