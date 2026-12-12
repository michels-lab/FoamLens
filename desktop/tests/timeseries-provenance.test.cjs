'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','frontend','v14-dual-timeseries.js'),'utf8');
new Function(src);
const start=src.indexOf('/* FOAMLENS_DUAL_TIMESERIES_CORE_START */');
const end=src.indexOf('/* FOAMLENS_DUAL_TIMESERIES_CORE_END */',start);
assert(start>=0&&end>start,'Real Time Series core missing');
const core=src.slice(start,end+'/* FOAMLENS_DUAL_TIMESERIES_CORE_END */'.length);
const api=new Function(core+';return {tsdUnverifiedColumn,tsdEvidenceFieldLabel,tsdSourceEvidence,tsdAxisPlan,tsdPlotAxisPreflight}')();
let count=0;
const check=(name,fn)=>{fn();count++;console.log('  ✓ '+name)};
check('External case/field names are escaped in native HTML option values and text',()=>{
  const start=src.indexOf('function tsdEsc(v){'),end=src.indexOf('function tsdInjectCss(){',start);
  assert(start>0&&end>start,'Source-owned HTML escape and unit metadata helpers must exist');
  const helpers=new Function(src.slice(start,end)+';return {tsdEsc,tsdUnitHint};')();
  assert.equal(helpers.tsdEsc('T\"><img src=x onerror=alert(1)>'),
    'T&quot;&gt;&lt;img src=x onerror=alert(1)&gt;');
  assert.equal(helpers.tsdEsc('metal&\'mold'),'metal&amp;&#39;mold');
  assert.equal(helpers.tsdUnitHint({unit:'m/s'}),' [m/s]');
  assert.equal(helpers.tsdUnitHint({unit:'°C'}),' [°C]');
  for(const unit of [undefined,null,'',' ','-','?','UNKNOWN','unknown']){
    assert.equal(helpers.tsdUnitHint({unit}),'',
      'Unknown units must never become a scientific claim or [undefined] label');
  }
  const selector=src.slice(src.indexOf('function tsdPopulateSecondary('),
    src.indexOf('// Existing curves and available 3D OpenFOAM fields'));
  const refresh=src.slice(src.indexOf('function tsdRefreshTimeSeriesControls(){'),
    src.indexOf('function tsdPatchAssignments(){'));
  assert(selector.includes('${tsdUnitHint(f)}'),
    'Second variable selector must use truthful unit suffixes');
  assert(refresh.includes('${tsdUnitHint(f)}'),
    'First variable selector must use truthful unit suffixes');
  assert(refresh.includes('case:${tsdEsc(String(c.id))}'),
    'Dynamic case identifiers must be escaped before HTML option-value interpolation');
});

