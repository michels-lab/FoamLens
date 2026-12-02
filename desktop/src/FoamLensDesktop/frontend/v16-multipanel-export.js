/* FoamLens Desktop v1.4.9 — thesis/paper multi-panel scientific figure export. */
const meState={open:false,lastSources:[]};
function meUi(en,es){try{return flUi(en,es)}catch{return en}}
function meFmt(v){try{return fvFmt(v)}catch{return Number.isFinite(Number(v))?String(v):'—'}}
function meSafe(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function mePreset(){
  const key=document.getElementById('mePreset')?.value||'thesis';
  return key==='paper'?{key,w:2400,h:1800,label:'Paper'}:key==='presentation'?{key,w:1920,h:1080,label:'Presentation'}:key==='thesis-hires'?{key,w:3200,h:2000,label:'Thesis Hi-Res'}:{key:'thesis',w:2400,h:1600,label:'Thesis'}
}
/* FOAMLENS_HD_PHOTO_CORE_START */
function mePhotoKey(view){
 if(view==='A')return 'primary';if(view==='B')return 'view2';if(view==='Δ')return 'difference';
 return /^\d+$/.test(String(view))&&Number(view)>=3?'view'+view:null
}
function mePhotoDimensions(longEdge,aspect,limits){
 if(!Number.isSafeInteger(longEdge)||longEdge<2||!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid image size or aspect');
 const width=aspect>=1?longEdge:Math.round(longEdge*aspect),height=aspect>=1?Math.round(longEdge/aspect):longEdge;
 if(width<2||height<2||!limits||!Number.isFinite(limits.width)||!Number.isFinite(limits.height)||width>limits.width||height>limits.height)
  throw Error('Requested image exceeds GPU viewport capability; select a smaller long edge');
 return {width,height}
}
// Deliberately derive export labels from the loaded renderer descriptor.  The
// export must never reuse A's time/range/bounds for B/C/D just because the
// scenes happen to be shown together.
function mePhotoAnnotations(descriptor,options={}){
 const finite=v=>Number.isFinite(Number(v)),triple=value=>Array.isArray(value)&&value.length===3&&value.every(finite)?value.map(Number):null;
 const range=descriptor?.range,min=Number(range?.min),max=Number(range?.max),bounds=descriptor?.bounds,
   validRange=finite(min)&&finite(max),validBounds=triple(bounds?.min)&&triple(bounds?.max);
 return{
  colorScale:options.colorScale&&validRange?{fieldName:String(descriptor?.fieldName||''),dimensions:String(descriptor?.dimensions||''),palette:String(descriptor?.palette||'viridis'),min,max}:null,
  simulationTime:options.simulationTime&&finite(descriptor?.time)?Number(descriptor.time):null,
  xyzAxes:options.xyzAxes&&validBounds?{min:triple(bounds.min),max:triple(bounds.max)}:null
 }
}
function mePhotoAnnotationAvailability(descriptor){
 const annotations=mePhotoAnnotations(descriptor,{colorScale:true,simulationTime:true,xyzAxes:true});
 return{colorScale:!!annotations.colorScale,simulationTime:annotations.simulationTime!==null,xyzAxes:!!annotations.xyzAxes}
}
const mePhotoPreferenceKey='foamlens.export.hd-photo.annotations.v1';
function mePhotoPreferences(raw,view){
 const empty={colorScale:false,simulationTime:false,xyzAxes:false,longEdge:3840,background:'white'},validEdge=value=>Number.isSafeInteger(Number(value))&&Number(value)>=2;let saved;
 try{saved=typeof raw==='string'?JSON.parse(raw):raw}catch{return empty}
 const row=(saved?.schema===1||saved?.schema===2)&&saved.byView&&typeof saved.byView==='object'?saved.byView[String(view)]:null;
 return row&&typeof row==='object'?{colorScale:row.colorScale===true,simulationTime:row.simulationTime===true,xyzAxes:row.xyzAxes===true,longEdge:validEdge(row.longEdge)?Number(row.longEdge):empty.longEdge,background:['white','black','transparent'].includes(row.background)?row.background:empty.background}:empty
}
function mePhotoProvenance(descriptor,size,annotations,background){
 const text=value=>String(value??'');
 return{schema:'foamlens/hd-photo-provenance/1',
  source:{view:text(descriptor?.key),caseName:text(descriptor?.caseName),fieldName:text(descriptor?.fieldName),component:text(descriptor?.component),physicalTime:Number.isFinite(Number(descriptor?.time))?Number(descriptor.time):null,dimensions:text(descriptor?.dimensions)},
  image:{width:Number(size?.width)||null,height:Number(size?.height)||null,mimeType:'image/png',background:text(background)},
  render:{colorScale:annotations?.colorScale?{palette:text(annotations.colorScale.palette),min:Number(annotations.colorScale.min),max:Number(annotations.colorScale.max)}:null,simulationTime:annotations?.simulationTime??null,xyzAxes:annotations?.xyzAxes?{min:[...annotations.xyzAxes.min],max:[...annotations.xyzAxes.max]}:null}}
}
function meDrawPhotoAnnotations(ctx,size,annotations){
 if(!ctx||!size||!annotations)return;
 const s=Math.max(1,Math.min(size.width,size.height)/1200),pad=Math.round(18*s),font=Math.max(12,Math.round(16*s));
 ctx.save();ctx.font='600 '+font+'px system-ui, sans-serif';ctx.textBaseline='middle';
 const badge=(text,x,y)=>{const w=Math.ceil(ctx.measureText(text).width)+pad*2,h=Math.round(font+pad*1.15);ctx.fillStyle='rgba(5,12,24,.78)';ctx.fillRect(x,y,w,h);ctx.fillStyle='#fff';ctx.fillText(text,x+pad,y+h/2);return{w,h}};
 if(annotations.simulationTime!==null)badge('t = '+meFmt(annotations.simulationTime)+' s',pad,pad);
 if(annotations.xyzAxes){const b=annotations.xyzAxes,rows=['X: '+meFmt(b.min[0])+' … '+meFmt(b.max[0]),'Y: '+meFmt(b.min[1])+' … '+meFmt(b.max[1]),'Z: '+meFmt(b.min[2])+' … '+meFmt(b.max[2])];let y=size.height-pad-rows.length*Math.round((font+pad)*1.15);for(const row of rows){badge(row,pad,y);y+=Math.round((font+pad)*1.15)}}
 if(annotations.colorScale){const a=annotations.colorScale,w=Math.max(140,Math.round(size.width*.24)),h=Math.max(10,Math.round(13*s)),x=size.width-pad-w,y=size.height-pad-h-font*2-pad;
  const grad=ctx.createLinearGradient(x,y,x+w,y),rgb=value=>{try{return typeof fvColorMap==='function'?fvColorMap(value,a.min,a.max,a.palette):[.2,.6,.8]}catch{return[.2,.6,.8]}};
  for(const p of [0,.25,.5,.75,1]){const c=rgb(a.min+(a.max-a.min)*p).map(v=>Math.max(0,Math.min(255,Math.round(Number(v)*255))));grad.addColorStop(p,'rgb('+c.join(',')+')')}
  ctx.fillStyle='rgba(5,12,24,.78)';ctx.fillRect(x-pad,y-font-pad,w+pad*2,h+font*2+pad*2);ctx.fillStyle=grad;ctx.fillRect(x,y,w,h);ctx.fillStyle='#fff';ctx.fillText(a.fieldName+(a.dimensions?' ['+a.dimensions+']':''),x,y-font/2);ctx.textAlign='left';ctx.fillText(meFmt(a.min),x,y+h+font);ctx.textAlign='right';ctx.fillText(meFmt(a.max),x+w,y+h+font);ctx.textAlign='left'}
 ctx.restore()
}
function mePhotoRaster({src,gl,render,restore,create},size,background){
 if(!src||!gl||gl.isContextLost?.())throw Error('WebGL source unavailable');
 if(!['white','black','transparent'].includes(background))throw Error('Invalid background');
 const oldW=src.width,oldH=src.height;let result,problem=null;
 try{
  const rendered=render(size.width,size.height);
  if(rendered!==src||src.width!==size.width||src.height!==size.height||gl.drawingBufferWidth!==size.width||gl.drawingBufferHeight!==size.height||gl.isContextLost?.())throw Error('Exact GPU rerender unavailable; no upscaled screenshot exported');
  const out=create();out.width=size.width;out.height=size.height;
  const ctx=out.getContext('2d');if(!ctx||out.width!==size.width||out.height!==size.height)throw Error('PNG allocation failed');
  if(background!=='transparent'){ctx.fillStyle=background==='white'?'#ffffff':'#000000';ctx.fillRect(0,0,size.width,size.height)}
  // Copy synchronously before playback or ResizeObserver repaints the source.
  ctx.drawImage(src,0,0);result=out
 }catch(e){problem=e}
 finally{
  try{restore(oldW,oldH);if(src.width!==oldW||src.height!==oldH||gl.isContextLost?.())throw Error('Viewport restoration failed')}
  catch(e){problem=problem?new Error(problem.message+'; '+e.message):e}
 }
 if(problem)throw problem;return result
}
/* FOAMLENS_HD_PHOTO_CORE_END */
function mePhotoSource(view){
 const key=mePhotoKey(view),primary=key==='primary',diff=key==='difference';
 if(!key||typeof fvState==='undefined'||typeof fcState==='undefined')throw Error(meUi('3D view unavailable','Vista 3D no disponible'));
 const state=primary?fvState:diff||key==='view2'?fcState:fcExtraViews.find(x=>'view'+x.id===key);
 if(!state||state._fvFrameHold||state._fvGroupHold||state._fcFrameHold||state._fcGroupHold||diff&&(fvState._fvFrameHold||fvState._fvGroupHold))throw Error(meUi('Wait for the original field frame to finish loading','Espera a que termine de cargar el campo original'));
 const descriptor=primary?window.FoamLensFieldView?.getVideoDescriptor?.():window.FoamLensFieldCompare?.getVideoDescriptors?.().find(v=>v.key===key);
 if(!descriptor||!descriptor.caseName||!descriptor.fieldName||!Number.isFinite(descriptor.time)||!state.mesh||!state.fieldValues?.length)throw Error(meUi('Load a valid original field and time first','Carga primero un campo y tiempo originales válidos'));
 if(primary){
  for(const [id,value] of [['fvCase',state.caseId],['fvRegion',state.region],['fvField',state.fieldName],['fvComponent',state.component]]){
   const el=document.getElementById(id);if(el&&String(el.value)!==String(value??''))throw Error(meUi('Source selection changed; wait for the current frame','La fuente cambió; espera el frame actual'))
  }
  const association=document.getElementById('fvField')?.selectedOptions?.[0]?.dataset?.storage;
  if(association&&association!==state.fieldStorage)throw Error(meUi('Source association changed','Cambió la asociación del campo'))
 }
 const src=document.getElementById(descriptor.canvasId),gl=(diff?state.differenceRenderer:state.renderer)?.gl,rect=src?.getBoundingClientRect();
 if(!gl||!rect||rect.width<=0||rect.height<=0||gl.isContextLost?.())throw Error(meUi('Open the selected 3D viewport first','Abre primero la vista 3D seleccionada'));
 const vp=gl.getParameter(gl.MAX_VIEWPORT_DIMS),rb=gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),tx=gl.getParameter(gl.MAX_TEXTURE_SIZE);
 const limits={width:Math.min(vp[0],rb,tx),height:Math.min(vp[1],rb,tx)};
 const draw=(width,height)=>{
  if(primary){(fvRender.__fcBase||fvRender)({width,height});return src}
  return window.FoamLensFieldCompare.renderAtSize(key,width,height)
 };
 const bounds=state.mesh?.boundsMin?.length===3&&state.mesh?.boundsMax?.length===3?{min:[...state.mesh.boundsMin],max:[...state.mesh.boundsMax]}:null;
 return {descriptor:{...descriptor,bounds,palette:primary?(document.getElementById('fvPalette')?.value||'viridis'):(state.palette||'viridis')},src,gl,aspect:rect.width/rect.height,limits,render:draw,restore:draw,create:()=>document.createElement('canvas')}
}
let mePhotoView=null,mePhotoBusy=false,mePhotoLastProvenance=null;
function mePhotoStatus(message,error=false){const el=document.getElementById('mePhotoStatus');if(el){el.textContent=message;el.classList.toggle('error',error)}}
function mePhotoRefresh(){
 const out=document.getElementById('mePhotoResolution'),btn=document.getElementById('mePhotoSave');
 try{
  const source=mePhotoSource(mePhotoView),size=mePhotoDimensions(Number(document.getElementById('mePhotoEdge').value),source.aspect,source.limits);
  out.textContent=size.width+' × '+size.height+' px';
  document.getElementById('mePhotoSource').textContent=source.descriptor.caseName+' · '+source.descriptor.fieldName+' · t = '+meFmt(source.descriptor.time)+' s';
  const availability=mePhotoAnnotationAvailability(source.descriptor),unavailable=[];
  for(const [id,key,label] of [['mePhotoScale','colorScale',meUi('Color scale','Escala de color')],['mePhotoTime','simulationTime',meUi('Simulation time','Tiempo de simulación')],['mePhotoAxes','xyzAxes',meUi('XYZ source bounds','Cotas fuente XYZ')]]){const el=document.getElementById(id);if(el){el.disabled=!availability[key];el.closest('label')?.classList.toggle('muted',!availability[key]);if(!availability[key])unavailable.push(label)}}
  document.getElementById('mePhotoAnnotationAvailability').textContent=unavailable.length?meUi('Unavailable from the current source: ','No disponible en la fuente actual: ')+unavailable.join(', '):'';
  btn.disabled=mePhotoBusy;mePhotoStatus('')
 }catch(e){out.textContent='—';document.getElementById('mePhotoAnnotationAvailability').textContent='';btn.disabled=true;mePhotoStatus(String(e?.message||e),true)}
}
function meOpenPhoto(view){
 meInstallPhoto();const dialog=document.getElementById('mePhotoDialog');if(mePhotoBusy)return;
 mePhotoView=view;mePhotoLastProvenance=null;document.getElementById('mePhotoProvenanceSave').disabled=true;document.getElementById('mePhotoTitle').textContent=meUi('HD Photo · View ','Foto HD · Vista ')+(view==='Δ'||view==='A'||view==='B'?view:String.fromCharCode(64+Number(view)));
 mePhotoRestoreOptions(view);
 if(!dialog.open)dialog.showModal();mePhotoRefresh()
}
function mePhotoOptions(){return{colorScale:!!document.getElementById('mePhotoScale')?.checked,simulationTime:!!document.getElementById('mePhotoTime')?.checked,xyzAxes:!!document.getElementById('mePhotoAxes')?.checked,longEdge:Number(document.getElementById('mePhotoEdge')?.value),background:document.getElementById('mePhotoBackground')?.value}}
function mePhotoRestoreOptions(view){
 const selected=mePhotoPreferences(localStorage.getItem(mePhotoPreferenceKey),view);
 for(const [id,key] of [['mePhotoScale','colorScale'],['mePhotoTime','simulationTime'],['mePhotoAxes','xyzAxes']]){const el=document.getElementById(id);if(el)el.checked=selected[key]}
 const edge=document.getElementById('mePhotoEdge'),background=document.getElementById('mePhotoBackground');if(edge)edge.value=selected.longEdge;if(background)background.value=selected.background;
}
function mePhotoSaveOptions(){
 if(!mePhotoView)return;try{const prior=JSON.parse(localStorage.getItem(mePhotoPreferenceKey)||'{}'),byView=(prior?.schema===1||prior?.schema===2)&&prior.byView&&typeof prior.byView==='object'?prior.byView:{};
  byView[String(mePhotoView)]=mePhotoOptions();localStorage.setItem(mePhotoPreferenceKey,JSON.stringify({schema:2,byView}))}catch{}
}
async function meCapturePhoto(view,longEdge,background,options=mePhotoOptions()){
 const source=mePhotoSource(view),size=mePhotoDimensions(longEdge,source.aspect,source.limits),image=mePhotoRaster(source,size,background),annotations=mePhotoAnnotations(source.descriptor,options);
 meDrawPhotoAnnotations(image.getContext('2d'),size,annotations);
 const blob=await new Promise((resolve,reject)=>image.toBlob(b=>b?resolve(b):reject(Error('PNG encoding failed')),'image/png'));
 return{descriptor:source.descriptor,size,annotations,blob}
}
async function meSavePhoto(){
 if(mePhotoBusy)return;
 const btn=document.getElementById('mePhotoSave');mePhotoBusy=true;btn.disabled=true;
 try{
  if(typeof vaState!=='undefined'&&vaState.exporting)throw Error(meUi('Finish video export first','Termina primero la exportación de video'));
  const background=document.getElementById('mePhotoBackground').value;
  const {descriptor:d,size,annotations,blob}=await meCapturePhoto(mePhotoView,Number(document.getElementById('mePhotoEdge').value),background,mePhotoOptions());
  const safe=v=>String(v??'').replace(/[^\w.-]+/g,'_').slice(0,80);
  const name='FoamLens_'+safe(d.key)+'_'+safe(d.caseName)+'_'+safe(d.fieldName)+'_t'+safe(d.time)+'_'+size.width+'x'+size.height+'.png';
  const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
  mePhotoLastProvenance={name:name.replace(/\.png$/i,'.json'),payload:mePhotoProvenance(d,size,annotations,background)};
  document.getElementById('mePhotoProvenanceSave').disabled=false;
  mePhotoStatus(meUi('PNG prepared for download: ','PNG preparado para descargar: ')+size.width+' × '+size.height+' px')
 }catch(e){mePhotoStatus(String(e?.message||e),true)}
 finally{mePhotoBusy=false;btn.disabled=false}
}
function mePhotoDownloadProvenance(){
 const saved=mePhotoLastProvenance;
 if(!saved){mePhotoStatus(meUi('Export an HD PNG before downloading its provenance','Exporta un PNG HD antes de descargar su procedencia'),true);return}
 const blob=new Blob([JSON.stringify(saved.payload,null,2)],{type:'application/json'}),a=document.createElement('a'),url=URL.createObjectURL(blob);
 a.href=url;a.download=saved.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
 mePhotoStatus(meUi('Provenance JSON prepared for download','JSON de procedencia preparado para descargar'))
}
function meInstallPhoto(){
 if(document.getElementById('mePhotoDialog'))return;
 const dialog=document.createElement('dialog');dialog.id='mePhotoDialog';
 dialog.style.cssText='width:min(460px,92vw);max-height:90vh;overflow:auto;background:var(--panel);color:var(--text);border:1px solid var(--line);border-radius:16px;padding:18px';
 dialog.innerHTML='<div class="meHead"><h3 id="mePhotoTitle"></h3><button class="btn tiny" id="mePhotoClose" type="button" aria-label="Close">×</button></div><p id="mePhotoSource" class="smallnote"></p><p class="smallnote">'+meUi('Render at the requested pixel size. Add only the source-backed annotations needed for the thesis figure.','Renderiza al tamaño solicitado. Añade solo las anotaciones respaldadas por la fuente que necesites para la figura de tesis.')+'</p><div class="field"><label>'+meUi('Long edge (px)','Lado largo (px)')+'</label><input id="mePhotoEdge" type="number" min="2" step="1" value="3840"><div class="meActions"><button class="btn soft" type="button" data-me-edge="1920">1920</button><button class="btn soft" type="button" data-me-edge="3840">3840 · 4K</button><button class="btn soft" type="button" data-me-edge="7680">7680 · 8K</button></div></div><div class="field"><label>'+meUi('Background','Fondo')+'</label><select id="mePhotoBackground"><option value="white">'+meUi('White','Blanco')+'</option><option value="black">'+meUi('Black','Negro')+'</option><option value="transparent">'+meUi('Transparent','Transparente')+'</option></select></div><div class="fvChecks"><label class="inlineCheck"><input id="mePhotoScale" type="checkbox"> '+meUi('Color scale','Escala de color')+'</label><label class="inlineCheck"><input id="mePhotoTime" type="checkbox"> '+meUi('Simulation time','Tiempo de simulación')+'</label><label class="inlineCheck"><input id="mePhotoAxes" type="checkbox"> '+meUi('XYZ source bounds','Cotas fuente XYZ')+'</label></div><p id="mePhotoAnnotationAvailability" aria-live="polite" class="smallnote"></p><p id="mePhotoResolution" aria-live="polite"></p><div class="meActions"><button type="button" class="btn primary" id="mePhotoSave">'+meUi('Download HD PNG','Descargar PNG HD')+'</button><button type="button" class="btn" id="mePhotoProvenanceSave" disabled>'+meUi('Download provenance JSON','Descargar JSON de procedencia')+'</button></div><p id="mePhotoStatus" aria-live="polite" class="smallnote"></p>';
 document.body.appendChild(dialog);
 document.getElementById('mePhotoClose').onclick=()=>dialog.close();
 document.getElementById('mePhotoEdge').oninput=mePhotoRefresh;
 document.getElementById('mePhotoEdge').onchange=mePhotoSaveOptions;
 document.getElementById('mePhotoBackground').onchange=mePhotoSaveOptions;
 for(const id of ['mePhotoScale','mePhotoTime','mePhotoAxes'])document.getElementById(id).addEventListener('change',mePhotoSaveOptions);
 dialog.querySelectorAll('[data-me-edge]').forEach(b=>b.onclick=()=>{document.getElementById('mePhotoEdge').value=b.dataset.meEdge;mePhotoRefresh();mePhotoSaveOptions()});
 document.getElementById('mePhotoSave').onclick=()=>void meSavePhoto();
 document.getElementById('mePhotoProvenanceSave').onclick=mePhotoDownloadProvenance
}
function mePlotAvailable(){
  const c=document.getElementById('canvas'),wrap=c?.closest('.chartwrap');if(!c||!wrap)return false;
  const style=getComputedStyle(wrap);return style.display!=='none'&&!wrap.classList.contains('hidden')&&c.width>0&&c.height>0
}
function meSources(){
  const out=[];
  try{
    const p=window.FoamLensFieldView?.getVideoDescriptor?.();
    if(p&&document.getElementById(p.canvasId))out.push({...p,type:'3d',title:(p.caseName||meUi('Primary','Principal'))+' · '+(p.fieldName||'—'),defaultSelected:true})
  }catch{}
  try{
    for(const d of window.FoamLensFieldCompare?.getVideoDescriptors?.()||[]){
      if(!document.getElementById(d.canvasId))continue;
      out.push({...d,type:d.key==='difference'?'difference':'3d',title:d.key==='difference'?meUi('3D Difference','Diferencia 3D'):(d.caseName||d.key)+' · '+(d.fieldName||'—'),defaultSelected:true})
    }
  }catch{}
  if(mePlotAvailable()){
    const mode=typeof currentDataView!=='undefined'?currentDataView:'plot',title=document.getElementById('plotTitle')?.textContent?.trim()||meUi('Companion plot','Gráfica compañera');
    out.push({key:'plot',canvasId:'canvas',type:'plot',title,caseName:'',fieldName:mode,time:Number.NaN,range:null,defaultSelected:true})
  }
  return out
}
function meSelectedSources(){
  const all=meSources(),checks=[...document.querySelectorAll('#meSourceList input[data-me-source]:checked')].map(x=>x.value);
  if(!checks.length)return all.slice(0,4);return all.filter(x=>checks.includes(String(x.key)))
}
function meLayout(count){
  const mode=document.getElementById('meLayout')?.value||'auto';
  if(mode==='one')return{cols:1,rows:1};
  if(mode==='two')return{cols:2,rows:1};
  if(mode==='grid')return{cols:2,rows:2};
  if(mode==='3d-profile')return{cols:2,rows:1};
  return count<=1?{cols:1,rows:1}:count===2?{cols:2,rows:1}:{cols:2,rows:Math.ceil(Math.min(4,count)/2)}
}
function mePaletteStops(name){
  try{return fvPaletteStops(name||document.getElementById('fvPalette')?.value||'viridis')}catch{return[[0,[.267,.005,.329]],[.5,[.128,.567,.551]],[1,[.993,.906,.144]]]}
}
function meDrawRange(ctx,x,y,w,range,palette='viridis',suffix=''){
  if(!range?.valid)return;const grad=ctx.createLinearGradient(x,y,x+w,y);for(const [at,rgb] of mePaletteStops(palette))grad.addColorStop(at,'rgb('+rgb.map(v=>Math.round(v*255)).join(',')+')');
  ctx.fillStyle=grad;ctx.fillRect(x,y,w,8);ctx.fillStyle='#536273';ctx.font='500 18px Arial';ctx.textBaseline='top';ctx.fillText(meFmt(range.min)+(suffix||''),x,y+12);const max=meFmt(range.max)+(suffix||''),tw=ctx.measureText(max).width;ctx.fillText(max,x+w-tw,y+12)
}
function meRenderPlotCanvas(w,h){
  const c=document.createElement('canvas');c.width=Math.max(200,Math.round(w));c.height=Math.max(150,Math.round(h));
  const ctx=c.getContext('2d');try{
    if(typeof renderExportComposition==='function'&&typeof visibleCurrentSeries==='function'&&visibleCurrentSeries().length){renderExportComposition(ctx,c.width,c.height,false);return c}
  }catch(e){console.warn('FoamLens multipanel high-resolution plot render fallback:',e)}
  const src=document.getElementById('canvas');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);if(src)ctx.drawImage(src,0,0,c.width,c.height);return c
}
async function meRender3DCanvas(source,w,h){
  const src=document.getElementById(source?.canvasId||'');if(!src)return null;
  const width=Math.max(320,Math.round(Number(w)||src.width||640)),height=Math.max(240,Math.round(Number(h)||src.height||480)),oldW=src.width,oldH=src.height;
  let rendered=null;
  try{
    window.FoamLensFieldCompare?.flushLayoutRender?.();
    if(source.key==='primary'&&typeof window.FoamLensFieldView?.renderAtSize==='function')rendered=window.FoamLensFieldView.renderAtSize(width,height);
    else if(typeof window.FoamLensFieldCompare?.renderAtSize==='function')rendered=window.FoamLensFieldCompare.renderAtSize(source.key,width,height);
    if(!rendered)rendered=src;
    await new Promise(resolve=>requestAnimationFrame(()=>resolve()));
    const out=document.createElement('canvas');out.width=width;out.height=height;out.getContext('2d').drawImage(rendered,0,0,width,height);
    meState.lastHiRes={key:source.key,width,height,sourceBefore:[oldW,oldH],sourceDuring:[rendered.width,rendered.height],rerendered:rendered===src&&rendered.width===width&&rendered.height===height};
    return out
  }finally{
    try{
      if(source.key==='primary'&&typeof window.FoamLensFieldView?.renderAtSize==='function')window.FoamLensFieldView.renderAtSize(oldW,oldH);
      else if(typeof window.FoamLensFieldCompare?.renderAtSize==='function')window.FoamLensFieldCompare.renderAtSize(source.key,oldW,oldH)
    }catch(e){console.warn('FoamLens high-resolution 3D restore failed:',e)}
  }
}
async function meRenderSourceCanvas(source,w,h){
  return source?.type==='plot'?meRenderPlotCanvas(w,h):await meRender3DCanvas(source,w,h)
}
async function meDrawPanel(ctx,source,x,y,w,h,index,total){
  const pad=Math.max(18,Math.round(w*.025)),header=Math.max(58,Math.round(h*.095)),footer=Math.max(68,Math.round(h*.12));
  ctx.fillStyle='#ffffff';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#d8dde4';ctx.lineWidth=2;ctx.strokeRect(x+.5,y+.5,w-1,h-1);
  ctx.fillStyle='#13202d';ctx.font='700 '+Math.max(20,Math.round(h*.032))+'px Arial';ctx.textBaseline='middle';ctx.fillText(String.fromCharCode(65+index)+'. '+String(source.title||source.key||meUi('Panel','Panel')),x+pad,y+header*.48);
  const bodyY=y+header,bodyH=h-header-footer,src=await meRenderSourceCanvas(source,w-2*pad,bodyH);
  if(src){
    const sw=Math.max(1,src.width||src.clientWidth||1),sh=Math.max(1,src.height||src.clientHeight||1),scale=Math.min((w-2*pad)/sw,bodyH/sh),dw=sw*scale,dh=sh*scale,dx=x+(w-dw)/2,dy=bodyY+(bodyH-dh)/2;
    ctx.drawImage(src,dx,dy,dw,dh)
  }
  ctx.fillStyle='#405164';ctx.font='500 '+Math.max(15,Math.round(h*.022))+'px Arial';ctx.textBaseline='top';
  if(source.type!=='plot'){
    const time=Number.isFinite(Number(source.time))?'t = '+meFmt(source.time)+' s':'',component=source.component&&source.component!=='value'?' · '+source.component:'',meta=[source.caseName,source.fieldName+component,time].filter(Boolean).join(' · ');
    ctx.fillText(meta,x+pad,y+h-footer+10);const suffix=String(source.component||'').includes('percent')?' %':'';meDrawRange(ctx,x+pad,y+h-30,Math.min(w*.34,300),source.range,source.key==='difference'?'coolwarm':(document.getElementById('fvPalette')?.value||'viridis'),suffix)
  }else{
    ctx.fillText(meUi('FoamLens plot / Spatial Profile rendered with current thesis figure settings','Gráfica FoamLens / Perfil espacial renderizado con los ajustes actuales de figura'),x+pad,y+h-footer+10)
  }
}
async function meCompose(sources=meSelectedSources(),options={}){
  sources=(sources||[]).slice(0,4);if(!sources.length)throw new Error(meUi('No visible panels are available to export.','No hay paneles visibles disponibles para exportar.'));
  const preset=options.preset||mePreset(),layout=options.layout||meLayout(sources.length),canvas=document.createElement('canvas');canvas.width=preset.w;canvas.height=preset.h;const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);const margin=Math.max(24,Math.round(canvas.width*.018)),gap=Math.max(22,Math.round(canvas.width*.014)),titleH=Math.max(62,Math.round(canvas.height*.07)),cols=Math.max(1,layout.cols),rows=Math.max(1,layout.rows),cellW=(canvas.width-2*margin-gap*(cols-1))/cols,cellH=(canvas.height-titleH-2*margin-gap*(rows-1))/rows;
  ctx.fillStyle='#0d1a27';ctx.font='700 '+Math.max(26,Math.round(canvas.height*.027))+'px Arial';ctx.textBaseline='middle';const custom=document.getElementById('meTitle')?.value?.trim(),title=custom||meUi('FoamLens scientific comparison','Comparación científica FoamLens');ctx.fillText(title,margin,margin+titleH*.42);
  for(let i=0;i<sources.length;i++){const source=sources[i],col=i%cols,row=Math.floor(i/cols);if(row>=rows)continue;await meDrawPanel(ctx,source,margin+col*(cellW+gap),margin+titleH+row*(cellH+gap),cellW,cellH,i,sources.length)}
  ctx.fillStyle='#7a8794';ctx.font='500 '+Math.max(12,Math.round(canvas.height*.013))+'px Arial';ctx.textAlign='right';ctx.fillText('FoamLens · '+new Date().toISOString().slice(0,10),canvas.width-margin,canvas.height-8);ctx.textAlign='left';
  return{canvas,sources,preset,layout,title,hiRes:meState.lastHiRes||null}
}
function meDownloadCanvas(canvas,name){
  if(canvas.toBlob)canvas.toBlob(blob=>{if(!blob)return;const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1200)},'image/png');
  else{const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download=name;a.click()}
}
async function meExport(){
  try{const result=await meCompose();meDownloadCanvas(result.canvas,'FoamLens_'+result.preset.key+'_multipanel.png');meStatus(meUi('Multi-panel figure exported with high-resolution 3D rerendering: ','Figura multipanel exportada con rerender 3D de alta resolución: ')+result.preset.w+'×'+result.preset.h)}catch(e){meStatus(String(e?.message||e),true)}
}
async function meExportPanels(){
  const sources=meSelectedSources();if(!sources.length){meStatus(meUi('No panels selected.','No hay paneles seleccionados.'),true);return}
  const base=mePreset(),panelPreset={...base,w:Math.max(1800,Math.round(base.w*.75)),h:Math.max(1200,Math.round(base.h*.75)),key:base.key+'-panel'};
  for(let i=0;i<sources.length;i++){const source=sources[i],result=await meCompose([source],{preset:panelPreset,layout:{cols:1,rows:1}});meDownloadCanvas(result.canvas,'FoamLens_panel_'+String(i+1)+'_'+String(source.key).replace(/\W+/g,'_')+'.png')}
  meStatus(meUi('Selected panels exported separately with high-resolution 3D rerendering, scientific labels and ranges.','Paneles seleccionados exportados por separado con rerender 3D de alta resolución, etiquetas y rangos científicos.'))
}
function meStatus(text,error=false){const e=document.getElementById('meStatus');if(!e)return;e.textContent=String(text||'');e.classList.toggle('error',!!error)}
function meRefreshSources(){
  const list=document.getElementById('meSourceList');if(!list)return;const old=new Set([...list.querySelectorAll('input:checked')].map(x=>x.value)),sources=meSources();meState.lastSources=sources;
  list.innerHTML=sources.length?sources.map((s,i)=>'<label class="meSource"><input type="checkbox" data-me-source value="'+meSafe(s.key)+'" '+((old.size?old.has(String(s.key)):i<4)?'checked':'')+'> <span><b>'+meSafe(s.title)+'</b><small>'+meSafe(s.type==='plot'?meUi('Plot / Spatial Profile','Gráfica / Perfil espacial'):(Number.isFinite(Number(s.time))?'t='+meFmt(s.time)+' s':'3D'))+'</small></span></label>').join(''):'<div class="smallnote">'+meUi('Open Field Workspace or a plot first.','Abre primero Field Workspace o una gráfica.')+'</div>'
}
function meOpen(){meInstall();const panel=document.getElementById('meDialog');panel?.classList.add('open');meState.open=true;meRefreshSources();meStatus('')}
function meClose(){document.getElementById('meDialog')?.classList.remove('open');meState.open=false}
function meInstall(){
  if(document.getElementById('meDialog'))return;
  const style=document.createElement('style');style.id='meStyles';style.textContent='.meOverlay{position:fixed;inset:0;z-index:11000;display:none;align-items:center;justify-content:center;background:rgba(2,8,18,.68);backdrop-filter:blur(10px);padding:20px}.meOverlay.open{display:flex}.meDialog{width:min(760px,96vw);max-height:90vh;overflow:auto;background:var(--panel);border:1px solid var(--line);border-radius:20px;padding:18px;box-shadow:0 28px 80px rgba(0,0,0,.38)}.meHead{display:flex;justify-content:space-between;gap:12px;align-items:center}.meHead h3{margin:0}.meSourceList{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:12px 0}.meSource{display:flex;gap:8px;align-items:flex-start;border:1px solid var(--line);border-radius:10px;padding:8px;background:var(--panel2)}.meSource span{min-width:0}.meSource b,.meSource small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.meSource small{margin-top:2px;color:var(--muted);font-size:8px}.meActions{display:flex;gap:7px;flex-wrap:wrap;margin-top:12px}.meActions .btn{flex:1}.meGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}@media(max-width:650px){.meSourceList,.meGrid{grid-template-columns:1fr}}';document.head.appendChild(style);
  const overlay=document.createElement('div');overlay.id='meDialog';overlay.className='meOverlay';overlay.innerHTML='<div class="meDialog"><div class="meHead"><div><h3>'+meUi('Multi-panel scientific figure','Figura científica multipanel')+'</h3><div class="smallnote">'+meUi('Compose 3D views, Difference and the current plot / Spatial Profile.','Combina vistas 3D, Difference y la gráfica / Perfil espacial actual.')+'</div></div><button class="btn tiny" id="meClose" type="button">×</button></div><div class="meGrid" style="margin-top:12px"><div class="field"><label>'+meUi('Preset','Preset')+'</label><select id="mePreset"><option value="thesis">Thesis 2400×1600</option><option value="thesis-hires">Thesis Hi-Res 3200×2000</option><option value="paper">Paper 2400×1800</option><option value="presentation">Presentation 1920×1080</option></select></div><div class="field"><label>'+meUi('Layout','Diseño')+'</label><select id="meLayout"><option value="auto">Auto</option><option value="one">1-up</option><option value="two">2-up</option><option value="grid">2×2</option><option value="3d-profile">3D + Profile</option></select></div></div><div class="field"><label>'+meUi('Figure title','Título de figura')+'</label><input id="meTitle" type="text" placeholder="'+meUi('Automatic FoamLens scientific comparison','Comparación científica FoamLens automática')+'"></div><div id="meSourceList" class="meSourceList"></div><div class="meActions"><button class="btn primary" id="meExport" type="button">'+meUi('Export multi-panel PNG','Exportar PNG multipanel')+'</button><button class="btn" id="meExportPanels" type="button">'+meUi('Export panels separately','Exportar paneles separados')+'</button><button class="btn" id="meRefresh" type="button">'+meUi('Refresh panels','Actualizar paneles')+'</button></div><div class="smallnote" id="meStatus" style="margin-top:8px"></div></div>';document.body.appendChild(overlay);
  document.getElementById('meClose').onclick=meClose;overlay.addEventListener('click',e=>{if(e.target===overlay)meClose()});document.getElementById('meExport').onclick=meExport;document.getElementById('meExportPanels').onclick=meExportPanels;document.getElementById('meRefresh').onclick=meRefreshSources;
  window.FoamLensMultiPanelExport={openPhoto:meOpenPhoto,capturePhoto:meCapturePhoto,open:meOpen,close:meClose,getSources:meSources,compose:meCompose,renderSource:meRenderSourceCanvas,getLastHiRes:()=>meState.lastHiRes||null,exportPng:meExport,exportPanels:meExportPanels}
}
meInstall();
