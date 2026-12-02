import {installNetworkStudio} from './network-studio.js';
import {installFeatureNavigation} from './feature-navigation.js';
import {installProStudio} from './pro-studio.js';
import {installAnimation} from './animation.js';
import {installAdvanced} from './advanced.js';
import {installPlatform} from './platform.js';
import {installProfessional} from './professional.js';
import { Engine, Mesh, Object3D, Geometries as G, Math3D as M, Animation, OrbitControls, TransformControls, Loaders, SceneHistory, saveProjectBinary, loadProjectFile } from '../engine/index.js';
const $ = id => document.getElementById(id), canvas = $('renderCanvas'), engine = new Engine(canvas), orbit = new OrbitControls(engine), gizmo = new TransformControls(engine, $('gizmo'), orbit);
const { Q, V3, M4 } = M;
const hex = c => '#' + c.slice(0, 3).map(v => Math.round(M.clamp(v, 0, 1) * 255).toString(16).padStart(2, '0')).join('');
const rgb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255).concat(1);
let grid, axes, number = 1;
let lastMode = 'select';
const history = new SceneHistory(30), collapsed = new Set(), autoCollapsed = new WeakSet();
let restoring = false, importBusy = false, importEpoch = 0;
function historyButtons(){ $('undo').disabled=!history.canUndo; $('redo').disabled=!history.canRedo; }
function record(){if(!restoring)history.record(engine.scene,engine.selected);historyButtons();}
function historyMove(delta){engine.timeline.pause();pro.cancel();importEpoch++;gizmo.cancel();orbit.serial++;restoring=true;try{const selected=history.apply(engine.scene,delta);if(selected!==undefined){engine.select(selected);engine.changed();message(delta<0?'已撤销':'已重做');}}finally{restoring=false;historyButtons();}}
$('undo').onclick=()=>historyMove(-1);$('redo').onclick=()=>historyMove(1);

