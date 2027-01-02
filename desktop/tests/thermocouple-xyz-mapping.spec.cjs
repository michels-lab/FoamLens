'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert');
const source=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','frontend','v24-thermocouple-xyz-mapping.js'),'utf8');
new Function(source);
const p=source.indexOf('/* FOAMLENS_TC_MAPPING_CORE_START */'),q=source.indexOf('/* FOAMLENS_TC_MAPPING_CORE_END */');
assert(p>=0&&q>p,'Missing testable Thermocouple Mapping core');
const api=new Function(source.slice(p,q)+
 ';return {xyz:tcXYZ,number:tcNumber,units:tcTempUnit,region:tcRegion,family:tcFamily,pairs:tcSeriesPairs,locate:tcLocate,compare:tcCompare,sensitivity:tcSensitivity}')();
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,'Expected '+a+' ≈ '+b);
const mesh={boundsMin:[0,0,0],boundsMax:[1,1,1],cellCount:1,
  owners:[0,0,0,0,0,0],faceOffsets:[0,4,8,12,16,20,24],
  cellCenters:[.5,.5,.5]};
const contains=(_,id,xyz)=>id===0&&xyz.every(v=>v>=0&&v<=1);
const point=[.2,.3,.4],mapped=api.locate(mesh,point,contains,()=>[0]);
assert.equal(mapped.status,'contained');assert(mapped.verified);
assert.equal(mapped.cellId,0);near(mapped.centerDistanceM,Math.hypot(.3,.2,.1));
assert.equal(api.locate(mesh,[2,.2,.2],contains,()=>[0]).status,'outside-bounds');
assert.equal(api.locate(mesh,[.2,.3,.4],()=>false,()=>[0]).status,'unverified');
assert.equal(api.locate({...mesh,faceOffsets:[]},point,contains).status,'unverified');
assert.equal(api.locate({...mesh,boundsMax:[2,2,2]},[1.5,1.5,1.5],()=>false,()=>[0]).status,'unverified');
const history=(probeId,xyz,t=[0,1,2],y=[300,310,320],more={})=>{
 const k=['field3d-probe-history',31,'metal','T','value',probeId,xyz.join(',')].join('|');
 return {caseId:31,caseName:'simulation',region:'metal',fieldHistoryKey:k,
    sourcePath:'derived:'+k,field:{unit:'K',canonical:'probe:T',original:'OpenFOAM 3D field sampled at fixed XYZ',
      dimensions:'[0 0 0 1 0 0 0]'},probePoint:xyz,probe:'View 1',t,y,...more}
};
const sim=history('a',point),exp={fileName:'sensor.csv',unit:'K',timeColumn:'time_s',temperatureColumn:'T',
  t:[0,1,2],y:[299,309,319]};
const config={caseId:31,region:'metal',targetXYZ:[200,300,400],coordinateUnit:'mm',
 location:mapped,probeLocation:mapped,maxOffsetM:1e-8,timeShiftS:0,sensitivityRadiusM:.1};
const good=api.compare(sim,exp,config);assert(good.valid,good.reason);
near(good.metrics.rmse,1);near(good.metrics.mae,1);near(good.metrics.bias,1);
near(good.metrics.maxAbs,1);assert.equal(good.metrics.n,3);
assert.deepEqual(good.targetXYZm,point);
assert.equal(good.meshEvidence.cellId,0);assert.equal(good.sourceEvidence.region,'metal');
assert.equal(good.noExtrapolation,true);assert.equal(good.noAutomaticRecalescenceLabel,true);
assert.equal(good.noSpatialInterpolation,true);assert.equal(good.noCaseMutation,true);
const celsius=api.compare(history('a',point,[0,1,2],[26.85,36.85,46.85],{
 field:{unit:'C',dimensions:'[0 0 0 1 0 0 0]',original:'OpenFOAM 3D field sampled at fixed XYZ'}}),
  {...exp,y:[27.85,37.85,47.85],unit:'C'},config);
