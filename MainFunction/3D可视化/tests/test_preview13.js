const assert=require('node:assert/strict');global.window=global;for(const f of ['graphics-core','mesh-core','sandbox-core','live-core','shader-core'])require('../shared/'+f+'.js');
const S=StudioSandbox;
for(const k of ['field-helical','field-abc']){const m=S[k]();assert(m.lines&&m.indices.length>500);assert(m.vertices.every(Number.isFinite));assert(m.indices.every(i=>i<m.vertices.length/6));assert.deepEqual(m.vertices,S[k]().vertices);assert(StudioLive.supported({module:'geometry',state:{shape:k}}));}
assert.deepEqual(S.customVectorField().vertices,S['field-vortex']().vertices);
const m=S.customVectorField({vx:'sin(y)',vy:'cos(z)',vz:'sin(x)'});assert(m.vertices.every(Number.isFinite)&&m.indices.length>500);assert.notDeepEqual(m.vertices,S['field-vortex']().vertices);
for(const vx of ['1/0','sqrt(-1)','window','1e9'])assert.throws(()=>S.customVectorField({vx,vy:'1',vz:'0'}));assert.throws(()=>S.customVectorField({vx:'0',vy:'0',vz:'0'}));
assert(Object.keys(StudioShader.presets).length>=30);
for(const k of ['moire','crystalbox'])assert(StudioShader.source(StudioShader.presets[k]).includes('vec3 paint'));
console.log('PASS P13: new and custom fields, expression validation, deterministic topology, shader source');
