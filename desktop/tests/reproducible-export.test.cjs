'use strict';

const fs=require('fs');
const path=require('path');
const assert=require('assert');

const file=path.join(__dirname,'..','src','FoamLensDesktop','frontend','v13-reproducible-export.js');
const js=fs.readFileSync(file,'utf8');
const begin='/* FOAMLENS_REPRODUCIBLE_EXPORT_CORE_START */',end='/* FOAMLENS_REPRODUCIBLE_EXPORT_CORE_END */';
const a=js.indexOf(begin),b=js.indexOf(end,a);
assert(a>=0&&b>a,'Reproducible export core markers missing.');
const core=js.slice(a,b+end.length);
const api=new Function(core+'\nreturn {rxFinitePoints,rxCoverage,rxOmittedSourceRanges,rxStats,rxSafeObject,rxProvenance};')();

const passed=[];function test(name,fn){fn();passed.push(name)}

test('finite point export preserves physical X values',()=>{
  const p=api.rxFinitePoints({t:[0,.25,.9,NaN],y:[1,2,3,4]});
  assert.deepStrictEqual(p,[{index:0,x:0,value:1},{index:1,x:.25,value:2},{index:2,x:.9,value:3}]);
});

test('selected statistics are reproducible',()=>{
  const s=api.rxStats([{x:0,value:-2},{x:1,value:4},{x:2,value:1}]);
  assert.strictEqual(s.count,3);
  assert.strictEqual(s.min,-2);
  assert.strictEqual(s.max,4);
  assert.strictEqual(s.minX,0);
  assert.strictEqual(s.maxX,1);
  assert(Math.abs(s.mean-1)<1e-12);
  assert(Math.abs(s.rms-Math.sqrt(7))<1e-12);
});

test('postProcessing provenance is exported explicitly',()=>{
  const p=api.rxProvenance({sourcePath:'postProcessing/r/power/0/surfaceFieldValue.dat',postProcessing:{kind:'surfaceReduction',reduction:'sum(phi)',selection:{faces:true,area:true}}});
  assert.strictEqual(p.postProcessing.kind,'surfaceReduction');
  assert.strictEqual(p.postProcessing.selection.area,true);
});

test('derived provenance is explicit',()=>{
  const p=api.rxProvenance({
    derived:true,derivedKind:'physicalDerived',sourceKind:'derived',sourcePath:'FoamLens physical analysis',
    physicalAnalysis:{operation:'physical-time-derivative',formula:'−dT/dt'},
    temporalAlignment:{mode:'common',method:'linear'},
    vectorDerivation:{components:['x','y','z']}
  });
  assert.strictEqual(p.derived,true);
  assert.strictEqual(p.derivedKind,'physicalDerived');
  assert.strictEqual(p.physicalAnalysis.operation,'physical-time-derivative');
  assert.strictEqual(p.temporalAlignment.mode,'common');
  assert.deepStrictEqual(p.vectorDerivation.components,['x','y','z']);
});

test('JSON payload records case region field units and dimensions',()=>{
  for(const token of [
    "format:'FoamLens Series Export'",
    "generatedBy:flBuildIdentity()",
    'caseRoot:',
    'caseTags:[...(c?.tags||[])]',
    'region:rxRegion(s)',
    'dimensions,',
    'unit,',
    'provenance:rxProvenance(s)',
    'statistics,'
  ]) assert(js.includes(token),'Missing payload token '+token);
});

test('solver-log export keeps physical time and timestep index separate',()=>{
  assert(js.includes("else if(dtype==='log')rows.push({sampleIndex:i,timestepIndex:i,physicalTime:point.x,value:v})"));
  assert(js.includes("['sample_index','timestep_index','physical_time_s','value']"));
});

test('profile export separates coordinate and physical profile time',()=>{
  assert(js.includes("if(dtype==='profile')rows.push({sampleIndex:i,coordinate:point.x,value:v,physicalTime:profileTime})"));
  assert(js.includes("['sample_index','coordinate','value','physical_time_s']"));
});

test('CSV embeds case tags, provenance and statistics metadata',()=>{
  assert(js.includes("'# caseTags='+(d.caseTags||[]).join(',')"));

  assert(js.includes("'# provenance='+JSON.stringify"));
  assert(js.includes("'# statistics='+JSON.stringify"));
});

test('export controls stay visible and explain missing source data',()=>{
  assert(js.includes("wrap.style.display=''"));
  assert(js.includes("j.disabled=!ready"));
  assert(js.includes("c.disabled=!ready"));
  assert(js.includes("flSetIssue(note,'export-source-missing'"));
  assert(js.includes("flSetIssue('rxExportNote','export-source-missing'"));
  assert(js.includes("anchor.insertAdjacentElement('afterend',wrap)"));
});

test('product fixture names do not appear in export core',()=>{
  for(const banned of ['QuickCup','B3_reference','B6_adaptiveDt','C6_adaptiveDt'])assert(!core.includes(banned),'Fixture leaked into export core: '+banned);
});


test('missing measurements never silently become physical zero, scientific dot decimals remain valid',()=>{
  const p=api.rxFinitePoints({
    t:[0,null,'','  ','1.5','0x10','1e-3',2,'+3','.25'],
    y:[7,8,9,10,11,12,13,null,false,' -2.0E+1 ']
  });
  assert.deepStrictEqual(p,[
    {index:0,x:0,value:7},
    {index:4,x:1.5,value:11},
    {index:6,x:0.001,value:13},
    {index:9,x:0.25,value:-20}
  ]);
  assert.deepStrictEqual(api.rxFinitePoints({t:[0,1,2,3,4],y:[0,false,{},[],NaN]}),[{index:0,x:0,value:0}]);
});

test('finite extreme-value mean and RMS do not overflow or underflow',()=>{
  const large=api.rxStats([{x:0,value:1e308},{x:1,value:-1e308}]);
  assert(Number.isFinite(large.mean)&&Math.abs(large.mean)<1e294,'balanced mean must remain finite');
  assert(Number.isFinite(large.rms)&&Math.abs(large.rms/1e308-1)<1e-12,'RMS must be finite at scientific extremes');
  const tiny=api.rxStats([{x:0,value:1e-300},{x:1,value:-1e-300}]);
  assert(Number.isFinite(tiny.rms)&&tiny.rms>0);
  assert(Math.abs(tiny.rms/1e-300-1)<1e-12);
  const zeros=api.rxStats([{x:0,value:0},{x:1,value:0}]);
  assert.strictEqual(zeros.rms,0);
});

const csvStart=js.indexOf('function rxCsv(payload){');
const csvEnd=js.indexOf('\nfunction rxFileStem(',csvStart);
assert(csvStart>=0&&csvEnd>csvStart,'actual runtime CSV exporter must be discoverable');
const rxCsv=new Function(js.slice(csvStart,csvEnd)+'\nreturn rxCsv;')();

function testCsvPayload(){
  return {
    generatedBy:'FoamLens v1.8.10',
    dataset:{
      datasetType:'timeseries',caseName:'original\n=HYPERLINK("https://invalid.example")',
      caseRoot:'C:\\case\r\n+SUM(1,1)',caseTags:['metal','mold\n@fake'],
      region:'solid',field:'T',dimensions:'[0 0 0 1 0 0 0]',unit:'K',
      provenance:{sourcePath:'postProcessing\\foo\n=2+2',derivedKind:'source'}
    },
    statistics:{count:1,min:-2,max:-2},
    points:[{sampleIndex:0,physicalTime:0,value:-2}]
  };
}

test('CSV metadata is single-line even with malicious line breaks from imported case/provenance',()=>{
  const csv=rxCsv(testCsvPayload());
  const lines=csv.split('\n');
  assert.strictEqual(lines.length,21,'exactly 19 comments, a header and one measured sample');
  assert(lines.slice(0,19).every(line=>line.startsWith('# ')));
  assert(!lines.some(line=>/^[=+@]/.test(line)),'no injected spreadsheet command rows');
  assert(lines.find(line=>line.startsWith('# case=')).includes('\\n=HYPERLINK'));
  const source=lines.find(line=>line.startsWith('# provenance='));
  assert.strictEqual(JSON.parse(source.slice('# provenance='.length)).sourcePath,'postProcessing\\foo\n=2+2');
  assert(lines[20].includes('"-2"'),'negative physical measurements must remain numeric');
});