check('Raw numeric-only imported variable is explicitly unverified',()=>{
  assert.equal(api.tsdUnverifiedColumn({canonical:'0',display:'0',original:'0',quantity:'unknown'}),'0');
  assert.equal(api.tsdEvidenceFieldLabel({canonical:'0',display:'0'},'en'),'Column 0 (unidentified)');
  assert.equal(api.tsdEvidenceFieldLabel({canonical:'0',display:'0'},'es'),'Columna 0 (sin identificar)');
  assert.equal(api.tsdEvidenceFieldLabel({canonical:'2.5'},'en'),'Column 2.5 (unidentified)');
});
check('Verified scientific or explicit source labels are never overwritten',()=>{
  for(const f of [
    {canonical:'T',display:'Temperature',quantity:'temperature'},
    {canonical:'0',display:'Temperature',quantity:'temperature'},
    {canonical:'0',original:'T'},
    {canonical:'0',quantity:'temperature'},
    {canonical:'field_0',display:'field_0'}
  ])assert.equal(api.tsdUnverifiedColumn(f),null);
  assert.equal(api.tsdEvidenceFieldLabel({canonical:'T'},'es'),null);
});
const s=(c,source,unit,dimensions,quantity,extra={})=>({
  field:{canonical:c,display:c,unit,dimensions,quantity},sourcePath:source,
  fileName:source.split('/').pop(),...extra
});
check('Equivalent OpenFOAM numeric dimensions share one Y axis without rewriting originals',()=>{
 const one={canonical:'T',quantity:'temperature',unit:'K',dimensions:'[0 0 0 1 0 0 0]'};
 const equivalent={...one,unit:' K ',dimensions:'[0.0 +0 0e0 1.0 -0 0 0]'};
 const plan=api.tsdAxisPlan(one,equivalent);
 assert.deepEqual(plan,{primary:'left',secondary:'left',separate:false},
   'Raw dimension-string formatting alone cannot force a false second scale');
 const plotted=api.tsdPlotAxisPreflight([
   {id:'source-a',caseId:'B3',region:'metal',field:one},
   {id:'source-b',caseId:'C3',region:'mold',field:equivalent}
 ]);
 assert.equal(plotted.ok,true);
 assert.equal(plotted.groups,1,'The chart and UI must agree about the physical axis');
 const evidence=api.tsdSourceEvidence([
   s('T','B3/metal/T','K',one.dimensions,'temperature'),
   s('T','C3/mold/T',' K ',equivalent.dimensions,'temperature')
 ],'T');
 assert.deepEqual(evidence.dimensions,[one.dimensions,equivalent.dimensions],
   'Raw source evidence must remain intact and separate');
 assert.equal(evidence.inconsistentDimensions,false);
 assert.equal(evidence.incompleteDimensions,false);
 assert.equal(evidence.incompleteUnits,false);
});
check('Actual physical dimensions, units and unknown support still cannot share axes',()=>{
 const t={canonical:'T',quantity:'temperature',unit:'K',dimensions:'[0 0 0 1 0 0 0]'};
 for(const other of [
   {...t,dimensions:'[0 0 0 0 0 0 0]'},
   {...t,unit:'°C'},
   {...t,dimensions:'[0 0 0 1 0 0]'},
   {...t,dimensions:'[0 0 0 1e309 0 0 0]'},
   {...t,dimensions:'[0 0 0 1 0 0 0]',quantity:'velocity'}
 ]){
   assert.equal(api.tsdAxisPlan(t,other).separate,true,
     'A changed physical dimension/unit/quantity or unknown must stay separated');
 }
 const incompatible=api.tsdSourceEvidence([
   s('T','B3/T','K',t.dimensions,'temperature'),
   s('T','C3/T','K','[0 0 0 0 0 0 0]','temperature')
 ],'T');
 assert.equal(incompatible.inconsistentDimensions,true);
 const unknown=api.tsdSourceEvidence([
   s('T','B3/T','K',t.dimensions,'temperature'),
   s('T','C3/T','K','[0 0 0 1 0 0]','temperature')
 ],'T');
 assert.equal(unknown.incompleteDimensions,true);
 assert.equal(unknown.inconsistentDimensions,true);
});
check('Dimensionless phase fraction preserves original dash unit without a false warning',()=>{
 const e=api.tsdSourceEvidence([s('alphaL','B3/metal/alpha','-','[0 0 0 0 0 0 0]','liquid_fraction',
   {caseId:'B3',caseName:'QuickCup B3',region:'metal'})],'alphaL');
 assert.deepEqual(e.units,['-']);assert.equal(e.incompleteUnits,false);
 assert.equal(e.incompleteDimensions,false);
 assert.deepEqual(e.origins,['QuickCup B3 [B3] · metal']);
});
check('Missing, invalid or physically incompatible dash remains unverified',()=>{
 for(const dimensions of ['', '[0 0 0 0 0 0]','[0 bogus 0 0 0 0 0]','[0 0 0 1 0 0 0]']){
   const e=api.tsdSourceEvidence([s('alphaL','C3/alpha','-',dimensions,'liquid_fraction',{caseId:'C3',region:'mold'})],'alphaL');
   assert.deepEqual(e.units,[]);assert.equal(e.incompleteUnits,true);
   assert.equal(e.incompleteDimensions,dimensions!=='[0 0 0 1 0 0 0]');
 }
 const e=api.tsdSourceEvidence([s('T','B3/T','K','','temperature',{caseId:0,region:'metal'})],'T');
 assert.equal(e.incompleteDimensions,true);
 assert.deepEqual(e.origins,['0 · metal']);
});
check('Original multi-case metal and mold sources stay independent without inferred units',()=>{
 const rows=[
  s('T','B3/T','K','[0 0 0 1 0 0 0]','temperature',{caseId:'B3',caseName:'B3 cast',region:'metal'}),
  s('T','C3/T','K','[0 0 0 1 0 0 0]','temperature',{caseId:'C3',caseName:'C3 mold',region:'mold'}),
  s('T','missing/T','?','','temperature',{caseId:'missing'})
 ];
 const e=api.tsdSourceEvidence(rows,'T');
 assert.deepEqual(e.origins,['B3 cast [B3] · metal','C3 mold [C3] · mold','missing']);
 assert.equal(e.incompleteUnits,true);assert.equal(e.incompleteDimensions,true);
 assert.deepEqual(e.units,['K']);
});
check('Known equal units/quantities/dimensions remain compatible',()=>{
  const e=api.tsdSourceEvidence([
    s('T','A/postProcessing/probes/0/T','K','[0 0 0 1 0 0 0]','temperature',{postProcessing:{fieldName:'T'}}),
    s('T','B/postProcessing/probes/0/T','K','[0 0 0 1 0 0 0]','temperature',{postProcessing:{fieldName:'T'}})
  ],'T');
  assert.equal(e.curves,2);assert.deepEqual(e.units,['K']);
  assert.deepEqual(e.sourceFields,['T']);assert.equal(e.sources.length,2);
  assert.equal(e.inconsistentUnits,false);assert.equal(e.inconsistentDimensions,false);
  assert.equal(e.unknownColumns,false);assert.equal(e.missingSource,false);
});
check('Different verified units and dimensions are warned about, not converted',()=>{
  const e=api.tsdSourceEvidence([
    s('T','first','K','[0 0 0 1 0 0 0]','temperature'),
    s('T','second','°C','[1 0 -2 0 0 0 0]','pressure')
  ],'T');
  assert.equal(e.inconsistentUnits,true);assert.equal(e.inconsistentDimensions,true);
  assert.equal(e.inconsistentQuantities,true);assert.deepEqual(e.units,['K','°C']);
});
check('Unknown unit and missing path are surfaced without inventing properties',()=>{
  const e=api.tsdSourceEvidence([{
    field:{canonical:'0',display:'0',unit:'-',quantity:'unknown'},fileName:''
  }],'0');
  assert.equal(e.unknownColumns,true);assert.equal(e.incompleteUnits,true);
  assert.equal(e.missingSource,true);assert.deepEqual(e.sources,[]);
  assert.deepEqual(e.quantities,[]);
});
check('Empty and unrelated series do not leak between scientific fields',()=>{
  const a=api.tsdSourceEvidence([s('T','test/T','K','','temperature'),
    s('U','test/U','m/s','','velocity')],'T');
  assert.equal(a.curves,1);assert.deepEqual(a.sources,['test/T']);
  assert.equal(api.tsdSourceEvidence([],'T').curves,0);
});
check('Source paths and hostile literal strings are retained as text, not parsed as HTML',()=>{
  const source='<img src=x onerror=alert(1)>/T';
  const a=api.tsdSourceEvidence([s('T',source,'K','','temperature')],'T');
  assert.deepEqual(a.sources,[source]);
  const ui=src.slice(src.indexOf('function tsdUpdateScientificEvidence(){'),src.indexOf('function tsdRefreshTimeSeriesControls(){'));
  assert(ui.includes('node.textContent=label'));
  assert(ui.includes('warning.textContent=notices.join'));
  assert(!ui.includes('innerHTML'));
});
check('Real UI keeps source evidence updated and scoped to Time Series',()=>{
  for(const token of [
    'tsdPatchScientificLabels();tsdInjectCss()',
    'tsdUpdateSourceCatalog();tsdUpdateScientificEvidence()',
    "primary.dataset.showAll==='1'",
    "panel.id='tsdScientificEvidence'",
    "document.createElement('section')",
    "panel.setAttribute('aria-labelledby',title.id)",
    "pages.set(e.canonical,index)",
    "jumpButton.onclick",
    "localizedFieldName.__tsdEvidencePatched=true"
  ])assert(src.includes(token),'Missing production integration: '+token);
});
check('Provenance labels override chart titles only in Time Series',()=>{
  const begin=src.indexOf('function tsdPatchScientificLabels(){'),
    stop=src.indexOf('function tsdUpdateScientificEvidence(){',begin);
  assert(begin>0&&stop>begin);
  const snippet=[
    "let currentDataView='timeseries';",
    "let localizedFieldName=(field)=>field.display;",
    "const tsdUi=(en,es)=>'en';",
    src.slice(begin,stop),
    "tsdPatchScientificLabels();const once=localizedFieldName;",
    "tsdPatchScientificLabels();",
    "if(localizedFieldName!==once)throw Error('double-patched');",
    "const timeseries=localizedFieldName({canonical:'0',display:'0'});",
    "const physical=localizedFieldName({canonical:'T',display:'Temperature'});",
    "currentDataView='profile';",
    "const profile=localizedFieldName({canonical:'0',display:'0'});",
    "return{timeseries,physical,profile};"
  ].join('\n');
  const fn=new Function(core+snippet);
  assert.deepEqual(fn(),{
    timeseries:'Column 0 (unidentified)',physical:'Temperature',profile:'0'
  });
});

