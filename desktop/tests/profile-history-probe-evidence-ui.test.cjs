'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','frontend','v14-dual-timeseries.js'),'utf8');
const a=src.indexOf('/* FOAMLENS_DUAL_TIMESERIES_CORE_START */'),
 b=src.indexOf('/* FOAMLENS_DUAL_TIMESERIES_CORE_END */',a);
assert.ok(a>=0&&b>a);
const core=src.slice(a,b);
const p=src.indexOf('function tsdUpdateScientificEvidence(){'),
 q=src.indexOf('function tsdShouldShowPanel(',p);
assert.ok(p>0&&q>p);
function element(id='',parent=null){
 const n={id,children:[],textContent:'',parent,open:false,appendChild(child){this.children.push(child)},
 replaceChildren(){this.children=[]},remove(){this.removed=true},
 setAttribute(name,value){this[name]=String(value)},
 insertAdjacentElement(where,child){assert.equal(where,'afterend');registered.set(child.id,child)}};
 return n
}
const registered=new Map();
const hint=element('timeSeriesFilterHint'),primary={value:'probe:T',dataset:{}},secondary={value:''};
registered.set(hint.id,hint);registered.set('timeSeriesVariable',primary);registered.set('timeSeriesVariable2',secondary);
const document={getElementById:id=>registered.get(id)||null,createElement:tag=>element(tag)};
const original={
 id:1,caseId:'B14',caseName:'B14',region:'metal',
 field:{canonical:'probe:T',unit:'K',dimensions:'[0 0 0 1 0 0 0]',quantity:'temperature'},
 fieldHistoryEvidence:{schema:'foamlens/field-history-evidence/1',caseId:'B14',caseName:'B14',
  region:'metal',field:'T',component:'value',sourceKind:'probe',
  finiteSampleCount:2,originalTimeCount:2,probePoint:[0.499999999,0,0],
  maxNearestElementDistance:0.0001,spatialSampling:{method:'nearest-source-element'},
  verifiedDimensions:true,temporalInterpolation:false},
 sourcePath:'derived:original-frame',t:[0,10],y:[100,110]
};
const t=core+src.slice(p,q)+';return tsdUpdateScientificEvidence;';
async function run(){
 new Function('document','timeSeriesOptionsBase','tsdMatchesFilters','tsdUi',t)(
 document,()=>[original],()=>true,en=>en)();
 let node=registered.get('tsdScientificEvidence');
 assert.ok(node,'Bilingual scientific evidence panel must be present');
 function flatten(n){return[n.textContent||'',...(n.children||[]).flatMap(flatten)]}
 const messages=flatten(node).join('\n');
 assert.match(messages,/3D Probe spatial sampling/);
 assert.match(messages,/nearest original mesh element/);
 assert.match(messages,/0\.499999999, 0, 0/,'Original coordinates must not be rounded for display');
 assert.match(messages,/maximum distance in mesh coordinates: 0\.0001/);
 assert.match(messages,/No temporal interpolation/);
 assert.match(messages,/B14/);
 console.log('PASS: original Data scientific evidence renders exact Probe XYZ, method, source and displacement');
}
module.exports={run};
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1});