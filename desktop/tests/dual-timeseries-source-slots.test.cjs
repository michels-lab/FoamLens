'use strict';
// Original source-owned integration regression: Data Time Series two independent
// physical cases/regions/probes must survive the global context filter.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..','src','FoamLensDesktop','frontend');
const source=fs.readFileSync(path.join(root,'v14-dual-timeseries.js'),'utf8');
const index=fs.readFileSync(path.join(root,'index.html'),'utf8');
new Function(source);
const markA='/* FOAMLENS_DUAL_TIMESERIES_CORE_START */';
const markB='/* FOAMLENS_DUAL_TIMESERIES_CORE_END */';
const core=source.slice(source.indexOf(markA),source.indexOf(markB)+markB.length);
const first=source.indexOf('function tsdAllTimeSeries(){');
const last=source.indexOf('// Existing curves and available 3D OpenFOAM fields',first);
const contextFirst=index.indexOf('function seriesMatchesGlobalContext(s){');
const contextLast=index.indexOf('function refreshGlobalContext(){',contextFirst);
assert(first>0&&last>first&&contextFirst>0&&contextLast>contextFirst);
const helper=source.slice(first,last),context=index.slice(contextFirst,contextLast);
const dimsT='[0 0 0 1 0 0 0]',dimsA='[0 0 0 0 0 0 0]';
const input=[
 {id:1,caseId:1,caseName:'B14',region:'metal',probe:1,visible:true,
  field:{canonical:'T',quantity:'temperature',unit:'K',dimensions:dimsT}},
 {id:2,caseId:2,caseName:'C14',region:'mold',probe:2,visible:true,
  field:{canonical:'alpha1',quantity:'liquid_fraction',unit:'-',dimensions:dimsA}},
 {id:3,caseId:2,caseName:'C14',region:'metal',probe:3,visible:true,
  field:{canonical:'T',quantity:'temperature',unit:'K',dimensions:dimsT}},
 {id:4,caseId:3,caseName:'D14',region:'metal',probe:3,visible:true,
  field:{canonical:'U',quantity:'velocity',unit:'m/s',dimensions:'[0 1 -1 0 0 0 0]'}}
];
function fixture({mode='data',view='timeseries',source1='',source2='',primary='T',secondary='alpha1',showAll=false}={}){
 const nodes={
  timeSeriesVariable:{value:primary,dataset:showAll?{showAll:'1'}:{}},
  timeSeriesVariable2:{value:secondary},
  tsdSource1:{value:source1,disabled:false,dataset:{},setAttribute(){}},
  tsdSource2:{value:source2,disabled:false,dataset:{},setAttribute(){}},
  timeSeriesFamily:{value:'case:1'},timeSeriesProbe:{value:'1'},
  timeSeriesFilterHint:{insertAdjacentElement(where,node){nodes[node.id]=node}}
 };
 const document={getElementById:k=>nodes[k]||null,
  createElement:()=>({setAttribute(){},hidden:true,textContent:''})};
 const factory=new Function('document','series','activeAppMode','currentDataView','activeContextCaseId',
  'activeContextRegion','dataCompareState','datasetTypeOf','timeSeriesOptionsBase',
  'tsdUi','tsdEsc','caseById','dataCompareCaseAllowed','seriesRegion','window',
  core+helper+context+
  ';return {tsdScopeKey,tsdScopeMatches,tsdSlotsMatch,tsdSourceChoices,tsdUpdateSourceSlots,'+
  'tsdSourceRegion,tsdSourceEvidence,tsdScopedSlotsActive,tsdMatchesFilters,tsdExplicitSourceAllows,seriesMatchesGlobalContext,'+
  'tsdAllTimeSeries,tsdPlotAxisPreflight,tsdUpdateAxisSafety};');
 const api=factory(document,input,mode,view,1,'metal',{active:false},
  ()=> 'timeseries',()=>input.filter(x=>x.caseId===1),
  en=>en,v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),
  id=>({id,name:{1:'B14',2:'C14',3:'D14'}[id]}),
  ()=>true,s=>s.region,{});
 return {api,nodes,document}
}
const lookup=fixture().api;
const A=lookup.tsdScopeKey('1','metal','1');
const B=lookup.tsdScopeKey('2','mold','2');
const BB=lookup.tsdScopeKey('2','metal','3');
assert.equal(lookup.tsdScopeMatches(input[0],A),true);
assert.equal(lookup.tsdScopeMatches(input[1],A),false);
const measuredRegion={...input[1],region:undefined,regionName:'mold'};
const fieldRegion={...input[1],region:undefined,regionName:undefined,
  field:{...input[1].field,region:'mold'}};
