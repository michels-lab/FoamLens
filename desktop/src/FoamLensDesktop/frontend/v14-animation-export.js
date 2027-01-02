/* FoamLens Desktop v1.4.3 — synchronized scientific 3D animation/video export. */

const vaState={controlSnapshot:null,viewportSizes:null,backgrounded:false,statusText:"",statusError:false,progress:null,lockedField:null,saveOutcome:null,exporting:false,cancelRequested:false,ranges:null,lastExportProvenance:null,phase:'idle',timeCatalog:null};
// Object URLs remain valid until the native host confirms disk-save outcome.
const vaPendingVideoDownloads=new Set();
function vaUi(en,es){try{return flUi(en,es)}catch{return en}}
function vaEsc(v){try{return fvEsc(v)}catch{return String(v??'')}}
function vaFmt(v){try{return fvFmt(v)}catch{return Number.isFinite(Number(v))?String(v):'—'}}
function vaSetStatus(text,error=false){
  vaState.statusText=String(text||'');vaState.statusError=!!error;
  const e=document.getElementById('fvVideoStatus');if(e){e.textContent=vaState.statusText;e.classList.toggle('error',!!error)}
  if(typeof vaRefreshVideoJob==='function')vaRefreshVideoJob()
}
function vaFrameProgress(phase,done,total){
 vaState.progress={phase,done,total};vaRefreshVideoProgress()
}
function vaRefreshVideoProgress(){
 const progress=vaState.progress;
 for(const id of ['fvVideoProgress','fvVideoJobProgress']){
  const bar=document.getElementById(id);if(!bar)continue;bar.hidden=!progress;
  if(progress){bar.max=progress.total;bar.value=progress.done;bar.setAttribute('aria-label',progress.phase)}
 }
}
// The actual video session controls Export Ribbon readiness, not stale DOM
// attributes or an inferred encoder phase.
function vaRefreshExportRibbon(){
 // Keep the same scientific values frozen in the actual input controls until
 // rendering/cancellation or the native save receipt has finished.
 if(typeof document!=='undefined'&&typeof vaState!=='undefined'&&typeof vaPendingVideoDownloads!=='undefined'){
  const locked=vaState.exporting||vaPendingVideoDownloads.size>0;
  for(const id of ['fvVideoStart','fvVideoEnd','fvVideoStep','fvVideoFps','fvVideoResolution','fvVideoFormat','fvVideoScale','fvVideoTime','fvVideoAxes','fvSequenceDpi','fvSequenceMode','fvVideoClose']){
   const control=document.getElementById(id);if(control)control.disabled=locked
  }
 }
 if(typeof window!=='undefined')window.FoamLensGranadaExport?.refresh?.();
 if(typeof vaRefreshVideoJob==='function')vaRefreshVideoJob()
}
// The job itself remains source-owned when the dialog is not visible.
function vaRefreshVideoJob(){
 if(typeof document==='undefined')return;
 const job=document.getElementById('fvVideoJob'),hide=document.getElementById('fvVideoBackground');
 if(hide)hide.disabled=!vaState.exporting||vaState.cancelRequested;
 if(!job)return;
 job.hidden=!vaState.backgrounded;
 const status=document.getElementById('fvVideoJobStatus');if(status){status.textContent=vaState.statusText;status.classList.toggle('error',vaState.statusError)}
 const cancel=document.getElementById('fvVideoJobCancel');if(cancel)cancel.disabled=!vaState.exporting||vaState.cancelRequested;
 const dismiss=document.getElementById('fvVideoJobDismiss');if(dismiss)dismiss.disabled=vaState.exporting||vaPendingVideoDownloads.size>0;
}
function vaLockFieldForBackground(){
 const field=document.getElementById('fieldSurface');if(!field||vaState.lockedField)return;
 vaState.lockedField={field,previous:field.inert===true};field.inert=true
}
function vaUnlockFieldForBackground(){
 const lock=vaState.lockedField;if(lock){lock.field.inert=lock.previous;vaState.lockedField=null}
}
function vaHideVideoDialog(){
 const panel=document.getElementById('fvAnimationPanel');
 if(!panel?.open||panel.dataset.vaMode!=='video'||!vaState.exporting)return false;
 vaState.backgrounded=true;vaLockFieldForBackground();panel.close();vaRefreshVideoJob();if(typeof vaRefreshVideoProgress==='function')vaRefreshVideoProgress();return true
}
function vaDismissVideoJob(){
 if(vaState.exporting||vaPendingVideoDownloads.size)return false;
 vaState.backgrounded=false;vaRefreshVideoJob();return true
}
function vaPrimaryGroup(){
  try{return typeof fvCurrentFieldGroup==='function'?fvCurrentFieldGroup():null}catch{return null}
}
// OpenFOAM case folder names may be decimal or scientific notation, but are
// never JavaScript hexadecimal/binary numbers, booleans or null-to-zero.
function vaScientificTime(value){
  if(typeof value==='number')return Number.isFinite(value)?value:NaN;
  if(typeof value!=='string'||!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value.trim()))return NaN;
  const time=Number(value);return Number.isFinite(time)?time:NaN
}
function vaTimes(){
  const g=vaPrimaryGroup();return (g?.times||[]).map(raw=>{
    if(!Number.isFinite(vaScientificTime(raw)))return NaN;
    const resolve=window.FoamLensRegionScene?.physicalTime;
    return vaScientificTime(typeof resolve==='function'?resolve(raw):raw)
  }).sort((a,b)=>a-b)
}
// The entire original physical-time index is part of the scientific source,
// not just the two selected dropdown endpoints. A missing, repeated or
// concurrently changed time invalidates both video and lossless PNG export.
function vaFreezeTimeCatalog(times){
 if(!Array.isArray(times)||!times.length||
    times.some((time,index)=>typeof time!=='number'||!Number.isFinite(time)||
     (index>0&&time<=times[index-1])))
  throw Error(vaUi('OpenFOAM physical-time catalog has missing or duplicate timestamps; export cancelled.',
   'El catálogo de tiempos físicos de OpenFOAM contiene tiempos faltantes o repetidos; exportación cancelada.'));
 return JSON.stringify(times)
}
function vaRequireTimeCatalog(frozen){
 if(typeof frozen!=='string'||vaFreezeTimeCatalog(vaTimes())!==frozen)
  throw Error(vaUi('OpenFOAM physical-time catalog changed during export; no complete file was published.',
   'El catálogo de tiempos físicos de OpenFOAM cambió durante la exportación; no se publicó un archivo completo.'))
}
function vaTimeSourceKey(){
  const group=vaPrimaryGroup();if(!group)return '';
  return JSON.stringify(['fvCase','fvRegion','fvField','fvComponent'].map(id=>document.getElementById(id)?.value??'').concat(String(group.storage??'')))
}
function vaOptionTime(selector){
  const raw=selector?.selectedOptions?.[0]?.dataset?.physicalTime;
  return vaScientificTime(raw)
}
function vaRebindTimeIndex(times,previousKey,key,previousTime,fallback){
  if(!times.length)return -1;
  return previousKey!==key?fallback:Number.isFinite(previousTime)?times.indexOf(previousTime):-1
}
function vaValidateTimeSelectors(times,key,start,end){
  vaFreezeTimeCatalog(times);
  if(!key)throw Error('Scientific video source unavailable.');
  for(const selector of [start,end]){
    if(!selector||selector.dataset?.videoSourceKey!==key||selector.value===''||selector.value==null)throw Error('Video timeline changed; refresh and select the physical time range.');
    const rawIndex=selector.value;
    if(typeof rawIndex!=='string'||!/^(?:0|[1-9]\d*)$/.test(rawIndex))throw Error('Video timeline changed; refresh and select the physical time range.');
    const i=Number(rawIndex),time=vaOptionTime(selector);
    if(!Number.isSafeInteger(i)||i<0||i>=times.length||!Number.isFinite(time)||times[i]!==time)throw Error('Video timeline changed; refresh and select the physical time range.')
  }
}
function vaRefreshTimeSelectors(){
  // A frame-load callback may refresh the UI during export. Never rebuild
  // locked selectors: the transaction independently verifies the live catalog.
  if(vaState.exporting||vaPendingVideoDownloads.size)return;
  const times=vaTimes(),key=vaTimeSourceKey(),start=document.getElementById('fvVideoStart'),end=document.getElementById('fvVideoEnd');if(!start||!end)return;
  try{if(times.length)vaFreezeTimeCatalog(times)}catch(e){
   for(const selector of [start,end]){selector.innerHTML='';selector.dataset.videoSourceKey='';selector.selectedIndex=-1}
   vaSetStatus(String(e?.message||e),true);vaUpdateVideoSummary();return
  }
  const first=vaRebindTimeIndex(times,start.dataset.videoSourceKey,key,vaOptionTime(start),0),last=vaRebindTimeIndex(times,end.dataset.videoSourceKey,key,vaOptionTime(end),times.length-1);
  const opts=times.map((t,i)=>'<option value="'+i+'" data-physical-time="'+String(t)+'">'+String(t)+' s</option>').join('');
  for(const [selector,index] of [[start,first],[end,last]]){selector.innerHTML=opts;selector.dataset.videoSourceKey=key;selector.selectedIndex=index}
  if(times.length&&(first<0||last<0))vaSetStatus(vaUi('A selected physical time is no longer available; select the video range again.','Un tiempo físico seleccionado ya no está disponible; elige de nuevo el intervalo de video.'),true)
  vaUpdateVideoSummary();
}
function vaDescriptorList(){
  const list=[];try{const p=window.FoamLensFieldView?.getVideoDescriptor?.();if(p)list.push(p)}catch{}
  try{list.push(...(window.FoamLensFieldCompare?.getVideoDescriptors?.()||[]))}catch{}
  // Preserve the user's actual dragged viewport order, not A/B/C/D identity order.
  // Descriptors stay tied to their original source and canvas.
  return list.map(d=>({d,canvas:document.getElementById(d.canvasId)}))
    .filter(({canvas})=>{const vp=canvas?.closest('.fvViewport');return !!canvas&&(!vp||!vp.classList.contains('hidden'))})
    .sort((a,b)=>{
      const relation=a.canvas.compareDocumentPosition?.(b.canvas)||0;
      if(relation&1)return 0; // disconnected nodes: preserve registration order
      return relation&4?-1:relation&2?1:0;
    }).map(({d})=>d)
}
// Snapshot scientific identity independently of the time/frame counter.
function vaStableIdentity(identity){
  if(!identity)return null;
  if(identity.primary||identity.comparison)return {primary:vaStableIdentity(identity.primary),comparison:vaStableIdentity(identity.comparison),mode:identity.mode??null};
  return {caseId:identity.caseId??null,region:identity.region??'',association:identity.association??''}
}
function vaStableRegionChoices(choices){
  if(!choices||typeof choices.entries!=='function')return null;
  return [...choices.entries()].map(([region,c])=>({region:String(region),visible:c?.visible!==false,field:c?.field??'',storage:c?.storage??'',component:c?.component??'',opacity:c?.opacity??null,palette:c?.palette??''})).sort((a,b)=>a.region<b.region?-1:a.region>b.region?1:0)
}
function vaRegionChoicesForKey(key){
  if(key==='difference')return null;
  if(key==='primary')return fvRegionScene?.choices;
  const state=key==='view2'?fcState:fcExtraViews.find(v=>'view'+v.id===key);
  return state?fcPhysicalFor(state).choices:null
}
function vaComparisonState(key){return key==='view2'||key==='difference'?fcState:fcExtraViews.find(v=>'view'+v.id===key)}
function vaTimePolicyForKey(key){
  if(key==='primary')return null;
  const state=vaComparisonState(key);if(!state)throw Error('Missing comparison time source: '+key);
  const linked=fcTimesLinked(),mode=fcMode(),fixedTime=linked?null:state.timeTarget;
  if(!linked&&!Number.isFinite(fixedTime))throw Error('Missing independent video time: '+key);
  return {linked,mode,fixedTime}
}
function vaBuildSourcePlan(descriptors,identityForKey,choicesForKey=()=>null,timePolicyForKey=()=>null){
  const keys=new Set();
  return descriptors.map(d=>{
    if(!d?.key||keys.has(d.key))throw Error('Invalid or duplicate video source');
    keys.add(d.key);
    const identity=vaStableIdentity(identityForKey(d.key));
    if(!identity||(!identity.primary&&identity.caseId==null)||identity.primary&&(!identity.comparison||identity.primary.caseId==null||identity.comparison.caseId==null))throw Error('Video source identity unavailable: '+d.key);
    return {key:d.key,canvasId:d.canvasId,caseName:d.caseName,fieldName:d.fieldName,component:d.component,dimensions:d.dimensions,identity,regionChoices:vaStableRegionChoices(choicesForKey(d.key)),timePolicy:timePolicyForKey(d.key)}
  })
}
function vaSameSourcePlan(expected,actual){
  return JSON.stringify(expected)===JSON.stringify(actual)
}
function vaCurrentSourcePlan(descriptors=vaDescriptorList()){
  return vaBuildSourcePlan(descriptors,meFieldIdentityForKey,vaRegionChoicesForKey,vaTimePolicyForKey)
}
function vaCheckSession(expected,descriptors=vaDescriptorList()){
  if(vaState.timeCatalog!==null)vaRequireTimeCatalog(vaState.timeCatalog);
  if(vaState.controlSnapshot!=null&&vaState.controlSnapshot!==vaControlSnapshot())
   throw Error(vaUi('Video range, step, speed, resolution or format changed. No file was published.',
    'Cambió el intervalo, paso, velocidad, resolución o formato de video. No se publicó el archivo.'));
  if(vaState.cancelRequested)throw Error(vaUi('Video export cancelled. No partial file was downloaded.','Exportación de video cancelada. No se descargó un archivo parcial.'));
  if(!vaSameSourcePlan(expected,vaCurrentSourcePlan(descriptors)))throw Error(vaUi('Video source selection or panel order changed. No partial file was downloaded.','Cambió la fuente o el orden de paneles. No se descargó un archivo parcial.'));
}
function vaRequestCancel(){
  if(!vaState.exporting||vaState.cancelRequested)return false;
  vaState.cancelRequested=true;
  vaSetStatus(vaUi('Cancellation requested; finishing the current frame…','Cancelación solicitada; terminando el frame actual…'));
  const cancel=document.getElementById('fvVideoCancel');if(cancel)cancel.disabled=true;if(typeof vaRefreshVideoJob==='function')vaRefreshVideoJob();
  return true
}
function vaAccumulateRanges(target,descriptors){
  for(const d of descriptors||[]){const r=d?.range;if(!r?.valid)continue;if(!Number.isFinite(r.min)||!Number.isFinite(r.max)||r.min>r.max)throw Error('Invalid measured video range: '+String(d.key||d.canvasId||'view'));const key=String(d.key||d.canvasId||'view'),prev=target[key];target[key]=prev?{valid:true,min:Math.min(prev.min,r.min),max:Math.max(prev.max,r.max)}:{valid:true,min:r.min,max:r.max}}
  return target
}
function vaApplyRanges(ranges){
  vaState.ranges=ranges||null;try{window.FoamLensFieldView?.setVideoRangeOverride?.(ranges?.primary||null)}catch{}try{window.FoamLensFieldCompare?.setVideoRanges?.(ranges||null)}catch{}try{window.FoamLensRegionScene?.setVideoRanges?.(ranges?.regions||null)}catch{}
}
// Share the existing HD photo's actual painted-range evidence. Never infer
// a scale from A's palette or from the requested (possibly unapplied) range.
function vaViewLegends(descriptor){
  const key=descriptor.key,view=key==='primary'?'A':key==='view2'?'B':key==='difference'?'Δ':/^view[3-9][0-9]*$/.test(key)?key.slice(4):null;
  if(!view)throw Error('Unknown scientific video viewport: '+key);
  const source=mePhotoSource(view,vaState.viewportSizes);
  if(!meSameDescriptor(descriptor,source.descriptor))throw Error('Video viewport source changed before capture: '+key);
  return mePhotoLegends(key,source.state,source.descriptor);
}
function vaDrawGradient(ctx,x,y,w,h,legend){
  const rgb=v=>'rgb('+v.map(c=>Math.round(c*255)).join(',')+')';
  if(legend.min===legend.max)ctx.fillStyle=rgb(legend.uniformRgb);
  else{const g=ctx.createLinearGradient(x,y,x+w,y);for(const [at,color] of legend.stops)g.addColorStop(at,rgb(color));ctx.fillStyle=g}
  ctx.fillRect(x,y,w,h)
}
function vaLegendEvidence(legend,support=null,identity=null){
  const receipt={region:legend.region,field:legend.field,component:legend.component,unit:legend.unit,sourceTime:legend.time,min:legend.min,max:legend.max,palette:legend.palette};
  if(support?.basis==='difference'||support?.basis==='interpolated'&&legend.region===identity?.region){receipt.sourceTime=null;receipt.renderedTime=legend.time;receipt.timeBasis=support.basis}
  if(support?.basis==='tolerance-match'&&legend.region===identity?.region){receipt.timeBasis=support.basis;receipt.targetTime=support.targetTime;receipt.delta=support.delta}
  return receipt
}
// Video annotations are independent of HD photo/Field controls.
function vaVideoAnnotations(options={scale:true,time:true,axes:false}){
 return {scale:options?.scale===true,time:options?.time===true,axes:options?.axes===true}
}
function vaSelectedAnnotations(){
 const read=(id,fallback)=>{const e=document.getElementById(id);return e?e.checked===true:fallback};
 return vaVideoAnnotations({scale:read('fvVideoScale',true),time:read('fvVideoTime',true),axes:read('fvVideoAxes',false)})
}
function vaRequireAnnotations(expected){
 if(JSON.stringify(vaSelectedAnnotations())!==JSON.stringify(expected))
  throw Error(vaUi('Video annotations changed during recording. No partial file was downloaded.',
   'Las anotaciones cambiaron durante la grabación. No se descargó un archivo parcial.'))
}
// Do not alter the original WebGL frame. Rasterize original camera/mesh axes
// on a disposable 2D clone and verify the frozen source after asynchronous SVG.
async function vaVideoCanvasWithAxes(canvas,descriptor){
 const key=descriptor.key,view=key==='primary'?'A':key==='view2'?'B':key==='difference'?'Δ':
  /^view([3-9]|[1-9][0-9]+)$/.test(key)?String(key).slice(4):null;
 if(!view)throw Error('Unknown physical video axis source: '+String(key));
 const original=mePhotoSource(view,vaState.viewportSizes);
 if(!meSameDescriptor(descriptor,original.descriptor))
  throw Error('Scientific video axes source is no longer current: '+key);
 const source=meSources(vaState.viewportSizes).find(x=>x.key===key);
 if(!source)throw Error('Original video axes source missing: '+key);
 const verify=meFreezeFigureSources([source],vaState.viewportSizes);verify();
 const dimensions={width:canvas.width,height:canvas.height},
  layout=mePhotoLayout(dimensions,0,{scale:false,time:false,axes:true}),
  markup=mePhotoAxesMarkup(key,original.state,dimensions,layout),copy=document.createElement('canvas');
 copy.width=canvas.width;copy.height=canvas.height;
 try{
  const ctx=copy.getContext('2d');if(!ctx)throw Error('Scientific video axes raster unavailable');
  ctx.drawImage(canvas,0,0);await mePhotoDrawAxes(copy,markup);verify();return copy
 }catch(e){copy.width=copy.height=1;throw e}
}
async function vaDrawComposite(out,width,height,descriptors,supports=[],plan=[],annotations={scale:true,time:true,axes:false},guard=()=>{}){
  const flags=vaVideoAnnotations(annotations);
  // One frame is ONE scientific transaction across A/B/C/D/Δ. Recheck the
  // snapshots of ALL views at commit, not merely each SVG independently:
  // camera A may change while we await axes for view B.
  const sourceKeys=new Set(descriptors.map(d=>d.key)),
   sourceFrames=flags.axes?meSources(vaState.viewportSizes).filter(s=>sourceKeys.has(s.key)):[];
  if(flags.axes&&(sourceFrames.length!==descriptors.length||sourceKeys.size!==descriptors.length))
   throw Error('Original scientific video viewport set changed before XYZ capture');
  const verifyAll=flags.axes?meFreezeFigureSources(sourceFrames,vaState.viewportSizes):null;
  if(verifyAll)verifyAll();
  // Publish only complete frames: async physical-axis images must never
  // expose a partially painted canvas to the offline encoder.
  const stage=document.createElement('canvas');stage.width=width;stage.height=height;
  const ctx=stage.getContext('2d');if(!ctx){stage.width=stage.height=1;throw Error('Scientific video frame staging failed')}
  try{ctx.fillStyle='#08111c';ctx.fillRect(0,0,width,height);
  const n=Math.max(1,descriptors.length),cols=n===1?1:2,rows=Math.ceil(n/cols),gap=Math.max(8,Math.round(width*.008)),header=Math.max(42,Math.round(height*.055)),cellW=(width-gap*(cols+1))/cols,cellH=(height-header-gap*(rows+1))/rows;
  ctx.fillStyle='#f5f7fa';ctx.font='600 '+Math.max(16,Math.round(height*.022))+'px system-ui, sans-serif';ctx.textBaseline='middle';const primaryTime=descriptors.find(d=>d.key==='primary')?.time;ctx.fillText('FoamLens · '+(flags.time&&Number.isFinite(primaryTime)?'t = '+vaFmt(primaryTime)+' s':'3D animation'),gap,header*.52);
  const painted=[];
  for(let i=0;i<descriptors.length;i++){
    const d=descriptors[i],canvas=document.getElementById(d.canvasId);if(!canvas||!canvas.width||!canvas.height)throw Error('Video source canvas unavailable: '+d.key);
    const lockedSize=vaState.viewportSizes?.[d.key];
    if(lockedSize){const rendered=d.key==='primary'?window.FoamLensFieldView?.renderAtSize?.(lockedSize.width,lockedSize.height):window.FoamLensFieldCompare?.renderAtSize?.(d.key,lockedSize.width,lockedSize.height);if(rendered!==canvas||canvas.width!==lockedSize.width||canvas.height!==lockedSize.height)throw Error('Original scientific viewport render unavailable: '+d.key)}
    const legends=flags.scale?vaViewLegends(d):[],col=i%cols,row=Math.floor(i/cols),x=gap+col*(cellW+gap),y=header+gap+row*(cellH+gap),pad=Math.max(6,Math.round(cellW*.012));
    const font=Math.max(10,Math.round(height*.011)),titleFont=Math.max(12,Math.round(height*.014)),lineH=Math.ceil(font*1.35),legendH=lineH*2+4,labelH=pad*2+titleFont+5+legends.length*legendH;
    const availH=cellH-labelH;if(availH<Math.max(32,cellH*.25))throw Error(vaUi('Too many visible scales for readable video; increase resolution or hide unused regions.','Demasiadas escalas visibles para un video legible; aumenta la resolución u oculta regiones no utilizadas.'));
    ctx.fillStyle='#0d1825';ctx.fillRect(x,y,cellW,cellH);
    const scale=Math.min(cellW/canvas.width,availH/canvas.height),dw=canvas.width*scale,dh=canvas.height*scale,dx=x+(cellW-dw)/2,dy=y+(availH-dh)/2;const sourceFrame=flags.axes?await vaVideoCanvasWithAxes(canvas,d):canvas;
    try{ctx.drawImage(sourceFrame,dx,dy,dw,dh)}finally{if(sourceFrame!==canvas)sourceFrame.width=sourceFrame.height=1}
    ctx.fillStyle='rgba(4,10,17,.88)';ctx.fillRect(x,y+availH,cellW,labelH);ctx.fillStyle='#f5f7fa';ctx.font='600 '+titleFont+'px system-ui, sans-serif';ctx.textBaseline='top';ctx.textAlign='left';
    const support=supports[i],qualifier=flags.time&&support?vaTimeSupportLabel(support):'';
    const title=(d.caseName||vaUi('View','Vista'))+' · '+(d.fieldName||'—')+(d.component&&d.component!=='value'?' · '+d.component:'')+(flags.time&&Number.isFinite(d.time)?' · t='+String(d.time)+' s':'')+(qualifier?' · '+qualifier:'');
    mePhotoLegendText(ctx,title,x+pad,y+availH+pad,cellW-2*pad);
    ctx.font='500 '+font+'px system-ui, sans-serif';
    legends.forEach((legend,k)=>{
      const lineY=y+availH+pad+titleFont+5+k*legendH,gw=Math.min(130,cellW*.25),gh=Math.max(6,Math.round(font*.65));
      const label=[legend.region,legend.field,legend.component&&legend.component!=='value'?legend.component:'',legend.unit?'['+legend.unit+']':'',flags.time&&legend.time!==d.time?'t='+String(legend.time)+' s':''].filter(Boolean).join(' · ');
      ctx.fillStyle='#cbd5df';mePhotoLegendText(ctx,label,x+pad,lineY,cellW-2*pad);
      vaDrawGradient(ctx,x+pad,lineY+lineH+2,gw,gh,legend);ctx.fillStyle='#cbd5df';
      mePhotoLegendText(ctx,legend.min===legend.max?'= '+String(legend.min):String(legend.min)+' → '+String(legend.max),x+pad+gw+8,lineY+lineH,cellW-2*pad-gw-8)
    });
    painted.push({key:d.key,legends:legends.map(legend=>vaLegendEvidence(legend,support,plan[i]?.identity)),physicalAxes:flags.axes})
  }
  if(verifyAll)verifyAll();
  guard();
  if(out.width!==width)out.width=width;
  if(out.height!==height)out.height=height;
  const destination=out.getContext('2d');
  if(!destination)throw Error('Scientific video recording canvas unavailable');
  destination.drawImage(stage,0,0);
  return painted
  }finally{stage.width=stage.height=1}
}
function vaTimeSupportLabel(support){
  if(support.basis==='interpolated')return vaUi('Interpolated','Interpolado')+' ['+support.sourceTimes.join(' → ')+'] s';
  if(support.basis==='nearest')return vaUi('Nearest','Más cercano')+' (Δt='+String(support.delta)+' s)';
  if(support.basis==='tolerance-match')return vaUi('Tolerance match','Coincidencia por tolerancia')+' (Δt='+String(support.delta)+' s)';
  if(support.basis==='difference'){const qualifier=vaTimeSupportLabel(support.operands.comparison);return vaUi('Derived difference','Diferencia derivada')+(qualifier?' · B: '+qualifier:'')}
  return support.independent?vaUi('Independent time','Tiempo independiente'):''
}
function vaFrameTimeSupport(key,renderedTime,primaryTime,policy=null,sync=null){
  if(!Number.isFinite(renderedTime)||!Number.isFinite(primaryTime))throw Error('Missing rendered scientific video time: '+key);
  if(key==='primary'){
    if(renderedTime!==primaryTime)throw Error('Primary video timestamp mismatch');
    return {basis:'native',sourceTime:renderedTime,renderedTime,sourceTimes:[renderedTime],targetTime:primaryTime,delta:0,independent:false}
  }
  if(!policy||!['nearest','exact','interpolate'].includes(policy.mode)||!sync?.ok||!Number.isFinite(sync.time))throw Error('Missing comparison time provenance: '+key);
  const target=policy.linked?primaryTime:policy.fixedTime;
  if(!Number.isFinite(target))throw Error('Missing comparison target time: '+key);
  const comparison=()=>{
    const time=sync.time,base={renderedTime:time,targetTime:target,delta:time-target,independent:!policy.linked};
    if(!Number.isFinite(base.delta))throw Error('Invalid comparison time delta: '+key);
    if(sync.interpolated){
      const lower=sync.lowerTime,upper=sync.upperTime,weight=sync.weight;
      if(policy.mode!=='interpolate'||time!==target||!Number.isFinite(lower)||!Number.isFinite(upper)||!(lower<time&&time<upper)||!Number.isFinite(weight)||weight<=0||weight>=1)throw Error('Invalid interpolated video time support: '+key);
      const expected=(time-lower)/(upper-lower);
      if(!Number.isFinite(upper-lower)||!Number.isFinite(expected)||Math.abs(weight-expected)>8*Number.EPSILON||sync.exact===true)throw Error('Inconsistent interpolation weight: '+key);
      return {...base,basis:'interpolated',sourceTime:null,sourceTimes:[lower,upper],weight}
    }
    const same=time===target,close=Math.abs(base.delta)<=Math.max(1e-10,Math.max(Math.abs(time),Math.abs(target),1)*1e-9);
    if(!same&&policy.mode!=='nearest'&&(!close||sync.exact!==true))throw Error('Comparison time violates selected policy: '+key);
    return {...base,basis:same?'native':policy.mode==='nearest'?'nearest':'tolerance-match',sourceTime:time,sourceTimes:[time]}
  };
  const comp=comparison();
  if(key==='difference'){
    if(renderedTime!==primaryTime)throw Error('Difference video timestamp mismatch');
    return {basis:'difference',sourceTime:null,renderedTime,targetTime:primaryTime,delta:null,independent:!policy.linked,operands:{primary:vaFrameTimeSupport('primary',primaryTime,primaryTime),comparison:comp}}
  }
  if(renderedTime!==sync.time)throw Error('Comparison video timestamp mismatch: '+key);
  return comp
}
function vaTimeSupports(descriptors,primaryTime,plan){
  return descriptors.map((d,i)=>vaFrameTimeSupport(d.key,d.time,primaryTime,plan[i].timePolicy,d.key==='primary'?null:vaComparisonState(d.key)?.sync))
}
function vaVideoBackend(format){
 if(!['auto','mp4','webm','avi'].includes(format))throw Error('Unknown video format.');
 if(format==='avi')return {kind:'avi',mime:'video/x-msvideo'};
 if(vaOfflineEncoderAvailable())return {kind:'offline',mime:format==='webm'?'video/webm':'video/mp4'};
 if(format==='auto')return {kind:'avi',mime:'video/x-msvideo'};
 throw Error(vaUi('Selected fixed-clock codec unavailable; choose Auto or AVI (MJPEG).','Códec de tiempo fijo no disponible; usa Auto o AVI (MJPEG).'))
}
function vaVideoCapability(format){
 try{
  const backend=vaVideoBackend(format),canvas=typeof HTMLCanvasElement!=='undefined'?HTMLCanvasElement.prototype:null;
  if((format==='auto'||backend.kind==='avi')&&typeof canvas?.toBlob!=='function')throw Error('Canvas JPEG encoder unavailable.');
  return {available:true,backend,fallbackReason:format==='auto'&&backend.kind==='avi'?'codec-unavailable':null}
 }catch(error){return {available:false,backend:null,message:String(error?.message||error)}}
}
async function vaJpegVideoFrame(canvas,guard=()=>{}){
 guard();
 if(!canvas||typeof canvas.toBlob!=='function'||canvas.width<1||canvas.height<1)throw Error('JPEG video encoder unavailable.');
 const jpeg=await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('JPEG encoder timed out; no video published.')),30000);
  try{canvas.toBlob(blob=>{clearTimeout(timer);blob?resolve(blob):reject(Error('JPEG encoder returned no frame.'))},'image/jpeg',.9)}
  catch(error){clearTimeout(timer);reject(error)}
 });
 guard();
 if(jpeg.type!=='image/jpeg'||!Number.isSafeInteger(jpeg.size)||jpeg.size<4)throw Error('JPEG encoder produced an invalid frame.');
 const [head,tail]=await Promise.all([jpeg.slice(0,2).arrayBuffer(),jpeg.slice(-2).arrayBuffer()]);
 guard();
 const a=new Uint8Array(head),b=new Uint8Array(tail);
 if(a[0]!==255||a[1]!==216||b[0]!==255||b[1]!==217)throw Error('JPEG frame incomplete; no video published.');
 return jpeg
}
function vaAviFourcc(text){return Uint8Array.from([0,1,2,3],i=>text.charCodeAt(i))}
function vaAviUint32(value){
 if(!Number.isSafeInteger(value)||value<0||value>0xffffffff)throw Error('AVI RIFF 4 GiB limit; choose a shorter interval or MP4/WebM.');
 const bytes=new Uint8Array(4);new DataView(bytes.buffer).setUint32(0,value,true);return bytes
}
function vaAviChunk(name,payload){return new Blob([vaAviFourcc(name),vaAviUint32(payload.size),payload,...(payload.size%2?[new Uint8Array(1)]:[])])}
function vaAviList(name,parts){return vaAviChunk('LIST',new Blob([vaAviFourcc(name),...parts]))}
function vaAviWriteFourcc(view,at,name){for(let i=0;i<4;i++)view.setUint8(at+i,name.charCodeAt(i))}
// RIFF length excludes its first eight bytes. Include hdrl, movi and idx1
// headers, the index entry for each frame and the padding of odd JPEGs.
function vaAviNextLength(length,bytes){
 if(!Number.isSafeInteger(length)||length<224||!Number.isSafeInteger(bytes)||bytes<4)
  throw Error('AVI frame size invalid.');
 const next=length+24+bytes+bytes%2;
 return next<=0xffffffff?next:null
}
function vaAviLimitError(){
 return Error(vaUi('AVI RIFF 4 GiB limit reached. Shorten the interval, increase the frame step or choose MP4/WebM.',
  'Se alcanzó el límite de 4 GiB de AVI. Reduce el intervalo, aumenta el paso o elige MP4/WebM.'))
}
function vaAviMjpegBlob(frames,width,height,fps){
 if(!Array.isArray(frames)||!frames.length||!Number.isSafeInteger(width)||width<2||width>32767||
  !Number.isSafeInteger(height)||height<2||height>32767||!Number.isSafeInteger(fps)||fps<1||fps>60)
  throw Error('Invalid AVI source dimensions, FPS or frames.');
 let max=0,riffLength=224;
 for(const frame of frames){
  if(!(frame instanceof Blob)||frame.type!=='image/jpeg'||!Number.isSafeInteger(frame.size)||frame.size<4)
   throw Error('AVI requires completed JPEG source frames.');
  max=Math.max(max,frame.size);riffLength=vaAviNextLength(riffLength,frame.size);
  if(riffLength===null)throw vaAviLimitError();
 }
 const avih=new DataView(new ArrayBuffer(56));
 avih.setUint32(0,Math.round(1000000/fps),true);
 avih.setUint32(4,Math.min(0xffffffff,Math.ceil(max*fps)),true);
 avih.setUint32(12,0x10,true);avih.setUint32(16,frames.length,true);
 avih.setUint32(24,1,true);avih.setUint32(28,max,true);
 avih.setUint32(32,width,true);avih.setUint32(36,height,true);
 const strh=new DataView(new ArrayBuffer(56));
 vaAviWriteFourcc(strh,0,'vids');vaAviWriteFourcc(strh,4,'MJPG');
 strh.setUint32(20,1,true);strh.setUint32(24,fps,true);
 strh.setUint32(32,frames.length,true);strh.setUint32(36,max,true);strh.setUint32(40,0xffffffff,true);
 strh.setInt16(52,width,true);strh.setInt16(54,height,true);
 const strf=new DataView(new ArrayBuffer(40));
 strf.setUint32(0,40,true);strf.setInt32(4,width,true);strf.setInt32(8,height,true);
 strf.setUint16(12,1,true);strf.setUint16(14,24,true);vaAviWriteFourcc(strf,16,'MJPG');
 strf.setUint32(20,width*height*3,true);
 const hdrl=vaAviList('hdrl',[vaAviChunk('avih',new Blob([avih.buffer])),
  vaAviList('strl',[vaAviChunk('strh',new Blob([strh.buffer])),vaAviChunk('strf',new Blob([strf.buffer]))])]);
 const entries=[],chunks=[];let offset=4;
 for(const frame of frames){
  const part=vaAviChunk('00dc',frame);chunks.push(part);
  entries.push(vaAviFourcc('00dc'),vaAviUint32(0x10),vaAviUint32(offset),vaAviUint32(frame.size));
  offset+=part.size
 }
 const movi=vaAviList('movi',chunks),idx1=vaAviChunk('idx1',new Blob(entries));
 const size=4+hdrl.size+movi.size+idx1.size;
 if(size!==riffLength)throw Error('AVI byte accounting mismatch.');
 return new Blob([vaAviFourcc('RIFF'),vaAviUint32(size),vaAviFourcc('AVI '),hdrl,movi,idx1],{type:'video/x-msvideo'})
}
// Parse the exact single-stream MJPEG layout written above. A RIFF signature
// alone says nothing about the number, order or identity of the video samples.
function vaCheckJpegDimensions(bytes,width,height){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const invalid=()=>{throw Error('AVI JPEG header, dimensions or end marker invalid.')};
 if(bytes.length<8||view.getUint16(0)!==0xffd8||view.getUint16(bytes.length-2)!==0xffd9)invalid();
 let pos=2,found=false;
 while(pos<bytes.length-2){
  if(bytes[pos++]!==0xff)invalid();
  while(bytes[pos]===0xff)pos++;
  const marker=bytes[pos++];
  if(pos+2>bytes.length-2)invalid();
  const n=view.getUint16(pos);
  if(n<2||pos+n>bytes.length-2)invalid();
  if(marker===0xc0||marker===0xc1||marker===0xc2){
   if(found||n<8||view.getUint16(pos+3)!==height||view.getUint16(pos+5)!==width)invalid();
   found=true
  }
  if(marker===0xda){
   if(!found||n<6||pos+n>=bytes.length-2)invalid();
   return
  }
  pos+=n
 }
 invalid()
}
async function vaVerifyAviContainer(blob,count,frames=null,guard=()=>{},expected=null){
 const requireAvi=(condition,label)=>{if(!condition)throw Error('AVI '+label+' mismatch; no video published.')};
 requireAvi(blob?.size>=256&&blob.size<=0xffffffff+8&&Number.isSafeInteger(count)&&count>=1,'video evidence');
 const read=async(start,length)=>{
  const bytes=new Uint8Array(await blob.slice(start,start+length).arrayBuffer());
  requireAvi(bytes.length===length,'truncated data');
  return new DataView(bytes.buffer)
 };
 const h=await read(0,224),u=at=>h.getUint32(at,true);
 const tag=(view,at,name)=>String.fromCharCode(...new Uint8Array(view.buffer,at,4))===name;
 for(const [at,name] of [[0,'RIFF'],[8,'AVI '],[12,'LIST'],[20,'hdrl'],[24,'avih'],[88,'LIST'],
   [96,'strl'],[100,'strh'],[108,'vids'],[112,'MJPG'],[164,'strf'],[188,'MJPG'],[212,'LIST'],[220,'movi']])
  requireAvi(tag(h,at,name),'header '+name);
 const width=u(64),height=u(68),fps=u(132),measured=u(48),indexStart=220+u(216);
 requireAvi(u(4)===blob.size-8&&u(16)===192&&u(28)===56&&u(44)===16&&u(56)===1&&
  u(92)===116&&u(104)===56&&u(116)===0&&u(136)===0&&u(168)===40&&u(172)===40,'stream header');
 requireAvi(measured===count&&u(140)===measured&&(!frames||frames.length===measured)&&
  indexStart>=224&&indexStart+8+16*measured===blob.size,'frame count or index length');
 requireAvi(width>=2&&height>=2&&u(176)===width&&u(180)===height&&h.getInt16(160,true)===width&&
  h.getInt16(162,true)===height&&h.getUint16(184,true)===1&&h.getUint16(186,true)===24&&
  u(192)===width*height*3&&(!expected||(expected.width===width&&expected.height===height)),'dimensions');
 requireAvi(u(128)===1&&fps>=1&&fps<=60&&u(32)===Math.round(1000000/fps)&&(!expected||fps===expected.fps),'FPS');
 const index=await read(indexStart,8);
 requireAvi(tag(index,0,'idx1')&&index.getUint32(4,true)===measured*16,'idx1');
 // Never materialize the whole movie. Bound the index window and compare one
 // compressed frame at a time, including RIFF odd-byte alignment.
 let cursor=224,max=0;
 for(let start=0;start<measured;start+=256){
  const items=Math.min(256,measured-start),entries=await read(indexStart+8+start*16,items*16);
  for(let j=0;j<items;j++){
   const at=j*16,i=start+j,size=entries.getUint32(at+12,true),pad=size%2;
   requireAvi(tag(entries,at,'00dc')&&entries.getUint32(at+4,true)===16&&
    entries.getUint32(at+8,true)===cursor-220&&size>=4&&cursor+8+size+pad<=indexStart,'indexed frame '+i);
   if(frames)requireAvi(frames[i]?.size===size,'source size '+i);
   const [chunk,source]=await Promise.all([read(cursor,8+size+pad),frames?.[i].arrayBuffer()]);
   requireAvi(tag(chunk,0,'00dc')&&chunk.getUint32(4,true)===size&&(!pad||chunk.getUint8(8+size)===0),'chunk '+i);
   const bytes=new Uint8Array(chunk.buffer,8,size);
   vaCheckJpegDimensions(bytes,width,height);
   if(source){
    const original=new Uint8Array(source);
    for(let k=0;k<size;k++)if(original[k]!==bytes[k])throw Error('AVI JPEG source mismatch at frame '+i)
   }
   cursor+=chunk.byteLength;max=Math.max(max,size);
   if((i+1)%16===0){await new Promise(resolve=>setTimeout(resolve,0));guard()}
  }
 }
 requireAvi(cursor===indexStart&&u(60)===max&&u(144)===max&&u(36)===Math.min(0xffffffff,max*fps),'media boundary');
 return {bytes:blob.size,header:'RIFF/AVI',encodedFrameCount:measured,encodedFrameCountBasis:'avi-indexed-mjpeg-frames',
  sourceSampleMappingVerified:!!frames,indexVerified:true,encodedWidth:width,encodedHeight:height,encodedFps:fps}
}