test('CSV rejects formula strings and non-finite numeric data cells, permits missing profile time',()=>{
  const p=testCsvPayload();
  p.points[0].value='=HYPERLINK("https://invalid.example")';
  assert.throws(()=>rxCsv(p),/finite scientific numeric values/);
  p.points[0].value=Infinity;
  assert.throws(()=>rxCsv(p),/finite scientific numeric values/);
  p.points[0].value=-2;
  p.dataset.datasetType='profile';
  p.points=[{sampleIndex:0,coordinate:1.5,value:-2,physicalTime:null}];
  assert(rxCsv(p).split('\n').at(-1).endsWith(',""'),'unknown physical time must be blank, not zero');
});


const payloadStart=js.indexOf('function rxSelectedSeries(){');
const payloadEnd=js.indexOf('\nfunction rxFileStem(',payloadStart);
const payloadApi=new Function(core+'\n'+js.slice(payloadStart,payloadEnd)+'\nreturn {rxPayload,rxCsv,rxVisiblePayload,rxVisibleCsv,rxVisibleSources};')();
global.flBuildIdentity=()=> 'FoamLens test';
global.datasetTypeOf=s=>s.datasetType;
test('unknown profile time and log subiteration never become measured zero',()=>{
  for(const value of [null,undefined,'',' ',false,'0x10',NaN]){
    const p=payloadApi.rxPayload({datasetType:'profile',profileTime:value,t:[1],y:[2]});
    assert.strictEqual(p.dataset.profile.time,null);
    assert.strictEqual(p.points[0].physicalTime,null);
    assert(payloadApi.rxCsv(p).split('\n').at(-1).endsWith(',""'));
    const log=payloadApi.rxPayload({datasetType:'log',logSubIter:value,t:[1],y:[2]});
    assert.strictEqual(log.dataset.log.subIteration,null);
  }
  for(const value of [0,'0','0e0']){
    const p=payloadApi.rxPayload({datasetType:'profile',profileTime:value,t:[1],y:[2]});
    assert.strictEqual(p.points[0].physicalTime,0);
    assert.strictEqual(payloadApi.rxPayload({datasetType:'log',logSubIter:value,t:[1],y:[2]}).dataset.log.subIteration,0);
  }
});
test('partial measurement coverage is explicit in JSON and CSV, preserving original indices',()=>{
  const p=payloadApi.rxPayload({datasetType:'timeseries',t:[0,1,2,3,4],y:[0,null,20]});
  assert.deepStrictEqual(p.coverage,{sourceXCount:5,sourceYCount:3,pairedCount:3,exportedCount:2,invalidPairedCount:1,unpairedXCount:2,unpairedYCount:0,complete:false});
  assert.deepStrictEqual(p.points.map(r=>r.sampleIndex),[0,2]);
  assert.deepStrictEqual(p.omittedSourceRanges,[
    {start:1,end:1,reason:'invalid-pair'},
    {start:3,end:4,reason:'unpaired-x'}
  ],'Every omitted original sample index is reproducible without inventing readings');
  const csvLines=payloadApi.rxCsv(p).split('\n');
  const omitted=csvLines.find(l=>l.startsWith('# omittedSourceRanges='));
  assert.deepStrictEqual(JSON.parse(omitted.slice('# omittedSourceRanges='.length)),p.omittedSourceRanges);
  const line=csvLines.find(l=>l.startsWith('# coverage='));
  assert.deepStrictEqual(JSON.parse(line.slice('# coverage='.length)),p.coverage);
  assert.strictEqual(payloadApi.rxPayload({datasetType:'timeseries',t:[0],y:[0]}).coverage.complete,true);
  assert.strictEqual(payloadApi.rxPayload({datasetType:'timeseries',t:[0],y:[0,1]}).coverage.unpairedYCount,1);
});
test('CSV carries exact scientific selection identity, 3D field association and original probe/line coordinates',()=>{
 const source={id:1,datasetType:'profile',caseName:'QuickCup test',caseId:22,region:'metal',
  field:{canonical:'U',dimensions:'[0 1 -1 0 0 0 0]',unit:'m/s'},
  component:'x',association:'cell',probe:0,location:[0.01,0.02,0.03],
  profileTime:9.8,profileLine:'y20',profileLineKey:'height-20-mm',profileAxis:'y',profileCoordUnit:'mm',
  t:[0,20,40],y:[-2,0,5]};
 const p=payloadApi.rxPayload(source),lines=payloadApi.rxCsv(p).split('\n');
 for(const [key,expected] of [
  ['# component=','x'],['# association=','cell'],['# probe=','0'],['# profile=',JSON.stringify(p.dataset.profile)],
  ['# probeLocation=','[0.01,0.02,0.03]'],
  ['# dimensions=','[0 1 -1 0 0 0 0]'],['# unit=','m/s']
 ]){
  assert.strictEqual(lines.find(line=>line.startsWith(key)),key+expected);
 }
 assert.equal(JSON.parse(lines.find(line=>line.startsWith('# profile=')).slice('# profile='.length)).time,9.8);
 assert(lines.includes('"sample_index","coordinate","value","physical_time_s"'));
 assert(lines.at(-1).endsWith('"40","5","9.8"'));
});
test('omissions distinguish invalid measured pairs, trailing X and trailing Y without hiding source order',()=>{
 const readings=payloadApi.rxPayload({datasetType:'timeseries',t:[0,null,2,3],y:[11,22,33,44,55,66]});
 assert.deepStrictEqual(readings.omittedSourceRanges,[
  {start:1,end:1,reason:'invalid-pair'},{start:4,end:5,reason:'unpaired-y'}
 ]);
 assert.deepStrictEqual(readings.points.map(x=>x.sampleIndex),[0,2,3]);
 const unbroken=payloadApi.rxPayload({datasetType:'timeseries',t:new Float64Array([0,1]),y:new Float32Array([0,2])});
 assert.deepStrictEqual(unbroken.omittedSourceRanges,[]);
 assert.equal(unbroken.coverage.complete,true);
});
test('CSV rejects forged, duplicated or reordered original scientific sample indices',()=>{
 const p=testCsvPayload();
 for(const values of [[-1],[0.5],[Number.MAX_SAFE_INTEGER+1],['0'],[NaN],[Infinity]]){
  p.points[0].sampleIndex=values[0];
  assert.throws(()=>rxCsv(p),/distinct ascending original sample indices/);
 }
 for(const samples of [[0,0],[2,1]]){
  p.points=samples.map((sampleIndex,i)=>({sampleIndex,physicalTime:i,value:i}));
  assert.throws(()=>rxCsv(p),/distinct ascending original sample indices/);
 }
});
test('foamLog evolution exports sub-iteration, one physical time, and explicit derived support',()=>{
  const p=payloadApi.rxPayload({datasetType:'log',derivedKind:'log_evolution',sourceKind:'native',logPhysicalTime:20,logSubIter:1,t:[0,1,4,2.5,-1,null],y:[.1,null,.01,8,9,10]});
  assert.strictEqual(p.dataset.xSemantic,'solver-sub-iteration');
  assert.strictEqual(p.dataset.log.subIteration,null);
  assert.strictEqual(p.dataset.log.physicalTime,20);
  assert.strictEqual(p.dataset.provenance.sourceKind,'derived');
  assert.strictEqual(p.dataset.provenance.logEvolution.method,'exact-or-linear-within-source-support');
  assert.strictEqual(p.dataset.provenance.logEvolution.pointwiseInterpolationStatus,'not-recorded');
  assert.deepStrictEqual(p.points,[{sampleIndex:0,subIteration:0,physicalTime:20,value:.1},{sampleIndex:2,subIteration:4,physicalTime:20,value:.01}]);
  assert.strictEqual(p.coverage.invalidPairedCount,4);
  const csv=payloadApi.rxCsv(p);
  assert(csv.includes('"sample_index","sub_iteration","physical_time_s","value"'));
  assert(csv.endsWith('"2","4","20","0.01"'));
});
test('missing log-evolution physical time remains missing, never becomes an iteration count or zero',()=>{
  for(const v of [null,undefined,false,'',NaN]){
    const p=payloadApi.rxPayload({datasetType:'log',derivedKind:'log_evolution',logPhysicalTime:v,t:[3],y:[.01]});
    assert.strictEqual(p.points[0].physicalTime,null);
    assert(payloadApi.rxCsv(p).endsWith('"0","3","","0.01"'));
  }
});
test('ordinary solver log keeps source ordinal across invalid samples and declares its meaning',()=>{
  const p=payloadApi.rxPayload({datasetType:'log',t:[0,1,2],y:[0,null,3]});
  assert.deepStrictEqual(p.points.map(q=>q.timestepIndex),[0,2]);
  assert.strictEqual(p.dataset.log.timestepIndexSemantic,'source-series-ordinal-not-global-solver-step');
  assert(payloadApi.rxCsv(p).includes('# timestepIndexSemantic=source-series-ordinal-not-global-solver-step'));
});
test('compact typed arrays retain complete coverage and original measurements',()=>{
  const p=payloadApi.rxPayload({datasetType:'timeseries',t:new Float64Array([0,.25,.5]),y:new Float32Array([0,NaN,4]),probe:0,location:[1,2,3],association:'cell'});
  assert.strictEqual(p.coverage.sourceXCount,3);
  assert.strictEqual(p.coverage.invalidPairedCount,1);
  assert.deepStrictEqual(p.points.map(q=>q.sampleIndex),[0,2]);
  assert.strictEqual(p.dataset.probe,0);
  assert.deepStrictEqual(p.dataset.probeLocation,[1,2,3]);
  assert.strictEqual(p.dataset.association,'cell');
});
test('selection follows the current rendered view including transient curves and refuses hidden stale selections',()=>{
  const a=js.indexOf('function rxSelectedSeries(){'),b=js.indexOf('function rxCase(',a);
  const select=new Function('currentViewSeries','series','activeId',js.slice(a,b)+'\nreturn rxSelectedSeries()');
  const raw={id:1},transient={id:-100000,derivedKind:'log_evolution'};
  assert.strictEqual(select(()=>[transient],[raw],-100000),transient);
  assert.strictEqual(select(()=>[transient],[raw],1),null);
  assert.strictEqual(select(()=>[transient],[raw],null),null);
  assert.strictEqual(select(undefined,[raw],1),raw);
});
test('rendered list updates export selection without an unrelated metadata click',()=>{
  const a=js.indexOf('function rxInit(){'),b=js.indexOf('\nrxInit();',a);
  const exercise=new Function('rxBuildUi','rxRefresh','renderList','window','rxFinitePoints','rxStats','rxProvenance','rxPayload','rxCsv','rxVisiblePayload','rxVisibleCsv','rxVisibleSources',js.slice(a,b)+'\nrxInit();return renderList()');
  let refreshed=0,rendered=0;
  assert.strictEqual(exercise(()=>{},()=>refreshed++,()=>{rendered++;return 7},{},()=>{},()=>{},()=>{},()=>{},()=>{},()=>{},()=>{},()=>{}),7);
  assert.strictEqual(rendered,1);assert.strictEqual(refreshed,1);
});

