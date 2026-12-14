'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const {webcrypto}=require('node:crypto');
const directory=path.join(__dirname,'../src/FoamLensDesktop/frontend');
const source=fs.readFileSync(path.join(directory,'v35-scientific-frame-sequence.js'),'utf8');
const photo=fs.readFileSync(path.join(directory,'v16-multipanel-export.js'),'utf8');
const video=fs.readFileSync(path.join(directory,'v14-animation-export.js'),'utf8');
const originalShell=fs.readFileSync(path.join(directory,'index.html'),'utf8');
assert.doesNotThrow(()=>new Function(source));
const slice=(s,a,b)=>{const from=s.indexOf(a);assert(from>=0,a);const end=s.indexOf(b,from);assert(end>from,b);return s.slice(from,end)};
const pngFns=new Function(slice(photo,'const mePngCrcTable=','async function meScientificArchiveEntries')+
 ';return {mePngCrcUpdate,mePngChunk}')();
const verifyPng=new Function('mePngChunk','mePngCrcUpdate',
 slice(photo,'async function meVerifyPngBlob(','function meArchiveEnabled(')+
 ';return meVerifyPngBlob')(pngFns.mePngChunk,pngFns.mePngCrcUpdate);
const readZip=new Function('meBundleBudgetBytes','mePngCrcUpdate',
 slice(photo,'function meZipStoredEntries(','async function meDecodePngBlob(')+
 ';return meZipStoredEntries')(128*1024*1024,pngFns.mePngCrcUpdate);
const originalDimUnit=new Function(
 slice(originalShell,'function pmParseDimensions(','function pmDimensionsString(')+
 slice(originalShell,'function pmUnitFromDimensions(','function pmFieldDimensionInfo(')+
 ';return pmUnitFromDimensions')();
const digest=bytes=>webcrypto.subtle.digest('SHA-256',bytes);
const densityApi=new Function(slice(photo,'function mePrintDensity(','function mePrintDensityMarkup(')+
 ';return {mePrintDensity,meApplyPrintDensity,meVerifyPrintDensity,mePrintDensityLabel}')();

