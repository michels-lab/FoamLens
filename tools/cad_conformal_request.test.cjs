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
// A requested snappy layer is not an actual layer: explicit direct mode
// makes a true wall cavity and fixed-thickness bands before native generation.
const directInput={...base,snappy:{...base.snappy,maxCells:100000,boxes:[{min:[.05,.05,.05],max:[.23,.23,.23],level:2}],surfaceSettings:[{id:1,minLevel:1,maxLevel:2,layers:2}],layerSettings:{expansionRatio:2,finalLayerThickness:.5,minThickness:.1}}};
for(const layers of [1,2]){
 const input=structuredClone(directInput);input.snappy.surfaceSettings[0].layers=layers;
 const before=JSON.stringify(input),q=prepare(input,'direct'),p=q.payload,d=q.direct;
 assert.equal(JSON.stringify(input),before);assert(!p.snappy);assert.equal(p.structuredWall.patch,'flSurface_001');assert.equal(d.wallFaces,1536);assert.equal(d.expectedFluidVolumeM3,.875);
 assert.deepEqual(d.widthsM,layers===1?[.015625]:[.0078125,.015625]);
 assert.equal(q.plan.cellCount,q.plan.blocks.reduce((sum,b)=>sum+b.cells,0));assert.equal(q.plan.boundary.at(-1).type,'wall');
 for(let axis=0;axis<3;axis++){
  const a=p.axes[axis],lo=a.points.indexOf(.25),hi=a.points.indexOf(.75);
  for(let i=0;i<layers;i++)for(const j of [lo-1-i,hi+i]){assert.equal(a.counts[j],1);assert(Math.abs(a.points[j+1]-a.points[j]-d.widthsM[i])<1e-12)}
 }
 console.log('DIRECT_PLAN',layers,q.plan.cellCount,d.wallFaces,d.widthsM);
}
for(const [label,change,pattern] of [
 ['budget',q=>q.snappy.maxCells=10,/budget/],
 ['no layers',q=>q.snappy.surfaceSettings[0].layers=0,/layers/],
 ['multiple surfaces',q=>q.snappy.surfaces=[{stlBase64:cube(.25,.5)},{stlBase64:cube(.625,.875)}],/one exact/],
 ['graded',q=>q.axes[0].grading[0]=2,/uniformly graded/],
 ['solid retained',q=>q.snappy.inside=[.4,.4,.4],/closed solid/],
 ['authored plane cuts layer',q=>{q.axes[1]=axis([0,.24,1],[2,6])},/crosses a requested layer/i],
 ['absolute mode',q=>q.snappy.layerSettings.relativeSizes=false,/relative thickness/],
 ['conflicting patch',q=>q.patches[0]='flSurface_001',/conflicts/],
 ['unclosed',q=>{const b=Buffer.from(q.snappy.stlBase64,'base64');b.writeFloatLE(.3,96);q.snappy.stlBase64=b.toString('base64')},/cuboid/]
]){
 const q=structuredClone(directInput);change(q);assert.throws(()=>prepare(q,'direct'),pattern,label)
}

{
 const input=structuredClone(base);input.snappy.surfaceSettings=[{id:1,minLevel:1,maxLevel:1,layers:2}];
 input.snappy.layerSettings={expansionRatio:1.2,finalLayerThickness:.25,minThickness:.1};
 const before=JSON.stringify(input),r=prepare(input,'uniform');
 assert.equal(JSON.stringify(input),before);assert.equal(r.conformal.schema,'foamlens/uniform-native-refinement/1');
 assert.equal(r.conformal.originalCells,512);assert.equal(r.conformal.backgroundCells,4096);
 assert.equal(r.conformal.localOctree,false);assert.equal(r.conformal.qualityCertified,false);
 assert.deepEqual(r.payload.axes.map(a=>a.points),input.axes.map(a=>a.points));
 assert.deepEqual(r.payload.snappy.inside,input.snappy.inside);assert.equal(r.payload.snappy.stlBase64,input.snappy.stlBase64);
 assert.equal(r.payload.snappy.minLevel,0);assert.equal(r.payload.snappy.maxLevel,0);
 assert.deepEqual(r.payload.snappy.surfaceSettings,[{id:1,minLevel:0,maxLevel:0,layers:2}]);
 assert.deepEqual(r.payload.snappy.layerSettings,input.snappy.layerSettings);
 for(const mutate of [
  q=>q.snappy.maxCells=4000,q=>q.snappy.maxLevel=2,q=>q.snappy.boxes=[{min:[.1,.1,.1],max:[.2,.2,.2],level:1}],
  q=>q.axes[0].grading[0]=2,q=>q.snappy.surfaceSettings[0].id=2,q=>q.snappy.snapEnabled=false
 ]){const q=structuredClone(input);mutate(q);assert.throws(()=>prepare(q,'uniform'))}
 // An actual non-cuboid STL is permitted; this planner neither approximates
 // its shape as a cuboid nor changes any physical vertex.
 const buf=Buffer.alloc(84+8*50);buf.writeUInt32LE(8,80);
 const vertices=[[.25,.5,.5],[.75,.5,.5],[.5,.25,.5],[.5,.75,.5],[.5,.5,.25],[.5,.5,.75]];
 const faces=[[0,4,2],[2,4,1],[1,4,3],[3,4,0],[0,2,5],[2,1,5],[1,3,5],[3,0,5]];
 let pos=84;for(const face of faces){pos+=12;for(const id of face)for(const value of vertices[id]){buf.writeFloatLE(value,pos);pos+=4}pos+=2}
 const other={...base,snappy:{...base.snappy,stlBase64:buf.toString('base64')}};
 assert.equal(prepare(other).conformal,null);
 const uniform=prepare(other,'uniform');assert.equal(uniform.payload.snappy.stlBase64,other.snappy.stlBase64);
 assert.equal(uniform.conformal.backgroundCells,4096);
 console.log('Uniform existing background extraction, layers, cell budget and arbitrary geometry provenance PASS');
}
