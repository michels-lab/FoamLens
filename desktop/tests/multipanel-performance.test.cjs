'use strict';

const fs=require('fs');
const path=require('path');
const assert=require('assert');

const root=path.join(__dirname,'..','src','FoamLensDesktop','frontend');
const multipanel=fs.readFileSync(path.join(root,'v16-multipanel-export.js'),'utf8');
const performance=fs.readFileSync(path.join(root,'v16-progressive-performance.js'),'utf8');
const field=fs.readFileSync(path.join(root,'v14-field-view.js'),'utf8');
const compare=fs.readFileSync(path.join(root,'v14-z-field-compare.js'),'utf8');
const ribbon=fs.readFileSync(path.join(root,'v15-ribbon-ui.js'),'utf8');
const workflow=fs.readFileSync(path.join(__dirname,'..','..','.github','workflows','build-foamlens-desktop.yml'),'utf8');

new Function(multipanel);
new Function(performance);
new Function(field);
new Function(compare);
new Function(ribbon);

const passed=[];
function test(name,fn){fn();passed.push(name)}

test('multi-panel export composes scientific 3D Difference and plot sources',()=>{
  for(const token of [
    'FoamLensMultiPanelExport','meSources','meCompose','meExportPanels',
    'FoamLensFieldView?.getVideoDescriptor','FoamLensFieldCompare?.getVideoDescriptors',
    'meRenderSourceCanvas','meRender3DCanvas','renderExportComposition',
    "d.key==='difference'?'difference':'3d'",
    "sources=[...(sources||[])]","meResolveLayout","receipts.push(await meDrawPanel"
  ])assert(multipanel.includes(token),'Missing multi-panel source/composition token: '+token);
});

test('multi-panel export exposes thesis paper presentation and layout presets',()=>{
  for(const token of [
    'Thesis 2400×1600','Thesis Hi-Res 3200×2000','Paper 2400×1800','Presentation 1920×1080',
    '1-up','2-up','2×2','3D + Profile',
    'Export multi-panel PNG','Export panels separately','meMultiScale','meMultiTime','meMultiAxes','await meComposeTransaction([source]'
  ])assert(multipanel.includes(token),'Missing multi-panel preset token: '+token);
});

test('multi-panel export preserves per-panel labels time and scientific ranges',()=>{
  for(const token of [
    "mePanelIdentityLabel(source)",'source.caseName','source.fieldName',
    'mePhotoDrawLabels(out,layout,flags,descriptor,legends)','mePhotoLegends(native.key,native.state,descriptor)','out.meReceipt'
  ])assert(multipanel.includes(token),'Missing scientific figure annotation token: '+token);
});

test('a reordered/single scientific panel retains the original A/B/C/D/Delta/Plot identity',()=>{
  const begin=multipanel.indexOf('function mePanelIdentityLabel(source){'),
    end=multipanel.indexOf('async function meDrawPanel(',begin);
  assert(begin>0&&end>begin,'Production source-based title resolver is missing');
  const en=new Function('meUi',multipanel.slice(begin,end)+';return mePanelIdentityLabel')(
    en=>en);
  const es=new Function('meUi',multipanel.slice(begin,end)+';return mePanelIdentityLabel')(
    (en,es)=>es);
  const keys=['view2','primary','view4','difference','view3','plot'];
  assert.deepStrictEqual(keys.map(key=>en({key})),['B','A','D','Δ','C','Plot'],
    'Export order must not silently relabel panels as A/B/C/D');
  assert.deepStrictEqual(keys.map(key=>es({key})),['B','A','D','Δ','C','Gráfica']);
  assert.throws(()=>en({key:'invalid'}),/Unknown original scientific panel identity/);
  assert.throws(()=>en({key:'view0'}),/Unknown original scientific panel identity/);
  const draw=multipanel.slice(end,multipanel.indexOf('async function meCompose(',end));
  assert(draw.includes('mePanelIdentityLabel(source)'),
    'Actual rasterized panel title must use original selected viewport identity');
  assert(!draw.includes('String.fromCharCode(65+index)'),
    'Ordinal chart position is NOT an original OpenFOAM source identity');
});
async function testRealReorderedPanelTitle(){
  const begin=multipanel.indexOf('function mePanelIdentityLabel(source){'),
    drawStart=multipanel.indexOf('async function meDrawPanel(',begin),
    end=multipanel.indexOf('async function meCompose(',drawStart);
  const label=new Function('meUi',multipanel.slice(begin,drawStart)+';return mePanelIdentityLabel')(
    (en)=>en);
  const text=[];
  const draw=new Function('mePanelIdentityLabel','mePhotoLegendText','meUi',
    'meRenderSourceCanvas','meReleaseRaster',
    multipanel.slice(drawStart,end)+';return meDrawPanel')(
    label,(ctx,title)=>text.push(title),(en)=>en,
    async(source)=>({width:600,height:400,meReceipt:{key:source.key}}),()=>{});
  const ctx={fillRect(){},strokeRect(){},fillText(){},drawImage(){}};
  await draw(ctx,{key:'view2',type:'3d',title:'C14 · T',caseName:'C14',
    fieldName:'T'},0,0,1000,800,0,1,{});
  assert.match(text[0],/^B · C14 · T$/,
    'Real one-panel B raster must be labeled B even when it is first in output');
  text.length=0;
  await draw(ctx,{key:'difference',type:'difference',title:'3D Difference',
    caseName:'Δ',fieldName:'T'},0,0,1000,800,1,2,{});
  assert.match(text[0],/^Δ · 3D Difference$/,
    'Reordered Δ must not be mistaken for arbitrary index B');
  text.length=0;
  await draw(ctx,{key:'plot',type:'plot',title:'Spatial profile'},
    0,0,1000,800,2,3,{});
  assert.match(text[0],/^Plot · Spatial profile$/,
    'Plot panel must never inherit View C identity');
}
testRealReorderedPanelTitle().then(()=>console.log('Original scientific panel caption raster regression PASS'))
  .catch(e=>{console.error(e);process.exitCode=1});

test('3D multipanel export rerenders WebGL sources at requested pixel dimensions and restores the viewport',()=>{
  for(const token of [
    'meRender3DCanvas','mePhotoSource(view)','mePhotoRaster(native,{width,height}',
    'sourceBefore:[oldW,oldH]','sourceDuring:[width,height]',
    'rerendered:true','meSameDescriptor(source,{...descriptor,identity:capturedIdentity})','await meDrawPanel'
  ])assert(multipanel.includes(token),'Missing high-resolution 3D export token: '+token);
  for(const token of [
    'function fvRender(exportSize=null)','forced=exportSize','renderAtSize(width,height)',
    'function fcRender(exportSize=null)','function fcExtraRender(state,exportSize=null)',
    'function fcRenderDifference(exportSize=null)','renderAtSize(key,width,height)'
  ])assert((field+'\n'+compare).includes(token),'Missing explicit-size WebGL render token: '+token);
});

test('Field View progressively presents the main field before heavy derived geometry',()=>{
  const surface=field.indexOf('fvUpdateSurfaceColors(fieldValues,displayRange,storage)');
  const yieldFrame=field.indexOf('await new Promise(resolve=>requestAnimationFrame(()=>resolve()))',surface);
  const slice=field.indexOf('fvUpdateSlice(displayRange)',yieldFrame);
  const iso=field.indexOf("if(typeof fvUpdateIso==='function')fvUpdateIso(displayRange)",yieldFrame);
  assert(surface>=0&&yieldFrame>surface&&slice>yieldFrame&&iso>yieldFrame,
    'Field frame no longer yields to paint surface/legend before Slice/Iso.');
  assert(field.includes('if(seq!==fvState.frameSeq)return;'),
    'Progressive frame loading lost stale-frame cancellation.');
});

test('adaptive prefetch learns navigation direction and reuses the existing field cache',()=>{
  for(const token of [
    'lastDirection','index>prev?1:-1','requestIdleCallback',
    'fvLoadFieldSetCached','fvFieldCacheKey','pmFieldCacheStats',
    'prefetchHits','prefetchMisses','hitRate','lastPrefetch',
    'avg>700?4:avg>250?3:2','fvState.prefetchSeq'
  ])assert(performance.includes(token),'Missing adaptive-prefetch/cache token: '+token);
});

test('off-screen comparison view loading is deferred but video export remains exhaustive',()=>{
  for(const token of [
    'ppViewportVisible','deferred','Promise.all(visible.map',
    "typeof vaState!=='undefined'&&!!vaState.exporting",
    'return previous.apply(this,arguments)',
    'deferredViews','ppIdle(async()=>'
  ])assert(performance.includes(token),'Missing viewport-aware loading token: '+token);
});

test('controlled performance benchmark compares identical frame sequences with cleared caches and alternating A/B order',()=>{
  for(const token of [
    "mode:'optimized'","ppSetMode(mode)","pmClearFieldCache","fvState.fieldInflight?.clear?.()",
    "round%2===0?['baseline','optimized']:['optimized','baseline']",
    "ppRunBenchmark({frames:4,rounds:2,settleMs:160})",
    "schema:'foamlens-performance-ab-v1'","sequenceIndices:seq.indices.slice()",
    'baseline=ppSampleStats','optimized=ppSampleStats','speedupFactor','percentChange',
    "ppState.mode==='baseline'||!ppFieldVisible()",
    "ppState.mode==='baseline'||video",
    "window.FoamLensPerformance?.mode?.()!=='baseline'"
  ])assert((performance+'\n'+field).includes(token),'Missing controlled A/B benchmark token: '+token);
});

test('real QuickCup CI installs VTK and enforces independent streamline-reference validation',()=>{
  for(const token of [
    'Install VTK streamline reference runtime','python3 -m pip install --disable-pip-version-check vtk',
    'Validate B13 streamlines against VTK','streamline-vtk-reference-input.cjs',
    'vtk_streamline_reference.py','FoamLens-VTK-streamline-validation'
  ])assert(workflow.includes(token),'Missing VTK reference workflow token: '+token);
});

