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
  const data=ms.refinementExport(r,d);
  assert.equal(JSON.parse(data[0].data).qualityCertified,false);
  const {sets:derived,...record}=d;
  const meshHashes=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,createHash('sha256').update(v).digest('hex')]));
  const setHashes=Object.fromEntries(Object.entries(sets).map(([k,v])=>[k,createHash('sha256').update(v).digest('hex')]));
  records.push({name,checkMesh:receipt.status,meshHashes,setHashes,...record});
  const out=path.join(dir,name,'refinement-diagnostics');fs.mkdirSync(out,{recursive:true});
  for(const entry of data)fs.writeFileSync(path.join(out,entry.name),entry.data);
  console.log('ACTUAL_REFINEMENT '+JSON.stringify({name,cells:receipt.cells,levels:d.levels,transitionCells:d.transitionCells,defects:d.defects}));
 }catch(e){errors.push({name,error:e.message});console.error('REFINEMENT_DIAGNOSTIC_BLOCKED '+name+': '+e.message)}
}
fs.writeFileSync(path.join(dir,'refinement-diagnostics.json'),JSON.stringify({version,records,errors,qualityCertified:false},null,2)+'\n');
assert.equal(errors.length,0,'Actual Mesh Studio diagnostics incomplete');
