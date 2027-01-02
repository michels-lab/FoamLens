/* FoamLens Granada #152 — physically mapped thermocouple/source-backed validation.
 * Companion to v14 experimental validation and native OpenFOAM 3D probe history.
 * No synthetic probe temperatures, nearest-cell-as-inside, or automatic recalescence labels.
 */
/* FOAMLENS_TC_MAPPING_CORE_START */
function tcNumber(v){
  if(typeof v==='number')return Number.isFinite(v)?v:NaN;
  if(typeof v!=='string'||!v.trim()||!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(v.trim()))return NaN;
  const n=Number(v);return Number.isFinite(n)?n:NaN
}
function tcLengthScale(u){const v=String(u||'').trim();return v==='m'?1:v==='mm'?.001:v==='cm'?.01:null}
function tcTimeScale(unit){
  const factors={s:1,ms:.001,min:60,h:3600};
  return typeof unit==='string'&&Object.hasOwn(factors,unit)?factors[unit]:null
}
function tcTemperatureDimensions(raw){
  if(typeof raw!=='string')return false;
  const match=raw.trim().match(/^\[([^\[\]]+)\]$/);
  if(!match)return false;
  const nums=match[1].trim().split(/\s+/).map(tcNumber);
  return nums.length===7&&nums.every((n,i)=>n===(i===3?1:0))
}
function tcDenseXYZ(v){return Array.isArray(v)&&v.length===3&&[0,1,2].every(i=>Number.isFinite(v[i]))}
function tcXYZ(input,unit){
  const k=tcLengthScale(unit),v=Array.isArray(input)?input:[],n=[0,1,2].map(i=>tcNumber(v[i]));
  return k&&v.length===3&&tcDenseXYZ(n)?n.map(x=>x*k):null
}
function tcTempUnit(u){
  const v=String(u||'').trim().toLowerCase();
  if(['k','kelvin'].includes(v))return{unit:'K',offset:0};
  if(['c','°c','℃','degc','celsius'].includes(v))return{unit:'K',offset:273.15};
  return null
}
function tcCaseId(v){
  if(typeof v!=='number'&&typeof v!=='string')return null;
  const raw=String(v).trim();
  if(!/^[+-]?(?:0|[1-9]\d*)$/.test(raw))return null;
  const n=Number(raw);return Number.isSafeInteger(n)?n:null
}
function tcProbeIdentity(s){
  const key=s?.fieldHistoryKey;
  if(typeof key!=='string'||s.sourcePath!=='derived:'+key)return null;
  if(key.startsWith('[')){
    try{
      const p=JSON.parse(key);
      if(!Array.isArray(p)||p.length!==7||p[0]!=='field3d-probe-history'||JSON.stringify(p)!==key||
        p.slice(1,6).some(v=>typeof v!=='string'||!v.trim())||!tcDenseXYZ(p[6]))return null;
      const group=JSON.parse(p[3]);
      if(!Array.isArray(group)||group.length!==3||group.some(v=>typeof v!=='string'||!v.trim())||JSON.stringify(group)!==p[3])return null;
      return {format:'exact-json',caseId:tcCaseId(p[1]),region:p[2],field:group[0],storage:group[1],kind:group[2],component:p[4],probe:p[5],point:p[6]}
    }catch{return null}
  }
  const p=key.split('|');
  if(p.length!==7||p[0]!=='field3d-probe-history'||!p[2]||!p[3]||!p[4]||!p[5])return null;
  const point=p[6].split(',').map(tcNumber);
  if(!tcDenseXYZ(point))return null;
  return {format:'legacy-rounded',caseId:tcCaseId(p[1]),region:p[2],field:p[3],component:p[4],probe:p[5],point}
}
function tcNativeHistoryEvidence(s,identity){
  const e=s?.fieldHistoryEvidence;
  if(identity.format!=='exact-json')return null;
  if(!e||e.schema!=='foamlens/field-history-evidence/1'||tcCaseId(e.caseId)!==identity.caseId||e.region!==identity.region||
    e.field!==identity.field||e.storage!==identity.storage||e.fieldKind!==identity.kind||e.component!==identity.component||
    e.sourceKind!=='probe'||e.temporalInterpolation!==false||e.verifiedDimensions!==true||
    !tcTemperatureDimensions(e.dimensions)||!tcTemperatureDimensions(s.field?.dimensions)||
    e.aggregation!=='nearest-source-element'||e.spatialSampling?.method!=='nearest-source-element'||
    e.spatialSampling?.coordinateReference!=='native-openfoam-mesh'||!tcDenseXYZ(e.probePoint)||
    !e.probePoint.every((v,i)=>v===identity.point[i])||
    !Number.isFinite(e.maxNearestElementDistance)||e.maxNearestElementDistance<0||
    !Array.isArray(s.t)||!Number.isSafeInteger(e.originalTimeCount)||e.originalTimeCount!==s.t.length||
    e.finiteSampleCount!==s.t.length||e.omittedTimeCount!==0||
    e.originalFirstTime!==tcNumber(s.t[0])||e.sampleFirstTime!==tcNumber(s.t[0])||
    e.originalLastTime!==tcNumber(s.t.at(-1))||e.sampleLastTime!==tcNumber(s.t.at(-1)))return null;
  return {method:e.spatialSampling.method,coordinateReference:e.spatialSampling.coordinateReference,
    field:identity.field,storage:identity.storage,kind:identity.kind,component:identity.component,
    maxNearestElementDistanceM:e.maxNearestElementDistance,originalTimeCount:e.originalTimeCount,
    finiteSampleCount:e.finiteSampleCount,omittedTimeCount:e.omittedTimeCount}
}
function tcProbeSourceConsistent(s){
  const identity=tcProbeIdentity(s),id=tcCaseId(s?.caseId),actual=tcProbePoint(s);
  if(!identity||id===null||identity.caseId!==id||identity.region!==tcRegion(s)||!actual)return false;
  if(identity.format==='exact-json')return actual.every((v,i)=>v===identity.point[i])&&!!tcNativeHistoryEvidence(s,identity);
  // Historical generator encoded XYZ at eight significant digits; do not
  // misrepresent it as the current exact source/association evidence.
  return actual.every((v,i)=>Number(v.toPrecision(8))===identity.point[i])
}
function tcRegion(s){
  if(typeof s?.region==='string'&&s.region.trim())return s.region.trim();
  return tcProbeIdentity(s)?.region||''
}
function tcFamily(s){
  const p=tcProbeIdentity(s);
  return p?JSON.stringify([p.format,p.field,p.storage??null,p.kind??null,p.component]):''
}
function tcProbePoint(s){return tcXYZ(s?.probePoint,'m')}
function tcContainmentEvidence(loc,point){
 return loc?.verified===true&&loc.status==='contained'&&Number.isSafeInteger(loc.cellId)&&loc.cellId>=0&&tcDenseXYZ(loc.pointM)&&tcDenseXYZ(point)&&loc.pointM.every((v,i)=>v===point[i])
}
function tcSeriesComplete(t,y){
  if(!Array.isArray(t)||!Array.isArray(y)||t.length!==y.length||t.length<2)return false;
  let previous=-Infinity;
  for(let i=0;i<t.length;i++){
    const time=tcNumber(t[i]),value=tcNumber(y[i]);
    if(!Number.isFinite(time)||!Number.isFinite(value)||time<=previous)return false;
    previous=time
  }
  return true
}
function tcSeriesPairs(t,y){
  if(!tcSeriesComplete(t,y))return null;
  return t.map((time,i)=>[tcNumber(time),tcNumber(y[i])])
}
function tcIndex(value,length){
  if(typeof value!=='string'||!/^(?:0|[1-9]\d*)$/.test(value))return null;
  const index=Number(value);return Number.isSafeInteger(index)&&index<length?index:null
}
function tcPointKey(s){const identity=tcProbeIdentity(s);return identity?JSON.stringify(identity.point):''}
function tcSameSeries(a,b){
  const au=tcTempUnit(a.field?.unit),bu=tcTempUnit(b.field?.unit);
  return !!au&&!!bu&&au.offset===bu.offset&&tcSeriesComplete(a.t,a.y)&&tcSeriesComplete(b.t,b.y)&&
    a.t.length===b.t.length&&a.t.every((t,i)=>tcNumber(t)===tcNumber(b.t[i])&&tcNumber(a.y[i])===tcNumber(b.y[i]))
}
function tcSensitivityPool(baseSim,all,config){
  const radius=tcNumber(config.sensitivityRadiusM),mapped=tcXYZ(config.targetXYZ,config.coordinateUnit);
  if(!mapped||!Number.isFinite(radius)||radius<=0)return [];
  const primary=tcProbePoint(baseSim),family=tcFamily(baseSim);
  if(!primary)return [];
  return [...new Set(all||[])].filter(s=>{
    if(s===baseSim||!tcProbeSourceConsistent(s)||tcCaseId(s.caseId)!==tcCaseId(baseSim.caseId)||
      tcRegion(s)!==config.region||tcFamily(s)!==family)return false;
    const pos=tcProbePoint(s),d=Math.hypot(...pos.map((v,i)=>v-mapped[i]));
    return tcPointKey(s)!==tcPointKey(baseSim)&&!pos.every((v,i)=>v===primary[i])&&d<=radius
  })
}
function tcSampleMetadata(s,experimental=false){
  return JSON.stringify(experimental?[s.fileName,s.unit,s.timeUnit===undefined?'s':s.timeUnit,s.timeColumn,s.temperatureColumn]:
    [s.caseId,s.caseName,tcRegion(s),s.sourcePath,s.fieldHistoryKey,s.probePoint,s.probe,s.field?.unit,s.field?.dimensions,s.field?.canonical,s.field?.original,s.fieldHistoryEvidence])
}
// Compact, exact numeric snapshots of only the evidence actually in scope.
// No arbitrary cap; fail closed if resources cannot retain source identity.
function tcSampleBinding(s,experimental=false){
  if(!tcSeriesComplete(s?.t,s?.y))return null;
  return {source:s,experimental,metadata:tcSampleMetadata(s,experimental),
    times:Float64Array.from(s.t,tcNumber),values:Float64Array.from(s.y,tcNumber)}
}
function tcBindingCurrent(binding,s){
  if(!binding||!s||tcSampleMetadata(s,binding.experimental)!==binding.metadata||
    !Array.isArray(s.t)||!Array.isArray(s.y)||s.t.length!==binding.times.length||s.y.length!==binding.values.length)return false;
  for(let i=0;i<s.t.length;i++){
    if(tcNumber(s.t[i])!==binding.times[i]||tcNumber(s.y[i])!==binding.values[i])return false
  }
  return true
}
function tcLocate(mesh,xyz,contains,nearby){
  const error=(status,reason)=>({status,reason,cellId:null,centerDistanceM:null,pointM:xyz||null,verified:false});
  if(!mesh||!tcDenseXYZ(xyz))return error('unavailable','No verified 3D mesh and physical XYZ');
  const lo=mesh.boundsMin,hi=mesh.boundsMax;
  if(!lo||!hi||lo.length!==3||hi.length!==3||![...lo,...hi].every(Number.isFinite)||[0,1,2].some(i=>lo[i]>hi[i]))
    return error('unavailable','Mesh bounds not available');
  if(xyz.some((v,i)=>v<lo[i]||v>hi[i]))return error('outside-bounds','XYZ outside source mesh bounding box');
  if(typeof contains!=='function'||!mesh.owners?.length||!mesh.faceOffsets?.length||!Number.isSafeInteger(mesh.cellCount)||mesh.cellCount<=0)
    return error('unverified','Bounding box is not a cell containment test; face topology not available');
  // Only a proven containing polyhedral cell can be used; nearest center alone is insufficient.
  const n=mesh.cellCount;
  const candidates=typeof nearby==='function'?nearby(xyz):null;
  const list=Array.isArray(candidates)&&candidates.length?candidates:(n<=10000?Array.from({length:n},(_,i)=>i):[]);
  if(!list.length)return error('unverified','Cell search exhausted or incomplete; cannot prove membership');
  const actual=[];
  for(const i of new Set(list)){
    if(!Number.isInteger(i)||i<0||i>=n||!contains(mesh,i,xyz))continue;
    const centers=mesh.cellCenters||[],pos=[0,1,2].map(j=>tcNumber(centers[3*i+j]));
    actual.push({cellId:i,dist:pos.every(Number.isFinite)?Math.hypot(...pos.map((v,k)=>v-xyz[k])):null});
  }
  if(!actual.length)return error('unverified','No containing cell identified; point may lie in a cavity or outside the physical region');
  actual.sort((a,b)=>(a.dist??Infinity)-(b.dist??Infinity)||a.cellId-b.cellId);
  return{status:'contained',reason:'OpenFOAM cell polyhedron face containment passed',
    cellId:actual[0].cellId,centerDistanceM:actual[0].dist,pointM:xyz,verified:true,
    touchingCells:actual.length}
}
function tcInterpolate(p,t){
  if(p.length<2||t<p[0][0]||t>p.at(-1)[0])return null;
  let l=0,r=p.length-1;
  while(l<=r){
    const m=l+Math.floor((r-l)/2);
    if(p[m][0]===t)
      return{value:p[m][1],method:'source-time'};
    if(p[m][0]<t)l=m+1;else r=m-1
  }
  if(l<=0||l>=p.length)return null;
  const a=p[l-1],b=p[l],span=b[0]-a[0];
  const w=Number.isFinite(span)?(t-a[0])/span:(t/2-a[0]/2)/(b[0]/2-a[0]/2);
  const value=a[1]*(1-w)+b[1]*w;
  return Number.isFinite(value)&&w>=0&&w<=1?{value,method:'linear-time'}:null
}

