'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert');
const p=path.join(__dirname,'..','src','FoamLensDesktop','frontend','v24-physics-evidence-explorer.js');
const source=fs.readFileSync(p,'utf8');new Function(source);
const first=source.indexOf('/* FOAMLENS_PHYSICS_EXPLORER_CORE_START */'),last=source.indexOf('/* FOAMLENS_PHYSICS_EXPLORER_CORE_END */');
assert(first>=0&&last>first,'Science core must be testable separately from UI');
const api=new Function(source.slice(first,last)+
 ';return {descriptors:peDescriptors,validate:peValidate,assemble:peAssemble,finite:peFinite,unique:peUniqueSorted,digest:peEvidenceDigest,reaudit:peReauditEvidence}')();
const records=[
 {name:'alphaL',time:0,region:'metal',sourcePath:'case/0/metal/alphaL',partition:'',size:300},
 {name:'alphaL',time:1,region:'metal',sourcePath:'case/1/metal/alphaL',partition:'',size:300},
 {name:'U',time:0,region:'metal',sourcePath:'case/0/metal/U',partition:'',size:300},
 {name:'U',time:1,region:'metal',sourcePath:'case/1/metal/U',partition:'',size:300},
 {name:'darcyForce',time:0,region:'metal',sourcePath:'case/0/metal/darcyForce',partition:''},
 {name:'T',time:0,region:'metal',sourcePath:'case/0/metal/T',partition:''},
 {name:'T',time:1,region:'metal',sourcePath:'case/1/metal/T',partition:''},
 {name:'T',time:1,region:'mold',sourcePath:'case/1/mold/T',partition:''}
];
const c={id:43,name:'General OpenFOAM Case',volumeFieldInventory:records,
 discoveryModel:{fields:[
   {name:'alphaL',region:'metal',kind:'scalar',dimensions:'[0 0 0 0 0 0 0]'},
   {name:'U',region:'metal',kind:'vector',dimensions:'[0 1 -1 0 0 0 0]'},
   {name:'darcyForce',region:'metal',kind:'vector',dimensions:'[0 1 -2 0 0 0 0]'},
   {name:'T',region:'metal',kind:'scalar',dimensions:'[0 0 0 1 0 0 0]'},
   {name:'T',region:'mold',kind:'scalar',dimensions:'[0 0 0 1 0 0 0]'}
 ]}};
const map={liquidFraction:'alphaL',temperature:'T',velocity:'U',darcyAcceleration:'darcyForce'};
const all=api.descriptors(c,'metal','field',map),phase=api.descriptors(c,'metal','phase',map),
 momentum=api.descriptors(c,'metal','momentum',map);
assert.deepStrictEqual(all.map(x=>x.name),['alphaL','darcyForce','T','U'].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})));
assert(phase.some(x=>x.name==='alphaL'));assert(phase.some(x=>x.name==='T'));
assert(!phase.some(x=>x.name==='U'));
assert(momentum.some(x=>x.name==='U'));assert(momentum.some(x=>x.name==='darcyForce'));
assert(!momentum.some(x=>x.name==='T'));
assert.deepStrictEqual(api.descriptors(c,'mold','field',map).map(x=>x.name),['T']);
const T=all.find(x=>x.name==='T'),U=all.find(x=>x.name==='U'),alpha=all.find(x=>x.name==='alphaL');
assert.equal(T.kinds[0],'scalar');assert.equal(T.dimensions[0],'[0 0 0 1 0 0 0]');
assert.deepStrictEqual(T.times,[0,1]);
assert(T.sources.includes('case/0/metal/T'));
const cfg={caseId:43,caseName:c.name,type:'phase',field:'T',region:'metal',
 component:'value',subset:'mushy',low:.05,high:.95,statistic:'median'};
assert(api.validate(cfg,T,alpha).ok);
const falseCrossRegionAlpha={...alpha,region:'mold'};
assert(!api.validate(cfg,T,falseCrossRegionAlpha).ok,
  'A dimensionless alphaL from a different material region must never classify this source');