function message(text) {
    $('lastMessage').textContent = text;
}
function make(type, name) {
    switch (type) {
        case 'cube': return new Mesh(name || '立方体', G.cube(1.5), [.34, .65, .88, 1]);
        case 'sphere': return new Mesh(name || '球体', G.sphere(.85), [.77, .54, .88, 1]);
        case 'triangle': return new Mesh(name || '彩色三角形', G.triangle());
        case 'plane': return new Mesh(name || '平面', G.plane(1.7), [.36, .7, .58, 1]);
        case 'lines': return new Mesh(name || '线段', G.lines([[-.8, 0, 0], [0, 1, 0], [0, 1, 0], [.8, 0, 0], [.8, 0, 0], [-.8, 0, 0]]), [.95, .7, .32, 1]);
        case 'points': return new Mesh(name || '点云', G.demoPoints(), [.65, .9, 1, 1]);
        default: return new Object3D(name || '分组');
    }
}
function helper(name, geo) {
    const o = new Mesh(name, geo, [1, 1, 1, 1]);
    o.helper = true;
    o.pickable = false;
    engine.scene.add(o);
    return o;
}
function reset(demo) {
    network.restore(null);
    engine.timeline.reset();engine.timeline.duration=5;engine.timeline.speed=1;engine.timeline.loop=true;
    advanced.cancel();
    engine.streaming.close();
    importEpoch++;
    pro.cancel();pro.stopParticles();engine.scene.annotations=[];engine.scene.environment=null;engine.scene.environmentStrength=0;engine.scene.clip={enabled:false,plane:[1,0,0,0]};
    collapsed.clear();
    gizmo.cancel();
    orbit.serial++;
    engine.select(null);
    for (const c of [...engine.scene.children])
        engine.scene.remove(c);
    grid = helper('Grid', G.grid());
    axes = helper('Axes', G.axes(1.2));
    grid.visible = $('gridVisible').checked;
    axes.visible = $('axesVisible').checked;
    number = 1;
    if (demo) {
        const group = new Object3D('基础图元');
        engine.scene.add(group);
        for (const [type, p] of [['cube', [-1.6, .75, 0]], ['sphere', [.5, .85, 0]], ['points', [2.5, .85, 0]], ['triangle', [-.75, .7, -2]], ['lines', [1.25, .12, -2]], ['plane', [.1, .015, 1.8]]]) {
            const m = make(type);
            m.position = p;
            group.add(m);
        }
        const floor=new Mesh('阴影接收平面',G.plane(7),[.38,.43,.49,1]);floor.position=[0,-.025,0];floor.material.castShadow=false;group.add(floor);
        group.children.find(o=>o.name==='球体').material.metallic=.65;
        group.children.find(o=>o.name==='球体').material.roughness=.24;
        const glass=group.children.find(o=>o.name==='平面');glass.material.mode='blend';glass.material.opacity=.55;glass.material.castShadow=false;glass.position[1]=.28;
        engine.camera.preset('iso');
        engine.fit();
    }
    else {
        engine.camera.target = [0, .5, 0];
        engine.camera.distance = 7;
        engine.camera.orthoHeight = 5;
        engine.camera.preset('iso');
    }
    $('viewPreset').value = 'iso';
    engine.changed();
    message(demo ? '示例场景已加载' : '已创建空场景');
}
function userObjects() {
    let out = [];
    engine.scene.traverse(o => {
        if (o !== engine.scene && !o.helper && !o.streamTile)
            out.push(o);
    });
    return out;
}
function tree() {
    const root = $('tree');
    root.replaceChildren();
    const list = userObjects();
    $('sceneCount').textContent = `${list.length} 对象`;
    const rootRow = document.createElement('div');
    rootRow.className = 'tree-row';
    rootRow.style.paddingLeft = '7px';
    rootRow.textContent = '▾  Scene';
    rootRow.addEventListener('click', () => engine.select(null));
    root.append(rootRow);
    const query=$('treeSearch').value.trim().toLowerCase();
    const matches=o=>!query||o.name.toLowerCase().includes(query)||o.children.some(matches);
    let rendered=0,limited=false;
    function row(o, depth) {
        if(rendered>=1000){limited=true;return;}
        if (o.helper || o.streamTile || !matches(o))
            return;
        rendered++;if(o.children.length>200&&!autoCollapsed.has(o)){autoCollapsed.add(o);collapsed.add(o.id);}
        const el = document.createElement('div');
        el.className = `tree-row${o === engine.selected ? ' selected' : ''}${o.visible ? '' : ' hidden-object'}`;
        el.style.paddingLeft = `${Math.min(65, 10 + depth * 13)}px`;
        el.setAttribute('role', 'treeitem');
        el.setAttribute('aria-selected', String(o === engine.selected));
        el.tabIndex = 0;
        el.dataset.id = o.id;
        const k = document.createElement(o.children.length?'button':'span');
        k.className = 'kind'+(o.children.length?' group-toggle':'');
        if(o.children.length){k.title=collapsed.has(o.id)?'展开':'折叠';k.onclick=e=>{e.stopPropagation();if(collapsed.has(o.id))collapsed.delete(o.id);else collapsed.add(o.id);tree();};}
        k.textContent = o.children.length?(collapsed.has(o.id)&&!query?'▸':'▾'):!o.geometry?'▹': ({ 'triangle-list': '◇', 'point-list': '⁙', 'line-list': '⌁' }[o.geometry.topology]);
        const n = document.createElement('span');
        n.className = 'name';
        n.textContent = o.name;
        const eye = document.createElement('button');
        eye.className = 'eye';
        eye.textContent = o.visible ? '◉' : '○';
        eye.title = o.visible ? '隐藏' : '显示';
        eye.addEventListener('click', e => {
            e.stopPropagation();
            o.visible = !o.visible;
            engine.changed();
        });
        el.append(k, n, eye);
        el.addEventListener('click', () => {
            orbit.serial++;
            engine.select(o);
        });
        el.addEventListener('keydown', e => {
            if (e.key === 'Enter')
                engine.select(o);
        });
        root.append(el);
        if(query||!collapsed.has(o.id))for (const c of o.children) row(c, depth + 1);
    }
    for (const o of engine.scene.children)
        row(o, 0);
    if(limited){const hint=document.createElement('div');hint.className='empty';hint.textContent='仅显示前 1000 个匹配节点，请搜索名称定位其他对象。';root.append(hint);}
}
const fields = {};
for (const [key, title, step] of [['position', '位置', .1], ['rotation', '旋转 °', 1], ['scale', '缩放', .1]]) {
    const el = document.createElement('div');
    el.className = 'vector-field';
    const label = document.createElement('span');
    label.textContent = title;
    const row = document.createElement('div');
    row.className = 'vector-row';
    fields[key] = [];
    for (let i = 0; i < 3; i++) {
        const l = document.createElement('label');
        l.className = `axis-${'xyz'[i]}`;
        l.textContent = 'XYZ'[i];
        const input = document.createElement('input');
        input.type = 'number';
        input.step = step;
        input.setAttribute('aria-label', `${title} ${'XYZ'[i]}`);
        if (key === 'scale') {
            input.min = -1000;
            input.max = 1000;
        }
        input.addEventListener('change', () => {
            const o = engine.selected;
            if (!o)
                return;
            let v = Number(input.value);
            if (!Number.isFinite(v) || input.value === '') {
                updateProperties();
                return;
            }
            if (key === 'rotation') {
                let r = Q.toEuler(o.rotation);
                r[i] = v;
                o.rotation = Q.fromEuler(r);
            }
            else {
                o[key] = [...o[key]];
                o[key][i] = key === 'scale' ? (v < 0 ? M.clamp(v,-1000,-.01) : M.clamp(v,.01,1000)) : M.clamp(v, -1e6, 1e6);
            }
            engine.emit('transform', o);
            engine.invalidate();
            record();
        });
        l.append(input);
        row.append(l);
        fields[key].push(input);
    }
    el.append(label, row);
    $('transformFields').append(el);
}
function updateTransform() {
    const o = engine.selected;
    if (!o)
        return;
    for (const key of Object.keys(fields)) {
        const values = key === 'rotation' ? Q.toEuler(o.rotation) : o[key];
        fields[key].forEach((f, i) => {
            if (f !== document.activeElement)
                f.value = Number(values[i].toFixed(3));
        });
    }
}
function updateProperties() {
    const o = engine.selected;
    $('emptyInspector').hidden = !!o;
    $('properties').hidden = !o;
    $('deleteObject').disabled = $('duplicate').disabled = !o;
    $('selectionLabel').textContent = o ? `已选中：${o.name}` : '未选中对象';
    if (!o)
        return;
    $('objectName').value = o.name;
    $('objectVisible').checked = o.visible;
    $('objectKind').textContent = o.geometry?.topology || 'Group';
    $('materialSection').hidden = !o.geometry;
    if (o.geometry) {
        $('objectColor').value = hex(o.color);
        updateMaterial(o);
        $('geometryInfo').textContent = `顶点：${o.geometry.count.toLocaleString()}\n索引：${(o.geometry.indices?.length || 0).toLocaleString()}\n图元：${o.geometry.topology}`;
    }
    const p = $('objectParent');
    p.replaceChildren();
    let excluded = new Set();
    o.traverse(c => excluded.add(c));
    for (const parent of [engine.scene, ...userObjects().filter(x => !x.geometry)]) {
        if (excluded.has(parent))
            continue;
        const opt = document.createElement('option');
        opt.value = parent.id;
        opt.textContent = parent.name;
        p.append(opt);
    }
    if (o.parent?.geometry) {
        const opt = document.createElement('option');
        opt.value = o.parent.id;
        opt.textContent = o.parent.name;
        p.append(opt);
    }
    p.value = o.parent?.id || engine.scene.id;
    updateTransform();
}
engine.addEventListener('selection', () => {
    tree();
    updateProperties();
});
engine.addEventListener('scenechange', () => {
    tree();
    updateProperties();
    record();
});
engine.addEventListener('transform', () => {
    updateTransform();
});
engine.addEventListener('transformend', () => {
    updateTransform();
    message('变换已应用');
    record();
});
engine.addEventListener('status', e => {
    $('gpuStatus').textContent = e.detail;
    $('gpuStatus').classList.toggle('bad', e.detail.includes('丢失'));
    if (e.detail === 'WebGPU Ready') {
        $('errorOverlay').hidden = true;
        message('GPU 已就绪');
    }
    else if (e.detail.includes('丢失')||e.detail.includes('已暂停')) {
        $('errorOverlay').hidden = false;
        $('errorMessage').textContent = e.detail;
    }
});
engine.addEventListener('error', e => {
    message(e.detail);
    console.error(e.detail);
    if (!engine.ready) {
        $('gpuStatus').textContent = 'GPU 不可用';
        $('gpuStatus').classList.add('bad');
        $('errorOverlay').hidden = false;
        $('errorMessage').textContent = e.detail;
    }
});
engine.addEventListener('gpu', e => {
    const { info, limits } = e.detail;
    $('gpuInfo').textContent = `厂商：${info?.vendor || '浏览器未公开'}\n架构：${info?.architecture || '未知'}\n设备：${info?.description || info?.device || '默认适配器'}\n最大 Buffer：${Math.round(limits.maxBufferSize / 1048576)} MiB\n最大 2D 纹理：${limits.maxTextureDimension2D}px`;
    engine.renderer.background = rgb($('backgroundColor').value);
    updateLight();
});
function drawAxis() {
    const view = engine.camera.view, s = $('axisWidget');
    s.replaceChildren();
    const ns = 'http://www.w3.org/2000/svg';
    for (let i = 0; i < 3; i++) {
        const v = M4.direction(view, [[1, 0, 0], [0, 1, 0], [0, 0, 1]][i]), x = 45 + v[0] * 30, y = 45 - v[1] * 30, c = ['#f47777', '#75d69a', '#75afff'][i];
        const l = document.createElementNS(ns, 'line');
        for (const [k, val] of Object.entries({ x1: 45, y1: 45, x2: x, y2: y, stroke: c, 'stroke-width': 2.4 }))
            l.setAttribute(k, val);
        const t = document.createElementNS(ns, 'text');
        for (const [k, val] of Object.entries({ x: x + (x >= 45 ? 4 : -8), y: y + (y >= 45 ? 10 : -4), fill: c, 'font-size': 11 }))
            t.setAttribute(k, val);
        t.textContent = 'XYZ'[i];
        s.append(l, t);
    }
}
engine.addEventListener('frame', e => {
    const s = e.detail;
    $('renderStats').textContent = `${s.fps ? Math.round(s.fps) + ' FPS' : '按需渲染'} · ${s.calls} Draw · ${s.triangles.toLocaleString()} 三角面${s.drivenCandidates?`（另有 ${s.drivenCandidates} GPU 候选实例/块）`:""} · ${s.points.toLocaleString()} 点${s.particles?` · ${s.particles.toLocaleString()} 粒子`:""} · ${s.lines.toLocaleString()} 线 · ${(s.bytes / 1048576).toFixed(2)} MiB · CPU ${s.cpuMs.toFixed(1)}ms`;
    $('renderSize').textContent = `${canvas.width} × ${canvas.height}`;
    drawAxis();
});
function mode(m) {
    lastMode = m;
    gizmo.setMode(m);
    for (const b of document.querySelectorAll('[data-mode]'))
        b.classList.toggle('active', b.dataset.mode === m);
    message(`工具：${{ select: '选择', move: '移动', rotate: '旋转', scale: '缩放' }[m]}`);
}
for (const b of document.querySelectorAll('[data-mode]'))
    b.addEventListener('click', () => mode(b.dataset.mode));
