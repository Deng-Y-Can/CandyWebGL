import {normalizePost} from '../engine/render/post.js';
import {cameraState,restoreCamera,ProjectStore,saveProjectBinary} from '../engine/index.js';
import {instanceGridPlugin} from '../plugins/instance-grid.js';
export function installPlatform(engine,{message,notice,openProject}){
    const $=id=>document.getElementById(id),store=new ProjectStore(),host=$('viewport'),layout=$('viewLayout');
    const specs=[['front','前视'],['top','俯视'],['right','右视']];
    let mode='single',busy=false;
    const viewEls=new Map();
    function setLayout(value,states=[]){
        if(!['single','dual','quad'].includes(value))value='single';
        mode=value;layout.value=value;host.dataset.layout=value;
        const wanted=value==='single'?[]:value==='dual'?specs.slice(0,1):specs;
        for(const [id,el] of viewEls){if(!wanted.some(s=>s[0]===id)){engine.views.remove(id);el.remove();viewEls.delete(id);}}
        for(const [id,label] of wanted){if(viewEls.has(id)){restoreCamera(engine.views.views.get(id).camera,states.find(s=>s.id===id)?.camera);continue;}
            const el=document.createElement('div');el.className='secondary-view';const cv=document.createElement('canvas');cv.setAttribute('aria-label',label+'视口');const bar=document.createElement('div');bar.className='secondary-bar';const title=document.createElement('span');title.textContent=label;const preset=document.createElement('select');preset.setAttribute('aria-label',label+'视角');for(const [v,t] of [['front','前视'],['back','后视'],['top','俯视'],['bottom','仰视'],['left','左视'],['right','右视'],['iso','轴测']])preset.add(new Option(t,v));preset.value=id;const projection=document.createElement('select');projection.setAttribute('aria-label',label+'投影');projection.add(new Option('正交','orthographic'));projection.add(new Option('透视','perspective'));const fit=document.createElement('button');fit.textContent='全景';bar.append(title,preset,projection,fit);el.append(cv,bar);host.append(el);viewEls.set(id,el);
            const v=engine.views.add(id,cv,id,states.find(s=>s.id===id)?.camera);projection.value=v.camera.projection;preset.onchange=()=>{v.camera.preset(preset.value);engine.invalidate();};projection.onchange=()=>{v.camera.setProjection(projection.value);engine.invalidate();};fit.onclick=()=>{v.camera.fit(engine.scene.bounds());engine.invalidate();};
        }engine.invalidate();
    }
    layout.onchange=()=>setLayout(layout.value);
    function applyPerformance(){engine.configurePerformance({lod:$('autoLOD').checked,meshLOD:$('meshLOD').checked,culling:$('frustumCull').checked,instancing:$('gpuInstances').checked,cacheBytes:Number($('cacheBudget').value)*1048576,uploadBytes:Number($('uploadBudget').value)*1048576});}
    for(const k of ['autoLOD','meshLOD','frustumCull','gpuInstances','cacheBudget','uploadBudget'])$(k).onchange=applyPerformance;
    $('openPlatform').onclick=()=>{$('platformPanel').open=true;$('platformPanel').scrollIntoView({block:'nearest'});};
    engine.addEventListener('frame',e=>{const s=e.detail;$('perfDetail').textContent=`视口 ${s.views??1} · 实例 ${s.instances??0} · LOD 块 ${s.lodDraws??0}\n剔除 ${s.culled??0} · 驻留块 ${s.chunkCount??0} · ${(s.chunkBytes/1048576).toFixed(1)} MiB${s.pending?' · 逐步上传中':''}${s.building?' · 后台分块 '+s.building:''}`;});
    engine.plugins.register(instanceGridPlugin);
    async function togglePlugin(on){if(on)await engine.plugins.enable('instance-grid');else await engine.plugins.disable('instance-grid');$('createInstances').disabled=!on;$('pluginEnabled').checked=on;}
    $('pluginEnabled').onchange=async()=>{try{await togglePlugin($('pluginEnabled').checked);}catch(e){$('pluginEnabled').checked=false;notice('插件错误',e.message);}};
    $('createInstances').onclick=async()=>{try{await engine.plugins.run('instance-grid:create',Number($('instanceQuantity').value));message('已创建共享几何体实例网格');}catch(e){notice('插件错误',e.message);}};
    function snapshot(){const light=engine.renderer?.light??null;return {visualProgram:engine.visualProgram??null,materialProgram:engine.materialProgram??null,animation:{time:engine.timeline.time,duration:engine.timeline.duration,speed:engine.timeline.speed,loop:engine.timeline.loop},post:engine.renderer?.post.settings??null,layout:mode,views:engine.views.snapshot(),performance:{...engine.performanceOptions},light:light?{...light,direction:[...light.direction]}:null,grid:$('gridVisible').checked,axes:$('axesVisible').checked,background:$('backgroundColor').value,continuous:$('continuous').checked,marks:$('showMarks').checked};}
    function restore(settings){const a=settings?.animation;engine.timeline.reset();engine.timeline.duration=Math.max(.1,engine.timeline.contentDuration,Number.isFinite(a?.duration)?Math.min(86400,a.duration):5);engine.timeline.speed=[.25,.5,1,2,4].includes(a?.speed)?a.speed:1;engine.timeline.loop=a?.loop!==false;engine.timeline.seek(Number.isFinite(a?.time)?a.time:0);if(engine.renderer)engine.renderer.post.settings=normalizePost(settings?.post??{});if(!settings||typeof settings!=='object'){setLayout('single');return;}const p=settings.performance??{};for(const [k,id] of [['lod','autoLOD'],['meshLOD','meshLOD'],['culling','frustumCull'],['instancing','gpuInstances']])if(typeof p[k]==='boolean')$(id).checked=p[k];for(const [k,id] of [['cacheBytes','cacheBudget'],['uploadBytes','uploadBudget']])if(Number.isFinite(p[k])){const value=String(p[k]/1048576);if([...$(id).options].some(o=>o.value===value))$(id).value=value;}applyPerformance();void engine.configureGPUDriven(!!p.gpuDriven).catch(e=>notice('GPU Driven',e.message));setLayout(settings.layout,Array.isArray(settings.views)?settings.views.filter(x=>x&&typeof x.id==='string'):[]);
        for(const [k,id] of [['grid','gridVisible'],['axes','axesVisible']])if(typeof settings[k]==='boolean'){$(id).checked=settings[k];$(id).dispatchEvent(new Event('change'));}
        if(typeof settings.background==='string'&&/^#[0-9a-f]{6}$/i.test(settings.background)){$('backgroundColor').value=settings.background;$('backgroundColor').dispatchEvent(new Event('input'));}for(const [k,id] of [['continuous','continuous'],['marks','showMarks']])if(typeof settings[k]==='boolean'){$(id).checked=settings[k];$(id).dispatchEvent(new Event('change'));}
        const l=settings.light;if(l&&typeof l==='object'){
            for(const [k,id] of [['intensity','lightIntensity'],['ambient','ambient'],['shadowStrength','shadowStrength']])if(Number.isFinite(l[k]))$(id).value=l[k];
            if(typeof l.shadows==='boolean')$('shadows').checked=l.shadows;if([...$('shadowSize').options].some(o=>o.value===String(l.shadowSize)))$('shadowSize').value=l.shadowSize;
            if(Array.isArray(l.direction)&&l.direction.length===3&&l.direction.every(Number.isFinite)&&Math.hypot(...l.direction)>0){const [x,y,z]=l.direction;$('lightAzimuth').value=Math.atan2(x,z)*180/Math.PI;$('lightElevation').value=Math.asin(y/Math.hypot(x,y,z))*180/Math.PI;}
            $('shadows').dispatchEvent(new Event('change'));
        }
    }
    const action=fn=>async()=>{if(busy)return;busy=true;try{await fn();}catch(e){notice('本地项目',e.message);}finally{busy=false;}};
    const name=()=>$('localProjectName').value.trim()||'默认项目';
    $('localSave').onclick=action(async()=>{const blob=await saveProjectBinary(engine.scene,engine.camera,snapshot());await store.put(name(),blob);message(`本地保存成功：${name()}`);});
    $('localOpen').onclick=action(async()=>{const blob=await store.get(name());if(!blob)throw Error('未找到本地项目');await openProject(new File([blob],name()+'.wgstudio'));});
    $('localDelete').onclick=action(async()=>{if(confirm(`删除浏览器本地项目“${name()}”？`)){await store.remove(name());message('已删除本地项目');}});
    $('localList').onclick=action(async()=>notice('本地项目列表',(await store.names()).join('\n')||'暂无项目'));
    applyPerformance();return {snapshot,restore,setLayout};
}