assert(celsius.valid,celsius.reason);
near(celsius.metrics.bias,-1);
// Granada physical temperature truth: 0 K is valid, temperatures below
// absolute zero are not; rejecting an impossible Kelvin source prevents a
// visually plausible but scientifically meaningless RMSE/CSV.
const zeroKelvin=api.compare(history('a',point,[0,1,2],[0,0,0]),
  {...exp,y:[0,0,0]},config);
assert(zeroKelvin.valid,'Exactly 0 K is a mathematically valid physical limit');
for(const [label,sourceRecord,experimentalRecord] of [
  ['negative simulation Kelvin',history('a',point,[0,1,2],[300,-1,320]),exp],
  ['negative experimental Kelvin',sim,{...exp,y:[299,-1,319]}],
  ['Celsius experiment below -273.15',sim,{...exp,unit:'C',y:[26.85,-274.15,46.85]}],
  ['Celsius simulation below -273.15',
    history('a',point,[0,1,2],[26.85,-274.15,46.85],
      {field:{unit:'C',dimensions:'[0 0 0 1 0 0 0]'}}),exp]
]){
  const check=api.compare(sourceRecord,experimentalRecord,config);
  assert.equal(check.valid,false,label+' must fail instead of reporting calibration metrics');
  assert.match(check.reason,/below absolute zero/);
  assert.equal(check.metrics,null);
  assert.deepStrictEqual(check.rows,[]);
}

// A bad measurement before/after overlap is still corrupt input evidence,
// even if the time-window plot would have excluded that particular row.
const offWindowExperiment=api.compare(sim,{...exp,t:[-2,0,1,2,3],
  y:[-1,299,309,319,300]},config);
assert.equal(offWindowExperiment.valid,false,'Unphysical source data outside overlap must fail closed');
assert.match(offWindowExperiment.reason,/below absolute zero/);
const offWindowSimulation=api.compare(history('a',point,[-1,0,1,2,3],
  [-1,300,310,320,330]),exp,config);
assert.equal(offWindowSimulation.valid,false,'Unphysical simulation source outside overlap must fail closed');
assert.match(offWindowSimulation.reason,/below absolute zero/);

const shifted=api.compare(sim,{...exp,t:[-1,0,1]}, {...config,timeShiftS:1});
assert(shifted.valid,shifted.reason);
assert.equal(shifted.commonTime.start,0);
const trimmed=api.compare(sim,{...exp,t:[-2,0,1,2,3],y:[0,299,309,319,0]},config);
assert(trimmed.valid,trimmed.reason);
assert.equal(trimmed.metrics.n,3);
const alternative=history('b',[.23,.3,.4],[0,1,2],[301,311,321]);
const sensitivity=api.sensitivity(sim,[sim,alternative],exp,{
 ...config,locateAlternative:xyz=>api.locate(mesh,xyz,contains,()=>[0])});
assert(sensitivity.valid);assert.equal(sensitivity.status,'measured-alternatives');
assert.equal(sensitivity.results.length,1);
near(sensitivity.results[0].rmseK,2);near(sensitivity.results[0].deltaRMSEK,1);
assert(sensitivity.results[0].probeSource.includes('field3d-probe-history'));
const unmatched=api.sensitivity(sim,[sim,alternative],exp,config);
assert.equal(unmatched.status,'unavailable');assert.equal(unmatched.results.length,0);
const wrongCase=history('b',[.23,.3,.4],[0,1,2],[301,311,321],{caseId:98});
assert.equal(api.sensitivity(sim,[sim,wrongCase],exp,{...config,locateAlternative:()=>mapped}).results.length,0);
// Same-failure regressions — real source identity must be internally coherent.
const wrongHistoryKey=sim.fieldHistoryKey.replace('|31|metal|','|99|mold|');
const foreignHistory={...sim,fieldHistoryKey:wrongHistoryKey,sourcePath:'derived:'+wrongHistoryKey};
assert(!api.compare(foreignHistory,exp,config).valid,'History key with another case/region cannot impersonate this OpenFOAM case');
assert(!api.compare({...sim,sourcePath:'derived:'+wrongHistoryKey},exp,config).valid,
  'Path of a different 3D probe history cannot impersonate the selected probe');
