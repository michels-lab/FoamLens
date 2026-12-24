'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

const video=fs.readFileSync(path.join(__dirname,'../src/FoamLensDesktop/frontend/v14-animation-export.js'),'utf8');
assert.doesNotThrow(()=>new Function(video),'The original shipped video script must parse');
const own=video.slice(0,video.indexOf('function vaInstallUi()'));
assert(own.length>40000,'Must exercise the actual shipped video source, not a hand copied implementation');

test('original native video refuses simultaneous HD photo/figure or ZIP source export',async()=>{
 const begin=video.indexOf('async function vaExport(options={}){'),
  end=video.indexOf('const times=vaTimes();',begin);
 assert(begin>0&&end>begin,'Actual video entrypoint source must own the busy gate');
 const prefix=video.slice(begin,end);
 const make=new Function('window','vaState','vaSetStatus','vaUi',
  prefix+"return 'ready'\n};return vaExport");
 let messages=[];
 const busy=make({FoamLensMultiPanelExport:{isBusy:()=>true}},
  {exporting:false},(v,error)=>messages.push([v,error]),en=>en);
 assert.equal(await busy(),null);
 assert.equal(messages.length,1);assert.equal(messages[0][1],true);
 assert.match(messages[0][0],/Finish the HD photo/);
 const idle=make({FoamLensMultiPanelExport:{isBusy:()=>false}},
  {exporting:false},()=>{throw Error('No output on idle source')},en=>en);
 assert.equal(await idle(),'ready');
});

function harness({time=20}={}){
 const nodes={},texts=[],queue=[],copies=[],group={times:[0,20]};
 const state={published:0,legendCalls:0,verified:0,stale:false,axisRenders:0};
 const context={fillRect(){},drawImage(){},fillText(s){texts.push(String(s))},
   createLinearGradient(){return{addColorStop(){}}}};
 const canvas=(key,w=640,h=480)=>({key,width:w,height:h,getContext(){return context}});
 nodes.fvCanvas=canvas('source-A');nodes.fcCanvas=canvas('source-B');
 nodes.fvVideoScale={checked:true};nodes.fvVideoTime={checked:true};nodes.fvVideoAxes={checked:false};
 const sources={primary:{key:'primary',descriptor:{key:'primary'},state:{}},
  view2:{key:'view2',descriptor:{key:'view2'},state:{}}};
 const deps={
  document:{getElementById:id=>nodes[id]||null,createElement(tag){
   assert.equal(tag,'canvas');const c=canvas('staging-'+(copies.length+1));copies.push(c);return c
  }},
  window:{},flUi:s=>s,fvCurrentFieldGroup:()=>group,
  mePhotoSource:view=>sources[view==='A'?'primary':'view2'],
  meSameDescriptor:(expected,original)=>expected.key===original.key,
  meSources:()=>Object.values(sources),
  meFreezeFigureSources:selected=>{
   const captured=selected.map(x=>x.revision||0);
   return ()=>{state.verified++;
    if(state.stale||selected.some((x,i)=>(x.revision||0)!==captured[i]))
     throw Error('Original physical source changed')
   }
  },
  mePhotoLayout:dimensions=>({w:dimensions.width,h:dimensions.height}),
  mePhotoAxesMarkup:()=>'<svg xmlns="http://www.w3.org/2000/svg"></svg>',
  mePhotoDrawAxes:async()=>{state.axisRenders++;await new Promise(resolve=>queue.push(resolve))},
  mePhotoLegendText:(ctx,s)=>ctx.fillText(s),
  mePhotoLegends:()=>{state.legendCalls++;return [{
   region:'metal',field:'T',component:'value',unit:'K',time:20,
   min:0,max:10,palette:'viridis',stops:[[0,[0,0,0]],[1,[1,1,1]]]
  }]}
 };
 const api=new Function(...Object.keys(deps),
  own+';return {vaDrawComposite,vaSelectedAnnotations,vaRequireAnnotations,vaFrameSelection,vaFreezeTimeCatalog,vaRequireTimeCatalog,vaTimes,vaOptionTime,vaValidateTimeSelectors}')(
  ...Object.values(deps));
 const output=canvas('recording',0,0);
 output.getContext=()=>({...context,drawImage(c){if(c.key.startsWith('staging'))state.published++}});
 const views=[{key:'primary',canvasId:'fvCanvas',caseName:'A',fieldName:'T',time},
   {key:'view2',canvasId:'fcCanvas',caseName:'B',fieldName:'T',time}];
 return{nodes,texts,queue,copies,group,state,api,output,views,sources,sourceWindow:deps.window}
}
async function flush(){for(let i=0;i<6;i++)await Promise.resolve()}

