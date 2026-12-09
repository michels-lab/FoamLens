'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const dir=path.resolve(process.argv[2]),version=process.argv[3];
assert(['13','14'].includes(version));
const src=fs.readFileSync(path.join(__dirname,'../desktop/src/FoamLensDesktop/frontend/v24-z-cad-blockmesh-designer.js'),'utf8');
const a=src.indexOf('/* FOAMLENS_MESH_STUDIO_CORE_START */'),b=src.indexOf('/* FOAMLENS_MESH_STUDIO_CORE_END */'),c=src.indexOf('function flVerifyMeshOutputReceipt('),d=src.indexOf('async function flVerifyMeshStaging(',c);
assert(a>=0&&b>a&&c>=0&&d>c);
const ms=new Function(src.slice(a,b)+';return msCore')();
const verify=new Function('msCore',src.slice(c,d)+';return flVerifyNativeMeshTopology')(ms);
(async()=>{
 const receipts=[];
 for(const [name,utility,expected] of [['cartesian','blockMesh',{metal:256,mold:256}],['gmsh','gmshToFoam',{fl_3_101:8,fl_3_102:8}]]){
  const root=path.join(dir,name),regions={},hashes={};
  assert.equal(fs.readFileSync(path.join(root,'detected-version.txt'),'utf8').trim(),version);
  for(const step of ['generation','checkMesh','splitMeshRegions'])assert.equal(fs.readFileSync(path.join(root,step+'.exit'),'utf8').trim(),'0');
  for(const [region,expectedCells] of Object.entries(expected)){
   const files={};hashes[region]={};
   assert.equal(fs.readFileSync(path.join(root,'checkMesh.'+region+'.exit'),'utf8').trim(),'0');
   for(const f of ['points','faces','owner','neighbour','boundary']){
    const raw=fs.readFileSync(path.join(root,'constant',region,'polyMesh',f));files['constant/polyMesh/'+f]=raw.toString('utf8');hashes[region][f]=createHash('sha256').update(raw).digest('hex')
   }
   regions[region]={expectedCells,files}
  }
  const plannedCells=Object.values(expected).reduce((a,b)=>a+b,0),report={schema:utility==='blockMesh'?'foamlens/native-cartesian-mesh/1':'foamlens/native-gmsh-mesh/1',generationUtility:utility,version,requestedVersion:version,originalCaseModified:false,meshGenerated:true,generationExit:0,splitRequested:true,splitExit:0,plannedCells,files:{},regions};
  const receipt=await verify(report,expected,{yieldFrame:async()=>{}});
  assert.equal(receipt.status,'verified');assert.equal(receipt.totalCells,plannedCells);assert.equal(receipt.qualityCertified,false);
  const first=Object.keys(expected)[0],last=Object.keys(expected)[1],mismatch={...report,regions:{...regions,[first]:{...regions[first],expectedCells:expected[first]+1},[last]:{...regions[last],expectedCells:expected[last]-1}}};
  await assert.rejects(()=>verify(mismatch,{...expected,[first]:expected[first]+1,[last]:expected[last]-1},{yieldFrame:async()=>{}}),/cell count/);
  receipts.push({name,version,hashes,...receipt});console.log('ACTUAL_NATIVE_TOPOLOGY '+JSON.stringify({name,version,totalCells:receipt.totalCells,regions:receipt.regions}));
 }
 fs.writeFileSync(path.join(dir,'native-topology-receipts.json'),JSON.stringify({version,receipts},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1});
