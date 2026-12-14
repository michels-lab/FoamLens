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
test('multi-panel buttons are exposed in the real bilingual export dialog',()=>{
 for(const token of ['id="meExportPanelBundle"','id="meCancelPanelBundle"',
 'id="meZipAuditInput"','id="meZipAuditSave"','id="meMultiRequireTime"']) assert(source.includes(token),token);
});
console.log('Scientific panel batch archive source regressions PASS: '+assertions+' cases');


// Production writer ↔ local read-only verifier. Synthetic raster is generated
// in memory; these tests never access or alter an OpenFOAM research case.
const crypto=require('node:crypto'),zlib=require('node:zlib');
const cad=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','frontend','v24-cad-surface-inspector.js'),'utf8');
const writerStart=cad.indexOf('function cgCrc32('),writerEnd=cad.indexOf('function cgVisibleRegionBatch(',writerStart);
assert(writerStart>=0&&writerEnd>writerStart,'Actual FoamLens stored ZIP writer unavailable');
const {cgStoreZip,cgCrc32}=new Function(cad.slice(writerStart,writerEnd)+';return {cgStoreZip,cgCrc32}')();
const crcStart=source.indexOf('const mePngCrcTable='),crcEnd=source.indexOf('async function meScientificArchiveEntries',crcStart);
assert(crcStart>=0&&crcEnd>crcStart,'Native PNG CRC/dimension verifier absent');
const {mePngCrcUpdate,mePngDimensions}=new Function(source.slice(crcStart,crcEnd)+';return {mePngCrcUpdate,mePngDimensions}')();
const densityStart=source.indexOf('function mePrintDensityChunk('),densityEnd=source.indexOf('function mePrintDensityLabel(',densityStart);
assert(densityStart>=0&&densityEnd>densityStart);
const {meVerifyPrintDensity}=new Function(source.slice(densityStart,densityEnd)+';return {meVerifyPrintDensity}')();
const auditStart=source.indexOf('/* FOAMLENS_PANEL_ZIP_AUDIT_CORE_START */'),auditEnd=source.indexOf('/* FOAMLENS_PANEL_ZIP_AUDIT_CORE_END */',auditStart);
assert(auditStart>=0&&auditEnd>auditStart,'Local ZIP verifier must be production code');
const {meZipStoredEntries,meAuditPanelZip:meAuditPanelZipSource,meAuditFigureZip:meAuditFigureZipSource,meAuditScientificZip:meAuditScientificZipSource,meDecodePngPixels}=new Function('mePngCrcUpdate','mePngDimensions','meVerifyPrintDensity','meBundleBudgetBytes',
 source.slice(auditStart,auditEnd)+';return {meZipStoredEntries,meAuditPanelZip,meAuditFigureZip,meAuditScientificZip,meDecodePngPixels}')(
 mePngCrcUpdate,mePngDimensions,meVerifyPrintDensity,meBundleBudgetBytes);
const cryptDigest=async bytes=>crypto.createHash('sha256').update(bytes).digest();
function pngChunk(type,payload){
 const name=Buffer.from(type,'ascii'),head=Buffer.alloc(8),crc=Buffer.alloc(4);
 head.writeUInt32BE(payload.length,0);name.copy(head,4);
 crc.writeUInt32BE(cgCrc32(Buffer.concat([name,payload])),0);
 return Buffer.concat([head,payload,crc])
}

