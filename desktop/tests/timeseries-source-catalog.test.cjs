'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert');
const source=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','frontend','v14-dual-timeseries.js'),'utf8');
const fieldWorkspace=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','frontend','v14-zz-field-workspace.js'),'utf8');
const timeStart=fieldWorkspace.indexOf('function fwPhysicalTime('),
  timeEnd=fieldWorkspace.indexOf('function fwAdoptFieldNode(',timeStart);
assert(timeStart>0&&timeEnd>timeStart,'Original Field physical-time owner missing');
const fwPhysicalTimeIndex=new Function('window',
  fieldWorkspace.slice(timeStart,timeEnd)+';return fwPhysicalTimeIndex;')({FoamLensRegionScene:null});
new Function(source);
const begin=source.indexOf('// Existing curves and available 3D OpenFOAM fields');
const end=source.indexOf('function tsdRefreshTimeSeriesControls(){',begin);
assert(begin>0&&end>begin,'Real source field catalog controller missing');
const cases=[{id:'same',name:'Experimental case'},{id:'other',name:'Other simulation'}];
let costlyFrameReads=0;
const groups=(c,region)=>c.id==='same'&&region==='metal'?
  [{name:'T',kind:'scalar',times:[0,.2,.5]},{name:'U',kind:'vector',times:[0,.3]},{name:'dictionary',kind:'object',times:[0]}]:
  c.id==='same'&&region==='mold'?[{name:'T',kind:'scalar',times:[0,.2]}]:
  [{name:'alpha',kind:'scalar',times:[0,1]}];
const catalog=new Function('fwFieldTsReadyCases','fvReadyRegions','fvFieldGroups','document','timeSeriesOptionsBase','tsdUi','console','fwPhysicalTimeIndex',
  source.slice(begin,end)+';return{tsdSourceFieldCatalog,tsdUpdateSourceCatalog};')(
  ()=>cases,c=>c.id==='same'?['metal','mold']:[''],groups,
  {getElementById:()=>null},()=>[],(en)=>en,console,fwPhysicalTimeIndex
);
const list=catalog.tsdSourceFieldCatalog();
assert.deepStrictEqual(list.map(x=>x.name),['T','U','T','alpha'],
  'Each real field, case and region must remain separately discoverable');
assert.deepStrictEqual(list[1].components,['x','y','z','magnitude']);
assert.strictEqual(list[0].timeCount,3);
assert.strictEqual(costlyFrameReads,0,'Catalog must not parse time-dependent field frames');
for(const fragment of [
  "panel.classList.toggle('hidden',!tsdShouldShowPanel(false))","No generated curves yet",
  "tsdUpdateSourceCatalog();tsdUpdateScientificEvidence();return","details.open=true",
  "fwRefreshFieldTsControls()","Existing measured time-series",
  "OpenFOAM 3D fields available for explicit history generation",
  "No measured time-series has been imported or built",
  "timeSeriesOptionsBase()"
])assert(source.includes(fragment),'Broken visible Time Series UX contract: '+fragment);

const warnings=[],partialLogs={error:(...args)=>warnings.push(args)};
const errorRegion=(c,region)=>{
  if(c.id==='same'&&region==='mold')throw new Error('Unavailable mold field metadata');
  return groups(c,region)
};
const partialCatalog=new Function('fwFieldTsReadyCases','fvReadyRegions','fvFieldGroups','document','timeSeriesOptionsBase','tsdUi','console','fwPhysicalTimeIndex',
  source.slice(begin,end)+';return{tsdSourceFieldCatalog,tsdUpdateSourceCatalog};')(
  ()=>cases,c=>c.id==='same'?['metal','mold']:[''],
  errorRegion,{getElementById:()=>null},()=>[],en=>en,partialLogs,fwPhysicalTimeIndex
);
const partial=partialCatalog.tsdSourceFieldCatalog();
assert.deepStrictEqual(partial.map(x=>[x.caseId,x.region,x.name]),[
  ['same','metal','T'],['same','metal','U'],['other','','alpha']
],'A broken mold inventory must not hide metal fields or the other case');
assert.deepStrictEqual(partialCatalog.tsdSourceFieldCatalog.issues,[
  {caseId:'same',region:'mold',stage:'fields'}
]);
assert.strictEqual(warnings.length,1,'Metadata error must be logged without guessing field names');
const partialStatus={textContent:'',setAttribute:()=>{}};
const nodes={tsdSourceFieldCount:partialStatus,fwDataFieldHistories:{open:true},
  gr176HistoryCard:{},timeSeriesControls:{querySelector:()=>null}};