test('original video source updates Export Ribbon at start and in finally, including headless fallback',()=>{
 const b=video.indexOf('function vaRefreshExportRibbon(){'),e=video.indexOf('function vaPrimaryGroup(',b);
 assert(b>=0&&e>b);
 const snippet=video.slice(b,e);
 let n=0;const real=new Function('window',snippet+';return vaRefreshExportRibbon')({FoamLensGranadaExport:{refresh:()=>n++}});
 real();assert.equal(n,1,'Original native Ribbon must be notified of real source session state');
 const headless=new Function(snippet+';return vaRefreshExportRibbon')();
 assert.doesNotThrow(()=>headless(),'Scientific tests without DOM must not fail because Ribbon is absent');
 const begin=video.indexOf('async function vaExport('),end=video.indexOf('function vaInstallUi()',begin);
 assert(begin>=0&&end>begin);
 const original=video.slice(begin,end);
 assert(original.includes('vaState.lastExportProvenance=null;vaRefreshExportRibbon();if(button)button.disabled=true;'),
  'A native source video must disable competing Ribbon commands before asynchronous frame loads');
 assert(original.includes('if(cancelButton)cancelButton.disabled=true;vaRefreshExportRibbon()}'),
  'A failed, cancelled or successful native video must restore Ribbon readiness from finally');
});
test('original video timeline requires finite unique increasing physical timestamps',()=>{
 const h=harness();
 const frozen=h.api.vaFreezeTimeCatalog([0,20]);
 assert.equal(frozen,'[0,20]');
 assert.equal(h.api.vaFreezeTimeCatalog(h.api.vaTimes()),frozen);
 assert.doesNotThrow(()=>h.api.vaRequireTimeCatalog(frozen));
 for(const corrupted of [[0,0],[0,NaN],[0,Infinity],[0,-Infinity],[0,'20'],[20,0],[],[0,null]]){
  assert.throws(()=>h.api.vaFreezeTimeCatalog(corrupted),/catalog|catálogo/i);
 }
});
test('video aborts a changed full physical-time catalog even if endpoints and field remain unchanged',()=>{
 const h=harness(),frozen=h.api.vaFreezeTimeCatalog(h.api.vaTimes());
 // A new source time in between unchanged selected endpoints used to pass
 // because only Case/Field/storage/Start/End dropdowns were observed.
 h.group.times.splice(1,0,10);
 assert.deepEqual(h.api.vaTimes(),[0,10,20]);
 assert.throws(()=>h.api.vaRequireTimeCatalog(frozen),/catalog changed|catálogo de tiempos físicos.*cambió/i);
 h.group.times.splice(1,1);
 assert.doesNotThrow(()=>h.api.vaRequireTimeCatalog(frozen));
 h.group.times.push(20);
 assert.throws(()=>h.api.vaRequireTimeCatalog(frozen),/catalog|catálogo/i);
});
test('source-owned video and PNG clocks reject coerced zero and false numeric folder names',()=>{
 const h=harness();
 h.sourceWindow.FoamLensRegionScene={physicalTime:raw=>Number(raw)};
 for(const invalid of [null,false,true,'','  ','0x10','0b11','0o12','Infinity','1e999',undefined]){
  h.group.times=[invalid,20];
  const times=h.api.vaTimes();
  assert(times.some(x=>Number.isNaN(x)), 'Invalid OpenFOAM sample normalized into physical seconds: '+String(invalid));
  assert.throws(()=>h.api.vaFreezeTimeCatalog(times),/catalog|catálogo/i);
 }
 for(const valid of ['0','0.25','-1.2','1e-3','+2E2']){
  h.group.times=[valid,20];
  if(valid==='+2E2')h.group.times=[20,valid];
  assert.doesNotThrow(()=>h.api.vaFreezeTimeCatalog(h.api.vaTimes()),
   'Valid original decimal/exponent physical times must survive');
 }
});
test('original video selectors require exact catalog ordinals and finite decimal physical labels',()=>{
 const h=harness(),times=[0,1,20],key='original-field-identity';
 const entry=(value,physicalTime)=>({value,dataset:{videoSourceKey:key},selectedOptions:[{dataset:{physicalTime}}]});
 for(const bad of ['0x1','0b1','01','+1','1.0','1e0']){
  assert.throws(()=>h.api.vaValidateTimeSelectors(times,key,entry(bad,'1'),entry('2','20')),
   /timeline changed|time range/i,'Reinterpreting a source ordinal is not a validated original selection');
  assert.throws(()=>h.api.vaFrameSelection(times,bad,'2','1'),
   /time selection|interval/i);
 }
 for(const label of ['0x1','0b1','',null,false,undefined,'Infinity','1e999']){
  assert(Number.isNaN(h.api.vaOptionTime({selectedOptions:[{dataset:{physicalTime:label}}]})),
   'A non-decimal field time cannot become a physical sample');
 }
 assert.equal(h.api.vaOptionTime(entry('1','1e-3')),0.001);
 assert.equal(h.api.vaFrameSelection(times,'0','2','1').total,3);
 assert.throws(()=>h.api.vaFrameSelection(times,'0','2','0x2'),/interval/i);
});
test('source-owned controls include measured scales, physical time and XYZ independently',()=>{
 const h=harness(),opts=h.api.vaSelectedAnnotations();
 assert.deepEqual(opts,{scale:true,time:true,axes:false});
 h.nodes.fvVideoScale.checked=false;h.nodes.fvVideoTime.checked=false;h.nodes.fvVideoAxes.checked=true;
 assert.deepEqual(h.api.vaSelectedAnnotations(),{scale:false,time:false,axes:true});
 assert.throws(()=>h.api.vaRequireAnnotations(opts),/annotations changed/);
 assert.match(video,/id="fvVideoScale"/);
 assert.match(video,/id="fvVideoTime"/);
 assert.match(video,/id="fvVideoAxes"/);
 assert.match(video,/Anotaciones científicas de video/);
});

