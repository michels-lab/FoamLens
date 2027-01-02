'use strict';
// Re-read the actual native mesh, independently of the planner's claimed area/volume.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../desktop/src/FoamLensDesktop/frontend/v24-z-cad-blockmesh-designer.js'),'utf8');
const a=src.indexOf('/* FOAMLENS_MESH_STUDIO_CORE_START */'),b=src.indexOf('/* FOAMLENS_MESH_STUDIO_CORE_END */');
const ms=new Function(src.slice(a,b)+';return msCore;')();
const [out,version]=process.argv.slice(2);
const read=(folder,name)=>fs.readFileSync(path.join(folder,name),'utf8');
const json=(folder,name)=>JSON.parse(read(folder,name));
function volume(mesh){
 const origin=mesh.points[0],rel=p=>p.map((x,d)=>x-origin[d]);let n=0;
 for(let i=mesh.neighbour.length;i<mesh.faces.length;i++){
  const p=mesh.faces[i].map(j=>rel(mesh.points[j])),a=p[0];
  for(let j=1;j<p.length-1;j++){const b=p[j],c=p[j+1];n+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6}
 }return n
}
for(const name of ['snappy','snappy-multi','snappy-advanced']){
 const d=path.join(out,name),files={};
 for(const f of ['points','faces','owner','neighbour','boundary']){let p='constant/polyMesh/'+f;files[p]=read(d,p)}
 const original=json(d,'original-request.json'),prepared=json(d,'prepared-request.json'),plan=json(d,'conformal-receipt.json');
 assert.equal(read(d,'checkMesh.exit').trim(),'0');
 const log=read(d,'checkMesh.log');
 assert.match(log,/^\s*Mesh OK\.\s*$/m);assert(!/^\s*Failed \d+ mesh checks?/m.test(log));
 const weight=Number(log.match(/Face interpolation weight\s*:\s*minimum:\s*([\d.eE+-]+)/)?.[1]);
 assert(Number.isFinite(weight)&&weight>=.05,'Native interpolation weight must independently pass 0.05');
 const r={schema:'foamlens/native-snappy-mesh/1',meshGenerated:true,originalCaseModified:false,generationExit:0,generationUtility:'snappyHexMesh',version,files};
 const mesh=ms.fromNativeReport(r);
 assert(plan.schema==='foamlens/conformal-native-refinement/1');assert(mesh.cells.length<=original.snappy.maxCells);assert.deepEqual(prepared.snappy.inside,original.snappy.inside);
 for(const key of ['stlBase64','surfaces','layerSettings'])assert.deepEqual(prepared.snappy[key],original.snappy[key]);
 const expected=1-plan.requestedSurfaces.reduce((n,v)=>n+v.volume_m3,0),actual=volume(mesh);
 assert(Math.abs(actual-expected)<1e-8,actual+' != '+expected);
 const patchAreas=plan.requestedSurfaces.map((q,i)=>{
  const p=mesh.patches.find(x=>x.name==='flSurface_'+String(i+1).padStart(3,'0'));assert(p&&p.type==='wall');
  let area=0;for(let id=p.start;id<p.start+p.count;id++){
   const pts=mesh.faces[id].map(j=>mesh.points[j]);const tol=plan.nominalPitchM*1e-5;
   assert(pts.every(pt=>pt.every((v,d)=>v>=q.min[d]-tol&&v<=q.max[d]+tol)));
   assert([0,1,2].some(d=>[q.min[d],q.max[d]].some(v=>pts.every(pt=>Math.abs(pt[d]-v)<tol))),name+' native wall plane mismatch');
   area+=ms.faceGeometry(mesh,id).area_m2;
  }
  const [x,y,z]=q.max.map((v,d)=>v-q.min[d]);assert(Math.abs(area-2*(x*y+y*z+z*x))<1e-8);
  return {name:p.name,faces:p.count,area};
 });
 let layers=null;
 if(name==='snappy-advanced'){
  const layerFaceField=read(d,'0/nSurfaceLayers');
  const report={...r,requestedSurfaceLayers:{flSurface_001:1},layerStageEnabled:true,layerFaceFieldStatus:'captured',layerFaceField};
  layers=ms.generatedLayerCoverage(report);
  assert(layers.rows.length===1&&layers.rows[0].counts.reduce((n,x)=>n+x,0)===patchAreas[0].faces);
  // Negative cases must reject mismatched fields and a forged requested patch.
  assert.throws(()=>ms.generatedLayerCoverage({...report,layerFaceField:layerFaceField.replace(/object\s+nSurfaceLayers/, 'object thickness')}));
  assert.throws(()=>ms.generatedLayerCoverage({...report,requestedSurfaceLayers:{flSurface_999:1}}));
  assert.equal(ms.generatedLayerCoverage({...report,layerFaceFieldStatus:'unavailable'}),null);
  fs.writeFileSync(path.join(d,'layer-coverage.csv'),ms.layerCoverageCsv(layers));
 }
 const proof={cells:mesh.cells.length,volumeM3:actual,minFaceWeight:weight,patchAreas,layers};
 fs.writeFileSync(path.join(d,'geometric-evidence.json'),JSON.stringify(proof,null,2));
 console.log('NATIVE_CONFORMAL_PROOF',version,name,JSON.stringify(proof));
}

// Local-octree diagnostic: bind original cellLevel and native defect IDs to
// the same parsed mesh. This is deliberately separate from strict Mesh OK
// controls. It does not reclassify a rejected octree as accepted.
{
 const d=path.join(out,'snappy-refinement-diagnostic'),files={};
 for(const f of ['points','faces','owner','neighbour','boundary','cellLevel']){
  const p='constant/polyMesh/'+f;files[p]=read(d,p);
 }
 const r={schema:'foamlens/native-snappy-mesh/1',meshGenerated:true,originalCaseModified:false,generationExit:0,generationUtility:'snappyHexMesh',version,files,refinementLevelStatus:'captured',sets:{}};
 const mesh=ms.fromNativeReport(r),log=read(d,'checkMesh.log');
 const nativeConcave=log.match(/Concave cells \(using face planes\) found, number of cells:\s*(\d+)/);
 const nativeCount=nativeConcave?Number(nativeConcave[1]):null;
 for(const name of ['concaveCells','underdeterminedCells','lowWeightFaces']){
  const file=path.join(d,'constant/polyMesh/sets',name);
  if(fs.existsSync(file))r.sets[name]=fs.readFileSync(file,'utf8');
 }
 if(nativeCount!==null)r.nativeQualitySummary={concaveCells:nativeCount};
 const captured=ms.generatedSets(r,null,mesh);
 assert.deepEqual(captured.warnings,[]);
 const evidence=ms.generatedRefinement(r,null,mesh,captured.sets);
 assert(evidence&&evidence.transitionFaces>0&&evidence.qualityCertified===false);
 assert.equal(Object.values(evidence.levels).reduce((n,x)=>n+x,0),mesh.cells.length);
 if(nativeCount!==null&&nativeCount>0){
  assert.equal(evidence.concaveCells,nativeCount);
  assert(evidence.concaveAtTransition>0&&evidence.concaveAtTransition<=nativeCount);
 }
 fs.writeFileSync(path.join(d,'refinement-transition-evidence.json'),JSON.stringify(evidence,null,2));
 console.log('NATIVE_TRANSITION_DIAGNOSTIC',version,JSON.stringify({transitionFaces:evidence.transitionFaces,transitionCells:evidence.transitionCells,concave:evidence.defects.concavity}));
}