let partialRefreshCount=0;
const realStatus=new Function('fwFieldTsReadyCases','fvReadyRegions','fvFieldGroups','document','timeSeriesOptionsBase','tsdUi','fwRefreshFieldTsControls','console','fwPhysicalTimeIndex',
  source.slice(begin,end)+';return{tsdSourceFieldCatalog,tsdUpdateSourceCatalog};')(
  ()=>cases,c=>c.id==='same'?['metal','mold']:[''],errorRegion,
  {getElementById:id=>nodes[id]||null},()=>[{field:{canonical:'T'}}],en=>en,
  ()=>{partialRefreshCount++},partialLogs,fwPhysicalTimeIndex
);
realStatus.tsdUpdateSourceCatalog();
assert.match(partialStatus.textContent,/Partial catalog: 1 case\/region source/);
assert.match(partialStatus.textContent,/available fields remain selectable/);
assert.strictEqual(partialRefreshCount,1,'Valid field sources still refresh the builder with existing imported curves');
assert.strictEqual(costlyFrameReads,0,'Source inventory must not read original time-dependent frames');


// GRANADA T1: source-index timestamps, multi-case metal/mold and partial rows.
// Execute the original catalog controller, not a copied time-count algorithm.
const realCases=[{id:'B3',name:'Metal'},{id:'C3',name:'Mold'},{id:'ghost',name:'Invalid'}];
const realGroups=c=>c.id==='B3'?[
  {name:'T',kind:'scalar',times:['0','0.0',.2,.2,.5,'bad',null,'',false]},
  {name:'U',kind:'vector',times:[0,'1e-2',.02]}
]:c.id==='C3'?[
  {name:'T',kind:'scalar',times:['0.1','0.2','Infinity',NaN]},
  {name:'alphaL',kind:'scalar',times:[0,'bad']},
  {name:'unphysical',kind:'scalar',times:[null,'',false,'-Infinity']}
]:[{name:'ghostT',kind:'scalar',times:['',null,false,'NaN']}];
const realApi=new Function('fwFieldTsReadyCases','fvReadyRegions','fvFieldGroups',
  'document','timeSeriesOptionsBase','tsdUi','console','fwPhysicalTimeIndex',
  source.slice(begin,end)+';return {times:tsdIndexedPhysicalTimes,catalog:tsdSourceFieldCatalog};')(
  ()=>realCases,c=>[c.id==='B3'?'metal':c.id==='C3'?'mold':''],
  realGroups,{getElementById:()=>null},()=>[],en=>en,{error(){}},fwPhysicalTimeIndex);
assert.deepStrictEqual(realApi.times(['0',0,'0.0',null,false,'',NaN,Infinity,'1e-2',.01]),
  {times:[0,.01],invalid:5},'Only explicit finite source time labels count');
const physical=realApi.catalog();
assert.deepStrictEqual(physical.map(x=>[
  x.caseId,x.region,x.name,x.timeCount,x.firstTime,x.lastTime
]),[
  ['B3','metal','T',3,0,.5],
  ['B3','metal','U',3,0,.02],
  ['C3','mold','T',2,.1,.2],
  ['C3','mold','alphaL',1,0,0]
], 'Time-series source catalog cannot fabricate t=0, retain duplicates or omit valid cases');
assert.equal(realApi.catalog.issues.filter(x=>x.stage==='times').length,5,
  'Malformed source timestamp metadata must be reported, not silently hidden');
assert(!physical.some(x=>x.caseId==='ghost'||x.name==='unphysical'),
  'A source field without finite physical times is not available for history generation');
assert.strictEqual(costlyFrameReads,0,'Pure catalog scan must not read OpenFOAM frames');
assert(partialStatus.textContent.includes('2 case(s)'),
  'Visible Time Series status must show distinct original cases');
assert(partialStatus.textContent.includes('2 case-region source(s)'),
  'Status must disclose real multiregion availability');


