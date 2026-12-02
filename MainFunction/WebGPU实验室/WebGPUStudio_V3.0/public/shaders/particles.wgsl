struct Particle { position: vec4<f32>, velocity: vec4<f32> };
struct Params { dt: f32, gravity: f32, extent: f32, count: u32 };
struct View { vp: mat4x4<f32>, viewport: vec2<f32>, size: f32, extent: f32 };
@group(0) @binding(0) var<storage,read_write> particles: array<Particle>;
@group(0) @binding(1) var<uniform> params: Params;
@compute @workgroup_size(128)
fn simulate(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i=gid.x;
  if(i>=params.count){return;}
  var p=particles[i];
  var v=p.velocity.xyz;
  var x=p.position.xyz;
  v.y+=params.gravity*params.dt;
  v*=exp(-0.08*params.dt);
  x+=v*params.dt;
  for(var k:u32=0u;k<3u;k++){
    if(x[k]<-params.extent){x[k]=-params.extent;v[k]=abs(v[k])*0.85;}
    if(x[k]>params.extent){x[k]=params.extent;v[k]=-abs(v[k])*0.85;}
  }
  particles[i].position=vec4<f32>(x,1.0);
  particles[i].velocity=vec4<f32>(v,p.velocity.w);
}
// Separate read-only storage binding for the render pipeline.
@group(1) @binding(0) var<storage,read> drawParticles: array<Particle>;
@group(1) @binding(1) var<uniform> view: View;
struct Out { @builtin(position) position: vec4<f32>, @location(0) uv: vec2<f32>, @location(1) color: vec3<f32> };
@vertex fn particleVertex(@builtin(vertex_index) vi: u32,@builtin(instance_index) ii: u32)->Out{
  let corners=array<vec2<f32>,6>(vec2<f32>(-1.0,-1.0),vec2<f32>(1.0,-1.0),vec2<f32>(-1.0,1.0),vec2<f32>(-1.0,1.0),vec2<f32>(1.0,-1.0),vec2<f32>(1.0,1.0));
  let p=drawParticles[ii];let c=corners[vi];var o:Out;
  let pos=view.vp*p.position;
  o.position=vec4<f32>(pos.xy+c*view.size*2.0/view.viewport*pos.w,pos.zw);
  o.uv=c;
  let speed=clamp(length(p.velocity.xyz)/5.0,0.0,1.0);
  o.color=mix(vec3<f32>(0.15,0.65,1.0),vec3<f32>(1.0,0.65,0.23),speed);
  return o;
}
@fragment fn particleFragment(v:Out)->@location(0) vec4<f32>{
  let r=length(v.uv);if(r>1.0){discard;}
  return vec4<f32>(v.color,0.82*(1.0-smoothstep(0.65,1.0,r)));
}
