/* FoamLens Desktop v1.3.0 — reproducible selected-series export. */

/* FOAMLENS_REPRODUCIBLE_EXPORT_CORE_START */
function rxScientificNumber(value){
  // Number(null), Number('') and Number(false) are 0; they are NOT measured zeroes.
  if(typeof value==='number')return Number.isFinite(value)?value:null;
  if(typeof value!=='string')return null;
  const text=value.trim();
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text))return null;
  const n=Number(text);
  return Number.isFinite(n)?n:null
}
function rxNumericSequence(value){
  return Array.isArray(value)||(ArrayBuffer.isView(value)&&typeof value.length==='number')?value:[]
}
function rxLogEvolution(s){return s?.derivedKind==='log_evolution'}
function rxFinitePoint(s,t,y,i){
  const x=rxScientificNumber(t[i]),v=rxScientificNumber(y[i]);
  if(x===null||v===null||(rxLogEvolution(s)&&(!Number.isSafeInteger(x)||x<0)))return null;
  return {index:i,x,value:v}
}
function rxFinitePoints(s){
  const t=rxNumericSequence(s?.t),y=rxNumericSequence(s?.y),out=[];
  for(let i=0;i<Math.min(t.length,y.length);i++){
    const p=rxFinitePoint(s,t,y,i);if(p)out.push(p)
  }
  return out
}
function rxCoverage(s,exportedCount){
  const t=rxNumericSequence(s?.t),y=rxNumericSequence(s?.y),sourceXCount=t.length,sourceYCount=y.length,pairedCount=Math.min(sourceXCount,sourceYCount);
  if(exportedCount===undefined){exportedCount=0;for(let i=0;i<pairedCount;i++)if(rxFinitePoint(s,t,y,i))exportedCount++}
  return {sourceXCount,sourceYCount,pairedCount,exportedCount,invalidPairedCount:pairedCount-exportedCount,unpairedXCount:sourceXCount-pairedCount,unpairedYCount:sourceYCount-pairedCount,complete:sourceXCount===sourceYCount&&exportedCount===pairedCount}
}
// Preserve exact original sample indices for each dropped or unpaired row.
 // Adjacent omissions share one interval; valid data are never interpolated.
 // This is metadata, not a fabricated replacement measurement.
function rxOmittedSourceRanges(s){
  const t=rxNumericSequence(s?.t),y=rxNumericSequence(s?.y),count=Math.max(t.length,y.length),ranges=[];
  for(let i=0;i<count;i++){
    const reason=i>=t.length?'unpaired-y':i>=y.length?'unpaired-x':rxFinitePoint(s,t,y,i)?null:'invalid-pair';
    if(reason===null)continue;
    const prior=ranges[ranges.length-1];
    if(prior&&prior.reason===reason&&prior.end===i-1)prior.end=i;
    else ranges.push({start:i,end:i,reason})
  }
  return ranges
}
function rxStats(points){
  const p=(points||[]).filter(q=>Number.isFinite(q?.value));if(!p.length)return{count:0,min:NaN,max:NaN,mean:NaN,rms:NaN,minX:NaN,maxX:NaN};
  let imin=0,imax=0,mean=0,scale=0,scaledSquares=0;
  for(let i=0;i<p.length;i++){
    const v=p[i].value,abs=Math.abs(v);
    if(v<p[imin].value)imin=i;if(v>p[imax].value)imax=i;
    // Scaled mean avoids intermediate overflow when signs oppose near 1e308.
    mean+=v/(i+1)-mean/(i+1);
    // BLAS-style scaled sum of squares avoids v*v overflow or underflow.
    if(abs>scale){const ratio=scale/abs;scaledSquares=1+scaledSquares*ratio*ratio;scale=abs}
    else if(abs>0){const ratio=abs/scale;scaledSquares+=ratio*ratio}
  }
  return{count:p.length,min:p[imin].value,max:p[imax].value,mean,rms:scale*Math.sqrt(scaledSquares/p.length),minX:p[imin].x,maxX:p[imax].x}
}
function rxSafeObject(value){
  if(value==null)return null;
  try{return JSON.parse(JSON.stringify(value,(k,v)=>typeof v==='number'&&!Number.isFinite(v)?null:v))}catch{return String(value)}
}
function rxProvenance(s){
  const derived=!!s?.derived||!!s?.derivedKind||s?.sourceKind==='derived';
  const reportedSourceKind=s?.sourceKind||'';
  return{
    sourcePath:s?.sourcePath||'',
    fileName:s?.fileName||'',
    sourceKind:derived?'derived':(reportedSourceKind||'native'),
    ...(derived&&reportedSourceKind&&reportedSourceKind!=='derived'?{reportedSourceKind}:{}),
    derived,
    derivedKind:s?.derivedKind||'',
    temporalAlignment:rxSafeObject(s?.temporalAlignment),
    physicalAnalysis:rxSafeObject(s?.physicalAnalysis),
    vectorDerivation:rxSafeObject(s?.vectorDerivation),
    playbackMeta:rxSafeObject(s?.playbackMeta),
    differenceKey:s?.differenceKey||'',
    numericalRunSummary:rxSafeObject(s?.numericalRunSummary),
    postProcessing:rxSafeObject(s?.postProcessing),
    ...(rxLogEvolution(s)?{logEvolution:{physicalTime:rxScientificNumber(s.logPhysicalTime),method:'exact-or-linear-within-source-support',pointwiseInterpolationStatus:'not-recorded'}}:{})
  }
}
/* FOAMLENS_REPRODUCIBLE_EXPORT_CORE_END */

