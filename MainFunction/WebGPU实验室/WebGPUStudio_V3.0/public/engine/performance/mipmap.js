const code=`
struct Out { @builtin(position) position: vec4<f32>, @location(0) uv: vec2<f32>, };
@vertex fn vertexMain(@builtin(vertex_index) i:u32)->Out {
  var p=array<vec2<f32>,3>(vec2<f32>(-1.0,-1.0),vec2<f32>(3.0,-1.0),vec2<f32>(-1.0,3.0));
  var o:Out; o.position=vec4<f32>(p[i],0.0,1.0);o.uv=vec2<f32>((p[i].x+1.0)*0.5,(1.0-p[i].y)*0.5);return o;
}
@group(0) @binding(0) var img:texture_2d<f32>;
@group(0) @binding(1) var samp:sampler;
@fragment fn fragmentMain(o:Out)->@location(0) vec4<f32>{return textureSample(img,samp,o.uv);}`;
export const mipLevelCount=(w,h)=>1+Math.floor(Math.log2(Math.max(w,h)));
export class MipmapGenerator {
    constructor(device){this.device=device;this.pipelines=new Map();}
    async initialize(){const d=this.device,shader=d.createShaderModule({label:'Mipmap WGSL',code}),info=await shader.getCompilationInfo();const errors=info.messages.filter(m=>m.type==='error');if(errors.length)throw Error(errors.map(m=>m.message).join('\n'));this.sampler=d.createSampler({minFilter:'linear',magFilter:'linear'});
        for(const format of ['rgba8unorm','rgba8unorm-srgb','rgba16float'])this.pipelines.set(format,await d.createRenderPipelineAsync({label:'Mipmap '+format,layout:'auto',vertex:{module:shader,entryPoint:'vertexMain'},fragment:{module:shader,entryPoint:'fragmentMain',targets:[{format}]},primitive:{topology:'triangle-list'}}));}
    generate(texture,format,levels){if(levels<=1)return;const d=this.device,p=this.pipelines.get(format),encoder=d.createCommandEncoder({label:'Generate mipmaps'});for(let i=1;i<levels;i++){const src=texture.createView({baseMipLevel:i-1,mipLevelCount:1}),dst=texture.createView({baseMipLevel:i,mipLevelCount:1});const bind=d.createBindGroup({layout:p.getBindGroupLayout(0),entries:[{binding:0,resource:src},{binding:1,resource:this.sampler}]});const pass=encoder.beginRenderPass({colorAttachments:[{view:dst,loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]}]});pass.setPipeline(p);pass.setBindGroup(0,bind);pass.draw(3);pass.end();}d.queue.submit([encoder.finish()]);}
}
