import { M4, Q, boundsCorners, V3 } from '../math/math.js';
let nextId = 1;
export class Object3D {
    constructor(name = 'Object') {
        this.id = nextId++;
        this.name = name;
        this.position = [0, 0, 0];
        this.rotation = Q.identity();
        this.scale = [1, 1, 1];
        this.visible = true;
        this.parent = null;
        this.children = [];
        this.worldMatrix = M4.identity();
    }
    add(child) {
        if (!(child instanceof Object3D) || child === this)
            throw Error('Invalid child');
        for (let p = this; p; p = p.parent)
            if (p === child)
                throw Error('Scene cycle');
        child.parent?.remove(child);
        this.children.push(child);
        child.parent = this;
        return child;
    }
    remove(child) {
        let i = this.children.indexOf(child);
        if (i >= 0) {
            this.children.splice(i, 1);
            child.parent = null;
        }
        return child;
    }
    traverse(fn, visibleOnly = false) {
        if (visibleOnly && !this.visible)
            return;
        fn(this);
        for (const c of this.children)
            c.traverse(fn, visibleOnly);
    }
    updateWorld(parent = M4.identity()) {
        this.worldMatrix = M4.mul(parent, M4.trs(this.position, this.rotation, this.scale));
        for (const c of this.children)
            c.updateWorld(this.worldMatrix);
    }
}
export class Mesh extends Object3D {
    constructor(name, geometry, color = [.7, .8, .9, 1]) {
        super(name);
        this.geometry = geometry;
        this.color = [...color];
        this.material = { metallic: 0, roughness: .48, opacity: 1, mode: 'opaque', alphaCutoff: .5, unlit: false, castShadow: true, receiveShadow: true, baseTexture: null, metallicRoughnessTexture: null, normalTexture:null, normalStrength:1, graph:null };
        this.pickable = true;
        this.helper = false;
    }
}
export class Scene extends Object3D {
    constructor() {
        super('Scene');
        this.annotations=[];this.environment=null;this.environmentStrength=0;
        this.clip={enabled:false,plane:[1,0,0,0]};
    }
    find(id) {
        let found = null;
        this.traverse(o => {
            if (o.id === id)
                found = o;
        });
        return found;
    }
    bounds(object = this) {
        for (let p = object; p; p = p.parent)
            if (!p.visible)
                return null;
        this.updateWorld();
        let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity], count = 0;
        object.traverse(o => {
            if (!o.geometry || o.helper)
                return;
            for (const corner of boundsCorners(o.geometry.bounds)) {
                let p = M4.point(o.worldMatrix, corner);
                for (let k = 0; k < 3; k++) {
                    min[k] = Math.min(min[k], p[k]);
                    max[k] = Math.max(max[k], p[k]);
                }
                count++;
            }
        }, true);
        if(object===this&&this.streamBounds){for(const corner of boundsCorners(this.streamBounds)){for(let k=0;k<3;k++){min[k]=Math.min(min[k],corner[k]);max[k]=Math.max(max[k],corner[k]);}count++;}}
        if (!count)
            return null;
        const center = V3.scale(V3.add(min, max), .5);
        return { min, max, center, radius: Math.max(.1, V3.len(V3.sub(max, min)) * .5) };
    }
}