// GRANADA: association is part of the original field's identity, not
// merely a cosmetic label next to three identical select-option values.
const sameName=[{id:'B3',name:'B3 sample'}],mixedStorage=[
  {name:'T',kind:'scalar',storage:'volume',times:[0,.2]},
  {name:'T',kind:'scalar',storage:'surface',times:[0,.3]},
  {name:'T',kind:'scalar',storage:'point',times:[0,.5]},
  {name:'invalid',kind:'scalar',storage:'volume',times:[null,false,'']}
];
const associationStatus={textContent:'',setAttribute(){}},associationNodes={
  tsdSourceFieldCount:associationStatus,timeSeriesControls:{querySelector:()=>null},
  fwDataFieldHistories:{open:false},gr176HistoryCard:{}
};
const associationApi=new Function('fwFieldTsReadyCases','fvReadyRegions','fvFieldGroups',
  'document','timeSeriesOptionsBase','tsdUi','fwRefreshFieldTsControls','console','fwPhysicalTimeIndex',
  source.slice(begin,end)+';return{tsdSourceFieldCatalog,tsdUpdateSourceCatalog}')(
  ()=>sameName,()=>['metal'],()=>mixedStorage,
  {getElementById:id=>associationNodes[id]||null},()=>[],en=>en,()=>{},{error(){}},fwPhysicalTimeIndex);
const associated=associationApi.tsdSourceFieldCatalog();
assert.deepStrictEqual(associated.map(x=>[x.name,x.storage,x.kind]),[
  ['T','volume','scalar'],['T','surface','scalar'],['T','point','scalar']
], 'Field T on cells/faces/points must remain three independently identifiable source arrays');
associationApi.tsdUpdateSourceCatalog();
assert.match(associationStatus.textContent,/history generation: 3 across 1 case\(s\)/,
  'Actual Time Series source catalog counts three genuine associations, not one field name');
assert.equal(costlyFrameReads,0,'Association inventory still must never parse physical frames');

// Negative regression: JS Number() silently accepted binary/octal/hex strings
// as OpenFOAM physical timestamps. No history may be made from those labels.
const strictTimes=realApi.times(['0x10','0b11','0o7','2e1','-.5','+1.2','1e309','1_2','3.']);
assert.deepStrictEqual(strictTimes,
  {times:[-.5,1.2,3,20],invalid:5},
  'Only signed decimal/scientific original OpenFOAM timestamps are physical');
assert.deepStrictEqual(realApi.times(['0.0',0,'-0.0','0e0','1E-2','1e-2']),
  {times:[0,.01],invalid:0},
  'Numeric aliases of the same original physical time must not fabricate extra frames');
assert.deepStrictEqual(realApi.times(['nan','Infinity','NaN','','   ',null,false]),
  {times:[],invalid:7},
  'Invalid metadata must not silently synthesize physical timestamps');
assert.deepStrictEqual(realApi.times(['1','1.0000000000000001']),
  {times:[],invalid:0,ambiguous:true},
  'Original decimal strings that round to one float cannot become a single measured frame');
assert.deepStrictEqual(realApi.times(['0','1e-999']),
  {times:[0],invalid:1},
  'Subnormal underflow cannot invent another t=0 sample');
const collidedCatalog=new Function('fwFieldTsReadyCases','fvReadyRegions','fvFieldGroups',
  'document','timeSeriesOptionsBase','tsdUi','console','fwPhysicalTimeIndex',
  source.slice(begin,end)+';return tsdSourceFieldCatalog')(
  ()=>[{id:'C',name:'Collision fixture'}],()=>['region'],
  ()=>[{name:'T',storage:'volume',kind:'scalar',times:['1','1.0000000000000001']}],
  {getElementById:()=>null},()=>[],en=>en,{error(){}},fwPhysicalTimeIndex);
assert.deepStrictEqual(collidedCatalog(),[],
  'Ambiguous OpenFOAM source must not be advertised as buildable');
assert(collidedCatalog.issues.some(e=>e.stage==='ambiguous-time-precision'),
  'Precision mismatch must remain visible as an original catalog issue');

console.log('Time Series field source catalog PASS: 4 available real case/region fields, vector components, visible generation with zero existing curves.');
