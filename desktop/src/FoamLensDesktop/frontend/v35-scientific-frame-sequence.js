/* FoamLens — exact-physical-time scientific PNG frame sequence.
 * Independent of realtime MediaRecorder cadence. Every ZIP entry is a verified
 * original rendered frame; this does NOT alter or interpolate CFD measurements.
 */
const sqSchema='foamlens/scientific-time-frame-sequence/1';
function sqBudget(){return typeof meBundleBudgetBytes==='number'?meBundleBudgetBytes:128*1024*1024}
function sqFile(index){
 if(!Number.isSafeInteger(index)||index<0)throw Error('Invalid scientific frame index');
 return 'frames/frame_'+String(index+1).padStart(6,'0')+'.png'
}
function sqPublicLabel(value){
 if(typeof value!=='string'||!value||value.length>512||
    /[\\/\x00-\x1f\x7f]/.test(value)||/^[a-z][a-z0-9+.-]*:/i.test(value))return null;
 return value
}
// Qualified OpenFOAM fields (phaseChangeSource:alpha1) are not URI schemes.
// Preserve source identity without admitting paths, drive-relative names or URLs.
function sqPublicFieldLabel(value){
  const plain=sqPublicLabel(value);
  if(plain!==null)return plain;
  if(typeof value!=='string'||value.length>512||
     !/^[A-Za-z_][A-Za-z0-9_.-]*:[A-Za-z_][A-Za-z0-9_.-]*$/.test(value))return null;
  const prefix=value.slice(0,value.indexOf(':')).toLowerCase();
  if(prefix.length===1||/^(?:https?|ftp|sftp|file|data|blob|javascript|about|chrome|edge|content|mailto|ms-appx)$/.test(prefix))return null;
  return value
}
async function sqHash(data,digest=bytes=>globalThis.crypto.subtle.digest('SHA-256',bytes)){
 const bytes=typeof data==='string'?new TextEncoder().encode(data):data;
 if(!(bytes instanceof Uint8Array))throw Error('Invalid scientific archive digest input');
 const hash=new Uint8Array(await digest(bytes));
 if(hash.length!==32)throw Error('Scientific archive SHA-256 result unavailable');
 return Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('')
}
function sqSnapshotControls(){
 const ids=['fvVideoStart','fvVideoEnd','fvVideoStep','fvVideoResolution','fvSequenceDpi'];
 return JSON.stringify([vaTimeSourceKey(),...ids.map(id=>{
  const el=document.getElementById(id);return [id,el?.value??null,
    id==='fvVideoStart'||id==='fvVideoEnd'?vaOptionTime(el):null]
 })])
}
function sqCheckControls(frozen){
 if(frozen!==sqSnapshotControls())throw Error(vaUi(
  'Frame range, physical timeline or image size changed; no partial ZIP was downloaded.',
  'Cambió el intervalo, tiempo físico o tamaño; no se descargó un ZIP parcial.'))
}
function sqArchiveManifest(selection,width,height,annotations,plan,printDpi='default'){
 return {schema:sqSchema,createdAt:new Date().toISOString(),
  provenance:'actual rendered OpenFOAM views and physical times; NOT a numerical solver validation',
  storage:'original PNG frames, no resampled physical field values',
  privacy:'local absolute case paths and numeric field arrays are not exported',
  resolution:{width,height},printDensity:mePrintDensity(printDpi),annotations:{...annotations},timeSelection:{
   requestedStart:selection.requestedStart,requestedEnd:selection.requestedEnd,
   step:selection.step,expectedFrames:selection.total},views:plan.map(s=>({
   key:s.key,caseName:sqPublicLabel(s.caseName),fieldName:sqPublicFieldLabel(s.fieldName),
   component:sqPublicLabel(s.component),dimensions:s.dimensions,
   identity:vaPublicIdentity(s.identity)})),frames:[]}
}
function sqValidateManifest(manifest){
 if(manifest?.schema!==sqSchema||!Number.isSafeInteger(manifest.resolution?.width)||
    !Number.isSafeInteger(manifest.resolution?.height)||
    manifest.resolution.width<2||manifest.resolution.height<2||
    !Array.isArray(manifest.views)||!manifest.views.length||
    !Array.isArray(manifest.frames)||!manifest.frames.length||
    !Number.isSafeInteger(manifest.timeSelection?.expectedFrames)||
    manifest.frames.length!==manifest.timeSelection.expectedFrames)
  throw Error('Incomplete original scientific frame-sequence manifest');
 const viewKeys=manifest.views.map(v=>v.key);
 if(new Set(viewKeys).size!==viewKeys.length||!viewKeys.includes('primary'))
  throw Error('Missing or duplicate original 3D source identities');
 if(manifest.printDensity!==null){
  const actual=manifest.printDensity,expected=mePrintDensity(actual?.requestedDpi);
  if(!expected||actual.pixelsPerMeter!==expected.pixelsPerMeter||
     actual.unit!==expected.unit||actual.kind!==expected.kind)
   throw Error('Invalid physical print-density metadata; original field coordinates are unchanged')
 }
 let lastIndex=-1,lastTime=-Infinity;
 for(const [i,frame] of manifest.frames.entries()){
  if(frame.frameIndex!==i||!Number.isSafeInteger(frame.catalogIndex)||
   frame.catalogIndex<=lastIndex||typeof frame.physicalTime!=='number'||
   !Number.isFinite(frame.physicalTime)||frame.physicalTime<=lastTime||
   frame.source?.physicalTime!==frame.physicalTime||
   frame.views?.find(v=>v.key==='primary')?.renderedTime!==frame.physicalTime||
   frame.views?.find(v=>v.key==='primary')?.sourceTime!==frame.physicalTime||
   frame.views?.find(v=>v.key==='primary')?.timeSupport?.basis!=='native'||
   frame.image?.file!==sqFile(i)||!Number.isSafeInteger(frame.image.bytes)||
   frame.image.bytes<45||!/^[a-f0-9]{64}$/.test(frame.image.sha256||'')||
   !Array.isArray(frame.views)||frame.views.length!==viewKeys.length||
   frame.views.some((v,k)=>v.key!==viewKeys[k]||!Number.isFinite(v.renderedTime)||
      !v.timeSupport))
   throw Error('Original frame time, source order or PNG evidence is inconsistent');
  lastIndex=frame.catalogIndex;lastTime=frame.physicalTime
 }
 return manifest
}
async function sqAuditArchive(zip,digest,decode=meDecodePngBlob){
 if(!(zip instanceof Uint8Array)||zip.byteLength>sqBudget()||!Number.isSafeInteger(zip.byteLength))
  throw Error('Frame sequence archive exceeds temporary local ZIP verification budget');
 if(typeof digest!=='function'||typeof decode!=='function')
  throw Error('Scientific ZIP SHA-256 or decoded-pixel audit is unavailable');
 const files=meZipStoredEntries(zip),utf8=new TextDecoder('utf-8',{fatal:true}),
  manifestBytes=files.get('manifest.json'),sidecar=files.get('manifest.json.sha256');
 if(!manifestBytes||!sidecar)throw Error('Original frame manifest or its SHA-256 is missing');
 const manifestText=utf8.decode(manifestBytes),manifest=JSON.parse(manifestText);
 sqValidateManifest(manifest);
 if(files.size!==manifest.frames.length+2)throw Error('Unexpected or missing original scientific frame ZIP entries');
 if(utf8.decode(sidecar)!==(await sqHash(manifestBytes,digest))+'  manifest.json\n')
  throw Error('Scientific frame manifest SHA-256 mismatch');
 for(const frame of manifest.frames){
  const bytes=files.get(frame.image.file);
  if(!bytes||bytes.length!==frame.image.bytes)throw Error('Missing or truncated physical-time PNG: '+frame.image.file);
  if((await sqHash(bytes,digest))!==frame.image.sha256)throw Error('Scientific frame SHA-256 mismatch: '+frame.image.file);
  const blob=new Blob([bytes],{type:'image/png'});
  await meVerifyPngBlob(blob,manifest.resolution.width,manifest.resolution.height);
  meVerifyPrintDensity(bytes,manifest.printDensity);
  await decode(blob,manifest.resolution.width,manifest.resolution.height)
 }
 return {schema:manifest.schema,frameCount:manifest.frames.length,
  originalStart:manifest.frames[0].physicalTime,
  originalEnd:manifest.frames[manifest.frames.length-1].physicalTime,
  size:zip.byteLength,integrity:'ZIP CRC + manifest/PNG SHA-256 + decoded PNG pixels',
  simulationValidated:false}
}
async function sqAssembleArchive(entries,manifest,digest){
 sqValidateManifest(manifest);
 const json=JSON.stringify(manifest,null,2)+'\n',jsonBytes=new TextEncoder().encode(json);
 const sidecar=(await sqHash(jsonBytes,digest))+'  manifest.json\n';
 if(entries.length!==manifest.frames.length||entries.some((entry,i)=>entry.name!==sqFile(i)))
  throw Error('Scientific frame ZIP payload count or order changed');
 let bytes=jsonBytes.byteLength+sidecar.length;
 for(let i=0;i<entries.length;i++){
  const entry=entries[i];
  if(!(entry.data instanceof Uint8Array)||entry.data.length!==manifest.frames[i].image.bytes)
   throw Error('Invalid original encoded PNG sequence entry');
  bytes+=entry.data.length
 }
 if(bytes+entries.length*110+250>sqBudget())
  throw Error(vaUi('Encoded frame sequence exceeds temporary 128 MiB ZIP memory budget; export a shorter physical-time range or lower image resolution.',
   'La secuencia codificada excede los 128 MiB temporales; exporta menos tiempos físicos o menor resolución.'));
 // Existing STORE-only ZIP reader supports up to 1001 total entries. Fail
 // explicitly instead of truncating a scientific time series.
 if(entries.length+2>1001)throw Error('Local ZIP verifier needs smaller time-range batches; no frames were omitted');
 const zip=cgStoreZip([...entries,{name:'manifest.json',data:jsonBytes},
  {name:'manifest.json.sha256',data:sidecar}]);
 if(!(zip instanceof Uint8Array)||zip.length>sqBudget())
  throw Error('Actual scientific ZIP exceeds the temporary local encoded-image budget');
 const audit=await sqAuditArchive(zip,digest);
 if(audit.frameCount!==manifest.frames.length)throw Error('Scientific time sequence audit mismatch');
 return {zip,manifest,audit}
}
async function sqExportFrames(options={}){
 if(vaState.exporting)return null;
 const times=vaTimes(),startControl=document.getElementById('fvVideoStart'),
  endControl=document.getElementById('fvVideoEnd');
 let selection;
 try{
  vaValidateTimeSelectors(times,vaTimeSourceKey(),startControl,endControl);
  selection=vaFrameSelection(times,startControl.value,endControl.value,document.getElementById('fvVideoStep')?.value)
 }catch(e){vaSetStatus(String(e?.message||e),true);return null}
 const dimensions=String(document.getElementById('fvVideoResolution')?.value||'1920x1080').split('x').map(Number),
  width=dimensions[0],height=dimensions[1],annotations=vaSelectedAnnotations(),
  frozenControls=sqSnapshotControls(),button=document.getElementById('fvVideoFrames'),
  videoButton=document.getElementById('fvVideoExport'),
  reportButton=document.getElementById('fvVideoProvenance'),
  cancelButton=document.getElementById('fvVideoCancel'),
  originalTime=vaDescriptorList().find(d=>d.key==='primary')?.time,
  printDpi=document.getElementById('fvSequenceDpi')?.value||'default';
 let plan=null,canvas=null,result=null;
 vaState.exporting=true;vaState.cancelRequested=false;vaState.phase='preparing-frames';
 if(button)button.disabled=true;if(videoButton)videoButton.disabled=true;
 if(reportButton)reportButton.disabled=true;if(cancelButton)cancelButton.disabled=false;
 try{
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<2||height<2||
     width*height>67108864)throw Error('Invalid or unsafe original PNG frame resolution');
  if(typeof cgStoreZip!=='function'||typeof cgDownloadZip!=='function'||
     !globalThis.crypto?.subtle||typeof meVerifyPngBlob!=='function'||
     typeof meDecodePngBlob!=='function'||typeof meZipStoredEntries!=='function')
   throw Error('Local scientific PNG, SHA-256, ZIP or decoded-pixel verifier unavailable');
  if(typeof fvStopPlayback==='function')fvStopPlayback();
  if(typeof fcStopAllIndependentPlayback==='function')fcStopAllIndependentPlayback();
  plan=vaCurrentSourcePlan();
  if(!plan.some(x=>x.key==='primary'))throw Error('Original 3D field A source unavailable');
  const guard=()=>{vaCheckSession(plan);vaRequireAnnotations(annotations);sqCheckControls(frozenControls)};
  guard();
  const ranges=await vaPreload(selection.start,selection.end,selection.step,times,plan);
  guard();vaApplyRanges(ranges);canvas=document.createElement('canvas');
  const manifest=sqArchiveManifest(selection,width,height,annotations,plan,printDpi),entries=[];
  const digest=bytes=>globalThis.crypto.subtle.digest('SHA-256',bytes);
  let encodedBytes=0;
  for(let i=selection.start,frame=0;i<=selection.end;i+=selection.step,frame++){
   guard();
   const descriptors=await vaLoadPlannedTime(times[i],plan);
   const currentSources=meSources(),selectedSources=descriptors.map(d=>currentSources.find(s=>s.key===d.key));
   if(selectedSources.some(s=>!s))throw Error('Original OpenFOAM source missing during frame capture');
   const verify=meFreezeFigureSources(selectedSources),strong=()=>{guard();verify()};
   const evidence=vaFrameEvidence(times[i],descriptors.find(d=>d.key==='primary'),
      window.FoamLensRegionScene?.state?.(),document.getElementById('fvRegion')?.value||''),
    support=vaTimeSupports(descriptors,times[i],plan);
   strong();
   const painted=await vaDrawComposite(canvas,width,height,descriptors,support,plan,annotations,strong);
   strong();
   const png=await meEncodeFigurePng(canvas,printDpi);
   strong();
   const data=new Uint8Array(await png.arrayBuffer());strong();
   encodedBytes+=data.length;
   if(encodedBytes>sqBudget())throw Error('Temporary encoded PNG sequence budget exceeded; shorten the selected time interval');
   const file=sqFile(frame),sha256=await sqHash(data,digest);strong();
   entries.push({name:file,data});
   manifest.frames.push({
    frameIndex:frame,catalogIndex:i,physicalTime:times[i],
    image:{file,bytes:data.length,sha256},
    source:{...evidence,caseId:vaPublicCaseId(evidence.caseId)},
    views:descriptors.map((d,k)=>({
     key:d.key,caseName:sqPublicLabel(d.caseName),fieldName:sqPublicFieldLabel(d.fieldName),
     component:sqPublicLabel(d.component),dimensions:d.dimensions,
     identity:vaPublicIdentity(plan[k].identity),sourceTime:support[k].sourceTime,
     renderedTime:support[k].renderedTime,timeSupport:support[k],
     paintedLegends:painted[k].legends,physicalAxes:painted[k].physicalAxes
    }))
   });
   vaSetStatus(vaUi('Encoding original PNG frames','Codificando imágenes PNG originales')+' · '+
    (frame+1)+'/'+selection.total+' · t = '+times[i]+' s');
  }
  guard();vaState.phase='verifying-frames';
  result=await sqAssembleArchive(entries,manifest,digest);guard();
  if(options?.download!==false){
   const prefix=(sqPublicLabel(plan.find(x=>x.key==='primary')?.caseName)||'FoamLens')+'_'+
    (sqPublicFieldLabel(plan.find(x=>x.key==='primary')?.fieldName)||'field');
   const name=(prefix+'_'+times[selection.start]+'-'+times[selection.last]+'s_verified_frames.zip')
    .replace(/[^a-z0-9._-]+/gi,'_');
   cgDownloadZip(name,result.zip);
  }
  vaSetStatus(vaUi('Verified original physical-time PNG frames','Imágenes PNG de tiempos físicos originales verificadas')+
   ' · '+result.audit.frameCount+' · '+width+'×'+height+
   mePrintDensityLabel(width,height,printDpi)+' · SHA-256 / CRC / decode');
 }catch(error){console.error(error);vaSetStatus(String(error?.message||error),true)}
 finally{
  if(canvas){canvas.width=canvas.height=1}
  vaApplyRanges(null);
  try{if(plan&&vaSameSourcePlan(plan,vaCurrentSourcePlan())){
   const i=vaRestoreTimeIndex(vaTimes(),originalTime);
   if(i>=0)await fvLoadFrame(i)
  }}catch{}
  vaState.exporting=false;vaState.cancelRequested=false;vaState.phase='idle';
  if(button)button.disabled=false;if(videoButton)videoButton.disabled=false;
  if(cancelButton)cancelButton.disabled=true
 }
 return result
}
function sqInstall(){
 if(document.getElementById('fvVideoFrames'))return;
 const video=document.getElementById('fvVideoExport');
 if(!video){requestAnimationFrame(sqInstall);return}
 const button=document.createElement('button');
 button.id='fvVideoFrames';button.type='button';button.className='btn soft';
 button.textContent=vaUi('Export verified PNG frames ZIP','Exportar secuencia PNG verificada (ZIP)');
 button.setAttribute('data-fl-en','Export verified PNG frames ZIP');
 button.setAttribute('data-fl-es','Exportar secuencia PNG verificada (ZIP)');
 button.addEventListener('click',()=>void sqExportFrames());
 video.insertAdjacentElement('afterend',button);
 const print=document.createElement('label');print.className='smallnote';
 const printTitle=document.createElement('span');
 printTitle.setAttribute('data-fl-en','PNG print density (metadata only)');
 printTitle.setAttribute('data-fl-es','Densidad de impresión PNG (solo metadatos)');
 printTitle.textContent=vaUi('PNG print density (metadata only)','Densidad de impresión PNG (solo metadatos)');
 print.appendChild(printTitle);
 const select=document.createElement('select');select.id='fvSequenceDpi';
 for(const [value,labelEn,labelEs] of [
  ['default','Browser default','Predeterminado'],['300','300 dpi / ppp','300 dpi / ppp'],
  ['600','600 dpi / ppp','600 dpi / ppp']]){
  const option=document.createElement('option');option.value=value;
  option.setAttribute('data-fl-en',labelEn);option.setAttribute('data-fl-es',labelEs);
  option.textContent=vaUi(labelEn,labelEs);select.appendChild(option)
 }
 print.appendChild(select);button.insertAdjacentElement('afterend',print);
 const hint=document.createElement('div');hint.className='smallnote';
 const hintEn='PNG sequence: one verified original image per selected physical time. Unlike WebM/MP4, no dropped or repeated source frames; temporary 128 MiB local ZIP budget.';
 const hintEs='Secuencia PNG: una imagen original verificada por tiempo físico. Sin omitir ni duplicar muestras como puede ocurrir en video; límite temporal local ZIP de 128 MiB.';
 hint.setAttribute('data-fl-en',hintEn);hint.setAttribute('data-fl-es',hintEs);
 hint.textContent=vaUi(hintEn,hintEs);
 button.parentElement?.insertAdjacentElement('afterend',hint);
 try{flApplyBilingualText(button);flApplyBilingualText(print);flApplyBilingualText(hint)}catch{}
}
sqInstall();
window.FoamLensScientificFrames={exportFrames:sqExportFrames,audit:sqAuditArchive,
 validateManifest:sqValidateManifest,hash:sqHash};
