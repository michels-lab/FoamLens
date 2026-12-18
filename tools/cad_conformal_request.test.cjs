const assert=require('assert/strict'),{prepare}=require('./cad_conformal_request.cjs');
const fs=require('node:fs');
const nativeMesh=fs.readFileSync(require('node:path').join(__dirname,'../desktop/src/FoamLensDesktop/NativeCartesianMesh.cs'),'utf8');
// The generation dictionary and acceptance command are separate. A weaker
// generation cutoff caused 24 invalid faces in actual Foundation 13/14.
assert(nativeMesh.includes('MinimumGeneratedFaceWeight = 0.05;'));
assert(nativeMesh.includes('minFaceWeight {{Num(MinimumGeneratedFaceWeight)}};'));
assert(nativeMesh.includes('checkMesh -case "$1" -allTopology -allGeometry -writeSets -writeSurfaces'));
assert(!nativeMesh.includes('minFaceWeight 0.02;'));
function cube(lo,hi){
 const v=[[lo,lo,lo],[hi,lo,lo],[hi,hi,lo],[lo,hi,lo],[lo,lo,hi],[hi,lo,hi],[hi,hi,hi],[lo,hi,hi]];
 const faces=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],buf=Buffer.alloc(684);buf.writeUInt32LE(12,80);
 let off=84;
 for(const f of faces)for(const ids of [[f[0],f[1],f[2]],[f[0],f[2],f[3]]]){
  off+=12;for(const j of ids)for(const x of v[j]){buf.writeFloatLE(x,off);off+=4}off+=2
 }
 return buf.toString('base64')
}
const axis=(points,counts)=>({points,counts,grading:counts.map(()=>1)});
const base={version:'14',axes:[axis([0,.5,1],[4,4]),axis([0,1],[8]),axis([0,1],[8])],patches:['xMin','xMax','yMin','yMax','zMin','zMax'],zones:[],snappy:{inside:[.11,.11,.11],minLevel:1,maxLevel:1,maxCells:20000,stlBase64:cube(.25,.75)}};
for(const [name,s] of [['single',{}],['multi',{surfaces:[{stlBase64:cube(.25,.5)},{stlBase64:cube(.625,.875)}]}],['advanced',{boxes:[{min:[.05,.05,.05],max:[.23,.23,.23],level:2}],surfaceSettings:[{id:1,minLevel:1,maxLevel:2,layers:1}],layerSettings:{expansionRatio:1.2,finalLayerThickness:.25,minThickness:.1}}]]){
 const original={...base,snappy:{...base.snappy,...s}};
 if(s.surfaces)delete original.snappy.stlBase64;
 const before=JSON.stringify(original),result=prepare(original),q=result.conformal,p=result.payload;
 assert(q&&q.backgroundCells<=original.snappy.maxCells);assert.equal(JSON.stringify(original),before);
 assert.equal(p.snappy.minLevel,0);assert.equal(p.snappy.maxLevel,0);
 for(const key of ['layerSettings','inside','maxCells','stlBase64','surfaces','snapEnabled'])assert.deepEqual(p.snappy[key],original.snappy[key]);
 for(const [i,axis] of q.axisEvidence.entries()){
  for(const coord of original.axes[i].points)assert(axis.some(a=>a.lo===coord||a.hi===coord));
  for(const solid of q.requestedSurfaces){assert(axis.some(a=>a.lo===solid.min[i]));assert(axis.some(a=>a.hi===solid.max[i]))}
  for(const row of axis)assert(row.actual<=row.target*(1+1e-10));
 }
 assert.throws(()=>prepare({...original,snappy:{...original.snappy,maxCells:512}}),/budget/i);
 const inside=q.requestedSurfaces[0].min.map((x,d)=>(x+q.requestedSurfaces[0].max[d])/2);
 assert.throws(()=>prepare({...original,snappy:{...original.snappy,inside}}),/closed solid/);
 const invalid=Buffer.from(cube(.25,.75),'base64');invalid.writeFloatLE(.3,96);
 const fallback={...base,snappy:{...base.snappy,stlBase64:invalid.toString('base64')}};
 assert.equal(prepare(fallback).conformal,null);
 console.log('CONFORMAL_PLAN',name,q.backgroundCells,q.nominalPitchM);
}
