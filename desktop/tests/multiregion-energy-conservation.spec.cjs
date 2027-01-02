'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert');
const source=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','frontend','v24-multiregion-energy.js'),'utf8');
new Function(source);
const start=source.indexOf('/* FOAMLENS_MULTIREGION_ENERGY_CORE_START */'),end=source.indexOf('/* FOAMLENS_MULTIREGION_ENERGY_CORE_END */');
assert(start>=0&&end>start,'Energy accounting core must be independently testable');
const lib=new Function(source.slice(start,end)+';return{eval:mecEvaluate,source:mecSource,unit:mecUnit,pairs:mecPhysicalPairs,dimensions:mecDimensions,grid:mecTimeGrid}')();
const near=(a,b,tol=1e-9)=>assert(Math.abs(a-b)<tol,'Expected '+a+' == '+b);
const dimJ='[1 2 -2 0 0 0 0]',dimW='[1 2 -3 0 0 0 0]';
const mk=(region,unit,t,y,extra={})=>({
 caseId:19,region,sourcePath:'postProcessing/'+region+'/energy/'+unit+'.dat',field:'energy',unit,
 dimensions:unit==='J'?dimJ:dimW,t,y,...extra
});
const agree={interfaceSameSurfaceAndNormals:true,storageIsComplete:true,otherTermsComplete:true};
const input=(opts={})=>({
 caseId:19,regions:[
  {name:'metal',inventory:mk('metal','J',[0,1,3],[100,96,88]),
    interfaceFlux:mk('metal','W',[0,1,3],[4,4,4]),interfaceOrientation:1,extras:[]},
  {name:'mold',inventory:mk('mold','J',[0,1,3],[50,54,62]),
    interfaceFlux:mk('mold','W',[0,1,3],[-4,-4,-4]),interfaceOrientation:1,extras:[]}
 ],attestations:agree,...opts
});
const valid=lib.eval(input());
assert(valid.valid,valid.reason);assert.equal(valid.status,'conditional-audit');
near(valid.regions[0].deltaInventory,-12);near(valid.regions[0].intInterface,12);
near(valid.regions[0].residual,0);near(valid.regions[1].residual,0);
near(valid.interface.rmsPowerMismatch,0);near(valid.interface.integratedMismatch,0);
near(valid.system.residual,0);assert.strictEqual(valid.interfaceValidated,false);
assert.strictEqual(valid.noExtrapolation,true);assert.strictEqual(valid.noCaseMutation,true);
assert(valid.regions[0].provenance[0].sourcePath.includes('postProcessing'));
assert.deepStrictEqual(valid.grid,[0,1,3]);
assert.strictEqual(valid.regions[0].dimensions[0],'compatible');

// Granada: SI prefixes are case-sensitive physical evidence. The original
// lowercase parser interpreted mW/mJ as mega- rather than milli-: 10^9x.
for(const [symbol,dimension,factor] of [
  ['J','J',1],['mJ','J',1e-3],['kJ','J',1e3],['MJ','J',1e6],
  ['W','W',1],['mW','W',1e-3],['kW','W',1e3],['MW','W',1e6]
]){
 const u=lib.unit(symbol);
 assert(u,'Expected explicitly spelled physical SI unit '+symbol);
 assert.equal(u.dimension,dimension);
 near(u.factor,factor,1e-15);
 assert.equal(u.sourceUnit,symbol,'Source spelling must be retained in exported provenance');
}
assert.equal(lib.unit('MW').factor/lib.unit('mW').factor,1e9);
assert.equal(lib.unit('MJ').factor/lib.unit('mJ').factor,1e9);
for(const badUnit of [null,undefined,0,'mw','mj','Kw','Mw','m j','m w','k W','MW/s','MJ/kg','kilowatts']){
 assert.equal(lib.unit(badUnit),null,'Ambiguous or nonintegrated SI units fail closed: '+String(badUnit));
}
const milli=input();
for(const region of milli.regions){
 region.inventory.unit='mJ';region.inventory.y=region.inventory.y.map(v=>v*1000);
 region.interfaceFlux.unit='mW';region.interfaceFlux.y=region.interfaceFlux.y.map(v=>v*1000);
}
const milliResult=lib.eval(milli);
assert(milliResult.valid,'Real mJ/mW sources must conserve: '+milliResult.reason);
near(milliResult.regions[0].deltaInventory,-12);
near(milliResult.regions[0].intInterface,12);
near(milliResult.interface.integratedMismatch,0);
near(milliResult.system.residual,0);
assert.equal(milliResult.regions[0].provenance[0].unit,'mJ');
assert.equal(milliResult.regions[0].provenance[1].unit,'mW');
const mega=input();
for(const region of mega.regions){
 region.inventory.unit='MJ';region.inventory.y=region.inventory.y.map(v=>v/1e6);
 region.interfaceFlux.unit='MW';region.interfaceFlux.y=region.interfaceFlux.y.map(v=>v/1e6);
}
const megaResult=lib.eval(mega);
assert(megaResult.valid,'Real MJ/MW sources must conserve: '+megaResult.reason);
near(megaResult.regions[0].deltaInventory,-12);
near(megaResult.regions[0].intInterface,12);
near(megaResult.system.residual,0);
assert.equal(megaResult.regions[0].provenance[0].unit,'MJ');
assert.equal(megaResult.regions[0].provenance[1].unit,'MW');

