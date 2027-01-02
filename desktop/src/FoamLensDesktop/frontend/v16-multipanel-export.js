/* FoamLens Desktop v1.4.9 — thesis/paper multi-panel scientific figure export. */
const meState={open:false,lastSources:[]};
function meUi(en,es){try{return flUi(en,es)}catch{return en}}
function meFmt(v){
 // Number(null/''/false) is not evidence of a measured physical zero.
 const n=typeof v==='number'?v:typeof v==='string'&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(v.trim())?Number(v):NaN;
 if(!Number.isFinite(n))return '—';
 try{return fvFmt(n)}catch{return String(n)}
}
function meSafe(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function mePreset(){
  const key=document.getElementById('mePreset')?.value||'thesis';
  return meFigurePreset(key,document.getElementById('meCustomWidth')?.value,document.getElementById('meCustomHeight')?.value)
}
/* FOAMLENS_HD_PHOTO_CORE_START */
// Temporary 2D raster allocation budget (256 MiB of raw RGBA per canvas),
// not a limit on source meshes, fields or physical measurements. 8K fits.
function meFigureSize(w,h){
 const number=v=>typeof v==='number'?v:typeof v==='string'&&/^\d+$/.test(v.trim())?Number(v):NaN;
 w=number(w);h=number(h);
 if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<2||h<2)throw Error('Enter whole positive figure dimensions in pixels');
 if(w>32767||h>32767||w*h>67108864)throw Error('Figure exceeds the 2D raster allocation safety budget (256 MiB RGBA); choose smaller dimensions or export panels separately');
 return {w,h}
}
function meFigurePreset(key,w,h){
 const presets={thesis:[2400,1600,'Thesis'],'thesis-hires':[3200,2000,'Thesis Hi-Res'],paper:[2400,1800,'Paper'],presentation:[1920,1080,'Presentation'],'4k':[3840,2160,'4K'],'8k':[7680,4320,'8K']};
 if(key==='custom')return {key,...meFigureSize(w,h),label:'Custom'};
 const selected=Object.prototype.hasOwnProperty.call(presets,key)?presets[key]:presets.thesis;
 return {key:Object.prototype.hasOwnProperty.call(presets,key)?key:'thesis',w:selected[0],h:selected[1],label:selected[2]}
}
function meOrderVisibleSources(sources,resolve){
 return sources.map((s,index)=>({s,index,node:resolve(s.canvasId)})).sort((a,b)=>{
  if(a.s.type==='plot'||b.s.type==='plot')return a.s.type===b.s.type?a.index-b.index:a.s.type==='plot'?1:-1;
  const relation=a.node?.compareDocumentPosition?.(b.node)||0;
  if(relation&1)return a.index-b.index;
  return relation&4?-1:relation&2?1:a.index-b.index
 }).map(x=>x.s)
}

function mePhotoKey(view){
 if(view==='A')return 'primary';if(view==='B')return 'view2';if(view==='Δ')return 'difference';
 return /^\d+$/.test(String(view))&&Number(view)>=3?'view'+view:null
}
function mePhotoDimensions(longEdge,aspect,limits){
 if(!Number.isSafeInteger(longEdge)||longEdge<2||!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid image size or aspect');
 const width=aspect>=1?longEdge:Math.round(longEdge*aspect),height=aspect>=1?Math.round(longEdge/aspect):longEdge;
 if(width<2||height<2||!limits||!Number.isFinite(limits.width)||!Number.isFinite(limits.height)||width>limits.width||height>limits.height)
  throw Error('Requested image exceeds GPU viewport capability; select a smaller long edge');
 meFigureSize(width,height);
 return {width,height}
}
// Fit the live viewport inside the figure body, not the other way around.
// Keep the same projection aspect, with at most one pixel of raster rounding.
function meFitViewport(boxWidth,boxHeight,aspect){
 if(!Number.isFinite(boxWidth)||!Number.isFinite(boxHeight)||!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid panel viewport aspect or size');
 const maxW=Math.floor(boxWidth),maxH=Math.floor(boxHeight);
 if(!Number.isSafeInteger(maxW)||!Number.isSafeInteger(maxH)||maxW<2||maxH<2)throw Error('Figure panel is too small');
 const widthLimited=maxW/maxH<=aspect;
 const width=widthLimited?maxW:Math.min(maxW,Math.floor(maxH*aspect));
 const height=widthLimited?Math.min(maxH,Math.floor(maxW/aspect)):maxH;
 if(width<2||height<2)throw Error('Viewport cannot fit this panel; select a larger figure or another layout');
 return {width,height}
}
function mePhotoRaster({src,gl,render,restore,create},size,background){
 if(!src||!gl||gl.isContextLost?.())throw Error('WebGL source unavailable');
 if(!['white','black','transparent'].includes(background))throw Error('Invalid background');
 const oldW=src.width,oldH=src.height;let result,problem=null;
 try{
  const rendered=render(size.width,size.height);
  if(rendered!==src||src.width!==size.width||src.height!==size.height||gl.drawingBufferWidth!==size.width||gl.drawingBufferHeight!==size.height||gl.isContextLost?.())throw Error('Exact GPU rerender unavailable; no upscaled screenshot exported');
  const out=create();result=out;out.width=size.width;out.height=size.height;
  const ctx=out.getContext('2d');if(!ctx||out.width!==size.width||out.height!==size.height)throw Error('PNG allocation failed');
  if(background!=='transparent'){ctx.fillStyle=background==='white'?'#ffffff':'#000000';ctx.fillRect(0,0,size.width,size.height)}
  // Copy synchronously before playback or ResizeObserver repaints the source.
  ctx.drawImage(src,0,0);result=out
 }catch(e){problem=e}
 finally{
  try{restore(oldW,oldH);if(src.width!==oldW||src.height!==oldH||gl.drawingBufferWidth!==oldW||gl.drawingBufferHeight!==oldH||gl.isContextLost?.())throw Error('Viewport restoration failed')}
  catch(e){problem=problem?new Error(problem.message+'; '+e.message):e}
 }
 if(problem){if(result){result.width=1;result.height=1}throw problem}return result
}
function mePhotoOptions(options={}){
 return {scale:options?.scale===true,time:options?.time===true,axes:options?.axes===true}
}
function mePhotoPaintRange(receipt,mesh,values){
 if(!receipt||receipt.mesh!==mesh||receipt.values!==values||!receipt.range?.valid||
    !Number.isFinite(receipt.range.min)||!Number.isFinite(receipt.range.max)||receipt.range.max<receipt.range.min||
    !['viridis','turbo','coolwarm'].includes(receipt.palette))throw Error('Rendered field color range unavailable; refresh the selected frame before exporting a scale');
 return {min:receipt.range.min,max:receipt.range.max,palette:receipt.palette}
}
function mePhotoLayout(size,count,flags){
 const {width,height}=size,short=Math.min(width,height);
 if((flags.scale||flags.time||flags.axes)&&short<160)throw Error('Select a larger image for readable annotations');
 const scale=short/600,w=width/scale,h=height/scale,pad=12;
 const cols=Math.max(1,Math.min(count||1,Math.floor((w-pad)/(240+pad))));
 const rows=Math.ceil(count/cols),cardW=(w-pad*(cols+1))/cols,cardH=77;
 if(rows&&(rows*cardH+(rows+1)*pad>h*.48||cardW<175))throw Error('Too many visible field scales for this aspect ratio; hide unused regions or enlarge the view');
 return {scale,w,h,pad,cols,rows,cardW,cardH}
}
function mePhotoLegendText(ctx,text,x,y,maxWidth){
 const value=String(text);const width=ctx.measureText(value).width;
 if(width<=maxWidth){ctx.fillText(value,x,y);return}
 // Preserve complete labels rather than silently truncating scientific identity.
 const current=ctx.font,match=current.match(/(\d+(?:\.\d+)?)px/),font=match?Number(match[1]):14;
 const smaller=font*maxWidth/Math.max(1,width);
 if(smaller<9)throw Error('Field label is too long for this photo; enlarge the view or hide unused regions');
 ctx.font=current.replace(match[0],smaller+'px');ctx.fillText(value,x,y);ctx.font=current
}
function mePhotoDrawLabels(canvas,layout,flags,descriptor,legends){
 if(!flags.scale&&!flags.time)return;
 const ctx=canvas.getContext('2d'),{scale,w,h,pad,cols,cardW,cardH}=layout;
 ctx.save();try{
 ctx.scale(scale,scale);ctx.textBaseline='top';ctx.textAlign='left';
 const card=(x,y,width,height)=>{ctx.fillStyle='rgba(12,24,38,0.92)';ctx.fillRect(x,y,width,height);ctx.strokeStyle='#9cb4c9';ctx.lineWidth=.65;ctx.strokeRect(x,y,width,height);ctx.fillStyle='#ffffff'};
 if(flags.time){
   if(!Number.isFinite(descriptor.time))throw Error('Physical time unavailable');
   const label='t = '+String(descriptor.time)+' s';ctx.font='600 17px Arial';
   const tw=ctx.measureText(label).width+24;if(tw>w-2*pad)throw Error('Physical time label does not fit');
   card(pad,pad,tw,34);ctx.fillText(label,pad+12,pad+8)
 }
 if(flags.scale){
   for(let i=0;i<legends.length;i++){
    const d=legends[i],x=pad+(i%cols)*(cardW+pad),y=h-pad-layout.rows*cardH-(layout.rows-1)*pad+Math.floor(i/cols)*(cardH+pad);
    card(x,y,cardW,cardH);ctx.font='600 13px Arial';
    const title=[d.region,d.field,d.component&&d.component!=='value'?d.component:'',d.unit?'['+d.unit+']':''].filter(Boolean).join(' · ');
    mePhotoLegendText(ctx,title,x+9,y+7,cardW-18);
    ctx.font='12px Arial';
    const line=flags.time&&d.time!==descriptor.time?'t = '+String(d.time)+' s':'';
    if(line)mePhotoLegendText(ctx,line,x+9,y+22,cardW-18);
    const left=x+9,right=x+cardW-9,barY=y+39;
    if(d.min===d.max){
      ctx.fillStyle='rgb('+d.uniformRgb.map(v=>Math.round(v*255)).join(',')+')';ctx.fillRect(left,barY,Math.min(44,right-left),12);
      ctx.fillStyle='#fff';mePhotoLegendText(ctx,'= '+String(d.min),left+50,barY,right-left-50)
    }else{
      const grad=ctx.createLinearGradient(left,barY,right,barY);
      for(const [at,rgb] of d.stops)grad.addColorStop(at,'rgb('+rgb.map(v=>Math.round(v*255)).join(',')+')');
      ctx.fillStyle=grad;ctx.fillRect(left,barY,right-left,12);
      ctx.fillStyle='#fff';const lo=String(d.min),hi=String(d.max);
      mePhotoLegendText(ctx,lo,left,y+57,(right-left)/2-3);
      ctx.textAlign='right';mePhotoLegendText(ctx,hi,right,y+57,(right-left)/2-3);ctx.textAlign='left'
    }
   }
 }
 }finally{ctx.restore()}
}
/* FOAMLENS_HD_PHOTO_CORE_END */
function mePhotoLegend(region,field,component,parsed,time,paint,unitOverride=null){
 if(!Number.isFinite(time)||!Number.isFinite(paint.min)||!Number.isFinite(paint.max)||paint.max<paint.min)throw Error('Measured scale unavailable');
 return {region:String(region||''),field:String(field||''),component:String(component||''),
  unit:unitOverride??(parsed?.dimensions&&typeof pmUnitFromDimensions==='function'?pmUnitFromDimensions(parsed.dimensions):''),
  time,min:paint.min,max:paint.max,palette:paint.palette,stops:fvPaletteStops(paint.palette),
  uniformRgb:fvColorMap(paint.min,paint.min,paint.max,paint.palette)}
}
function mePhotoLegends(key,state,descriptor){
 if(key==='difference')return [mePhotoLegend('',descriptor.fieldName,descriptor.component,state.fieldParsed,descriptor.time,
  {min:state.differenceRange.min,max:state.differenceRange.max,palette:state.differenceMode==='absolute'?'turbo':'coolwarm'},
  state.differenceMode==='percent'?'%':null)];
 const primary=key==='primary',scene=primary?fvRegionScene:fcPhysicalFor(state),out=[];
 const visible=primary?fvRegionPrimaryVisible():scene.choices.get(state.region||'')?.visible!==false;
 if(visible)out.push(mePhotoLegend(state.region,descriptor.fieldName,descriptor.component,state.fieldParsed,descriptor.time,
  mePhotoPaintRange(state.renderer?.photoPaint,state.mesh,state.fieldValues)));
 for(const [region,layer] of scene.layers){
  const choice=scene.choices.get(region);
  if(region===state.region||!choice?.visible||!layer?.mesh||layer.geometryOnly||!layer.colored)continue;
  const range=layer.paintRange;if(!range?.valid||!Number.isFinite(range.min)||!Number.isFinite(range.max)||!Number.isFinite(layer.sourceTime))throw Error('Visible measured region has no valid color scale');
  out.push(mePhotoLegend(region,layer.field,choice.component,layer.parsed,layer.sourceTime,{min:range.min,max:range.max,palette:fvRegionPalette(choice)}))
 }
 if(!out.length)throw Error('No visible measured field scale; disable color scale or show a measured region');
 return out
}
function mePhotoAxesMarkup(key,state,size,layout){
 const primary=key==='primary',difference=key==='difference';
 const bounds=primary?fvPhysicalBoundsForScene():difference?fvRegionUnionBounds([fvState.mesh]):fcPhysicalBoundsFor(state);
 if(!bounds)throw Error('Physical mesh axes unavailable');
 const matrix=primary?fvMvp(size):difference?fcDifferenceMvp(size):key==='view2'?fcMvp(size):fcExtraMvp(state,size);
 const markup=fvPhysicalAxesMarkup(bounds,matrix,layout.w,layout.h,layout.w);
 if(!markup)throw Error('Physical axes unavailable for this camera');
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+size.width+'" height="'+size.height+'" viewBox="0 0 '+layout.w+' '+layout.h+'" font-family="Arial,sans-serif">'+markup+'</svg>'
}
async function mePhotoDrawAxes(canvas,markup,timeoutMs=120000){
 // The same rasterizer serves PNG, panel figures and video. A stalled
 // browser callback must release the job instead of holding its source.
 const url=URL.createObjectURL(new Blob([markup],{type:'image/svg+xml;charset=utf-8'}));
 let image=null,timer;
 try{
  image=new Image();
  await new Promise((resolve,reject)=>{
   timer=setTimeout(()=>reject(Error('Physical axes rasterization timed out; retry the scientific export')),timeoutMs);
   image.onload=resolve;image.onerror=()=>reject(Error('Physical axes rasterization failed'));image.src=url
  });
  const context=canvas.getContext('2d');if(!context)throw Error('Physical axes raster canvas unavailable');
  context.drawImage(image,0,0,canvas.width,canvas.height)
 }finally{
  clearTimeout(timer);
  if(image){image.onload=null;image.onerror=null;try{image.removeAttribute('src')}catch{}}
  URL.revokeObjectURL(url)
 }
}
function mePhotoSource(view,exportViewportSizes=null){
 const key=mePhotoKey(view),primary=key==='primary',diff=key==='difference';
 if(!key||typeof fvState==='undefined'||typeof fcState==='undefined')throw Error(meUi('3D view unavailable','Vista 3D no disponible'));
 const state=primary?fvState:diff||key==='view2'?fcState:fcExtraViews.find(x=>'view'+x.id===key);
 if(!state||state._fvFrameHold||state._fvGroupHold||state._fcFrameHold||state._fcGroupHold||diff&&(fvState._fvFrameHold||fvState._fvGroupHold))throw Error(meUi('Wait for the original field frame to finish loading','Espera a que termine de cargar el campo original'));
 const descriptor=primary?window.FoamLensFieldView?.getVideoDescriptor?.():window.FoamLensFieldCompare?.getVideoDescriptors?.().find(v=>v.key===key);
 if(!descriptor||!descriptor.caseName||!descriptor.fieldName||!Number.isFinite(descriptor.time)||!state.mesh||!state.fieldValues?.length)throw Error(meUi('Load a valid original field and time first','Carga primero un campo y tiempo originales válidos'));
 // A, B, C and D must all agree with the currently displayed original
 // OpenFOAM source selection. A-only checks used to permit stale B/C/D HD
 // figures after changing their cases/regions/field associations.
 const requireOwner=(owner,prefix)=>{
  if(!owner)return;
  for(const [suffix,value] of [['Case',owner.caseId],['Region',owner.region],['Field',owner.fieldName],['Component',owner.component]]){
   const element=document.getElementById(prefix+suffix);
   if(element&&String(element.value)!==String(value??''))
    throw Error(meUi('Source selection changed; wait for the current frame',
      'La fuente cambió; espera el frame actual'))
  }
  const association=document.getElementById(prefix+'Field')?.selectedOptions?.[0]?.dataset?.storage;
  const actual=owner.fieldStorage??owner.storage??'';
  if(association&&association!==actual)throw Error(meUi('Source association changed','Cambió la asociación del campo'));
  if(owner.vectorPending===true)throw Error(meUi(
    'Vector overlay is still loading; capture after the original source settles',
    'La superposición vectorial sigue cargando; captura cuando se estabilice la fuente original'));
  const r=owner.renderer;
  if(r&&((Number(r.vectorCount)||0)>0||(Number(r.lineCount)||0)>0)){
   const chosen=document.getElementById(prefix==='fv'?'fvVector':prefix==='fc'?'fcVector':prefix+'Vector')?.value||'';
   const original=owner.vectorSource||owner.vectorName||'';
   const time=owner.vectorSync?.time??owner.vectorTime;
   if(!owner.vectorValues||!Number.isFinite(time)||time!==owner.time||(chosen&&chosen!==original))
    throw Error(meUi('Visible vector does not match the selected source or physical time',
      'El vector visible no corresponde a la fuente o tiempo físico seleccionado'))
  }
 };
 if(primary)requireOwner(state,'fv');
 else if(diff){requireOwner(fvState,'fv');requireOwner(fcState,'fc')}
 else requireOwner(state,key==='view2'?'fc':'fcExtra'+state.id);
 const src=document.getElementById(descriptor.canvasId),gl=(diff?state.differenceRenderer:state.renderer)?.gl,rect=src?.getBoundingClientRect();
 const frozen=exportViewportSizes?.[key],aspect=frozen?frozen.width/frozen.height:rect?.width/rect?.height;
 if(!gl||!Number.isFinite(aspect)||aspect<=0||gl.isContextLost?.())throw Error(meUi('Open the selected 3D viewport first','Abre primero la vista 3D seleccionada'));
 const vp=gl.getParameter(gl.MAX_VIEWPORT_DIMS),rb=gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),tx=gl.getParameter(gl.MAX_TEXTURE_SIZE);
 const limits={width:Math.min(vp[0],rb,tx),height:Math.min(vp[1],rb,tx)};
 const draw=(width,height)=>{
  if(primary){(fvRender.__fcBase||fvRender)({width,height});return src}
  return window.FoamLensFieldCompare.renderAtSize(key,width,height)
 };
 return {key,state,descriptor,src,gl,aspect,limits,render:draw,restore:draw,create:()=>document.createElement('canvas')}
}
let mePhotoView=null,mePhotoBusy=false,mePhotoPreviewSeq=0,mePhotoPreviewUrl=null;
function mePhotoStatus(message,error=false){const el=document.getElementById('mePhotoStatus');if(el){el.textContent=message;el.classList.toggle('error',error)}}
// Original-source scientific preview. Never enlarge a low-res frame for HD export.
function mePhotoPreviewInputs(){
 return JSON.stringify(['mePhotoEdge','mePhotoBackground','mePhotoPrintDpi','mePhotoScale',
  'mePhotoTime','mePhotoAxes','mePhotoArchive'].map(id=>{
  const el=document.getElementById(id);return [id,el?.value??null,el?.checked===true]
 }))
}
function mePhotoInvalidatePreview(){
 mePhotoPreviewSeq++;
 if(mePhotoPreviewUrl){URL.revokeObjectURL(mePhotoPreviewUrl);mePhotoPreviewUrl=null}
 const image=document.getElementById('mePhotoPreviewImage');
 if(image){image.onload=null;image.onerror=null;image.removeAttribute('src');image.hidden=true}
 const caption=document.getElementById('mePhotoPreviewStatus');
 if(caption)caption.textContent=''
}
async function mePreviewPhoto(){
 if(meScientificTransactionBusy()||meOtherScientificBusy())return;
 const dialog=document.getElementById('mePhotoDialog'),button=document.getElementById('mePhotoPreviewButton');
 if(!dialog?.open||!button)return;
 mePhotoInvalidatePreview();
 const seq=mePhotoPreviewSeq,view=mePhotoView,inputs=mePhotoPreviewInputs(),
  image=document.getElementById('mePhotoPreviewImage'),
  caption=document.getElementById('mePhotoPreviewStatus');
 if(!image||!caption)return;
 mePhotoBusy=true;button.disabled=true;
 meRefreshScientificRibbon();
 const save=document.getElementById('mePhotoSave');if(save)save.disabled=true;
 try{
  const source=mePhotoSource(view),requested=Number(document.getElementById('mePhotoEdge').value),
   target=mePhotoDimensions(requested,source.aspect,source.limits),
   edge=Math.min(requested,960,source.limits.width,source.limits.height);
  const options={scale:document.getElementById('mePhotoScale')?.checked===true,
    time:document.getElementById('mePhotoTime')?.checked===true,
    axes:document.getElementById('mePhotoAxes')?.checked===true};
  caption.textContent=meUi('Rendering original-source preview…','Renderizando vista previa de la fuente original…');
  const capture=await meCapturePhoto(view,edge,document.getElementById('mePhotoBackground').value,options);
  if(seq!==mePhotoPreviewSeq||!dialog.open||view!==mePhotoView||
    inputs!==mePhotoPreviewInputs())return;
  capture.verify();
  const url=URL.createObjectURL(capture.blob);
  if(seq!==mePhotoPreviewSeq||!dialog.open){URL.revokeObjectURL(url);return}
  mePhotoPreviewUrl=url;image.hidden=true;
  const readyText=meUi('Preview ','Vista previa ')+capture.size.width+' × '+capture.size.height+
    ' px · '+meUi('Final PNG rerenders at ','El PNG final se renderiza de nuevo a ')+
    target.width+' × '+target.height+' px. '+meUi(
    'This is a captured original frame, not a live view.',
    'Es una captura del frame original, no una vista en vivo.');
  image.onload=()=>{
   if(seq!==mePhotoPreviewSeq||!dialog.open)return;
   try{
    if(inputs!==mePhotoPreviewInputs()||view!==mePhotoView)
      throw Error(meUi('Preview settings changed; capture again','Cambió la configuración; vuelve a capturar'));
    capture.verify();
    if(image.naturalWidth!==capture.size.width||image.naturalHeight!==capture.size.height)
      throw Error(meUi('Decoded preview pixels do not match the original PNG',
        'Los píxeles decodificados no coinciden con el PNG original'));
    image.hidden=false;caption.textContent=readyText;
   }catch(e){mePhotoInvalidatePreview();caption.textContent=String(e?.message||e)}
  };
  image.onerror=()=>{
   if(seq!==mePhotoPreviewSeq)return;
   mePhotoInvalidatePreview();
   caption.textContent=meUi('PNG preview could not be displayed; retry capture',
     'No se pudo mostrar el PNG; reintenta la captura')
  };
  caption.textContent=meUi('Decoding verified PNG preview…',
    'Decodificando PNG verificado de vista previa…');
  image.src=url;
 }catch(e){if(seq===mePhotoPreviewSeq)caption.textContent=String(e?.message||e)}
 finally{mePhotoBusy=false;button.disabled=false;mePhotoRefresh();meRefreshScientificRibbon()}
}
function mePhotoRefresh(){
 const out=document.getElementById('mePhotoResolution'),btn=document.getElementById('mePhotoSave');
 try{
  const source=mePhotoSource(mePhotoView),size=mePhotoDimensions(Number(document.getElementById('mePhotoEdge').value),source.aspect,source.limits);
  // Preflight the actual field, selected overlays and print metadata BEFORE encoding.
  const flags=mePhotoOptions({scale:document.getElementById('mePhotoScale')?.checked,
   time:document.getElementById('mePhotoTime')?.checked,axes:document.getElementById('mePhotoAxes')?.checked});
  const legends=flags.scale?mePhotoLegends(source.key,source.state,source.descriptor):[];
  const layout=mePhotoLayout(size,legends.length,flags);
  if(flags.axes)mePhotoAxesMarkup(source.key,source.state,size,layout);
  mePrintDensity(document.getElementById('mePhotoPrintDpi')?.value);
  out.textContent=size.width+' × '+size.height+' px'+mePrintDensityLabel(size.width,size.height,document.getElementById('mePhotoPrintDpi')?.value);
  document.getElementById('mePhotoSource').textContent=source.descriptor.caseName+' · '+source.descriptor.fieldName+' · t = '+meFmt(source.descriptor.time)+' s';
  btn.disabled=mePhotoBusy;mePhotoStatus('')
 }catch(e){out.textContent='—';btn.disabled=true;mePhotoStatus(String(e?.message||e),true)}
}
function meOpenPhoto(view){
 meInstallPhoto();const dialog=document.getElementById('mePhotoDialog');if(mePhotoBusy)return;
 // Rehydrate original HD figure choices from the durable Windows metadata
 // after dialog creation. Never restore a case-specific field/time selection.
 if(typeof window!=='undefined'){
  window.FoamLensAnimationExport?.restorePreferences?.();
  window.FoamLensAnimationExport?.bindPreferences?.()
 }
 mePhotoInvalidatePreview();mePhotoView=view;document.getElementById('mePhotoTitle').textContent=meUi('HD Photo · View ','Foto HD · Vista ')+(view==='Δ'||view==='A'||view==='B'?view:String.fromCharCode(64+Number(view)));
 if(!dialog.open)dialog.showModal();mePhotoRefresh()
}
/* FOAMLENS_SCIENTIFIC_FIGURE_ARCHIVE_START */
// Print density is PNG document metadata, not a simulation length scale.
function mePrintDensity(value){
 if(value==null||value===''||value==='default')return null;
 if(![300,600,'300','600'].includes(value))throw Error('Unsupported print density');
 const requestedDpi=Number(value),pixelsPerMeter=Math.round(requestedDpi/0.0254);
 return {requestedDpi,pixelsPerMeter,unit:'meter',kind:'print-density-not-physical-scale'}
}
function mePrintDensityChunk(density){
 const chunk=new Uint8Array(21),view=new DataView(chunk.buffer);
 view.setUint32(0,9);view.setUint32(4,0x70485973);view.setUint32(8,density.pixelsPerMeter);view.setUint32(12,density.pixelsPerMeter);chunk[16]=1;
 let crc=0xffffffff;for(let i=4;i<17;i++){crc^=chunk[i];for(let k=0;k<8;k++)crc=(crc&1)?(crc>>>1)^0xedb88320:crc>>>1}
 view.setUint32(17,(crc^0xffffffff)>>>0);return chunk
}
async function meApplyPrintDensity(blob,dpi){
 const density=mePrintDensity(dpi);if(!density)return blob;
 const size=blob.size,read=async(start,end)=>new DataView(await blob.slice(start,end).arrayBuffer());
 if(blob.type!=='image/png'||!Number.isSafeInteger(size)||size<57)throw Error('Invalid PNG for print density');
 const head=await read(0,33);if(head.getUint32(0)!==0x89504e47||head.getUint32(4)!==0x0d0a1a0a||head.getUint32(8)!==13||head.getUint32(12)!==0x49484452)throw Error('Invalid PNG for print density');
 let pos=33,firstData=null,old=null,ended=false;
 while(pos+12<=size){
  const header=await read(pos,pos+8),len=header.getUint32(0),type=header.getUint32(4),next=pos+12+len;
  if(next>size)throw Error('Truncated PNG chunk');
  if(type===0x70485973){if(old||firstData!==null||len!==9)throw Error('Invalid or duplicate PNG print density');old={start:pos,end:next}}
  if(type===0x49444154&&firstData===null)firstData=pos;
  if(type===0x49454e44){if(len!==0||next!==size)throw Error('Invalid PNG end');ended=true;break}
  pos=next
 }
 if(!ended||firstData===null)throw Error('Incomplete PNG');
 const start=old?.start??firstData,end=old?.end??firstData;
 return new Blob([blob.slice(0,start),mePrintDensityChunk(density),blob.slice(end)],{type:'image/png'})
}
function meVerifyPrintDensity(bytes,density){
 if(!density)return;
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),expected=mePrintDensityChunk(density);
 let count=0,dataSeen=false;
 for(let pos=33;pos+12<=bytes.length;){
  const len=d.getUint32(pos),type=d.getUint32(pos+4),next=pos+12+len;
  if(next>bytes.length)throw Error('Truncated PNG chunk');
  if(type===0x49444154)dataSeen=true;
  if(type===0x70485973){if(dataSeen||len!==9||!expected.every((v,i)=>bytes[pos+i]===v))throw Error('PNG print density differs from receipt');count++}
  if(type===0x49454e44)break;pos=next
 }
 if(count!==1)throw Error('Missing or duplicate PNG print density')
}
function mePrintDensityLabel(w,h,dpi){
 const density=mePrintDensity(dpi);return density?' · '+(w/density.requestedDpi*2.54).toFixed(2)+' × '+(h/density.requestedDpi*2.54).toFixed(2)+' cm @ '+density.requestedDpi+' dpi':''
}
function mePrintDensityMarkup(id){
 return '<div class="field"><label for="'+id+'">'+meUi('Print density (metadata only)','Densidad de impresión (solo metadatos)')+'</label><select id="'+id+'"><option value="default">'+meUi('Browser default','Predeterminada del navegador')+'</option><option value="300">300 dpi / ppp</option><option value="600">600 dpi / ppp</option></select></div>'
}
function meReleaseRaster(canvas){if(canvas){canvas.width=1;canvas.height=1}}