assert.equal(lookup.tsdScopeMatches(measuredRegion,B),true,
  'Original regionName identity lost before plotting a measured curve');
assert.equal(lookup.tsdScopeMatches(fieldRegion,B),true,
  'Field header region identity lost before plotting a measured curve');
assert(lookup.tsdSourceChoices([measuredRegion],'alpha1').some(([key])=>key===B));
assert(lookup.tsdSourceEvidence([measuredRegion],'alpha1').origins.some(x=>x.includes('mold')),
  'Source provenance omitted the actual original regionName');
for(const invalid of ['not-json','["A","metal"]','["A","metal",17]',
  '["A","metal","1","extra"]','["","metal","1"]'])
 assert.equal(lookup.tsdScopeMatches(input[0],invalid),false,'Invalid physical source accepted');
assert.equal(lookup.tsdScopeKey('A|B','metal/"x"','1'),JSON.stringify(['A|B','metal/"x"','1']));
assert.equal(lookup.tsdSlotsMatch(input[0],'T','alpha1',A,B),true);
assert.equal(lookup.tsdSlotsMatch(input[1],'T','alpha1',A,B),true);
assert.equal(lookup.tsdSlotsMatch(input[2],'T','alpha1',A,B),false);
assert.equal(lookup.tsdSlotsMatch(input[3],'T','alpha1',A,B),false);
// Old global context A suppresses actual source case B; explicit scopes must
// override it at the owning selector used by drawing/export, not merely labels.
const before=fixture().api;
assert.equal(before.seriesMatchesGlobalContext(input[0]),true);
assert.equal(before.seriesMatchesGlobalContext(input[1]),false);
const selected=fixture({source1:A,source2:B});
assert.equal(selected.api.tsdAllTimeSeries().length,4,'Source catalog must not inherit global Case A');
assert.equal(selected.api.tsdExplicitSourceAllows(input[1]),true);
assert.equal(selected.api.seriesMatchesGlobalContext(input[1]),true,'Explicit Case B never reached actual plot');
assert.equal(selected.api.seriesMatchesGlobalContext(input[2]),false,'Case B unrelated region leaked');
assert.equal(selected.api.tsdMatchesFilters(input[0]),true);
assert.equal(selected.api.tsdMatchesFilters(input[1]),true);
assert.equal(selected.api.tsdMatchesFilters(input[2]),false);
assert.equal(selected.api.tsdMatchesFilters(input[3]),false);
const scopedRows=selected.api.tsdAllTimeSeries().filter(selected.api.tsdMatchesFilters);
assert.deepEqual(scopedRows.map(x=>x.id),[1,2],
  'The scientific evidence/catalog source must see the same A/B history pair as the drawing path');
const contextRows=input.filter(x=>x.caseId===1);
assert.deepEqual(contextRows.filter(selected.api.tsdMatchesFilters).map(x=>x.id),[1],
  'The original global-only catalog reproduces the missing B provenance defect');
for(const token of [
  "const rows=(typeof tsdScopedSlotsActive==='function'&&tsdScopedSlotsActive()",
  "const matching=(scoped?tsdAllTimeSeries():timeSeriesOptionsBase()).filter(tsdMatchesFilters)",
  "const catalog=tsdSourceFieldCatalog(),datasets=typeof tsdAllTimeSeries==='function'"
])assert(source.includes(token),'Evidence, badges and measured-source catalog must use the real selected plot sources: '+token);

const unrelatedDerived={...input[0],id:999,derivedKind:'difference'};
assert.equal(selected.api.tsdMatchesFilters(unrelatedDerived),false,
  'An artificial difference must not be presented as an original OpenFOAM time-series source');
assert.equal(selected.api.seriesMatchesGlobalContext(unrelatedDerived),false,
  'Derived difference curve leaked into the original-source drawing path');
