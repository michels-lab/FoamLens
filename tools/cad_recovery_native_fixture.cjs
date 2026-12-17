'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../desktop/src/FoamLensDesktop/frontend/v24-z-cad-blockmesh-designer.js'),'utf8');
const a=src.indexOf('/* FOAMLENS_BLOCKMESH_DESIGN_CORE_START */'),b=src.indexOf('/* FOAMLENS_BLOCKMESH_DESIGN_CORE_END */');
assert(a>=0&&b>a);
const api=new Function(src.slice(a,b)+';return {structured:cmbStructuredWall,dictionary:cmbDictionary,wall:cmbWallRecovery,recover:cmbConformalRecovery,uniform:cmbUniformLayerRecovery,suggestTarget:cmbSuggestUniformTargetCounts,bounds:cmbRecoveryStlBounds,native:cmbNativePayload,cuboid:cmbClosedCuboid,regions:cmbCuboidRegions}')();
function cube(lo,hi){
 const v=[[lo,lo,lo],[hi,lo,lo],[hi,hi,lo],[lo,hi,lo],[lo,lo,hi],[hi,lo,hi],[hi,hi,hi],[lo,hi,hi]];
 const faces=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],buf=Buffer.alloc(684);buf.writeUInt32LE(12,80);
 let off=84;
 for(const f of faces)for(const ids of [[f[0],f[1],f[2]],[f[0],f[2],f[3]]]){
  const [p,q,r]=ids.map(i=>v[i]),u=q.map((x,i)=>x-p[i]),w=r.map((x,i)=>x-p[i]);
  const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],len=Math.hypot(...n);
  for(const x of [...n.map(x=>x/len),...p,...q,...r]){buf.writeFloatLE(x,off);off+=4}off+=2
 }
 return buf
}
const version=process.argv[2],out=process.argv[3];assert(['13','14'].includes(version));assert(out);
const input={axes:['0\n0.5 4 1\n1 4 1','0\n1 8 1','0\n1 8 1'],patches:['xMin','xMax','yMin','yMax','zMin','zMax'],zones:''};
const adv={boxes:[],surfaceSettings:[],layerSettings:{expansionRatio:1.2,finalLayerThickness:.25,minThickness:.1},snapEnabled:false,transitionLayers:2,explicitFeatures:false};
const recoveryFixtures=[{name:'recovery-planner-single',stls:[cube(.25,.75)],inside:[.11,.11,.11],background:1728,retained:1216},{name:'recovery-planner-multi',stls:[cube(.125,.375),cube(.625,.875)],inside:[.03125,.03125,.03125],background:2744,retained:2616},{name:'recovery-planner-offset',stls:[cube(.1875,.6875)],inside:[.11,.11,.11],background:2197,retained:1685},{name:'recovery-planner-balanced',stls:[cube(.0625,.9375)],inside:[.02,.02,.02],background:12696,retained:5476,ratio:1.5}].map(f=>{
 const v=api.recover(input,f.stls.map(api.bounds),{inside:f.inside,minLevel:1,maxLevel:1,maxCells:20000},adv,f.ratio??null);
 assert(v.nativeEligible);assert.equal(v.plan.cellCount,f.background);if(f.ratio){assert(v.plan.cellCount>v.unbalancedCells);assert(v.axisEvidence.every(a=>a.balance.after<=f.ratio*(1+1e-12)));}
 return {name:f.name,background:f.background,retained:f.retained,sourceCount:f.stls.length,payload:{...api.native(v.plan,version),snappy:{...v.settings,surfaces:f.stls.map(b=>({stlBase64:b.toString('base64')}))}}}
});
// Same CAD bytes, physical retained point, budget, and requested snapping/layers
// as the original failing fixtures. The exact source bytes are compared by
// the native runner before these alternative recovery experiments execute.
for(const q of [
 {original:'snappy',stls:[cube(.25,.75)],background:1728,retainedVolume:.875,areas:[1.5]},
 {original:'snappy-multi',stls:[cube(.25,.5),cube(.625,.875)],background:2744,retainedVolume:.96875,areas:[.375,.375]},
 {original:'snappy-advanced',stls:[cube(.25,.75)],background:19683,retainedVolume:.875,areas:[1.5],advanced:true}
]){
 const cfg={inside:[.11,.11,.11],minLevel:1,maxLevel:1,maxCells:20000};
 const settings={...adv,snapEnabled:true,layerSettings:{...adv.layerSettings,finalLayerThickness:q.advanced?.25:.3},...(q.advanced?{boxes:[{min:[.05,.05,.05],max:[.23,.23,.23],level:2}],surfaceSettings:[{id:1,minLevel:1,maxLevel:2,layers:1}]}:{})};
 const v=api.recover(input,q.stls.map(api.bounds),cfg,settings,null,true);
 assert(v.nativeEligible);assert.equal(v.plan.cellCount,q.background);assert.deepEqual(v.settings.inside,cfg.inside);
 assert.equal(v.settings.snapEnabled,true);assert.deepEqual(v.settings.layerSettings,settings.layerSettings);
 if(q.advanced)assert.equal(v.retainedPointAdjustments.length,3);
 recoveryFixtures.push({name:q.original+'-same-input-recovery',original:q.original,background:q.background,retainedVolume:q.retainedVolume,areas:q.areas,sourceCount:q.stls.length,payload:{...api.native(v.plan,version),snappy:{...v.settings,surfaces:q.stls.map(b=>({stlBase64:b.toString('base64')}))}}});
}
// One deliberately explicit changed parameter after the original 60-degree
// recovery reported zero extrusion. Do not claim physical equivalence.
{
 const baseline=recoveryFixtures.find(x=>x.original==='snappy-advanced');
 assert(baseline);const b=baseline.payload;
 recoveryFixtures.push({...baseline,name:'snappy-advanced-same-input-recovery-angle100',changedLayerFeatureAngle:100,payload:{...b,snappy:{...b.snappy,layerSettings:{...b.snappy.layerSettings,relativeSizes:true,featureAngle:100}}}});
}
// The earlier relative sizing failed at both feature angles. Keep the exact
// recovered background and 100-degree controls; test one smaller absolute
// thickness in meters (1/8 of nominal 1/32 m L2 spacing, not a new default).
{
 const baseline=recoveryFixtures.find(x=>x.name==='snappy-advanced-same-input-recovery-angle100');
 assert(baseline);const b=baseline.payload;
 recoveryFixtures.push({...baseline,name:'snappy-advanced-same-input-recovery-absolute-small',changedLayerFeatureAngle:100,changedAbsoluteSizing:true,payload:{...b,snappy:{...b.snappy,layerSettings:{...b.snappy.layerSettings,relativeSizes:false,finalLayerThickness:.00390625,minThickness:.0009765625}}}});
}
// The successful diagnostic now comes from the actual UI planner.
{
 const baseline=recoveryFixtures.find(x=>x.changedAbsoluteSizing),stl=cube(.25,.75);
 const cfg={inside:[.11,.11,.11],minLevel:1,maxLevel:1,maxCells:20000};
 const advanced={...adv,snapEnabled:true,boxes:[{min:[.05,.05,.05],max:[.23,.23,.23],level:2}],surfaceSettings:[{id:1,minLevel:1,maxLevel:2,layers:1}],layerSettings:{...baseline.payload.snappy.layerSettings}};
 // Same 20k constraint. Never change user layer settings in the planner.
 baseline.wallControls=['absolute100','relative100','relative60'].map(key=>{
  const layerSettings=key==='absolute100'?advanced.layerSettings:{...adv.layerSettings,relativeSizes:true,featureAngle:key==='relative60'?60:100};
  const plan=api.wall(input,stl,cfg,{...advanced,layerSettings});
  assert(plan.nativeEligible);assert.equal(plan.plan.cellCount,19683);assert.equal(plan.wallSpacingM,1/32);
  assert.equal(plan.expectedRetainedBeforeLayers,15587);assert.equal(plan.expectedPatchFacesBeforeLayers,1536);
  assert.equal(plan.expectedRetainedVolume,.875);assert.equal(plan.localResolutionEquivalent,false);
  const payload={...api.native(plan.plan,version),snappy:{...plan.settings,surfaces:[{stlBase64:stl.toString('base64')}]}};
  assert.deepEqual(payload.snappy,{...baseline.payload.snappy,layerSettings});
  const {wallSpacingM,expectedPatchFacesBeforeLayers,expectedRetainedBeforeLayers,expectedRetainedVolume,localResolutionEquivalent,projectedResolution,layerSizing}=plan;
  return {key,payload,background:plan.plan.cellCount,wallSpacingM,expectedPatchFacesBeforeLayers,expectedRetainedBeforeLayers,expectedRetainedVolume,localResolutionEquivalent,projectedResolution,layerSizing};
 });
 const v=api.uniform(input,stl,cfg,advanced,[24,24,24]);assert(v.nativeEligible);assert.equal(v.plan.cellCount,13824);assert.equal(v.expectedRetainedBeforeLayers,12096);assert.equal(v.expectedRetainedVolume,.875);assert.equal(v.localResolutionEquivalent,false);
 const payload={...api.native(v.plan,version),snappy:{...v.settings,surfaces:[{stlBase64:stl.toString('base64')}]}};assert.deepEqual(payload.snappy,baseline.payload.snappy);
 baseline.uniformLayerControl={payload,background:v.plan.cellCount,expectedRetainedBeforeLayers:v.expectedRetainedBeforeLayers,expectedRetainedVolume:v.expectedRetainedVolume,localResolutionEquivalent:false,projectedResolution:v.projectedResolution};
 assert.equal(v.projectedResolution.notCoarserThanProjectedTargets,false);
 assert.throws(()=>api.suggestTarget(input,stl,cfg,advanced,[24,24,24]),/explicit native budget/);
 // Explicit separate budget, not a change to the original 20k case.
 const fine=api.suggestTarget(input,stl,{...cfg,maxCells:40000},advanced,[24,24,24]);
 assert.deepEqual(fine.counts,[32,32,32]);assert.equal(fine.plan.cellCount,32768);assert.equal(fine.expectedRetainedBeforeLayers,28672);assert(fine.projectedResolution.notCoarserThanProjectedTargets);
 const finePayload={...api.native(fine.plan,version),snappy:{...fine.settings,surfaces:[{stlBase64:stl.toString('base64')}]}};
 assert.deepEqual(finePayload.snappy,{...payload.snappy,maxCells:40000});
 baseline.uniformTargetControl={payload:finePayload,background:fine.plan.cellCount,expectedRetainedBeforeLayers:fine.expectedRetainedBeforeLayers,expectedRetainedVolume:fine.expectedRetainedVolume,localResolutionEquivalent:false,projectedResolution:fine.projectedResolution,explicitBudget:40000};
 // Same grid, CAD and retained point; vary only the explicit layer controls.
 baseline.uniformRelativeControls=[60,100].map(angle=>{
  const relative={...advanced,layerSettings:{expansionRatio:1.2,finalLayerThickness:.25,minThickness:.1,relativeSizes:true,featureAngle:angle}};
  const q=api.suggestTarget(input,stl,{...cfg,maxCells:40000},relative,[24,24,24]);
  assert.deepEqual(q.counts,fine.counts);assert.equal(q.layerSizing.nominalFinalThicknessM,.0078125);assert.equal(q.layerSizing.nominalMinimumThicknessM,.003125);assert.equal(q.layerSizing.actualThicknessVerified,false);
  const payload={...api.native(q.plan,version),snappy:{...q.settings,surfaces:[{stlBase64:stl.toString('base64')}]}};
  assert.deepEqual(payload.snappy,{...finePayload.snappy,layerSettings:relative.layerSettings});
  return {angle,payload,background:q.plan.cellCount,expectedRetainedBeforeLayers:q.expectedRetainedBeforeLayers,expectedRetainedVolume:q.expectedRetainedVolume,projectedResolution:q.projectedResolution,layerSizing:q.layerSizing,localResolutionEquivalent:false,explicitBudget:40000};
 });
}
// New multi-patch control: same original CAD bytes and retained point,
// explicitly add absolute layer requests to the original multi case.
{
 const row=recoveryFixtures.find(x=>x.original==='snappy-multi'),stls=[cube(.25,.5),cube(.625,.875)];
 const cfg={inside:[.11,.11,.11],minLevel:1,maxLevel:1,maxCells:20000};
 const advanced={...adv,snapEnabled:true,surfaceSettings:[{id:1,minLevel:1,maxLevel:1,layers:1},{id:2,minLevel:1,maxLevel:1,layers:1}],layerSettings:{expansionRatio:1.2,finalLayerThickness:.00390625,minThickness:.0009765625,relativeSizes:false,featureAngle:100}};
 const v=api.uniform(input,stls,cfg,advanced,[24,24,24]);assert(v.nativeEligible);assert.equal(v.expectedRetainedBeforeLayers,13392);assert.equal(v.expectedRetainedVolume,.96875);
 row.multiUniformControl={payload:{...api.native(v.plan,version),snappy:{...v.settings,surfaces:stls.map(b=>({stlBase64:b.toString('base64')}))}},background:v.plan.cellCount,expectedRetainedBeforeLayers:v.expectedRetainedBeforeLayers,expectedRetainedVolume:v.expectedRetainedVolume,surfaceRows:v.surfaceRows,localResolutionEquivalent:false};
}
const regionFixtures=[{name:'cuboid-region-single',solids:[{name:'insert',bytes:cube(.25,.75)}],expected:{background:448,insert:64},volumes:{background:.875,insert:.125},faces:{insert:96}},{name:'cuboid-region-multi',solids:[{name:'insertA',bytes:cube(.125,.375)},{name:'insertB',bytes:cube(.625,.875)}],expected:{background:1184,insertA:8,insertB:8},volumes:{background:.96875,insertA:.015625,insertB:.015625},faces:{insertA:24,insertB:24}}].map(f=>{
 const plan=api.regions(input,f.solids,'background',.125);
 assert(plan.nativeEligible);assert.deepEqual(plan.plan.zoneCells,f.expected);assert.deepEqual(plan.volumes,f.volumes);
 for(const i of plan.interfaces)assert.equal(i.plannedFaces,f.faces[i.region]);
 return {name:f.name,expected:f.expected,volumes:f.volumes,faces:f.faces,payload:api.native(plan.plan,version,true)}
});
// Exercise the direct wall planner through both equivalent native writers.
if(process.argv[4]==='core'){
 const stl=cube(.25,.75);
 const settings={...adv,snapEnabled:true,boxes:[{min:[.05,.05,.05],max:[.23,.23,.23],level:2}],surfaceSettings:[{id:1,minLevel:1,maxLevel:2,layers:1}]};
 regionFixtures[0].structuredControls=[
  {name:'direct-relative',count:1,relative:true,last:.25,ratio:1.2,maxCells:20000},
  {name:'direct-double',count:2,relative:false,last:.015625,ratio:2,maxCells:40000}
 ].map(({name,count,relative,last,ratio,maxCells})=>{
  const cfg={inside:[.11,.11,.11],minLevel:1,maxLevel:1,maxCells};
  const controls={...settings,surfaceSettings:[{...settings.surfaceSettings[0],layers:count}],layerSettings:{expansionRatio:ratio,relativeSizes:relative,finalLayerThickness:last,minThickness:relative?.1:.003,featureAngle:60}};
  const q=api.structured(input,stl,cfg,controls);
  assert(q.nativeEligible);assert.equal(q.wallFaces,1536);assert.equal(q.expectedFluidVolumeM3,.875);assert.equal(q.excludedCells,4096);
  assert.deepEqual(q.widthsM,count===1?[1/128]:[1/128,1/64]);
  assert.equal(q.plan.cellCount,count===1?17856:22904);
  const payload=api.native(q.plan,version);
  assert(!payload.snappy);assert.equal(payload.patches.length,6);assert.deepEqual(payload.structuredWall.widthsM,q.widthsM);
  assert(!q.actualThicknessVerified);assert(!q.qualityCertified);
  return {name,payload,expectedCells:q.plan.cellCount,wallFaces:q.wallFaces,widthsM:q.widthsM,expectedFluidVolumeM3:q.expectedFluidVolumeM3,source:stl.toString('base64'),controls,jsDictionary:api.dictionary(q.plan)}
 });
}
const suite=process.argv[4]||'snappy';assert(['core','snappy'].includes(suite));const fixtures=suite==='core'?regionFixtures:recoveryFixtures;
if(process.argv[5]==='inspect'){
 assert.equal(suite,'core');
 const start=src.indexOf('/* FOAMLENS_MESH_STUDIO_CORE_START */'),end=src.indexOf('/* FOAMLENS_MESH_STUDIO_CORE_END */');
 assert(start>0&&end>start);
 const ms=new Function(src.slice(start,end)+';return msCore;')();
 const summary=JSON.parse(fs.readFileSync(path.join(out,'summary.json'),'utf8'));
 assert.equal(summary.version,version);assert.equal(summary.suite,'core');
 const original=JSON.parse(fs.readFileSync(path.join(out,'cuboid-region-fixtures.json'),'utf8'));
 assert.deepEqual(original[0].structuredControls,fixtures[0].structuredControls);
 for(const q of fixtures[0].structuredControls){
  const folder=path.join(out,q.name),files={};
  for(const field of ['points','faces','owner','neighbour','boundary']){
   const name='constant/polyMesh/'+field;files[name]=fs.readFileSync(path.join(folder,name),'utf8')
  }
  const result=summary.scenarios[q.name];
  assert(result.passed);assert.equal(result.evidence.cells,q.expectedCells);
  assert(result.quality.some(v=>v.file==='checkMesh.log'&&v.exitCode===0&&v.status==='mesh-ok-reported'&&v.failedChecks===0));
  const r={schema:'foamlens/native-cartesian-mesh/1',originalCaseModified:false,meshGenerated:true,generationExit:0,generationUtility:'blockMesh',
   version,files,plannedCells:q.expectedCells,structuredWallPlan:{...q.payload.structuredWall,wallFaces:q.wallFaces}};
  const proof=ms.structuredWallEvidence(r);
  assert(proof.widthsMatch);assert.equal(proof.faces,1536);assert.equal(proof.layers.length,q.widthsM.length);
  assert.equal(proof.qualityCertified,false);assert.equal(proof.solverReady,false);
  assert(proof.areasM2.every(x=>Math.abs(x-.25)<1e-10));
  const mesh=ms.fromNativeReport(r);
  for(const [i,w] of q.widthsM.entries()){
   const metric=ms.structuredWallMetric(proof,i);
   assert.equal(metric.values.length,q.wallFaces);
   assert(metric.values.every(v=>Math.abs(v.value-w)<1e-10));
   const mapped=ms.qualityMap(mesh,metric);
   assert.equal(ms.qualityFacePolygons(mesh,mapped,'faceSet').length,q.wallFaces);
  }
  const csv=ms.structuredWallCsv(proof);assert.equal(csv.trim().split('\n').length,q.wallFaces*q.widthsM.length+1);
  assert.equal(ms.structuredWallCsv(proof,new Set([proof.rows[0].face])).trim().split('\n').length,q.widthsM.length+1);
  const mutate=change=>({...r,structuredWallPlan:{...r.structuredWallPlan,...change}});
  assert.throws(()=>ms.structuredWallEvidence(mutate({wallFaces:1535})));
  assert.throws(()=>ms.structuredWallEvidence(mutate({min:[.26,.25,.25]})));
  const wrong=q.widthsM.slice();wrong[wrong.length-1]*=1.1;
  assert.equal(ms.structuredWallEvidence(mutate({widthsM:wrong})).widthsMatch,false);
  assert.throws(()=>ms.structuredWallEvidence({...r,originalCaseModified:true}));
  fs.writeFileSync(path.join(folder,'wall-widths.csv'),csv);
  const {rows,...metadata}=proof;fs.writeFileSync(path.join(folder,'wall-summary.json'),JSON.stringify(metadata,null,2));
  console.log('MEASURED_WALL_COLUMNS '+JSON.stringify({version,source:q.name,...metadata}));
 }
}else{
fs.writeFileSync(out,JSON.stringify(fixtures,null,2)+'\n');
console.log('Generated exact production '+suite+' planner native fixtures: '+fixtures.length);
}