test('real original-source XYZ for A+B is staged; not one partial frame reaches recorder',async()=>{
 const h=harness(),pending=h.api.vaDrawComposite(h.output,1280,720,h.views,[],[],
  {scale:false,time:false,axes:true});
 await flush();assert.equal(h.queue.length,1);assert.equal(h.state.published,0);
 h.queue.shift()();await flush();assert.equal(h.queue.length,1);assert.equal(h.state.published,0);
 h.queue.shift()();const receipts=await pending;
 assert.equal(h.state.published,1);assert.equal(h.state.axisRenders,2);
 assert.equal(h.state.verified,6);
 assert.deepEqual(receipts.map(x=>x.key),['primary','view2']);
 assert(receipts.every(x=>x.physicalAxes&&x.legends.length===0));
 assert(h.copies.every(x=>x.width===1&&x.height===1),'Offscreen raster memory must be reclaimed');
 assert(!h.texts.some(x=>/t\s*=/i.test(x)),'Disabled physical-time overlays must be absent');
 assert.equal(h.state.legendCalls,0,'Disabled measured scales must not read fabricated visual ranges');
});

test('source changed during asynchronous original-axis rasterization fails closed',async()=>{
 const h=harness(),pending=h.api.vaDrawComposite(h.output,1280,720,h.views,[],[],
  {scale:false,time:false,axes:true});
 await flush();assert.equal(h.queue.length,1);
 h.state.stale=true;h.queue.shift()();
 await assert.rejects(pending,/Original physical source changed/);
 assert.equal(h.state.published,0);
 assert(h.copies.every(c=>c.width===1&&c.height===1));
});

test('late change to A while B physical axes are loading invalidates the ENTIRE atomic frame',async()=>{
 const h=harness(),pending=h.api.vaDrawComposite(h.output,1280,720,h.views,[],[],
  {scale:false,time:false,axes:true});
 await flush();assert.equal(h.queue.length,1);
 h.queue.shift()();await flush();assert.equal(h.queue.length,1);
 // Original view A has already been rasterized and individually verified;
 // B is still waiting for async SVG. The shared transaction MUST catch A.
 h.sources.primary.revision=1;
 h.queue.shift()();
 await assert.rejects(pending,/Original physical source changed/);
 assert.equal(h.state.published,0,'Stale A source must never be published with B');
 assert(h.copies.every(c=>c.width===1&&c.height===1));
});