const nonuniform=input();
nonuniform.regions[1].interfaceFlux=mk('mold','kW',[0,.5,2,3],[-.004,-.004,-.004,-.004],{dimensions:dimW});
const sync=lib.eval(nonuniform);assert(sync.valid,sync.reason);
near(sync.interface.integratedMismatch,0);near(sync.regions[1].residual,0);
assert(sync.regions.some(x=>x.interpolatedSamples>0));
assert(sync.grid.every(x=>x>=0&&x<=3));

const boundary=input();
boundary.regions[0].inventory=mk('metal','J',[0,3],[100,82]);
boundary.regions[0].extras=[{kind:'boundaryOut',series:mk('metal','W',[0,3],[2,2],{sourcePath:'postProcessing/metal/boundary/other.dat'}),orientation:1}];
const bal=lib.eval(boundary);assert(bal.valid,bal.reason);
near(bal.regions[0].intBoundary,6);near(bal.regions[0].residual,0);near(bal.system.residual,0);
const supply=input();
supply.regions[1].inventory=mk('mold','J',[0,3],[50,68]);
supply.regions[1].extras=[{kind:'sourceIn',series:mk('mold','W',[0,3],[2,2],{sourcePath:'postProcessing/mold/source/other.dat'}),orientation:1}];
const sup=lib.eval(supply);assert(sup.valid,sup.reason);
near(sup.regions[1].intSources,6);near(sup.regions[1].residual,0);