// Incremental import reuses the shared CSV delimiter/number grammar.
function tcExperimentParser({detect,split,number}){
 let pending='',lineNo=0,sample=[],table=null,done=false;
 const validQuote=(raw,delimiter)=>{
   if(delimiter==='whitespace')return true;
   let quote='',start=true,after=false;
   for(let i=0;i<raw.length;i++){
     const c=raw[i];
     if(quote){if(c===quote){if(raw[i+1]===quote)i++;else{quote='';after=true}}continue}
     if(c===delimiter){start=true;after=false;continue}
     if(/\s/.test(c))continue;
     if(after)return false;
     if((c==='"'||c==="'")&&start){quote=c;start=false;continue}
     if(c==='"'||c==="'")return false;
     start=false
   }
   return !quote
 };
 const consume=(raw,line)=>{
   if(!validQuote(raw,table.delimiter))throw Error('Invalid quoting on experimental row '+line);
   const tokens=split(raw,table.delimiter);
   if(tokens.length!==table.headers.length)throw Error('Experimental row '+line+' has inconsistent column count');
   const values=tokens.map(v=>number(v,table.delimiter));
   if(values.filter(Number.isFinite).length<2)throw Error('Experimental row '+line+' has fewer than two numeric samples');
   table.rows.push(values)
 };
 const initialize=()=>{
   if(!sample.length)throw Error('Empty experimental measurement table');
   const delimiter=detect(sample.map(v=>v.raw)),first=split(sample[0].raw,delimiter),nums=first.map(v=>number(v,delimiter));
   if(first.length<2||!validQuote(sample[0].raw,delimiter))throw Error('Invalid experimental header or first row');
   const hasHeader=nums.filter(Number.isFinite).length<Math.max(2,Math.ceil(first.length*.6));
   if(hasHeader&&nums.some(Number.isFinite))throw Error('Ambiguous first experimental row: use explicit text column headers or numeric data');
   const headers=(hasHeader?first:first.map((_,i)=>'Column '+(i+1))).map((x,i)=>String(x||('Column '+(i+1))).trim());
   table={delimiter,headers,rows:[],hasHeader};
   for(let i=hasHeader?1:0;i<sample.length;i++)consume(sample[i].raw,sample[i].line);
   sample=[]
 };
 const line=raw=>{
   lineNo++;if(lineNo===1)raw=raw.replace(/^\uFEFF/,'');
   raw=raw.replace(/\r$/,'');if(!raw.trim()||/^\s*#/.test(raw))return;
   if(!table){sample.push({raw,line:lineNo});if(sample.length>=12)initialize()}
   else consume(raw,lineNo)
 };
 return {
   feed(chunk){if(done||typeof chunk!=='string')throw Error('Invalid experimental parser state');
     const lines=(pending+chunk).split('\n');pending=lines.pop();for(const raw of lines)line(raw)
   },
   finish(){if(done)throw Error('Experimental parser already finished');done=true;
     if(pending.length)line(pending);pending='';if(!table)initialize();
     if(table.rows.length<2)throw Error('At least two experimental samples required');
     return {table,rawRows:table.rows.length}
   }
 }
}
async function tcReadExperimentFile(file,deps,{cancelled=()=>false,progress=()=>{},chunkBytes=1024*1024}={}){
 if(!file||!Number.isSafeInteger(file.size)||file.size<=0||!Number.isSafeInteger(chunkBytes)||chunkBytes<1)throw Error('Invalid experimental file');
 const parser=tcExperimentParser(deps),decoder=new TextDecoder('utf-8',{fatal:true});
 for(let from=0;from<file.size;){
   if(cancelled())throw Error('Experimental import cancelled');
   const end=Math.min(file.size,from+chunkBytes),bytes=await file.slice(from,end).arrayBuffer();
   if(cancelled())throw Error('Experimental import cancelled');
   if(bytes.byteLength!==end-from)throw Error('Experimental file changed while reading');
   parser.feed(decoder.decode(bytes,{stream:true}));from=end;progress(from,file.size)
 }
 if(cancelled())throw Error('Experimental import cancelled');
 parser.feed(decoder.decode());return {...parser.finish(),fileName:String(file.name||'')}
}
function tcUnionTimes(a,b,start,end){
 let i=0,j=0;while(i<a.length&&a[i][0]<=start)i++;while(j<b.length&&b[j][0]<=start)j++;
 const out=[start];
 while(i<a.length||j<b.length){
   const x=i<a.length?a[i][0]:Infinity,y=j<b.length?b[j][0]:Infinity,v=Math.min(x,y);
   if(v>=end)break;
   if(v>out.at(-1))out.push(v);
   if(x===v)i++;if(y===v)j++
 }
 out.push(end);return out
}
// Exact integral of piecewise linear curves on the union of source knots.
// Normalize before integration/squaring; the final reported quantities retain
// Kelvin and seconds. Compensated sums preserve small contributions.
function tcAccumulator(){
 let sum=0,correction=0;
 return {add(x){const y=x-correction,t=sum+y;correction=(t-sum)-y;sum=t},value(){return sum}}
}
function tcBoundedScale(x,scale){return Math.max(-1,Math.min(1,x))*scale}
function tcSampleMetrics(rows){
 const scale=rows.reduce((m,r)=>Math.max(m,Math.abs(r.simMinusExpK)),0);
 const bias=tcAccumulator(),abs=tcAccumulator(),sq=tcAccumulator();
 for(const r of rows){const d=scale?r.simMinusExpK/scale:0;bias.add(d/rows.length);abs.add(Math.abs(d)/rows.length);sq.add(d*d/rows.length)}
 return {n:rows.length,mae:tcBoundedScale(abs.value(),scale),bias:tcBoundedScale(bias.value(),scale),rmse:tcBoundedScale(Math.sqrt(Math.max(0,sq.value())),scale),maxAbs:scale}
}
function tcTemporalEvidence(a,b,start,end){
  const durationS=end-start;
  if(!(Number.isFinite(start)&&Number.isFinite(end)&&Number.isFinite(durationS)&&durationS>0))throw Error('Invalid common time interval');
  const times=tcUnionTimes(a,b,start,end);
  const rows=times.map(timeS=>{const x=tcInterpolate(a,timeS,true),y=tcInterpolate(b,timeS,true);if(!x||!y||!Number.isFinite(x.value-y.value))throw Error('Missing or nonfinite temporal overlap');return {timeS,simulationK:x.value,experimentK:y.value,simMinusExpK:x.value-y.value,simulationTimeSource:x.method,experimentTimeSource:y.method}});
  const maxAbs=rows.reduce((m,r)=>Math.max(m,Math.abs(r.simMinusExpK)),0);
  const bias=tcAccumulator(),abs=tcAccumulator(),square=tcAccumulator(),rates=[];
  let rateScale=0;
  for(let i=1;i<rows.length;i++){
    const z=rows[i],p=rows[i-1],h=z.timeS-p.timeS,w=h/durationS;
    const e=maxAbs?p.simMinusExpK/maxAbs:0,d=maxAbs?z.simMinusExpK/maxAbs:0,u=Math.abs(e),v=Math.abs(d);
    bias.add(w*(e+d)/2);abs.add(w*((e>=0&&d>=0||e<=0&&d<=0)?(u+v)/2:(u*u+v*v)/(2*(u+v))));square.add(w*(e*e+e*d+d*d)/3);
    const simulationCoolingKPerS=(p.simulationK-z.simulationK)/h,experimentCoolingKPerS=(p.experimentK-z.experimentK)/h,delta=simulationCoolingKPerS-experimentCoolingKPerS;
    if(![h,w,simulationCoolingKPerS,experimentCoolingKPerS,delta].every(Number.isFinite)||h<=0)throw Error('Nonfinite temporal evidence');
    rateScale=Math.max(rateScale,Math.abs(delta));
    rates.push({fromTimeS:p.timeS,toTimeS:z.timeS,durationS:h,simulationCoolingKPerS,experimentCoolingKPerS,simMinusExpCoolingKPerS:delta});
  }
  const rateAbs=tcAccumulator();
  for(const z of rates)rateAbs.add(rateScale?(z.durationS/durationS)*(Math.abs(z.simMinusExpCoolingKPerS)/rateScale):0);
  const metrics={durationS,knots:rows.length,maeK:tcBoundedScale(abs.value(),maxAbs),biasK:tcBoundedScale(bias.value(),maxAbs),rmseK:tcBoundedScale(Math.sqrt(Math.max(0,square.value())),maxAbs),maxAbsK:maxAbs,
    meanSimulationCoolingKPerS:(rows[0].simulationK-rows.at(-1).simulationK)/durationS,meanExperimentCoolingKPerS:(rows[0].experimentK-rows.at(-1).experimentK)/durationS,
    coolingRateMAEKPerS:tcBoundedScale(rateAbs.value(),rateScale)};
  if(!Object.values(metrics).every(Number.isFinite))throw Error('Nonfinite temporal evidence');
  return {metrics,rows,rates,method:'piecewise linear integration on both original time grids and explicit boundaries; negative interval slope is cooling rate; no extrapolation, smoothing or event identification'};
}
function tcThresholds(raw){
 if(raw==null||raw==='')return [];
 if(typeof raw!=='string')throw Error('Enter explicit Kelvin thresholds');
 if(!raw.trim())return [];
 const v=raw.split(/[,;]/).map(tcNumber);
 if(v.some(x=>!Number.isFinite(x)||x<0)||new Set(v).size!==v.length)throw Error('Unique finite nonnegative Kelvin thresholds required');
 return v.sort((a,b)=>a-b)
}
function tcThresholdEvidence(a,b,levels,start,end){
 const events=[];
 for(const thresholdK of levels)for(const [source,p] of [['simulation',a],['experiment',b]]){
  for(let i=0;i<p.length;i++){
   const [t,v]=p[i];
   if(v===thresholdK){
    const first=i;while(i+1<p.length&&p[i+1][1]===thresholdK)i++;
    const lo=p[first][0],hi=p[i][0];
    if(hi>=start&&lo<=end)events.push({source,thresholdK,status:first===i?'exact-source-level':'exact-source-plateau',direction:null,bracketStartS:lo,bracketEndS:hi,estimatedTimeS:first===i?t:null,windowStartS:Math.max(lo,start),windowEndS:Math.min(hi,end)});
    continue
   }
   if(!i)continue;const [t0,v0]=p[i-1];
   if(!((v0>thresholdK&&v<thresholdK)||(v0<thresholdK&&v>thresholdK)))continue;
   const fraction=(thresholdK-v0)/(v-v0),crossing=t0*(1-fraction)+t*fraction;
   if(crossing>=start&&crossing<=end)events.push({source,thresholdK,status:'strict-crossing-linear-estimate',direction:v<v0?'downward':'upward',bracketStartS:t0,bracketEndS:t,estimatedTimeS:crossing,windowStartS:crossing,windowEndS:crossing})
  }
 }
 return {thresholdsK:levels,events,method:'strict source brackets with linear estimate; exact sample levels and plateaus separately reported, direction unknown; selected common window only',metallurgicalEventsVerified:false}
}
function tcWindowCsv(rows,keys){return [keys.join(','),...rows.map(z=>keys.map(k=>z[k]??'').join(','))].join('\n')+'\n'}
function tcCompare(sim,experimental,settings={}){
  const invalid=reason=>({valid:false,reason,rows:[],metrics:null,noExtrapolation:true});
  if(!sim||!experimental||tcCaseId(sim.caseId)===null)
    return invalid('Simulation case and original experimental record required');
  if(!tcProbeSourceConsistent(sim))
    return invalid('OpenFOAM probe case, region, physical XYZ or derived source identity is inconsistent');
  const simPoint=tcProbePoint(sim),region=tcRegion(sim),family=tcFamily(sim);
  if(!simPoint||!family||!String(region).trim())return invalid('Simulation lacks verified 3D probe XYZ, original family or source region');
  if(!String(settings.region||'').trim()||settings.region!==region||tcCaseId(settings.caseId)===null||tcCaseId(settings.caseId)!==tcCaseId(sim.caseId))
    return invalid('Target region/case does not match the measured source region/case');
  const location=settings.location;
  if(location?.verified!==true||location.status!=='contained'||!Number.isSafeInteger(location.cellId)||location.cellId<0)
    return invalid('Physical XYZ is not mapped to a confirmed OpenFOAM cell');
  const measuredPoint=tcXYZ(settings.targetXYZ,settings.coordinateUnit);
  if(!measuredPoint)return invalid('Thermocouple position/unit invalid');
  if(!tcContainmentEvidence(location,measuredPoint))
    return invalid('Cell containment evidence belongs to a different physical sensor XYZ');
  if(!tcContainmentEvidence(settings.probeLocation,simPoint))
    return invalid('Original 3D probe point is not independently contained in the selected mesh');
  const discrepancy=Math.hypot(...simPoint.map((v,i)=>v-measuredPoint[i]));
  const maxOffset=tcNumber(settings.maxOffsetM);
  if(!Number.isFinite(maxOffset)||maxOffset<0||discrepancy>maxOffset)
    return invalid('Simulation probe is farther from measured thermocouple than the explicit spatial tolerance');
  const sourceK=tcTempUnit(sim.field?.unit),expK=tcTempUnit(experimental.unit);
  if(!sourceK||!expK)return invalid('Temperature source/experiment unit absent or incompatible');
  const dimensions=String(sim.field?.dimensions||'').trim();
  if(dimensions&&!tcTemperatureDimensions(dimensions))
    return invalid('Source dimensional exponents are not thermodynamic temperature');
  const a=tcSeriesPairs(sim.t,sim.y),b=tcSeriesPairs(experimental.t,experimental.y);
  if(!a||!b)return invalid('Time/temperature measurements incomplete, non-finite, unsorted or repeated');
  // Validate ALL source evidence, not only the overlapping reporting window.
  // A spurious -1 K record just outside that window must not be hidden by
  // trimming and then exported as a fully trustworthy sensor comparison.
  if(a.some(([,v])=>v+sourceK.offset<0)||b.some(([,v])=>v+expK.offset<0))
    return invalid('Temperature below absolute zero (0 K) in original simulation or experiment');
  const shift=tcNumber(settings.timeShiftS);
  if(!Number.isFinite(shift))return invalid('Explicit finite experiment time shift required');
  // Existing programmatic records with no time unit retain the documented
  // seconds convention. Newly imported UI data must declare its actual unit.
  const timeUnit=experimental.timeUnit===undefined?'s':experimental.timeUnit,scale=tcTimeScale(timeUnit);
  if(scale===null)return invalid('Explicit experiment time unit (s, ms, min or h) required');
  const seconds=b.map(([t,y])=>[t*scale,y]);
  if(seconds.some(([t],i)=>!Number.isFinite(t)||(t===0&&b[i][0]!==0)||i>0&&t<=seconds[i-1][0]))return invalid('Experiment time conversion loses finite distinct source times');
  const expShifted=seconds.map(([t,y])=>[t+shift,y]);
  if(expShifted.some(([t],i)=>!Number.isFinite(t)||i>0&&t<=expShifted[i-1][0]))return invalid('Shifted experiment times invalid or ambiguous');
  const overlapStart=Math.max(a[0][0],expShifted[0][0]),overlapEnd=Math.min(a.at(-1)[0],expShifted.at(-1)[0]);
  const requestedStart=settings.startTimeS==null||settings.startTimeS===''?null:tcNumber(settings.startTimeS),requestedEnd=settings.endTimeS==null||settings.endTimeS===''?null:tcNumber(settings.endTimeS);
  if(requestedStart!==null&&!Number.isFinite(requestedStart)||requestedEnd!==null&&!Number.isFinite(requestedEnd)||requestedStart!==null&&requestedEnd!==null&&requestedEnd<=requestedStart)return invalid('Invalid explicit physical time window');
  const commonStart=requestedStart??overlapStart,commonEnd=requestedEnd??overlapEnd;
  if(!(commonEnd>commonStart)||commonStart<overlapStart||commonEnd>overlapEnd)
    return invalid('Requested physical-time interval must be entirely inside original shared coverage; extrapolation forbidden');
  const rows=[];
  for(const [t,e] of expShifted){
    if(t<commonStart||t>commonEnd)continue;
    const smp=tcInterpolate(a,t,true);if(!smp)return invalid('Missing simulation interpolation within common physical time');
    const model=smp.value+sourceK.offset,observed=e+expK.offset,delta=model-observed;
    if(![model,observed,delta].every(Number.isFinite))return invalid('Non-finite Kelvin conversion');
    // A temperature below absolute zero is not a physical thermocouple or
    // OpenFOAM temperature measurement. It may indicate a wrong unit, bad
    // sensor calibration, or corrupt data: do not report a plausible RMSE.
    if(model<0||observed<0)return invalid('Temperature below absolute zero (0 K) in original simulation or experiment');
    rows.push({timeS:t,simulationK:model,experimentK:observed,simMinusExpK:delta,
      simulationTimeSource:smp.method})
  }
  if(rows.length<2)return invalid('Fewer than two experimental samples inside common physical time');
  const metrics=tcSampleMetrics(rows);
  let temporal,thresholdEvidence;try{
 const simK=a.map(([t,v])=>[t,v+sourceK.offset]),expKelvin=expShifted.map(([t,v])=>[t,v+expK.offset]);
 temporal=tcTemporalEvidence(simK,expKelvin,commonStart,commonEnd);
 thresholdEvidence=tcThresholdEvidence(simK,expKelvin,tcThresholds(settings.thresholdsK),commonStart,commonEnd)
 }catch(e){return invalid(e.message)}
  return{valid:true,schema:'foamlens/thermocouple-mapping/1',caseId:Number(sim.caseId),region,
    targetXYZm:measuredPoint,simProbeXYZm:simPoint,probeOffsetM:discrepancy,maxOffsetM:maxOffset,
    meshEvidence:{...location},probeCellEvidence:{...settings.probeLocation},sourceEvidence:{path:sim.sourcePath,fieldHistoryKey:sim.fieldHistoryKey,
      originalField:sim.field?.original||'',caseId:sim.caseId,region,probe:sim.probe||null,
      sourceUnit:sim.field?.unit,dimensions:dimensions||null,identityFormat:tcProbeIdentity(sim).format,
      sampling:tcNativeHistoryEvidence(sim,tcProbeIdentity(sim))},
    experimentalEvidence:{fileName:experimental.fileName||'',unit:experimental.unit,
      timeColumn:experimental.timeColumn||'',temperatureColumn:experimental.temperatureColumn||'',
      sourceSamples:b.length,timeUnit,timeScaleToSeconds:scale},settings:{timeShiftS:shift,maxOffsetM:maxOffset,startTimeS:requestedStart,endTimeS:requestedEnd},
    commonTime:{start:commonStart,end:commonEnd},originalOverlap:{start:overlapStart,end:overlapEnd},metrics,rows,temporal,thresholdEvidence,noExtrapolation:true,
    noSpatialInterpolation:true,noAutomaticRecalescenceLabel:true,noCaseMutation:true,
    limitations:[
      'Cell containment confirms only the supplied XYZ in the CURRENT loaded OpenFOAM region mesh, not full physical thermocouple sensor calibration.',
      'Simulation uses an existing field-sampled probe history, not arbitrary new temperatures computed by this comparator. Legacy rounded keys lack current exact source-association and original-frame coverage evidence.',
      'Source probe versus actual sensor displacement and its user-set tolerance remain explicit; this tool does not claim perfect co-location.',
      'Sample metrics use original experimental times inside overlap; temporal metrics integrate piecewise linear curves across both original time grids. Rates are interval slopes, not instantaneous measured derivatives.',
      'Thermal events are observations, not automatically labeled metallurgical recalescence.'
    ]}
}
function tcSensitivity(baseSim,all,experimental,config){
  const root=tcCompare(baseSim,experimental,config);
  return tcSensitivityFromRoot(baseSim,all,experimental,config,root)
}
function tcSensitivityFromRoot(baseSim,all,experimental,config,root){
  if(!root.valid)return{valid:false,reason:root.reason,results:[]};
  const radius=tcNumber(config.sensitivityRadiusM);
  if(!Number.isFinite(radius)||radius<=0)return{valid:true,status:'unavailable',reason:'A positive radius is required',results:[]};
  const mapped=tcXYZ(config.targetXYZ,config.coordinateUnit),results=[],locations=new Map();
  for(const s of tcSensitivityPool(baseSim,all,config)){
    const key=tcPointKey(s);
    if(!locations.has(key))locations.set(key,[]);
    locations.get(key).push(s)
  }
  let ambiguousLocationCount=0,collapsedAliasCount=0;
  for(const group of locations.values()){
    const s=group[0],pos=tcProbePoint(s),d=Math.hypot(...pos.map((v,i)=>v-mapped[i]));
    if(group.length>1){
      if(!group.every(candidate=>tcSameSeries(s,candidate))){ambiguousLocationCount++;continue}
      collapsedAliasCount+=group.length-1
    }
    // Each distinct position must independently pass actual cell containment.
    const alternateLocation=typeof config.locateAlternative==='function'?config.locateAlternative(pos):null;
    if(!alternateLocation?.verified||alternateLocation.status!=='contained')continue;
    const next=tcCompare(s,experimental,{...config,probeLocation:alternateLocation,maxOffsetM:radius});
    if(!next.valid)continue;
    results.push({probeSource:s.sourcePath,probeXYZm:pos,distanceFromSensorM:d,
      rmseK:next.metrics.rmse,deltaRMSEK:next.commonTime.start===root.commonTime.start&&next.commonTime.end===root.commonTime.end&&next.rows.length===root.rows.length&&next.rows.every((r,i)=>r.timeS===root.rows[i].timeS)?next.metrics.rmse-root.metrics.rmse:null,temporalRMSEK:next.temporal.metrics.rmseK,commonTime:next.commonTime,
      n:next.metrics.n,method:'independently sampled existing OpenFOAM probe history, no spatial interpolation'})
  }
  results.sort((a,b)=>a.distanceFromSensorM-b.distanceFromSensorM);
  return{valid:true,status:results.length?'measured-alternatives':'unavailable',
    reason:results.length?(ambiguousLocationCount?'Conflicting histories at identical source positions excluded':''):"No independently measured unambiguous alternative source histories within radius and same field family",
    radiusM:radius,baseRMSEK:root.metrics.rmse,results,ambiguousLocationCount,collapsedAliasCount,
    noSyntheticDisplacementSamples:true}
}
/* FOAMLENS_TC_MAPPING_CORE_END */

function tcUi(en,es){try{return typeof flUi==='function'?flUi(en,es):en}catch{return en}}
function tcEsc(x){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
let tcFile=null,tcRows=null,tcSources=[],tcLast=null,tcRuntime=null,tcSequence=0;
function tcEl(id){return document.getElementById(id)}
function tcInvalidate(message=''){
  tcLast=null;tcRuntime=null;for(const id of ['tcExportJson','tcExportCsv','tcExportTemporal','tcExportRates','tcExportThresholds']){const el=tcEl(id);if(el)el.disabled=true}
  const out=tcEl('tcReport');if(out)out.textContent='';
  for(const id of ['tcPlot','tcRatePlot']){const canvas=tcEl(id),ctx=canvas?.getContext?.('2d');if(ctx)ctx.clearRect(0,0,canvas.width,canvas.height)}
  const s=tcEl('tcStatus');if(s&&message)s.textContent=message
}
function tcSourceCatalog(){
  return (Array.isArray(series)?series:[]).filter(s=>{
    if(datasetTypeOf(s)!=='timeseries'||!tcProbeSourceConsistent(s))return false;
    if(!tcTempUnit(s.field?.unit))return false;
    if(s.field?.dimensions&&!tcTemperatureDimensions(s.field.dimensions))return false;
    return tcSeriesComplete(s.t,s.y)
  })
}
function tcRefreshSources(){
  const select=tcEl('tcSim');if(!select)return;
  const picked=tcIndex(select.value,tcSources.length),old=picked===null?null:tcSources[picked];
  tcInvalidate();tcSources=tcSourceCatalog();
  select.innerHTML='<option value="">'+tcEsc(tcUi('Choose 3D source probe','Selecciona una sonda 3D real'))+'</option>'+
    tcSources.map((s,i)=>'<option value="'+i+'">'+tcEsc((caseById(Number(s.caseId))?.name||s.caseName||'Case')+
      ' · '+tcRegion(s)+' · '+(s.field?.display||s.field?.canonical||'T')+
      ' · '+tcProbePoint(s).map(x=>x.toPrecision(4)).join(', ')+' m')+'</option>').join('');
  const idx=tcSources.indexOf(old);if(idx>=0)select.value=String(idx);
  tcEl('tcStatus').textContent=tcSources.length+
    tcUi(' real temperature probe histories available. Generate a source history in Data → 3D field history if none exist.',
         ' historiales de temperatura de sondas reales. Genera uno en Datos → Historia de campo 3D si no hay.')
}
function tcParserDependencies(){
 if(typeof evDetectDelimiter!=='function'||typeof evSplitDelimitedLine!=='function'||typeof evParseNumber!=='function')throw Error('Existing CSV parser not loaded');
 return {detect:evDetectDelimiter,split:evSplitDelimitedLine,number:evParseNumber}
}
function tcReadExperiment(){
  if(!tcRows)return null;
  const count=tcRows.table.headers.length,a=tcIndex(tcEl('tcTimeColumn')?.value,count),b=tcIndex(tcEl('tcTempColumn')?.value,count);
  if(a===null||b===null||a===b)return null;
  const rows=tcRows.table.rows,ts=rows.map(row=>row[a]),ys=rows.map(row=>row[b]),timeUnit=tcEl('tcExperimentalTimeUnit').value;
  if(!tcSeriesComplete(ts,ys)||tcTimeScale(timeUnit)===null)return null;
  return{t:ts,y:ys,unit:tcEl('tcExperimentalUnit').value,timeUnit,fileName:tcRows.fileName,
    timeColumn:tcRows.table.headers[a],temperatureColumn:tcRows.table.headers[b]}
}
let tcImporting=false;
function tcSetImporting(value){
 tcImporting=value;tcEl('tcImport').disabled=value;tcEl('tcCancelImport').disabled=!value;tcEl('tcCalculate').disabled=value
}
function tcCancelImport(message){
 tcSequence++;tcRows=null;tcSetImporting(false);tcEl('tcTimeColumn').replaceChildren();tcEl('tcTempColumn').replaceChildren();
 tcInvalidate(message)
}
async function tcImport(){
 const file=tcEl('tcFile')?.files?.[0];if(!file)return;
 const seq=++tcSequence;tcRows=null;tcInvalidate();tcEl('tcTimeColumn').replaceChildren();tcEl('tcTempColumn').replaceChildren();tcSetImporting(true);
 try{
   const d=await tcReadExperimentFile(file,tcParserDependencies(),{
     cancelled:()=>seq!==tcSequence,
     progress:(n,total)=>{if(seq===tcSequence)tcEl('tcStatus').textContent=tcUi('Reading experimental file: ','Leyendo archivo experimental: ')+n.toLocaleString()+' / '+total.toLocaleString()+' bytes'}
   });
   if(seq!==tcSequence)return;
   const auto=evAutoColumns(d.table),opts=d.table.headers.map((h,i)=>'<option value="'+i+'">'+tcEsc(h)+'</option>').join('');
   tcEl('tcTimeColumn').innerHTML=opts;tcEl('tcTempColumn').innerHTML=opts;
   tcEl('tcTimeColumn').value=String(auto.time);tcEl('tcTempColumn').value=String(auto.temperature);tcRows=d;
   tcEl('tcExperimentalTimeUnit').value='';
   tcEl('tcStatus').textContent=d.fileName+' · '+d.rawRows.toLocaleString()+' '+tcUi('samples · check columns and units','muestras · verifica columnas y unidades')
 }catch(e){if(seq===tcSequence){tcRows=null;tcEl('tcStatus').textContent=String(e?.message||e)}}
 finally{if(seq===tcSequence)tcSetImporting(false)}
}
function tcActiveMesh(source){
  const mesh=typeof fvState!=='undefined'?fvState?.mesh:null;
  if(!mesh)return null;
  if(String(fvState.caseId)!==String(source.caseId)||String(fvState.region||'')!==tcRegion(source))return null;
  return mesh
}
function tcCreateLocator(mesh){
  let nearby=null;
  if(typeof fvBuildSpatialHash==='function'&&typeof fvNearbyCells==='function'&&mesh?.cellCenters?.length){
    const hash=fvBuildSpatialHash(mesh.cellCenters,mesh.boundsMin,mesh.boundsMax,mesh.cellCount);
    nearby=(xyz)=>fvNearbyCells(hash,xyz,3)
  }
  return point=>tcLocate(mesh,point,typeof fvCellContainsPoint==='function'?fvCellContainsPoint:null,nearby)
}
const tcControlIds=['tcSim','tcX','tcY','tcZ','tcXYZUnit','tcTolerance','tcSensitivityRadius',
  'tcTimeColumn','tcTempColumn','tcExperimentalUnit','tcExperimentalTimeUnit','tcTimeShift','tcWindowStart','tcWindowEnd','tcThresholds'];
function tcControlsSnapshot(){return JSON.stringify(tcControlIds.map(id=>tcEl(id)?.value??null))}
function tcCaptureEvidence(mesh,source,experimental,options,catalog){
  const bindings=[source,...tcSensitivityPool(source,catalog,options)].map(s=>tcSampleBinding(s));
  const exp=tcSampleBinding(experimental,true);
  if(!exp||bindings.some(b=>!b))return null;
  return {mesh,source,bindings,exp,options:{region:options.region,targetXYZ:[...options.targetXYZ],coordinateUnit:options.coordinateUnit,sensitivityRadiusM:options.sensitivityRadiusM},controls:tcControlsSnapshot()}
}
function tcEvidenceCurrent(runtime){
  if(!runtime||!Array.isArray(series)||!series.includes(runtime.source)||tcActiveMesh(runtime.source)!==runtime.mesh||
    tcControlsSnapshot()!==runtime.controls||!tcBindingCurrent(runtime.exp,tcReadExperiment()))return false;
  const catalog=tcSourceCatalog();
  if(!catalog.includes(runtime.source))return false;
  const current=[runtime.source,...tcSensitivityPool(runtime.source,catalog,runtime.options)];
  return current.length===runtime.bindings.length&&runtime.bindings.every((binding,i)=>
    binding.source===current[i]&&tcBindingCurrent(binding,current[i]))
}
function tcRun(){
  if(tcImporting)return;
  tcInvalidate();const index=tcIndex(tcEl('tcSim')?.value,tcSources.length),source=index===null?null:tcSources[index],exp=tcReadExperiment();
  const catalog=tcSourceCatalog();
  if(!source||!catalog.includes(source)||!exp){tcEl('tcStatus').textContent='Select a source 3D probe history, valid experimental time/temperature columns and original time unit';return}
  const xyz=[tcEl('tcX').value,tcEl('tcY').value,tcEl('tcZ').value],
    unit=tcEl('tcXYZUnit').value,point=tcXYZ(xyz,unit),
    mesh=tcActiveMesh(source),locate=tcCreateLocator(mesh),loc=locate(point),probeLoc=locate(tcProbePoint(source)),
    options={caseId:source.caseId,region:tcRegion(source),targetXYZ:xyz,coordinateUnit:unit,location:loc,
      probeLocation:probeLoc,maxOffsetM:tcEl('tcTolerance').value,timeShiftS:tcEl('tcTimeShift').value,
      startTimeS:tcEl('tcWindowStart').value,endTimeS:tcEl('tcWindowEnd').value,thresholdsK:tcEl('tcThresholds').value,sensitivityRadiusM:tcEl('tcSensitivityRadius').value,locateAlternative:locate};
  const result=tcCompare(source,exp,options);
  if(!result.valid){tcEl('tcStatus').textContent=result.reason+' · Mapping: '+loc.status+' ('+loc.reason+'). Load the exact 3D case/region in Field to verify the cell.';return}
  const sensitivity=tcSensitivityFromRoot(source,catalog,exp,options,result);
  try{tcRuntime=tcCaptureEvidence(mesh,source,exp,options,catalog)}catch(e){tcRuntime=null}
  if(!tcRuntime){tcInvalidate('Original source identity cannot be retained in available resources; comparison export is blocked.');return}
  tcLast={...result,sensitivity};
  const fmt=x=>x==null?'—':Number(x).toLocaleString(undefined,{maximumSignificantDigits:7});
  tcEl('tcStatus').textContent='Cell '+loc.cellId+' verified in source region · '+result.metrics.n+' paired measurements · experiment '+result.experimentalEvidence.timeUnit+' → s · no extrapolation';
  const m=result.metrics;
  tcEl('tcReport').innerHTML='<div class="extTableWrap"><table class="extTable"><thead><tr><th>Case/region</th><th>Cell ID</th><th>Probe offset [m]</th><th>N</th><th>RMSE [K]</th><th>MAE [K]</th><th>Bias sim−exp [K]</th><th>Max |Δ| [K]</th></tr></thead><tbody><tr>'+
    [tcRegion(source),loc.cellId,fmt(result.probeOffsetM),m.n,fmt(m.rmse),fmt(m.mae),fmt(m.bias),fmt(m.maxAbs)]
      .map(x=>'<td>'+tcEsc(x)+'</td>').join('')+'</tr></tbody></table></div>'+
    '<p class="smallnote">Position sensitivity: '+tcEsc(sensitivity.status)+' · '+tcEsc(sensitivity.reason||'')+
    ' · '+sensitivity.results.length+' independent alternative probe positions; '+(sensitivity.collapsedAliasCount||0)+' repeated histories collapsed, '+(sensitivity.ambiguousLocationCount||0)+' conflicting positions excluded. No spatial values inferred.</p>'+
    '<p class="smallnote">'+tcEsc(result.limitations.join(' '))+'</p>';
  const w=result.temporal.metrics;
  tcEl('tcReport').innerHTML+='<h4>'+tcUi('Time-weighted thermal comparison','Comparación térmica ponderada por tiempo')+'</h4><div class="extTableWrap"><table class="extTable"><thead><tr>'+['Duration [s]','MAE [K]','RMSE [K]','Bias [K]','Cooling sim [K/s]','Cooling exp [K/s]','Cooling MAE [K/s]'].map(v=>'<th>'+tcEsc(v)+'</th>').join('')+'</tr></thead><tbody><tr>'+[w.durationS,w.maeK,w.rmseK,w.biasK,w.meanSimulationCoolingKPerS,w.meanExperimentCoolingKPerS,w.coolingRateMAEKPerS].map(v=>'<td>'+tcEsc(fmt(v))+'</td>').join('')+'</tr></tbody></table></div><p class="smallnote">'+tcEsc(result.temporal.method)+'</p>';
  const sensitivities=sensitivity.results.slice(0,100).map(row=>'<tr>'+[
    row.probeXYZm.map(x=>x.toPrecision(5)).join(', '),fmt(row.distanceFromSensorM),
    fmt(row.rmseK),fmt(row.deltaRMSEK),fmt(row.temporalRMSEK),fmt(row.commonTime.start)+'–'+fmt(row.commonTime.end),row.n
  ].map(v=>'<td>'+tcEsc(v)+'</td>').join('')+'</tr>').join('');
  if(sensitivities)tcEl('tcReport').innerHTML+='<div class="extTableWrap"><table class="extTable"><thead><tr>'+
    ['Alternative measured probe XYZ [m]','Sensor distance [m]','RMSE [K]','ΔRMSE [K]','Time-weighted RMSE [K]','Window [s]','N']
       .map(x=>'<th>'+tcEsc(x)+'</th>').join('')+'</tr></thead><tbody>'+sensitivities+'</tbody></table></div>';
  if(sensitivity.results.length>100)tcEl('tcReport').innerHTML+='<p class="smallnote">First 100 alternatives displayed; all retained in evidence JSON.</p>';
  const events=result.thresholdEvidence.events;
 if(result.thresholdEvidence.thresholdsK.length)tcEl('tcReport').innerHTML+='<details open><summary>'+tcUi('User-selected temperature levels','Temperaturas elegidas')+'</summary><p class="smallnote">'+tcEsc(result.thresholdEvidence.method)+'</p><div class="extTableWrap"><table class="extTable"><thead><tr>'+['Source','Threshold [K]','Status','Direction','Original bracket [s]','Estimate [s]'].map(v=>'<th>'+tcEsc(v)+'</th>').join('')+'</tr></thead><tbody>'+events.slice(0,200).map(e=>'<tr>'+[e.source,e.thresholdK,e.status,e.direction??'—',fmt(e.bracketStartS)+'–'+fmt(e.bracketEndS),fmt(e.estimatedTimeS)].map(v=>'<td>'+tcEsc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><p class="smallnote">'+events.length+' '+tcUi('observations; CSV retains all, first 200 displayed.','observaciones; CSV completo, primeras 200 visibles.')+'</p></details>';
 tcDraw({...result,rows:result.temporal.rows});tcDrawRates(result);
  tcEl('tcExportJson').disabled=false;tcEl('tcExportCsv').disabled=false;tcEl('tcExportTemporal').disabled=false;tcEl('tcExportRates').disabled=false;tcEl('tcExportThresholds').disabled=!result.thresholdEvidence.thresholdsK.length
}
function tcDraw(result){
  const canvas=tcEl('tcPlot');if(!canvas)return;
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const width=Math.max(280,canvas.clientWidth||700),height=220,ratio=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,width,height);
  if(!result?.rows?.length)return;
  const rows=result.rows,t0=rows[0].timeS,t1=rows.at(-1).timeS;
  let min=Infinity,max=-Infinity;for(const r of rows){min=Math.min(min,r.simulationK,r.experimentK);max=Math.max(max,r.simulationK,r.experimentK)}
  if(max===min){min-=.5;max+=.5}
  const left=50,right=15,top=24,bottom=30;
  const x=t=>left+(t-t0)/(t1-t0)*(width-left-right);
  const y=v=>top+(max-v)/(max-min)*(height-top-bottom);
  ctx.strokeStyle='#778899';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(left,top);ctx.lineTo(left,height-bottom);
  ctx.lineTo(width-right,height-bottom);ctx.stroke();
  for(const [key,color,label] of [['simulationK','#41b5e5','Sim'],['experimentK','#e8aa56','Exp']]){
    ctx.strokeStyle=color;ctx.lineWidth=1.7;ctx.beginPath();
    rows.forEach((r,i)=>{if(i===0)ctx.moveTo(x(r.timeS),y(r[key]));else ctx.lineTo(x(r.timeS),y(r[key]))});
    ctx.stroke();
    ctx.fillStyle=color;ctx.font='12px sans-serif';ctx.fillText(label,key==='simulationK'?left+9:left+55,15);
  }
  ctx.fillStyle='#a8b2c4';ctx.font='11px sans-serif';ctx.fillText(t0.toPrecision(5)+' s',left,height-8);
  ctx.fillText(t1.toPrecision(5)+' s',Math.max(left,width-right-80),height-8);
  ctx.fillText('K',17,top+5)
}
function tcDrawRates(result){
 const cv=tcEl('tcRatePlot'),rates=result?.temporal?.rates;if(!cv||!rates?.length)return;
 const ctx=cv.getContext('2d');if(!ctx)return;
 const w=Math.max(280,cv.clientWidth||700),h=220,dpr=Math.min(2,window.devicePixelRatio||1),l=57,r=15,t=24,b=30;
 cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 let lo=0,hi=0;for(const z of rates){lo=Math.min(lo,z.simulationCoolingKPerS,z.experimentCoolingKPerS);hi=Math.max(hi,z.simulationCoolingKPerS,z.experimentCoolingKPerS)}if(lo===hi){lo-=.5;hi+=.5}
 const first=rates[0].fromTimeS,last=rates.at(-1).toTimeS,x=v=>l+(v-first)/(last-first)*(w-l-r),y=v=>t+(hi-v)/(hi-lo)*(h-t-b);
 ctx.strokeStyle='#778899';ctx.beginPath();ctx.moveTo(l,t);ctx.lineTo(l,h-b);ctx.lineTo(w-r,h-b);ctx.moveTo(l,y(0));ctx.lineTo(w-r,y(0));ctx.stroke();
 for(const [key,color] of [['simulationCoolingKPerS','#41b5e5'],['experimentCoolingKPerS','#e8aa56']]){
  ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.beginPath();for(const z of rates){ctx.moveTo(x(z.fromTimeS),y(z[key]));ctx.lineTo(x(z.toTimeS),y(z[key]))}ctx.stroke()
 }
 ctx.fillStyle='#a8b2c4';ctx.font='11px sans-serif';ctx.fillText('Cooling [K/s] · positive = cooling',l,15);ctx.fillText(hi.toPrecision(4),2,t+4);ctx.fillText(lo.toPrecision(4),2,h-b);ctx.fillText(first.toPrecision(4)+' s',l,h-8);ctx.fillText(last.toPrecision(4)+' s',Math.max(l,w-80),h-8)
}
function tcDownload(name,content,mime){
  if(typeof downloadText==='function'){downloadText(name,content,mime);return}
  const u=URL.createObjectURL(new Blob([content],{type:mime})),a=document.createElement('a');
  a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(u),1500)
}
function tcExport(kind){
  if(!tcLast||!tcRuntime)return;
  let current=false;try{current=tcEvidenceCurrent(tcRuntime)}catch(e){}
  if(!current){
    tcInvalidate('OpenFOAM source, geometry, experimental readings or inputs changed since verification. Recalculate before exporting.');
    return
  }
  if(kind==='json')return tcDownload('FoamLens_thermocouple_XYZ.json',
    JSON.stringify({...tcLast,exportedAt:new Date().toISOString()},null,2),'application/json');
  if(kind==='temporal')return tcDownload('FoamLens_thermocouple_time_union.csv',tcWindowCsv(tcLast.temporal.rows,['timeS','simulationK','experimentK','simMinusExpK','simulationTimeSource','experimentTimeSource']),'text/csv');
  if(kind==='thresholds')return tcDownload('FoamLens_thermocouple_temperature_levels.csv',tcWindowCsv(tcLast.thresholdEvidence.events,['source','thresholdK','status','direction','bracketStartS','bracketEndS','estimatedTimeS','windowStartS','windowEndS']),'text/csv');
  if(kind==='rates')return tcDownload('FoamLens_thermocouple_cooling_rates.csv',tcWindowCsv(tcLast.temporal.rates,['fromTimeS','toTimeS','durationS','simulationCoolingKPerS','experimentCoolingKPerS','simMinusExpCoolingKPerS']),'text/csv');
  const h='time_s,simulation_K,experiment_K,sim_minus_exp_K,simulation_temporal_method';
  tcDownload('FoamLens_thermocouple_XYZ.csv',[h,...tcLast.rows.map(r=>
    [r.timeS,r.simulationK,r.experimentK,r.simMinusExpK,r.simulationTimeSource].join(','))].join('\n')+'\n','text/csv')
}
function tcInstall(){
  const host=document.getElementById('generalAnalysisModules');if(!host||tcEl('tcTools'))return;
  const box=document.createElement('details');box.id='tcTools';box.className='detailBlock';box.style.marginTop='12px';
  box.innerHTML='<summary><b data-fl-en="Granada · Thermocouple XYZ Mapping" data-fl-es="Granada · Mapeo XYZ de termopares">Granada · Thermocouple XYZ Mapping</b></summary>'+
    '<p class="smallnote">Validate physical experimental sensor XYZ against the matching loaded OpenFOAM cell and an actual 3D Probe temperature history. A bounding box or nearest cell alone NEVER certifies that the sensor lies in the material.</p>'+
    '<div class="field"><label>OpenFOAM 3D temperature probe source</label><select id="tcSim"></select></div>'+
    '<div class="extGrid3"><div class="field"><label>Sensor X</label><input id="tcX" type="number" step="any" value=""></div>'+
    '<div class="field"><label>Sensor Y</label><input id="tcY" type="number" step="any" value=""></div>'+
    '<div class="field"><label>Sensor Z</label><input id="tcZ" type="number" step="any" value=""></div></div>'+
    '<div class="extGrid3"><div class="field"><label>XYZ coordinate unit</label><select id="tcXYZUnit"><option value="">Choose</option><option value="m">Meters</option><option value="mm">Millimeters</option><option value="cm">Centimeters</option></select></div>'+
    '<div class="field"><label>Maximum probe-to-sensor distance [m]</label><input id="tcTolerance" type="number" min="0" step="any" value="0"></div>'+
    '<div class="field"><label>Test alternate measured probes within [m]</label><input id="tcSensitivityRadius" type="number" min="0" step="any" value="0"></div></div>'+
    '<div class="extActions"><input id="tcFile" type="file" accept=".csv,.txt,.tsv,.dat">'+
    '<button id="tcImport" type="button" class="btn soft">'+tcUi('Import experimental CSV/TXT','Importar CSV/TXT experimental')+'</button><button id="tcCancelImport" type="button" class="btn soft" disabled>'+tcUi('Cancel import','Cancelar importación')+'</button>'+
    '<button id="tcRefresh" type="button" class="btn soft">Refresh 3D Probe histories</button></div>'+
    '<div class="extGrid3"><div class="field"><label>Time column</label><select id="tcTimeColumn"></select></div>'+
    '<div class="field"><label>Temperature column</label><select id="tcTempColumn"></select></div>'+
    '<div class="field"><label>Experiment temperature unit</label><select id="tcExperimentalUnit"><option value="K">K</option><option value="C">°C</option></select></div></div>'+
    '<div class="field"><label>'+tcUi('Original experiment time unit','Unidad temporal original del experimento')+'</label><select id="tcExperimentalTimeUnit"><option value="">'+tcUi('Choose','Elegir')+'</option><option value="s">s</option><option value="ms">ms</option><option value="min">min</option><option value="h">h</option></select></div>'+
    '<div class="field"><label>Experimental time shift [s] (explicit, no automatic time fitting)</label><input id="tcTimeShift" type="number" step="any" value="0"></div>'+
    '<div class="extGrid2"><label>'+tcUi('From physical time [s] (optional)','Desde tiempo físico [s] (opcional)')+' <input id="tcWindowStart" inputmode="decimal"></label><label>'+tcUi('To physical time [s] (optional)','Hasta tiempo físico [s] (opcional)')+' <input id="tcWindowEnd" inputmode="decimal"></label></div>'+
    '<label>'+tcUi('Optional temperature levels [K], comma-separated','Temperaturas opcionales [K], separadas por comas')+' <input id="tcThresholds" placeholder="1400, 1500"></label>'+
    '<div class="extActions"><button id="tcCalculate" type="button" class="btn primary">Verify cell and compare measured curves</button>'+
    '<button id="tcExportJson" type="button" class="btn soft" disabled>Export evidence JSON</button>'+
    '<button id="tcExportCsv" type="button" class="btn soft" disabled>Export paired CSV</button><button id="tcExportTemporal" type="button" class="btn soft" disabled>'+tcUi('Time union CSV','CSV unión temporal')+'</button><button id="tcExportRates" type="button" class="btn soft" disabled>'+tcUi('Cooling rates CSV','CSV velocidades de enfriamiento')+'</button><button id="tcExportThresholds" type="button" class="btn soft" disabled>'+tcUi('Temperature levels CSV','CSV temperaturas elegidas')+'</button></div>'+
    '<p class="smallnote" id="tcStatus" aria-live="polite"></p><canvas id="tcPlot" style="width:100%;height:220px" aria-label="Simulated and experimental Kelvin curves over common physical time"></canvas><canvas id="tcRatePlot" style="width:100%;height:220px" aria-label="Interval cooling rates, positive is cooling"></canvas><div id="tcReport"></div>'+
    '<p class="smallnote">Mapping uses verified polyhedral containment from the current loaded 3D Field case/region. Absent topology or a missing source history blocks comparison. No automatic recalescence diagnosis.</p>';
  host.appendChild(box);
  tcEl('tcImport').onclick=()=>void tcImport();tcEl('tcCancelImport').onclick=()=>tcCancelImport(tcUi('Experimental import cancelled','Importación experimental cancelada'));
  tcEl('tcRefresh').onclick=tcRefreshSources;tcEl('tcCalculate').onclick=tcRun;
  tcEl('tcExportJson').onclick=()=>tcExport('json');tcEl('tcExportCsv').onclick=()=>tcExport('csv');tcEl('tcExportTemporal').onclick=()=>tcExport('temporal');tcEl('tcExportRates').onclick=()=>tcExport('rates');tcEl('tcExportThresholds').onclick=()=>tcExport('thresholds');
  for(const id of tcControlIds){
    const el=tcEl(id);el.addEventListener(el.tagName==='INPUT'?'input':'change',()=>tcInvalidate('Inputs changed; verify again before exporting.'))
  }
  tcEl('tcFile').addEventListener('change',()=>tcCancelImport(tcUi('New experiment file chosen; import it before comparing.','Nuevo archivo experimental seleccionado; impórtalo antes de comparar.')));
  box.addEventListener('toggle',()=>{if(box.open){if(tcLast){tcDraw({...tcLast,rows:tcLast.temporal.rows});tcDrawRates(tcLast)}else tcRefreshSources()}});
  window.addEventListener('resize',()=>{if(box.open&&tcLast){tcDraw({...tcLast,rows:tcLast.temporal.rows});tcDrawRates(tcLast)}});
  try{if(typeof flApplyBilingualText==='function')flApplyBilingualText(box)}catch{}
  tcRefreshSources()
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',tcInstall,{once:true});else tcInstall();
window.FoamLensThermocoupleXYZ={coordinates:tcXYZ,locate:tcLocate,compare:tcCompare,sensitivity:tcSensitivity,readExperimentFile:tcReadExperimentFile};
