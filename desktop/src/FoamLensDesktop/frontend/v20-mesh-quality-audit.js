/* FoamLENS — source-backed OpenFOAM checkMesh report audit. Scientific only.
   Never modifies an OpenFOAM case, runs a solver, or invents missing values. */
/* FOAMLENS_CHECKMESH_CORE_START */
const MA_KEYS={
  points:{label:'Points',unit:'count'},
  faces:{label:'Faces',unit:'count'},
  internalFaces:{label:'Internal faces',unit:'count'},
  cells:{label:'Cells',unit:'count'},
  boundaryPatches:{label:'Boundary patches',unit:'count'},
  cellZones:{label:'Cell zones',unit:'count'},
  faceZones:{label:'Face zones',unit:'count'},
  regions:{label:'Topology regions',unit:'count'},
  maxNonOrthogonality:{label:'Maximum non-orthogonality',unit:'deg'},
  meanNonOrthogonality:{label:'Mean non-orthogonality',unit:'deg'},
  maxSkewness:{label:'Maximum skewness',unit:'dimensionless'},
  maxAspectRatio:{label:'Maximum aspect ratio',unit:'dimensionless'},
  maxOpenness:{label:'Maximum cell openness',unit:'dimensionless'},
  minFaceArea:{label:'Minimum face area',unit:'m²'},
  maxFaceArea:{label:'Maximum face area',unit:'m²'},
  minVolume:{label:'Minimum cell volume',unit:'m³'},
  maxVolume:{label:'Maximum cell volume',unit:'m³'},
  totalVolume:{label:'Total mesh volume',unit:'m³'},
  minPyramidVolume:{label:'Minimum face pyramid volume',unit:'m³'},
  minDeterminant:{label:'Minimum cell determinant',unit:'dimensionless'},
  minFaceWeight:{label:'Minimum face interpolation weight',unit:'dimensionless'},
  minFaceVolumeRatio:{label:'Minimum face volume ratio',unit:'dimensionless'},
  concaveCells:{label:'Concave cells',unit:'count'},
  underdeterminedCells:{label:'Cells with small determinant',unit:'count'},
  lowWeightFaces:{label:'Faces with small interpolation weight',unit:'count'}
};
const MA_NUM='(\\S+)';
const MA_DECIMAL=/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
const MA_COUNT_KEYS=new Set(['points','faces','internalFaces','cells','boundaryPatches','cellZones','faceZones','regions','concaveCells','underdeterminedCells','lowWeightFaces']);
// Preserve separate explicitly labeled region/time observations. Consecutive
// different headers belong to one section until actual mesh evidence. A new
// checkMesh invocation resets inherited labels, even in concatenated reports.
function maSectionSpans(lines){
  const spans=[];
  let active=null,region=null,timeLabel=null,preEvidence=false,invocationSeen=false,invocationStart=0;
  const evidence=/^\s*(?:Mesh\s+stats\b|Checking\s+(?:topology|geometry)\b|(?:points|faces|internal\s+faces|cells|boundary\s+patches|cell\s+zones|face\s+zones|regions)\s*:|(?:Min(?:imum)?|Max(?:imum)?|Total)\s+|Overall\s+domain\s+bounding\s+box\b|Cell\s+determinant\b|Face\s+(?:interpolation\s+weight|volume\s+ratio)\b|Mesh\s+non-orthogonality\b|Mesh\s+OK\.|Failed\s+\d+\s+mesh\s+checks?|\d+\s+mesh\s+checks?\s+failed|\*{2,}|(?:Errors?|Warnings?)\s*:|FOAM\s+FATAL\s+(?:IO\s+)?ERROR|End\s*$)/i;
  const finish=end=>{if(active)spans.push({start:active.start,end,region:active.region,timeLabel:active.timeLabel})};
  const preamble=end=>spans.push({start:invocationStart,end,region:null,timeLabel:null});
  for(let i=0;i<lines.length;i++){
    const line=lines[i];
    if(/^\s*Exec\s*:\s*(?:\S*\/)?checkMesh(?:\s|$)/i.test(line)){
      if(invocationSeen||active||preEvidence){if(active)finish(i);else preamble(i)}
      active=null;region=null;timeLabel=null;preEvidence=false;invocationStart=i;invocationSeen=true;
      continue;
    }
    const rh=/^\s*Region\s*:\s*(\S+)/i.exec(line),th=/^\s*Time\s*=\s*(\S+)\s*$/i.exec(line);
    if(!rh&&!th){if(evidence.test(line)){if(active)active.payload=true;else preEvidence=true}continue}
    const kind=rh?'region':'time';
    if(!active){
      if(preEvidence)preamble(i);
      active={start:i,region,timeLabel,seen:new Set(),payload:false};
    }else if(active.payload||active.seen.has(kind)){
      finish(i);active={start:i,region,timeLabel,seen:new Set(),payload:false};
    }
    if(rh){region=rh[1];active.region=region}else{timeLabel=th[1];active.timeLabel=timeLabel}
    active.seen.add(kind);
  }
  if(active)finish(lines.length);
  else if(spans.length&&(invocationSeen||preEvidence))preamble(lines.length);
  return spans;
}
function maPureCheckMesh(text,sourceName='',lineOffset=0,regionContext=false,partition=true){
  const raw=String(text||'');
  if(raw.length>16*1024*1024)throw Error('checkMesh report is too large (16 MiB maximum).');
  const lines=raw.replace(/\r\n?/g,'\n').split('\n');
  const cleanSource=String(sourceName||'').slice(0,240).replace(/[\u0000-\u001f]/g,' ');
  const records={},warnings=[],failures=[],invalidMetrics=[];
  let invalidMetricCount=0;
  for(const key of Object.keys(MA_KEYS))records[key]={value:null,status:'not-reported',unit:MA_KEYS[key].unit,label:MA_KEYS[key].label,line:null};
  let recognized=regionContext,meshOk=false,failedChecks=null,errorsCount=null,warningCount=null;
  let bounds=null,regionsSeen=new Set(),lastRegion=null;
  const invalid=(line,message)=>{invalidMetricCount++;if(invalidMetrics.length<100)invalidMetrics.push({line,message})};
  const numericToken=(raw,key,at)=>{
    const value=String(raw).replace(/[.,]$/,'');
    const n=MA_DECIMAL.test(value)?Number(value):NaN;
    if(!Number.isFinite(n)){invalid(at,'Invalid numeric '+key+' token: '+String(raw).slice(0,80));return null}
    return n
  };
  const number=(line,p,at)=>{const m=new RegExp(p,'i').exec(line);return m?numericToken(m[1],'mesh metric',at):null};
  const assign=(key,line,value,lineNo)=>{
    if(value===null||!Number.isFinite(value))return;
    if(MA_COUNT_KEYS.has(key)&&(!Number.isSafeInteger(value)||value<0)){invalid(lineNo,'Invalid nonnegative integer count: '+key);return}
    records[key]={...records[key],value,status:'reported',line:lineNo};
  };
  const addUnique=(list,message,lineNumber)=>{
    if(list.some(x=>x.line===lineNumber&&x.message===message))return;
    if(list.length<100)list.push({line:lineNumber,message:String(message).trim().slice(0,450)})
  };
  for(let i=0;i<lines.length;i++){
    const line=lines[i],trim=line.trim(),at=i+1+lineOffset;
    if(/\bcheckMesh\b/i.test(line)||/\bChecking (topology|geometry)\b/i.test(line)||/^\s*Mesh stats\s*$/i.test(line))recognized=true;
    if(/^Mesh\s+OK\.\s*$/i.test(trim))meshOk=true;
    if(/^Region\s*:\s*([^\s]+)/i.test(trim)){
      const region=/^Region\s*:\s*([^\s]+)/i.exec(trim)[1];lastRegion=region;regionsSeen.add(region)
    }
    const countPatterns={
      points:'^\\s*points\\s*:\\s*'+MA_NUM+'(?:\\s|$)',
      faces:'^\\s*faces\\s*:\\s*'+MA_NUM+'(?:\\s|$)',
      internalFaces:'^\\s*internal\\s+faces\\s*:\\s*'+MA_NUM+'(?:\\s|$)',
      cells:'^\\s*cells\\s*:\\s*'+MA_NUM+'(?:\\s|$)',
      boundaryPatches:'^\\s*boundary\\s+patches\\s*:\\s*'+MA_NUM+'(?:\\s|$)',
      cellZones:'^\\s*cell\\s+zones\\s*:\\s*'+MA_NUM+'(?:\\s|$)',
      faceZones:'^\\s*face\\s+zones\\s*:\\s*'+MA_NUM+'(?:\\s|$)',
      regions:'(?:number\\s+of\\s+regions|regions)\\s*[:=]\\s*'+MA_NUM
    };
    for(const [key,pattern] of Object.entries(countPatterns))assign(key,line,number(line,pattern,at),at);
    const nonOrth=/Mesh\s+non-orthogonality\s+Max\s*:\s*(\S+)\s+average\s*:\s*(\S+)/i.exec(line);
    if(nonOrth){assign('maxNonOrthogonality',line,numericToken(nonOrth[1],'maximum non-orthogonality',at),at);assign('meanNonOrthogonality',line,numericToken(nonOrth[2],'mean non-orthogonality',at),at)}
    const scalarPatterns={
      maxSkewness:'Max\\s+skewness\\s*=\\s*'+MA_NUM,
      maxAspectRatio:'Max\\s+aspect\\s+ratio\\s*=\\s*'+MA_NUM,
      maxOpenness:'Max\\s+(?:cell\\s+)?openness\\s*=\\s*'+MA_NUM,
      minFaceArea:'Min(?:imum)?\\s+face\\s+area\\s*=\\s*'+MA_NUM,
      maxFaceArea:'Max(?:imum)?\\s+face\\s+area\\s*=\\s*'+MA_NUM,
      minVolume:'Min(?:imum)?\\s+volume\\s*=\\s*'+MA_NUM,
      maxVolume:'Max(?:imum)?\\s+volume\\s*=\\s*'+MA_NUM,
      totalVolume:'Total\\s+volume\\s*=\\s*'+MA_NUM,
      minPyramidVolume:'Min(?:imum)?\\s+face\\s+pyramid\\s+volume\\s*=\\s*'+MA_NUM
    };
    for(const [key,pattern] of Object.entries(scalarPatterns))assign(key,line,number(line,pattern,at),at);
    if(/^\s*Overall\s+domain\s+bounding\s+box\b/i.test(line)){
      const m=/\(\s*([+\deE.\-]+)\s+([+\deE.\-]+)\s+([+\deE.\-]+)\s*\)\s*\(\s*([+\deE.\-]+)\s+([+\deE.\-]+)\s+([+\deE.\-]+)\s*\)/.exec(line);
      if(m&&m.slice(1).every(v=>Number.isFinite(Number(v)))&&m.slice(1,4).every((v,k)=>Number(v)<=Number(m[k+4])))bounds={min:m.slice(1,4).map(Number),max:m.slice(4,7).map(Number),line:at,unit:'m (OpenFOAM coordinate convention)'};
      else invalid(at,'Invalid or reversed overall domain bounding box');
    }
    const determinant=number(line,'Cell\\s+determinant\\s*(?:\\([^)]*\\))?\\s*:\\s*minimum\\s*:\\s*'+MA_NUM,at);
    const weight=number(line,'Face\\s+(?:interpolation\\s+)?weight\\s*(?:\\([^)]*\\))?\\s*:\\s*minimum\\s*:\\s*'+MA_NUM,at);
    const volumeRatio=number(line,'Face\\s+volume\\s+ratio\\s*:\\s*minimum\\s*:\\s*'+MA_NUM,at);
    assign('minDeterminant',line,determinant,at);
    assign('minFaceWeight',line,weight,at);
    assign('minFaceVolumeRatio',line,volumeRatio,at);
    const concave=number(line,'Concave\\s+cells\\b[^\\n]*number\\s+of\\s+cells\\s*:\\s*(\\d+)(?:\\s|[.,]|$)',at);
    const lowDet=number(line,'Cells\\s+with\\s+small\\s+determinant\\b[^\\n]*number\\s+of\\s+cells\\s*:\\s*(\\d+)(?:\\s|[.,]|$)',at);
    const lowWeight=number(line,'Faces\\s+with\\s+small\\s+interpolation\\s+weight\\b[^\\n]*number\\s+of\\s+faces\\s*:\\s*(\\d+)(?:\\s|[.,]|$)',at);
    for(const [key,value] of [['concaveCells',concave],['underdeterminedCells',lowDet],['lowWeightFaces',lowWeight]]){
      if(value!==null&&Number.isSafeInteger(value)&&value>=0){
        assign(key,line,value,at);
        if(value>0)addUnique(failures,trim,at);
      }
    }
    // Foundation emits "Failed N mesh checks.", while other reports reverse the order.
    const fails=/^\s*(?:Failed\s+(\d+)\s+mesh\s+checks?|(\d+)\s+mesh\s+checks?\s+failed)\s*\.?\s*$/i.exec(line);
    if(fails){
      const count=Number(fails[1]??fails[2]);
      if(Number.isSafeInteger(count)){
        failedChecks=failedChecks===null?count:Math.max(failedChecks,count);
        if(count>0)addUnique(failures,trim,at);
      }
    }
    if(/\b(?:FOAM\s+FATAL\s+(?:IO\s+)?ERROR|error in primitiveMesh|Failed\s+mesh\s+checks)\b/i.test(line))addUnique(failures,trim,at);
    else if(/^\s*\*{2,}\s*/.test(line)||/\b(?:severely\s+non.orthogonal|highly\s+skew|incorrect\s+orientation|non-manifold|negative\s+volume)\b/i.test(line)){
      if(/failed|error|illegal|negative|non.manifold/i.test(line))addUnique(failures,trim,at);
      else addUnique(warnings,trim,at)
    }
    const e=/^\s*Errors?\s*:\s*(\d+)\s*$/i.exec(line);if(e)errorsCount=Math.max(errorsCount??0,Number(e[1]));
    const w=/^\s*Warnings?\s*:\s*(\d+)\s*$/i.exec(line);if(w)warningCount=Number(w[1]);
  }
  // Never overwrite one region/time observation with another. The source
  // label (including "constant") is retained verbatim, not converted to seconds.
  const spans=partition?maSectionSpans(lines):[];
  const regionAudits=[],timeAudits=[];
  if(spans.length>1){
    for(const span of spans){
      const chunk=lines.slice(span.start,span.end).join('\n');
      const result=maPureCheckMesh(chunk,cleanSource,lineOffset+span.start,true,false);
      const item={region:span.region,timeLabel:span.timeLabel,sourceLine:lineOffset+span.start+1,metrics:result.metrics,bounds:result.bounds,status:result.status,reported:result.reported,messages:result.messages};
      (span.region===null?timeAudits:regionAudits).push(item);
    }
    for(const key of Object.keys(records)){
      records[key]={...records[key],value:null,status:'not-reported',line:null}
    }
  }
  const audits=[...regionAudits,...timeAudits];
  const singleTime=/^\s*Time\s*=\s*(\S+)\s*$/im.exec(raw)?.[1]??null;
  const timeLabel=spans.length>1?null:(spans[0]?.timeLabel??singleTime);
  const metricCount=Object.values(records).filter(v=>v.status==='reported').length;
  // Numeric reports without a checkMesh marker must not be certified checkMesh.
  if(metricCount>=3&&/^\s*(?:points|faces|cells)\s*:/im.test(raw))recognized=true;
  if(regionsSeen.size&&!Number.isFinite(records.regions.value))
    records.regions={...records.regions,value:regionsSeen.size,status:'observed-labels-only',line:null};
  const indicatesFailure=failures.length>0||(failedChecks!==null&&failedChecks>0)||(errorsCount!==null&&errorsCount>0);
  const hasRegionFailure=audits.some(v=>v.status==='failed');
  const status=!recognized?'unrecognized':indicatesFailure||hasRegionFailure?'failed':
    audits.length?(audits.every(v=>v.status==='reported-ok')?'reported-ok':'incomplete'):
    invalidMetricCount?'incomplete':
    meshOk&&failedChecks!==null&&failedChecks===0?'reported-ok':
    meshOk?'reported-ok':failedChecks===0?'no-failed-checks-reported':'incomplete';
  const flags=warnings.length?['Review warnings emitted by checkMesh.']:[];
  if(audits.length)flags.push('Multiple region/time/invocation sections were reported separately; no global mesh metric is fabricated from the last section. All sections must report Mesh OK for an aggregate reported pass.');
  if(invalidMetricCount)flags.push('Malformed numeric mesh evidence: '+invalidMetricCount+' observation(s). A pass marker cannot establish complete evidence.');
  if(!recognized)flags.push('This input was not recognized as a checkMesh-like report.');
  if(!meshOk&&failedChecks===null)flags.push('No checkMesh pass/fail summary found; status is not a proof of mesh quality.');
  if(meshOk&&indicatesFailure)flags.push('Conflicting pass and failure evidence: rejection takes precedence.');
  if(failedChecks!==null&&audits.length)flags.push('Reported failed-check count is the maximum observed summary, not a sum across sections.');
  if(!records.maxNonOrthogonality.value&&records.maxNonOrthogonality.status==='not-reported')
    flags.push('Non-orthogonality was not reported; do not assume it was zero.');
  return{
    schema:'foamlens/checkmesh-audit/1',sourceFile:cleanSource,sourceKind:'user-selected-checkMesh-text',
    recognized,status,regionLabel:lastRegion,regionLabels:[...regionsSeen],metrics:records,
    bounds:audits.length?null:bounds,timeLabel,regionAudits,timeAudits,reported:{meshOk,failedChecks,errorsCount,warningCount},
    messages:{warnings,failures,invalidMetrics},invalidMetricCount,notes:flags,
    limitations:[
      'Values are transcribed from a selected checkMesh text report, not independently computed from polyMesh.',
      'Unreported values are null; missing measurements are not interpreted as zero.',
      'A reported Mesh OK does not independently certify solver stability, physical validity or multi-region interface consistency.',
      'Dimension labels assume OpenFOAM native SI mesh coordinates; any pre-processing unit scaling must be verified separately.'
    ]
  }
}
/* FOAMLENS_CHECKMESH_CORE_END */
function maUi(en,es){try{return typeof flUi==='function'?flUi(en,es):en}catch{return en}}
function maEsc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
let maLastReport=null,maReadGeneration=0;
function maRender(report){
  const body=document.getElementById('maBody'),status=document.getElementById('maStatus');
  if(!body||!status)return;
  if(!report){status.textContent=maUi('Select a local checkMesh output (.log/.txt). No case files are modified.','Selecciona un reporte checkMesh local (.log/.txt). No se modifican archivos.');body.textContent='';return}
  const r=report,sections=[...(r.regionAudits||[]),...(r.timeAudits||[])].sort((a,b)=>a.sourceLine-b.sourceLine),sectionName=v=>[v.region??maUi('Unspecified region','Región no especificada'),v.timeLabel===null||v.timeLabel===undefined?null:'Time = '+v.timeLabel].filter(Boolean).join(' · '),colors={failed:'extWarn','reported-ok':'extGood',incomplete:'extWarn',unrecognized:'extWarn','no-failed-checks-reported':'extWarn'};
  status.innerHTML='<strong class="'+(colors[r.status]||'')+'">'+maEsc(r.status)+'</strong> · '+maEsc(r.sourceFile||'file')+' · '+(sections.length?sections.reduce((n,v)=>n+Object.values(v.metrics).filter(m=>m.status==='reported').length,0):Object.values(r.metrics).filter(m=>m.status==='reported').length)+' '+maUi('reported metrics','métricas reportadas');
  const groupRows=(metrics,region)=>Object.values(metrics).map(m=>'<tr><td>'+maEsc(region)+'</td><td>'+maEsc(m.label)+'</td><td>'+maEsc(m.value===null?'—':Number(m.value).toLocaleString('en-US',{maximumSignificantDigits:8}))+'</td><td>'+maEsc(m.unit)+'</td><td>'+maEsc(m.status)+'</td></tr>').join('');
  const rows=sections.length?sections.map(v=>groupRows(v.metrics,sectionName(v)+' · '+v.status+' · line '+v.sourceLine)).join(''):groupRows(r.metrics,sectionName({region:r.regionLabel,timeLabel:r.timeLabel}));
  const bs=sections.length?
    sections.map(v=>sectionName(v)+': '+(v.bounds?v.bounds.min.map((x,i)=>['X','Y','Z'][i]+' '+x+' → '+v.bounds.max[i]+' m').join(' · '):maUi('Not reported','No reportadas'))).join(' | '):
    (r.bounds?r.bounds.min.map((x,i)=>['X','Y','Z'][i]+': '+x+' → '+r.bounds.max[i]+' m').join(' · '):maUi('Not reported','No reportadas'));
  const msg=[...r.messages.failures.map(x=>'ERROR line '+x.line+': '+x.message),...r.messages.warnings.map(x=>'WARNING line '+x.line+': '+x.message),...(r.messages.invalidMetrics||[]).map(x=>'INVALID line '+x.line+': '+x.message),...r.notes].map(x=>'<li>'+maEsc(x)+'</li>').join('');
  body.innerHTML='<div class="extInfo"><b>'+maUi('Domain bounds','Límites del dominio')+':</b> '+maEsc(bs)+'</div>'+
    '<div class="extTableWrap"><table><thead><tr><th>'+maUi('Region / time','Región / tiempo')+'</th><th>'+maUi('Measured quantity','Magnitud reportada')+'</th><th>'+maUi('Value','Valor')+'</th><th>'+maUi('Units','Unidades')+'</th><th>'+maUi('Evidence','Evidencia')+'</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
    (msg?'<ul class="smallnote">'+msg+'</ul>':'')+
    '<p class="smallnote">'+maEsc(r.limitations[0])+'</p>';
}
function maExport(){
  if(!maLastReport)return;
  const payload=JSON.stringify({...maLastReport,exportedAt:new Date().toISOString()},null,2);
  if(typeof downloadText==='function')downloadText('FoamLens_checkMesh_audit.json',payload,'application/json');
  else{
    const url=URL.createObjectURL(new Blob([payload],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='FoamLens_checkMesh_audit.json';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)
  }
}
async function maReadSelected(){
  const input=document.getElementById('maFile'),file=input?.files?.[0];
  const generation=++maReadGeneration;
  maLastReport=null;
  document.getElementById('maExport').disabled=true;
  maRender(null);
  if(!file)return;
  const status=document.getElementById('maStatus');
  if(file.size>12*1024*1024){status.textContent=maUi('Maximum report size: 12 MiB.','Tamaño máximo: 12 MiB.');return}
  try{
    status.textContent=maUi('Reading selected text locally…','Leyendo texto seleccionado localmente…');
    const content=await file.text();
    if(generation!==maReadGeneration||input.files?.[0]!==file)return;
    const report=maPureCheckMesh(content,file.name);
    maLastReport=report;maRender(report);
    document.getElementById('maExport').disabled=false
  }catch(e){if(generation===maReadGeneration&&input.files?.[0]===file)status.textContent=maUi('Cannot inspect this file: ','No se puede inspeccionar el archivo: ')+String(e?.message||e)}
}
function maInstall(){
  const parent=document.getElementById('datasetModeBlock');
  if(!parent||document.getElementById('maPanel'))return;
  const d=document.createElement('details');d.id='maPanel';d.className='analysisExt';
  d.innerHTML='<summary class="analysisExtHead"><strong data-fl-en="Mesh & Geometry Auditor — checkMesh evidence" data-fl-es="Auditor de malla y geometría — evidencia checkMesh">Mesh & Geometry Auditor — checkMesh evidence</strong><span class="badge">checkMesh · source text</span></summary>'+
    '<div class="extSectionBody"><p class="smallnote" data-fl-en="Import an existing checkMesh report, including any mesh warnings. This tool does not run checkMesh or alter a simulation." data-fl-es="Importa un reporte checkMesh existente. Esta herramienta no ejecuta checkMesh ni modifica la simulación.">Import an existing checkMesh report, including any mesh warnings. This tool does not run checkMesh or alter a simulation.</p>'+
    '<div class="extActions"><label class="field" for="maFile"><span data-fl-en="Local report" data-fl-es="Reporte local">Local report</span><input type="file" id="maFile" accept=".log,.txt,.out,text/plain"></label>'+
    '<button type="button" class="btn soft" id="maAnalyze" data-fl-en="Inspect report" data-fl-es="Inspeccionar reporte">Inspect report</button>'+
    '<button type="button" class="btn soft" id="maExport" disabled data-fl-en="Export audit JSON" data-fl-es="Exportar auditoría JSON">Export audit JSON</button></div>'+
    '<div id="maStatus" class="extStatus"></div><div id="maBody" class="extSectionBody"></div></div>';
  parent.append(d);
  document.getElementById('maAnalyze').addEventListener('click',maReadSelected);
  document.getElementById('maFile').addEventListener('change',()=>{++maReadGeneration;maLastReport=null;document.getElementById('maExport').disabled=true;maRender(null)});
  document.getElementById('maExport').addEventListener('click',maExport);
  try{if(typeof flApplyBilingualText==='function')flApplyBilingualText(d)}catch{}
  maRender(null)
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',maInstall,{once:true});
else maInstall();
window.FoamLensMeshAuditor={parse:maPureCheckMesh,export:maExport};
