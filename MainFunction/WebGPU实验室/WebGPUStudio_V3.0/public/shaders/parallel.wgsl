struct Params { count: u32, mode: u32, factor: f32, pad: u32 };
@group(0) @binding(0) var<storage,read> a: array<f32>;
@group(0) @binding(1) var<storage,read> b: array<f32>;
@group(0) @binding(2) var<storage,read_write> output: array<f32>;
@group(0) @binding(3) var<uniform> params: Params;
@group(0) @binding(4) var<storage,read_write> partial: array<f32>;
var<workgroup> sums: array<f32,128>;
@compute @workgroup_size(128)
fn parallel(@builtin(global_invocation_id) gid:vec3<u32>,@builtin(local_invocation_id) lid:vec3<u32>,@builtin(workgroup_id) wid:vec3<u32>){
  var v=0.0;
  if(gid.x<params.count){
    if(params.mode==0u){v=a[gid.x]+b[gid.x];}
    else if(params.mode==1u){v=a[gid.x]*b[gid.x];}
    else{v=a[gid.x]*params.factor;}
    output[gid.x]=v;
  }
  sums[lid.x]=v;workgroupBarrier();
  for(var stride=64u;stride>0u;stride=stride/2u){
    if(lid.x<stride){sums[lid.x]+=sums[lid.x+stride];}
    workgroupBarrier();
  }
  if(lid.x==0u){partial[wid.x]=sums[0];}
}
