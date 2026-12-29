'use strict';
const assert=require('assert'),fs=require('fs'),path=require('path');
const base=path.join(__dirname,'../src/FoamLensDesktop');
const bootstrap=fs.readFileSync(path.join(base,'WorkspaceMetadataBootstrap.js'),'utf8');
const session=fs.readFileSync(path.join(base,'frontend/v23-session-state.js'),'utf8');
const install=new Function('return ('+bootstrap+')')();
const key='foamlens.session.v1',valid=mode=>JSON.stringify({schema:1,activeMode:mode});
function setup(seed,initial={}){
  class Storage{constructor(values){this.values=new Map(Object.entries(values))}getItem(k){return this.values.get(k)??null}setItem(k,v){this.values.set(String(k),String(v))}removeItem(k){this.values.delete(String(k))}clear(){this.values.clear()}}
  const outgoing=[],listeners=[],win={location:{origin:'https://foamlens.local',pathname:'/index.html'},Storage,localStorage:new Storage(initial),chrome:{webview:{postMessage:m=>outgoing.push(m),addEventListener:(n,fn)=>listeners.push(fn)}},CustomEvent:class{},dispatchEvent(){},setTimeout};
  win.top=win;install(seed,win);
  const ack=(m,ok=true)=>listeners.forEach(fn=>fn({data:{type:'nativeReply',requestId:m.requestId,ok,data:ok?{status:'current',token:'token-'+m.requestId}:null}}));
  return {win,outgoing,ack}
}
let x=setup({[key]:{status:'current',token:'a',value:valid('field')}});
assert.equal(x.win.localStorage.getItem(key),valid('field'));assert.equal(x.outgoing.length,0);
x.win.localStorage.setItem('other','private-cache');assert.equal(x.outgoing.length,0);
x.win.localStorage.clear();assert.equal(x.outgoing.length,0);
assert.equal(x.win.localStorage.getItem(key),valid('field'),'Cache cleanup erased native-owned session view');
x.win.localStorage.setItem(key,valid('data'));assert.equal(x.outgoing[0].expected,'a');
x.win.localStorage.setItem(key,valid('review'));assert.equal(x.outgoing.length,1);
x.ack(x.outgoing[0]);assert.equal(x.outgoing.length,2);assert.equal(x.outgoing[1].value,valid('review'));assert.equal(x.outgoing[1].expected,'token-'+x.outgoing[0].requestId);
x.ack(x.outgoing[1]);assert.equal(x.win.FoamLensDurableMetadata.status().waiting,false);
x.win.localStorage.removeItem(key);assert.equal(x.outgoing[2].value,null);x.ack(x.outgoing[2]);
x=setup({[key]:{status:'missing',token:null,value:null}},{[key]:valid('analysis')});
assert.equal(x.outgoing[0].value,valid('analysis'));
x=setup({[key]:{status:'current',token:'deleted',value:null}},{[key]:valid('analysis')});
assert.equal(x.win.localStorage.getItem(key),null);assert.equal(x.outgoing.length,0);
assert.equal(x.win.FoamLensDurableMetadata.backup().values[key],undefined);
x=setup({[key]:{status:'recovered',token:'previous',value:valid('field')}});
assert.equal(x.outgoing[0].expected,'previous');assert.equal(x.win.localStorage.getItem(key),valid('field'));
x=setup({[key]:{status:'corrupt',token:null,value:null}},{[key]:valid('review')});
assert.equal(x.win.localStorage.getItem(key),valid('review'));assert(x.win.FoamLensDurableMetadata.status().failed);assert.equal(x.outgoing.length,0);
assert.equal(x.win.FoamLensDurableMetadata.backup().values[key],valid('review'));
x=setup({[key]:{status:'current',token:'old',value:valid('field')}});
x.win.localStorage.setItem(key,valid('data'));x.ack(x.outgoing[0],false);
x.win.localStorage.setItem(key,valid('review'));assert.equal(x.outgoing.length,1);assert(x.win.FoamLensDurableMetadata.status().failed);
assert(session.includes('if(flSessionPending)return false'));
new Function(session);
console.log('Workspace metadata recovery PASS: seed, migration, clear isolation, tombstones, CAS queue, corrupt recovery, blocked writes.');

// The native owner and document-created bootstrap must reject logically
// unrecoverable snapshots BEFORE writing them over previously verified data.
const recoveryIdentityKey='foamlens.workspace.recovery.v1';
const recoveryIdentityFixture={
 format:'FoamLens Workspace',schemaVersion:2,
 ui:{activeContextCaseRoot:'case/A'},
 cases:[{name:'same',rootPath:'case/A'},{name:'same',rootPath:'case/B'}],
 seriesState:[{key:'T|A'},{key:'T|B'}],
 findings:{pinned:[],dismissed:[]},phaseMomentum:{}
};
const recoveryIdentityJson=v=>JSON.stringify(v);
const recoveryIdentityOriginal=setup({[recoveryIdentityKey]:{status:'current',token:'w1',value:recoveryIdentityJson(recoveryIdentityFixture)}});
assert(recoveryIdentityOriginal.win.FoamLensDurableMetadata.validValue(recoveryIdentityKey,recoveryIdentityJson(recoveryIdentityFixture)),
  'Distinct original roots with equal display names must remain recoverable');
const recoveryInvalidWorkspaces=[
 {...recoveryIdentityFixture,cases:[recoveryIdentityFixture.cases[0],recoveryIdentityFixture.cases[0]]},
 {...recoveryIdentityFixture,seriesState:[recoveryIdentityFixture.seriesState[0],recoveryIdentityFixture.seriesState[0]]},
 {...recoveryIdentityFixture,cases:[recoveryIdentityFixture.cases[0],{name:'same',rootPath:''}]},
 {...recoveryIdentityFixture,ui:{activeContextCaseRoot:'case/missing'}},
 {...recoveryIdentityFixture,cases:[{name:' ',rootPath:''}]},
 {...recoveryIdentityFixture,seriesState:[{key:'  '}]}
];
for(const bad of recoveryInvalidWorkspaces){
 const serialized=recoveryIdentityJson(bad);
 assert.equal(recoveryIdentityOriginal.win.FoamLensDurableMetadata.validValue(recoveryIdentityKey,serialized),false,
   'Accepted an ambiguous/blank/orphan workspace reference');
 assert.throws(()=>recoveryIdentityOriginal.win.localStorage.setItem(recoveryIdentityKey,serialized),/Invalid FoamLens durable metadata/);
 assert.equal(recoveryIdentityOriginal.win.localStorage.getItem(recoveryIdentityKey),recoveryIdentityJson(recoveryIdentityFixture),
   'Invalid workspace replaced a verified original copy');
 const legacy=setup({[recoveryIdentityKey]:{status:'missing',token:null,value:null}},{[recoveryIdentityKey]:serialized});
 assert.equal(legacy.outgoing.length,0,'Invalid legacy workspace was migrated into native storage');
 assert(legacy.win.FoamLensDurableMetadata.status().failed);
}
const recoverySettingsOnly={...recoveryIdentityFixture,ui:{},cases:[],seriesState:[]};
assert(recoveryIdentityOriginal.win.FoamLensDurableMetadata.validValue(recoveryIdentityKey,recoveryIdentityJson(recoverySettingsOnly)),
  'Legitimate settings-only workspaces must remain importable');
const recoverySeriesOnly={...recoveryIdentityFixture,ui:{},cases:[]};
assert(recoveryIdentityOriginal.win.FoamLensDurableMetadata.validValue(recoveryIdentityKey,recoveryIdentityJson(recoverySeriesOnly)),
  'A real source-series-only workspace must remain recoverable');
const recoveryCorruptSeed=setup({[recoveryIdentityKey]:{status:'current',token:'w2',value:recoveryIdentityJson(recoveryInvalidWorkspaces[0])}});
assert(recoveryCorruptSeed.win.FoamLensDurableMetadata.status().failed,
  'Unexpected corrupt native workspace seed passed client validation');
const recoveryIdentitySource=fs.readFileSync(path.join(base,'frontend/v34-workspace-recovery.js'),'utf8');
// Explicit .foamlens.json import must use the native contract BEFORE
// overwriting theme/findings/case state or the previous saved generation.
const wrapperStart=recoveryIdentitySource.indexOf('  const priorApply=applyWorkspacePayload;');
const wrapperEnd=recoveryIdentitySource.indexOf('  const priorReview=refreshWorkspaceReview;',wrapperStart);
assert(wrapperStart>=0&&wrapperEnd>wrapperStart);
const recoveryRunExplicitImport=new Function('durable','key','payload',
  "let applying=false,saved={original:true},lastContent='prior',calls=0,clears=0,schedules=0;\n"+
  "const diagEs=()=>false,window={FoamLensSessionState:{clear(){clears++}}};\n"+
  "const schedule=()=>schedules++;\n"+
  "let applyWorkspacePayload=function(){calls++;return 'applied'};\n"+
  recoveryIdentitySource.slice(wrapperStart,wrapperEnd)+
  "\nlet threw=false;try{applyWorkspacePayload(payload)}catch{threw=true}\n"+
  "return {threw,calls,clears,schedules,saved,lastContent};");