test('source statistics are calculated from a single exact scan of original finite samples',()=>{
  assert(js.includes('const {rows,coverage,omittedSourceRanges,statistics}=rxSourceRows(s,dtype,profileTime,logPhysicalTime)'));
  const start=js.indexOf('function rxPayload(s){'),end=js.indexOf('function rxCsv(payload){',start);
  assert(!js.slice(start,end).includes('const points=rxFinitePoints(s)'),'no N-point intermediary duplicate');
});
test('single-pass original export matches the independent reference for all scientific axis families',()=>{
  const sources=[
    {datasetType:'timeseries',t:[0,null,1,2,3],y:[0,1,2,NaN]},
    {datasetType:'profile',profileTime:0,profileCoordUnit:'m',t:[0,1,2],y:[-2,0,5,9]},
    {datasetType:'log',logSubIter:1,t:[0,1,2],y:[0,NaN,2]},
    {datasetType:'log',derivedKind:'log_evolution',logPhysicalTime:30,
      t:[0,1,2.5,-1,4],y:[0,1,99,11,4]},
    {datasetType:'timeseries',t:new Float64Array([0,1,2]),y:new Float64Array([1e308,-1e308,0])}
  ];
  for(const s of sources){
    const p=payloadApi.rxPayload(s),ref=api.rxFinitePoints(s);
    assert.deepStrictEqual(p.coverage,api.rxCoverage(s),s.datasetType);
    assert.deepStrictEqual(p.omittedSourceRanges,api.rxOmittedSourceRanges(s),s.datasetType);
    assert.deepStrictEqual(p.statistics,api.rxStats(ref),s.datasetType);
    assert.deepStrictEqual(p.points.map(x=>x.sampleIndex),ref.map(x=>x.index));
  }
});
test('long compact physical source never truncates 120001 original rows or remaps isolated missing indices',()=>{
  const t=Float64Array.from({length:120001},(_,i)=>i*0.125);
  const y=new Float32Array(t.length);y.fill(2);y[0]=0;y[60000]=NaN;y[120000]=5;
  const p=payloadApi.rxPayload({datasetType:'timeseries',t,y,association:'cell'});
  assert.strictEqual(p.coverage.sourceXCount,120001);
  assert.strictEqual(p.coverage.exportedCount,120000);
  assert.deepStrictEqual(p.omittedSourceRanges,[{start:60000,end:60000,reason:'invalid-pair'}]);
  assert.strictEqual(p.points[0].sampleIndex,0);
  assert.strictEqual(p.points.at(-1).sampleIndex,120000);
  assert.strictEqual(p.points.at(-1).physicalTime,15000);
  assert.strictEqual(p.statistics.min,0);
  assert.strictEqual(p.statistics.max,5);
  assert.strictEqual(p.statistics.count,120000);
  assert(Number.isFinite(p.statistics.mean)&&Number.isFinite(p.statistics.rms));
  assert(Number.isNaN(y[60000]),'Never modify original CFD source buffers');
});