assert(api.validate({...cfg,subset:'whole'},T,null).ok);
const fail=[
 [{...cfg,field:'U'},T,alpha,'field'],
 [{...cfg,component:'x'},T,alpha,'Scalar'],
 [{...cfg,low:.8,high:.3},T,alpha,'threshold'],
 [{...cfg,type:'fluid'},T,alpha,'analysis'],
 [{...cfg,statistic:'p100'},T,alpha,'statistic'],
 [{...cfg,subset:'mushy'},T,null,'alphaL'],
 [{...cfg,component:'value'},U,alpha,'field'],
 [{...cfg,field:'U',component:'value'},U,alpha,'Vector']
];
for(const [conf,desc,al,reason] of fail){const x=api.validate(conf,desc,al);assert(!x.ok,reason+' should be rejected')}
const alphaBroken={...alpha,dimensions:['[0 0 0 1 0 0 0]']};
assert(!api.validate(cfg,T,alphaBroken).ok,'Dimensioned phase scalar cannot serve as fraction');
const badKinds={...T,kinds:['scalar','vector']};assert(!api.validate(cfg,badKinds,alpha).ok);
function stats(vals,total){
  const s=vals.slice().sort((a,b)=>a-b),n=vals.length,quant=q=>{
    const t=(n-1)*q,lo=Math.floor(t),hi=Math.ceil(t);return s[lo]+(s[hi]-s[lo])*(t-lo)
  };
  return{count:n,mean:vals.reduce((a,b)=>a+b,0)/n,median:quant(.5),
    min:s[0],max:s.at(-1),p5:quant(.05),p25:quant(.25),p75:quant(.75),p95:quant(.95),
    std:0,fraction:total===null?NaN:n/total}
}
const obs=[
 {time:0,ok:true,values:[300,310,320,330],total:4,countKnown:true,
  sources:['case/0/metal/T'],issues:[]},
 {time:1,ok:true,values:[320,330,340,350],total:4,countKnown:true,
  sources:['case/1/metal/T'],issues:[]}
];
const r=api.assemble({...cfg,subset:'whole'},T,obs,stats);
assert(r.ok);assert.deepStrictEqual(r.rows.map(x=>x.value),[315,335]);
assert.equal(r.completion,'sourced-evidence');
const missingObserved=api.assemble({...cfg,subset:'whole'},T,[obs[0]],stats);
assert(missingObserved.ok);
assert.equal(missingObserved.completion,'partial-evidence',
  'A partially supplied source-time scan must not be certified complete');
assert.deepStrictEqual(missingObserved.excluded.map(x=>x.time),[1]);
assert.match(missingObserved.excluded[0].reason,/never sampled/);
assert.equal(r.noExtrapolation,true);
assert.equal(r.sourceBacked,true);assert.equal(r.interpretation.status,'not-provided');
assert.deepStrictEqual(r.rows.map(x=>x.timeS),[0,1]);
assert.deepStrictEqual(r.rows[0].sources,['case/0/metal/T']);
assert.equal(r.rows[0].totalCells,4);
const qualityIssue=api.assemble({...cfg,subset:'whole'},T,[{...obs[0],issues:['missing original processor3']},obs[1]],stats);
assert(qualityIssue.ok&&qualityIssue.completion==='partial-evidence',
 'Source alignment warnings must prevent all-green provenance classification');
const inconsistentHeader={...T,dimensions:['[0 0 0 1 0 0 0]','[0 1 -1 0 0 0 0]']};
assert(!api.validate(cfg,inconsistentHeader,alpha).ok,'Cross-time dimensional inconsistency is blocked');
const unknownHeader={...T,kinds:[]};
assert(!api.validate(cfg,unknownHeader,alpha).ok,'Missing field kind cannot be guessed from name');
const incomplete=api.assemble({...cfg,subset:'whole'},T,[
 obs[0],{time:1,ok:false,reason:'source field missing'}],stats);
assert(incomplete.ok&&incomplete.completion==='partial-evidence');
assert.equal(incomplete.rows.length,1);
assert.equal(incomplete.excluded.length,1);
const invalidCell=api.assemble({...cfg,subset:'whole'},T,[
 obs[0],{...obs[1],values:[320,330,null,350]}],stats);
assert(invalidCell.ok&&invalidCell.excluded.length===1,'Incomplete measurements must not become zeros');
const unknownCount=api.assemble({...cfg,subset:'whole',statistic:'mean'},T,
 [{...obs[0],countKnown:false,total:null}],stats);
assert(unknownCount.ok);assert.equal(unknownCount.rows[0].totalCells,null);
assert.equal(unknownCount.rows[0].nCells,null);
const corrupt=api.assemble({...cfg,subset:'whole'},T,
 [{...obs[0],time:2}],stats);
