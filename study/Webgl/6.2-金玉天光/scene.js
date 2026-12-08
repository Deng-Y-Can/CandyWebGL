/* 教学说明 6.2 · 金玉天光 · IBL
 * 原理：将环境贴图作为入射光源，对漫反射半球与镜面 GGX 分布采样积分。
 * 阅读重点：samplerCube / GGX
 * 验证：粗糙度改变反射清晰度，环境亮度影响各材质。
 */
'use strict';
const L=Lab(),P=Pass(L),{gl,program,V,object,mat,ball,orbit,run,control,select,clear,use,sampler,uniform,jade,gold,red}=L;
const rough=control('中央球粗糙度',.06,1,.02,.35),metal=control('金属度',0,1,.02,.8),power=control('环境亮度',.1,3,.1,1.3),mode=select('光照分量',['漫反射 + 镜面','仅漫反射','仅镜面反射','环境方向采样']);
// Procedural six-face radiance map, with softbox light sources. RGB8 stores radiance / 4.
const env=gl.createTexture();gl.bindTexture(gl.TEXTURE_CUBE_MAP,env);const size=64;
function direction(face,u,v){return L.norm([[1,-v,-u],[-1,-v,u],[u,1,v],[u,-1,-v],[u,-v,1],[-u,-v,-1]][face]);}
const lights=[L.norm([-1,1,.6]),L.norm([.7,.8,-1])];
for(let face=0;face<6;face++){let data=new Uint8Array(size*size*4);for(let y=0;y<size;y++)for(let x=0;x<size;x++){let n=direction(face,2*(x+.5)/size-1,2*(y+.5)/size-1),a=Math.max(n[1],0),c=[.12+.4*a,.18+.48*a,.25+.54*a];for(let i=0;i<2;i++){let l=lights[i],d=n.reduce((s,v,j)=>s+v*l[j],0),w=Math.pow(Math.max(d,0),45)*3;for(let j=0;j<3;j++)c[j]+=w*(i===0?[1,.82,.58]:[.4,.7,1])[j];}let k=4*(y*size+x);data.set([...c.map(v=>Math.min(255,Math.round(v*255/4))),255],k);}gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+face,0,gl.RGBA8,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,data);}
for(let p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_CUBE_MAP,p,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
const p=program(V,`#version 300 es
precision highp float;in vec3 vWorld,vNormal;uniform samplerCube env;uniform vec3 uEye,uColor;uniform float roughness,metallic,power,mode;out vec4 frag;
const float PI=3.14159265;vec3 rad(vec3 d){return texture(env,d).rgb*4.;}vec3 basis(vec3 n,vec3 q){vec3 t=normalize(cross(abs(n.y)>.99?vec3(1,0,0):vec3(0,1,0),n));return t*q.x+cross(n,t)*q.y+n*q.z;}vec3 fresnel(float v,vec3 f){return f+(1.-f)*pow(1.-v,5.);}float smith(float nv,float a){float a2=a*a;return 2.*nv/max(nv+sqrt(a2+(1.-a2)*nv*nv),.0001);}
void main(){vec3 N=normalize(vNormal),Vv=normalize(uEye-vWorld),f0=mix(vec3(.04),uColor,metallic),diff=vec3(0),spec=vec3(0);float nv=max(dot(N,Vv),.001),a=roughness*roughness;for(int i=0;i<32;i++){float u=(float(i)+.5)/32.,phi=2.*PI*fract(float(i)*.61803398875);vec3 h=basis(N,vec3(cos(phi)*sqrt(u),sin(phi)*sqrt(u),sqrt(1.-u)));diff+=rad(h);float ct=sqrt((1.-u)/(1.+(a*a-1.)*u)),st=sqrt(max(0.,1.-ct*ct));vec3 H=basis(N,vec3(cos(phi)*st,sin(phi)*st,ct)),Ll=reflect(-Vv,H);float nl=max(dot(N,Ll),0.),nh=max(dot(N,H),.001),vh=max(dot(Vv,H),0.);if(nl>0.)spec+=rad(Ll)*fresnel(vh,f0)*smith(nv,a)*smith(nl,a)*vh/max(nh*nv,.001);}
vec3 d=diff/32.*uColor*(1.-metallic)*(1.-fresnel(nv,f0)),s=spec/32.,c=mode<.5?d+s:mode<1.5?d:mode<2.5?s:rad(reflect(-Vv,N));c*=power;frag=vec4(pow(c/(1.+c),vec3(1./2.2)),1.);}`);
const sky=P.shader(`#version 300 es
precision highp float;in vec2 uv;uniform samplerCube env;uniform mat4 invVP;uniform vec3 eye;uniform float power;out vec4 frag;void main(){vec4 q=invVP*vec4(uv*2.-1.,1.,1.);vec3 c=texture(env,normalize(q.xyz/q.w-eye)).rgb*4.*power;frag=vec4(pow(c/(1.+c),vec3(1./2.2)),1.);}`);
const skyVAO=gl.createVertexArray();
run(()=>{let cam=orbit(7.5,[0,1,0]);gl.bindFramebuffer(gl.FRAMEBUFFER,null);clear(); // draw sky first, then spheres with depth enabled
 gl.disable(gl.DEPTH_TEST);gl.depthMask(false);use(sky);sampler(sky,'env',0,env,gl.TEXTURE_CUBE_MAP);uniform(sky,'invVP',L.M.inverse(cam.vp));uniform(sky,'eye',cam.eye);uniform(sky,'power',power());gl.bindVertexArray(skyVAO);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
 use(p);sampler(p,'env',0,env,gl.TEXTURE_CUBE_MAP);for(let i=0;i<3;i++)object(ball,mat([(i-1)*1.85,1,0],[0,0,0],[1.65,1.65,1.65]),[jade,gold,red][i],cam,p,{roughness:[.10,rough(),.85][i],metallic:metal(),power:power(),mode:['漫反射 + 镜面','仅漫反射','仅镜面反射','环境方向采样'].indexOf(mode())});return 'IBL · 每像素 32 个余弦样本 + 32 个 GGX 样本 · 程序化环境（非预积分 LUT）';});
