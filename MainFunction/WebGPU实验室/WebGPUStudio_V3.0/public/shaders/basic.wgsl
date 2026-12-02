struct ObjectUniform {
  mvp: mat4x4<f32>,
  normalMatrix: mat4x4<f32>,
  model: mat4x4<f32>,
  lightVP: mat4x4<f32>,
  color: vec4<f32>,
  material: vec4<f32>, // metallic, roughness, opacity, cutoff
  eye: vec4<f32>,
  light: vec4<f32>, // direction towards light, intensity
  ambient: vec4<f32>, // intensity, shadow strength, unused, unused
  flags: vec4<u32>, // ID, shaded, alpha mode, receive shadow
  clipPlane: vec4<f32>, // world dot(n,p)+d < 0 discarded; ambient.z enables
};
@group(0) @binding(0) var<uniform> u: ObjectUniform;
@group(0) @binding(1) var baseMap: texture_2d<f32>;
@group(0) @binding(2) var baseSampler: sampler;
@group(0) @binding(3) var mrMap: texture_2d<f32>;
@group(0) @binding(4) var mrSampler: sampler;
@group(0) @binding(5) var normalMap: texture_2d<f32>;
@group(0) @binding(6) var normalSampler: sampler;
@group(1) @binding(2) var envMap: texture_2d<f32>;
@group(1) @binding(3) var envSampler: sampler;
@group(1) @binding(0) var shadowMap: texture_depth_2d;
@group(1) @binding(1) var shadowSampler: sampler_comparison;
struct VertexIn {
  @location(0) position: vec3<f32>, @location(1) normal: vec3<f32>,
  @location(2) color: vec3<f32>, @location(3) uv: vec2<f32>,
};
struct VertexOut {
  @builtin(position) position: vec4<f32>,
  @location(0) normal: vec3<f32>, @location(1) color: vec3<f32>,
  @location(2) uv: vec2<f32>, @location(3) world: vec3<f32>,
  @location(4) shadow: vec4<f32>,
};
@vertex fn vsMain(v: VertexIn) -> VertexOut {
  var o: VertexOut;
  o.position = u.mvp * vec4<f32>(v.position, 1.0);
  o.world = (u.model * vec4<f32>(v.position, 1.0)).xyz;
  o.normal = (u.normalMatrix * vec4<f32>(v.normal, 0.0)).xyz;
  o.color = v.color; o.uv = v.uv;
  o.shadow = u.lightVP * vec4<f32>(o.world, 1.0);
  return o;
}
struct InstanceIn {
  @location(4) m0: vec4<f32>, @location(5) m1: vec4<f32>,
  @location(6) m2: vec4<f32>, @location(7) m3: vec4<f32>,
  @location(8) n0: vec4<f32>, @location(9) n1: vec4<f32>,
  @location(10) n2: vec4<f32>, @location(11) n3: vec4<f32>,
};
@vertex fn vsInstanced(v: VertexIn, i: InstanceIn) -> VertexOut {
  var o: VertexOut;
  let model = mat4x4<f32>(i.m0,i.m1,i.m2,i.m3);
  let normalMatrix = mat4x4<f32>(i.n0,i.n1,i.n2,i.n3);
  let world = model * vec4<f32>(v.position,1.0);
  o.position = u.mvp * world;
  o.world = world.xyz;
  o.normal = (normalMatrix * vec4<f32>(v.normal,0.0)).xyz;
  o.color = v.color; o.uv = v.uv;
  o.shadow = u.lightVP * world;
  return o;
}
@vertex fn vsShadow(v: VertexIn) -> VertexOut {
  var o = vsMainInternal(v);
  return o;
}
fn vsMainInternal(v: VertexIn) -> VertexOut {
  var o: VertexOut;
  o.world = (u.model * vec4<f32>(v.position,1.0)).xyz;
  o.position = u.lightVP * vec4<f32>(o.world,1.0);
  o.normal = v.normal; o.color = v.color; o.uv = v.uv; o.shadow = o.position;
  return o;
}
fn srgbToLinear(c: vec3<f32>) -> vec3<f32> {
  let v = clamp(c, vec3<f32>(0.0), vec3<f32>(1.0));
  return select(pow((v + vec3<f32>(0.055)) / 1.055, vec3<f32>(2.4)), v / 12.92, v <= vec3<f32>(0.04045));
}
fn linearToSrgb(c: vec3<f32>) -> vec3<f32> {
  let v = max(c, vec3<f32>(0.0));
  return select(1.055 * pow(v, vec3<f32>(1.0/2.4)) - vec3<f32>(0.055), v * 12.92, v <= vec3<f32>(0.0031308));
}
fn clipped(p: vec3<f32>) -> bool { return u.ambient.z > 0.5 && dot(u.clipPlane.xyz,p)+u.clipPlane.w < 0.0; }
fn alphaValue(a: f32) -> f32 {
  if (u.flags.z == 0u) { return 1.0; }
  return clamp(a * u.material.z * u.color.a, 0.0, 1.0);
}
fn safeNormal(v: vec3<f32>) -> vec3<f32> {return v / max(length(v), 0.000001);}
fn shadowVisibility(s: vec4<f32>, ndl: f32) -> f32 {
  let p = s.xyz / s.w;
  let uv = p.xy * vec2<f32>(0.5,-0.5) + vec2<f32>(0.5);
  if (u.flags.w == 0u || p.z < 0.0 || p.z > 1.0 || any(uv < vec2<f32>(0.0)) || any(uv > vec2<f32>(1.0))) { return 1.0; }
  let pixel = 1.0 / vec2<f32>(textureDimensions(shadowMap));
  let bias = max(0.00035, 0.0015*(1.0-ndl));
  var sum = 0.0;
  for(var y = -1; y <= 1; y++) { for(var x = -1; x <= 1; x++) {
    sum += textureSampleCompareLevel(shadowMap, shadowSampler, clamp(uv+vec2<f32>(f32(x),f32(y))*pixel,vec2<f32>(0.0),vec2<f32>(1.0)), p.z-bias);
  }}
  return mix(1.0, sum/9.0, u.ambient.y);
}
fn environment(dir:vec3<f32>,level:f32)->vec3<f32>{let d=safeNormal(dir);let uv=vec2<f32>(atan2(d.z,d.x)/6.2831853+0.5,acos(clamp(d.y,-1.0,1.0))/3.14159265);return textureSampleLevel(envMap,envSampler,uv,level).rgb;}
fn shade(v: VertexOut, front: bool) -> vec4<f32> {
  let tex = textureSample(baseMap,baseSampler,v.uv);
  let mr = textureSample(mrMap,mrSampler,v.uv);
  let normalTex=textureSample(normalMap,normalSampler,v.uv).xyz*2.0-vec3<f32>(1.0);
  let dx=dpdx(v.world);let dy=dpdy(v.world);let du=dpdx(v.uv);let dv=dpdy(v.uv);let det=du.x*dv.y-du.y*dv.x;
  let alpha = alphaValue(tex.a);
  if (clipped(v.world)) { discard; }
  if (u.flags.z == 1u && alpha < u.material.w) { discard; }
  if (u.flags.z == 2u && alpha <= 0.001) { discard; }
  let base = max(vec3<f32>(0.0), srgbToLinear(u.color.rgb)*v.color*tex.rgb);
  var result = base;
  if (u.flags.y != 0u) {
    let n = safeNormal(v.normal) * select(-1.0,1.0,front);
    // Face orientation can differ from supplied vertex normals (double-sided geometry).
    let vv = safeNormal(u.eye.xyz-v.world);
    var nn = select(-n,n,dot(n,vv)>=0.0);
    if(abs(det)>0.00000001 && u.ambient.w>0.0){let rawT=(dx*dv.y-dy*du.y)*sign(det);let rawB=(dy*du.x-dx*dv.x)*sign(det);let t=safeNormal(rawT-nn*dot(nn,rawT));let b=safeNormal(cross(nn,t))*select(-1.0,1.0,dot(cross(nn,t),rawB)>=0.0);let q=vec3<f32>(normalTex.xy*u.ambient.w,normalTex.z);nn=safeNormal(t*q.x+b*q.y+nn*q.z);}
    let l = safeNormal(u.light.xyz);
    let h = safeNormal(vv+l);
    let nv = max(dot(nn,vv),0.0001); let nl=max(dot(nn,l),0.0);
    let nh=max(dot(nn,h),0.0); let vh=max(dot(vv,h),0.0);
    let metal=clamp(u.material.x*mr.b,0.0,1.0);
    let rough=clamp(u.material.y*mr.g,0.045,1.0);
    let a=rough*rough; let a2=a*a;
    let d=a2/(3.14159265*pow(nh*nh*(a2-1.0)+1.0,2.0));
    let k=pow(rough+1.0,2.0)/8.0;
    let g=(nv/(nv*(1.0-k)+k))*(nl/(nl*(1.0-k)+k));
    let f0=mix(vec3<f32>(0.04),base,metal);
    let f=f0+(vec3<f32>(1.0)-f0)*pow(1.0-vh,5.0);
    let spec=d*g*f/max(4.0*nv*nl,0.0001);
    let diffuse=(vec3<f32>(1.0)-f)*(1.0-metal)*base/3.14159265;
    result = (diffuse+spec)*u.light.w*nl*shadowVisibility(v.shadow,nl) + base*u.ambient.x*(1.0-0.6*metal);
    if(u.eye.w>0.0){let maxMip=f32(textureNumLevels(envMap)-1u);let ir=environment(nn,maxMip*0.85);let refl=environment(reflect(-vv,nn),rough*maxMip);let fe=f0+(vec3<f32>(1.0)-f0)*pow(1.0-nv,5.0);result+=u.eye.w*(ir*base*(1.0-metal)*(vec3<f32>(1.0)-fe)+refl*fe*(1.0-0.5*rough));}
  }
  return vec4<f32>(min(max(result,vec3<f32>(0)),vec3<f32>(60000)),select(1.0,alpha,u.flags.z==2u));
}
@fragment fn fsMain(v:VertexOut,@builtin(front_facing) front:bool)->@location(0) vec4<f32>{return shade(v,front);}
struct OITOut { @location(0) accum:vec4<f32>, @location(1) reveal:vec4<f32> };
@fragment fn fsOIT(v:VertexOut,@builtin(front_facing) front:bool)->OITOut{let c=shade(v,front);let a=c.a;let weight=clamp((0.15+pow(1.0-v.position.z,3.0))*a*3.0,0.02,3.0);return OITOut(vec4<f32>(min(c.rgb,vec3<f32>(64))*a*weight,a*weight),vec4<f32>(a));}
struct PickOut { @location(0) id: u32, @location(1) depth: f32 };
@fragment fn fsPick(v: VertexOut) -> PickOut {
  let alpha=alphaValue(textureSample(baseMap,baseSampler,v.uv).a);
  if ((u.flags.z==1u && alpha<u.material.w)||(u.flags.z==2u && alpha<=0.01)) {discard;}
  if (clipped(v.world)) { discard; }
  return PickOut(u.flags.x,v.position.z);
}
@fragment fn fsShadow(v: VertexOut) {
  let alpha=alphaValue(textureSample(baseMap,baseSampler,v.uv).a);
  if (clipped(v.world) || (u.flags.z==1u && alpha<u.material.w)) {discard;}
}
