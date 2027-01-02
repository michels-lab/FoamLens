'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const cp=require('node:child_process');
const source=fs.readFileSync(path.join(__dirname,'../src/FoamLensDesktop/frontend/v14-animation-export.js'),'utf8');
assert.doesNotThrow(()=>new Function(source),'The actual shipped 3D video source must parse');
const begin=source.indexOf('function vaVideoBackend(format){'),end=source.indexOf('async function vaVerifyMediaContainer(',begin);
assert(begin>=0&&end>begin,'Real built-in codec fallback, not a copied standalone fake, must exist');
const api=new Function('vaOfflineEncoderAvailable','vaUi',
 source.slice(begin,end)+';return {vaVideoBackend,vaJpegVideoFrame,vaAviMjpegBlob,vaFinalizeAviVideo,vaVerifyAviContainer,vaAviUint32,vaAviNextLength}')(
 ()=>null,(en)=>en);
// A deterministic, independently encoded baseline JPEG (64 x 64 synthetic
// blue frame); this fixture is NOT an OpenFOAM or experimental result.
const malformed=Buffer.from('/9j/4AAQSkZJRgABAgAAAQABAAD//gAQTGF2YzYxLjE5LjEwMQD/2wBDAAgGBgcGBwgICAgICAkJCQoKCgkJCQkKCgoKCgoMDAwKCgoKCgoKCgoKDAwMDA0ODQ0NDA0ODg8PDxISEREVFRUZGR//xABNAAEBAAAAAAAAAAAAAAAAAAAABwEBAQEAAAAAAAAAAAAAAAAAAAUHEAEAAAAAAAAAAAAAAAAAAAAAEQEAAAAAAAAAAAAAAAAAAAAA/8AAEQgAQABAAwEiAAIRAAMRAP/aAAwDAQACEQMRAD8AjgDf0sAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB/9k=','base64');
const jpegBytes=Buffer.from('/9j/4AAQSkZJRgABAgAAAQABAAD//gAQTGF2YzYxLjE5LjEwMQD/2wBDAAgEBAQEBAUFBQUFBQYGBgYGBgYGBgYGBgYHBwcICAgHBwcGBgcHCAgICAkJCQgICAgJCQoKCgwMCwsODg4RERT/xABNAAEBAAAAAAAAAAAAAAAAAAAABwEBAQEAAAAAAAAAAAAAAAAAAAUHEAEAAAAAAAAAAAAAAAAAAAAAEQEAAAAAAAAAAAAAAAAAAAAA/8AAEQgAQABAAwEiAAIRAAMRAP/aAAwDAQACEQMRAD8AjgDf0sAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB/9k=','base64');
const jpeg=()=>new Blob([jpegBytes],{type:'image/jpeg'});
function canvas(frame=jpeg()){return {width:64,height:64,toBlob(cb,type){assert.equal(type,'image/jpeg');queueMicrotask(()=>cb(frame))}}}
test('automatic video mode works without any browser MediaRecorder or captureStream codec',()=>{
 assert.deepEqual(api.vaVideoBackend('auto'),{kind:'avi',mime:'video/x-msvideo'});
 assert.deepEqual(api.vaVideoBackend('avi'),{kind:'avi',mime:'video/x-msvideo'});
 assert.throws(()=>api.vaVideoBackend('mp4'),/unavailable/);
 assert.throws(()=>api.vaVideoBackend('webm'),/unavailable/);
 assert.throws(()=>api.vaVideoBackend('made-up'),/Unknown video format/);
});
test('codec support remains preferred for auto, and explicit formats stay strict',()=>{
 const real=new Function('vaOfflineEncoderAvailable','vaUi',source.slice(begin,end)+';return vaVideoBackend')(
  ()=>true,s=>s);
 assert.equal(real('auto').kind,'offline');
 assert.equal(real('mp4').mime,'video/mp4');
});
test('source JPEG frame verifies actual JPEG bytes before it enters a video',async()=>{
 const result=await api.vaJpegVideoFrame(canvas());
 assert.equal(result.size,jpegBytes.length);
 for(const bad of [new Blob([jpegBytes],{type:'image/png'}),new Blob([Buffer.from('not-jpeg')],{type:'image/jpeg'}),null]){
  await assert.rejects(api.vaJpegVideoFrame(canvas(bad)),/JPEG|frame/i)
 }
 let allowed=true;
 await assert.rejects(api.vaJpegVideoFrame(canvas(),()=>{if(!allowed)throw Error('stale OpenFOAM source');allowed=false}),/stale OpenFOAM source/);
});
test('original export uses source-bound JPEG frames and records actual codec provenance',()=>{
 const start=source.indexOf('async function vaExport(options={}){'),end=source.indexOf('const vaExportPreferencesKey=',start);
 const loop=source.slice(start,end);
 for(const snippet of ['vaLoadPlannedTime(times[i],plan)','vaDrawComposite(composite','vaJpegVideoFrame(composite',
  'vaFinalizeAviVideo(','vaCheckSession(plan)','recording?.close()',
  "if(format==='auto'||backend.kind==='avi')",
  "fallbackReason='offline-finalize-or-decode-failed'"])
  assert(loop.includes(snippet),'Missing full-source recording contract: '+snippet);
 assert(loop.indexOf('vaJpegVideoFrame(composite')<loop.indexOf('await vaFinalizeAviVideo('),
  'Source JPEG staging must finish before video finalization');
 assert(loop.indexOf('await vaFinalizeAviVideo(')<loop.indexOf('a.click()'),
  'Never download an unvalidated or partial scientific video');
 assert(source.includes('if(frames.length!==sourceCount)throw Error('),
  'AVI finalizer must prevent a missing physical OpenFOAM sample');
 assert.match(source,/<option value="avi">AVI \(MJPEG\)<\/option>/);
 assert.match(source,/\['auto','mp4','webm','avi'\]\.includes\(value\.video\.format\)/);
});
test('AVI mux uses exact ordered source frames with complete RIFF and index',async()=>{
 const frames=[await api.vaJpegVideoFrame(canvas()),await api.vaJpegVideoFrame(canvas()),await api.vaJpegVideoFrame(canvas())];
 const file=api.vaAviMjpegBlob(frames,64,64,30);
 assert.equal(file.type,'video/x-msvideo');
 const proof=await api.vaVerifyAviContainer(file,3,frames);
 assert.equal(proof.encodedFrameCount,3);
 assert.equal(proof.sourceSampleMappingVerified,true);
 const bytes=Buffer.from(await file.arrayBuffer());
 assert.equal(bytes.toString('ascii',0,4),'RIFF');
 assert.equal(bytes.readUInt32LE(4),bytes.length-8);
 assert.equal(bytes.toString('ascii',8,12),'AVI ');
 const idx=bytes.lastIndexOf(Buffer.from('idx1'));
 assert(idx>0);
 assert.equal(bytes.readUInt32LE(idx+4),3*16);
 let position=idx+8;
 for(let i=0;i<3;i++,position+=16){
  assert.equal(bytes.toString('ascii',position,position+4),'00dc');
  assert.equal(bytes.readUInt32LE(position+4),0x10);
  assert.equal(bytes.readUInt32LE(position+12),jpegBytes.length);
 }
 await assert.rejects(api.vaVerifyAviContainer(new Blob([Buffer.from('RIFF bad')]),3),/invalid|mismatch/i);
 assert.throws(()=>api.vaAviUint32(0x100000000),/RIFF 4 GiB limit/);
});
test('canonical AVI finalizer rejects incomplete source times and late invalidation',async()=>{
 const frames=[jpeg(),jpeg()];
 let calls=0;
 const check=()=>{calls++};
 const result=await api.vaFinalizeAviVideo(frames,64,64,30,2,check);
 assert(calls>=2);
 assert.equal(result.ext,'avi');assert.equal(result.type,'video/x-msvideo');
 assert.equal(result.encoded.sourceSampleMappingVerified,true);
 assert.equal(result.encoded.encodedFrameCount,2);
 const bytes=Buffer.from(await result.blob.arrayBuffer());
 assert.equal(bytes.toString('ascii',0,4),'RIFF');
 await assert.rejects(()=>api.vaFinalizeAviVideo(frames,64,64,30,3,check),/frame count changed/);
 await assert.rejects(()=>api.vaFinalizeAviVideo(frames,64,64,30,2,()=>{throw Error('source invalidated')}),/source invalidated/);
});
test('Auto retains source JPEGs and uses only the fixed-clock encoder',()=>{
 const run=source.slice(source.indexOf('async function vaExport(options={}){'),source.indexOf('const vaExportPreferencesKey='));
 for(const snippet of ["if(format==='auto'||backend.kind==='avi')","await encoder.add(composite,frame)","await encoder.finish(total)","vaRequirePlaybackDuration(decoded.durationSeconds,total,fps)","await vaFinalizeAviVideo(","recording?.close()"])assert(run.includes(snippet),snippet);
 assert.doesNotMatch(run,/new MediaRecorder|captureStream|vaFrameHoldMs/);
});
test('actual AVI video decodes with ffprobe/ffmpeg where installed',async(t)=>{
 const p=cp.spawnSync('ffprobe',['-version'],{encoding:'utf8'});
 if(p.error||p.status!==0){t.skip('ffprobe unavailable on this runner; container structure covered above');return}
 const frames=[jpeg(),jpeg(),jpeg()];
 const file=api.vaAviMjpegBlob(frames,64,64,30);
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'foamlens-avi-'));
 try{
  const destination=path.join(dir,'scientific-fixture.avi');
  fs.writeFileSync(destination,Buffer.from(await file.arrayBuffer()));
  const checked=cp.spawnSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=codec_name,width,height,nb_frames,r_frame_rate','-of','json',destination],{encoding:'utf8'});
  assert.equal(checked.status,0,checked.stderr);
  const stream=JSON.parse(checked.stdout).streams[0];
  assert.deepEqual([stream.codec_name,stream.width,stream.height,stream.nb_frames,stream.r_frame_rate],['mjpeg',64,64,'3','30/1']);
  const decoder=cp.spawnSync('ffmpeg',['-v','error','-xerror','-i',destination,'-f','null','-'],{encoding:'utf8'});
  assert.equal(decoder.status,0,decoder.stderr);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});