// The Node suite decodes actual compressed RGBA8 pixels instead of returning a
// mock 'valid' result. Runtime WebView2 uses createImageBitmap from the same
// production meDecodePngPixels function.
async function decodeRealPngPixels(bytes,width,height){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 let pos=8;const idats=[];
 while(pos+12<=bytes.length){
  const len=d.getUint32(pos),type=d.getUint32(pos+4);
  if(type===0x49444154)idats.push(Buffer.from(bytes.subarray(pos+8,pos+8+len)));
  if(type===0x49454e44)break;
  pos+=12+len
 }
 assert(idats.length>0,'Missing PNG IDAT');
 const expected=(1+width*4)*height;
 const decoded=zlib.inflateSync(Buffer.concat(idats),{maxOutputLength:expected+1});
 assert.equal(decoded.length,expected,'PNG decompression must produce complete scanlines');
}
const meAuditPanelZip=(file,digest,progress)=>meAuditPanelZipSource(file,digest,progress,decodeRealPngPixels);
const meAuditFigureZip=(file,digest,progress)=>meAuditFigureZipSource(file,digest,progress,decodeRealPngPixels);
const meAuditScientificZip=(file,digest,progress)=>meAuditScientificZipSource(file,digest,progress,decodeRealPngPixels);
function sourcePng(width=2,height=2,color=17){
 const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(width,0);ihdr.writeUInt32BE(height,4);ihdr[8]=8;ihdr[9]=6;
 const row=Buffer.alloc(1+width*4);for(let x=0;x<width;x++){row[1+4*x]=color;row[1+4*x+3]=255}
 const raw=Buffer.concat(Array.from({length:height},()=>row));
 return Uint8Array.from(Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),pngChunk('IHDR',ihdr),pngChunk('IDAT',zlib.deflateSync(raw)),pngChunk('IEND',Buffer.alloc(0))]))
}
function verifiedFixture(figure=sourcePng()){
 const sha=crypto.createHash('sha256').update(figure).digest('hex');
 const manifest={schema:'foamlens/scientific-panel-bundle/1',panels:[]},entries=[];
 const receipt={schema:'foamlens/scientific-figure-provenance/1',kind:'individual-panel',
   figure:{width:2,height:2},panels:[{key:'primary',caseName:'Fixture A',fieldName:'T',time:20,
     width:2,height:2,identity:{caseId:1,region:'metal',association:'volume',time:20},
     annotations:{scale:false,time:true,axes:false}}],
   image:{file:'figure.png',bytes:figure.byteLength,sha256:sha}};
 meBundleAddPanel(entries,manifest,{key:'primary'},0,[
  {name:'figure.png',data:figure},
  {name:'provenance.json',data:JSON.stringify(receipt,null,2)+'\n'},
  {name:'figure.png.sha256',data:sha+'  figure.png\n'}
 ]);
 manifest.panels[0].provenanceSha256=crypto.createHash('sha256').update(entries[1].data).digest('hex');
 return {manifest,entries,receipt,figure,sha,zip:()=>cgStoreZip([...entries,{name:'manifest.json',data:JSON.stringify(manifest,null,2)+'\n'}])}
}
async function auditRegressions(){
 const good=verifiedFixture();
 const report=await meAuditPanelZip(good.zip(),cryptDigest);
 assert.equal(report.schema,'foamlens/local-figure-integrity-audit/1');
 assert.equal(report.panelCount,1);assert.equal(report.panels[0].time,20);
 assert.equal(report.panels[0].sha256,good.sha);
 assert.equal(report.panels[0].width,2);
 console.log('✓ actual FoamLens ZIP writer and independent SHA-256/PNG verifier roundtrip');
 const zip=good.zip();
 assert.equal(meZipStoredEntries(zip).size,4);
 const corrupted=zip.slice();corrupted[30+Buffer.byteLength('panels/01-primary/figure.png')+2]^=1;
 await assert.rejects(meAuditPanelZip(corrupted,cryptDigest),/ZIP CRC mismatch/);
 console.log('✓ edited ZIP payload rejected despite intact manifest');
 const wrong=verifiedFixture();
 wrong.entries[0].data=sourcePng(2,2,99);
 await assert.rejects(meAuditPanelZip(wrong.zip(),cryptDigest),/SHA-256 mismatch/);
 console.log('✓ independently valid PNG substitution rejected cryptographically');

 const hd=Buffer.alloc(13);hd.writeUInt32BE(2,0);hd.writeUInt32BE(2,4);hd[8]=8;hd[9]=6;
 const unreadable=Uint8Array.from(Buffer.concat([
  Buffer.from([137,80,78,71,13,10,26,10]),
  pngChunk('IHDR',hd),pngChunk('IDAT',Buffer.from([1,2,3])),pngChunk('IEND',Buffer.alloc(0))
 ]));
 const badDeflate=verifiedFixture(unreadable);
 await assert.rejects(meAuditPanelZip(badDeflate.zip(),cryptDigest),/invalid|incorrect|unknown|header|end of file|unexpected/i);
 console.log('✓ structurally consistent, correctly hashed PNG with invalid compressed pixels cannot be exported');


 const alteredMetadata=verifiedFixture();
 const changed=JSON.parse(alteredMetadata.entries[1].data);
 changed.panels[0].identity.region='mold'; // Same PNG, altered scientific metadata.
 alteredMetadata.entries[1].data=JSON.stringify(changed,null,2)+'\n';
 await assert.rejects(meAuditPanelZip(alteredMetadata.zip(),cryptDigest),/provenance SHA-256 mismatch/);
 console.log('✓ tampered region/association provenance rejected even when PNG is untouched');
 const oldBundle=verifiedFixture();delete oldBundle.manifest.panels[0].provenanceSha256;
 const oldReport=await meAuditPanelZip(oldBundle.zip(),cryptDigest);
 assert.equal(oldReport.panels[0].provenanceIntegrity,'legacy-unhashed');
 console.log('✓ older ZIP files are readable but explicitly flagged as metadata-unverified');

 const mismatch=verifiedFixture();mismatch.manifest.panels[0].fieldName='U';
 await assert.rejects(meAuditPanelZip(mismatch.zip(),cryptDigest),/receipt\/manifest mismatch/);
 console.log('✓ wrong field identity rejected despite valid ZIP CRC');
 const absent=verifiedFixture();
 absent.entries.splice(2,1);
 await assert.rejects(meAuditPanelZip(absent.zip(),cryptDigest),/incomplete scientific panel manifest/);
 console.log('✓ missing selected panel evidence rejected');
 const compressed=zip.slice();compressed[8]=8;
 await assert.rejects(meAuditPanelZip(compressed,cryptDigest),/local and central headers disagree|unsupported compression/);
 console.log('✓ unsupported compression cannot silently bypass verification');
 const truncated=zip.slice(0,-7);
 await assert.rejects(meAuditPanelZip(truncated,cryptDigest),/ZIP directory/);
 console.log('✓ truncated archive rejected');
 const misleading=verifiedFixture();misleading.manifest.panels[0].width=3;
 await assert.rejects(meAuditPanelZip(misleading.zip(),cryptDigest),/receipt\/manifest mismatch/);
 console.log('✓ silent resizing denied');
 const badPath=verifiedFixture();badPath.entries[0].name='panels/../figure.png';
 assert.throws(()=>badPath.zip(),/Unsafe or duplicate ZIP path/);
 console.log('✓ original writer rejects traversal before ZIP publication');
 assert(source.includes('id="meZipAuditInput"')&&source.includes("verifyPanelZip:meAuditScientificZip")&&source.includes('id="meZipAuditSave"'));
 assert(source.includes('manifest.panels[manifest.panels.length-1].provenanceSha256=')&&source.includes("provenanceIntegrity='legacy-unhashed'")&&source.includes('decodeImage(pixels,dims.width,dims.height)'));
 // The order of validation versus download is exercised by the real
 // meExportPanelBundle() function below, never inferred from source substrings.

 console.log('✓ bilingual local ZIP picker, report download and public API registered');
 console.log('FoamLens HD local ZIP verifier regressions PASS: 13 source, corruption, pixel-decode and legacy-provenance cases');
}