assert(!corrupt.ok,'Unknown time cannot silently become a sampled time');
const duplicate=api.assemble({...cfg,subset:'whole'},T,[obs[0],obs[0]],stats);
assert(!duplicate.ok,'Repeated physical time is ambiguous');
assert(Number.isNaN(api.finite('')));
assert(Number.isNaN(api.finite(null)));
assert.deepStrictEqual(api.unique([2,'1',1,NaN,0]),[0,1,2]);
for(const token of ["id='pePanel'","id=\"peCase\"","id=\"peType\"","id=\"peRegion\"",
 'id="peField"','id="peComponent"','id="peStatistic"','id="pePlot"','id="peExport"',
 'pmLoadRecord(r,{fresh:true})','pmAlignedComponents(','pmFilterByPhase(',
 "noExtrapolation:true","noAutomaticPhysicsInference:true","window.FoamLensPhysicsEvidenceExplorer"])
 assert(source.includes(token),'Required source-backed UI/scientific control missing '+token);
for(const forbidden of ['QuickCup','B14','C14','thermalAlphaMetal'])
 assert(!source.includes(forbidden),'Thesis-specific field name leaked into general product '+forbidden);
console.log('Granada #156 PASS: real metadata, phase/momentum selection, region separation, physical-time provenance, strict cell count, unavailable samples and no fake conclusions.');



// GRANADA: original data provenance and on-export original cell replay.
// A source-backed report must not be awarded to unnamed arrays, and a case
// whose numeric cells mutate in-place must not export the OLD statistical
// outcome even if the mean happens to be unchanged.
{
 const noProvenance=api.assemble({...cfg,subset:'whole'},T,[
  {...obs[0],sources:[]},obs[1]],stats);
 assert(noProvenance.ok,'Another genuinely sourced frame remains useful as partial evidence');
 assert.equal(noProvenance.completion,'partial-evidence');
 assert.deepStrictEqual(noProvenance.rows.map(r=>r.timeS),[1]);
 assert(noProvenance.excluded.some(x=>/source path missing/.test(x.reason)));
 const fakeOnly=api.assemble({...cfg,subset:'whole'},T,[
  {...obs[0],sources:[null]},{...obs[1],sources:['   ']}],stats);
 assert(!fakeOnly.ok,'Physical readings without a source file cannot be verified');
 const invalidTime=api.assemble({...cfg,subset:'whole'},T,[
  {...obs[0],time:null},obs[1]],stats);
 assert(invalidTime.ok&&invalidTime.completion==='partial-evidence');
 assert.deepStrictEqual(invalidTime.rows.map(x=>x.timeS),[1]);
 assert(invalidTime.excluded.some(x=>/invalid physical time/.test(x.reason)));
 const completeConfig={...cfg,subset:'whole',statistic:'mean'};
 const originals=structuredClone(obs);
 const baseline=api.assemble(completeConfig,T,originals,stats);
 assert(baseline.ok);
 const bound={fieldSet:[0,1],config:completeConfig,descriptor:T,
  sourceDigest:api.digest(originals),reportSignature:JSON.stringify(baseline)};
 const read=async time=>originals.find(r=>r.time===time);
 const valid=async()=>api.reaudit(bound,read,stats,()=>true);
 (async()=>{
   const verified=await valid();
   assert(verified.ok,verified.reason);
   const reportBefore=JSON.stringify(baseline);
   // Alter two original cells but KEEP the exact same mean and frame count.
   const originalFirst=originals[0].values.slice();
   originals[0].values[0]-=10;originals[0].values[1]+=10;
   assert.equal(JSON.stringify(api.assemble(completeConfig,T,originals,stats)),reportBefore,
     'An in-place source change can retain the same mean; fingerprint must detect it');
   const after=await valid();
   assert(!after.ok,'Mutated original cells must block export even if the mean is identical');
   assert.match(after.reason,/numerical source evidence changed/);
   originals[0].values=originalFirst;
   // Re-reading can uncover missing provenance without changes to case ID or mapping.
   const missingPath=async time=>{
     const row=structuredClone(originals.find(r=>r.time===time));
     if(time===1)row.sources=[];return row
   };
   const invalidProvenance=await api.reaudit(bound,missingPath,stats,()=>true);
   assert(!invalidProvenance.ok,'A removed source path must invalidate the previous report');
   const cancelled=await api.reaudit(bound,read,stats,()=>false);
   assert(!cancelled.ok,'Changing case during source reload must cancel stale export');
   assert(source.includes("async function peExport(format='json'){")&&
     source.includes('await peReauditEvidence(bound,')&&
     source.includes('sourceDigest:scan.sourceDigest'),
     'The real Analysis export button must re-read all original cells before saving');
   console.log('Granada Phase/Momentum source replay PASS: same-mean mutation, provenance, invalid time, cancellation');
 })().catch(e=>{console.error(e);process.exitCode=1});
}