const fakeXYZKey=sim.fieldHistoryKey.replace(point.join(','),'0.3,0.3,0.4');
assert(!api.compare({...sim,fieldHistoryKey:fakeXYZKey,sourcePath:'derived:'+fakeXYZKey},exp,config).valid,
  'Probe XYZ evidence must be bound to the real original field-history identity');
const zeroKey=sim.fieldHistoryKey.replace('|31|metal|','|0|metal|');
const zeroSim={...sim,caseId:0,fieldHistoryKey:zeroKey,sourcePath:'derived:'+zeroKey};
assert(api.compare(zeroSim,exp,{...config,caseId:0}).valid,'Real verified case zero is legitimate');
for(const missing of [null,undefined,'',false,{}]){
 assert(!api.compare(zeroSim,exp,{...config,caseId:missing}).valid,
   'Missing target case cannot be silently treated as case zero: '+String(missing));
 const invalidSource={...zeroSim,caseId:missing};
 assert(!api.compare(invalidSource,exp,{...config,caseId:0}).valid,
   'Invalid source case cannot become case zero');
}
assert(source.includes('tcProbeSourceConsistent(s)'),'Source picker must reject inconsistent 3D probe history metadata');

const badCases=[
 ['cell verification',{...config,location:{status:'unverified',verified:false}}],
 ['unverified original probe',{...config,probeLocation:{status:'unverified',verified:false}}],
 ['mismatched mapping XYZ',{...config,location:{...mapped,pointM:[.5,.5,.5]}}],['wrong region',{...config,region:'mold'}],
 ['wrong case',{...config,caseId:42}],['wrong units',{...config,coordinateUnit:''}],
 ['invalid XYZ',{...config,targetXYZ:[200,'',400]}],
 ['exceeded offset',{...config,targetXYZ:[700,300,400]}],
 ['no tolerance',{...config,maxOffsetM:''}],
 ['missing shift',{...config,timeShiftS:''}]
];
for(const [name,cfg] of badCases){const result=api.compare(sim,exp,cfg);assert(!result.valid,name+' must fail');assert(!result.rows.length)}
for(const e of [
 {...exp,t:[0,1,1]}, {...exp,t:[0,2,1]}, {...exp,y:[299,null,319]},
 {...exp,t:[4,5,6]}, {...exp,unit:'F'}, {...exp,t:[0,0.1,0.2],y:[299,309,319],unit:''}
])assert(!api.compare(sim,e,config).valid,'Invalid experimental data must not be interpolated');
for(const modified of [
 {...sim,fieldHistoryKey:''},{...sim,sourcePath:'fake.csv'},
 {...sim,probePoint:null},{...sim,field:{unit:'J'}},
 {...sim,t:[0,1,1]},
 {...sim,field:{unit:'K',dimensions:'[1 2 -2 0 0 0 0]'}}
])assert(!api.compare(modified,exp,config).valid,'Invalid OpenFOAM probe source must fail');
assert.equal(api.xyz([10,20,30],'cm')[0],.1);
assert.equal(api.xyz([10,20,30],'in'),null);
assert.equal(api.number(null)!==api.number(null),true,'Null is not physical zero');
assert.equal(api.units('°C').offset,273.15);
assert.deepEqual(api.pairs([0,1,2],[0,0,0]),[[0,0],[1,0],[2,0]]);
for(const token of ["id='tcTools'","id=\"tcFile\"","id=\"tcCalculate\"","id=\"tcExportJson\"",
 "id=\"tcExportCsv\"","id=\"tcPlot\"","function tcDraw(result)","Alternative measured probe XYZ [m]","tcReadExperimentFile(file,tcParserDependencies()","fvCellContainsPoint","fvNearbyCells",
 "noAutomaticRecalescenceLabel:true","window.FoamLensThermocoupleXYZ",
 "sourcePath:'derived:'+k"]) {
 if(token==="sourcePath:'derived:'+k")continue;
 assert(source.includes(token),'Missing UI/3D product contract '+token);
}
for(const fixture of ['QuickCup','B12_','C12_','metalTop'])assert(!source.includes(fixture),'Thesis fixture leaked into general product: '+fixture);
console.log('Granada #152 Thermocouple XYZ PASS: containment, Kelvin conversion, strict evidence, shifted overlap, mismatch rejection, mapped sensitivity.');

