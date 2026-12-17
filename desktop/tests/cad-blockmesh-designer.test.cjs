'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../src/FoamLensDesktop/frontend/v24-z-cad-blockmesh-designer.js'),'utf8');
new Function(src);
const a=src.indexOf('/* FOAMLENS_BLOCKMESH_DESIGN_CORE_START */'),b=src.indexOf('/* FOAMLENS_BLOCKMESH_DESIGN_CORE_END */');
const api=new Function(src.slice(a,b)+';return{plan:cmbPlan,dict:cmbDictionary,slice:cmbSlice,nativePayload:cmbNativePayload}')();
const input={axes:['0\n0.01 4 2\n0.03 6 1','-0.04\n0 8 1','0\n0.01 3 1'],patches:['xMin','xMax','yMin','yMax','zMin','zMax'],zones:'0 0 0 metal\n1 0 0 mold'};
const p=api.plan(input),d=api.dict(p);
assert.equal(p.cellCount,240);assert.equal(p.vertices.length,12);assert.equal(p.blocks.length,2);assert.deepEqual(p.zoneCells,{metal:96,mold:144});assert.equal(p.unassignedCells,0);
assert.equal(p.interfaces.length,1);assert.equal(p.interfaces[0].plannedFaces,24);assert(Math.abs(p.interfaces[0].area_m2-.0004)<1e-15);
assert.equal(p.boundary.flatMap(x=>x.faces).length,10);assert.equal(p.blocks[0].vertices.filter(v=>p.blocks[1].vertices.includes(v)).length,4);
assert(d.includes('simpleGrading (2 1 1)'));assert(d.includes(' metal (4 8 3)'));assert(d.includes('scale 1;'));assert(d.includes('type patch;'));assert.equal(p.meshGenerated,false);assert.equal(p.interfaceVerified,false);
assert.equal(api.slice(p,2,0).blocks.length,2);assert.equal(api.slice(p,0,1).blocks[0].zone,'mold');
for(const bad of [{axes:['0\n0 4 1',...input.axes.slice(1)]},{axes:['0\n1 1 2',...input.axes.slice(1)]},{axes:['0\n1 10000 1','0\n1 10000 1','0\n1 10000 1']},{zones:'2 0 0 metal'},{zones:'0 0 0 metal\n0 0 0 mold'},{zones:'0 0 0 x;include'},{patches:['x','x','y','z','a','b']}])assert.throws(()=>api.plan({...input,...bad}));
assert.equal(api.plan({...input,zones:''}).unassignedCells,240);assert.throws(()=>api.slice(p,2,1));
console.log('Cartesian blockMesh plan: conformity, counts, zones, exterior faces, slices and reject paths PASS');

const native=api.nativePayload(p,'14');
assert.equal(native.version,'14');assert.deepEqual(native.zones,[{ijk:[0,0,0],name:'metal'},{ijk:[1,0,0],name:'mold'}]);assert.deepEqual(native.patches,input.patches);assert(!Object.hasOwn(native,'dictionary'));
assert.throws(()=>api.nativePayload(p,'2312'));assert.throws(()=>api.nativePayload({...p,cellCount:200001},'14'));
console.log('Native structured request and caps PASS');

assert.equal(api.nativePayload(p,'14',true).splitRegions,true);
assert.throws(()=>api.nativePayload(api.plan({...input,zones:'0 0 0 metal'}),'14',true));
const sa=src.indexOf('function cmbSnappySettings('),sb=src.indexOf('function cmbMount()',sa);
const num=src.indexOf('function cmbNumber('),numEnd=src.indexOf('function cmbAxis(',num);
const settings=new Function(src.slice(num,numEnd)+src.slice(sa,sb)+';return cmbSnappySettings')();
const bg=api.plan({...input,zones:''});
assert.deepEqual(settings(bg,'0.005 -0.02 0.005','1 2',200000),{inside:[.005,-.02,.005],minLevel:1,maxLevel:2,maxCells:200000});
assert.throws(()=>settings(p,'0.005 -0.02 0.005','1 2',200000));
assert.throws(()=>settings(bg,'0 -0.02 0.005','1 2',200000));
assert.throws(()=>settings(bg,'0.005 -0.02 0.005','2 1',200000));
assert.throws(()=>settings(bg,'0.005 -0.02 0.005','1 5',200000));
assert.throws(()=>settings(bg,'0.005 -0.02 0.005','1 2',350001));
console.log('Explicit region splitting and single-surface snappy settings PASS');

const visStart=src.indexOf('function cmbVisibleSurfaces('),visEnd=src.indexOf('function cmbMount()',visStart);
const fixtureModels=[{visible:true,unit:'mm',partsVisible:new Map([['metal',true],['hidden',false],['mold',true]]),partSummaries:new Map([['metal',{triangles:1}],['mold',{triangles:1}]]),triangles:[{part:'metal'},{part:'mold'}]}];
const visible=new Function('cgModels','cgUnitScale','cgBinaryStl',src.slice(visStart,visEnd)+';return cmbVisibleSurfaces') (fixtureModels,u=>u==='mm'?.001:null,(tris,scale)=>new Uint8Array(84+50*tris.length));
assert.deepEqual(visible().map(x=>x.part),['metal','mold']);assert.equal(visible()[0].bytes.length,134);fixtureModels[0].unit='';assert.throws(visible);
console.log('Visible multi-surface selection and unit gate PASS');

const advStart=src.indexOf('function cmbAdvancedSnappy('),advEnd=src.indexOf('function cmbVisibleSurfaces()',advStart);
const advanced=new Function(src.slice(num,numEnd)+src.slice(advStart,advEnd)+';return cmbAdvancedSnappy')();
const advancedPlan=advanced(bg,2,'0.001 -0.03 0.001 0.009 -0.01 0.009 3','1 1 3 2\n2 0 1 0','1.2 0.3 0.1');
assert.deepEqual(advancedPlan.boxes,[{min:[.001,-.03,.001],max:[.009,-.01,.009],level:3}]);assert.deepEqual(advancedPlan.surfaceSettings,[{id:1,minLevel:1,maxLevel:3,layers:2},{id:2,minLevel:0,maxLevel:1,layers:0}]);
assert.deepEqual(advancedPlan.layerSettings,{expansionRatio:1.2,finalLayerThickness:.3,minThickness:.1});
assert.equal(advanced(bg,1,'','','1.2 0.3 0.1').surfaceSettings.length,0);
for(const [boxes,surfaces,layers] of [['0 -0.04 0 0.04 0 0.01 2','','1.2 .3 .1'],['0 -0.04 0 0 0 .01 2','','1.2 .3 .1'],['','','1.2 .1 .3'],['','1 1 2 9','1.2 .3 .1'],['','1 1 2 1\n1 2 3 0','1.2 .3 .1'],['','2 1 2 1','1.2 .3 .1'],['','1 3 2 1','1.2 .3 .1']])assert.throws(()=>advanced(bg,1,boxes,surfaces,layers));
const absolute=advanced(bg,1,'','1 1 1 1','absolute_m 1.2 .008 .002 100');
assert.deepEqual(absolute.layerSettings,{expansionRatio:1.2,finalLayerThickness:.008,minThickness:.002,relativeSizes:false,featureAngle:100});
const explicitRelative=advanced(bg,1,'','1 1 1 1','relative 1.2 .25 .1 100');
assert.deepEqual(explicitRelative.layerSettings,{expansionRatio:1.2,finalLayerThickness:.25,minThickness:.1,relativeSizes:true,featureAngle:100});
for(const spec of ['absolute_m 1.2 .02 .002 100','absolute_m 1.2 .008 .009','absolute_m 1.2 .008 .002 0','relative 1.2 .95 .1','relative 1.2 .25 .1 181','1.2 .25 .1 100','absolute_mm 1.2 .008 .002','absolute_m 1.2 .008 .002\nrelative 1.2 .2 .1'])assert.throws(()=>advanced(bg,1,'','1 1 1 1',spec));
console.log('Local box refinement, per-surface levels and relative layer validation PASS');

const sliceStart=src.indexOf('function cmbBoxSlice('),sliceEnd=src.indexOf('function cmbVisibleSurfaces()',sliceStart);
const boxSlice=new Function('cmbSlice',src.slice(sliceStart,sliceEnd)+';return cmbBoxSlice')(api.slice);
assert.equal(boxSlice(bg,0,0,advancedPlan.boxes).length,1);
assert.equal(boxSlice(bg,0,1,advancedPlan.boxes).length,0);
assert.deepEqual(boxSlice(bg,0,0,advancedPlan.boxes)[0].rect,[-.03,.001,-.01,.009]);
console.log('Refinement box preview respects physical block slab PASS');

assert.equal(advanced(bg,1,'','','1.2 .3 .1',false,3).snapEnabled,false);
assert.equal(advanced(bg,1,'','','1.2 .3 .1',false,3).transitionLayers,3);
assert.equal(advancedPlan.snapEnabled,true);assert.equal(advancedPlan.transitionLayers,2);
assert.throws(()=>advanced(bg,1,'','1 1 2 1','1.2 .3 .1',false,3));
for(const n of [0,7,1.5,NaN])assert.throws(()=>advanced(bg,1,'','','1.2 .3 .1',true,n));
console.log('Castellated-only diagnostic and refinement transition validation PASS');

assert.equal(advanced(bg,1,"","","1.2 .3 .1",true,3,true).explicitFeatures,true);
assert.equal(advancedPlan.explicitFeatures,false);
assert.throws(()=>advanced(bg,1,"","","1.2 .3 .1",false,3,true));
console.log("Explicit sharp-edge recovery mode validation PASS");

const uniform=new Function(src.slice(src.indexOf('function cmbUniformBackgroundPreview('),sa)+';return cmbUniformBackgroundPreview')();
const ub=api.plan({...input,axes:['0\n0.01 4 1\n0.03 6 1',...input.axes.slice(1)],zones:''});
const ucfg={minLevel:1,maxLevel:1,maxCells:200000},empty={boxes:[],surfaceSettings:[]};
assert.deepEqual(uniform(ub,ucfg,empty),{factor:2,cells:1920,level:1});
assert.throws(()=>uniform(bg,ucfg,empty));
assert.throws(()=>uniform(ub,{...ucfg,maxLevel:2},empty));
assert.throws(()=>uniform(ub,{...ucfg,maxCells:1919},empty));
assert.throws(()=>uniform(ub,ucfg,{...empty,boxes:[{}]}));
assert.throws(()=>uniform(ub,ucfg,{...empty,surfaceSettings:[{}]}));
assert.throws(()=>uniform({...ub,cellCount:25001},ucfg,empty));
assert.throws(()=>uniform(p,ucfg,empty));
assert(src.includes('uniformBackground,surfaces:'));
console.log('Uniform background alternative and strict limits PASS');

const receipt=new Function(src.slice(src.indexOf('function cmbUniformBackgroundPreview('),src.indexOf('function cmbSnappySettings('))+';return cmbNativePlanReceipt')();
const request={snappy:{...ucfg,...empty,uniformBackground:true}};
const nativeReceipt={schema:'foamlens/native-snappy-mesh/1',originalCaseModified:false,stagingIsolated:true,plannedCells:1920,originalBackgroundCells:240,uniformBackgroundLevel:1,snappyDiagnosticOnly:true};
assert.equal(receipt(ub,request,nativeReceipt),true);
for(const mismatch of [{plannedCells:240},{originalBackgroundCells:239},{uniformBackgroundLevel:2},{snappyDiagnosticOnly:false},{stagingIsolated:false},{originalCaseModified:true}])assert.equal(receipt(ub,request,{...nativeReceipt,...mismatch}),false);
assert.equal(receipt(ub,{snappy:{...request.snappy,uniformBackground:false}},{...nativeReceipt,plannedCells:240,originalBackgroundCells:null,uniformBackgroundLevel:null}),true);
assert.equal(receipt(ub,{}, {schema:'foamlens/native-cartesian-mesh/1',originalCaseModified:false,stagingIsolated:true,plannedCells:240}),true);
assert.equal(receipt(ub,{},{...nativeReceipt,plannedCells:240}),false);
console.log('Uniform background receipt binds expanded count and original plan without certifying mesh quality PASS');