for(const bad of recoveryInvalidWorkspaces){
 const state=recoveryRunExplicitImport(recoveryIdentityOriginal.win.FoamLensDurableMetadata,recoveryIdentityKey,bad);
 assert.equal(state.threw,true,'Invalid manual workspace was accepted');
 assert.equal(state.calls,0,'Invalid import mutated the active scientific workspace');
 assert.equal(state.clears,0,'Invalid import discarded existing session');
 assert.deepEqual(state.saved,{original:true},'Invalid import discarded protected backup');
}
const recoveryGoodManual=recoveryRunExplicitImport(recoveryIdentityOriginal.win.FoamLensDurableMetadata,recoveryIdentityKey,recoveryIdentityFixture);
assert.deepEqual([recoveryGoodManual.threw,recoveryGoodManual.calls,recoveryGoodManual.clears,recoveryGoodManual.schedules],[false,1,1,1],
 'Valid manual workspace should retain its original import flow');
assert(recoveryIdentitySource.includes('durable.validValue(key,raw)'),
  'Recovery UI bypassed the authoritative durable workspace contract');
const recoveryNativeShape=fs.readFileSync(path.join(base,'NativeWorkspaceMetadata.cs'),'utf8');
assert(recoveryNativeShape.includes('UniqueWorkspaceReferences(root)'),
  'Native persistence must reject unresolvable identities independently');
console.log('Workspace identity contract PASS: unique source roots, unique series, active source, empty/blank rejection, original generation preservation.');


// Source-native Field F2 recovery. These are real values saved by the
// independent A-D viewport/deck/floating layout module, not test-only keys.
const fieldLayouts=[
 ['foamlens.field.f2.viewheights.v1',{schema:1,heights:{fvViewport:470,fcViewport:560,fcDifferenceViewport:400}},{schema:1,heights:{fvViewport:'invalid'}}],
 ['foamlens.field.comparison.deck.v1',{schema:2,mode:'floating',height:'individual'},{schema:2,mode:'unsupported',height:'balanced'}],
 ['foamlens.field.floating.geometry.v1',{schema:1,rects:{fvViewport:{x:10,y:20,w:590,h:520,z:2}},minimized:['fvViewport']},{schema:1,rects:{fvViewport:{x:'invalid',y:20,w:590,h:520,z:2}},minimized:[]}]
];
const actualF2=fs.readFileSync(path.join(base,'frontend/v24-field-f2-viewport-layout.js'),'utf8');
const nativeF2=fs.readFileSync(path.join(base,'NativeWorkspaceMetadata.cs'),'utf8');
for(const [layoutKey,layout,invalid] of fieldLayouts){
 assert(actualF2.includes("'"+layoutKey+"'"),'Expected actual Field F2 storage key');
 assert(nativeF2.includes('["'+layoutKey+'"]'),'Missing native durable F2 key');
 const value=JSON.stringify(layout),generation={status:'current',token:'a',value};
 const recoveredBrowser=setup({[layoutKey]:generation});
 assert.equal(recoveredBrowser.win.localStorage.getItem(layoutKey),value,'Native value not restored in empty WebView2 profile');
 assert.equal(recoveredBrowser.win.FoamLensDurableMetadata.backup().verifiedNativeValues[layoutKey],value);
 recoveredBrowser.win.localStorage.setItem('cache-only','remove-this');
 recoveredBrowser.win.localStorage.clear();
 assert.equal(recoveredBrowser.win.localStorage.getItem('cache-only'),null);
 assert.equal(recoveredBrowser.win.localStorage.getItem(layoutKey),value,'Cache-only clear deleted Field F2 state');
 assert.equal(recoveredBrowser.outgoing.length,0,'Cache-only clear wrote native metadata tombstone');
 const legacy=setup({[layoutKey]:{status:'missing',token:null,value:null}},{[layoutKey]:value});
 assert.equal(legacy.outgoing.length,1,'Existing browser F2 preference was not migrated');
 assert.equal(legacy.outgoing[0].value,value);
 legacy.ack(legacy.outgoing[0]);
 assert.equal(legacy.win.FoamLensDurableMetadata.status().failed,false);
 const tombstone=setup({[layoutKey]:{status:'current',token:'deleted',value:null}},{[layoutKey]:value});
 assert.equal(tombstone.win.localStorage.getItem(layoutKey),null,'Explicit deletion resurrected old F2 preferences');
 const bad=setup({[layoutKey]:{status:'missing',token:null,value:null}},{[layoutKey]:JSON.stringify(invalid)});
 assert.equal(bad.outgoing.length,0,'Malformed F2 layout migrated to native');
 assert(bad.win.FoamLensDurableMetadata.status().failed,'Malformed F2 layout was not flagged');
 const corrupt=setup({[layoutKey]:{status:'corrupt',token:null,value:null}},{[layoutKey]:value});
 assert.equal(corrupt.outgoing.length,0,'Corrupt native copy silently overwritten');
 assert.equal(corrupt.win.FoamLensDurableMetadata.backup().values[layoutKey],value,'Exportable original copy lost');
 const pending=setup({[layoutKey]:generation});
 const edited=JSON.stringify({...layout,pending:true});
 pending.win.localStorage.setItem(layoutKey,edited);assert.equal(pending.outgoing.length,1);
 pending.win.localStorage.clear();
 assert.equal(pending.win.localStorage.getItem(layoutKey),edited,'Unacknowledged layout edit lost to cache clear');
 assert.equal(pending.outgoing.length,1,'Cache clear duplicated pending native CAS write');
}
assert(nativeF2.includes('Native F2 layout recovery PASS'),'Native profile deletion / corrupted-generation fixtures missing');
console.log('Field F2 durable layout PASS: independent heights, deck, floating windows, seed, migration, cache cleanup, corruption and CAS.');



const recovery=fs.readFileSync(path.join(base,'frontend/v34-workspace-recovery.js'),'utf8');
let mismatch=setup({[key]:{status:'current',token:'native',value:valid('field')}},{[key]:valid('review')});
assert.equal(mismatch.win.localStorage.getItem(key),valid('review'));
assert(mismatch.win.FoamLensDurableMetadata.status().failed);
assert.equal(mismatch.win.FoamLensDurableMetadata.backup().verifiedNativeValues[key],valid('field'));
assert.equal(mismatch.outgoing.length,0);
const start=recovery.indexOf('function rootsReady('),end=recovery.indexOf('function snapshot(',start);
const rootsReady=new Function(recovery.slice(start,end)+';return rootsReady')();
assert(!rootsReady({cases:[{name:'same',rootPath:'original'}]},[{name:'same',rootPath:'other'}]));
assert(!rootsReady({cases:[{rootPath:'a'},{rootPath:'b'}]},[{rootPath:'a'}]));
assert(rootsReady({cases:[{rootPath:'a'},{rootPath:'b'}]},[{rootPath:'a'},{rootPath:'b'}]));
assert(recovery.includes('saved||pendingWorkspaceRestore||!hasRealWorkspaceEvidence()'));
assert(!recovery.includes('pickNativeOpenFOAMFolder('));
new Function(recovery);
const fsStart=session.indexOf('function flSessionFindCase('),fsEnd=session.indexOf('function flSessionHasWorkspaceData(',fsStart);
const find=new Function('cases',session.slice(fsStart,fsEnd)+';return flSessionFindCase')([{name:'same',rootPath:'other'}]);
assert.equal(find({caseRoot:'original',caseName:'same'}),null);
assert.equal(find({caseName:'same'}).rootPath,'other');
async function importRegression(){
  const x=setup({[key]:{status:'current',token:'a',value:valid('field')}});
  await assert.rejects(()=>x.win.FoamLensDurableMetadata.importBackup({format:'FoamLens Local Metadata',schemaVersion:1,values:{[key]:valid('review'),unknown:'{}'}}),/Unsupported/);
  assert.equal(x.win.localStorage.getItem(key),valid('field'));assert.equal(x.outgoing.length,0);
  const resolveConflict=mismatch.win.FoamLensDurableMetadata.importBackup({format:'FoamLens Local Metadata',schemaVersion:1,values:{[key]:valid('data')}});
  assert.equal(mismatch.outgoing[0].expected,'native');assert.equal(mismatch.outgoing[0].repair,false);
  mismatch.ack(mismatch.outgoing[0]);assert.equal(await resolveConflict,true);
  const sameNative=setup({[key]:{status:'current',token:'native',value:valid('field')}},{[key]:valid('review')});
  assert(sameNative.win.FoamLensDurableMetadata.status().failed);
  assert.equal(await sameNative.win.FoamLensDurableMetadata.importBackup({format:'FoamLens Local Metadata',schemaVersion:1,values:{[key]:valid('field')}}),true);
  assert.equal(sameNative.outgoing.length,0);assert.equal(sameNative.win.FoamLensDurableMetadata.status().failed,false);
  const legacyInvalid=setup({[key]:{status:'missing',token:null,value:null}},{[key]:'broken'});
  const replaceLegacy=legacyInvalid.win.FoamLensDurableMetadata.importBackup({format:'FoamLens Local Metadata',schemaVersion:1,values:{[key]:valid('field')}});
  assert.equal(legacyInvalid.outgoing[0].repair,false);legacyInvalid.ack(legacyInvalid.outgoing[0]);assert.equal(await replaceLegacy,true);
  const damaged=setup({[key]:{status:'corrupt',token:null,value:null}});
  const repair=damaged.win.FoamLensDurableMetadata.importBackup({format:'FoamLens Local Metadata',schemaVersion:1,values:{[key]:valid('review')}});
  assert.equal(damaged.outgoing[0].repair,true);assert.equal(damaged.outgoing[0].expected,null);
  damaged.ack(damaged.outgoing[0]);assert.equal(await repair,true);
  const pending=x.win.FoamLensDurableMetadata.importBackup({format:'FoamLens Local Metadata',schemaVersion:1,values:{[key]:valid('review')}});
  assert.equal(x.outgoing[0].value,valid('review'));x.ack(x.outgoing[0]);assert.equal(await pending,true);
  x.win.FoamLensMetadataReloading=true;x.win.localStorage.setItem(key,valid('field'));
  assert.equal(x.win.localStorage.getItem(key),valid('review'));assert.equal(x.outgoing.length,1);
  console.log('Workspace backup import, exact case identity, pending state and conflicting generations PASS');
}
importRegression().catch(e=>{console.error(e);process.exitCode=1});

