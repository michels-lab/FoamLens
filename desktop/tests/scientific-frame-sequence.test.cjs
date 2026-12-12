'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const {webcrypto}=require('node:crypto');
const directory=path.join(__dirname,'../src/FoamLensDesktop/frontend');
const source=fs.readFileSync(path.join(directory,'v35-scientific-frame-sequence.js'),'utf8');
const photo=fs.readFileSync(path.join(directory,'v16-multipanel-export.js'),'utf8');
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
  vaPublicIdentity:x=>x,
  vaPublicCaseId:x=>x,vaUi:en=>en,...overrides};
 return new Function(...Object.keys(deps),core+
  ';return {sqSchema,sqHash,sqFile,sqPublicLabel,sqPublicFieldLabel,sqArchiveManifest,sqValidateManifest,sqAssembleArchive,sqAuditArchive,sqExportFrames,sqSnapshotControls,sqCheckControls}')(
  ...Object.values(deps))
}
async function specimen(){
 const api=makeApi();
 const times=[0,20],pngs=times.map(()=>png()),selected={start:0,end:1,step:1,total:2,requestedStart:0,requestedEnd:20};
 const views=[{key:'primary',caseName:'B13',fieldName:'T',component:'value',dimensions:'K',
  identity:{caseId:1,region:'metal',association:'volume'}}];
 const manifest=api.sqArchiveManifest(selected,2,2,{scale:true,time:true,axes:false},views),entries=[];
 for(let i=0;i<times.length;i++){
  const data=pngs[i],file=api.sqFile(i);
  entries.push({name:file,data});
  manifest.frames.push({frameIndex:i,catalogIndex:i,physicalTime:times[i],
   image:{file,bytes:data.byteLength,sha256:await api.sqHash(data,digest)},
   source:{physicalTime:times[i],caseId:'B13',regions:[]},
   views:[{key:'primary',renderedTime:times[i],sourceTime:times[i],
     timeSupport:{basis:'native',sourceTime:times[i]}}]})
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
 const select=walk(root,'fvSequenceDpi'),button=walk(root,'fvVideoFrames');
 assert(select);assert(button);assert.equal(select.children.length,3);
 translation='data-fl-es';translated(root);
 assert.equal(walk(root,'fvSequenceDpi'),select,'Changing language must not remove the select');
 assert.equal(select.children[0].textContent,'Predeterminado');
 const label=select.parentElement.children.find(x=>x.tag==='span');
 assert.equal(label.textContent,'Densidad de impresión PNG (solo metadatos)');
 translated(root);install();
 assert.equal(walk(root,'fvSequenceDpi'),select,'Repeated translation/install must preserve current selection');
 assert.equal(root.children[0].children.filter(x=>x.id==='fvVideoFrames').length,1);
});
test('changing original time selection or DPI during frame encoding invalidates the frozen job',()=>{
 const opts={
  fvVideoStart:{value:'0'},fvVideoEnd:{value:'2'},
  fvVideoStep:{value:'1'},fvVideoResolution:{value:'1920x1080'},
  fvSequenceDpi:{value:'300'}
 };
 let sourceKey='B13-metal-T';
 const api=makeApi({document:{getElementById:id=>opts[id]||null},
  vaTimeSourceKey:()=>sourceKey,vaOptionTime:el=>Number(el?.value)});
 const snapshot=api.sqSnapshotControls();api.sqCheckControls(snapshot);
 opts.fvSequenceDpi.value='600';
 assert.throws(()=>api.sqCheckControls(snapshot),/Frame range/);
 opts.fvSequenceDpi.value='300';opts.fvVideoEnd.value='1';
 assert.throws(()=>api.sqCheckControls(snapshot),/Frame range/);
 opts.fvVideoEnd.value='2';sourceKey='other-physical-case';
 assert.throws(()=>api.sqCheckControls(snapshot),/Frame range/);
});

async function sequenceFailureTrial(mode){
 const vaState={exporting:false,cancelRequested:false,phase:'idle'},downloads=[],ranges=[],statuses=[];
 let currentTime=0,encoded=0,restores=0,sourceName='B13-primary';
 const elements={
  fvVideoStart:{value:'0'},fvVideoEnd:{value:'1'},
  fvVideoStep:{value:'1'},fvVideoResolution:{value:mode==='qualified'?'2x2':'1280x720'},
  fvSequenceDpi:{value:'default'},fvVideoFrames:{disabled:false},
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
  document,window:{FoamLensRegionScene:{state:()=>({})}},vaState,
  vaUi:x=>x,vaTimes:()=>[0,20],vaTimeSourceKey:()=>sourceName,
  vaOptionTime:el=>Number(el.value),vaValidateTimeSelectors:()=>{},
  vaFrameSelection:()=>({start:0,end:1,step:1,total:2,last:1,requestedStart:0,requestedEnd:20}),
  vaSelectedAnnotations:()=>({scale:true,time:true,axes:false}),
  vaDescriptorList:descriptors,vaSetStatus:(x,err)=>statuses.push({x,err}),
  fvStopPlayback:()=>{},fcStopAllIndependentPlayback:()=>{},
  vaCurrentSourcePlan:()=>actualSources,
  vaCheckSession:()=>{if(vaState.cancelRequested)throw Error('Original frame sequence cancelled')},
  vaRequireAnnotations:()=>{},vaPreload:async()=>({primary:{min:0,max:2}}),
  vaApplyRanges:x=>ranges.push(x),
  vaLoadPlannedTime:async(time)=>{
   currentTime=time;
   if(time===20&&mode==='cancel')vaState.cancelRequested=true;
   return descriptors()
  },
  meSources:()=>actualSources,meFreezeFigureSources:()=>()=>{},
  vaFrameEvidence:time=>({physicalTime:time,caseId:'B13',regions:[]}),
  vaTimeSupports:(ds,t)=>[{basis:'native',sourceTime:t,renderedTime:t,targetTime:t}],
  vaDrawComposite:async(out,w,h)=>{out.width=w;out.height=h;return[{key:'primary',legends:[],physicalAxes:false}]},
  meEncodeFigurePng:async()=>{
   encoded++;
   if(mode==='drift')sourceName='Different-case-after-PNG';
   return new Blob([png()],{type:'image/png'})
  },
  vaSameSourcePlan:()=>true,vaRestoreTimeIndex:()=>0,
  fvLoadFrame:async()=>{restores++},
  cgDownloadZip:(name,data)=>downloads.push({name,data})
 });
 const result=await api.sqExportFrames({download:true});
 return{result,vaState,downloads,ranges,statuses,encoded,restores,elements}
}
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
