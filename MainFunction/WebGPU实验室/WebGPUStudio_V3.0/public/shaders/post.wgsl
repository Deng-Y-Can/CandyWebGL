struct Settings { effects:vec4<f32>, camera:vec4<f32>, extra:vec4<f32> }; // exposure, bloom, ao, tone mode; near far ortho oit
@group(0) @binding(0) var colorTex:texture_2d<f32>;
@group(0) @binding(1) var accumTex:texture_2d<f32>;
@group(0) @binding(2) var revealTex:texture_2d<f32>;
@group(0) @binding(3) var depthTex:texture_depth_2d;
@group(0) @binding(4) var<uniform> s:Settings;
@vertex fn vs(@builtin(vertex_index) i:u32)->@builtin(position) vec4<f32>{let p=array<vec2<f32>,3>(vec2<f32>(-1,-1),vec2<f32>(3,-1),vec2<f32>(-1,3));return vec4<f32>(p[i],0,1);}
fn coord(p:vec2<i32>)->vec2<i32>{return clamp(p,vec2<i32>(0),vec2<i32>(textureDimensions(colorTex))-vec2<i32>(1));}
fn linearDepth(d:f32)->f32{let n=s.camera.x;let f=s.camera.y;return select(n*f/max(f-d*(f-n),.000001),mix(n,f,d),s.camera.z>0.5);}
fn aoAt(p:vec2<i32>)->f32{
 let d=textureLoad(depthTex,p,0);if(d>=.999999||s.effects.z<=0.0){return 1.0;}let z=linearDepth(d);let radius=max(z*.08,.02);var occ=0.0;
 let offsets=array<vec2<i32>,8>(vec2<i32>(1,0),vec2<i32>(-1,0),vec2<i32>(0,1),vec2<i32>(0,-1),vec2<i32>(1,1),vec2<i32>(-1,-1),vec2<i32>(1,-1),vec2<i32>(-1,1));
 for(var i=0u;i<8u;i++){let v=textureLoad(depthTex,coord(p+offsets[i]*i32(s.extra.x)),0);let delta=z-linearDepth(v);occ+=smoothstep(radius*.025,radius*.2,delta)*(1.0-smoothstep(radius*.3,radius,delta));}
 return clamp(1.0-occ/8.0*s.effects.z,0.15,1.0);
}
fn composite(p:vec2<i32>)->vec3<f32>{let opaque=textureLoad(colorTex,p,0).rgb*aoAt(p);if(s.camera.w<.5){return opaque;}let a=textureLoad(accumTex,p,0);let reveal=clamp(textureLoad(revealTex,p,0).r,0.0,1.0);return mix(a.rgb/max(a.a,.00001),opaque,reveal);}
fn srgb(x:vec3<f32>)->vec3<f32>{let c=max(x,vec3<f32>(0));return select(1.055*pow(c,vec3<f32>(1.0/2.4))-vec3<f32>(.055),c*12.92,c<=vec3<f32>(.0031308));}
@fragment fn fs(@builtin(position) pos:vec4<f32>)->@location(0) vec4<f32>{let p=vec2<i32>(pos.xy);var c=composite(p);if(s.effects.y>0.0){var bloom=vec3<f32>(0);for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){let q=coord(p+vec2<i32>(x,y)*3);bloom+=max(composite(q)-vec3<f32>(s.extra.y),vec3<f32>(0));}}c+=bloom/9.0*s.effects.y;}c=max(c*s.effects.x,vec3<f32>(0));if(s.effects.w>1.5){c=clamp((c*(2.51*c+vec3<f32>(.03)))/(c*(2.43*c+vec3<f32>(.59))+vec3<f32>(.14)),vec3<f32>(0),vec3<f32>(1));}else if(s.effects.w>.5){c=c/(vec3<f32>(1)+c);}return vec4<f32>(clamp(srgb(c),vec3<f32>(0),vec3<f32>(1)),1);}