// Canonical source-exact AVI finish for both missing and failed browser codecs.
async function vaFinalizeAviVideo(frames,width,height,fps,sourceCount,guard=()=>{}){
 guard();
 if(frames.length!==sourceCount)throw Error('Scientific AVI frame count changed; no video published.');
 const blob=vaAviMjpegBlob(frames,width,height,fps);
 const media=await vaVerifyAviContainer(blob,sourceCount,frames,guard,{width,height,fps});guard();
 return {blob,type:'video/x-msvideo',ext:'avi',media,
  decoded:{firstFrameDecoded:false,decodedWidth:null,decodedHeight:null,decoderValidation:'ffprobe-or-player-required'},
  encoded:{encodedFrameCount:media.encodedFrameCount,encodedFrameCountBasis:media.encodedFrameCountBasis,sourceSampleMappingVerified:media.sourceSampleMappingVerified}}
}
async function vaVerifyMediaContainer(blob,extension){
  if(!blob||!Number.isSafeInteger(blob.size)||blob.size<12)throw Error('Video encoder produced incomplete media.');
  const bytes=new Uint8Array(await blob.slice(0,12).arrayBuffer());
  if(bytes.length!==12)throw Error('Incomplete video header.');
  const webm=bytes[0]===0x1a&&bytes[1]===0x45&&bytes[2]===0xdf&&bytes[3]===0xa3;
  const mp4=bytes[4]===0x66&&bytes[5]===0x74&&bytes[6]===0x79&&bytes[7]===0x70;
  if((extension==='webm'&&!webm)||(extension==='mp4'&&!mp4)||!['webm','mp4'].includes(extension))throw Error('Encoded video header does not match the selected container.');
  return {bytes:blob.size,header:extension==='webm'?'EBML':'ftyp'}
}
// Count container-declared video samples without reading/copying encoded mdat.
// Supports normal and fragmented MP4 sample tables.
// This is sample-table evidence, NOT a decoded frame count or source mapping.
async function vaMp4VideoSampleEvidence(blob,guard=()=>{},fixed=null){
  if(!Number.isSafeInteger(blob?.size)||blob.size<12)throw Error('Incomplete MP4 sample evidence.');
  let inspected=0,trackId=null,initial=null,fragmentSamples=0,fragments=0,mediaData=false,moovSeen=false,mediaSpan=null,fixedSpan=null;
  const check=()=>{guard();if(++inspected>200000)throw Error('MP4 metadata inspection exceeds this operational box budget; export a shorter interval.')};
  const read=async(at,n,end=blob.size)=>{
    if(!Number.isSafeInteger(at)||at<0||at+n>end)throw Error('Truncated MP4 metadata.');
    const bytes=await blob.slice(at,at+n).arrayBuffer();
    if(bytes.byteLength!==n)throw Error('Truncated MP4 metadata.');
    return new DataView(bytes)
  };
  const type=(v,at)=>String.fromCharCode(v.getUint8(at),v.getUint8(at+1),v.getUint8(at+2),v.getUint8(at+3));
  async function* boxes(start,end){
    for(let at=start;at<end;){
      check();const h=await read(at,8,end);let size=h.getUint32(0),header=8;
      const name=type(h,4);
      if(size===1){const x=await read(at+8,8,end);size=Number(x.getBigUint64(0));header=16}
      else if(size===0)size=end-at;
      if(!Number.isSafeInteger(size)||size<header||size>end-at)throw Error('Invalid MP4 box size: '+name);
      yield {name,start:at+header,end:at+size};
      at+=size
    }
  }
  async function child(parent,name,required=true){
    let found=null;
    for await(const box of boxes(parent.start,parent.end))if(box.name===name){
      if(found)throw Error('Ambiguous MP4 '+name+' box.');
      found=box
    }
    if(!found&&required)throw Error('Missing MP4 '+name+' box.');
    return found
  }
  function add(a,b){const value=a+b;if(!Number.isSafeInteger(value)||value<0)throw Error('Invalid MP4 sample count.');return value}
  for await(const box of boxes(0,blob.size)){
    if(box.name==='mdat'&&box.end>box.start){if(fixed&&mediaSpan)throw Error('Unexpected multiple MP4 media payloads');mediaData=true;mediaSpan=box}
    if(box.name==='moov'){
      if(moovSeen)throw Error('Ambiguous MP4 movie metadata.');
      moovSeen=true;const trackIds=new Set();
      for await(const trak of boxes(box.start,box.end)){
        if(trak.name!=='trak')continue;
        const tkhd=await child(trak,'tkhd'),version=(await read(tkhd.start,1,tkhd.end)).getUint8(0);
        if(version!==0&&version!==1)throw Error('Unsupported MP4 track header version.');
        const id=(await read(tkhd.start+(version===1?20:12),4,tkhd.end)).getUint32(0);
        if(!id||trackIds.has(id))throw Error('Invalid or duplicate MP4 track ID.');
        trackIds.add(id);
        const mdia=await child(trak,'mdia'),hdlr=await child(mdia,'hdlr');
        if(type(await read(hdlr.start+8,4,hdlr.end),0)!=='vide')continue;
        if(trackId!==null)throw Error('Ambiguous MP4 video tracks.');
        trackId=id;
        const stbl=await child(await child(mdia,'minf'),'stbl'),stsz=await child(stbl,'stsz',false);
        if(!stsz)throw Error('Unsupported MP4 video sample table (stsz required).');
        const v=await read(stsz.start,12,stsz.end),sampleSize=v.getUint32(4),count=v.getUint32(8);
        if(v.getUint8(0)!==0||stsz.end-stsz.start!==12+(sampleSize===0?4*count:0))throw Error('Invalid MP4 video sample table.');
        initial=count;
        if(fixed){
          // The FoamLens muxer emits one contiguous chunk, exact 1/fps sample
          // durations and no composition offsets. Verify serialized bytes.
          const mdhd=await child(mdia,'mdhd'),clock=await read(mdhd.start,24,mdhd.end);
          const stts=await child(stbl,'stts'),timing=await read(stts.start,16,stts.end);
          const stsc=await child(stbl,'stsc'),mapping=await read(stsc.start,20,stsc.end);
          const stco=await child(stbl,'stco'),offset=await read(stco.start,12,stco.end);
          if(clock.getUint8(0)!==0||clock.getUint32(12)!==fixed.fps||clock.getUint32(16)!==count||
             stts.end-stts.start!==16||timing.getUint32(0)!==0||timing.getUint32(4)!==1||timing.getUint32(8)!==count||timing.getUint32(12)!==1||
             stsc.end-stsc.start!==20||mapping.getUint32(0)!==0||mapping.getUint32(4)!==1||mapping.getUint32(8)!==1||mapping.getUint32(12)!==count||mapping.getUint32(16)!==1||
             stco.end-stco.start!==12||offset.getUint32(0)!==0||offset.getUint32(4)!==1||
             await child(stbl,'ctts',false))throw Error('MP4 fixed playback clock or sample mapping mismatch');
          let payload=sampleSize*count;
          if(!sampleSize)for(let k=0;k<count;){
            guard();const length=Math.min(16384,count-k),sizes=await read(stsz.start+12+k*4,length*4,stsz.end);
            for(let i=0;i<length;i++){const n=sizes.getUint32(i*4);if(!n)throw Error('MP4 contains an empty sample');payload=add(payload,n)}
            k+=length
          }
          if(!Number.isSafeInteger(payload)||payload<1)throw Error('Invalid MP4 media payload length');
          fixedSpan={start:offset.getUint32(8),length:payload}
        }
      }
      if(trackId===null)throw Error('MP4 contains no video track.')
    }
    if(box.name==='moof'){
      if(fixed)throw Error('Unexpected fragment in fixed-clock MP4');
      if(!moovSeen||trackId===null)throw Error('MP4 fragment has no preceding video track metadata.');
      for await(const traf of boxes(box.start,box.end)){
        if(traf.name!=='traf')continue;
        const tfhd=await child(traf,'tfhd'),v=await read(tfhd.start,8,tfhd.end);
        if(v.getUint8(0)!==0)throw Error('Unsupported MP4 fragment track header.');
        if(v.getUint32(4)!==trackId)continue;
        let runs=0;
        for await(const trun of boxes(traf.start,traf.end)){
          if(trun.name!=='trun')continue;
          const h=await read(trun.start,8,trun.end),version=h.getUint8(0),flags=h.getUint32(0)&0xffffff,count=h.getUint32(4);
          if(version>1||(flags&~0x000f05)!==0)throw Error('Unsupported MP4 video run flags.');
          const prefix=8+((flags&1)?4:0)+((flags&4)?4:0);
          const stride=[0x100,0x200,0x400,0x800].reduce((n,flag)=>n+((flags&flag)?4:0),0);
          if(trun.end-trun.start!==prefix+stride*count)throw Error('Truncated or inconsistent MP4 video run.');
          fragmentSamples=add(fragmentSamples,count);runs++
        }
        if(!runs)throw Error('MP4 video fragment has no sample run.');
        fragments++
      }
    }
  }
  guard();
  if(!moovSeen||trackId===null||initial===null||!mediaData)throw Error('Missing MP4 video sample or media evidence.');
  if(fixed&&(!fixedSpan||!mediaSpan||fixedSpan.start!==mediaSpan.start||fixedSpan.length!==mediaSpan.end-mediaSpan.start))throw Error('MP4 media payload does not match serialized sample table');
  const count=add(initial,fragmentSamples);
  if(!count)throw Error('MP4 video contains no declared samples.');
  return {encodedFrameCount:count,encodedFrameCountBasis:'mp4-video-sample-table',videoTrackId:trackId,initialSampleCount:initial,fragmentSampleCount:fragmentSamples,videoFragments:fragments,sourceSampleMappingVerified:false,...(fixed?{containerSampleCount:count,containerClockVerified:true,containerSampleCountBasis:'mp4-serialized-clock-and-payload'}:{})}
}
async function vaVerifyMp4Exact(blob,count,guard=()=>{},fps=null){
 if(!Number.isSafeInteger(count)||count<1)throw Error('Invalid scientific video source sample count');
 if(fps!==null&&(!Number.isInteger(fps)||fps<1||fps>60))throw Error('Invalid fixed MP4 playback FPS');
 const receipt=await vaMp4VideoSampleEvidence(blob,guard,fps===null?null:{fps});
 if(receipt.encodedFrameCount!==count)throw Error('MP4 sample table does not match exact source sample count');
 return receipt
}
// Verify the real encoder output through the ordinary browser decoder before
// offering a file. One decoded frame does not certify every encoded sample.
async function vaVerifyDecodedVideo(blob,width,height,env={},timeoutMs=15000){
  const create=env.createVideo||(()=>document.createElement('video')),makeUrl=env.createUrl||((value)=>URL.createObjectURL(value)),revoke=env.revokeUrl||((value)=>URL.revokeObjectURL(value));
  const video=create();let url=null,timer;
  try{
    url=makeUrl(blob);video.muted=true;video.preload='auto';
    await new Promise((resolve,reject)=>{
      timer=setTimeout(()=>reject(Error('Video decoder timed out; no partial file was downloaded.')),timeoutMs);
      video.onloadeddata=resolve;video.onerror=()=>reject(Error('Encoded video could not be decoded: '+(video.error?.message||video.error?.code||'unknown media error')));
      video.src=url;video.load()
    });
    if(video.videoWidth!==width||video.videoHeight!==height||video.readyState<2)throw Error('Decoded video dimensions or frame availability do not match the requested output.');
    const duration=video.duration;
    return {decodedWidth:video.videoWidth,decodedHeight:video.videoHeight,firstFrameDecoded:true,durationSeconds:Number.isFinite(duration)&&duration>0?duration:null}
  }finally{
    clearTimeout(timer);video.onloadeddata=null;video.onerror=null;
    try{video.removeAttribute('src');video.load()}catch{}
    if(url!==null)revoke(url)
  }
}
// A posted task yields to input/host events without using a paint callback or
// a visibility-throttled zero-delay timer for every physical sample.
function vaDelay(ms){
 if(ms!==0||typeof MessageChannel!=='function')return new Promise(r=>setTimeout(r,ms));
 return new Promise((resolve,reject)=>{
  const channel=new MessageChannel(),close=()=>{channel.port1.close();channel.port2.close()};
  channel.port1.onmessage=()=>{close();resolve()};
  channel.port1.onmessageerror=()=>{close();reject(Error('Scientific export task could not resume'))};
  try{channel.port2.postMessage(0)}catch(error){close();reject(error)}
 })
}
// Resolve the frozen physical timestamp against the LIVE field catalog.
async function vaLoadPlannedTime(time,plan){
  vaCheckSession(plan);
  const index=vaRestoreTimeIndex(vaTimes(),time);
  if(index<0)throw Error(vaUi('Selected physical video time is no longer available.','El tiempo físico de video seleccionado ya no está disponible.'));
  await fvLoadFrame(index,{scientificExport:true});
  const descriptors=vaDescriptorList();
  vaCheckSession(plan,descriptors);
  if(descriptors.find(d=>d.key==='primary')?.time!==time)throw Error(vaUi('Rendered frame does not match selected physical video time.','El frame renderizado no corresponde al tiempo físico de video seleccionado.'));
  return descriptors
}
async function vaPreload(start,end,step,times,plan){
  const ranges={};let count=0,total=Math.floor((end-start)/step)+1;
  vaApplyRanges(null);window.FoamLensRegionScene?.beginVideoRangeScan?.();let finished=false;
  try{
    for(let i=start;i<=end;i+=step){const descriptors=await vaLoadPlannedTime(times[i],plan);vaFrameEvidence(times[i],descriptors.find(d=>d.key==='primary'),window.FoamLensRegionScene?.state?.(),document.getElementById('fvRegion')?.value||'');vaTimeSupports(descriptors,times[i],plan);vaAccumulateRanges(ranges,descriptors);count++;vaFrameProgress(vaUi('Preparing global ranges','Preparando rangos globales'),count,total);vaSetStatus(vaUi('Preparing frames','Preparando frames')+' · '+count+'/'+total+' · '+vaUi('global ranges','rangos globales'));await vaDelay(0)}
    ranges.regions=window.FoamLensRegionScene?.endVideoRangeScan?.()||{};finished=true;return ranges
  }finally{if(!finished)window.FoamLensRegionScene?.endVideoRangeScan?.()}
}
// Per-frame provenance separates measured fields from neutral geometry-only
// regions; no nearest-time interpolation is fabricated for a missing field.
function vaPublicCaseId(value){
  if(typeof value==='number')return Number.isFinite(value)?value:null;
  if(typeof value!=='string'||!value||value.length>512||/[\\/\x00-\x1f\x7f]/.test(value)||/^[a-z][a-z0-9+.-]*:/i.test(value))return null;
  return value
}
function vaPublicIdentity(identity){
  if(!identity)return null;
  if(identity.primary||identity.comparison)return {primary:vaPublicIdentity(identity.primary),comparison:vaPublicIdentity(identity.comparison),mode:identity.mode??null};
  return {caseId:vaPublicCaseId(identity.caseId),region:identity.region??'',association:identity.association??''}
}
function vaFrameEvidence(physicalTime,primary,scene,primaryRegion=''){
  if((typeof physicalTime!=='number'&&typeof physicalTime!=='string')||String(physicalTime).trim()==='')throw new Error('Missing physical time for scientific frame provenance.');
  const requested=Number(physicalTime);
  if(!Number.isFinite(requested))throw new Error('Missing physical time for scientific frame provenance.');
  // Native frame provenance must not collapse distinct physical timestamps.
  const equal=t=>typeof t==='number'&&Number.isFinite(t)&&t===requested;
  if(!primary||!equal(primary.time))throw new Error('Primary field frame does not match requested physical time.');
  if(!scene?.choices||!scene?.layers)throw new Error('Physical-region scene unavailable for scientific video provenance.');
  const regions=[];
  for(const region of [...new Set([primaryRegion,...scene.choices.keys()])].sort((a,b)=>String(a).localeCompare(String(b)))){
    const choice=scene.choices.get(region),visible=choice?.visible!==false;
    if(region===primaryRegion){
      regions.push({region,visible,state:visible?'field':'hidden',field:visible?(primary.fieldName||''):null,
        sourceTime:visible?primary.time:null,dimensions:visible?(primary.dimensions||null):null,
        opacity:choice?.opacity??1});
      continue
    }
    if(!visible){regions.push({region,visible:false,state:'hidden',field:null,sourceTime:null,dimensions:null,opacity:choice?.opacity??null});continue}
    const layer=scene.layers.get(region);
    if(!layer)throw new Error('Visible OpenFOAM region missing from scientific video frame: '+region);
    const t=layer.sourceTime,hasField=layer.fieldValues?.length>0&&!layer.geometryOnly;
    const measured=hasField&&equal(t);
    if(hasField&&!measured)throw new Error('Physical-region field time mismatch: '+region);
    regions.push({region,visible:true,state:measured?'field':'geometry-only',
      field:measured?(layer.field||''):null,sourceTime:measured?t:null,
      storage:measured?(layer.storage||null):null,dimensions:measured?(layer.parsed?.dimensions||null):null,
      opacity:choice?.opacity??null})
  }
  if(!regions.some(r=>r.region===primaryRegion))throw new Error('Primary OpenFOAM region missing from scientific video provenance.');
  return {physicalTime:requested,caseId:vaPublicCaseId(scene.caseId),regions}
}
function vaDownloadProvenance(){
  const report=vaState.lastExportProvenance;if(!report)return false;
  const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=report.videoFileName.replace(/\.[^.]+$/,'.provenance.json');
  document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);return true
}
function vaFrameSelection(times,rawStart,rawEnd,rawStep){
  vaFreezeTimeCatalog(times);
  if(!Array.isArray(times)||!times.length)throw Error('No valid scientific video timeline.');
  const index=(raw,fallback)=>{if(raw==null||raw==='')return fallback;
    if(typeof raw!=='string'&&typeof raw!=='number')throw Error('Video time selection is no longer available; refresh the time range.');
    const value=String(raw);
    if(!/^(?:0|[1-9]\d*)$/.test(value))throw Error('Video time selection is no longer available; refresh the time range.');
    const n=Number(value);
    if(!Number.isSafeInteger(n)||n>=times.length)throw Error('Video time selection is no longer available; refresh the time range.');
    return n
  };
  const start=index(rawStart,0),end=index(rawEnd,times.length-1),
    step=rawStep==null||rawStep===''?1:Number(rawStep);
  if(rawStep!=null&&rawStep!==''&&!/^[1-9]\d*$/.test(String(rawStep)))throw Error('Invalid video time interval or frame step.');
  if(end<start||!Number.isSafeInteger(step)||step<1)throw Error('Invalid video time interval or frame step.');
  const total=Math.floor((end-start)/step)+1,last=start+(total-1)*step;
  if(!Number.isFinite(times[start])||!Number.isFinite(times[end])||!Number.isFinite(times[last]))throw Error('Invalid physical video time.');
  return {start,end,step,total,last,requestedStart:times[start],requestedEnd:times[end],lastTime:times[last]}
}
function vaRestoreTimeIndex(times,physicalTime){
  if(!Number.isFinite(physicalTime))return -1;
  return times.indexOf(physicalTime)
}
// Fixed-clock encoder: each completed scientific raster owns one timestamp.
// No captureStream, MediaRecorder, requestAnimationFrame or wall-clock dwell.
function vaOfflineClock(index,fps){
 if(!Number.isSafeInteger(index)||index<0||!Number.isInteger(fps)||fps<1||fps>60)throw Error('Invalid video playback clock');
 const timestamp=Math.round(index*1000000/fps),end=Math.round((index+1)*1000000/fps);
 if(!Number.isSafeInteger(end))throw Error('Video playback clock overflow');
 return {timestamp,duration:end-timestamp}
}
function vaOfflineBytes(value){return ArrayBuffer.isView(value)?new Uint8Array(value.buffer,value.byteOffset,value.byteLength):new Uint8Array(value)}
function vaOfflineU32(...values){
 const bytes=new Uint8Array(values.length*4),v=new DataView(bytes.buffer);
 values.forEach((n,i)=>{if(!Number.isSafeInteger(n)||n<0||n>0xffffffff)throw Error('MP4 32-bit container limit');v.setUint32(i*4,n)});
 return bytes
}
function vaOfflineU16(...values){const bytes=new Uint8Array(values.length*2),v=new DataView(bytes.buffer);values.forEach((n,i)=>v.setUint16(i*2,n));return bytes}
function vaOfflineAscii(s){return Uint8Array.from(s,c=>c.charCodeAt(0))}
function vaOfflineBox(name,...parts){
 const data=new Blob(parts);return new Blob([vaOfflineU32(data.size+8),vaOfflineAscii(name),data])
}
function vaOfflineFull(name,flags,...parts){return vaOfflineBox(name,vaOfflineU32(flags),...parts)}
function vaOfflineMp4(samples,description,width,height,fps){
 if(!samples.length||!description?.length||samples[0].type!=='key')throw Error('Incomplete AVC source samples or decoder configuration');
 const box=vaOfflineBox,full=vaOfflineFull,u=vaOfflineU32,s=vaOfflineU16,zero=n=>new Uint8Array(n);
 const matrix=u(65536,0,0,0,65536,0,0,0,0x40000000),n=samples.length;
 const ftyp=box('ftyp',vaOfflineAscii('isom'),u(512),vaOfflineAscii('isomiso2avc1mp41'));
 const mdat=box('mdat',new Blob(samples.map(x=>x.data)));
 const mvhd=full('mvhd',0,u(0,0,fps,n,65536),s(256,0),zero(8),matrix,zero(24),u(2));
 const tkhd=full('tkhd',7,u(0,0,1,0,n),zero(8),s(0,0,0,0),matrix,u(width*65536,height*65536));
 const mdhd=full('mdhd',0,u(0,0,fps,n),s(0x55c4,0));
 const hdlr=full('hdlr',0,u(0),vaOfflineAscii('vide'),zero(12),vaOfflineAscii('VideoHandler\0'));
 const avc1=box('avc1',zero(6),s(1),zero(16),s(width,height),u(0x00480000,0x00480000,0),s(1),zero(32),s(24,65535),box('avcC',description));
 const stsd=full('stsd',0,u(1),avc1),stts=full('stts',0,u(1,n,1)),stsc=full('stsc',0,u(1,1,n,1));
 const stsz=full('stsz',0,u(0,n),new Blob(samples.map(x=>u(x.data.byteLength))));
 const stco=offset=>full('stco',0,u(1,offset));
 const keys=samples.flatMap((x,i)=>x.type==='key'?[u(i+1)]:[]);
 const stss=full('stss',0,u(keys.length),new Blob(keys));
 const dinf=box('dinf',full('dref',0,u(1),full('url ',1)));
 const movie=offset=>{
  const stbl=box('stbl',stsd,stts,stsc,stsz,stco(offset),stss);
  const minf=box('minf',full('vmhd',1,s(0,0,0,0)),dinf,stbl);
  return box('moov',mvhd,box('trak',tkhd,box('mdia',mdhd,hdlr,minf)))
 };
 const moov=movie(ftyp.size+movie(0).size+8);
 return new Blob([ftyp,moov,mdat],{type:'video/mp4'})
}
// WebM cluster timecodes are exact integer microseconds. One block per
// cluster eliminates signed relative-time overflow for slow scientific reads.
function vaEbmlSize(n){
 if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid WebM element size');
 for(let width=1;width<=7;width++)if(n<2**(7*width)-1){
  const bytes=new Uint8Array(width);let value=BigInt(n)|(1n<<BigInt(7*width));
  for(let i=width-1;i>=0;i--){bytes[i]=Number(value&255n);value>>=8n}return bytes
 }throw Error('WebM element too large')
}
function vaEbmlInt(n){
 if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid WebM integer');
 const bytes=[];do{bytes.unshift(n%256);n=Math.floor(n/256)}while(n);return Uint8Array.from(bytes)
}
function vaEbmlElement(id,...parts){
 const data=new Blob(parts);return new Blob([vaEbmlInt(id),vaEbmlSize(data.size),data])
}
function vaOfflineWebm(samples,width,height,fps){
 if(!samples.length||samples[0].type!=='key')throw Error('Incomplete VP8 source samples');
 const e=vaEbmlElement,i=(id,n)=>e(id,vaEbmlInt(n)),str=(id,s)=>e(id,vaOfflineAscii(s));
 const ebml=e(0x1a45dfa3,i(0x4286,1),i(0x42f7,1),i(0x42f2,4),i(0x42f3,8),str(0x4282,'webm'),i(0x4287,4),i(0x4285,2));
 const duration=new Uint8Array(8);new DataView(duration.buffer).setFloat64(0,samples.length*1000000/fps);
 const info=e(0x1549a966,i(0x2ad7b1,1000),e(0x4489,duration),str(0x4d80,'FoamLens'),str(0x5741,'FoamLens'));
 const track=e(0x1654ae6b,e(0xae,i(0xd7,1),i(0x73c5,1),i(0x83,1),str(0x86,'V_VP8'),i(0x23e383,Math.round(1e9/fps)),e(0xe0,i(0xb0,width),i(0xba,height))));
 const clusters=samples.map((x,k)=>e(0x1f43b675,i(0xe7,vaOfflineClock(k,fps).timestamp),e(0xa3,Uint8Array.of(0x81,0,0,x.type==='key'?0x80:0),x.data)));
 return new Blob([ebml,e(0x18538067,info,track,new Blob(clusters))],{type:'video/webm'})
}
// Read the serialized WebM rather than trusting the encoder output array or
// the first decoded frame. This validator intentionally owns our one-video-
// track, one-physical-sample-per-cluster format (not arbitrary imported WebM).
async function vaVerifyFixedWebm(blob,count,width,height,fps,guard=()=>{}){
 if(!Number.isSafeInteger(count)||count<1)throw Error('Invalid WebM source sample count');
 const read=async(at,n,end)=>{if(at<0||at+n>end)throw Error('Truncated WebM metadata');return new Uint8Array(await blob.slice(at,at+n).arrayBuffer())};
 async function element(at,end){
  const bytes=await read(at,Math.min(12,end-at),end);
  const vint=(offset,max,keepMarker)=>{
   let marker=128,length=1;
   while(length<=max&&!(bytes[offset]&marker)){marker>>=1;length++}
   if(length>max||offset+length>bytes.length)throw Error('Invalid WebM element header');
   let n=BigInt(keepMarker?bytes[offset]:bytes[offset]&(marker-1));
   for(let i=1;i<length;i++)n=n*256n+BigInt(bytes[offset+i]);
   if(!keepMarker&&n===(1n<<BigInt(7*length))-1n)throw Error('Unexpected indefinite WebM size');
   if(n>BigInt(Number.MAX_SAFE_INTEGER))throw Error('WebM element is too large');
   return [Number(n),length]
  };
  const [id,idSize]=vint(0,4,true),[size,sizeSize]=vint(idSize,8,false),start=at+idSize+sizeSize;
  if(start+size>end)throw Error('Truncated WebM element');
  return {id,start,end:start+size}
 }
 async function* children(parent){for(let p=parent.start;p<parent.end;){const x=await element(p,parent.end);yield x;p=x.end}}
 async function expect(parent,ids){
  const found=[];for await(const x of children(parent))found.push(x);
  if(found.length!==ids.length||found.some((x,i)=>x.id!==ids[i]))throw Error('Unexpected WebM element layout');
  return found
 }
 async function uint(x){
  const n=x.end-x.start;if(n<1||n>7)throw Error('Invalid WebM integer');
  const b=await read(x.start,n,x.end);let value=0;for(const v of b)value=value*256+v;
  if(!Number.isSafeInteger(value))throw Error('WebM time or dimension overflow');return value
 }
 guard();
 const [,segment]=await expect({start:0,end:blob.size},[0x1a45dfa3,0x18538067]);
 let samples=0,infoSeen=false,tracksSeen=false;
 for await(const x of children(segment)){
  if(x.id===0x1549a966&&!infoSeen&&!tracksSeen&&!samples){
   const [scale,duration]=await expect(x,[0x2ad7b1,0x4489,0x4d80,0x5741]);
   const bytes=await read(duration.start,8,duration.end),d=new DataView(bytes.buffer).getFloat64(0);
   if(await uint(scale)!==1000||duration.end-duration.start!==8||Math.abs(d-count*1e6/fps)>0.001||!Number.isFinite(d))throw Error('WebM playback clock mismatch');
   infoSeen=true;continue
  }
  if(x.id===0x1654ae6b&&infoSeen&&!tracksSeen&&!samples){
   const [track]=await expect(x,[0xae]);
   const [number,uid,type,codec,period,video]=await expect(track,[0xd7,0x73c5,0x83,0x86,0x23e383,0xe0]);
   const [w,h]=await expect(video,[0xb0,0xba]);
   if(codec.end-codec.start!==5)throw Error('Invalid WebM codec identifier');
   const codecText=String.fromCharCode(...await read(codec.start,5,codec.end));
   if(await uint(number)!==1||await uint(uid)!==1||await uint(type)!==1||codecText!=='V_VP8'||await uint(period)!==Math.round(1e9/fps)||await uint(w)!==width||await uint(h)!==height)throw Error('WebM track metadata mismatch');
   tracksSeen=true;continue
  }
  if(x.id!==0x1f43b675||!tracksSeen||samples>=count)throw Error('Unexpected or excess WebM source sample');
  const [timestamp,block]=await expect(x,[0xe7,0xa3]);
  if(await uint(timestamp)!==vaOfflineClock(samples,fps).timestamp)throw Error('WebM source sample timestamp mismatch');
  if(block.end-block.start<=4)throw Error('Empty WebM source sample');
  const head=await read(block.start,4,block.end);
  if(head[0]!==0x81||head[1]!==0||head[2]!==0||![0,0x80].includes(head[3])||(!samples&&head[3]!==0x80))throw Error('Invalid WebM source block');
  samples++;
  if(samples%64===0)guard()
 }
 guard();
 if(!infoSeen||!tracksSeen||samples!==count)throw Error('WebM source sample count mismatch');
 return {containerSampleCount:samples,containerClockVerified:true,containerSampleCountBasis:'webm-serialized-clusters'}
}
function vaOfflineEncoderAvailable(){return typeof VideoEncoder==='function'&&typeof VideoFrame==='function'&&typeof VideoEncoder.isConfigSupported==='function'}
async function vaOfflineEncoder(format,width,height,fps){
 if(!vaOfflineEncoderAvailable())throw Error('Fixed-clock video encoder unavailable');
 const candidates=format==='auto'?['mp4','webm']:[format];
 let config,ext;
 for(const candidate of candidates){
  // AVC baseline prevents B-frame reordering. WebM VP8 also uses display order.
  const level=width*height<=1280*720&&fps<=30?'1f':width*height<=1920*1080?(fps<=30?'28':'2a'):(fps<=30?'33':'34');
  const requested={codec:candidate==='mp4'?'avc1.4200'+level:'vp8',width,height,framerate:fps,bitrate:Math.max(4000000,Math.round(width*height*fps*.08)),latencyMode:'realtime',...(candidate==='mp4'?{avc:{format:'avc'}}:{})};
  try{const support=await VideoEncoder.isConfigSupported(requested);if(support.supported){config=requested;ext=candidate;break}}catch{}
 }
 if(!config)throw Error('Selected fixed-clock video codec unavailable');
 let failed=null,description=null,submitted=0,encoded=0,closed=false;
 const samples=[];
 const encoder=new VideoEncoder({output(chunk,meta){
  try{
   const expected=vaOfflineClock(encoded,fps);
   if(chunk.timestamp!==expected.timestamp||encoded>=submitted||!chunk.byteLength)throw Error('Encoded video sample is missing, duplicated or out of order');
   if(chunk.duration!=null&&chunk.duration!==expected.duration)throw Error('Encoded video timestamp duration changed');
   if(meta?.decoderConfig?.description){
    const next=vaOfflineBytes(meta.decoderConfig.description).slice();
    if(description&&(description.length!==next.length||description.some((v,i)=>v!==next[i])))throw Error('Encoder configuration changed while recording');
    description=next
   }
   const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);
   samples.push({type:chunk.type,data});encoded++
  }catch(error){failed=error}
 },error(error){failed=error}});
 function check(){if(failed)throw failed;if(closed)throw Error('Video encoder is closed')}
 async function flush(){
  let timer;try{await Promise.race([encoder.flush(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Fixed-clock encoder timed out')),30000)})]);check()}finally{clearTimeout(timer)}
 }
 try{encoder.configure(config)}catch(error){encoder.close();throw error}
 return {ext,async add(canvas,index){
  check();if(index!==submitted)throw Error('Scientific video source order changed');
  const frame=new VideoFrame(canvas,vaOfflineClock(index,fps));
  try{submitted++;encoder.encode(frame,{keyFrame:index%Math.max(1,2*fps)===0})}finally{frame.close()}
  // Bounded encoder queue: no arbitrary cap on the number of source samples.
  if(encoder.encodeQueueSize>=4)await flush();
  check()
 },async finish(count){
  check();await flush();
  if(count!==submitted||encoded!==count||samples.length!==count)throw Error('Encoded video sample count does not match original source frames');
  const blob=ext==='mp4'?vaOfflineMp4(samples,description,width,height,fps):vaOfflineWebm(samples,width,height,fps);
  return {blob,ext,type:blob.type,encoded:{encodedFrameCount:encoded,encodedFrameCountBasis:'fixed-clock-encoder-output',sourceSampleMappingVerified:true,encodedFps:fps,playbackDurationSeconds:count/fps}}
 },close(){if(closed)return;closed=true;try{encoder.close()}catch{}samples.length=0}}
}
function vaRequirePlaybackDuration(duration,count,fps){
 if(!Number.isFinite(duration)||Math.abs(duration-count/fps)>0.0011)throw Error('Encoded playback duration does not match source sample count and selected FPS');
}
async function vaExport(options={}){
  if(vaState.exporting)return;
  if(typeof window!=='undefined'&&window.chrome?.webview&&vaPendingVideoDownloads.size){
   vaSetStatus(vaUi('Finish the current Save Video dialog before exporting another video.',
    'Termina el cuadro Guardar video actual antes de exportar otro video.'),true);return null
  }
  if(typeof window!=='undefined'&&(window.FoamLensMultiPanelExport?.isBusy?.()||window.FoamLensScientificFrames?.isBusy?.())){
   vaSetStatus(vaUi('Finish the HD photo or scientific ZIP operation before recording video.',
    'Termina la foto HD o la operación ZIP científica antes de grabar video.'),true);return null
  }
  const times=vaTimes();if(!times.length){vaSetStatus(vaUi('No Field View timeline is available.','No hay una línea temporal disponible en Vista 3D.'),true);return}
  let selection;try{const startControl=document.getElementById('fvVideoStart'),endControl=document.getElementById('fvVideoEnd');vaValidateTimeSelectors(times,vaTimeSourceKey(),startControl,endControl);selection=vaFrameSelection(times,startControl.value,endControl.value,document.getElementById('fvVideoStep')?.value)}catch(e){vaSetStatus(String(e?.message||e),true);return}
  const {start,end,step,last,total}=selection,fps=Math.max(1,Math.min(60,Number(document.getElementById('fvVideoFps')?.value)||30)),res=String(document.getElementById('fvVideoResolution')?.value||'1920x1080').split('x').map(Number),width=res[0]||1920,height=res[1]||1080,format=document.getElementById('fvVideoFormat')?.value||'auto';
  const capability=vaVideoCapability(format);
  if(!capability.available){vaSetStatus(capability.message,true);return null}
  let {backend,fallbackReason}=capability;
   const annotations=vaSelectedAnnotations(),frozenTimeline=vaFreezeTimeCatalog(times);
  const button=document.getElementById('fvVideoExport'),reportButton=document.getElementById('fvVideoProvenance'),cancelButton=document.getElementById('fvVideoCancel'),originalTime=vaDescriptorList().find(d=>d.key==='primary')?.time;let recording=null,plan=null,composite=null,result=null,jpegFrames=[];vaState.exporting=true;vaState.progress=null;vaRefreshVideoProgress();vaState.saveOutcome=null;vaState.phase='preparing';vaState.cancelRequested=false;vaState.timeCatalog=frozenTimeline;vaState.controlSnapshot=vaControlSnapshot();vaState.lastExportProvenance=null;vaRefreshExportRibbon();if(button)button.disabled=true;if(reportButton)reportButton.disabled=true;if(cancelButton)cancelButton.disabled=false;try{
    if(typeof fvStopPlayback==='function')fvStopPlayback();if(typeof fcStopAllIndependentPlayback==='function')fcStopAllIndependentPlayback();plan=vaCurrentSourcePlan();vaState.viewportSizes=Object.fromEntries(plan.map(d=>{const c=document.getElementById(d.canvasId);if(!c||c.width<2||c.height<2)throw Error('Open the original scientific viewport before export');return [d.key,{width:c.width,height:c.height}]}));if(!plan.some(d=>d.key==='primary'))throw Error(vaUi('Load a valid primary 3D field first.','Carga primero un campo 3D principal válido.'));const ranges=await vaPreload(start,end,step,times,plan);vaCheckSession(plan);vaRequireAnnotations(annotations);vaApplyRanges(ranges);await vaLoadPlannedTime(times[start],plan);
    composite=document.createElement('canvas');const initial=vaDescriptorList();if(!initial.length)throw new Error(vaUi('No visible 3D viewport is available to record.','No hay un viewport 3D visible para grabar.'));vaFrameEvidence(times[start],initial.find(d=>d.key==='primary'),window.FoamLensRegionScene?.state?.(),document.getElementById('fvRegion')?.value||'');vaRequireAnnotations(annotations);vaCheckSession(plan);
    let encoder=null;
    const guard=()=>{vaRequireAnnotations(annotations);vaCheckSession(plan)};
    if(backend.kind==='offline'){
     try{encoder=await vaOfflineEncoder(format,width,height,fps);recording=encoder;guard()}
     catch(error){guard();if(format!=='auto')throw error;encoder?.close();encoder=null;recording=null;backend={kind:'avi',mime:'video/x-msvideo'};fallbackReason='offline-codec-unavailable'}
    }
    vaState.phase='recording';vaFrameProgress(vaUi('Rendering video','Renderizando video'),0,total);
    let aviLength=224,frame=0;const physicalFrames=[],captureStarted=performance.now();
    for(let i=start;i<=end;i+=step){
     const descriptors=await vaLoadPlannedTime(times[i],plan);
     const evidence=vaFrameEvidence(times[i],descriptors.find(d=>d.key==='primary'),window.FoamLensRegionScene?.state?.(),document.getElementById('fvRegion')?.value||'');
     const supports=vaTimeSupports(descriptors,times[i],plan);guard();
     const painted=await vaDrawComposite(composite,width,height,descriptors,supports,plan,annotations,guard);guard();
     // Stage the same completed frame for fallback, never reread CFD on codec failure.
     if(format==='auto'||backend.kind==='avi'){
      if(aviLength!==null){
       const jpeg=await vaJpegVideoFrame(composite,guard);aviLength=vaAviNextLength(aviLength,jpeg.size);
       if(aviLength!==null)jpegFrames.push(jpeg);else jpegFrames.length=0;
      }
      if(backend.kind==='avi'&&aviLength===null)throw vaAviLimitError()
     }
     if(encoder){
      try{await encoder.add(composite,frame);guard()}
      catch(error){guard();if(format!=='auto')throw error;encoder.close();encoder=null;recording=null;backend={kind:'avi',mime:'video/x-msvideo'};fallbackReason='offline-encode-failed';if(aviLength===null)throw vaAviLimitError()}
     }
     guard();const playback=vaOfflineClock(frame,fps);
     physicalFrames.push({frameIndex:frame,...evidence,views:descriptors.map((d,k)=>({key:d.key,caseName:d.caseName||null,field:d.fieldName||null,component:d.component||null,dimensions:d.dimensions||null,identity:vaPublicIdentity(plan[k].identity),sourceTime:supports[k].sourceTime,renderedTime:supports[k].renderedTime,timeSupport:supports[k],paintedLegends:painted[k].legends,physicalAxes:painted[k].physicalAxes})),paintedAtElapsedMs:performance.now()-captureStarted,playbackTimestampUs:playback.timestamp,playbackDurationUs:playback.duration,sourceFrameRequested:false,observedDwellMs:null});
     frame++;vaFrameProgress(vaUi('Rendering video','Renderizando video'),frame,total);vaSetStatus(vaUi('Rendering video','Renderizando video')+' · '+frame+'/'+total+' · '+fps+' fps · '+width+'×'+height);await vaDelay(0);guard()
    }
    guard();vaState.phase='finalizing';vaSetStatus(vaUi('Finalizing and validating video…','Finalizando y validando video…'));
    let type,ext,blob,media,decoded,encoded;
    if(encoder){
     try{
      ({type,ext,blob,encoded}=await encoder.finish(total));guard();
      media=await vaVerifyMediaContainer(blob,ext);guard();vaState.phase='validating';
      if(ext==='mp4'){const proof=await vaVerifyMp4Exact(blob,total,guard,fps);media={...media,containerSampleCount:proof.containerSampleCount,containerClockVerified:proof.containerClockVerified,containerSampleCountBasis:proof.containerSampleCountBasis}}
      else media={...media,...await vaVerifyFixedWebm(blob,total,width,height,fps,guard)};
      decoded=await vaVerifyDecodedVideo(blob,width,height);guard();vaRequirePlaybackDuration(decoded.durationSeconds,total,fps);
     }catch(error){guard();if(format!=='auto')throw error;encoder.close();encoder=null;recording=null;backend={kind:'avi',mime:'video/x-msvideo'};fallbackReason='offline-finalize-or-decode-failed'}
    }
    if(backend.kind==='avi'){
     if(aviLength===null)throw vaAviLimitError();
     ({type,ext,blob,media,decoded,encoded}=await vaFinalizeAviVideo(jpegFrames,width,height,fps,total,guard));
     encoded={...encoded,encodedFps:fps,playbackDurationSeconds:total/fps}
    }
    guard();
    const caseName=plan.find(d=>d.key==='primary')?.caseName||'FoamLens',field=plan.find(d=>d.key==='primary')?.fieldName||'field',videoFileName=(caseName+'_'+field+'_'+String(times[start])+'-'+String(times[last])+'s.'+ext).replace(/[^a-z0-9._-]+/gi,'_');
    const provenance={schema:'foamlens-physical-region-video-v1',generatedAt:new Date().toISOString(),videoFileName,caseName,field,fps,resolution:{width,height},step,selection:{requestedStart:selection.requestedStart,requestedEnd:selection.requestedEnd,actualStart:times[start],actualEnd:times[last],sourceSampleCount:total},media:{mimeType:type,container:ext,...media,...decoded,captureMode:backend.kind==='avi'?'source-jpeg-avi':'fixed-clock-offline',fallbackReason,aviLimitExceeded:aviLength===null,requestedFps:fps,annotations,sourceFrameCount:physicalFrames.length,requestedFrameCount:total,sourceSampleMappingVerified:true,minimumRequestedDwellMs:null,...encoded},frames:physicalFrames};
    vaRequireAnnotations(annotations);vaCheckSession(plan);if(options?.download!==false){
      const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=videoFileName;
      const hostSave=typeof window!=='undefined'&&!!window.chrome?.webview;
      if(hostSave){vaState.saveOutcome='pending';vaPendingVideoDownloads.add(url)}
      vaSetStatus(hostSave?vaUi('Video encoded; confirm the Save Video dialog.','Video codificado; confirma el cuadro Guardar video.'):vaUi('Video encoded; browser download requested.','Video codificado; descarga solicitada al navegador.'));
      let clicked=false;
      try{document.body.appendChild(a);a.click();clicked=true}
      finally{
       a.remove();
       if(!clicked){if(hostSave)vaState.saveOutcome='interrupted';vaPendingVideoDownloads.delete(url);URL.revokeObjectURL(url)}
      }
      // Standalone browser path has no native download-completion message.
      // The desktop must NEVER revoke a video while its Save dialog is open.
      if(!hostSave)setTimeout(()=>URL.revokeObjectURL(url),600000)
    }
    vaState.lastExportProvenance=provenance;result={blob,provenance};if(reportButton)reportButton.disabled=false;
    if(options?.download===false||vaState.saveOutcome==null||vaState.saveOutcome==='pending')vaSetStatus((options?.download===false?vaUi('Video encoded','Video codificado'):vaState.saveOutcome==='pending'?vaUi('Video encoded; confirm the Save Video dialog.','Video codificado; confirma el cuadro Guardar video.'):vaUi('Video encoded; browser download requested.','Video codificado; descarga solicitada al navegador.'))+' · '+ext.toUpperCase()+' · '+frame+' '+vaUi('source samples','muestras de origen')+' · '+(encoded.encodedFrameCount===null?vaUi('encoded sample count unavailable','conteo de muestras codificadas no disponible'):encoded.encodedFrameCount+' '+(ext==='avi'?vaUi('indexed AVI frames','fotogramas AVI indexados'):vaUi('encoded source frames','fotogramas de origen codificados'))))
  }catch(e){console.error(e);vaSetStatus(String(e?.message||e),true)}finally{recording?.close();jpegFrames.length=0;if(composite){composite.width=1;composite.height=1}vaApplyRanges(null);try{if(plan&&vaSameSourcePlan(plan,vaCurrentSourcePlan())){const restoreIndex=vaRestoreTimeIndex(vaTimes(),originalTime);if(restoreIndex>=0)await fvLoadFrame(restoreIndex,{scientificExport:true})}}catch{}vaState.exporting=false;vaState.phase='idle';vaState.cancelRequested=false;vaState.timeCatalog=null;vaState.controlSnapshot=null;vaState.viewportSizes=null;vaUnlockFieldForBackground();if(button)button.disabled=vaPendingVideoDownloads.size>0;if(cancelButton)cancelButton.disabled=true;vaRefreshExportRibbon()}
  return result
}

// Windows download completion is distinct from an in-memory encoded Blob.
// Cancellation or interrupted disk writes must never be reported as saved.
function vaReportDownloadOutcome(status,url){
 if(!['completed','cancelled','interrupted'].includes(status))return false;
 if(!vaPendingVideoDownloads.delete(url))return false;
 try{URL.revokeObjectURL(url)}catch{}
 vaState.saveOutcome=status;
 const button=document.getElementById('fvVideoExport');
 if(button&&!vaState.exporting)button.disabled=vaPendingVideoDownloads.size>0;
 vaRefreshExportRibbon();
 if(status==='completed'){vaSetStatus(vaUi('Simulation video saved successfully.','Video de simulación guardado correctamente.'));return true}
 if(status==='cancelled'){vaSetStatus(vaUi('Video save cancelled. No exported file was retained.','Se canceló guardar el video. No se conservó un archivo exportado.'),true);return true}
 if(status==='interrupted'){vaSetStatus(vaUi('Video file save interrupted. Please export again.','Se interrumpió el guardado del video. Vuelve a exportarlo.'),true);return true}
 return false
}

const vaExportPreferencesKey='foamlens.scientific.export.preferences.v1';
const vaExportPreferencesBound=new WeakSet();
function vaExportPreferencesDefaults(){
 return{schema:1,video:{fps:'30',resolution:'1920x1080',format:'auto',scale:true,time:true,axes:false},
  frames:{dpi:'default',mode:'single'},
  photo:{longEdge:3840,background:'white',dpi:'default',scale:true,time:true,axes:false,archive:false}}
}
// Closed, presentation-only schema mirrors the original native owner and
// its document-created CAS bridge. Never persist source times, cases or fields.
function vaExportPreferencesValid(value){
 const exact=(obj,names)=>!!obj&&typeof obj==='object'&&!Array.isArray(obj)&&
  Object.keys(obj).length===names.length&&names.every(name=>Object.hasOwn(obj,name));
 if(!exact(value,['schema','video','frames','photo'])||value.schema!==1||
    !exact(value.video,['fps','resolution','format','scale','time','axes'])||
    !exact(value.frames,['dpi','mode'])||
    !exact(value.photo,['longEdge','background','dpi','scale','time','axes','archive']))return false;
 return ['24','30','60'].includes(value.video.fps)&&
  ['1280x720','1920x1080','2560x1440','3840x2160'].includes(value.video.resolution)&&
  ['auto','mp4','webm','avi'].includes(value.video.format)&&
  ['scale','time','axes'].every(key=>typeof value.video[key]==='boolean')&&
  ['default','300','600'].includes(value.frames.dpi)&&
  ['single','batches'].includes(value.frames.mode)&&
  Number.isSafeInteger(value.photo.longEdge)&&value.photo.longEdge>=2&&value.photo.longEdge<=16384&&
  ['white','black','transparent'].includes(value.photo.background)&&
  ['default','300','600'].includes(value.photo.dpi)&&
  ['scale','time','axes','archive'].every(key=>typeof value.photo[key]==='boolean')
}
function vaExportPreferencesRead(){
 try{
  const raw=localStorage.getItem(vaExportPreferencesKey);
  if(!raw)return null;
  const value=JSON.parse(raw);
  return vaExportPreferencesValid(value)?value:null
 }catch{return null}
}
function vaExportPreferencesRestore(){
 const settings=vaExportPreferencesRead();
 if(!settings)return false;
 for(const [id,value] of [
  ['fvVideoFps',settings.video.fps],['fvVideoResolution',settings.video.resolution],
  ['fvVideoFormat',settings.video.format],['fvVideoScale',settings.video.scale],
  ['fvVideoTime',settings.video.time],['fvVideoAxes',settings.video.axes],
  ['fvSequenceDpi',settings.frames.dpi],['fvSequenceMode',settings.frames.mode],
  ['mePhotoEdge',settings.photo.longEdge],['mePhotoBackground',settings.photo.background],
  ['mePhotoPrintDpi',settings.photo.dpi],['mePhotoScale',settings.photo.scale],
  ['mePhotoTime',settings.photo.time],['mePhotoAxes',settings.photo.axes],
  ['mePhotoArchive',settings.photo.archive]]){
  const control=document.getElementById(id);
  if(!control)continue;
  if(typeof value==='boolean')control.checked=value;
  else if(typeof value==='number')control.value=String(value);
  else if([...control.options||[]].some(option=>option.value===value))control.value=value
 }
 return true
}
function vaExportPreferencesSave(){
 const settings=vaExportPreferencesRead()||vaExportPreferencesDefaults();
 for(const [id,group,key] of [
  ['fvVideoFps','video','fps'],['fvVideoResolution','video','resolution'],
  ['fvVideoFormat','video','format'],['fvVideoScale','video','scale'],
  ['fvVideoTime','video','time'],['fvVideoAxes','video','axes'],
  ['fvSequenceDpi','frames','dpi'],['fvSequenceMode','frames','mode'],
  ['mePhotoEdge','photo','longEdge'],['mePhotoBackground','photo','background'],
  ['mePhotoPrintDpi','photo','dpi'],['mePhotoScale','photo','scale'],
  ['mePhotoTime','photo','time'],['mePhotoAxes','photo','axes'],
  ['mePhotoArchive','photo','archive']]){
  const control=document.getElementById(id);if(!control)continue;
  if(id==='mePhotoEdge'){
   // A partially typed field must not replace a verified native preference.
   if(!/^(?:0|[1-9][0-9]*)$/.test(control.value)||!Number.isSafeInteger(Number(control.value))||
      Number(control.value)<2||Number(control.value)>16384)continue;
   settings.photo.longEdge=Number(control.value)
  }else settings[group][key]=control.type==='checkbox'?!!control.checked:String(control.value)
 }
 if(!vaExportPreferencesValid(settings))return false;
 // A return here only means queued. Native CAS confirmation is asynchronous
 // and is reported through FoamLensDurableMetadata.status(), never faked.
 try{localStorage.setItem(vaExportPreferencesKey,JSON.stringify(settings));return true}
 catch{return false}
}
function vaExportPreferencesBind(){
 for(const id of ['fvVideoFps','fvVideoResolution','fvVideoFormat','fvVideoScale',
    'fvVideoTime','fvVideoAxes','fvSequenceDpi','fvSequenceMode',
    'mePhotoEdge','mePhotoBackground','mePhotoPrintDpi','mePhotoScale',
    'mePhotoTime','mePhotoAxes','mePhotoArchive']){
  const control=document.getElementById(id);
  if(!control||vaExportPreferencesBound.has(control))continue;
  vaExportPreferencesBound.add(control);
  control.addEventListener('change',vaExportPreferencesSave)
 }
}
function vaControlSnapshot(){
 return JSON.stringify(['fvVideoStart','fvVideoEnd','fvVideoStep','fvVideoFps','fvVideoResolution','fvVideoFormat']
  .map(id=>{
   const el=document.getElementById(id);
   return [el?.value,id==='fvVideoStart'||id==='fvVideoEnd'?vaOptionTime(el):null]
  }))
}
function vaUpdateVideoSummary(){
 const summary=document.getElementById('fvVideoSummary');
 if(!summary)return;
 const el=id=>document.getElementById(id);
 try{
  const times=vaTimes(),start=el('fvVideoStart'),end=el('fvVideoEnd');
  if(!times.length){summary.textContent=vaUi('Select a 3D field to see its time range.','Selecciona un campo 3D para ver su intervalo.');return}
  vaValidateTimeSelectors(times,vaTimeSourceKey(),start,end);
  const selected=vaFrameSelection(times,start.value,end.value,el('fvVideoStep')?.value);
  const physicalRange=selected.total+' '+vaUi('samples','muestras')+' · '+selected.requestedStart+' → '+selected.lastTime+' s'+
   (selected.lastTime!==selected.requestedEnd?' ('+vaUi('requested end','fin solicitado')+' '+selected.requestedEnd+' s)':'');
  if(el('fvAnimationPanel')?.dataset?.vaMode==='png'){
   summary.textContent=physicalRange+' · '+vaUi('one original PNG per selected time','un PNG original por tiempo seleccionado');
   return
  }
  const fps=Number(el('fvVideoFps').value),caps=vaVideoCapability(el('fvVideoFormat').value);
  if(!caps.available){summary.textContent=caps.message;return}
  const type=caps.backend.kind==='avi'?'AVI (MJPEG)':el('fvVideoFormat').value==='auto'?'MP4 / WebM':caps.backend.mime.split(';')[0].slice(6).toUpperCase();
  summary.textContent=physicalRange+
   ' · '+type+' · '+vaUi('target playback','reproducción prevista')+' ≈ '+(selected.total/fps).toFixed(2)+' s'+
   (caps.fallbackReason?vaUi(' · automatic fallback',' · alternativa automática'):'')
 }catch(error){summary.textContent=String(error?.message||error)}
}
// One source-owned dialog for both the Field toolbar and the Export ribbon.
function vaDialogBusy(){
  return vaState.exporting||vaPendingVideoDownloads.size>0||!!window.FoamLensScientificFrames?.isBusy?.()
}
function vaOpenDialog(targetId='fvVideoStart'){
  if(!vaInstallUi())return false;
  const panel=document.getElementById('fvAnimationPanel'),target=document.getElementById(targetId);
  if(!panel||!target)return false;
  const mode=targetId==='fvVideoFrames'||targetId.startsWith('fvSequence')?'png':'video';
  if(panel.dataset.vaMode!==mode&&vaDialogBusy())return false;
  panel.dataset.vaMode=mode;
  if(!vaState.exporting)vaRefreshTimeSelectors();
  if(!panel.open)panel.showModal();
  if(vaState.backgrounded){vaState.backgrounded=false;if(typeof vaRefreshVideoJob==='function')vaRefreshVideoJob()}
  target.focus?.();
  return true
}
function vaCloseDialog(){
  if(vaDialogBusy())return false;
  document.getElementById('fvAnimationPanel')?.close();
  return true
}
function vaInstallUi(){
  if(document.getElementById('fvAnimationPanel'))return true;const controls=document.getElementById('fieldViewControls'),status=document.getElementById('fvStatus');if(!controls||!status)return false;const box=document.createElement('dialog');box.id='fvAnimationPanel';box.dataset.vaMode='video';box.setAttribute('aria-labelledby','fvVideoDialogTitle');
  box.style.cssText='width:min(620px,calc(100vw - 32px));max-height:90vh;overflow:auto;background:var(--panel);color:var(--text);border:1px solid var(--line);border-radius:14px;padding:18px;font-size:var(--fl-ui-control,13px);box-shadow:var(--shadow)';
  const style=document.createElement('style');style.textContent='#fvAnimationPanel::backdrop{background:rgba(0,0,0,.45)}#fvAnimationPanel .vaDialogHead{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}#fvAnimationPanel h2{font-size:18px;margin:0}#fvAnimationPanel :is(select,input,button,label,.smallnote,.extStatus){font-size:var(--fl-ui-control,13px)}#fvAnimationPanel .fvTimelineActions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}#fvAnimationPanel #fvVideoStatus{position:sticky;bottom:0;background:var(--panel);padding:8px 0;overflow-wrap:anywhere}#fvAnimationPanel[data-va-mode=video] .vaPngOnly,#fvAnimationPanel[data-va-mode=png] .vaVideoOnly{display:none!important}#fvAnimationPanel .vaPngOnly select{width:100%;max-width:100%}#fvAnimationPanel .vaPngOnly{max-width:100%;min-width:0}';
  document.head.appendChild(style);
  box.innerHTML='<header class="vaDialogHead"><h2 id="fvVideoDialogTitle"><span class="vaVideoOnly" data-fl-en="Animation / Video" data-fl-es="Animación / Video">Animation / Video</span><span class="vaPngOnly" data-fl-en="PNG sequence" data-fl-es="Secuencia PNG">PNG sequence</span></h2><button class="btn" id="fvVideoClose" type="button" data-fl-en="Close" data-fl-es="Cerrar">Close</button></header><div class="extSectionBody">'+
  '<div class="row2"><div class="field"><label for="fvVideoStart" data-fl-en="Start time" data-fl-es="Tiempo inicial">Start time</label><select id="fvVideoStart"></select></div><div class="field"><label for="fvVideoEnd" data-fl-en="End time" data-fl-es="Tiempo final">End time</label><select id="fvVideoEnd"></select></div></div>'+
  '<div class="row2"><div class="field"><label for="fvVideoStep" data-fl-en="Frame step" data-fl-es="Paso de frames">Frame step</label><input id="fvVideoStep" type="number" min="1" step="1" value="1"></div><div class="field vaVideoOnly"><label for="fvVideoFps">FPS</label><select id="fvVideoFps"><option>24</option><option selected>30</option><option>60</option></select></div></div>'+
  '<div class="row2"><div class="field"><label for="fvVideoResolution" data-fl-en="Resolution" data-fl-es="Resolución">Resolution</label><select id="fvVideoResolution"><option value="1280x720">720p</option><option value="1920x1080" selected>1080p</option><option value="2560x1440">1440p</option><option value="3840x2160">4K</option></select></div><div class="field vaVideoOnly"><label for="fvVideoFormat" data-fl-en="Format" data-fl-es="Formato">Format</label><select id="fvVideoFormat"><option value="auto" data-fl-en="Auto · MP4/WebM, AVI fallback" data-fl-es="Auto · MP4/WebM, AVI alternativo">Auto · MP4/WebM, AVI fallback</option><option value="mp4">MP4</option><option value="webm">WebM</option><option value="avi">AVI (MJPEG)</option></select></div></div>'+
  '<div class="smallnote" role="status" aria-live="polite" id="fvVideoSummary" style="overflow-wrap:anywhere"></div>'+
  '<fieldset class="field" style="margin:10px 0;padding:10px;border:1px solid var(--line);border-radius:9px"><legend><span class="vaVideoOnly" data-fl-en="Scientific video annotations" data-fl-es="Anotaciones científicas de video">Scientific video annotations</span><span class="vaPngOnly" data-fl-en="Scientific PNG annotations" data-fl-es="Anotaciones científicas PNG">Scientific PNG annotations</span></legend><label style="display:flex;gap:8px"><input id="fvVideoScale" type="checkbox" checked><span data-fl-en="Measured color scales" data-fl-es="Escalas de color medidas">Measured color scales</span></label><label style="display:flex;gap:8px"><input id="fvVideoTime" type="checkbox" checked><span data-fl-en="Original simulation time" data-fl-es="Tiempo original de simulación">Original simulation time</span></label><label style="display:flex;gap:8px"><input id="fvVideoAxes" type="checkbox"><span data-fl-en="Physical XYZ axes" data-fl-es="Ejes físicos XYZ">Physical XYZ axes</span></label></fieldset>'+
  '<div class="smallnote vaVideoOnly" data-fl-en="FoamLens first preloads the selected times and fixes an independent global color range for every visible viewport. All synchronized 3D views are composited into the same video. Visible views are included in video export when a valid source frame is available, in their displayed order." data-fl-es="FoamLens primero precarga los tiempos seleccionados y fija un rango de color global independiente para cada viewport visible. Todas las vistas 3D sincronizadas se componen en el mismo video. Se incluyen las vistas visibles con un frame válido, en el orden mostrado.">FoamLens first preloads the selected times and fixes an independent global color range for every visible viewport. All synchronized 3D views are composited into the same video. Visible views are included in video export when a valid source frame is available, in their displayed order.</div>'+
  '<div class="smallnote vaVideoOnly" data-fl-en="AVI (MJPEG) records without a browser video codec; files may be much larger than MP4/WebM and are limited by the 4 GiB AVI format." data-fl-es="AVI (MJPEG) graba sin códec del navegador; los archivos pueden ser mucho mayores que MP4/WebM y el formato admite hasta 4 GiB.">AVI MJPEG fallback · up to 4 GiB</div><div class="fvTimelineActions"><button class="btn primary vaVideoOnly" id="fvVideoExport" type="button" data-fl-en="Export video" data-fl-es="Exportar video">Export video</button><button class="btn soft vaVideoOnly" id="fvVideoBackground" type="button" disabled data-fl-en="Continue in background" data-fl-es="Continuar en segundo plano">Continue in background</button><button class="btn soft" id="fvVideoCancel" type="button" disabled data-fl-en="Cancel export" data-fl-es="Cancelar exportación">Cancel export</button><button class="btn soft vaVideoOnly" id="fvVideoProvenance" type="button" disabled data-fl-en="Download frame provenance JSON" data-fl-es="Descargar procedencia de frames JSON">Download frame provenance JSON</button></div><div class="extStatus" id="fvVideoStatus" role="status" aria-live="polite"></div><progress id="fvVideoProgress" class="vaVideoOnly" hidden style="width:100%;height:9px"></progress></div>';document.body.appendChild(box);document.getElementById('fvVideoClose').addEventListener('click',vaCloseDialog);box.addEventListener('cancel',e=>{e.preventDefault();vaCloseDialog()});try{flApplyBilingualText(box)}catch{}document.getElementById('fvVideoExport').addEventListener('click',vaExport);document.getElementById('fvVideoCancel').addEventListener('click',vaRequestCancel);document.getElementById('fvVideoBackground').addEventListener('click',vaHideVideoDialog);document.getElementById('fvVideoProvenance').addEventListener('click',vaDownloadProvenance); for(const id of ['fvCase','fvRegion','fvField','fvComponent'])document.getElementById(id)?.addEventListener('change',()=>setTimeout(vaRefreshTimeSelectors,0));vaExportPreferencesRestore();vaExportPreferencesBind();
  box.addEventListener('change',vaUpdateVideoSummary);
  document.getElementById('fvVideoStep').addEventListener('input',vaUpdateVideoSummary);
  document.addEventListener('foamlens-language-change',vaUpdateVideoSummary);
  const job=document.createElement('aside');job.id='fvVideoJob';job.hidden=true;
  job.style.cssText='position:fixed;right:16px;bottom:44px;z-index:1000;width:min(390px,calc(100vw - 32px));padding:12px;background:var(--panel);color:var(--text);border:1px solid var(--line);border-radius:10px;box-shadow:var(--shadow)';
  job.innerHTML='<strong data-fl-en="Scientific video export" data-fl-es="Exportación de video científico">Scientific video export</strong><div id="fvVideoJobStatus" role="status" aria-live="polite" style="margin:8px 0;overflow-wrap:anywhere"></div><progress id="fvVideoJobProgress" hidden style="width:100%;height:9px;margin-bottom:8px"></progress><div style="display:flex;flex-wrap:wrap;gap:6px"><button class="btn" id="fvVideoJobOpen" data-fl-en="Open job" data-fl-es="Abrir exportación">Open job</button><button class="btn soft" id="fvVideoJobCancel" data-fl-en="Cancel" data-fl-es="Cancelar">Cancel</button><button class="btn soft" id="fvVideoJobDismiss" data-fl-en="Dismiss" data-fl-es="Cerrar aviso">Dismiss</button></div>';
  document.body.appendChild(job);document.getElementById('fvVideoJobOpen').onclick=()=>vaOpenDialog();document.getElementById('fvVideoJobCancel').onclick=vaRequestCancel;document.getElementById('fvVideoJobDismiss').onclick=vaDismissVideoJob;
  try{flApplyBilingualText(job)}catch{}vaRefreshVideoJob();
  vaRefreshTimeSelectors();return true
}
function vaInstall(){if(vaInstallUi())return;const retry=()=>{if(vaInstallUi())return;requestAnimationFrame(retry)};requestAnimationFrame(retry)}
vaInstall();
window.FoamLensAnimationExport={openDialog:vaOpenDialog,hideDialog:vaHideVideoDialog,exportVideo:vaExport,capability:vaVideoCapability,isSaving:()=>vaPendingVideoDownloads.size>0,getSaveOutcome:()=>vaState.saveOutcome,cancel:vaRequestCancel,downloadProvenance:vaDownloadProvenance,reportDownloadOutcome:vaReportDownloadOutcome,getLastProvenance:()=>vaState.lastExportProvenance,frameEvidence:vaFrameEvidence,refresh:vaRefreshTimeSelectors,descriptorList:vaDescriptorList,isExporting:()=>vaState.exporting,getPhase:()=>vaState.phase,restorePreferences:vaExportPreferencesRestore,bindPreferences:vaExportPreferencesBind,savePreferences:vaExportPreferencesSave};