test('performance telemetry reports latency cache reuse and deferred view work',()=>{
  for(const token of [
    'Last frame','Average','Prefetch hit rate','Mesh reuse','Field cache','Deferred views',
    'performance.now()','meshReuses','meshBuilds','FoamLensPerformance'
  ])assert(performance.includes(token),'Missing performance telemetry token: '+token);
});

test('new workflow tools are discoverable from the desktop ribbon',()=>{
  for(const token of [
    'flRaSwapAB','Swap A/B','swapPrimaryCompare','flRaCopyAToB','Copy A→B','copyPrimarySettingsToCompare',
    'flRaExportMulti','Multi-panel','FoamLensMultiPanelExport',
    'flRaPerformance','Performance','ppPanel'
  ])assert(ribbon.includes(token),'Missing ribbon workflow token: '+token);
});

console.log('FoamLens validation/export/performance regression suite passed: '+passed.length+' checks.');
for(const name of passed)console.log('  ✓ '+name);

{
const begin=multipanel.indexOf('/* FOAMLENS_HD_PHOTO_CORE_START */'),end=multipanel.indexOf('/* FOAMLENS_HD_PHOTO_CORE_END */');
const photo=new Function(multipanel.slice(begin,end)+';return {key:mePhotoKey,size:mePhotoDimensions,raster:mePhotoRaster}')();
assert.equal(photo.key('A'),'primary');assert.equal(photo.key('B'),'view2');assert.equal(photo.key('3'),'view3');assert.equal(photo.key('Δ'),'difference');assert.equal(photo.key('invalid'),null);
assert.deepStrictEqual(photo.size(3840,16/9,{width:8192,height:8192}),{width:3840,height:2160});
assert.deepStrictEqual(photo.size(3840,.5,{width:8192,height:8192}),{width:1920,height:3840});
assert.throws(()=>photo.size(7680,1,{width:4096,height:4096}));
let copies=0,restores=0;const src={width:640,height:480},gl={drawingBufferWidth:640,drawingBufferHeight:480};
const draw=(w,h)=>{src.width=gl.drawingBufferWidth=w;src.height=gl.drawingBufferHeight=h;return src};
const create=()=>({getContext:()=>({fillRect:()=>{},drawImage:(x)=>{assert.strictEqual(x,src);assert.equal(src.width,1920);copies++}})});
const fixture={src,gl,render:draw,restore:(w,h)=>{restores++;return draw(w,h)},create};
const out=photo.raster(fixture,{width:1920,height:1440},'white');
assert.equal(out.width,1920);assert.equal(out.height,1440);assert.equal(copies,1);assert.equal(restores,1);assert.equal(src.width,640);
assert.throws(()=>photo.raster({...fixture,render:()=>src},{width:1920,height:1440},'transparent'));assert.equal(restores,2);
assert.throws(()=>photo.raster({...fixture,create:()=>({getContext:()=>null})},{width:1920,height:1440},'black'));assert.equal(restores,3);
assert.throws(()=>photo.raster({...fixture,restore:(w,h)=>{src.width=w;src.height=h}}, {width:1920,height:1440},'white'));
draw(640,480);
assert(compare.includes("photo.dataset.fcPhoto=String(view)"));assert(compare.includes("openPhoto?.(String(view))"));assert(ribbon.includes("openPhoto?.('A')"));
console.log('HD photo exact-size rendering, GPU bounds, restoration and per-view entry PASS');
}

{
const native=fs.readFileSync(path.join(root,'..','Program.cs'),'utf8');
for(const token of ['cameraInitiallyVisible:permanentCamera()','cameraPersistsAfterToggle=permanentCamera()','cameraWithInspect=permanentCamera()','cameraWithCompare=permanentCamera()','photoDialogOpens','photoPngHeader','photoContentValid','photoRestored'])assert(native.includes(token),'Missing native photo contract '+token);
assert(multipanel.includes('await meCapturePhoto(view'));assert(multipanel.includes('capturePhoto:meCapturePhoto'));assert(!native.includes('checks.cameraCloses='));
}

// Test the actual primary group ownership and both shared compact rules; the IDs
// are intentionally no longer children of the Camera shelf.
const captureStart=ribbon.indexOf("flRibbonGroup('Capture','Captura',[");
const captureEnd=ribbon.indexOf("flRibbonGroup('Views'",captureStart);
assert(captureStart>=0&&captureEnd>captureStart);
const captureMarkup=ribbon.slice(captureStart,captureEnd);
for(const id of ['flRaPhotoHd','flRaFieldVideo'])assert(captureMarkup.includes("flRibbonActionHtml('"+id+"'"));
assert(ribbon.includes('.flRibbonCaptureGroup .flRibbonAction:not(.flScopeHidden){visibility:visible!important;display:inline-flex!important')&&ribbon.includes('min-width:86px!important'),'Capture commands must retain visibility and text-sized reachability at compact widths');
assert(ribbon.includes('.flRibbonCaptureGroup .flRibbonLabel{display:inline!important;visibility:visible!important'),'Both original capture labels must remain visible');
assert(ribbon.includes(':not(.flRibbonCaptureGroup) .flRibbonLabel{display:none}'),'Permanent Capture commands must be excluded from icon-only responsive rules');
assert(compare.includes('button.fcPhotoHd{display:inline-flex!important')&&compare.includes('min-width:82px!important'),'Per-view photo must not collapse under compact toolbar layout');

{
 const begin=multipanel.indexOf('/* FOAMLENS_HD_PHOTO_CORE_START */'),end=multipanel.indexOf('/* FOAMLENS_HD_PHOTO_CORE_END */');
 const api=new Function(multipanel.slice(begin,end)+';return {options:mePhotoOptions,range:mePhotoPaintRange,layout:mePhotoLayout,draw:mePhotoDrawLabels}')();
 const mesh={},values=[1,2],receipt={mesh,values,range:{valid:true,min:-50,max:300},palette:'turbo'};
 assert.deepStrictEqual(api.range(receipt,mesh,values),{min:-50,max:300,palette:'turbo'});
 assert.throws(()=>api.range(receipt,mesh,[1,2]));assert.throws(()=>api.range({...receipt,range:{valid:true,min:2,max:1}},mesh,values));
 assert.throws(()=>api.layout({width:50,height:100},0,{time:true}));
 for(const edge of [1920,3840,7680,2345]){
  for(let mask=0;mask<8;mask++){
   const flags=api.options({scale:!!(mask&1),time:!!(mask&2),axes:!!(mask&4)});
   assert.deepStrictEqual(flags,{scale:!!(mask&1),time:!!(mask&2),axes:!!(mask&4)});
   const layout=api.layout({width:edge,height:Math.round(edge*.75)},flags.scale?2:0,flags);
   assert(layout.scale>0);const labels=[],rects=[],stops=[];
   const ctx={font:'13px Arial',save(){},restore(){},scale(){},fillRect(...a){rects.push(a)},strokeRect(){},measureText:s=>({width:String(s).length*7}),fillText(s){labels.push(String(s))},createLinearGradient(){return{addColorStop:(...a)=>stops.push(a)}}};
   const legend={region:'metal',field:'T',component:'value',unit:'K',time:20,min:-50,max:300,stops:[[0,[0,0,0]],[1,[1,0,0]]],uniformRgb:[.5,.5,.5]};
   api.draw({getContext:()=>ctx},layout,flags,{time:20},flags.scale?[legend,{...legend,region:'mold',time:18,min:4,max:4}]:[]);
   assert.equal(labels.includes('t = 20 s'),flags.time);
   assert.equal(labels.includes('t = 18 s'),flags.scale&&flags.time);
   assert.equal(labels.includes('-50'),flags.scale);assert.equal(labels.includes('300'),flags.scale);
   assert.equal(labels.includes('= 4'),flags.scale);assert.equal(stops.length,flags.scale?2:0);
  }
 }
 for(const token of ['mePhotoScale','mePhotoTime','mePhotoAxes','mePhotoDrawAxes','fvPhysicalAxesMarkup','fvPhysicalBoundsForScene','fcPhysicalBoundsFor','fcDifferenceMvp','await mePhotoDrawAxes','annotations:{...flags'])assert(multipanel.includes(token),'Missing annotated HD path '+token);
 assert(field.includes('r.photoPaint={mesh:m,values,range:'));
 assert(compare.includes('r.photoPaint={mesh,values,range:')&&compare.includes('r.photoPaint={mesh,values:data.fieldValues,range:'));
 const native=fs.readFileSync(path.join(root,'..','Program.cs'),'utf8');
 for(const token of ['photoOverlayCombinations','photoOverlaySecondary','photoOverlayRestored','mask<8','changed>20'])assert(native.includes(token));
}