$('newScene').onclick = () => reset(false);
$('demoScene').onclick = () => reset(true);
$('addObject').onclick = () => {
    const o = make($('addType').value);
    o.name += ` ${number++}`;
    o.position = [...engine.camera.target];
    const parent = engine.selected && !engine.selected.geometry ? engine.selected : engine.scene;
    if (parent !== engine.scene) {
        engine.scene.updateWorld();
        const inv = M4.inverse(parent.worldMatrix);
        if (inv)
            o.position = M4.point(inv, o.position);
    }
    parent.add(o);
    engine.select(o);
    engine.changed();
};
function remove() {
    const o = engine.selected;
    if (!o)
        return;
    gizmo.cancel();
    orbit.serial++;
    o.parent?.remove(o);
    engine.select(null);
    engine.changed();
    message(`已删除 ${o.name}`);
}
$('deleteObject').onclick = remove;
function clone(o) {
    const c = o.geometry ? new Mesh(o.name, o.skinRig?.base??o.geometry, o.color) : new Object3D(o.name);
    c.position = [...o.position];
    c.rotation = [...o.rotation];
    c.scale = [...o.scale];
    c.visible = o.visible;
    if(o.geometry)c.material={...o.material};
    if(o.animationTracks)c.animationTracks=Animation.validateTracks(o.animationTracks);if(o.skinRig){c.skinRig=new Animation.SkinRig(o.skinRig.base,o.skinRig.serialize());c.geometry=c.skinRig.sample(engine.timeline.time);}
    for (const ch of o.children)
        c.add(clone(ch));
    return c;
}
$('duplicate').onclick = () => {
    const o = engine.selected;
    if (!o)
        return;
    const c = clone(o);
    c.name += ' 副本';
    c.position[0] += .3;
    o.parent.add(c);
    engine.select(c);
    engine.changed();
};
$('fit').onclick = () => engine.fit(engine.selected || engine.scene);
$('fitAll').onclick = () => engine.fit();
$('projection').onchange = e => {
    engine.camera.setProjection(e.target.value);
    engine.invalidate();
};
$('viewPreset').onchange = e => {
    engine.camera.preset(e.target.value);
    engine.invalidate();
};
$('fullscreen').onclick = async () => {
    try {
        if (document.fullscreenElement)
            await document.exitFullscreen();
        else
            await $('viewport').requestFullscreen();
        engine.invalidate();
    }
    catch (e) {
        message(e.message);
    }
};
$('gridVisible').onchange = e => {
    grid.visible = e.target.checked;
    engine.invalidate();
};
$('axesVisible').onchange = e => {
    axes.visible = e.target.checked;
    engine.invalidate();
};
$('backgroundColor').oninput = e => {
    if (engine.renderer)
        engine.renderer.background = rgb(e.target.value);
    engine.invalidate();
};
$('maxDpr').onchange = e => {
    engine.gpu.maxDpr = Number(e.target.value);
    engine.invalidate();
};
$('objectName').onchange = e => {
    if (engine.selected) {
        engine.selected.name = e.target.value.trim() || 'Object';
        engine.changed();
    }
};
$('objectVisible').onchange = e => {
    if (engine.selected) {
        engine.selected.visible = e.target.checked;
        engine.changed();
    }
};
$('objectColor').oninput = e => {
    if (engine.selected?.geometry) {
        engine.selected.color = [...rgb(e.target.value).slice(0,3),engine.selected.color[3]];
        engine.invalidate();
    }
};
$('objectParent').onchange = e => {
    let o = engine.selected, p = engine.scene.find(Number(e.target.value));
    if (o && p) {
        try {
            p.add(o);
            engine.changed();
            message('父节点已切换（保留局部变换）');
        }
        catch (err) {
            message(err.message);
        }
    }
};
$('resetTransform').onclick = () => {
    const o = engine.selected;
    if (o) {
        o.position = [0, 0, 0];
        o.rotation = Q.identity();
        o.scale = [1, 1, 1];
        updateTransform();
        engine.invalidate();
        record();
    }
};
window.addEventListener('keydown', e => {
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName) || $('helpDialog').open || $('noticeDialog').open || e.target.isContentEditable)
        return;
    const k = e.key.toLowerCase();
    if((e.ctrlKey||e.metaKey)&&(k==='z'||k==='y')){e.preventDefault();historyMove(k==='y'||e.shiftKey?1:-1);return;}
    if (k === 'escape') {
        if (gizmo.drag)
            gizmo.cancel();
        else
            engine.select(null);
    }
    else if ({ q: 1, w: 1, e: 1, r: 1 }[k] && !e.ctrlKey && !e.metaKey) {
        mode({ q: 'select', w: 'move', e: 'rotate', r: 'scale' }[k]);
        e.preventDefault();
    }
    else if (k === 'f') {
        engine.fit(engine.selected || engine.scene);
        e.preventDefault();
    }
    else if (k === 'delete') {
        remove();
        e.preventDefault();
    }
});
$('help').onclick = () => $('helpDialog').showModal();
async function init() {
    $('retry').disabled = $('retryOverlay').disabled = true;
    try {
        await engine.initialize();
        if(!engine.hasInitialFit){engine.fit();engine.hasInitialFit=true;}
    }
    catch {
    }
    finally {
        $('retry').disabled = $('retryOverlay').disabled = false;
    }
}
$('retry').onclick = $('retryOverlay').onclick = init;
// V0.4–V0.6 editor integration
$('treeSearch').oninput=tree;
$('expandAll').onclick=()=>{collapsed.clear();tree();};
$('collapseAll').onclick=()=>{for(const o of userObjects())if(o.children.length)collapsed.add(o.id);tree();};
function updateMaterial(o){const m=o.material;$('materialType').value=m.unlit?'unlit':'lit';$('alphaMode').value=m.mode;for(const k of ['metallic','roughness','opacity','alphaCutoff']){$(k).value=m[k];$(k+'Value').textContent=Number(m[k]).toFixed(2);}for(const k of ['castShadow','receiveShadow'])$(k).checked=m[k];$('baseTextureName').textContent=m.baseTexture?.name??'无';$('mrTextureName').textContent=m.metallicRoughnessTexture?.name??'无';}
function materialEdit(fn,commit=true){const o=engine.selected;if(!o?.geometry)return;fn(o.material);updateMaterial(o);engine.invalidate();if(commit)record();}
for(const k of ['metallic','roughness','opacity','alphaCutoff']){$(k).oninput=e=>{const v=Number(e.target.value);materialEdit(m=>{m[k]=v;if(k==='opacity'&&m.mode==='opaque'&&v<1)m.mode='blend';},false);};$(k).onchange=record;}
$('materialType').onchange=e=>materialEdit(m=>m.unlit=e.target.value==='unlit');
$('alphaMode').onchange=e=>materialEdit(m=>{m.mode=e.target.value;if(m.mode==='opaque'){m.opacity=1;engine.selected.color[3]=1;}});
for(const k of ['castShadow','receiveShadow'])$(k).onchange=e=>materialEdit(m=>m[k]=e.target.checked);
$('objectColor').onchange=record;
let textureTarget=null;
for(const [prefix,key] of [['base','baseTexture'],['mr','metallicRoughnessTexture']]){$(prefix+'TextureLoad').onclick=()=>{if(engine.selected?.geometry){textureTarget={object:engine.selected,key,epoch:importEpoch};$('textureFile').click();}};$(prefix+'TextureClear').onclick=()=>materialEdit(m=>m[key]=null);}
$('textureFile').onchange=async e=>{const f=e.target.files[0],t=textureTarget;e.target.value='';if(!f||!t)return;try{const tex=await Loaders.decodeTexture(f);if(t.epoch!==importEpoch||engine.scene.find(t.object.id)!==t.object){tex.image.close();return;}t.object.material[t.key]=tex;if(engine.selected===t.object)updateMaterial(t.object);record();engine.invalidate();message('纹理已加载：'+f.name);}catch(err){message('纹理导入失败：'+err.message);}};
function updateLight(){const az=Number($('lightAzimuth').value)*M.DEG,el=Number($('lightElevation').value)*M.DEG;const values={direction:[Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)],intensity:Number($('lightIntensity').value),ambient:Number($('ambient').value),shadows:$('shadows').checked,shadowStrength:Number($('shadowStrength').value),shadowSize:Number($('shadowSize').value)};$('lightIntensityValue').textContent=values.intensity.toFixed(1);$('ambientValue').textContent=values.ambient.toFixed(2);if(engine.renderer)Object.assign(engine.renderer.light,values);engine.invalidate();}
for(const k of ['lightIntensity','ambient','lightAzimuth','lightElevation','shadowStrength'])$(k).oninput=updateLight;for(const k of ['shadows','shadowSize'])$(k).onchange=updateLight;
async function importFiles(files){if(importBusy||!files.length)return;const epoch=importEpoch;importBusy=true;message('正在解析本地模型…');try{const {objects,warnings}=await Loaders.loadModels(files);if(epoch!==importEpoch)return;gizmo.cancel();orbit.serial++;for(const o of objects)engine.scene.add(o);engine.select(objects.at(-1));engine.changed();engine.fit();message(`导入 ${objects.length} 个模型`+(warnings.length?'；'+warnings.join('；'):''));if(warnings.length)showNotice('导入提示',warnings.join('\n'));}catch(e){message('导入失败：'+e.message);showNotice('导入失败',e.message);}finally{importBusy=false;}}
function showNotice(title,text){const d=$('noticeDialog');$('noticeTitle').textContent=title;$('noticeText').textContent=text;if(!d.open)d.showModal();}
$('importModels').onclick=()=>$('modelFiles').click();$('importFolder').onclick=()=>$('folderFiles').click();
for(const k of ['modelFiles','folderFiles'])$(k).onchange=e=>{const files=[...e.target.files];e.target.value='';importFiles(files);};
async function openProjectFile(f){if(!f||importBusy)return false;network.stopPreview();const epoch=importEpoch;importBusy=true;try{message('正在打开项目…');const result=await loadProjectFile(f);if(epoch!==importEpoch)return;engine.timeline.reset();advanced.cancel();engine.streaming.close();gizmo.cancel();orbit.serial++;for(const o of [...engine.scene.children])if(!o.helper)engine.scene.remove(o);for(const o of result.nodes)engine.scene.add(o);pro.cancel();pro.stopParticles();engine.scene.environment=result.environment;engine.scene.environmentStrength=result.environmentStrength;engine.scene.annotations=result.annotations;engine.scene.clip=result.clip;engine.select(null);if(result.camera){for(const k of ['target','distance','yaw','pitch','fov','orthoHeight','projection'])engine.camera[k]=result.camera[k];$('projection').value=engine.camera.projection;}else engine.fit();platform.restore(result.settings);network.restore(result.settings);advanced.sync();engine.changed();message('项目已打开：'+f.name);return true;}catch(e){showNotice('项目打开失败',e.message);message(e.message);return false;}finally{importBusy=false;}}
$('openProject').onclick=()=>$('projectFile').click();$('projectFile').onchange=e=>{const f=e.target.files[0];e.target.value='';openProjectFile(f);};
$('saveProject').onclick=async()=>{try{network.stopPreview();const blob=await saveProjectBinary(engine.scene,engine.camera,platform.snapshot()),url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='scene.wgstudio';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);message('项目已导出');}catch(e){showNotice('保存失败',e.message);}};
const viewport=$('viewport');let dragDepth=0;viewport.addEventListener('dragenter',e=>{if(!e.dataTransfer.types.includes('Files'))return;e.preventDefault();dragDepth++;$('dropHint').hidden=false;});viewport.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();e.dataTransfer.dropEffect='copy';}});viewport.addEventListener('dragleave',()=>{if(--dragDepth<=0){dragDepth=0;$('dropHint').hidden=true;}});viewport.addEventListener('drop',e=>{e.preventDefault();dragDepth=0;$('dropHint').hidden=true;const files=[...e.dataTransfer.files];if(files.length===1&&/\.wgoc$/i.test(files[0].name))void openStream(files[0]);else if(files.length===1&&/\.(wgstudio|json)$/i.test(files[0].name))openProjectFile(files[0]);else importFiles(files);});
const pro=installProfessional(engine,orbit,gizmo,{message,notice:showNotice});
const platform=installPlatform(engine,{message,notice:showNotice,openProject:openProjectFile});
const advanced=installAdvanced(engine,{message,notice:showNotice});
const animation=installAnimation(engine,{message,notice:showNotice,record,updateTransform});
const studio=installProStudio(engine,{message,notice:showNotice,record});
installFeatureNavigation();
const network=installNetworkStudio(engine,{message,save:()=>saveProjectBinary(engine.scene,engine.camera,platform.snapshot()),openProject:openProjectFile,importFiles,openStream,record});
async function openStream(input){if(!input)return;try{message('正在读取分页索引…');const ok=await engine.streaming.open(input);if(ok){$('streamPanel').open=true;message('分页模型索引已加载');}}catch(e){showNotice('分页模型加载失败',e.message);message(e.message);}}
$('streamOpen').onclick=()=>$('streamFile').click();$('streamFile').onchange=e=>{const f=e.target.files[0];e.target.value='';void openStream(f);};$('streamRemote').onclick=()=>{const v=$('streamUrl').value.trim();if(v)void openStream(v);};$('streamDemo').onclick=()=>void openStream(new URL('../examples/models/octree-demo.wgoc',import.meta.url).href);$('streamClose').onclick=()=>{engine.streaming.close();$('streamStats').textContent='未加载';message('分页模型已关闭');};$('streamBudget').onchange=()=>engine.streaming.configure(Number($('streamBudget').value)*1048576);$('autoRecover').onchange=()=>{engine.autoRecover=$('autoRecover').checked;};$('qualityDpr').onchange=()=>engine.configureQuality({maxDpr:Number($('qualityDpr').value)});$('simulateLoss').onclick=()=>{if(engine.ready)void engine.initialize().catch(e=>message(e.message));};
engine.addEventListener('frame',e=>{const s=e.detail,t=s.streaming;$('streamStats').textContent=t.active?`索引 ${t.nodes} 节点 · ${t.total.toLocaleString()} 顶点\n驻留 ${t.resident} · 读取 ${t.pending} · 失败 ${t.failed}\nCPU ${(t.bytes/1048576).toFixed(2)} MiB + 预留 ${(t.reserved/1048576).toFixed(2)} MiB`:'未加载';$('gpuDiagnostics').textContent=`GPU ${engine.gpuState} · 资源 ${s.resources}\n峰值 ${(s.peakBytes/1048576).toFixed(2)} MiB · 资源池复用 ${s.poolHits} 次 · ${(s.poolBytes/1048576).toFixed(2)} MiB 空闲\n${s.passes.map(p=>p.name+': '+p.cpuMs.toFixed(2)+'ms CPU').join(' · ')}\n错误记录 ${engine.errorLog.length}`;});
$('exportDiagnostics').onclick=()=>{const b=new Blob([JSON.stringify({state:engine.gpuState,errors:engine.errorLog,stats:engine.renderer?.stats,stream:engine.streaming.stats},null,2)],{type:'application/json'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='webgpu-diagnostics.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
reset(true);
updateLight();
init();
// Expose only for local developer inspection / example integration.
window.webgpuStudio = { engine, orbit, gizmo, reset, platform, animation, studio };
window.addEventListener('pagehide', e => {
    if (!e.persisted) {
        gizmo.dispose();
        orbit.dispose();
        engine.dispose();
    }
});

$('continuous').onchange = e => engine.setContinuousRendering(e.target.checked);
