struct Node { lo:vec4f, hi:vec4f, info:vec4u };
struct Triangle { a:vec4f,b:vec4f,c:vec4f,color:vec4f,material:vec4f,uv01:vec4f,uv2layer:vec4f,n0:vec4f,n1:vec4f,n2:vec4f };
struct Params { invVP:mat4x4f, light:vec4f, settings:vec4u, clip:vec4f, opts:vec4f };
struct Hit { t:f32, index:u32, bary:vec2f };
@group(0) @binding(0) var<storage,read> nodes:array<Node>;
@group(0) @binding(1) var<storage,read> triangles:array<Triangle>;
@group(0) @binding(2) var<storage,read_write> accum:array<vec4f>;
@group(0) @binding(3) var outImage:texture_storage_2d<rgba8unorm,write>;
@group(0) @binding(4) var<uniform> p:Params;
@group(0) @binding(5) var atlas:texture_2d_array<f32>;
@group(0) @binding(6) var atlasSampler:sampler;
fn wrapCoord(x:f32,mode:u32)->f32 {if(mode==1u){return clamp(x,0.0,1.0);}if(mode==2u){return 1.0-abs(fract(x*0.5)*2.0-1.0);}return fract(x);}
fn texel(t:Triangle,b:vec2f)->vec4f {let uv=t.uv01.xy*(1.0-b.x-b.y)+t.uv01.zw*b.x+t.uv2layer.xy*b.y;let m=u32(t.uv2layer.w);return textureSampleLevel(atlas,atlasSampler,vec2f(wrapCoord(uv.x,m%3u),wrapCoord(uv.y,m/3u)),i32(t.uv2layer.z),0.0);}
fn boxHit(n:Node,o:vec3f,d:vec3f,maxT:f32)->bool {
 var near=0.0;var far=maxT;
 for(var k=0u;k<3u;k++){if(abs(d[k])<1e-9){if(o[k]<n.lo[k]||o[k]>n.hi[k]){return false;}}else{let a=(n.lo[k]-o[k])/d[k];let b=(n.hi[k]-o[k])/d[k];near=max(near,min(a,b));far=min(far,max(a,b));}}
 return far>=near;
}
fn triHit(t:Triangle,o:vec3f,d:vec3f)->vec3f {let e=t.b.xyz-t.a.xyz;let g=t.c.xyz-t.a.xyz;let q=cross(d,g);let det=dot(e,q);if(abs(det)<1e-9){return vec3f(-1.0);}let s=o-t.a.xyz;let u=dot(s,q)/det;let r=cross(s,e);let v=dot(d,r)/det;let dist=dot(g,r)/det;if(u<0.0||v<0.0||u+v>1.0||dist<=0.00001){return vec3f(-1.0);}if(p.opts.x>0.5&&dot(p.clip,vec4f(o+d*dist,1.0))<0.0){return vec3f(-1.0);}if(t.material.z>=0.0&&texel(t,vec2f(u,v)).a*t.material.w<t.material.z){return vec3f(-1.0);}return vec3f(dist,u,v);}
fn trace(o:vec3f,d:vec3f,limit:f32)->Hit {
 var stack:array<u32,64>;stack[0]=0u;var sp=1u;var h=Hit(limit,0xffffffffu,vec2f(0));
 loop {if(sp==0u){break;}sp-=1u;let n=nodes[stack[sp]];if(!boxHit(n,o,d,h.t)){continue;}if(n.info.z==0u){stack[sp]=n.info.x;stack[sp+1u]=n.info.y;sp+=2u;}else{for(var i=n.info.x;i<n.info.x+n.info.y;i++){let t=triHit(triangles[i],o,d);if(t.x>0.0&&t.x<h.t){h=Hit(t.x,i,t.yz);}}}}
 return h;
}
fn random(s:ptr<function,u32>)->f32{*s=(*s)*1664525u+1013904223u;return f32((*s)>>8u)/16777216.0;}
fn sky(d:vec3f)->vec3f{return mix(vec3f(.12,.14,.18),vec3f(.48,.65,.9),clamp(d.y*.5+.5,0.0,1.0));}
fn hemisphere(n:vec3f,s:ptr<function,u32>)->vec3f{let phi=6.2831853*random(s);let u=random(s);let t=normalize(cross(select(vec3f(0,1,0),vec3f(1,0,0),abs(n.y)>.95),n));let b=cross(n,t);return normalize(t*cos(phi)*sqrt(u)+b*sin(phi)*sqrt(u)+n*sqrt(1.0-u));}
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) id:vec3u){
 let w=p.settings.x;let h=p.settings.y;if(id.x>=w||id.y>=h){return;}let pixel=id.y*w+id.x;var seed=(pixel+1u)*747796405u+(p.settings.z+1u)*2891336453u;
 let ndc=vec2f((f32(id.x)+random(&seed))*2.0/f32(w)-1.0,1.0-(f32(id.y)+random(&seed))*2.0/f32(h));let near=p.invVP*vec4f(ndc,0,1);let far=p.invVP*vec4f(ndc,1,1);var o=near.xyz/near.w;var d=normalize(far.xyz/far.w-o);var radiance=vec3f(0);var weight=vec3f(1);
 for(var bounce=0u;bounce<p.settings.w;bounce++){let hit=trace(o,d,1e30);if(hit.index==0xffffffffu){radiance+=weight*sky(d);break;}let t=triangles[hit.index];var gn=normalize(cross(t.b.xyz-t.a.xyz,t.c.xyz-t.a.xyz));if(dot(gn,d)>0.0){gn=-gn;}var n=t.n0.xyz*(1.0-hit.bary.x-hit.bary.y)+t.n1.xyz*hit.bary.x+t.n2.xyz*hit.bary.y;if(length(n)<0.00001){n=gn;}else{n=normalize(n);if(dot(n,gn)<0.0){n=-n;}}let pos=o+d*hit.t;let base=clamp(t.color.rgb*texel(t,hit.bary).rgb,vec3f(0),vec3f(1));if(t.material.y>.5){radiance+=weight*base;break;}
 let light=normalize(p.light.xyz);let ndl=max(dot(n,light),0.0);if(ndl>0.0){let shadow=trace(pos+gn*0.0002,light,1e30);if(shadow.index==0xffffffffu){radiance+=weight*base*(1.0-t.color.a)*ndl*p.light.w*.3183099;}}
 let diffuse=hemisphere(n,&seed);let reflection=reflect(d,n);let metal=clamp(t.color.a,0.0,1.0);if(random(&seed)<metal){d=normalize(mix(reflection,diffuse,t.material.x*t.material.x));if(dot(d,n)<=0.0){d=diffuse;}}else{d=diffuse;}weight*=base;o=pos+gn*.0002;
 }
 let count=f32(p.settings.z);var avg=radiance;if(p.settings.z>0u){avg=(accum[pixel].rgb*count+radiance)/(count+1.0);}accum[pixel]=vec4f(avg,1);let mapped=avg/(vec3f(1)+avg);textureStore(outImage,vec2i(id.xy),vec4f(pow(clamp(mapped,vec3f(0),vec3f(1)),vec3f(1.0/2.2)),1));
}