test('annotation changed during encode staging cannot publish a mixed scientific frame',async()=>{
 const h=harness(),options=h.api.vaSelectedAnnotations();
 const pending=h.api.vaDrawComposite(h.output,1280,720,h.views,[],[],
  {scale:false,time:false,axes:true},()=>h.api.vaRequireAnnotations(options));
 await flush();h.nodes.fvVideoScale.checked=false;
 h.queue.shift()();await flush();h.queue.shift()();
 await assert.rejects(pending,/annotations changed/);
 assert.equal(h.state.published,0);
 assert(h.copies.every(c=>c.width===1&&c.height===1));
});

test('legacy defaults retain measured scale + exact physical time; absent time is not fabricated as zero',async()=>{
 const h=harness(),receipt=await h.api.vaDrawComposite(h.output,1280,720,h.views,[],[],
  {scale:true,time:true,axes:false});
 assert.equal(h.state.published,1);assert.equal(h.state.legendCalls,2);
 assert(receipt.every(x=>x.physicalAxes===false&&x.legends.length===1));
 assert(h.texts.some(x=>x.includes('t = 20 s')));
 const missing=harness({time:null});
 await missing.api.vaDrawComposite(missing.output,1280,720,missing.views,[],[],
  {scale:false,time:true,axes:false});
 assert(!missing.texts.some(x=>/t\s*=\s*0/i.test(x)),'Missing time must never turn into t=0 s');
});

test('no arbitrary limit of 100 frame steps; 120002 original timestamps retain exact index',()=>{
 assert(!video.includes('id="fvVideoStep" type="number" min="1" max="100"'));
 const h=harness(),times=Array.from({length:120002},(_,i)=>i);
 const p=h.api.vaFrameSelection(times,0,120001,120001);
 assert.equal(p.total,2);assert.equal(p.lastTime,120001);
 assert.throws(()=>h.api.vaFrameSelection(times,0,100,0),/Invalid video time interval/);
});

test('source options and native PNG/image checks remain separate',()=>{
 assert(video.includes('const annotations=vaSelectedAnnotations()'));
 assert(video.includes('await vaDrawComposite(composite,width,height'));
 assert(video.includes('vaRequireAnnotations(annotations)'));
 assert(video.includes('physicalAxes:painted[k].physicalAxes'));
 assert(video.includes('requestedFps:fps,annotations,sourceFrameCount'));
 assert(video.includes("if(options?.download!==false)"));
});


// RED against prior production: no source-gated frame request existed; the
// MediaRecorder auto-sampled a stale composite during slow OpenFOAM loads.
const frameCaptureStart=video.indexOf('function vaCreateFrameCapture(');
const frameCaptureEnd=video.indexOf('function vaFrameHoldMs(',frameCaptureStart);
assert(frameCaptureStart>0&&frameCaptureEnd>frameCaptureStart,'Original video frame-capture owner missing');
const createFrameCapture=new Function(video.slice(frameCaptureStart,frameCaptureEnd)+';return vaCreateFrameCapture')();