const clockStart=source.indexOf('/* FOAMLENS_MULTIPANEL_TIME_CONSISTENCY_START */');
const clockEnd=source.indexOf('/* FOAMLENS_MULTIPANEL_TIME_CONSISTENCY_END */',clockStart);
assert(clockStart>=0&&clockEnd>clockStart,'Real contextual time policy must exist');
const clock=new Function('meUi',source.slice(clockStart,clockEnd)+
 ';return {mePanelTimeEvidence,meRequirePanelTimeMatch}')((en)=>en);
const field=(key,time)=>({key,type:'3d',time}),plot={key:'plot',type:'plot',time:NaN};
test('same physical time across two cases is accepted, plot clock does not become CFD frame',()=>{
 const e=clock.meRequirePanelTimeMatch([field('primary',20),field('view2',20),plot],true);
 assert.equal(e.status,'matched');assert.deepEqual(e.times,[20]);assert.equal(e.plotPanels,1)
});
test('different physical time refuses strict multi-case figure without altering data',()=>{
 const sources=[field('primary',20),field('view2',20.00001)];
 assert.equal(clock.mePanelTimeEvidence(sources).status,'mixed');
 assert.throws(()=>clock.meRequirePanelTimeMatch(sources,true),/exact physical time/);
 assert.doesNotThrow(()=>clock.meRequirePanelTimeMatch(sources,false));
 assert.deepEqual(sources.map(x=>x.time),[20,20.00001])
});
test('unknown time fails closed under strict multi-3D but does not prohibit one field panel',()=>{
 assert.throws(()=>clock.meRequirePanelTimeMatch([field('primary',20),field('view2',NaN)],true),/exact physical time/);
 assert.doesNotThrow(()=>clock.meRequirePanelTimeMatch([field('primary',NaN),plot],true));
});
test('time constraint is wired to ZIP, composite, separate and visible bilingual controls',()=>{
 assert(source.includes('id="meMultiRequireTime"')&&source.includes('id="meMultiTimeEvidence"'));
 assert(source.includes("document.getElementById('meSourceList').addEventListener('change',meRefreshTimeEvidence)"));
 assert(source.match(/meRequirePanelTimeMatch\(sources,meTimePolicy\(\)\)/g)?.length>=3)
});