test('AVI format persists across frontend, document-created storage bridge and native CAS',()=>{
 const base=path.join(__dirname,'../src/FoamLensDesktop');
 const boot=fs.readFileSync(path.join(base,'WorkspaceMetadataBootstrap.js'),'utf8');
 const native=fs.readFileSync(path.join(base,'NativeWorkspaceMetadata.cs'),'utf8');
 const start=boot.indexOf('const exportPrefsShape=v=>{');
 const end=boot.indexOf('// Match native WorkspaceShape',start);
 assert(start>0&&end>start,'Must execute the original embedded storage validator');
 const shape=new Function('object',boot.slice(start,end)+';return exportPrefsShape')(
  v=>!!v&&typeof v==='object'&&!Array.isArray(v));
 const prefs={
  schema:1,video:{fps:'30',resolution:'1920x1080',format:'avi',scale:true,time:true,axes:false},
  frames:{dpi:'default',mode:'single'},
  photo:{longEdge:3840,background:'white',dpi:'default',scale:true,time:true,axes:false,archive:false}
 };
 assert.equal(shape(prefs),true,'Document-created WebView2 storage must not reject AVI');
 assert.equal(shape({...prefs,video:{...prefs.video,format:'flv'}}),false,'Unknown codecs must remain rejected');
 assert.equal(shape({...prefs,video:{...prefs.video,caseRoot:'private/source'}}),false,'No source path in export preferences');
 assert.match(source,/\['auto','mp4','webm','avi'\]\.includes\(value\.video\.format\)/);
 assert(native.includes('Choice(video, "format", "auto", "mp4", "webm", "avi")'));
 assert(native.includes('Native video AVI preference did not persist'),'Must exercise actual native CAS restore');
 assert(native.includes('"\\"format\\":\\"flv\\""'),'Unknown formats must have a native negative fixture');
});
test('native original OpenFOAM Windows smoke includes actual JPEG AVI and missing VideoEncoder',()=>{
 const host=fs.readFileSync(path.join(__dirname,'../src/FoamLensDesktop/Program.cs'),'utf8');
 for(const marker of [
  'const decodeAviVideo=async blob=>',
  "videoControls[5].value='avi'",
  'await decodeAviVideo(aviOutput.blob)',
  "Object.defineProperty(window,'VideoEncoder'",
  "videoControls[5].value='auto'",
  'await decodeAviVideo(noCodecOutput.blob)',
  "noCodecOutput.provenance?.media?.container!=='avi'"
 ])assert(host.includes(marker),'Missing genuine installed-WebView2 video smoke: '+marker);
});


