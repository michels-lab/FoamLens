'use strict';
// Consume actual native CI output using the same topology/defect parser
// as Mesh Studio. This separate diagnostic never overrides strict checkMesh.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const dir=path.resolve(process.argv[2]||''),version=process.argv[3];
assert(['13','14'].includes(version),'Explicit Foundation version required');
const summary=JSON.parse(fs.readFileSync(path.join(dir,'summary.json'),'utf8'));
assert.equal(summary.version,version);assert.equal(summary.suite,'snappy');
const source=fs.readFileSync(path.join(__dirname,'../desktop/src/FoamLensDesktop/frontend/v24-z-cad-blockmesh-designer.js'),'utf8');
const a=source.indexOf('/* FOAMLENS_MESH_STUDIO_CORE_START */'),b=source.indexOf('/* FOAMLENS_MESH_STUDIO_CORE_END */');
assert(a>=0&&b>a);
const ms=new Function(source.slice(a,b)+';return msCore')();
const names=['snappy','snappy-multi','snappy-advanced','snappy-conformal-bands','snappy-prefix-castellated','snappy-multi-prefix-castellated','snappy-advanced-prefix-castellated','snappy-advanced-prefix-snapped'];
const errors=[],records=[];
for(const name of names){
 try{
  const receipt=summary.scenarios[name]?.quality?.find(q=>q.file==='checkMesh.log');
  assert(receipt&&['checks-failed','mesh-ok-reported'].includes(receipt.status)&&receipt.exitCode===0,'Missing determinate actual checkMesh evidence');
  const root=path.join(dir,name,'constant/polyMesh'),files={};
  const read=n=>fs.readFileSync(path.join(root,n),'utf8');
  for(const key of ['points','faces','owner','neighbour','boundary'])files['constant/polyMesh/'+key]=read(key);
  const topology=ms.fromNativeReport({schema:'foamlens/native-snappy-mesh/1',originalCaseModified:false,meshGenerated:true,generationExit:0,files});
  assert.equal(topology.cells.length,receipt.cells,'Actual parser and native cell count disagree');
  const levelFile=path.join(root,'cellLevel');
  assert(fs.existsSync(levelFile),'Native cellLevel unavailable, no transition attribution');
  files['constant/polyMesh/cellLevel']=read('cellLevel');
  const sets={};
  for(const key of ['concaveCells','underdeterminedCells','lowWeightFaces']){
   const file=path.join(root,'sets',key);
   if(fs.existsSync(file))sets[key]=fs.readFileSync(file,'utf8')
  }
  // Native log records are independently matched to the exact defect sets.
  const fullLog=fs.readFileSync(path.join(dir,name,'checkMesh.log'),'utf8');
  for(const [key,label] of [['concaveCells','concave cells'],['underdeterminedCells','under-determined cells'],['lowWeightFaces','faces with low interpolation weights']]){
   const count=[...fullLog.matchAll(new RegExp('Writing (\\d+) '+label+' to set '+key+'\\s*$','gm'))];
   assert(count.length<=1,'Ambiguous native set count');
   if(count.length===1)assert(sets[key],'Native defect set not captured: '+key);
  }
  const r={generationUtility:'snappyHexMesh',version,refinementLevelStatus:'captured',nativeQualitySummary:receipt.metrics,qualityStatus:receipt.status,checkMeshExit:receipt.exitCode,files,sets};
  const captured=ms.generatedSets(r,null,topology);assert.deepEqual(captured.warnings,[]);
  const d=ms.generatedRefinement(r,null,topology,captured.sets);
  assert(d&&d.qualityCertified===false);assert.equal(d.levelRows.reduce((n,x)=>n+x.cells,0),receipt.cells);
  assert.equal(d.facePairRows.reduce((n,x)=>n+x.faces,0),topology.faces.length);
  for(const [key,field] of [['concaveCells','concavity'],['underdeterminedCells','underdetermined'],['lowWeightFaces','lowWeight']]){
   const set=captured.sets.find(v=>v.name===key);
   if(set)assert.equal(d.defects[field]?.total,set.values.length);
  }
  const qdir=path.join(dir,name,'nativeQuality');
  assert.equal(fs.readFileSync(qdir+'.exit','utf8').trim(),'0','Native metric extraction failed');
  const nativeMetricsManifest=fs.readFileSync(path.join(qdir,'complete.txt'),'utf8');
  const nativeMetrics=Object.fromEntries(['cellDeterminant','cellSupportFaces'].map(k=>[k,fs.readFileSync(path.join(qdir,k+'.csv'),'utf8')]));
  const nativeReceipt={nativeMetricsManifest,nativeMetrics,nativeMetricsStatus:'captured'};
  const determinants=ms.generatedMetric(nativeReceipt,null,topology,'cellDeterminant').values;
  const support=ms.generatedMetric(nativeReceipt,null,topology,'cellSupportFaces').values;
  const low=determinants.filter(v=>v.value<.001).map(v=>v.id);
  const nativeLow=captured.sets.find(v=>v.name==='underdeterminedCells')?.values||[];
  assert.deepEqual(low,[...nativeLow].sort((a,b)=>a-b),'Native determinant field differs from actual checkMesh set');
  const minimum=determinants.reduce((n,v)=>Math.min(n,v.value),Infinity);
  assert(Number.isFinite(receipt.metrics?.minDeterminant)&&Math.abs(minimum-receipt.metrics.minDeterminant)<=1e-9*Math.max(1,Math.abs(minimum)),'Native determinant minimum differs from checkMesh');
  const bySupport={};for(const cell of low){const n=support[cell].value;bySupport[n]=(bySupport[n]||0)+1}
  const determinantEvidence={minimum,belowThreshold:low.length,threshold:.001,defectiveCellsBySupportFaceCount:bySupport,metricHashes:Object.fromEntries(Object.entries(nativeMetrics).map(([k,v])=>[k,createHash('sha256').update(v).digest('hex')]))};
  const data=ms.refinementExport(r,d);
  assert.equal(JSON.parse(data[0].data).qualityCertified,false);
  const {sets:derived,...record}=d;
  const meshHashes=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,createHash('sha256').update(v).digest('hex')]));
  const setHashes=Object.fromEntries(Object.entries(sets).map(([k,v])=>[k,createHash('sha256').update(v).digest('hex')]));
  records.push({name,checkMesh:receipt.status,meshHashes,setHashes,determinantEvidence,...record});
  console.log('ACTUAL_DETERMINANT '+JSON.stringify({name,...determinantEvidence}));
  const out=path.join(dir,name,'refinement-diagnostics');fs.mkdirSync(out,{recursive:true});
  for(const entry of data)fs.writeFileSync(path.join(out,entry.name),entry.data);
  console.log('ACTUAL_REFINEMENT '+JSON.stringify({name,cells:receipt.cells,levels:d.levels,transitionCells:d.transitionCells,defects:d.defects}));
 }catch(e){errors.push({name,error:e.message});console.error('REFINEMENT_DIAGNOSTIC_BLOCKED '+name+': '+e.message)}
}
fs.writeFileSync(path.join(dir,'refinement-diagnostics.json'),JSON.stringify({version,records,errors,qualityCertified:false},null,2)+'\n');
assert.equal(errors.length,0,'Actual Mesh Studio diagnostics incomplete');

