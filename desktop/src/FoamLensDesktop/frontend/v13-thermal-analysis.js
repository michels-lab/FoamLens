/* FoamLens Desktop v1.3.0 — general thermal analysis. */

/* FOAMLENS_THERMAL_ANALYSIS_CORE_START */
function thPhysicalNumber(raw){
  // Missing thermal fields or coordinates are not physically measured zero.
  if(typeof raw==='number')return Number.isFinite(raw)?raw:NaN;
  if(typeof raw!=='string'||!raw.trim())return NaN;
  const value=Number(raw);return Number.isFinite(value)?value:NaN
}
function thPairs(x,y){
  const out=[];for(let i=0;i<Math.min(x?.length||0,y?.length||0);i++){const xx=thPhysicalNumber(x[i]),yy=thPhysicalNumber(y[i]);if(Number.isFinite(xx)&&Number.isFinite(yy))out.push([xx,yy])}
  out.sort((a,b)=>a[0]-b[0]);const d=[];for(const p of out){if(d.length&&d.at(-1)[0]===p[0])d[d.length-1]=p;else d.push(p)}return d
}
function thDerivative(x,y){
  const p=thPairs(x,y),xx=p.map(q=>q[0]),out=new Array(p.length).fill(NaN),factor=1;
  if(p.length<2||!Number.isFinite(factor))return{x:xx,y:out};
  // Interior: derivative of the local quadratic on the actual unequal grid.
  // Endpoints retain the documented one-sided secant (two samples).
  for(let i=0;i<p.length;i++){
    const l=i>0?p[i][0]-p[i-1][0]:0,r=i+1<p.length?p[i+1][0]-p[i][0]:0;
    const dl=l>0?(p[i][1]-p[i-1][1])/l:NaN,dr=r>0?(p[i+1][1]-p[i][1])/r:NaN;
    const scale=Math.max(l,r),ll=l/scale,rr=r/scale;
    const v=i===0?dr:i===p.length-1?dl:dl*(rr/(ll+rr))+dr*(ll/(ll+rr));
    out[i]=Number.isFinite(v*factor)?v*factor:NaN
  }
  return{x:xx,y:out}
}
function thIntegral(x,y){
  const p=thPairs(x,y);let a=0;for(let i=1;i<p.length;i++){const dx=p[i][0]-p[i-1][0];if(dx>0)a+=.5*(p[i-1][1]+p[i][1])*dx}return a
}
function thWeightedStats(x,y){
  const p=thPairs(x,y);if(!p.length)return{count:0,min:NaN,max:NaN,mean:NaN,rms:NaN,span:NaN};
  let min=Infinity,max=-Infinity,scale=0;for(const [,v] of p){min=Math.min(min,v);max=Math.max(max,v);scale=Math.max(scale,Math.abs(v))}
  const span=p.at(-1)[0]-p[0][0];
  if(p.length===1||scale===0)return{count:p.length,min,max,mean:p[0][1],rms:Math.abs(p[0][1]),span};
  if(!Number.isFinite(span)||span<=0)return{count:p.length,min,max,mean:NaN,rms:NaN,span};
  let mean=0,square=0,mc=0,sc=0;
  for(let i=1;i<p.length;i++){
    const w=(p[i][0]-p[i-1][0])/span,a=p[i-1][1]/scale,b=p[i][1]/scale;
    // Exact mean and mean square of the piecewise-linear measured signal.
    const m=w*(a+b)/2-mc,mt=mean+m;mc=(mt-mean)-m;mean=mt;
    const s=w*(a*a+a*b+b*b)/3-sc,st=square+s;sc=(st-square)-s;square=st
  }
  return{count:p.length,min,max,mean:scale*Math.max(-1,Math.min(1,mean)),rms:scale*Math.sqrt(Math.max(0,Math.min(1,square))),span}
}
function thIntervals(x,values,epsilon=0){
  const out=[];let start=null,last=null;
  for(let i=0;i<Math.min(x?.length||0,values?.length||0);i++){const xx=thPhysicalNumber(x[i]),v=thPhysicalNumber(values[i]),on=Number.isFinite(xx)&&Number.isFinite(v)&&v>epsilon;if(on&&start==null)start=xx;if(on)last=xx;if(!on&&start!=null){out.push({start,end:last??start});start=null;last=null}}
  if(start!=null)out.push({start,end:last??start});return out
}
function thAnalyzeTemperature(t,T,epsilon=1e-12){
  const p=thPairs(t,T),tt=p.map(q=>q[0]),temp=p.map(q=>q[1]),d=thDerivative(tt,temp).y,cooling=d.map(v=>Number.isFinite(v)?Math.max(-v,0):NaN),heating=d.map(v=>Number.isFinite(v)?Math.max(v,0):NaN);
  let coolingIntegral=0,heatingIntegral=0;for(let i=1;i<temp.length;i++){const delta=temp[i]-temp[i-1];coolingIntegral+=Math.max(-delta,0);heatingIntegral+=Math.max(delta,0)}
  const s=thWeightedStats(tt,temp);
  return{t:tt,temperature:temp,dTdt:d,coolingRate:cooling,heatingRate:heating,statistics:s,coolingIntegral,heatingIntegral,amountMethod:'piecewise-linear measured increments',coolingIntervals:thIntervals(tt,cooling,epsilon),heatingIntervals:thIntervals(tt,heating,epsilon)}
}
function thRoleStatement(role){
  const m={
    temperature:'Temperature signal. Cooling/heating rates are physical-time derivatives.',
    thermalGradient:'Thermal gradient. Direction/sign interpretation depends on the selected coordinate or component.',
    heatFlux:'Heat flux. This is not energy unless integrated over area and time with compatible metadata.',
    energyFlux:'Energy flux. This is not total energy unless the selected data and integration define it.',
    sensibleEnthalpy:'Sensible enthalpy contribution only; do not label it total energy.',
    latentHeat:'Latent-heat contribution only; it is kept separate from sensible energy unless explicitly combined.',
    boundaryPower:'Boundary/interface power. Sign convention must come from the source/output definition.',
    userDefined:'User-defined thermal quantity; FoamLens applies descriptive statistics only.'
  };return m[role]||m.userDefined
}
/* FOAMLENS_THERMAL_ANALYSIS_CORE_END */