const crc=bytes=>(pngFns.mePngCrcUpdate(0xffffffff,bytes)^0xffffffff)>>>0;
// ZIP headers are little-endian; PNG IHDR/chunk lengths and CRC are network-order.
const u16=(buf,o,n)=>buf.writeUInt16LE(n,o),u32=(buf,o,n)=>buf.writeUInt32LE(n>>>0,o);
const png32=(buf,o,n)=>buf.writeUInt32BE(n>>>0,o);
function png(width=2,height=2){
 const chunk=(kind,data)=>{
  const type=Buffer.from(kind),buf=Buffer.alloc(12+data.length);
  png32(buf,0,data.length);type.copy(buf,4);data.copy(buf,8);png32(buf,8+data.length,crc(buf.subarray(4,8+data.length)));
  return buf
 };
 const ihdr=Buffer.alloc(13);png32(ihdr,0,width);png32(ihdr,4,height);ihdr[8]=8;ihdr[9]=6;
 const rows=[];for(let y=0;y<height;y++){rows.push(Buffer.from([0]));rows.push(Buffer.alloc(width*4,16+y))}
 return new Uint8Array(Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),
  chunk('IHDR',ihdr),chunk('IDAT',zlib.deflateSync(Buffer.concat(rows))),chunk('IEND',Buffer.alloc(0))]))
}
function zipStored(entries){
 const parts=[],directory=[];let offset=0;
 for(const entry of entries){
  const name=Buffer.from(entry.name,'ascii'),data=Buffer.from(
   typeof entry.data==='string'?Buffer.from(entry.data):entry.data);
  const hash=crc(data),local=Buffer.alloc(30),central=Buffer.alloc(46);
  u32(local,0,0x04034b50);u16(local,4,20);u32(local,14,hash);
  u32(local,18,data.length);u32(local,22,data.length);u16(local,26,name.length);
  parts.push(local,name,data);
  u32(central,0,0x02014b50);u16(central,4,20);u16(central,6,20);
  u32(central,16,hash);u32(central,20,data.length);u32(central,24,data.length);
  u16(central,28,name.length);u32(central,42,offset);directory.push(central,name);
  offset+=local.length+name.length+data.length
 }
 const directoryBytes=Buffer.concat(directory),eocd=Buffer.alloc(22);
 u32(eocd,0,0x06054b50);u16(eocd,8,entries.length);u16(eocd,10,entries.length);
 u32(eocd,12,directoryBytes.length);u32(eocd,16,offset);
 return new Uint8Array(Buffer.concat([...parts,directoryBytes,eocd]))
}
const freezeTimeCatalog=new Function('vaUi',slice(video,'function vaFreezeTimeCatalog(','function vaTimeSourceKey(')+';return vaFreezeTimeCatalog')(en=>en);
const core=source.slice(0,source.indexOf('sqInstall();'));
assert(core.length>10000,'Test exact original module, not a reproduced implementation');
function makeApi(overrides={}){
 const deps={
  meZipStoredEntries:readZip,meVerifyPngBlob:verifyPng,
  meDecodePngBlob:async()=>{},cgStoreZip:zipStored,cgDownloadZip:()=>{},
  meBundleBudgetBytes:128*1024*1024,
  mePrintDensity:densityApi.mePrintDensity,
  meVerifyPrintDensity:densityApi.meVerifyPrintDensity,
  mePrintDensityLabel:densityApi.mePrintDensityLabel,
  pmUnitFromDimensions:originalDimUnit,
  vaPublicIdentity:x=>x,
  vaPublicCaseId:x=>x,vaUi:en=>en,
  vaTimes:()=>[0,20],vaFreezeTimeCatalog:freezeTimeCatalog,...overrides};
 return new Function(...Object.keys(deps),core+
  ';return {sqSchema,sqHash,sqFile,sqPublicLabel,sqPublicFieldLabel,sqArchiveManifest,sqValidateManifest,sqAssembleArchive,sqAuditArchive,sqAuditSequenceParts,sqVerifySelectedParts,sqBatchLimit,sqBatchFrameCost,sqBatchBaseCost,sqBuildPartManifest,sqExportFrames,sqSnapshotControls,sqCheckControls,sqCountTimeBases,sqCombineTimeBases,sqTimeBasisNote,sqBatchDownloadName,sqArchiveRegionChoices}')(
  ...Object.values(deps))
}
async function specimen(){
 const api=makeApi();
 const times=[0,20],pngs=times.map(()=>png()),selected={start:0,end:1,step:1,total:2,requestedStart:0,requestedEnd:20};
 const views=[{key:'primary',caseName:'B13',fieldName:'T',component:'value',dimensions:'[0 0 0 1 0 0 0]',
  identity:{caseId:'B13',region:'metal',association:'volume'}}];
 const manifest=api.sqArchiveManifest(selected,2,2,{scale:true,time:true,axes:false},views),entries=[];
 for(let i=0;i<times.length;i++){
  const data=pngs[i],file=api.sqFile(i);
  entries.push({name:file,data});
  manifest.frames.push({frameIndex:i,catalogIndex:i,physicalTime:times[i],
   image:{file,bytes:data.byteLength,sha256:await api.sqHash(data,digest)},
   source:{physicalTime:times[i],caseId:'B13',regions:[{region:'metal',visible:true,state:'field',field:'T',sourceTime:times[i],dimensions:'[0 0 0 1 0 0 0]',opacity:1}]},
   views:[{...structuredClone(manifest.views[0]),renderedTime:times[i],sourceTime:times[i],
     timeSupport:{basis:'native',sourceTime:times[i],renderedTime:times[i],sourceTimes:[times[i]],targetTime:times[i],delta:0,independent:false},
     paintedLegends:[],physicalAxes:false}]})
 }
 return {api,entries,manifest}
}
test('valid original t=0 and t=20 have distinct exact PNG sample indices and no silent omission',async()=>{
 const {api,entries,manifest}=await specimen();
 const result=await api.sqAssembleArchive(entries,manifest,digest);
 assert.equal(result.audit.frameCount,2);
 assert.equal(result.audit.originalStart,0);
 assert.equal(result.audit.originalEnd,20);
 assert.equal(result.audit.simulationValidated,false);
 assert.deepEqual([...readZip(result.zip).keys()],[
  'frames/frame_000001.png','frames/frame_000002.png','manifest.json','manifest.json.sha256']);
});
test('invalid physical time is never converted to 0; index/time and original view order are strict',async()=>{
 const {api,manifest}=await specimen();
 for(const bad of [null,'',undefined,NaN,Infinity]){
  const item=structuredClone(manifest);item.frames[0].physicalTime=bad;
  assert.throws(()=>api.sqValidateManifest(item),/frame time/);
 }
 for(const edit of [
  m=>{m.frames[1].physicalTime=0},
  m=>{m.frames[1].catalogIndex=0},
  m=>{m.frames[1].catalogIndex=3},
  m=>{m.timeSelection.requestedStart=999},
  m=>{m.frames[1].frameIndex=0},
  m=>{m.frames[0].views[0].key='view2'},
  m=>{m.frames[0].views[0].sourceTime=2},
  m=>{m.frames[0].views[0].timeSupport.basis='interpolated'},
  m=>{m.frames[0].source.physicalTime=10},
  m=>{m.frames[0].image.file='../private.png'},
  m=>{m.views.push({...m.views[0]})}
 ]){
  const item=structuredClone(manifest);edit(item);
  assert.throws(()=>api.sqValidateManifest(item),/original|frame time|source identities/i)
 }
});
test('original PNG receipts bind every frame to frozen case, field, component, dimensions and region',async()=>{
 const {api,manifest}=await specimen();
 let mutationIndex=0;
 for(const change of [
  m=>{m.frames[1].views[0].caseName='Different simulation'},
  m=>{m.frames[1].views[0].fieldName='Ux'},
  m=>{m.frames[1].views[0].component='magnitude'},
  m=>{m.frames[1].views[0].dimensions='m/s'},
  m=>{m.frames[1].views[0].identity.caseId='C14'},
  m=>{m.frames[1].views[0].identity.region='mold'},
  m=>{delete m.frames[1].views[0].identity},
  m=>{m.frames[0].views[0].timeSupport.sourceTime=1},
  m=>{m.frames[0].views[0].timeSupport.renderedTime=1},
  m=>{m.frames[0].views[0].timeSupport.targetTime=null}
 ]){
  const changed=structuredClone(manifest);change(changed);
  assert.throws(()=>api.sqValidateManifest(changed),
   /original frame time|source order|PNG evidence/i,'frozen-view mutation '+mutationIndex++);
 }
 // The verifier should not force the requested end time to be a sampled
 // time: a valid positive stride can end at t=20 inside [0,21] seconds.
 const sparse=structuredClone(manifest);
 sparse.timeSelection.requestedEnd=21;
 assert.doesNotThrow(()=>api.sqValidateManifest(sparse));
});
test('multi-view A/B physical-time support remains independent and verified per panel',async()=>{
 const {api,manifest}=await specimen();
 const independent={key:'view2',caseName:'C14',fieldName:'T',component:'value',
  dimensions:'K',identity:{caseId:'C14',region:'mold',association:'volume'}};
 manifest.views.push(independent);
 for(const frame of manifest.frames){
  frame.views.push({...structuredClone(independent),sourceTime:10,renderedTime:10,
   timeSupport:{basis:'native',sourceTime:10,renderedTime:10,targetTime:10,
    sourceTimes:[10],delta:0,independent:true},
   paintedLegends:[],physicalAxes:false});
 }
 assert.doesNotThrow(()=>api.sqValidateManifest(manifest));
 let panelMutationIndex=0;
 for(const mutate of [
  v=>{v.sourceTime=20},
  v=>{v.renderedTime=20},
  v=>{v.timeSupport.targetTime=null},
  v=>{v.identity.region='metal'},
  v=>{v.fieldName='U'},
  v=>{v.physicalAxes=true}
 ]){
  const copy=structuredClone(manifest);mutate(copy.frames[1].views[1]);
  assert.throws(()=>api.sqValidateManifest(copy),
   /original frame time|source order|PNG evidence/i,'A/B physical-source mutation '+panelMutationIndex++);
 }
});
test('scientific frame range and independent XYZ/scale overlays cannot contradict their receipt',async()=>{
 const {api,manifest}=await specimen();
 for(const change of [
  m=>{m.timeSelection.requestedEnd=10},
  m=>{m.timeSelection.requestedEnd=NaN},
  m=>{m.timeSelection.requestedEnd=null},
  m=>{m.timeSelection.requestedStart=21},
  m=>{m.timeSelection.requestedStart='0'},
  m=>{m.annotations.axes=true},
  m=>{m.annotations.time=null},
  m=>{m.frames[0].views[0].physicalAxes=true},
  m=>{m.frames[0].views[0].paintedLegends=null},
  m=>{m.annotations.scale=false;m.frames[0].views[0].paintedLegends=[{field:'T'}]}
 ]){
  const changed=structuredClone(manifest);change(changed);
  assert.throws(()=>api.sqValidateManifest(changed),
   /original physical-time range|figure annotations|original frame time|PNG evidence/i);
 }
});
test('rehashing CSV-independent scientific ZIP metadata cannot disguise a changed field',async()=>{
 const {api,entries,manifest}=await specimen();
 const packed=await api.sqAssembleArchive(entries,manifest,digest);
 const files=[...readZip(packed.zip)].map(([name,data])=>({name,data:new Uint8Array(data)}));
 const declaration=files.find(x=>x.name==='manifest.json');
 const document=JSON.parse(new TextDecoder().decode(declaration.data));
 document.frames[1].views[0].fieldName='new-variable-without-new-pixels';
 declaration.data=new TextEncoder().encode(JSON.stringify(document)+'\n');
 files.find(x=>x.name==='manifest.json.sha256').data=
  new TextEncoder().encode((await api.sqHash(declaration.data,digest))+'  manifest.json\n');
 await assert.rejects(()=>api.sqAuditArchive(zipStored(files),digest),
  /original frame time|source order|PNG evidence/i);
});
test('archive tampering detected even if new ZIP CRC remains valid',async()=>{
 const {api,entries,manifest}=await specimen(),result=await api.sqAssembleArchive(entries,manifest,digest);
 let files=[...readZip(result.zip)].map(([name,data])=>({name,data}));
 const json=files.find(x=>x.name==='manifest.json'),modified=JSON.parse(new TextDecoder().decode(json.data));
 modified.privacy='tampered provenance without changing physical source times';
 json.data=new TextEncoder().encode(JSON.stringify(modified));
 await assert.rejects(()=>api.sqAuditArchive(zipStored(files),digest),/SHA-256 mismatch/);
 // Rehash the manipulated manifest, then tamper the actual PNG while leaving
 // its declared sha unchanged. CRC is recomputed by the legitimate ZIP writer.
 files=[...readZip(result.zip)].map(([name,data])=>({name,data:new Uint8Array(data)}));
 files.find(x=>x.name==='frames/frame_000001.png').data[50]^=0x22;
 await assert.rejects(()=>api.sqAuditArchive(zipStored(files),digest),/SHA-256 mismatch/);
});
test('PNG CRC and IHDR cannot be bypassed with freshly hashed forged invalid image bytes',async()=>{
 const {api,entries,manifest}=await specimen(),bad=new Uint8Array(entries[0].data);
 bad[53]^=0x55;
 entries[0].data=bad;manifest.frames[0].image.sha256=await api.sqHash(bad,digest);
 await assert.rejects(()=>api.sqAssembleArchive(entries,manifest,digest),/PNG chunk CRC mismatch|PNG encoder returned|incomplete/i);
});
test('300/600 DPI metadata is exact, verified against actual original PNG pHYs bytes',async()=>{
 for(const dpi of [300,600]){
  const {api,entries,manifest}=await specimen();
  manifest.printDensity=densityApi.mePrintDensity(String(dpi));
  for(let i=0;i<entries.length;i++){
   const withDpi=await densityApi.meApplyPrintDensity(new Blob([entries[i].data],{type:'image/png'}),String(dpi));
   const image=new Uint8Array(await withDpi.arrayBuffer());
   entries[i].data=image;manifest.frames[i].image.bytes=image.byteLength;
   manifest.frames[i].image.sha256=await api.sqHash(image,digest)
  }
  const result=await api.sqAssembleArchive(entries,manifest,digest);
  assert.equal(result.audit.frameCount,2);
  assert.equal(manifest.printDensity.requestedDpi,dpi);
  // Remove valid pHYs chunk from one PNG, repair PNG SHA and ZIP CRC.
  // Original scientific print receipt must still reject mismatch.
  const files=[...readZip(result.zip)].map(([name,data])=>({name,data:new Uint8Array(data)}));
  const pixels=files[0].data;
  assert.equal(new DataView(pixels.buffer).getUint32(37),0x70485973);
  const missing=new Uint8Array(pixels.byteLength-21);
  missing.set(pixels.subarray(0,33),0);missing.set(pixels.subarray(54),33);
  files[0].data=missing;
  const receipt=JSON.parse(new TextDecoder().decode(files.find(x=>x.name==='manifest.json').data));
  receipt.frames[0].image.bytes=missing.byteLength;
  receipt.frames[0].image.sha256=await api.sqHash(missing,digest);
  const changedText=JSON.stringify(receipt)+'\n';
  files.find(x=>x.name==='manifest.json').data=new TextEncoder().encode(changedText);
  files.find(x=>x.name==='manifest.json.sha256').data=new TextEncoder().encode(
   (await api.sqHash(new TextEncoder().encode(changedText),digest))+'  manifest.json\n');
  await assert.rejects(()=>api.sqAuditArchive(zipStored(files),digest),/Missing or duplicate PNG print density/);
 }
});
test('print density is metadata, never an invented physical length scale',async()=>{
 const {api,manifest}=await specimen();
 manifest.printDensity={requestedDpi:600,pixelsPerMeter:1,unit:'meter',kind:'print-density-not-physical-scale'};
 assert.throws(()=>api.sqValidateManifest(manifest),/print-density metadata/);
 manifest.printDensity={requestedDpi:600,pixelsPerMeter:23622,unit:'mm',kind:'print-density-not-physical-scale'};
 assert.throws(()=>api.sqValidateManifest(manifest),/print-density metadata/);
});
test('missing or added ZIP entries are rejected before a scientific sequence is offered',async()=>{
 const {api,entries,manifest}=await specimen(),result=await api.sqAssembleArchive(entries,manifest,digest);
 const original=[...readZip(result.zip)].map(([name,data])=>({name,data}));
 await assert.rejects(()=>api.sqAuditArchive(zipStored(original.filter(x=>x.name!=='frames/frame_000001.png')),digest),/missing|Unexpected/i);
 await assert.rejects(()=>api.sqAuditArchive(zipStored([...original,{name:'frames/extra.png',data:png()}]),digest),/Unexpected or missing/i);
});
test('staged PNG image budget rejects excess before writer and does not silently truncate',async()=>{
 const {api,entries,manifest}=await specimen();
 const small=makeApi({meBundleBudgetBytes:200,cgStoreZip:()=>{throw Error('ZIP WRITER SHOULD NOT RUN')}});
 await assert.rejects(()=>small.sqAssembleArchive(entries,manifest,digest),/128 MiB ZIP memory budget/);
 assert.throws(()=>api.sqFile(-1),/Invalid scientific frame index/);
});
test('case names cannot put private paths or URL IDs in image sequence receipts',async()=>{
 const {api}=await specimen();
 for(const text of ['C:\\Users\\private','/home/private','https://cloud/private','a\nb'])
  assert.equal(api.sqPublicLabel(text),null);
 assert.equal(api.sqPublicLabel('QuickCup-B13'),'QuickCup-B13');
});