{
 const begin=multipanel.indexOf('/* FOAMLENS_MULTIPANEL_CONTRACT_START */'),end=multipanel.indexOf('/* FOAMLENS_MULTIPANEL_CONTRACT_END */');
 const api=new Function(multipanel.slice(begin,end)+';return {select:meSelection,layout:meResolveLayout,same:meSameDescriptor,field:meFieldIdentity,plot:mePlotIdentity,sameSource:meSameSource}')();
 const sources=['primary','view2','view3','view4','difference','plot'].map(key=>({key,type:key==='plot'?'plot':'3d'}));
 for(let n=1;n<=6;n++){const selected=sources.slice(0,n),l=api.layout(selected);assert(l.cols*l.rows>=n);assert.deepStrictEqual(api.select(sources,selected.map(s=>s.key),true),selected)}
 assert.deepStrictEqual(api.select(sources,[],true),[]);
 assert.deepStrictEqual(api.select(sources,[],false),sources);
 assert.throws(()=>api.select(sources,['missing'],true));assert.throws(()=>api.select(sources,['primary','primary'],true));
 assert.throws(()=>api.layout([]));assert.throws(()=>api.layout(sources,'grid'));assert.throws(()=>api.layout(sources,'two'));
 assert.throws(()=>api.layout(sources.slice(0,2),'3d-profile'));assert.deepStrictEqual(api.layout([sources[0],sources[5]],'3d-profile'),{cols:2,rows:1});
 assert.throws(()=>api.layout([sources[0],sources[0]]));assert.throws(()=>api.layout(sources,'auto',{cols:0,rows:3}));
 const d={key:'view2',canvasId:'fcCanvas',caseName:'B13',fieldName:'T',component:'value',time:20,dimensions:'[0 0 0 1 0 0 0]'};
 assert(api.same(d,{...d}));for(const key of Object.keys(d))assert(!api.same(d,{...d,[key]:'changed'}));
 assert(!api.same(d,null));
 const a=api.field({caseId:1,region:'metal',fieldStorage:'volume',time:20,frameSeq:5});
 assert.equal(a.caseId,1);assert.equal(a.association,'volume');assert(!api.same({...d,identity:a},{...d,identity:{...a,caseId:2}}));
 for(const k of ['region','association','time','frameSeq'])assert(!api.same({...d,identity:a},{...d,identity:{...a,[k]:'changed'}}));
 const ps={id:1,caseId:2,sourcePath:'metal/probes/T',field:{canonical:'T',unit:'K'},datasetType:'profile',profileTime:20,t:[0,1],y:[300,301]};
 const plot={type:'plot',title:'same',fieldName:'profile',identity:api.plot([ps])};
 assert(api.sameSource(plot,{...plot,identity:api.plot([ps])}));
 assert(!api.sameSource(plot,{...plot,identity:api.plot([{...ps,profileTime:21}])}));
 assert(!api.sameSource(plot,{...plot,identity:api.plot([{...ps,caseId:3}])}));
 assert(!api.sameSource(plot,{...plot,identity:api.plot([{...ps,y:[1]}])}));
 assert.equal(plot.identity[0].sourcePath,'metal/probes/T');
 console.log('Exact multipanel selection, layout capacity and source identity PASS');
}

async function testMultipanelCaptureReceipt(){
 const a=multipanel.indexOf('async function meRender3DCanvas('),b=multipanel.indexOf('async function meRenderSourceCanvas(',a);
 assert(a>=0&&b>a);
 const initial={caseId:1,region:'metal',association:'volume',time:20,frameSeq:1},changed={...initial,time:21,frameSeq:2};
 let identity=initial,copies=0,restores=0;
 const src={width:800,height:600},gl={drawingBufferWidth:800,drawingBufferHeight:600};
 const native={key:'primary',state:{},descriptor:{key:'primary',caseName:'B13',fieldName:'T',time:20},src,gl,limits:{width:4096,height:4096}};
 const meState={};
 const fitStart=multipanel.indexOf('/* FOAMLENS_HD_PHOTO_CORE_START */'),fitEnd=multipanel.indexOf('/* FOAMLENS_HD_PHOTO_CORE_END */');
 const {fit,size}=new Function(multipanel.slice(fitStart,fitEnd)+';return {fit:meFitViewport,size:meFigureSize}')();
 native.aspect=16/9;
 const render=new Function('mePhotoSource','meFieldIdentityForKey','meSameDescriptor','meUi','mePhotoOptions','mePhotoLegends','mePhotoLayout','mePhotoAxesMarkup','mePhotoRaster','mePhotoDrawAxes','mePhotoDrawLabels','meState','meFitViewport','meFigureSize','meReleaseRaster',multipanel.slice(a,b)+';return meRender3DCanvas')(
  ()=>native,()=>identity,(expected,actual)=>expected.identity===actual.identity,(en)=>en,
  flags=>flags,()=>[],()=>({}),()=>'<svg/>',
  (n,size)=>{copies++;restores++;return {width:size.width,height:size.height}},
  async()=>{identity=changed;native.descriptor.time=21;native.descriptor.caseName='changed';native.aspect=1},()=>{},meState,fit,size,c=>{c.width=c.height=1});
 const descriptor={...native.descriptor,identity:initial};
 const out=await render(descriptor,1800,1200,{axes:true});
 assert.equal(out.meReceipt.identity.time,20);
 assert.equal(out.meReceipt.identity.frameSeq,1);
 assert.equal(out.meReceipt.time,20);assert.equal(out.meReceipt.caseName,'B13');assert.equal(copies,1);assert.equal(restores,1);
 native.descriptor.time=20;native.descriptor.caseName='B13';native.aspect=16/9;
 await assert.rejects(()=>render(descriptor,1800,1200,{}),/source changed/i);
 assert.equal(copies,1);identity=initial;
 await assert.rejects(()=>render(descriptor,9000,1200,{}),/GPU capability/);
 assert.equal(copies,1);
 identity=initial;
 const fitOut=await render(descriptor,1800,1200,{preserveAspect:true});
 assert.equal(fitOut.width,1800);assert.equal(fitOut.height,1012);assert.equal(fitOut.meReceipt.viewportAspect,16/9);
 native.aspect=.5;const portrait=await render(descriptor,1800,1200,{preserveAspect:true});
 assert.equal(portrait.width,600);assert.equal(portrait.height,1200);assert.equal(portrait.meReceipt.viewportAspect,.5);
}
testMultipanelCaptureReceipt().then(()=>console.log('Multipanel receipt race and GPU capability rejection PASS')).catch(e=>{console.error(e);process.exitCode=1});

async function testScientificFigureArchive(){
 const a=multipanel.indexOf('/* FOAMLENS_SCIENTIFIC_FIGURE_ARCHIVE_START */'),b=multipanel.indexOf('/* FOAMLENS_SCIENTIFIC_FIGURE_ARCHIVE_END */');
 assert(a>=0&&b>a);
 const api=new Function(multipanel.slice(a,b)+';return {receipt:meFigureReceipt,entries:meScientificArchiveEntries,png:mePngDimensions,path:meReceiptRelativePath}')();
 const {webcrypto,createHash}=require('node:crypto');
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==','base64');
 const now='2026-12-08T00:00:00Z',panel={key:'primary',capturedAt:now,width:2,height:2,caseName:'Case A',fieldName:'T',time:20,component:'value',dimensions:'[0 0 0 1 0 0 0]',identity:{caseId:'Case-A-original-id',region:'metal',association:'volume',time:20,frameSeq:3},annotations:{scale:true,time:false,axes:true,scales:[{region:'metal',field:'T',component:'value',unit:'K',time:20,min:300,max:400,palette:'viridis'}]}};
 const plot={key:'plot',type:'plot',capturedAt:now,width:2,height:2,title:'Profiles',series:[{id:1,caseId:2,sourcePath:'C:\\private\\data',field:'T',unit:'K',datasetType:'profile',profileTime:20,xCount:2,yCount:2},{id:2,sourcePath:'postProcessing/probes/T',xCount:2,yCount:2}]};
 const receipt=api.receipt('multipanel',2,2,[panel,plot],{title:'Experiment',layout:{cols:2,rows:1},build:'FoamLens v51 / Desktop v1.8.27'});
 assert.equal(receipt.panels[0].identity.caseId,'Case-A-original-id');assert.equal(receipt.panels[0].time,20);assert.equal(receipt.panels[0].annotations.time,false);assert.equal(receipt.panels[0].annotations.scales[0].unit,'K');
 assert.equal(receipt.panels[1].series[0].sourcePath,null);assert.equal(receipt.panels[1].series[1].sourcePath,'postProcessing/probes/T');
 // A private path is deliberately invalid as a case identity. The original
 // test formerly expected it to become null inside an otherwise accepted
 // "verified" figure, silently leaving no auditable source. Fail closed.
 const untrustedCase={...panel,identity:{...panel.identity,caseId:'C:\\private\\case'}};
 assert.throws(()=>api.receipt('photo',2,2,[untrustedCase]),
  /Captured scientific source identity is missing/,
  'No scientific PNG may claim verified source provenance after path sanitization removes its original case ID');
 assert(!JSON.stringify(receipt).includes('C:\\private\\case'),
  'A valid figure receipt must never contain a private OpenFOAM case path');
 for(const path of ['/home/u/a','../secret','x/../a','https://host/a','\\\\server\\folder','a//b','a/./b'])assert.equal(api.path(path),null);
 assert.throws(()=>api.receipt('photo',2,2,[{...panel,capturedAt:null}]));
 assert.throws(()=>api.receipt('photo',2,2,[{...panel,time:null}]));
 assert.throws(()=>api.receipt('photo',2,2,[{...panel,annotations:{scale:true,scales:[]}}]));
 assert.throws(()=>api.receipt('multipanel',2,2,[panel,panel]));
 const digest=b=>webcrypto.subtle.digest('SHA-256',b),blob=new Blob([png],{type:'image/png'});
 assert.deepStrictEqual(api.png(new Uint8Array(png)),{width:2,height:2});
 const entries=await api.entries(blob,receipt,digest),meta=JSON.parse(entries[1].data),hash=createHash('sha256').update(png).digest('hex');
 assert.deepStrictEqual(entries.map(e=>e.name),['figure.png','provenance.json','figure.png.sha256']);assert.equal(meta.image.sha256,hash);assert.equal(meta.image.bytes,png.length);assert.equal(entries[2].data,hash+'  figure.png\n');
 assert.deepStrictEqual(Array.from(entries[0].data),Array.from(png));
 const cadSource=fs.readFileSync(path.join(root,'v24-cad-surface-inspector.js'),'utf8'),za=cadSource.indexOf('function cgCrc32('),zb=cadSource.indexOf('function ',cadSource.indexOf('return output',za));
 assert(za>=0&&zb>za);
 const zip=new Function('TextEncoder',cadSource.slice(za,zb)+';return cgStoreZip')(TextEncoder)(entries),dv=new DataView(zip.buffer,zip.byteOffset,zip.byteLength);
 let pos=0,decoded={};
 while(dv.getUint32(pos,true)===0x04034b50){
  const len=dv.getUint32(pos+18,true),n=dv.getUint16(pos+26,true),extra=dv.getUint16(pos+28,true),name=new TextDecoder().decode(zip.subarray(pos+30,pos+30+n)),start=pos+30+n+extra;
  decoded[name]=zip.subarray(start,start+len);pos=start+len
 }
 assert.deepStrictEqual(Object.keys(decoded),entries.map(v=>v.name));
 assert.deepStrictEqual(Array.from(decoded['figure.png']),Array.from(png));
 assert.equal(JSON.parse(new TextDecoder().decode(decoded['provenance.json'])).image.sha256,hash);
 assert.equal(new TextDecoder().decode(decoded['figure.png.sha256']),hash+'  figure.png\n');
 assert.equal(dv.getUint32(pos,true),0x02014b50);
 await assert.rejects(()=>api.entries(blob,{...receipt,figure:{width:3,height:2}},digest),/dimensions/);
 await assert.rejects(()=>api.entries(blob,receipt,undefined),/SHA-256/);
 await assert.rejects(()=>api.entries(new Blob([png.subarray(0,png.length-4)],{type:'image/png'}),receipt,digest),/PNG/);
 await assert.rejects(()=>api.entries(blob,receipt,async()=>new Uint8Array(16)),/SHA-256/);
 for(const token of ['mePhotoArchive','meMultiArchive','meDownloadScientificArchive','cgStoreZip(entries)','crypto.subtle.digest'])assert(multipanel.includes(token));
 console.log('Scientific figure archive: exact PNG SHA-256, dimensions, independent source metadata and path omission PASS');
}
testScientificFigureArchive().catch(e=>{console.error(e);process.exitCode=1});