function rxSelectedSeries(){
  if(typeof activeId==='undefined'||activeId==null)return null;
  // Use the same context as the rendered list, including transient playback
  // curves. Never fall back to hidden raw data when the active view excludes it.
  const candidates=typeof currentViewSeries==='function'?currentViewSeries():(typeof series!=='undefined'?series:[]);
  return Array.isArray(candidates)?candidates.find(s=>String(s.id)===String(activeId))||null:null
}
function rxCase(s){return typeof caseById==='function'?caseById(s?.caseId):null}
function rxRegion(s){try{return seriesRegion(s)||''}catch{return String(s?.region||s?.regionName||s?.field?.region||'')}}
function rxDatasetType(s){try{return datasetTypeOf(s)}catch{return s?.profileTime!=null?'profile':s?.logFamily?'log':'timeseries'}}
function rxUnit(s){return String(s?.field?.unit||s?.unit||'')}
function rxDimensions(s){return String(s?.field?.dimensions||s?.dimensions||'')}
function rxField(s){return String(s?.field?.canonical||s?.field?.raw||s?.field?.name||s?.name||'')}
// Build the exported rows, coverage, exact omitted source-index intervals and
// finite statistics in ONE traversal. An N-sample source previously created
// separate N-sized point and row arrays plus multiple rescans.
function rxSourceRows(s,dtype,profileTime,logPhysicalTime){
  const t=rxNumericSequence(s?.t),y=rxNumericSequence(s?.y);
  const sourceXCount=t.length,sourceYCount=y.length,pairedCount=Math.min(sourceXCount,sourceYCount);
  const rows=[],omittedSourceRanges=[],logEvolution=dtype==='log'&&rxLogEvolution(s);
  let min=NaN,max=NaN,minX=NaN,maxX=NaN,mean=0,scale=0,scaledSquares=0;
  for(let i=0;i<Math.max(sourceXCount,sourceYCount);i++){
    let reason=i>=sourceXCount?'unpaired-y':i>=sourceYCount?'unpaired-x':null;
    const point=reason?null:rxFinitePoint(s,t,y,i);
    if(!reason&&!point)reason='invalid-pair';
    if(reason){
      const prior=omittedSourceRanges[omittedSourceRanges.length-1];
      if(prior&&prior.reason===reason&&prior.end===i-1)prior.end=i;
      else omittedSourceRanges.push({start:i,end:i,reason});
      continue
    }
    const n=rows.length+1,v=point.value,abs=Math.abs(v);
    if(n===1||v<min){min=v;minX=point.x}
    if(n===1||v>max){max=v;maxX=point.x}
    mean+=v/n-mean/n;
    if(abs>scale){const ratio=scale/abs;scaledSquares=1+scaledSquares*ratio*ratio;scale=abs}
    else if(abs>0){const ratio=abs/scale;scaledSquares+=ratio*ratio}
    if(dtype==='profile')rows.push({sampleIndex:i,coordinate:point.x,value:v,physicalTime:profileTime});
    else if(logEvolution)rows.push({sampleIndex:i,subIteration:point.x,physicalTime:logPhysicalTime,value:v});
    else if(dtype==='log')rows.push({sampleIndex:i,timestepIndex:i,physicalTime:point.x,value:v});
    else rows.push({sampleIndex:i,physicalTime:point.x,value:v})
  }
  const exportedCount=rows.length;
  return{
    rows,
    coverage:{sourceXCount,sourceYCount,pairedCount,exportedCount,
      invalidPairedCount:pairedCount-exportedCount,
      unpairedXCount:sourceXCount-pairedCount,unpairedYCount:sourceYCount-pairedCount,
      complete:sourceXCount===sourceYCount&&exportedCount===pairedCount},
    omittedSourceRanges,
    statistics:exportedCount?{count:exportedCount,min,max,mean,
      rms:scale*Math.sqrt(scaledSquares/exportedCount),minX,maxX}
      :{count:0,min:NaN,max:NaN,mean:NaN,rms:NaN,minX:NaN,maxX:NaN}
  }
}
function rxPayload(s){
  if(!s)return null;
  const dtype=rxDatasetType(s),c=rxCase(s),unit=rxUnit(s),dimensions=rxDimensions(s),
    profileTime=rxScientificNumber(s?.profileTime),logSubIteration=rxScientificNumber(s?.logSubIter),
    logEvolution=dtype==='log'&&rxLogEvolution(s),logPhysicalTime=rxScientificNumber(s.logPhysicalTime);
  const {rows,coverage,omittedSourceRanges,statistics}=rxSourceRows(s,dtype,profileTime,logPhysicalTime);
  const axis=dtype==='profile'?'spatial-coordinate':logEvolution?'solver-sub-iteration':dtype==='log'?'physical-time / timestep-index':'physical-time';
  return{
    format:'FoamLens Series Export',
    schemaVersion:logEvolution?2:1,
    generatedBy:flBuildIdentity(),
    dataset:{
      id:s.id??null,
      datasetType:dtype,
      caseId:s.caseId??null,
      caseName:s.caseName||c?.name||'',
      caseRoot:c?.rootPath||'',
      caseTags:[...(c?.tags||[])],
      region:rxRegion(s),
      field:rxField(s),
      fieldDisplay:s?.field?.displayName||s?.field?.display||s?.label||s?.name||'',
      component:s?.component||s?.field?.component||'',
      quantity:s?.field?.quantity||'',
      association:s?.association||s?.field?.association||'',
      probe:s?.probe??null,
      probeLocation:rxSafeObject(s?.location),
      dimensions,
      unit,
      xSemantic:axis,
      profile:{time:profileTime,line:s?.profileLine||'',lineKey:s?.profileLineKey||'',axis:s?.profileAxis||'',coordinateUnit:s?.profileCoordUnit||''},
      log:{family:s?.logFamily||'',root:s?.logRoot||'',metric:s?.logMetric||'',subIteration:logEvolution?null:logSubIteration,...(logEvolution?{physicalTime:logPhysicalTime,axis:'sub-iteration'}:dtype==='log'?{timestepIndexSemantic:'source-series-ordinal-not-global-solver-step'}:{})},
      provenance:rxProvenance(s)
    },
    coverage,
    omittedSourceRanges,
    statistics,
    points:rows
  }
}
function rxCsv(payload){
  if(!payload)return'';
  const d=payload.dataset,escCsv=v=>'"'+String(v??'').replaceAll('"','""')+'"';
  // Keep untrusted case names/paths in a SINGLE comment line, never a new CSV row.
  const safeMetadataLine=line=>String(line).replace(/[\u0000-\u001f\u007f\u2028\u2029]/g,ch=>{
    if(ch==='\n')return '\\n';
    if(ch==='\r')return '\\r';
    if(ch==='\t')return '\\t';
    return '\\u'+ch.charCodeAt(0).toString(16).padStart(4,'0')
  });
  // Scientific data cells are measured numbers, never spreadsheet expressions.
  const numericCell=(v,nullable=false)=>{
    if(v==null&&nullable)return escCsv('');
    if(typeof v!=='number'||!Number.isFinite(v))throw new TypeError('FoamLens CSV requires finite scientific numeric values');
    return escCsv(v)
  };
  const meta=[
    '# FoamLens reproducible series export',
    '# generatedBy='+payload.generatedBy,
    '# datasetType='+d.datasetType,
    '# case='+d.caseName,
    '# caseRoot='+d.caseRoot,
    '# caseTags='+(d.caseTags||[]).join(','),
    '# region='+d.region,
    '# field='+d.field,
    '# component='+String(d.component||''),
    '# association='+String(d.association||''),
    '# probe='+JSON.stringify(d.probe??null),
    '# probeLocation='+JSON.stringify(d.probeLocation??null),
    '# profile='+JSON.stringify(d.profile??{}),
    '# dimensions='+d.dimensions,
    '# unit='+d.unit,
    '# sourcePath='+(d.provenance?.sourcePath||''),
    '# derivedKind='+(d.provenance?.derivedKind||''),
    '# provenance='+JSON.stringify(d.provenance||{}),
    ...(payload.coverage?['# coverage='+JSON.stringify(payload.coverage)]:[]),
    ...(payload.coverage?.complete===false?['# omittedSourceRanges='+JSON.stringify(payload.omittedSourceRanges||[])]:[]),
    '# statistics='+JSON.stringify(payload.statistics||{})
  ];
  let header;
  if(d.datasetType==='profile')header=['sample_index','coordinate','value','physical_time_s'];
  else if(d.datasetType==='log'&&d.log?.axis==='sub-iteration')header=['sample_index','sub_iteration','physical_time_s','value'];
  else if(d.datasetType==='log')header=['sample_index','timestep_index','physical_time_s','value'];
  else header=['sample_index','physical_time_s','value'];
  const rows=[header];
  let priorIndex=-1;
  for(const p of payload.points){
    // CSV sample indices identify ORIGINAL OpenFOAM/foamLog records. An
    // invented, duplicated or reordered index makes a figure unauditable.
    if(!Number.isSafeInteger(p?.sampleIndex)||p.sampleIndex<0||p.sampleIndex<=priorIndex)
      throw new TypeError('FoamLens CSV requires distinct ascending original sample indices');
    priorIndex=p.sampleIndex;
    if(d.datasetType==='profile')rows.push([p.sampleIndex,p.coordinate,p.value,p.physicalTime]);
    else if(d.datasetType==='log'&&d.log?.axis==='sub-iteration')rows.push([p.sampleIndex,p.subIteration,p.physicalTime,p.value]);
    else if(d.datasetType==='log')rows.push([p.sampleIndex,p.timestepIndex,p.physicalTime,p.value]);
    else rows.push([p.sampleIndex,p.physicalTime,p.value])
  }
  if(d.log?.axis==='sub-iteration')meta.push('# xSemantic='+d.xSemantic,'# log='+JSON.stringify(d.log));
  if(d.datasetType==='log'&&d.log?.timestepIndexSemantic)meta.push('# timestepIndexSemantic='+d.log.timestepIndexSemantic);
  return meta.map(safeMetadataLine).join('\n')+'\n'+rows.map((r,i)=>r.map((v,k)=>i===0?escCsv(v):numericCell(v,(d.datasetType==='profile'&&k===3)||(d.log?.axis==='sub-iteration'&&k===2))).join(',')).join('\n')
}
// A visible-series bundle is a collection of independent ORIGINAL observations,
// not an implicitly synchronized time series. The source ordinal is its identity.
function rxVisibleSources(){
  try{
    const list=typeof visibleCurrentSeries==='function'?visibleCurrentSeries():[];
    return Array.isArray(list)?list:[]
  }catch{return[]}
}
function rxVisiblePayload(sourceSeries){
  if(!Array.isArray(sourceSeries)||!sourceSeries.length)return null;
  const datasets=sourceSeries.map(rxPayload);
  if(!datasets.some(p=>p&&p.points.length))return null;
  // Keep zero-coverage visible sources in the manifest, not silently omitted.
  return{
    format:'FoamLens Visible Series Export',
    schemaVersion:1,
    generatedBy:flBuildIdentity(),
    alignment:{mode:'none',method:'original-source-samples',ordering:'visible-series-then-original-sample-index',interpolated:false},
    sourceSemantics:'as-presented-source-series; per-series provenance may include derived or interpolated values; no new alignment during export',
    datasets
  }
}
function rxVisibleCsv(payload){
  if(!payload||payload.format!=='FoamLens Visible Series Export'||!Array.isArray(payload.datasets))
    throw new TypeError('FoamLens visible CSV requires a valid source manifest');
  const quote=value=>'"'+String(value).replaceAll('"','""')+'"';
  const safeLine=value=>String(value).replace(/[\u0000-\u001f\u007f\u2028\u2029]/g,ch=>{
    if(ch==='\n')return '\\n';if(ch==='\r')return '\\r';if(ch==='\t')return '\\t';
    return '\\u'+ch.charCodeAt(0).toString(16).padStart(4,'0')
  });
  const numeric=(value,nullable=false)=>{
    if(value==null&&nullable)return quote('');
    if(typeof value!=='number'||!Number.isFinite(value))throw new TypeError('FoamLens visible CSV requires finite scientific numeric values');
    return quote(value)
  };
  if(payload.alignment?.mode!=='none'||payload.alignment?.interpolated!==false)
    throw new TypeError('FoamLens visible CSV does not fabricate aligned values');
  const meta=['# FoamLens visible series export',
    '# generatedBy='+payload.generatedBy,
    '# schemaVersion='+payload.schemaVersion,
    '# alignment=none; independent as-presented samples; no additional interpolation during export',
    '# sourceCount='+payload.datasets.length,
    '# sourceSemantics='+(payload.sourceSemantics||'per-series provenance; no new alignment during export')];
  const rows=[['source_index','sample_index','x','physical_time_s','value'].map(quote).join(',')];
  payload.datasets.forEach((p,i)=>{
    if(!p||!p.dataset||!Array.isArray(p.points))throw new TypeError('FoamLens visible CSV requires every original source');
    const d=p.dataset,logEvolution=d.datasetType==='log'&&d.log?.axis==='sub-iteration';
    const manifest={sourceIndex:i,dataset:d,coverage:p.coverage,omittedSourceRanges:p.omittedSourceRanges,statistics:p.statistics};
    meta.push('# source['+i+']='+JSON.stringify(manifest));
    let previous=-1;
    for(const sample of p.points){
      if(!Number.isSafeInteger(sample?.sampleIndex)||sample.sampleIndex<0||sample.sampleIndex<=previous)
        throw new TypeError('FoamLens visible CSV requires distinct ascending original sample indices');
      previous=sample.sampleIndex;
      const x=d.datasetType==='profile'?sample.coordinate:logEvolution?sample.subIteration:sample.physicalTime;
      const allowMissingTime=d.datasetType==='profile'||logEvolution;
      rows.push([numeric(i),numeric(sample.sampleIndex),numeric(x),
        numeric(sample.physicalTime,allowMissingTime),numeric(sample.value)].join(','))
    }
  });
  return meta.map(safeLine).join('\n')+'\n'+rows.join('\n')
}
function rxDownloadVisible(format){
  const p=rxVisiblePayload(rxVisibleSources());
  if(!p){
    flSetIssue('rxExportNote','export-source-missing',{view:'Visible Series Export',expected:'Visible real series with finite source samples'});
    return
  }
  try{
    const stamp='FoamLens_visible_original_series';
    const content=format==='csv'?rxVisibleCsv(p):JSON.stringify(p,null,2);
    // Reuse the source-native download contract, never a fake screenshot.
    downloadText(stamp+(format==='csv'?'.csv':'.json'),content,format==='csv'?'text/csv':'application/json');
    flClearIssue('rxExportNote')
  }catch(error){
    flSetIssue('rxExportNote','export-source-missing',{view:'Visible Series Export',expected:'A valid complete non-aligned scientific source export'});
    throw error
  }
}

