// Collect shared references once; scene switches must release GPU resources.
export function disposeTree(root,extra=[]){
 const geometries=new Set(),materials=new Set(),textures=new Set(),other=new Set();
 const collectTexture=v=>{if(v?.isTexture)textures.add(v);else if(Array.isArray(v))v.forEach(collectTexture);};
 const collectMaterial=m=>{if(!m||materials.has(m))return;materials.add(m);Object.values(m).forEach(collectTexture);Object.values(m.uniforms||{}).forEach(u=>collectTexture(u?.value));};
 root?.traverse(o=>{if(o.isBatchedMesh)other.add(o);else if(o.geometry)geometries.add(o.geometry);if(o.isInstancedMesh)other.add(o);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(collectMaterial);if(o.skeleton)other.add(o.skeleton);if(o.shadow)other.add(o.shadow);});
 collectTexture(root?.background);collectTexture(root?.environment);
 for(const x of extra){if(x?.isTexture)textures.add(x);else if(x?.isMaterial)collectMaterial(x);else if(x?.isBufferGeometry)geometries.add(x);else if(x)other.add(x);}
 for(const s of [textures,materials,geometries,other])for(const x of s)x.dispose?.();
 root?.clear();
}