test('visible source bundle retains each original case, region, variable and independent coordinate clock',()=>{
  const sources=[
    {id:'A-T',datasetType:'timeseries',caseName:'A',region:'metal',field:{canonical:'T',unit:'K'},association:'cell',
      t:new Float64Array([0,1.25]),y:new Float32Array([300,310])},
    {id:'B-U',datasetType:'profile',caseName:'B',region:'mold',field:{canonical:'U',unit:'m/s'},
      component:'x',profileTime:20,profileAxis:'y',profileCoordUnit:'mm',t:[20,30],y:[0.3,0.4]},
    {id:'C-log',datasetType:'log',derivedKind:'log_evolution',logPhysicalTime:20,
      caseName:'C',t:[0,2],y:[0,0.1]}
  ];
  const bundle=payloadApi.rxVisiblePayload(sources);
  assert.strictEqual(bundle.format,'FoamLens Visible Series Export');
  assert.deepStrictEqual(bundle.alignment,{
    mode:'none',method:'original-source-samples',ordering:'visible-series-then-original-sample-index',interpolated:false
  });
  assert.deepStrictEqual(bundle.datasets.map(p=>p.dataset.caseName),['A','B','C']);
  assert.deepStrictEqual(bundle.datasets.map(p=>p.dataset.xSemantic),
    ['physical-time','spatial-coordinate','solver-sub-iteration']);
  const csv=payloadApi.rxVisibleCsv(bundle),lines=csv.split('\n');
  assert(lines.includes('"source_index","sample_index","x","physical_time_s","value"'));
  assert(lines.includes('# generatedBy=FoamLens test'));
  assert(lines.includes('# schemaVersion=1'));
  assert(lines.includes('# alignment=none; independent as-presented samples; no additional interpolation during export'));
  assert(lines.includes('"0","1","1.25","1.25","310"'));
  assert(lines.includes('"1","0","20","20","0.3"'));
  assert(lines.includes('"2","1","2","20","0.1"'));
  const manifest=JSON.parse(lines.find(l=>l.startsWith('# source[1]=')).slice('# source[1]='.length));
  assert.strictEqual(manifest.dataset.field,'U');
  assert.strictEqual(manifest.dataset.region,'mold');
  assert.strictEqual(manifest.dataset.unit,'m/s');
  assert.strictEqual(manifest.dataset.profile.coordinateUnit,'mm');
  assert.strictEqual(manifest.dataset.component,'x');
});
test('all visible sources remain represented, including empty or invalid sources, without data fabrication',()=>{
  const bundle=payloadApi.rxVisiblePayload([
    {id:'bad',caseName:'not sampled',datasetType:'timeseries',t:[null,1,2],y:[10,null]},
    {id:'good',caseName:'real source',datasetType:'profile',profileTime:null,t:[0,null,2],y:[0,5,4]}
  ]);
  assert.strictEqual(bundle.datasets.length,2);
  assert.strictEqual(bundle.datasets[0].points.length,0);
  assert.strictEqual(bundle.datasets[0].coverage.complete,false);
  assert.strictEqual(bundle.datasets[1].points.length,2);
  assert.strictEqual(bundle.datasets[1].points[0].value,0);
  assert.strictEqual(bundle.datasets[1].points[0].physicalTime,null);
  const csv=payloadApi.rxVisibleCsv(bundle),lines=csv.split('\n');
  assert.strictEqual(lines.filter(l=>l.startsWith('# source[')).length,2);
  assert(lines.includes('"1","0","0","","0"'));
  assert(lines.includes('"1","2","2","","4"'));
  assert.strictEqual(payloadApi.rxVisiblePayload([{t:[null],y:[0]}]),null);
  assert.strictEqual(payloadApi.rxVisiblePayload([]),null);
});
test('visible CSV is a finite-only, no-interpolation export and refuses tampered row identities',()=>{
  const bundle=payloadApi.rxVisiblePayload([{datasetType:'timeseries',t:[0,1],y:[4,5]}]);
  assert.throws(()=>payloadApi.rxVisibleCsv({...bundle,alignment:{mode:'linear',interpolated:true}}),/does not fabricate aligned/);
  bundle.datasets[0].points[1].sampleIndex=0;
  assert.throws(()=>payloadApi.rxVisibleCsv(bundle),/distinct ascending original sample indices/);
  bundle.datasets[0].points[1].sampleIndex=1;
  bundle.datasets[0].points[0].value='=HYPERLINK("x")';
  assert.throws(()=>payloadApi.rxVisibleCsv(bundle),/finite scientific numeric values/);
  bundle.datasets[0].points[0].value=4;
  bundle.datasets[0].points[0].physicalTime=Infinity;
  assert.throws(()=>payloadApi.rxVisibleCsv(bundle),/finite scientific numeric values/);
});
test('untrusted case metadata cannot inject CSV rows or spreadsheet formulas',()=>{
  const p=payloadApi.rxVisiblePayload([{
    id:'x',datasetType:'timeseries',caseName:'measured\n=HYPERLINK("https://invalid.example")',
    sourcePath:'C:\\test\n+SUM(1,2)',t:[0],y:[2],field:{canonical:'T',unit:'K'}
  }]);
  const lines=payloadApi.rxVisibleCsv(p).split('\n');
  assert.strictEqual(lines.length,9,'six provenance rows, one manifest, one header and one observation are nine rows');
  assert(!lines.some(line=>/^[=@+]/.test(line)));
  const manifest=JSON.parse(lines.find(l=>l.startsWith('# source[0]=')).slice('# source[0]='.length));
  assert.strictEqual(manifest.dataset.caseName,'measured\n=HYPERLINK("https://invalid.example")');
});
test('multi-source selector uses actual rendered visibility and never silently falls back to hidden data',()=>{
  const visible={id:'shown'},hidden={id:'hidden'};
  global.visibleCurrentSeries=()=>[visible];
  global.currentViewSeries=()=>[visible,hidden];
  try{
    assert.deepStrictEqual(payloadApi.rxVisibleSources(),[visible]);
    global.visibleCurrentSeries=()=>{throw new Error('disposed view')};
    assert.deepStrictEqual(payloadApi.rxVisibleSources(),[]);
    delete global.visibleCurrentSeries;
    assert.deepStrictEqual(payloadApi.rxVisibleSources(),[]);
  }finally{
    delete global.visibleCurrentSeries;
    delete global.currentViewSeries;
  }
});
test('visible group buttons wire the original downloader with bilingual status, not a detached UI copy',()=>{
  for(const id of ['rxExportVisibleJson','rxExportVisibleCsv','rxVisibleExportInfo'])assert(js.includes(id));
  assert(js.includes("document.getElementById('rxExportVisibleJson').onclick=()=>rxDownloadVisible('json')"));
  assert(js.includes("document.getElementById('rxExportVisibleCsv').onclick=()=>rxDownloadVisible('csv')"));
  assert(js.includes('per-curve samples with provenance; no additional interpolation during export'));
  assert(js.includes("format==='csv'?rxVisibleCsv(p):JSON.stringify(p,null,2)"));
});


test('derived series never export as native in selected JSON or visible CSV, and export alignment is not source provenance',()=>{
  const sources=[
    {id:1,datasetType:'timeseries',sourceKind:'native',derived:true,t:[0,1],y:[0,5]},
    {id:2,datasetType:'timeseries',derivedKind:'difference',t:[0,1],y:[-1,2]},
    {id:3,datasetType:'timeseries',sourceKind:'derived',t:[0,1],y:[1,3]},
    {id:4,datasetType:'timeseries',sourceKind:'native',sourcePath:'case/0/T',t:[0,1],y:[300,310]}
  ];
  for(const s of sources.slice(0,3)){
    const p=payloadApi.rxPayload(s);
    assert.strictEqual(p.dataset.provenance.sourceKind,'derived');
    assert.strictEqual(p.dataset.provenance.derived,true);
    assert.deepStrictEqual(p.points.map(x=>x.value),s.y);
    const csv=payloadApi.rxCsv(p);
    assert.strictEqual(JSON.parse(csv.split('\n').find(l=>l.startsWith('# provenance=')).slice(13)).sourceKind,'derived');
  }
  assert.strictEqual(payloadApi.rxPayload(sources[0]).dataset.provenance.reportedSourceKind,'native');
  assert.strictEqual(payloadApi.rxPayload(sources[3]).dataset.provenance.sourceKind,'native');
  const bundle=payloadApi.rxVisiblePayload(sources);
  assert.strictEqual(bundle.sourceSemantics,'as-presented-source-series; per-series provenance may include derived or interpolated values; no new alignment during export');
  assert.deepStrictEqual(bundle.datasets.map(x=>x.dataset.provenance.sourceKind),['derived','derived','derived','native']);
  const csv=payloadApi.rxVisibleCsv(bundle);
  assert(csv.includes('# sourceSemantics='+bundle.sourceSemantics));
  assert(csv.includes('"0","0","0","0","0"'));
});
console.log('Source transformation classifications and original exported values PASS');

delete global.flBuildIdentity;
delete global.datasetTypeOf;

console.log('Reproducible selected-series export regression suite passed: '+passed.length+' checks.');
for(const name of passed)console.log('  ✓ '+name);