function rxFileStem(s){
  const raw=[s?.caseName||rxCase(s)?.name||'case',rxField(s),s?.derivedKind||rxDatasetType(s)].filter(Boolean).join('_');
  return raw.replace(/[^A-Za-z0-9_.-]+/g,'_').replace(/^_+|_+$/g,'').slice(0,120)||'FoamLens_series'
}
function rxDownload(format){
  const s=rxSelectedSeries(),p=rxPayload(s);if(!p||!p.points.length){flSetIssue('rxExportNote','export-source-missing',{view:'Series Export',expected:'Select a series with finite data points'});return}flClearIssue('rxExportNote');
  const stem=rxFileStem(s);
  if(format==='csv')downloadText(stem+'.csv',rxCsv(p),'text/csv');
  else downloadText(stem+'.json',JSON.stringify(p,null,2),'application/json')
}
function rxRefresh(){
  const s=rxSelectedSeries(),wrap=document.getElementById('rxExportWrap');if(!wrap)return;wrap.style.display='';
  const coverage=s?rxCoverage(s):null,ready=!!(coverage?.exportedCount),note=document.getElementById('rxExportNote');
  const j=document.getElementById('rxExportJson'),c=document.getElementById('rxExportCsv');if(j)j.disabled=!ready;if(c)c.disabled=!ready;
  if(!ready){flSetIssue(note,'export-source-missing',{view:'Series Export',expected:'Select a series with finite data points'});}
  else{flClearIssue(note);if(note){const es=typeof diagEs==='function'&&diagEs(),sourceX=coverage.sourceXCount,sourceY=coverage.sourceYCount,omitted=Math.max(sourceX,sourceY)-coverage.exportedCount;note.textContent=(es?'Incluye datos, unidades, estadísticas, caso/región y procedencia de la transformación.':'Includes data, units, statistics, case/region, and transformation provenance.')+' '+(es?'Muestras válidas: ':'Valid samples: ')+coverage.exportedCount+'/'+Math.max(sourceX,sourceY)+(omitted?' · '+(es?'Omitidas (inválidas o sin pareja): ':'Omitted (invalid or unpaired): ')+omitted:'')}}
  if(j)j.textContent=(typeof diagEs==='function'&&diagEs())?'Exportar serie + metadatos (JSON)':'Export series + metadata (JSON)';
  if(c)c.textContent=(typeof diagEs==='function'&&diagEs())?'Exportar serie + metadatos (CSV)':'Export series + metadata (CSV)'
  const visible=rxVisibleSources(),vj=document.getElementById('rxExportVisibleJson'),vc=document.getElementById('rxExportVisibleCsv');
  // A source without valid samples still appears in the manifest with coverage.
  if(vj)vj.disabled=!visible.length;if(vc)vc.disabled=!visible.length;
  if(vj)vj.textContent=(typeof diagEs==='function'&&diagEs())?'Exportar curvas visibles (JSON)':'Export visible curves (JSON)';
  if(vc)vc.textContent=(typeof diagEs==='function'&&diagEs())?'Exportar curvas visibles (CSV)':'Export visible curves (CSV)';
  const summary=document.getElementById('rxVisibleExportInfo');
  if(summary)summary.textContent=(typeof diagEs==='function'&&diagEs())
    ?'Curvas visibles: '+visible.length+' · muestras de cada curva con su procedencia; sin interpolación adicional al exportar.'
    :'Visible curves: '+visible.length+' · per-curve samples with provenance; no additional interpolation during export.'
}
function rxBuildUi(){
  if(document.getElementById('rxExportWrap'))return;
  const anchor=document.getElementById('applyStyle');if(!anchor)return;
  const wrap=document.createElement('div');wrap.id='rxExportWrap';wrap.style.cssText='margin-top:8px';
  wrap.innerHTML='<div class="row2"><button class="btn" id="rxExportJson" type="button">Export series + metadata (JSON)</button><button class="btn" id="rxExportCsv" type="button">Export series + metadata (CSV)</button></div><div class="row2" style="margin-top:6px"><button class="btn" id="rxExportVisibleJson" type="button">Export visible curves (JSON)</button><button class="btn" id="rxExportVisibleCsv" type="button">Export visible curves (CSV)</button></div><div class="smallnote" id="rxVisibleExportInfo" style="margin-top:5px"></div><div class="smallnote" id="rxExportNote" style="margin-top:5px"></div>';
  anchor.insertAdjacentElement('afterend',wrap);
  document.getElementById('rxExportJson').onclick=()=>rxDownload('json');
  document.getElementById('rxExportCsv').onclick=()=>rxDownload('csv');
  document.getElementById('rxExportVisibleJson').onclick=()=>rxDownloadVisible('json');
  document.getElementById('rxExportVisibleCsv').onclick=()=>rxDownloadVisible('csv');
  rxRefresh()
}
function rxInit(){
  rxBuildUi();
  try{const previous=updateMeta;updateMeta=function(...args){const x=previous.apply(this,args);setTimeout(rxRefresh,0);return x}}catch{}
  try{const previousList=renderList;renderList=function(...args){const x=previousList.apply(this,args);rxRefresh();return x}}catch{}
  try{const previousLanguage=applyLanguage;applyLanguage=function(...args){const x=previousLanguage.apply(this,args);setTimeout(rxRefresh,0);return x}}catch{}
  window.FoamLensReproducibleExport={rxFinitePoints,rxStats,rxProvenance,rxPayload,rxCsv,rxVisiblePayload,rxVisibleCsv,rxVisibleSources}
}
rxInit();
