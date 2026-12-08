/* 教学说明 6.5 · 微缩庭院 · DOF
 * 原理：根据线性深度与焦平面距离计算弥散圆，使用邻域采样近似镜头失焦。
 * 阅读重点：CoC / depth
 * 验证：焦平面附近保持清晰，前后物体随光圈调节虚化。
 */
'use strict';
const L=Lab(),P=Pass(L),A=Advanced(L,P),{orbit,run,control,select}=L;
const mode=select('显示通道',['景深合成','原始场景','弥散圆 CoC','线性深度']),focus=control('焦平面距离',2,25,.25,8),aperture=control('光圈强度',0,4,.1,2.3),maxBlur=control('最大模糊半径（像素）',2,22,1,14);
const dof=P.shader(A.header+A.reconstruct+`uniform sampler2D colorTex;uniform vec2 res;uniform float focus,aperture,maxBlur,mode;float coc(float z){return clamp((z-focus)/max(z,.1)*aperture,-1.,1.);}void main(){float z=linearDepth(uv,texture(depthTex,uv).r),c=coc(z);vec3 base=texture(colorTex,uv).rgb;if(mode==1.){frag=vec4(base,1);return;}if(mode==2.){frag=vec4(max(-c,0.),1.-abs(c),max(c,0.),1.);return;}float r=abs(c)*maxBlur;vec3 sum=base;float w=1.;for(int i=0;i<32;i++){float f=(float(i)+.5)/32.,a=float(i)*2.399963;vec2 off=vec2(cos(a),sin(a))*sqrt(f)*r/res,p=uv+off;float zz=linearDepth(p,texture(depthTex,p).r);float cc=abs(coc(zz))*maxBlur;float weight=smoothstep(length(off*res)-1.,length(off*res)+1.,cc+1.);if(zz>z+.2)weight*=.25;sum+=texture(colorTex,p).rgb*weight;w+=weight;}frag=vec4(sum/w,1.);}`);
run(()=>{const b=A.getG(),cam=orbit(10,[0,1,-2]);A.geometry(b,cam,A.scene(0,'valley'));if(mode()==='线性深度')A.showDepth(b);else P.full(dof,A.textures(b),{...A.values(cam),focus:focus(),aperture:aperture(),maxBlur:maxBlur(),mode:['景深合成','原始场景','弥散圆 CoC'].indexOf(mode())});return `DOF · 焦距 ${focus().toFixed(2)} · 红近景 / 蓝远景 CoC · ${mode()}`;});