// Explicit local archive; does not publish or include field arrays/case files.
function meReceiptRelativePath(value){
 const p=String(value??'').replace(/\\/g,'/');
 if(!p||p.startsWith('/')||/^[a-z][a-z0-9+.-]*:/i.test(p)||p.split('/').some(v=>!v||v==='.'||v==='..')||/[\x00-\x1f\x7f]/.test(p))return null;
 return p.length<=2048?p:null
}
function meReceiptId(value){
 if(typeof value==='number')return Number.isFinite(value)?value:null;
 if(typeof value!=='string'||!value||value.length>512||/[\\/\x00-\x1f\x7f]/.test(value)||/^[a-z][a-z0-9+.-]*:/i.test(value))return null;
 return value
}
function meArchiveFieldIdentity(value){
 if(!value||typeof value!=='object')return null;
 if('primary' in value||'comparison' in value)return{primary:meArchiveFieldIdentity(value.primary),comparison:meArchiveFieldIdentity(value.comparison),mode:meReceiptId(value.mode)};
 // Keep the actual visible vector/streamline provenance in scientific PNG
 // receipts. It was captured by meFieldIdentity but silently dropped here.
 const support=value.timeSupport,measuredSupport=support&&typeof support==='object'?{
  effectiveTime:Number.isFinite(support.effectiveTime)?support.effectiveTime:null,
  interpolated:support.interpolated===true,exact:support.exact===true,
  lowerTime:Number.isFinite(support.lowerTime)?support.lowerTime:null,
  upperTime:Number.isFinite(support.upperTime)?support.upperTime:null,
  weight:Number.isFinite(support.weight)?support.weight:null
 }:null;
 const v=value.vector,vector=v&&typeof v==='object'?{
  // Colon is valid in qualified OpenFOAM field names (e.g. U:phase).
  // Reject local paths and control bytes, not field-name punctuation.
  source:typeof v.source==='string'&&v.source.length>0&&v.source.length<=512&&
   !/[\\/\x00-\x1f\x7f]/.test(v.source)?v.source:null,
  time:Number.isFinite(v.time)?v.time:null,
  glyphVertices:Number.isSafeInteger(v.glyphVertices)&&v.glyphVertices>=0?v.glyphVertices:null,
  lineVertices:Number.isSafeInteger(v.lineVertices)&&v.lineVertices>=0?v.lineVertices:null,
  loaded:v.loaded===true,pending:v.pending===true
 }:null;
 return{caseId:meReceiptId(value.caseId),region:String(value.region??''),association:String(value.association??''),
  time:Number.isFinite(value.time)?value.time:null,frameSeq:meReceiptId(value.frameSeq),
  ...(measuredSupport?{timeSupport:measuredSupport}:{}),...(vector?{vector}:{})}
}
function meArchivePanel(panel){
 if(!panel||typeof panel.key!=='string'||!panel.key||!Number.isSafeInteger(panel.width)||panel.width<2||!Number.isSafeInteger(panel.height)||panel.height<2||typeof panel.capturedAt!=='string'||!Number.isFinite(Date.parse(panel.capturedAt)))throw Error('Incomplete captured panel receipt');
 const base={key:panel.key,capturedAt:panel.capturedAt,width:panel.width,height:panel.height};
 if(panel.type==='plot'){
  if(!Array.isArray(panel.series)||!panel.series.length)throw Error('Missing captured plot series');
  return {...base,type:'plot',title:String(panel.title??''),series:panel.series.map(v=>({id:meReceiptId(v.id),caseId:meReceiptId(v.caseId),sourcePath:meReceiptRelativePath(v.sourcePath),field:String(v.field??''),unit:String(v.unit??''),datasetType:String(v.datasetType??''),profileTime:Number.isFinite(v.profileTime)?v.profileTime:null,xCount:Number.isSafeInteger(v.xCount)?v.xCount:null,yCount:Number.isSafeInteger(v.yCount)?v.yCount:null}))}
 }
 if(!Number.isFinite(panel.time)||!panel.identity||!panel.annotations)throw Error('Missing captured physical frame receipt');
 // The source renderer already freezes both clocks. Do not persist a self-
 // inconsistent screenshot if a case/frame changes between capture and save.
 const original=meArchiveFieldIdentity(panel.identity),difference=panel.key==='difference';
 // A new verified receipt must never omit its ORIGINAL clock. A-B has two
 // independent measured source identities; it is a difference only when both
 // clocks match within the original Field difference tolerance (no nearest).
 const sameTime=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&
  Math.abs(a-b)<=Math.max(1e-15,1e-10*Math.max(Math.abs(a),Math.abs(b)));
 if(difference){
  if(!original?.primary||!original?.comparison||
     !['signed','absolute','percent'].includes(original.mode)||
     !sameTime(original.primary.time,original.comparison.time)||
     !sameTime(original.primary.time,panel.time))
   throw Error('Captured A-B difference has missing or mismatched original physical times');
 }else if(!Number.isFinite(original?.time)||original.time!==panel.time)
  throw Error('Captured physical time differs from original field identity');
 const realSources=difference?[original.primary,original.comparison]:[original];
 if(realSources.some(v=>v.caseId==null||typeof v.region!=='string'||typeof v.association!=='string'))
  throw Error('Captured scientific source identity is missing');
 for(const identity of realSources){
  const support=identity.timeSupport;
  if(support){
   if(!sameTime(support.effectiveTime,identity.time)||
      (support.interpolated&&(support.exact||
       !Number.isFinite(support.lowerTime)||!Number.isFinite(support.upperTime)||
       support.upperTime<=support.lowerTime||
       !Number.isFinite(support.weight)||support.weight<=0||support.weight>=1||
       !sameTime(support.lowerTime+(support.upperTime-support.lowerTime)*support.weight,identity.time)))||
      (!support.interpolated&&(
       support.lowerTime!==null&&!sameTime(support.lowerTime,identity.time)||
       support.upperTime!==null&&!sameTime(support.upperTime,identity.time)||
       support.weight!==null&&support.weight!==0)))
    throw Error('Captured original interpolated source has missing or inconsistent physical-time support')
  }
  const v=identity.vector;
  if(!v)continue;
  if(v.glyphVertices===null||v.lineVertices===null||
     v.pending||(v.glyphVertices>0||v.lineVertices>0)&&
       (!v.loaded||!v.source||!sameTime(v.time,identity.time)))
   throw Error('Captured visible vector/streamline source lacks matching physical provenance')
 }
 const flags={scale:panel.annotations.scale===true,time:panel.annotations.time===true,axes:panel.annotations.axes===true};
 const scales=panel.annotations.scales;
 if(flags.scale&&(!Array.isArray(scales)||!scales.length))throw Error('Missing captured scale receipt');
 const ranges=flags.scale?scales.map(v=>{
  if(!Number.isFinite(v.min)||!Number.isFinite(v.max)||v.max<v.min||!Number.isFinite(v.time))throw Error('Invalid captured scale receipt');
  return{region:String(v.region??''),field:String(v.field??''),component:String(v.component??''),unit:String(v.unit??''),time:v.time,min:v.min,max:v.max,palette:String(v.palette??'')}
 }):[];
 return {...base,type:panel.key==='difference'?'difference':'3d',caseName:String(panel.caseName??''),fieldName:String(panel.fieldName??''),component:String(panel.component??''),time:panel.time,dimensions:String(panel.dimensions??''),identity:meArchiveFieldIdentity(panel.identity),viewportAspect:Number.isFinite(panel.viewportAspect)&&panel.viewportAspect>0?panel.viewportAspect:null,annotations:{...flags,scales:ranges}}
}
function meFigureReceipt(kind,width,height,panels,details={}){
 if(!['photo','multipanel','individual-panel'].includes(kind)||!Number.isSafeInteger(width)||width<2||!Number.isSafeInteger(height)||height<2||!Array.isArray(panels)||!panels.length||
   panels.length>333||(kind!=='multipanel'&&panels.length!==1))throw Error('Invalid figure receipt');
 const result=panels.map(meArchivePanel);
 if(new Set(result.map(v=>v.key)).size!==result.length)throw Error('Duplicate captured panel');
 return{schema:'foamlens/scientific-figure-provenance/1',kind,figure:{width,height,title:String(details.title??''),background:String(details.background??'white'),layout:details.layout?{cols:details.layout.cols,rows:details.layout.rows}:null,...(mePrintDensity(details.printDpi)?{printDensity:mePrintDensity(details.printDpi)}:{})},build:String(details.build??'unknown'),panels:result,sourceEvidence:'capture-time metadata; not hashes of numerical fields',timeSupport:'each panel captured independently; not proof of synchronization',privacy:'absolute paths and path-like IDs omitted; user-visible titles and case names retained'}
}
// Verify chunk structure and CRCs, not merely the dimensions of an encoded image.
const mePngCrcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
function mePngCrcUpdate(crc,bytes,start=0,end=bytes.length){
 for(let i=start;i<end;i++)crc=mePngCrcTable[(crc^bytes[i])&255]^(crc>>>8);
 return crc>>>0
}
function mePngChunk(state,type,len,pos,total){
 const next=pos+12+len;
 if(next>total)throw Error('Truncated PNG chunk');
 if(type===0x49484452){if(pos!==8||len!==13)throw Error('Invalid duplicate PNG header')}
 else if(pos===8)throw Error('Invalid PNG header');
 if(type===0x49444154){if(state.afterData)throw Error('Nonconsecutive PNG image data');state.data=true;if(len>0)state.nonempty=true}
 else if(state.data)state.afterData=true;
 if(type===0x49454e44){if(len!==0||next!==total||!state.nonempty)throw Error('Invalid PNG terminal chunk or missing image data');state.end=true}
 return next
}
function mePngDimensions(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<45||![137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))throw Error('Invalid PNG signature');
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(d.getUint32(8)!==13||d.getUint32(12)!==0x49484452)throw Error('Invalid PNG header');
 const width=d.getUint32(16),height=d.getUint32(20),state={};let pos=8;
 while(pos+12<=bytes.length){
  const len=d.getUint32(pos),type=d.getUint32(pos+4),next=mePngChunk(state,type,len,pos,bytes.length);
  if(((mePngCrcUpdate(0xffffffff,bytes,pos+4,next-4)^0xffffffff)>>>0)!==d.getUint32(next-4))throw Error('PNG chunk CRC mismatch');
  pos=next;if(state.end)break
 }
 if(!width||!height||!state.end)throw Error('Incomplete PNG');
 return{width,height}
}
async function meScientificArchiveEntries(blob,receipt,digest){
 if(!blob||blob.type!=='image/png'||!Number.isSafeInteger(blob.size)||blob.size<=0||blob.size>100*1024*1024)throw Error('Archive requires a nonempty PNG up to 100 MiB; use normal PNG export for a larger image');
 if(typeof digest!=='function')throw Error('Local SHA-256 unavailable; use normal PNG export');
 const bytes=new Uint8Array(await blob.arrayBuffer()),size=mePngDimensions(bytes);
 if(bytes.length!==blob.size||size.width!==receipt.figure.width||size.height!==receipt.figure.height)throw Error('PNG dimensions or length do not match captured figure');
 meVerifyPrintDensity(bytes,receipt.figure.printDensity);
 const hash=new Uint8Array(await digest(bytes));
 if(hash.length!==32)throw Error('Invalid SHA-256 result');
 const sha256=Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('');
 return[{name:'figure.png',data:bytes},{name:'provenance.json',data:JSON.stringify({...receipt,image:{file:'figure.png',mime:'image/png',bytes:bytes.length,sha256}},null,2)+'\n'},{name:'figure.png.sha256',data:sha256+'  figure.png\n'}]
}
/* FOAMLENS_SCIENTIFIC_FIGURE_ARCHIVE_END */
function meBuildIdentity(){return typeof flBuildIdentity==='function'?flBuildIdentity():'FoamLens (version unavailable)'}
async function meBuildScientificArchive(blob,receipt){
 if(typeof cgStoreZip!=='function'||typeof cgDownloadZip!=='function'||!globalThis.crypto?.subtle)throw Error(meUi('Local ZIP/SHA-256 unavailable; uncheck provenance archive to export PNG','ZIP/SHA-256 local no disponible; desmarca el archivo de procedencia para exportar PNG'));
 const digest=bytes=>globalThis.crypto.subtle.digest('SHA-256',bytes);
 const entries=await meScientificArchiveEntries(blob,receipt,digest);
 const provenance=entries.find(e=>e.name==='provenance.json');
 if(!provenance||typeof provenance.data!=='string')throw Error('Missing captured scientific provenance');
 const hash=new Uint8Array(await digest(new TextEncoder().encode(provenance.data)));
 if(hash.byteLength!==32)throw Error('Scientific figure provenance digest unavailable');
 entries.push({name:'provenance.json.sha256',data:Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('')+'  provenance.json\n'});
 const zip=cgStoreZip(entries);
 // The original writer's complete ZIP and actual decompressed PNG pixels must
 // pass the same independent import transaction before any download.
 const audit=await meAuditFigureZip(zip,digest);
 if(audit.panelCount!==receipt.panels.length||audit.figureKind!==receipt.kind||
    audit.provenanceIntegrity!=='sha256-verified')throw Error('Scientific figure ZIP integrity verification failed');
 return zip
}
async function meDownloadScientificArchive(blob,name,receipt,verify=()=>{}){
 const zip=await meBuildScientificArchive(blob,receipt);
 verify(); // Source may change during asynchronous ZIP hashing and decoded PNG audit.
 cgDownloadZip(name.replace(/\.png$/i,'.zip'),zip)
}
function meDownloadPngBlob(blob,name){
 const a=document.createElement('a'),url=URL.createObjectURL(blob);
 try{a.href=url;a.download=name;document.body.appendChild(a);a.click()}
 finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
}