// Exact-time selection, adaptive frame reduction and source validation.
{
 const x=new Function(source.slice(first,last)+';return {scan:peScan,window:peWindow,load:peLoadExact,same:peSamePartitions,csv:peCsv,assemble:peAssemble,reaudit:peReauditEvidence}')();
 const times=[0,1e-13,2e-13,...Array.from({length:1201},(_,i)=>i+1)],d={...T,times};
 const config={...cfg,subset:'whole',statistic:'mean'};
 const read=async time=>({time,ok:true,values:[1,3],total:2,countKnown:true,sources:['case/'+time+'/T'],issues:[]});
 (async()=>{
   const scan=await x.scan(config,d,times,read,stats,()=>true);
   assert(scan.report.ok);assert.equal(scan.report.rows.length,times.length);
   assert.equal(scan.report.rows[1].timeS,1e-13);assert.equal(scan.report.rows[2].timeS,2e-13);
   assert.deepStrictEqual(x.window(times,'0','2e-13'),[0,1e-13,2e-13]);
   assert.throws(()=>x.window(times,'3','2'));assert.throws(()=>x.window(times,'bad',''));
   assert.equal(x.assemble(config,d,[await read(0),await read(1e-13)],stats).excluded.length,times.length-2);
   const bound={fieldSet:times,config,descriptor:d,reportSignature:JSON.stringify(scan.report),sourceDigest:scan.sourceDigest};
   assert((await x.reaudit(bound,read,stats,()=>true)).ok);
   assert(!(await x.reaudit(bound,async time=>({...await read(time),values:[0,4]}),stats,()=>true)).ok);
   let alive=true;assert((await x.scan(config,d,times,read,stats,()=>alive,()=>{alive=false})).cancelled);
   assert.equal(x.csv(scan.report).split('\n').length,times.length+2);
   const r={name:'T',region:'metal',time:0,partition:'processor0',sourcePath:'p0/0/T'},near={...r,time:1e-13,sourcePath:'p0/close/T'},c={volumeFieldInventory:[r,near]};
   const load=async r=>({...r,supported:true,kind:'scalar',fieldClass:'volScalarField',object:r.name,dimensions:d.dimensions[0],uniform:false,values:[1,2],count:2,declaredCount:2});
   assert.equal((await x.load(c,d,0,load)).length,1);
   await assert.rejects(()=>x.load({volumeFieldInventory:[r,r]},d,0,load),/Ambiguous/);
   await assert.rejects(()=>x.load({volumeFieldInventory:[r,{...r,partition:'',sourcePath:'r/T'}]},d,0,load),/Mixed/);
   await assert.rejects(()=>x.load(c,d,0,async r=>({...await load(r),declaredCount:3})),/Incomplete/);
   await assert.rejects(()=>x.load(c,d,0,async r=>({...await load(r),time:1e-13})),/identity/);
   await assert.rejects(()=>x.load(c,d,0,async r=>({...await load(r),values:[null,2]})),/Incomplete/);
   assert(!x.same([r],[{...r,partition:'processor1'}]));
   const empty={...await read(0),values:[]};
   assert.equal(x.assemble({...config,statistic:'count',subset:'solid'},{...d,times:[0]},[empty],stats).rows[0].value,0);
   assert(!x.assemble(config,{...d,times:[0]},[empty],stats).ok);
   assert(!source.includes('limit=600'));assert(!source.includes('records.push(...'));
   assert(source.includes('rawDigest:raw.finish()')&&source.includes('peSamePartitions(fieldSet,phaseSet)'));
   console.log('Granada #156 exact time/1204 frames, full export, cancellation and strict partition regression PASS');
 })().catch(e=>{console.error(e);process.exitCode=1})
}