// Physical name collisions: T from A and T from B may each be assigned,
// with distinct probes, even though both have the same canonical name.
const same=fixture({primary:'T',secondary:'T',source1:A,source2:BB});
assert.equal(same.api.tsdMatchesFilters(input[0]),true);
assert.equal(same.api.tsdMatchesFilters(input[2]),true);
assert.equal(same.api.tsdMatchesFilters(input[1]),false);
assert.equal(same.api.seriesMatchesGlobalContext(input[2]),true);
// Legacy global selectors and Field ownership remain untouched without slots.
assert.equal(fixture({showAll:true,source1:A,source2:B}).api.seriesMatchesGlobalContext(input[1]),false);
assert.equal(fixture({view:'profile',source1:A,source2:B}).api.seriesMatchesGlobalContext(input[1]),false);
assert.equal(fixture({mode:'field',source1:A,source2:B}).api.seriesMatchesGlobalContext(input[1]),false);
const choices=lookup.tsdSourceChoices(input,'T');
assert(choices.some(([key])=>key===A));
assert(choices.some(([key])=>key===BB));
assert(choices.some(([key])=>key===lookup.tsdScopeKey('2','metal','')));
assert.equal(choices.some(([key])=>key===B),false,'Alpha field falsely advertised as T source');
const controls=fixture({primary:'T',secondary:'alpha1',source1:A,source2:B});
const rewrites={first:0,second:0};
for(const [id,key] of [['tsdSource1','first'],['tsdSource2','second']]){
 const select=controls.nodes[id];let html='';
 Object.defineProperty(select,'innerHTML',{get(){return html},set(value){html=value;rewrites[key]++}})
}
controls.api.tsdUpdateSourceSlots(input,'T','alpha1',false);
const oldWrites={...rewrites};
controls.api.tsdUpdateSourceSlots(input,'T','alpha1',false);
assert.deepEqual(rewrites,oldWrites,'Unchanged large source catalog recreated focused <select> DOM nodes');
assert.equal(controls.nodes.tsdSource1.value,A);
assert.equal(controls.nodes.tsdSource2.value,B);
assert.equal(controls.nodes.tsdSource1.disabled,false);
assert.equal(controls.nodes.tsdSource2.disabled,false);
controls.api.tsdUpdateSourceSlots(input,'T','',false);
assert.equal(controls.nodes.tsdSource2.value,'');
assert.equal(controls.nodes.tsdSource2.disabled,true);
controls.api.tsdUpdateSourceSlots(input,'T','alpha1',true);
assert.equal(controls.nodes.tsdSource1.disabled,true);
// More than two real physical axes must remain blocked, with an explicit
// human-readable status instead of a blank unqualified figure.
const three=controls.api.tsdPlotAxisPreflight(input.filter(x=>[1,2,4].includes(x.id)));
assert.equal(three.ok,false);assert.equal(three.reason,'more-than-two-physical-axes');
controls.api.tsdUpdateAxisSafety(input.filter(x=>[1,2,4].includes(x.id)));
assert.equal(controls.nodes.tsdAxisSafetyNotice.hidden,false);
assert.match(controls.nodes.tsdAxisSafetyNotice.textContent,/more than two distinct physical Y scales/);
controls.api.tsdUpdateAxisSafety([input[0],input[2]]);
assert.equal(controls.nodes.tsdAxisSafetyNotice.hidden,true);
assert(source.includes("choices=vars;"),'Same physical field was still banned in optional second slot');
assert(source.includes("for(const id of ['tsdSource1','tsdSource2'])"),'Original source controls must participate in reset and change');
assert(source.includes("tsdUpdateAxisSafety(plotRecords)"),'Chart-preflight warning must be linked to the current visible source set');
// The production HTML has Variable 2 in a separate row. Its actual DOM node
// (and original handlers) must move next to Variable 1, not be cloned.
{
 const start=source.indexOf('function tsdEnsureUi(){'),end=source.indexOf('function tsdUpdateLabels(){',start);
 assert(start>=0&&end>start);
 const row={classList:{add(){},remove(){}}},oldRow={};
 const sourceField={parentElement:row},secondField={parentElement:oldRow};
 const primaryNode={closest:()=>sourceField},secondNode={closest:()=>secondField};
 let moved=0,labels=0;
 sourceField.insertAdjacentElement=(position,element)=>{
   assert.equal(position,'afterend');assert.equal(element,secondField);
   secondField.parentElement=row;moved++
 };
 const nodes={timeSeriesVariable:primaryNode,timeSeriesVariable2:secondNode,tsdSlotScopeGrid:{}};
 const ensure=new Function('document','tsdUpdateLabels',source.slice(start,end)+';return tsdEnsureUi')(
   {getElementById:id=>nodes[id]||null},()=>labels++);
 assert.equal(ensure(),true);assert.equal(moved,1);assert.equal(labels,1);
 assert.equal(secondField.parentElement,row,'Existing optional field not moved into primary responsive row');
 assert.equal(ensure(),true);assert.equal(moved,1,'Remount moved or duplicated original Variable 2 node');
}
console.log('Time Series original source slot regression PASS: case/region/probe A/B, same-field different sources, global context ownership, physical axes and accessible warnings.');