{
 const a=new Function(source.slice(p,q)+';return {temporal:tcTemporalEvidence,csv:tcWindowCsv}')();
 const v=a.temporal([[0,300],[1,302],[2,300]],[[0,301],[2,301]],0,2);
 near(v.metrics.biasK,0);near(v.metrics.maeK,.5);near(v.metrics.rmseK,Math.sqrt(1/3));near(v.metrics.maxAbsK,1);near(v.metrics.coolingRateMAEKPerS,2);
 assert.deepEqual(v.rows.map(x=>x.timeS),[0,1,2]);assert.equal(v.rows[1].experimentTimeSource,'linear-time');assert.equal(v.rates[0].simulationCoolingKPerS,-2);assert.equal(v.rates[1].simulationCoolingKPerS,2);
 assert(a.csv(v.rates,['fromTimeS','toTimeS','simulationCoolingKPerS']).includes('0,1,-2'));
 const x=api.compare(sim,exp,{...config,startTimeS:.5,endTimeS:2});assert(x.valid,x.reason);near(x.temporal.metrics.durationS,1.5);near(x.temporal.metrics.rmseK,1);assert.equal(x.rows.length,2);assert.equal(x.temporal.rows[0].timeS,.5);
 assert.equal(api.compare(sim,exp,{...config,startTimeS:2,endTimeS:1}).valid,false);
 assert.equal(api.compare(sim,exp,{...config,startTimeS:'nan'}).valid,false);
 assert.equal(api.compare(sim,exp,{...config,startTimeS:3}).valid,false);
 const many=Array.from({length:103},(_,i)=>history('extra'+i,[Number((.21+i*.00001).toPrecision(8)),.3,.4]));
 const z=api.sensitivity(sim,[sim,...many],exp,{...config,locateAlternative:xyz=>api.locate(mesh,xyz,contains,()=>[0])});
 assert.equal(z.results.length,103);
 const shorter=history('short',[.23,.3,.4],[0,1],[300,310]);
 const zz=api.sensitivity(sim,[shorter],exp,{...config,locateAlternative:xyz=>api.locate(mesh,xyz,contains,()=>[0])});
 assert.equal(zz.results[0].deltaRMSEK,null);
 console.log('Thermocouple time integration, rate intervals, explicit windows, all alternative probes and comparability PASS')
}

{
 const a=new Function(source.slice(p,q)+';return {levels:tcThresholds,events:tcThresholdEvidence}')();
 assert.deepEqual(a.levels('310, 300; 305'),[300,305,310]);assert.deepEqual(a.levels(' '),[]);
 for(const raw of ['300,300','-1','NaN','300,'])assert.throws(()=>a.levels(raw));
 const v=a.events([[0,320],[2,300],[4,320],[5,310],[6,310],[7,300]],[[0,320],[2,300],[4,300],[7,300]],[310],.5,6);
 const e=v.events.filter(x=>x.source==='simulation');
 assert.equal(e.length,3);assert.equal(e[0].direction,'downward');near(e[0].estimatedTimeS,1);assert.equal(e[1].direction,'upward');near(e[1].estimatedTimeS,3);
 assert.equal(e[2].status,'exact-source-plateau');assert.equal(e[2].direction,null);assert.equal(e[2].estimatedTimeS,null);assert.equal(e[2].bracketEndS,6);assert.equal(v.metallurgicalEventsVerified,false);
 const event=api.compare(sim,exp,{...config,thresholdsK:'305',startTimeS:0,endTimeS:1.75});assert(event.valid,event.reason);assert.equal(event.thresholdEvidence.events.length,2);
 assert.equal(api.compare(sim,exp,{...config,thresholdsK:'-10'}).valid,false);
 assert(source.includes("tcEl('tcExportThresholds').onclick=()=>tcExport('thresholds')"));
 console.log('User temperature levels and cooling plot contract PASS')
}