test('qualified OpenFOAM physical field names retain exact scientific identity but paths and schemes are rejected',()=>{
 const api=makeApi();
 const original='phaseChangeSource:alpha1';
 // The previous generic scrub treated this as a URI scheme and returned null.
 assert.equal(api.sqPublicLabel(original),null);
 assert.equal(api.sqPublicFieldLabel(original),original);
 assert.equal(api.sqPublicFieldLabel('transportProperties:nu'),'transportProperties:nu');
 const selection={requestedStart:0,requestedEnd:20,step:1,total:2};
 const plan=[{key:'primary',caseName:'B14',fieldName:original,component:'value',
  dimensions:'[0 0 0 0 0 0 0]',identity:{caseId:'B14',region:'metal'}}];
 const manifest=api.sqArchiveManifest(selection,2,2,{scale:true,time:true,axes:true},plan);
 assert.equal(manifest.views[0].caseName,'B14');
 assert.equal(manifest.views[0].fieldName,original,'The original source field cannot silently become null');
 for(const unsafe of ['C:private','C:\\Users\\private','/home/private','https:token',
  'file:secret','data:base64','blob:secret','phaseChangeSource:../private',
  'phaseChangeSource:alpha1\nprivate','phaseChangeSource:alpha1/other'])
   assert.equal(api.sqPublicFieldLabel(unsafe),null,'Unsafe URI/path: '+unsafe);
 assert.equal(api.sqPublicLabel(original),null,'Case and generic labels remain strict');
});

test('multi-ZIP scientific part receipts reject missing, reordered and forged completion',()=>{
 const api=makeApi(),session='a'.repeat(64),first='b'.repeat(64),last='c'.repeat(64);
 const parts=[
  {part:1,firstFrameIndex:0,frameCount:2,totalFrames:5,sequenceSha256:session,
   firstCatalogIndex:10,lastCatalogIndex:11,firstPhysicalTime:0,lastPhysicalTime:20,
   selectionStep:1,previousPartSha256:null,sha256:first,hasMore:true},
  {part:2,firstFrameIndex:2,frameCount:3,totalFrames:5,sequenceSha256:session,
   firstCatalogIndex:12,lastCatalogIndex:14,firstPhysicalTime:40,lastPhysicalTime:80,
   selectionStep:1,previousPartSha256:first,sha256:last,hasMore:false}
 ];
 assert.deepEqual(api.sqAuditSequenceParts(parts),{
  mode:'batches',complete:true,verifiedFrames:5,expectedFrames:5,
  verifiedParts:2,sequenceSha256:session,
  originalStart:0,originalEnd:80,
  simulationValidated:false});
 for(const altered of [
  parts.slice(0,1),parts.slice().reverse(),
  [parts[0],{...parts[1],firstFrameIndex:3}],
  [parts[0],{...parts[1],previousPartSha256:'d'.repeat(64)}],
  [parts[0],{...parts[1],sequenceSha256:'e'.repeat(64)}],
  [parts[0],{...parts[1],hasMore:true}],
  [parts[0],{...parts[1],frameCount:2}],
  [parts[0],{...parts[1],sha256:'not-a-hash'}],
  [parts[0],{...parts[1],firstCatalogIndex:13,lastCatalogIndex:15}],
  [parts[0],{...parts[1],firstPhysicalTime:20}],
  [parts[0],{...parts[1],selectionStep:2}]
 ])assert.throws(()=>api.sqAuditSequenceParts(altered),/incomplete|missing|changed|reordered/i);
});
test('original batch manifests bind absolute sample indices, session and final-part status',async()=>{
 const {api,manifest}=await specimen();
 const sample=structuredClone(manifest),session='a'.repeat(64);
 sample.batch={schema:'foamlens/scientific-time-frame-batch/1',part:1,
  firstFrameIndex:0,totalFrames:3,hasMore:true,previousPartSha256:null,
  sequenceSha256:session};
 sample.frames.forEach((f,i)=>{f.globalFrameIndex=i});
 assert.doesNotThrow(()=>api.sqValidateManifest(sample));
 for(const bad of [
  m=>{m.batch.part=2},
  m=>{m.batch.hasMore=false},
  m=>{m.batch.previousPartSha256='f'.repeat(64)},
  m=>{m.batch.totalFrames=1},
  m=>{m.batch.sequenceSha256='bad'},
  m=>{m.frames[0].globalFrameIndex=3},
  m=>{delete m.frames[1].globalFrameIndex}
 ]){
  const changed=structuredClone(sample);bad(changed);
  assert.throws(()=>api.sqValidateManifest(changed),/batch metadata|global frame/i)
 }
 const shifted=structuredClone(sample);
 shifted.batch.part=2;shifted.batch.firstFrameIndex=2;
 shifted.batch.previousPartSha256='b'.repeat(64);shifted.batch.totalFrames=4;
 shifted.batch.hasMore=false; // The absolute last original frame closes the batch chain.
 shifted.frames.forEach((f,i)=>{f.globalFrameIndex=i+2});
 assert.doesNotThrow(()=>api.sqValidateManifest(shifted));
});
test('live English/Spanish changes cannot remove the scientific DPI selector or its options',()=>{
 class Node{
  constructor(tag){this.tag=tag;this.children=[];this.attributes={};this._text='';this.parentElement=null;this.id=''}
  setAttribute(k,v){this.attributes[k]=String(v)}
  set textContent(v){this._text=String(v);this.children=[]}
  get textContent(){return this._text}
  appendChild(child){child.parentElement=this;this.children.push(child);return child}
  insertAdjacentElement(position,child){
   const p=this.parentElement;assert(p,'Must insert into a real parent');
   const i=p.children.indexOf(this);p.children.splice(position==='afterend'?i+1:i,0,child);child.parentElement=p
  }
  addEventListener(){}
 }
 const root=new Node('div'),actions=new Node('div'),video=new Node('button');
 video.id='fvVideoExport';root.appendChild(actions);actions.appendChild(video);
 const walk=(node,id)=>node.id===id?node:node.children.map(x=>walk(x,id)).find(Boolean)||null;
 const document={createElement:tag=>new Node(tag),getElementById:id=>walk(root,id)};
 let translation='data-fl-en';
 const translated=node=>{
  if(node.attributes[translation])node.textContent=node.attributes[translation];
  for(const child of [...node.children])translated(child)
 };
 const begin=source.indexOf('function sqInstall(){'),end=source.indexOf('\nsqInstall();',begin);
 assert(begin>=0&&end>begin);
 const install=new Function('document','vaUi','flApplyBilingualText','requestAnimationFrame',
  source.slice(begin,end)+';return sqInstall')(document,en=>en,translated,()=>{throw Error('Video control must exist')});
 install();
 const select=walk(root,'fvSequenceDpi'),mode=walk(root,'fvSequenceMode'),
  button=walk(root,'fvVideoFrames');
 assert(select);assert(button);assert.equal(select.children.length,3);
 assert(mode);assert.equal(mode.children.length,2);
 const verifier=walk(root,'fvSequenceVerify');
 assert(verifier,'Downloaded scientific PNG verifier must be visible');
 assert.match(verifier.textContent,/ZIP/);
 assert.match(verifier.attributes['data-fl-en'],/ZIP \/ parts/);
 assert.match(verifier.attributes['data-fl-es'],/ZIP científico PNG/);
 const picker=walk(root,'fvSequenceVerifyInput');
 assert(picker&&picker.multiple===true&&picker.type==='file');
 translation='data-fl-es';translated(root);
 assert.equal(walk(root,'fvSequenceDpi'),select,'Changing language must not remove the select');
 assert.equal(select.children[0].textContent,'Predeterminado');
 assert.equal(mode.children[1].textContent,'Partes ZIP verificadas (intervalos extensos)');
 const label=select.parentElement.children.find(x=>x.tag==='span');
 assert.equal(label.textContent,'Densidad de impresión PNG (solo metadatos)');
 translated(root);install();
 assert.equal(walk(root,'fvSequenceDpi'),select,'Repeated translation/install must preserve current selection');
 assert.equal(walk(root,'fvSequenceMode'),mode,'Repeated translation/install must preserve delivery choice');
 assert.equal(root.children[0].children.filter(x=>x.id==='fvVideoFrames').length,1);
});
test('changing original time selection or DPI during frame encoding invalidates the frozen job',()=>{
 const opts={
  fvVideoStart:{value:'0'},fvVideoEnd:{value:'2'},
  fvVideoStep:{value:'1'},fvVideoResolution:{value:'1920x1080'},
  fvSequenceDpi:{value:'300'},fvSequenceMode:{value:'single'}
 };
 let sourceKey='B13-metal-T',timeline=[0,20];
 const api=makeApi({document:{getElementById:id=>opts[id]||null},
  vaTimeSourceKey:()=>sourceKey,vaOptionTime:el=>Number(el?.value),vaTimes:()=>timeline});
 const snapshot=api.sqSnapshotControls();api.sqCheckControls(snapshot);
 opts.fvSequenceDpi.value='600';
 assert.throws(()=>api.sqCheckControls(snapshot),/Frame range/);
 opts.fvSequenceDpi.value='300';opts.fvVideoEnd.value='1';
 assert.throws(()=>api.sqCheckControls(snapshot),/Frame range/);
 opts.fvVideoEnd.value='2';opts.fvSequenceMode.value='batches';
 assert.throws(()=>api.sqCheckControls(snapshot),/Frame range/);
 opts.fvSequenceMode.value='single';sourceKey='other-physical-case';
 assert.throws(()=>api.sqCheckControls(snapshot),/Frame range/);
 sourceKey='B13-metal-T';timeline=[0,10,20];
 assert.throws(()=>api.sqCheckControls(snapshot),/Frame range/,'Entire physical-time source must be frozen, not only start and end');
});

