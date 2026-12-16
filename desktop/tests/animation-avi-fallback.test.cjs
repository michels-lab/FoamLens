'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const cp=require('node:child_process');
const source=fs.readFileSync(path.join(__dirname,'../src/FoamLensDesktop/frontend/v14-animation-export.js'),'utf8');
assert.doesNotThrow(()=>new Function(source),'The actual shipped 3D video source must parse');
const begin=source.indexOf('function vaVideoBackend(format){'),end=source.indexOf('function vaRecordingResult(',begin);
assert(begin>=0&&end>begin,'Real built-in codec fallback, not a copied standalone fake, must exist');
const api=new Function('vaMime','vaUi',
 source.slice(begin,end)+';return {vaVideoBackend,vaJpegVideoFrame,vaAviMjpegBlob,vaFinalizeAviVideo,vaVerifyAviContainer,vaAviUint32}')(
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
 const real=new Function('vaMime','vaUi',source.slice(begin,end)+';return vaVideoBackend')(
  format=>format==='avi'?null:'video/mp4;codecs=avc1',s=>s);
 assert.equal(real('auto').kind,'recorder');
 assert.equal(real('mp4').mime,'video/mp4;codecs=avc1');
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
  'vaFinalizeAviVideo(','vaCheckSession(plan)','vaReleaseRecordingSession(recording)',
  "if(format==='auto'||backend.kind==='avi')",
  "fallbackReason='recorder-finalize-or-decode-failed'"])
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
test('Auto retains scientific source JPEGs despite recorder support and recovers after failed encoder completion',()=>{
 const start=source.indexOf('async function vaExport(options={}){'),end=source.indexOf('const vaExportPreferencesKey=',start);
 const run=source.slice(start,end);
 assert.match(run,/if\(format==='auto'\|\|backend.kind==='avi'\)/);
 assert.match(run,/await vaStopAndWait\(recorder,stopped\);vaRequireAnnotations\(annotations\);vaCheckSession\(plan\)/);
 assert.match(run,/catch\(error\)\{\s*if\(format!=='auto'\)throw error;\s*\/\/ Codec support can disappear/s);
 assert.match(run,/vaReleaseRecordingSession\(recording\);recording=null;capture=null;recorder=null;stopped=null;/);
 assert.match(run,/backend=\{kind:'avi',mime:'video\/x-msvideo'\};fallbackReason='recorder-finalize-or-decode-failed'/);
 assert.match(run,/await vaFinalizeAviVideo\(/);
 assert.match(run,/if\(backend.kind==='avi'\)\{\s*\(\{type,ext,blob,media,decoded,encoded\}/);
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
test('native original OpenFOAM Windows smoke includes actual JPEG AVI and missing MediaRecorder',()=>{
 const host=fs.readFileSync(path.join(__dirname,'../src/FoamLensDesktop/Program.cs'),'utf8');
 for(const marker of [
  'const decodeAviVideo=async blob=>',
  "videoControls[5].value='avi'",
  'await decodeAviVideo(aviOutput.blob)',
  "Object.defineProperty(window,'MediaRecorder'",
  "videoControls[5].value='auto'",
  'await decodeAviVideo(noCodecOutput.blob)',
  "noCodecOutput.provenance?.media?.container!=='avi'"
 ])assert(host.includes(marker),'Missing genuine installed-WebView2 video smoke: '+marker);
});


test('completed save is separate from encoding, cancellation and interrupted writes',()=>{
 const start=source.indexOf('function vaReportDownloadOutcome(status){');
 const end=source.indexOf("const vaExportPreferencesKey=",start);
 assert(start>=0&&end>start,'Original in-app save receipt handler missing');
 const messages=[],revoked=[],pending=new Set(['blob:scientific-frame-1','blob:scientific-frame-2']);
 const report=new Function('vaSetStatus','vaUi','vaPendingVideoDownloads','URL',
  source.slice(start,end)+';return vaReportDownloadOutcome')(
  (message,error=false)=>messages.push({message,error}),en=>en,pending,
  {revokeObjectURL:url=>revoked.push(url)});
 assert.equal(report('completed'),true);
 assert.equal(report('cancelled'),true);
 assert.equal(report('interrupted'),true);
 assert.equal(report('fabricated'),false);
 assert.equal(messages.length,3);
 assert.equal(pending.size,0,'Native save acknowledgement must release held video memory');
 assert.deepEqual(revoked,['blob:scientific-frame-1','blob:scientific-frame-2']);
 assert.match(messages[0].message,/saved successfully/);
 assert.equal(messages[0].error,false);
 assert.match(messages[1].message,/cancelled/);assert.equal(messages[1].error,true);
 assert.match(messages[2].message,/interrupted/);assert.equal(messages[2].error,true);
 const run=source.slice(source.indexOf('async function vaExport(options={}){'),start);
 assert(run.includes('confirm the Save Video dialog'),'Never claim downloaded before the disk write completes');
 assert(run.includes('vaPendingVideoDownloads.add(url)'),'Desktop download URL must remain valid until the native completion event');
 assert(!run.includes('setTimeout(()=>URL.revokeObjectURL(url),30000)'),
  'The 30-second revoke once interrupted real video saves');
 assert(run.includes('if(hostSave)vaPendingVideoDownloads.add(url)'),
  'Keep original browser and WebView2 download lifetimes separate');

});
test('native Windows WebView2 owns safe Save Video path and verifies real downloaded bytes',()=>{
 const host=fs.readFileSync(path.join(__dirname,'../src/FoamLensDesktop/Program.cs'),'utf8');
 for(const token of [
  'CoreWebView2.DownloadStarting += (_, e) => OnScientificVideoDownloadStarting(e)',
  'OnScientificVideoDownloadStarting(CoreWebView2DownloadStartingEventArgs e)',
  'origin.StartsWith("blob:https://foamlens.local/"',
  'new SaveFileDialog',
  'e.ResultFilePath = chosen',
  'CoreWebView2DownloadState.Completed',
  'CoreWebView2DownloadState.Interrupted',
  'savedVideoPath = await _videoDownloadSmokeCompletion.Task.WaitAsync',
  'BinaryPrimitives.ReadUInt32LittleEndian(savedVideoBytes.AsSpan(4, 4))',
  'const diskOutput=await videoApi.exportVideo({download:true});',
  'FoamLens actual WebView2 video download passed',
  "window.__foamLensVideoSmokeResult=await nativeAviFallback('browser-codec-unavailable')",
  'const output=await vaFinalizeAviVideo(frames,160,90,12,5)',
  "window.__foamLensVideoSmokeResult=await nativeAviFallback('recorder-runtime-failed')"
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

test('timed capture rejects empty, dead, audio-only and ambiguous streams, disposing all acquired tracks',()=>{
 const start=source.indexOf('function vaCreateFrameCapture('),end=source.indexOf('function vaFrameHoldMs(',start);
 const capture=new Function(source.slice(start,end)+';return vaCreateFrameCapture')();
 for(const kinds of [[],['audio'],['ended'],['video','video']]){
  const stopped=[];
  const tracks=kinds.map(kind=>({kind:kind==='ended'?'video':kind,readyState:kind==='ended'?'ended':'live',stop(){stopped.push(kind)}}));
  assert.throws(()=>capture({captureStream(rate){return rate===0?null:{getTracks:()=>tracks}}},24),/capture stream/);
  assert.deepEqual(stopped,kinds.filter(kind=>kind!=='ended'));
 }
});