{
 const experimentalSource=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','frontend','v14-experimental-validation.js'),'utf8');
 const start=experimentalSource.indexOf('/* FOAMLENS_EXPERIMENTAL_VALIDATION_CORE_START */'),end=experimentalSource.indexOf('/* FOAMLENS_EXPERIMENTAL_VALIDATION_CORE_END */');
 const deps=new Function(experimentalSource.slice(start,end)+';return {detect:evDetectDelimiter,split:evSplitDelimitedLine,number:evParseNumber}')();
 const streaming=new Function(source.slice(p,q)+';return {parser:tcExperimentParser,read:tcReadExperimentFile,union:tcUnionTimes}')();
 const create=()=>streaming.parser(deps);
 const parser=create();for(const part of ['\uFEFF# thermocouple\r','\n"Tiempo";"Temperatura"\r\n0;12','00,5\n0,1;','1199,25\n0,2;1198'])parser.feed(part);
 const parsed=parser.finish();assert.deepStrictEqual(parsed.table.headers,['Tiempo','Temperatura']);assert.deepStrictEqual(parsed.table.rows,[[0,1200.5],[.1,1199.25],[.2,1198]]);
 for(const bad of ['t,T\n0,1\n1','t,T\n0,1\n1,2,3','t,T\n0,1\n1,no','t,T\n0,1\n1,"2','0,broken\n1,2\n2,3'])assert.throws(()=>{const v=create();v.feed(bad);v.finish()});
 assert.deepStrictEqual(streaming.union([[0,1],[1e-13,2],[1,3],[4,4]],[[0,1],[2e-13,2],[1,4],[2,5]],0,3),[0,1e-13,2e-13,1,2,3]);
 const large=create();large.feed('time,temperature\n');let bytes=17,n=0;
 for(let block=0;block<48;block++){let text='';for(let i=0;i<5000;i++)text+=(n++)+',1234.567890123456789\n';bytes+=text.length;large.feed(text)}
 const complete=large.finish();assert(bytes>4*1024*1024);assert.strictEqual(complete.rawRows,n);assert.equal(complete.table.rows.at(-1)[0],n-1);
 assert(source.includes('tcCancelImport'));assert(!source.includes('file.size>4*1024*1024'));
 if(typeof Blob!=='undefined'&&typeof TextDecoder!=='undefined'){
  (async()=>{
   const file=new Blob(['\uFEFFtiempo,temperatura_°C\r\n0,20.5\n1,21.5']);let last=0,calls=0;
   const got=await streaming.read(file,deps,{chunkBytes:3,progress:(n,total)=>{assert(n>last&&n<=total);last=n;calls++}});
   assert.equal(last,file.size);assert(calls>1);assert.deepStrictEqual(got.table.rows,[[0,20.5],[1,21.5]]);
   let cancel=false,failed=false;try{await streaming.read(file,deps,{chunkBytes:3,cancelled:()=>cancel,progress:()=>{cancel=true}})}catch(e){failed=/cancelled/.test(e.message)}assert(failed);
   failed=false;try{await streaming.read(new Blob([new Uint8Array([0xff])]),deps)}catch(e){failed=true}assert(failed);
   console.log('Real incremental Blob/UTF-8/byte progress/cancellation PASS')
  })().catch(e=>{console.error(e);process.exitCode=1});
 }
 console.log('Experimental >4 MiB incremental parser, exact row count, strict rows, close physical times PASS');
}


// Exact source clocks: a requested interval outside measured overlap is not
// silently clipped, and neighboring representable source times are distinct.
{
 assert(!api.compare(sim,exp,{...config,startTimeS:-.5,endTimeS:1.5}).valid);
 assert(!api.compare(sim,exp,{...config,startTimeS:.5,endTimeS:2.5}).valid);
 const x=new Function(source.slice(p,q)+';return tcInterpolate')();
 const fine=[[0,300],[1e-13,310],[2e-13,320],[1,330]];
 assert.equal(x(fine,1e-13).value,310);
 assert.equal(x(fine,1.5e-13).method,'linear-time');
 near(x(fine,1.5e-13).value,315);
 assert.equal(x(fine,-1e-14),null);
}

