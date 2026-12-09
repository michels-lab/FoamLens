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
assert.equal(x.win.FoamLensDurableMetadata.backup().unacknowledgedBrowserValues[key],valid('analysis'));
x=setup({[key]:{status:'recovered',token:'previous',value:valid('field')}});
assert.equal(x.outgoing[0].expected,'previous');assert.equal(x.win.localStorage.getItem(key),valid('field'));
x=setup({[key]:{status:'corrupt',token:null,value:null}},{[key]:valid('review')});
assert.equal(x.win.localStorage.getItem(key),valid('review'));assert(x.win.FoamLensDurableMetadata.status().failed);assert.equal(x.outgoing.length,0);
assert.equal(x.win.FoamLensDurableMetadata.backup().values[key],valid('review'));
x=setup({[key]:{status:'current',token:'old',value:valid('field')}});
x.win.localStorage.setItem(key,valid('data'));x.ack(x.outgoing[0],false);
x.win.localStorage.setItem(key,valid('review'));assert.equal(x.outgoing.length,1);assert(x.win.FoamLensDurableMetadata.status().failed);
assert(session.includes('if(flSessionPending&&!flSessionHasWorkspaceData())return false'));
new Function(session);
console.log('Workspace metadata recovery PASS: seed, migration, clear isolation, tombstones, CAS queue, corrupt recovery, blocked writes.');