// Execute the production transaction with in-memory pixels and the production
// ZIP writer/verifier. This guards behavior instead of spelling/statement order.
async function exportTransactionRegressions(){
 const begin=source.indexOf('async function meExportPanelBundle(){');
 const end=source.indexOf('async function meExportPanels(){',begin);
 assert(begin>=0&&end>begin,'Actual export transaction must be discoverable');
 const action=source.slice(begin,end),harness=[
  'let meExportBusy=false,mePhotoBusy=false,meZipAuditBusy=Boolean(deps.auditBusy);',
  'let mePanelBundleActive=false,mePanelBundleCancelled=false,meLastZipAudit=null;',
  'const meScientificTransactionBusy=()=>meExportBusy||mePhotoBusy||meZipAuditBusy;',
  'const meOtherScientificBusy=()=>false;',
  'const meSetExportBusy=value=>{meExportBusy=value};',
  'const meUi=(en)=>en;',
  'const meSelectedSources=()=>[{key:"primary",time:20,type:"3d"}];',
  'const meRequirePanelTimeMatch=()=>{};',
  'const meTimePolicy=()=>false;',
  'const meFreezeFigureSources=()=>()=>{};',
  'const meMultiFlags=()=>({scale:false,time:true,axes:false});',
  'const mePreset=()=>({key:"thesis",w:2400,h:1600});',
  'const meBuildIdentity=()=>"FoamLens synthetic transaction";',
  'const meComposeTransaction=async()=>({canvas:{width:2,height:2},receipts:[],title:"fixture",layout:{cols:1,rows:1}});',
  'const meFigureReceipt=()=>deps.receipt;',
  'const meEncodeFigurePng=async()=>new Blob([deps.png],{type:"image/png"});',
  'const meScientificArchiveEntries=async()=>deps.records;',
  'const meBundleRecordBytes=deps.recordBytes,meBundleBudgetBytes=deps.budget;',
  'const meBundleAddPanel=deps.addPanel,meBundleAbortIfRequested=deps.abort;',
  'const meReleaseRaster=()=>{};',
  'const cgStoreZip=deps.storeZip;',
  'const cgDownloadZip=(name,bytes)=>{deps.events.push("download");deps.zip=bytes};',
  'const meAuditPanelZip=async (...args)=>{deps.events.push("audit");if(deps.rejectAudit)throw Error("real audit rejected archive");return deps.audit(...args)};',
  'const meStatus=(msg)=>{if(deps.cancelAtStatus&&String(msg).includes(deps.cancelAtStatus))mePanelBundleCancelled=true};',
  'const document={getElementById:id=>({value:null,disabled:true,hidden:true,textContent:""})};',
  action,
  'return {run:meExportPanelBundle,state:()=>({active:mePanelBundleActive,busy:meExportBusy,receipt:meLastZipAudit})};'
 ].join('\n');
 const factory=new Function('deps',harness);
 const make=()=>{const f=verifiedFixture();return{
  events:[],png:f.figure,receipt:f.receipt,
  records:f.entries.map(x=>({name:x.name.split('/').at(-1),data:x.data})),
  budget:meBundleBudgetBytes,recordBytes:meBundleRecordBytes,
  addPanel:meBundleAddPanel,abort:meBundleAbortIfRequested,storeZip:cgStoreZip,
  audit:meAuditPanelZip
 }};
 const good=make(),app=factory(good);
 await app.run();
 assert.deepEqual(good.events,['audit','download']);
 assert(good.zip instanceof Uint8Array);
 assert.equal(app.state().busy,false);assert.equal(app.state().active,false);
 assert.equal(app.state().receipt.panelCount,1);
 console.log('✓ actual ZIP transaction audits before publishing and releases busy state');

 const rejected=make();rejected.rejectAudit=true;
 await factory(rejected).run();assert.deepEqual(rejected.events,['audit']);
 assert.equal(rejected.zip,undefined);
 console.log('✓ full archive verifier can fail closed without any download');

 const cancelled=make();cancelled.cancelAtStatus='Preparing verified ZIP panel';
 await factory(cancelled).run();assert.deepEqual(cancelled.events,[]);
 assert.equal(cancelled.zip,undefined);
 console.log('✓ cancellation during capture makes no ZIP available');

 const occupied=make();occupied.auditBusy=true;
 await factory(occupied).run();assert.deepEqual(occupied.events,[]);
 console.log('✓ importer/export shared transaction lock prevents overlapping actions');

 console.log('FoamLens real scientific ZIP export transaction PASS: 4 behavior cases');
}