// Check the browser encoder's actual IHDR and terminal IEND without a
// second full-size PNG allocation. Archive path still validates every chunk.
async function meVerifyPngBlob(blob,width,height){
 if(!blob||blob.type!=='image/png'||!Number.isSafeInteger(blob.size)||blob.size<45)throw Error('PNG encoder returned no valid image');
 const head=new Uint8Array(await blob.slice(0,33).arrayBuffer()),tail=new Uint8Array(await blob.slice(-12).arrayBuffer());
 if(head.length!==33||tail.length!==12||![137,80,78,71,13,10,26,10].every((v,i)=>head[i]===v))throw Error('PNG encoder returned an invalid signature');
 const d=new DataView(head.buffer),e=new DataView(tail.buffer);
 if(d.getUint32(8)!==13||d.getUint32(12)!==0x49484452||d.getUint32(16)!==width||d.getUint32(20)!==height||e.getUint32(0)!==0||e.getUint32(4)!==0x49454e44||e.getUint32(8)!==0xae426082)throw Error('Encoded PNG dimensions or terminal chunk do not match the requested image');
 // Inspect the entire PNG with bounded reads; do not duplicate an 8K raster in memory.
 const state={};let pos=8;
 while(pos+12<=blob.size){
  const header=new Uint8Array(await blob.slice(pos,pos+8).arrayBuffer());
  if(header.length!==8)throw Error('Truncated PNG chunk header');
  const d=new DataView(header.buffer),len=d.getUint32(0),type=d.getUint32(4),next=mePngChunk(state,type,len,pos,blob.size);
  let crc=mePngCrcUpdate(0xffffffff,header,4);
  for(let offset=pos+8;offset<next-4;){
   const end=Math.min(offset+1048576,next-4),part=new Uint8Array(await blob.slice(offset,end).arrayBuffer());
   if(part.length!==end-offset)throw Error('Truncated PNG chunk data');
   crc=mePngCrcUpdate(crc,part);offset=end
  }
  const checksum=new DataView(await blob.slice(next-4,next).arrayBuffer());
  if(checksum.byteLength!==4||((crc^0xffffffff)>>>0)!==checksum.getUint32(0))throw Error('PNG chunk CRC mismatch');
  pos=next;if(state.end)break
 }
 if(!state.end)throw Error('Incomplete PNG');
 return blob
}
function meArchiveEnabled(id){return document.getElementById(id)?.checked===true}
async function meEncodeFigurePng(canvas,printDpi=null,timeoutMs=120000){
 const width=canvas.width,height=canvas.height;
 let timer,blob;
 try{
  blob=await new Promise((resolve,reject)=>{
   timer=setTimeout(()=>reject(Error('PNG encoding timed out; retry the scientific export')),timeoutMs);
   canvas.toBlob(b=>b?resolve(b):reject(Error('PNG encoding failed')),'image/png')
  })
 }finally{clearTimeout(timer)}
 blob=await meApplyPrintDensity(blob,printDpi);
 // Validate the final bytes, including any pHYs print-density metadata;
 // a structural CRC pass is not proof an HD scientific PNG is renderable.
 await meVerifyPngBlob(blob,width,height);
 await meDecodePngBlob(blob,width,height);
 return blob
}
async function meCapturePhoto(view,longEdge,background,options={}){
 if(meOtherScientificBusy())throw Error('Finish competing video, PNG frames or ZIP audit before capturing a measured field');
 const source=mePhotoSource(view),size=mePhotoDimensions(longEdge,source.aspect,source.limits),flags=mePhotoOptions(options);
 // Capture physical annotation sources and projected geometry synchronously with the exact frame.
 const legends=flags.scale?mePhotoLegends(source.key,source.state,source.descriptor):[],layout=mePhotoLayout(size,legends.length,flags);
 const axes=flags.axes?mePhotoAxesMarkup(source.key,source.state,size,layout):null;
 const identity=meFieldIdentityForKey(source.key),capturedAt=new Date().toISOString(),descriptor={...source.descriptor},
  current=meSources().find(item=>item.key===source.key);
 if(!current)throw Error(meUi('Original figure source is no longer visible','La fuente original de la figura ya no está visible'));
 const verify=meFreezeFigureSources([current]);verify();
 const image=mePhotoRaster(source,size,background);let blob;
 try{
  if(axes)await mePhotoDrawAxes(image,axes);
  verify();
  mePhotoDrawLabels(image,layout,flags,descriptor,legends);
  blob=await meEncodeFigurePng(image,options.printDpi);
  // PNG encoding is asynchronous: a vector, region, camera or field may
  // have changed AFTER the source's actual pixels were captured.
  verify()
 }finally{meReleaseRaster(image)}
 const annotations={...flags,scales:legends.map(({stops,uniformRgb,...d})=>d),physicalTime:flags.time?descriptor.time:null};
 return{descriptor,size,blob,annotations,verify,receipt:{key:source.key,caseName:descriptor.caseName,fieldName:descriptor.fieldName,component:descriptor.component,time:descriptor.time,dimensions:descriptor.dimensions,width:size.width,height:size.height,viewportAspect:source.aspect,identity,capturedAt,annotations}}
}
// The exact options that produced physical pixels, legend, time and XYZ are
// immutable evidence. Source identity alone cannot detect changing UI flags
// or print density during asynchronous PNG encoding / ZIP verification.
function meRequirePhotoRequest(view,request,epoch){
 const dialog=document.getElementById('mePhotoDialog');
 if(epoch!==mePhotoPreviewSeq||view!==mePhotoView||request!==mePhotoPreviewInputs()||!dialog?.open)
  throw Error(meUi(
   'HD photo options or view changed during encoding; no image was downloaded',
   'Cambió la vista o las opciones de foto HD durante la codificación; no se descargó ninguna imagen'))
}
async function meSavePhoto(){
 if(meScientificTransactionBusy())return;
 const btn=document.getElementById('mePhotoSave');mePhotoBusy=true;btn.disabled=true;
 meRefreshScientificRibbon();let outcome=null,failure=null;
 try{
  if(meOtherScientificBusy())throw Error(meUi('Finish video, PNG sequence or archive verification first',
   'Termina primero el video, la secuencia PNG o la verificación de archivos'));
  const view=mePhotoView,request=mePhotoPreviewInputs(),epoch=mePhotoPreviewSeq,
   requireRequest=()=>meRequirePhotoRequest(view,request,epoch);
  requireRequest();
  const archive=meArchiveEnabled('mePhotoArchive'),background=document.getElementById('mePhotoBackground').value,
   printDpi=document.getElementById('mePhotoPrintDpi')?.value;
  const {descriptor:d,size,blob,receipt,verify}=await meCapturePhoto(view,
   Number(document.getElementById('mePhotoEdge').value),background,
   {scale:document.getElementById('mePhotoScale').checked,time:document.getElementById('mePhotoTime').checked,
    axes:document.getElementById('mePhotoAxes').checked,printDpi});
  const check=()=>{requireRequest();verify()};
  check();
  const safe=v=>String(v??'').replace(/[^\w.-]+/g,'_').slice(0,80);
  const name='FoamLens_'+safe(d.key)+'_'+safe(d.caseName)+'_'+safe(d.fieldName)+'_t'+safe(d.time)+'_'+size.width+'x'+size.height+'.png';
  if(archive)await meDownloadScientificArchive(blob,name,
   meFigureReceipt('photo',size.width,size.height,[receipt],{background,build:meBuildIdentity(),printDpi}),check);
  else{check();meDownloadPngBlob(blob,name)}
  outcome=(archive?meUi('PNG + provenance ZIP prepared: ','ZIP de PNG y procedencia preparado: '):
   meUi('PNG prepared for download: ','PNG preparado para descargar: '))+size.width+' × '+size.height+' px';
  mePhotoStatus(outcome)
 }catch(e){failure=String(e?.message||e);mePhotoStatus(failure,true)}
 finally{
  mePhotoBusy=false;
  // Re-evaluate current renderability instead of blindly enabling an invalid
  // old frame after cancellation, failure or a user changing case/controls.
  try{mePhotoRefresh()}catch{btn.disabled=true}
  if(failure||outcome)mePhotoStatus(failure||outcome,!!failure);
  meRefreshScientificRibbon()
 }
}
function meInstallPhoto(){
 if(document.getElementById('mePhotoDialog'))return;
 const dialog=document.createElement('dialog');dialog.id='mePhotoDialog';
 dialog.style.cssText='width:min(460px,92vw);max-height:90vh;overflow:auto;background:var(--panel);color:var(--text);border:1px solid var(--line);border-radius:16px;padding:18px';
 dialog.innerHTML='<div class="meHead"><h3 id="mePhotoTitle"></h3><button class="btn tiny" id="mePhotoClose" type="button" aria-label="Close">×</button></div><p id="mePhotoSource" class="smallnote"></p><p class="smallnote">'+meUi('Render at the requested pixel size; keeps viewport proportions. Select the scientific annotations to burn into the PNG.','Render a los píxeles solicitados; conserva proporciones. Elige las anotaciones científicas que aparecerán en el PNG.')+'</p><div class="field"><label>'+meUi('Long edge (px)','Lado largo (px)')+'</label><input id="mePhotoEdge" type="number" min="2" step="1" value="3840"><div class="meActions"><button class="btn soft" type="button" data-me-edge="1920">1920</button><button class="btn soft" type="button" data-me-edge="3840">3840 · 4K</button><button class="btn soft" type="button" data-me-edge="7680">7680 · 8K</button></div></div><div class="field"><label>'+meUi('Background','Fondo')+'</label><select id="mePhotoBackground"><option value="white">'+meUi('White','Blanco')+'</option><option value="black">'+meUi('Black','Negro')+'</option><option value="transparent">'+meUi('Transparent','Transparente')+'</option></select></div>'+mePrintDensityMarkup('mePhotoPrintDpi')+'<fieldset style="margin:12px 0;padding:10px;border:1px solid var(--line);border-radius:9px"><legend>'+meUi('Scientific annotations','Anotaciones científicas')+'</legend><label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="mePhotoScale" checked>'+meUi('Color scale','Escala de color')+'</label><label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="mePhotoTime" checked>'+meUi('Simulation time','Tiempo de simulación')+'</label><label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="mePhotoAxes">'+meUi('Physical XYZ axes','Ejes físicos XYZ')+'</label></fieldset><label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="mePhotoArchive">'+meUi('Include provenance JSON and PNG SHA-256 in a ZIP','Incluir JSON de procedencia y SHA-256 del PNG en ZIP')+'</label><p id="mePhotoResolution" aria-live="polite"></p><button type="button" class="btn soft" id="mePhotoPreviewButton">'+meUi('Preview original figure','Vista previa de la figura original')+'</button><figure style="margin:10px 0"><img id="mePhotoPreviewImage" hidden alt="'+meUi('Original scientific figure preview','Vista previa de figura científica original')+'" style="max-width:100%;max-height:38vh;object-fit:contain;border:1px solid var(--line);border-radius:8px;background:repeating-conic-gradient(#d8dfe7 0 25%,#f7f9fb 0 50%) 0 0/22px 22px"><figcaption id="mePhotoPreviewStatus" class="smallnote" role="status" aria-live="polite"></figcaption></figure><button type="button" class="btn primary" id="mePhotoSave">'+meUi('Download HD PNG','Descargar PNG HD')+'</button><p id="mePhotoStatus" aria-live="polite" class="smallnote"></p>';
 document.body.appendChild(dialog);
 document.getElementById('mePhotoClose').onclick=()=>dialog.close();
 dialog.addEventListener('close',mePhotoInvalidatePreview);
 const changed=()=>{mePhotoInvalidatePreview();mePhotoRefresh();
  // The same source-owned native CAS key protects photo/video/PNG choices.
  // No separate cache-backed image settings or scientific source values.
  if(typeof window!=='undefined')window.FoamLensAnimationExport?.savePreferences?.()
 };
 document.getElementById('mePhotoEdge').oninput=changed;
 for(const id of ['mePhotoPrintDpi','mePhotoBackground','mePhotoArchive','mePhotoScale','mePhotoTime','mePhotoAxes'])
  document.getElementById(id).onchange=changed;
 dialog.querySelectorAll('[data-me-edge]').forEach(b=>b.onclick=()=>{
  document.getElementById('mePhotoEdge').value=b.dataset.meEdge;changed()
 });
 document.getElementById('mePhotoPreviewButton').onclick=()=>void mePreviewPhoto();
 document.getElementById('mePhotoSave').onclick=()=>void meSavePhoto();
 if(typeof window!=='undefined'){
  window.FoamLensAnimationExport?.restorePreferences?.();
  window.FoamLensAnimationExport?.bindPreferences?.()
 }
}
/* FOAMLENS_MULTIPANEL_CONTRACT_START */
function meSelection(sources,keys,initialized){
 const available=new Map(sources.map(source=>[String(source.key),source]));
 if(!initialized)return [...sources];
 if(new Set(keys).size!==keys.length)throw Error('Duplicate panel selection');
 return keys.map(key=>{if(!available.has(String(key)))throw Error('A selected source is no longer available; refresh panels');return available.get(String(key))})
}
function meResolveLayout(sources,mode='auto',custom=null){
 const n=sources.length;
 if(!n)throw Error('No panels selected');
 if(new Set(sources.map(s=>String(s.key))).size!==n)throw Error('Duplicate panel source');
 if(mode==='3d-profile'&&!custom&&(n!==2||sources.filter(s=>s.type==='plot').length!==1))throw Error('Select exactly one 3D view and one plot for 3D + Profile');
 const cols=n<=1?1:n<=4?2:Math.ceil(Math.sqrt(n));
 const layout=custom||(mode==='one'?{cols:1,rows:1}:mode==='two'||mode==='3d-profile'?{cols:2,rows:1}:mode==='grid'?{cols:2,rows:2}:{cols,rows:Math.ceil(n/cols)});
 if(!Number.isSafeInteger(layout.cols)||!Number.isSafeInteger(layout.rows)||layout.cols<1||layout.rows<1||layout.cols*layout.rows<n)throw Error('Layout cannot contain every selected panel; select Auto or a larger layout');
 return {cols:layout.cols,rows:layout.rows}
}
function meSameDescriptor(expected,actual){
 return !!actual&&['key','canvasId','caseName','fieldName','component','time','dimensions'].every(k=>Object.is(expected[k],actual[k]))&&
 JSON.stringify(expected.identity??null)===JSON.stringify(actual.identity??null)
}
function meFieldIdentity(state){
 if(!state)return null;
 const vectorTime=state.vectorSync?.time??state.vectorTime,
  render=state.renderer,sync=state.sync;
 return {caseId:state.caseId??null,region:state.region??'',association:state.fieldStorage??state.storage??'',
   time:Number.isFinite(state.time)?state.time:null,frameSeq:state.frameSeq??state.seq??null,
   // B/C/D may render a real interpolated effective time with two distinct
   // original OpenFOAM source folders. Persist that distinction in the PNG
   // receipt, not just the clock badge or screen pixels.
   timeSupport:sync&&typeof sync==='object'?{
    effectiveTime:Number.isFinite(sync.time)?sync.time:null,
    interpolated:sync.interpolated===true,exact:sync.exact===true,
    lowerTime:Number.isFinite(sync.lowerTime)?sync.lowerTime:null,
    upperTime:Number.isFinite(sync.upperTime)?sync.upperTime:null,
    weight:Number.isFinite(sync.weight)?sync.weight:null
   }:null,
   vector:{source:state.vectorSource||state.vectorName||'',time:Number.isFinite(vectorTime)?vectorTime:null,
     request:state.vectorLoadSeq??null,pending:state.vectorPending===true,issue:state.vectorIssue||'',
     glyphVertices:Number(render?.vectorCount)||0,lineVertices:Number(render?.lineCount)||0,
     loaded:!!state.vectorValues}}
}
function meFieldIdentityForKey(key){
 if(key==='primary')return meFieldIdentity(fvState);
 if(key==='difference')return {primary:meFieldIdentity(fvState),comparison:meFieldIdentity(fcState),mode:fcState.differenceMode??null};
 return meFieldIdentity(key==='view2'?fcState:fcExtraViews.find(x=>'view'+x.id===key))
}
function mePlotIdentity(seriesList){
 return seriesList.map(s=>({id:s.id??null,caseId:s.caseId??null,sourcePath:String(s.sourcePath||s.fileName||''),field:String(s.field?.canonical||s.name||''),unit:String(s.field?.unit||s.unit||''),datasetType:s.datasetType||'timeseries',profileTime:Number.isFinite(s.profileTime)?s.profileTime:null,xCount:s.t?.length??0,yCount:s.y?.length??0}))
}
function meSameSource(expected,actual){
 if(expected.type==='plot')return !!actual&&actual.type==='plot'&&actual.title===expected.title&&actual.fieldName===expected.fieldName&&JSON.stringify(actual.identity)===JSON.stringify(expected.identity);
 return meSameDescriptor(expected,actual)
}
function mePlotAvailable(){
 const c=document.getElementById('canvas'),wrap=c?.closest('.chartwrap');
 if(!c||!wrap||!c.width||!c.height||!c.getClientRects().length||getComputedStyle(wrap).display==='none'||wrap.classList.contains('hidden'))return false;
 return typeof visibleCurrentSeries==='function'&&visibleCurrentSeries().length>0
}
function meVisibleSource(descriptor,exportViewportSizes=null){
 const c=document.getElementById(descriptor.canvasId),r=c?.getBoundingClientRect();
 return !!c&&(!!exportViewportSizes?.[descriptor.key]||!!r&&r.width>0&&r.height>0)&&!c.closest('.fvViewport')?.classList.contains('hidden')
}
function meSources(exportViewportSizes=null){
 const out=[];
 try{
  const p=window.FoamLensFieldView?.getVideoDescriptor?.();
  if(p&&meVisibleSource(p,exportViewportSizes))out.push({...p,identity:meFieldIdentityForKey(p.key),type:'3d',title:(p.caseName||meUi('Primary','Principal'))+' · '+(p.fieldName||'—'),defaultSelected:true})
 }catch{}
 try{
  for(const d of window.FoamLensFieldCompare?.getVideoDescriptors?.()||[]){
   if(!meVisibleSource(d,exportViewportSizes))continue;
   out.push({...d,identity:meFieldIdentityForKey(d.key),type:d.key==='difference'?'difference':'3d',title:d.key==='difference'?meUi('3D Difference','Diferencia 3D'):(d.caseName||d.key)+' · '+(d.fieldName||'—'),defaultSelected:true})
  }
 }catch{}
 if(mePlotAvailable()){
  const mode=typeof currentDataView!=='undefined'?currentDataView:'plot',title=document.getElementById('plotTitle')?.textContent?.trim()||meUi('Companion plot','Gráfica compañera');
  out.push({key:'plot',canvasId:'canvas',type:'plot',title,caseName:'',fieldName:mode,time:Number.NaN,range:null,identity:mePlotIdentity(visibleCurrentSeries()),defaultSelected:true})
 }
 return meOrderVisibleSources(out,id=>document.getElementById(id))
}