const mismatch=input();
mismatch.regions[1].interfaceFlux.y=[-4,-3,-2];
const bad=lib.eval(mismatch);assert(bad.valid);
assert(bad.interface.rmsPowerMismatch>0);
assert(bad.interface.maxAbsPowerMismatch>0);
assert(bad.interface.integratedMismatch!==0);
assert(bad.regions[1].residual!==0);
const inverted=input();
inverted.regions[1].interfaceFlux.y=[4,4,4];
inverted.regions[1].interfaceOrientation=-1;
const rev=lib.eval(inverted);assert(rev.valid);near(rev.interface.integratedMismatch,0);
for(const key of Object.keys(agree)){
  const a=input({attestations:{...agree,[key]:false}});
  const v=lib.eval(a);assert.strictEqual(v.valid,false,'Missing attestation '+key);
  assert(v.missing.length>=1);assert.strictEqual(v.interfaceValidated,false);
}
const rejects=[
 {name:'wrong case',fn:x=>x.regions[0].inventory.caseId=999},
 {name:'wrong region',fn:x=>x.regions[0].inventory.region='other'},
 {name:'same region twice',fn:x=>x.regions[1].name='metal'},
 {name:'no interface flux',fn:x=>x.regions[1].interfaceFlux=null},
 {name:'unweighted specific energy',fn:x=>x.regions[0].inventory.unit='J/kg'},
 {name:'area flux not integrated',fn:x=>x.regions[0].interfaceFlux.unit='W/m2'},
 {name:'contradicting dimensions',fn:x=>x.regions[0].interfaceFlux.dimensions=dimJ},
 {name:'corrupt dimensions',fn:x=>x.regions[0].interfaceFlux.dimensions='[1 invalid]'},
 {name:'blank path',fn:x=>x.regions[0].inventory.sourcePath=''},
 {name:'duplicate source',fn:x=>x.regions[0].extras=[{kind:'boundaryOut',series:x.regions[0].interfaceFlux,orientation:1}]},
 {name:'derived input',fn:x=>x.regions[0].inventory.derived=true},
 {name:'ambiguous orientation',fn:x=>x.regions[1].interfaceOrientation=0},
 {name:'no shared time',fn:x=>x.regions[1].interfaceFlux.t=[5,8,9]},
 {name:'nulls cannot be zero',fn:x=>x.regions[0].interfaceFlux.y=[null,null,null]},
 {name:'unknown role',fn:x=>x.regions[0].extras=[{kind:'bad',series:mk('metal','W',[0,3],[2,2]),orientation:1}]}
];
for(const r of rejects){
 const x=input();r.fn(x);const v=lib.eval(x);
 assert(!v.valid,r.name+' unexpectedly accepted');assert(v.status==='not-evaluated',r.name)
}
const missingInterior=input();
missingInterior.regions[0].interfaceFlux.y[1]=null;
const gap=lib.eval(missingInterior);
assert(!gap.valid,'A missing intermediate measurement must block conservation rather than being interpolated away');
assert.match(gap.reason,/missing, invalid or unmatched measured readings/);
const provenance=input();
provenance.regions[0].interfaceFlux.patch='metal_to_mold';
provenance.regions[0].interfaceFlux.patches=['metal_to_mold'];
provenance.regions[0].interfaceFlux.functionObject='interfacePower';
provenance.regions[0].interfaceFlux.operation='orientedSum';
const withPatch=lib.eval(provenance);
assert(withPatch.valid,withPatch.reason);
assert.strictEqual(withPatch.regions[0].provenance[1].patch,'metal_to_mold');
assert.deepStrictEqual(withPatch.regions[0].provenance[1].patches,['metal_to_mold']);
assert.strictEqual(withPatch.regions[0].provenance[1].functionObject,'interfacePower');
// Failure reproductions: a missing case ID must never become legitimate case 0.
const zeroCase=input({caseId:0});
for(const r of zeroCase.regions){r.inventory.caseId=0;r.interfaceFlux.caseId=0}
assert(lib.eval(zeroCase).valid,'Identified case zero must remain supported');
const unprovenSource=structuredClone(zeroCase);
unprovenSource.regions[0].inventory.caseId=null;
assert(!lib.eval(unprovenSource).valid,'Null source case ID must not become case 0');
const unprovenSelection=structuredClone(zeroCase);
unprovenSelection.caseId=null;
assert(!lib.eval(unprovenSelection).valid,'Null selected case ID must not become case 0');
for(const falseId of ['', '   ', false, '0.5', 'NaN', {}, Infinity]){
  const candidate=structuredClone(zeroCase);candidate.regions[0].inventory.caseId=falseId;
  assert(!lib.eval(candidate).valid,'Invalid case identity accepted: '+String(falseId))
}
const contradictoryTime=input();
contradictoryTime.regions[0].interfaceFlux.t=[0,1,1,3];
contradictoryTime.regions[0].interfaceFlux.y=[4,4,400,4];
const contradiction=lib.eval(contradictoryTime);
assert(!contradiction.valid,'Two different measured fluxes at one timestamp must not be silently deduplicated');
assert.match(contradiction.reason,/conflicting energy values/i);
const equalRepeat=input();
equalRepeat.regions[0].interfaceFlux.t=[0,1,1,3];
equalRepeat.regions[0].interfaceFlux.y=[4,4,4,4];
assert(lib.eval(equalRepeat).valid,'Identical repeated readings may be safely deduplicated');
assert(source.includes("mecCaseId(mecEl('mecCase')?.value)"),'Empty case selection must not coerce to zero');

// Same-failure regression: downsampling a narrow real W pulse must not
// claim zero interface mismatch or verified energy conservation.
const needle=input({maxPoints:2});
needle.regions[0].interfaceFlux.t=[0,0.25,0.5,0.75,1,3];
needle.regions[0].interfaceFlux.y=[4,4,40,4,4,4];
const unfaithful=lib.eval(needle);
assert(!unfaithful.valid,'Exceeding the physical-time budget must block instead of discard an interface spike');
assert.match(unfaithful.reason,/cannot discard measured time knots/i);
const resolved=lib.eval({...needle,maxPoints:6});
assert(resolved.valid,resolved.reason);
near(resolved.interface.integratedMismatch,9);
assert.deepStrictEqual(resolved.grid,[0,0.25,0.5,0.75,1,3]);