async function sequenceFailureTrial(mode){
 const vaState={exporting:false,cancelRequested:false,phase:'idle'},downloads=[],ranges=[],statuses=[],readiness=[];
 let currentTime=0,encoded=0,restores=0,sourceName='B13-primary';
 const batched=mode==='batches'||mode==='batch-cancel'||mode==='batch-timeline-drift',
  times=batched?Array.from({length:12},(_,i)=>i*20):[0,20];
 const elements={
  fvVideoStart:{value:'0'},fvVideoEnd:{value:String(times.length-1)},
  fvVideoStep:{value:'1'},fvVideoResolution:{value:batched||mode==='qualified'?'2x2':'1280x720'},
  fvSequenceDpi:{value:'default'},fvSequenceMode:{value:batched?'batches':'single'},
  fvVideoFrames:{disabled:false},
  fvVideoExport:{disabled:false},fvVideoProvenance:{disabled:false},
  fvVideoCancel:{disabled:true},fvRegion:{value:'metal'}
 };
 const document={
  getElementById:id=>elements[id]||null,
  createElement:tag=>{assert.equal(tag,'canvas');return{width:0,height:0}}
 };
 const actualSources=[{key:'primary',caseName:'B13',fieldName:mode==='qualified'?'phaseChangeSource:alpha1':'T',identity:{caseId:'B13',region:'metal'}}];
 const descriptors=()=>[{key:'primary',canvasId:'fvCanvas',caseName:'B13',fieldName:mode==='qualified'?'phaseChangeSource:alpha1':'T',time:currentTime}];
 const api=makeApi({
  document,window:{FoamLensRegionScene:{state:()=>({})},FoamLensGranadaExport:{refresh:()=>readiness.push(vaState.exporting)}},vaState,
  vaUi:x=>x,vaTimes:()=>times,meBundleBudgetBytes:batched?20000:128*1024*1024,
  vaTimeSourceKey:()=>sourceName,
  vaOptionTime:el=>Number(el.value),vaValidateTimeSelectors:()=>{},
  vaFrameSelection:()=>({start:0,end:times.length-1,step:1,total:times.length,
   last:times.length-1,requestedStart:times[0],requestedEnd:times.at(-1)}),
  vaSelectedAnnotations:()=>({scale:true,time:true,axes:false}),
  vaDescriptorList:descriptors,vaSetStatus:(x,err)=>statuses.push({x,err}),
  fvStopPlayback:()=>{},fcStopAllIndependentPlayback:()=>{},
  vaCurrentSourcePlan:()=>actualSources,
  vaCheckSession:()=>{if(vaState.cancelRequested)throw Error('Original frame sequence cancelled')},
  vaRequireAnnotations:()=>{},vaPreload:async()=>({primary:{min:0,max:2}}),
  vaApplyRanges:x=>ranges.push(x),
  vaLoadPlannedTime:async(time)=>{
   currentTime=time;
   if((time===20&&mode==='cancel')||(mode==='batch-cancel'&&time===200))
    vaState.cancelRequested=true;
   return descriptors()
  },
  meSources:()=>actualSources,meFreezeFigureSources:()=>()=>{},
  vaFrameEvidence:time=>({physicalTime:time,caseId:'B13',regions:[{region:'metal',visible:true,state:'field',field:mode==='qualified'?'phaseChangeSource:alpha1':'T',sourceTime:time,dimensions:null,opacity:1}]}),
  vaTimeSupports:(ds,t)=>[{basis:'native',sourceTime:t,renderedTime:t,sourceTimes:[t],targetTime:t,delta:0,independent:false}],
  vaDrawComposite:async(out,w,h)=>{out.width=w;out.height=h;return[{key:'primary',legends:[],physicalAxes:false}]},
  meEncodeFigurePng:async()=>{
   encoded++;
   if(mode==='drift')sourceName='Different-case-after-PNG';
   if(mode==='timeline-drift'&&encoded===1)times.splice(1,0,10);
   if(mode==='batch-timeline-drift'&&encoded===10)times.splice(1,0,10);
   return new Blob([png()],{type:'image/png'})
  },
  vaSameSourcePlan:()=>true,vaRestoreTimeIndex:()=>0,
  fvLoadFrame:async()=>{restores++},
  cgDownloadZip:(name,data)=>downloads.push({name,data})
 });
 const result=await api.sqExportFrames({download:true});
 return{result,vaState,downloads,ranges,statuses,encoded,restores,elements,readiness}
}
test('original PNG sequence Ribbon readiness follows real encoder start and completion/failure, not stale preflight',async()=>{
 for(const mode of ['qualified','cancel','timeline-drift']){
  const run=await sequenceFailureTrial(mode);
  assert.deepEqual(run.readiness,[true,false],
   'Actual original PNG source must lock the Ribbon during encode and restore it in finally even on failure: '+mode);
  assert.equal(run.vaState.exporting,false);
 }
});
test('original offline ZIP verification updates Ribbon busy state, rejects repeated input and always restores',async()=>{
 class Node{
  constructor(tag){this.tag=tag;this.children=[];this.events={};this.attributes={};this.parentElement=null;this.id=''}
  setAttribute(k,v){this.attributes[k]=String(v)}
  set textContent(s){this.text=String(s);this.children=[]}
  get textContent(){return this.text||''}
  appendChild(x){x.parentElement=this;this.children.push(x);return x}
  insertAdjacentElement(position,x){const p=this.parentElement;assert(p);const i=p.children.indexOf(this);p.children.splice(position==='afterend'?i+1:i,0,x);x.parentElement=p}
  addEventListener(type,fn){this.events[type]=fn}
 }
 const root=new Node('div'),bar=new Node('div'),video=new Node('button');video.id='fvVideoExport';root.appendChild(bar);bar.appendChild(video);
 const walk=(x,id)=>x.id===id?x:x.children.map(n=>walk(n,id)).find(Boolean)||null;
 const document={createElement:t=>new Node(t),getElementById:id=>walk(root,id)};
 const callbacks=[],updates=[],deferred=[];
 const window={FoamLensGranadaExport:{refresh:()=>updates.push(moduleApi?.isBusy())}};
 const vaState={exporting:false},vaUi=en=>en;
 let moduleApi;
 const beg=source.indexOf('function sqRefreshOriginalExportReadiness(){'),mid=source.indexOf('async function sqExportFrames(',beg);
 const install=source.indexOf('function sqInstall(){'),end=source.indexOf('\nsqInstall();',install);
 assert(beg>0&&mid>beg&&install>mid&&end>install);
 moduleApi=new Function('document','window','vaUi','vaState','flApplyBilingualText','requestAnimationFrame','sqExportFrames','sqVerifySelectedParts','vaSetStatus','sqTimeBasisNote','console',
  'let sqAuditInProgress=false;\n'+source.slice(beg,mid)+source.slice(install,end)+';return {sqInstall,isBusy:()=>sqAuditInProgress}')(
  document,window,vaUi,vaState,()=>{},()=>{throw Error('Original video button exists')},()=>{},
  ()=>{callbacks.push('verification');return new Promise((resolve,reject)=>deferred.push({resolve,reject}))},
  ()=>{},()=>'',{error:()=>{}});
 moduleApi.sqInstall();
 const picker=walk(root,'fvSequenceVerifyInput'),verify=walk(root,'fvSequenceVerify'),frames=walk(root,'fvVideoFrames');
 assert(picker&&verify&&frames);
 for(const failure of [false,true]){
  picker.files=[{name:'synthetic_original_archive.zip'}];
  const done=picker.events.change();
  assert.equal(moduleApi.isBusy(),true);
  assert.equal(updates.at(-1),true,'Source event must disable Ribbon immediately');
  assert.equal(verify.disabled,true);assert.equal(frames.disabled,true);
  picker.files=[{name:'repeated.zip'}];await picker.events.change();
  assert.equal(callbacks.length,failure?2:1,'No concurrent verification may be started');
  if(failure)deferred.at(-1).reject(Error('Synthetic bad ZIP CRC'));
  else deferred.at(-1).resolve({verifiedFrames:1,mode:'single',timeBasis:[]});
  await done;
  assert.equal(moduleApi.isBusy(),false);assert.equal(updates.at(-1),false,
   'Original audit must restore Ribbon readiness for success and corruption');
  assert.equal(verify.disabled,false);assert.equal(frames.disabled,false);
 }
 assert.deepEqual(updates,[false,true,false,true,false]);
});
test('original PNG frames block simultaneous HD/photo/figure operation before timestamp read',async()=>{
 const begin=source.indexOf('async function sqExportFrames(options={}){'),
  end=source.indexOf('const times=vaTimes()',begin);
 assert(begin>0&&end>begin);
 const prefix=source.slice(begin,end);
 const prepare=new Function('vaState','window','sqAuditInProgress','vaSetStatus','vaUi',
  prefix+"return 'ready'\n};return sqExportFrames");
 let timestamps=0,status=[];
 const locked=prepare({exporting:false},
  {FoamLensMultiPanelExport:{isBusy:()=>true}},
  false,(value,error)=>status.push([value,error]),en=>en);
 assert.equal(await locked(),null);
 assert.equal(timestamps,0,'Never read CFD timestamps when another exporter owns the scene');
 assert.equal(status.length,1);assert.equal(status[0][1],true);
 const free=prepare({exporting:false},
  {FoamLensMultiPanelExport:{isBusy:()=>false}},false,
  ()=>{throw Error('No export error expected')},en=>en);
 assert.equal(await free(),'ready');
});
test('original single PNG export rejects a changed complete physical catalog with same case and endpoints',async()=>{
 const r=await sequenceFailureTrial('timeline-drift');
 assert.equal(r.result,null,'No scientific image ZIP may be published with stale original indices');
 assert.equal(r.downloads.length,0,'Single ZIP remains atomic');
 assert.equal(r.vaState.timeCatalog,null,'Failed export must clear frozen session state');
 assert.equal(r.vaState.exporting,false);
 assert(r.statuses.some(s=>s.err&&/Frame range|physical-time catalog/i.test(s.x)),
  'User must see reason for rejected source timeline');
});
test('long PNG export never labels delivered ZIP parts as a complete changing source catalog',async()=>{
 const r=await sequenceFailureTrial('batch-timeline-drift');
 assert.equal(r.result,null,'Changed timeline must not report complete sequence');
 assert(r.encoded<=10,'No later selected frames encoded after source drift');
 assert(r.statuses.some(s=>s.err&&/INCOMPLETE|incompleta|Frame range/i.test(s.x)));
 assert.equal(r.vaState.timeCatalog,null);
 assert.equal(r.vaState.exporting,false);
});
test('completed real PNG/ZIP export retains qualified field names in both receipt levels and the download filename',async()=>{
 const r=await sequenceFailureTrial('qualified');
 assert(r.result,'Valid original 2x2 scientific frames must finish the actual encoder and verifier');
 assert.equal(r.result.audit.frameCount,2);
 assert.equal(r.downloads.length,1);
 assert.equal(r.downloads[0].name,'B13_phaseChangeSource_alpha1_0-20s_verified_frames.zip');
 const manifest=r.result.manifest;
 assert.equal(manifest.views[0].fieldName,'phaseChangeSource:alpha1');
 assert.deepEqual(manifest.frames.map(f=>f.views[0].fieldName),
  ['phaseChangeSource:alpha1','phaseChangeSource:alpha1']);
 const actual=JSON.parse(Buffer.from(readZip(r.downloads[0].data).get('manifest.json')).toString('utf8'));
 assert.equal(actual.views[0].fieldName,'phaseChangeSource:alpha1');
 assert.equal(actual.frames[1].views[0].fieldName,'phaseChangeSource:alpha1');
 assert.equal(r.ranges.at(-1),null);
 assert.equal(r.restores,1);
});