/* FOAMLENS_MULTIPANEL_TIME_CONSISTENCY_START */
// Optional exact physical-time label equality; no implicit camera/solver synchronization.
function mePanelTimeEvidence(sources){
 const fields=(sources||[]).filter(s=>s&&s.type!=='plot'),values=fields.map(s=>s.time),
  valid=values.every(t=>typeof t==='number'&&Number.isFinite(t)),
  times=valid?[...new Set(values)].sort((a,b)=>a-b):[];
 return {fieldPanels:fields.length,plotPanels:(sources||[]).length-fields.length,
  status:!fields.length?'no-field':!valid?'unknown':times.length===1?'matched':'mixed',times}
}
function meRequirePanelTimeMatch(sources,required){
 const evidence=mePanelTimeEvidence(sources);
 if(required===true&&evidence.fieldPanels>1&&evidence.status!=='matched')
  throw Error(meUi('Selected 3D views do not share an exact physical time. Uncheck matching time to export independently.',
    'Las vistas 3D no comparten un tiempo físico exacto. Desmarca la coincidencia para exportarlas independientemente.'));
 return evidence
}
function meTimePolicy(){return document.getElementById('meMultiRequireTime')?.checked===true}
function meRefreshTimeEvidence(){
 const el=document.getElementById('meMultiTimeEvidence'),list=document.getElementById('meSourceList');
 if(!el||!list)return;
 const checked=new Set([...list.querySelectorAll('input[data-me-source]:checked')].map(x=>x.value));
 const evidence=mePanelTimeEvidence((meState.lastSources||[]).filter(x=>checked.has(String(x.key))));
 el.textContent=(evidence.status==='mixed'
    ?meUi('Different physical times: ','Tiempos físicos diferentes: ')+evidence.times.join(', ')+' s'
    :evidence.status==='matched'
    ?meUi('Matching labeled 3D time: ','Tiempo 3D indicado coincidente: ')+evidence.times[0]+' s'
    :evidence.status==='unknown'
    ?meUi('Source physical time unavailable','No está disponible el tiempo físico original')
    :meUi('No multi-view time requirement','Sin requisito temporal multivista'))+
   meUi(' · Time labels do not prove data synchronization.',
    ' · Coincidir en tiempo no demuestra sincronización de los datos.');
 el.classList.toggle('error',['mixed','unknown'].includes(evidence.status))
}
/* FOAMLENS_MULTIPANEL_TIME_CONSISTENCY_END */