const recovery=new Function(src.slice(src.indexOf('function cmbUniformBackgroundPreview('),src.indexOf('function cmbNativePlanReceipt('))+';return{estimate:cmbSnappyPlanEstimate,defects:cmbSnappyDefects}')();
const estimate=recovery.estimate(ub,ucfg,false,false,false,true,true);
assert.equal(estimate.baseCells,240);assert.equal(estimate.uniform.cells,1920);assert.equal(estimate.uniformSelected,false);assert.equal(estimate.explicitFeatures,true);
assert.equal(recovery.estimate(ub,ucfg,true,false,false,true,true).uniform,null);
assert.equal(recovery.estimate(ub,ucfg,false,true,false,true,true).uniform,null);
assert.equal(recovery.estimate(ub,{...ucfg,maxCells:1919},false,false,true,true,true).uniform,null);
assert.equal(recovery.estimate(ub,{...ucfg,maxLevel:2},false,false,false,true,true).uniform,null);
const reject={generationUtility:'snappyHexMesh',qualityStatus:'checks-failed',checkMeshLog:' ***Concave cells (using face planes) found, number of cells: 144\nFailed 1 mesh checks.\nEnd\n'};
assert.deepEqual(recovery.defects(reject),{concaveCells:144});
assert.equal(recovery.defects({...reject,qualityStatus:'mesh-ok-reported'}),null);
assert.equal(recovery.defects({...reject,generationUtility:'blockMesh'}),null);
assert.deepEqual(recovery.defects({...reject,checkMeshLog:reject.checkMeshLog+reject.checkMeshLog}),{concaveCells:null});
assert.deepEqual(recovery.defects({...reject,checkMeshLog:'Failed 1 mesh checks.'}),{concaveCells:null});
assert(src.includes('id="cmbSnappyPlanEstimate"'));assert(src.includes('function buttons(){updateSnappyEstimate();'));
console.log('Read-only recovery budget and native concavity evidence PASS');

const uniformLayer={id:1,minLevel:1,maxLevel:1,layers:1};
assert.deepEqual(uniform(ub,ucfg,{...empty,surfaceSettings:[uniformLayer],snapEnabled:true}),{factor:2,cells:1920,level:1});
for(const surfaceSettings of [[{...uniformLayer,maxLevel:2}],[uniformLayer,uniformLayer],[{...uniformLayer,id:0}],[{...uniformLayer,layers:9}]])assert.throws(()=>uniform(ub,ucfg,{...empty,surfaceSettings,snapEnabled:true}));
assert.throws(()=>uniform(ub,ucfg,{...empty,surfaceSettings:[uniformLayer],snapEnabled:false}));
assert.equal(recovery.estimate(ub,ucfg,false,[uniformLayer],true,true,true).uniform.cells,1920);
const layerRequest={snappy:{...request.snappy,surfaceSettings:[uniformLayer],snapEnabled:true}};
assert.equal(receipt(ub,layerRequest,{...nativeReceipt,requestedSurfaceLayers:{flSurface_001:1}}),true);
assert.equal(receipt(ub,layerRequest,nativeReceipt),false);
for(const requestedSurfaceLayers of [{flSurface_001:2},{flSurface_002:1},{flSurface_001:1,flSurface_002:1},[]])assert.equal(receipt(ub,layerRequest,{...nativeReceipt,requestedSurfaceLayers}),false);
console.log('Uniform matching surface layers and receipt compatibility PASS');

assert.deepEqual(recovery.defects({...reject,checkMeshLog:'[truncated]',nativeConcaveCells:144}),{concaveCells:144});
assert.deepEqual(recovery.defects({...reject,nativeConcaveCells:null}),{concaveCells:null});
assert.deepEqual(recovery.defects({...reject,nativeConcaveCells:-1}),{concaveCells:null});
assert.deepEqual(recovery.defects({...reject,checkMeshLog:reject.checkMeshLog+'[truncated]'}),{concaveCells:null});
console.log('Full native defect evidence and exact requested layer receipt PASS');

const finalLayerSummary=new Function(src.slice(src.indexOf('function cmbFinalLayerSummary('),src.indexOf('function cmbLayerReceiptMatches('))+';return cmbFinalLayerSummary')();
const zeroLayer={faces:96,averageLayers:0,thicknessM:0,thicknessPercent:0};
const layerEvidence={requestedSurfaceLayers:{flSurface_001:1},finalSurfaceLayerEvidence:{flSurface_001:zeroLayer}};
assert.deepEqual(finalLayerSummary(layerEvidence),[{name:'flSurface_001',target:1,...zeroLayer}]);
assert.equal(finalLayerSummary({...layerEvidence,finalSurfaceLayerEvidence:null}),null);
for(const bad of [{...zeroLayer,faces:0},{...zeroLayer,averageLayers:2},{...zeroLayer,thicknessM:NaN},{...zeroLayer,thicknessPercent:-1}])assert.equal(finalLayerSummary({...layerEvidence,finalSurfaceLayerEvidence:{flSurface_001:bad}}),null);
assert.equal(finalLayerSummary({...layerEvidence,finalSurfaceLayerEvidence:{flSurface_002:zeroLayer}}),null);
assert.equal(finalLayerSummary({}),null);
console.log('Final native layer metrics: zero layers distinct from missing evidence, thickness not face coverage PASS');

const recoveryLayer=new Function(src.slice(src.indexOf('function cmbFinalLayerSummary('),src.indexOf('function cmbLayerReceiptMatches('))+';return cmbLayerRecoveryEvidence')();
assert.deepEqual(recoveryLayer({...layerEvidence,layerPeakLowWeightFaces:48}),{zeroExtrusion:true,peakLowWeightFaces:48});
assert.deepEqual(recoveryLayer({...layerEvidence,layerPeakLowWeightFaces:0}),{zeroExtrusion:true,peakLowWeightFaces:0});
assert.deepEqual(recoveryLayer({...layerEvidence,layerPeakLowWeightFaces:-1}),{zeroExtrusion:true,peakLowWeightFaces:null});
assert.equal(recoveryLayer({...layerEvidence,finalSurfaceLayerEvidence:null}),null);
assert.deepEqual(recoveryLayer({...layerEvidence,finalSurfaceLayerEvidence:{flSurface_001:{...zeroLayer,averageLayers:.5}},layerPeakLowWeightFaces:12}),{zeroExtrusion:false,peakLowWeightFaces:12});
console.log('Layer recovery distinguishes attempted defects from retained mesh and missing evidence PASS');

{
const bands=new Function(src.slice(a,b)+';return cmbConformalBands')();
const unitInput={axes:['0\n1 8 1','0\n1 8 1','0\n1 8 1'],patches:input.patches,zones:''};
const bounds=[{min:[.25,.25,.25],max:[.75,.75,.75]}];
const v=bands(unitInput,bounds,.125,.25,0);
assert.deepEqual(v.plan.axes.map(q=>q.points),Array(3).fill([0,.25,.75,1]));
assert.deepEqual(v.plan.axes.map(q=>q.counts),Array(3).fill([1,4,1]));
assert.equal(v.plan.cellCount,216);assert.equal(v.plan.blocks.length,27);assert.equal(v.previousCells,512);
assert.equal(v.plan.meshGenerated,false);assert.equal(api.nativePayload(v.plan,'14').zones.length,0);
assert.equal(unitInput.axes[0],'0\n1 8 1');
assert.throws(()=>bands({...unitInput,zones:'0 0 0 metal'},bounds,.125,.25,0));
assert.throws(()=>bands(unitInput,bounds,.25,.125,0));
assert.throws(()=>bands(unitInput,[{min:[0,.25,.25],max:[.75,.75,.75]}],.125,.25,0));
assert.throws(()=>bands(unitInput,bounds,.125,.25,-1));
assert(bands(unitInput,bounds,.125,.25,.125).plan.cellCount>216);
console.log('Conformal CAD bands: shared planes, editable resolution, original plan untouched PASS');
}

{
const bandFn=new Function(src.slice(a,b)+';return cmbConformalBands')();
const original={axes:['0\n1 8 1','0\n1 8 1','0\n1 8 1'],patches:input.patches,zones:''};
const geom=[{min:[.25,.25,.25],max:[.75,.75,.75]}];
const protectedPlan=bandFn(original,geom,.0625,.25,0,true);
assert.deepEqual(protectedPlan.plan.axes.map(q=>q.counts),Array(3).fill([2,8,2]));
assert.equal(protectedPlan.plan.cellCount,1728);assert.equal(protectedPlan.clearanceAdjustments.length,6);
assert.equal(bandFn(original,geom,.0625,.25,0,false).plan.cellCount,1000);
const already=bandFn(original,geom,.0625,.125,0,true);
assert.equal(already.clearanceAdjustments.length,0);assert.equal(already.plan.cellCount,1728);
const padded=bandFn(original,geom,.0625,.25,.125,true);
assert.equal(padded.clearanceAdjustments.length,0);
assert.throws(()=>bandFn(original,geom,.0625,.25,0,'yes'));
console.log('Conformal CAD exterior clearance protection and explicit opt-out PASS');
}

{
const gapBands=new Function(src.slice(a,b)+';return cmbConformalBands')();
const baseInput={axes:['0\n1 8 1','0\n1 8 1','0\n1 8 1'],patches:input.patches,zones:''};
const parts=[{min:[.125,.125,.125],max:[.375,.375,.375]},{min:[.625,.625,.625],max:[.875,.875,.875]}];
const v=gapBands(baseInput,parts,.0625,.25,0,true,true);
assert.deepEqual(v.plan.axes.map(q=>q.counts),Array(3).fill([2,4,2,4,2]));
assert.equal(v.plan.cellCount,2744);assert.equal(v.clearanceAdjustments.filter(q=>q.side==='projected-gap').length,3);
assert.deepEqual(v.clearanceAdjustments.filter(q=>q.side==='projected-gap').map(q=>[q.min,q.max]),Array(3).fill([.375,.625]));
assert.equal(gapBands(baseInput,parts,.0625,.25,0,true,false).plan.cellCount,2197);
assert.equal(gapBands(baseInput,parts,.0625,.125,0,true,true).clearanceAdjustments.filter(q=>q.side==='projected-gap').length,0);
const touching=[parts[0],{min:[.375,.375,.375],max:[.625,.625,.625]}];
const intersecting=[parts[0],{min:[.25,.25,.25],max:[.625,.625,.625]}];
for(const bds of [touching,intersecting,[parts[0],parts[0]]])assert.equal(gapBands(baseInput,bds,.0625,.25,0,true,true).clearanceAdjustments.filter(q=>q.side==='projected-gap').length,0);
assert.throws(()=>gapBands(baseInput,parts,.0625,.25,0,true,'yes'));
console.log('Projected CAD gap protection: disjoint, touching and overlapping extents PASS');
}

