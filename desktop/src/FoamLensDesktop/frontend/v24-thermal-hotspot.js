/* FoamLens — thermal hotspot and fixed thermocouple screening from original OpenFOAM frames. */
/* FOAMLENS_THERMAL_HOTSPOT_CORE_START */
function thNumber(x){
 if(typeof x==='number')return Number.isFinite(x)?x:NaN;
 if(typeof x!=='string'||!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(x.trim()))return NaN;
 return Number.isFinite(Number(x))?Number(x):NaN
}
function thDimensions(raw,temperature){
 if(typeof raw!=='string')return false;
 const m=raw.trim().match(/^\[([^\[\]]+)\]$/);if(!m)return false;
 const v=m[1].trim().split(/\s+/).map(thNumber);
 return v.length===7&&v.every((n,i)=>n===(temperature&&i===3?1:0))
}
function thTimes(raw){
 if(!Array.isArray(raw)||!raw.length)throw Error('No original physical times');
 const t=raw.map(thNumber);if(t.some(v=>!Number.isFinite(v))||new Set(t).size!==t.length)throw Error('Invalid or duplicate original time');
 return t.sort((a,b)=>a-b)
}
function thFrame(group,region,time,frame,temperature){
 const rec=(group.records||[]).filter(x=>String(x.region||'')===region&&thNumber(x.time)===time);
 if(rec.length!==1||String(rec[0].partition||'')||!rec[0].sourcePath||frame?.layout?.mode!=='reconstructed'||frame.storage!=='volume'||frame.set?.length!==1)throw Error('Exact reconstructed source field and mesh required; reconstruct processor data first');
 const a=frame.set[0],m=frame.mesh,n=m?.cellCount,v=frame.fieldValues;
 if(a.sourcePath!==rec[0].sourcePath||thNumber(a.time)!==time||String(a.region||'')!==region||String(a.partition||'')||!a.supported||a.kind!=='scalar'||!thDimensions(a.dimensions,temperature)||(a.object!=null&&a.object!==group.name))throw Error('Original field header, path, time, region or dimensions mismatch');
 const meshTime=frame.meshInfo?.snapshot?.time??m.meshTime??null;
 if(meshTime!==null&&(!Number.isFinite(thNumber(meshTime))||thNumber(meshTime)>time))throw Error('Mesh snapshot is later than field');
 if(!Number.isSafeInteger(n)||n<1||v?.length!==n||m.cellCenters?.length!==3*n)throw Error('Original cell association mismatch');
 if(!a.uniform&&(!Array.isArray(a.values)&&!ArrayBuffer.isView(a.values)||a.count!==n||a.declaredCount!==n||a.values.length!==n||a.loadMeta?.closed===false))throw Error('Incomplete original scalar list');
 for(let i=0;i<n;i++){
  const x=thNumber(a.uniform?a.uniformValue:a.values[i]);
  if(!Number.isFinite(x)||x<0||(!temperature&&x>1)||v[i]!==x)throw Error('Invalid or altered original scalar value at cell '+i)
 }
 return {mesh:m,values:v,path:rec[0].sourcePath,meshTime,meshPaths:frame.meshInfo?.snapshot?.sourcePaths||frame.layout?.snapshot?.sourcePaths||null}
}
function thSameMesh(a,b){
 if(!a||!b||a.cellCount!==b.cellCount||a.faceCount!==b.faceCount||a.pointCount!==b.pointCount)return false;
 for(const key of ['points','faceOffsets','facePoints','owners','neighbours','cellCenters']){
  const x=a[key],y=b[key];if(!x||!y||x.length!==y.length)return false;
  if(x!==y)for(let i=0;i<x.length;i++)if(x[i]!==y[i])return false
 }
 return true
}
function thXYZ(mesh,i){return [mesh.cellCenters[3*i],mesh.cellCenters[3*i+1],mesh.cellCenters[3*i+2]]}
function thMax(mesh,v,delta,volumes=null){
 let max=-Infinity;for(const x of v){if(!Number.isFinite(x)||x<0)throw Error('Invalid absolute temperature');if(x>max)max=x}
 let ties=0,first=-1,near=0,centroid=[0,0,0],lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],volume=0,volumeCentroid=[0,0,0];
 if(volumes&&volumes.length!==v.length)throw Error('Missing physical cell volumes');
 for(let i=0;i<v.length;i++){
  if(v[i]===max){if(first<0)first=i;ties++}
  if(max-v[i]<=delta){const p=thXYZ(mesh,i);near++;for(let j=0;j<3;j++){if(!Number.isFinite(p[j]))throw Error('Invalid cell center');centroid[j]+=(p[j]-centroid[j])/near;lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j])}
   if(volumes){const w=volumes[i];if(!Number.isFinite(w)||w<=0||!Number.isFinite(volume+w))throw Error('Invalid measured cell volume');volume+=w;for(let j=0;j<3;j++)volumeCentroid[j]+=(p[j]-volumeCentroid[j])*(w/volume)}
  }
 }
 return {temperatureK:max,exactMaxCount:ties,uniqueCellId:ties===1?first:null,uniqueXYZM:ties===1?thXYZ(mesh,first):null,nearMaxCellCount:near,nearMaxCellCenterMeanM:centroid,nearMaxBoundsM:[lo,hi],nearMaxVolumeM3:volumes?volume:null,nearMaxVolumeCentroidM:volumes?volumeCentroid:null}
}
function thDigest(v){
 // Noncryptographic repeat-read check, not authentication or a substitute for source provenance.
 const bytes=new DataView(new ArrayBuffer(8));let a=2166136261,b=0x9e3779b9;
 for(const x of v){bytes.setFloat64(0,x,true);for(let k=0;k<8;k++){const z=bytes.getUint8(k);a=Math.imul(a^z,16777619);b=Math.imul(b^z,2246822519)}}
 return (a>>>0).toString(16)+':'+(b>>>0).toString(16)+':'+v.length
}
async function thAnalyze({times,load,deltaK=1,topCount=10,box=null,contains,phaseRole=null,phaseLimit=.05,progress=()=>{},check=()=>{},yieldWork=async()=>{}}){
 times=thTimes(times);if(times.length<2)throw Error('Select at least two original physical times');
 const duration=times.at(-1)-times[0];
 if(!Number.isFinite(duration)||duration<=0||!Number.isFinite(deltaK)||deltaK<0||!Number.isSafeInteger(topCount)||topCount<1||topCount>100)throw Error('Invalid time interval, near-maximum band or displayed candidate count');
 if(box&&(!Array.isArray(box)||box.length!==2||box.some(p=>p.length!==3||!p.every(Number.isFinite))||box[0].some((x,i)=>x>box[1][i])))throw Error('Invalid physical candidate box');
 if(phaseRole!==null&&(!['liquidFraction','solidFraction'].includes(phaseRole)||!Number.isFinite(phaseLimit)||phaseLimit<0||phaseLimit>=1))throw Error('Declare original phase role and valid liquid threshold');
 let mesh=null,volumes=null,sum,comp,prevGap,maxGap,lastLiquid,firstSolid,initialLiquid,finalLiquid,crossings,previousAlpha,eligible;
 const rows=[],receipts=[];let previous=null;
 function phaseValue(x){return phaseRole==='solidFraction'?1-x:x}
 for(let k=0;k<times.length;k++){
  check();const time=times[k],f=await load(time);check();
  if(!mesh){
   mesh=f.mesh;volumes=f.cellVolumes??null;const n=mesh.cellCount;
   if(!Number.isSafeInteger(n)||n<1||mesh.cellCenters?.length!==3*n||!mesh.cellCenters.every(Number.isFinite))throw Error('Invalid source cell centers');
   sum=new Float64Array(n);comp=new Float64Array(n);prevGap=new Float64Array(n);maxGap=new Float64Array(n);eligible=new Uint8Array(n);
   for(let i=0;i<n;i++){const p=thXYZ(mesh,i);eligible[i]=!box||p.every((v,j)=>v>=box[0][j]&&v<=box[1][j])?1:0}
   if(phaseRole){lastLiquid=new Float64Array(n).fill(NaN);firstSolid=new Float64Array(n).fill(NaN);initialLiquid=new Uint8Array(n);finalLiquid=new Uint8Array(n);crossings=new Uint32Array(n);previousAlpha=new Uint8Array(n)}
  }else if(!thSameMesh(mesh,f.mesh))throw Error('Mesh coordinates or topology changed; fixed-cell thermocouple optimization requires an unchanged reconstructed mesh');
  if(f.values?.length!==mesh.cellCount||!f.path)throw Error('Incomplete temperature frame');
  if(phaseRole&&(!f.phase||!thSameMesh(mesh,f.phase.mesh)||f.phase.values?.length!==mesh.cellCount||!f.phase.path))throw Error('Missing matching original phase frame');
  const row={timeS:time,...thMax(mesh,f.values,deltaK,volumes)};
  row.displacementM=previous?.uniqueXYZM&&row.uniqueXYZM?Math.hypot(...row.uniqueXYZM.map((v,j)=>v-previous.uniqueXYZM[j])):null;
  row.apparentSpeedMPerS=row.displacementM===null?null:row.displacementM/(time-previous.timeS);
  if(row.apparentSpeedMPerS!==null&&!Number.isFinite(row.apparentSpeedMPerS))throw Error('Nonfinite apparent displacement rate');
  const weight=k?(time-times[k-1])/duration:0;
  for(let i=0;i<mesh.cellCount;i++){
   const gap=row.temperatureK-f.values[i];if(!Number.isFinite(gap)||gap<0)throw Error('Invalid temperature deficit');
   if(k){
    const term=(.5*prevGap[i]**2+.5*gap**2)*weight,next=sum[i]+term;
    comp[i]+=Math.abs(sum[i])>=Math.abs(term)?(sum[i]-next)+term:(term-next)+sum[i];sum[i]=next;
    if(!Number.isFinite(next)||!Number.isFinite(comp[i]))throw Error('Squared thermal deficit overflow')
   }
   prevGap[i]=gap;maxGap[i]=Math.max(maxGap[i],gap);
   if(phaseRole){
    const a=phaseValue(f.phase.values[i]);if(!Number.isFinite(a)||a<0||a>1)throw Error('Invalid source phase fraction');
    const liquid=a>phaseLimit;
    if(k===0)initialLiquid[i]=liquid?1:0;
    if(liquid){lastLiquid[i]=time;firstSolid[i]=NaN}
    else if(k&&previousAlpha[i]){firstSolid[i]=time;crossings[i]++}
    previousAlpha[i]=finalLiquid[i]=liquid?1:0
   }
  }
  rows.push(row);receipts.push({timeS:time,temperaturePath:f.path,phasePath:f.phase?.path??null,meshTime:f.meshTime??null,meshPaths:f.meshPaths??null,temperatureDigest:thDigest(f.values),phaseDigest:f.phase?thDigest(f.phase.values):null});
  previous=row;progress(k+1,times.length,'scan');await yieldWork();check()
 }
 const phaseAt=i=>!phaseRole?null:({status:finalLiquid[i]?'right-censored':!Number.isFinite(lastLiquid[i])?'left-censored':!initialLiquid[i]?'observed-remelting-then-solid':'observed-final-crossing',lastAboveThresholdS:Number.isFinite(lastLiquid[i])?lastLiquid[i]:null,firstSubsequentAtOrBelowS:Number.isFinite(firstSolid[i])?firstSolid[i]:null,observedDownCrossings:crossings[i]});
 const rmse=new Float64Array(mesh.cellCount),best=[];let candidateCount=0,verifiedCount=0,lateLower=-Infinity,lateUpper=-Infinity,lateId=null,lateCount=0,rightCensored=0;
 for(let i=0;i<mesh.cellCount;i++){
  if(i&&i%16384===0){progress(i,mesh.cellCount,'ranking');await yieldWork();check()}
  const v=sum[i]+comp[i];if(!Number.isFinite(v)||v<0)throw Error('Invalid accumulated deficit');rmse[i]=Math.sqrt(v);
  if(phaseRole){if(finalLiquid[i])rightCensored++;else if(Number.isFinite(firstSolid[i])&&(firstSolid[i]>lateUpper||firstSolid[i]===lateUpper&&lastLiquid[i]>lateLower)){lateId=i;lateLower=lastLiquid[i];lateUpper=firstSolid[i];lateCount=1}else if(Number.isFinite(firstSolid[i])&&firstSolid[i]===lateUpper&&lastLiquid[i]===lateLower)lateCount++}
  if(!eligible[i])continue;candidateCount++;
  const p=thXYZ(mesh,i);
  if(typeof contains!=='function'||!contains(mesh,i,p))continue;
  verifiedCount++;
  const candidate={cellId:i,xyzM:p,rmseK:rmse[i],maxDeficitK:maxGap[i],phase:phaseAt(i)};
  let at=best.findIndex(x=>candidate.rmseK<x.rmseK||candidate.rmseK===x.rmseK&&(candidate.maxDeficitK<x.maxDeficitK||candidate.maxDeficitK===x.maxDeficitK&&candidate.cellId<x.cellId));
  if(at<0)at=best.length;if(at<topCount){best.splice(at,0,candidate);if(best.length>topCount)best.pop()}
 }
 if(!best.length)throw Error('No eligible source cell center passed containment; adjust candidate box or inspect mesh');
 // Second pass uses the same exact original frames. Retain curves only for
 // the displayed candidates, not a cells-by-time matrix.
 for(const b of best){b.temperaturesK=[];b.distanceToUniqueMaximumM=[]}
 for(let k=0;k<times.length;k++){
  check();const f=await load(times[k]);check();
  if(!thSameMesh(mesh,f.mesh)||f.path!==receipts[k].temperaturePath||thDigest(f.values)!==receipts[k].temperatureDigest||(phaseRole&&(f.phase?.path!==receipts[k].phasePath||thDigest(f.phase.values)!==receipts[k].phaseDigest)))throw Error('Source changed between ranking and curve extraction; rerun');
  for(const b of best){b.temperaturesK.push(f.values[b.cellId]);const p=rows[k].uniqueXYZM;b.distanceToUniqueMaximumM.push(p?Math.hypot(...p.map((v,j)=>v-b.xyzM[j])):null)}progress(k+1,times.length,'curves');await yieldWork();check()
 }
 return {schema:'foamlens/thermal-hotspot/1',times,rows,receipts,candidates:best,candidateCount,verifiedCount,cellCount:mesh.cellCount,deltaK,box,phaseRole,phaseLimit:phaseRole?phaseLimit:null,
  latestObservedCrossing:lateId===null?null:{representativeCellId:lateId,cellId:lateId,xyzM:thXYZ(mesh,lateId),sameBracketCellCount:lateCount,...phaseAt(lateId)},rightCensoredCells:rightCensored,
  method:'Original cell-centered Tmax; exact ties have no unique XYZ. Near-max region is all original cells within deltaK of Tmax; measured cell-volume sum and volume-weighted center are reported when source geometry is available, alongside unweighted center mean. Fixed source cell centers ranked by trapezoidal time-weighted squared temperature deficit, no temporal interpolation of fields. Phase crossing is a bracket between original outputs, not exact solidification time.',
  map:{mesh,rmse,maxGap,eligible,phaseAt}}
}
function* thMapCsv(report){
 yield 'cell_id,x_m,y_m,z_m,rmse_K,max_deficit_K,in_candidate_box,phase_status,last_above_s,first_at_or_below_s,observed_downcrossings\n';
 let chunk='';
 for(let i=0;i<report.cellCount;i++){
  const a=report.map.phaseAt(i);chunk+=[i,...thXYZ(report.map.mesh,i),report.map.rmse[i],report.map.maxGap[i],report.map.eligible[i],a?.status??'',a?.lastAboveThresholdS??'',a?.firstSubsequentAtOrBelowS??'',a?.observedDownCrossings??''].join(',')+'\n';
  if(chunk.length>=65536){yield chunk;chunk=''}
 }
 if(chunk)yield chunk
}
function thHistoryCsv(report){
 const h=['time_s','Tmax_K','exact_max_count','unique_x_m','unique_y_m','unique_z_m','near_max_cell_count','near_mean_x_m','near_mean_y_m','near_mean_z_m','near_volume_m3','near_volume_centroid_x_m','near_volume_centroid_y_m','near_volume_centroid_z_m','unique_displacement_m','apparent_speed_m_s',...report.candidates.map(c=>'cell_'+c.cellId+'_K'),...report.candidates.map(c=>'cell_'+c.cellId+'_distance_to_unique_max_m')];
 return [h.join(','),...report.rows.map((r,i)=>[r.timeS,r.temperatureK,r.exactMaxCount,...(r.uniqueXYZM||['','','']),r.nearMaxCellCount,...r.nearMaxCellCenterMeanM,r.nearMaxVolumeM3??'',...(r.nearMaxVolumeCentroidM||['','','']),r.displacementM??'',r.apparentSpeedMPerS??'',...report.candidates.map(c=>c.temperaturesK[i]),...report.candidates.map(c=>c.distanceToUniqueMaximumM[i]??'')].join(','))].join('\n')+'\n'
}
/* FOAMLENS_THERMAL_HOTSPOT_CORE_END */
function thEl(id){return document.getElementById(id)}
function thUi(en,es){return typeof flUi==='function'?flUi(en,es):en}
let thRunId=0,thReport=null,thBinding=null;
function thInvalidate(note=''){thRunId++;thReport=null;thBinding=null;for(const id of ['thJson','thCsv','thMap','thCancel'])if(thEl(id))thEl(id).disabled=true;if(thEl('thResults'))thEl('thResults').textContent='';for(const id of ['thCurve','thPath']){const c=thEl(id);if(c)c.getContext('2d')?.clearRect(0,0,c.width,c.height)}if(note&&thEl('thStatus'))thEl('thStatus').textContent=note}
function thOptions(el,items){const prev=el.value;el.replaceChildren();for(const [value,label] of items){const o=document.createElement('option');o.value=String(value);o.textContent=String(label);el.appendChild(o)}if(items.some(x=>String(x[0])===prev))el.value=prev}
function thCurrent(){
 const c=cases.find(x=>String(x.id)===thEl('thCase').value),region=thEl('thRegion').value,groups=c?fvFieldGroups(c,region,'scalar','volume'):[];
 const select=(id,temp)=>{const name=thEl(id).value,found=groups.filter(g=>g.name===name&&thDimensions(g.dimensions,temp));return found.length===1?found[0]:null};
 return {c,region,g:select('thTemp',true),phase:thEl('thPhase').value?select('thPhase',false):null,phaseName:thEl('thPhase').value,role:thEl('thRole').value}
}
function thRefresh(scope='cases'){
 thInvalidate();if(scope==='cases')thOptions(thEl('thCase'),[['','—'],...cases.map(c=>[c.id,c.name||c.id])]);
 const c=cases.find(x=>String(x.id)===thEl('thCase').value);
 if(scope!=='fields')thOptions(thEl('thRegion'),[...new Set((c?.discoveryModel?.fields||[]).map(g=>String(g.region||'')))].map(r=>[r,r||thUi('Default region','Región predeterminada')]));
 const region=thEl('thRegion').value,groups=c?fvFieldGroups(c,region,'scalar','volume'):[];
 thOptions(thEl('thTemp'),groups.filter(g=>thDimensions(g.dimensions,true)).map(g=>[g.name,g.name]));
 thOptions(thEl('thPhase'),[['',thUi('None','Ninguno')],...groups.filter(g=>thDimensions(g.dimensions,false)).map(g=>[g.name,g.name])]);
 const g=thCurrent().g;
 try{const t=thTimes(g?.times);thEl('thFrom').value=t[0];thEl('thTo').value=t.at(-1);thEl('thStatus').textContent=t.length+' '+thUi('original times available','tiempos originales disponibles')}catch{thEl('thFrom').value='';thEl('thTo').value='';thEl('thStatus').textContent=thUi('Select a temperature volume field','Selecciona un campo volumétrico de temperatura')}
}
function thConfig(){const x=thCurrent(),raw=thEl('thBox').value.trim(),nums=raw?raw.split(',').map(thNumber):null;if(nums&&(nums.length!==6||!nums.every(Number.isFinite)))throw Error('Candidate box: xmin,ymin,zmin,xmax,ymax,zmax in metres');return {...x,from:thNumber(thEl('thFrom').value),to:thNumber(thEl('thTo').value),deltaK:thNumber(thEl('thBand').value),phaseLimit:thNumber(thEl('thLimit').value),box:nums?[nums.slice(0,3),nums.slice(3)]:null}}
function thKey(q){return JSON.stringify([q.c?.id,q.region,q.g?.name,q.phaseName,q.role,q.from,q.to,q.deltaK,q.phaseLimit,q.box])}
function thBound(b){const now=thConfig();return now.c===b.c&&now.g===b.g&&now.phase===b.phase&&now.c.volumeFieldInventory===b.inventory&&now.c.meshInventory===b.meshInventory&&now.c.discoveryModel===b.discovery&&thKey(now)===b.key}
async function thRun(){
 thInvalidate();const token=thRunId,status=thEl('thStatus');thEl('thCancel').disabled=false;
 try{
  const q=thConfig();if(!q.c||!q.g||!Number.isFinite(q.from)||!Number.isFinite(q.to)||q.from>q.to||q.phaseName&&!q.phase)throw Error('Choose unique original case, region, temperature and time window');
  if(q.phase&&!['liquidFraction','solidFraction'].includes(q.role))throw Error('Declare physical phase-field role');
  const times=thTimes(q.g.times).filter(t=>t>=q.from&&t<=q.to);
  if(q.phase){const set=new Set(thTimes(q.phase.times));if(times.some(t=>!set.has(t)))throw Error('Phase field does not cover every selected temperature time exactly')}
  const b={...q,key:thKey(q),inventory:q.c.volumeFieldInventory,meshInventory:q.c.meshInventory,discovery:q.c.discoveryModel};
  const check=()=>{if(token!==thRunId||!thBound(b))throw Error('Source selection changed or analysis cancelled')};
  const load=async t=>{
   const f=thFrame(q.g,q.region,t,await fvLoadFrameData(q.c,q.g,q.region,t,'value',{includeBoundary:false}),true);
   if(q.phase)f.phase=thFrame(q.phase,q.region,t,await fvLoadFrameData(q.c,q.phase,q.region,t,'value',{includeBoundary:false}),false);
   return f
  };
  // Validate closed source polyhedra once through the existing scientific geometry engine before screening.
  let checkedMesh=null,geometry=null;
  const verifiedLoad=async t=>{const f=await load(t);if(!checkedMesh){geometry=pfMeshGeometry(f.mesh);if(!geometry.ok)throw Error('Source geometry: '+geometry.reason);checkedMesh=f.mesh}f.cellVolumes=geometry.cellVolumes;return f};
  const report=await thAnalyze({times,load:verifiedLoad,deltaK:q.deltaK,box:q.box,phaseRole:q.phase?q.role:null,phaseLimit:q.phaseLimit,contains:(m,i,p)=>fvCellContainsPoint(m,i,p,0),check,yieldWork:()=>new Promise(resolve=>setTimeout(resolve,0)),progress:(i,n,stage)=>{status.textContent=stage+' '+i+'/'+n}});
  check();report.source={caseId:q.c.id,caseName:q.c.name,region:q.region,temperatureField:q.g.name,phaseField:q.phase?.name??null,sourceTimeCount:q.g.times.length,capturedAt:new Date().toISOString()};
  thReport=report;thBinding=b;thRender(report);for(const id of ['thJson','thCsv','thMap'])thEl(id).disabled=false;status.textContent=thUi('Analysis complete. Numerical screening only; verify installation access and sensor uncertainty.','Análisis completo. Cribado numérico; verifica acceso de instalación e incertidumbre del sensor.');
 }catch(e){if(token===thRunId)status.textContent=String(e?.message||e)}finally{if(token===thRunId)thEl('thCancel').disabled=true}
}
function thRender(r){
 const target=thEl('thResults');target.replaceChildren();
 const note=document.createElement('p');note.textContent=r.verifiedCount+'/'+r.candidateCount+' '+thUi('candidate centers passed containment.','centros candidatos pasaron contención.')+' '+(r.phaseRole?(' · '+r.rightCensoredCells+' '+thUi('cells still above liquid threshold at end','celdas aún por encima del umbral al final')):'');target.appendChild(note);
 const table=document.createElement('table'),head=document.createElement('tr');for(const v of ['Cell','X [m]','Y [m]','Z [m]','RMSE [K]','Max ΔT [K]','Phase bracket [s]']){const td=document.createElement('th');td.textContent=v;head.appendChild(td)}table.appendChild(head);
 for(const b of r.candidates){const tr=document.createElement('tr');for(const v of [b.cellId,...b.xyzM,b.rmseK,b.maxDeficitK,b.phase?b.phase.status+' · '+(b.phase.lastAboveThresholdS??'—')+' → '+(b.phase.firstSubsequentAtOrBelowS??'—'):'—']){const td=document.createElement('td');td.textContent=typeof v==='number'?v.toPrecision(8):v;tr.appendChild(td)}table.appendChild(tr)}target.appendChild(table);
 if(r.latestObservedCrossing){const p=document.createElement('p');const a=r.latestObservedCrossing;p.textContent=thUi('Latest observed crossing bracket: ','Último intervalo de cruce observado: ')+a.lastAboveThresholdS+' → '+a.firstSubsequentAtOrBelowS+' s · '+a.sameBracketCellCount+' '+thUi('cell(s) share this bracket; representative XYZ [m]: ','celda(s) comparten el intervalo; XYZ representativo [m]: ')+a.xyzM.join(', ');target.appendChild(p)}
 if(r.rightCensoredCells){const p=document.createElement('p');p.textContent=thUi('The last solidifying region cannot be determined: some cells are still above the threshold at the final output.','No se puede determinar la última región en solidificar: hay celdas por encima del umbral al final.');target.appendChild(p)}
 thDraw(r)
}
function thDraw(r){
 const canvas=thEl('thCurve'),ctx=canvas.getContext('2d');if(!ctx)return;const w=canvas.width=Math.max(300,canvas.clientWidth),h=canvas.height=230,l=65,b=30;
 let lo=Infinity,hi=-Infinity;for(const a of r.rows){hi=Math.max(hi,a.temperatureK);lo=Math.min(lo,a.temperatureK)}for(const a of r.candidates)for(const v of a.temperaturesK)lo=Math.min(lo,v);
 const x=t=>l+(t-r.times[0])/(r.times.at(-1)-r.times[0])*(w-l-15),y=v=>15+(hi-v)/(hi-lo||1)*(h-b-15);
 ctx.strokeStyle='#8494a6';ctx.beginPath();ctx.moveTo(l,10);ctx.lineTo(l,h-b);ctx.lineTo(w-10,h-b);ctx.stroke();ctx.fillStyle='#8494a6';ctx.font='12px sans-serif';ctx.fillText(hi.toPrecision(5)+' K',2,20);ctx.fillText(lo.toPrecision(5)+' K',2,h-b);ctx.fillText(r.times[0]+' s',l,h-8);ctx.fillText(r.times.at(-1)+' s',w-85,h-8);
 for(const [j,vals] of [r.rows.map(q=>q.temperatureK),...r.candidates.slice(0,3).map(q=>q.temperaturesK)].entries()){ctx.strokeStyle=['#f05b48','#18a8be','#50af76','#a58ad8'][j];ctx.beginPath();vals.forEach((v,i)=>i?ctx.lineTo(x(r.times[i]),y(v)):ctx.moveTo(x(r.times[i]),y(v)));ctx.stroke()}
 const c=thEl('thPath'),g=c.getContext('2d');if(!g)return;const cw=c.width=Math.max(300,c.clientWidth),ch=c.height=240;
 const axis=thEl('thProjection').value==='xz'?[0,2]:thEl('thProjection').value==='yz'?[1,2]:[0,1],mesh=r.map.mesh,min=mesh.boundsMin,max=mesh.boundsMax;
 const span=axis.map(i=>max[i]-min[i]),scale=Math.min((cw-80)/(span[0]||1),(ch-55)/(span[1]||1)),px=p=>40+(p[axis[0]]-min[axis[0]])*scale,py=p=>ch-30-(p[axis[1]]-min[axis[1]])*scale;
 g.strokeStyle='#8494a6';g.strokeRect(40,ch-30-span[1]*scale,span[0]*scale,span[1]*scale);g.fillStyle='#8494a6';g.font='12px sans-serif';g.fillText('XYZ'[axis[0]]+' [m]',cw-45,ch-8);g.fillText('XYZ'[axis[1]]+' [m]',2,15);
 let previous=null;for(const row of r.rows){const p=row.uniqueXYZM;if(p){g.strokeStyle='#f05b48';if(previous){g.beginPath();g.moveTo(px(previous),py(previous));g.lineTo(px(p),py(p));g.stroke()}g.fillStyle='#f05b48';g.fillRect(px(p)-2,py(p)-2,4,4)}else{const q=row.nearMaxVolumeCentroidM||row.nearMaxCellCenterMeanM;g.strokeStyle='#e8ad43';g.strokeRect(px(q)-3,py(q)-3,6,6)}previous=p}
 g.fillStyle='#18a8be';for(const b of r.candidates){g.beginPath();g.arc(px(b.xyzM),py(b.xyzM),4,0,Math.PI*2);g.fill()}
}
function thExport(kind){try{if(!thReport||!thBound(thBinding)){thInvalidate('Source changed; rerun');return}const r=thReport;let data,name,type;if(kind==='map'){data=[...thMapCsv(r)];name='FoamLens_thermal_cell_map.csv';type='text/csv'}else if(kind==='csv'){data=[thHistoryCsv(r)];name='FoamLens_hotspot_history.csv';type='text/csv'}else{const {map,...summary}=r;data=[JSON.stringify(summary,null,2)];name='FoamLens_hotspot_evidence.json';type='application/json'}const url=URL.createObjectURL(new Blob(data,{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}catch(e){thEl('thStatus').textContent=String(e?.message||e)}}
function thInstall(){
 const host=thEl('generalAnalysisModules')||thEl('paTools');if(!host||thEl('thPanel'))return;
 const el=document.createElement('details');el.id='thPanel';el.className='detailBlock';
 el.innerHTML='<summary><b data-fl-en="Thermal hotspot & thermocouple optimizer" data-fl-es="Punto caliente térmico y optimizador de termopar">Thermal hotspot & thermocouple optimizer</b></summary>'+
 '<p class="smallnote">'+thUi('Original reconstructed static mesh; cell-center screening, not a sensor-installation certificate.','Malla original reconstruida y fija; cribado de centros de celda, no certificación de instalación del sensor.')+'</p>'+
 '<div class="extGrid2"><label>'+thUi('Case','Caso')+' <select id="thCase"></select></label><label>'+thUi('Material region','Región material')+' <select id="thRegion"></select></label><label>'+thUi('Temperature field [K]','Campo de temperatura [K]')+' <select id="thTemp"></select></label><label>'+thUi('Optional phase field','Campo de fase opcional')+' <select id="thPhase"></select></label><label>'+thUi('Phase role','Rol de fase')+' <select id="thRole"><option value="">—</option><option value="liquidFraction">αL</option><option value="solidFraction">αS</option></select></label><label>'+thUi('Liquid threshold','Umbral líquido')+' <input id="thLimit" value=".05" type="number" step="any"></label><label>'+thUi('From [s]','Desde [s]')+' <input id="thFrom" type="number" step="any"></label><label>'+thUi('To [s]','Hasta [s]')+' <input id="thTo" type="number" step="any"></label><label>'+thUi('Near-max band [K]','Banda cercana al máximo [K]')+' <input id="thBand" value="1" type="number" step="any"></label></div>'+
 '<label>'+thUi('Optional candidate box in m (xmin,ymin,zmin,xmax,ymax,zmax)','Caja candidata opcional en m (xmin,ymin,zmin,xmax,ymax,zmax)')+' <input id="thBox"></label>'+
 '<div class="extActions"><button id="thRefresh" class="btn soft">'+thUi('Refresh cases','Actualizar casos')+'</button><button id="thRun" class="btn primary">'+thUi('Analyze hotspot and positions','Analizar punto caliente y posiciones')+'</button><button id="thCancel" class="btn soft" disabled>'+thUi('Cancel','Cancelar')+'</button><button id="thJson" class="btn soft" disabled>JSON</button><button id="thCsv" class="btn soft" disabled>'+thUi('History CSV','CSV historial')+'</button><button id="thMap" class="btn soft" disabled>'+thUi('All-cell CSV','CSV todas las celdas')+'</button></div><p id="thStatus" aria-live="polite" class="smallnote"></p><div id="thResults"></div>'+
 '<p class="smallnote">'+thUi('Red: Tmax; cyan/green/purple: first three ranked cell histories.','Rojo: Tmax; cian/verde/morado: primeras tres curvas candidatas.')+'</p><canvas id="thCurve" style="width:100%;height:230px"></canvas><label>'+thUi('Physical projection','Proyección física')+' <select id="thProjection"><option value="xy">XY</option><option value="xz">XZ</option><option value="yz">YZ</option></select></label><p class="smallnote">'+thUi('Red: unique maxima; amber squares: nonunique near-max volume centroid (or center mean); cyan: fixed candidates. Bounding rectangle, not surface geometry.','Rojo: máximos únicos; cuadrados ámbar: centroide volumétrico del máximo no único (o media de centros); cian: candidatos fijos. Rectángulo envolvente, no geometría superficial.')+'</p><canvas id="thPath" style="width:100%;height:240px"></canvas>';
 host.appendChild(el);thEl('thRefresh').onclick=()=>thRefresh();thEl('thRun').onclick=()=>void thRun();thEl('thCancel').onclick=()=>thInvalidate(thUi('Cancelled','Cancelado'));
 for(const id of ['thCase','thRegion'])thEl(id).onchange=()=>thRefresh(id==='thCase'?'regions':'fields');
 thEl('thTemp').onchange=()=>thRefresh('fields');
 for(const id of ['thPhase','thRole','thLimit','thFrom','thTo','thBand','thBox'])thEl(id).addEventListener('input',()=>thInvalidate(thUi('Inputs changed; rerun','Parámetros cambiados; vuelve a calcular')));
 for(const [id,kind] of [['thJson','json'],['thCsv','csv'],['thMap','map']])thEl(id).onclick=()=>thExport(kind);
 thEl('thProjection').onchange=()=>{if(thReport)thDraw(thReport)};
 el.addEventListener('toggle',()=>{if(el.open){if(thReport)thDraw(thReport);else if(!thEl('thCase').value)thRefresh()}});
 window.addEventListener('resize',()=>{if(el.open&&thReport)thDraw(thReport)});
 thRefresh()
}
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',thInstall,{once:true});else thInstall()}
