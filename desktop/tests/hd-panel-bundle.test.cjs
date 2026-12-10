'use strict';
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','frontend','v16-multipanel-export.js'),'utf8');
const start=source.indexOf('/* FOAMLENS_BUNDLED_PANEL_ARCHIVE_START */');
const end=source.indexOf('/* FOAMLENS_BUNDLED_PANEL_ARCHIVE_END */',start);
assert(start>=0&&end>start,'Actual bundled scientific export contract missing');
const {meBundleAddPanel,meBundleRecordBytes,meBundleBudgetBytes,meBundleAbortIfRequested}=new Function(source.slice(start,end)+';return {meBundleAddPanel,meBundleRecordBytes,meBundleBudgetBytes,meBundleAbortIfRequested}')();
const hex='a'.repeat(64);
const sourcePanel={key:'view3'};
const manifest=()=>({schema:'foamlens/scientific-panel-bundle/1',panels:[]});
const records=(key='view3',bytes=4)=>[
 {name:'figure.png',data:new Uint8Array(bytes)},
 {name:'provenance.json',data:JSON.stringify({schema:'foamlens/scientific-figure-provenance/1',kind:'individual-panel',
   figure:{width:3840,height:2160},panels:[{key,caseName:'Case C',fieldName:'T',time:20}],
   image:{file:'figure.png',bytes,sha256:hex}})},
 {name:'figure.png.sha256',data:hex+'  figure.png\n'}
];
let assertions=0;
function test(name,fn){fn();assertions++;console.log('✓ '+name)}
test('bundle writes three complete records plus grounded per-panel manifest',()=>{
 const e=[],m=manifest();meBundleAddPanel(e,m,sourcePanel,2,records());
 assert.deepEqual(e.map(x=>x.name),['panels/03-view3/figure.png','panels/03-view3/provenance.json','panels/03-view3/figure.png.sha256']);
 assert.deepEqual(m.panels,[{key:'view3',image:'panels/03-view3/figure.png',provenance:'panels/03-view3/provenance.json',sha256:hex,width:3840,height:2160,caseName:'Case C',fieldName:'T',time:20}]);
});
test('missing provenance fails closed without partial files',()=>{
 const e=[],m=manifest();assert.throws(()=>meBundleAddPanel(e,m,sourcePanel,0,records().slice(0,2)),/Incomplete/);
 assert.equal(e.length,0);assert.equal(m.panels.length,0)
});
test('tampered SHA sidecar fails closed',()=>{
 const e=[],m=manifest(),r=records();r[2].data='b'.repeat(64)+'  figure.png\n';
 assert.throws(()=>meBundleAddPanel(e,m,sourcePanel,0,r),/Mismatched/);assert.equal(e.length,0)
});
test('wrong source key, length or dimensions fails closed',()=>{
 for(const bad of ['view2','difference']){const e=[],m=manifest();assert.throws(()=>meBundleAddPanel(e,m,sourcePanel,0,records(bad)),/Mismatched/);assert.equal(m.panels.length,0)}
 const r=records();r[0].data=new Uint8Array(3);
 assert.throws(()=>meBundleAddPanel([],manifest(),sourcePanel,0,r),/Mismatched/)
});
test('duplicate source key cannot silently overwrite a prior capture',()=>{
 const e=[],m=manifest();meBundleAddPanel(e,m,sourcePanel,0,records());
 assert.throws(()=>meBundleAddPanel(e,m,sourcePanel,1,records()),/Duplicate/);
 assert.equal(e.length,3);assert.equal(m.panels.length,1)
});
test('unsafe path-like keys never enter ZIP',()=>{
 for(const key of ['../temp','C:\\private','', 'x/y','Δ']){
  const e=[],m=manifest();
  assert.throws(()=>meBundleAddPanel(e,m,{key},0,records(key)),/Invalid/);
  assert.equal(e.length,0)
 }
});
test('explicit temporary encoded-image budget fails atomically',()=>{
 const e=[],m=manifest(),r=records(),size=r.reduce((n,v)=>n+meBundleRecordBytes(v.data),0);
 assert.throws(()=>meBundleAddPanel(e,m,sourcePanel,0,r,size-1),/memory budget/);
 assert.equal(e.length,0);assert.equal(m.panels.length,0);
 meBundleAddPanel(e,m,sourcePanel,0,r,size);
 assert.equal(e.length,3);assert(meBundleBudgetBytes>size)
});
test('cancel request aborts without delivering a partial scientific ZIP',()=>{
 assert.doesNotThrow(()=>meBundleAbortIfRequested(false));
 assert.throws(()=>meBundleAbortIfRequested(true),/cancelled; no partial ZIP/);
});
test('bundle is wired into actual visible export UI, status and per-source rerender',()=>{
 for(const token of ["id=\"meExportPanelBundle\"", "id=\"meCancelPanelBundle\"", "document.getElementById('meCancelPanelBundle').onclick=meCancelPanelBundle", "meBundleAbortIfRequested(mePanelBundleCancelled);verify();cgDownloadZip(", "document.getElementById('meExportPanelBundle').onclick=meExportPanelBundle", "exportPanelBundle:meExportPanelBundle", "await meComposeTransaction([source]", "await meScientificArchiveEntries(blob,receipt", "verify();cgDownloadZip("]) assert(source.includes(token),token);
});
console.log('Scientific panel batch archive source regressions PASS: '+assertions+' cases');