{
const spacingCore=new Function(src.slice(a,b)+';return {spacing:cmbBandSpacing,bands:cmbConformalBands}')();
const originalCounts=[1,8,1],points=[0,.25,.75,1];
const raw=spacingCore.spacing(points,originalCounts);
assert.equal(raw.beforeRatio,4);assert.equal(raw.afterRatio,4);assert.deepEqual(raw.counts,originalCounts);
const smoothed=spacingCore.spacing(points,originalCounts,2);
assert.deepEqual(smoothed.counts,[2,8,2]);assert.equal(smoothed.beforeRatio,4);assert.equal(smoothed.afterRatio,2);
assert.equal(smoothed.minWidth,.0625);assert.equal(smoothed.maxWidth,.125);
assert.deepEqual(originalCounts,[1,8,1]);assert.equal(smoothed.changes.length,2);
const chain=spacingCore.spacing([0,1,2,3,4],[1,1,1,16],2);
assert.deepEqual(chain.counts,[2,4,8,16]);assert.equal(chain.afterRatio,2);
const reverse=spacingCore.spacing([0,1,2,3,4],[16,1,1,1],2);
assert.deepEqual(reverse.counts,[16,8,4,2]);
assert.throws(()=>spacingCore.spacing(points,originalCounts,1));
assert.throws(()=>spacingCore.spacing(points,originalCounts,Infinity));
assert.throws(()=>spacingCore.spacing([0,1,1.000001],[1,1],2));
const fixture={axes:['0\n1 8 1','0\n1 8 1','0\n1 8 1'],patches:input.patches,zones:''};
const bounds=[{min:[.25,.25,.25],max:[.75,.75,.75]}];
const v=spacingCore.bands(fixture,bounds,.0625,.25,0,false,false,2);
assert.equal(v.plan.cellCount,1728);
assert.deepEqual(v.plan.axes.map(q=>q.points),Array(3).fill(points));
assert(v.spacingDiagnostics.every(q=>q.afterRatio<=2*(1+1e-12)));
assert.equal(v.plan.meshGenerated,false);
assert.equal(spacingCore.bands(fixture,bounds,.0625,.25,0,false,false).plan.cellCount,1000);
console.log('Conformal band spacing: monotone refinement, ratio propagation, exact CAD planes, explicit budget PASS');
}

{
const cmp=new Function(src.slice(src.indexOf('function cmbFinalLayerSummary('),src.indexOf('function cmbSnappySettings('))+';return {snapshot:cmbExperimentSnapshot,compare:cmbCompareExperiments}')();
const payload={axes:[{points:[0,1],counts:[8],grading:[1]},{points:[0,1],counts:[8],grading:[1]},{points:[0,1],counts:[8],grading:[1]}],patches:input.patches,snappy:{inside:[.1,.1,.1],surfaces:[{stlBase64:'large'}],minLevel:0,maxLevel:0}};
const report={schema:'foamlens/native-snappy-mesh/1',stagingIsolated:true,originalCaseModified:false,version:'14',distribution:'Ubuntu',plannedCells:1728,nativeFinalCells:1216,qualityStatus:'mesh-ok-reported',stagingInputs:[{path:'constant/geometry/surface_001.stl',bytes:684,sha256:'a'.repeat(64)}],files:{'constant/polyMesh/points':'large'}};
const x=cmp.snapshot(report,payload),y=cmp.snapshot({...report,plannedCells:4096,nativeFinalCells:3584,qualityStatus:'checks-failed',nativeConcaveCells:144},payload);
assert.equal(x.finalCells,1216);assert.equal(x.concaveCells,null);assert.equal(x.qualityCertified,false);
assert(!JSON.stringify(x).includes('large'));assert.equal(x.source[0].bytes,684);
const q=cmp.compare(x,y);assert.equal(q.sameSource,true);assert.equal(q.sameContext,true);assert.equal(q.plannedDelta,2368);assert.equal(q.finalDelta,2368);assert.equal(q.concaveDelta,null);
assert.equal(cmp.compare(x,{...y,version:'13'}).finalDelta,null);
assert.equal(cmp.compare(x,{...y,settings:{...y.settings,inside:[.2,.1,.1]}}).sameContext,false);
assert.equal(cmp.compare(x,{...y,source:[{...y.source[0],sha256:'b'.repeat(64)}]}).sameSource,false);
assert.equal(cmp.compare(x,{...y,source:null}).sameSource,null);
assert.equal(cmp.snapshot({...report,stagingInputs:[...report.stagingInputs,...report.stagingInputs]},payload).source,null);
assert.equal(cmp.snapshot({...report,nativeFinalCells:0},payload).finalCells,null);
assert.equal(cmp.snapshot({...report,originalCaseModified:true},payload),null);
assert.equal(cmp.compare(x,null),null);
payload.snappy.inside[0]=.5;assert.equal(x.settings.inside[0],.1);
console.log('Compact native A/B receipts: exact CAD identity, recorded context, final cells, no retained mesh bytes PASS');
}

{
const qapi=new Function(src.slice(src.indexOf('function cmbFinalLayerSummary('),src.indexOf('function cmbSnappySettings('))+';return {summary:cmbQualitySummary,snapshot:cmbExperimentSnapshot,compare:cmbCompareExperiments}')();
const quality={maxAspectRatio:2,maxNonOrthogonalityDeg:0,meanNonOrthogonalityDeg:0,maxSkewness:0,minDeterminant:0,minFaceWeight:1/3,minFaceVolumeRatio:.5,concaveCells:0,underdeterminedCells:96};
assert.deepEqual(qapi.summary({nativeFinalCells:152,nativeQualitySummary:quality}),quality);
assert.deepEqual(qapi.summary({nativeFinalCells:152,nativeQualitySummary:{concaveCells:0,underdeterminedCells:153,maxSkewness:NaN,unknown:7}}),{concaveCells:0});
assert.equal(qapi.summary({nativeQualitySummary:{concaveCells:0}}),null);
assert.equal(qapi.summary({nativeFinalCells:152}),null);
const a={version:'14',distribution:'Ubuntu',source:[{sha256:'a'}],domain:[[0,1]],patches:['wall'],settings:{inside:[.1,.1,.1]},qualitySummary:quality};
const b={...a,qualitySummary:{minDeterminant:.5,maxNonOrthogonalityDeg:10,concaveCells:2}};
assert.deepEqual(qapi.compare(a,b).metricDeltas,{maxNonOrthogonalityDeg:10,minDeterminant:.5,concaveCells:2});
assert.deepEqual(qapi.compare(a,{...b,version:'13'}).metricDeltas,{});
assert.deepEqual(qapi.compare(a,{...b,qualitySummary:null}).metricDeltas,{});
console.log('Native quality summary preserves real zeros, incomplete data and comparable metric deltas PASS');
}

{
const core=src.slice(a,b),extra=src.slice(src.indexOf('function cmbFinalLayerSummary('),src.indexOf('function cmbMount()'));
const ex=new Function(core+'\n'+extra+';return {import:cmbImportExperiment,config:cmbExperimentConfig,rows:cmbExperimentRows,changes:cmbExperimentChanges,csv:cmbExperimentCsv}')();
const axis={points:[0,.25,.75,1],counts:[2,8,2],grading:[1,1,1]},settings={inside:[.11,.11,.11],minLevel:0,maxLevel:0,maxCells:20000,boxes:[],surfaceSettings:[],layerSettings:{expansionRatio:1.2,finalLayerThickness:.3,minThickness:.1},snapEnabled:false,transitionLayers:2,explicitFeatures:false,uniformBackground:false};
const e={schema:'foamlens/snappy-experiment/1',version:'14',distribution:'Ubuntu',domain:Array(3).fill([0,1]),patches:input.patches,axes:Array(3).fill(axis),settings,source:[{path:'constant/geometry/surface_001.stl',bytes:684,sha256:'a'.repeat(64)}],plannedCells:1728,finalCells:1216,quality:'mesh-ok-reported',generationExit:0,checkMeshExit:0,concaveCells:0,qualitySummary:{concaveCells:0,maxSkewness:0},layers:null,qualityCertified:false,diagnosticOnly:true};
const imp=ex.import(JSON.parse(JSON.stringify(e)));
assert.equal(imp.importedRecord,true);assert.equal(imp.concaveCells,0);assert.equal(ex.config(imp).plan.cellCount,1728);
assert.deepEqual(ex.config(imp).plan.axes[0],axis);
assert.equal(ex.import({...e,source:null}).source,null);
const sized={...e,settings:{...settings,layerSettings:{expansionRatio:1.2,finalLayerThickness:.008,minThickness:.002,relativeSizes:false,featureAngle:100}}};
assert.deepEqual(ex.import(sized).settings.layerSettings,sized.settings.layerSettings);
for(const bad of [{relativeSizes:'false'},{featureAngle:181},{unrecognized:2}])assert.throws(()=>ex.import({...sized,settings:{...sized.settings,layerSettings:{...sized.settings.layerSettings,...bad}}}));
for(const bad of [{...e,qualityCertified:true},{...e,plannedCells:1},{...e,domain:[[1,2],[0,1],[0,1]]},{...e,concaveCells:1217},{...e,qualitySummary:{concaveCells:1}},{...e,settings:{...settings,inside:[2,0,0]}},{...e,settings:{...settings,unknown:true}},{...e,source:[{...e.source[0],sha256:'bad'}]},{...e,axes:[axis]},{...e,patches:['a','a','b','c','d','e']}])assert.throws(()=>ex.import(bad));
const next={...imp,finalCells:1000,concaveCells:10,qualitySummary:{concaveCells:10,maxSkewness:.25,underdeterminedCells:5},settings:{...imp.settings,transitionLayers:3}};
const rows=ex.rows(imp,next);
assert.equal(rows.find(v=>v.metric==='concaveFraction').delta,.01);
assert.equal(rows.find(v=>v.metric==='underdeterminedFraction').A,null);
assert.equal(rows.find(v=>v.metric==='underdeterminedFraction').B,.005);
assert.equal(rows.find(v=>v.metric==='underdeterminedFraction').delta,null);
assert.equal(ex.rows(imp,{...next,source:null}).find(v=>v.metric==='maxSkewness').delta,null);
assert.deepEqual(ex.changes(imp,next).map(v=>v.parameter),['transitionLayers']);
assert(ex.csv(rows).includes('"concaveFraction","1",0,0.01,0.01'));
assert(ex.csv(rows).includes('"underdeterminedFraction","1",,0.005,'));
console.log('Experiment workflow: portable validated import, exact plan restore, change detection, normalized metrics and CSV PASS');
}

{
const ex=new Function(src.slice(a,b)+'\n'+src.slice(src.indexOf('function cmbUniformBackgroundPreview('),src.indexOf('function cmbMount()'))+';return {import:cmbImportExperimentFile,export:cmbExperimentExportEntries}')();
const axis={points:[0,1],counts:[8],grading:[1]},settings={inside:[.11,.11,.11],minLevel:1,maxLevel:1,maxCells:20000,boxes:[],surfaceSettings:[],layerSettings:{expansionRatio:1.2,finalLayerThickness:.3,minThickness:.1},snapEnabled:true,transitionLayers:3,explicitFeatures:true,uniformBackground:true};
const e={schema:'foamlens/snappy-experiment/1',version:'14',distribution:'Ubuntu',domain:Array(3).fill([0,1]),patches:input.patches,axes:Array(3).fill(axis),settings,source:[{path:'constant/geometry/surface_001.stl',bytes:684,sha256:'a'.repeat(64)}],plannedCells:4096,finalCells:3584,quality:'mesh-ok-reported',generationExit:0,checkMeshExit:0,concaveCells:0,qualitySummary:{concaveCells:0},layers:null,qualityCertified:false,diagnosticOnly:true};
const single=ex.export(e,null);
assert.deepEqual(single.map(v=>v.name),['experiment-A.json','metrics.csv','README.txt']);
assert.equal(ex.import(JSON.parse(single[0].data),'A').A.plannedCells,4096);
assert.equal(ex.import(JSON.parse(single[0].data),'B').B.importedRecord,true);
const both=ex.export(e,e),raw=JSON.parse(both.find(v=>v.name==='comparison.json').data);
assert.equal(raw.comparison.finalDelta,0);
const restored=ex.import({...raw,comparison:{finalDelta:999}},'both');
assert.equal(restored.A.plannedCells,4096);assert.equal(restored.B.finalCells,3584);
assert.throws(()=>ex.import({...raw,B:{...e,plannedCells:1}},'both'));
assert.throws(()=>ex.import(e,'both'));assert.throws(()=>ex.import(e,'C'));
assert.throws(()=>ex.export(null,null));
assert.throws(()=>ex.import({...e,settings:{...settings,uniformBackground:false}},'A'));
console.log('Experiment archive: single and atomic pair import/export, uniform background, recomputation PASS');
}