assert(!rootsReady({cases:[{name:'same'}]},[{name:'same'},{name:'same'}]));
assert(recovery.includes('saved.seriesState.some(x=>!loadedKeys.has(x.key))'));
const host=fs.readFileSync(path.join(base,'Program.cs'),'utf8');
assert(host.includes('RegisterWorkspaceMetadataBootstrapAsync'));
assert(host.includes('OnWorkspaceMetadataClosing'));
assert(host.includes('RunWorkspaceRecoverySmokeAsync'));
assert(host.includes('FoamLens-Recovery-Smoke-'));
assert(host.includes('RemoveScriptToExecuteOnDocumentCreated'));
console.log('Native recovery wiring and exact series identity guards PASS (source only).');

const workspaceKey='foamlens.workspace.recovery.v1';
const invalidWorkspace=setup({[workspaceKey]:{status:'missing',token:null,value:null}});
assert.throws(()=>invalidWorkspace.win.localStorage.setItem(workspaceKey,JSON.stringify({format:'FoamLens Workspace',schemaVersion:2,ui:{},cases:[null],seriesState:[],findings:{pinned:[],dismissed:[]},phaseMomentum:{}})),/Invalid FoamLens durable metadata/);
assert.equal(invalidWorkspace.outgoing.length,0);
assert.equal(invalidWorkspace.win.localStorage.getItem(workspaceKey),null,'Rejected workspace must not corrupt browser state');
assert.equal(invalidWorkspace.win.FoamLensDurableMetadata.status().failed,false,'Rejected write is not native corruption');
assert(recovery.includes('const priorApply=applyWorkspacePayload;'));
assert(recovery.includes('window.FoamLensSessionState?.clear?.();schedule()'));
console.log('Explicit backup repair, nested metadata validation and workspace override guards PASS');

assert(recovery.includes('applying=true;window.FoamLensMetadataReloading=true;clearTimeout(timer)'));
assert(recovery.includes('catch(e){window.FoamLensMetadataReloading=false;'));
console.log('Recovery import quiescence and verified no-op conflict resolution PASS');

// #422: exact context and time are metadata, not permission to substitute another source.
const fieldSelectionStart=session.indexOf('function flSessionFieldSelectionSnapshot('),fieldSelectionEnd=session.indexOf('function flSessionSnapshot(',fieldSelectionStart);
const selection=(time)=>new Function('document','fvState',session.slice(fieldSelectionStart,fieldSelectionEnd)+';return flSessionFieldSelectionSnapshot')({getElementById:()=>null},{time})();
for(const missing of [null,undefined,false,'',' '])assert.equal(selection(missing).time,null);
assert.equal(selection(0).time,0);assert.equal(selection('9.8').time,9.8);
const duplicateName=new Function('cases',session.slice(fsStart,fsEnd)+';return flSessionFindCase')([{name:'same',rootPath:'a'},{name:'same',rootPath:'b'}]);
assert.equal(duplicateName({caseName:'same'}),null);assert.equal(duplicateName({caseRoot:'b',caseName:'same'}).rootPath,'b');
const duplicateRoot=new Function('cases',session.slice(fsStart,fsEnd)+';return flSessionFindCase')([{name:'a',rootPath:'x'},{name:'b',rootPath:'x'}]);
assert.equal(duplicateRoot({caseRoot:'x'}),null);
const restoreBegin=session.indexOf('function flSessionRestoreFieldSelection('),restoreEnd=session.indexOf('function flSessionRestoreSnapshot(',restoreBegin);
async function exactTimeRegression(){
  function fixture({time,fieldName='T',component='value',times=[0,9.8,10],observed={}}){
    const loads=[],field={value:'T',options:[{value:'T'}]},comp={value:'value',options:[{value:'value'}]},state={};
    const physical=v=>(typeof v==='number'||typeof v==='string')&&String(v).trim()!==''?Number(v):NaN;
    const catalog=times.map(physical).filter(Number.isFinite).sort((a,b)=>a-b);
    const restore=new Function('fvRefreshSelectors','fvLoadFrame','document','fvCurrentFieldGroup','fvFieldComponents','fvEsc','fvRegionPhysicalTime','fvState','flSessionFieldRestoring','console',session.slice(restoreBegin,restoreEnd)+';return flSessionRestoreFieldSelection')(()=>{},async i=>{loads.push(i);Object.assign(state,{fieldName:field.value,component:comp.value,time:catalog[i]},observed)},{getElementById:id=>id==='fvField'?field:id==='fvComponent'?comp:null},()=>({name:field.value,times}),()=>[{v:'value',t:'Value'}],String,physical,state,false,console);
    return {loads,run:()=>restore({time,fieldName,component})}
  }
  for(const [time,expected] of [[null,[]],[undefined,[]],[false,[]],['',[]],[9.81,[]],[0,[0]],[9.8,[1]],['10',[2]],['0x1',[]]]){
    const x=fixture({time});assert.equal(await x.run(),expected.length===1);assert.deepEqual(x.loads,expected)
  }
  for(const opts of [{time:9.8,fieldName:'U'},{time:9.8,component:'x'}]){const x=fixture(opts);assert.equal(await x.run(),false);assert.deepEqual(x.loads,[])}
  const shifted=fixture({time:9.8,times:[null,9.8,10]});
  assert.equal(await shifted.run(),false,'Invalid original times must not be silently filtered before session restore');
  assert.deepEqual(shifted.loads,[]);
  const duplicate=fixture({time:9.8,times:[0,9.8,9.8,10]});
  assert.equal(await duplicate.run(),false,'Duplicate physical samples are ambiguous even if saved time exists');
  assert.deepEqual(duplicate.loads,[]);
  for(const observed of [{time:10},{component:'x'},{fieldName:'U'}]){const x=fixture({time:9.8,observed});assert.equal(await x.run(),false);assert.deepEqual(x.loads,[1])}
  console.log('Exact field, component, physical time, unknown time and observed frame identity PASS');
}
exactTimeRegression().catch(e=>{console.error(e);process.exitCode=1});
assert(host.includes('_smokeTest && _workspaceRecoveryFixtureRoot is null'));
assert(host.includes('Path.Combine(_workspaceBrowserSmokeRoot, "WebView2")'));
assert(host.includes('Path.Combine(_workspaceRecoveryFixtureRoot, "WebView2")'));
assert(!host.includes('Directory.Delete(originalWebView2Data'));

