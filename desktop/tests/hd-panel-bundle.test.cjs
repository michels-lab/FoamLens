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
async function panelArchiveClockCoherenceRegressions(){
 // Actual source panel-bundle writer, rebuilt ZIP CRC and independently
 // rehashed provenance manifest; these are not tests of trivial file damage.
 const sealed=mutate=>{
  const f=verifiedFixture(),m=JSON.parse(f.entries[1].data);
  m.panels[0].type='3d';m.panels[0].component='value';
  m.panels[0].annotations={scale:true,time:true,axes:true,scales:[
   {region:'metal',field:'T',component:'value',unit:'K',time:20,min:280,max:900,palette:'viridis'}]};
  mutate(m);
  f.entries[1].data=JSON.stringify(m,null,2)+'\n';
  f.manifest.panels[0].provenanceSha256=crypto.createHash('sha256').update(f.entries[1].data).digest('hex');
  return f.zip()
 };
 const verified=await meAuditPanelZip(sealed(()=>{}),cryptDigest);
 assert.equal(verified.panels[0].recordedColorScales[0].time,20);
 for(const [label,mutate,expected] of [
  ['relabelled original frame',m=>{m.panels[0].identity.time=21},/identity physical time/],
  ['false primary scale frame',m=>{m.panels[0].annotations.scales[0].time=21},/primary color-scale time/],
  ['field relabelled independently of scale',m=>{m.panels[0].annotations.scales[0].field='Ux'},/primary color-scale field\/component/],
  ['vector component relabelled',m=>{m.panels[0].annotations.scales[0].component='z'},/primary color-scale field\/component/],
  ['duplicate source scale',m=>{m.panels[0].annotations.scales.push({...m.panels[0].annotations.scales[0]})},/Duplicate original scientific color-scale/]
 ])await assert.rejects(meAuditPanelZip(sealed(mutate),cryptDigest),expected,label);
 const secondary=sealed(m=>m.panels[0].annotations.scales.push({
  region:'mold',field:'T',component:'value',unit:'K',time:18,min:320,max:700,palette:'turbo'}));
 const ok=await meAuditPanelZip(secondary,cryptDigest);
 assert.equal(ok.panels[0].recordedColorScales[1].time,18,
  'Independent secondary-region clock must not be silently conformed to primary');
 // The bundled-panel ZIP auditor must enforce the SAME source rules as
 // photo/composition ZIPs, not merely check the manifest SHA-256.
 await assert.rejects(meAuditPanelZip(sealed(m=>{
  m.panels[0].annotations.time=false;delete m.panels[0].identity.time
 }),cryptDigest),/Original field identity physical time/,
 'A disabled time caption cannot hide missing physical time in a panel bundle');
 await assert.rejects(meAuditPanelZip(sealed(m=>{
  m.panels[0].identity.vector={source:'U',time:21,glyphVertices:60,
   lineVertices:30,loaded:true,pending:false}
 }),cryptDigest),/vector or streamline/,
 'A SHA-consistent panel bundle cannot carry a stale streamlines source');
 const realVectors=await meAuditPanelZip(sealed(m=>{
  m.panels[0].identity.vector={source:'U:vector',time:20,glyphVertices:60,
   lineVertices:30,loaded:true,pending:false}
 }),cryptDigest);
 assert.equal(realVectors.panels[0].vectorEvidence,'source-recorded');
 // Difference panel manifest keys are sourced from the actual view, not a
 // user-editable title. Preserve both clocks and the derived scalar palette.
 const diff=sealed(m=>{
  m.panels[0].key='difference';m.panels[0].type='difference';
  m.panels[0].identity={primary:{caseId:'B13',region:'metal',time:20},
   comparison:{caseId:'C13',region:'metal',time:20},mode:'signed'};
  m.panels[0].annotations.scales[0].region='';
  m.panels[0].annotations.scales[0].palette='coolwarm';
 });
 // A genuine bundle writer would also update its manifest key, so a
 // hand-modified receipt alone must fail even with its SHA recalculated.
 await assert.rejects(meAuditPanelZip(diff,cryptDigest),/receipt\/manifest mismatch/);
 console.log('✓ original SHA-bound panel bundle rejects fake original source times and accepts independent regions');
}
async function singleFigureRegressions(){
 // A SHA sidecar is NOT a physical-value validator. Rehashing a malformed
 // internally consistent claim must still fail its original scientific contract.
 const receiptFixture=verifiedSingleFigure('photo');
 const scientific=JSON.parse(receiptFixture.entries[1].data);
 scientific.panels[0].component='value';
 scientific.panels[0].dimensions='[0 0 0 1 0 0 0]';
 scientific.panels[0].annotations={scale:true,time:true,axes:true,
  scales:[{region:'metal',field:'T',component:'value',unit:'K',
   time:20,min:280,max:900,palette:'viridis'}]};
 const rehash=payload=>{
  const content=JSON.stringify(payload,null,2)+'\n';
  receiptFixture.entries[1].data=content;
  receiptFixture.entries[3].data=crypto.createHash('sha256').update(content).digest('hex')+'  provenance.json\n'
 };
 rehash(scientific);
 const correct=await meAuditScientificZip(receiptFixture.zip(),cryptDigest);
 assert.equal(correct.panels[0].sourceRegion,'metal');
 assert.equal(correct.panels[0].component,'value');
 assert.equal(correct.panels[0].recordedColorScales[0].unit,'K');
 assert.equal(correct.panels[0].recordedColorScales[0].min,280);
 assert.equal(correct.panels[0].recordedColorScales[0].max,900);
 scientific.panels[0].annotations.scales[0].min=901;
 rehash(scientific);
 await assert.rejects(meAuditScientificZip(receiptFixture.zip(),cryptDigest),
  /Invalid recorded scientific color scale/);
 scientific.panels[0].annotations.scales[0].min=280;
 scientific.panels[0].annotations.scale=false;
 rehash(scientific);
 await assert.rejects(meAuditScientificZip(receiptFixture.zip(),cryptDigest),
  /color-scale evidence does not match annotation flags/);
 console.log('✓ archived scale units/ranges/region are preserved, impossible self-hashed claims rejected');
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

 // Recomputed SHA-256 proves only receipt integrity. Actual source time, scale
 // and panel layout must also be internally possible, or the verified ZIP
 // could falsely label a tesis figure from a different OpenFOAM frame.
 const scientificFixture=(kind,mutate)=>{
  const f=verifiedSingleFigure(kind),m=JSON.parse(f.entries[1].data);
  const p=m.panels[0];p.type='3d';p.component='value';
  p.annotations={scale:true,time:true,axes:true,scales:[
   {region:'metal',field:'T',component:'value',unit:'K',
    time:20,min:280,max:900,palette:'viridis'}]};
  mutate(m);
  f.entries[1].data=JSON.stringify(m,null,2)+'\n';
  f.entries[3].data=crypto.createHash('sha256').update(f.entries[1].data).digest('hex')+'  provenance.json\n';
  return f.zip()
 };
 for(const [name,mutate,pattern] of [
  ['field-clock drift',m=>{m.panels[0].identity.time=22},/identity physical time/],
  ['source time missing',m=>{m.panels[0].time=null},/time annotation.*finite physical source/],
  ['primary measured scale from wrong time',m=>{m.panels[0].annotations.scales[0].time=22},/primary color-scale time/],
  ['primary scale changes field',m=>{m.panels[0].annotations.scales[0].field='Ux'},/primary color-scale field\/component/],
  ['primary scale changes vector component',m=>{m.panels[0].annotations.scales[0].component='z'},/primary color-scale field\/component/],
  ['duplicated measured color scale',m=>{m.panels[0].annotations.scales.push({...m.panels[0].annotations.scales[0]})},/Duplicate original scientific color-scale/],
  ['photo claims extra independent case',m=>{m.panels.push({...m.panels[0],key:'view2'})},/Invalid original scientific figure ZIP/],
  ['captured viewport larger than PNG',m=>{m.panels[0].width=8},/Invalid original scientific figure ZIP/]
 ]){
  await assert.rejects(meAuditFigureZip(scientificFixture('photo',mutate),cryptDigest),pattern,name);
 }
 // Re-hash all metadata and ZIP CRCs: this is a scientific semantic audit,
 // not a checksum-mismatch test. The legacy verifier accepted these lies.
 const physicallyMissing=scientificFixture('photo',m=>{
  m.panels[0].annotations.time=false;
  delete m.panels[0].identity.time
 });
 await assert.rejects(meAuditFigureZip(physicallyMissing,cryptDigest),
  /Original field identity physical time/,
  'A hidden time overlay does not excuse a missing actual 3D source clock');
 await assert.rejects(meAuditFigureZip(scientificFixture('photo',m=>{
  m.panels[0].identity.caseId=null;
 }),cryptDigest),/Original field identity physical time or source/,
 'Even self-rehashed modern receipts must identify the loaded 3D case');
 await assert.rejects(meAuditFigureZip(scientificFixture('photo',m=>{
  m.panels[0].annotations.scales[0].palette='fabricated-palette';
 }),cryptDigest),/Invalid recorded scientific color scale/,
 'Self-rehashed 3D colorbar cannot claim a palette absent from the renderer');
 const withVectors=scientificFixture('photo',m=>{
  m.panels[0].identity.vector={source:'U:vector',time:20,glyphVertices:12,lineVertices:30,
   loaded:true,pending:false}
 });
 const vectorReport=await meAuditFigureZip(withVectors,cryptDigest);
 assert.equal(vectorReport.panels[0].vectorEvidence,'source-recorded');
 for(const [label,change] of [
  ['missing vector clock',v=>{v.time=null}],
  ['stale streamline clock',v=>{v.time=21}],
  ['unloaded vectors',v=>{v.loaded=false}],
  ['ghost source',v=>{v.source=''}],
  ['invalid glyph count',v=>{v.glyphVertices=-1}],
  ['concurrent unfinished vector',v=>{v.pending=true}]
 ]){
  await assert.rejects(meAuditFigureZip(scientificFixture('photo',m=>{
   m.panels[0].identity.vector={source:'U:vector',time:20,glyphVertices:12,
    lineVertices:30,loaded:true,pending:false};
   change(m.panels[0].identity.vector)
  }),cryptDigest),/vector|streamline/i,label)
 }
 console.log('✓ self-rehashed modern 3D source clocks, palette and vector/streamline time must be physically coherent');
 const differenceFixture=mutate=>scientificFixture('photo',m=>{
  const p=m.panels[0];
  p.key='difference';p.type='difference';
  p.identity={primary:{caseId:'B13',region:'metal',association:'volume',time:20},
   comparison:{caseId:'C13',region:'metal',association:'volume',time:20},mode:'signed'};
  p.annotations.scales[0].region='';
  p.annotations.scales[0].palette='coolwarm';
  mutate(p)
 });
 const differential=await meAuditFigureZip(differenceFixture(()=>{}),cryptDigest);
 assert.deepEqual(differential.panels[0].differenceSources,
  {primaryTime:20,comparisonTime:20,primaryTimeSupport:null,
   comparisonTimeSupport:null,mode:'signed'});
 for(const [label,change,pattern] of [
  ['A/B near but different source times',p=>{p.identity.comparison.time=21},/A-B difference source clocks/],
  ['missing original A source',p=>{p.identity.primary=null},/A-B difference source clocks/],
  ['unknown original difference operator',p=>{p.identity.mode='synthetic'},/A-B difference source clocks/],
  ['wrong difference palette',p=>{p.annotations.scales[0].palette='turbo'},/A-B difference color scale/],
  ['mismatched difference field',p=>{p.annotations.scales[0].field='Ux'},/A-B difference color scale/],
  ['fake independent-region difference colorbar',p=>{p.annotations.scales[0].region='mold'},/A-B difference color scale/],
  ['different colorbar clock',p=>{p.annotations.scales[0].time=22},/A-B difference color scale/]
 ]){
  await assert.rejects(meAuditFigureZip(differenceFixture(change),cryptDigest),pattern,label)
 }
 const absolute=await meAuditFigureZip(differenceFixture(p=>{
  p.identity.mode='absolute';p.annotations.scales[0].palette='turbo'
 }),cryptDigest);
 assert.equal(absolute.panels[0].differenceSources.mode,'absolute');
 const percent=await meAuditFigureZip(differenceFixture(p=>{
  p.identity.mode='percent';p.annotations.scales[0].unit='%'
 }),cryptDigest);
 assert.equal(percent.panels[0].differenceSources.mode,'percent');
 const originalBracket={effectiveTime:20,interpolated:true,exact:false,
  lowerTime:10,upperTime:30,weight:.5};
 const interpolated=await meAuditFigureZip(differenceFixture(p=>{
  p.identity.comparison.timeSupport={...originalBracket}
 }),cryptDigest);
 assert.deepEqual(interpolated.panels[0].differenceSources.comparisonTimeSupport,originalBracket,
  'A-B image must expose exactly which native OpenFOAM frames supported interpolated B');
 for(const [name,change] of [
  ['stale interpolation weight',s=>{s.weight=.8}],
  ['missing lower native source',s=>{s.lowerTime=null}],
  ['reversed source brackets',s=>{s.lowerTime=30;s.upperTime=10}],
  ['wrong displayed effective time',s=>{s.effectiveTime=22}],
  ['extrapolated lower/upper range',s=>{s.lowerTime=21;s.upperTime=25}],
  ['outside fractional support',s=>{s.weight=1.3}],
  ['claims exact interpolation simultaneously',s=>{s.exact=true}],
  ['pretends bracketed interpolation is native',s=>{
   s.interpolated=false;s.exact=true;s.lowerTime=10;s.upperTime=30
  }]
 ]){
  await assert.rejects(meAuditFigureZip(differenceFixture(p=>{
   p.identity.comparison.timeSupport={...originalBracket};
   change(p.identity.comparison.timeSupport)
  }),cryptDigest),/interpolated time support|bracket|weight/i,name)
 }
 const exact=await meAuditFigureZip(differenceFixture(p=>{
  p.identity.comparison.timeSupport={effectiveTime:20,interpolated:false,
   exact:true,lowerTime:20,upperTime:20,weight:0}
 }),cryptDigest);
 assert.equal(exact.panels[0].differenceSources.comparisonTimeSupport.interpolated,false);
 await assert.rejects(meAuditFigureZip(differenceFixture(p=>{
  p.identity.comparison.timeSupport={effectiveTime:20,interpolated:false,
   exact:true,lowerTime:10,upperTime:30,weight:.5}
 }),cryptDigest),/interpolated time support|bracket|weight/i,
 'A rehashed receipt cannot label a synthetic 10/30 bracket as one measured native 20 s sample');
 const interpolatedB=await meAuditFigureZip(scientificFixture('photo',p=>{
  p.panels[0].identity.timeSupport={...originalBracket}
 }),cryptDigest);
 assert.equal(interpolatedB.panels[0].timeSupport.weight,.5);
 console.log('✓ original A-B and independent Field B PNG receipts record non-extrapolated source brackets and reject rehashed fake interpolation');
 console.log('✓ self-rehashed A-B figure uses two valid clocks, original difference operation and consistent computed colorbar');
 const stripped=scientificFixture('photo',m=>{
  delete m.panels[0].annotations;
  m.panels[0].identity.time=99;
 });
 const qualified=await meAuditFigureZip(stripped,cryptDigest);
 assert.equal(qualified.panels[0].sourceClaims,'legacy-unverifiable',
  'A valid rehashed archive without original annotations cannot report checked physical source claims');
 const multiRegion=scientificFixture('photo',m=>{
  m.panels[0].annotations.scales.push({region:'mold',field:'T',component:'value',unit:'K',time:18,
   min:290,max:750,palette:'turbo'})
 });
 const verifiedMultiRegion=await meAuditFigureZip(multiRegion,cryptDigest);
 assert.equal(verifiedMultiRegion.panels[0].sourceClaims,'self-consistent-only');
 assert.equal(verifiedMultiRegion.panels[0].recordedColorScales.length,2);
 assert.equal(verifiedMultiRegion.panels[0].recordedColorScales[1].time,18,
  'A secondary OpenFOAM region with its own real source time remains valid');
 console.log('✓ origin and independently timed regions survive source-coherent PNG receipts; forged self-hashed claims fail');

 const writeStart=source.indexOf('function meReceiptRelativePath('),
  writeEnd=source.indexOf('// Verify chunk structure',writeStart);
 assert(writeStart>=0&&writeEnd>writeStart,'Production native figure receipt writer unavailable');
 const writer=new Function('mePrintDensity',source.slice(writeStart,writeEnd)+';return meFigureReceipt')(()=>null);
 const frame={key:'primary',capturedAt:'2026-12-14T00:00:00.000Z',width:2,height:2,
  caseName:'Synthetic B13',fieldName:'T',component:'value',time:20,
  identity:{caseId:'B13',region:'metal',association:'volume',time:22},
  annotations:{scale:false,time:true,axes:false,scales:[]}};
 assert.throws(()=>writer('photo',2,2,[frame]),/Captured physical time differs/,
  'Original native writer must refuse source frame drift before producing a receipt');
 frame.identity.time=20;
 assert.doesNotThrow(()=>writer('photo',2,2,[frame]));
 frame.identity.vector={source:'U:vector',time:20,glyphVertices:12,lineVertices:30,
  loaded:true,pending:false};
 const vectorReceipt=writer('photo',2,2,[frame]);
 assert.equal(vectorReceipt.panels[0].identity.vector.source,'U:vector');
 assert.equal(vectorReceipt.panels[0].identity.vector.lineVertices,30);
 frame.identity.vector.time=21;
 assert.throws(()=>writer('photo',2,2,[frame]),/vector\/streamline source/,
  'Native writer must refuse visually present streamlines from another physical frame');
 frame.identity.vector.time=20;
 frame.identity.timeSupport={effectiveTime:20,interpolated:true,exact:false,
  lowerTime:10,upperTime:30,weight:.5};
 assert.equal(writer('photo',2,2,[frame]).panels[0].identity.timeSupport.weight,.5);
 frame.identity.timeSupport.weight=.8;
 assert.throws(()=>writer('photo',2,2,[frame]),/interpolated source/,
  'Original writer cannot seal a false interpolation receipt even with valid image pixels');
 frame.identity.timeSupport.weight=.5;
 const diffFrame={...frame,key:'difference',identity:{
  primary:{caseId:'B13',region:'metal',association:'volume',time:20},
  comparison:{caseId:'C13',region:'metal',association:'volume',time:20},mode:'signed'}};
 assert.doesNotThrow(()=>writer('photo',2,2,[diffFrame]));
 diffFrame.identity.comparison.timeSupport={effectiveTime:20,interpolated:true,
  exact:false,lowerTime:10,upperTime:30,weight:.5};
 assert.doesNotThrow(()=>writer('photo',2,2,[diffFrame]));
 diffFrame.identity.comparison.timeSupport.weight=.2;
 assert.throws(()=>writer('photo',2,2,[diffFrame]),/interpolated source/,
  'Original A-B writer requires B original time interpolation to reproduce its effective frame');
 diffFrame.identity.comparison.timeSupport.weight=.5;
 diffFrame.identity.comparison.time=21;
 assert.throws(()=>writer('photo',2,2,[diffFrame]),/Captured A-B difference/,
  'Original writer must never seal invalid A-B frames before ZIP generation');
 diffFrame.identity.comparison.time=20;
 assert.throws(()=>writer('photo',4,4,[frame,{...frame,key:'view2'}]),/Invalid figure receipt/,
  'Original photo writer cannot claim two independently rendered panels');
 assert.doesNotThrow(()=>writer('multipanel',4,4,[frame,{...frame,key:'view2'}]));
 console.log('✓ same-failure native writer rejects mismatched captured clocks and impossible one-photo layouts');
 // Exercise the ACTUAL Field source snapshot. An interpolation-policy
 // change at unchanged displayed time and mesh must invalidate an in-flight
 // PNG transaction, even if the WebGL arrays have not yet been replaced.
 const fieldStart=source.indexOf('function meFieldIdentity(state){');
 const fieldEnd=source.indexOf('function meFieldIdentityForKey(',fieldStart);
 const freezeStart=source.indexOf('function meFigureSnapshot(');
 const freezeEnd=source.indexOf('function mePlotValueFingerprint(',freezeStart);
 assert(fieldStart>=0&&fieldEnd>fieldStart&&freezeStart>=0&&freezeEnd>freezeStart);
 const nativeIdentity=new Function(source.slice(fieldStart,fieldEnd)+';return meFieldIdentity')();
 const {meFigureSnapshot,meSameFigureSnapshot}=new Function('meFieldIdentity',
  source.slice(freezeStart,freezeEnd)+';return {meFigureSnapshot,meSameFigureSnapshot}')(nativeIdentity);
 const field={caseId:'C13',region:'metal',fieldStorage:'volume',time:20,
  sync:{time:20,interpolated:true,exact:false,lowerTime:10,upperTime:30,weight:.5},
  renderer:{vectorCount:0,lineCount:0},mesh:{original:true},fieldValues:new Float64Array([310,315])};
 assert.deepEqual(nativeIdentity(field).timeSupport,
  {effectiveTime:20,interpolated:true,exact:false,lowerTime:10,upperTime:30,weight:.5});
 const before=meFigureSnapshot(null,1,{},null,field,[]);
 field.sync.weight=.8;
 const after=meFigureSnapshot(null,1,{},null,field,[]);
 assert.equal(meSameFigureSnapshot(before,after),false,
  'Changing only interpolation support must invalidate an in-flight original PNG source');
 field.sync.weight=.5;
 assert.equal(meSameFigureSnapshot(before,meFigureSnapshot(null,1,{},null,field,[])),true);
 console.log('✓ frozen original screenshot rejects interpolation-policy drift at unchanged effective physical time');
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

// Production content router: the same original ZIP reader and figure/panel
// validators, and the separate original scientific-time frame verifier.
async function originalScientificZipDialogRegressions(){
 const start=source.indexOf('async function meVerifySelectedScientificZips(files){');
 const end=source.indexOf('// A Ribbon route should open',start);
 assert(start>=0&&end>start,'Production unified offline audit dialog must exist');
 const events=[],status={textContent:''},save={hidden:true,disabled:true},
  input={disabled:false},nodes={meZipAuditStatus:status,meZipAuditSave:save,meZipAuditInput:input};
 let pending=null,audits=0;
 const args={
  document:{getElementById:id=>nodes[id]||null},
  audit:()=>{audits++;return new Promise((resolve,reject)=>{pending={resolve,reject}})},
  redraw:()=>events.push('readiness'),
  idle:()=>false
 };
 const make=new Function('deps',[
  'let mePhotoBusy=false,meExportBusy=false,meZipAuditBusy=false,meLastZipAudit=null;',
  'const meScientificTransactionBusy=()=>mePhotoBusy||meExportBusy||meZipAuditBusy;',
  'const meOtherScientificBusy=deps.idle,meRefreshScientificRibbon=deps.redraw;',
  'const meUi=en=>en,document=deps.document;',
  'const meDecodePngPixels=async()=>{};',
  'const meAuditSelectedScientificArchives=deps.audit;',
  source.slice(start,end),
  'return {run:meVerifySelectedScientificZips,state:()=>({busy:meZipAuditBusy,receipt:meLastZipAudit})};'
 ].join('\n'));
 const app=make(args),files=[new Blob(['original fixture'],{type:'application/zip'})];
 const task=app.run(files);
 assert.equal(app.state().busy,true);assert.equal(input.disabled,true);
 assert.equal(save.disabled,true);assert.equal(audits,1);
 await app.run(files);
 assert.equal(audits,1,'Concurrent user re-entry must not audit a second archive');
 pending.resolve({kind:'figure',panelCount:1,panels:[{key:'primary',
  caseName:'Synthetic A',fieldName:'T',time:20,width:2,height:2,provenanceIntegrity:'sha256-verified',
  recordedColorScales:[{region:'metal',field:'T',unit:'K',time:20,min:280,max:900}]}]});
 await task;
 assert.equal(app.state().busy,false);assert.equal(input.disabled,false);
 assert.equal(save.disabled,false);assert.equal(save.hidden,false);
 assert.match(status.textContent,/Synthetic A/);
 assert.match(status.textContent,/280…900/);
 assert.match(status.textContent,/\[K\]/,
  'Audit must display source-recorded physical units, not only a generic PNG success message');
 const task2=app.run(files);
 assert.equal(save.disabled,true);assert.equal(app.state().receipt,null);
 pending.reject(Error('Original ZIP SHA mismatch'));
 await task2;
 assert.equal(app.state().busy,false);assert.equal(input.disabled,false);
 assert.equal(save.disabled,true);assert.equal(save.hidden,true);
 assert.match(status.textContent,/verification failed.*SHA mismatch/i);
 const finishedSequence=app.run(files);
 pending.resolve({kind:'time-sequence',complete:true,verifiedFrames:12,expectedFrames:12,
  verifiedParts:3,originalStart:0,originalEnd:220});
 await finishedSequence;
 assert.equal(save.disabled,false);assert.equal(save.hidden,false);
 assert.match(status.textContent,/t=0…220 s/,
  'Multipart ZIP audit must display verified original physical bounds instead of undefined');
 assert(!status.textContent.includes('undefined'),'No fabricated or missing time label is allowed');
 const legacyAudit=app.run(files);
 pending.resolve({kind:'figure',panelCount:1,panels:[{key:'primary',caseName:'Legacy A',
  fieldName:'T',time:null,width:2,height:2,sourceClaims:'legacy-unverifiable',
  provenanceIntegrity:'sha256-verified',recordedColorScales:[]}]});
 await legacyAudit;
 assert.match(status.textContent,/lacks original source annotations/,
  'The original UI must warn that even a self-hashed ZIP without annotations has unverifiable physics claims');
 assert(events.length>=6,'Ribbon readiness must update at start and end of each audit');
 console.log('✓ original ZIP UI locks concurrent audit, recovers and never offers failed integrity report');
 const close=source.match(/function meClose\(\)\{[^\n]+/);
 assert(close&&close[0].includes('if(meScientificTransactionBusy())return'),
  'Closing original dialog must not conceal active PNG/ZIP SHA and decoded-pixel verification');
 console.log('✓ scientific audit cannot silently disappear behind a closed dialog');
}

async function unifiedScientificZipRegressions(){
 const start=source.indexOf('function meScientificZipKind('),end=source.indexOf('let meZipAuditBusy=false',start);
 assert(start>=0&&end>start,'Original content-based scientific ZIP router unavailable');
 const dispatch=new Function('meZipStoredEntries','meBundleBudgetBytes','meAuditPanelZip',
  'meAuditFigureZip','meDecodePngPixels',source.slice(start,end)+
  ';return meAuditSelectedScientificArchives')(
  meZipStoredEntries,meBundleBudgetBytes,meAuditPanelZip,meAuditFigureZip,decodeRealPngPixels);
 for(const kind of ['photo','multipanel','individual-panel']){
  const zip=verifiedSingleFigure(kind).zip();
  const audit=await dispatch([new Blob([zip],{type:'application/zip'})],cryptDigest);
  assert.equal(audit.kind,'figure');assert.equal(audit.figureKind,kind);
  assert.equal(audit.panelCount,1);assert.equal(audit.provenanceIntegrity,'sha256-verified');
  assert.equal(audit.simulationValidated,false);
 }
 console.log('✓ universal original scientific reader dispatches all three photo/composite/individual formats');
 const fixture=verifiedFixture();
 const panelAudit=await dispatch([new Blob([fixture.zip()],{type:'application/zip'})],cryptDigest);
 assert.equal(panelAudit.kind,'panels');assert.equal(panelAudit.panelCount,1);
 console.log('✓ multi-case scientific panel ZIP retains original source-owned per-panel auditor');
 const frameManifest=JSON.stringify({schema:'foamlens/scientific-time-frame-sequence/1',frames:[]});
 const frameZip=cgStoreZip([{name:'manifest.json',data:frameManifest},
  {name:'manifest.json.sha256',data:'intentional dispatcher-only fixture'}]);
 const frame=new Blob([frameZip],{type:'application/zip'});
 let calls=0;const originalSequence=async(files,progress,digest)=>{
  calls++;assert.equal(typeof digest,'function');assert.equal(typeof progress,'function');
  return {complete:true,mode:files.length===1?'single':'batches',
   verifiedFrames:files.length,expectedFrames:files.length,verifiedParts:files.length,
   originalStart:0,originalEnd:20}
 };
 const one=await dispatch([frame],cryptDigest,()=>{},decodeRealPngPixels,originalSequence);
 assert.equal(one.kind,'time-sequence');assert.equal(one.verifiedParts,1);
 const two=await dispatch([frame,frame],cryptDigest,()=>{},decodeRealPngPixels,originalSequence);
 assert.equal(two.kind,'time-sequence');assert.equal(two.verifiedParts,2);
 assert.equal(calls,2,'A photo ZIP must not go through the physical-time frame path');
 console.log('✓ original time-sequence auditor owns single ZIP and chained multi-ZIP dispatch');
 await assert.rejects(dispatch([frame],cryptDigest),/sequence verifier unavailable/);
 await assert.rejects(dispatch([frame,frame],cryptDigest),/sequence verifier unavailable/);
 const incomplete=async()=>({complete:false,verifiedParts:0});
 await assert.rejects(dispatch([frame,frame],cryptDigest,()=>{},decodeRealPngPixels,incomplete),/Incomplete/);
 const unknown=cgStoreZip([{name:'manifest.json',data:JSON.stringify({schema:'unknown/scientific/0'})},
  {name:'manifest.json.sha256',data:'not scientific'}]);
 await assert.rejects(dispatch([new Blob([unknown])],cryptDigest),/Unsupported.*manifest schema/);
 let read=false;
 await assert.rejects(dispatch([{size:meBundleBudgetBytes+1,arrayBuffer:async()=>{read=true;throw Error('must not read')}}],
  cryptDigest),/budget/);
 assert.equal(read,false,'Oversize ZIP must be refused before reading any user file bytes');
 const bad=verifiedSingleFigure();bad.entries.push({name:'additional.txt',data:'unexpected'});
 await assert.rejects(dispatch([new Blob([bad.zip()])],cryptDigest),/Invalid original scientific figure ZIP/);
 console.log('✓ missing engine, incomplete chain, unknown schema, extra files and overbudget input fail closed');
 const uiStart=source.indexOf('function meOpenScientificVerifier(){');
 const uiEnd=source.indexOf('function meDownloadZipAudit(){',uiStart);
 assert(uiStart>=0&&uiEnd>uiStart);
 let opened=0,focused=0,scrolled=0,picked=0;
 const open=new Function('meOpen','document',source.slice(uiStart,uiEnd)+
  ';return meOpenScientificVerifier')(
  ()=>{opened++},{getElementById:()=>({scrollIntoView(){scrolled++},
   focus(){focused++},click(){picked++}})});
 assert.equal(open(),true);assert.deepEqual([opened,focused,scrolled,picked],[1,1,1,0]);
 assert(source.includes('id="meZipAuditInput" multiple'));
 console.log('✓ original case-free ZIP dialog focuses shared multi-file picker without triggering a download');
}

auditRegressions().then(exportTransactionRegressions).then(panelArchiveClockCoherenceRegressions).then(singleFigureRegressions).then(singleFigureDownloadRegressions).then(finalPngEncodingRegressions).then(unifiedScientificZipRegressions).then(originalScientificZipDialogRegressions).catch(error=>{console.error(error);process.exitCode=1});