const missingDims=input();
missingDims.regions[0].inventory.dimensions='';
const caution=lib.eval(missingDims);assert(caution.valid);
assert(caution.warnings.some(s=>s.includes('dimensional exponents missing')));
assert.strictEqual(lib.unit('kJ').factor,1000);
assert.strictEqual(lib.unit('MW').factor,1e6);
assert.strictEqual(lib.unit('W/m²'),null);
assert.strictEqual(lib.dimensions(dimW,'W'),'compatible');
assert.strictEqual(lib.dimensions(dimJ,'W'),'incompatible');
assert.strictEqual(lib.dimensions('','J'),'missing');
assert.deepStrictEqual(lib.pairs({t:[0,1,null,'',3],y:[0,'0',7,8,6]}),[[0,0],[1,0],[3,6]]);
for(const req of [
 "panel.id='mecPanel'","mecConfirmInterface","mecConfirmCoverage","mecConfirmStorage",
 
 "mecExportJson","mecExportCsv","eaCaseSeries","eaDescriptor",
 "mecInvalidate","interfaceValidated:false","noCaseMutation:true",
 "window.FoamLensMultiregionEnergy"
])assert(source.includes(req),'Missing executable UI/physical-provenance contract: '+req);
for(const banned of ['QuickCup','metalTop','metalMold','B14_','C14_'])
  assert(!source.includes(banned),'Fixture-specific implementation leaked: '+banned);
console.log('Granada #151 multi-region conservation PASS: nonuniform grid, interface cancellation, sources/boundaries, units, provenance, invalid/rejected cases and UI export.');

const early=input();
early.regions[0].interfaceFlux=mk('metal','W',[0,1e-12,2e-12,3],[4,40,4,4]);
const er=lib.eval(early);assert(er.valid,er.reason);assert(er.grid.includes(1e-12));assert(er.grid.includes(2e-12));near(er.interface.integratedMismatch,36e-12,1e-15);
const weighted=input();weighted.regions[0].interfaceFlux=mk('metal','W',[0,1,3],[4,7,4]);
const wr=lib.eval(weighted);assert(wr.valid,wr.reason);near(wr.interface.timeWeightedRmsPowerMismatch,Math.sqrt(3));assert(wr.timeGridEvidence.subsampled===false);
const count=105001,ts=Array.from({length:count},(_,i)=>i/(count-1)*3);
const large=input({maxPoints:count+2});large.regions[0].interfaceFlux=mk('metal','W',ts,ts.map(()=>4));
const lr=lib.eval(large);assert(lr.valid,lr.reason);assert(lr.grid.length>=count);near(lr.interface.integratedMismatch,0);assert(!lib.eval({...large,maxPoints:100000}).valid);
for(const budget of [0,1,2.5,NaN,Infinity])assert(!lib.eval(input({maxPoints:budget})).valid);
const huge=input();huge.regions[0].interfaceFlux.unit='MW';huge.regions[0].interfaceFlux.y=[1e308,1e308,1e308];assert(!lib.eval(huge).valid);
const overflow=input();overflow.regions[0].interfaceFlux.y=[1e308,1e308,1e308];assert(!lib.eval(overflow).valid);
const tinyConflict=input();tinyConflict.regions[0].interfaceFlux.t=[0,1,1,3];tinyConflict.regions[0].interfaceFlux.y=[4,4,4+1e-12,4];assert(!lib.eval(tinyConflict).valid);


