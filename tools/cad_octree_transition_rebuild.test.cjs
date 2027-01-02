'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {planeAudit,pack,rebuild,serialize,loadCore}=require('./cad_octree_transition_rebuild.cjs');
const ms=loadCore(fs,path);
// One coarse cube and four half-size neighbours: original conformal 2:1 faces.
function fixture(offset=0){
 const boxes=[[[0,0,0],[1,1,1]]];
 for(const y of [0,.5])for(const z of [0,.5])boxes.push([[1,y,z],[1.5,y+.5,z+.5]]);
 const points=[],lookup=new Map(),faces=[];
 function vertex(p){const key=p.join(',');if(!lookup.has(key)){lookup.set(key,points.length);points.push(p)}return lookup.get(key)}
 function rect(axis,k,u0,u1,v0,v1,positive,c){
  const u=(axis+1)%3,v=(axis+2)%3;
  const ring=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([x,y])=>{const p=[];p[axis]=k;p[u]=x;p[v]=y;return vertex(p)});
  faces.push({ids:positive?ring:ring.reverse(),c});
 }
 for(let c=0;c<boxes.length;c++)for(let d=0;d<3;d++)for(const high of [false,true]){
  const [lo,hi]=boxes[c],u=(d+1)%3,v=(d+2)%3,k=(high?hi:lo)[d];
  if(c===0&&d===0&&high){for(const y of [0,.5])for(const z of [0,.5])rect(d,k,y,y+.5,z,z+.5,true,c)}
  else rect(d,k,lo[u],hi[u],lo[v],hi[v],high,c)
 }
 // Insert all original edge vertices; no T-junction may be hidden.
 for(const f of faces){
  const ring=[];
  for(let j=0;j<f.ids.length;j++){
   const a=points[f.ids[j]],b=points[f.ids[(j+1)%f.ids.length]],d=b.findIndex((v,i)=>v!==a[i]);
   const middle=points.map((p,i)=>({p,i,t:(p[d]-a[d])/(b[d]-a[d])})).filter(x=>x.t>=0&&x.t<1&&x.p.every((v,k)=>k===d||v===a[k])).sort((x,y)=>x.t-y.t);
   ring.push(...middle.map(x=>x.i))
  }
  f.ids=ring
 }
 const map=new Map();
 for(const f of faces){const key=f.ids.slice().sort((a,b)=>a-b).join(',');if(!map.has(key))map.set(key,{ids:f.ids,a:f.c,b:null,patch:0});else{const a=map.get(key);assert.equal(a.b,null);a.b=f.c}}
 return pack(points.map(p=>p.map(v=>v+offset)),[...map.values()],[{name:'wall',type:'wall'}],boxes.length)
}
for(const offset of [0,1e6]){
 const m=fixture(offset);
 assert.equal(ms.verifyCellShells(m),5);
 assert(Math.abs(ms.cellGeometry(m,0).volume_m3-1)<1e-12);
 const rejected=planeAudit(m);
 assert.deepEqual(rejected.map(v=>v.cell),[0]);
 assert(rejected[0].coplanar>0);assert.equal(rejected[0].positive,0);
 const {mesh,receipt}=rebuild(m,[0],200,ms);
 assert.equal(receipt.rebuiltCells,1);assert.equal(receipt.subdividedSourceFaces,4);
 assert.equal(receipt.independentRejectedCells,0);assert.equal(receipt.qualityCertified,false);
 assert.equal(receipt.sourceOf.filter(x=>x===0).length,25);
 assert.equal(mesh.cells.length,29);
 assert.deepEqual(mesh.points.slice(0,m.points.length),m.points);
 assert.equal(ms.verifyCellShells(ms.poly(serialize(mesh))),29);
 assert.throws(()=>rebuild(m,[0],28,ms),/budget/);
 assert.throws(()=>rebuild(m,[5],200,ms),/IDs/);
 assert.throws(()=>rebuild({...m,patches:[{...m.patches[0],type:'cyclic'}]},[0],200,ms),/boundar/);
 const warped={...m,points:m.points.map(v=>v.slice())};
 warped.points[0][0]+=.02;
 assert.throws(()=>rebuild(warped,[0],200,ms),/nonplanar/);
 console.log('2:1 transition '+offset+': '+m.cells.length+' -> '+mesh.cells.length+'; '+JSON.stringify({rejectedBefore:rejected.length,rejectedAfter:receipt.independentRejectedCells,maxRelativeVolumeError:receipt.maxRelativeVolumeError}));
}
module.exports={fixture};
