/* 数学几何单元测试、太阳系真实绘制命令导出（供 GLES3 验证）。 */
const fs=require('fs'),path=require('path'),assert=require('assert'),vm=require('vm');global.window=global;
for(const f of ['graphics-core','mesh-core','sandbox-core','solar'])vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../shared',f+'.js'),'utf8'),{filename:f});
const G=StudioGraphics,M=StudioMesh,S=StudioSandbox;
function valid(m){assert(m.vertices.length%6===0);assert(m.vertices.every(Number.isFinite));assert(m.indices.every(i=>i<m.vertices.length/6));assert(m.indices.length%(m.lines?2:3)===0);return m;}
for(const fn of ['mobius','knot','lorenz'])valid(S[fn]());valid(M.sphere());valid(S.ring(2));
for(const t of [0,1,2,100]){const m=valid(S.tesseract(t));assert.equal(m.vertices.length/6,16);assert.equal(m.indices.length/2,32);}
for(let d=0;d<=5;d++)assert.equal(valid(S.sierpinski(d)).indices.length/3,4**(d+1));
const a=S.rng(2026),b=S.rng(2026),c=S.rng(2027);assert.equal(a(),b());assert.notEqual(b(),c());
assert.equal(S.planets.length,8);for(const [i,p] of S.planets.entries())for(const t of [0,12,30])assert(Math.abs(Math.hypot(...S.orbit(p,t,i))-p[1])<1e-8);
const m=S.mobius(),v=m.vertices;for(let j=0;j<=24;j++){const k=(144*25+24-j)*6;assert(Math.hypot(v[j*6]-v[k],v[j*6+1]-v[k+1],v[j*6+2]-v[k+2])<1e-5);}
console.error('PASS: mesh indices/normals finite, Mobius seam, 4D topology, fractal counts, seeded random, orbital radii');
if(process.argv.includes('--dump')){const draws=[];const encode=d=>({vertices:Array.from(d.vertices),indices:Array.from(d.indices),lines:!!d.lines});const fakeMesh={upload:encode,draw(m,vp,model,opt){draws.push({m,vp:Array.from(vp),model:Array.from(model),opt});}};global.StudioMesh={...M,create:()=>fakeMesh};global.StudioGL={node:(...x)=>({name:x[1]})};const gpu={resize:()=>[960,640],begin(){},end(){},onDispose(){}};const solar=StudioSolar.create(gpu,fakeMesh);solar.render(3,{angleX:.12,angleY:.24,cameraX:0,cameraY:0,cameraZ:150},0,true,true);
const scenes={solar:draws.splice(0)};solar.render(3,{angleX:.12,angleY:.24,cameraX:0,cameraY:0,cameraZ:220},3,true,true);scenes.earth=draws.splice(0);for(const name of ['mobius','knot','lorenz','tesseract','sierpinski']){const d=name==='tesseract'?S.tesseract(1):S[name]();scenes[name]=[{m:encode(d),vp:Array.from(G.multiply(G.perspective(Math.PI/4,1.5,.1,50),G.view(.38,.3,4.6))),model:Array.from(G.identity()),opt:{color:name==='knot'?[.56,.66,1]:[.26,.86,.72],style:d.lines?7:9}}];}console.log(JSON.stringify(scenes));}