{
 const core=new Function(src.slice(a,b)+';return {recover:cmbConformalRecovery,bounds:cmbRecoveryStlBounds}')();
 const bgInput={axes:['0\n0.5 4 1\n1 4 1','0\n1 8 1','0\n1 8 1'],patches:input.patches,zones:''};
 const box=(lo,hi)=>({min:[lo,lo,lo],max:[hi,hi,hi]});
 const cfg={inside:[.11,.11,.11],minLevel:1,maxLevel:1,maxCells:20000};
 const adv={boxes:[],surfaceSettings:[],layerSettings:{expansionRatio:1.2,finalLayerThickness:.25,minThickness:.1},snapEnabled:false,transitionLayers:2,explicitFeatures:false};
 const single=core.recover(bgInput,[box(.25,.75)],cfg,adv);
 assert.equal(single.originalCells,512);assert.equal(single.plan.cellCount,1728);
 assert.equal(single.nativeEligible,true);assert.equal(single.geometryVerified,false);assert.equal(single.qualityCertified,false);
 assert.deepEqual(single.plan.axes.map(a=>a.counts),[[2,4,4,2],[2,8,2],[2,8,2]]);
 assert.equal(single.settings.maxLevel,0);assert.equal(single.settings.minLevel,0);assert.deepEqual(single.settings.boxes,[]);
 const multi=core.recover(bgInput,[box(.125,.375),box(.625,.875)],{...cfg,inside:[.03125,.03125,.03125]},adv);
 assert.equal(multi.plan.cellCount,2744);assert.equal(multi.nativeEligible,true);assert.equal(multi.clearances.length,6);
 const advanced={...adv,snapEnabled:true,explicitFeatures:true,boxes:[{...box(.125,.25),level:2}],surfaceSettings:[{id:1,minLevel:1,maxLevel:2,layers:2}]};
 const projected=core.recover(bgInput,[box(.25,.75)],cfg,advanced);
 assert(projected.axisEvidence.every(a=>a.intervals.some(r=>r.level===2&&r.actual<=r.target*(1+1e-12))));
 assert.equal(projected.settings.surfaceSettings[0].layers,2);assert.equal(projected.settings.surfaceSettings[0].maxLevel,0);
 assert.equal(projected.settings.snapEnabled,true);assert.equal(projected.settings.explicitFeatures,true);
 assert.equal(advanced.boxes.length,1);assert.equal(advanced.surfaceSettings[0].maxLevel,2);
 assert.equal(core.recover(bgInput,[box(.25,.75)],{...cfg,maxCells:1000},adv).nativeEligible,false);
 const on=core.recover(bgInput,[box(.25,.75)],{...cfg,inside:[.125,.125,.125]},adv);
 assert.deepEqual(on.onGrid,['X','Y','Z']);assert.equal(on.nativeEligible,false);
 for(const [i,bounds,c,a] of [[{...bgInput,zones:'0 0 0 metal'},[box(.25,.75)],cfg,adv],[bgInput,[box(0,.75)],cfg,adv],[bgInput,[box(.25,.25)],cfg,adv],[bgInput,[box(.25,.75)],{...cfg,maxLevel:5},adv],[bgInput,[box(.25,.75)],cfg,{...adv,surfaceSettings:[{id:2,minLevel:1,maxLevel:1,layers:0}]}],[bgInput,[box(.25,.75)],cfg,{...adv,surfaceSettings:[{id:1,minLevel:1,maxLevel:1,layers:1}]}]])assert.throws(()=>core.recover(i,bounds,c,a));
 const stl=new Uint8Array(134),view=new DataView(stl.buffer);view.setUint32(80,1,true);
 [[.25,.25,.25],[.75,.25,.75],[.25,.75,.5]].forEach((p,j)=>p.forEach((x,d)=>view.setFloat32(96+j*12+d*4,x,true)));
 assert.deepEqual(core.bounds(stl),box(.25,.75));assert.throws(()=>core.bounds(stl.slice(0,133)));
 view.setFloat32(96,NaN,true);assert.throws(()=>core.bounds(stl));
 for(const token of ['cmbRecoveryPreview','cmbRecoveryExport','cmbRecoveryApply','q.key!==recoveryPreview.key','currentExperiment!==experimentA&&currentExperiment!==experimentB','native-request.json'])assert(src.includes(token));
 console.log('Conformal recovery planner, staged STL bounds, projected resolution, budgets and explicit UI gates PASS');
}

{
 const core=new Function(src.slice(a,b)+';return {recover:cmbConformalRecovery,balance:cmbRecoveryBalance}')();
 const input={axes:['0\n0.5 4 1\n1 4 1','0\n1 8 1','0\n1 8 1'],patches:['xMin','xMax','yMin','yMax','zMin','zMax'],zones:''};
 const bounds=[{min:[.0625,.0625,.0625],max:[.9375,.9375,.9375]}],cfg={inside:[.02,.02,.02],minLevel:1,maxLevel:1,maxCells:20000};
 const adv={boxes:[],surfaceSettings:[],layerSettings:{expansionRatio:1.2,finalLayerThickness:.25,minThickness:.1},snapEnabled:false,transitionLayers:2,explicitFeatures:false};
 const original=core.recover(input,bounds,cfg,adv),balanced=core.recover(input,bounds,cfg,adv,1.5);
 assert.equal(original.plan.cellCount,5832);assert.equal(balanced.unbalancedCells,5832);
 assert.equal(balanced.plan.cellCount,12696);assert.equal(balanced.nativeEligible,true);
 assert.deepEqual(balanced.plan.axes.map(a=>a.counts),[[2,10,10,2],[2,19,2],[2,19,2]]);
 for(const a of balanced.axisEvidence){assert(a.balance.before>1.5);assert(a.balance.after<=1.5*(1+1e-12));assert(a.balance.added>0);assert(a.intervals.every(r=>r.actual<=r.target*(1+1e-12)))}
 assert.deepEqual(balanced.plan.axes.map(a=>a.points),original.plan.axes.map(a=>a.points));
 assert.equal(balanced.settings.maxLevel,0);assert.equal(balanced.qualityCertified,false);
 assert.equal(core.recover(input,bounds,{...cfg,maxCells:6000},adv,1.5).nativeEligible,false);
 for(const invalid of [0,1,1.24,4.01,NaN,Infinity,'2'])assert.throws(()=>core.recover(input,bounds,cfg,adv,invalid));
 assert.throws(()=>core.balance([{lo:0,hi:1e-8,count:1},{lo:1e-8,hi:1,count:1}],1.5));
 const descending=[{lo:0,hi:.5,count:1},{lo:.5,hi:.625,count:1},{lo:.625,hi:.640625,count:1}];
 assert(core.balance(descending,2).after<=2*(1+1e-12));assert(descending[0].count>1);
 for(const token of ['cmbRecoveryRatio','maxAdjacentRatio,version','q.maxAdjacentRatio','balance.before','balance.after'])assert(src.includes(token));
 console.log('Optional spacing balance: monotonic refinement, protected planes, chained propagation and fail-closed budgets PASS');
}

{
 const api=new Function(src.slice(a,b)+';return {cuboid:cmbClosedCuboid,regions:cmbCuboidRegions,native:cmbNativePayload,point:cmbRetainedPointSolidEvidence}')();
 function cube(lo,hi){
  const v=[[lo,lo,lo],[hi,lo,lo],[hi,hi,lo],[lo,hi,lo],[lo,lo,hi],[hi,lo,hi],[hi,hi,hi],[lo,hi,hi]],f=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],bytes=new Uint8Array(684),d=new DataView(bytes.buffer);d.setUint32(80,12,true);let k=0;
  for(const q of f)for(const tri of [[q[0],q[1],q[2]],[q[0],q[2],q[3]]]){tri.forEach((id,j)=>v[id].forEach((x,a)=>d.setFloat32(96+k*50+12*j+4*a,x,true)));k++}return bytes
 }
 const input={axes:['0\n0.5 4 1\n1 4 1','0\n1 8 1','0\n1 8 1'],patches:['xMin','xMax','yMin','yMax','zMin','zMax'],zones:''};
 const one=cube(.25,.75),solid={name:'insert',bytes:one},shape=api.cuboid(one);
 assert.deepEqual(shape.min,[.25,.25,.25]);assert.deepEqual(shape.max,[.75,.75,.75]);assert.equal(shape.volume_m3,.125);
 // This was allowed before repair: a retained point inside a closed solid
 // produces a physically different snappy selection than the claimed fluid.
 const safe=api.point([.11,.11,.11],[one]);
 assert.deepEqual(safe,[{surface:1,status:'outside-exact-closed-cuboid',pointOutsideVerified:true}]);
 for(const xyz of [[.5,.5,.5],[.25,.5,.5],[.75,.75,.75]])
  assert.throws(()=>api.point(xyz,[one]),/inside or on closed CAD cuboid/);
 assert.deepEqual(api.point([.11,.11,.11],[one,cube(.625,.875)]).map(x=>x.pointOutsideVerified),[true,true]);
 const nonCuboid=one.slice();new DataView(nonCuboid.buffer).setFloat32(96,.47,true);
 assert.deepEqual(api.point([.11,.11,.11],[nonCuboid]),[{surface:1,status:'geometry-not-proven',pointOutsideVerified:false}],
  'Bounding boxes for non-cuboids are NOT proof of physical containment');
 for(const bad of [[NaN,.1,.1],[.1,Infinity,.1],[.1,.1],['.1',.1,.1]])
  assert.throws(()=>api.point(bad,[one]));
 assert(src.includes('cmbRetainedPointSolidEvidence(cfg.inside,selected.map(v=>v.bytes))'));
 assert(src.includes('retainedPointEvidence:q.retainedPointEvidence'));

 const v=api.regions(input,[solid],'background',.125);
 assert.deepEqual(v.plan.zoneCells,{background:448,insert:64});assert.deepEqual(v.volumes,{background:.875,insert:.125});
 assert.equal(v.plan.unassignedCells,0);assert.equal(v.interfaces[0].plannedFaces,96);assert.equal(v.interfaces[0].area_m2,1.5);
 assert.equal(v.interfaceVerified,false);assert.equal(v.qualityCertified,false);assert(api.native(v.plan,'14',true).splitRegions);
 const multi=api.regions(input,[{name:'insertA',bytes:cube(.125,.375)},{name:'insertB',bytes:cube(.625,.875)}],'background',.125);
 assert.deepEqual(multi.plan.zoneCells,{background:1184,insertA:8,insertB:8});assert.equal(multi.interfaces.length,2);
 assert(multi.interfaces.every(i=>i.area_m2===.375&&i.plannedFaces===24));
 const tight=api.regions(input,[solid],'background',.01,2);assert(!tight.nativeEligible);
 for(const invalid of [[{...solid,name:'background'}],[solid,{...solid,name:'other'}],[solid,{name:'touch',bytes:cube(.75,.875)}],[{name:'outside',bytes:cube(0,.5)}],[{name:'bad name',bytes:one}],[]])assert.throws(()=>api.regions(input,invalid,'background',.125));
 assert.throws(()=>api.regions({...input,zones:'0 0 0 old'},[solid],'background',.125));
 assert.throws(()=>api.regions(input,[solid],'background',0));assert.throws(()=>api.regions(input,[solid],'background',.125,1));
 const badCorner=one.slice();new DataView(badCorner.buffer).setFloat32(96,.5,true);assert.throws(()=>api.cuboid(badCorner));
 const duplicate=one.slice();duplicate.set(one.subarray(84,134),134);assert.throws(()=>api.cuboid(duplicate));
 const reversed=one.slice();const q=reversed.slice(96,108);reversed.copyWithin(96,108,120);reversed.set(q,108);assert.throws(()=>api.cuboid(reversed));
 assert.throws(()=>api.cuboid(one.slice(0,634)));
 for(const token of ['cmbBoxRegionList','cmbBoxRegionPreview','cmbBoxRegionExport','cmbBoxRegionApply','q.key!==boxRegionPreview.key','native-request.json','cmbSplit\').checked=true'])assert(src.includes(token));
 console.log('Exact closed cuboid material partition, interface areas, budgets and native split request PASS');
}