test('large physical-time selection exports independently audited, SHA-linked original ZIP parts',async()=>{
 const r=await sequenceFailureTrial('batches'),api=makeApi({meBundleBudgetBytes:20000});
 assert(r.result?.complete,'Original 12-frame export must complete as verified bounded ZIP parts');
 assert.equal(r.result.expectedFrames,12);
 assert.equal(r.result.verifiedFrames,12);
 assert(r.result.verifiedParts>=2,'A 20 KiB operational budget must force more than one ZIP');
 assert.equal(r.result.verifiedParts,r.downloads.length);
 assert.equal(r.encoded,12);
 const all=[],names=new Set(),parts=r.result.parts;
 for(let i=0;i<r.downloads.length;i++){
  const download=r.downloads[i];
  assert(!names.has(download.name),'No batch may overwrite a previously delivered part');
  assert.match(download.name, /^B13_T_0-220s_2x2_session_[0-9a-f]{20}_part_\d{5}_of_12_frames\.zip$/i,
   'Filename must carry real physical bounds, resolution and immutable original session hash');
  names.add(download.name);
  assert(download.data.byteLength<=20000,'Every part fits its independent bounded memory budget');
  const audit=await api.sqAuditArchive(download.data,digest);
  assert.equal(audit.batch.part,i+1);
  assert.equal(audit.batch.firstFrameIndex,all.length);
  assert.equal(audit.batch.totalFrames,12);
  assert.equal(audit.batch.sequenceSha256,r.result.sequenceSha256);
  assert.equal(parts[i].sha256,await api.sqHash(download.data,digest));
  const zipped=readZip(download.data);
  const manifest=JSON.parse(new TextDecoder().decode(zipped.get('manifest.json')));
  for(const frame of manifest.frames){
   assert.equal(frame.globalFrameIndex,all.length);
   assert.equal(frame.catalogIndex,all.length);
   assert.equal(frame.physicalTime,all.length*20);
   assert.equal(frame.image.file,api.sqFile(frame.frameIndex));
   all.push(frame)
  }
 }
 assert.equal(all.length,12,'Each original physical sample must appear exactly once across all parts');
 assert.equal(parts.at(-1).hasMore,false);
 assert.equal(parts.at(-1).firstFrameIndex+parts.at(-1).frameCount,12);
 assert.equal(r.ranges.at(-1),null);
 assert.equal(r.restores,1);
});
test('rehashed ZIP part with changed source field or annotation cannot impersonate the frozen scientific session',async()=>{
 const r=await sequenceFailureTrial('batches'),api=makeApi({meBundleBudgetBytes:20000});
 const original=[...readZip(r.downloads[0].data)].map(([name,data])=>({name,data:new Uint8Array(data)}));
 for(const change of [
  m=>{m.views[0].fieldName='U'},
  m=>{m.annotations.axes=!m.annotations.axes},
  m=>{m.resolution.width=3}
 ]){
  const files=original.map(x=>({name:x.name,data:new Uint8Array(x.data)}));
  const file=files.find(x=>x.name==='manifest.json');
  const manifest=JSON.parse(new TextDecoder().decode(file.data));
  change(manifest);
  const payload=new TextEncoder().encode(JSON.stringify(manifest)+'\n');
  file.data=payload;
  files.find(x=>x.name==='manifest.json.sha256').data=new TextEncoder().encode(
   (await api.sqHash(payload,digest))+'  manifest.json\n');
  // A normal ZIP CRC and manifest SHA-256 no longer suffice if the claimed
  // immutable original-case/time/annotation session has been altered.
  await assert.rejects(()=>api.sqAuditArchive(zipStored(files),digest),
   /batch source\/annotation session SHA-256 mismatch|batch metadata|original frame time|PNG evidence/i)
 }
});
test('user can verify the default single downloaded scientific PNG ZIP without a batch descriptor',async()=>{
 const {api,entries,manifest}=await specimen();
 const packaged=await api.sqAssembleArchive(entries,manifest,digest);
 const progress=[];
 const receipt=await api.sqVerifySelectedParts([
  new Blob([packaged.zip],{type:'application/zip'})
 ],(current,total)=>progress.push([current,total]),digest);
 assert.equal(receipt.mode,'single');
 assert.equal(receipt.complete,true);
 assert.equal(receipt.verifiedFrames,2);
 assert.equal(receipt.expectedFrames,2);
 assert.equal(receipt.verifiedParts,1);
 assert.equal(receipt.originalStart,0);
 assert.equal(receipt.originalEnd,20);
 assert.equal(receipt.simulationValidated,false,'A rendered screenshot never validates CFD');
 assert.match(receipt.integrity,/CRC.*SHA-256.*decoded/i);
 assert.deepEqual(progress,[[1,1]],'Each downloaded ZIP is verified exactly once');
});
test('single ZIP and batch ZIP receipts are exclusive and bad downloaded originals fail closed',async()=>{
 const {api,entries,manifest}=await specimen();
 const packaged=await api.sqAssembleArchive(entries,manifest,digest);
 const single=new Blob([packaged.zip],{type:'application/zip'});
 await assert.rejects(()=>api.sqVerifySelectedParts([single,single],()=>{},digest),
  /Standalone scientific PNG ZIP must be selected alone/);
 const damaged=new Uint8Array(packaged.zip);
 damaged[50]^=0x20;
 await assert.rejects(()=>api.sqVerifySelectedParts([
  new Blob([damaged],{type:'application/zip'})],()=>{},digest),
  /CRC|SHA-256|ZIP|PNG/i);
 const parts=await sequenceFailureTrial('batches');
 assert(parts.downloads.length>1);
 const capped=makeApi({meBundleBudgetBytes:20000});
 const batch=new Blob([parts.downloads[0].data],{type:'application/zip'});
 await assert.rejects(()=>capped.sqVerifySelectedParts([batch,single],()=>{},digest),
  /Standalone scientific PNG ZIP must be selected alone/);
 await assert.rejects(()=>capped.sqVerifySelectedParts([single,batch],()=>{},digest),
  /Standalone scientific PNG ZIP must be selected alone/);
 await assert.rejects(()=>capped.sqVerifySelectedParts([batch],()=>{},digest),
  /incomplete|missing/i,'An incomplete batch must not masquerade as a standalone ZIP');
});
test('user can re-open all downloaded original ZIP parts and prove physical-time completeness',async()=>{
 const r=await sequenceFailureTrial('batches'),api=makeApi({meBundleBudgetBytes:20000});
 assert(r.downloads.length>=2);
 const blobs=r.downloads.map(x=>new Blob([x.data],{type:'application/zip'})),progress=[];
 const report=await api.sqVerifySelectedParts(blobs.slice().reverse(),
  (index,total)=>progress.push([index,total]),digest);
 assert.equal(report.complete,true);
 assert.equal(report.verifiedFrames,12);
 assert.equal(report.verifiedParts,r.downloads.length);
 assert.equal(report.originalStart,0,
  'Completed original multi-ZIP time coverage must use the first measured OpenFOAM frame');
 assert.equal(report.originalEnd,220,
  'Completed original multi-ZIP time coverage must use the last measured OpenFOAM frame');
 assert.equal(progress.length,r.downloads.length);
 await assert.rejects(()=>api.sqVerifySelectedParts(blobs.slice(0,-1),()=>{},digest),
  /incomplete|missing/i);
 await assert.rejects(()=>api.sqVerifySelectedParts([...blobs,blobs[0]],()=>{},digest),
  /missing|changed|reordered|incomplete/i);
 const damaged=new Uint8Array(r.downloads[0].data);
 damaged[50]^=0x10;
 await assert.rejects(()=>api.sqVerifySelectedParts([
  new Blob([damaged],{type:'application/zip'}),...blobs.slice(1)],()=>{},digest),
  /CRC|SHA-256|PNG|ZIP/i);
 let accessed=false;
 await assert.rejects(()=>api.sqVerifySelectedParts([
  {size:20001,async arrayBuffer(){accessed=true;throw Error('must not read');}}
 ],()=>{},digest),/input budget/);
 assert.equal(accessed,false,'Oversized local ZIP must be rejected before file I/O');
});
test('individually valid ZIP parts with a missing original catalog index cannot form a complete sequence',async()=>{
 const r=await sequenceFailureTrial('batches'),api=makeApi({meBundleBudgetBytes:20000});
 assert(r.downloads.length>=2);
 const files=r.downloads.map(x=>new Blob([x.data],{type:'application/zip'}));
 const changed=[...readZip(r.downloads[1].data)].map(([name,data])=>({name,data:new Uint8Array(data)}));
 const manifestFile=changed.find(x=>x.name==='manifest.json');
 const manifest=JSON.parse(new TextDecoder().decode(manifestFile.data));
 manifest.frames.forEach(frame=>{frame.catalogIndex+=1});
 const json=new TextEncoder().encode(JSON.stringify(manifest)+'\n');
 manifestFile.data=json;
 changed.find(x=>x.name==='manifest.json.sha256').data=new TextEncoder().encode(
  (await api.sqHash(json,digest))+'  manifest.json\n');
 files[1]=new Blob([zipStored(changed)],{type:'application/zip'});
 // The second part's internal PNG/checksums/stride are still valid, but
 // the combined sequence has skipped one ORIGINAL OpenFOAM catalog index.
 await assert.rejects(()=>api.sqVerifySelectedParts(files,()=>{},digest),
  /missing|changed|reordered|stride|catalog/i)
});
test('cancel after first verified ZIP produces incomplete scientific coverage, never false completion',async()=>{
 const r=await sequenceFailureTrial('batch-cancel');
 assert.equal(r.result,null,'Stopped long sequence may not return a completed receipt');
 assert(r.downloads.length>=1,'Earlier independently verified parts may have reached Downloads');
 for(const file of r.downloads){
  const manifest=JSON.parse(new TextDecoder().decode(readZip(file.data).get('manifest.json')));
  assert.equal(manifest.batch.hasMore,true,'No false final complete part was delivered');
  assert(manifest.batch.firstFrameIndex+manifest.frames.length<12);
 }
 assert(r.statuses.some(s=>s.err&&/INCOMPLETE/.test(s.x)),
  'The real UI must loudly mark any handed-off partial sequence as incomplete');
 assert.equal(r.vaState.exporting,false);
 assert.equal(r.ranges.at(-1),null);
 assert.equal(r.restores,1);
});
test('cancel at second physical time downloads zero partial ZIPs and restores original Field time',async()=>{
 const r=await sequenceFailureTrial('cancel');
 assert.equal(r.result,null);
 assert.equal(r.downloads.length,0);
 assert.equal(r.encoded,1,'First PNG should have existed privately before cancellation');
 assert.equal(r.vaState.exporting,false);assert.equal(r.vaState.phase,'idle');
 assert.equal(r.vaState.cancelRequested,false);
 assert.equal(r.elements.fvVideoFrames.disabled,false);
 assert.equal(r.elements.fvVideoExport.disabled,false);
 assert.equal(r.elements.fvVideoCancel.disabled,true);
 assert.equal(r.ranges.at(-1),null);
 assert.equal(r.restores,1);
 assert(r.statuses.some(x=>x.err&&/cancelled/.test(x.x)));
});
test('input source changed while real PNG encoding aborts before delivery',async()=>{
 const r=await sequenceFailureTrial('drift');
 assert.equal(r.result,null);
 assert.equal(r.downloads.length,0);
 assert.equal(r.encoded,1);
 assert.equal(r.vaState.exporting,false);
 assert.equal(r.ranges.at(-1),null);
 assert(r.statuses.some(x=>x.err&&/Frame range/.test(x.x)));
});
test('physical-time UI is bilingual, shared with the actual video session and cancellation',()=>{
 for(const token of [
  'id=\'fvVideoFrames\'','Export verified PNG frames ZIP',
  'Exportar secuencia PNG verificada (ZIP)','sqExportFrames',
  'vaPreload(','vaLoadPlannedTime(','vaTimeSupports(','vaDrawComposite(',
  'vaFrameEvidence(','meFreezeFigureSources(','vaRequireAnnotations(',
  'vaCheckSession(','sqCheckControls(','meEncodeFigurePng(','cgDownloadZip(',
  'vaState.cancelRequested=false','vaApplyRanges(null)',
  "select.id='fvSequenceDpi'",'mePrintDensityLabel(','meVerifyPrintDensity('
 ])assert(source.includes(token),token);
 assert(source.includes("if(options?.download!==false)"));
});