test('completed save is separate from encoding, cancellation and interrupted writes',()=>{
 const start=source.indexOf('function vaReportDownloadOutcome(status,url){');
 const end=source.indexOf("const vaExportPreferencesKey=",start);
 assert(start>=0&&end>start,'Original in-app save receipt handler missing');
 const messages=[],revoked=[],pending=new Set(['blob:1','blob:2']),state={},button={disabled:true};
 let refreshes=0;
 const report=new Function('vaSetStatus','vaUi','vaPendingVideoDownloads','URL','vaState','document','vaRefreshExportRibbon',
  source.slice(start,end)+';return vaReportDownloadOutcome')(
  (message,error=false)=>messages.push({message,error}),en=>en,pending,
  {revokeObjectURL:url=>revoked.push(url)},state,{getElementById:()=>button},()=>refreshes++);
 assert.equal(report('completed','blob:other'),false);
 assert.equal(report('completed','blob:1'),true);
 assert.equal(report('interrupted','blob:1'),false,'Late callback cannot affect the next file');
 assert.equal(state.saveOutcome,'completed');assert.equal(button.disabled,true);
 assert.deepEqual([...pending],['blob:2']);
 assert.equal(report('cancelled','blob:2'),true);assert.equal(button.disabled,false);
 pending.add('blob:3');
 assert.equal(report('fabricated','blob:3'),false);
 assert.equal(report('interrupted','blob:3'),true);
 assert.equal(messages.length,3);assert.equal(refreshes,3);
 assert.equal(pending.size,0,'Native save acknowledgement must release held video memory');
 assert.deepEqual(revoked,['blob:1','blob:2','blob:3']);
 assert.match(messages[0].message,/saved successfully/);
 assert.equal(messages[0].error,false);
 assert.match(messages[1].message,/cancelled/);assert.equal(messages[1].error,true);
 assert.match(messages[2].message,/interrupted/);assert.equal(messages[2].error,true);
 const run=source.slice(source.indexOf('async function vaExport(options={}){'),start);
 assert(run.includes('confirm the Save Video dialog'),'Never claim downloaded before the disk write completes');
 assert(run.includes('vaPendingVideoDownloads.add(url)'),'Desktop download URL must remain valid until the native completion event');
 assert(!run.includes('setTimeout(()=>URL.revokeObjectURL(url),30000)'),
  'The 30-second revoke once interrupted real video saves');
 assert(run.includes("if(hostSave){vaState.saveOutcome='pending';vaPendingVideoDownloads.add(url)}"),
  'Keep original browser and WebView2 download lifetimes separate');

});
test('native Windows WebView2 owns safe Save Video path and verifies real downloaded bytes',()=>{
 const host=fs.readFileSync(path.join(__dirname,'../src/FoamLensDesktop/Program.cs'),'utf8');
 for(const token of [
  'CoreWebView2.DownloadStarting += (_, e) => OnScientificVideoDownloadStarting(e)',
  'OnScientificVideoDownloadStarting(CoreWebView2DownloadStartingEventArgs e)',
  'origin.StartsWith("blob:https://foamlens.local/"',
  'new SaveFileDialog','var deferral = e.GetDeferral()','finally { deferral.Complete(); }',
  'operation.StateChanged -= OnStateChanged','saved.Length == operation.BytesReceived',
  'JsonSerializer.Serialize(origin)','SHA256.HashData(savedVideoBytes)',
  'window.__foamLensSmokeFinalizeAvi=vaFinalizeAviVideo',
  "videoApi.getSaveOutcome()!=='completed'",
  "gate?.videoBackend!=='avi'",

  'e.ResultFilePath = chosen',
  'CoreWebView2DownloadState.Completed',
  'CoreWebView2DownloadState.Interrupted',
  'savedVideoPath = await _videoDownloadSmokeCompletion.Task.WaitAsync',
  'BinaryPrimitives.ReadUInt32LittleEndian(savedVideoBytes.AsSpan(4, 4))',
  'const diskOutput=await videoApi.exportVideo({download:true});',
  'FoamLens actual WebView2 video download passed',
  "window.__foamLensVideoSmokeResult=await nativeAviFallback('browser-codec-unavailable')",
  'const output=await vaFinalizeAviVideo(frames,160,90,12,5)',
  "window.__foamLensVideoSmokeResult=await nativeAviFallback('offline-runtime-failed')"
 ])assert(host.includes(token),'Original native download integration missing: '+token);
 assert(host.includes('Regex.IsMatch(name, @"^[A-Za-z0-9._-]+\\.(?:avi|mp4|webm)$"'),'A downloaded file name must not escape the output path');
 assert(!host.includes("{ok:false,reason:'MediaRecorder unavailable'}"),
  'A codec-less original WebView2 must prove the AVI path, not fail before the actual OpenFOAM test');
 assert(host.includes('OverwritePrompt = false')&&host.includes('if (File.Exists(picker.FileName))'),
  'The WebView2 download target must not silently overwrite an existing scientific video');
});

