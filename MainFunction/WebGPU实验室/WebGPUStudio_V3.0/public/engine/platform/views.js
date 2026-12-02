import {OrbitCamera} from '../camera/camera.js';
import {OrbitControls} from '../controls/orbit-controls.js';
export const cameraState=c=>({target:[...c.target],distance:c.distance,yaw:c.yaw,pitch:c.pitch,fov:c.fov,orthoHeight:c.orthoHeight,projection:c.projection});
export function restoreCamera(c,state){if(!state||!Array.isArray(state.target)||state.target.length!==3||!state.target.every(Number.isFinite)||!['distance','yaw','pitch','fov','orthoHeight'].every(k=>Number.isFinite(state[k]))||state.distance<=0||state.orthoHeight<=0||state.fov<=0||state.fov>=Math.PI||Math.abs(state.pitch)>=Math.PI/2||!['perspective','orthographic'].includes(state.projection))return false;Object.assign(c,cameraState(state));return true;}
export class ViewportManager {
    constructor(engine){this.engine=engine;this.views=new Map();}
    add(id,canvas,preset='front',state=null){if(this.views.has(id)||canvas===this.engine.canvas)throw Error('Duplicate viewport');const camera=new OrbitCamera();camera.preset(preset);camera.projection='orthographic';camera.aspect=Math.max(1,canvas.clientWidth)/Math.max(1,canvas.clientHeight);camera.fit(this.engine.scene.bounds());restoreCamera(camera,state);
        const v={id,canvas,camera,context:null,device:null};const e=this.engine;
        const proxy={canvas,camera,get ready(){return e.ready;},invalidate:()=>e.invalidate(),pick:(x,y)=>e.pickInView(v,x,y),select:o=>e.select(o),emit:(...a)=>e.emit(...a)};
        v.controls=new OrbitControls(proxy);v.observer=new ResizeObserver(()=>e.invalidate());v.observer.observe(canvas);this.views.set(id,v);e.invalidate();return v;
    }
    configure(v){const gpu=this.engine.gpu;if(!gpu.device)return false;if(v.device!==gpu.device){v.context?.unconfigure();v.context=v.canvas.getContext('webgpu');if(!v.context)throw Error('Cannot configure secondary canvas');v.context.configure({device:gpu.device,format:gpu.format,alphaMode:'opaque'});v.device=gpu.device;}
        const rect=v.canvas.getBoundingClientRect(),dpr=Math.min(gpu.maxDpr,window.devicePixelRatio||1),max=gpu.device.limits.maxTextureDimension2D,w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr)),scale=Math.min(1,max/w,max/h);const a=Math.max(1,Math.floor(w*scale)),b=Math.max(1,Math.floor(h*scale));if(v.canvas.width!==a)v.canvas.width=a;if(v.canvas.height!==b)v.canvas.height=b;return rect.width>0&&rect.height>0;
    }
    render(renderer){const stats=[];for(const v of this.views.values())if(this.configure(v))stats.push(renderer.withSurface(v,()=>renderer.render(this.engine.scene,v.camera,this.engine.selected,{secondary:true})));return stats;}
    remove(id){const v=this.views.get(id);if(!v)return;v.controls.dispose();v.observer.disconnect();v.context?.unconfigure();this.engine.renderer?.releaseSurface(v);this.views.delete(id);this.engine.invalidate();}
    fit(){const b=this.engine.scene.bounds();for(const v of this.views.values()){v.camera.aspect=Math.max(1,v.canvas.clientWidth)/Math.max(1,v.canvas.clientHeight);v.camera.fit(b);}this.engine.invalidate();}
    snapshot(){return [...this.views.values()].map(v=>({id:v.id,camera:cameraState(v.camera)}));}
    invalidateDevice(){for(const v of this.views.values()){try{v.context?.unconfigure();}catch{}v.context=null;v.device=null;}}
    dispose(){for(const id of [...this.views.keys()])this.remove(id);}
}
