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
invalidWorkspace.win.localStorage.setItem(workspaceKey,JSON.stringify({format:'FoamLens Workspace',schemaVersion:2,ui:{},cases:[null],seriesState:[],findings:{pinned:[],dismissed:[]},phaseMomentum:{}}));
assert.equal(invalidWorkspace.outgoing.length,0);
assert(invalidWorkspace.win.FoamLensDurableMetadata.status().failed);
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
  for(const [time,expected] of [[null,[]],[undefined,[]],[false,[]],['',[]],[9.81,[]],[0,[0]],[9.8,[1]],['10',[2]]]){
    const loads=[];const restore=new Function('fvRefreshSelectors','fvLoadFrame','document','fvCurrentFieldGroup','fvState','flSessionFieldRestoring','console',session.slice(restoreBegin,restoreEnd)+';return flSessionRestoreFieldSelection')(()=>{},async i=>loads.push(i),{getElementById:()=>null},()=>({times:[0,9.8,10]}),{},false,console);
    await restore({time});assert.deepEqual(loads,expected);
  }
  console.log('Exact saved physical time, unknown time and duplicate case identity PASS');
}
exactTimeRegression().catch(e=>{console.error(e);process.exitCode=1});
assert(host.includes('_smokeTest && _workspaceRecoveryFixtureRoot is null'));
assert(host.includes('Path.Combine(_workspaceBrowserSmokeRoot, "WebView2")'));
assert(host.includes('Path.Combine(_workspaceRecoveryFixtureRoot, "WebView2")'));
assert(!host.includes('Directory.Delete(originalWebView2Data'));
