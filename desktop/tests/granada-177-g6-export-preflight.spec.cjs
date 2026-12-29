'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..','src','FoamLensDesktop','frontend');
const source=fs.readFileSync(path.join(root,'v24-granada-g6-export-preflight.js'),'utf8');
const ribbon=fs.readFileSync(path.join(root,'v15-ribbon-ui.js'),'utf8');
const multi=fs.readFileSync(path.join(root,'v16-multipanel-export.js'),'utf8');
const video=fs.readFileSync(path.join(root,'v14-animation-export.js'),'utf8');
new vm.Script(source,{filename:'v24-granada-g6-export-preflight.js'});
const ids=['flRaExportPng','flRaExportSvg','flRaExportCsv','flRaExportThesis','flRaExportMulti','flRaExportFrames','flRaVerifyFrames','flRaExportVideo'];
const results=[];
function test(name,fn){fn();results.push(name)}
function make(){
 const all=[],handlers=new Map(),observers=[];
 let activeElement=null;
 function element(id='',tag='div',classes=''){
  const node={id,tagName:tag.toUpperCase(),className:classes,children:[],attributes:{},disabled:false,
   parentElement:null,style:{},width:0,height:0,handlers:new Map(),textContent:''};
  all.push(node);
  const cls=()=>new Set(node.className.split(/\s+/).filter(Boolean));
  node.classList={contains:x=>cls().has(x),add:x=>{let s=cls();s.add(x);node.className=[...s].join(' ')},
    remove:x=>{let s=cls();s.delete(x);node.className=[...s].join(' ')}};
  node.appendChild=child=>{if(child.parentElement){const a=child.parentElement.children;a.splice(a.indexOf(child),1)}
   node.children.push(child);child.parentElement=node;return child};
  node.setAttribute=(k,v)=>node.attributes[k]=String(v);
  node.closest=selector=>selector==='.fvViewport'?node.vp||null:selector==='.flRibbonAction'&&node.classList.contains('flRibbonAction')?node:null;
  node.focus=()=>{activeElement=node};
  node.addEventListener=(type,fn)=>{node.handlers.set(type,fn)};
  node.dispatch=(type,event)=>node.handlers.get(type)?.(event);
  return node
 }
 const html=element('html'),head=element('head'),body=element('body','body','appMode-data flRibbonReady');
 html.appendChild(head);html.appendChild(body);
 const panel=element('flRibbonPanel-export','div','flRibbonPanel active');body.appendChild(panel);
 const native={};
 for(const id of ids){const b=element(id,'button','flRibbonAction');panel.appendChild(b);native[id]=b}
 const format=element('fvVideoFormat','select');format.value='auto';body.appendChild(format);
 body.appendChild(element('fvVideoFrames','button'));
 body.appendChild(element('fvSequenceVerify','button'));
 body.appendChild(element('meZipAuditInput','input'));
 const seriesList=element('seriesList');body.appendChild(seriesList);
 const language=element('language');language.value='en';body.appendChild(language);
 const fv=element('fvCanvas','canvas');fv.width=100;fv.height=90;body.appendChild(fv);
 const viewport=element('fvViewport');fv.vp=viewport;body.appendChild(viewport);
 const document={body,head,documentElement:html,
  getElementById:id=>all.find(x=>x.id===id)||null,
  createElement:tag=>element('',tag),
  addEventListener:(n,fn)=>{const arr=handlers.get(n)||[];arr.push(fn);handlers.set(n,arr)}
 };
 class MutationObserver{constructor(fn){this.callback=fn;observers.push(this)}observe(el,opts){this.el=el;this.opts=opts}disconnect(){}}
 const window={
  FoamLensMultiPanelExport:{getSources:()=>state.fieldSources,isBusy:()=>state.multiBusy,
   openScientificVerifier:()=>true,verifyScientificZips:()=>{}},
  FoamLensAnimationExport:{isExporting:()=>state.busy},
  FoamLensRegionScene:{physicalTime:x=>Number(x)},
  FoamLensScientificFrames:{exportFrames:()=>{},verifySelectedParts:()=>{},isBusy:()=>state.framesBusy}
 };
 const state={series:[],fieldSources:[],times:[],busy:false,saving:false,framesBusy:false,multiBusy:false};
 class HTMLCanvasElement{}
 HTMLCanvasElement.prototype.captureStream=function(){};
 HTMLCanvasElement.prototype.toBlob=function(){};
 const sandbox={window,document,MutationObserver,HTMLCanvasElement,VideoEncoder:class{static isConfigSupported(){return Promise.resolve({supported:true})}},VideoFrame:class{},MediaRecorder:class{static isTypeSupported(){return true}},
  currentDataView:'timeseries',
  visibleCurrentSeries:()=>state.series,
  fvCurrentFieldGroup:()=>({times:state.times}),
  requestAnimationFrame:fn=>{fn();return 1},
  flUi:(en,es)=>language.value==='es'?es:en,
  console};
 vm.createContext(sandbox);
 // Execute the shipped capability owner in the same runtime as the Ribbon.
 vm.runInContext(video.slice(0,video.indexOf('function vaInstallUi(')),sandbox);
 Object.assign(window.FoamLensAnimationExport,{exportVideo:sandbox.vaExport,
  capability:sandbox.vaVideoCapability,isSaving:()=>state.saving});
 vm.runInContext(source,sandbox);
 const api=window.FoamLensGranadaExport;assert(api);
 return{api,body,panel,native,handlers,document,window,html,state,sandbox,all,language,fv,viewport}
}
function changeMode(m,target){
 for(const c of ['appMode-data','appMode-analysis','appMode-field'])m.body.classList.remove(c);
 m.body.classList.add('appMode-'+target);m.api.refresh()
}
function setField(m,{range={valid:true,min:3,max:9},time=0,caseName='QuickCup',fieldName='T'}={}){
 m.state.fieldSources=[{key:'primary',type:'3d',canvasId:'fvCanvas',range,time,caseName,fieldName,dimensions:'[0 0 0 1 0 0 0]'}];
 m.state.times=[0,1,2];m.api.refresh()
}
test('six original Ribbon action objects keep native handlers/identities and remain blocked when empty',()=>{
 const m=make();
 assert.equal(m.api.inspect().plotSeries,0);
 for(const id of ids){
  assert.equal(m.document.getElementById(id),m.native[id]);
  assert.equal(m.native[id].disabled,id!=='flRaVerifyFrames',
   'Original downloaded ZIP audit must remain available without loaded CFD data');
 }
 assert.equal(m.panel.children.filter(n=>n.id==='flG6Dock').length,1);
 assert.equal(m.api.audit().downloadConfirmed,false);
 assert.equal(m.api.audit().scientificValidity,'NOT CERTIFIED');
});
test('real numeric plot samples activate ONLY plot/thesis/multipanel; physical dimensions remain source-owned',()=>{
 const m=make();
 m.state.series=[{id:'s',caseName:'experiment',t:[0,1,2],y:[5,6,8],field:{dimensions:'[0 0 0 1 0 0 0]'}}];
 m.api.refresh();
 const p=m.api.inspect();assert.equal(p.plotSeries,1);
 assert.equal(p.cases,1);assert.equal(p.dimensions[0],'[0 0 0 1 0 0 0]');
 for(const id of ids.slice(0,5))assert.equal(m.native[id].disabled,false,id);
 assert.equal(m.native.flRaExportVideo.disabled,true);
 assert.match(m.document.getElementById('flG6Sources').textContent,/finite plot series: 1/);
 assert.match(m.document.getElementById('flG6Last').textContent,/No exports requested/);
});
test('null, empty, NaN and infinite placeholders never authorize scientific exports',()=>{
 const m=make();
 m.state.series=[{t:[null,1,2],y:[1,'',Infinity]},{t:[0],y:[NaN]}];
 m.api.refresh();
 assert.equal(m.api.inspect().plotSeries,0);
 assert.equal(m.native.flRaExportPng.disabled,true);
 assert.equal(m.native.flRaExportMulti.disabled,true);
 m.state.series=[{t:[0],y:[0]}];m.api.refresh();
 assert.equal(m.api.inspect().plotSeries,1,'actual original zero is valid data');
});
test('scientific Export Ribbon accepts genuine typed OpenFOAM series and rejects false numeric coercions',()=>{
 const m=make();
 m.state.series=[{id:'real',caseName:'OpenFOAM',t:new Float64Array([0,.25,.50]),y:new Float32Array([0,NaN,4])}];
 m.api.refresh();
 assert.equal(m.api.inspect().plotSeries,1,'Typed source points are valid; the Ribbon must not hide the original export');
 assert.equal(m.native.flRaExportPng.disabled,false);
 assert.equal(m.native.flRaExportCsv.disabled,false);
 for(const bad of [
  {t:[false],y:[1]},{t:[null],y:[1]},{t:[0],y:[false]},
  {t:['0x2'],y:[3]},{t:['0b11'],y:[3]},{t:[0],y:['2.0K']},
  {t:[0],y:[Infinity]},{t:[''],y:[1]},{t:[0],y:[{}]}
 ]){
  m.state.series=[bad];m.api.refresh();
  assert.equal(m.api.inspect().plotSeries,0,'A coerced or fabricated reading cannot unlock thesis data export: '+String(bad.t[0]));
  assert.equal(m.native.flRaExportCsv.disabled,true);
 }
 m.state.series=[{derivedKind:'log_evolution',t:[-1,0.5],y:[1,2]}];m.api.refresh();
 assert.equal(m.api.inspect().plotSeries,0,'Invalid foamLog subiteration ordinals are not scientific samples');
 m.state.series=[{derivedKind:'log_evolution',t:[0,1],y:[null,2]}];m.api.refresh();
 assert.equal(m.api.inspect().plotSeries,1,'A real nonnegative integral foamLog iteration unlocks the original export');
});
test('Field 3D requires a *real* case/field, actual time and finite measured range',()=>{
 const m=make();changeMode(m,'field');setField(m);
 assert.equal(m.api.inspect().fieldViews,1);
 assert.equal(m.native.flRaExportMulti.disabled,false);
 assert.equal(m.native.flRaExportVideo.disabled,false);
 assert.equal(m.native.flRaExportPng.disabled,true,'2D exporter not erroneously enabled by 3D data');
 setField(m,{caseName:''});assert.equal(m.api.inspect().fieldViews,0);
 setField(m,{fieldName:''});assert.equal(m.api.inspect().fieldViews,0);
 setField(m,{time:null});assert.equal(m.api.inspect().fieldViews,0);
 setField(m,{range:{valid:false,min:3,max:9}});assert.equal(m.api.inspect().fieldViews,0);
 setField(m,{range:{valid:true,min:NaN,max:10}});assert.equal(m.api.inspect().fieldViews,0);
 setField(m,{range:{valid:true,min:12,max:3}});assert.equal(m.api.inspect().fieldViews,0,'reversed physical range is not exportable');
 m.fv.width=0;setField(m);assert.equal(m.api.inspect().fieldViews,0);
});
test('3D Field export rejects coerced clocks/ranges, but accepts genuine finite measured zero',()=>{
 const m=make();changeMode(m,'field');
 for(const bad of [
  {time:false},{time:'0x10'},{time:'0b11'},{time:''},
  {range:{valid:true,min:false,max:9}},
  {range:{valid:true,min:0,max:'0x10'}},
  {range:{valid:true,min:'',max:9}}
 ]){
  setField(m,bad);
  assert.equal(m.api.inspect().fieldViews,0,'Unmeasured 3D source must be rejected: '+JSON.stringify(bad));
  assert.equal(m.native.flRaExportMulti.disabled,true);
 }
 setField(m,{range:{valid:true,min:'0',max:'1e-4'},time:'0'});
 assert.equal(m.api.inspect().fieldViews,1,'Scientific decimal strings and original t=0 remain valid');
 m.state.times=[0,'0x10',20];m.api.refresh();
 assert.equal(m.api.inspect().readiness.video.reason,'invalid-physical-timeline',
  'Hexadecimal folder names may not be silently treated as physical seconds');
 assert.equal(m.native.flRaExportVideo.disabled,true);
 m.state.times=[0,'1e-3',20];m.api.refresh();
 assert.equal(m.native.flRaExportVideo.disabled,false,'OpenFOAM physical exponents are valid times');
});
test('original HD photo, ZIP audit and multipanel source lock all Ribbon actions without inventing data',()=>{
 const m=make();m.state.series=[{t:[0,20],y:[300,290],caseName:'B13'}];m.api.refresh();
 assert.equal(m.native.flRaExportPng.disabled,false);
 m.state.multiBusy=true;m.api.refresh();
 assert.equal(m.api.inspect().busy,true);
 for(const id of ['flRaExportPng','flRaExportSvg','flRaExportCsv',
  'flRaExportThesis','flRaExportMulti','flRaVerifyFrames']){
  assert.equal(m.native[id].disabled,true,'No simultaneous scientific export: '+id);
 }
 assert.equal(m.api.inspect().readiness.plot.reason,'export-or-audit-in-progress');
 m.state.multiBusy=false;m.api.refresh();
 assert.equal(m.native.flRaExportPng.disabled,false);
 assert.equal(m.native.flRaVerifyFrames.disabled,false);
 changeMode(m,'field');setField(m);
 m.state.multiBusy=true;m.api.refresh();
 for(const id of ['flRaExportFrames','flRaVerifyFrames','flRaExportVideo','flRaExportMulti'])
  assert.equal(m.native[id].disabled,true,id);
 assert.equal(m.api.inspect().readiness.frames.reason,'export-or-audit-in-progress');
 m.state.multiBusy=false;m.api.refresh();
 assert.equal(m.native.flRaExportFrames.disabled,false);
 assert.equal(m.native.flRaVerifyFrames.disabled,false);
 assert.equal(m.native.flRaExportVideo.disabled,false);
});
test('video additionally requires physical timeline, runtime encoder and not already exporting',()=>{
 const m=make();changeMode(m,'field');setField(m);
 m.state.times=[];m.api.refresh();assert.equal(m.native.flRaExportVideo.disabled,true);
 m.state.times=[0];m.api.refresh();assert.equal(m.native.flRaExportVideo.disabled,false,'steady physical time zero is valid');
 m.state.busy=true;m.api.refresh();assert.equal(m.native.flRaExportVideo.disabled,true);
 m.state.busy=false;m.sandbox.VideoEncoder=undefined;delete m.sandbox.HTMLCanvasElement.prototype.toBlob;m.api.refresh();assert.equal(m.native.flRaExportVideo.disabled,true);
 assert.equal(m.native.flRaExportMulti.disabled,false,'still-image export independent of encoder');
});
test('Export Ribbon refuses duplicate physical source samples instead of silently deduplicating',()=>{
 const m=make();changeMode(m,'field');setField(m);
 m.state.times=[0,1,1,2];m.api.refresh();
 const p=m.api.inspect();
 assert.equal(p.fieldViews,1,'3D Field source still exists');
 assert.equal(p.physicalTimeSourceCount,4,'Original physical sample count remains visible as evidence');
 assert.equal(p.physicalTimes,0,'No misleading exportable subset is inferred from corrupted catalog');
 assert.equal(p.physicalTimelineValid,false);
 assert.equal(p.readiness.video.reason,'invalid-physical-timeline');
 assert.equal(m.native.flRaExportVideo.disabled,true,'Video must not start on duplicate sample indices');
 assert.match(m.document.getElementById('flG6Sources').textContent,/INVALID source timestamps/);
 m.language.value='es';m.api.refresh();
 assert.match(m.document.getElementById('flG6Sources').textContent,/Tiempos de origen INVÁLIDOS/);
 m.state.times=[0,1,2];m.api.refresh();
 assert.equal(m.native.flRaExportVideo.disabled,false,'Real restored source catalog must immediately re-enable original action');
});
test('Export Ribbon rejects missing/non-finite source timestamps without modifying CFD data',()=>{
 const m=make();changeMode(m,'field');setField(m);
 for(const malformed of [
  [0,null,2],[0,'',2],[0,NaN,2],[0,Infinity,2],[0,-Infinity,2],
  [0,false,2],[0,undefined,2]
 ]){
  m.state.times=malformed.slice();
  m.api.refresh();
  assert.equal(m.api.inspect().readiness.video.reason,'invalid-physical-timeline',String(malformed));
  assert.equal(m.native.flRaExportVideo.disabled,true);
  assert.equal(m.state.times.length,malformed.length,'Original source catalog must remain untouched');
 }
 m.state.times=Float64Array.from([2,0,1]);m.api.refresh();
 assert.equal(m.api.inspect().physicalTimes,3,'Valid original typed numeric catalogs are supported');
 assert.equal(m.native.flRaExportVideo.disabled,false);
});
test('codec-free Auto and explicit AVI stay reachable through the original Export Ribbon',()=>{
 const m=make();changeMode(m,'field');setField(m);
 const format=m.document.getElementById('fvVideoFormat');
 m.sandbox.HTMLCanvasElement.prototype.toBlob=function(){};
 m.sandbox.VideoEncoder=undefined;
 delete m.sandbox.HTMLCanvasElement.prototype.captureStream;
 for(const choice of ['auto','avi']){
  format.value=choice;m.api.refresh();
  assert.equal(m.native.flRaExportVideo.disabled,false,choice);
  assert.equal(m.api.inspect().videoBackend,'avi');
  assert.match(m.document.getElementById('flG6-flRaExportVideo').textContent,/AVI/);
 }
 for(const choice of ['mp4','webm','flv']){
  format.value=choice;m.api.refresh();
  assert.equal(m.native.flRaExportVideo.disabled,true);
  assert.equal(m.document.getElementById('flG6VideoFormat').hidden,false);
  assert.equal(format.value,choice,'Never change user preference to a different codec silently');
 }
 format.value='auto';m.state.saving=true;m.api.refresh();
 assert.equal(m.native.flRaExportVideo.disabled,true);
 assert.equal(m.api.inspect().readiness.video.reason,'video-save-pending');
 assert.equal(m.native.flRaExportFrames.disabled,false);
 m.state.saving=false;m.api.refresh();
 assert.equal(m.native.flRaExportVideo.disabled,false);
 delete m.window.FoamLensAnimationExport.capability;m.api.refresh();
 assert.equal(m.native.flRaExportVideo.disabled,true,'No duplicated capability list in G6');
});
test('an advertised codec without captureStream uses AVI only for Auto',()=>{
 const m=make();changeMode(m,'field');setField(m);
 const format=m.document.getElementById('fvVideoFormat');
 m.sandbox.HTMLCanvasElement.prototype.toBlob=function(){};
 assert.equal(m.api.inspect().videoBackend,'offline');
 delete m.sandbox.HTMLCanvasElement.prototype.captureStream;
 assert.equal(m.api.inspect().videoBackend,'offline');
 m.sandbox.VideoEncoder=undefined;
 assert.equal(m.api.inspect().videoBackend,'avi');
 format.value='mp4';m.api.refresh();assert.equal(m.native.flRaExportVideo.disabled,true);
 format.value='avi';m.api.refresh();assert.equal(m.native.flRaExportVideo.disabled,false);
 delete m.sandbox.HTMLCanvasElement.prototype.toBlob;m.api.refresh();
 assert.equal(m.native.flRaExportVideo.disabled,true);
});
test('video codec follows original selected MP4/WebM format rather than generic MediaRecorder presence',()=>{
 const m=make();changeMode(m,'field');setField(m);
 const format=m.document.getElementById('fvVideoFormat');
 m.sandbox.MediaRecorder=class{static isTypeSupported(mime){return mime.startsWith('video/webm')}};
 format.value='mp4';m.api.refresh();
 assert.equal(m.native.flRaExportVideo.disabled,false,'explicit format is probed with its actual dimensions at start');
 format.value='webm';m.api.refresh();
 assert.equal(m.native.flRaExportVideo.disabled,false,'supported WebM is allowed');
});
test('guards are reversible when source disappears or Export ribbon tab closes',()=>{
 const m=make();m.state.series=[{t:[0],y:[1]}];m.api.refresh();
 assert.equal(m.native.flRaExportPng.disabled,false);
 m.state.series=[];m.api.refresh();assert.equal(m.native.flRaExportPng.disabled,true);
 m.panel.classList.remove('active');m.api.refresh();
 assert.equal(m.native.flRaExportPng.disabled,false,'do not leave unrelated ribbon navigation locked');
 m.panel.classList.add('active');m.api.refresh();assert.equal(m.native.flRaExportPng.disabled,true);
});
test('native disabled state is not overwritten if another module owned it',()=>{
 const m=make();m.panel.classList.remove('active');m.api.refresh();
 m.native.flRaExportPng.disabled=true; m.panel.classList.add('active');
 m.state.series=[{t:[0],y:[1]}];m.api.refresh();
 assert.equal(m.native.flRaExportPng.disabled,true,'foreign disabled state survives');
 m.panel.classList.remove('active');m.api.refresh();
 assert.equal(m.native.flRaExportPng.disabled,true,'foreign disabled state survives unlock');
});
test('bilingual source status and request audit never claim download success',()=>{
 const m=make();m.state.series=[{t:[0],y:[1]}];m.api.refresh();
 m.language.value='es';for(const fn of m.handlers.get('foamlens-language-change')||[])fn();
 assert.match(m.document.getElementById('flG6Heading').textContent,/Exportación/);
 m.native.flRaExportCsv.dispatch('click',{target:m.native.flRaExportCsv});
 // The original Ribbon listener stops event propagation, so G6 must observe
 // requests directly on the original element, NOT from document bubbling.
 assert.equal(m.api.audit().lastRequested,'flRaExportCsv');
 assert.equal(m.api.audit().downloadConfirmed,false);
 assert.match(m.document.getElementById('flG6Last').textContent,/no verificada/);
});
test('scientific PNG sequence is ready without MediaRecorder, but not with corrupt OpenFOAM clocks',()=>{
 const m=make();changeMode(m,'field');setField(m);
 assert.equal(m.native.flRaExportFrames.disabled,false);
 assert.equal(m.native.flRaVerifyFrames.disabled,false);
 m.sandbox.VideoEncoder=undefined;delete m.sandbox.HTMLCanvasElement.prototype.toBlob;m.api.refresh();
 assert.equal(m.native.flRaExportVideo.disabled,true);
 assert.equal(m.native.flRaExportFrames.disabled,false,
  'PNG/ZIP source path must not inherit video codec requirements');
 m.state.times=[0,1,1,2];m.api.refresh();
 assert.equal(m.native.flRaExportFrames.disabled,true);
 assert.equal(m.api.inspect().readiness.frames.reason,'invalid-physical-timeline');
 assert.equal(m.native.flRaVerifyFrames.disabled,false,
  'A previously downloaded ZIP may be audited regardless of current sample timestamps');
});
test('read-only downloaded scientific ZIP verification needs no current CFD case',()=>{
 const m=make();
 assert.equal(m.api.inspect().readiness.verify.ready,true);
 assert.equal(m.native.flRaVerifyFrames.disabled,false);
 assert.equal(m.native.flRaExportFrames.disabled,true);
 changeMode(m,'field');setField(m,{caseName:''});
 assert.equal(m.native.flRaExportFrames.disabled,true);
 assert.equal(m.native.flRaVerifyFrames.disabled,false);
 m.state.framesBusy=true;m.api.refresh();
 assert.equal(m.native.flRaVerifyFrames.disabled,true);
 assert.equal(m.api.inspect().readiness.verify.reason,'export-or-audit-in-progress');
 assert.equal(m.native.flRaExportFrames.disabled,true);
 m.state.framesBusy=false;m.api.refresh();
 assert.equal(m.native.flRaVerifyFrames.disabled,false);
});
test('missing native PNG engine or busy guard fails closed but does not disable independent video',()=>{
 const m=make();changeMode(m,'field');setField(m);
 delete m.window.FoamLensScientificFrames.isBusy;m.api.refresh();
 assert.equal(m.native.flRaExportFrames.disabled,true);
 assert.equal(m.native.flRaVerifyFrames.disabled,true);
 assert.equal(m.native.flRaExportVideo.disabled,false);
 delete m.window.FoamLensScientificFrames;m.api.refresh();
 assert.equal(m.native.flRaExportFrames.disabled,true);
 assert.equal(m.native.flRaVerifyFrames.disabled,false,
  'Offline photo and panel archives remain verifiable with optional animation module absent');
 assert.equal(m.native.flRaExportVideo.disabled,false);
});
test('unified ZIP verification works with no loaded case, but fails closed without original figure or frame engines',()=>{
 const m=make();
 assert.equal(m.api.inspect().readiness.verify.ready,true);
 delete m.window.FoamLensMultiPanelExport.openScientificVerifier;m.api.refresh();
 assert.equal(m.native.flRaVerifyFrames.disabled,true);
 assert.equal(m.api.inspect().readiness.verify.reason,'scientific-zip-auditor-unavailable');
 m.window.FoamLensMultiPanelExport.openScientificVerifier=()=>true;m.api.refresh();
 assert.equal(m.native.flRaVerifyFrames.disabled,false);
 delete m.window.FoamLensScientificFrames.verifySelectedParts;m.api.refresh();
 assert.equal(m.native.flRaVerifyFrames.disabled,false,
   'Original HD photo and panel audit remains usable when time-sequence engine is unavailable');
});
test('the original Ribbon click invokes a dialog, never directly starts ZIP selection or download',()=>{
 const bindLine=ribbon.split(/\r?\n/).find(x=>x.includes("flRibbonBind('flRaVerifyFrames',"));
 assert(bindLine);
 const calls=[];
 const window={FoamLensMultiPanelExport:{openScientificVerifier:()=>calls.push('open-original-figure-auditor')}};
 const flRibbonBind=(id,fn)=>{assert.equal(id,'flRaVerifyFrames');fn()};
 new Function('flRibbonBind','window',bindLine)(flRibbonBind,window);
 assert.deepEqual(calls,['open-original-figure-auditor']);
});
test('Ribbon opens original PNG and universal ZIP verifier without implicit download',()=>{
 assert(ribbon.includes("flRibbonBind('flRaExportFrames',()=>flRibbonOpenScientificFrames('fvVideoFrames'))"));
 assert(ribbon.includes("flRibbonBind('flRaVerifyFrames',()=>window.FoamLensMultiPanelExport?.openScientificVerifier?.())"));
 assert(ribbon.includes("flRibbonActionHtml('flRaVerifyFrames','verify','Verify scientific ZIP','Verificar ZIP científico')"));
 assert(ribbon.includes('FoamLensAnimationExport?.openDialog?.(targetId)'));
 assert(video.includes('panel.showModal()'));
 assert(video.includes('target.focus?.()'));
 assert(!ribbon.includes("flRibbonClick('fvVideoFrames')"));
 assert(!ribbon.includes("flRibbonClick('fvSequenceVerify')"));
 assert(!ribbon.includes("flRibbonOpenScientificFrames('fvSequenceVerify')"));
});
test('actual native Ribbon helper opens each original tool, focuses it and never starts a download',()=>{
 const begin=ribbon.indexOf('function flRibbonOpenScientificFrames(');
 const end=ribbon.indexOf('function flRibbonToggleCheck(',begin);
 assert(begin>=0&&end>begin,'Missing original live Ribbon navigation owner');
 const calls=[],panel={open:false,dataset:{},showModal(){this.open=true;calls.push('modal')},close(){this.open=false;calls.push('close')}},
  frame={focus(){calls.push('frame-focus')},click(){throw Error('Do not start PNG encode')}},
  videoStart={focus(){calls.push('video-focus')},click(){throw Error('Do not start video encode')}},
  document={getElementById:id=>({fvAnimationPanel:panel,fvVideoFrames:frame,fvVideoStart:videoStart})[id]||null},
  state={exporting:false},pending=new Set();
 const vb=video.indexOf('function vaDialogBusy('),ve=video.indexOf('function vaInstallUi(',vb);
 assert(vb>=0&&ve>vb,'Original exporter must own the modal');
 const api=new Function('document','window','vaInstallUi','vaRefreshTimeSelectors','vaState','vaPendingVideoDownloads',video.slice(vb,ve)+';return {openDialog:vaOpenDialog,closeDialog:vaCloseDialog}')(
  document,{},()=>true,()=>calls.push('refresh'),state,pending);
 const navigate=new Function('flRibbonField','window',ribbon.slice(begin,end)+';return flRibbonOpenScientificFrames;')(
  (callback,tab)=>{calls.push('tab:'+tab);return callback()},{FoamLensAnimationExport:api});
 navigate('fvVideoFrames');assert.equal(panel.open,true);assert.equal(panel.dataset.vaMode,'png');
 assert.deepEqual(calls,['tab:export','refresh','modal','frame-focus']);
 assert.equal(api.closeDialog(),true);calls.length=0;
 navigate('fvVideoStart');assert.equal(panel.open,true);assert.equal(panel.dataset.vaMode,'video');
 assert.deepEqual(calls,['tab:export','refresh','modal','video-focus']);
 state.exporting=true;assert.equal(api.closeDialog(),false);assert.equal(api.openDialog('fvVideoFrames'),false);assert.equal(panel.dataset.vaMode,'video');
 state.exporting=false;pending.add('blob:pending');assert.equal(api.closeDialog(),false);
 pending.clear();assert.equal(api.closeDialog(),true);calls.length=0;
 navigate('nonexistent-action');assert.equal(panel.open,false);
 assert.deepEqual(calls,['tab:export']);
 const direct=ribbon.split('\n').find(line=>line.includes("flRibbonBind('flRaFieldVideo'"));
 assert(direct,'Field video command must be present alongside HD Photo');
 new Function('flRibbonBind','window',direct)((id,fn)=>{assert.equal(id,'flRaFieldVideo');fn()},{FoamLensAnimationExport:api});
 assert.equal(panel.open,true);
 assert.deepEqual(calls,['tab:export','refresh','modal','video-focus']);
});
test('scientific ZIP audit owns its icon rather than inheriting the generic information fallback',()=>{
 const begin=ribbon.indexOf('function flRibbonIcon(name){'),
  end=ribbon.indexOf('function flRibbonCameraDirection(',begin);
 const icon=new Function(ribbon.slice(begin,end)+';return flRibbonIcon;')();
 assert.notEqual(icon('verify'),icon('info'));
 assert.match(icon('verify'),/m9 15 2 2 4-4/);
 assert(ribbon.includes("flRibbonActionHtml('flRaVerifyFrames','verify'"));
});
test('original scientific exporters and CSS visibility contract remain untouched',()=>{
 for(const id of ids)assert(ribbon.includes("flRibbonBind('"+id+"'"));
 assert(multi.includes('getSources:meSources'));
 assert(video.includes('descriptorList:vaDescriptorList'));
 assert(source.includes('disabledByG6'));
 assert(!source.includes('exportPNG()')&&!source.includes('vaExport()'));
 assert(!source.includes('series.push(')&&!source.includes('fvLoadFrame('));
 assert(!source.includes('downloadText(')&&!source.includes('URL.createObjectURL'));
 assert(source.includes('flRibbonPanel-export.active'));
});
console.log('Granada G6: '+results.length+' source-native export regression groups PASS');
for(const name of results)console.log('  ✓ '+name);