{
 const begin=src.indexOf('function cmbLayerReceiptMatches('),end=src.indexOf('function cmbQualitySummary(',begin);
 const match=new Function(src.slice(begin,end)+';return cmbLayerReceiptMatches')();
 const payload={snappy:{surfaceSettings:[{id:1,layers:1}],layerSettings:{expansionRatio:1.2,finalLayerThickness:.008,minThickness:.002,relativeSizes:false,featureAngle:100}}};
 const receipt={requestedSurfaceLayers:{flSurface_001:1},requestedLayerSettings:{...payload.snappy.layerSettings}};
 assert(match(payload,receipt));assert(!match(payload,{...receipt,requestedLayerSettings:null}));
 for(const patch of [{relativeSizes:true},{featureAngle:60},{finalLayerThickness:.08},{minThickness:.001}])assert(!match(payload,{...receipt,requestedLayerSettings:{...receipt.requestedLayerSettings,...patch}}));
 console.log('Explicit physical layer sizing receipt and mismatches PASS');
}


{
 const core=src.slice(a,b),extra=src.slice(src.indexOf('function cmbUniformBackgroundPreview('),src.indexOf('function cmbMount()'));
 const q=new Function(core+'\n'+extra+';return {stage:cmbStagePlan,match:cmbStageReceiptMatches,compare:cmbCompareExperiments,snapshot:cmbExperimentSnapshot,imp:cmbImportExperiment,changes:cmbExperimentChanges}')();
 const config={snapEnabled:true,explicitFeatures:true,surfaceSettings:[{id:1,minLevel:1,maxLevel:2,layers:1}],diagnosticStage:'configured'};
 assert.deepEqual(q.stage(config),{diagnosticStage:'configured',plannedSnappyStage:'layers',snapStageEnabled:true,layerStageEnabled:true});
 const prefix={...config,diagnosticStage:'castellated'},snapped={...config,diagnosticStage:'snapped'};
 assert.deepEqual(q.stage(prefix),{diagnosticStage:'castellated',plannedSnappyStage:'castellated',snapStageEnabled:false,layerStageEnabled:false});
 assert.deepEqual(q.stage(snapped),{diagnosticStage:'snapped',plannedSnappyStage:'snapped',snapStageEnabled:true,layerStageEnabled:false});
 assert.equal(q.stage({...config,surfaceSettings:[]}).plannedSnappyStage,'snapped');
 for(const diagnosticStage of [null,false,'','layers','background'])assert.throws(()=>q.stage({...config,diagnosticStage}));
 assert.throws(()=>q.stage({...snapped,snapEnabled:false,surfaceSettings:[]}));
 assert.equal(q.match(prefix,q.stage(prefix)),true);
 for(const bad of [{plannedSnappyStage:'layers'},{layerStageEnabled:true},{snapStageEnabled:true},{diagnosticStage:'configured'},{finalSurfaceLayerEvidence:{}},{layerPeakLowWeightFaces:0}])assert.equal(q.match(prefix,{...q.stage(prefix),...bad}),false);
 assert.equal(q.match(prefix,{}),false);
 assert.equal(q.match({},{}),true);
 const axes=Array(3).fill({points:[0,1],counts:[8],grading:[1]});
 const record={source:[{path:'constant/geometry/surface_001.stl',bytes:684,sha256:'a'.repeat(64)}],version:'14',distribution:'Ubuntu',axes,domain:Array(3).fill([0,1]),patches:input.patches,settings:{inside:[.1,.1,.1],minLevel:1,maxLevel:2,maxCells:20000,boxes:[],layerSettings:{expansionRatio:1.2,finalLayerThickness:.25,minThickness:.1},transitionLayers:2,uniformBackground:false,...config},generationExit:0,checkMeshExit:0,quality:'checks-failed'};
 const A={...record,settings:{...record.settings,diagnosticStage:'castellated'}};
 const B={...record,settings:{...record.settings,diagnosticStage:'snapped'}};
 assert.equal(q.compare(A,B).stageComparison.isolatedPrefixComparison,true);
 assert.equal(q.compare(A,{...B,settings:{...B.settings,maxCells:20001}}).stageComparison.isolatedPrefixComparison,false);
 assert.equal(q.compare(A,{...B,quality:'undetermined'}).stageComparison.isolatedPrefixComparison,false);
 assert.equal(q.compare(A,{...B,generationExit:1}).stageComparison.isolatedPrefixComparison,false);
 assert.equal(q.compare(A,A).stageComparison.isolatedPrefixComparison,false);
 assert.deepEqual(q.changes(A,B).map(v=>v.parameter),['diagnosticStage']);
 const saved={...A,schema:'foamlens/snappy-experiment/1',qualityCertified:false,diagnosticOnly:true,plannedCells:512,finalCells:200,concaveCells:10,qualitySummary:{concaveCells:10},layers:null};
 const reimport=q.imp(saved);assert.equal(reimport.settings.diagnosticStage,'castellated');
 assert.throws(()=>q.imp({...saved,layers:[{name:'flSurface_001',target:1,faces:4,averageLayers:1,thicknessM:.1,thicknessPercent:100}]}));
 assert(q.compare(reimport,B).stageComparison.isolatedPrefixComparison);
 const payload={axes,patches:input.patches,snappy:{...A.settings,surfaces:[{stlBase64:'data'}]}};
 const receipt={schema:'foamlens/native-snappy-mesh/1',stagingIsolated:true,originalCaseModified:false,version:'14',distribution:'Ubuntu',plannedCells:512,nativeFinalCells:200,qualityStatus:'checks-failed',stagingInputs:record.source,...q.stage(A.settings)};
 assert.equal(q.snapshot(receipt,payload).settings.diagnosticStage,'castellated');
 assert.equal(q.snapshot({...receipt,plannedSnappyStage:'layers'},payload),null);
 console.log('Exact stage prefix controls, native receipt and isolated A/B comparison PASS');
}


{
 const core=new Function(src.slice(a,b)+';return cmbConformalRecovery')();
 const bg={axes:['0\n0.5 4 1\n1 4 1','0\n1 8 1','0\n1 8 1'],patches:input.patches,zones:''};
 const cube={min:[.25,.25,.25],max:[.75,.75,.75]},cfg={inside:[.11,.11,.11],minLevel:1,maxLevel:1,maxCells:20000};
 const adv={boxes:[{min:[.05,.05,.05],max:[.23,.23,.23],level:2}],surfaceSettings:[{id:1,minLevel:1,maxLevel:2,layers:1}],layerSettings:{expansionRatio:1.2,finalLayerThickness:.25,minThickness:.1},snapEnabled:true,transitionLayers:2,explicitFeatures:false};
 const blocked=core(bg,[cube],cfg,adv);assert.deepEqual(blocked.onGrid,['X','Y','Z']);assert.equal(blocked.nativeEligible,false);assert.equal(blocked.plan.cellCount,17576);
 const fixed=core(bg,[cube],cfg,adv,null,true);assert.equal(fixed.nativeEligible,true);assert.equal(fixed.plan.cellCount,19683);assert.deepEqual(fixed.settings.inside,cfg.inside);assert.deepEqual(fixed.onGrid,[]);assert.equal(fixed.retainedPointAdjustments.length,3);
 assert(fixed.retainedPointAdjustments.every(x=>x.point===.11&&x.from===6&&x.to===7&&x.resolved));
 for(let d=0;d<3;d++){assert.deepEqual(fixed.plan.axes[d].points,blocked.plan.axes[d].points);assert(fixed.axisEvidence[d].intervals.every((row,i)=>row.count>=blocked.axisEvidence[d].intervals[i].count&&row.actual<=row.target*(1+1e-12)))}
 assert.equal(fixed.settings.surfaceSettings[0].layers,1);assert.deepEqual(fixed.settings.layerSettings,adv.layerSettings);assert.equal(fixed.qualityCertified,false);
 const budget=core(bg,[cube],{...cfg,maxCells:19000},adv,null,true);assert(budget.blockers.includes('native-cell-budget'));assert.equal(budget.nativeEligible,false);
 const plane=core(bg,[cube],{...cfg,inside:[.05,.11,.11]},adv,null,true);assert(plane.onGrid.includes('X'));assert.equal(plane.nativeEligible,false);assert.equal(plane.settings.inside[0],.05);
 const balanced=core(bg,[cube],cfg,adv,2,true);assert(balanced.axisEvidence.every(x=>x.balance.after<=2*(1+1e-12)));assert.deepEqual(balanced.settings.inside,cfg.inside);
 assert.throws(()=>core(bg,[cube],cfg,adv,null,'yes'));
 assert(src.includes("el('cmbRecoveryRetainedPoint').checked"));
}
console.log('Refinement-only retained-point plane avoidance: same coordinates, required planes, resolution, layer settings and budget PASS');

{
 const classify=new Function(src.slice(src.indexOf('function cmbFinalLayerSummary('),src.indexOf('function cmbLayerReceiptMatches('))+';return cmbLayerRetentionStatus')();
 const positive={faces:96,averageLayers:1,thicknessM:.00390625,thicknessPercent:100};
 const base={layerStageEnabled:true,requestedSurfaceLayers:{a:1,b:1},finalSurfaceLayerEvidence:{a:positive,b:{...positive,averageLayers:0,thicknessM:0,thicknessPercent:0}}};
 assert.deepEqual(classify(base),{status:'partial-retention',missing:['b'],partial:[],coverageCertified:false});
 assert.deepEqual(classify({...base,finalSurfaceLayerEvidence:{a:positive,b:{...positive,averageLayers:.5}}}),{status:'partial-retention',missing:[],partial:['b'],coverageCertified:false});
 assert.equal(classify({...base,finalSurfaceLayerEvidence:{a:positive,b:positive}}).status,'mean-target-reported');
 const full={faces:96,target:1,zeroFaces:0,partialFaces:0,fullFaces:96};
 const measured={...base,finalSurfaceLayerEvidence:{a:positive,b:positive},layerFaceCoverage:{schema:'foamlens/native-layer-face-count/1',rows:[{...full,patch:'a'},{...full,patch:'b'}]}};
 assert.equal(classify(measured).status,'full-face-count-reported');assert(!classify(measured).coverageCertified);
 assert.equal(classify({...measured,layerThicknessEvidence:{metrics:{thickness:{rows:[{positiveWithoutLayers:1}]}}}}).status,'inconsistent');
 Object.assign(measured.layerFaceCoverage.rows[1],{zeroFaces:1,fullFaces:95});
 assert.equal(classify(measured).status,'partial-retention');assert.deepEqual(classify(measured).partial,['b']);
 measured.layerFaceCoverage.rows[1].fullFaces=96;assert.equal(classify(measured).status,'inconsistent');
 assert.equal(classify({...base,finalSurfaceLayerEvidence:{a:positive,b:positive}}).coverageCertified,false);
 assert.equal(classify({...base,finalSurfaceLayerEvidence:{a:{...positive,thicknessM:0},b:{...positive,thicknessM:0}}}).status,'zero-extrusion');
 assert.equal(classify({...base,layerStageEnabled:false}).status,'not-executed');
 assert.equal(classify({...base,finalSurfaceLayerEvidence:null}).status,'unavailable');
 assert.equal(classify({}).status,'not-requested');
}