test('AVI verification derives frame count from the bytes and rejects corrupt order, index, JPEG and clocks',async()=>{
 const frames=[jpeg(),jpeg(),jpeg()];
 const file=api.vaAviMjpegBlob(frames,64,64,24);
 const b=Buffer.from(await file.arrayBuffer());
 const idx=b.lastIndexOf('idx1'),first=b.indexOf('movi')+4,second=first+8+jpegBytes.length+(jpegBytes.length%2);
 await assert.rejects(api.vaFinalizeAviVideo([new Blob([malformed],{type:'image/jpeg'})],64,64,24,1),/JPEG/);
 await assert.rejects(api.vaVerifyAviContainer(file,2),/AVI/);
 await assert.rejects(api.vaFinalizeAviVideo(frames,128,64,24,3),/JPEG|dimensions/);
 for(const at of [0,16,32,48,64,108,116,128,140,188,212,220,first,first+4,first+8,
     second+8+jpegBytes.length-1,idx,idx+4,idx+8,idx+12,idx+16,idx+20,idx+32,idx+48]){
  const copy=Buffer.from(b);copy[at]^=1;
  await assert.rejects(api.vaVerifyAviContainer(new Blob([copy]),3,frames),/AVI|JPEG/,'invalid offset '+at);
 }
 const changed=Buffer.from(b);changed[second+8+jpegBytes.length-8]^=1;
 await assert.rejects(api.vaVerifyAviContainer(new Blob([changed]),3,frames),/source|JPEG/);
 assert.equal((await api.vaVerifyAviContainer(file,3)).sourceSampleMappingVerified,false);
});