// One-pass source index and selected-statistic processing of large original frames.
{
 const x=new Function(source.slice(first,last)+';return {stats:peSelectedStats,index:peSourceIndex,exact:peExactRecords,load:peLoadExact}')();
 const values=[-1e308,1e308];
 assert.equal(x.stats(values,2,'mean').mean,0);assert.equal(x.stats(values,2,'std').std,1e308);
 assert.equal(x.stats([1e308,1e308],2,'mean').mean,1e308);
 assert.equal(x.stats([1e308,1e308],2,'std').std,0);
 assert.equal(x.stats(values,2,'median').median,0);
 assert.equal(x.stats([1,2,3,4],4,'p25').p25,1.75);
 assert.equal(x.stats([1,2,3,4],4,'min').min,1);assert.equal(x.stats([1,2,3,4],4,'max').max,4);
 assert.equal(x.stats([1,2,3,4],4,'count').count,4);
 const large=Array.from({length:240001},(_,i)=>i%3-1);
 const summary=x.stats(large,large.length,'mean');
 assert(Math.abs(summary.mean+1/large.length)<1e-12);
 const inv={volumeFieldInventory:[...Array.from({length:3001},(_,i)=>({name:'T',region:'metal',time:i,partition:'processor0',sourcePath:'case/'+i+'/T'})),{name:'T',region:'mold',time:0,sourcePath:'other/T'}]};
 const d={name:'T',region:'metal'},index=x.index(inv,d);
 assert.equal(index.size,3001);assert.equal(x.exact(inv,d,3000,index)[0].sourcePath,'case/3000/T');
 assert.equal(x.exact(inv,d,0,index).length,1);
 assert(source.includes('indexes={field:peSourceIndex(c,d)'));
 assert(source.includes('physical population count unavailable'));
 console.log('One-pass source index, selected-statistic large frame, scaled mean/std/quantile PASS');
}


{
 const vol=new Function(source.slice(first,last)+';return {stats:peVolumeStats,descriptor:peVolumeDescriptor,frame:peVolumeFrame}')();
 const v=vol.stats([100,300],[1,3],'mean');assert.equal(v.mean,250);assert.equal(v.volume_m3,4);
 assert.equal(vol.stats([100,300],[1,3],'median').median,300);
 assert.equal(vol.stats([100,300],[1,3],'p25').p25,100);
 assert(Math.abs(vol.stats([100,300],[1,3],'std').std-Math.sqrt(7500))<1e-10);
 assert.equal(vol.stats([1,2],[0,1],'mean'),null);assert.equal(vol.stats([1,2],[1,-1],'mean'),null);
 assert.equal(vol.stats([1,2],[1],'mean'),null);assert.equal(vol.stats([1,2],[1,Infinity],'mean'),null);
 const volume={...T,name:'V',dimensions:['[0 3 0 0 0 0 0]']},vc={...cfg,subset:'whole',weighting:'volume',volumeField:'V',volumeOrderConfirmed:true,statistic:'mean'};
 assert(vol.descriptor(vc,T,volume).ok);assert(!vol.descriptor({...vc,volumeOrderConfirmed:false},T,volume).ok);assert(!vol.descriptor(vc,T,{...volume,region:'mold'}).ok);assert(!vol.descriptor(vc,T,{...volume,dimensions:T.dimensions}).ok);
 const data=[{...obs[0],values:[100,300],weights:[1,3],total:2,totalVolumeM3:4}];
 const result=api.assemble(vc,T,data,stats);assert(result.ok);assert.equal(result.rows[0].value,250);assert.equal(result.rows[0].selectedVolumeM3,4);assert.equal(result.rows[0].volumeFraction,1);assert.equal(result.rows[0].estimatesUnweighted,false);
 assert(!api.assemble(vc,T,[{...data[0],weights:[0,3]}],stats).ok);
 assert.notEqual(api.digest(data),api.digest([{...data[0],weights:[2,2]}]));
 const raw=(values,sourcePath,partition='')=>({values,kind:'scalar',sourcePath,partition,time:0,uniform:false});
 const f=[raw([100,300],'T')],w=[raw([1,3],'V')];
 const frame=vol.frame(f,null,w,vc);assert.deepStrictEqual(frame.weights,[1,3]);assert.equal(frame.totalVolumeM3,4);assert.equal(frame.total,2);
 const classify=(a,lo,hi)=>a>hi?'liquid':a>lo?'mushy':'solid';
 const solid=vol.frame(f,[raw([.05,1],'alpha')],w,{...vc,subset:'solid'},classify);
 assert.deepStrictEqual(solid.values,[100]);assert.deepStrictEqual(solid.weights,[1]);assert.equal(solid.totalVolumeM3,4);
 assert.throws(()=>vol.frame(f,null,[raw([1,3],'V','processor1')],vc));assert.throws(()=>vol.frame(f,null,[raw([1],'V')],vc));assert.throws(()=>vol.frame(f,null,[raw([1,-3],'V')],vc));
 console.log('Volume weighted source statistics and same-partition cell-volume evidence PASS');
}