// Distinguish actual full face-count retention from the rounded mean layer
// table. These are synthetic CAD control cases run by genuine Foundation.
const coverageCases=[
 ['snappy-advanced-uniform-relative60-control',1,0],
 ['snappy-advanced-uniform-relative100-control',1,1],
 ['snappy-advanced-uniform-target-control',1,1],
 ['snappy-multi-uniform-layer-control',2,1],
 ['snappy-advanced-wall-absolute100-control',1,1],
 ['snappy-advanced-wall-relative100-control',1,1],
 ['snappy-advanced-wall-relative60-control',1,0]
];
const coverageRecords=[];
for(const [name,patches,expectedFraction] of coverageCases){
 const dirCase=path.join(dir,name),root=path.join(dirCase,'constant/polyMesh');
 const quality=summary.scenarios[name]?.quality?.find(v=>v.file==='checkMesh.log');
 assert(quality&&quality.status==='mesh-ok-reported'&&quality.exitCode===0,'Missing actual layer-control quality '+name);
 const files=Object.fromEntries(['points','faces','owner','neighbour','boundary'].map(k=>['constant/polyMesh/'+k,fs.readFileSync(path.join(root,k),'utf8')]));
 const requestedSurfaceLayers=Object.fromEntries(Array.from({length:patches},(_,i)=>['flSurface_'+String(i+1).padStart(3,'0'),1]));
 const layerFaceField=fs.readFileSync(path.join(dirCase,'0/nSurfaceLayers'),'utf8');
 const evidence=ms.generatedLayerCoverage({schema:'foamlens/native-snappy-mesh/1',generationUtility:'snappyHexMesh',generationExit:0,meshGenerated:true,originalCaseModified:false,files,layerStageEnabled:true,layerFaceFieldStatus:'captured',layerFaceField,requestedSurfaceLayers});
 assert.equal(evidence.rows.length,patches);
 for(const row of evidence.rows){assert.equal(row.fullFaceFraction,expectedFraction,name+' '+row.patch);assert.equal(row.partialFaces,0);assert.equal(row.fullMeshAreaFraction,expectedFraction);assert(row.totalAreaM2>0)}
 const layerThicknessFields=Object.fromEntries(['thickness','thicknessFraction'].map(k=>[k,fs.readFileSync(path.join(dirCase,'0',k),'utf8')]));
 const thickness=ms.generatedLayerThickness({schema:'foamlens/native-snappy-mesh/1',version,generationUtility:'snappyHexMesh',generationExit:0,meshGenerated:true,originalCaseModified:false,files,layerStageEnabled:true,layerFaceFieldStatus:'captured',layerFaceField,requestedSurfaceLayers,layerThicknessFields,layerThicknessStatuses:{thickness:'captured',thicknessFraction:'captured'}});
 for(const metric of Object.values(thickness.metrics)){assert.equal(metric.status,'captured',JSON.stringify(metric));assert.equal(metric.rows.length,patches);for(const row of metric.rows){assert.equal(row.positiveWithoutLayers,0);assert.equal(row.zeroWithLayers,0);if(expectedFraction===0)assert.equal(row.retainedAreaWeightedMean,null);else assert(row.retainedAreaWeightedMean>0)}}
 const receipt={schema:'foamlens/native-snappy-mesh/1',version,generationUtility:'snappyHexMesh',generationExit:0,meshGenerated:true,originalCaseModified:false,files,layerStageEnabled:true,layerFaceFieldStatus:'captured',layerFaceField,requestedSurfaceLayers,layerThicknessFields,layerThicknessStatuses:{thickness:'captured',thicknessFraction:'captured'},qualityStatus:quality.status};
 const mesh=ms.fromNativeReport(receipt),faceMaps={};
 for(const metric of ['nSurfaceLayers','missingLayers','thickness','thicknessFraction']){
  const q=ms.generatedLayerMetric(receipt,metric,'',mesh),csv=ms.layerMetricCsv(q.values);
  const total=evidence.rows.reduce((n,r)=>n+r.faces,0);
  assert.equal(q.conflicts,0);assert.equal(q.eligible,total);assert.equal(new Set(q.values.map(v=>v.id)).size,total);
  assert.equal(q.missing,total*(1-expectedFraction));assert.equal(csv.trimEnd().split('\n').length,total+1);
  for(const row of q.values){
   assert.equal(row.layers,expectedFraction);
   const patch=mesh.patches.find(p=>p.name===row.patch);
   assert.equal(row.id,patch.start+row.localFace);assert(row.localFace<patch.count);
   if(metric==='missingLayers')assert.equal(row.value,1-expectedFraction);
   if(name.includes('-wall-')&&metric==='thickness')assert.equal(row.value,expectedFraction*(name.includes('absolute')?.00390625:.0078125));
  }
  const mapped=ms.qualityMap(mesh,q);assert.equal(mapped.total,total);
  assert.equal(ms.qualityFacePolygons(mesh,mapped,'faceSet').length,mapped.points.length);
  fs.writeFileSync(path.join(dirCase,'layer-map-'+metric+'.csv'),csv);
  faceMaps[metric]={unit:q.unit,faces:total,missing:q.missing,sha256:createHash('sha256').update(csv).digest('hex')};
 }
 console.log('ACTUAL_LAYER_MAP '+JSON.stringify({name,faceMaps}));
 fs.writeFileSync(path.join(dirCase,'layer-thickness.csv'),ms.layerThicknessCsv(thickness));
 console.log('ACTUAL_LAYER_THICKNESS '+JSON.stringify({name,metrics:thickness.metrics}));
 coverageRecords.push({name,sha256:createHash('sha256').update(layerFaceField).digest('hex'),thicknessHashes:Object.fromEntries(Object.entries(layerThicknessFields).map(([k,v])=>[k,createHash('sha256').update(v).digest('hex')])),thickness,...evidence});
 fs.writeFileSync(path.join(dirCase,'layer-face-counts.csv'),ms.layerCoverageCsv(evidence));
 console.log('ACTUAL_LAYER_FACE_COUNTS '+JSON.stringify({name,rows:evidence.rows}));
}
fs.writeFileSync(path.join(dir,'layer-face-coverage.json'),JSON.stringify({version,records:coverageRecords,qualityCertified:false},null,2)+'\n');