check('Actual provenance DOM refresh follows case and field filters and removes stale panels',()=>{
  const start=src.indexOf('function tsdUpdateScientificEvidence(){'),
    end=src.indexOf('function tsdRefreshTimeSeriesControls(){',start);
  assert(start>0&&end>start);
  const nodes={};
  class El{
    constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.value='';this.open=false}
    appendChild(child){this.children.push(child);return child}
    replaceChildren(){this.children=[]}
    setAttribute(key,value){this[key]=value}
    insertAdjacentElement(place,child){nodes[child.id]=child}
    remove(){delete nodes[this.id]}
  }
  nodes.timeSeriesFilterHint=new El('div');
  nodes.timeSeriesVariable=new El('select');
  nodes.timeSeriesVariable2=new El('select');
  nodes.timeSeriesVariable.value='T';
  const document={
    getElementById:id=>nodes[id]||null,
    createElement:tag=>new El(tag)
  };
  let selectedCase=null;
  let rows=[
    {...s('T','metal/probes/T','K','[0 0 0 1 0 0 0]','temperature'),caseId:1},
    {...s('T','mold/probes/T','°C','[0 0 0 1 0 0 0]','temperature'),caseId:2},
    {...s('0','<img src=x onerror=alert(1)>','-','','unknown'),caseId:1}
  ];
  const run=new Function('document','timeSeriesOptionsBase','tsdMatchesFilters',
    'tsdUi','tsdSourceEvidence',
    src.slice(start,end)+';return tsdUpdateScientificEvidence')(
    document,()=>rows,
    row=>(row.field.canonical===nodes.timeSeriesVariable.value||
      row.field.canonical===nodes.timeSeriesVariable2.value)&&
      (!selectedCase||row.caseId===selectedCase),
    (en)=>en,api.tsdSourceEvidence);
  run();
  let panel=nodes.tsdScientificEvidence;
  assert(panel&&panel.tag==='section','Scientific source evidence must be a permanently visible region, not collapsed details');
  assert.equal(panel['aria-labelledby'],'tsdScientificEvidenceTitle');
  assert(panel.children[1].children.some(child=>child.className==='tsdEvidenceQuick'),
    'Real case/region/units must be immediately readable');
  assert(panel.children[1].children.some(child=>String(child.textContent||'').includes('Original case/region sources:')),
    'Scientific provenance panel must disclose original case/region identities');
  assert(panel.children[1].children.some(child=>child.tag==='p'),
    'Mixed known units must produce a warning');
  selectedCase=1;run();
  panel=nodes.tsdScientificEvidence;
  assert(panel,'Selected case must preserve evidence');
  assert.equal(panel.children[1].children.some(child=>child.tag==='p'),false,
    'A filtered-out second case must not cause a false units warning');
  nodes.timeSeriesVariable.value='0';run();
  panel=nodes.tsdScientificEvidence;
  assert(panel.children[1].children.some(child=>child.tag==='p'),
    'An unverified numeric field must warn the user');
  const sourceText=panel.children[1].children.map(child=>child.textContent||'').join('\n');
  assert(sourceText.includes('missing or malformed physical dimensions'),
    'Missing physical dimensions must be disclosed as a scientific warning');
  assert(sourceText.includes('<img src=x onerror=alert(1)>'),
    'Literal untrusted source metadata must remain text');
  nodes.timeSeriesVariable.dataset.showAll='1';run();
  assert.equal(nodes.tsdScientificEvidence,undefined,
    'Source details must disappear when all-variable mode is selected');
  delete nodes.timeSeriesVariable.dataset.showAll;rows=[];run();
  assert.equal(nodes.tsdScientificEvidence,undefined,
    'Empty data must not leave stale source warnings');
  // G59 root regression: the old UI inserted every one of 3008 source
  // histories into the DOM. Keep all scientific data, bound only DOM rows.
  rows=Array.from({length:3008},(_,i)=>s('T','B3/metal/history-'+i+'.dat','K',
    '[0 0 0 1 0 0 0]','temperature',{
      caseId:'B3',caseName:'QuickCup B3',region:'metal',
      fieldHistoryEvidence:{schema:'foamlens/field-history-evidence/1',
        caseId:'B3',caseName:'QuickCup B3',region:'metal',field:'T',
        component:'value',sourceKind:'global',originalTimeCount:5,
        finiteSampleCount:4,omittedTimeCount:1,
        temporalInterpolation:false,verifiedDimensions:true,
        aggregation:'arithmetic-unweighted'}
    }));
  nodes.timeSeriesVariable.value='T';selectedCase=null;
  run();panel=nodes.tsdScientificEvidence;
  let group=panel.children[1];
  const records=()=>group.children.filter(c=>String(c.textContent||'').startsWith('Source history:'));
  assert.equal(records().length,8,'Initial DOM must render only eight original source receipt rows');
  assert(group.children.length<40,'3008 original curves must never generate 3008 DOM nodes');
  assert.equal(rows.length,3008,'Original scientific series are not paged or lost');
  assert(group.children.some(c=>String(c.textContent||'').includes('12032/15040')),
    'Summary must show actual finite/original counts without hiding incomplete frames');
  assert(group.children.some(c=>String(c.textContent||'').includes('QuickCup B3 [B3]')),
    'Case, region, units and actual coverage must remain visible');
  let nav=group.children.find(c=>c.tag==='nav');
  assert(nav,'Original source records need actual previous/next/jump navigation');
  let next=nav.children.find(c=>c.className==='btn soft tsdEvidenceNext');
  assert(next&&typeof next.onclick==='function','Next page must be a real keyboard-accessible button');
  next.onclick();panel=nodes.tsdScientificEvidence;group=panel.children[1];
  assert.equal(records().length,8,'Every page MUST remain bounded to 8 source receipts');
  assert(group.children.length<40,'Page navigation must not grow a 3008-row DOM');
  assert(group.children.some(c=>String(c.textContent||'').includes('history-8.dat')),
    'Next page must expose the next ORIGINAL source file');
  nav=group.children.find(c=>c.tag==='nav');
  const previous=nav.children.find(c=>c.className==='btn soft tsdEvidencePrevious');
  previous.onclick();panel=nodes.tsdScientificEvidence;group=panel.children[1];
  assert.equal(records().length,8);
  assert(group.children.some(c=>String(c.textContent||'').includes('history-0.dat')),
    'Previous returns to the exact first original source file');
  nav=group.children.find(c=>c.tag==='nav');
  const label=nav.children.find(c=>c.tag==='label'),input=label.children.find(c=>c.tag==='input');
  const jump=nav.children.find(c=>c.className==='btn soft tsdEvidenceJump');
  input.value='376';jump.onclick();
  panel=nodes.tsdScientificEvidence;group=panel.children[1];
  assert.equal(records().length,8,'Jump to last of 376 pages must still render only eight receipts');
  assert(group.children.length<40,'Jump must not render the 3008-source history DOM');
  assert(group.children.some(c=>String(c.textContent||'').includes('history-3000.dat')),
    'Final-page jump must preserve exact last indexed original source files');
  nav=group.children.find(c=>c.tag==='nav');
  const invalid=nav.children.find(c=>c.tag==='label').children.find(c=>c.tag==='input');
  invalid.value='377';nav.children.find(c=>c.className==='btn soft tsdEvidenceJump').onclick();
  assert.equal(nodes.tsdScientificEvidence.children[1],group,
    'Out-of-range page input must never mutate original source UI');
  assert.equal(rows.length,3008,'Navigation is DOM-only; original samples unchanged');
  rows.push(s('U','C3/mold/U.dat','m/s','[0 1 -1 0 0 0 0]','velocity',{
    caseId:'C3',caseName:'QuickCup C3',region:'mold'
  }));
  nodes.timeSeriesVariable2.value='U';run();panel=nodes.tsdScientificEvidence;
  assert.equal(panel.children.filter(x=>x.className==='tsdEvidenceGroup').length,2,
    'Two independent original physical variables must get separate source cards');
  assert(panel.children[2].children.some(x=>String(x.textContent||'').includes('QuickCup C3')),
    'Second card must retain its original mold/case provenance');
  assert(panel.children[2].children.some(x=>String(x.textContent||'').includes('unverified')),
    'Second source without per-frame evidence must not inherit first source sample counts');
});
check('G54 derived history preserves case/region/counts without inventing original file paths',()=>{
  const row=s('T','derived:CASE-A|metal|T','K','[0 0 0 1 0 0 0]','field3d_T_value_mean',{
    caseId:'CASE-A',caseName:'Iron metal',
    fieldHistoryEvidence:{
      schema:'foamlens/field-history-evidence/1',caseId:'CASE-A',caseName:'Iron metal',
      region:'metal',field:'T',component:'value',sourceKind:'global',
      statistic:'mean',dimensions:'[0 0 0 1 0 0 0]',verifiedDimensions:true,
      originalTimeCount:3,finiteSampleCount:2,omittedTimeCount:1,
      aggregation:'arithmetic-unweighted'
    }
  });
  const e=api.tsdSourceEvidence([row],'T');
  assert.equal(e.curves,1);assert.deepEqual(e.sources,[]);
  assert.equal(e.missingSource,true,'derived key is not an original on-disk file');
  assert.equal(e.histories.length,1);assert.equal(e.histories[0].caseId,'CASE-A');
  assert.equal(e.histories[0].region,'metal');
  assert.equal(e.histories[0].finiteSampleCount,2);
  assert.equal(e.incompleteHistories,true);
  assert.equal(e.unverifiedHistoryDimensions,false);
  assert(src.includes("tsdUi('unweighted arithmetic mean','media aritmética sin ponderación')"),
    'scientifically unweighted source statistics must be visible in both languages');
});

console.log('PASS: '+count+' FoamLens Time Series provenance and identity tests');