// Real viewport projection must not be changed by the figure cell's aspect.
{
 const begin=multipanel.indexOf('/* FOAMLENS_HD_PHOTO_CORE_START */'),end=multipanel.indexOf('/* FOAMLENS_HD_PHOTO_CORE_END */');
 const fit=new Function(multipanel.slice(begin,end)+';return meFitViewport')();
 assert.deepStrictEqual(fit(1800,1200,16/9),{width:1800,height:1012});
 assert.deepStrictEqual(fit(1800,1200,.5),{width:600,height:1200});
 assert.deepStrictEqual(fit(900.8,1600.4,1),{width:900,height:900});
 assert.deepStrictEqual(fit(1920,1080,16/9),{width:1920,height:1080});
 for(const [w,h,a] of [[1,100,1],[100,100,0],[100,100,Infinity],[100,100,1000],[NaN,100,1]])assert.throws(()=>fit(w,h,a));
 assert(multipanel.includes('bodyH,{...flags,preserveAspect:true}'));
}

{
 const begin=multipanel.indexOf('/* FOAMLENS_HD_PHOTO_CORE_START */'),end=multipanel.indexOf('/* FOAMLENS_HD_PHOTO_CORE_END */');
 const api=new Function(multipanel.slice(begin,end)+';return {size:meFigureSize,preset:meFigurePreset,order:meOrderVisibleSources}')();
 assert.deepStrictEqual(api.preset('4k'),{key:'4k',w:3840,h:2160,label:'4K'});
 assert.deepStrictEqual(api.preset('8k'),{key:'8k',w:7680,h:4320,label:'8K'});
 assert.deepStrictEqual(api.preset('custom','5100','3300'),{key:'custom',w:5100,h:3300,label:'Custom'});
 for(const [w,h] of [[0,100],['',100],['1e3',100],[100.5,100],[32768,2],[10000,10000],[NaN,100]])assert.throws(()=>api.size(w,h));
 const views=[{key:'A',canvasId:'a',type:'3d'},{key:'B',canvasId:'b',type:'3d'},{key:'C',canvasId:'c',type:'3d'},{key:'plot',canvasId:'p',type:'plot'}],ranks={a:2,b:0,c:1,p:-1};
 const nodes=Object.fromEntries(Object.keys(ranks).map(id=>[id,{id,compareDocumentPosition(other){return ranks[id]<ranks[other.id]?4:2}}]));
 assert.deepStrictEqual(api.order(views,id=>nodes[id]).map(x=>x.key),['B','C','A','plot']);
 assert.deepStrictEqual(views.map(x=>x.key),['A','B','C','plot']);
 assert(multipanel.includes('mePhotoLegendText(ctx,title,margin,margin+titleH*.42'));
 assert(multipanel.includes('await meEncodeFigurePng(image,options.printDpi)'));
 assert(multipanel.includes('await meEncodeFigurePng(canvas,printDpi)'));
 assert(multipanel.includes('await meVerifyPngBlob(blob,width,height)'));
 console.log('Exact custom 4K/8K resolution, visual viewport order and readable title PASS');
}

async function testPrintDensity(){
 const a=multipanel.indexOf('/* FOAMLENS_SCIENTIFIC_FIGURE_ARCHIVE_START */'),b=multipanel.indexOf('/* FOAMLENS_SCIENTIFIC_FIGURE_ARCHIVE_END */');
 const api=new Function(multipanel.slice(a,b)+';return {density:mePrintDensity,chunk:mePrintDensityChunk,apply:meApplyPrintDensity,label:mePrintDensityLabel,verify:meVerifyPrintDensity,release:meReleaseRaster}')();
 const bytes=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==','base64'),blob=new Blob([bytes],{type:'image/png'});
 assert.equal(api.density('300').pixelsPerMeter,11811);assert.equal(api.density(600).pixelsPerMeter,23622);
 assert.equal(api.label(3000,1500,300),' · 25.40 × 12.70 cm @ 300 dpi');assert.throws(()=>api.density('0'),/Unsupported/);
 assert.strictEqual(await api.apply(blob,'default'),blob);
 const chunk=Buffer.from(api.chunk(api.density(300)));
 assert.equal(chunk.readUInt32BE(0),9);assert.equal(chunk.toString('ascii',4,8),'pHYs');assert.equal(chunk.readUInt32BE(8),11811);assert.equal(chunk.readUInt32BE(12),11811);assert.equal(chunk[16],1);assert.equal(chunk.readUInt32BE(17),0x78a53f76);
 const output=await api.apply(blob,300),out=Buffer.from(await output.arrayBuffer());
 assert.deepStrictEqual(out.subarray(0,33),bytes.subarray(0,33));
 assert.deepStrictEqual(out.subarray(33,54),chunk);assert.deepStrictEqual(out.subarray(54),bytes.subarray(33));
 assert.doesNotThrow(()=>api.verify(out,api.density(300)));assert.throws(()=>api.verify(out,api.density(600)),/differs/);
 const replaced=Buffer.from(await (await api.apply(output,600)).arrayBuffer());
 assert.equal(replaced.length,out.length);assert.equal(replaced.readUInt32BE(41),23622);assert.deepStrictEqual(replaced.subarray(54),bytes.subarray(33));
 await assert.rejects(()=>api.apply(new Blob([out.subarray(0,54),out.subarray(33)],{type:'image/png'}),300),/duplicate/);
 await assert.rejects(()=>api.apply(new Blob([bytes.subarray(0,bytes.length-4)],{type:'image/png'}),300),/Incomplete|Truncated/);
 const raster={width:7680,height:4320};api.release(raster);assert.deepStrictEqual(raster,{width:1,height:1});
}
testPrintDensity().then(()=>console.log('Print density pHYs and unchanged original image bytes PASS')).catch(e=>{console.error(e);process.exitCode=1});

async function testPngOutputDimensions(){
 const a=multipanel.indexOf('async function meVerifyPngBlob('),b=multipanel.indexOf('function meArchiveEnabled(',a);
 const c=multipanel.indexOf('/* FOAMLENS_SCIENTIFIC_FIGURE_ARCHIVE_START */'),d=multipanel.indexOf('/* FOAMLENS_SCIENTIFIC_FIGURE_ARCHIVE_END */');
 const {verify,png}=new Function(multipanel.slice(c,d)+multipanel.slice(a,b)+';return {verify:meVerifyPngBlob,png:mePngDimensions}')();
 const bytes=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==','base64'),blob=new Blob([bytes],{type:'image/png'});
 assert.strictEqual(await verify(blob,2,2),blob);
 await assert.rejects(()=>verify(blob,3,2),/dimensions/);
 await assert.rejects(()=>verify(new Blob([bytes.subarray(0,bytes.length-4)],{type:'image/png'}),2,2),/terminal/);
 await assert.rejects(()=>verify(new Blob([bytes],{type:'text/plain'}),2,2),/valid image/);
 for(const offset of [16,41,55]){const broken=Buffer.from(bytes);broken[offset]^=1;assert.throws(()=>png(broken),/CRC|header|PNG/);await assert.rejects(()=>verify(new Blob([broken],{type:'image/png'}),2,2),/CRC|dimensions|PNG/)}
 const duplicate=Buffer.concat([bytes.subarray(0,33),bytes.subarray(8,33),bytes.subarray(33)]);assert.throws(()=>png(duplicate),/duplicate/);await assert.rejects(()=>verify(new Blob([duplicate],{type:'image/png'}),2,2),/duplicate/);
 const noData=Buffer.concat([bytes.subarray(0,33),bytes.subarray(-12)]);assert.throws(()=>png(noData),/missing image data/);await assert.rejects(()=>verify(new Blob([noData],{type:'image/png'}),2,2),/missing image data/);
}
testPngOutputDimensions().then(()=>console.log('Actual PNG header, dimensions and terminal validation PASS')).catch(e=>{console.error(e);process.exitCode=1});


{
 const native=fs.readFileSync(path.join(root,'..','Program.cs'),'utf8');
 for(const token of ["{key:'4k',w:3840,h:2160}","{key:'8k',w:7680,h:4320}","{key:'custom',w:2160,h:3000}","const figure=await multiApi.compose(hdFigureSources","multiApi.encodePng(actual,hdDpi.value)","printDensityValid","hdReadDensity(hdPhoto300.blob)","decoded=await createImageBitmap(blob)","hdFigureOriginal.every","hdFiguresValid,hdFigureEvidence","!hdFiguresValid.GetBoolean()","hdFigureEvidence.GetArrayLength() != 3"])assert(native.includes(token),'Missing real HD figure receipt gate '+token);
 assert(native.includes('decoded?.close();figure.canvas.width=figure.canvas.height=1'),'Native test must release big raster allocations');
}

