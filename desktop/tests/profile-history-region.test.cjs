'use strict';
// Executed against the source-owned Time Series functions, never fabricated CFD data.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','frontend','v14-zz-field-workspace.js'),'utf8');
new Function(src);
function extract(a,b){const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i,'Source owner missing: '+a);return src.slice(i,j)}
const original=extract('function fwFieldTsHistoryEvidence(','function fwFieldTsField(')+
  extract('function fwProfileSeriesAll(','function fwRefreshProbeTsSlot(')+
  extract('async function fwBuildProfileHistory(','async function fwBuildOneFieldHistory(')+
  ';return {region:fwProfileTsRegion,token:fwProfileTsRegionToken,decode:fwProfileTsRegionValue,build:fwBuildProfileHistory};';
function physical(x){if(x==null||x===''||typeof x==='boolean')return NaN;const n=Number(x);return Number.isFinite(n)?n:NaN}
function row(region,time,values,extra={}){return{
 caseId:'B14',caseName:'B14',datasetType:'profile',profileTime:time,
 profileLineKey:'y20',profileLine:'Y20',profileOutputPath:'set',
 profileCoordUnit:'mm',profileAxis:'y',
 sourcePath:'/B14/'+region+'/postProcessing/set/'+time+'/line.xy',
 field:{canonical:'T',unit:region==='mold'?'°C':'K',dimensions:'[0 0 0 1 0 0 0]'},
 t:[0,1],y:values,...extra
}}
async function run(){
 const cases=[{id:'B14',name:'B14',discovery:{regions:['metal','mold']}}];
 const rows=[row('metal',0,[100,110]),row('metal',10,[120,130]),
  row('mold',0,[900,910]),row('mold',10,[920,930]),row('unknown',5,[999,999])];
 const state={fieldTsSeq:1};
 const nodes={};
 for(const slot of [1,2]){
   const values={ProfileCase:'B14',ProfileRegion:slot===1?'"metal"':'"mold"',
     ProfileSet:'"set"',ProfileField:'T',ProfileLine:'y20',ProfilePosition:'0.5'};
   for(const [key,value] of Object.entries(values))
     nodes['fwTs'+key+slot]={value};
 }
 const api=new Function('series','document','datasetTypeOf','fwPhysicalTime','fwMeasuredNumber',
  'caseById','seriesRegion','fwUi','fvEsc','fvFmt','localizedFieldName','fwState',
  'playbackSpatialPairs','playbackSpatialValueAt','fwFieldTsReportProgress',original)(
   rows,{getElementById:id=>nodes[id]||null},s=>s.datasetType,physical,physical,
   id=>cases.find(c=>String(c.id)===String(id)),
   s=>cases[0].discovery.regions.find(r=>String(s.sourcePath).split('/').includes(r))||'',
   en=>en,String,String,f=>f.canonical,state,
   r=>r.t.map((x,i)=>[x,r.y[i]]),
   (pairs,x)=>x<pairs[0][0]||x>pairs.at(-1)[0]?NaN:
      pairs[0][1]+(pairs[1][1]-pairs[0][1])*(x-pairs[0][0])/(pairs[1][0]-pairs[0][0]),
   ()=>true
 );
 assert.equal(api.region(rows[0]),'metal');
 assert.equal(api.region(rows[2]),'mold');
 assert.equal(api.region(rows[4]),null);
 assert.equal(api.region({...rows[0],sourcePath:'/B14/metal/mold/postProcessing/set/0/line.xy'}),null,
  'Path mentioning two original regions cannot pass by first-match ordering');
 // Native Windows OpenFOAM import uses ONE backslash between path components;
 // a regex matching only doubled backslashes incorrectly discarded metal/mold.
 assert.equal(api.region({...rows[0],sourcePath:'B14\\metal\\postProcessing\\set\\0\\line.xy'}),'metal',
   'Single Windows separators must preserve original metal region');
 assert.equal(api.region({...rows[2],sourcePath:'B14\\mold\\postProcessing\\set\\0\\line.xy'}),'mold',
   'Single Windows separators must preserve original mold region');
 assert.equal(api.region({...rows[0],sourcePath:'B14\\metal\\mold\\postProcessing\\0\\line.xy'}),null,
   'Windows paths with both physical regions must remain ambiguous');
 // An imported explicit label cannot override its genuine original
 // region directory, including when the path itself is ambiguous.
 assert.equal(api.region({...rows[0],region:'metal'}),'metal');
 assert.equal(api.region({...rows[0],region:'mold'}),null,
   'A false mold label on an original metal file must not enter mold history');
 assert.equal(api.region({...rows[0],region:'metal',
   sourcePath:'/B14/metal/mold/postProcessing/set/0/line.xy'}),null,
   'Even a matching label cannot resolve two contradictory source directories');
 assert.equal(api.region({...rows[0],region:'ghost'}),null,
  'Explicit claimed region absent from real case discovery must fail closed');
 assert.equal(api.decode(api.token('mold|"b"')),'mold|"b"');
 const a=await api.build(1,1),b=await api.build(2,1);
 assert.deepEqual(a.t,[0,10]);assert.deepEqual(b.t,[0,10]);
 assert.deepEqual(a.y,[105,125],'Metal MUST NOT absorb mold or unknown region');
 assert.deepEqual(b.y,[905,925],'Mold MUST NOT absorb metal');
 assert.equal(a.region,'metal');assert.equal(b.region,'mold');
 assert.notEqual(a.fieldHistoryKey,b.fieldHistoryKey);
 assert.equal(a.fieldHistoryEvidence.region,'metal');
 assert.equal(b.fieldHistoryEvidence.region,'mold');
 assert.equal(a.fieldHistoryEvidence.originalProfileSources.length,2);
 assert.equal(a.fieldHistoryEvidence.profileCoordinate,0.5);
 assert.equal(a.fieldHistoryEvidence.temporalInterpolation,false);
 assert.equal(a.fieldHistoryEvidence.spatialSampling.exactSourceCoordinateCount,0);
 assert.equal(a.fieldHistoryEvidence.spatialSampling.nonExactSourceCoordinateCount,2);
 assert.equal(b.fieldHistoryEvidence.spatialSampling.nonExactSourceCoordinateCount,2);
 nodes.fwTsProfilePosition1.value='0';
 const nodeSample=await api.build(1,1);
 assert.equal(nodeSample.fieldHistoryEvidence.spatialSampling.exactSourceCoordinateCount,2);
 assert.equal(nodeSample.fieldHistoryEvidence.spatialSampling.nonExactSourceCoordinateCount,0);
 nodes.fwTsProfilePosition1.value='0.5';
 const dual=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','frontend','v14-dual-timeseries.js'),'utf8');
 const coreStart=dual.indexOf('/* FOAMLENS_DUAL_TIMESERIES_CORE_START */');
 const coreEnd=dual.indexOf('/* FOAMLENS_DUAL_TIMESERIES_CORE_END */',coreStart);
 assert.ok(coreStart>=0&&coreEnd>coreStart);
 const scientificEvidence=new Function(dual.slice(coreStart,coreEnd)+';return tsdSourceEvidence;')()([a],a.field.canonical);
 assert.equal(scientificEvidence.missingSource,false,
  'Derived histories with original profile file references are NOT missing source evidence');
 assert.equal(scientificEvidence.sources.length,2);
 assert.ok(scientificEvidence.sources.every(p=>p.includes('/metal/')));

 assert.equal(a.field.unit,'K');assert.equal(b.field.unit,'°C');
 // Ungrouped imported original profiles have an empty outputPath but still
 // carry actual physical timestamps. They are valid source sets, not an
 // invitation to invent a default postProcessing folder.
 rows.push(
  row('metal',0,[2,4],{profileOutputPath:'',field:{canonical:'alpha',unit:'-',dimensions:'[0 0 0 0 0 0 0]'},sourcePath:'/B14/metal/0/ungrouped.xy'}),
  row('metal',10,[6,8],{profileOutputPath:'',field:{canonical:'alpha',unit:'-',dimensions:'[0 0 0 0 0 0 0]'},sourcePath:'/B14/metal/10/ungrouped.xy'})
 );
 nodes.fwTsProfileSet1.value='""';
 nodes.fwTsProfileField1.value='alpha';
 const ungrouped=await api.build(1,1);
 assert.deepEqual(ungrouped.t,[0,10]);
 assert.deepEqual(ungrouped.y,[3,7]);
 assert.deepEqual(ungrouped.fieldHistoryEvidence.originalProfileSources.length,2);
 assert.equal(ungrouped.fieldHistoryKey.includes('""'),true);
 rows.pop();rows.pop();
 nodes.fwTsProfileSet1.value='"set"';
 nodes.fwTsProfileField1.value='T';

 nodes.fwTsProfilePosition1.value='0.500000000001';
 const nearby=await api.build(1,1);
 assert.notEqual(a.fieldHistoryKey,nearby.fieldHistoryKey,'12-digit spatial alias not allowed');
 assert.notEqual(a.field.canonical,nearby.field.canonical);
 nodes.fwTsProfilePosition1.value='0.5';
 nodes.fwTsProfileRegion1.value='null';
 await assert.rejects(api.build(1,1),/region is ambiguous/);
 nodes.fwTsProfileRegion1.value=api.token('metal');
 rows[1].profileAxis='x';
 await assert.rejects(api.build(1,1),/axes differ/);
 rows[1].profileAxis='y';
 rows.push(row('metal',10,[7,8]));
 await assert.rejects(api.build(1,1),/Duplicate physical profile times/);
 rows.pop();
 // A UI position selected from an earlier time must not bypass the
 // common-domain guard after OpenFOAM frames have changed.
 rows[1].t=[0.75,1.5];
 await assert.rejects(api.build(1,1),/no common spatial domain/,
   'Builder cannot create a partial history from only the original first frame');
 rows[1].t=[2,3];
 await assert.rejects(api.build(1,1),/no common spatial domain/,
   'Disjoint OpenFOAM profile frames have no physically comparable position');
 rows[1].t=[0,1];
 state.fieldTsSeq=2;
 assert.equal(await api.build(1,1),null,'Old source reads must abort');
 assert.match(src,/id="fwTsProfileRegion\$\{slot\}"/,'Bilingual region source selector must exist');
 assert.match(src,/fwTsProfileCase','fwTsProfileRegion','fwTsProfileSet'/,
   'Every profile region change must refresh and cancel stale reads');
 // The real Data region filter must retain these derived time histories.
 const dataHtml=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','frontend','index.html'),'utf8');
 const regionStart=dataHtml.indexOf('function seriesRegion(s){');
 const regionEnd=dataHtml.indexOf('function seriesMatchesGlobalContext(s){',regionStart);
 assert.ok(regionStart>=0&&regionEnd>regionStart,'Data region owner is present');
 const dataRegion=new Function('caseById',dataHtml.slice(regionStart,regionEnd)+';return seriesRegion;')(
  id=>cases.find(c=>String(c.id)===String(id)));
 assert.equal(dataRegion(a),'metal','Derived metal Time Series must remain visible in Data metal context');
 assert.equal(dataRegion(b),'mold','Derived mold Time Series must remain visible in Data mold context');
 assert.equal(dataRegion({caseId:'B14',sourcePath:'/B14/mold/postProcessing/set/0/a.xy'}),'mold');
 assert.equal(dataRegion({caseId:'B14',region:'ghost',
  sourcePath:'/B14/metal/postProcessing/set/0/a.xy'}),'metal',
  'An invalid explicit region cannot override trustworthy original source path');
 assert.match(src,/const update=\{caseId:c.id,caseName:c.name,region,field,probe:/,
  'Pinned Probe derived history must retain original region');
 assert.match(src,/const update=\{caseId:c.id,caseName:c.name,region,field,t:x,y/,
  'Global 3D field derived history must retain original region');
 console.log('PASS: original 3D profile history source-region, multi-slot, provenance, source-key, dimension, duplicate-time and cancellation regressions');
}
module.exports={run};
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1});