function meSelectedSources(){
 const all=meSources(),list=document.getElementById('meSourceList'),checks=[...document.querySelectorAll('#meSourceList input[data-me-source]:checked')].map(x=>x.value);
 const initialized=list?.dataset.initialized==='true',selected=meSelection(all,checks,initialized);
 if(initialized){for(const actual of selected){const prior=meState.lastSources.find(s=>s.key===actual.key);if(!prior||!meSameSource(prior,actual))throw Error(meUi('Selected source changed; refresh panels and try again','La fuente seleccionada cambió; actualiza los paneles e intenta de nuevo'))}}
 return selected
}
function meLayout(count,sources){
 return meResolveLayout(sources||Array.from({length:count},(_,i)=>({key:i})),document.getElementById('meLayout')?.value||'auto')
}
// Freeze only scalar visual metadata and source-buffer references; never copy CFD arrays.
// A figure is one transaction across all selected panels, including separate downloads.
function meFigureSnapshot(camera,aspect,visual,scene,state,controls){
 const scalar=(o,keys)=>Object.fromEntries(keys.map(k=>[k,o?.[k]]));
 const range=o=>o?{min:o.min,max:o.max,valid:o.valid}:null;
 const ordered=entries=>[...(entries||[])].sort(([a],[b])=>String(a).localeCompare(String(b)));
 const layers=ordered(scene?.layers),choices=ordered(scene?.choices);
 return {signature:JSON.stringify({camera:camera?{...scalar(camera,['yaw','pitch','distance','projection']),target:Array.from(camera.target||[])}:null,aspect,visual:scalar(visual,['palette','opacity','surface','edges','slice','iso','vectors','streamlines']),controls,
  choices:choices.map(([k,v])=>[k,scalar(v,['visible','field','storage','component','opacity','palette'])]),layers:layers.map(([k,v])=>[k,scalar(v,['region','field','storage','time','sourceTime','geometryOnly','palette','colored','surfaceCount','edgeCount','faceFieldCount']),range(v.paintRange)]),
  paint:range(state?.renderer?.photoPaint?.range),palette:state?.renderer?.photoPaint?.palette,
  vector:meFieldIdentity(state)?.vector,
  timeSupport:meFieldIdentity(state)?.timeSupport,difference:range(state?.differenceRange)}),
  refs:[state?.mesh,state?.fieldValues,state?.differenceValues,state?.vectorValues,state?.streamlines,
    state?.renderer?.vectorPos,state?.renderer?.linePos,...layers.flatMap(([,v])=>[v.mesh,v.values,v.fieldValues])]}
}
function meSameFigureSnapshot(a,b){
 return a.signature===b.signature&&a.refs.length===b.refs.length&&a.refs.every((v,i)=>Object.is(v,b.refs[i]))
}
// Full-series change detector for plot export. Bounded scratch storage; two
// independent 32-bit accumulators, not a cryptographic or collision-free proof.
function mePlotValueFingerprint(values){
 const cell=new DataView(new ArrayBuffer(8));let a=2166136261,b=0x9e3779b9;
 for(const v of values||[]){
  if(typeof v==='number'){cell.setFloat64(0,v,true);const lo=cell.getUint32(0,true),hi=cell.getUint32(4,true);
   a=Math.imul(a^lo,16777619);a=Math.imul(a^hi,16777619);b=Math.imul(b^hi,0x85ebca6b);b=Math.imul(b^lo,0xc2b2ae35)
  }else{const tag=v===null?1:v===undefined?2:3;a=Math.imul(a^tag,16777619);b=Math.imul(b^tag,0x85ebca6b);
   if(tag===3){for(const ch of String(v)){a=Math.imul(a^ch.codePointAt(0),16777619);b=Math.imul(b^ch.codePointAt(0),0xc2b2ae35)}}}
 }
 return [values?.length??0,a>>>0,b>>>0]
}
function meFigureControlIds(key,state){
 const primary=['fvSurface','fvEdges','fvSlice','fvIso','fvOpacity','fvSliceOpacity','fvIsoOpacity',
  'fvVectors','fvStreamlines','fvSliceAxis','fvSlicePosition','fvIsoValue','fvPalette','fvVector',
  'fvVectorResolution','fvVectorScale','fvVectorLengthMode','fvSeedMode','fvSeedAxis','fvSeedCount',
  'fvSeedPosition','fvSeedPatch','fvStreamDirection','fvStreamStepPct','fvStreamMaxSteps','fvStreamMaxLengthPct'];
 if(key==='primary')return primary;
 if(key!=='difference'&&key!=='view2'&&!/^view(?:[3-9]|[1-9][0-9]+)$/.test(String(key)))throw Error('Unknown scientific view');
 const prefix=key==='view2'||key==='difference'?'fcView2':'fcExtra'+state.id,
  suffixes=['VectorResolution','VectorScale','VectorLengthMode','SeedMode','SeedAxis',
   'SeedCount','SeedPosition','SeedPatch','StreamDirection','StreamStepPct','StreamMaxSteps','StreamMaxLengthPct'],
  secondary=[prefix==='fcView2'?'fcVector':prefix+'Vector',...suffixes.map(x=>prefix+x)];
 return key==='difference'?[...primary,...secondary]:secondary
}
function meFreezeFigureSource(source,exportViewportSizes=null){
 const actual=meSources(exportViewportSizes).find(s=>s.key===source.key);
 if(!meSameSource(source,actual))throw Error(meUi('Selected figure source changed; refresh panels','Cambió la fuente de la figura; actualiza los paneles'));
 if(source.type==='plot'){
  const series=visibleCurrentSeries();
  return {signature:JSON.stringify({identity:actual.identity,styles:series.map(s=>[s.color,s.lineWidth,s.dash,s.name,s.visible]),values:series.map(s=>[mePlotValueFingerprint(s.t),mePlotValueFingerprint(s.y)])}),refs:series.flatMap(s=>[s.t,s.y])}
 }
 const view=source.key==='primary'?'A':source.key==='view2'?'B':source.key==='difference'?'Δ':String(source.key).replace(/^view/,'');
 const n=mePhotoSource(view,exportViewportSizes),primary=n.key==='primary',difference=n.key==='difference',state=n.state;
 // Freeze only the selected view. Difference explicitly owns A + B.
 const ids=meFigureControlIds(n.key,state),
  controls=ids.map(id=>{const el=document.getElementById(id);return[id,el?.value,el?.checked]});
 return meFigureSnapshot(primary?state.camera:fcCameraFor(state,state.mesh),n.aspect,primary?null:fcVisualFor(state,n.key==='view2'||difference?'fcView2':'fcExtra'+state.id),difference?null:primary?fvRegionScene:fcPhysicalFor(state),state,controls)
}
function meFreezeFigureSources(sources,exportViewportSizes=null){
 const snapshots=sources.map(s=>meFreezeFigureSource(s,exportViewportSizes));
 return ()=>{for(let i=0;i<sources.length;i++)if(!meSameFigureSnapshot(snapshots[i],meFreezeFigureSource(sources[i],exportViewportSizes)))throw Error(meUi('Figure source or visual settings changed; retry export','Cambió la fuente o configuración visual de la figura; reintenta la exportación'))}
}
/* FOAMLENS_MULTIPANEL_CONTRACT_END */
function mePaletteStops(name){
  try{return fvPaletteStops(name||document.getElementById('fvPalette')?.value||'viridis')}catch{return[[0,[.267,.005,.329]],[.5,[.128,.567,.551]],[1,[.993,.906,.144]]]}
}
function meDrawRange(ctx,x,y,w,range,palette='viridis',suffix=''){
  if(!range?.valid)return;const grad=ctx.createLinearGradient(x,y,x+w,y);for(const [at,rgb] of mePaletteStops(palette))grad.addColorStop(at,'rgb('+rgb.map(v=>Math.round(v*255)).join(',')+')');
  ctx.fillStyle=grad;ctx.fillRect(x,y,w,8);ctx.fillStyle='#536273';ctx.font='500 18px Arial';ctx.textBaseline='top';ctx.fillText(meFmt(range.min)+(suffix||''),x,y+12);const max=meFmt(range.max)+(suffix||''),tw=ctx.measureText(max).width;ctx.fillText(max,x+w-tw,y+12)
}
function meRenderPlotCanvas(w,h){
 if(!mePlotAvailable()||typeof renderExportComposition!=='function')throw Error(meUi('No current scientific plot can be rendered','No hay gráfica científica actual para renderizar'));
 const c=document.createElement('canvas'),priorExporting=exporting,priorInteractive=interactiveRender;
 try{c.width=Math.round(w);c.height=Math.round(h);if(c.width<2||c.height<2)throw Error('Invalid plot pixel size');
 const ctx=c.getContext('2d');if(!ctx)throw Error('Plot allocation failed');
 renderExportComposition(ctx,c.width,c.height,false);return c
 }catch(e){meReleaseRaster(c);throw e}finally{exporting=priorExporting;interactiveRender=priorInteractive}
}
async function meRender3DCanvas(source,w,h,options={}){
 const view=source.key==='primary'?'A':source.key==='view2'?'B':source.key==='difference'?'Δ':String(source.key).replace(/^view/,'');
 const native=mePhotoSource(view),{src,gl}=native;
 const capturedIdentity=meFieldIdentityForKey(source.key),descriptor={...native.descriptor},aspect=native.aspect;
 if(!meSameDescriptor(source,{...descriptor,identity:capturedIdentity}))throw Error(meUi('Selected source changed; refresh panels and try again','La fuente seleccionada cambió; actualiza los paneles e intenta de nuevo'));
 const {width,height}=options.preserveAspect===true?meFitViewport(Number(w),Number(h),native.aspect):{width:Math.round(Number(w)),height:Math.round(Number(h))};
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<2||height<2||width>native.limits.width||height>native.limits.height)throw Error('Requested panel exceeds GPU capability');
 meFigureSize(width,height);
 const flags=mePhotoOptions(options),legends=flags.scale?mePhotoLegends(native.key,native.state,descriptor):[];
 const layout=mePhotoLayout({width,height},legends.length,flags),axes=flags.axes?mePhotoAxesMarkup(native.key,native.state,{width,height},layout):null;
 const oldW=src.width,oldH=src.height;
 // Raster copies the GPU buffer synchronously and verifies restoration; never upscale a stale frame.
 const capturedAt=new Date().toISOString(),out=mePhotoRaster(native,{width,height},'white');
 meState.lastHiRes={key:source.key,width,height,sourceBefore:[oldW,oldH],sourceDuring:[width,height],rerendered:true};
 try{if(axes)await mePhotoDrawAxes(out,axes);
 mePhotoDrawLabels(out,layout,flags,descriptor,legends);
 out.meReceipt={key:source.key,capturedAt,identity:capturedIdentity,caseName:descriptor.caseName,fieldName:descriptor.fieldName,component:descriptor.component,time:descriptor.time,dimensions:descriptor.dimensions,width,height,viewportAspect:options.preserveAspect===true?aspect:null,annotations:{...flags,scales:legends.map(({stops,uniformRgb,...d})=>d)}};
 return out
 }catch(e){meReleaseRaster(out);throw e}
}
async function meRenderSourceCanvas(source,w,h,options={}){
 if(source?.type==='plot'){
  const actual=meSources().find(s=>s.key==='plot');
  if(!meSameSource(source,actual))throw Error('Plot source changed; refresh panels');
  const capturedAt=new Date().toISOString(),canvas=meRenderPlotCanvas(w,h);canvas.meReceipt={key:source.key,capturedAt,type:'plot',title:source.title,series:actual.identity,width:canvas.width,height:canvas.height};return canvas
 }
 return meRender3DCanvas(source,w,h,options)
}
// Figure labels are properties of the ORIGINAL source, not the order in
// which the user selected or rearranged panels. Never call View B "A".
function mePanelIdentityLabel(source){
 const key=String(source?.key||'');
 if(key==='primary')return 'A';
 if(key==='difference')return 'Δ';
 if(key==='plot')return meUi('Plot','Gráfica');
 const view=/^view(\d+)$/.exec(key),number=view?Number(view[1]):NaN;
 if(Number.isSafeInteger(number)&&number>=2&&number<=26)
   return String.fromCharCode(64+number);
 throw Error('Unknown original scientific panel identity: '+key)
}
async function meDrawPanel(ctx,source,x,y,w,h,index,total,flags){
  const pad=Math.max(18,Math.round(w*.025)),header=Math.max(58,Math.round(h*.095)),footer=Math.max(68,Math.round(h*.12));
  ctx.fillStyle='#ffffff';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#d8dde4';ctx.lineWidth=2;ctx.strokeRect(x+.5,y+.5,w-1,h-1);
  ctx.fillStyle='#13202d';ctx.font='700 '+Math.max(20,Math.round(h*.032))+'px Arial';ctx.textBaseline='middle';
  mePhotoLegendText(ctx,mePanelIdentityLabel(source)+' · '+String(source.title||source.key||meUi('Panel','Panel')),x+pad,y+header*.48,w-2*pad);
  const bodyY=y+header,bodyH=h-header-footer,src=await meRenderSourceCanvas(source,w-2*pad,bodyH,{...flags,preserveAspect:true});
  if(!src)throw Error('Selected panel could not be rendered');
  const panelReceipt=src.meReceipt||{key:source.key,type:'plot',title:source.title,width:src.width,height:src.height};
  try{
    const sw=Math.max(1,src.width||src.clientWidth||1),sh=Math.max(1,src.height||src.clientHeight||1),scale=Math.min(1,(w-2*pad)/sw,bodyH/sh),dw=sw*scale,dh=sh*scale,dx=x+(w-dw)/2,dy=bodyY+(bodyH-dh)/2;
    ctx.drawImage(src,dx,dy,dw,dh)
  }finally{meReleaseRaster(src)}
  ctx.fillStyle='#405164';ctx.font='500 '+Math.max(15,Math.round(h*.022))+'px Arial';ctx.textBaseline='top';
  if(source.type!=='plot'){
    const component=source.component&&source.component!=='value'?' · '+source.component:'',meta=[source.caseName,source.fieldName+component].filter(Boolean).join(' · ');
    mePhotoLegendText(ctx,meta,x+pad,y+h-footer+10,w-2*pad)
  }else{
    mePhotoLegendText(ctx,meUi('FoamLens plot / Spatial Profile','Gráfica FoamLens / Perfil espacial'),x+pad,y+h-footer+10,w-2*pad)
  }
  return panelReceipt
}
async function meCompose(sources=meSelectedSources(),options={}){
 meRequirePanelTimeMatch(sources,meTimePolicy());
 const verify=meFreezeFigureSources(sources);
 const result=await meComposeTransaction(sources,options,verify);
 return {...result,verify}
}
async function meComposeTransaction(sources,options,verify){
  sources=[...(sources||[])];if(!sources.length)throw new Error(meUi('No panels selected.','No hay paneles seleccionados.'));
  const flags=mePhotoOptions(options.annotations||meMultiFlags()),receipts=[];verify();
  const requested=options.preset||mePreset(),preset={...requested,...meFigureSize(requested.w,requested.h)},layout=options.layout?meResolveLayout(sources,'auto',options.layout):meLayout(sources.length,sources),canvas=document.createElement('canvas');try{canvas.width=preset.w;canvas.height=preset.h;const ctx=canvas.getContext('2d');if(!ctx||canvas.width!==preset.w||canvas.height!==preset.h)throw Error('Exact figure allocation failed');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);const margin=Math.max(24,Math.round(canvas.width*.018)),gap=Math.max(22,Math.round(canvas.width*.014)),titleH=Math.max(62,Math.round(canvas.height*.07)),cols=Math.max(1,layout.cols),rows=Math.max(1,layout.rows),cellW=(canvas.width-2*margin-gap*(cols-1))/cols,cellH=(canvas.height-titleH-2*margin-gap*(rows-1))/rows;
  ctx.fillStyle='#0d1a27';ctx.font='700 '+Math.max(26,Math.round(canvas.height*.027))+'px Arial';ctx.textBaseline='middle';const custom=document.getElementById('meTitle')?.value?.trim(),title=custom||meUi('FoamLens scientific comparison','Comparación científica FoamLens');if(cellW<220||cellH<220)throw Error('Figure is too small for the selected layout; increase dimensions or select fewer panels');mePhotoLegendText(ctx,title,margin,margin+titleH*.42,canvas.width-2*margin);
  for(let i=0;i<sources.length;i++){verify();const source=sources[i],col=i%cols,row=Math.floor(i/cols);receipts.push(await meDrawPanel(ctx,source,margin+col*(cellW+gap),margin+titleH+row*(cellH+gap),cellW,cellH,i,sources.length,flags));verify()}
  ctx.fillStyle='#7a8794';ctx.font='500 '+Math.max(12,Math.round(canvas.height*.013))+'px Arial';ctx.textAlign='right';ctx.fillText('FoamLens · '+new Date().toISOString().slice(0,10),canvas.width-margin,canvas.height-8);ctx.textAlign='left';
  return{canvas,sources,preset,layout,title,hiRes:meState.lastHiRes||null,receipts,annotations:flags}
 }catch(e){meReleaseRaster(canvas);throw e}
}
async function meDownloadCanvas(canvas,name,receipt=null,printDpi=null,verify=()=>{}){
 const blob=await meEncodeFigurePng(canvas,printDpi);
 verify(); // PNG bytes are ready; state must still equal the source in those pixels.
 if(receipt){await meDownloadScientificArchive(blob,name,receipt,verify);return}
 verify();meDownloadPngBlob(blob,name)
}
let meExportBusy=false;
function meMultiFlags(){return{scale:document.getElementById('meMultiScale')?.checked??true,time:document.getElementById('meMultiTime')?.checked??true,axes:document.getElementById('meMultiAxes')?.checked??false}}
function meSetExportBusy(value){meExportBusy=value;for(const el of document.querySelectorAll('#meDialog input,#meDialog select,#meDialog button'))el.disabled=value;const cancel=document.getElementById('meCancelPanelBundle');if(cancel){cancel.hidden=!(value&&mePanelBundleActive);cancel.disabled=!(value&&mePanelBundleActive);cancel.style.display=value&&mePanelBundleActive?'':'none'}meRefreshScientificRibbon()}
async function meExport(){
 if(meScientificTransactionBusy())return;meSetExportBusy(true);
 try{
  meStatus(meUi('Rendering selected panels…','Renderizando paneles seleccionados…'));
  if(meOtherScientificBusy())throw Error('Finish video, PNG sequence or archive verification first');
  const archive=meArchiveEnabled('meMultiArchive'),printDpi=document.getElementById('meMultiPrintDpi')?.value,result=await meCompose();
  try{const receipt=archive?meFigureReceipt('multipanel',result.canvas.width,result.canvas.height,result.receipts,{title:result.title,layout:result.layout,build:meBuildIdentity(),printDpi}):null;
  await meDownloadCanvas(result.canvas,'FoamLens_'+result.preset.key+'_multipanel.png',receipt,printDpi,result.verify)}finally{meReleaseRaster(result.canvas)}
  meStatus((archive?meUi('PNG + provenance ZIP prepared: ','ZIP de PNG y procedencia preparado: '):meUi('PNG prepared for download: ','PNG preparado para descargar: '))+result.preset.w+'×'+result.preset.h+' · '+result.receipts.length+' panels')
 }catch(e){meStatus(String(e?.message||e),true)}finally{meSetExportBusy(false)}
}

/* FOAMLENS_BUNDLED_PANEL_ARCHIVE_START */
// A complete local ZIP transaction, not a set of downloads that a browser may block.
// This is an encoded-image memory budget, never a restriction on OpenFOAM data.
const meBundleBudgetBytes=128*1024*1024;
function meBundleRecordBytes(value){
 if(value instanceof Uint8Array)return value.byteLength;
 if(typeof value==='string')return new TextEncoder().encode(value).byteLength;
 throw Error('Invalid scientific bundle entry type')
}
function meBundleAddPanel(entries,manifest,source,index,records,budget=meBundleBudgetBytes){
 if(!Array.isArray(entries)||!manifest||!Array.isArray(manifest.panels)||!Number.isSafeInteger(index)||index<0||
    !/^[A-Za-z0-9_-]{1,64}$/.test(source?.key||'')||!Array.isArray(records)||
    !Number.isSafeInteger(budget)||budget<=0)throw Error('Invalid scientific panel bundle');
 const expected=['figure.png','provenance.json','figure.png.sha256'];
 if(new Set(records.map(x=>x?.name)).size!==3||expected.some(name=>!records.some(x=>x.name===name)))throw Error('Incomplete scientific panel provenance');
 const get=name=>records.find(x=>x.name===name).data;
 const png=get('figure.png'),provenance=get('provenance.json'),sidecar=get('figure.png.sha256');
 if(!(png instanceof Uint8Array)||typeof provenance!=='string'||typeof sidecar!=='string')throw Error('Invalid scientific panel evidence');
 let receipt;try{receipt=JSON.parse(provenance)}catch{throw Error('Invalid scientific panel provenance')}
 if(receipt?.schema!=='foamlens/scientific-figure-provenance/1'||receipt.kind!=='individual-panel'||
    !Array.isArray(receipt.panels)||receipt.panels.length!==1||receipt.panels[0].key!==source.key||
    !Number.isSafeInteger(receipt.figure?.width)||!Number.isSafeInteger(receipt.figure?.height)||
    receipt.image?.file!=='figure.png'||receipt.image?.bytes!==png.byteLength||
    !/^[a-f0-9]{64}$/.test(receipt.image?.sha256||'')||
    sidecar!==receipt.image.sha256+'  figure.png\n')throw Error('Mismatched panel image, source, or SHA-256 receipt');
 if(manifest.panels.some(p=>p.key===source.key)||entries.some(e=>e.name==='manifest.json'))throw Error('Duplicate scientific panel bundle identity');
 const prefix='panels/'+String(index+1).padStart(2,'0')+'-'+source.key+'/';
 const newEntries=expected.map(name=>({name:prefix+name,data:get(name)}));
 const used=entries.reduce((n,e)=>n+meBundleRecordBytes(e.data),0);
 const extra=newEntries.reduce((n,e)=>n+meBundleRecordBytes(e.data),0);
 if(used+extra>budget)throw Error('Encoded panel bundle exceeds temporary 128 MiB memory budget; use Export panels separately or a smaller raster');
 entries.push(...newEntries);
 manifest.panels.push({key:source.key,image:prefix+'figure.png',provenance:prefix+'provenance.json',
   sha256:receipt.image.sha256,width:receipt.figure.width,height:receipt.figure.height,
   caseName:receipt.panels[0].caseName||'',fieldName:receipt.panels[0].fieldName||'',time:receipt.panels[0].time??null});
}