async function testRasterFailureOwnership(){
 const a=multipanel.indexOf('function mePhotoRaster('),b=multipanel.indexOf('function mePhotoOptions(',a);
 const raster=new Function(multipanel.slice(a,b)+';return mePhotoRaster')();
 const src={width:8,height:6},gl={drawingBufferWidth:8,drawingBufferHeight:6};
 const set=(w,h)=>{src.width=gl.drawingBufferWidth=w;src.height=gl.drawingBufferHeight=h;return src};
 const out={width:0,height:0,getContext:()=>({drawImage(){throw Error('copy failed')}})};
 assert.throws(()=>raster({src,gl,render:set,restore:set,create:()=>out},{width:800,height:600},'transparent'),/copy failed/);
 assert.deepStrictEqual([src.width,src.height,out.width,out.height],[8,6,1,1]);
 const c=multipanel.indexOf('async function meCompose('),d=multipanel.indexOf('async function meDownloadCanvas(',c);
 const canvas={width:0,height:0,getContext:()=>({fillRect(){},fillText(){}})};
 const compose=new Function('meFreezeFigureSources','mePhotoOptions','meMultiFlags','meFigureSize','meResolveLayout','document','mePhotoLegendText','meDrawPanel','meReleaseRaster','meUi','meState','meRequirePanelTimeMatch','meTimePolicy',multipanel.slice(c,d)+';return meCompose')(
 ()=>()=>{},x=>x,()=>({}),(w,h)=>({w,h}),()=>({cols:1,rows:1}),{createElement:()=>canvas,getElementById:()=>null},()=>{},async()=>{throw Error('panel failed')},c=>{c.width=c.height=1},s=>s,{},()=>{},()=>false);
 await assert.rejects(()=>compose([{key:'primary'}],{preset:{w:800,h:600},layout:{cols:1,rows:1}}),/panel failed/);
 assert.deepStrictEqual([canvas.width,canvas.height],[1,1]);
 const e=multipanel.indexOf('async function meEncodeFigurePng('),f=multipanel.indexOf('async function meCapturePhoto(',e);
 const calls=[],encoded={type:'image/png'};
 const encode=new Function('meVerifyPngBlob','meApplyPrintDensity','meDecodePngBlob',multipanel.slice(e,f)+';return meEncodeFigurePng')(
 async(blob,w,h)=>{calls.push(['verify',w,h]);assert.strictEqual(blob,encoded)},
 async(blob,dpi)=>{calls.push(['dpi',dpi]);return blob},
 async(blob,w,h)=>{calls.push(['decode',w,h]);assert.strictEqual(blob,encoded)});
 assert.strictEqual(await encode({width:800,height:600,toBlob:fn=>fn(encoded)},600),encoded);
 assert.deepStrictEqual(calls,[['dpi',600],['verify',800,600],['decode',800,600]]);
}
testRasterFailureOwnership().then(()=>console.log('Failed raster cleanup and shared encoder PASS')).catch(e=>{console.error(e);process.exitCode=1});

{
 const begin=multipanel.indexOf('/* FOAMLENS_MULTIPANEL_CONTRACT_START */'),end=multipanel.indexOf('/* FOAMLENS_MULTIPANEL_CONTRACT_END */');
 const api=new Function(multipanel.slice(begin,end)+';return {snapshot:meFigureSnapshot,same:meSameFigureSnapshot}')();
 const camera={yaw:1,pitch:.4,distance:3,target:[0,1,2]},visual={palette:'viridis',opacity:1},mesh={},values=[1,2];
 const state={mesh,fieldValues:values,renderer:{photoPaint:{range:{min:1,max:2,valid:true},palette:'viridis'}}};
 const layer={mesh:{},fieldValues:[3],paintRange:{min:3,max:3,valid:true},sourceTime:20};
 const scene={choices:new Map([['mold',{visible:true,component:'value'}]]),layers:new Map([['mold',layer]])};
 const controls=[['fvSlice','x',false]],snap=()=>api.snapshot(camera,1.5,visual,scene,state,controls);
 const original=snap();assert(api.same(original,snap()));
 state.vectorName='U';state.vectorTime=20;state.vectorLoadSeq=8;
 state.vectorValues=[[1,0,0]];state.streamlines=[];
 state.renderer.vectorCount=12;state.renderer.lineCount=0;
 const vectorFrame=snap();assert(!api.same(original,vectorFrame));
 for(const [obj,key,value] of [
   [state,'vectorName','W'],[state,'vectorTime',21],
   [state,'vectorLoadSeq',9],[state,'vectorPending',true],[state,'vectorValues',[[2,0,0]]],
   [state,'vectorIssue','unknown original U'],
   [state.renderer,'vectorCount',14],[state.renderer,'lineCount',2]]){
  const before=obj[key];obj[key]=value;
  assert(!api.same(vectorFrame,snap()),'HD source freeze missed '+key);
  obj[key]=before;assert(api.same(vectorFrame,snap()))
 }
 for(const key of ['vectorName','vectorTime','vectorLoadSeq','vectorPending','vectorValues','streamlines'])delete state[key];
 delete state.renderer.vectorCount;delete state.renderer.lineCount;
 assert(api.same(original,snap()));
 for(const [o,k,v] of [[camera,'yaw',2],[camera.target,0,4],[visual,'opacity',.5],[scene.choices.get('mold'),'visible',false],[layer,'sourceTime',21],[layer.paintRange,'max',4],[state.renderer.photoPaint.range,'max',5],[state,'fieldValues',[1,2]],[layer,'mesh',{}],[controls[0],2,true]]){
  const old=o[k];o[k]=v;assert(!api.same(original,snap()),'Figure transaction missed '+k);o[k]=old;assert(api.same(original,snap()))
 }
 assert(!api.same(original,api.snapshot(camera,2,visual,scene,state,controls)));
 assert(multipanel.includes('verify();const source=sources[i]'));
 assert(multipanel.includes('sources.length,flags));verify()'));
 assert(multipanel.includes('annotations},verifySources)'));
 console.log('Figure transaction rejects camera, viewport, region, scale, buffer and control drift PASS');
}

{
 const begin=multipanel.indexOf('/* FOAMLENS_MULTIPANEL_CONTRACT_START */'),end=multipanel.indexOf('/* FOAMLENS_MULTIPANEL_CONTRACT_END */');
 const api=new Function(multipanel.slice(begin,end)+';return {snapshot:meFigureSnapshot,same:meSameFigureSnapshot,hash:mePlotValueFingerprint}')();
 const state={mesh:{},fieldValues:[1,2],renderer:{photoPaint:{range:{min:1,max:2,valid:true},palette:'viridis'}}};
 const a={mesh:{},fieldValues:[2],sourceTime:20,gpuPayloadBytes:5},b={mesh:{},fieldValues:[3],sourceTime:20};
 const scene={choices:new Map([['a',{visible:true}],['b',{visible:true}]]),layers:new Map([['a',a],['b',b]])};
 const snapshot=()=>api.snapshot(null,1,null,scene,state,[]),baseline=snapshot();
 a.gpuPayloadBytes=900;scene.layers=new Map([['b',b],['a',a]]);assert(api.same(baseline,snapshot()),'Cache diagnostics and Map insertion order are not visual drift');
 a.sourceTime=21;assert(!api.same(baseline,snapshot()));
 const v=new Float64Array([0,1,2,3,4]),hash=api.hash(v);v[2]=2.000001;assert.notDeepStrictEqual(api.hash(v),hash);v[2]=2;assert.deepStrictEqual(api.hash(v),hash);
 assert.notDeepStrictEqual(api.hash([null]),api.hash([0]));assert.notDeepStrictEqual(api.hash([1,2]),api.hash([2,1]));
 assert.notDeepStrictEqual(api.hash([0]),api.hash([-0]));assert.notDeepStrictEqual(api.hash([NaN]),api.hash([0]));
}
async function testFigureDriftCleanup(){
 const c=multipanel.indexOf('async function meCompose('),d=multipanel.indexOf('async function meDownloadCanvas(',c);
 const canvas={width:0,height:0,getContext:()=>({fillRect(){},fillText(){}})};
 let checks=0,draws=0;
 const compose=new Function('meFreezeFigureSources','mePhotoOptions','meMultiFlags','meFigureSize','meResolveLayout','document','mePhotoLegendText','meDrawPanel','meReleaseRaster','meUi','meState','meRequirePanelTimeMatch','meTimePolicy',multipanel.slice(c,d)+';return meCompose')(
 ()=>()=>{checks++;if(draws===1)throw Error('source drift')},x=>x,()=>({}),(w,h)=>({w,h}),()=>({cols:2,rows:1}),{createElement:()=>canvas,getElementById:()=>null},()=>{},async()=>{draws++;return {}},c=>{c.width=c.height=1},s=>s,{},()=>{},()=>false);
 await assert.rejects(()=>compose([{key:'a'},{key:'b'}],{preset:{w:1200,h:800},layout:{cols:2,rows:1},verifySources:()=>{}}),/source drift/);
 assert.equal(draws,1);assert.equal(checks,3);assert.deepStrictEqual([canvas.width,canvas.height],[1,1]);
}
testFigureDriftCleanup().then(()=>console.log('Figure transaction real composition drift rejects and releases raster PASS')).catch(e=>{console.error(e);process.exitCode=1});

{
 const a=multipanel.indexOf('/* FOAMLENS_HD_PHOTO_CORE_START */'),b=multipanel.indexOf('/* FOAMLENS_HD_PHOTO_CORE_END */');
 const size=new Function(multipanel.slice(a,b)+';return mePhotoDimensions')(),gpu={width:16384,height:16384};
 assert.deepStrictEqual(size(7680,1,gpu),{width:7680,height:7680});
 assert.deepStrictEqual(size(8192,1,gpu),{width:8192,height:8192});
 assert.throws(()=>size(8193,1,gpu),/raster allocation safety budget/);
 assert.throws(()=>size(16384,1,gpu),/raster allocation safety budget/);
 assert.deepStrictEqual(size(16384,4,gpu),{width:16384,height:4096});
}