const indexHtml=fs.readFileSync(path.join(base,'frontend/index.html'),'utf8');
const applyBegin=indexHtml.indexOf('function workspaceRestorePlan('),applyEnd=indexHtml.indexOf('async function openFoamLensWorkspaceFile',applyBegin);
assert(applyBegin>=0&&applyEnd>applyBegin);
const applySource=indexHtml.slice(applyBegin,applyEnd);
function workspaceFixture(payload,cases,series){
  return new Function('pendingWorkspaceRestore','cases','series','hasRealWorkspaceEvidence','normalizeCaseTags','seriesWorkspaceKey','activeContextCaseId','activeContextRegion','refreshGlobalContext','renderCaseManager','refreshDatasetControls','setDataView','renderList','updateMeta','draw',applySource+';return {apply:applyPendingWorkspaceRestore,pending:()=>pendingWorkspaceRestore,context:()=>activeContextCaseId}')(payload,cases,series,()=>true,x=>x,s=>s.key,null,'',()=>{},()=>{},()=>{},()=>{},()=>{},()=>{},()=>{})
}
const makePartial=()=>({ui:{activeContextCaseRoot:'a'},cases:[{name:'same',rootPath:'a',visible:false},{name:'second',rootPath:'b',visible:false}],seriesState:[{key:'A',color:'red'},{key:'B',color:'blue'}]});
{
  const cases=[{id:1,rootPath:'a',name:'same',visible:true}],series=[{key:'A',color:'black'}],payload=makePartial(),x=workspaceFixture(payload,cases,series);
  assert.equal(x.apply(),false);assert.equal(x.pending(),payload);assert.equal(cases[0].visible,true);assert.equal(series[0].color,'black');
  cases.push({id:2,rootPath:'b',name:'second',visible:true});assert.equal(x.apply(),false);
  series.push({key:'B',color:'black'});assert.equal(x.apply(),true);assert.equal(x.pending(),null);assert(cases.every(c=>!c.visible));assert.equal(series[1].color,'blue');assert.equal(x.context(),1)
}
for(const [cases,series,payload] of [
  [[{id:1,rootPath:'a',name:'same'},{id:2,rootPath:'wrong',name:'second'}],[{key:'A'},{key:'B'}],makePartial()],
  [[{id:1,rootPath:'a'},{id:2,rootPath:'a'},{id:3,rootPath:'b'}],[{key:'A'},{key:'B'}],makePartial()],
  [[{id:1,rootPath:'a'},{id:2,rootPath:'b'}],[{key:'A'},{key:'A'},{key:'B'}],makePartial()],
  [[{id:1,rootPath:'a'},{id:2,rootPath:'b'}],[{key:'A'},{key:'B'}],{...makePartial(),seriesState:[{key:'A'},{key:'A'}]}]
]){
  const x=workspaceFixture(payload,cases,series);assert.equal(x.apply(),false);assert.equal(x.pending(),payload)
}
assert(recovery.includes('!workspaceRestorePlan(saved)'));
assert(recovery.includes('saved=null;pendingWorkspaceRestore=null;'));
assert(host.includes('Synthetic workspace recovery WebView2 disposal failed'));
const workflow=fs.readFileSync(path.join(base,'../../../.github/workflows/build-foamlens-desktop.yml'),'utf8');
assert(workflow.includes('Synthetic recovery profile removal verified'));
assert(workflow.includes('if(-not(Test-Path -LiteralPath $profile)){break}'));
console.log('Incremental explicit workspace restore and bounded synthetic profile removal guards PASS');


async function testProtectedSessionTransaction(){
 const a=session.indexOf('function flSessionTryRestore(){'),b=session.indexOf('function flSessionPatchNavigation(',a);
 assert(a>=0&&b>a);
 const source=session.slice(a,b);
 function fixture(payload={activeMode:'field',fieldSelection:{fieldName:'T',component:'value',time:9.8}},options={}){
   const state={saves:0,events:0,clears:0,attempts:0,ready:true,match:true};
   let settle,fail;
   const factory=new Function('payload','state','options','document','CustomEvent','localStorage','clearTimeout','console',
     "let flSessionPending=payload,flSessionAutoRestoreToken=null,flSessionAutoRestoreBlocked=false,flSessionLastRestorePromise=Promise.resolve(false),flSessionRestoreGeneration=0,flSessionSaveTimer=null;const flSessionKey='foamlens.session.v1';"+
     "const flSessionHasWorkspaceData=()=>state.ready,flSessionFindCase=()=>state.match;"+
     "const flSessionSaveNow=()=>{state.saves++;return !options.saveFails};"+
     "const flSessionRestoreSnapshot=()=>{state.attempts++;flSessionRestoreGeneration++;if(options.throws)throw Error('failed');if(options.rejectSync)return false;flSessionLastRestorePromise=new Promise((resolve,reject)=>{state.settle=resolve;state.fail=reject});return true};"+
     source+";return {try:flSessionTryRestore,retry:flSessionRetryPending,clear:flSessionClear,pending:()=>flSessionPending,blocked:()=>flSessionAutoRestoreBlocked,busy:()=>!!flSessionAutoRestoreToken,supersede:()=>++flSessionRestoreGeneration}");
   const api=factory(payload,state,options,{dispatchEvent(){state.events++}},class{constructor(type){this.type=type}},{removeItem(){state.clears++}},()=>{},{warn(){}});
   return {api,state,payload}
 }
 const turn=async()=>{await Promise.resolve();await Promise.resolve()};
 {
   const {api,state,payload}=fixture();assert(api.try());assert.equal(api.pending(),payload);assert(api.busy());assert.equal(state.saves,0);assert(!api.try());assert.equal(state.attempts,1);
   state.settle(false);await turn();assert.equal(api.pending(),payload);assert(api.blocked());assert(!api.busy());assert.equal(state.saves,0);assert(!api.try());assert(api.retry());assert.equal(state.attempts,2);
   state.settle(true);await turn();assert.equal(api.pending(),null);assert.equal(state.saves,1);assert(!api.blocked())
 }
 {
   const {api,state,payload}=fixture();state.match=false;state.ready=false;assert(!api.try());assert.equal(api.pending(),payload);state.ready=true;assert(api.try());api.supersede();state.settle(true);await turn();assert.equal(api.pending(),payload);assert(api.blocked());assert.equal(state.saves,0)
 }
 {
   const {api,state}=fixture();assert(api.try());api.clear();state.settle(true);await turn();assert.equal(api.pending(),null);assert.equal(state.saves,0);assert.equal(state.clears,1)
 }
 {
   const {api,state}=fixture({activeMode:'data'});assert(api.try());state.settle(false);await turn();assert.equal(api.pending(),null);assert.equal(state.saves,1)
 }
 {
   const {api,state,payload}=fixture(undefined,{saveFails:true});assert(api.try());state.settle(true);await turn();assert.equal(api.pending(),payload);assert(api.blocked())
 }
 {
   const {api,state,payload}=fixture();assert(api.try());state.fail(Error('async'));await turn();assert.equal(api.pending(),payload);assert(api.blocked());assert.equal(state.saves,0)
 }
 for(const opts of [{throws:true},{rejectSync:true}]){
   const {api,state,payload}=fixture(undefined,opts);assert(!api.try());assert.equal(api.pending(),payload);assert(api.blocked());assert.equal(state.saves,0)
 }
 assert(recovery.includes('foamlens-session-recovery-status'));assert(recovery.includes('flRecoveryRetry'));assert(recovery.includes('retryPending?.()'))
}

testProtectedSessionTransaction().then(()=>console.log('Protected saved-session transaction and manual retry PASS')).catch(e=>{console.error(e);process.exitCode=1});