function meBundleAbortIfRequested(requested){
 if(requested===true)throw Error('Panel bundle cancelled; no partial ZIP was prepared')
}
/* FOAMLENS_BUNDLED_PANEL_ARCHIVE_END */

/* FOAMLENS_PANEL_ZIP_AUDIT_CORE_START */
// Local, read-only integrity audit for FoamLens's own STORE-only ZIP format.
// Not a signature, source-field checksum, CFD validation, or case importer.
function meZipStoredEntries(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.byteLength<22||bytes.byteLength>meBundleBudgetBytes)
  throw Error('ZIP outside the safe 128 MiB local verification budget');
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),end=bytes.byteLength-22,u16=o=>d.getUint16(o,true),u32=o=>d.getUint32(o,true);
 if(u32(end)!==0x06054b50||u16(end+4)!==0||u16(end+6)!==0||
    u16(end+8)!==u16(end+10)||u16(end+20)!==0)throw Error('Unsupported or incomplete ZIP directory');
 const count=u16(end+10),start=u32(end+16),directorySize=u32(end+12);
 if(count<2||count>1001||start+directorySize!==end||start>end)throw Error('Invalid ZIP size, entries or directory');
 const files=new Map();let local=0,pos=start;
 for(let i=0;i<count;i++){
  if(pos+46>end||u32(pos)!==0x02014b50)throw Error('Invalid ZIP central directory');
  const flags=u16(pos+8),method=u16(pos+10),crc=u32(pos+16),packed=u32(pos+20),size=u32(pos+24),
   namelen=u16(pos+28),extra=u16(pos+30),comment=u16(pos+32),disk=u16(pos+34),offset=u32(pos+42);
  if(flags!==0||method!==0||packed!==size||!namelen||extra||comment||disk||offset!==local||
     pos+46+namelen>end||local+30+namelen+size>start)throw Error('ZIP contains unsupported compression or inconsistent offsets');
  const label=bytes.subarray(pos+46,pos+46+namelen);
  if(!label.every(x=>x>=0x20&&x<=0x7e))throw Error('ZIP contains unsafe filenames');
  const name=String.fromCharCode(...label);
  if(name.startsWith('/')||name.includes('\\')||name.includes('..')||
     !/^[A-Za-z0-9_./-]+$/.test(name)||files.has(name))throw Error('ZIP contains unsafe or duplicate paths');
  if(u32(local)!==0x04034b50||u16(local+6)!==0||u16(local+8)!==0||
     u32(local+14)!==crc||u32(local+18)!==size||u32(local+22)!==size||
     u16(local+26)!==namelen||u16(local+28)!==0||
     !label.every((x,j)=>bytes[local+30+j]===x))throw Error('ZIP local and central headers disagree');
  const content=bytes.subarray(local+30+namelen,local+30+namelen+size);
  if(((mePngCrcUpdate(0xffffffff,content)^0xffffffff)>>>0)!==crc)throw Error('ZIP CRC mismatch: '+name);
  files.set(name,content);
  local+=30+namelen+size;pos+=46+namelen
 }
 if(pos!==end||local!==start)throw Error('ZIP contains hidden or trailing local entries');
 return files
}

// A valid PNG signature, CRC, IHDR and hash are not sufficient: the compressed
// pixels must actually decode in the embedded Windows browser. Decode each
// panel sequentially and release its raster before proceeding to the next.
async function meDecodePngBlob(blob,width,height,timeoutMs=120000){
 if(!blob||blob.type!=='image/png'||!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||
    width<2||height<2||width*height>67108864)
  throw Error('PNG decoded raster exceeds the safe 256 MiB RGBA working budget');
 if(typeof createImageBitmap!=='function')throw Error('Native PNG decoder unavailable; cannot validate export pixels');
 let bitmap=null,timer,abandoned=false;
 try{
  const decoding=Promise.resolve(createImageBitmap(blob)).then(result=>{
   if(abandoned){result?.close?.();return null}return result
  });
  bitmap=await Promise.race([decoding,new Promise((_,reject)=>{
   timer=setTimeout(()=>{abandoned=true;reject(Error('PNG decode timed out; retry the scientific export'))},timeoutMs)
  })]);
  if(!bitmap||bitmap.width!==width||bitmap.height!==height)
   throw Error('Decoded PNG size does not match original scientific figure');
 }catch(e){throw Error('PNG pixels cannot be decoded as an intact scientific image: '+String(e?.message||e))}
 finally{clearTimeout(timer);bitmap?.close?.()}
}
async function meDecodePngPixels(bytes,width,height){
 if(!(bytes instanceof Uint8Array))throw Error('Invalid PNG encoded bytes');
 return meDecodePngBlob(new Blob([bytes],{type:'image/png'}),width,height)
}

// A self-hashed receipt must still describe possible, finite source annotations.
function meAuditPanelClaims(panel){
 const notes=panel?.annotations;
 if(notes==null)return{sourceRegion:null,component:null,dimensions:null,recordedColorScales:[],sourceClaims:'legacy-unverifiable'};
 if(typeof notes!=='object'||!['scale','time','axes'].every(k=>typeof notes[k]==='boolean'))
  throw Error('Invalid original scientific annotation flags');
 // A self-rehashed archive cannot convert an unknown clock into a measured
 // physical-time caption or quietly decouple the field state from its receipt.
 if(notes.time&&!Number.isFinite(panel?.time))
  throw Error('Original time annotation has no finite physical source');
 const sameTime=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&
  Math.abs(a-b)<=Math.max(1e-15,1e-10*Math.max(Math.abs(a),Math.abs(b)));
 const field=panel?.type==='3d',difference=panel?.type==='difference';
 if((field||difference)&&(!Number.isFinite(panel.time)||
   (panel.key==='difference')!==difference))
  throw Error('Scientific 3D/difference frame has invalid original physical time or view identity');
 if(field&&(!panel.identity||!Number.isFinite(panel.identity.time)||
   panel.identity.time!==panel.time||panel.identity.caseId==null||
   typeof panel.identity.region!=='string'||typeof panel.identity.association!=='string'))
  throw Error('Original field identity physical time or source is missing or differs from figure');
 if(difference){
  const pair=panel.identity,primary=pair?.primary,comparison=pair?.comparison;
  if(!primary||!comparison||!['signed','absolute','percent'].includes(pair.mode)||
    primary.caseId==null||comparison.caseId==null||
    typeof primary.region!=='string'||typeof comparison.region!=='string'||
    !sameTime(primary.time,comparison.time)||!sameTime(primary.time,panel.time))
   throw Error('Original A-B difference source clocks or mode do not match the captured figure');
 }
 // A visible vector or streamline drawn over this original frame must retain
 // its field, time and source completeness. Older archives without the vector
 // receipt remain read-only but may never claim vector evidence was checked.
 const identities=difference?[panel.identity.primary,panel.identity.comparison]:field?[panel.identity]:[];
 let vectorEvidence='not-recorded';
 for(const original of identities){
  // An effective (interpolated) B/C/D frame is NOT an original measurement
  // at that time. Reject self-rehashed source brackets/weights that cannot
  // produce the claimed effective physical time.
  const support=original.timeSupport;
  if(support){
   if(typeof support!=='object'||typeof support.interpolated!=='boolean'||
     typeof support.exact!=='boolean'||!sameTime(support.effectiveTime,original.time)||
     (support.interpolated&&(support.exact||
       !Number.isFinite(support.lowerTime)||!Number.isFinite(support.upperTime)||
       support.upperTime<=support.lowerTime||
       !Number.isFinite(support.weight)||support.weight<=0||support.weight>=1||
       !sameTime(support.lowerTime+(support.upperTime-support.lowerTime)*support.weight,original.time)))||
     (!support.interpolated&&(
       support.lowerTime!=null&&!sameTime(support.lowerTime,original.time)||
       support.upperTime!=null&&!sameTime(support.upperTime,original.time)||
       support.weight!=null&&support.weight!==0)))
    throw Error('Invalid original interpolated time support, bracket or weight');
  }
  if(!original.vector)continue;
  const v=original.vector;
  if(!v||typeof v!=='object'||!Number.isSafeInteger(v.glyphVertices)||
     !Number.isSafeInteger(v.lineVertices)||v.glyphVertices<0||v.lineVertices<0||
     typeof v.loaded!=='boolean'||typeof v.pending!=='boolean')
   throw Error('Invalid original vector/streamline provenance metadata');
  if((v.glyphVertices||v.lineVertices)&&
    (!v.loaded||v.pending||typeof v.source!=='string'||!v.source||
     !sameTime(v.time,original.time)))
   throw Error('Visible vector or streamline uses an unverified original source clock');
  vectorEvidence=(v.glyphVertices||v.lineVertices)?'source-recorded':'no-visible-vectors'
 }
 const scales=notes.scales??[];
 if(!Array.isArray(scales)||scales.length>64||
    (notes.scale&&scales.length===0)||(!notes.scale&&scales.length))
  throw Error('Original scientific color-scale evidence does not match annotation flags');
 const measured=new Set();
 const recordedColorScales=scales.map(v=>{
  if(!v||typeof v.region!=='string'||typeof v.field!=='string'||
    typeof v.component!=='string'||typeof v.unit!=='string'||typeof v.palette!=='string'||
    !Number.isFinite(v.time)||!Number.isFinite(v.min)||!Number.isFinite(v.max)||v.max<v.min||
    !['viridis','turbo','coolwarm'].includes(v.palette))
   throw Error('Invalid recorded scientific color scale or physical time');
  const key=JSON.stringify([v.region,v.field,v.component,v.time]);
  if(measured.has(key))throw Error('Duplicate original scientific color-scale claim');
  measured.add(key);
  // Primary-region color scales must describe the field/component that the
  // original renderer actually captured. A rehashed ZIP may not relabel T
  // as Ux (or a vector component) and still claim faithful source evidence.
  // Other visible regions retain independent field and clock selection.
  if(field&&v.region===panel.identity?.region){
   if(v.field!==panel.fieldName||v.component!==(panel.component??''))
    throw Error('Original primary color-scale field/component differs from captured source');
   if(v.time!==panel.time)
    throw Error('Original primary color-scale time differs from captured field');
  }
  if(difference){
   // An A-B colorbar is itself a computed scalar and has no independent
   // region label. It is not a secondary measured OpenFOAM region.
   if(v.region!==''||v.field!==panel.fieldName||
      v.component!==(panel.component??'')||!sameTime(v.time,panel.time)||
      v.palette!==(panel.identity.mode==='absolute'?'turbo':'coolwarm')||
      (panel.identity.mode==='percent'&&v.unit!=='%'))
    throw Error('Original A-B difference color scale or physical time does not match source');
  }
  return{region:v.region,field:v.field,component:v.component,unit:v.unit,
   time:v.time,min:v.min,max:v.max,palette:v.palette}
 });
 return{sourceClaims:'self-consistent-only',sourceRegion:typeof panel?.identity?.region==='string'?panel.identity.region:null,
  component:typeof panel?.component==='string'?panel.component:null,
  dimensions:typeof panel?.dimensions==='string'?panel.dimensions:null,recordedColorScales,
  vectorEvidence,timeSupport:field?(panel.identity.timeSupport??null):null,
  differenceSources:difference?{
   primaryTime:panel.identity.primary.time,comparisonTime:panel.identity.comparison.time,
   primaryTimeSupport:panel.identity.primary.timeSupport??null,
   comparisonTimeSupport:panel.identity.comparison.timeSupport??null,
   mode:panel.identity.mode}:null}
}
async function meAuditPanelZip(file,digest,progress=()=>{},decodeImage=meDecodePngPixels){
 if(typeof digest!=='function'||typeof decodeImage!=='function'||!file)throw Error('Local SHA-256 or PNG decode audit unavailable');
 if(!(file instanceof Uint8Array)&&(!Number.isSafeInteger(file.size)||file.size>meBundleBudgetBytes))
  throw Error('ZIP exceeds the safe 128 MiB input budget');
 const bytes=file instanceof Uint8Array?file:new Uint8Array(await file.arrayBuffer());
 if(bytes.byteLength>meBundleBudgetBytes)throw Error('ZIP exceeds 128 MiB; verify a smaller local archive');
 const files=meZipStoredEntries(bytes),decoder=new TextDecoder('utf-8',{fatal:true});
 const text=name=>{const data=files.get(name);if(!data)throw Error('Missing scientific ZIP entry: '+name);return decoder.decode(data)};
 let manifest;try{manifest=JSON.parse(text('manifest.json'))}catch{throw Error('Missing or unreadable panel bundle manifest')}
 if(manifest?.schema!=='foamlens/scientific-panel-bundle/1'||!Array.isArray(manifest.panels)||!manifest.panels.length||
    manifest.panels.length>333||files.size!==1+3*manifest.panels.length)throw Error('Invalid or incomplete scientific panel manifest');
 const seen=new Set(),result=[];
 for(let i=0;i<manifest.panels.length;i++){
  const p=manifest.panels[i],key=p?.key;
  if(typeof key!=='string'||!/^[A-Za-z0-9_-]{1,64}$/.test(key)||seen.has(key))throw Error('Duplicate or unsafe scientific panel identity');
  seen.add(key);
  const base='panels/'+String(i+1).padStart(2,'0')+'-'+key+'/',img=base+'figure.png',prov=base+'provenance.json',sha=base+'figure.png.sha256';
  if(p.image!==img||p.provenance!==prov||!files.has(img)||!files.has(sha)||!files.has(prov)||
     !/^[a-f0-9]{64}$/.test(p.sha256||''))throw Error('Selected panel files or checksum are missing');
  const pixels=files.get(img);let receipt;
  try{receipt=JSON.parse(text(prov))}catch{throw Error('Invalid scientific provenance for '+key)}
  if(receipt?.schema!=='foamlens/scientific-figure-provenance/1'||receipt.kind!=='individual-panel'||
     receipt.panels?.length!==1||receipt.panels[0]?.key!==key||
     receipt.image?.file!=='figure.png'||receipt.image?.bytes!==pixels.byteLength||
     receipt.image?.sha256!==p.sha256||receipt.figure?.width!==p.width||receipt.figure?.height!==p.height||
     (receipt.panels[0].caseName||'')!==(p.caseName||'')||
     (receipt.panels[0].fieldName||'')!==(p.fieldName||'')||
     (receipt.panels[0].time??null)!==(p.time??null)||
     text(sha)!==p.sha256+'  figure.png\n')throw Error('Scientific receipt/manifest mismatch: '+key);
  const dims=mePngDimensions(pixels);
  if(dims.width!==p.width||dims.height!==p.height||dims.width!==receipt.panels[0].width||
     dims.height!==receipt.panels[0].height)throw Error('PNG resolution differs from captured evidence: '+key);
  meVerifyPrintDensity(pixels,receipt.figure.printDensity);
  // Version 1 bundles from #436 predate provenance hashes. Preserve read-only
  // compatibility but label their metadata as UNVERIFIED, never certified.
  let provenanceIntegrity='legacy-unhashed';
  if(p.provenanceSha256!==undefined){
   if(!/^[a-f0-9]{64}$/.test(p.provenanceSha256))throw Error('Invalid scientific provenance SHA-256: '+key);
   const phash=new Uint8Array(await digest(files.get(prov)));
   if(phash.length!==32||Array.from(phash,x=>x.toString(16).padStart(2,'0')).join('')!==p.provenanceSha256)
    throw Error('Scientific provenance SHA-256 mismatch: '+key);
   provenanceIntegrity='sha256-verified'
  }
  const hash=new Uint8Array(await digest(pixels));
  if(hash.byteLength!==32||Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('')!==p.sha256)
   throw Error('PNG SHA-256 mismatch: '+key);
  await decodeImage(pixels,dims.width,dims.height);
  result.push({key,caseName:p.caseName||'',fieldName:p.fieldName||'',time:p.time??null,provenanceIntegrity,
    ...meAuditPanelClaims(receipt.panels[0]),width:dims.width,height:dims.height,sha256:p.sha256,
    annotationFlags:receipt.panels[0].annotations?{
     scale:receipt.panels[0].annotations.scale===true,
     time:receipt.panels[0].annotations.time===true,
     axes:receipt.panels[0].annotations.axes===true}:null});
  progress(i+1,manifest.panels.length)
 }
 const archiveHash=new Uint8Array(await digest(bytes));
 if(archiveHash.byteLength!==32)throw Error('Unable to verify complete ZIP SHA-256');
 return {schema:'foamlens/local-figure-integrity-audit/1',verifiedAt:new Date().toISOString(),
   archive:{bytes:bytes.byteLength,sha256:Array.from(archiveHash,x=>x.toString(16).padStart(2,'0')).join('')},
   panelCount:result.length,panels:result,integrity:'CRC-32 ZIP/PNG and SHA-256 PNG; provenance SHA-256 when present',
   limitations:'Self-contained checksum audit only; not a digital signature, experimental validation, or proof that independently captured physical times are synchronized.'}
}