{
 const x=new Function(source.slice(first,last)+';return {witness:pePartitionWitness,check:peCheckPartitionWitness,projection:peStrictProjection,raw:peRawFieldDigest}')();
 const base={name:'T',region:'metal',time:0,partition:'processor0',sourcePath:'p0/T'},other={...base,name:'V',partition:'processor1',sourcePath:'p1/V'};
 const witness=x.witness({volumeFieldInventory:[base,other,{...other,region:'mold',partition:'processor2'},{...other,time:1,partition:'processor3'}]},'metal');
 assert.throws(()=>x.check([base],0,witness),/processor1/);x.check([base,other],0,witness);x.check([{...base,partition:''}],0,witness);
 const frame={kind:'vector',values:[[1e308,1e308,1e308],[1,0,0]],uniform:false,sourcePath:'U'};
 const project=f=>({ok:true,values:f.values.map(v=>Math.hypot(...v)).filter(Number.isFinite)});
 const large={...frame,values:[[1.7e308,1.7e308,1.7e308],[1,0,0]]};
 assert.equal(project(large).values.length,1);assert.throws(()=>x.projection([large],'magnitude',project),/omitted/);
 x.projection([frame],'magnitude',project);
 const a={...frame,values:[[1,0,0],[2,0,0]]},b={...a,values:[[1,9,0],[2,0,0]]};
 assert.notEqual(x.raw(0,[[a]]),x.raw(0,[[b]]));
 assert.equal(x.raw(0,[[a]]),x.raw(0,[[a]]));
 console.log('Cross-field processor witness, projection omission and full original vector replay PASS');
}


{
 const vc={...cfg,subset:'solid',weighting:'volume',volumeField:'V',volumeOrderConfirmed:true,statistic:'volumeFraction'};
 const row={...obs[0],values:[300],weights:[1],total:2,totalVolumeM3:4},empty={...obs[1],values:[],weights:[],total:2,totalVolumeM3:4};
 const ratio=api.assemble(vc,T,[row,empty],stats);assert(ratio.ok);assert.deepStrictEqual(ratio.rows.map(r=>r.value),[.25,0]);assert.equal(ratio.dimensions,'[0 0 0 0 0 0 0]');assert.equal(ratio.sourceDimensions,T.dimensions[0]);
 const volume=api.assemble({...vc,statistic:'volume'},T,[row,empty],stats);assert(volume.ok);assert.deepStrictEqual(volume.rows.map(r=>r.value),[1,0]);assert.equal(volume.dimensions,'[0 3 0 0 0 0 0]');
 assert(!api.assemble({...vc,weighting:'cell'},T,[row,empty],stats).ok);
 assert(!api.validate({...vc,weighting:'cell'},T,alpha).ok);
 assert(!api.assemble({...vc,statistic:'mean'},T,[empty],stats).ok);
 console.log('Volume and volume fraction time series retain zero-phase frames with correct dimensions PASS');
}


{
 const html=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','frontend','index.html'),'utf8');
 const a=html.indexOf('/* FOAMLENS_PHASE_MOMENTUM_CORE_START */'),b=html.indexOf('/* FOAMLENS_PHASE_MOMENTUM_CORE_END */',a);
 assert(a>=0&&b>a);
 const parse=new Function(html.slice(a,b)+';return {parse:pmParseOpenFOAMFieldText,classify:pmClassifyPhase}')();
 const read=new Function(source.slice(first,last)+';return {load:peLoadExact,frame:peVolumeFrame}')();
 const V={...T,name:'V',dimensions:['[0 3 0 0 0 0 0]']};
 const f=(name,dim,values,cls='volScalarField',object=name)=>'FoamFile { format ascii; class '+cls+'; object '+object+'; }\ndimensions '+dim+';\ninternalField nonuniform List<scalar> 2\n(\n'+values.join('\n')+'\n)\n;\n';
 const rows=[{name:'T',region:'metal',time:0,partition:'',sourcePath:'case/0/metal/T',text:f('T',T.dimensions[0],[300,600])},{name:'V',region:'metal',time:0,partition:'',sourcePath:'case/0/metal/V',text:f('V',V.dimensions[0],[1,3])}];
 const c={volumeFieldInventory:rows};
 const load=async r=>({...parse.parse(r.text,r.sourcePath),time:r.time,region:r.region,partition:r.partition});
 (async()=>{
  const field=await read.load(c,T,0,load),volume=await read.load(c,V,0,load);
  const frame=read.frame(field,null,volume,{...cfg,subset:'whole'},parse.classify);
  const result=api.assemble({...cfg,subset:'whole',weighting:'volume',volumeField:'V',volumeOrderConfirmed:true,statistic:'mean'},T,[{time:0,ok:true,...frame,sources:rows.map(r=>r.sourcePath)}],stats);
  assert(result.ok);assert(Math.abs(result.rows[0].value-525)<1e-10);
  const wrongClass={...rows[1],text:f('V',V.dimensions[0],[1,3],'surfaceScalarField')};
  await assert.rejects(()=>read.load({volumeFieldInventory:[wrongClass]},V,0,load),/identity/);
  const wrongObject={...rows[1],text:f('V',V.dimensions[0],[1,3],'volScalarField','other')};
  await assert.rejects(()=>read.load({volumeFieldInventory:[wrongObject]},V,0,load),/identity/);
  console.log('Production OpenFOAM text parser plus weighted evidence: real class/object identity and analytical mean PASS');
 })().catch(e=>{console.error(e);process.exitCode=1});
}


