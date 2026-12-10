// Pure geometry/math routines; no WebGL or Three.js dependency.
export function surfaceData(uSegments,vSegments,sample){
 const u=Math.max(1,Math.floor(uSegments)),v=Math.max(1,Math.floor(vSegments));
 const positions=[],uvs=[],indices=[];
 for(let j=0;j<=v;j++)for(let i=0;i<=u;i++){
  const point=sample(i/u,j/v);if(point.length!==3||!point.every(Number.isFinite))throw new Error('Invalid surface point');positions.push(...point);uvs.push(i/u,j/v);
 }
 for(let j=0;j<v;j++)for(let i=0;i<u;i++){const a=j*(u+1)+i,b=a+1,c=a+u+1,d=c+1;indices.push(a,b,c,b,d,c);}
 return {positions,uvs,indices};
}
export const surfaces={
 wave:(u,v)=>{const x=4*(u-.5),z=4*(v-.5);return [x,.65*Math.sin(x*2)*Math.cos(z*2),-z];},
 saddle:(u,v)=>{const x=3.8*(u-.5),z=3.8*(v-.5);return [x,.34*(x*x-z*z),-z];},
 mobius:(u,v)=>{const a=u*2*Math.PI,w=(v-.5)*1.15,r=1.5+w*Math.cos(a/2);return [r*Math.cos(a),w*Math.sin(a/2),r*Math.sin(a)];},
 helicoid:(u,v)=>{const a=(u-.5)*Math.PI*4,r=(v-.5)*3;return [r*Math.cos(a),.30*a,r*Math.sin(a)];},
 klein:(u,v)=>{const a=u*2*Math.PI,b=v*2*Math.PI,r=2+Math.cos(a/2)*Math.sin(b)-Math.sin(a/2)*Math.sin(2*b);return [.63*r*Math.cos(a),.63*(Math.sin(a/2)*Math.sin(b)+Math.cos(a/2)*Math.sin(2*b)),.63*r*Math.sin(a)];}
};
export function customPyramid(){return {positions:[-1,0,-1,1,0,-1,1,0,1,-1,0,1,0,1.9,0],uvs:[0,0,1,0,1,1,0,1,.5,.5],indices:[0,1,2,0,2,3,0,4,1,1,4,2,2,4,3,3,4,0]};}
export function triangleIndices(index,vertexCount,triangle){const total=Math.floor((index?.length??vertexCount)/3);if(total===0)return [];const start=3*Math.min(total-1,Math.max(0,Math.floor(triangle)));return index?Array.from(index.slice(start,start+3)):[start,start+1,start+2];}
export function vectorMetrics(a,b){const dot=a.reduce((s,x,i)=>s+x*b[i],0),la=Math.hypot(...a),lb=Math.hypot(...b),cross=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];return {dot,cross,angle:la&&lb?Math.acos(Math.max(-1,Math.min(1,dot/(la*lb))))*180/Math.PI:null,projection:lb?b.map(x=>x*dot/(lb*lb)):[0,0,0]};}