async function testHDOriginalVectorFidelity(){
 const a=multipanel.indexOf('function mePhotoSource(view,'),
   b=multipanel.indexOf('let mePhotoView=',a);
 assert(a>0&&b>a,'Original direct photo source owner missing');
 const gl={MAX_VIEWPORT_DIMS:1,MAX_RENDERBUFFER_SIZE:2,MAX_TEXTURE_SIZE:3,
   getParameter:id=>id===1?[8192,8192]:8192,isContextLost:()=>false};
 const canvas={width:800,height:600,getBoundingClientRect:()=>({width:800,height:600})};
 const state=caseId=>({caseId,region:'metal',fieldName:'T',
   component:'value',storage:'volume',fieldValues:[300],time:20,mesh:{},
   vectorSource:'W',vectorSync:{ok:true,time:20},vectorValues:[[1,0,0]],
   renderer:{gl,vectorCount:4,lineCount:0}});
 const A=state('A3'),B=state('B3'),C={...state('C3'),id:3};
 A.fieldStorage='volume';delete A.vectorSource;A.vectorName='U';A.vectorTime=20;
 B.differenceRenderer={gl};
 const nodes={fcExtra3Canvas:canvas,fcCanvas:canvas,fvCanvas:canvas,
   fcDifferenceCanvas:canvas,fcExtra3Vector:{value:'W'},fcVector:{value:'W'},fvVector:{value:'U'}};
 for(const [prefix,owner] of [['fv',A],['fc',B],['fcExtra3',C]])for(const [suffix,value] of
   [['Case',owner.caseId],['Region',owner.region],['Field','T'],['Component','value']]){
   const name=prefix+suffix;nodes[name]={value};
   if(suffix==='Field')nodes[name].selectedOptions=[{dataset:{storage:'volume'}}]
 }
 const descriptors=[
   {key:'view3',canvasId:'fcExtra3Canvas',caseName:'C3',fieldName:'T',time:20},
   {key:'view2',canvasId:'fcCanvas',caseName:'B3',fieldName:'T',time:20},
   {key:'difference',canvasId:'fcDifferenceCanvas',caseName:'A−B',fieldName:'T',time:20}];
 const photo=new Function('mePhotoKey','fvState','fcState','fcExtraViews',
   'document','window','meUi',
   multipanel.slice(a,b)+';return mePhotoSource')(
     view=>view==='A'?'primary':view==='B'?'view2':view==='Δ'?'difference':'view3',
     A,B,[C],{getElementById:id=>nodes[id]||null},
     {FoamLensFieldCompare:{getVideoDescriptors:()=>descriptors}},en=>en);
 assert.strictEqual(photo('3').src,canvas);
 assert.strictEqual(photo('B').src,canvas);
 canvas.getBoundingClientRect=()=>({width:0,height:0});
 assert.throws(()=>photo('B'),/Open the selected 3D viewport first/);
 assert.equal(photo('B',{view2:{width:800,height:600}}).aspect,4/3);
 canvas.getBoundingClientRect=()=>({width:800,height:600});
 C.vectorPending=true;assert.throws(()=>photo('3'),/Vector overlay is still loading/);
 C.vectorPending=false;
 B.vectorPending=true;assert.throws(()=>photo('B'),/Vector overlay is still loading/);
 B.vectorPending=false;
 nodes.fcExtra3Field.value='U';
 assert.throws(()=>photo('3'),/Source selection changed/);
 nodes.fcExtra3Field.value='T';
 nodes.fcExtra3Field.selectedOptions[0].dataset.storage='surface';
 assert.throws(()=>photo('3'),/Source association changed/);
 nodes.fcExtra3Field.selectedOptions[0].dataset.storage='volume';
 nodes.fcExtra3Vector.value='Q';
 assert.throws(()=>photo('3'),/Visible vector does not match/);
 nodes.fcExtra3Vector.value='W';
 C.vectorSync={ok:true,time:19.9};
 assert.throws(()=>photo('3'),/Visible vector does not match/);
 C.vectorSync={ok:true,time:20};
 nodes.fcCase.value='C3';
 assert.throws(()=>photo('B'),/Source selection changed/);
 nodes.fcCase.value='B3';
 nodes.fvCase.value='wrong';
 assert.throws(()=>photo('Δ'),/Source selection changed/);
 nodes.fvCase.value='A3';
 A.vectorPending=true;assert.throws(()=>photo('Δ'),/Vector overlay is still loading/);
 A.vectorPending=false;
 assert.strictEqual(photo('Δ').src,canvas);
 
 // Original direct 4K/HD capture must fail closed if the field or
 // vector state changes while PNG encoding is still asynchronous.
 const ca=multipanel.indexOf('async function meCapturePhoto('),
   cb=multipanel.indexOf('async function meSavePhoto(',ca);
 assert(ca>0&&cb>ca);
 let drift=false,checks=0,released=0,unblock,encoding=0;
 const native={key:'primary',state:A,descriptor:{caseName:'A3',fieldName:'T',time:20},
   aspect:1.5,limits:{width:8192,height:8192}};
 const capture=new Function('meOtherScientificBusy','mePhotoSource','mePhotoDimensions','mePhotoOptions',
   'mePhotoLegends','mePhotoLayout','mePhotoAxesMarkup','meFieldIdentityForKey',
   'meSources','meFreezeFigureSources','mePhotoRaster','mePhotoDrawAxes',
   'mePhotoDrawLabels','meEncodeFigurePng','meReleaseRaster','meUi',
   multipanel.slice(ca,cb)+';return meCapturePhoto')(
    ()=>false,()=>native,()=>({width:1200,height:800}),o=>o,()=>[],()=>({}),()=>null,
    ()=>({vectorSource:'U'}),()=>[{key:'primary',type:'3d'}],
    ()=>()=>{checks++;if(drift)throw Error('Original vector changed during photo')},
    ()=>({width:1200,height:800}),async()=>{},()=>{},
    ()=>{encoding++;return new Promise(resolve=>unblock=resolve)},
    ()=>released++,en=>en);
 const pending=capture('A',1200,'white',{});
 assert.equal(encoding,1);assert.equal(checks,2);
 drift=true;unblock({type:'image/png'});
 await assert.rejects(pending,/Original vector changed during photo/);
 assert.equal(released,1,'Aborted HD capture must release its full raster');
 drift=false;checks=0;
 const good=capture('A',1200,'white',{});
 unblock({type:'image/png'});
 const result=await good;
 assert.equal(checks,3);
 assert.equal(result.receipt.identity.vectorSource,'U');
 assert.equal(result.size.width,1200);
 assert.equal(released,2)
}
testHDOriginalVectorFidelity().then(
 ()=>console.log('HD B/C/Δ original selectors, vector clocks and asynchronous PNG source freeze PASS')
).catch(e=>{console.error(e);process.exitCode=1});