// FOAMLENS_SVG_REGRESSION_INLINE: exact original PNG/SVG runtime scientific negative fixtures.
(function(){
const vm=require('vm');
const source=fs.readFileSync(path.join(__dirname,'../src/FoamLensDesktop/frontend/index.html'),'utf8');
const start=source.indexOf('function svgEscape(s){');
const coreEnd=source.indexOf('/* FOAMLENS_SVG_SCIENTIFIC_CORE_END */',start);
const exportStart=source.indexOf('function exportSVG(){',coreEnd);
const exportEnd=source.indexOf('/* FOAMLENS_VISIBLE_CSV_CORE_START */',exportStart);
assert(start>=0&&coreEnd>start&&exportStart>coreEnd&&exportEnd>exportStart,'Actual original SVG exporter and core must be present.');
const code=source.slice(start,coreEnd+'/* FOAMLENS_SVG_SCIENTIFIC_CORE_END */'.length)+
  '\n'+source.slice(exportStart,exportEnd);
const api=new Function(code+'\nreturn {svgEscape,flSvgNumber,flSvgSourceDomain,flSvgAxisDomain,flSvgPaddedRange,flSvgFraction,flSvgGeometry,flSvgStyle,flSvgLegendPlan};')();
const passed=[];function test(name,fn){fn();passed.push(name)}
test('full physical X domain comes from all finite paired original samples, not first or last',()=>{
  const q=[{t:[4,null,8,0,3,Infinity],y:[2,3,4,5,6,7]}];
  assert.deepStrictEqual(api.flSvgSourceDomain(q),{min:0,max:8,count:4});
  assert.deepStrictEqual(api.flSvgAxisDomain(q,'',''),[0,8]);
  assert.deepStrictEqual(api.flSvgAxisDomain(q,'2','7'),[2,7]);
  assert.strictEqual(api.flSvgAxisDomain(q,'10','-1'),null);
  assert.strictEqual(api.flSvgAxisDomain(q,'0x10',''),null);
  assert.strictEqual(api.flSvgSourceDomain([{t:[null,'',false],y:[0,0,0]}]),null);
  assert.deepStrictEqual(api.flSvgAxisDomain([{t:[0],y:[0]}],'',''),[-1,1]);
});
test('strict decimal source values and user annotations preserve measured zero and reject invalid controls',()=>{
  for(const bad of [null,false,{},[],NaN,Infinity,'','0x10','1foo'])assert.strictEqual(api.flSvgNumber(bad),null,String(bad));
  assert.strictEqual(api.flSvgNumber(0),0);
  assert.strictEqual(api.flSvgNumber('  -2.5e2 '),-250);
});
test('foamLog evolution axes accept only genuine nonnegative safe integer sub-iterations',()=>{
  const log={derivedKind:'log_evolution',t:[-1,0,1.5,2,Number.MAX_SAFE_INTEGER+1],y:[1,2,3,4,5]};
  assert.deepStrictEqual(api.flSvgSourceDomain([log]),{min:0,max:2,count:2});
  const q=api.flSvgGeometry(log,x=>x,y=>y,v=>v);
  assert.strictEqual(q.valid,2);
  assert.strictEqual(q.missing,3);
  assert.strictEqual(q.path,'M0.000 2.000 M2.000 4.000');
  const normal={...log,derivedKind:'',t:[-.5,0,1.5,2,4]};
  assert.strictEqual(api.flSvgSourceDomain([normal]).count,5,'Normal physical-time series may use exact fractional values');
});
test('physical axes withstand IEEE extreme finite values without inventing NaN coordinates',()=>{
  const frac=api.flSvgFraction(0,-1e308,1e308);
  assert(Number.isFinite(frac)&&Math.abs(frac-.5)<1e-12);
  assert.deepStrictEqual(api.flSvgPaddedRange(-1e308,1e308),[-1e308,1e308]);
  assert.deepStrictEqual(api.flSvgPaddedRange(300,300),[285,315]);
});
test('missing OpenFOAM source samples create actual SVG path breaks, not scientific interpolation',()=>{
  const source={t:[0,1,2,3,4],y:[0,NaN,2,3,null]};
  const g=api.flSvgGeometry(source,x=>x*100,y=>y*10,v=>v);
  assert.strictEqual(g.valid,3);
  assert.strictEqual(g.missing,2);
  assert.strictEqual(g.path,'M0.000 0.000 M200.000 20.000 L300.000 30.000');
  assert.deepStrictEqual(g.singles,[[0,0]]);
  assert.deepStrictEqual(source.t,[0,1,2,3,4]);
  assert(Number.isNaN(source.y[1]));
  const partial=api.flSvgGeometry({t:new Float64Array([0,1,2]),y:new Float32Array([0,2])},x=>x,y=>y,v=>v);
  assert.strictEqual(partial.unpaired,1);
  assert.strictEqual(partial.valid,2);
});
test('geometry can cross axis boundary and stays vector-clipped rather than dropping original endpoint',()=>{
  const q=api.flSvgGeometry({t:[-1,2],y:[0,1]},x=>x*10,y=>y*10,v=>v);
  assert(q.path.includes('M-10.000 0.000 L20.000 10.000'));
  assert(!q.path.includes('NaN'));
  const bad=api.flSvgGeometry({t:[0,1,2],y:[0,1,2]},x=>x,y=>y,v=>v===1?Infinity:v);
  assert.strictEqual(bad.path,'M0.000 0.000 M2.000 2.000');
  assert.deepStrictEqual(bad.singles,[[0,0],[2,2]]);
});
test('SVG style attributes and XML labels cannot inject scripts or control characters',()=>{
  const unsafe=api.flSvgStyle({color:'#f00" onload="alert(1)',width:Infinity,opacity:'1" onload="1'});
  assert.deepStrictEqual(unsafe,{color:'#1b6fd8',width:2,opacity:1});
  assert.strictEqual(api.flSvgStyle({color:'#001abc',width:2.5,opacity:0}).opacity,0);
  assert.strictEqual(api.svgEscape('A<&"\u0000B'),'A&lt;&amp;&quot;B');
  assert.strictEqual(api.svgEscape('X\uD800\uFFFF\u0000🙂<&'), 'X🙂&lt;&amp;');
  assert.strictEqual(api.flSvgStyle({color:'#12345'}).color,'#1b6fd8');
});
test('legend packs all original curves and cannot silently crop an impossible thesis layout',()=>{
  const labels=Array.from({length:64},(_,i)=>'Original case '+i);
  const plan=api.flSvgLegendPlan(labels,1450,1200,12,true);
  assert(plan&&plan.columns>1&&plan.rows*plan.columns>=64);
  assert(plan.top+68+130<=1200);
  assert.strictEqual(api.flSvgLegendPlan(Array.from({length:500},()=> 'curve'),1450,1000,12,true),null);
  assert.strictEqual(api.flSvgLegendPlan(['A label exceeding plot width by a lot'],80,500,12,true),null);
  const inside=api.flSvgLegendPlan(['A','B','C'],1400,800,12,false);
  assert(inside&&inside.top===54);
});
function makeRuntime(curves,options={}){
  const controls={preset:{value:options.preset||'wide'},exportBg:{value:'white'},layout:{value:'single'},
    titleInput:{value:'Synthetic A vs B'},xmin:{value:''},xmax:{value:''},
    leftYMode:{value:'auto'},rightYMode:{value:'auto'},
    legend:{checked:options.legend!==false},legendPos:{value:options.legendPos||'outside'},grid:{checked:false},
    phaseLines:{checked:true},tliq:{value:options.tliq??''},tsol:{value:options.tsol??''},
    refAlphaHalf:{checked:false},refUyZero:{checked:false},refCenterX:{checked:false},
    refCustomX:{checked:false},refCustomY:{checked:false}};
  let svg=null,downloaded=false,errors=[];
  const ctx={
    console,
    $:id=>controls[id]||{value:'',checked:false},
    visibleCurrentSeries:()=>curves,
    flSetIssue:(...args)=>errors.push(args),
    flClearIssue:()=>{},
    currentDataView:options.dataView||'timeseries',
    animationLockedRanges:options.locked||null,
    presetSize:()=>[1600,1000],
    typography:()=>({title:18,tick:12,axis:14,legend:12}),
    assignments:vis=>new Map(vis.map(v=>[v.id,'left'])),
    yPlot:(_s,v)=>v,
    niceTicks:()=>[],
    tick:x=>String(x),
    tr:id=>id,
    trimZeros:x=>String(x),
    autoTitle:()=> 'Original physical series',
    xAxisLabelText:()=> 'Physical time (s)',
    axisLabel:()=> 'Temperature (K)',
    labelFor:s=>s.name||s.caseName||'Source',
    pinnedPoints:[],series:[],currentViewSeries:()=>curves,
    diagnosticFocusTime:NaN,logEvolutionActive:false,diagEs:()=>false,diagFmt:String,
    document:{createElement:tag=>tag==='canvas'&&options.measure?{getContext:()=>({font:'',measureText:text=>({width:options.measure(text)})})}:{click(){downloaded=true},set download(v){this.name=v},set href(v){this.link=v}}},
    Blob:class{constructor(chunks,info){svg=chunks.join('');this.type=info.type}},
    URL:{createObjectURL:()=> 'blob:original-test',revokeObjectURL:()=>{}},
    setTimeout:()=>{}
  };
  vm.runInNewContext(code+'\nexportSVG();',ctx);
  return{svg,downloaded,errors};
}
test('portable SVG receipt preserves original profiles/time and unit conversion without leaking local case paths',()=>{
  const source={id:31,caseId:'case-S',caseName:'Synthetic A',region:'metal',
    field:{quantity:'temperature',canonical:'T',unit:'K',dimensions:'[0 0 0 1 0 0 0]'},
    association:'point',component:'value',profileTime:20,profileAxis:'y',profileCoordUnit:'mm',
    t:[0,20,30],y:[300,310,NaN],sourcePath:'/PRIVATE/DO_NOT_EXPORT/OpenFOAM/T',
    color:'#abc',width:2,opacity:1};
  const out=makeRuntime([source],{dataView:'profile',legend:false});
  assert(out.downloaded&&out.svg.includes('foamlens/scientific-svg/2'));
  assert(out.svg.includes('profilePhysicalTime_s&quot;:20'));
  assert(out.svg.includes('profileCoordinateUnit&quot;:&quot;mm'));
  assert(out.svg.includes('association&quot;:&quot;point'));
  assert(out.svg.includes('originalXCount&quot;:3'));
  assert(out.svg.includes('sourceUnit&quot;:&quot;K'));
  assert(!out.svg.includes('PRIVATE')&&!out.svg.includes('DO_NOT_EXPORT'),
    'Portable figure cannot accidentally expose absolute private research source paths');
  assert(out.svg.includes('interpolation&quot;:&quot;none'));
});
test('SVG honours exact profile animation-locked physical axes and refuses invalid locks',()=>{
  const curves=[{id:1,name:'Profile original',caseName:'Synthetic A',t:[20,30],y:[10,20],
    field:{quantity:'temperature',canonical:'T',unit:'K'},color:'#125abc',width:2,opacity:1}];
  const locked={xmin:0,xmax:40,ymin:0,ymax:30};
  const valid=makeRuntime(curves,{dataView:'profile',locked,legend:false});
  assert(valid.downloaded&&valid.svg.includes('M823.000 '),
    'Original x=20 uses locked physical 0..40 rather than replaying independent 20..30 axes');
  const invalid=makeRuntime(curves,{dataView:'profile',
    locked:{xmin:40,xmax:0,ymin:0,ymax:30},legend:false});
  assert(!invalid.downloaded&&invalid.errors.length,
    'Invalid locked physical axis must prevent figure export');
});
test('SVG interior figure legend follows original selected top/bottom and left/right positions',()=>{
  const curves=[{id:1,name:'Original source',t:[0,1],y:[0,1],
    field:{quantity:'temperature',canonical:'T',unit:'K'},color:'#246aaa',width:2,opacity:1}];
  const rect=position=>{
    const exportResult=makeRuntime(curves,{legendPos:position});
    assert(exportResult.downloaded,'original figure export '+position);
    const found=exportResult.svg.match(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="10"/);
    assert(found,'Legend rectangle present '+position);
    return{x:Number(found[1]),y:Number(found[2])}
  };
  const tl=rect('top-left'),tr=rect('top-right'),bl=rect('bottom-left'),br=rect('bottom-right');
  assert(tl.x<tr.x&&bl.x<br.x,'Left and right legend position must be respected');
  assert(tl.y<bl.y&&tr.y<br.y,'Top and bottom legend position must be respected');
});
test('large typed original source remains intact and all valid source samples are counted without arbitrary preview caps',()=>{
  const t=Float64Array.from({length:120001},(_,i)=>i/8);
  const y=new Float32Array(t.length);y.fill(2);y[60000]=NaN;y[120000]=4;
  const domain=api.flSvgSourceDomain([{t,y}]);
  assert.deepStrictEqual(domain,{min:0,max:15000,count:120000});
  const geom=api.flSvgGeometry({t,y},x=>x/10,v=>v*10,v=>v);
  assert.strictEqual(geom.valid,120000);
  assert.strictEqual(geom.missing,1);
  assert.strictEqual(geom.unpaired,0);
  assert(geom.path.includes('M0.000 20.000'));
  assert(geom.path.includes('M750.013 20.000'),'First original finite sample after missing frame starts a new path');
  assert(Number.isNaN(y[60000]),'Scientific source must not be mutated');
});
test('real original exportSVG renders source-backed gaps, clip, provenance and optional real zero reference',()=>{
  const curves=[{id:1,name:'Synthetic A T',caseName:'synthetic-A',region:'metal',t:[4,0,1,3,6],y:[300,301,NaN,302,303],
    field:{quantity:'temperature',canonical:'T',unit:'K'},color:'#125abc',width:2,opacity:1}];
  const out=makeRuntime(curves,{tliq:'',tsol:'0'});
  assert(out.downloaded&&out.svg.startsWith('<svg'));
  assert(out.svg.includes('<clipPath id="flSvgScientificClip1">'));
  assert(out.svg.includes('<metadata>')&&out.svg.includes('original-finite-paired-samples'));
  assert(out.svg.includes('Synthetic A T'));
  assert(out.svg.includes('M')&&out.svg.includes(' L'));
  assert(!out.svg.includes('solidus 0'),'Reference physically outside selected plot must be excluded');
  assert(!out.svg.includes('liquidus 0'),'Blank source annotation must not become a fabricated 0');
  const origin=makeRuntime([{...curves[0],y:[-2,-1,0,1,2]}],{tliq:'',tsol:'0'});
  assert(origin.downloaded&&origin.svg.includes('solidus 0'),'Actual zero reference is valid inside supported range');
  assert(!origin.svg.includes('liquidus 0'),'Absent reference must never be coerced to zero');
  assert(!out.svg.includes('NaN')&&!out.svg.includes('Infinity'));
  assert(!out.svg.includes('onload='));
});
test('SVG plans true glyph widths from rendering context, never clips long case labels',()=>{
  const curves=[{id:1,name:'Original multi-region thermal source',t:[0,1],y:[200,201],
    field:{quantity:'temperature',canonical:'T',unit:'K'},color:'#346def',width:2,opacity:1}];
  assert.strictEqual(api.flSvgLegendPlan(['Wide unicode'],350,900,12,true,()=>400),null);
  const good=makeRuntime(curves,{measure:()=>240});
  assert(good.downloaded&&good.svg.includes('Original multi-region thermal source'));
  const impossible=makeRuntime(curves,{measure:()=>1700});
  assert(!impossible.downloaded&&impossible.errors.length,
    'Figure must reject source labels wider than the available export width');
});
test('real SVG renders every legend item beyond historical 20-row cap and inside mode',()=>{
  const curves=Array.from({length:35},(_,i)=>({id:i,name:'Source '+i,caseName:'B',t:[0,1],y:[i,i+1],
    field:{quantity:'temperature',canonical:'T',unit:'K'},color:'#246aaa',width:2,opacity:1}));
  for(const pos of ['outside','inside','outside-left','outside-right']){
    const out=makeRuntime(curves,{legendPos:pos});
    assert(out.downloaded&&out.svg.includes('Source 34'),pos);
    assert(!out.svg.includes('NaN'),pos);
  }
  const tooMany=makeRuntime(Array.from({length:400},(_,i)=>({id:i,name:'S'+i,t:[0,1],y:[0,1],
    field:{quantity:'temperature',canonical:'T',unit:'K'},color:'#000000'})));
  assert(!tooMany.downloaded&&tooMany.errors.some(e=>e[0]==='status'));
  const sideLong=makeRuntime([{id:1,name:'An impossibly wide outside legend label without enough image width',t:[0,1],y:[0,1],field:{quantity:'temperature',canonical:'T',unit:'K'}}],{legendPos:'outside-left'});
  assert(!sideLong.downloaded&&sideLong.errors.length,'Side legend cannot silently clip scientific source identity');
});
test('shared original PNG and interactive canvas buildState calculate exact full measured physical extents',()=>{
  const a=source.indexOf('function buildState(W,H,panelField=null){');
  const b=source.indexOf('\nfunction ',a+10);
  const renderer=source.slice(start,coreEnd+'/* FOAMLENS_SVG_SCIENTIFIC_CORE_END */'.length)+
    '\n'+source.slice(a,b)+'\nthis.buildState=buildState;';
  const samples=[{id:1,t:[4,0,2,6,3],y:[0,1,NaN,3,2],field:{quantity:'temperature',unit:'K'},
    color:'#2468ab',width:2,opacity:1}];
  const context={visibleCurrentSeries:()=>samples,$:id=>({
      xmin:{value:''},xmax:{value:''},legend:{checked:false},leftYMode:{value:'auto'},
      rightYMode:{value:'auto'}
    }[id]||{value:'',checked:false}),
    assignments:vis=>new Map(vis.map(s=>[s.id,'left'])),yPlot:(_s,v)=>v,
    animationLockedRanges:null,currentDataView:'timeseries',
    effectiveLegendPosition:()=> 'inside',legendRowCount:()=>0,
    typography:()=>({legend:12}),sideLegendWidthOverride:NaN};
  vm.runInNewContext(renderer,context);
  const st=context.buildState(1600,1000);
  assert(st&&st.xmin===0&&st.xmax===6,'Not the first / last element [4,3]');
  assert(st.yl0<0&&st.yl1>3);
  assert(Number.isFinite(st.X(0))&&Number.isFinite(st.X(6)));
  const invalid={...context,visibleCurrentSeries:()=>[{...samples[0],y:[null,NaN,null,null,null]}]};
  vm.runInNewContext(renderer,invalid);
  assert.strictEqual(invalid.buildState(1600,1000),null,'Invalid source must not render invented 0..1 scientific axes');
});
test('actual canvas renderer preserves missing source gaps and clips segment crossings for PNG and preview',()=>{
  const b=source.indexOf('function buildState(W,H,panelField=null){');
  const be=source.indexOf('\nfunction ',b+10);
  const r=source.indexOf('function renderSingle(ctx,W,H,panelField=null,showTitle=true,fillBg=true){');
  const re=source.indexOf('\nfunction exportBackgroundFill(',r+10);
  const vr=source.indexOf('function validCustomRange(');
  const vre=source.indexOf('\nfunction ',vr+10);
  assert(vr>=0&&vre>vr);
  const renderer=source.slice(start,coreEnd+'/* FOAMLENS_SVG_SCIENTIFIC_CORE_END */'.length)+
    '\n'+source.slice(vr,vre)+'\n'+source.slice(b,be)+'\n'+source.slice(r,re)+
    '\nthis.buildState=buildState;this.renderSingle=renderSingle;';
  const samples=[{id:1,t:[0,1,2,3],y:[0,NaN,2,3],field:{quantity:'temperature',unit:'K'},
    color:'#2468ab',width:2,opacity:1,dash:'solid'}];
  const calls={moves:[],lines:[],rects:[],clips:0,filled:0};
  const canvas={
    save(){},restore(){},beginPath(){},closePath(){},rect(...v){calls.rects.push(v)},
    clip(){calls.clips++},moveTo(...v){calls.moves.push(v)},lineTo(...v){calls.lines.push(v)},
    stroke(){},strokeRect(){},setLineDash(){},arc(){},fill(){calls.filled++},fillRect(){},
    fillText(){},translate(){},rotate(){},measureText(text){return {width:String(text).length*10}}
  };
  const controls={xmin:{value:''},xmax:{value:''},legend:{checked:false},
    leftYMode:{value:'auto'},rightYMode:{value:'auto'},grid:{checked:false},
    minorGrid:{checked:false},markers:{checked:false},titleInput:{value:'Synthetic A'}};
  const context={visibleCurrentSeries:()=>samples,$:id=>controls[id]||{value:'',checked:false},
    assignments:vis=>new Map(vis.map(s=>[s.id,'left'])),yPlot:(_s,v)=>v,
    animationLockedRanges:null,currentDataView:'timeseries',
    effectiveLegendPosition:()=> 'inside',legendRowCount:()=>0,typography:()=>({legend:12,title:18,axis:12,tick:10}),
    sideLegendWidthOverride:NaN,plotColors:()=>({bg:'#fff',text:'#000',axis:'#222'}),
    dashArray:()=>[],offsetFor:()=>({x:0,y:0}),registerHitRegion:()=>{},
    drawPhaseLines:()=>{},drawReferenceLines:()=>{},drawLegend:()=>{},drawPinnedAndHover:()=>{},
    autoTitle:()=> 'Synthetic A',tr:()=>'',niceTicks:()=>[],
    xAxisLabelText:()=> 'Time (s)',axisLabel:()=> 'Temperature (K)'};
  vm.runInNewContext(renderer,context);
  const st=context.renderSingle(canvas,1600,1000);
  assert(st&&calls.clips===1&&calls.rects.length===1);
  assert.strictEqual(calls.moves.length,2,'Invalid middle sample must start a separate subpath');
  assert.strictEqual(calls.lines.length,1,'No spurious continuity across NaN');
  assert(calls.filled>0,'Measured singleton at the start stays visible');
  assert(Number.isNaN(samples[0].y[1]),'Original source values must not be rewritten');
  assert.strictEqual(st.xmax,3);
  // Custom numeric settings are not allowed to silently replace an empty
  // physical minimum by zero or fall back to a different automatic plot.
  const custom={...context,$:id=>({
    xmin:{value:''},xmax:{value:''},legend:{checked:false},
    leftYMode:{value:'custom'},leftYMin:{value:''},leftYMax:{value:'4'},
    rightYMode:{value:'auto'}
  }[id]||{value:'',checked:false})};
  vm.runInNewContext(renderer,custom);
  assert.strictEqual(custom.buildState(1600,1000),null,'Missing custom Y min must block the scientific image');
  const validCustom={...context,$:id=>({
    xmin:{value:''},xmax:{value:''},legend:{checked:false},
    leftYMode:{value:'custom'},leftYMin:{value:'0'},leftYMax:{value:'4'},
    rightYMode:{value:'auto'}
  }[id]||{value:'',checked:false})};
  vm.runInNewContext(renderer,validCustom);
  assert.strictEqual(validCustom.buildState(1600,1000).yl0,0,'Genuine specified zero remains valid');
});
test('actual PNG/reference annotations reject blank liquidus/solidus/custom values without losing measured zero',()=>{
  const pa=source.indexOf('function drawPhaseLines(ctx,st){');
  const pe=source.indexOf('\nfunction ',pa+10);
  const ra=source.indexOf('function drawReferenceLines(ctx,st){');
  const re=source.indexOf('\nfunction ',ra+10);
  const renderer=source.slice(start,coreEnd+'/* FOAMLENS_SVG_SCIENTIFIC_CORE_END */'.length)+
    '\n'+source.slice(pa,pe)+'\n'+source.slice(ra,re)+
    '\nthis.drawPhaseLines=drawPhaseLines;this.drawReferenceLines=drawReferenceLines;';
  const state={phaseLines:{checked:true},tliq:{value:''},tsol:{value:''},
    tempUnit:{value:'K'},refCustomX:{checked:true},refCustomXValue:{value:''},
    refCustomY:{checked:false},refCenterX:{checked:false},
    refAlphaHalf:{checked:false},refUyZero:{checked:false}};
  let strokes=0,labels=[];
  const canvas={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},
    stroke(){strokes++},setLineDash(){},fillText:s=>labels.push(s)};
  const ser={id:1,field:{quantity:'temperature',canonical:'T'}};
  const plot={left:[ser],right:[],vis:[ser],asg:new Map([[1,'left']]),
    T:-1,ph:2,L:0,pw:100,YL:v=>v,X:v=>v};
  const context={$:id=>state[id]||{checked:false,value:''},plotColors:()=>({phase:'#00f',tick:'#111'}),
    tr:x=>x,trimZeros:x=>x,diagnosticFocusTime:NaN,currentDataView:'timeseries',
    logEvolutionActive:false,diagEs:()=>false,diagFmt:String};
  vm.runInNewContext(renderer,context);
  context.drawPhaseLines(canvas,plot);context.drawReferenceLines(canvas,plot);
  assert.strictEqual(strokes,0,'No fabricated physical zero for blanks');
  state.tsol.value='0';
  context.drawPhaseLines(canvas,plot);
  assert.strictEqual(strokes,1,'A real selected zero reference is valid');
  assert(labels.some(x=>x.includes('solidus 0')));
  state.refCustomXValue.value='0x10';
  context.drawReferenceLines(canvas,plot);
  assert.strictEqual(strokes,1,'Hexadecimal is not a recorded physical coordinate');
  state.refCustomXValue.value='0';
  context.drawReferenceLines(canvas,plot);
  assert.strictEqual(strokes,2,'Measured physical zero coordinate remains accepted');
});
test('PNG export preflight forbids cropped inside and side legends but retains all original source rows',()=>{
  const a=source.indexOf('function flPngLegendFits(state){');
  const b=source.indexOf('\nfunction exportPNG(){',a);
  assert(a>=0&&b>a);
  const preflight=new Function('$','legendRowCount','typography',source.slice(a,b)+'\nreturn flPngLegendFits;')(
    id=>({checked:id==='legend'}),vis=>vis.length,()=>({legend:12}));
  const state={vis:Array(64).fill({}),ph:2000,T:1600,legendPos:'outside'};
  assert.strictEqual(preflight(state),true,'All 64 measured sources fit in a sufficiently tall figure');
  assert.strictEqual(preflight({...state,legendPos:'outside-left',ph:300}),false,'Do not crop side legend');
  assert.strictEqual(preflight({...state,legendPos:'top-right',ph:500}),false,'Do not overlay all measurements without space');
  assert.strictEqual(preflight({...state,legendPos:'top-right',ph:2000}),true);
  assert.strictEqual(preflight(null),false);
});
test('original PNG exports no fabricated scientific canvas when source samples are invalid',()=>{
  const a=source.indexOf('function exportPNG(){'),b=source.indexOf('\nfunction svgEscape(',a+10);
  assert(a>=0&&b>a,'Original PNG entrypoint must exist');
  const block=source.slice(a,b);
  assert(block.includes('buildState(W,H)'), 'PNG export checks actual source geometry before rasterizing');
  assert(block.includes('figures.some(st=>!flPngLegendFits(st))'), 'Invalid source or clipped legend cannot download a fake thesis image');
  assert(!block.includes('Number(null)'), 'Missing physical data must not be interpreted as zero');
});
test('real figure compositor refuses partial PNG and restores export state even if rendering throws',()=>{
  const a=source.indexOf('function renderExportComposition(ctx,W,H,interactive=false){');
  const b=source.indexOf('\nfunction ',a+10);
  assert(a>=0&&b>a,'Original scientific composite must exist');
  const code='let exporting=false,interactiveRender=false,figureHitRegions=[];\n'+
    source.slice(a,b)+'\nthis.compose=renderExportComposition;this.flags=()=>[exporting,interactiveRender];';
  const settings={layout:{value:'panels'},exportBg:{value:'white'}};
  const curves=[{field:{quantity:'temperature'}},{field:{quantity:'liquid_fraction'}}];
  let calls=0,logos=0,saves=0,restores=0,fail=false;
  const env={visibleCurrentSeries:()=>curves,$:id=>settings[id],
    exportBackgroundFill:()=>{},
    renderSingle:()=>{calls++;if(fail)throw Error('synthetic render crash');return calls===1?{}:null},
    drawFoamLensExportMark:()=>logos++};
  vm.runInNewContext(code,env);
  const ctx={save(){saves++},restore(){restores++},beginPath(){},rect(){},
    clip(){},translate(){}};
  assert.strictEqual(env.compose(ctx,1600,1000,true),false,
    'Partial chart may not be exported as a complete scientific composition');
  assert.deepStrictEqual(Array.from(env.flags()),[false,false]);
  assert.strictEqual(logos,0,'No branding mark on physically incomplete figure');
  assert.strictEqual(saves,2);assert.strictEqual(restores,2);
  fail=true;assert.throws(()=>env.compose(ctx,1600,1000),/synthetic render crash/);
  assert.deepStrictEqual(Array.from(env.flags()),[false,false],'Render exception must restore global preview state');
  assert.strictEqual(saves,3);assert.strictEqual(restores,3);
  settings.layout.value='single';calls=0;fail=false;
  env.renderSingle=()=>({});
  assert.strictEqual(env.compose(ctx,1600,1000),true);
  assert.strictEqual(logos,1,'Only fully valid composition gets release branding');
  assert.deepStrictEqual(Array.from(env.flags()),[false,false]);
});
test('real plot displays a bilingual scientific error instead of a blank stale frame',()=>{
  const a=source.indexOf('function flPlotShowUnrenderable(canvas,ctx){');
  const b=source.indexOf('\nfunction draw(){',a);
  assert(a>=0&&b>a,'Original chart empty-state must exist');
  const elements={empty:{classList:{removed:[],remove(x){this.removed.push(x)}},innerHTML:''},
    plotInfo:{textContent:''}};
  let clearArgs=null;
  const env={$:id=>elements[id],flUi:(en,es)=>es};
  vm.runInNewContext(source.slice(a,b)+'\nthis.explain=flPlotShowUnrenderable;',env);
  env.explain({width:320,height:200},{clearRect:(...args)=>clearArgs=args});
  assert.deepStrictEqual(clearArgs,[0,0,320,200]);
  assert(elements.empty.classList.removed.includes('hidden'));
  assert(elements.empty.innerHTML.includes('No se pueden dibujar'));
  assert(elements.plotInfo.textContent.includes('fuentes originales'));
  const main=source.slice(source.indexOf('function draw(){'),source.indexOf('\n// A raster thesis figure',source.indexOf('function draw(){')));
  assert(main.includes('if(!completePreview){flPlotShowUnrenderable(c,ctx);return}'),
    'Exact export preview must show missing-source diagnosis');
  assert(main.includes('if(lastCanvasBlocks.length!==(split?2:1))'),
    'Responsive chart must never leave an invisible failed panel presented as complete');
});
test('raster export cannot save a branded empty/partial scientific PNG',()=>{
  const a=source.indexOf('function exportPNG(){'),b=source.indexOf('\nfunction svgEscape(',a+10);
  const png=source.slice(a,b);
  assert(png.includes('figures.some(st=>!flPngLegendFits(st))'));
  assert(png.includes('if(!ctx||!renderExportComposition(ctx,W,H))'));
  assert(png.indexOf('if(!ctx||!renderExportComposition(ctx,W,H))')<png.indexOf("const a=document.createElement('a')"));
});
console.log('Scientific SVG original-source negative regression: '+passed.length+' groups PASS.');

})();