{
 const api=new Function(src.slice(a,b)+';return {uniform:cmbUniformLayerRecovery,cuboid:cmbClosedCuboid}')();
 function cube(lo,hi){const v=[[lo,lo,lo],[hi,lo,lo],[hi,hi,lo],[lo,hi,lo],[lo,lo,hi],[hi,lo,hi],[hi,hi,hi],[lo,hi,hi]],faces=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],bytes=new Uint8Array(684),dv=new DataView(bytes.buffer);dv.setUint32(80,12,true);let i=0;for(const f of faces)for(const ids of [[f[0],f[1],f[2]],[f[0],f[2],f[3]]]){let off=96+i++*50;for(const id of ids)for(const x of v[id]){dv.setFloat32(off,x,true);off+=4}}return bytes}
 const bg={axes:['0\n0.5 4 1\n1 4 1','0\n1 8 1','0\n1 8 1'],patches:input.patches,zones:''};
 const cfg={inside:[.11,.11,.11],minLevel:1,maxLevel:1,maxCells:20000};
 const advanced={boxes:[{min:[.05,.05,.05],max:[.23,.23,.23],level:2}],surfaceSettings:[{id:1,minLevel:1,maxLevel:2,layers:1}],layerSettings:{expansionRatio:1.2,finalLayerThickness:.00390625,minThickness:.0009765625,relativeSizes:false,featureAngle:100},snapEnabled:true,transitionLayers:2,explicitFeatures:false};
 const bytes=cube(.25,.75),v=api.uniform(bg,bytes,cfg,advanced,[24,24,24]);
 assert(v.nativeEligible);assert.equal(v.plan.cellCount,13824);assert.equal(v.expectedRetainedBeforeLayers,12096);assert.equal(v.expectedRetainedVolume,.875);
 assert.deepEqual(v.settings.layerSettings,advanced.layerSettings);assert.deepEqual(v.settings.inside,cfg.inside);assert.deepEqual(v.settings.boxes,[]);assert.equal(v.settings.surfaceSettings[0].layers,1);assert.equal(v.localResolutionEquivalent,false);assert.equal(v.geometryVerified,false);assert.equal(v.qualityCertified,false);
 assert(!api.uniform(bg,bytes,cfg,advanced,[23,24,24]).nativeEligible);
 assert(api.uniform(bg,bytes,{...cfg,inside:[.125,.11,.11]},advanced,[24,24,24]).onGrid.includes('X'));
 assert(api.uniform(bg,bytes,{...cfg,maxCells:10000},advanced,[24,24,24]).blockers.includes('native-cell-budget'));
 assert.throws(()=>api.uniform(bg,bytes,{...cfg,inside:[.5,.5,.5]},advanced,[24,24,24]));
 assert.throws(()=>api.uniform(bg,bytes,cfg,{...advanced,layerSettings:{...advanced.layerSettings,relativeSizes:true}},[24,28,24]),/isotropic/);
 assert.throws(()=>api.uniform(bg,bytes,cfg,{...advanced,layerSettings:{...advanced.layerSettings,relativeSizes:undefined}},[24,24,24]),/explicit relative or absolute/);
 assert.throws(()=>api.uniform(bg,bytes,cfg,advanced,[24,0,24]));
 assert.throws(()=>api.uniform(bg,bytes.slice(0,634),cfg,advanced,[24,24,24]));
 assert(src.includes("q.mode==='uniform'?cmbUniformLayerRecovery"));assert(src.includes('local resolution is NOT equivalent'));
 console.log('Explicit uniform layer recovery: aligned CAD, unchanged absolute layers, preview budget and reject paths PASS')
}

{
 const api=new Function(src.slice(a,b)+';return {uniform:cmbUniformLayerRecovery}')();
 function cube(lo,hi){const v=[[lo,lo,lo],[hi,lo,lo],[hi,hi,lo],[lo,hi,lo],[lo,lo,hi],[hi,lo,hi],[hi,hi,hi],[lo,hi,hi]],faces=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],bytes=new Uint8Array(684),dv=new DataView(bytes.buffer);dv.setUint32(80,12,true);let i=0;for(const f of faces)for(const ids of [[f[0],f[1],f[2]],[f[0],f[2],f[3]]]){let off=96+i++*50;for(const id of ids)for(const x of v[id]){dv.setFloat32(off,x,true);off+=4}}return bytes}
 const bg={axes:['0\n0.5 4 1\n1 4 1','0\n1 8 1','0\n1 8 1'],patches:input.patches,zones:''};
 const cfg={inside:[.11,.11,.11],minLevel:1,maxLevel:1,maxCells:20000};
 const adv={boxes:[],surfaceSettings:[{id:1,minLevel:1,maxLevel:1,layers:1},{id:2,minLevel:1,maxLevel:1,layers:1}],layerSettings:{expansionRatio:1.2,finalLayerThickness:.00390625,minThickness:.0009765625,relativeSizes:false,featureAngle:100},snapEnabled:true,transitionLayers:2,explicitFeatures:false};
 const A=cube(.25,.5),B=cube(.625,.875),v=api.uniform(bg,[A,B],cfg,adv,[24,24,24]);
 assert(v.nativeEligible);assert.equal(v.plan.cellCount,13824);assert.equal(v.expectedRetainedBeforeLayers,13392);assert.equal(v.expectedRetainedVolume,.96875);
 assert.deepEqual(v.surfaceRows.map(s=>s.name),['flSurface_001','flSurface_002']);
 assert(v.surfaceRows.every(s=>s.area_m2===.375&&s.volume_m3===.015625&&s.excludedCells===216&&s.expectedPatchFacesBeforeLayers===216&&s.requestedLayers===1));
 assert.equal(v.gaps.length,1);assert(v.gaps[0].separatingAxes.every(s=>s.cells===3));assert.equal(v.qualityCertified,false);assert.equal(v.geometryVerified,false);
 assert.deepEqual(v.settings.layerSettings,adv.layerSettings);assert(v.settings.surfaceSettings.every(s=>s.minLevel===0&&s.maxLevel===0&&s.layers===1));
 assert.throws(()=>api.uniform(bg,[A,A],cfg,adv,[24,24,24]));assert.throws(()=>api.uniform(bg,[A,cube(.5,.75)],cfg,adv,[24,24,24]));
 assert.throws(()=>api.uniform(bg,[A,B],{...cfg,inside:[.75,.75,.75]},adv,[24,24,24]));
 const thin=api.uniform(bg,[A,cube(.53125,.75)],cfg,adv,[32,32,32]);assert(thin.blockers.includes('inter-surface-clearance'));assert(!thin.nativeEligible);
 const unaligned=api.uniform(bg,[A,B],cfg,adv,[23,24,24]);assert(!unaligned.nativeEligible);assert.equal(unaligned.expectedRetainedBeforeLayers,null);
 assert(unaligned.unalignedSurfaces.some(x=>x.surface==='flSurface_002'));
 const layer=api.uniform(bg,[A,B],cfg,{...adv,layerSettings:{...adv.layerSettings,finalLayerThickness:.2}},[24,24,24]);assert(layer.blockers.includes('inter-surface-layer-clearance'));assert(!layer.nativeEligible);
 const asymmetric=api.uniform(bg,[A,B],cfg,{...adv,surfaceSettings:[{id:2,minLevel:1,maxLevel:1,layers:2}]},[24,24,24]);assert.deepEqual(asymmetric.surfaceRows.map(s=>s.requestedLayers),[0,2]);assert(asymmetric.surfaceRows[1].totalLayerThicknessM>.00390625);
 console.log('Multi-cuboid uniform control: exact analytic geometry, per-patch identity, gap/layer clearance, no false certification PASS');
}

{
 const api=new Function(src.slice(a,b)+';return {suggest:cmbSuggestUniformCounts,uniform:cmbUniformLayerRecovery}')();
 function cube(lo,hi){const v=[[lo,lo,lo],[hi,lo,lo],[hi,hi,lo],[lo,hi,lo],[lo,lo,hi],[hi,lo,hi],[hi,hi,hi],[lo,hi,hi]],faces=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],bytes=new Uint8Array(684),dv=new DataView(bytes.buffer);dv.setUint32(80,12,true);let i=0;for(const f of faces)for(const ids of [[f[0],f[1],f[2]],[f[0],f[2],f[3]]]){let off=96+i++*50;for(const id of ids)for(const x of v[id]){dv.setFloat32(off,x,true);off+=4}}return bytes}
 const bg={axes:['0\n0.5 4 1\n1 4 1','0\n1 8 1','0\n1 8 1'],patches:input.patches,zones:''};
 const cfg={inside:[.11,.11,.11],minLevel:1,maxLevel:1,maxCells:20000},adv={boxes:[],surfaceSettings:[{id:1,minLevel:1,maxLevel:1,layers:1},{id:2,minLevel:1,maxLevel:1,layers:1}],layerSettings:{expansionRatio:1.2,finalLayerThickness:.00390625,minThickness:.0009765625,relativeSizes:false,featureAngle:100},snapEnabled:true,transitionLayers:2,explicitFeatures:false};
 const stls=[cube(.25,.5),cube(.625,.875)];
 const q=api.suggest(bg,stls,cfg,adv,[17,17,17]);
 assert.deepEqual(q.counts,[24,24,24]);assert(q.nativeEligible);assert.equal(q.plan.cellCount,13824);assert.deepEqual(q.search.minimum,[17,17,17]);assert.equal(q.search.noAutomaticRun,true);
 assert.deepEqual(api.suggest(bg,stls,cfg,adv,[16,16,16]).counts,[16,16,16]);
 assert.deepEqual(api.suggest(bg,stls,cfg,adv,[16,17,16]).counts,[16,24,16]);
 assert.throws(()=>api.suggest(bg,stls,{...cfg,maxCells:13000},adv,[17,17,17]));
 assert.throws(()=>api.suggest(bg,stls,cfg,adv,[0,16,16]));
 assert.throws(()=>api.suggest(bg,stls,{...cfg,inside:[.125,.11,.11]},adv,[16,16,16]));
 assert.throws(()=>api.suggest(bg,stls,cfg,{...adv,layerSettings:{...adv.layerSettings,finalLayerThickness:.2}},[16,16,16]));
 const single=cube(.25,.75),one={...adv,surfaceSettings:[adv.surfaceSettings[0]]};
 assert.deepEqual(api.suggest(bg,single,cfg,one,[21,21,21]).counts,[24,24,24]);
 assert.deepEqual(api.suggest(bg,single,{...cfg,inside:[.2,.11,.11]},one,[20,20,20]).counts,[24,20,20]);
 // 1/32 gap: 32 counts is aligned but not enough clearance. Increase only
 // one separating axis to 64, retaining user minima on the other two.
 const gap=[cube(.25,.5),cube(.53125,.75)],wide={...cfg,maxCells:200000};
 const v=api.suggest(bg,gap,wide,adv,[32,32,32]);
 assert.deepEqual(v.counts.slice().sort((a,b)=>a-b),[32,32,64]);assert.equal(v.plan.cellCount,65536);assert(v.nativeEligible);
 assert(v.gaps[0].separatingAxes.some(x=>x.cells>=2));assert(v.search.candidateCounts.every(n=>n<=29));
 assert.throws(()=>api.suggest(bg,gap,{...cfg,maxCells:65000},adv,[32,32,32]));
 assert(src.includes("id=\"cmbRecoverySuggest\""));assert(src.includes("recoveryPreview.value.search=result.search"));
 console.log('Bounded minimum-cell uniform search, exact alignment, disjoint gap constraints, retained point and explicit no-run preview PASS');
}