{
 const dictionary=new Function(source.slice(first,last)+';return peDictionaryEvidence')();
 const c={
  discoveryModel:{dictionaries:[
   {name:'fvModels',section:'system',region:'metal',sourcePath:'case/system/metal/fvModels',size:256},
   {name:'fvOptions',section:'system',region:'metal',sourcePath:'case/system/fvOptions',size:512},
   {name:'fvSchemes',section:'system',region:'',sourcePath:'case/system/fvSchemes',size:128},
   {name:'fvOptions',section:'system',region:'metal',sourcePath:'case/system/metal/sub/fvOptions',size:64},
   {name:'fvModels',section:'system',region:'mold',sourcePath:'case/system/mold/fvModels',size:256}
  ]},
  physicalMetadataEntries:[
   {fileName:'fvModels',section:'system',region:'metal',sourcePath:'case/system/metal/fvModels',path:'models.porous.type',key:'type',rawValue:'explicitPorositySource'},
   {fileName:'fvModels',section:'system',region:'metal',sourcePath:'case/system/metal/fvModels',path:'models.porous.coeffs.d',key:'d',rawValue:'[0 2 -1 0 0 0 0] (1e8 1e8 1e8)'},
   {fileName:'fvOptions',section:'system',region:'metal',sourcePath:'case/system/fvOptions',path:'heatSource.type',key:'type',rawValue:'scalarSemiImplicitSource'},
   {fileName:'fvSchemes',section:'system',region:'',sourcePath:'case/system/fvSchemes',path:'ddtSchemes.default',key:'default',rawValue:'Euler'},
   {fileName:'fvOptions',section:'system',region:'metal/sub',sourcePath:'case/system/metal/sub/fvOptions',path:'heatSource.coeffs.Q',key:'Q',rawValue:'[1 1 -3 0 0 0 0] 1000'}
  ],
  physicalMetadataErrors:[]
 };
 const e=dictionary(c,'metal');
 const all=dictionary(c,'');assert.equal(all.region,'all');assert.equal(all.files.length,5,'All-region view should retain global and both material-region dictionaries');
 assert.equal(e.status,'sourced');assert.deepStrictEqual(e.summary,{discovered:4,parsed:4,entries:5,unreadable:0});
 assert(!e.files.some(x=>x.sourcePath.includes('/mold/')),'A selected metal report must not leak mold-specific dictionaries');
 assert(e.files.some(x=>x.entries.some(v=>v.path==='models.porous.type'&&v.rawValue==='explicitPorositySource')));
 assert(e.files.some(x=>x.fileName==='fvSchemes'&&x.entries[0].rawValue==='Euler'),'Global scheme source remains visible');
 assert(e.files.some(x=>x.sourcePath==='case/system/metal/sub/fvOptions'&&x.region==='metal'&&x.entries[0].rawValue==='[1 1 -3 0 0 0 0] 1000'),'Nested dictionary scope must follow discovered material region, not raw path depth');
 assert(e.limitations.some(x=>x.includes('#include')));assert.equal(e.interpretation.status,'not-provided');
 const oversized=dictionary({discoveryModel:{dictionaries:[{name:'fvModels',sourcePath:'case/system/fvModels',size:8*1024*1024+1}]},physicalMetadataEntries:[]},'');
 assert.equal(oversized.files[0].status,'not-parsed-size-limit');
 const failed=dictionary({discoveryModel:{dictionaries:[{name:'fvOptions',sourcePath:'case/system/fvOptions',size:10}]},physicalMetadataEntries:[],physicalMetadataErrors:[{sourcePath:'case/system/fvOptions',error:'fixture parse failure'}]},'');
 assert.equal(failed.files[0].status,'parse-error');
 assert.equal(dictionary({discoveryModel:{dictionaries:[]}},'').status,'not-discovered');
 const report=api.assemble({...cfg,dictionaryEvidence:e},T,obs,stats);
 assert(report.ok);assert.deepStrictEqual(report.configurationEvidence,e);
 assert.equal(report.interpretation.status,'not-provided');
 assert(source.includes('c?.physicalMetadataEntries!==bound.metadataEntries')&&source.includes('c?.physicalMetadataErrors!==bound.metadataErrors'),'Changed dictionary metadata must invalidate a prior export');
 assert(source.includes('dictionaryEvidence:peDictionaryEvidence(c,region)'),'JSON report and export must bind current dictionary evidence');
 assert(source.includes('const dictionaryReplay=await pmParseMetadataFiles(dictionaryFiles)')&&source.includes('JSON.stringify(replayEvidence)!==JSON.stringify(bound.config.dictionaryEvidence)'),'Export must replay and compare the imported dictionary snapshot');
 assert(source.includes('re-import the case to observe later on-disk dictionary edits'),'Imported File snapshots must not be presented as live disk monitoring');
 assert(source.includes('peDictionaryHtml(report.configurationEvidence)')&&source.includes('peEsc(v)'),'Dictionary values must be escaped in the UI preview');
 console.log('Source-backed fvModels/fvOptions/fvSchemes evidence, region isolation, size/error states and no-physics-inference PASS');
}