{

 // Malformed containment evidence must never certify a physical mapping.
 for(const bad of [{...mapped,pointM:[NaN,.3,.4]},{...mapped,pointM:[]},{...mapped,pointM:[.2,,.4]},{...mapped,pointM:[.2,.3,.4,0]},{...mapped,cellId:-1},{...mapped,cellId:undefined},{...mapped,verified:'true'},{...mapped,pointM:['0.2',.3,.4]}]){
  assert(!api.compare(sim,exp,{...config,location:bad}).valid);
  assert(!api.compare(sim,exp,{...config,probeLocation:bad}).valid);
 }
 for(const unit of ['constructor','toString','__proto__'])assert.equal(api.xyz([1,2,3],unit),null);
 assert.equal(api.xyz([1,,3],'m'),null);
 assert(!api.locate(mesh,[.2,,.4],()=>true,()=>[0]).verified);
 assert(!api.locate({...mesh,cellCount:1.5},point,()=>true,()=>[0]).verified);
 // Synthetic numeric stress only; these magnitudes are not physical experiment claims.
 const extreme=api.compare(history('a',point,[0,1,2],[1e160,1e160,1e160]),{...exp,y:[0,0,0]},config);
 assert(extreme.valid,extreme.reason);
 for(const value of [extreme.metrics.rmse,extreme.metrics.mae,extreme.temporal.metrics.rmseK,extreme.temporal.metrics.maeK])assert(Math.abs(value/1e160-1)<1e-14);
 const core=new Function(source.slice(p,q)+';return {temporal:tcTemporalEvidence,thresholds:tcThresholdEvidence,interpolate:tcInterpolate}')();
 const crossed=core.temporal([[0,0],[2,2e160]],[[0,1e160],[2,1e160]],0,2);
 assert(Math.abs(crossed.metrics.maeK/1e160-.5)<1e-14);
 assert(Math.abs(crossed.metrics.rmseK/1e160-Math.sqrt(1/3))<1e-14);
 assert.equal(crossed.metrics.biasK,0);
 const rate=core.temporal([[0,1e160],[1e160,0]],[[0,0],[1e160,0]],0,1e160);
 assert.equal(rate.metrics.coolingRateMAEKPerS,1);
 assert.equal(core.thresholds([[0,0],[1e160,1e160]],[[0,0],[1e160,0]],[5e159],0,1e160).events[0].estimatedTimeS,5e159);
 assert.equal(core.interpolate([[-1e308,0],[1e308,100]],0).value,50);

}

// Granada #152: repeated source objects/XYZs do not create independent displacement evidence.
{
 const shiftedSensor=[.19,.3,.4],cfg={...config,targetXYZ:shiftedSensor,coordinateUnit:'m',
  location:api.locate(mesh,shiftedSensor,contains,()=>[0]),maxOffsetM:.02,
  locateAlternative:xyz=>api.locate(mesh,xyz,contains,()=>[0])};
 const duplicate={...sim,t:[...sim.t],y:[...sim.y]};
 const alt=history('nearby',[.23,.3,.4]);
 const repeated={...alt,t:[...alt.t],y:[...alt.y]};
 const other=history('other-key',[.23,.3,.4],[0,1,2],[300,310,320]);
 const z=api.sensitivity(sim,[sim,duplicate,alt,repeated,other],exp,cfg);
 assert.equal(z.results.length,1,'Repeated copies and baseline XYZ must not inflate distinct spatial alternatives');
 const contradictory=history('conflicting',[.23,.3,.4],[0,1,2],[301,311,321]);
 const conflict=api.sensitivity(sim,[alt,contradictory],exp,cfg);
 assert.equal(conflict.results.length,0,'Conflicting histories at one XYZ cannot establish an independent sensitivity value');
 assert.equal(conflict.ambiguousLocationCount,1);
}