function verifiedSingleFigure(kind='photo'){
 const f=verifiedFixture(),receipt={...f.receipt,kind,image:{...f.receipt.image,mime:'image/png'}};
 const entries=[
  {name:'figure.png',data:f.figure},
  {name:'provenance.json',data:JSON.stringify(receipt,null,2)+'\n'},
  {name:'figure.png.sha256',data:f.sha+'  figure.png\n'}
 ];
 const provenanceHash=crypto.createHash('sha256').update(entries[1].data).digest('hex');
 entries.push({name:'provenance.json.sha256',data:provenanceHash+'  provenance.json\n'});
 return {entries,receipt,sha:f.sha,zip:()=>cgStoreZip(entries)}
}
async function singleFigureRegressions(){
 for(const kind of ['photo','multipanel','individual-panel']){
  const fixture=verifiedSingleFigure(kind),report=await meAuditScientificZip(fixture.zip(),cryptDigest);
  assert.equal(report.figureKind,kind);
  assert.equal(report.provenanceIntegrity,'sha256-verified');
  assert.equal(report.panelCount,1);
  assert.equal(report.panels[0].width,2);
 }
 console.log('✓ photo, composition and individual archives use the production ZIP reader and decoded PNG verifier');

 const composed=verifiedSingleFigure('multipanel'),large=sourcePng(4,4);
 const largeHash=crypto.createHash('sha256').update(large).digest('hex');
 const composedReceipt=JSON.parse(composed.entries[1].data);
 composedReceipt.figure.width=4;composedReceipt.figure.height=4;
 composedReceipt.image.bytes=large.length;composedReceipt.image.sha256=largeHash;
 composedReceipt.panels.push({...composedReceipt.panels[0],key:'view2',caseName:'Fixture B'});
 composed.entries[0].data=large;
 composed.entries[1].data=JSON.stringify(composedReceipt,null,2)+'\n';
 composed.entries[2].data=largeHash+'  figure.png\n';
 composed.entries[3].data=crypto.createHash('sha256').update(composed.entries[1].data).digest('hex')+'  provenance.json\n';
 const compositionAudit=await meAuditFigureZip(composed.zip(),cryptDigest);
 assert.equal(compositionAudit.figure.width,4);
 assert.equal(compositionAudit.panelCount,2);
 assert.equal(compositionAudit.panels[0].width,2);
 assert.equal(compositionAudit.panels[1].composedFigureWidth,4);
 console.log('✓ multi-case composition reports original per-panel capture dimensions separately from full output pixels');

 const fixture=verifiedSingleFigure('photo');
 const tampered=verifiedSingleFigure();
 const receipt=JSON.parse(tampered.entries[1].data);receipt.panels[0].identity.region='other';
 tampered.entries[1].data=JSON.stringify(receipt,null,2)+'\n';
 await assert.rejects(meAuditFigureZip(tampered.zip(),cryptDigest),/provenance SHA-256 mismatch/);
 console.log('✓ single photo can never hide a changed numerical source region behind a valid ZIP CRC');
 const legacy=verifiedSingleFigure();legacy.entries.pop();
 const report=await meAuditScientificZip(legacy.zip(),cryptDigest);
 assert.equal(report.provenanceIntegrity,'legacy-unhashed');
 console.log('✓ legacy single-photo archives open with explicit unhashed provenance label');
 const truncated=fixture.zip().slice(0,-9);
 await assert.rejects(meAuditScientificZip(truncated,cryptDigest),/ZIP directory/);
 console.log('✓ truncated photo ZIP rejected before any image is displayed');
 const badImage=verifiedSingleFigure();
 badImage.entries[0].data=sourcePng(2,2,19);
 await assert.rejects(meAuditFigureZip(badImage.zip(),cryptDigest),/PNG SHA-256 mismatch/);
 console.log('✓ photo PNG substitution rejected independently of ZIP CRC');
 const conflicting=verifiedSingleFigure();
 conflicting.entries.push({name:'unexpected.txt',data:'hidden'});
 await assert.rejects(meAuditFigureZip(conflicting.zip(),cryptDigest),/Invalid original scientific figure ZIP/);
 console.log('✓ undeclared extra entry rejects figure package rather than silently including it');
 console.log('FoamLens scientific figure ZIP audit PASS: 6 behavior groups');
}