// Exact physical dimension vectors: distinguish token boundaries, normalize
// equivalent numeric formats, and reject malformed original field headers.
{
 const x=new Function(source.slice(first,last)+';return {key:peDimensionKey,volume:peVolumeDescriptor,stats:peVolumeStats,load:peLoadExact}')();
 const V={...T,name:'V',dimensions:['[0 3 0 0 0 0 0]']};
 const vc={...cfg,weighting:'volume',volumeField:'V',volumeOrderConfirmed:true};
 assert(!x.volume(vc,T,{...V,dimensions:['[0 30 0 0 0 0]']}).ok);
 assert(x.volume(vc,T,{...V,dimensions:['[0 3.0 0 0 0 0 0]']}).ok);
 assert(!api.validate(cfg,{...T,dimensions:['broken']},alpha).ok);
 assert(api.validate(cfg,T,{...alpha,dimensions:['[0 0.0 0 0 0 0 0]']}).ok);
 const r={name:'V',region:'metal',time:0,partition:'',sourcePath:'V'};
 const load=async r=>({...r,supported:true,kind:'scalar',fieldClass:'volScalarField',object:'V',dimensions:'[0 30 0 0 0 0]',uniform:false,values:[1,2],count:2,declaredCount:2});
 (async()=>{await assert.rejects(()=>x.load({volumeFieldInventory:[r]},V,0,load),/identity/);assert.equal((await x.load({volumeFieldInventory:[r]},V,0,async r=>({...await load(r),dimensions:'[0 3e0 0 0 0 0 0]'}))).length,1)})().catch(e=>{console.error(e);process.exitCode=1});
 const n=300001,values=Array.from({length:n},(_,i)=>i%3),weights=Array(n).fill(2);
 const large=x.stats(values,weights,'mean');assert.equal(large.volume_m3,2*n);assert(Math.abs(large.mean-values.reduce((a,b)=>a+b,0)/n)<1e-12);
 console.log('Physical exponent boundaries and large volume-weighted mean PASS');
}

{
 const x=new Function(source.slice(first,last)+';return {raw:peRawFieldDigest,digest:peEvidenceDigest}')();
 const n=150001,field={kind:'vector',values:Array.from({length:n},(_,i)=>[i,i+1,i+2]),uniform:false,partition:'p0',sourcePath:'U',count:n};
 const old=x.digest([{time:0,ok:true,sources:['U'],values:field.values.flat(),issues:['p0','vector','false',String(n)]}]);
 assert.equal(x.raw(0,[[field]]),old,'Streaming source digest must match historical flattened digest exactly');
 field.values[n-1][2]++;
 assert.notEqual(x.raw(0,[[field]]),old,'Last original component must remain bound to source evidence');
 console.log('Streaming 450003 original vector components, unchanged receipt semantics PASS');
}
