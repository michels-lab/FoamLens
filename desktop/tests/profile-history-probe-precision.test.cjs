'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','frontend','v14-zz-field-workspace.js'),'utf8');
function sl(a,b){const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i,'Missing source '+a);return src.slice(i,j)}
// Import the actual owner without accidentally overriding the mocked
// field-selector function from an unrelated source slice.
const native=sl('function fwFieldTsGroupToken(','function fwFieldTsGroup(slot)')+
  sl('function fwFieldTsMetric(','function fwFieldTsSource(slot)')+
  sl('function fwNearestFlatIndex(','function fwProfileSeriesAll()')+
  sl('function fwProbeMatchesFieldSource(','async function fwBuildProfileHistory(')+
  ';return fwBuildProbeFieldHistory;';
async function run(){
 const c={id:'B14',name:'B14',dash:'solid'},g={name:'T',kind:'scalar',storage:'volume',times:[0,10]};
 const mesh={cellCount:2,cellCenters:[0.499999999,0,0,0.500000001,0,0],
   boundsMin:[0,0,0],boundsMax:[1,1,1]};
 const point={id:'view1',caseId:'B14',region:'metal',view:1,point:[0.499999999,0,0]};
 const epoch={fieldTsSeq:1},series=[];let reads=0,holdFrame=false,releaseFrame=null;
 const build=new Function('fwFieldTsCase','fwFieldTsRegion','fwFieldTsGroup','document',
 'fwProbeChoices','fwPhysicalTimes','fwState','fvLoadFrameData',
 'fwMeasuredNumber','fwUi','pmUnitFromDimensions','fvAssociationLabel',
 'fvInsideBounds','fvMeshFacePoints','fwFieldTsReportProgress','series','fvFmt',native)(
 ()=>c,()=>'metal',()=>g,
 {getElementById:id=>({fwTsComponent1:{value:'value'},fwTsProbe1:{value:'view1'}})[id]||null},
 ()=>[point],times=>times,epoch,async(_c,_g,_r,t)=>{
   reads++;
   const data={mesh,storage:'volume',fieldValues:[100+t,900+t],
     parsed:{dimensions:'[0 0 0 1 0 0 0]'}};
   if(holdFrame){
     holdFrame=false;
     return new Promise(resolve=>{releaseFrame=()=>resolve(data)})
   }
   return data
 },x=>typeof x==='number'&&Number.isFinite(x)?x:NaN,
 en=>en,()=> 'K',()=> 'Cells',()=>true,()=>[],()=>true,series,String);
 const a=await build(1,1);
 assert.deepEqual(a.y,[100,110]);
 assert.deepEqual(a.fieldHistoryEvidence.probePoint,[0.499999999,0,0]);
 assert.equal(a.fieldHistoryEvidence.maxNearestElementDistance,0);
 assert.equal(a.fieldHistoryEvidence.spatialSampling.method,'nearest-source-element');
 point.point=[0.500000001,0,0];
 const b=await build(1,1);
 assert.deepEqual(b.y,[900,910]);
 assert.notEqual(a.fieldHistoryKey,b.fieldHistoryKey,
   'Old 8-digit XYZ signature aliases two physically distinct source samples');
 assert.notEqual(a.field.canonical,b.field.canonical);
 assert.deepEqual(b.fieldHistoryEvidence.probePoint,point.point);
 point.point=[0.499999999,0,0];
 assert.equal((await build(1,1)).fieldHistoryKey,a.fieldHistoryKey);
 point.region='mold';
 await assert.rejects(build(1,1),/different physical case or region/);
 point.region='metal';epoch.fieldTsSeq=2;
 assert.equal(await build(1,1),null);
 assert.equal(reads,6,'Invalid/cancelled source cannot perform new OpenFOAM I/O');
 // A user moving/re-pinning the real Probe while the first frame is pending
 // must never create an apparently valid history from a different XYZ.
 epoch.fieldTsSeq=3;holdFrame=true;
 const moved=build(1,3);
 assert.equal(typeof releaseFrame,'function');
 point.point=[0.500000001,0,0];
 releaseFrame();
 assert.equal(await moved,null,'Stale source read must be discarded on XYZ change');
 assert.equal(reads,7,'No second frame read after source XYZ changed');
 point.point=[0.499999999,0,0];epoch.fieldTsSeq=4;holdFrame=true;
 const changedRegion=build(1,4);
 point.region='mold';releaseFrame();
 assert.equal(await changedRegion,null,'Same XYZ in a different region cannot finish the old curve');
 assert.equal(reads,8);
 point.region='metal';epoch.fieldTsSeq=5;holdFrame=true;
 const changedView=build(1,5);
 point.view=2;releaseFrame();
 assert.equal(await changedView,null,'Probe reassigned to a different view cancels source I/O');
 assert.equal(reads,9);
 point.view=1;
 console.log('PASS original Probe history: exact XYZ, two original mesh cells, asynchronous XYZ/region/view cancellation');
}
module.exports={run};
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1});