// Scientific PHOTO and COMPOSITE archives use the same ZIP+PNG integrity contract
// as the HD batch. Three-entry old archives remain readable but their provenance
// is explicitly NOT independently hash-verified.
async function meAuditFigureZip(file,digest,progress=()=>{},decodeImage=meDecodePngPixels){
 if(typeof digest!=='function'||typeof decodeImage!=='function'||!file)
  throw Error('Scientific figure ZIP requires SHA-256 and PNG decoding');
 if(!(file instanceof Uint8Array)&&(!Number.isSafeInteger(file.size)||file.size>meBundleBudgetBytes))
  throw Error('Scientific figure ZIP exceeds the 128 MiB verification budget');
 const bytes=file instanceof Uint8Array?file:new Uint8Array(await file.arrayBuffer());
 const files=meZipStoredEntries(bytes),required=['figure.png','provenance.json','figure.png.sha256'];
 if(![3,4].includes(files.size)||required.some(name=>!files.has(name))||
    (files.size===4&&!files.has('provenance.json.sha256')))
  throw Error('Invalid original scientific figure ZIP contents');
 const read=name=>new TextDecoder('utf-8',{fatal:true}).decode(files.get(name));
 let receipt;try{receipt=JSON.parse(read('provenance.json'))}catch{throw Error('Invalid scientific figure receipt')}
 const png=files.get('figure.png'),image=receipt?.image;
 // A photograph is one original captured view, not a self-hashed synthetic
 // multipanel. Give the actual source-contract failure before PNG/hash checks.
 if(receipt&&['photo','individual-panel','multipanel'].includes(receipt.kind)&&
    Array.isArray(receipt.panels)&&(
      receipt.panels.length>333||
      (receipt.kind!=='multipanel'&&receipt.panels.length!==1)||
      receipt.panels.some(p=>p?.type!=='plot'&&(
        Number.isSafeInteger(p?.width)&&p.width>receipt.figure?.width||
        Number.isSafeInteger(p?.height)&&p.height>receipt.figure?.height))))
  throw Error('Invalid original scientific figure ZIP panel layout');
 if(receipt?.schema!=='foamlens/scientific-figure-provenance/1'||
    !['photo','multipanel','individual-panel'].includes(receipt.kind)||
    !Array.isArray(receipt.panels)||!receipt.panels.length||receipt.panels.length>333||
    (receipt.kind!=='multipanel'&&receipt.panels.length!==1)||
    new Set(receipt.panels.map(p=>p?.key)).size!==receipt.panels.length||
    receipt.panels.some(p=>typeof p?.key!=='string'||!p.key||p.key.length>64||
      (p.type!=='plot'&&Number.isSafeInteger(p.width)&&p.width>receipt.figure.width)||
      (p.type!=='plot'&&Number.isSafeInteger(p.height)&&p.height>receipt.figure.height))||
    !Number.isSafeInteger(receipt.figure?.width)||!Number.isSafeInteger(receipt.figure?.height)||
    image?.file!=='figure.png'||image?.mime!=='image/png'||image?.bytes!==png.length||
    !/^[a-f0-9]{64}$/.test(image?.sha256||'')||
    read('figure.png.sha256')!==image.sha256+'  figure.png\n')
  throw Error('Scientific image receipt and checksum do not match');
 const dimensions=mePngDimensions(png);
 if(dimensions.width!==receipt.figure.width||dimensions.height!==receipt.figure.height)
  throw Error('Scientific figure PNG dimensions do not match receipt');
 meVerifyPrintDensity(png,receipt.figure.printDensity);
 const actual=new Uint8Array(await digest(png));
 if(actual.length!==32||Array.from(actual,x=>x.toString(16).padStart(2,'0')).join('')!==image.sha256)
  throw Error('Scientific figure PNG SHA-256 mismatch');
 let provenanceIntegrity='legacy-unhashed';
 if(files.has('provenance.json.sha256')){
  const declared=read('provenance.json.sha256'),hash=new Uint8Array(await digest(files.get('provenance.json')));
  if(hash.length!==32||declared!==Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('')+'  provenance.json\n')
   throw Error('Scientific figure provenance SHA-256 mismatch');
  provenanceIntegrity='sha256-verified'
 }
 await decodeImage(png,dimensions.width,dimensions.height);
 progress(receipt.panels.length,receipt.panels.length);
 const archiveHash=new Uint8Array(await digest(bytes));
 if(archiveHash.length!==32)throw Error('Unable to digest the verified figure ZIP');
 return {schema:'foamlens/local-figure-integrity-audit/1',verifiedAt:new Date().toISOString(),
  figureKind:receipt.kind,provenanceIntegrity,panelCount:receipt.panels.length,
  figure:{width:dimensions.width,height:dimensions.height,
   printDensity:receipt.figure.printDensity||null},
  archive:{bytes:bytes.byteLength,sha256:Array.from(archiveHash,x=>x.toString(16).padStart(2,'0')).join('')},
  panels:receipt.panels.map(p=>({key:p.key,type:p.type||'',...meAuditPanelClaims(p),caseName:p.caseName||'',
   fieldName:p.fieldName||'',time:Number.isFinite(p.time)?p.time:null,
   width:Number.isSafeInteger(p.width)?p.width:null,
   height:Number.isSafeInteger(p.height)?p.height:null,
   composedFigureWidth:dimensions.width,composedFigureHeight:dimensions.height,
   sha256:image.sha256,
   provenanceIntegrity,annotationFlags:p.annotations?{
    scale:p.annotations.scale===true,time:p.annotations.time===true,axes:p.annotations.axes===true}:null})),
  integrity:'ZIP CRC and PNG CRC, PNG SHA-256 and rendered image decode; provenance hash when present',
  limitations:'Self-consistency only: no external digital signature, numerical field authenticity, physical synchronization, or experimental validation.'}
}
async function meAuditScientificZip(file,digest,progress=()=>{},decodeImage=meDecodePngPixels){
 if(!file)throw Error('Select a scientific ZIP first');
 if(!(file instanceof Uint8Array)&&(!Number.isSafeInteger(file.size)||file.size>meBundleBudgetBytes))
  throw Error('Scientific ZIP exceeds the 128 MiB local verification budget');
 const bytes=file instanceof Uint8Array?file:new Uint8Array(await file.arrayBuffer());
 const files=meZipStoredEntries(bytes);
 return files.has('manifest.json')?meAuditPanelZip(bytes,digest,progress,decodeImage):
  meAuditFigureZip(bytes,digest,progress,decodeImage)
}

/* FOAMLENS_PANEL_ZIP_AUDIT_CORE_END */

// Select the right original scientific verifier by inspecting actual ZIP content,
// not filename, selected workspace or whether a case happens to be loaded.
// Photo/composition/panel receipts and physical-time frame chains have distinct
// provenance contracts; neither verifier may silently accept the other's format.
function meScientificZipKind(bytes){
 const entries=meZipStoredEntries(bytes);
 if(!entries.has('manifest.json'))return 'figure';
 let manifest;
 try{manifest=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(entries.get('manifest.json')))}
 catch{throw Error('Scientific ZIP contains unreadable original manifest')}
 if(manifest?.schema==='foamlens/scientific-panel-bundle/1')return 'panels';
 if(manifest?.schema==='foamlens/scientific-time-frame-sequence/1')return 'time-sequence';
 throw Error('Unsupported original scientific ZIP manifest schema')
}
async function meAuditSelectedScientificArchives(files,digest,progress=()=>{},decodeImage=meDecodePngPixels,verifyFrames=null){
 if(!Array.isArray(files)||!files.length||files.length>1001||typeof digest!=='function'||
    typeof progress!=='function'||typeof decodeImage!=='function')
  throw Error('Select one scientific ZIP or all matching original time-sequence parts');
 for(const file of files){
  if(file instanceof Uint8Array){
   if(file.byteLength<22||file.byteLength>meBundleBudgetBytes)throw Error('Scientific ZIP exceeds safe local verification budget');
  }else if(!Number.isSafeInteger(file?.size)||file.size<22||file.size>meBundleBudgetBytes||
     typeof file.arrayBuffer!=='function')
   throw Error('Scientific ZIP exceeds safe local verification budget or changed before reading')
 }
 // Multiple selected archives are legal ONLY as a complete, SHA-256-linked
 // temporal chain. The original time-sequence auditor owns every part.
 if(files.length>1){
  if(typeof verifyFrames!=='function')throw Error('Original physical-time sequence verifier unavailable');
  const report=await verifyFrames(files,progress,digest);
  if(!report?.complete||report?.verifiedParts!==files.length)
   throw Error('Incomplete original scientific PNG ZIP sequence');
  return {...report,kind:'time-sequence',simulationValidated:false,
   limitations:'CRC, original PNG pixels and source receipts; NOT CFD or experiment validation'}
 }
 const input=files[0],bytes=input instanceof Uint8Array?input:new Uint8Array(await input.arrayBuffer());
 if(!(input instanceof Uint8Array)&&bytes.byteLength!==input.size)throw Error('Selected scientific ZIP changed during reading');
 const kind=meScientificZipKind(bytes);
 if(kind==='time-sequence'){
  if(typeof verifyFrames!=='function')throw Error('Original physical-time sequence verifier unavailable');
  const archive=input instanceof Uint8Array?{
   size:bytes.byteLength,arrayBuffer:async()=>bytes.slice().buffer
  }:input;
  const report=await verifyFrames([archive],progress,digest);
  if(!report?.complete||report?.verifiedParts!==1)
   throw Error('Incomplete original scientific PNG sequence ZIP');
  return {...report,kind,simulationValidated:false,
   limitations:'CRC, original PNG pixels and source receipts; NOT CFD or experiment validation'}
 }
 const report=kind==='panels'?await meAuditPanelZip(bytes,digest,progress,decodeImage):
  await meAuditFigureZip(bytes,digest,progress,decodeImage);
 return {...report,kind,simulationValidated:false}
}

let meZipAuditBusy=false,meLastZipAudit=null;
// One application-level scientific image transaction: no concurrent audit,
// photo or ZIP export may overwrite the shared receipt/status or source state.
function meScientificTransactionBusy(){return mePhotoBusy||meExportBusy||meZipAuditBusy}
// The three original scientific exporters use the same WebGL frames and
// measured time/scale sources. Prevent cross-engine capture/audit collisions.
function meOtherScientificBusy(){
 try{return !!((typeof vaState!=='undefined'&&vaState.exporting)||
  (typeof window!=='undefined'&&window.FoamLensScientificFrames?.isBusy?.()))}
 catch{return true}
}
function meRefreshScientificRibbon(){
 if(typeof window!=='undefined')window.FoamLensGranadaExport?.refresh?.()
}
async function meVerifySelectedScientificZips(files){
 if(meScientificTransactionBusy()||meOtherScientificBusy()||!Array.isArray(files)||!files.length)return;
 const status=document.getElementById('meZipAuditStatus'),save=document.getElementById('meZipAuditSave'),
  input=document.getElementById('meZipAuditInput');
 if(!status||!save||!input)return;
 meZipAuditBusy=true;meLastZipAudit=null;save.hidden=true;save.disabled=true;input.disabled=true;
 meRefreshScientificRibbon();
 try{
  if(!globalThis.crypto?.subtle)throw Error('Local SHA-256 unavailable');
  status.textContent=meUi('Checking original scientific ZIP integrity locally…',
    'Verificando integridad original del ZIP científico localmente…');
  const digest=bytes=>globalThis.crypto.subtle.digest('SHA-256',bytes);
  const audit=await meAuditSelectedScientificArchives(files,digest,
   (n,total)=>{status.textContent=meUi('Verified ','Verificados ')+n+' / '+total},
   meDecodePngPixels,
   (parts,progress,hash)=>window.FoamLensScientificFrames?.verifySelectedParts?.(parts,progress,hash));
  meLastZipAudit=audit;
  if(audit.kind==='time-sequence'){
   status.textContent=meUi('Original physical-time PNG sequence verified: ',
      'Secuencia PNG de tiempos físicos originales verificada: ')+
    audit.verifiedFrames+' / '+audit.expectedFrames+meUi(' frames',' fotogramas')+
    ' · '+audit.verifiedParts+meUi(' ZIP parts',' partes ZIP')+
    ' · t='+audit.originalStart+'…'+audit.originalEnd+' s\n'+
    meUi('This verifies ZIP/PNG/source metadata, NOT CFD simulation physics.',
      'Se verifica ZIP/PNG/metadatos de origen, NO la física CFD.');
  }else{
   status.textContent=meUi('Integrity verified for ','Integridad verificada para ')+
    audit.panelCount+meUi(' panels',' paneles')+' · '+audit.kind+'\n'+
    audit.panels.map(p=>p.key+' · '+p.caseName+' · '+p.fieldName+
     (p.time==null?'':' · t='+p.time+' s'+(p.sourceClaims==='legacy-unverifiable'?
      meUi(' (clock not verified)',' (tiempo no verificado)'):''))+
     ' · '+p.width+'×'+p.height+' px'+
     (p.differenceSources?'\n  '+meUi('A-B original clocks: ','Tiempos originales A-B: ')+
      'A='+p.differenceSources.primaryTime+' s, B='+p.differenceSources.comparisonTime+
      ' s · '+p.differenceSources.mode+
      (p.differenceSources.comparisonTimeSupport?.interpolated?
       '\n  '+meUi('B interpolated from native times: ',
         'B interpolado desde tiempos originales: ')+
        p.differenceSources.comparisonTimeSupport.lowerTime+'…'+
        p.differenceSources.comparisonTimeSupport.upperTime+' s · w='+
        p.differenceSources.comparisonTimeSupport.weight:''):'')+
     (p.timeSupport?.interpolated?'\n  '+
      meUi('Interpolated from original physical times: ',
        'Interpolado desde tiempos físicos originales: ')+
      p.timeSupport.lowerTime+'…'+p.timeSupport.upperTime+' s · w='+
      p.timeSupport.weight:'')+
     (p.vectorEvidence==='source-recorded'?'\n  '+
      meUi('Vector/streamline source clock recorded (self-consistent only)',
        'Tiempo de vector/línea de corriente registrado (solo coherencia interna)'):'')+
     (p.recordedColorScales?.length?'\n  '+meUi('Recorded scale claims: ','Escalas declaradas: ')+
      p.recordedColorScales.map(v=>v.region+' · '+v.field+' ['+v.unit+'] '+
       v.min+'…'+v.max+' · t='+v.time+' s').join('; '):'')).join('\n')+'\n'+
    (audit.panels.some(p=>p.sourceClaims==='legacy-unverifiable')?
     meUi('Archive lacks original source annotations; image integrity does not verify physical time or scale claims.\n',
      'El archivo no tiene anotaciones de origen; la integridad de imagen no verifica tiempos físicos ni escalas.\n'):'')+
    (audit.panels.some(p=>p.provenanceIntegrity==='legacy-unhashed')?
     meUi('Legacy archive: provenance JSON has no independent SHA-256.\n',
      'Archivo antiguo: el JSON de procedencia no tiene SHA-256 independiente.\n'):'')+
    meUi('This checks files and provenance, NOT the physical simulation.',
     'Esto comprueba archivos y procedencia, NO la simulación física.');
  }
  save.hidden=false;save.disabled=false
 }catch(e){status.textContent=meUi('ZIP verification failed: ','Verificación ZIP fallida: ')+String(e?.message||e)}
 finally{meZipAuditBusy=false;input.disabled=false;meRefreshScientificRibbon()}
}
// A Ribbon route should open the original read-only verifier, not an exporter.
function meOpenScientificVerifier(){
 meOpen();
 const input=document.getElementById('meZipAuditInput');
 input?.scrollIntoView?.({block:'center'});
 input?.focus?.();
 return !!input
}
function meDownloadZipAudit(){
 if(!meLastZipAudit)return;
 const data=JSON.stringify(meLastZipAudit,null,2)+'\n',url=URL.createObjectURL(new Blob([data],{type:'application/json'})),
   a=document.createElement('a');
 try{a.href=url;a.download='FoamLens_'+(meLastZipAudit.kind==='time-sequence'?'time_sequence':'figure')+'_integrity_audit.json';document.body.appendChild(a);a.click()}
 finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),2500)}
}


