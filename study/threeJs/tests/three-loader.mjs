export async function resolve(specifier, context, nextResolve) {
 if(specifier==='three/webgpu'||specifier==='three/tsl') return nextResolve(new URL('../three/build/three.'+specifier.split('/')[1]+'.js',import.meta.url).href,context);
 if(specifier==='three') return nextResolve(new URL('../three/build/three.module.js',import.meta.url).href,context);
 if(specifier.startsWith('three/addons/')) return nextResolve(new URL('../three/examples/jsm/'+specifier.slice(13),import.meta.url).href,context);
 return nextResolve(specifier,context);
}