test('native manual capture requests exactly the painted source frames, not timer duplicates',()=>{
 const rates=[],requests=[],stops=[],track={kind:'video',readyState:'live',
   requestFrame(){requests.push('painted')},stop(){stops.push('manual')}};
 const canvas={captureStream(rate){
  rates.push(rate);return{getVideoTracks:()=>[track],getTracks:()=>[track]}
 }};
 const capture=createFrameCapture(canvas,30);
 assert.equal(capture.mode,'source-frame-request');
 assert.deepEqual(rates,[0],'Zero-rate stream must prevent timer captures during slow CFD loads');
 assert.equal(capture.requestedFrames(),0);
 assert.equal(capture.requestFrame(),true);assert.equal(capture.requestFrame(),true);
 assert.equal(capture.requestedFrames(),2);assert.equal(requests.length,2);
 assert.deepEqual(stops,[]);
 track.readyState='ended';
 assert.throws(()=>capture.requestFrame(),/track ended/);
 assert.equal(capture.requestedFrames(),2,'Failed request must never be counted');
});
test('unsupported source-frame request fails over once and closes its probe track',()=>{
 const rates=[],stopped=[],stale={kind:'video',readyState:'live',stop(){stopped.push('zero-rate')}};
 const running={kind:'video',readyState:'live',stop(){stopped.push('timed')}};
 const canvas={captureStream(rate){
  rates.push(rate);const track=rate===0?stale:running;
  return{getVideoTracks:()=>[track],getTracks:()=>[track]}
 }};
 const capture=createFrameCapture(canvas,24);
 assert.equal(capture.mode,'timed-canvas-fallback');
 assert.deepEqual(rates,[0,24]);assert.deepEqual(stopped,['zero-rate']);
 assert.equal(capture.requestFrame(),false);
 assert.equal(capture.requestedFrames(),0);
});
test('zero-rate unsupported exception falls back to timed capture without fake manual receipts',()=>{
 const rates=[],track={kind:'video',readyState:'live',stop(){}};
 const capture=createFrameCapture({captureStream(rate){
  rates.push(rate);if(rate===0)throw Error('not supported');
  return{getTracks:()=>[track],getVideoTracks:()=>[track]}
 }},60);
 assert.deepEqual(rates,[0,60]);
 assert.equal(capture.mode,'timed-canvas-fallback');
 assert.equal(capture.requestedFrames(),0);
});
test('invalid video stream fails closed without starting a recorder',()=>{
 assert.throws(()=>createFrameCapture({},30),/canvas capture unavailable/);
 assert.throws(()=>createFrameCapture({captureStream(){return null}},30),/Video capture stream unavailable/);
 const live={kind:'video',readyState:'live',stop(){}};
 const timed=createFrameCapture({captureStream:rate=>rate?{getTracks:()=>[live]}:null},30);
 live.readyState='ended';
 assert.throws(()=>timed.requestFrame(),/track ended/);
 assert.equal(timed.requestedFrames(),0);
 assert.match(video,/sourceFrameRequested\}\);frame\+\+/);
 assert.match(video,/sourceSampleMappingVerified:backend\.kind==='avi'/);
});

test('in-flight frame refresh never rebuilds the locked physical time selectors',()=>{
 const start=video.indexOf('function vaRefreshTimeSelectors(){'),end=video.indexOf('function vaDescriptorList()',start);
 let touches=0;
 const make=(state,pending)=>new Function('vaState','vaPendingVideoDownloads','vaTimes',
  video.slice(start,end)+';return vaRefreshTimeSelectors')(state,pending,()=>{touches++;throw Error('idle refresh')});
 assert.doesNotThrow(make({exporting:true},new Set()));
 assert.doesNotThrow(make({exporting:false},new Set(['native-save'])));
 assert.equal(touches,0);
 assert.throws(make({exporting:false},new Set()),/idle refresh/);
});
test('shared PNG dialog cannot close or switch to video during native frame export',()=>{
 const start=video.indexOf('function vaDialogBusy(){'),end=video.indexOf('function vaInstallUi()',start);
 const panel={open:true,dataset:{vaMode:'png'},close(){this.open=false}};
 let focused=0,refreshed=0,pngBusy=true;
 const api=new Function('window','document','vaState','vaPendingVideoDownloads','vaInstallUi','vaRefreshTimeSelectors',
 video.slice(start,end)+';return {vaOpenDialog,vaCloseDialog}')(
 {FoamLensScientificFrames:{isBusy:()=>pngBusy}},
 {getElementById:id=>id==='fvAnimationPanel'?panel:{focus:()=>focused++}},
 {exporting:false},new Set(),()=>true,()=>refreshed++);
 assert.equal(api.vaOpenDialog(),false);
 assert.equal(api.vaCloseDialog(),false);
 assert.equal(panel.dataset.vaMode,'png');assert.equal(focused,0);assert.equal(refreshed,0);
 pngBusy=false;
 assert.equal(api.vaOpenDialog(),true);assert.equal(panel.dataset.vaMode,'video');
 assert.equal(focused,1);assert.equal(refreshed,1);
 assert.equal(api.vaCloseDialog(),true);assert.equal(panel.open,false);
});