async function testRecoveryGenerations(){
  const other='foamlens.analysis.category.v1',seed={[key]:{status:'current',token:'a',value:valid('field')},[other]:{status:'current',token:'b',value:'thermal'}};
  const backup=(values,verifiedNativeValues={},unacknowledgedBrowserValues={})=>({format:'FoamLens Local Metadata',schemaVersion:1,values,verifiedNativeValues,unacknowledgedBrowserValues});
  const x=setup(seed,{[key]:valid('review'),[other]:'flow'}),api=x.win.FoamLensDurableMetadata;
  const exported=api.backup();
  assert.equal(exported.verifiedNativeValues[key],valid('field'));
  assert.equal(exported.unacknowledgedBrowserValues[key],valid('review'));
  assert.deepEqual(api.previewBackup(exported,'verifiedNativeValues').find(r=>r.key===key),{key,browser:'different',native:'same',blocked:true,repair:false});
  assert.equal(x.outgoing.length,0);
  assert.equal(x.win.localStorage.getItem(key),valid('review'));
  assert.equal(await api.importBackup(backup({}, {[key]:valid('field')}),'verifiedNativeValues'),true);
  assert.equal(api.status().failed,true); // unrelated conflict stays protected
  assert.equal(x.win.localStorage.getItem(other),'flow');
  assert.equal(x.win.localStorage.getItem(key),valid('field'));
  const pending=api.importBackup(backup({}, {},{[other]:'energy'}),'unacknowledgedBrowserValues');
  assert.equal(api.status().waiting,true);
  x.win.localStorage.setItem(other,'ignored-during-import');
  x.win.localStorage.removeItem(key);
  assert.equal(x.win.localStorage.getItem(other),'energy');
  assert.equal(x.win.localStorage.getItem(key),valid('field'));
  await assert.rejects(()=>api.importBackup(backup({[other]:'flow'})),/busy/);
  x.ack(x.outgoing[0]);assert.equal(await pending,true);
  assert.equal(api.status().failed,false);
  const invalid=backup({}, {[key]:'broken'});
  await assert.rejects(()=>api.importBackup(invalid,'verifiedNativeValues'),/Unsupported/);
  await assert.rejects(()=>api.importBackup(backup({[key]:valid('field')}),'unknown'),/Invalid/);
  assert.equal(x.outgoing.length,1);
  const y=setup(seed),yApi=y.win.FoamLensDurableMetadata;
  const transaction=yApi.importBackup(backup({[key]:valid('review'),[other]:'flow'}));
  y.ack(y.outgoing[0]);y.ack(y.outgoing[1],false);
  assert.equal(await transaction,false);
  assert.equal(yApi.backup().verifiedNativeValues[key],valid('review'));
  assert.equal(yApi.backup().verifiedNativeValues[other],'thermal');
  assert.equal(yApi.backup().unacknowledgedBrowserValues[other],'flow');
  const z=setup(seed),zApi=z.win.FoamLensDurableMetadata;
  // Clear only disposable cache: a browser clear is NOT an explicit user
  // delete and must preserve the exact current browser/native generation.
  z.win.localStorage.setItem('disposable-geometry-cache','clear-me');
  z.win.localStorage.clear();
  assert.equal(z.win.localStorage.getItem('disposable-geometry-cache'),null);
  assert.equal(zApi.backup().values[key],valid('field'));
  assert.equal(zApi.backup().verifiedNativeValues[key],valid('field'));
  assert.equal(zApi.previewBackup(zApi.backup(),'verifiedNativeValues').find(r=>r.key===key).browser,'same');
  assert.equal(z.outgoing.length,0,'Cache cleanup must not create native deletion writes');
  z.win.localStorage.removeItem(key);
  assert.equal(z.outgoing.at(-1).value,null,'Explicit remove must remain a durable tombstone');
  assert(recovery.includes('durable.previewBackup(previewPayload,generation)'));
  assert(recovery.includes('importIncomplete=!acknowledged;reopenRequired=acknowledged'));
  console.log('Selectable recovery generations, non-mutating preview, scoped acknowledgement and interrupted import protection PASS');
}
testRecoveryGenerations().catch(e=>{console.error(e);process.exitCode=1});

async function testPreviewRace(){
 const a=recovery.indexOf('function recoveryPreviewReader('),b=recovery.indexOf('let readingPreview',a);
 const create=new Function(recovery.slice(a,b)+';return recoveryPreviewReader')();
 const changes=[],errors=[],reads=new Map(),reader=create((p,r)=>changes.push([p,r]),e=>errors.push(String(e)),file=>new Promise((resolve,reject)=>reads.set(file,{resolve,reject})));
 const old=reader.select('old'),newer=reader.select('new');
 reads.get('new').resolve({id:'new'});await newer;reads.get('old').resolve({id:'old'});await old;
 assert.deepEqual(changes.at(-1),[{id:'new'},false]);
 const cancelled=reader.select('cancelled');reader.cancel();reads.get('cancelled').reject(Error('stale failure'));await cancelled;
 assert.deepEqual(changes.at(-1),[null,false]);assert.equal(errors.length,0);
 const invalid=reader.select('invalid');reads.get('invalid').reject(Error('bad backup'));await invalid;
 assert.equal(errors.length,1);assert.deepEqual(changes.at(-1),[null,false]);
 assert(recovery.includes('const acknowledged=await durable.importBackup(payload,generation)'));
 console.log('Backup preview supersession, cancelled read and stale failure PASS')
}
testPreviewRace().catch(e=>{console.error(e);process.exitCode=1});
async function testBrowserRollbackFailure(){
 const other='foamlens.analysis.category.v1',seed={[key]:{status:'current',token:'a',value:valid('field')},[other]:{status:'current',token:'b',value:'thermal'}};
 // A failing storage backend must reject both publication and rollback. Install
 // the real bootstrap over this synthetic Storage, not an already wrapped one.
 class Storage{constructor(){this.values=new Map([[key,valid('field')],[other,'thermal']])}getItem(k){return this.values.get(k)??null}setItem(k,v){if(this.fail&&(k===other||k===key&&v===valid('field')))throw Error('quota/rollback failure');this.values.set(k,v)}removeItem(k){this.values.delete(k)}}
 const outgoing=[],win={location:{origin:'https://foamlens.local',pathname:'/index.html'},Storage,localStorage:new Storage(),chrome:{webview:{postMessage:m=>outgoing.push(m),addEventListener(){}}},CustomEvent:class{},dispatchEvent(){},setTimeout};win.top=win;install(seed,win);win.localStorage.fail=true;
 const api=win.FoamLensDurableMetadata;
 assert.equal(await api.importBackup({format:'FoamLens Local Metadata',schemaVersion:1,values:{[key]:valid('review'),[other]:'flow'}}),false);
 assert.equal(outgoing.length,0);assert(api.status().rollbackFailed);assert(api.status().failed);
 assert.equal(api.backup().unacknowledgedBrowserValues[key],valid('field'));
 assert.equal(api.backup().values[key],valid('review'));
 win.localStorage.fail=false;win.localStorage.setItem(key,valid('data'));assert.equal(win.localStorage.getItem(key),valid('review'));assert.equal(outgoing.length,0);
 console.log('Failed browser rollback preserves original generation, freezes saves and posts no native writes PASS')
}
testBrowserRollbackFailure().catch(e=>{console.error(e);process.exitCode=1});

async function testFourDistinctRecoveryGenerations(){
 const other='foamlens.analysis.category.v1',seed={[key]:{status:'current',token:'a',value:valid('field')},[other]:{status:'current',token:'b',value:'thermal'}};
 class Storage{constructor(){this.values=new Map([[key,valid('review')],[other,'thermal']])}getItem(k){return this.values.get(k)??null}setItem(k,v){if(this.fail&&(k===other||k===key&&v===valid('data')))throw Error('quota/rollback failure');this.values.set(k,v)}removeItem(k){this.values.delete(k)}}
 const outgoing=[],win={location:{origin:'https://foamlens.local',pathname:'/index.html'},Storage,localStorage:new Storage(),chrome:{webview:{postMessage:m=>outgoing.push(m),addEventListener(){}}},CustomEvent:class{},dispatchEvent(){},setTimeout};win.top=win;install(seed,win);
 const api=win.FoamLensDurableMetadata;
 win.localStorage.setItem(key,valid('data'));assert.equal(outgoing.length,0);
 win.localStorage.fail=true;
 const chosen=valid('analysis');
 assert.equal(await api.importBackup({format:'FoamLens Local Metadata',schemaVersion:1,values:{[key]:chosen,[other]:'flow'}}),false);
 const backup=api.backup();
 assert.equal(backup.verifiedNativeValues[key],valid('field'));
 assert.equal(backup.unacknowledgedBrowserValues[key],valid('review'));
 assert.equal(backup.preImportBrowserValues[key],valid('data'));
 assert.equal(backup.values[key],chosen);
 assert.equal(new Set([backup.verifiedNativeValues[key],backup.unacknowledgedBrowserValues[key],backup.preImportBrowserValues[key],backup.values[key]]).size,4);
 assert.deepEqual(api.previewBackup(backup,'preImportBrowserValues').map(v=>v.key),[key,other]);
 assert.equal(outgoing.length,0);
 assert(recovery.includes('preImportBrowserValues'));
 console.log('Four distinct recovery generations survive rollback failure PASS')
}
testFourDistinctRecoveryGenerations().catch(e=>{console.error(e);process.exitCode=1});