// UI session: source/experiment/settings changes must block every prior export.
{
 const el=new Map();
 const document={readyState:'loading',addEventListener(){},getElementById(id){
  if(!el.has(id))el.set(id,{value:'',disabled:false,textContent:'',getContext(){return null}});
  return el.get(id)
 }};
 const sourceRecord=history('primary',point),alternateRecord=history('alternate',[.23,.3,.4]);
 const catalog=[sourceRecord,alternateRecord];
 const state={mesh,caseId:31,region:'metal'},downloads=[];
 const ui=new Function('document','window','series','datasetTypeOf','fvState','downloadText',source+
  ';return {read:tcReadExperiment,refresh:tcRefreshSources,export:tcExport,bind:tcCaptureEvidence,stale:tcEvidenceCurrent,setParsed(x){tcRows=x},setSources(x){tcSources=x},seed(r,b){tcLast=r;tcRuntime=b},index:tcIndex};')
  (document,{},catalog,()=> 'timeseries',state,(...args)=>downloads.push(args));
 const e=id=>document.getElementById(id);
 ui.setParsed({fileName:'sensor.csv',table:{headers:['time_s','T'],rows:[[0,299],[1,309],[2,319]]}});
 e('tcExperimentalUnit').value='K';e('tcExperimentalTimeUnit').value='s';e('tcTimeColumn').value='';e('tcTempColumn').value='1';
 assert.equal(ui.read(),null,'Unselected column must not become column zero');
 e('tcTimeColumn').value='0'; const experimental=ui.read();assert(experimental);
 ui.setSources(catalog);e('tcSim').value='0';e('tcSensitivityRadius').value='.1';
 const c={...config,locateAlternative:xyz=>api.locate(mesh,xyz,contains,()=>[0])};
 const report=api.compare(sourceRecord,experimental,c);assert(report.valid,report.reason);
 const bind=()=>ui.bind(mesh,sourceRecord,experimental,c,catalog);
 const before=bind();assert(ui.stale(before));
 ui.seed(report,before);ui.export('json');assert.equal(downloads.length,1);
 sourceRecord.y[1]+=1;ui.seed(report,before);ui.export('json');assert.equal(downloads.length,1);
 sourceRecord.y[1]-=1;
 const altBound=bind();alternateRecord.y[1]+=1;ui.seed(report,altBound);ui.export('csv');assert.equal(downloads.length,1);
 alternateRecord.y[1]-=1;
 const clockBound=bind();e('tcExperimentalTimeUnit').value='ms';ui.seed(report,clockBound);ui.export('json');assert.equal(downloads.length,1);e('tcExperimentalTimeUnit').value='s';
 const controlsBound=bind();e('tcSensitivityRadius').value='.2';ui.seed(report,controlsBound);ui.export('json');assert.equal(downloads.length,1);
 e('tcSensitivityRadius').value='.1';
 const expBound=bind();ui.setParsed({fileName:'sensor.csv',table:{headers:['time_s','T'],rows:[[0,299],[1,999],[2,319]]}});
 ui.seed(report,expBound);ui.export('json');assert.equal(downloads.length,1);
 assert.equal(ui.index('',2),null);assert.equal(ui.index('0',2),0);assert.equal(ui.index('02',3),null);
 console.log('Exact source, alternative, experiment and input freshness; unselected columns PASS');
}