// All downloadable PNGs (including no-provenance plain images) must decode
// after any PNG print-density metadata has been injected. Exercise original
// meEncodeFigurePng instead of asserting a fragile statement substring.
async function finalPngEncodingRegressions(){
 const begin=source.indexOf('async function meEncodeFigurePng(canvas,printDpi=null){');
 const end=source.indexOf('async function meCapturePhoto(',begin);
 assert(begin>=0&&end>begin,'Production HD raster encoder missing');
 const original=source.slice(begin,end);
 let decoded=0,verified=0,metadataApplied=0,events=[];
 const encoder=new Function('meVerifyPngBlob','meApplyPrintDensity','meDecodePngBlob',original+
   ';return meEncodeFigurePng')(
  async(blob,w,h)=>{
   verified++;events.push('CRC');assert.deepEqual(mePngDimensions(new Uint8Array(await blob.arrayBuffer())),{width:w,height:h});
  },
  async(blob,dpi)=>{metadataApplied++;events.push('density');assert.equal(dpi,300);return blob},
  async(blob,w,h)=>{
   decoded++;events.push('pixels');
   await decodeRealPngPixels(new Uint8Array(await blob.arrayBuffer()),w,h)
  }
 );
 const png=sourcePng(2,2),canvas={width:2,height:2,toBlob:cb=>cb(new Blob([png],{type:'image/png'}))};
 const out=await encoder(canvas,300);
 assert.equal(out.type,'image/png');assert.deepEqual(events,['density','CRC','pixels']);
 assert.equal(decoded,1);assert.equal(verified,1);assert.equal(metadataApplied,1);
 console.log('✓ real PNG encode transaction validates final print-density-modified bytes and decompressed pixels');
 const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(2,0);ihdr.writeUInt32BE(2,4);ihdr[8]=8;ihdr[9]=6;
 const bad=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),
  pngChunk('IHDR',ihdr),pngChunk('IDAT',Buffer.from([1,2,3])),pngChunk('IEND',Buffer.alloc(0))]);
 const badCanvas={width:2,height:2,toBlob:cb=>cb(new Blob([bad],{type:'image/png'}))};
 await assert.rejects(encoder(badCanvas,300));
 console.log('✓ plain PNG with valid chunk CRC but corrupt compressed payload fails before download');
}