test('reconstructed ZIP cannot hide wrong physical-time basis, target, delta or interpolation',async()=>{
 const {api,manifest}=await specimen();
 for(const mutation of [
  m=>{m.frames[0].views[0].timeSupport.delta=20},
  m=>{m.frames[1].views[0].timeSupport.sourceTimes=[0]},
  m=>{m.frames[1].views[0].timeSupport.independent=true},
  m=>{m.frames[1].views[0].timeSupport.basis='nearest'},
  m=>{m.frames[1].views[0].timeSupport.targetTime=0},
  m=>{m.frames[1].views[0].timeSupport.sourceTimes=[10,20]},
  m=>{m.frames[0].views[0].timeSupport.basis='interpolated';m.frames[0].views[0].timeSupport.sourceTime=null;m.frames[0].views[0].sourceTime=null;m.frames[0].views[0].timeSupport.sourceTimes=[-10,10];m.frames[0].views[0].timeSupport.weight=.8}
 ]){
  const changed=structuredClone(manifest);mutation(changed);
  assert.throws(()=>api.sqValidateManifest(changed),/original frame time|support|PNG evidence/i)
 }
 const add=(m,support,key='view2')=>{
  const view={key,caseName:'C14',fieldName:'U',component:'magnitude',dimensions:'m/s',
   identity:{caseId:'C14',region:'metal',association:'volume'}};
  m.views.push(view);
  m.frames.forEach(f=>f.views.push({...structuredClone(view),
   renderedTime:support.renderedTime,sourceTime:support.sourceTime,
   timeSupport:structuredClone(support),paintedLegends:[],physicalAxes:false}))
 };
 for(const support of [
  {basis:'nearest',sourceTime:19,renderedTime:19,sourceTimes:[19],targetTime:20,delta:-1,independent:true},
  {basis:'tolerance-match',sourceTime:20.000000001,renderedTime:20.000000001,sourceTimes:[20.000000001],targetTime:20,delta:20.000000001-20,independent:true},
  {basis:'interpolated',sourceTime:null,renderedTime:20,sourceTimes:[10,30],targetTime:20,delta:0,weight:.5,independent:true}
 ]){
  const m=structuredClone(manifest);add(m,support);
  assert.doesNotThrow(()=>api.sqValidateManifest(m),'Supported native comparison basis must remain valid');
  const wrong=structuredClone(m);wrong.frames[0].views[1].timeSupport.delta=42;
  assert.throws(()=>api.sqValidateManifest(wrong),/original frame time|support|PNG evidence/i)
 }
});
test('scientific legend receipts must match real units, range, source time and physical interpolation basis',async()=>{
 const {api,manifest}=await specimen();
 const legend={region:'metal',field:'T',component:'value',unit:'K',
  sourceTime:0,min:0,max:1,palette:'viridis'};
 manifest.frames[0].views[0].paintedLegends=[legend];
 assert.doesNotThrow(()=>api.sqValidateManifest(manifest));
 const velocity=structuredClone(manifest);
 velocity.frames=velocity.frames.slice(0,1);
 velocity.timeSelection.expectedFrames=1;
 velocity.timeSelection.requestedEnd=0;
 velocity.frames[0].views[0].paintedLegends[0].unit='m/s';
 velocity.frames[0].source.regions[0].dimensions='[0 1 -1 0 0 0 0]';
 velocity.frames[0].views[0].dimensions='[0 1 -1 0 0 0 0]';
 velocity.views[0].dimensions='[0 1 -1 0 0 0 0]';
 assert.doesNotThrow(()=>api.sqValidateManifest(velocity),'Legitimate scientific velocity units contain a slash');
 velocity.frames[0].views[0].paintedLegends[0].unit='W/(m·K)';
 velocity.frames[0].source.regions[0].dimensions='[1 1 -3 -1 0 0 0]';
 velocity.frames[0].views[0].dimensions='[1 1 -3 -1 0 0 0]';
 velocity.views[0].dimensions='[1 1 -3 -1 0 0 0]';
 assert.doesNotThrow(()=>api.sqValidateManifest(velocity),'Legitimate heat-flux units must remain literal');
 velocity.frames[0].source.regions[0].dimensions=null;
 velocity.frames[0].views[0].dimensions='';
 velocity.views[0].dimensions='';
 velocity.frames[0].views[0].paintedLegends[0].unit=null;
 assert.doesNotThrow(()=>api.sqValidateManifest(velocity),'Unknown source dimensions may preserve an explicitly unknown unit');
 const mismatched=structuredClone(manifest);
 mismatched.frames[0].views[0].paintedLegends[0].unit='m/s';
 assert.throws(()=>api.sqValidateManifest(mismatched),/original frame|source order|PNG evidence/i,
  'A temperature scale cannot be relabeled as velocity in a rehashed ZIP');
 const falselyDimensionless=structuredClone(manifest);
 falselyDimensionless.frames[0].views[0].paintedLegends[0].unit='dimensionless';
 assert.throws(()=>api.sqValidateManifest(falselyDimensionless),/original frame|source order|PNG evidence/i);
 const qualified=structuredClone(manifest);
 qualified.views[0].fieldName='phaseChangeSource:alpha1';
 qualified.views[0].dimensions='[0 0 0 0 0 0 0]';
 for(const frame of qualified.frames){
  frame.views[0].fieldName='phaseChangeSource:alpha1';
  frame.source.regions[0].field='phaseChangeSource:alpha1';
  frame.source.regions[0].dimensions='[0 0 0 0 0 0 0]';
  frame.views[0].dimensions='[0 0 0 0 0 0 0]';
 }
 qualified.frames[0].views[0].paintedLegends[0].field='phaseChangeSource:alpha1';
 qualified.frames[0].views[0].paintedLegends[0].unit='dimensionless';
 assert.doesNotThrow(()=>api.sqValidateManifest(qualified),'Exact qualified OpenFOAM field name must survive all archive provenance levels');
 for(const change of [
  m=>{m.frames[0].views[0].paintedLegends[0].field='U'},
  m=>{m.frames[0].views[0].paintedLegends[0].region='mold'},
  m=>{m.frames[0].views[0].paintedLegends[0].sourceTime=20},
  m=>{m.frames[0].source.regions[0].field='U'},
  m=>{m.frames[0].views[0].fieldName='Ux';m.views[0].fieldName='Ux'}
 ]){
  const corrupted=structuredClone(manifest);change(corrupted);
  assert.throws(()=>api.sqValidateManifest(corrupted),/original frame|source|PNG evidence/i)
 }
 for(const mutate of [
  v=>{v.min=2;v.max=1},v=>{v.min=NaN},v=>{v.max=Infinity},
  v=>{v.sourceTime=null},v=>{v.field='/home/owner/private/T'},
  v=>{v.region='C:\\private'},v=>{v.palette='javascript:alert(1)'},
  v=>{v.unit='m\ns'},v=>{v.unit='/home/private'},v=>{v.unit='C:\\Users\\private'},v=>{v.unit=12},v=>{v.timeBasis='interpolated';v.renderedTime=0;v.sourceTime=null},
  v=>{v.timeBasis='tolerance-match';v.targetTime=0;v.delta=10}
 ]){
  const m=structuredClone(manifest),v=m.frames[0].views[0].paintedLegends[0];
  mutate(v);assert.throws(()=>api.sqValidateManifest(m),/legend|scale|source order|PNG evidence/i)
 }
});
test('CRC, manifest and PNG SHA-256 rehash cannot launder wrong time support or scientific scale',async()=>{
 const {api,entries,manifest}=await specimen();
 const archived=await api.sqAssembleArchive(entries,manifest,digest);
 for(const mutate of [
  m=>{m.frames[1].views[0].timeSupport.delta=99},
  m=>{m.frames[0].views[0].paintedLegends=[{region:'metal',field:'T',component:'value',unit:'K',sourceTime:0,min:300,max:200,palette:'viridis'}]}
 ]){
  const files=[...readZip(archived.zip)].map(([name,data])=>({name,data:new Uint8Array(data)}));
  const declaration=files.find(x=>x.name==='manifest.json'),m=JSON.parse(new TextDecoder().decode(declaration.data));
  mutate(m);declaration.data=new TextEncoder().encode(JSON.stringify(m)+'\n');
  files.find(x=>x.name==='manifest.json.sha256').data=
   new TextEncoder().encode((await api.sqHash(declaration.data,digest))+'  manifest.json\n');
  await assert.rejects(()=>api.sqAuditArchive(zipStored(files),digest),/support|legend|scale|PNG evidence|source order/i)
 }
});

