/* FoamLens Granada Grande #177 G6: real-source export dock and fail-closed empty-export actions. */
(function(){
'use strict';
const ACTIONS=[
 ['flRaExportPng','plot','PNG'],
 ['flRaExportSvg','plot','SVG'],
 ['flRaExportCsv','plot','CSV'],
 ['flRaExportThesis','plot','Thesis'],
 ['flRaExportMulti','multi','Multi-panel'],
 ['flRaExportFrames','frames','Original PNG sequence'],
 ['flRaVerifyFrames','verify','Verify scientific ZIP'],
 ['flRaExportVideo','video','3D video']
];
const s={installed:false,scheduled:false,owned:new Set(),lastRequested:null};
const $=id=>document.getElementById(id);
const ui=(a,b)=>{try{return typeof flUi==='function'?flUi(a,b):($('language')?.value==='es'?b:a)}catch{return a}};
function active(){return !!$('flRibbonPanel-export')?.classList.contains('active')}
function mode(){return document.body.classList.contains('appMode-field')?'field':document.body.classList.contains('appMode-analysis')?'analysis':
 document.body.classList.contains('appMode-data')?'data':'other'}
// The same decimal/finite-source predicate used for scientific series JSON
// and CSV. Number(false), Number(null), hex and empty cells are NOT readings.
const scientificNumber=value=>{
 if(typeof value==='number')return Number.isFinite(value)?value:null;
 if(typeof value!=='string'||!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value.trim()))return null;
 const number=Number(value);return Number.isFinite(number)?number:null
};
const numericSeries=value=>Array.isArray(value)||(ArrayBuffer.isView(value)&&typeof value.length==='number')?value:[];
function finiteSeries(data){
 const t=numericSeries(data?.t),y=numericSeries(data?.y);
 for(let i=0;i<Math.min(t.length,y.length);i++){
  const x=scientificNumber(t[i]),value=scientificNumber(y[i]);
  if(x===null||value===null)continue;
  // foamLog iteration sources must be real nonnegative integer ordinals,
  // never fractional/negative/oversized "time" samples in the export dock.
  if(data?.derivedKind==='log_evolution'&&(!Number.isSafeInteger(x)||x<0))continue;
  return true
 }
 return false
}
function plots(){
 if(!['data','analysis'].includes(mode()))return[];
 if(!['timeseries','profile','log'].includes(typeof currentDataView==='string'?currentDataView:''))return[];
 try{const a=typeof visibleCurrentSeries==='function'?visibleCurrentSeries():[];
 return(Array.isArray(a)?a:[]).filter(finiteSeries)}catch{return[]}
}
function fieldSource(d){
 if(!d||!d.canvasId||d.type==='plot'||!String(d.caseName||'').trim()||!String(d.fieldName||'').trim())return false;
 if(!d.range?.valid)return false;
 const min=scientificNumber(d.range.min),max=scientificNumber(d.range.max),time=scientificNumber(d.time);
 if(min===null||max===null||min>max||time===null)return false;
 const canvas=$(d.canvasId),vp=canvas?.closest?.('.fvViewport');
 return !!canvas&&Number(canvas.width)>0&&Number(canvas.height)>0&&!canvas.classList?.contains('hidden')&&
   !vp?.classList?.contains('hidden')
}
function fields(){
 if(mode()!=='field')return[];
 try{const a=window.FoamLensMultiPanelExport?.getSources?.()||[];
 return (Array.isArray(a)?a:[]).filter(fieldSource)}catch{return[]}
}
// Read the same original, ordered physical-time domain as the actual video
// and PNG exporters. Never silently remove invalid/duplicate timestamps and
// then claim the source is exportable with remapped sample indices.
function timeCatalog(){
 if(mode()!=='field')return{valid:false,values:[],count:0,reason:'no-physical-timeline'};
 try{
  const g=typeof fvCurrentFieldGroup==='function'?fvCurrentFieldGroup():null;
  const original=g?.times;
  if(!original||typeof original.length!=='number'||original.length===0)
   return{valid:false,values:[],count:0,reason:'no-physical-timeline'};
  const resolve=window.FoamLensRegionScene?.physicalTime;
  const values=Array.from(original,raw=>{
   // Malformed source filenames (hex, booleans, empty) are not OpenFOAM
   // physical-time samples even if another parser coerces them to zero.
   if(scientificNumber(raw)===null)return NaN;
   const physical=typeof resolve==='function'?resolve(raw):raw;
   const normalized=scientificNumber(physical);
   return normalized===null?NaN:normalized
  }).sort((a,b)=>a-b);
  if(values.some((time,index)=>!Number.isFinite(time)||(index>0&&time<=values[index-1])))
   return{valid:false,values:[],count:original.length,reason:'invalid-physical-timeline'};
  return{valid:true,values,count:values.length,reason:'real-physical-timeline'}
 }catch{return{valid:false,values:[],count:0,reason:'invalid-physical-timeline'}}
}
function videoAvailability(){
 const api=window.FoamLensAnimationExport;
 try{
  if(typeof api?.exportVideo==='function'&&typeof api?.isExporting==='function'&&
     typeof api?.capability==='function'&&typeof api?.isSaving==='function'){
   const result=api.capability($('fvVideoFormat')?.value||'auto');
   return {available:result?.available===true,backend:result?.backend?.kind||null,saving:api.isSaving()}
  }
 }catch{}
 return {available:false,backend:null,saving:false}
}
function inspect(){
 const sourcePlots=plots(),sourceFields=fields(),catalog=timeCatalog(),physicalTimes=catalog.values;
 const p=sourcePlots.length>0,f=sourceFields.length>0,m=p||f;
 let movieBusy=false;try{movieBusy=!!window.FoamLensAnimationExport?.isExporting?.()}catch{movieBusy=true}
 const nativeFrames=window.FoamLensScientificFrames;
 const hasFrames=typeof nativeFrames?.exportFrames==='function'&&!!$('fvVideoFrames');
 const figureVerifier=window.FoamLensMultiPanelExport;
 const hasVerifier=typeof figureVerifier?.verifyScientificZips==='function'&&
  typeof figureVerifier?.openScientificVerifier==='function'&&!!$('meZipAuditInput');
 let frameBusy=false,busyKnown=false;
 try{if(typeof nativeFrames?.isBusy==='function'){
  frameBusy=!!nativeFrames.isBusy();busyKnown=true
 }}catch{frameBusy=true}
 let multiBusy=false;
 try{multiBusy=!!window.FoamLensMultiPanelExport?.isBusy?.()}catch{multiBusy=true}
 const busy=movieBusy||frameBusy||multiBusy;
 // Original PNG frames use exact physical times, never MediaRecorder codecs.
 // Downloaded ZIP verification is valid without any currently loaded case.
 const frames=f&&catalog.valid&&hasFrames&&busyKnown&&!busy;
 // An absent optional animation module cannot be encoding. An existing one
 // without an authoritative busy API remains unknown and fails closed.
 const verify=hasVerifier&&(busyKnown||nativeFrames==null)&&!busy;
 const encoder=videoAvailability(),video=f&&catalog.valid&&encoder.available&&!encoder.saving&&!busy;
 return{
  schema:'foamlens-granada-native-export-preflight-v1',
  mode:mode(),view:typeof currentDataView==='string'?currentDataView:'',
  plotSeries:sourcePlots.length,fieldViews:sourceFields.length,physicalTimes:physicalTimes.length,
  physicalTimeSourceCount:catalog.count,physicalTimelineValid:catalog.valid,
  dimensions:[...new Set(sourcePlots.map(x=>String(x.field?.dimensions||x.dimensions||'').trim()).filter(Boolean))],
  cases:[...new Set(sourcePlots.map(x=>String(x.caseName||'').trim()).concat(sourceFields.map(x=>String(x.caseName||'').trim())).filter(Boolean))].length,
  hasEncoder:encoder.available,videoBackend:encoder.backend,busy,readiness:{
   plot:{ready:p&&!busy,reason:!p?'no-finite-visible-series':busy?'export-or-audit-in-progress':'real-visible-series'},
   multi:{ready:m&&!busy,reason:!m?'no-visible-series-or-3d-source':busy?'export-or-audit-in-progress':'real-source'},
   frames:{ready:frames,reason:!f?'no-3d-source':!catalog.valid?catalog.reason:
     !hasFrames||!busyKnown?'scientific-png-exporter-unavailable':busy?'export-or-audit-in-progress':'original-png-physical-times'},
   verify:{ready:verify,reason:!hasVerifier||!busyKnown?'scientific-zip-auditor-unavailable':
     busy?'export-or-audit-in-progress':'local-original-zip-verification'},
   video:{ready:video,reason:!f?'no-3d-source':!catalog.valid?catalog.reason:encoder.saving?'video-save-pending':!encoder.available?'no-video-encoder':busy?'encoding-in-progress':'real-3d-timeline'}
  },generatedData:false
 }
}
function unlock(){
 for(const id of s.owned){const b=$(id);if(b)b.disabled=false}
 s.owned.clear()
}
function guard(button,ready){
 if(!button)return;
 if(!ready){
  if(!button.disabled){button.disabled=true;s.owned.add(button.id)}
 }else if(s.owned.has(button.id)){
  button.disabled=false;s.owned.delete(button.id)
 }
}
function update(){
 if(!s.installed)return;
 if(!active()){unlock();return}
 const r=inspect(),title=$('flG6Heading'),summary=$('flG6Sources'),note=$('flG6Note'),dimensions=$('flG6Dimensions'),last=$('flG6Last');
 if(title)title.textContent=ui('Export details · source readiness','Exportación · detalles de fuentes');
 if(summary)summary.textContent=ui('Workspace: ','Espacio: ')+r.mode+
  ' · '+ui('finite plot series: ','series con puntos finitos: ')+r.plotSeries+
  ' · '+ui('3D sources: ','fuentes 3D: ')+r.fieldViews+
  ' · '+ui('cases: ','casos: ')+r.cases+' · '+ui('physical times: ','tiempos físicos: ')+r.physicalTimes+
  (r.readiness.video.reason==='invalid-physical-timeline'?' · '+ui('INVALID source timestamps (duplicate or missing)','Tiempos de origen INVÁLIDOS (duplicados o faltantes)'):'');
 if(note)note.textContent=ui('These are the original FoamLens export commands. Opening this tab NEVER generates or downloads a file.',
   'Estos son los comandos originales de FoamLens. Abrir esta pestaña NUNCA genera ni descarga archivos.');
 if(dimensions)dimensions.textContent=r.dimensions.length?
  ui('Original dimensions: ','Dimensiones originales: ')+r.dimensions.join(' | '):
  ui('No original plot dimensions available.','Sin dimensiones originales de la gráfica.');
 if(last)last.textContent=s.lastRequested?
  ui('Original command requested: ','Se solicitó comando original: ')+s.lastRequested+
  ui(' · Download not verified',' · Descarga no verificada'):
  ui('No exports requested in this session.','No se han solicitado exportaciones en esta sesión.');
 const change=$('flG6VideoFormat');
 if(change){
  change.hidden=r.readiness.video.reason!=='no-video-encoder'||r.busy||!$('fvVideoFormat');
  change.textContent=ui('Change video format','Cambiar formato de video')
 }
 for(const [id,type,label] of ACTIONS){
  const button=$(id),p=r.readiness[type],status=$('flG6-'+id);
  guard(button,p.ready);
  if(button){button.title=p.ready?ui('Original native exporter','Exportador original'):
    ui('Unavailable: ','No disponible: ')+p.reason;
   button.setAttribute('aria-describedby','flG6-'+id)}
  if(status)status.textContent=label+' · '+(p.ready?ui('Ready','Listo'):ui('Unavailable','No disponible'))+
    (type==='video'&&p.ready&&r.videoBackend==='avi'?' · AVI (MJPEG)':
     p.ready?'':' · '+(p.reason==='no-video-encoder'?ui('Format unavailable','Formato no disponible'):
      p.reason==='video-save-pending'?ui('Saving video','Guardando video'):p.reason))
 }
}
function schedule(){if(s.scheduled)return;s.scheduled=true;requestAnimationFrame(()=>{s.scheduled=false;update()})}
function audit(){const p=inspect();return{...p,actions:ACTIONS.map(([id,type])=>({
 id,sourceReady:p.readiness[type].ready,nativeButton:!!$(id),disabled:!!$(id)?.disabled,
 disabledByG6:s.owned.has(id)})),lastRequested:s.lastRequested,downloadConfirmed:false,
 physicalWindowsValidation:'NOT VERIFIED',scientificValidity:'NOT CERTIFIED'}}
function install(){
 const ribbon=$('flRibbonPanel-export');if(s.installed)return true;
 if(!ribbon||!$('flRaExportPng')||!$('flRaExportVideo'))return false;
 const style=document.createElement('style');style.id='flG6Style';
 style.textContent=[
 'body.flRibbonReady #flRibbonPanel-export.active{display:flex;flex-wrap:wrap;align-items:stretch;row-gap:5px;overflow:visible;padding-bottom:8px}',
 'body.flRibbonReady #flRibbonPanel-export.active>.flRibbonGroup{flex:1 1 auto;min-width:0}',
 'body.flRibbonReady #flRibbonPanel-export.active .flRibbonActions{flex-wrap:wrap;row-gap:4px}',
 '#flG6Dock{width:100%;flex:1 1 100%;box-sizing:border-box;background:var(--panel2);border:1px solid var(--line);border-radius:9px;padding:6px 10px;color:var(--text)}#flG6Heading{cursor:pointer}#flG6Dock[open] .flG6Details{display:grid;grid-template-columns:minmax(0,1fr) minmax(220px,.65fr);gap:10px;max-height:26vh;overflow:auto}',
 '#flG6Heading{font-size:var(--fl-ui-control,13px);font-weight:700;margin:0 0 5px}',
 '#flG6Sources,#flG6Note,#flG6Dimensions,#flG6Last{font-size:var(--fl-ui-secondary,12px);line-height:1.5;color:var(--muted);margin:4px 0;overflow-wrap:anywhere}',
 '#flG6States{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}',
 '.flG6State{padding:6px 8px;min-width:0;font-size:var(--fl-ui-secondary,12px);color:var(--muted);background:var(--panel);border:1px solid var(--line);border-radius:8px;overflow-wrap:anywhere}',
 '#flRibbonPanel-export .flRibbonAction:disabled{opacity:.46;cursor:not-allowed}',
 '#flRibbonPanel-export .flRibbonAction:focus-visible{outline:2px solid var(--accent);outline-offset:2px}',
 '@media(max-width:1050px){#flG6Dock[open] .flG6Details{grid-template-columns:1fr}}',
 '@media(max-width:470px){#flG6Dock{padding:7px}#flG6States{grid-template-columns:1fr}}'
 ].join('\n');
 document.head.appendChild(style);
 const dock=document.createElement('details');dock.id='flG6Dock';dock.setAttribute('aria-label','Real source export readiness');
 const heading=document.createElement('summary');heading.id='flG6Heading';dock.appendChild(heading);
 const details=document.createElement('div');details.className='flG6Details';
 const left=document.createElement('div'),right=document.createElement('div');right.id='flG6States';
 for(const id of ['flG6Sources','flG6Note','flG6Dimensions','flG6Last']){
  const element=document.createElement(id==='flG6Heading'?'h3':'p');element.id=id;
  if(id==='flG6Sources'||id==='flG6Last')element.setAttribute('role','status');left.appendChild(element)
 }
 for(const [id] of ACTIONS){const n=document.createElement('p');n.id='flG6-'+id;
  n.className='flG6State';right.appendChild(n)}
 const change=document.createElement('button');change.type='button';change.id='flG6VideoFormat';
 change.className='btn soft';change.hidden=true;
 change.addEventListener('click',()=>{if(!change.hidden&&typeof flRibbonOpenScientificFrames==='function')
   flRibbonOpenScientificFrames('fvVideoFormat')});
 right.appendChild(change);
 details.appendChild(left);details.appendChild(right);dock.appendChild(details);ribbon.appendChild(dock);
 // Original Ribbon flRibbonBind() calls stopPropagation(), so document click
 // listeners cannot reliably audit an export request. Register a capturing
 // handler on the ORIGINAL native button before its bubble listener runs.
 for(const [id] of ACTIONS){
  const native=$(id);
  native?.addEventListener('click',()=>{
   if(!native.disabled){s.lastRequested=id;schedule()}
  },true)
 }
 document.addEventListener('click',schedule);
 for(const name of ['change','foamlens-language-change','foamlens-plot-state-change',
  'foamlens-field-view-change','foamlens-case-imported','foamlens-session-restored']){
   document.addEventListener(name,schedule)
 }
 new MutationObserver(schedule).observe(document.body,{attributes:true,attributeFilter:['class']});
 const list=$('seriesList');if(list)new MutationObserver(schedule).observe(list,{childList:true});
 s.installed=true;
 window.FoamLensGranadaExport={inspect,refresh:schedule,audit};
 update();return true
}
if(!install()){
 const obs=new MutationObserver(()=>{if(install())obs.disconnect()});
 obs.observe(document.documentElement,{childList:true,subtree:true})
}
})();