async function singleFigureDownloadRegressions(){
 // Execute the complete original ZIP build, audit and dispatch transaction.
 // Isolating only the final wrapper dropped its required production builder.
 const start=source.indexOf('async function meBuildScientificArchive(');
 const download=source.indexOf('async function meDownloadScientificArchive(',start);
 const end=source.indexOf('// Check the browser encoder',download);
 assert(start>=0&&download>start&&end>download,
   'Production ZIP builder and final audited source-guarded dispatch are required');
 const snippet=source.slice(start,end);
 const code=[
  'const meUi=en=>en, cgStoreZip=deps.storeZip;',
  'const meScientificArchiveEntries=async()=>deps.records;',
  'const cgDownloadZip=(name,zip)=>{deps.events.push("download");deps.zip=zip};',
  'const meAuditFigureZip=async (...args)=>{deps.events.push("audit");if(deps.failAudit)throw Error("invalid image");return deps.audit(...args)};',
  snippet,
  'return meDownloadScientificArchive'
 ].join('\n');
 const instantiate=new Function('deps',code);
 const make=()=>{const f=verifiedSingleFigure();return {
  events:[],records:f.entries.slice(0,3),storeZip:cgStoreZip,audit:meAuditFigureZip,receipt:f.receipt,png:f.entries[0].data
 }};
 const success=make();
 await instantiate(success)(new Blob([success.png],{type:'image/png'}),'figure.png',success.receipt);
 assert.deepEqual(success.events,['audit','download']);
 const audited=await meAuditScientificZip(success.zip,cryptDigest);
 assert.equal(audited.provenanceIntegrity,'sha256-verified');
 console.log('✓ production photo ZIP download occurs only after independent full PNG and provenance audit');
 const refused=make();refused.failAudit=true;
 await assert.rejects(instantiate(refused)(new Blob([refused.png],{type:'image/png'}),'figure.png',refused.receipt),/invalid image/);
 assert.deepEqual(refused.events,['audit']);
 assert.equal(refused.zip,undefined);
 console.log('✓ original single-figure export refuses download when image decoding/integrity fails');
}

auditRegressions().then(exportTransactionRegressions).then(singleFigureRegressions).then(singleFigureDownloadRegressions).then(finalPngEncodingRegressions).catch(error=>{console.error(error);process.exitCode=1});