test('original OpenFOAM region metadata preserves measured vs hidden vs geometry-only with no invented field',async()=>{
 const {api,manifest}=await specimen();
 const source=manifest.frames[0].source;
 source.regions.push({region:'mold',visible:true,state:'geometry-only',field:null,
  sourceTime:null,dimensions:null,opacity:.35});
 source.regions.push({region:'air',visible:false,state:'hidden',field:null,
  sourceTime:null,dimensions:null,opacity:null});
 assert.doesNotThrow(()=>api.sqValidateManifest(manifest));
 for(const mutate of [
  m=>{m.frames[0].source.regions[0].sourceTime=20},
  m=>{m.frames[0].source.regions[0].dimensions='[0 1 -1 0 0 0 0]'},
  m=>{m.frames[0].source.regions[0].state='geometry-only'},
  m=>{m.frames[0].source.regions[0].field='/private/case/metal/T'},
  m=>{m.frames[0].source.regions[0].dimensions='K\\home'},
  m=>{m.frames[0].source.regions[1].field='T'},
  m=>{m.frames[0].source.regions[2].sourceTime=0},
  m=>{m.frames[0].source.regions[2].visible=true},
  m=>{m.frames[0].source.regions[0].opacity=2},
  m=>{m.frames[0].source.regions.push({...m.frames[0].source.regions[0]})},
  m=>{m.frames[0].source.regions=[]},
  m=>{m.frames[0].source.regions[0].region='another'},
  m=>{m.frames[0].source.caseId='/private/owner'},
  m=>{m.frames[0].source.caseId='C14'},
  m=>{m.frames[0].views[0].identity.caseId='C14';m.views[0].identity.caseId='C14'}
 ]){
  const altered=structuredClone(manifest);mutate(altered);
  assert.throws(()=>api.sqValidateManifest(altered),/source|region|provenance|PNG evidence/i)
 }
});

test('verified source-time counts distinguish native OpenFOAM samples from interpolated and independent comparison views',async()=>{
 const {api,manifest}=await specimen();
 const second={key:'view2',caseName:'C14',fieldName:'T',component:'value',dimensions:'K',
  identity:{caseId:'C14',region:'mold',association:'volume'}};
 manifest.views.push(second);
 for(const frame of manifest.frames){
  const t=frame.physicalTime;
  const support=t===0?
   {basis:'nearest',sourceTime:10,renderedTime:10,sourceTimes:[10],targetTime:0,delta:10,independent:false}:
   {basis:'interpolated',sourceTime:null,renderedTime:20,sourceTimes:[10,30],targetTime:20,delta:0,weight:.5,independent:false};
  frame.views.push({...structuredClone(second),sourceTime:support.sourceTime,
   renderedTime:support.renderedTime,timeSupport:support,paintedLegends:[],physicalAxes:false})
 }
 assert.doesNotThrow(()=>api.sqValidateManifest(manifest));
 const counts=api.sqCountTimeBases(manifest);
 assert.equal(counts[0].native,2);
 assert.equal(counts[1].nearest,1);
 assert.equal(counts[1].interpolated,1);
 assert.equal(counts[1].native,0,'An interpolated source cannot be called a native CFD sample');
 assert.equal(counts[1].independentFrames,0);
 assert.match(api.sqTimeBasisNote(counts),/view2: 0 native, 1 nearest, 0 tolerance, 1 interpolated/);
 const accumulated=api.sqCombineTimeBases([counts,counts]);
 assert.equal(accumulated[1].interpolated,2);
 assert.equal(accumulated[1].nearest,2);
 assert.equal(accumulated[0].native,4);
 assert.throws(()=>api.sqCombineTimeBases([counts,counts.slice().reverse()]),/view order/i);
 const packed=await api.sqAssembleArchive(await Promise.all(manifest.frames.map(async(frame,i)=>({
  name:api.sqFile(i),data:png()
 }))),manifest,digest);
 assert.equal(packed.audit.timeBasis[1].interpolated,1);
 assert.equal(packed.audit.timeBasis[1].nearest,1);
 assert.equal(packed.audit.simulationValidated,false);
});