// FFmpeg color sources, synthetic red / green / blue, 256 x 144.
const syntheticJpegs=[
 Buffer.from('/9j/4AAQSkZJRgABAgAAAQABAAD//gAQTGF2YzYxLjE5LjEwMQD/2wBDAAgEBAQEBAUFBQUFBQYGBgYGBgYGBgYGBgYHBwcICAgHBwcGBgcHCAgICAkJCQgICAgJCQoKCgwMCwsODg4RERT/xABNAAEBAAAAAAAAAAAAAAAAAAAABgEBAQEAAAAAAAAAAAAAAAAAAAYHEAEAAAAAAAAAAAAAAAAAAAAAEQEAAAAAAAAAAAAAAAAAAAAA/8AAEQgAkAEAAwEiAAIRAAMRAP/aAAwDAQACEQMRAD8AiwEo38AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB/9k=','base64'),
 Buffer.from('/9j/4AAQSkZJRgABAgAAAQABAAD//gAQTGF2YzYxLjE5LjEwMQD/2wBDAAgEBAQEBAUFBQUFBQYGBgYGBgYGBgYGBgYHBwcICAgHBwcGBgcHCAgICAkJCQgICAgJCQoKCgwMCwsODg4RERT/xABMAAEBAAAAAAAAAAAAAAAAAAAABQEBAQAAAAAAAAAAAAAAAAAAAAcQAQAAAAAAAAAAAAAAAAAAAAARAQAAAAAAAAAAAAAAAAAAAAD/wAARCACQAQADASIAAhEAAxEA/9oADAMBAAIRAxEAPwCsAlaKAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/2Q==','base64'),
 Buffer.from('/9j/4AAQSkZJRgABAgAAAQABAAD//gAQTGF2YzYxLjE5LjEwMQD/2wBDAAgEBAQEBAUFBQUFBQYGBgYGBgYGBgYGBgYHBwcICAgHBwcGBgcHCAgICAkJCQgICAgJCQoKCgwMCwsODg4RERT/xABNAAEBAAAAAAAAAAAAAAAAAAAABwEBAQEAAAAAAAAAAAAAAAAAAAUHEAEAAAAAAAAAAAAAAAAAAAAAEQEAAAAAAAAAAAAAAAAAAAAA/8AAEQgAkAEAAwEiAAIRAAMRAP/aAAwDAQACEQMRAD8AjgDf0sAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB/9k=','base64'),
];
// Exercise the production export loop, not the spelling of its branches.
// The synthetic canvas adapter supplies three known JPEG samples; it is not
// a substitute for the native QuickCup WebView2 render and disk tests.
function videoSession({format='auto',fault='',hook=()=>{}}={}){
 const frames=syntheticJpegs,clock=[0,.125,20],loads=[],requested=[],released=[],downloads=[],errors=[];
 let current=1,api,staged=0;
 const scene={caseId:3,choices:new Map(),layers:new Map()};
 const selector=i=>({value:String(i),dataset:{},selectedOptions:[{dataset:{physicalTime:String(clock[i])}}]});
 const nodes={fvVideoStart:selector(0),fvVideoEnd:selector(2),fvVideoFps:{value:'24'},fvVideoResolution:{value:'256x144'},
  fvVideoFormat:{value:format},fvVideoStep:{value:'1'},fvVideoTime:{checked:true},fvVideoScale:{checked:false},
  fvVideoAxes:{checked:false},fvRegion:{value:'solid'},fvVideoExport:{disabled:false},fvVideoStatus:{textContent:'',classList:{toggle(){}}}};
 const hit=event=>hook(event,{nodes,api,clock});
 class Canvas{
  constructor(){this.width=64;this.height=64}
  closest(){return null}
  getContext(){return {drawImage(){},fillText(){},fillRect(){}}}
  toBlob(callback){staged++;hit('jpeg');callback(new Blob([frames[current]],{type:'image/jpeg'}))}
  captureStream(){
   const track={kind:'video',readyState:'live',requestFrame(){
    if(fault==='capture'&&current===1)throw Error('stream lost');
    requested.push(clock[current])
   },stop(){released.push('track');this.readyState='ended'}};
   return {getTracks:()=>[track],getVideoTracks:()=>[track]}
  }
 }
 class FakeVideoFrame{
  constructor(canvas,clock){Object.assign(this,clock)}close(){}
 }
 class Encoder{
  static async isConfigSupported(){return {supported:true}}
  constructor({output,error}){this.output=output;this.error=error;this.encodeQueueSize=0}
  configure(){if(fault==='start')throw Error('start failed')}
  encode(frame){
   if(fault==='capture'&&current===1)throw Error('stream lost');
   requested.push(clock[current]);
   const payload=new Uint8Array([1,2,3]);
   this.output({timestamp:frame.timestamp,duration:frame.duration,type:'key',byteLength:payload.length,copyTo(x){x.set(payload)}},{decoderConfig:{description:Uint8Array.of(1,2,3)}});
  }
  async flush(){hit('stop');if(fault==='stop')throw Error('stop failed')}
  close(){released.push('encoder')}
 }
 nodes.source=new Canvas();
 const document={getElementById:id=>nodes[id],body:{appendChild(){}},
  createElement:tag=>tag==='canvas'?new Canvas():{click(){downloads.push(this.download);hit('native-save')},remove(){}}};
 const window={chrome:{webview:{}},FoamLensRegionScene:{state:()=>scene},
  FoamLensFieldView:{renderAtSize:()=>nodes.source,getVideoDescriptor:()=>({key:'primary',canvasId:'source',caseName:'Synthetic',
   fieldName:'T',time:clock[current],range:{valid:true,min:300,max:900}})}};
 const deps={window,document,console:{error:e=>errors.push(e.message),warn(){}},HTMLCanvasElement:Canvas,
  VideoEncoder:fault==='absent'?undefined:Encoder,VideoFrame:FakeVideoFrame,
  fvCurrentFieldGroup:()=>({times:clock}),fvLoadFrame:async i=>{loads.push(i);current=i},
  fvRegionScene:scene,meFieldIdentityForKey:()=>({caseId:3,region:'solid',association:'cell'}),
  mePhotoLegendText(){},URL:{createObjectURL:()=>'blob:fixture',revokeObjectURL(){}}};
 api=new Function(...Object.keys(deps),source.slice(0,source.indexOf('function vaInstallUi('))+
  ';return {vaTimeSourceKey,vaExport,vaRequestCancel,vaState,vaReportDownloadOutcome,vaUpdateVideoSummary}')(...Object.values(deps));
 for(const el of [nodes.fvVideoStart,nodes.fvVideoEnd])el.dataset.videoSourceKey=api.vaTimeSourceKey();
 return {api,nodes,loads,requested,released,downloads,errors,get staged(){return staged}}
}
test('production Auto delivers one indexed frame per time after missing, startup, mid-stream and stop failures',async()=>{
 for(const [fault,reason,requests] of [['absent','codec-unavailable',[]],['start','offline-codec-unavailable',[]],
   ['capture','offline-encode-failed',[0]],['stop','offline-finalize-or-decode-failed',[0,.125,20]]]){
  const session=videoSession({fault});
  const result=await session.api.vaExport();
  assert.ok(result,session.errors.join(' '));
  const {blob,provenance:p}=result;
  assert.equal(p.media.fallbackReason,reason);
  assert.equal(p.media.sourceSampleMappingVerified,true);
  assert.equal(p.media.encodedFrameCount,3);
  assert.deepEqual(p.frames.map(f=>f.physicalTime),[0,.125,20]);
  assert.deepEqual(p.frames.map(f=>f.views[0].sourceTime),[0,.125,20]);
  assert.deepEqual(p.frames.map(f=>f.playbackTimestampUs),[0,41667,83333]);
  assert(p.frames.every(f=>f.observedDwellMs===null));
  assert.deepEqual(session.requested,requests);
  assert.deepEqual(session.released,fault==='absent'?[]:['encoder']);
  assert.deepEqual(session.loads,[0,1,2,0,0,1,2,1],'No re-scan or replay after a late codec failure');
  assert.equal(session.staged,3);assert.equal(session.api.vaState.phase,'idle');
  assert.deepEqual(session.downloads,['Synthetic_T_0-20s.avi']);
  assert.equal(await session.api.vaExport(),null,'Must wait for this exact native save');
  assert.equal(session.api.vaReportDownloadOutcome('completed','blob:unrelated'),false);
  assert.equal(session.api.vaReportDownloadOutcome('completed','blob:fixture'),true);
  assert.equal(session.nodes.fvVideoExport.disabled,false);
  const data=Buffer.from(await blob.arrayBuffer()),idx=data.lastIndexOf('idx1'),base=data.indexOf('movi');
  if(fault==='stop'&&!cp.spawnSync('ffmpeg',['-version']).error){
   const decoded=cp.spawnSync('ffmpeg',['-v','error','-xerror','-i','pipe:0','-vf','scale=1:1','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{input:data});
   assert.equal(decoded.status,0,String(decoded.stderr));
   assert.equal(decoded.stdout.length,9);
   decoded.stdout.forEach((v,i)=>assert(Math.abs(v-(i%4===0?255:0))<6,'Unexpected decoded color or order: '+[...decoded.stdout]));
  }
  for(let i=0;i<3;i++){
   const offset=base+data.readUInt32LE(idx+16+i*16)+8;
   assert.deepEqual(data.subarray(offset,offset+data.readUInt32LE(idx+20+i*16)),syntheticJpegs[i]);
  }
 }
});
test('a codec failure never swallows cancel, changed clocks, changed annotations or a strict format',async()=>{
 for(const [when,action,pattern] of [
  ['jpeg',({api})=>api.vaRequestCancel(),/cancelled/],
  ['stop',({api})=>api.vaRequestCancel(),/cancelled/],
  ['stop',({nodes})=>nodes.fvVideoAxes.checked=true,/annotations changed/],
  ['jpeg',({nodes})=>nodes.fvVideoStep.value='2',/range, step/],
  ['stop',({nodes})=>nodes.fvVideoFormat.value='webm',/range, step/],
  ['stop',({nodes})=>nodes.fvVideoFps.value='60',/range, step/],
  ['stop',({clock})=>clock.push(21),/catalog changed/]
 ]){
  const s=videoSession({hook:(event,env)=>{if(event===when)action(env)}});
  assert.equal(await s.api.vaExport(),null);
  assert.match(s.errors[0],pattern);assert.equal(s.api.vaState.lastExportProvenance,null);
  assert.equal(s.api.vaState.exporting,false);assert.deepEqual(s.downloads,[]);
  assert.equal(s.loads.at(-1),1);assert.deepEqual(s.released,['encoder']);
 }
 const strict=videoSession({format:'mp4',fault:'capture'});
 assert.equal(await strict.api.vaExport(),null);assert.deepEqual(strict.downloads,[]);
 assert.equal(strict.staged,0);assert.match(strict.errors[0],/stream lost/);
});

test('video summary separates physical sampling, actual last sample and requested playback',()=>{
 const {api,nodes}=videoSession({fault:'absent'});
 nodes.fvVideoSummary={};nodes.fvVideoStep.value='3';api.vaUpdateVideoSummary();
 assert.match(nodes.fvVideoSummary.textContent,/1 samples · 0 → 0 s .*requested end 20 s.*AVI .*0.04 s/);
 nodes.fvVideoStep.value='1';api.vaUpdateVideoSummary();
 assert.match(nodes.fvVideoSummary.textContent,/3 samples · 0 → 20 s · AVI .*0.13 s/);
 nodes.fvVideoStep.value='0';api.vaUpdateVideoSummary();assert.match(nodes.fvVideoSummary.textContent,/Invalid/);
 nodes.fvVideoStep.value='1';nodes.fvVideoFormat.value='mp4';api.vaUpdateVideoSummary();
 assert.match(nodes.fvVideoSummary.textContent,/unavailable/);
 nodes.fvAnimationPanel={dataset:{vaMode:'png'}};api.vaUpdateVideoSummary();
 assert.match(nodes.fvVideoSummary.textContent,/3 samples · 0 → 20 s · one original PNG per selected time/);
 assert.doesNotMatch(nodes.fvVideoSummary.textContent,/unavailable|fps|AVI/);
});

test('AVI byte budget includes odd JPEG padding and index entries before staging a large file',()=>{
 const padded=new Blob([jpegBytes,new Uint8Array(1)],{type:'image/jpeg'});
 const n=api.vaAviNextLength(api.vaAviNextLength(224,jpegBytes.length),padded.size);
 assert.equal(n,api.vaAviMjpegBlob([jpeg(),padded],64,64,30).size-8);
 assert.equal(api.vaAviNextLength(0xffffffde,7),0xfffffffe);
 assert.equal(api.vaAviNextLength(0xffffffde,9),null);
 assert.throws(()=>api.vaAviNextLength(224,NaN),/size/);
});

test('immediate native save receipts cannot be overwritten by a stale encoding message',async()=>{
 for(const outcome of ['completed','cancelled','interrupted']){
  const s=videoSession({fault:'absent',hook:(event,{api})=>{
   if(event==='native-save')assert.equal(api.vaReportDownloadOutcome(outcome,'blob:fixture'),true)
  }});
  assert.ok(await s.api.vaExport());
  assert.equal(s.api.vaState.saveOutcome,outcome);
  assert.match(s.nodes.fvVideoStatus.textContent,outcome==='completed'?/saved successfully/:new RegExp(outcome));
  assert.doesNotMatch(s.nodes.fvVideoStatus.textContent,/confirm the Save/);
  assert.equal(s.nodes.fvVideoExport.disabled,false);
 }
});

// Direct regression for the owner's 201-sample/30 FPS case. The source
// samples here are synthetic; no private CFD video is checked into Git.
const fixedClock=new Function(source.slice(source.indexOf('function vaOfflineClock('),source.indexOf('async function vaExport(options={})'))+';return {vaOfflineClock,vaOfflineMp4,vaOfflineWebm,vaRequirePlaybackDuration,vaOfflineEncoder,vaVerifyFixedWebm}')();
const mp4Proof=new Function(source.slice(source.indexOf('async function vaMp4VideoSampleEvidence('),source.indexOf('// Verify the real encoder output'))+';return vaVerifyMp4Exact')();
test('background export yields to posted tasks with no visibility-driven timer',async()=>{
 const body=source.slice(source.indexOf('function vaDelay('),source.indexOf('// Resolve the frozen physical timestamp'));
 const posted=new Function('MessageChannel','setTimeout',body+';return vaDelay')(require('node:worker_threads').MessageChannel,()=>{throw Error('timer must not own a zero-delay sample')});
 await Promise.all(Array.from({length:201},()=>posted(0)));
 const fallback=new Function('MessageChannel','setTimeout',body+';return vaDelay')(undefined,(resolve,ms)=>{assert.equal(ms,0);resolve()});
 await fallback(0);
});
test('serialized MP4 verifies the actual clock, payload and fast-start index',async()=>{
 const samples=Array.from({length:201},(_,i)=>({data:Uint8Array.of(i,42,63),type:i===0?'key':'delta'}));
 const blob=fixedClock.vaOfflineMp4(samples,Uint8Array.of(1,2,3),256,144,30);
 const raw=Buffer.from(await blob.arrayBuffer());
 assert(raw.indexOf('moov')<raw.indexOf('mdat'));
 const proof=await mp4Proof(blob,201,()=>{},30);
 assert.equal(proof.containerSampleCount,201);assert.equal(proof.containerClockVerified,true);
 for(const [name,offset] of [['stts',16],['mdhd',16],['stco',12],['stsz',16],['mdat',-4]]){
  const bad=Buffer.from(raw);bad[bad.indexOf(name)+offset]^=1;
  await assert.rejects(mp4Proof(new Blob([bad]),201,()=>{},30),/MP4/,'corrupt '+name);
 }
 await assert.rejects(mp4Proof(blob,200,()=>{},30),/sample count/);
 await assert.rejects(mp4Proof(blob,201,()=>{},24),/clock/);
});
test('serialized WebM rejects missing, duplicate-clock and truncated source frames',async()=>{
 const samples=Array.from({length:201},(_,i)=>({data:Uint8Array.of(i,42,63),type:i===0?'key':'delta'}));
 const blob=fixedClock.vaOfflineWebm(samples,256,144,30),proof=await fixedClock.vaVerifyFixedWebm(blob,201,256,144,30);
 assert.equal(proof.containerSampleCount,201);assert.equal(proof.containerClockVerified,true);
 await assert.rejects(fixedClock.vaVerifyFixedWebm(blob,202,256,144,30),/WebM/);
 await assert.rejects(fixedClock.vaVerifyFixedWebm(blob,201,128,144,30),/WebM/);
 await assert.rejects(fixedClock.vaVerifyFixedWebm(blob.slice(0,blob.size-1),201,256,144,30),/WebM/);
 const raw=Buffer.from(await blob.arrayBuffer()),tag=Buffer.from([0x1f,0x43,0xb6,0x75]),second=raw.indexOf(tag,raw.indexOf(tag)+4);
 assert(second>0);
 const stamp=raw.indexOf(0xe7,second+4);assert(stamp>second);
 raw[stamp+2]^=1;
 await assert.rejects(fixedClock.vaVerifyFixedWebm(new Blob([raw]),201,256,144,30),/timestamp/);
 let calls=0;
 await assert.rejects(fixedClock.vaVerifyFixedWebm(blob,201,256,144,30,()=>{if(++calls===2)throw Error('cancelled')}),/cancelled/);
});
test('201 source samples are independent of irregular render delays; exact timestamp and duration',()=>{
 const clocks=Array.from({length:201},(_,i)=>fixedClock.vaOfflineClock(i,30));
 assert.equal(clocks[0].timestamp,0);
 assert.equal(clocks.at(-1).timestamp,6666667);
 assert.equal(clocks.reduce((sum,c)=>sum+c.duration,0),6700000);
 for(const fps of [24,30,60]){
  const times=Array.from({length:201},(_,i)=>fixedClock.vaOfflineClock(i,fps));
  assert.equal(times.reduce((sum,c)=>sum+c.duration,0),Math.round(201e6/fps));
  times.slice(1).forEach((x,i)=>assert.equal(times[i].timestamp+times[i].duration,x.timestamp));
 }
 assert.doesNotThrow(()=>fixedClock.vaRequirePlaybackDuration(6.7,201,30));
 assert.throws(()=>fixedClock.vaRequirePlaybackDuration(148.7003,201,30),/duration/);
 assert.throws(()=>fixedClock.vaRequirePlaybackDuration(202/30,201,30),/duration/);
 const field=fs.readFileSync(path.join(__dirname,'../src/FoamLensDesktop/frontend/v14-field-view.js'),'utf8');
 assert.match(field,/if\(!options.scientificExport&&window.FoamLensPerformance/);
 assert.match(source,/await fvLoadFrame\(index,\{scientificExport:true\}\)/);
});
for(const [width,height] of [[256,144],[1920,1080]])test('production MP4 and WebM muxers preserve 201 real compressed synthetic '+width+'x'+height+' frames at exactly 30 FPS',async t=>{
 if(cp.spawnSync('ffprobe',['-version']).status!==0||cp.spawnSync('ffmpeg',['-version']).status!==0){t.skip('FFmpeg unavailable; native decoder checks remain required');return}
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'foamlens-fixed-clock-'));
 const run=(command,args)=>{const p=cp.spawnSync(command,args,{maxBuffer:20*1024*1024});assert.equal(p.status,0,String(p.stderr));return p.stdout};
 try{
  for(const [ext,codec] of [['mp4','libx264'],['webm','libvpx']]){
   const original=path.join(dir,'input.'+ext),target=path.join(dir,'output.'+ext);
   run('ffmpeg',['-v','error','-f','lavfi','-i','testsrc2=size='+width+'x'+height+':rate=30','-frames:v','201','-c:v',codec,...(ext==='mp4'?['-profile:v','baseline','-bf','0']:['-lag-in-frames','0','-deadline','realtime','-cpu-used','6']),'-threads','4','-g','60','-y',original]);
   const packets=JSON.parse(run('ffprobe',['-v','error','-select_streams','v:0','-show_packets','-show_entries','packet=pos,size,flags','-of','json',original])).packets;
   let bytes=fs.readFileSync(original),samples;
   // IVF has exact VP8 packet byte boundaries independent of EBML block headers.
   if(ext==='webm'){
    const ivf=path.join(dir,'input.ivf');run('ffmpeg',['-v','error','-i',original,'-c:v','copy','-f','ivf','-y',ivf]);const raw=fs.readFileSync(ivf);samples=[];
    for(let pos=32;pos<raw.length;){const n=raw.readUInt32LE(pos);const data=raw.subarray(pos+12,pos+12+n);samples.push({data,type:(data[0]&1)?'delta':'key'});pos+=12+n}
   }else samples=packets.map(x=>({data:bytes.subarray(Number(x.pos),Number(x.pos)+Number(x.size)),type:x.flags.includes('K')?'key':'delta'}));
   assert.equal(samples.length,201);
   let blob;
   if(ext==='mp4'){const pos=bytes.indexOf('avcC');assert(pos>4);const description=bytes.subarray(pos+4,pos-4+bytes.readUInt32BE(pos-4));blob=fixedClock.vaOfflineMp4(samples,description,width,height,30)}
   else blob=fixedClock.vaOfflineWebm(samples,width,height,30);
   const proof=ext==='mp4'?await mp4Proof(blob,201,()=>{},30):await fixedClock.vaVerifyFixedWebm(blob,201,width,height,30);
   assert.equal(proof.containerSampleCount,201);assert.equal(proof.containerClockVerified,true);
   fs.writeFileSync(target,Buffer.from(await blob.arrayBuffer()));
   const probe=JSON.parse(run('ffprobe',['-v','error','-count_frames','-select_streams','v:0','-show_streams','-show_format','-show_packets','-show_entries','stream=width,height,nb_read_frames,r_frame_rate:format=duration:packet=pts_time','-of','json',target]));
   assert.deepEqual([probe.streams[0].width,probe.streams[0].height,probe.streams[0].nb_read_frames],[width,height,'201']);
   fixedClock.vaRequirePlaybackDuration(Number(probe.format.duration),201,30);
   for(let i=0;i<201;i++)assert(Math.abs(Number(probe.packets[i].pts_time)-i/30)<.000002);
   const decoded=uri=>run('ffmpeg',['-v','error','-xerror','-i',uri,'-f','framemd5','-']).toString().split('\n').filter(x=>/^\d/.test(x)).map(x=>x.split(',').at(-1).trim());
   const originalFrames=decoded(original),exportedFrames=decoded(target);
   assert.equal(originalFrames.length,201);assert.equal(new Set(originalFrames).size,201,'Synthetic witness must contain 201 distinct images');
   assert.deepEqual(exportedFrames,originalFrames,'Every decoded sample must retain the original content and order');
  }
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});

test('fixed-clock encoder rejects missing, duplicate and reordered output without leaking the encoder',async()=>{
 const body=source.slice(source.indexOf('function vaOfflineClock('),source.indexOf('async function vaExport(options={})'));
 for(const fault of ['missing','duplicate','wrong-clock','flush']){
  let closes=0,frameCloses=0;
  class Frame{constructor(_canvas,clock){Object.assign(this,clock)}close(){frameCloses++}}
  class Encoder{
   static async isConfigSupported(){return {supported:true}}
   constructor({output}){this.output=output;this.encodeQueueSize=0}
   configure(){}
   encode(frame){
    if(fault==='missing'||fault==='flush')return;
    const item={timestamp:frame.timestamp+(fault==='wrong-clock'?1:0),duration:frame.duration,type:'key',byteLength:3,copyTo(d){d.set([1,2,3])}};
    this.output(item,{decoderConfig:{description:new DataView(Uint8Array.of(1,2,3).buffer)}});
    if(fault==='duplicate')this.output(item,{});
   }
   async flush(){if(fault==='flush')throw Error('flush failed')}
   close(){closes++}
  }
  const create=new Function('VideoEncoder','VideoFrame',body+';return vaOfflineEncoder')(Encoder,Frame);
  const e=await create('mp4',256,144,30);
  try{
   if(fault==='duplicate'||fault==='wrong-clock')await assert.rejects(()=>e.add({},0),/duplicated or out of order/);
   else{await e.add({},0);await assert.rejects(()=>e.finish(1),/sample count|flush failed/)}
  }finally{e.close();e.close()}
  assert.equal(closes,1);assert.equal(frameCloses,1);
 }
});