// Root-cause regression: B/C/D must not observe A's UI controls while
// independently capturing HD scientific panels. Delta explicitly owns A+B.
test('original HD source snapshot isolates A/B/C/D controls and links only Difference',()=>{
 const a=multipanel.indexOf('function meFigureControlIds('),b=multipanel.indexOf('function meFreezeFigureSource(',a);
 assert(a>0&&b>a,'Actual original per-view snapshot owner is required');
 assert(multipanel.slice(b,multipanel.indexOf('function meFreezeFigureSources(',b)).includes('meFigureControlIds(n.key,state)'));
 const resolve=new Function(multipanel.slice(a,b)+';return meFigureControlIds')();
 const A=resolve('primary',{});
 const B=resolve('view2',{});
 const C=resolve('view3',{id:3});
 const D=resolve('view4',{id:4});
 const Delta=resolve('difference',{});
 assert(A.some(x=>x==='fvVector')&&A.some(x=>x==='fvSeedPatch'));
 for(const set of [B,C,D]){
  assert(!set.some(x=>x.startsWith('fv')),'Independent viewport may not depend on View A');
  assert.equal(new Set(set).size,set.length,'Duplicate control snapshots break evidence');
 }
 assert(B.includes('fcVector')&&B.includes('fcView2SeedPatch'));
 assert(C.includes('fcExtra3Vector')&&C.includes('fcExtra3SeedPatch'));
 assert(D.includes('fcExtra4Vector')&&D.includes('fcExtra4SeedPatch'));
 assert(Delta.includes('fvVector')&&Delta.includes('fcVector'));
 assert.throws(()=>resolve('view0',{id:0}),/Unknown scientific view/);
});
// Never reintroduce Number(null) -> measured t=0 in exported figure labels.
test('scientific HD formatting rejects missing physical time without losing measured zero',()=>{
 const a=multipanel.indexOf('function meFmt('),b=multipanel.indexOf('function meSafe(',a);
 assert(a>0&&b>a);
 const fmt=new Function('fvFmt',multipanel.slice(a,b)+';return meFmt')(v=>String(v));
 for(const missing of [null,undefined,false,true,'', '  ',NaN,Infinity,'1e309'])
  assert.equal(fmt(missing),'—','False physical time/field label: '+String(missing));
 for(const actual of [0,0.5,-20,'12.5'])
  assert.equal(fmt(actual),String(Number(actual)));
 assert(multipanel.includes("typeof s.time==='number'&&Number.isFinite(s.time)"),
  'UI source list must not coerce null into t=0');
});
// The preflight must react to requested scientific annotations before capture,
// not claim an HD figure is ready and fail only after allocating GPU pixels.
test('original HD photo preflight validates requested scales, axes and print DPI',()=>{
 const a=multipanel.indexOf('function mePhotoRefresh('),b=multipanel.indexOf('function meOpenPhoto(',a);
 assert(a>0&&b>a);
 const nodes={mePhotoResolution:{textContent:''},mePhotoSave:{disabled:false},
  mePhotoScale:{checked:true},mePhotoTime:{checked:true},mePhotoAxes:{checked:false},
  mePhotoPrintDpi:{value:'300'},mePhotoEdge:{value:'3840'},mePhotoSource:{textContent:''}};
 let legendValid=true,axesValid=true,printValid=true,status='';
 const deps={
  document:{getElementById:id=>nodes[id]||null},
  mePhotoSource:()=>({key:'primary',state:{},descriptor:{caseName:'B14',fieldName:'T',time:20},aspect:1.5,limits:{width:8192,height:8192}}),
  mePhotoView:'A',mePhotoDimensions:()=>({width:3840,height:2560}),
  mePhotoOptions:o=>({scale:o.scale===true,time:o.time===true,axes:o.axes===true}),
  mePhotoLegends:()=>{if(!legendValid)throw Error('original field range unavailable');return [{}]},
  mePhotoLayout:()=>({}),mePhotoAxesMarkup:()=>{if(!axesValid)throw Error('original axes unavailable');return '<svg/>'},
  mePrintDensity:()=>{if(!printValid)throw Error('print metadata unavailable')},
  mePrintDensityLabel:()=>'',mePhotoBusy:false,
  mePhotoStatus:(message)=>{status=message},meFmt:v=>String(v)
 };
 const refresh=new Function(...Object.keys(deps),multipanel.slice(a,b)+';return mePhotoRefresh')(...Object.values(deps));
 refresh();assert.equal(nodes.mePhotoSave.disabled,false);
 legendValid=false;refresh();assert.equal(nodes.mePhotoSave.disabled,true);assert.match(status,/range unavailable/);
 nodes.mePhotoScale.checked=false;refresh();assert.equal(nodes.mePhotoSave.disabled,false);
 nodes.mePhotoAxes.checked=true;axesValid=false;refresh();assert.equal(nodes.mePhotoSave.disabled,true);assert.match(status,/axes unavailable/);
 axesValid=true;printValid=false;refresh();assert.equal(nodes.mePhotoSave.disabled,true);
 printValid=true;refresh();assert.equal(nodes.mePhotoSave.disabled,false);
 for(const key of ['mePhotoScale','mePhotoTime','mePhotoAxes'])
  assert(multipanel.includes("'"+key+"'"),'Missing overlay change listener for '+key);
});
async function testOriginalAtomicHdPanelBatch(){
 const a=multipanel.indexOf('async function meExportPanels(){'),b=multipanel.indexOf('function meStatus(',a);
 assert(a>0&&b>a,'Original individual scientific panel exporter is missing');
 async function scenario({archive=false,drift=false}={}){
  const downloaded=[],released=[],busy=[],logs=[];let sourceChanged=false;
  const sourceList=[{key:'primary'},{key:'view2'}];
  const deps={
   meScientificTransactionBusy:()=>false,
   meSetExportBusy:v=>busy.push(v),meOtherScientificBusy:()=>false,vaState:undefined,
   meSelectedSources:()=>sourceList,meRequirePanelTimeMatch:()=>{},
   meTimePolicy:()=>false,meFreezeFigureSources:()=>()=>{if(sourceChanged)throw Error('original source changed during export')},
   meArchiveEnabled:()=>archive,
   document:{getElementById:()=>({value:'default'})},
   meMultiFlags:()=>({scale:true,time:true,axes:false}),
   mePreset:()=>({key:'thesis',w:2400,h:1600}),
   meComposeTransaction:async(s)=>({canvas:{width:100,height:100,key:s[0].key},receipts:[],title:'Field',layout:{cols:1,rows:1}}),
   meUi:en=>en,meStatus:(m)=>logs.push(m),
   meFigureReceipt:()=>({figure:{width:100,height:100}}),meBuildIdentity:()=> 'test',
   meEncodeFigurePng:async c=>{if(drift&&c.key==='view2')sourceChanged=true;return{size:20,type:'image/png'}},
   meBuildScientificArchive:async()=>new Uint8Array([1,2,3]),
   meBundleBudgetBytes:128*1024*1024,meReleaseRaster:c=>released.push(c.key),
   cgDownloadZip:(name)=>downloaded.push(name),
   meDownloadPngBlob:(blob,name)=>downloaded.push(name)
  };
  const task=new Function(...Object.keys(deps),multipanel.slice(a,b)+';return meExportPanels')(...Object.values(deps));
  await task();
  return{downloaded,released,busy,logs}
 }
 const invalid=await scenario({drift:true});
 assert.equal(invalid.downloaded.length,0,'Never deliver a partial HD batch after late source drift');
 assert.deepEqual(invalid.released,['primary','view2']);
 assert.equal(invalid.busy.at(-1),false);
 assert.match(invalid.logs.at(-1),/Prepared before error: 0/);
 const good=await scenario();
 assert.deepEqual(good.downloaded,['FoamLens_panel_1_primary.png','FoamLens_panel_2_view2.png']);
 const archived=await scenario({archive:true});
 assert.deepEqual(archived.downloaded,['FoamLens_panel_1_primary.zip','FoamLens_panel_2_view2.zip']);
}
testOriginalAtomicHdPanelBatch().then(
 ()=>console.log('Original A-D 4K individual PNG/ZIP batch atomicity, late-drift rejection and raster cleanup PASS')
).catch(e=>{console.error(e);process.exitCode=1});


async function testAsyncOriginalHdSourceGuard(){
 const a=multipanel.indexOf('async function meDownloadCanvas('),b=multipanel.indexOf('let meExportBusy=false;',a);
 assert(a>0&&b>a,'Original download-after-encoding function is required');
 const outputs=[];let drift=false;
 const writer=new Function('meEncodeFigurePng','meDownloadScientificArchive','meDownloadPngBlob',
  multipanel.slice(a,b)+';return meDownloadCanvas')(
   async()=>{drift=true;return{type:'image/png',size:200}},
   async()=>outputs.push('zip'),async()=>outputs.push('png'));
 await assert.rejects(writer({width:100,height:100},'fig.png',null,null,
  ()=>{if(drift)throw Error('original scene changed')}),
  /original scene changed/);
 assert.deepEqual(outputs,[],'No PNG after asynchronous source drift');
 const aa=multipanel.indexOf('async function meDownloadScientificArchive('),
  bb=multipanel.indexOf('function meDownloadPngBlob(',aa);
 assert(aa>0&&bb>aa);
 drift=false;
 const archive=new Function('meBuildScientificArchive','cgDownloadZip',
  multipanel.slice(aa,bb)+';return meDownloadScientificArchive')(
   async()=>{drift=true;return new Uint8Array([1])},()=>outputs.push('zip'));
 await assert.rejects(archive({type:'image/png'},'fig.png',{},
  ()=>{if(drift)throw Error('source changed during ZIP audit')}),
  /source changed during ZIP audit/);
 assert.deepEqual(outputs,[],'No ZIP after asynchronous source drift');
 assert(multipanel.includes('return {...result,verify}'),'Composition validator lost');
 assert(multipanel.includes('printDpi,result.verify)'),'Multi-panel final validator lost');
 assert(multipanel.includes('annotations,verify,receipt:'),'Photo final validator lost');
}
testAsyncOriginalHdSourceGuard().then(
 ()=>console.log('Original PNG/ZIP final asynchronous source-drift guards PASS')
).catch(e=>{console.error(e);process.exitCode=1});