let mePanelBundleActive=false,mePanelBundleCancelled=false;
function meCancelPanelBundle(){
 if(!mePanelBundleActive)return;
 mePanelBundleCancelled=true;
 meStatus(meUi('Cancelling panel bundle safely…','Cancelando el paquete de paneles de forma segura…'))
}
async function meExportPanelBundle(){
 if(meScientificTransactionBusy())return;
 mePanelBundleActive=true;mePanelBundleCancelled=false;meSetExportBusy(true);
 try{
  if(meOtherScientificBusy())throw Error('Finish video, PNG sequence or archive verification first');
  if(typeof cgStoreZip!=='function'||typeof cgDownloadZip!=='function'||!globalThis.crypto?.subtle)
   throw Error(meUi('Local ZIP and SHA-256 are unavailable; export panels separately','ZIP y SHA-256 locales no disponibles; exporta los paneles por separado'));
  const sources=meSelectedSources();
  if(!sources.length)throw Error(meUi('No panels selected.','No hay paneles seleccionados.'));
  meRequirePanelTimeMatch(sources,meTimePolicy());
  const verify=meFreezeFigureSources(sources),printDpi=document.getElementById('meMultiPrintDpi')?.value,
    annotations=meMultiFlags(),base=mePreset(),
    panelPreset={...base,...(base.key==='custom'||base.key==='4k'||base.key==='8k'
      ?{w:base.w,h:base.h}:{w:Math.max(1800,Math.round(base.w*.75)),h:Math.max(1200,Math.round(base.h*.75))}),key:base.key+'-panel'};
  const manifest={schema:'foamlens/scientific-panel-bundle/1',createdAt:new Date().toISOString(),
    build:meBuildIdentity(),sourceEvidence:'captured per panel; not proof of synchronized CFD times',
    privacy:'original case paths and numerical arrays excluded',panels:[]},entries=[];
  for(let i=0;i<sources.length;i++){
   meBundleAbortIfRequested(mePanelBundleCancelled);verify();const source=sources[i];
   meStatus(meUi('Preparing verified ZIP panel ','Preparando panel ZIP verificado ')+(i+1)+' / '+sources.length);
   const result=await meComposeTransaction([source],{preset:panelPreset,layout:{cols:1,rows:1},annotations},verify);
   try{
    meBundleAbortIfRequested(mePanelBundleCancelled);
    const receipt=meFigureReceipt('individual-panel',result.canvas.width,result.canvas.height,result.receipts,
      {title:result.title,layout:result.layout,build:manifest.build,printDpi});
    const blob=await meEncodeFigurePng(result.canvas,printDpi);
    meBundleAbortIfRequested(mePanelBundleCancelled);
    const records=await meScientificArchiveEntries(blob,receipt,bytes=>globalThis.crypto.subtle.digest('SHA-256',bytes));
    const provenanceBytes=new TextEncoder().encode(records.find(r=>r.name==='provenance.json').data);
    const provenanceHash=new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',provenanceBytes));
    if(provenanceHash.byteLength!==32)throw Error('Scientific provenance digest unavailable');
    meBundleAbortIfRequested(mePanelBundleCancelled);meBundleAddPanel(entries,manifest,source,i,records);
    manifest.panels[manifest.panels.length-1].provenanceSha256=
      Array.from(provenanceHash,x=>x.toString(16).padStart(2,'0')).join('');
   }finally{meReleaseRaster(result.canvas)}
   verify();
  }
  const manifestText=JSON.stringify(manifest,null,2)+'\n';
  if(entries.reduce((n,e)=>n+meBundleRecordBytes(e.data),0)+meBundleRecordBytes(manifestText)>meBundleBudgetBytes)
   throw Error('Encoded panel bundle exceeds temporary 128 MiB budget; export separately');
  entries.push({name:'manifest.json',data:manifestText});
  meBundleAbortIfRequested(mePanelBundleCancelled);verify();
  // Verify the exact assembled ZIP, not only its constituent PNGs, BEFORE
  // offering a download. A partial or mismatched archive must never escape.
  const zipBytes=cgStoreZip(entries);
  meStatus(meUi('Verifying complete scientific ZIP…','Verificando ZIP científico completo…'));
  const completedAudit=await meAuditPanelZip(zipBytes,bytes=>globalThis.crypto.subtle.digest('SHA-256',bytes),
    (n,total)=>{meBundleAbortIfRequested(mePanelBundleCancelled);
      meStatus(meUi('Verifying ZIP panel ','Verificando panel ZIP ')+n+' / '+total)});
  meBundleAbortIfRequested(mePanelBundleCancelled);verify();
  if(completedAudit.panels.length!==manifest.panels.length||completedAudit.panels.some(p=>p.provenanceIntegrity!=='sha256-verified'))
   throw Error('New scientific ZIP was not fully verified; refusing to deliver it');
  cgDownloadZip('FoamLens_'+base.key+'_verified_panels.zip',zipBytes);
  meLastZipAudit=completedAudit;
  const auditStatus=document.getElementById('meZipAuditStatus'),saveAudit=document.getElementById('meZipAuditSave');
  if(auditStatus)auditStatus.textContent=meUi('New export verified: ','Nueva exportación verificada: ')+completedAudit.panelCount+meUi(' panels',' paneles');
  if(saveAudit){saveAudit.hidden=false;saveAudit.disabled=false}
  meStatus(meUi('One local ZIP prepared with verified PNGs and provenance for ','ZIP local preparado con PNG y procedencia verificados para ')+manifest.panels.length+meUi(' panels',' paneles'))
 }catch(e){meStatus(String(e?.message||e),true)}
 finally{mePanelBundleActive=false;meSetExportBusy(false)}
}

async function meExportPanels(){
 if(meScientificTransactionBusy())return;
 meSetExportBusy(true);let prepared=0;
 try{
  if(meOtherScientificBusy())throw Error('Finish video, PNG sequence or archive verification first');
  const sources=meSelectedSources();
  if(!sources.length)throw Error(meUi('No panels selected.','No hay paneles seleccionados.'));
  meRequirePanelTimeMatch(sources,meTimePolicy());
  const verifySources=meFreezeFigureSources(sources),archive=meArchiveEnabled('meMultiArchive'),
   printDpi=document.getElementById('meMultiPrintDpi')?.value,annotations=meMultiFlags(),
   base=mePreset(),panelPreset={...base,...(base.key==='custom'||base.key==='4k'||base.key==='8k'
    ?{w:base.w,h:base.h}:{w:Math.max(1800,Math.round(base.w*.75)),
     h:Math.max(1200,Math.round(base.h*.75))}),key:base.key+'-panel'};
  // Stage AND validate every panel before dispatching the first download.
  // The previous loop could deliver incomplete scientific batches on later drift.
  const staged=[];let bytes=0;
  for(let i=0;i<sources.length;i++){
   verifySources();meStatus(meUi('Verifying panel ','Verificando panel ')+(i+1)+' / '+sources.length);
   const source=sources[i],result=await meComposeTransaction([source],
    {preset:panelPreset,layout:{cols:1,rows:1},annotations},verifySources);
   try{
    const receipt=archive?meFigureReceipt('individual-panel',result.canvas.width,
     result.canvas.height,result.receipts,{title:result.title,layout:result.layout,build:meBuildIdentity(),printDpi}):null;
    const blob=await meEncodeFigurePng(result.canvas,printDpi);
    verifySources();
    const data=archive?await meBuildScientificArchive(blob,receipt):blob;
    verifySources();
    bytes+=archive?data.byteLength:blob.size;
    if(bytes>meBundleBudgetBytes)throw Error(meUi(
     'Staged images exceed the temporary 128 MiB encoded-image budget; reduce resolution or select fewer panels',
     'Las imágenes exceden el presupuesto temporal de 128 MiB; reduce la resolución o selecciona menos paneles'));
    staged.push({name:'FoamLens_panel_'+String(i+1)+'_'+String(source.key).replace(/\W+/g,'_')+'.png',data,archive});
   }finally{meReleaseRaster(result.canvas)}
  }
  // No async pause exists between final source verification and dispatch.
  verifySources();
  for(const file of staged){
   if(file.archive)cgDownloadZip(file.name.replace(/\.png$/i,'.zip'),file.data);
   else meDownloadPngBlob(file.data,file.name);
   prepared++
  }
  meStatus((archive?meUi('Verified individual ZIPs prepared: ','ZIP individuales verificados preparados: '):
   meUi('Verified individual PNGs prepared: ','PNG individuales verificados preparados: '))+prepared)
 }catch(e){meStatus(meUi('Prepared before error: ','Preparados antes del error: ')+prepared+' · '+String(e?.message||e),true)}
 finally{meSetExportBusy(false)}
}
function meStatus(text,error=false){const e=document.getElementById('meStatus');if(!e)return;e.textContent=String(text||'');e.classList.toggle('error',!!error)}
function meRefreshSources(){
  const list=document.getElementById('meSourceList');if(!list)return;const old=new Set([...list.querySelectorAll('input:checked')].map(x=>x.value)),sources=meSources();meState.lastSources=sources;
  list.innerHTML=sources.length?sources.map((s,i)=>'<label class="meSource"><input type="checkbox" data-me-source value="'+meSafe(s.key)+'" '+((list.dataset.initialized==='true'?old.has(String(s.key)):true)?'checked':'')+'> <span><b>'+meSafe(s.title)+'</b><small>'+meSafe(s.type==='plot'?meUi('Plot / Spatial Profile','Gráfica / Perfil espacial'):(typeof s.time==='number'&&Number.isFinite(s.time)?'t='+meFmt(s.time)+' s':'3D'))+'</small></span></label>').join(''):'<div class="smallnote">'+meUi('Open Field Workspace or a plot first.','Abre primero Field Workspace o una gráfica.')+'</div>';list.dataset.initialized='true';meRefreshTimeEvidence()
}
function meRefreshSize(){const row=document.getElementById('meCustomSize'),note=document.getElementById('meSizeNote');if(!row||!note)return;const custom=document.getElementById('mePreset')?.value==='custom';row.hidden=!custom;row.style.display=custom?'grid':'none';try{const {w,h}=mePreset();note.textContent=w+' × '+h+' px · '+meUi('raw canvas','lienzo sin comprimir')+' ~'+Math.ceil(w*h*4/1048576)+' MiB'+mePrintDensityLabel(w,h,document.getElementById('meMultiPrintDpi')?.value);note.classList.remove('error')}catch(e){note.textContent=String(e.message||e);note.classList.add('error')}}
function meOpen(){meInstall();const panel=document.getElementById('meDialog');panel?.classList.add('open');meState.open=true;const list=document.getElementById('meSourceList');if(list)delete list.dataset.initialized;meRefreshSources();meRefreshSize();meStatus('')}
function meClose(){if(meScientificTransactionBusy())return;document.getElementById('meDialog')?.classList.remove('open');meState.open=false;meState.lastSources=[];const list=document.getElementById('meSourceList');if(list)delete list.dataset.initialized}
function meInstall(){
  if(document.getElementById('meDialog'))return;
  const style=document.createElement('style');style.id='meStyles';style.textContent='.meOverlay{position:fixed;inset:0;z-index:11000;display:none;align-items:center;justify-content:center;background:rgba(2,8,18,.68);backdrop-filter:blur(10px);padding:20px}.meOverlay.open{display:flex}.meDialog{width:min(760px,96vw);max-height:90vh;overflow:auto;background:var(--panel);border:1px solid var(--line);border-radius:20px;padding:18px;box-shadow:0 28px 80px rgba(0,0,0,.38)}.meHead{display:flex;justify-content:space-between;gap:12px;align-items:center}.meHead h3{margin:0}.meSourceList{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:12px 0}.meSource{display:flex;gap:8px;align-items:flex-start;border:1px solid var(--line);border-radius:10px;padding:8px;background:var(--panel2)}.meSource span{min-width:0}.meSource b,.meSource small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.meSource small{margin-top:2px;color:var(--muted);font-size:8px}.meActions{display:flex;gap:7px;flex-wrap:wrap;margin-top:12px}.meActions .btn{flex:1}.meGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}@media(max-width:650px){.meSourceList,.meGrid{grid-template-columns:1fr}}';document.head.appendChild(style);
  const overlay=document.createElement('div');overlay.id='meDialog';overlay.className='meOverlay';overlay.innerHTML='<div class="meDialog"><div class="meHead"><div><h3>'+meUi('Multi-panel scientific figure','Figura científica multipanel')+'</h3><div class="smallnote">'+meUi('Compose 3D views, Difference and the current plot / Spatial Profile.','Combina vistas 3D, Difference y la gráfica / Perfil espacial actual.')+'</div></div><button class="btn tiny" id="meClose" type="button">×</button></div><div class="meGrid" style="margin-top:12px"><div class="field"><label>'+meUi('Preset','Preset')+'</label><select id="mePreset"><option value="thesis">Thesis 2400×1600</option><option value="thesis-hires">Thesis Hi-Res 3200×2000</option><option value="paper">Paper 2400×1800</option><option value="presentation">Presentation 1920×1080</option><option value="4k">4K 3840×2160</option><option value="8k">8K 7680×4320</option><option value="custom">'+meUi('Custom pixels','Píxeles personalizados')+'</option></select></div><div class="field"><label>'+meUi('Layout','Diseño')+'</label><select id="meLayout"><option value="auto">Auto</option><option value="one">1-up</option><option value="two">2-up</option><option value="grid">2×2</option><option value="3d-profile">3D + Profile</option></select></div></div><div id="meCustomSize" class="meGrid" hidden style="margin-top:8px"><div class="field"><label>'+meUi('Width (px)','Ancho (px)')+'</label><input id="meCustomWidth" type="number" min="2" step="1" value="3840"></div><div class="field"><label>'+meUi('Height (px)','Alto (px)')+'</label><input id="meCustomHeight" type="number" min="2" step="1" value="2160"></div></div>'+mePrintDensityMarkup('meMultiPrintDpi')+'<div id="meSizeNote" class="smallnote" aria-live="polite"></div><div class="field"><label>'+meUi('Figure title','Título de figura')+'</label><input id="meTitle" type="text" placeholder="'+meUi('Automatic FoamLens scientific comparison','Comparación científica FoamLens automática')+'"></div><div id="meSourceList" class="meSourceList"></div><fieldset style="margin:8px 0"><legend>'+meUi('Scientific annotations','Anotaciones científicas')+'</legend><label><input id="meMultiScale" type="checkbox" checked> '+meUi('Color scales','Escalas de color')+'</label> <label><input id="meMultiTime" type="checkbox" checked> '+meUi('Physical time','Tiempo físico')+'</label> <label><input id="meMultiAxes" type="checkbox"> '+meUi('XYZ axes','Ejes XYZ')+'</label></fieldset><label style="display:flex;align-items:center;gap:8px;margin:8px 0"><input id="meMultiRequireTime" type="checkbox"> '+meUi('Require identical physical time in all selected 3D views','Exigir el mismo tiempo físico en todas las vistas 3D seleccionadas')+'</label><div id="meMultiTimeEvidence" class="smallnote" role="status"></div><label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="meMultiArchive">'+meUi('Include provenance JSON and PNG SHA-256 in a ZIP','Incluir JSON de procedencia y SHA-256 del PNG en ZIP')+'</label><div class="meActions"><button class="btn primary" id="meExport" type="button">'+meUi('Export multi-panel PNG','Exportar PNG multipanel')+'</button><button class="btn" id="meExportPanels" type="button">'+meUi('Export panels separately','Exportar paneles separados')+'</button><button class="btn" id="meExportPanelBundle" type="button">'+meUi('One verified ZIP of all panels','Un ZIP verificado de todos los paneles')+'</button><button class="btn" id="meCancelPanelBundle" type="button" hidden style="display:none">'+meUi('Cancel ZIP batch','Cancelar paquete ZIP')+'</button><button class="btn" id="meRefresh" type="button">'+meUi('Refresh panels','Actualizar paneles')+'</button></div><div class="smallnote" id="meStatus" style="margin-top:8px"></div><section class="surfaceCard" style="margin-top:12px;padding:10px"><div class="field"><label for="meZipAuditInput">'+meUi('Verify original scientific ZIPs (photo, composition, panels or all time-sequence parts)','Verificar ZIP científicos originales (foto, composición, paneles o partes de secuencia temporal)')+'</label><input type="file" id="meZipAuditInput" multiple accept=".zip,application/zip"></div><pre id="meZipAuditStatus" role="status" style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:210px;overflow:auto;font-size:12px"></pre><button id="meZipAuditSave" class="btn" type="button" hidden disabled>'+meUi('Save integrity report JSON','Guardar informe de integridad JSON')+'</button></section></div>';document.body.appendChild(overlay);
  document.getElementById('meClose').onclick=meClose;overlay.addEventListener('click',e=>{if(e.target===overlay)meClose()});document.getElementById('meExport').onclick=meExport;document.getElementById('meExportPanels').onclick=meExportPanels;document.getElementById('meExportPanelBundle').onclick=meExportPanelBundle;document.getElementById('meCancelPanelBundle').onclick=meCancelPanelBundle;document.getElementById('meZipAuditInput').onchange=e=>{const files=Array.from(e.target.files||[]);e.target.value='';if(files.length)void meVerifySelectedScientificZips(files)};document.getElementById('meZipAuditSave').onclick=meDownloadZipAudit;document.getElementById('meSourceList').addEventListener('change',meRefreshTimeEvidence);document.getElementById('meRefresh').onclick=meRefreshSources;for(const id of ['mePreset','meCustomWidth','meCustomHeight','meMultiPrintDpi'])document.getElementById(id).addEventListener('input',meRefreshSize);meRefreshSize();
  window.FoamLensMultiPanelExport={openPhoto:meOpenPhoto,capturePhoto:meCapturePhoto,encodePng:meEncodeFigurePng,open:meOpen,close:meClose,getSources:meSources,compose:meCompose,renderSource:meRenderSourceCanvas,getLastHiRes:()=>meState.lastHiRes||null,exportPng:meExport,exportPanels:meExportPanels,exportPanelBundle:meExportPanelBundle,verifyPanelZip:meAuditScientificZip,verifyScientificZips:meAuditSelectedScientificArchives,openScientificVerifier:meOpenScientificVerifier,isBusy:meScientificTransactionBusy}
}
meInstall();