const splitStorage=input();
delete splitStorage.regions[0].inventory;
splitStorage.regions[0].storageComponents=[
 {kind:'sensible',series:mk('metal','J',[0,1,3],[1e18,1e18,1e18],{sourcePath:'postProcessing/metal/sensible.dat'})},
 {kind:'latent',series:mk('metal','J',[0,1,3],[12,8,0],{sourcePath:'postProcessing/metal/latent.dat'})}
];
const cs=lib.eval(splitStorage);assert(cs.valid,cs.reason);near(cs.regions[0].deltaInventory,-12);near(cs.regions[0].residual,0);assert.equal(cs.regions[0].storageMode,'components');assert.equal(cs.regions[0].terms[1].change_J,-12);assert.equal(cs.regions[0].terms[0].provenance.role,'storage:sensible');assert.equal(cs.regions[0].terms[2].role,'interfaceOut');
assert.equal(cs.regions[0].inventoryStart,cs.regions[0].inventoryEnd,'large constant storage hides small changes if summed first');
const mixed=structuredClone(splitStorage);mixed.regions[0].inventory=mk('metal','J',[0,3],[100,88]);assert(!lib.eval(mixed).valid);
const duplicatePart=structuredClone(splitStorage);duplicatePart.regions[0].storageComponents[1].kind='sensible';assert(!lib.eval(duplicatePart).valid);
const wrongPart=structuredClone(splitStorage);wrongPart.regions[0].storageComponents[1].series.unit='W';assert(!lib.eval(wrongPart).valid);
const multiple=input();multiple.regions[0].inventory.y=[100,93,79];multiple.regions[0].extras=[
 {kind:'boundaryOut',orientation:1,series:mk('metal','W',[0,3],[2,2],{sourcePath:'outer1.dat',column:'Q'})},
 {kind:'boundaryOut',orientation:-1,series:mk('metal','W',[0,3],[-3,-3],{sourcePath:'outer2.dat',column:'Q'})},
 {kind:'sourceIn',orientation:1,series:mk('metal','W',[0,3],[2,2],{sourcePath:'heater.dat',column:'Q'})}
];const multi=lib.eval(multiple);assert(multi.valid,multi.reason);near(multi.regions[0].intBoundary,15);near(multi.regions[0].intSources,6);near(multi.regions[0].residual,0);assert.equal(multi.regions[0].terms[3].orientation,-1);near(multi.regions[0].terms[3].integral_J,9);
const alias=structuredClone(multiple);alias.regions[0].extras[1].series={...alias.regions[0].extras[0].series,field:'renamed'};assert(!lib.eval(alias).valid,'same actual source column must not be reused under another field label');
const sparse=input();delete sparse.regions[0].inventory.t[1];assert(!lib.eval(sparse).valid);
const fake=input();fake.attestations={...agree,storageIsComplete:'false'};assert(!lib.eval(fake).valid);
const sign=input();sign.regions[0].interfaceOrientation=true;assert(!lib.eval(sign).valid);
console.log('Measured separate storage, stable component changes, multiple powers and independent provenance PASS');


const cancelling=input();
cancelling.regions[0].inventory.y=[100,100,88];
const closure=lib.eval(cancelling);assert(closure.valid,closure.reason);near(closure.regions[0].residual,0);near(closure.regions[0].closure.intervals[0].residual_J,4);near(closure.regions[0].closure.intervals[1].residual_J,-4);near(closure.regions[0].closure.sumAbsIntervalResidual_J,8);near(closure.regions[0].closure.maxAbsIntervalResidual_J,4);assert.equal(closure.regions[0].closure.maxAbsIntervalIndex,0);assert.deepStrictEqual(closure.regions[0].closure.cumulativeResidual_J,[0,4,0]);near(closure.system.sumAbsRegionalIntervalResidual_J,8);assert.deepStrictEqual(closure.system.intervalResidual_J,[4,-4]);
const spatialCancel=input();spatialCancel.regions[0].inventory.y=[100,100,100];spatialCancel.regions[1].inventory.y=[50,50,50];const sp=lib.eval(spatialCancel);assert(sp.valid,sp.reason);near(sp.system.residual,0);near(sp.system.sumAbsRegionalResidual_J,24);near(sp.system.sumAbsRegionalIntervalResidual_J,24);assert.deepStrictEqual(sp.system.intervalResidual_J,[0,0]);
const empty=input();for(const region of empty.regions){region.inventory.y=[0,0,0];region.interfaceFlux.y=[0,0,0]}const z=lib.eval(empty);assert(z.valid,z.reason);assert.equal(z.regions[0].closure.intervals[0].relativeResidual,null);
const csClosure=lib.eval(splitStorage);near(csClosure.regions[0].closure.intervals[0].deltaStorage_J,-4);near(csClosure.regions[0].closure.intervals[1].deltaStorage_J,-8);near(csClosure.regions[0].closure.sumAbsIntervalResidual_J,0);
const closureCsv=new Function(source.slice(start,end)+source.slice(source.indexOf('function mecClosureCsv('),source.indexOf('function mecUi('))+';return mecClosureCsv')();
const csv=closureCsv(closure).trim().split('\n');assert.equal(csv.length,3);assert.equal(csv[0].split(',').length,csv[1].split(',').length);assert(csv[1].endsWith(',4,4'));assert(csv[2].endsWith(',-4,0'));assert.equal(closureCsv({valid:false}),'');
console.log('Temporal and interregion cancellation evidence, cumulative closure and CSV PASS');