// Current Field history generator produces a nested JSON key with exact XYZ
// and explicit association/kind, not the historical pipe-delimited key.
{
 const xyz=[.200000000123,.3,.4],t=[0,1,2],y=[300,310,320];
 const token=JSON.stringify(['T','volScalarField','scalar']);
 const key=JSON.stringify(['field3d-probe-history','31','metal',token,'value','view1',xyz]);
 const evidence={schema:'foamlens/field-history-evidence/1',caseId:'31',caseName:'simulation',region:'metal',
  field:'T',storage:'volScalarField',fieldKind:'scalar',component:'value',sourceKind:'probe',statistic:null,
  dimensions:'[0 0 0 1 0 0 0]',verifiedDimensions:true,originalTimeCount:3,finiteSampleCount:3,omittedTimeCount:0,
  originalFirstTime:0,originalLastTime:2,sampleFirstTime:0,sampleLastTime:2,temporalInterpolation:false,
  aggregation:'nearest-source-element',probePoint:[...xyz],maxNearestElementDistance:.001,
  spatialSampling:{method:'nearest-source-element',coordinateReference:'native-openfoam-mesh'}};
 const live=history('unused',xyz,t,y,{sourcePath:'derived:'+key,fieldHistoryKey:key,fieldHistoryEvidence:evidence});
 const cfg={...config,targetXYZ:xyz,coordinateUnit:'m',location:api.locate(mesh,xyz,contains,()=>[0]),probeLocation:api.locate(mesh,xyz,contains,()=>[0])};
 const result=api.compare(live,exp,cfg);assert(result.valid,result.reason);
 assert.equal(result.sourceEvidence.sampling.method,'nearest-source-element');
 assert.equal(result.sourceEvidence.sampling.maxNearestElementDistanceM,.001);
 assert.equal(result.sourceEvidence.sampling.omittedTimeCount,0);
 for(const bad of [
  {...live,probePoint:[.2,.3,.4]},
  {...live,fieldHistoryEvidence:{...evidence,storage:'surfaceScalarField'}},
  {...live,fieldHistoryEvidence:{...evidence,originalTimeCount:4,omittedTimeCount:1}},
  {...live,fieldHistoryEvidence:{...evidence,probePoint:[.2,.3,.4]}},
  {...live,fieldHistoryEvidence:{...evidence,temporalInterpolation:true}},
  {...live,fieldHistoryEvidence:null}
 ])assert(!api.compare(bad,exp,cfg).valid,'Contradictory or incomplete native history must fail closed');
 assert.notEqual(api.family(live),api.family(sim),'Legacy identity lacks association; not silently equivalent');
 console.log('Current exact JSON Field history identity and original coverage proof PASS');
}

{
 const sensor=[.19,.3,.4],cfg={...config,targetXYZ:sensor,coordinateUnit:'m',
  location:api.locate(mesh,sensor,contains,()=>[0]),maxOffsetM:.02,
  locateAlternative:xyz=>api.locate(mesh,xyz,contains,()=>[0])};
 const exact=history('sensor-colocated',sensor,[0,1,2],[299,309,319]);
 const sensitivity=api.sensitivity(sim,[sim,exact],exp,cfg);
 assert.equal(sensitivity.results.length,1);
 assert.equal(sensitivity.results[0].distanceFromSensorM,0);
 assert.equal(sensitivity.results[0].rmseK,0);
 assert.equal(sensitivity.results[0].deltaRMSEK,-1);
 assert(!api.compare(sim,exp,{...cfg,location:{...cfg.location,pointM:[sensor[0]+5e-10,.3,.4]}}).valid);
 for(const [timeUnit,times] of [['s',[0,1,2]],['ms',[0,1000,2000]],['min',[0,1/60,2/60]],['h',[0,1/3600,2/3600]]]){
  const x=api.compare(sim,{...exp,t:times,timeUnit},config);
  assert(x.valid,x.reason);near(x.metrics.rmse,1);
  assert.deepEqual(x.rows.map(r=>r.timeS),[0,1,2]);
  assert.equal(x.experimentalEvidence.timeUnit,timeUnit);
 }
 const shift=api.compare(sim,{...exp,t:[1000,2000,3000],timeUnit:'ms'},{...config,timeShiftS:-1});
 assert(shift.valid,shift.reason);assert.equal(shift.commonTime.start,0);
 for(const bad of [{...exp,timeUnit:'minutes'},{...exp,timeUnit:''},{...exp,t:[0,1e-323,2],timeUnit:'ms'},{...exp,t:[0,1,1e308],timeUnit:'h'}])assert(!api.compare(sim,bad,config).valid);
 assert(api.compare({...sim,field:{...sim.field,dimensions:'[0 0 0 1.0 0e0 0 0]'}},exp,config).valid);
 assert(!api.compare({...sim,field:{...sim.field,dimensions:'[0 0 0 10 0 0]'}},exp,config).valid);
 assert(source.includes('id="tcExperimentalTimeUnit"'));assert(source.includes("tcEl('tcExperimentalTimeUnit').value=''"));
 console.log('Explicit experimental time units, exact containment and colocated sensitivity PASS');
}