{
 const api=new Function(src.slice(a,b)+'\n'+src.slice(src.indexOf('function cmbUniformBackgroundPreview('),src.indexOf('function cmbMount()'))+';return {summary:cmbFinalLayerSummary,rows:cmbExperimentLayerRows,csv:cmbExperimentLayerCsv,export:cmbExperimentExportEntries,imp:cmbImportExperiment,snapshot:cmbExperimentSnapshot}')();
 const one='flSurface_001',two='flSurface_002',native={faces:216,averageLayers:1,thicknessM:.004,thicknessPercent:100};
 const bad={requestedSurfaceLayers:{[one]:1},finalSurfaceLayerEvidence:{[one]:{...native,name:two,target:7,extra:'junk'}}};
 assert.deepEqual(api.summary(bad),[{name:one,target:1,...native}]);
 for(const target of ['1',0,9,NaN])assert.equal(api.summary({...bad,requestedSurfaceLayers:{[one]:target}}),null);
 const axis={points:[0,1],counts:[24],grading:[1]};
 const settings={inside:[.11,.11,.11],minLevel:0,maxLevel:0,maxCells:20000,boxes:[],surfaceSettings:[{id:1,minLevel:0,maxLevel:0,layers:1},{id:2,minLevel:0,maxLevel:0,layers:1}],layerSettings:{expansionRatio:1.2,finalLayerThickness:.004,minThickness:.001,relativeSizes:false,featureAngle:100},snapEnabled:true,transitionLayers:2,explicitFeatures:false,uniformBackground:false,diagnosticStage:'configured'};
 const A={schema:'foamlens/snappy-experiment/1',version:'14',distribution:'Ubuntu',domain:Array(3).fill([0,1]),patches:input.patches,axes:Array(3).fill(axis),settings,source:[{path:'constant/geometry/surface_001.stl',bytes:684,sha256:'a'.repeat(64)},{path:'constant/geometry/surface_002.stl',bytes:684,sha256:'b'.repeat(64)}],plannedCells:13824,finalCells:13392,quality:'mesh-ok-reported',generationExit:0,checkMeshExit:0,concaveCells:0,qualitySummary:{concaveCells:0},layers:[{name:one,target:1,...native},{name:two,target:1,...native,averageLayers:0,thicknessM:0,thicknessPercent:0}],layerPeakLowWeightFaces:12,qualityCertified:false,diagnosticOnly:true};
 const B={...A,layers:[{name:one,target:1,...native,averageLayers:.5,thicknessM:.002,thicknessPercent:50},{name:two,target:1,...native}],layerPeakLowWeightFaces:0};
 const rows=api.rows(A,B),find=(p,m,rr=rows)=>rr.find(r=>r.patch===p&&r.metric===m);
 assert.equal(rows.length,11);
 assert.deepEqual([find(one,'meanLayers').A,find(one,'meanLayers').B,find(one,'meanLayers').delta],[1,.5,-.5]);
 assert.equal(find(one,'meanLayers').statusB,'partial-retention');assert.equal(find(two,'meanThickness').statusA,'zero-extrusion');
 assert.equal(find(two,'meanThickness').delta,.004);assert.equal(find(two,'meanThickness').unit,'m');
 assert.equal(find(null,'attemptPeakLowWeightFaces').delta,-12);assert.equal(find(null,'attemptPeakLowWeightFaces').statusB,'attempt-only');assert(rows.every(r=>!r.coverageCertified));
 const diff={...B,source:[B.source[1],B.source[0]]};assert(api.rows(A,diff).every(r=>r.delta===null));
 const changed={...B,settings:{...B.settings,layerSettings:{...B.settings.layerSettings,finalLayerThickness:.008}}};
 assert.equal(find(one,'reportedThickness',api.rows(A,changed)).delta,null);assert.equal(find(one,'meanThickness',api.rows(A,changed)).delta,-.002);
 const missing={...B,layers:null,layerPeakLowWeightFaces:null};assert.equal(find(one,'meanLayers',api.rows(A,missing)).B,null);
 const prefix={...B,settings:{...B.settings,diagnosticStage:'snapped'},layers:null,layerPeakLowWeightFaces:null};
 assert.equal(find(one,'meanLayers',api.rows(A,prefix)).statusB,'not-executed');
 const failed={...B,generationExit:1};assert.equal(find(one,'meanLayers',api.rows(A,failed)).B,null);
 assert.equal(find(null,'attemptPeakLowWeightFaces',api.rows(A,failed)).B,null);
 const noRequest={...B,settings:{...B.settings,surfaceSettings:[]},layers:null,layerPeakLowWeightFaces:null};assert.equal(find(one,'requestedLayers',api.rows(A,noRequest)).statusB,'not-requested');
 const entries=api.export(A,B),csv=entries.find(x=>x.name==='layers.csv').data,comp=JSON.parse(entries.find(x=>x.name==='comparison.json').data);
 assert.equal(comp.layerRows.length,11);assert(csv.includes('"flSurface_001","meanLayers","layers",1,0.5,-0.5'));
 assert(csv.includes('"flSurface_002","meanThickness","m",0,0.004,0.004'));
 assert(api.csv(api.rows(A,missing)).includes('"flSurface_001","meanLayers","layers",1,,,'));
 assert.equal(api.imp(A).layerPeakLowWeightFaces,12);
 assert.equal(api.imp({...A,layerPeakLowWeightFaces:undefined}).layerPeakLowWeightFaces,null);
 assert.throws(()=>api.imp({...A,layerPeakLowWeightFaces:-1}));assert.throws(()=>api.imp({...A,generationExit:1}));
 assert.throws(()=>api.imp({...prefix,layerPeakLowWeightFaces:1}));assert.throws(()=>api.imp({...noRequest,layerPeakLowWeightFaces:1}));
 console.log('Per-patch A/B layer receipt identity, native stage/failure guards, missing-vs-zero, physical units, attempted defects and CSV PASS');
}

{
 const api=new Function(src.slice(a,b)+';return {uniform:cmbUniformLayerRecovery,suggest:cmbSuggestUniformTargetCounts}')();
 function cube(lo,hi){const v=[[lo,lo,lo],[hi,lo,lo],[hi,hi,lo],[lo,hi,lo],[lo,lo,hi],[hi,lo,hi],[hi,hi,hi],[lo,hi,hi]],faces=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],bytes=new Uint8Array(684),dv=new DataView(bytes.buffer);dv.setUint32(80,12,true);let i=0;for(const f of faces)for(const ids of [[f[0],f[1],f[2]],[f[0],f[2],f[3]]]){let off=96+i++*50;for(const id of ids)for(const x of v[id]){dv.setFloat32(off,x,true);off+=4}}return bytes}
 const bg={axes:['0\n0.5 4 1\n1 4 1','0\n1 8 1','0\n1 8 1'],patches:input.patches,zones:''};
 const cfg={inside:[.11,.11,.11],minLevel:1,maxLevel:1,maxCells:20000};
 const adv={boxes:[{min:[.05,.05,.05],max:[.23,.23,.23],level:2}],surfaceSettings:[{id:1,minLevel:1,maxLevel:2,layers:1}],layerSettings:{expansionRatio:1.2,finalLayerThickness:.00390625,minThickness:.0009765625,relativeSizes:false,featureAngle:100},snapEnabled:true,transitionLayers:2,explicitFeatures:false};
 const stl=cube(.25,.75),coarse=api.uniform(bg,stl,cfg,adv,[24,24,24]);
 assert.equal(coarse.projectedResolution.notCoarserThanProjectedTargets,false);assert.deepEqual(coarse.projectedResolution.minimumCounts,[32,32,32]);assert(coarse.projectedResolution.axes.every(a=>Math.abs(a.ratio-4/3)<1e-12));
 assert.throws(()=>api.suggest(bg,stl,cfg,adv,[24,24,24]),/32768 cells exceeds/);assert.equal(cfg.maxCells,20000);
 const fine=api.suggest(bg,stl,{...cfg,maxCells:40000},adv,[24,24,24]);assert.deepEqual(fine.counts,[32,32,32]);assert.equal(fine.plan.cellCount,32768);assert.equal(fine.expectedRetainedBeforeLayers,28672);assert(fine.projectedResolution.notCoarserThanProjectedTargets);assert.equal(fine.localResolutionEquivalent,false);assert.equal(fine.qualityCertified,false);assert.equal(fine.search.noAutomaticRun,true);assert.deepEqual(fine.settings.inside,cfg.inside);assert.deepEqual(fine.settings.layerSettings,adv.layerSettings);
 assert.throws(()=>api.suggest(bg,stl,{...cfg,maxCells:32767},adv,[24,24,24]));
 assert.throws(()=>api.suggest(bg,stl,{...cfg,maxCells:40000},adv,[0,24,24]));
 assert(src.includes('id="cmbRecoverySuggestTargets"'));assert(src.includes('nominal target'));
 console.log('Projected target-aware uniform recovery: explicit budget, nominal spacing, geometry and no false equivalence PASS');
}