// Native invariant decimal widths and Unicode Cc controls: reject browser
// values before mutating the native write queue, not after a rejected CAS.
{
  const width='foamlens.granada.analysis-results-width.v1';
  const category='foamlens.analysis.category.v1';
  for(const invalid of ['0x20','0b10','0o10','Infinity','1,000','\u00a020','-1','100001','']){
    const a=setup({[width]:{status:'missing',token:null,value:null}});
    assert.throws(()=>a.win.localStorage.setItem(width,invalid),/Invalid FoamLens durable metadata/);
    assert.equal(a.outgoing.length,0);
    assert.equal(a.win.localStorage.getItem(width),null,'Invalid width must not be stored');
    assert.equal(a.win.FoamLensDurableMetadata.status().failed,false,'Healthy native store must not be poisoned');
  }
  for(const valid of ['0',' 125.5 ','1e2','+.5','100000']){
    const a=setup({[width]:{status:'missing',token:null,value:null}});
    a.win.localStorage.setItem(width,valid);assert.equal(a.outgoing[0].value,valid);
  }
  for(const invalid of ['x\u0085','x\u009f','x\u007f','x\n']){
    const a=setup({[category]:{status:'missing',token:null,value:null}});
    assert.throws(()=>a.win.localStorage.setItem(category,invalid),/Invalid FoamLens durable metadata/);
    assert.equal(a.outgoing.length,0);
    assert.equal(a.win.localStorage.getItem(category),null);
  }
  const a=setup({[category]:{status:'missing',token:null,value:null}});
  a.win.localStorage.setItem(category,'Térmico');assert.equal(a.outgoing[0].value,'Térmico');
  // A malformed write cannot erase a verified scientific view or consume its
  // compare-and-swap token; a later valid edit remains fully operational.
  const layoutKey='foamlens.field.f2.viewheights.v1';
  const initial=JSON.stringify({schema:1,heights:{fvViewport:480,fcViewport:500}});
  const updated=JSON.stringify({schema:1,heights:{fvViewport:600,fcViewport:550}});
  const c=setup({[layoutKey]:{status:'current',token:'native-generation',value:initial}});
  const invalidLayout=JSON.stringify({schema:1,heights:{fvViewport:'corrupt'}});
  assert.throws(()=>c.win.localStorage.setItem(layoutKey,invalidLayout),/Invalid FoamLens durable metadata/);
  assert.equal(c.win.localStorage.getItem(layoutKey),initial);
  assert.equal(c.win.FoamLensDurableMetadata.backup().verifiedNativeValues[layoutKey],initial);
  assert.equal(c.win.FoamLensDurableMetadata.status().failed,false);
  assert.equal(c.outgoing.length,0);
  c.win.localStorage.setItem(layoutKey,updated);
  assert.equal(c.outgoing[0].expected,'native-generation');
  assert.equal(c.outgoing[0].value,updated);
  c.ack(c.outgoing[0]);
  assert.equal(c.win.FoamLensDurableMetadata.status().waiting,false);
  assert.equal(c.win.FoamLensDurableMetadata.status().failed,false);
  const d=setup({[layoutKey]:{status:'current',token:'native-generation',value:initial}});
  d.win.localStorage.setItem(layoutKey,updated);
  assert.throws(()=>d.win.localStorage.setItem(layoutKey,invalidLayout),/Invalid FoamLens durable metadata/);
  assert.equal(d.win.localStorage.getItem(layoutKey),updated,'Pending valid edit must survive invalid attempts');
  assert.equal(d.outgoing.length,1,'Invalid attempt must not interrupt valid pending CAS');
  d.ack(d.outgoing[0]);
  assert.equal(d.win.FoamLensDurableMetadata.status().waiting,false);
  console.log('Native/browser metadata lexical parity and transactional invalid-write recovery PASS');
}

// Local browser clearing is not the same as an explicit metadata deletion.
// Reproduce a real storage backend failure restoring B after clear(): the
// original browser copy of C has already disappeared. Every original value
// must remain exportable even if only A was restored successfully.
(function interruptedBrowserCleanupRetainsAllGenerations(){
 const second='foamlens.analysis.category.v1',third='foamlens.granada.analysis-results-width.v1';
 const originals={[key]:valid('field'),[second]:'thermal',[third]:'320'};
 class Storage{
  constructor(){this.values=new Map(Object.entries(originals));this.cleared=false}
  getItem(k){return this.values.get(String(k))??null}
  setItem(k,v){if(this.cleared&&k===second)throw Error('synthetic quota during cleanup restore');
   this.values.set(String(k),String(v))}
  removeItem(k){this.values.delete(String(k))}
  clear(){this.values.clear();this.cleared=true}
 }
 const outgoing=[],listeners=[],win={location:{origin:'https://foamlens.local',pathname:'/index.html'},Storage,localStorage:new Storage(),
   chrome:{webview:{postMessage:m=>outgoing.push(m),addEventListener:(name,fn)=>listeners.push(fn)}},
   CustomEvent:class{},dispatchEvent(){},setTimeout,clearTimeout};
 win.top=win;
 install(Object.fromEntries(Object.entries(originals).map(([k,v],i)=>[k,{status:'current',token:'n'+i,value:v}])),win);
 assert.throws(()=>win.localStorage.clear(),/synthetic quota/);
 assert.equal(win.localStorage.getItem(third),null,'A later valid browser value was genuinely erased by cleanup');
 const api=win.FoamLensDurableMetadata,backup=api.backup();
 assert.equal(api.status().rollbackFailed,true);
 assert.equal(api.status().failed,true);
 assert.deepStrictEqual(backup.preCleanupBrowserValues,originals,'All original browser keys, including post-failure keys, are exportable');
 assert.equal(api.previewBackup(backup,'preCleanupBrowserValues').length,3);
 assert.equal(Object.keys(backup.preImportBrowserValues).length,0,'Cleanup evidence must not masquerade as import rollback');
 assert.equal(outgoing.length,0,'Failed cleanup must not publish speculative native writes');
 win.localStorage.setItem(key,valid('review'));
 assert.equal(win.localStorage.getItem(key),valid('field'),'Failed cleanup freezes silent unsaved edits');
 assert.equal(outgoing.length,0);
 assert(recovery.includes('preCleanupBrowserValues'),'Original UI must expose the actual pre-cleanup backup generation');
 console.log('P0 original localStorage cleanup interruption PASS: all pre-clear generations retained and no native overwrite');
})();

// The real WebView2 host can disappear without sending nativeReply. Exercise
// deterministic fake deadlines against the exact original bootstrap and
// preserve both the last verified native generation and new browser edit.
(function lostNativeAcknowledgementFailsClosed(){
 function fixture(){
  class Storage{constructor(){this.values=new Map([[key,valid('field')]])}
   getItem(k){return this.values.get(String(k))??null}
   setItem(k,v){this.values.set(String(k),String(v))}
   removeItem(k){this.values.delete(String(k))}
   clear(){this.values.clear()}}
  const timers=new Map(),outgoing=[],listeners=[];let tick=0;
  const win={location:{origin:'https://foamlens.local',pathname:'/index.html'},Storage,localStorage:new Storage(),
   chrome:{webview:{postMessage:m=>outgoing.push(m),addEventListener:(n,fn)=>listeners.push(fn)}},
   CustomEvent:class{},dispatchEvent(){},setTimeout(fn){const id=++tick;timers.set(id,fn);return id},
   clearTimeout(id){timers.delete(id)}};
  win.top=win;install({[key]:{status:'current',token:'native-original',value:valid('field')}},win);
  return{win,timers,outgoing,ack:(m,ok=true)=>listeners.forEach(fn=>fn({data:{type:'nativeReply',requestId:m.requestId,ok,data:ok?{status:'current',token:'confirmed'}:null}})),
   fire:()=>{assert.equal(timers.size,1);const [id,callback]=timers.entries().next().value;timers.delete(id);callback()}}
 }
 const a=fixture();a.win.localStorage.setItem(key,valid('review'));
 assert.equal(a.outgoing.length,1);
 assert.equal(a.outgoing[0].expected,'native-original');
 assert.equal(a.timers.size,1);
 assert.equal(a.win.FoamLensDurableMetadata.status().waiting,true);
 a.fire();
 assert.equal(a.win.FoamLensDurableMetadata.status().timedOut,1);
 assert.equal(a.win.FoamLensDurableMetadata.status().waiting,false);
 assert.equal(a.win.FoamLensDurableMetadata.status().failed,true);
 const backup=a.win.FoamLensDurableMetadata.backup();
 assert.equal(backup.verifiedNativeValues[key],valid('field'));
 assert.equal(backup.unacknowledgedBrowserValues[key],valid('review'));
 assert.equal(backup.values[key],valid('review'));
 a.ack(a.outgoing[0]); // Belated reply is no longer authorized to ack a stale CAS.
 assert.equal(a.win.FoamLensDurableMetadata.status().failed,true);
 assert.equal(a.win.FoamLensDurableMetadata.backup().verifiedNativeValues[key],valid('field'));
 a.win.localStorage.setItem(key,valid('analysis'));
 assert.equal(a.outgoing.length,1,'Timed-out original request must never be blindly replayed');
 const b=fixture();b.win.localStorage.setItem(key,valid('review'));b.ack(b.outgoing[0]);
 assert.equal(b.timers.size,0,'Confirmed native writes must cancel the watchdog');
 assert.equal(b.win.FoamLensDurableMetadata.status().timedOut,0);
 assert.equal(b.win.FoamLensDurableMetadata.status().failed,false);
 const c=fixture();c.win.localStorage.removeItem(key);assert.equal(c.outgoing[0].value,null);
 c.fire();
 assert(c.win.FoamLensDurableMetadata.backup().unacknowledgedBrowserMissingKeys.includes(key),
  'Unknown native deletion must be disclosed, not misreported as a verified tombstone');
 assert.equal(c.win.FoamLensDurableMetadata.backup().verifiedNativeValues[key],valid('field'));
 console.log('P0 native lost-CAS reply PASS: bounded watchdog, late reply ignored, safe export and unknown deletion receipt');
})();