{
 const ids=new Map(),el=id=>{if(!ids.has(id))ids.set(id,{value:'',checked:true,disabled:false,hidden:false,textContent:'',innerHTML:''});return ids.get(id)};
 const begin=source.indexOf('function mecUi('),finish=source.indexOf('if(document.readyState',begin);
 const ui=new Function('document','series','cases',source.slice(start,end)+source.slice(source.indexOf('function mecClosureCsv('),finish)+';return {mode:mecStorageMode,run:mecRun,invalidate:mecInvalidateMapping,setSources:v=>{mecSources=v},report:()=>mecReport}')({getElementById:el},[],[]);
 el('mecAStorageMode').value='components';ui.mode('A');
 assert(el('mecAInventory').disabled);assert.equal(el('mecAComponents').hidden,false);assert(!el('mecASensible').disabled);assert(!el('mecConfirmStorage').checked);
 el('mecAStorageMode').value='total';el('mecConfirmInterface').checked=true;ui.mode('A');
 assert(!el('mecAInventory').disabled);assert(el('mecAComponents').hidden);assert(el('mecALatent').disabled);assert(!el('mecConfirmInterface').checked);
 for(const token of ['mecExtraFields','mecStorageFields','mecExportClosureCsv','mecInvalidateMapping','mecClosureCsv(report)','r.closure.sumAbsIntervalResidual_J'])assert(source.includes(token));
 console.log('Storage representation switch and stale physical confirmation reset PASS');
}


{
 const ids=new Map(),el=id=>{if(!ids.has(id))ids.set(id,{value:'',checked:false,disabled:false,hidden:false,textContent:'',innerHTML:''});return ids.get(id)};
 const raw=input().regions.flatMap(r=>[r.inventory,r.interfaceFlux]).map(s=>({...s,field:{unit:s.unit,dimensions:s.dimensions}}));
 const desc=s=>({region:s.region,fieldName:'energy',sourcePath:s.sourcePath,column:'Q',patch:'interface',patches:['interface'],functionObject:'source',operation:'sum'});
 const downloads=[],finish=source.indexOf('if(document.readyState');
 const ui=new Function('document','series','cases','eaDescriptor','downloadText',source.slice(start,end)+source.slice(source.indexOf('function mecClosureCsv('),finish)+';return {run:mecRun,export:mecExport,setSources:v=>{mecSources=v},describe:mecDescribeSeries,report:()=>mecReport,read:mecReadSelection}')({getElementById:el},raw,[],desc,(...args)=>downloads.push(args));
 el('mecCase').value='19';el('mecMaxPoints').value='20000';
 for(const [l,i] of [['A',0],['B',2]]){
  el('mecRegion'+l).value=raw[i].region;el('mec'+l+'StorageMode').value='total';el('mec'+l+'Inventory').value=String(i);el('mec'+l+'Interface').value=String(i+1);el('mec'+l+'InterfaceSign').value='1'
 }
 for(const id of ['mecConfirmInterface','mecConfirmStorage','mecConfirmCoverage'])el(id).checked=true;
 ui.setSources(raw.map(ui.describe));ui.run();assert(ui.report()?.valid);assert.equal(el('mecExportClosureCsv').disabled,false);
 ui.export('closure');assert.equal(downloads.length,1);assert(downloads[0][0].endsWith('interval_closure.csv'));
 raw[0].y[1]=95;ui.export('json');assert.equal(downloads.length,1);assert.equal(ui.report(),null);assert(el('mecExportJson').disabled);assert(!el('mecConfirmStorage').checked);
 raw[0].sourcePath='changed.dat';assert.equal(ui.read('mecAInventory'),undefined);
 ui.setSources(raw.map(ui.describe));for(const id of ['mecConfirmInterface','mecConfirmStorage','mecConfirmCoverage'])el(id).checked=true;ui.run();assert(ui.report()?.valid);raw.pop();ui.export('csv');assert.equal(downloads.length,1);assert.equal(ui.report(),null);
 console.log('UI source identity and in-place sample mutation reject stale evidence exports PASS');
}