async function testScientificPreviewOriginal(){
 const start=multipanel.indexOf('function mePhotoPreviewInputs('),end=multipanel.indexOf('function mePhotoRefresh(',start);
 assert(start>=0&&end>start,'Original HD photo preview source functions missing');
 const code=multipanel.slice(start,end);
 function make({defer=false,drift=false}={}){
  const nodes={},events=[];
  for(const id of ['mePhotoDialog','mePhotoPreviewButton','mePhotoPreviewStatus','mePhotoPreviewImage',
    'mePhotoEdge','mePhotoBackground','mePhotoPrintDpi','mePhotoScale','mePhotoTime','mePhotoAxes',
    'mePhotoArchive','mePhotoSave']){
   nodes[id]={id,value:'',checked:false,disabled:false,hidden:false,textContent:'',
    removeAttribute(k){if(k==='src')delete this.src}}
  }
  Object.assign(nodes.mePhotoDialog,{open:true});
  Object.assign(nodes.mePhotoPreviewImage,{hidden:true});
  Object.assign(nodes.mePhotoEdge,{value:'3840'});
  Object.assign(nodes.mePhotoBackground,{value:'white'});
  Object.assign(nodes.mePhotoPrintDpi,{value:'300'});
  for(const k of ['mePhotoScale','mePhotoTime','mePhotoAxes'])nodes[k].checked=true;
  let resume;
  const deps={
   document:{getElementById:id=>nodes[id]||null},
   URL:{createObjectURL(){events.push('created');return 'blob:preview'},
     revokeObjectURL(url){events.push('revoked:'+url)}},
   meScientificTransactionBusy:()=>false,
   mePhotoSource:()=>({aspect:1.5,limits:{width:8192,height:8192}}),
   mePhotoDimensions:(v,aspect)=>({width:v,height:Math.round(v/aspect)}),
   mePhotoRefresh:()=>{events.push('refreshed');nodes.mePhotoSave.disabled=false},meOtherScientificBusy:()=>false,meRefreshScientificRibbon:()=>{},
   meCapturePhoto:async(view,edge,bg,flags)=>{
    events.push('capture:'+view+':'+edge+':'+bg);
    assert.equal(edge,960);
    assert.deepStrictEqual(flags,{scale:true,time:true,axes:true});
    if(defer)await new Promise(r=>resume=r);
    return{size:{width:960,height:640},blob:{type:'image/png'},
      verify(){events.push('verified');if(drift)throw Error('physical source changed')}}
   },meUi:x=>x
  };
  const api=new Function(...Object.keys(deps),
    "let mePhotoView='B',mePhotoBusy=false,mePhotoPreviewSeq=0,mePhotoPreviewUrl=null;"+
    code+";return{preview:mePreviewPhoto,invalidate:mePhotoInvalidatePreview,"+
    "status:()=>({busy:mePhotoBusy,url:mePhotoPreviewUrl})}")(...Object.values(deps));
  return{...api,nodes,events,finish:()=>resume?.()}
 }
 const ok=make();await ok.preview();
 assert.equal(ok.nodes.mePhotoPreviewImage.src,'blob:preview');
 assert.equal(ok.nodes.mePhotoPreviewImage.hidden,true);
 ok.nodes.mePhotoPreviewImage.naturalWidth=960;
 ok.nodes.mePhotoPreviewImage.naturalHeight=640;
 ok.nodes.mePhotoPreviewImage.onload();
 assert.equal(ok.nodes.mePhotoPreviewImage.hidden,false);
 assert.match(ok.nodes.mePhotoPreviewStatus.textContent,/960 × 640/);
 assert.match(ok.nodes.mePhotoPreviewStatus.textContent,/3840 × 2560/);
 assert.deepStrictEqual(ok.events.slice(0,3),['capture:B:960:white','verified','created']);
 ok.invalidate();
 assert.equal(ok.nodes.mePhotoPreviewImage.hidden,true);
 assert.equal(ok.status().url,null);
 assert(ok.events.includes('revoked:blob:preview'));
 const late=make({defer:true}),pending=late.preview();
 assert.equal(late.nodes.mePhotoSave.disabled,true);
 late.nodes.mePhotoAxes.checked=false;late.invalidate();late.finish();await pending;
 assert.equal(late.nodes.mePhotoPreviewImage.hidden,true);
 assert(!late.events.includes('created'),'Changed annotations must discard asynchronous preview');
 assert.equal(late.nodes.mePhotoPreviewButton.disabled,false);
 const bad=make({drift:true});await bad.preview();
 assert(!bad.events.includes('created'),'Changed original CFD source must never be displayed');
 assert.match(bad.nodes.mePhotoPreviewStatus.textContent,/physical source changed/);
 const mismatch=make();await mismatch.preview();
 mismatch.nodes.mePhotoPreviewImage.naturalWidth=11;
 mismatch.nodes.mePhotoPreviewImage.naturalHeight=640;
 mismatch.nodes.mePhotoPreviewImage.onload();
 assert.equal(mismatch.nodes.mePhotoPreviewImage.hidden,true);
 assert(mismatch.events.includes('revoked:blob:preview'));
 assert.match(mismatch.nodes.mePhotoPreviewStatus.textContent,/Decoded preview pixels/);
 const imageFail=make();await imageFail.preview();
 imageFail.nodes.mePhotoPreviewImage.onerror();
 assert.equal(imageFail.nodes.mePhotoPreviewImage.hidden,true);
 assert(imageFail.events.includes('revoked:blob:preview'));
 assert.match(imageFail.nodes.mePhotoPreviewStatus.textContent,/could not be displayed/);
 const open=multipanel.indexOf('function meOpenPhoto('),next=multipanel.indexOf('/* FOAMLENS_SCIENTIFIC_FIGURE_ARCHIVE_START */',open);
 assert(multipanel.slice(open,next).includes('mePhotoInvalidatePreview();mePhotoView=view'));
 assert(multipanel.includes("dialog.addEventListener('close',mePhotoInvalidatePreview)"));
 assert(multipanel.includes('mePhotoPreviewButton'));
}
testScientificPreviewOriginal().then(()=>console.log('Original HD PNG preview + stale source/annotations + object URL cleanup PASS'))
 .catch(e=>{console.error(e);process.exitCode=1});


// Run the original HD PHOTO save owner, not a mock reimplementation: a
// user toggling physical annotations/print density or changing A/B/C/D while
// toBlob/ZIP verification is awaiting must NEVER receive a misleading PNG.
async function testAtomicOriginalHDPhotoControls(){
 const start=multipanel.indexOf('function mePhotoPreviewInputs(){'),
  stop=multipanel.indexOf('function mePhotoInvalidatePreview(',start),
  save=multipanel.indexOf('function meRequirePhotoRequest('),
  end=multipanel.indexOf('function meInstallPhoto(',save);
 assert(start>=0&&stop>start&&save>stop&&end>save,'Actual original photo source/selector owner missing');
 const source=multipanel.slice(start,stop)+multipanel.slice(save,end);
 function prepare({archive=false,external=false}={}){
  const events=[],nodes={};
  for(const id of ['mePhotoDialog','mePhotoSave','mePhotoEdge','mePhotoBackground',
   'mePhotoPrintDpi','mePhotoScale','mePhotoTime','mePhotoAxes','mePhotoArchive']){
   nodes[id]={value:'',checked:false,disabled:false,open:true}
  }
  nodes.mePhotoEdge.value='3840';nodes.mePhotoBackground.value='white';
  nodes.mePhotoPrintDpi.value='300';nodes.mePhotoScale.checked=true;
  nodes.mePhotoTime.checked=true;nodes.mePhotoArchive.checked=archive;
  const d={nodes,events,external,view:'A',capture:null,archive:null};
  const fn=new Function('d',
   "const document={getElementById:id=>d.nodes[id]||null};\n"+
   "let mePhotoView=d.view,mePhotoBusy=false,mePhotoPreviewSeq=0;\n"+
   "const meScientificTransactionBusy=()=>mePhotoBusy;\n"+
   "const meOtherScientificBusy=()=>d.external;\n"+
   "const meUi=en=>en;\n"+
   "const mePhotoStatus=(message,error=false)=>d.events.push(['status',message,error]);\n"+
   "const mePhotoRefresh=()=>{d.events.push('preflight');d.nodes.mePhotoSave.disabled=false};\n"+
   "const meRefreshScientificRibbon=()=>d.events.push('ribbon');\n"+
   "const meArchiveEnabled=id=>!!d.nodes[id]?.checked;\n"+
   "const meCapturePhoto=(...args)=>d.capture(...args);\n"+
   "const meFigureReceipt=()=>({schema:'test'});\n"+
   "const meBuildIdentity=()=> 'synthetic scientific source, never real CFD';\n"+
   "const meDownloadPngBlob=()=>d.events.push('downloadPNG');\n"+
   "const meDownloadScientificArchive=(...args)=>d.archive(...args);\n"+
   source+";return {save:meSavePhoto,state:()=>mePhotoBusy,request:mePhotoPreviewInputs,invalidate:()=>mePhotoPreviewSeq++};");
  return{...fn(d),d,events,nodes}
 }
 const specimen=()=>({descriptor:{key:'primary',caseName:'B13',fieldName:'T',time:20},
  size:{width:3840,height:2160},blob:{type:'image/png'},
  receipt:{identity:{caseId:'B13'}},verify(){}});
 {
  const t=prepare();let finish;
  t.d.capture=()=>new Promise(r=>{finish=r});
  t.d.archive=()=>{throw Error('ZIP not selected')};
  const run=t.save();
  assert.equal(t.state(),true,'HD source must own transaction before awaited WebGL encoder');
  t.nodes.mePhotoScale.checked=false;finish(specimen());await run;
  assert.equal(t.events.filter(x=>x==='downloadPNG').length,0,
   'Changed scale toggle must not produce an unlabeled original frame');
  assert(t.events.some(x=>Array.isArray(x)&&x[2]===true&&/options or view changed/.test(x[1])));
  assert.equal(t.state(),false);
  assert.equal(t.events.filter(x=>x==='ribbon').length,2);
 }
 {
  const t=prepare();let finish;
  t.d.capture=()=>new Promise(r=>finish=r);
  t.d.archive=async()=>{};
  const run=t.save();
  // User changed axes then reverted during toBlob. The final UI values
  // match, but the source-owned interaction revision must invalidate output.
  t.nodes.mePhotoAxes.checked=true;t.invalidate();
  t.nodes.mePhotoAxes.checked=false;t.invalidate();
  finish(specimen());await run;
  assert(!t.events.includes('downloadPNG'),'Changed-then-reverted controls invalidate the whole original HD transaction');
 }
 {
  const t=prepare();t.d.capture=async()=>specimen();t.d.archive=async()=>{};
  await t.save();
  assert.equal(t.events.filter(x=>x==='downloadPNG').length,1);
  assert(t.events.some(x=>Array.isArray(x)&&x[2]===false&&/PNG prepared/.test(x[1])));
  assert.equal(t.nodes.mePhotoSave.disabled,false);
 }
 {
  const t=prepare({archive:true});let finish,archiveStarted;
  const started=new Promise(r=>{archiveStarted=r});
  t.d.capture=async()=>specimen();
  t.d.archive=async (blob,name,receipt,verify)=>{
   archiveStarted();await new Promise(r=>{finish=r});
   verify();t.events.push('downloadZIP')
  };
  const run=t.save();await started;
  t.nodes.mePhotoPrintDpi.value='600';
  finish();await run;
  assert(!t.events.includes('downloadZIP'),
   'Changed print density during async ZIP hash/audit must reject scientific archive');
  assert(t.events.some(x=>Array.isArray(x)&&x[2]===true));
 }
 {
  const t=prepare({external:true});let captures=0;
  t.d.capture=async()=>{captures++;return specimen()};
  t.d.archive=async()=>{};
  await t.save();
  assert.equal(captures,0,'Competing video/PNG frames must block GPU photo at source');
  assert(!t.events.includes('downloadPNG'));
  assert.equal(t.state(),false);
 }
 {
  const t=prepare({archive:true});let finish,started;
  const archiveStart=new Promise(r=>started=r);
  t.d.capture=async()=>specimen();
  t.d.archive=async(_,name,receipt,check)=>{
   started();await new Promise(r=>finish=r);check();t.events.push('downloadZIP')
  };
  const run=t.save();await archiveStart;t.nodes.mePhotoDialog.open=false;
  finish();await run;
  assert(!t.events.includes('downloadZIP'),'Closing the original dialog invalidates pending archive delivery');
 }
}
testAtomicOriginalHDPhotoControls().then(()=>
 console.log('HD original scale/time/axes/DPI/view ZIP atomicity + direct source locking PASS'))
 .catch(e=>{console.error(e);process.exitCode=1});

// The same source-owned liveness regression runs in the existing Windows multipanel gate.
require('./scientific-raster-lifecycle.test.cjs');