// Actual SHA-256 with Node's WebCrypto, using the exact functions embedded
// in the production recovery surface (no digest mock).
async function verifiedBackupRoundtrip(){
  const a=recovery.indexOf('async function metadataBackupDigest('),b=recovery.indexOf('let readingPreview=',a);
  assert(a>=0&&b>a);
  const api=new Function('return (function(){'+recovery.slice(a,b)+';return {sealMetadataBackup,parseMetadataBackup,metadataBackupDigest}})()')();
  const crypto=require('node:crypto').webcrypto;
  const payload={format:'FoamLens Local Metadata',schemaVersion:1,values:{[key]:valid('field')},verifiedNativeValues:{[key]:valid('data')},unacknowledgedBrowserValues:{},preImportBrowserValues:{},preImportBrowserMissingKeys:[]};
  assert.equal(await api.metadataBackupDigest('abc',crypto),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  const sealed=await api.sealMetadataBackup(payload,crypto),parsed=await api.parseMetadataBackup(sealed,crypto);
  assert.equal(parsed.integrity,'sha256-verified');assert.deepEqual(parsed.payload,payload);
  const e=JSON.parse(sealed);
  await assert.rejects(()=>api.parseMetadataBackup(JSON.stringify({...e,data:e.data.replace('field','review')}),crypto),/mismatch/);
  await assert.rejects(()=>api.parseMetadataBackup(JSON.stringify({...e,sha256:'0'.repeat(64)}),crypto),/mismatch/);
  await assert.rejects(()=>api.parseMetadataBackup(JSON.stringify({...e,format:'Another Product'}),crypto),/Invalid/);
  await assert.rejects(()=>api.parseMetadataBackup(sealed.replace('"schemaVersion":2','"schemaVersion":2,"schemaVersion":2'),crypto),/canonical/);
  const duplicate=e.data.replace('"schemaVersion":1','"schemaVersion":1,"schemaVersion":1');
  await assert.rejects(async()=>api.parseMetadataBackup(JSON.stringify({...e,data:duplicate,sha256:await api.metadataBackupDigest(duplicate,crypto)}),crypto),/canonical/);
  await assert.rejects(()=>api.sealMetadataBackup(payload,{}),/unavailable/);
  const legacy=await api.parseMetadataBackup(JSON.stringify(payload),crypto);
  assert.equal(legacy.integrity,'legacy-unchecked');assert.deepEqual(legacy.payload,payload);
  console.log('Exact WebCrypto backup round-trip, tamper, duplicate, cross-product and legacy checks PASS');
}
verifiedBackupRoundtrip().catch(e=>{console.error(e);process.exitCode=1});


// P0 scientific-export settings must survive WebView2/cache cleanup through
// original native metadata, without persisting any CFD source identity.
(function scientificExportPreferencePersistence(){
 const prefsKey='foamlens.scientific.export.preferences.v1';
 const preset={schema:1,video:{fps:'60',resolution:'3840x2160',format:'webm',scale:false,time:true,axes:true},
  frames:{dpi:'600',mode:'batches'},
  photo:{longEdge:7680,background:'transparent',dpi:'600',scale:true,time:false,axes:true,archive:true}};
 const encoded=JSON.stringify(preset);
 const nativeSource=fs.readFileSync(path.join(base,'NativeWorkspaceMetadata.cs'),'utf8');
 assert(nativeSource.includes('["'+prefsKey+'"] = "export-preferences"'),
  'Real original C# persistence did not register the scientific export key');
 assert(nativeSource.includes('ExportPreferencesShape(root)'),
  'Native backend must enforce the same exact closed preferences schema');
 assert(nativeSource.includes('Cache removal destroyed scientific export settings'),
  'Native storage self-test must actually delete synthetic profile and verify recovery');
 const restored=setup({[prefsKey]:{status:'current',token:'original-pref',value:encoded}});
 assert.equal(restored.win.localStorage.getItem(prefsKey),encoded);
 restored.win.localStorage.setItem('cache-only-PNG','scratch');
 restored.win.localStorage.clear();
 assert.equal(restored.win.localStorage.getItem('cache-only-PNG'),null);
 assert.equal(restored.win.localStorage.getItem(prefsKey),encoded,
  'Cache cleanup destroyed the actual original scientific export user choices');
 assert.equal(restored.outgoing.length,0,'Cache clear must not write native deletion for export preferences');
 assert.equal(restored.win.FoamLensDurableMetadata.backup().verifiedNativeValues[prefsKey],encoded);
 const invalid=[
  {...preset,video:{...preset.video,fps:'0'}},
  {...preset,video:{...preset.video,resolution:'9999x9999'}},
  {...preset,video:{...preset.video,axes:'true'}},
  {...preset,frames:{...preset.frames,dpi:'1200'}},
  {...preset,frames:{...preset.frames,mode:'unknown'}},
  {...preset,schema:2},
  {...preset,frames:{...preset.frames,caseRoot:'private-scientific-case'}},
  {...preset,video:{...preset.video,physicalTime:20}},
  {...preset,frames:null},
  {...preset,photo:{...preset.photo,longEdge:0}},
  {...preset,photo:{...preset.photo,longEdge:200000}},
  {...preset,photo:{...preset.photo,background:'garbage'}},
  {...preset,photo:{...preset.photo,time:'false'}},
  {...preset,photo:{...preset.photo,caseId:'private'}},
  {...preset,photo:null}
 ];
 for(const bad of invalid){
  const serialized=JSON.stringify(bad);
  assert.equal(restored.win.FoamLensDurableMetadata.validValue(prefsKey,serialized),false,
   'Unsafe/mislabelled export metadata passed document-created native schema');
  assert.throws(()=>restored.win.localStorage.setItem(prefsKey,serialized),
   /Invalid FoamLens durable metadata/);
  assert.equal(restored.win.localStorage.getItem(prefsKey),encoded,
   'Failed preset overwrote the previous verified scientific settings');
 }
 const updated={...preset,video:{...preset.video,format:'mp4'}};
 restored.win.localStorage.setItem(prefsKey,JSON.stringify(updated));
 assert.equal(restored.outgoing.length,1);
 assert.equal(restored.outgoing[0].expected,'original-pref');
 assert.equal(restored.outgoing[0].key,prefsKey);
 assert.equal(JSON.parse(restored.outgoing[0].value).video.format,'mp4','Actual native CAS fixture must change one independent video choice');
 restored.ack(restored.outgoing[0]);
 assert.equal(restored.win.FoamLensDurableMetadata.status().failed,false);
 const legacy=setup({[prefsKey]:{status:'missing',token:null,value:null}},{[prefsKey]:encoded});
 assert.equal(legacy.outgoing.length,1,'Legacy browser scientific export settings not migrated');
 assert.equal(legacy.outgoing[0].value,encoded);
 const corrupt=setup({[prefsKey]:{status:'corrupt',token:null,value:null}},{[prefsKey]:encoded});
 assert.equal(corrupt.outgoing.length,0,'Corrupt native settings must never be silently overwritten');
 assert.equal(corrupt.win.FoamLensDurableMetadata.status().failed,true);
 assert.equal(corrupt.win.FoamLensDurableMetadata.backup().values[prefsKey],encoded);
 const old=setup({[prefsKey]:{status:'current',token:'deleted',value:null}},{[prefsKey]:encoded});
 assert.equal(old.win.localStorage.getItem(prefsKey),null,'Explicitly deleted scientific settings resurrected');
 // Test the real video source handler, not another detached preferences module.
 const video=fs.readFileSync(path.join(base,'frontend/v14-animation-export.js'),'utf8');
 const frames=fs.readFileSync(path.join(base,'frontend/v35-scientific-frame-sequence.js'),'utf8');
 const begin=video.indexOf("const vaExportPreferencesKey='"),end=video.indexOf('function vaInstallUi(){',begin);
 assert(begin>=0&&end>begin);
 const controls=new Map();
 const control=(id,value,checkbox=false)=>{
  const choices={fvVideoFps:['24','30','60'],fvVideoResolution:['1280x720','1920x1080','2560x1440','3840x2160'],
   fvVideoFormat:['auto','mp4','webm'],fvSequenceDpi:['default','300','600'],fvSequenceMode:['single','batches'],mePhotoBackground:['white','black','transparent'],mePhotoPrintDpi:['default','300','600']};
  const entry={id,type:checkbox?'checkbox':'select-one',value,checked:!!value,
   options:checkbox?[]:(choices[id]||[value]).map(value=>({value})),listeners:[]};
  entry.addEventListener=(type,fn)=>entry.listeners.push({type,fn});
  controls.set(id,entry);return entry
 };
 control('fvVideoFps','30');control('fvVideoResolution','1920x1080');
 control('fvVideoFormat','auto');control('fvVideoScale',true,true);
 control('fvVideoTime',true,true);control('fvVideoAxes',false,true);
 const ui={getElementById:id=>controls.get(id)||null};
 const source=new Function('document','localStorage',video.slice(begin,end)+
  ';return {valid:vaExportPreferencesValid,restore:vaExportPreferencesRestore,save:vaExportPreferencesSave,bind:vaExportPreferencesBind,read:vaExportPreferencesRead}');
 const api=source(ui,restored.win.localStorage);
 assert(api.restore(),'Saved native video settings should apply to original Field controls');
 assert.equal(controls.get('fvVideoResolution').value,'3840x2160');
 assert.equal(controls.get('fvVideoFps').value,'60');
 assert.equal(controls.get('fvVideoScale').checked,false);
 assert.equal(controls.get('fvVideoAxes').checked,true);
 api.bind();api.bind();
 assert.equal(controls.get('fvVideoFps').listeners.length,1,'Reinstalls must not duplicate native CAS writes');
 control('fvSequenceDpi','default');control('fvSequenceMode','single');
 assert(api.restore(),'PNG controls should be restored when original sqInstall mounts');
 assert.equal(controls.get('fvSequenceDpi').value,'600');
 assert.equal(controls.get('fvSequenceMode').value,'batches');
 // The original HD photo dialog may be mounted much later; it must recover
 // independent overlays without modifying the time/field source.
 control('mePhotoEdge','3840');control('mePhotoBackground','white');
 control('mePhotoPrintDpi','default');control('mePhotoScale',true,true);
 control('mePhotoTime',true,true);control('mePhotoAxes',false,true);
 control('mePhotoArchive',false,true);
 assert(api.restore());
 assert.equal(controls.get('mePhotoEdge').value,'7680');
 assert.equal(controls.get('mePhotoBackground').value,'transparent');
 assert.equal(controls.get('mePhotoPrintDpi').value,'600');
 assert.equal(controls.get('mePhotoTime').checked,false);
 assert.equal(controls.get('mePhotoAxes').checked,true);
 assert.equal(controls.get('mePhotoArchive').checked,true);
 api.bind();api.bind();
 assert.equal(controls.get('mePhotoScale').listeners.length,1,'Photo UI cannot duplicate native CAS listeners');
 controls.get('fvSequenceDpi').value='300';
 controls.get('fvSequenceDpi').listeners[0].fn();
 assert.equal(api.read().frames.dpi,'300');
 controls.get('mePhotoEdge').value='5000';
 controls.get('mePhotoEdge').listeners[0].fn();
 assert.equal(api.read().photo.longEdge,5000);
 controls.get('mePhotoEdge').value='1000000';
 controls.get('mePhotoEdge').listeners[0].fn();
 assert.equal(api.read().photo.longEdge,5000,'Invalid HD pixels must retain previous verified choice');
 controls.get('mePhotoAxes').checked=false;
 controls.get('mePhotoAxes').listeners[0].fn();
 assert.equal(api.read().photo.axes,false);
 assert.equal(api.read().video.axes,true,'Changing photo XYZ must not alter video XYZ');
 assert.equal(api.read().video.resolution,'3840x2160','Changing PNG density must preserve independent video settings');
 assert.equal(Object.hasOwn(api.read().video,'sourceTime'),false,'No original OpenFOAM clock stored in preferences');
 assert.equal(Object.hasOwn(api.read().frames,'caseRoot'),false,'Scientific case paths must not leak to preferences');
 assert(frames.includes('window.FoamLensAnimationExport?.restorePreferences?.()'));
 assert(frames.includes('window.FoamLensAnimationExport?.bindPreferences?.()'));
 const photo=fs.readFileSync(path.join(base,'frontend/v16-multipanel-export.js'),'utf8');
 assert(photo.includes('window.FoamLensAnimationExport?.restorePreferences?.()'));
 assert(photo.includes('window.FoamLensAnimationExport?.savePreferences?.()'));
 assert(photo.includes('window.FoamLensAnimationExport?.bindPreferences?.()'));
 // Exercise the mounted panel. A literal sequence of calls cannot detect
 // a stale summary, a duplicate listener or a missing AVI option.
 for(const format of ['avi','mp4']){
  const saved=JSON.stringify({...preset,video:{...preset.video,format}});
  const storage=setup({[prefsKey]:{status:'current',token:'video-'+format,value:saved}},{});
  const byId=new Map(),events=[];
  const make=id=>{
   const node={id,listeners:[],dataset:{},style:{},attributes:{},setAttribute(k,v){this.attributes[k]=v},addEventListener(type,fn){this.listeners.push({type,fn})}};
   if(id)byId.set(id,node);
   return node
  };
  const doc={getElementById:id=>byId.get(id)||null,createElement:tag=>Object.assign(make(null),{tagName:tag.toUpperCase()}),addEventListener:type=>events.push(type),head:{appendChild(style){assert.equal(style.tagName,'STYLE')}},body:{appendChild(box){
   if(box.tagName==='ASIDE'){byId.set(box.id,box);for(const [,id] of box.innerHTML.matchAll(/\bid="([^"]+)"/g))make(id);return}
   assert.equal(box.tagName,'DIALOG');assert.equal(box.attributes['aria-labelledby'],'fvVideoDialogTitle');assert.equal(box.dataset.vaMode,'video');byId.set(box.id,box);
   for(const [,id] of box.innerHTML.matchAll(/\bid="([^"]+)"/g))make(id);
   for(const [,id] of box.innerHTML.matchAll(/<input id="([^"]+)" type="checkbox"/g))byId.get(id).type='checkbox';
   for(const [,id,html] of box.innerHTML.matchAll(/<select id="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){
    const node=byId.get(id);node.options=Array.from(html.matchAll(/<option([^>]*)>([^<]*)<\/option>/g),m=>({value:m[1].match(/value="([^"]+)"/)?.[1]||m[2]}));
    node.value=node.options[0]?.value;
   }
  }}};
  make('fvStatus');
  let refreshes=0;
  const refresh=()=>{
   refreshes++;
   for(const [id,expected] of [['fvVideoFormat',format],['fvVideoFps','60'],['fvVideoResolution','3840x2160']]){
    const node=byId.get(id);
    assert.equal(node.value,expected,'First summary must use restored '+id);
    assert.equal(node.listeners.filter(r=>r.type==='change').length,1,id+' must be bound once before first refresh');
   }
  };
  const mountEnd=video.indexOf('function vaInstall(){',end);assert(mountEnd>end);
  const mount=new Function('document','localStorage','vaRefreshTimeSelectors','vaExport','vaRequestCancel','vaDownloadProvenance','vaHideVideoDialog','vaDismissVideoJob','vaRefreshVideoJob','vaOpenDialog',
   video.slice(begin,mountEnd)+';return vaInstallUi')(doc,storage.win.localStorage,refresh,()=>{},()=>{},()=>{},()=>{},()=>{},()=>{},()=>{});
  assert.equal(mount(),false);make('fieldViewControls');
  assert.equal(mount(),true);assert.equal(mount(),true);
  assert.equal(refreshes,1);assert.equal(storage.outgoing.length,0);
  assert.equal(events.filter(type=>type==='foamlens-language-change').length,1);
  const fps=byId.get('fvVideoFps');fps.value='24';fps.listeners[0].fn();
  assert.equal(storage.outgoing.length,1);
  const write=JSON.parse(storage.outgoing[0].value);
  assert.equal(write.video.fps,'24');assert.equal(write.video.format,format);
  assert.deepEqual(write.frames,preset.frames);assert.deepEqual(write.photo,preset.photo);
 }
 console.log('P0 scientific export persistence PASS: original HD photo/video/PNG, cache removal, migration, corruption, tombstones, CAS, strict source-free schema');
})();