// Granada: preserve all original time knots by default; explicit budget remains opt-in.
{
 const n=20001,clock=Array.from({length:n},(_,i)=>3*i/(n-1));
 const specimen=input();
 specimen.regions[0].interfaceFlux=mk('metal','W',clock,clock.map(()=>4));
 for(const budget of [undefined,null,'']){
  const report=lib.eval({...specimen,maxPoints:budget});
  assert(report.valid,report.reason);assert.equal(report.grid.length,new Set([...clock,0,1,3]).size);
  assert.equal(report.timeGridEvidence.operationalPointBudget,null);
  near(report.system.residual,0);
 }
 assert(!lib.eval({...specimen,maxPoints:20000}).valid,'Explicit budget must not discard knots');
 const core=new Function(source.slice(start,end)+';return mecSample')();
 assert.equal(core([[-1e308,300],[1e308,500]],0).value,400);
 assert.equal(core([[-1e308,300],[1e308,500]],0).kind,'time-interpolated');
 console.log('No implicit energy grid cap, optional explicit budget and stable interpolation PASS');
}

// Large exact physical clocks must not be expanded into another temporary array.
{
 const n=150001,clock=Array.from({length:n},(_,i)=>3*i/(n-1));
 const specimen=input();specimen.regions[0].interfaceFlux=mk('metal','W',clock,clock.map(()=>4));
 const report=lib.eval(specimen);assert(report.valid,report.reason);assert.equal(report.grid.length,new Set([...clock,0,1,3]).size);near(report.system.residual,0);
 console.log('Large exact energy clock and finite system closure PASS');
}

{
 // Cancellation must preserve real small terms across roles, regions and
 // time. These are numerical stress fixtures, not experimental evidence.
 const specimen=input();for(const r of specimen.regions){
  r.inventory.t=[0,1];r.inventory.y=[0,0];r.interfaceFlux.t=[0,1];r.interfaceFlux.y=[0,0]
 }
 const extra=(region,kind,v,i)=>({kind,orientation:1,series:mk(region,'W',[0,1],[v,v],{sourcePath:'extra-'+region+'-'+i+'.dat'})});
 const A=specimen.regions[0],B=specimen.regions[1];
 A.extras=[1e16,1,-1e16].map((v,i)=>extra('metal','boundaryOut',v,i));
 let z=lib.eval(specimen);assert(z.valid,z.reason);assert.equal(z.regions[0].boundaryPower[0],1);assert.equal(z.regions[0].intBoundary,1);assert.equal(z.regions[0].residual,1);assert.equal(z.regions[0].closure.intervals[0].residual_J,1);assert.equal(z.system.residual,1);assert.deepEqual(z.system.cumulativeResidual_J,[0,1]);
 A.extras=[extra('metal','boundaryOut',1e16,0),extra('metal','boundaryOut',1,1)];
 B.extras=[extra('mold','sourceIn',1e16,0)];
 z=lib.eval(specimen);assert(z.valid,z.reason);assert.equal(z.system.residual,1);assert.deepEqual(z.system.intervalResidual_J,[1]);assert.deepEqual(z.system.cumulativeResidual_J,[0,1]);
 const core=new Function(source.slice(start,end)+';return {sum:mecSum,closure:mecClosureHistory}')();
 assert.equal(core.sum([1e16,1,-1e16]),1);
 const closure=core.closure([0,1,2,3],[{role:'storage:total',values:[0,1e16,0,-1e16]},{role:'sourceIn',values:[0,0,0,0]}]);assert(closure);
 assert.equal(lib.dimensions('[1.0 2e0 -2.0 0 0 0 0]','J'),'compatible');
 assert.equal(lib.dimensions('[1 2 -20 0 0 0]','J'),'invalid');
 console.log('Compensated original energy terms, regional/global residual and exact dimensions PASS');
}