function thRoleStatementUi(role){
  if(!diagEs())return thRoleStatement(role);
  const m={
    temperature:'Señal de temperatura. Las tasas de enfriamiento/calentamiento son derivadas respecto al tiempo físico.',
    thermalGradient:'Gradiente térmico. La interpretación de dirección/signo depende de la coordenada o componente seleccionada.',
    heatFlux:'Flujo de calor. No es energía salvo que se integre sobre área y tiempo con metadata compatible.',
    energyFlux:'Flujo de energía. No es energía total salvo que los datos seleccionados y la integración la definan.',
    sensibleEnthalpy:'Solo contribución de entalpía sensible; no se etiqueta como energía total.',
    latentHeat:'Solo contribución de calor latente; se mantiene separada de la energía sensible salvo que se combinen explícitamente.',
    boundaryPower:'Potencia de frontera/interfaz. La convención de signo debe provenir de la definición de la fuente/salida.',
    userDefined:'Cantidad térmica definida por el usuario; FoamLens aplica únicamente estadísticas descriptivas.'
  };return m[role]||m.userDefined
}

function thSources(){
  return (typeof series!=='undefined'&&Array.isArray(series)?series:[]).filter(s=>{try{const d=datasetTypeOf(s);return(d==='timeseries'||d==='profile')&&thPairs(s.t,s.y).length>=2&&(typeof seriesMatchesGlobalContext!=='function'||seriesMatchesGlobalContext(s))}catch{return false}})
}
function thId(s,i){return String(s?.id??i)}
function thLabel(s){try{return taSeriesLabel(s)}catch{return String(s?.name||s?.field?.display||s?.field?.canonical||'Series')}}
function thFmt(v){const n=thPhysicalNumber(v);return Number.isFinite(n)?n.toLocaleString(undefined,{maximumSignificantDigits:7}):'—'}
function thSelected(){const src=thSources(),id=document.getElementById('thSource')?.value;return src.find((s,i)=>thId(s,i)===String(id))}
function thRole(){return document.getElementById('thRole')?.value||'userDefined'}
function thAddRate(base,name,t,y,kind,formula){
  const baseUnit=String(base?.field?.unit||base?.unit||''),unit=baseUnit&&baseUnit!=='-'?baseUnit+'/s':'1/s',baseDim=String(base?.field?.dimensions||base?.dimensions||''),dimensions=typeof paDimensionsShiftTime==='function'?paDimensionsShiftTime(baseDim,-1):baseDim;
  const d={...base,id:'th_'+Date.now()+'_'+Math.random().toString(36).slice(2,7),name,label:name,t:t.slice(),y:y.slice(),derived:true,derivedKind:kind,sourceKind:'derived',sourcePath:'FoamLens thermal analysis',visible:true,hidden:false,checked:true,enabled:true,field:{...(base?.field||{}),canonical:'derived:'+name,raw:name,name,displayName:name,unit,dimensions},unit,dimensions,physicalAnalysis:{operation:kind,formula,source:thLabel(base),noRecalescenceInference:true,noTotalEnergyInference:true}};
  series.push(d);return d
}
function thRun(){
  const s=thSelected(),role=thRole(),status=document.getElementById('thStatus'),out=document.getElementById('thResult');if(!status||!out)return;if(!s){flSetIssue(status,'selection-missing',{analysis:'Thermal Analysis'});return}flClearIssue(status);
  const dtype=datasetTypeOf(s),unit=String(s?.field?.unit||s?.unit||''),stats=thWeightedStats(s.t,s.y),statement=thRoleStatementUi(role),rows=[[flUi('Role','Rol'),role],[flUi('Min / Max','Mín. / Máx.'),thFmt(stats.min)+' / '+thFmt(stats.max)+' '+unit],[flUi('Weighted mean','Media ponderada'),thFmt(stats.mean)+' '+unit],[flUi('Weighted RMS','RMS ponderado'),thFmt(stats.rms)+' '+unit]];
  let temperature=null;
  if(role==='temperature'&&dtype==='timeseries'){
    temperature=thAnalyzeTemperature(s.t,s.y,Math.max(0,Number(document.getElementById('thEpsilon')?.value)||0));
    rows.push([flUi('Cooling intervals','Intervalos de enfriamiento'),temperature.coolingIntervals.length?temperature.coolingIntervals.map(x=>thFmt(x.start)+'–'+thFmt(x.end)+' s').join(', '):'—']);
    rows.push([flUi('Heating intervals','Intervalos de calentamiento'),temperature.heatingIntervals.length?temperature.heatingIntervals.map(x=>thFmt(x.start)+'–'+thFmt(x.end)+' s').join(', '):'—']);
  }
  window.FoamLensLastThermalAnalysis={sourceId:s.id??null,source:thLabel(s),caseId:s.caseId??null,caseName:s.caseName||caseById(s.caseId)?.name||'',region:typeof seriesRegion==='function'?seriesRegion(s):'',datasetType:dtype,role,unit,dimensions:s?.field?.dimensions||s?.dimensions||'',statement,statistics:stats,temperature};
  status.textContent=statement+(role==='temperature'&&dtype!=='timeseries'?flUi(' Cooling/heating rates require a temporal temperature signal.',' Las tasas de enfriamiento/calentamiento requieren una señal temporal de temperatura.'):'');
  out.innerHTML='<div class="dataCatalogTableWrap"><table class="dataCatalogTable" style="min-width:0"><tbody>'+rows.map(r=>'<tr><th>'+r[0]+'</th><td>'+r[1]+'</td></tr>').join('')+'</tbody></table></div>'
}
function thCreateRates(){
  const s=thSelected();if(!s){flSetIssue('thStatus','selection-missing',{analysis:'Thermal Analysis'});return}if(thRole()!=='temperature'||datasetTypeOf(s)!=='timeseries'){flSetIssue('thStatus','Cooling/heating rates require a temporal temperature signal.',{field:s?.field?.canonical||'',analysis:'Thermal Analysis'});return}flClearIssue('thStatus');
  const a=thAnalyzeTemperature(s.t,s.y,Math.max(0,Number(document.getElementById('thEpsilon')?.value)||0));series=series.filter(x=>x.thermalSourceId!==s.id);
  const c=thAddRate(s,flUi('Cooling Rate: ','Tasa de enfriamiento: ')+thLabel(s),a.t,a.coolingRate,'thermal-cooling-rate','max(−dT/dt,0)');c.thermalSourceId=s.id;
  const h=thAddRate(s,flUi('Heating Rate: ','Tasa de calentamiento: ')+thLabel(s),a.t,a.heatingRate,'thermal-heating-rate','max(dT/dt,0)');h.thermalSourceId=s.id;activeId=c.id;
  try{refreshDatasetControls();renderList();updateMeta();if(activeAppMode==='field')draw()}catch{}
}
function thExport(){
  const p=window.FoamLensLastThermalAnalysis;if(!p){flSetIssue('thStatus','analysis-result-missing',{analysis:'Thermal Analysis'});return}downloadText('FoamLens_thermal_analysis.json',JSON.stringify({generatedBy:flBuildIdentity(),analysis:'thermal-signal-analysis',...p},null,2),'application/json')
}
function thRefresh(){
  const src=thSources(),box=document.getElementById('thTools'),sel=document.getElementById('thSource');if(box)box.style.display='';try{refreshGeneralAnalysisHost()}catch{}if(!sel)return;const old=sel.value;
  sel.innerHTML=src.map((s,i)=>`<option value="${thId(s,i).replace(/"/g,'&quot;')}">${thLabel(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')}</option>`).join('')||'<option value="">—</option>';if([...sel.options].some(o=>o.value===old))sel.value=old;
  if(!src.length)flSetIssue('thStatus','analysis-source-missing',{analysis:'Thermal Analysis',expected:'Compatible thermal temporal or spatial signal'});
  else flClearIssue('thStatus')
}
function thBuildUi(){
  if(document.getElementById('thTools'))return;const host=document.getElementById('generalAnalysisModules');if(!host)return;const box=document.createElement('div');box.id='thTools';box.className='detailBlock';box.style.marginTop='10px';
  box.innerHTML=`<div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b data-fl-en="Thermal Analysis" data-fl-es="Análisis térmico">Thermal Analysis</b><span class="badge" data-fl-en="explicit role" data-fl-es="rol explícito">explicit role</span></div>
  <div class="smallnote" style="margin-top:5px" data-fl-en="Select the thermal quantity and its role explicitly. FoamLens keeps temperature, gradients, fluxes, sensible enthalpy, latent heat, and boundary/interface power conceptually separate." data-fl-es="Selecciona explícitamente la cantidad térmica y su rol. FoamLens mantiene separados conceptualmente temperatura, gradientes, flujos, entalpía sensible, calor latente y potencia de frontera/interfaz.">Select the thermal quantity and its role explicitly.</div>
  <div class="field" style="margin-top:8px"><label data-fl-en="Thermal signal" data-fl-es="Señal térmica">Thermal signal</label><select id="thSource"></select></div>
  <div class="row2"><div class="field"><label data-fl-en="Interpret as" data-fl-es="Interpretar como">Interpret as</label><select id="thRole"><option value="temperature" data-fl-en="Temperature" data-fl-es="Temperatura">Temperature</option><option value="thermalGradient" data-fl-en="Thermal gradient" data-fl-es="Gradiente térmico">Thermal gradient</option><option value="heatFlux" data-fl-en="Heat flux" data-fl-es="Flujo de calor">Heat flux</option><option value="energyFlux" data-fl-en="Energy flux" data-fl-es="Flujo de energía">Energy flux</option><option value="sensibleEnthalpy" data-fl-en="Sensible enthalpy" data-fl-es="Entalpía sensible">Sensible enthalpy</option><option value="latentHeat" data-fl-en="Latent heat" data-fl-es="Calor latente">Latent heat</option><option value="boundaryPower" data-fl-en="Boundary / interface power" data-fl-es="Potencia de frontera / interfaz">Boundary / interface power</option><option value="userDefined" selected data-fl-en="User defined" data-fl-es="Definido por el usuario">User defined</option></select></div><div class="field"><label data-fl-en="Rate epsilon" data-fl-es="Epsilon de tasa">Rate epsilon</label><input id="thEpsilon" type="number" min="0" step="any" value="1e-12"></div></div>
  <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn primary" id="thRun" type="button" data-fl-en="Analyze thermal signal" data-fl-es="Analizar señal térmica">Analyze thermal signal</button><button class="btn" id="thCreateRates" type="button" data-fl-en="Create cooling + heating rates" data-fl-es="Crear tasas de enfriamiento + calentamiento">Create cooling + heating rates</button><button class="btn" id="thExport" type="button" data-fl-en="Export summary JSON" data-fl-es="Exportar resumen JSON">Export summary JSON</button></div>
  <div class="smallnote" id="thStatus" style="margin-top:7px"></div><div id="thResult" style="margin-top:8px"></div>`;
  host.appendChild(box);flApplyBilingualText(box);document.getElementById('thRun').onclick=thRun;document.getElementById('thCreateRates').onclick=thCreateRates;document.getElementById('thExport').onclick=thExport;document.getElementById('thRole').onchange=()=>{document.getElementById('thCreateRates').disabled=thRole()!=='temperature'};thRefresh()
}
function thInit(){
  thBuildUi();try{const previous=refreshDatasetControls;refreshDatasetControls=function(...args){const x=previous.apply(this,args);setTimeout(thRefresh,0);return x}}catch{}
  document.addEventListener('foamlens-language-change',()=>{const box=document.getElementById('thTools');if(box)flApplyBilingualText(box);if(window.FoamLensLastThermalAnalysis)thRun();else thRefresh()});
  window.FoamLensThermalAnalysis={thPairs,thDerivative,thIntegral,thWeightedStats,thIntervals,thAnalyzeTemperature,thRoleStatement}
}
thInit();
