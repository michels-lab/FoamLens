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
// A scientific batch must retain an unambiguous filesystem identity across
// repeated exports of the same case/field. Merely "part_1_of_12" collides when
// the time interval, annotations, field support or camera is different.
function sqBatchDownloadName(prefix,part,selection,width,height,sessionSha256){
 if(typeof prefix!=='string'||!prefix||/[\\/\x00-\x1f]/.test(prefix)||
   !Number.isSafeInteger(part)||part<1||
   !Number.isSafeInteger(width)||width<2||
   !Number.isSafeInteger(height)||height<2||
   !Number.isSafeInteger(selection?.total)||selection.total<1||
   !Number.isFinite(selection?.requestedStart)||
   !Number.isFinite(selection?.requestedEnd)||
   selection.requestedEnd<selection.requestedStart||
   !/^[a-f0-9]{64}$/.test(sessionSha256||''))
  throw Error('Scientific PNG batch filename lacks exact original source identity');
 // Windows/browser download file names must remain below common 255-character
 // file-name limits. Full case/field source identity stays in the verified ZIP.
 const stem=prefix.slice(0,90).replace(/[._-]+$/,'')||'FoamLens';
 const name=stem+'_'+selection.requestedStart+'-'+selection.requestedEnd+
  's_'+width+'x'+height+'_session_'+sessionSha256.slice(0,20)+
  '_part_'+String(part).padStart(5,'0')+'_of_'+selection.total+'_frames.zip';
 return name.replace(/[^a-z0-9._-]+/gi,'_')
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
// Only original per-region visibility/component/palette/opacity selection goes
// in the scientific receipt. Absolute paths and private field file locations
// must NOT leak from the live case catalog into a shareable thesis image ZIP.
function sqArchiveRegionChoices(choices){
 if(choices==null)return null;
 if(!Array.isArray(choices))throw Error('Invalid original per-region visualization state');
 const names=new Set();
 const result=choices.map(c=>{
  if(!c||typeof c.region!=='string'||c.region.length>512||
     (c.region!==''&&sqPublicLabel(c.region)===null)||names.has(c.region)||
     typeof c.visible!=='boolean'||typeof c.field!=='string'||
     (c.field!==''&&sqPublicFieldLabel(c.field)===null)||
     typeof c.storage!=='string'||c.storage.length>64||
     (c.storage!==''&&sqPublicLabel(c.storage)===null)||
     typeof c.component!=='string'||c.component.length>128||
     (c.component!==''&&sqPublicLabel(c.component)===null)||
     (c.opacity!==null&&(!Number.isFinite(c.opacity)||c.opacity<0||c.opacity>1))||
     !['','viridis','turbo','coolwarm'].includes(c.palette))
    throw Error('Original OpenFOAM region visualization identity/opacity/colormap invalid');
  names.add(c.region);
  return {region:c.region,visible:c.visible,field:c.field,storage:c.storage,
   component:c.component,opacity:c.opacity,palette:c.palette}
 });
 return result.sort((a,b)=>a.region<b.region?-1:a.region>b.region?1:0)
}
function sqSnapshotControls(){
 const ids=['fvVideoStart','fvVideoEnd','fvVideoStep','fvVideoResolution','fvSequenceDpi','fvSequenceMode'];
 return JSON.stringify([vaTimeSourceKey(),vaTimes(),...ids.map(id=>{
  const el=document.getElementById(id);return [id,el?.value??null,
    id==='fvVideoStart'||id==='fvVideoEnd'?vaOptionTime(el):null]
 })])
}
function sqCheckControls(frozen){
 if(frozen!==sqSnapshotControls())throw Error(vaUi(
  'Frame range, physical timeline or image size changed; no partial ZIP was downloaded.',
  'Cambió el intervalo, tiempo físico o tamaño; no se descargó un ZIP parcial.'))
}
// This is an operational per-part memory ceiling, not a scientific time limit.
// Original frames larger than one safe part fail explicitly; no time is skipped.
function sqBatchLimit(){return Math.floor(sqBudget()*0.70)}
function sqBatchFrameCost(frame,encodedLength){
 if(!Number.isSafeInteger(encodedLength)||encodedLength<45)throw Error('Invalid encoded scientific PNG size');
 // 4 bytes per UTF-16 JSON code unit conservatively covers UTF-8 and indentation.
 return encodedLength+JSON.stringify(frame).length*4+256
}
function sqBatchBaseCost(template){return JSON.stringify(template).length*4+2048}
function sqBuildPartManifest(template,frames,part){
 return {...template,timeSelection:{...template.timeSelection,expectedFrames:frames.length},
  frames,batch:part}
}
// The completion proof is small: one SHA-256 + boundary receipt per ZIP part.
// It cannot pass if any part is missing, duplicated, reordered or spliced from
// a different session. This is not an OpenFOAM numerical validation.
function sqAuditSequenceParts(parts){
 if(!Array.isArray(parts)||!parts.length)throw Error('Scientific batch sequence has no verified ZIP parts');
 const total=parts[0].totalFrames,session=parts[0].sequenceSha256;
 if(!Number.isSafeInteger(total)||total<1||!/^[a-f0-9]{64}$/.test(session||''))
  throw Error('Scientific batch total or session digest is invalid');
 let covered=0,previous=null,priorCatalog=null,priorPhysicalTime=-Infinity;
 const step=parts[0].selectionStep;
 if(!Number.isSafeInteger(step)||step<1)throw Error('Invalid scientific source catalog stride');
 for(const [i,part] of parts.entries()){
  if(part.part!==i+1||part.firstFrameIndex!==covered||
     !Number.isSafeInteger(part.frameCount)||part.frameCount<1||
     part.totalFrames!==total||part.sequenceSha256!==session||
     part.previousPartSha256!==previous||
     !/^[a-f0-9]{64}$/.test(part.sha256||'')||
     part.hasMore!==(covered+part.frameCount<total)||
     covered+part.frameCount>total||
     part.selectionStep!==step||
     !Number.isSafeInteger(part.firstCatalogIndex)||part.firstCatalogIndex<0||
     !Number.isSafeInteger(part.lastCatalogIndex)||
     part.lastCatalogIndex!==part.firstCatalogIndex+(part.frameCount-1)*step||
     (priorCatalog!==null&&part.firstCatalogIndex!==priorCatalog+step)||
     typeof part.firstPhysicalTime!=='number'||!Number.isFinite(part.firstPhysicalTime)||
     typeof part.lastPhysicalTime!=='number'||!Number.isFinite(part.lastPhysicalTime)||
     part.firstPhysicalTime<=priorPhysicalTime||
     part.lastPhysicalTime<part.firstPhysicalTime)
   throw Error('Scientific ZIP batch chain has a missing, changed or reordered part');
  covered+=part.frameCount;previous=part.sha256;
  priorCatalog=part.lastCatalogIndex;priorPhysicalTime=part.lastPhysicalTime
 }
 if(covered!==total||parts[parts.length-1].hasMore)
  throw Error('Scientific ZIP batch sequence incomplete; the final part is missing');
 // These physical bounds are verified from the original first/last PNG part,
 // after the full source-index, SHA-256 and chronological chain has passed.
 // UI reports must never fabricate t=0 or display undefined for a complete batch.
 return {mode:'batches',complete:true,verifiedFrames:covered,
  expectedFrames:total,verifiedParts:parts.length,sequenceSha256:session,
  originalStart:parts[0].firstPhysicalTime,
  originalEnd:parts[parts.length-1].lastPhysicalTime,
  simulationValidated:false}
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
   identity:vaPublicIdentity(s.identity),
   regionChoices:sqArchiveRegionChoices(s.regionChoices)})),frames:[]}
}
// A sequence may contain multiple physical views, but their case, field,
// component, dimensions and source identity are frozen before the first frame.
// Comparing only viewport keys would accept contradictory scientific captions
// after a source switch or a rewritten (rehashed) local archive.
function sqSameFrameViewSource(frameView,declared){
 if(!frameView||!declared)return false;
 for(const key of ['key','caseName','fieldName','component','dimensions'])
  if(frameView[key]!==declared[key])return false;
 return JSON.stringify(frameView.identity??null)===JSON.stringify(declared.identity??null)
}
// Validate the *meaning* of the recorded physical-time basis, not only
// matching strings. All original source times and interpolation weights come
// from vaFrameTimeSupport; corrupted/rehashed ZIP metadata must not silently
// certify a different simulation moment or derived field.
function sqVerifyFrameTimeSupport(s,key,primaryTime){
 if(!s||typeof s!=='object'||typeof s.independent!=='boolean'||
    !Number.isFinite(s.renderedTime)||!Number.isFinite(s.targetTime)||
    (!s.independent&&s.targetTime!==primaryTime))return false;
 if(key==='primary'&&(s.independent||s.basis!=='native'||
    s.renderedTime!==primaryTime))return false;
 if(key==='difference'){
  return s.basis==='difference'&&s.sourceTime===null&&
    s.renderedTime===primaryTime&&s.targetTime===primaryTime&&s.delta===null&&
    s.operands&&sqVerifyFrameTimeSupport(s.operands.primary,'primary',primaryTime)&&
    sqVerifyFrameTimeSupport(s.operands.comparison,'view2',primaryTime)&&
    s.operands.comparison.independent===s.independent
 }
 if(s.basis==='difference'||!Array.isArray(s.sourceTimes))return false;
 if(s.basis==='interpolated'){
  if(s.sourceTime!==null||s.sourceTimes.length!==2||s.renderedTime!==s.targetTime||
     s.delta!==0||!Number.isFinite(s.weight)||s.weight<=0||s.weight>=1)return false;
  const [lower,upper]=s.sourceTimes;
  if(!Number.isFinite(lower)||!Number.isFinite(upper)||
     !(lower<s.renderedTime&&s.renderedTime<upper))return false;
  const weight=(s.renderedTime-lower)/(upper-lower);
  return Number.isFinite(weight)&&Math.abs(s.weight-weight)<=8*Number.EPSILON
 }
 if(!['native','nearest','tolerance-match'].includes(s.basis)||
    !Number.isFinite(s.sourceTime)||s.renderedTime!==s.sourceTime||
    s.sourceTimes.length!==1||s.sourceTimes[0]!==s.sourceTime||
    !Number.isFinite(s.delta)||s.delta!==s.sourceTime-s.targetTime)return false;
 if(s.basis==='native')return s.sourceTime===s.targetTime&&s.delta===0;
 if(s.sourceTime===s.targetTime)return false;
 if(s.basis==='nearest')return true;
 return Math.abs(s.delta)<=Math.max(1e-10,
  Math.max(Math.abs(s.sourceTime),Math.abs(s.targetTime),1)*1e-9)
}
// A painted color bar is scientific data provenance. Arbitrary strings,
// invalid extrema or false interpolated/difference labels must not be trusted
// merely because someone recomputed ZIP CRC and JSON SHA-256.
function sqVerifyPaintedLegend(v,s){
 if(!v||typeof v!=='object'||typeof v.region!=='string'||
    (v.region!==''&&sqPublicLabel(v.region)===null)||
    sqPublicFieldLabel(v.field)===null||
    typeof v.component!=='string'||
    (v.component!==''&&sqPublicLabel(v.component)===null)||
    (v.unit!==null&&(typeof v.unit!=='string'||/[\x00-\x1f\x7f]/.test(v.unit)||
      /^[\\/]/.test(v.unit)||/^[a-z][a-z0-9+.-]*:/i.test(v.unit)||
      v.unit.length>128))||!['viridis','turbo','coolwarm'].includes(v.palette)||
    !Number.isFinite(v.min)||!Number.isFinite(v.max)||v.min>v.max)return false;
 if(v.timeBasis===undefined)
  return Number.isFinite(v.sourceTime)&&v.renderedTime===undefined&&
   v.targetTime===undefined&&v.delta===undefined;
 if(v.timeBasis==='interpolated'||v.timeBasis==='difference')
  return v.timeBasis===s.basis&&v.sourceTime===null&&
   v.renderedTime===s.renderedTime&&v.targetTime===undefined&&v.delta===undefined;
 if(v.timeBasis==='tolerance-match')
  return s.basis==='tolerance-match'&&Number.isFinite(v.sourceTime)&&
   v.targetTime===s.targetTime&&v.delta===s.delta&&
   v.renderedTime===undefined;
 return false
}
// The primary video's source region table is an original OpenFOAM evidence
// receipt. Geometry-only and hidden regions MUST NOT gain fabricated measured
// fields or times after archiving. Rehashed JSON/ZIP integrity alone cannot
// catch inconsistent physics.
function sqVerifyOpenFoamRegions(source,primary,physicalTime){
 if(!source||source.physicalTime!==physicalTime||
    !primary?.identity||primary.identity.primary||
    source.caseId!==primary.identity.caseId||
    !Array.isArray(source.regions)||!source.regions.length)return false;
 if(source.caseId!==null&&typeof source.caseId!=='number'&&
    sqPublicLabel(source.caseId)===null)return false;
 if(typeof source.caseId==='number'&&!Number.isFinite(source.caseId))return false;
 const names=new Set();
 for(const r of source.regions){
  if(!r||typeof r.region!=='string'||r.region.length>512||
     (r.region!==''&&sqPublicLabel(r.region)===null)||
     names.has(r.region)||typeof r.visible!=='boolean'||
     !['field','hidden','geometry-only'].includes(r.state)||
     (r.opacity!==null&&r.opacity!==undefined&&
       (!Number.isFinite(r.opacity)||r.opacity<0||r.opacity>1))||
     (r.dimensions!==null&&r.dimensions!==undefined&&
       (typeof r.dimensions!=='string'||r.dimensions.length>128||
        /[\x00-\x1f\x7f]/.test(r.dimensions)||/^[\\/]/.test(r.dimensions)||/^[a-z][a-z0-9+.-]*:/i.test(r.dimensions)))||
     (r.storage!==undefined&&r.storage!==null&&
       (typeof r.storage!=='string'||r.storage.length>128||
        /[\\/\x00-\x1f\x7f]/.test(r.storage))))return false;
  names.add(r.region);
  if(r.state==='field'){
   if(!r.visible||sqPublicFieldLabel(r.field)===null||
      r.sourceTime!==physicalTime)return false
  }else if(r.field!==null||r.sourceTime!==null||
    (r.state==='hidden'&&r.visible)||
    (r.state==='geometry-only'&&!r.visible))return false
 }
 const primaryRegion=primary?.identity?.region;
 if(typeof primaryRegion!=='string'||!primaryRegion)return true;
 const measured=source.regions.find(r=>r.region===primaryRegion);
 if(!measured)return false;
 // View A comes from fvState.fieldParsed.dimensions. The primary source
 // record is created from exactly the SAME OpenFOAM descriptor. If a rehashed
 // ZIP changes the numeric dimensional basis but leaves the viewport frozen,
 // it must not be accepted as an original-source scientific screenshot.
 if(measured.state!=='field')return true;
 return measured.field===primary.fieldName&&
  !(typeof primary.dimensions==='string'&&primary.dimensions&&
    measured.dimensions!==primary.dimensions)
}
// Each A/B/C/D viewport owns its own OpenFOAM field and dimensions. A
// comparison may display an interpolated time, but its physical *unit* is
// still that of the original selected field, not that of viewport A.
function sqVerifyPerViewUnits(v,declared){
 if(!Array.isArray(v?.paintedLegends)||!declared||
    typeof pmUnitFromDimensions!=='function')return false;
 const units=new Set();
 for(const legend of v.paintedLegends){
  const id=legend.region+'\\0'+legend.field;
  if(units.has(id))return false;
  units.add(id)
 }
 if(v.key==='difference')return true;
 const region=declared.identity?.region;
 if(typeof region!=='string'||!region||
    typeof declared.dimensions!=='string'||!declared.dimensions)return true;
 const originalUnit=pmUnitFromDimensions(declared.dimensions);
 return v.paintedLegends.every(legend=>{
  if(legend.region!==region||legend.field!==declared.fieldName)return true;
  return originalUnit?legend.unit===originalUnit:
   legend.unit===''||legend.unit===null
 })
}
function sqVerifyPrimaryLegends(source,legends){
 if(!Array.isArray(legends)||typeof pmUnitFromDimensions!=='function')return false;
 for(const legend of legends){
  const actual=source.regions.find(r=>r.region===legend.region);
  if(!actual||actual.state!=='field'||actual.field!==legend.field||
     actual.sourceTime!==legend.sourceTime)return false;
  // The SAME original OpenFOAM dimension-to-unit mapper used by the Field
  // color legend must be used for a re-opened PNG ZIP. A syntactically safe
  // string (m/s, Pa, dimensionless) is not evidence that T was measured in it.
  // Unknown original dimensions must remain unknown; never manufacture units.
  const expected=actual.dimensions?pmUnitFromDimensions(actual.dimensions):'';
  if(typeof expected!=='string'||(expected?
      legend.unit!==expected:legend.unit!==''&&legend.unit!==null))return false;
 }
 return true
}
// Audited temporal provenance per original viewport: native OpenFOAM sources
// stay distinct from nearest/interpolated or derived comparison images.
function sqCountTimeBases(manifest){
 const basis=['native','nearest','tolerance-match','interpolated','difference'];
 return manifest.views.map(view=>{
  const row={key:view.key,native:0,nearest:0,toleranceMatch:0,
   interpolated:0,difference:0,independentFrames:0,
   differenceOperandNearest:0,differenceOperandInterpolated:0};
  for(const frame of manifest.frames){
   const support=frame.views.find(v=>v.key===view.key)?.timeSupport;
   if(!support||!basis.includes(support.basis))
    throw Error('Missing verified physical time support in scientific frame');
   row[support.basis==='tolerance-match'?'toleranceMatch':support.basis]++;
   if(support.independent)row.independentFrames++;
   if(support.basis==='difference'){
    if(support.operands?.comparison?.basis==='nearest')row.differenceOperandNearest++;
    if(support.operands?.comparison?.basis==='interpolated')row.differenceOperandInterpolated++
   }
  }
  return row
 })
}
function sqCombineTimeBases(groups){
 if(!Array.isArray(groups)||!groups.length)throw Error('No validated frame receipts to summarize');
 const counts=['native','nearest','toleranceMatch','interpolated','difference',
  'independentFrames','differenceOperandNearest','differenceOperandInterpolated'];
 const rows=groups[0].map(x=>({...x}));
 for(const group of groups.slice(1)){
  if(group.length!==rows.length||group.some((x,i)=>x.key!==rows[i].key))
   throw Error('Original comparison view order changed between scientific ZIP parts');
  group.forEach((x,i)=>counts.forEach(k=>{
   if(!Number.isSafeInteger(x[k])||x[k]<0||!Number.isSafeInteger(rows[i][k]+x[k]))
    throw Error('Invalid scientific time-basis summary');
   rows[i][k]+=x[k]
  }))
 }
 return rows
}
function sqTimeBasisNote(rows){
 return (rows||[]).filter(x=>x.key!=='primary').map(x=>
  x.key+': '+x.native+' '+vaUi('native','nativos')+', '+
  x.nearest+' '+vaUi('nearest','más cercanos')+', '+
  x.toleranceMatch+' '+vaUi('tolerance','por tolerancia')+', '+
  x.interpolated+' '+vaUi('interpolated','interpolados')+', '+
  x.difference+' '+vaUi('derived difference','diferencias derivadas')+'; '+
  x.independentFrames+' '+vaUi('independent','independientes')
 ).join(' | ')
}
// The primary rendered scene includes a real region table at every physical
// time. A saved visible/hidden region selection may not contradict that table.
// Primary "choice.field" can differ from the Field A selector; additional
// layers, however, are rendered from their own selected original field.
function sqVerifyOriginalRegionChoices(source,primary,frameView,includeScale){
 if(primary?.regionChoices===undefined||primary?.regionChoices===null)return true;
 if(!Array.isArray(primary.regionChoices)||!Array.isArray(source?.regions))return false;
 const primaryRegion=primary.identity?.region;
 for(const selected of primary.regionChoices){
  const actual=source.regions.find(r=>r.region===selected.region);
  if(!actual||selected.visible!==actual.visible||
     selected.opacity!==null&&actual.opacity!==selected.opacity||
     selected.region!==primaryRegion&&actual.state==='field'&&
       selected.field!==actual.field)return false;
  // For measured secondary regions, the actual native legend comes from the
  // region's selected palette (not the primary Field A global colormap).
  // Don't manufacture a legend when annotations.scale is intentionally off.
  if(includeScale&&selected.region!==primaryRegion&&actual.state==='field'){
   const legend=frameView?.paintedLegends?.find(v=>v.region===selected.region&&v.field===actual.field);
   // Measured field data may be visible as uncolored geometry. The original
   // producer deliberately omits its color scale when layer.colored=false;
   // absence of a legend is not evidence of an invalid OpenFOAM region.
   if(legend&&legend.palette!==(selected.palette||'viridis'))return false
  }
 }
 return true
}
function sqValidateManifest(manifest){
 if(manifest?.schema!==sqSchema||!Number.isSafeInteger(manifest.resolution?.width)||
    !Number.isSafeInteger(manifest.resolution?.height)||
    manifest.resolution.width<2||manifest.resolution.height<2||
    !Array.isArray(manifest.views)||!manifest.views.length||
    !Array.isArray(manifest.frames)||!manifest.frames.length||
    !Number.isSafeInteger(manifest.timeSelection?.expectedFrames)||
    !Number.isSafeInteger(manifest.timeSelection?.step)||
    manifest.timeSelection.step<1||
    manifest.frames.length!==manifest.timeSelection.expectedFrames)
  throw Error('Incomplete original scientific frame-sequence manifest');
 const selection=manifest.timeSelection,annotations=manifest.annotations;
 if(typeof selection.requestedStart!=='number'||
    typeof selection.requestedEnd!=='number'||
    !Number.isFinite(selection.requestedStart)||
    !Number.isFinite(selection.requestedEnd)||
    selection.requestedEnd<selection.requestedStart||
    !annotations||['scale','time','axes'].some(key=>typeof annotations[key]!=='boolean'))
  throw Error('Invalid original physical-time range or figure annotations');
 if(manifest.batch!==undefined){
  const b=manifest.batch;
  if(!b||b.schema!=='foamlens/scientific-time-frame-batch/1'||
     !Number.isSafeInteger(b.part)||b.part<1||
     !Number.isSafeInteger(b.firstFrameIndex)||b.firstFrameIndex<0||
     !Number.isSafeInteger(b.totalFrames)||b.totalFrames<1||
     b.firstFrameIndex+manifest.frames.length>b.totalFrames||
     (b.part===1)!==(b.firstFrameIndex===0)||
     b.hasMore!==(b.firstFrameIndex+manifest.frames.length<b.totalFrames)||
     !/^[a-f0-9]{64}$/.test(b.sequenceSha256||'')||
     (b.part===1?b.previousPartSha256!==null:
      !/^[a-f0-9]{64}$/.test(b.previousPartSha256||''))||
     manifest.frames.some((frame,i)=>frame.globalFrameIndex!==b.firstFrameIndex+i))
    throw Error('Incomplete scientific batch metadata or global frame identity');
 }
 // The original source-plan already freezes changes while encoding each PNG.
 // Persist and validate that scientific viewport state once per ZIP, not once
 // for every frame (avoids large duplicated metadata for long CFD timelines).
 for(const view of manifest.views){
  // Older genuine scientific ZIPs predate this optional visibility receipt.
  // Verify their original fields/frames without inventing missing region data.
  if(view.regionChoices===undefined)continue;
  try{
   const choices=sqArchiveRegionChoices(view.regionChoices);
   if(JSON.stringify(choices)!==JSON.stringify(view.regionChoices))
    throw Error('Original per-region order or payload mutated')
  }catch{throw Error('Invalid original per-region visualization provenance')}
 }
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
   frame.catalogIndex<0||
   (i>0&&frame.catalogIndex!==lastIndex+manifest.timeSelection.step)||
   frame.catalogIndex<=lastIndex||
   (typeof frame.physicalTime==='number'&&
    (frame.physicalTime<selection.requestedStart||
     frame.physicalTime>selection.requestedEnd))||
   (i===0&&(!manifest.batch||manifest.batch.firstFrameIndex===0)&&
    frame.physicalTime!==manifest.timeSelection.requestedStart)||
   typeof frame.physicalTime!=='number'||
   !Number.isFinite(frame.physicalTime)||frame.physicalTime<=lastTime||
   !sqVerifyOpenFoamRegions(frame.source,manifest.views.find(v=>v.key==='primary'),frame.physicalTime)||
   !sqVerifyOriginalRegionChoices(frame.source,manifest.views.find(v=>v.key==='primary'),frame.views?.find(v=>v.key==='primary'),annotations.scale)||
   frame.views?.find(v=>v.key==='primary')?.renderedTime!==frame.physicalTime||
   frame.views?.find(v=>v.key==='primary')?.sourceTime!==frame.physicalTime||
   frame.views?.find(v=>v.key==='primary')?.timeSupport?.basis!=='native'||
   frame.image?.file!==sqFile(i)||!Number.isSafeInteger(frame.image.bytes)||
   frame.image.bytes<45||!/^[a-f0-9]{64}$/.test(frame.image.sha256||'')||
   !Array.isArray(frame.views)||frame.views.length!==viewKeys.length||
   frame.views.some((v,k)=>!sqSameFrameViewSource(v,manifest.views[k])||
      !Number.isFinite(v.renderedTime)||!v.timeSupport||
      v.renderedTime!==v.timeSupport.renderedTime||
      v.sourceTime!==v.timeSupport.sourceTime||
      !sqVerifyFrameTimeSupport(v.timeSupport,v.key,frame.physicalTime)||
      v.physicalAxes!==annotations.axes||
      !Array.isArray(v.paintedLegends)||
      v.paintedLegends.some(legend=>!sqVerifyPaintedLegend(legend,v.timeSupport))||
      !sqVerifyPerViewUnits(v,manifest.views[k])||
      (v.key==='primary'&&!sqVerifyPrimaryLegends(frame.source,v.paintedLegends))||
      (!annotations.scale&&v.paintedLegends.length!==0)||
      (v.key==='primary'&&
       (v.timeSupport.sourceTime!==frame.physicalTime||
        v.timeSupport.renderedTime!==frame.physicalTime))))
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
 // A SHA-linked part must also prove it belongs to the frozen scientific
 // source, physical-time selection, annotations and original frame geometry.
 if(manifest.batch){
  const {batch,...sourceTemplate}=manifest;
  sourceTemplate.timeSelection={...sourceTemplate.timeSelection,expectedFrames:batch.totalFrames};
  sourceTemplate.frames=[];
  if(batch.sequenceSha256!==(await sqHash(JSON.stringify(sourceTemplate),digest)))
   throw Error('Scientific ZIP batch source/annotation session SHA-256 mismatch')
 }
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
  firstCatalogIndex:manifest.frames[0].catalogIndex,
  lastCatalogIndex:manifest.frames[manifest.frames.length-1].catalogIndex,
  selectionStep:manifest.timeSelection.step,timeBasis:sqCountTimeBases(manifest),
  size:zip.byteLength,integrity:'ZIP CRC + manifest/PNG SHA-256 + decoded PNG pixels',
  batch:manifest.batch||null,simulationValidated:false}
}
// Re-verify previously downloaded archives without retaining all ZIPs in RAM.
// Each input ZIP is independently CRC/SHA/PNG audited, then the cross-part
// chain must cover every original physical-time sample with no missing part.
async function sqVerifySelectedParts(files,progress=()=>{},
 digest=bytes=>globalThis.crypto.subtle.digest('SHA-256',bytes)){
 if(!Array.isArray(files)||!files.length||typeof progress!=='function'||typeof digest!=='function')
  throw Error('Select one scientific PNG ZIP or all matching sequence ZIP parts for local verification');
 const receipts=[];
 for(let i=0;i<files.length;i++){
  const file=files[i];
  if(!Number.isSafeInteger(file?.size)||file.size<22||file.size>sqBudget()||
     typeof file.arrayBuffer!=='function')
   throw Error('Scientific ZIP exceeds the safe local input budget or is invalid');
  const bytes=new Uint8Array(await file.arrayBuffer());
  if(bytes.byteLength!==file.size)throw Error('Selected ZIP changed while being read');
  const audit=await sqAuditArchive(bytes,digest);
  if(!audit.batch){
   // The default single-ZIP export is atomic and has no batch descriptor.
   // Its complete PNG/manifest/CRC/SHA/decode verification is just as useful
   // after downloading as the chained verifier for long time ranges.
   if(files.length!==1)
    throw Error('Standalone scientific PNG ZIP must be selected alone; for batches select all matching ZIP parts');
   progress(1,1);
   return {mode:'single',complete:true,verifiedFrames:audit.frameCount,
    expectedFrames:audit.frameCount,verifiedParts:1,timeBasis:audit.timeBasis,
    originalStart:audit.originalStart,originalEnd:audit.originalEnd,
    integrity:'local ZIP CRC + manifest/PNG SHA-256 + decoded original PNG pixels',
    simulationValidated:false}
  }
  receipts.push({...audit.batch,frameCount:audit.frameCount,
   firstCatalogIndex:audit.firstCatalogIndex,lastCatalogIndex:audit.lastCatalogIndex,
   firstPhysicalTime:audit.originalStart,lastPhysicalTime:audit.originalEnd,
   selectionStep:audit.selectionStep,timeBasis:audit.timeBasis,sha256:await sqHash(bytes,digest)});
  progress(i+1,files.length);
 }
 receipts.sort((a,b)=>a.part-b.part);
 return {...sqAuditSequenceParts(receipts),timeBasis:sqCombineTimeBases(receipts.map(x=>x.timeBasis)),
  integrity:'local ZIP CRC + PNG SHA-256 + decoded pixels + original-time sequence SHA-256 chain'}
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
let sqAuditInProgress=false;
// Original source exporter owns busy state. Keep Ribbon and source-panel UI
// coherent for asynchronous encoding, verification, cancellation and failure.
function sqRefreshOriginalExportReadiness(){
 if(typeof vaRefreshExportRibbon==='function')vaRefreshExportRibbon();
 else if(typeof window!=='undefined')window.FoamLensGranadaExport?.refresh?.()
}
async function sqExportFrames(options={}){
 if(vaState.exporting||sqAuditInProgress)return null;
 if(typeof window!=='undefined'&&window.FoamLensMultiPanelExport?.isBusy?.()){
  vaSetStatus(vaUi('Finish the HD photo or scientific ZIP operation before PNG sequence export.',
   'Termina la foto HD o la operación ZIP científica antes de exportar la secuencia PNG.'),true);return null
 }
 const times=vaTimes(),startControl=document.getElementById('fvVideoStart'),
  endControl=document.getElementById('fvVideoEnd');
 let selection,frozenTimeline;
 try{
  frozenTimeline=vaFreezeTimeCatalog(times);
  vaValidateTimeSelectors(times,vaTimeSourceKey(),startControl,endControl);
  selection=vaFrameSelection(times,startControl.value,endControl.value,document.getElementById('fvVideoStep')?.value)
 }catch(e){vaSetStatus(String(e?.message||e),true);return null}
 const dimensions=String(document.getElementById('fvVideoResolution')?.value||'1920x1080').split('x').map(Number),
  width=dimensions[0],height=dimensions[1],annotations=vaSelectedAnnotations(),
  frozenControls=sqSnapshotControls(),button=document.getElementById('fvVideoFrames'),
  videoButton=document.getElementById('fvVideoExport'),
  reportButton=document.getElementById('fvVideoProvenance'),
  cancelButton=document.getElementById('fvVideoCancel'),
  verifyButton=document.getElementById('fvSequenceVerify'),
  originalTime=vaDescriptorList().find(d=>d.key==='primary')?.time,
  printDpi=document.getElementById('fvSequenceDpi')?.value||'default',
  sequenceMode=document.getElementById('fvSequenceMode')?.value||'single';
 let plan=null,canvas=null,result=null,deliveredParts=0;
 vaState.exporting=true;vaState.cancelRequested=false;vaState.phase='preparing-frames';vaState.timeCatalog=frozenTimeline;
 sqRefreshOriginalExportReadiness();
 if(button)button.disabled=true;if(videoButton)videoButton.disabled=true;
 if(reportButton)reportButton.disabled=true;if(cancelButton)cancelButton.disabled=false;
 if(verifyButton)verifyButton.disabled=true;
 try{
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<2||height<2||
     width*height>67108864)throw Error('Invalid or unsafe original PNG frame resolution');
  if(!['single','batches'].includes(sequenceMode))
   throw Error('Unknown original physical-time image sequence export mode');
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
  const template=sqArchiveManifest(selection,width,height,annotations,plan,printDpi),
   digest=bytes=>globalThis.crypto.subtle.digest('SHA-256',bytes),
   batched=sequenceMode==='batches';
  const sequenceSha256=batched?await sqHash(JSON.stringify(template),digest):null;guard();
  const primary=plan.find(s=>s.key==='primary'),
   originalStem=((sqPublicLabel(primary?.caseName)||'FoamLens')+'_'+
    (sqPublicFieldLabel(primary?.fieldName)||'field')).replace(/[^a-z0-9._-]+/gi,'_'),
   prefix=originalStem.length<=90?originalStem:
    originalStem.slice(0,66).replace(/[._-]+$/,'')+'_'+
     (await sqHash(originalStem,digest)).slice(0,20);
  guard();
  let manifest={...template,frames:[]},entries=[],encodedBytes=0,
   firstFrameIndex=0,partNumber=1,previousPartSha256=null,
   projectedBytes=sqBatchBaseCost(template);
  const parts=[];
  async function flush(){
   if(!entries.length)return;
   const batch=batched?{
    schema:'foamlens/scientific-time-frame-batch/1',
    part:partNumber,firstFrameIndex,totalFrames:selection.total,
    hasMore:firstFrameIndex+entries.length<selection.total,
    previousPartSha256,sequenceSha256
   }:null;
   const current=batched?sqBuildPartManifest(template,manifest.frames,batch):manifest,
    packed=await sqAssembleArchive(entries,current,digest);
   guard();
   const zipSha256=batched?await sqHash(packed.zip,digest):null;guard();
   const filename=batched?
    sqBatchDownloadName(prefix,partNumber,selection,width,height,sequenceSha256):
    (prefix+'_'+times[selection.start]+'-'+times[selection.last]+'s_verified_frames.zip')
     .replace(/[^a-z0-9._-]+/gi,'_');
   if(options?.download!==false){
    cgDownloadZip(filename,packed.zip);
    if(batched)deliveredParts++
   }
   if(!batched){result=packed;return}
   parts.push({part:partNumber,firstFrameIndex,frameCount:entries.length,
    firstCatalogIndex:manifest.frames[0].catalogIndex,
    lastCatalogIndex:manifest.frames[manifest.frames.length-1].catalogIndex,
    firstPhysicalTime:manifest.frames[0].physicalTime,
    lastPhysicalTime:manifest.frames[manifest.frames.length-1].physicalTime,
    selectionStep:selection.step,totalFrames:selection.total,
    sequenceSha256,previousPartSha256,hasMore:batch.hasMore,timeBasis:packed.audit.timeBasis,sha256:zipSha256});
   previousPartSha256=zipSha256;firstFrameIndex+=entries.length;partNumber++;
   entries=[];manifest={...template,frames:[]};projectedBytes=sqBatchBaseCost(template);
  }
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
   const sha256=await sqHash(data,digest);strong();
   const makeFrame=localIndex=>({
    frameIndex:localIndex,...(batched?{globalFrameIndex:frame}:{}),
    catalogIndex:i,physicalTime:times[i],
    image:{file:sqFile(localIndex),bytes:data.length,sha256},
    source:{...evidence,caseId:vaPublicCaseId(evidence.caseId)},
    views:descriptors.map((d,k)=>({
     key:d.key,caseName:sqPublicLabel(d.caseName),fieldName:sqPublicFieldLabel(d.fieldName),
     component:sqPublicLabel(d.component),dimensions:d.dimensions,
     identity:vaPublicIdentity(plan[k].identity),sourceTime:support[k].sourceTime,
     renderedTime:support[k].renderedTime,timeSupport:support[k],
     paintedLegends:painted[k].legends,physicalAxes:painted[k].physicalAxes
    }))
   });
   let record=makeFrame(batched?entries.length:frame),
    estimate=sqBatchFrameCost(record,data.length);
   if(batched&&entries.length&&
      (entries.length>=999||projectedBytes+estimate>sqBatchLimit())){
    await flush();guard();
    record=makeFrame(0);estimate=sqBatchFrameCost(record,data.length)
   }
   if(batched&&projectedBytes+estimate>sqBatchLimit())
    throw Error('One encoded original PNG exceeds the current safe batch memory budget; reduce only image resolution, never omit physical times');
   if(!batched){
    encodedBytes+=data.length;
    if(encodedBytes>sqBudget())
     throw Error('Temporary encoded PNG sequence budget exceeded; use verified ZIP parts for a long physical-time range')
   }
   entries.push({name:record.image.file,data});
   manifest.frames.push(record);
   if(batched)projectedBytes+=estimate;
   vaSetStatus(vaUi('Encoding original PNG frames','Codificando imágenes PNG originales')+' · '+
    (frame+1)+'/'+selection.total+' · t = '+times[i]+' s');
  }
  guard();vaState.phase='verifying-frames';
  await flush();guard();
  if(batched){
   const completion=sqAuditSequenceParts(parts);
   result={...completion,parts,timeBasis:sqCombineTimeBases(parts.map(x=>x.timeBasis)),integrity:'per-part ZIP CRC + SHA-256 + decoded PNG; chained ZIP SHA-256'};
  }
  vaSetStatus(vaUi('Verified original physical-time PNG frames','Imágenes PNG de tiempos físicos originales verificadas')+
   ' · '+(batched?result.verifiedFrames:result.audit.frameCount)+
   (batched?' · '+result.verifiedParts+' '+vaUi('verified ZIP parts','partes ZIP verificadas'):'')+
   ' · '+width+'×'+height+mePrintDensityLabel(width,height,printDpi)+' · SHA-256 / CRC / decode'+
   (sqTimeBasisNote(batched?result.timeBasis:result.audit.timeBasis)?' · '+sqTimeBasisNote(batched?result.timeBasis:result.audit.timeBasis):''));
 }catch(error){
  console.error(error);
  result=null;
  const partial=deliveredParts>0?
   vaUi(' Earlier verified ZIP parts were handed to Downloads, but the complete sequence is INCOMPLETE. Missing the final part; keep these only as partial scientific coverage.',
     ' Ya se enviaron partes ZIP verificadas a Descargas, pero la secuencia completa está INCOMPLETA. Falta la parte final; conserva estas partes solo como cobertura científica parcial.'):'';
  vaSetStatus(String(error?.message||error)+partial,true)
 }
 finally{
  if(canvas){canvas.width=canvas.height=1}
  vaApplyRanges(null);
  try{if(plan&&vaSameSourcePlan(plan,vaCurrentSourcePlan())){
   const i=vaRestoreTimeIndex(vaTimes(),originalTime);
   if(i>=0)await fvLoadFrame(i)
  }}catch{}
  vaState.exporting=false;vaState.cancelRequested=false;vaState.phase='idle';vaState.timeCatalog=null;
  if(button)button.disabled=false;if(videoButton)videoButton.disabled=false;
  if(cancelButton)cancelButton.disabled=true;
  if(verifyButton)verifyButton.disabled=false;
  sqRefreshOriginalExportReadiness()
 }
 return result
}
function sqInstall(){
 if(document.getElementById('fvVideoFrames'))return;
 const video=document.getElementById('fvVideoExport');
 if(!video){requestAnimationFrame(sqInstall);return}
 const button=document.createElement('button');
 button.id='fvVideoFrames';button.type='button';button.className='btn primary vaPngOnly';
 button.textContent=vaUi('Export verified PNG frames ZIP','Exportar secuencia PNG verificada (ZIP)');
 button.setAttribute('data-fl-en','Export verified PNG frames ZIP');
 button.setAttribute('data-fl-es','Exportar secuencia PNG verificada (ZIP)');
 button.addEventListener('click',()=>void sqExportFrames());
 video.insertAdjacentElement('afterend',button);
 const print=document.createElement('label');print.className='smallnote vaPngOnly';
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
 const modeLabel=document.createElement('label');modeLabel.className='smallnote vaPngOnly';
 const modeTitle=document.createElement('span');
 modeTitle.setAttribute('data-fl-en','PNG sequence delivery');
 modeTitle.setAttribute('data-fl-es','Entrega de secuencia PNG');
 modeTitle.textContent=vaUi('PNG sequence delivery','Entrega de secuencia PNG');
 modeLabel.appendChild(modeTitle);
 const mode=document.createElement('select');mode.id='fvSequenceMode';
 for(const [value,en,es] of [
  ['single','Atomic single ZIP (up to 128 MiB)','ZIP único atómico (hasta 128 MiB)'],
  ['batches','Verified ZIP parts (large time ranges)','Partes ZIP verificadas (intervalos extensos)']
 ]){
  const option=document.createElement('option');option.value=value;
  option.setAttribute('data-fl-en',en);option.setAttribute('data-fl-es',es);
  option.textContent=vaUi(en,es);mode.appendChild(option)
 }
 modeLabel.appendChild(mode);print.insertAdjacentElement('afterend',modeLabel);
 const verify=document.createElement('button');verify.id='fvSequenceVerify';
 verify.type='button';verify.className='btn soft vaPngOnly';
 verify.setAttribute('data-fl-en','Verify downloaded scientific PNG ZIP / parts');
 verify.setAttribute('data-fl-es','Verificar ZIP científico PNG / partes descargadas');
 verify.textContent=vaUi('Verify downloaded scientific PNG ZIP / parts','Verificar ZIP científico PNG / partes descargadas');
 const picker=document.createElement('input');picker.type='file';picker.hidden=true;
 picker.multiple=true;picker.accept='.zip,application/zip';picker.id='fvSequenceVerifyInput';
 modeLabel.insertAdjacentElement('afterend',verify);
 verify.insertAdjacentElement('afterend',picker);
 verify.addEventListener('click',()=>{
  if(vaState.exporting||sqAuditInProgress||window.FoamLensMultiPanelExport?.isBusy?.())return;
  picker.click()
 });
 picker.addEventListener('change',async()=>{
  const selected=Array.from(picker.files||[]);picker.value='';
  if(!selected.length||vaState.exporting||sqAuditInProgress||window.FoamLensMultiPanelExport?.isBusy?.())return;
  sqAuditInProgress=true;verify.disabled=true;button.disabled=true;
  sqRefreshOriginalExportReadiness();
  try{
   const report=await sqVerifySelectedParts(selected,(current,total)=>
    vaSetStatus(vaUi('Checking original PNG ZIP','Verificando ZIP PNG original')+
     ' · '+current+'/'+total));
   vaSetStatus(vaUi('Complete verified scientific PNG sequence','Secuencia científica PNG completa y verificada')+
    ' · '+report.verifiedFrames+' '+vaUi('original frames','fotogramas originales')+
    ' · '+(report.mode==='single'?
      vaUi('single verified ZIP','ZIP único verificado'):
      report.verifiedParts+' '+vaUi('verified ZIP parts','partes ZIP verificadas'))+
    ' · SHA-256 / CRC / PNG'+
    (sqTimeBasisNote(report.timeBasis)?' · '+sqTimeBasisNote(report.timeBasis):''))
  }catch(e){console.error(e);vaSetStatus(String(e?.message||e),true)}
  finally{sqAuditInProgress=false;verify.disabled=false;button.disabled=false;
   sqRefreshOriginalExportReadiness()}
 });
 const hint=document.createElement('div');hint.className='smallnote vaPngOnly';
 const hintEn='One real PNG per selected physical time. Downloaded single ZIPs can be re-verified individually; long sequences require selecting ALL matching SHA-256-linked ZIP parts. A cancelled run may leave complete individual parts but an INCOMPLETE overall sequence.';
 const hintEs='Un PNG real por tiempo físico. Puedes volver a verificar cada ZIP único descargado; para secuencias extensas selecciona TODAS las partes ZIP encadenadas por SHA-256. Al cancelar pueden quedar partes íntegras, pero la secuencia total estará INCOMPLETA.';
 hint.setAttribute('data-fl-en',hintEn);hint.setAttribute('data-fl-es',hintEs);
 hint.textContent=vaUi(hintEn,hintEs);
 button.parentElement?.insertAdjacentElement('afterend',hint);
 try{flApplyBilingualText(button);flApplyBilingualText(print);
  flApplyBilingualText(modeLabel);flApplyBilingualText(verify);flApplyBilingualText(hint)}catch{}
 // Original video owner also persists these dynamically created PNG controls.
 // Use the same native two-generation store; do not save a case-specific time
 // range or silently restore it for a different OpenFOAM source.
 if(typeof window!=='undefined'){
  window.FoamLensAnimationExport?.restorePreferences?.();
  window.FoamLensAnimationExport?.bindPreferences?.();
 }
 // Export may also run headlessly in original-source validation without a DOM window.
 if(typeof window!=='undefined')window.FoamLensGranadaExport?.refresh?.();
}
sqInstall();
window.FoamLensScientificFrames={exportFrames:sqExportFrames,audit:sqAuditArchive,
 validateManifest:sqValidateManifest,auditParts:sqAuditSequenceParts,
 verifySelectedParts:sqVerifySelectedParts,hash:sqHash,
 isBusy:()=>!!(sqAuditInProgress||vaState.exporting)};
window.FoamLensGranadaExport?.refresh?.();
