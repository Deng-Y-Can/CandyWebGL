// Run: node tests/core.test.js. No browser or npm packages required.
const assert=require('node:assert/strict');global.window=global;
require('../assets/webgl.js');require('../assets/math.js');require('../assets/geometry.js');
const e=(s,x=0,y=0,t=0)=>Expr.compile(s)({x,y,t});
assert.equal(e('-2^2'),-4);assert.equal(e('2^3^2'),512);assert.equal(e('2^-2'),.25);assert.equal(e('sin(pi/2)+x*y',2,3),7);assert.equal(e('max(1,2,3)'),3);assert.throws(()=>Expr.compile('window.alert(1)'));assert.throws(()=>Expr.compile('sin(1,2)'));
const p=[[0,0,0],[10,0,0],[10,10,0],[0,10,0]],concave=[[0,0,0],[10,0,0],[10,5,0],[5,5,0],[5,10,0],[0,10,0]];
function manifold(m){let edges=new Map();for(let t of m.faces)for(let i=0;i<3;i++){let a=t[i].join(','),b=t[(i+1)%3].join(','),k=[a,b].sort().join('|');let [n,d]=edges.get(k)||[0,0];edges.set(k,[n+1,d+(a<b?1:-1)])}for(let [n,d] of edges.values()){assert.equal(n,2);assert.equal(d,0)}}
let m=Geo.extrude(p,10,0);assert.equal(m.faces.length,12);assert.ok(Math.abs(m.volume-1000)<1e-8);manifold(m);m=Geo.extrude(p,10,1);assert.equal(m.faces.length,28);assert.ok(Math.abs(m.volume-962.6666666667)<1e-6);manifold(m);m=Geo.extrude(concave,10);assert.ok(Math.abs(m.volume-750)<1e-8);manifold(m);assert.throws(()=>Geo.extrude(concave,10,1));assert.throws(()=>Geo.extrude(p,10,5));assert.throws(()=>Geo.polygon([[0,0,0],[10,10,0],[0,10,0],[10,0,0]]));
console.log('PASS: expression parser, rectangular and concave extrusion, convex chamfer, mesh manifold/winding and invalid input.');