{
 const api=new Function(src.slice(a,b)+';return {uniform:cmbUniformLayerRecovery,suggest:cmbSuggestUniformCounts,target:cmbSuggestUniformTargetCounts}')();
 function cube(lo,hi){const v=[[lo,lo,lo],[hi,lo,lo],[hi,hi,lo],[lo,hi,lo],[lo,lo,hi],[hi,lo,hi],[hi,hi,hi],[lo,hi,hi]],faces=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],bytes=new Uint8Array(684),dv=new DataView(bytes.buffer);dv.setUint32(80,12,true);let i=0;for(const f of faces)for(const ids of [[f[0],f[1],f[2]],[f[0],f[2],f[3]]]){let off=96+i++*50;for(const id of ids)for(const x of v[id]){dv.setFloat32(off,x,true);off+=4}}return bytes}
 const bg={axes:['0\n0.5 4 1\n1 4 1','0\n1 8 1','0\n1 8 1'],patches:input.patches,zones:''};
 const cfg={inside:[.11,.11,.11],minLevel:1,maxLevel:1,maxCells:40000};
 const adv={boxes:[{min:[.05,.05,.05],max:[.23,.23,.23],level:2}],surfaceSettings:[{id:1,minLevel:1,maxLevel:2,layers:1}],layerSettings:{expansionRatio:1.2,finalLayerThickness:.25,minThickness:.1,relativeSizes:true,featureAngle:60},snapEnabled:true,transitionLayers:2,explicitFeatures:false};
 const stl=cube(.25,.75),v=api.target(bg,stl,cfg,adv,[24,24,24]);
 assert.deepEqual(v.counts,[32,32,32]);assert.equal(v.layerSizing.mode,'relative-isotropic');assert.equal(v.layerSizing.nominalCellSizeM,1/32);assert.equal(v.layerSizing.nominalFinalThicknessM,.25/32);assert.equal(v.layerSizing.nominalMinimumThicknessM,.1/32);assert.equal(v.surfaceRows[0].totalLayerThicknessM,.25/32);assert.equal(v.layerSizing.actualThicknessVerified,false);assert.deepEqual(v.settings.layerSettings,adv.layerSettings);
 assert.equal(v.qualityCertified,false);assert.equal(v.localResolutionEquivalent,false);assert.equal(v.search.noAutomaticRun,true);
 assert.throws(()=>api.uniform(bg,stl,cfg,adv,[24,28,24]),/isotropic/);
 assert.throws(()=>api.target(bg,stl,{...cfg,maxCells:20000},adv,[24,24,24]),/budget/);
 assert.deepEqual(api.suggest(bg,stl,cfg,adv,[16,20,16]).counts,[20,20,20]);
 const rect={...bg,axes:[bg.axes[0],'0\n2 16 1',bg.axes[2]]};
 const r=api.suggest(rect,stl,{...cfg,maxCells:200000},adv,[16,20,16]);assert.deepEqual(r.counts,[16,32,16]);assert(r.layerSizing.isotropic);
 assert.throws(()=>api.suggest(bg,stl,{...cfg,maxCells:5000},adv,[16,20,16]));
 assert.throws(()=>api.uniform(bg,stl,cfg,{...adv,layerSettings:{...adv.layerSettings,finalLayerThickness:.95}},[24,24,24]));
 const absolute={...adv,layerSettings:{expansionRatio:1.2,finalLayerThickness:.004,minThickness:.001,relativeSizes:false}};
 const absPlan=api.uniform(bg,stl,cfg,absolute,[24,28,24]);assert.equal(absPlan.layerSizing.mode,'absolute_m');assert.equal(absPlan.layerSizing.featureAngle,60);assert.equal(absPlan.layerSizing.nominalFinalThicknessM,.004);assert.equal(absPlan.layerSizing.isotropic,false);assert.deepEqual(absPlan.settings.layerSettings,absolute.layerSettings);
 const wall=new Function(src.slice(a,b)+';return cmbWallRecovery')();
 const small={...cfg,maxCells:20000},snapshot=JSON.stringify([bg,small,adv]),bytes=stl.slice();
 const w=wall(bg,[stl],small,adv);
 assert.deepEqual(w.featureRisk,{angleDeg:60,rightAngleSegments:192,classification:'below-right-angle',measured:false});
 for(const [angle,expected] of [[75,'below-right-angle'],[90,'at-right-angle'],[100,'above-right-angle']]){
  const trial=wall(bg,stl,small,{...adv,layerSettings:{...adv.layerSettings,featureAngle:angle}});
  assert.equal(trial.featureRisk.classification,expected);assert.equal(trial.settings.layerSettings.featureAngle,angle);
 }
 assert.equal(w.plan.cellCount,19683);assert(w.nativeEligible);assert.equal(w.wallSpacingM,1/32);
 assert.equal(w.layerSizing.nominalFinalThicknessM,.25/32);assert.equal(w.layerSizing.actualThicknessVerified,false);
 assert.equal(w.localResolutionEquivalent,false);assert.equal(w.qualityCertified,false);assert.equal(w.geometryVerified,false);
 assert.deepEqual(w.settings.layerSettings,adv.layerSettings);assert.deepEqual(w.settings.inside,small.inside);
 assert.equal(w.settings.maxCells,20000);assert.equal(w.settings.snapEnabled,true);assert.deepEqual(w.settings.boxes,[]);
 for(const [i,e] of w.axisEvidence.entries()){
  assert.equal(e.loWall,1/32);assert.equal(e.hiWall,25/32);
  for(const row of e.intervals){
   if(row.wall)assert.equal(row.actual,1/32);
   for(const r of w.projectedResolution.originalIntervals[i].intervals){
    if(r.lo<row.hi&&r.hi>row.lo)assert(row.actual<=r.target);
   }
  }
 }
 assert.deepEqual(w.plan.axes[0].points,[0,1/32,.25,.5,.75,25/32,1]);
 assert.equal(JSON.stringify([bg,small,adv]),snapshot);assert.deepEqual(bytes,stl);
 assert(wall(bg,stl,{...small,maxCells:19682},adv).blockers.includes('native-cell-budget'));
 const onPlane=wall(bg,stl,{...small,inside:[.125,.11,.11]},adv);assert.deepEqual(onPlane.onGrid,['X']);assert(!onPlane.nativeEligible);
 assert.throws(()=>wall(bg,stl,{...small,inside:[.4,.4,.4]},adv),/outside/);
 assert.throws(()=>wall(bg,[stl,stl],small,adv),/one exact/);
 assert.throws(()=>wall(bg,stl.slice(1),small,adv));
 assert.throws(()=>wall(bg,stl,small,{...adv,layerSettings:{...adv.layerSettings,relativeSizes:undefined}}),/explicit/);
 assert.throws(()=>wall(bg,stl,small,{...adv,snapEnabled:false}),/snap/);
 assert.throws(()=>wall(bg,cube(.25,.74),small,adv),/not divisible/);
 assert.throws(()=>wall({...bg,axes:['0\n0.3 2 1\n1 5 1',...bg.axes.slice(1)]},stl,small,adv),/not divisible|block plane/);
 assert.throws(()=>wall({...bg,zones:'0 0 0 metal'},stl,small,adv),/unzoned/);
 assert(src.includes("q.mode==='wall'?cmbWallRecovery")&&src.includes('<option value="wall">'));
 const direct=new Function(src.slice(a,b)+';return cmbStructuredWall')();
 const q=direct(bg,[stl],small,adv),payload=apiNative(q.plan);
 function apiNative(plan){return new Function(src.slice(a,b)+';return cmbNativePayload')()(plan,'14')}
 assert.equal(q.plan.cellCount,17856);assert.equal(q.excludedCells,4096);assert.equal(q.wallFaces,1536);
 assert.equal(q.expectedFluidVolumeM3,.875);assert.deepEqual(q.widthsM,[.0078125]);assert(q.nativeEligible);assert(!q.qualityCertified);
 assert.equal(q.plan.blocks.reduce((n,r)=>n+r.cells,0),q.plan.cellCount);assert.equal(q.plan.boundary.at(-1).type,'wall');
 assert.equal(q.plan.boundary.at(-1).faces.length,10);
 assert.deepEqual(payload.structuredWall.min,[.25,.25,.25]);assert.equal(payload.patches.length,6);assert(!payload.snappy);
 assert.equal(JSON.stringify([bg,small,adv]),snapshot);assert.deepEqual(stl,bytes);
 assert.equal(direct(bg,stl,{...small,maxCells:17855},adv).nativeEligible,false);
 assert.throws(()=>direct(bg,[stl,stl],small,adv),/one exact/);
 assert.throws(()=>direct({...bg,patches:['flSurface_001',...bg.patches.slice(1)]},stl,small,adv),/conflicts/);
 assert.throws(()=>direct(bg,stl,{...small,inside:[.5,.5,.5]},adv),/outside/);
 assert.throws(()=>direct(bg,stl,small,{...adv,layerSettings:{...adv.layerSettings,relativeSizes:false,finalLayerThickness:.07,minThickness:.01}}),/projected/);
 const two=direct(bg,stl,cfg,{...adv,surfaceSettings:[{...adv.surfaceSettings[0],layers:2}],layerSettings:{expansionRatio:2,relativeSizes:false,finalLayerThickness:.015625,minThickness:.003}});
 assert.deepEqual(two.widthsM,[.0078125,.015625]);assert.equal(two.plan.cellCount,22904);assert.equal(two.wallFaces,1536);
 const dict=new Function(src.slice(a,b)+';return cmbDictionary')()(q.plan);
 assert.match(dict,/flSurface_001\s*\{\s*type wall;/);
 assert.equal((dict.match(/type patch;/g)||[]).length,6);
 assert.equal((dict.match(/\bhex \(/g)||[]).length,q.plan.blocks.length);
 assert.throws(()=>new Function(src.slice(a,b)+';return cmbNativePayload')()(q.plan,'14',true),/Split/);
 const offAxis=stl.slice();new DataView(offAxis.buffer).setFloat32(96,.26,true);
 assert.throws(()=>direct(bg,offAxis,small,adv));
 const blocked=direct(bg,stl,{...small,inside:[.2421875,.11,.11]},adv);
 assert(!blocked.nativeEligible);assert.deepEqual(blocked.onGrid,['X']);
 const refs=new Set(q.plan.blocks.flatMap(block=>block.vertices));
 assert(q.plan.boundary.every(p=>p.faces.every(f=>f.every(id=>refs.has(id)))));
 for(const id of ['cmbDirectRun','msWallControl','msWallLayer','msWallShow'])assert(src.includes('id="'+id+'"'));
 assert(src.includes("q.mode==='direct'||!v.nativeEligible"));
 assert(src.includes('structuredWallEvidence(r)')&&src.includes('wall-widths.csv'));
 console.log('Direct wall topology, projected spacing, preserved CAD and independent explicit layer widths PASS');
 console.log('Wall alignment preserves the projected spacing, CAD planes, original inputs and explicit budget PASS');
 console.log('Explicit isotropic relative-layer recovery and no automatic conversion; preserved native controls PASS');
}

{
 const {remember,match,snapshot}=new Function(src.slice(a,b)+';return{remember:cmbRememberConfirmedSurface,match:cmbSameConfirmedSurface,snapshot:cmbSnapshotStlBytes}')();
 const model={unit:'m',name:'CAD'},part='insert';
 const original=new Uint8Array(684);new DataView(original.buffer).setUint32(80,12,true);original[120]=9;
 const source={model,part,triangles:12,bytes:original},saved=remember(source);
 assert(match(saved,source),'Confirmed original bytes must remain valid');
 assert.notStrictEqual(saved.bytes,source.bytes,'Confirmation must own independent byte storage');
 const submitted=snapshot(source.bytes);
 assert.notStrictEqual(submitted,source.bytes);
 assert.deepEqual([...submitted],[...source.bytes]);
 const submittedStart=submitted[120];
 source.bytes[120]^=1;
 assert.equal(submitted[120],submittedStart,'Asynchronous native report must own source bytes after CAD edit');
 source.bytes[120]^=1;
 assert(src.includes('bytes:cmbSnapshotStlBytes(v.bytes),part:v.part'));
 assert.throws(()=>snapshot(new Uint8Array(0)));

 // Regression: edited original triangulation with same object/name/units/count
 // was accepted by metadata-only confirmation and reused the wrong layer IDs.
 original[120]^=1;
 assert(!match(saved,source),'Mutation of staged STL must invalidate surface-ID confirmation');
 original[120]^=1;
 assert(match(saved,{...source,bytes:Uint8Array.from(original)}),'Identical independent original bytes stay valid');
 assert(!match(saved,{...source,part:'another'}));
 assert(!match(saved,{...source,triangles:13}));
 model.unit='mm';assert(!match(saved,source));model.unit='m';
 const parent=new Uint8Array(700);parent.set(original,8);
 assert(match(saved,{...source,bytes:parent.subarray(8,692)}),'Correct byte offset must not invent drift');
 assert(!match(saved,{...source,bytes:parent}));
 assert.throws(()=>remember({...source,bytes:new Uint8Array(0)}));
 for(const token of ['selected.map(cmbRememberConfirmedSurface)','q.selected.map(cmbRememberConfirmedSurface)',
    'selected.some((v,i)=>!cmbSameConfirmedSurface(confirmedSurfaces[i],v))'])
  assert(src.includes(token),'Original UI must own strict byte-confirmation path');
 console.log('Original CAD per-surface immutable byte confirmations, STL mutation, offset, unit and layer IDs PASS');
}

async function testNativeStlSha256SourceBinding(){
 const core=src.slice(a,b),verify=new Function(core+';return cmbVerifyStagedStlSha256')();
 const hash=async(method,bytes)=>{assert.equal(method,'SHA-256');return require('node:crypto').webcrypto.subtle.digest(method,bytes)};
 const mk=(name,bytes)=>({file:name,bytes:Uint8Array.from(bytes)});
 const first=mk('surface_001.stl',[1,2,3,4,5]),second=mk('surface_002.stl',[6,7,8,9]);
 const digestHex=async b=>Buffer.from(await hash('SHA-256',b)).toString('hex');
 const report={stagingInputs:[
  {path:'system/controlDict',bytes:10,sha256:'f'.repeat(64)},
  {path:'constant/geometry/surface_001.stl',bytes:5,sha256:await digestHex(first.bytes)},
  {path:'constant/geometry/surface_002.stl',bytes:4,sha256:await digestHex(second.bytes)}
 ]};
 assert.equal(await verify([first,second],report,hash),true,'Actual original frozen STL SHA-256 must bind WSL receipt');
 for(const invalid of [
  {...report,stagingInputs:report.stagingInputs.filter(v=>!v.path.endsWith('surface_002.stl'))},
  {...report,stagingInputs:[...report.stagingInputs,report.stagingInputs[1]]},
  {...report,stagingInputs:report.stagingInputs.map(v=>v.path.endsWith('surface_001.stl')?{...v,bytes:6}:v)},
  {...report,stagingInputs:report.stagingInputs.map(v=>v.path.endsWith('surface_001.stl')?{...v,sha256:'0'.repeat(64)}:v)},
  {...report,stagingInputs:report.stagingInputs.map(v=>v.path.endsWith('surface_001.stl')?{...v,path:'constant/geometry/surface_003.stl'}:v)}
 ]){
  await assert.rejects(verify([first,second],invalid,hash));
 }
 const mutated=mk('surface_001.stl',[1,2,3,4,6]);
 await assert.rejects(verify([mutated,second],report,hash),/SHA-256 differs/);
 await assert.rejects(verify([second,first],report,hash),/Original CAD source snapshot unavailable|path, size, or checksum/);
 await assert.rejects(verify([first,second],{stagingInputs:[]},hash));
 await assert.rejects(verify([first,second],report,async()=>new Uint8Array(8).buffer),/SHA-256 differs/);
 assert(src.includes('await cmbVerifyStagedStlSha256(surface,r);if(token!==revision)return;'));
 console.log('Original native WSL provenance: frozen STL hashes, missing/swapped/mutated source and manifest negatives PASS');
}
testNativeStlSha256SourceBinding().catch(e=>{console.error(e);process.exitCode=1});
