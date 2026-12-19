'use strict';
// Native evidence: no fixture reconstruction. Read the actual Foundation
// polyMesh and native quality CSV produced by the existing isolated runner.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{prepare}=require('./cad_conformal_request.cjs');
const root=path.resolve(process.argv[2]),version=process.argv[3];
assert(['13','14'].includes(version));
const src=fs.readFileSync(path.join(__dirname,'../desktop/src/FoamLensDesktop/frontend/v24-z-cad-blockmesh-designer.js'),'utf8');
const a=src.indexOf('/* FOAMLENS_MESH_STUDIO_CORE_START */'),b=src.indexOf('/* FOAMLENS_MESH_STUDIO_CORE_END */');
const core=new Function(src.slice(a,b)+';return msCore')();
const i=src.indexOf('/* FOAMLENS_BLOCKMESH_DESIGN_CORE_START */'),j=src.indexOf('/* FOAMLENS_BLOCKMESH_DESIGN_CORE_END */');
const dictionary=new Function(src.slice(i,j)+';return cmbDictionary')();
const start=src.indexOf('function flCartesianPlanMatches('),end=src.indexOf('function flVerifyRequestedMeshPlan(',start);
const matches=new Function(src.slice(start,end)+';return flCartesianPlanMatches')();
for(const depth of [1,2]){
 const dir=path.join(root,'direct-wall-'+depth),read=f=>fs.readFileSync(path.join(dir,f),'utf8');
 assert.equal(read('detected-version.txt').trim(),version);
 for(const f of ['generation','checkMesh','nativeQuality'])assert.equal(read(f+'.exit').trim(),'0',f);
 assert(read('checkMesh.log').includes('Mesh OK.'),'strict native checkMesh');
 const original=JSON.parse(read('original-request.json')),q=prepare(original,'direct'),plan=JSON.parse(read('direct-receipt.json'));
 assert.deepEqual(plan,q.direct);assert.deepEqual(JSON.parse(read('prepared-request.json')),q.payload);
 assert(matches(read('system/blockMeshDict'),dictionary(q.plan)),'Native dictionary matches exact UI plan');
 const files={},hashes={};
 for(const name of ['points','faces','owner','neighbour','boundary']){
  const key='constant/polyMesh/'+name,raw=fs.readFileSync(path.join(dir,key));files[key]=raw.toString('utf8');hashes[name]=createHash('sha256').update(raw).digest('hex');
 }
 const report={schema:'foamlens/native-cartesian-mesh/1',generationUtility:'blockMesh',originalCaseModified:false,meshGenerated:true,generationExit:0,plannedCells:plan.plannedCells,structuredWallPlan:plan,files};
 const actual=core.structuredWallEvidence(report);
 assert.equal(actual.faces,1536);assert.equal(actual.rows.length,1536);
 assert.equal(actual.widthsMatch,true);assert(Math.abs(actual.volumeM3-.875)<1e-8);
 assert(actual.areasM2.every(x=>Math.abs(x-.25)<1e-8));
 assert.deepEqual(actual.layers.map(x=>x.targetM),depth===1?[.015625]:[.0078125,.015625]);
 for(const p of actual.layers)assert(p.maxErrorM<1e-9);
 const mesh=core.fromNativeReport(report),numeric=(name,n)=>{
  const lines=read('nativeQuality/'+name+'.csv').trim().split(/\r?\n/);assert.equal(lines.shift(),'id,value');assert.equal(lines.length,n);
  return lines.map((row,i)=>{const [id,v]=row.split(',');assert.equal(Number(id),i);const x=Number(v);assert(Number.isFinite(x)&&x>0);return x})
 };
 const volumes=numeric('cellVolume',mesh.cells.length),weights=numeric('faceWeight',mesh.neighbour.length);
 const volume=volumes.reduce((a,b)=>a+b,0),minFaceWeight=weights.reduce((a,b)=>Math.min(a,b),Infinity);
 assert(Math.abs(volume-.875)<1e-8);assert(minFaceWeight>.05);
 const csv=core.structuredWallCsv(actual);assert.equal(csv.trim().split('\n').length,1536*depth+1);
 // Negative regressions on the actual mesh: false requested thickness,
 // wrong wall identity/type, different requested fluid volume.
 const bad={...report,structuredWallPlan:{...plan,widthsM:plan.widthsM.map(v=>v*1.1)}};
 assert.equal(core.structuredWallEvidence(bad).widthsMatch,false);
 assert.throws(()=>core.structuredWallEvidence({...report,structuredWallPlan:{...plan,wallFaces:1537}}),/face count/);
 assert.throws(()=>core.structuredWallEvidence({...report,structuredWallPlan:{...plan,expectedFluidVolumeM3:.9}}),/fluid volume/);
 fs.writeFileSync(path.join(dir,'direct-wall-columns.csv'),csv);
 const {rows,...summary}=actual;
 fs.writeFileSync(path.join(dir,'independent-direct-wall-evidence.json'),JSON.stringify({...summary,version,meshHashes:hashes,nativeVolumeM3:volume,minFaceWeight,solverReady:false},null,2));
 console.log('DIRECT_WALL_ACTUAL',version,depth,JSON.stringify({cells:plan.plannedCells,volume,faces:actual.faces,layers:actual.layers,minFaceWeight}));
}