test('the ORIGINAL FoamLens physical dimension map owns export unit labels without a divergent table',async()=>{
 const {api,manifest}=await specimen();
 const original=originalDimUnit('[0 0 0 1 0 0 0]');
 assert.equal(original,'K');
 assert.equal(originalDimUnit('[0 1 -1 0 0 0 0]'),'m/s');
 assert.equal(originalDimUnit('[1 1 -3 -1 0 0 0]'),'W/(m·K)');
 const frame=manifest.frames[0];
 frame.views[0].paintedLegends=[{region:'metal',field:'T',component:'value',
  unit:original,sourceTime:0,min:250,max:1400,palette:'viridis'}];
 assert.doesNotThrow(()=>api.sqValidateManifest(manifest));
 for(const bad of ['m/s','dimensionless','°C','Pa']){
  const m=structuredClone(manifest);m.frames[0].views[0].paintedLegends[0].unit=bad;
  assert.throws(()=>api.sqValidateManifest(m),/original frame|source order|PNG evidence/i)
 }
 const unknown=structuredClone(manifest);
 unknown.frames=unknown.frames.slice(0,1);
 unknown.timeSelection.expectedFrames=1;
 unknown.timeSelection.requestedEnd=0;
 unknown.frames[0].source.regions[0].dimensions='[0 9 8 7 6 5 4]';
 unknown.views[0].dimensions='[0 9 8 7 6 5 4]';
 unknown.frames[0].views[0].dimensions='[0 9 8 7 6 5 4]';
 unknown.frames[0].views[0].paintedLegends[0].unit='';
 assert.doesNotThrow(()=>api.sqValidateManifest(unknown),
  'Unmapped physical dimensions must remain unknown rather than guessed');
});
test('viewport B must keep its own measured units even when A is Kelvin and B is nearest time',async()=>{
 const {api,manifest}=await specimen();
 const b={key:'view2',caseName:'C14',fieldName:'U',component:'magnitude',
  dimensions:'[0 1 -1 0 0 0 0]',
  identity:{caseId:'C14',region:'metal',association:'volume'}};
 manifest.views.push(b);
 for(const f of manifest.frames){
  const sourceTime=f.physicalTime+1,support={basis:'nearest',
   sourceTime,renderedTime:sourceTime,sourceTimes:[sourceTime],
   targetTime:f.physicalTime,delta:1,independent:false};
  f.views.push({...structuredClone(b),sourceTime,renderedTime:sourceTime,
   timeSupport:support,paintedLegends:[{region:'metal',field:'U',
    component:'magnitude',unit:'m/s',sourceTime,min:0,max:9,palette:'turbo'}],
   physicalAxes:false})
 }
 assert.doesNotThrow(()=>api.sqValidateManifest(manifest),
  'A/K and B/m/s with separate real OpenFOAM dimensions must both survive');
 const wrongUnit=structuredClone(manifest);
 wrongUnit.frames[1].views[1].paintedLegends[0].unit='K';
 assert.throws(()=>api.sqValidateManifest(wrongUnit),/original frame|source order|PNG evidence/i,
  'Cannot label the independent comparison velocity as the primary temperature');
 const duplicated=structuredClone(manifest);
 duplicated.frames[0].views[1].paintedLegends.push(
  {...duplicated.frames[0].views[1].paintedLegends[0]});
 assert.throws(()=>api.sqValidateManifest(duplicated),/original frame|source order|PNG evidence/i,
  'One visible OpenFOAM field must not be counted twice as separate measured scales');
 const safeHidden=structuredClone(manifest);
 safeHidden.frames[0].views[1].paintedLegends=[];
 assert.doesNotThrow(()=>api.sqValidateManifest(safeHidden),
  'A legitimate hidden comparison scale must not invent an obligatory source');
});
test('shareable PNG ZIP records actual sorted independent region view settings without paths',async()=>{
 const {api,manifest}=await specimen();
 const choices=[
  {region:'mold',visible:true,field:'phaseChangeSource:alpha1',storage:'volume',
   component:'value',opacity:.25,palette:'coolwarm'},
  {region:'metal',visible:true,field:'T',
   storage:'volume',component:'value',opacity:1,palette:'viridis'},
  {region:'air',visible:false,field:'',storage:'',
   component:'value',opacity:null,palette:''}
 ];
 manifest.views[0].regionChoices=api.sqArchiveRegionChoices(choices);
 for(const frame of manifest.frames){
  frame.source.regions.push(
   {region:'mold',visible:true,state:'field',field:'phaseChangeSource:alpha1',
    sourceTime:frame.physicalTime,dimensions:'[0 0 0 0 0 0 0]',opacity:.25},
   {region:'air',visible:false,state:'hidden',field:null,
    sourceTime:null,dimensions:null,opacity:null});
  frame.views[0].paintedLegends.push({region:'mold',field:'phaseChangeSource:alpha1',
   component:'value',unit:'dimensionless',sourceTime:frame.physicalTime,
   min:0,max:1,palette:'coolwarm'})
 }

 assert.deepEqual(manifest.views[0].regionChoices.map(c=>c.region),
  ['air','metal','mold']);
 assert.equal(manifest.views[0].regionChoices[2].field,'phaseChangeSource:alpha1');
 assert.doesNotThrow(()=>api.sqValidateManifest(manifest));
 const uncolored=structuredClone(manifest);
 uncolored.frames[0].views[0].paintedLegends=
  uncolored.frames[0].views[0].paintedLegends.filter(x=>x.region!=='mold');
 assert.doesNotThrow(()=>api.sqValidateManifest(uncolored),
  'A physically measured original region can be deliberately uncolored without a scale');
 const built=api.sqArchiveManifest({requestedStart:0,requestedEnd:20,step:1,total:2},
  1920,1080,{scale:true,time:true,axes:true},
  [{key:'primary',caseName:'B13',fieldName:'T',component:'value',
   dimensions:'[0 0 0 1 0 0 0]',
   identity:{caseId:'B13',region:'metal'},regionChoices:choices}]);
 assert.equal(built.views[0].regionChoices[1].opacity,1);
 assert.equal(built.views[0].regionChoices[2].opacity,.25);
 assert.equal(built.views[0].regionChoices[2].palette,'coolwarm');
 assert.equal(built.views[0].regionChoices[0].visible,false);
 const altered={...built,views:[{...built.views[0],regionChoices:built.views[0].regionChoices.map(c=>({...c}))}]};
 altered.views[0].regionChoices[2].opacity=.8;
 assert.notEqual(await api.sqHash(JSON.stringify(built),digest),
  await api.sqHash(JSON.stringify(altered),digest),
  'The original session hash must bind independent region opacity and palette');
 for(const change of [
  m=>{m.views[0].regionChoices[0].visible=null},
  m=>{m.views[0].regionChoices[0].visible=true},
  m=>{m.views[0].regionChoices[2].opacity=.8},
  m=>{m.views[0].regionChoices[2].palette='turbo'},
  m=>{m.views[0].regionChoices[2].field='U'},
  m=>{m.views[0].regionChoices[1].field='C:\\Users\\private'},
  m=>{m.views[0].regionChoices[1].palette='unknown'},
  m=>{m.views[0].regionChoices[2].opacity=2},
  m=>{m.views[0].regionChoices[1].storage='C:/private'},
  m=>{m.views[0].regionChoices[1].region='../metal'},
  m=>{m.views[0].regionChoices.push({...m.views[0].regionChoices[2]})},
  m=>{m.views[0].regionChoices.reverse()}
 ]){
  const copy=structuredClone(manifest);change(copy);
  assert.throws(()=>api.sqValidateManifest(copy),/region|original|visualization/i,
   'Tampered archived original region selection must not be accepted')
 }
 const legacy=structuredClone(manifest);
 delete legacy.views[0].regionChoices;
 assert.doesNotThrow(()=>api.sqValidateManifest(legacy),
  'Historic scientific PNG ZIPs without new UI state stay verifiable');
});
test('derived A-minus-B frame receipt cannot impersonate native sample, and operand time is independently audited',async()=>{
 const {api,manifest}=await specimen();
 const diff={key:'difference',caseName:'B13 - C14',fieldName:'T delta',component:'value',
  dimensions:'K',identity:{primary:{caseId:'B13',region:'metal'},comparison:{caseId:'C14',region:'metal'},mode:'absolute'}};
 manifest.views.push(diff);
 for(const frame of manifest.frames){
  const t=frame.physicalTime,primary=structuredClone(frame.views[0].timeSupport);
  const comparison=t===0?
    {basis:'native',sourceTime:t,renderedTime:t,sourceTimes:[t],targetTime:t,delta:0,independent:false}:
    {basis:'nearest',sourceTime:t+1,renderedTime:t+1,sourceTimes:[t+1],targetTime:t,delta:1,independent:false};
  const support={basis:'difference',sourceTime:null,renderedTime:t,targetTime:t,delta:null,
   independent:false,operands:{primary,comparison}};
  frame.views.push({...structuredClone(diff),sourceTime:null,renderedTime:t,
   timeSupport:support,paintedLegends:[],physicalAxes:false});
 }
 assert.doesNotThrow(()=>api.sqValidateManifest(manifest));
 const basis=api.sqCountTimeBases(manifest);
 assert.equal(basis[1].difference,2);
 assert.equal(basis[1].differenceOperandNearest,1);
 assert.equal(basis[1].native,0,'A-derived-B must never count as an original CFD field');
 for(const mutation of [
  m=>{m.frames[0].views[1].timeSupport.basis='native'},
  m=>{m.frames[0].views[1].timeSupport.delta=0},
  m=>{m.frames[0].views[1].timeSupport.operands.primary.sourceTimes=[20]},
  m=>{m.frames[1].views[1].timeSupport.operands.comparison.delta=0},
  m=>{m.frames[1].views[1].timeSupport.independent=true}
 ]){
  const corrupt=structuredClone(manifest);mutation(corrupt);
  assert.throws(()=>api.sqValidateManifest(corrupt),/original frame|source order|PNG evidence/i)
 }
});
test('scientific ZIP part names encode physical interval, resolution and immutable SHA session',()=>{
 const api=makeApi(),source={requestedStart:2.5,requestedEnd:300,step:2,total:75},
   session='a'.repeat(64),other='b'.repeat(64);
 const a=api.sqBatchDownloadName('C14_phaseChangeSource_alpha1',1,source,1920,1080,session);
 assert.equal(a,'C14_phaseChangeSource_alpha1_2.5-300s_1920x1080_session_'+
  'a'.repeat(20)+'_part_00001_of_75_frames.zip');
 assert.notEqual(a,api.sqBatchDownloadName('C14_phaseChangeSource_alpha1',1,source,1920,1080,other));
 assert.notEqual(a,api.sqBatchDownloadName('C14_phaseChangeSource_alpha1',1,
  {...source,requestedStart:3},1920,1080,session));
 assert.notEqual(a,api.sqBatchDownloadName('C14_phaseChangeSource_alpha1',1,source,3840,2160,session));
 assert.notEqual(a,api.sqBatchDownloadName('C14_phaseChangeSource_alpha1',2,source,1920,1080,session));
 const longValidCase='OriginalScientificCase_'+('v'.repeat(400));
 const safe=api.sqBatchDownloadName(longValidCase,1,source,1920,1080,session);
 assert(safe.length<255,'Long OpenFOAM names must fit Windows filename limits');
 assert(!safe.includes('v'.repeat(100)),'The source name remains full inside the ZIP, not filesystem filename');
 assert.match(safe,/session_[a-f0-9]{20}_part_00001/);

 for(const [name,n,sel,width,height,sha] of [
  ['../private',1,source,1920,1080,session],
  ['B13',0,source,1920,1080,session],
  ['B13',1,source,0,1080,session],
  ['B13',1,source,1920,1080,'invalid'],
  ['B13',1,{...source,total:0},1920,1080,session],
  ['B13',1,{...source,requestedStart:NaN},1920,1080,session]
 ]){
  assert.throws(()=>api.sqBatchDownloadName(name,n,sel,width,height,sha),/source identity/i)
 }
});
