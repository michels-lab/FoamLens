/* FoamLens multiregion energy accounting — conditional, read-only evidence.
 * Companion to v14-energy-audit.js; does not change its energyFlux identity.
 */
/* FOAMLENS_MULTIREGION_ENERGY_CORE_START */
function mecFinite(v){
  if(typeof v==='number')return Number.isFinite(v)?v:NaN;
  if(typeof v!=='string'||!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(v.trim()))return NaN;
  const n=Number(v);return Number.isFinite(n)?n:NaN
}
function mecPhysicalPairs(s){
  const t=s?.t||[],y=s?.y||[],out=[];
  for(let i=0;i<Math.min(t.length,y.length);i++){
    const time=mecFinite(t[i]),v=mecFinite(y[i]);if(Number.isFinite(time)&&Number.isFinite(v))out.push([time,v])
  }
  out.sort((a,b)=>a[0]-b[0]);const unique=[];
  for(const p of out){
    if(unique.length&&unique.at(-1)[0]===p[0])
      unique[unique.length-1]=p;else unique.push(p)
  }
  return unique
}
function mecUnit(unit){
  // SI unit prefixes are case-sensitive. The old toLowerCase() mapped mW
  // (10^-3 W) to MW (10^6 W), and likewise mJ to MJ: a 10^9 error in a
  // scientific conservation result. Reject noncanonical/ambiguous strings.
  if(typeof unit!=='string')return null;
  const u=unit.trim();
  const units={
    J:['J',1],mJ:['J',1e-3],kJ:['J',1e3],MJ:['J',1e6],
    W:['W',1],mW:['W',1e-3],kW:['W',1e3],MW:['W',1e6]
  };
  const candidate=Object.prototype.hasOwnProperty.call(units,u)?units[u]:null;
  return candidate?{dimension:candidate[0],factor:candidate[1],sourceUnit:u}:null
}
function mecDimensions(raw,kind){
  const s=String(raw||'').trim();if(!s)return'missing';
  const nums=/^\[([^\[\]]+)\]$/.exec(s);
  if(!nums)return'invalid';
  const arr=nums[1].trim().split(/\s+/).map(mecFinite);
  if(arr.length!==7||!arr.every(Number.isFinite))return'invalid';
  const expected=kind==='J'?[1,2,-2,0,0,0,0]:[1,2,-3,0,0,0,0];
  return arr.every((n,i)=>n===expected[i])?'compatible':'incompatible'
}
function mecCaseId(value){
  if(typeof value!=='number'&&typeof value!=='string')return null;
  const raw=String(value).trim();
  if(!/^[+-]?(?:0|[1-9]\d*)$/.test(raw))return null;
  const n=Number(raw);return Number.isSafeInteger(n)?n:null
}
function mecConflictingSamples(s){
  const pairs=s.t.map((t,i)=>[mecFinite(t),mecFinite(s.y[i])]).sort((a,b)=>a[0]-b[0]);
  for(let i=1;i<pairs.length;i++){
    const prev=pairs[i-1],next=pairs[i];
    const sameTime=next[0]===prev[0];
    const differentEnergy=next[1]!==prev[1];
    if(sameTime&&differentEnergy)return true
  }
  return false
}
function mecSource(s,expected,region,caseId){
  if(!s||mecCaseId(caseId)===null||mecCaseId(s.caseId)!==mecCaseId(caseId)||!String(region||'').trim()||String(s.region||'')!==String(region))
    return{ok:false,reason:'source case/region mismatch or missing region provenance'};
  if(s.derived===true)return{ok:false,reason:'derived series are not accepted as independent source evidence'};
  if(!String(s.sourcePath||'').trim())return{ok:false,reason:'source path is missing'};
  const u=mecUnit(s.unit);
  if(!u||u.dimension!==expected)return{ok:false,reason:'required measured '+expected+' units not established'};
  const dims=mecDimensions(s.dimensions,expected);
  if(dims==='invalid'||dims==='incompatible')return{ok:false,reason:'OpenFOAM dimensions contradict selected '+expected+' source'};
  const times=s.t||[],values=s.y||[];
  if(!Array.isArray(times)||!Array.isArray(values)||times.length!==values.length||Array.from(times,(v,i)=>!Number.isFinite(mecFinite(v))||!Number.isFinite(mecFinite(values[i]))).some(Boolean))
    return{ok:false,reason:'missing, invalid or unmatched measured readings; no interpolation across missing samples'};
  if(mecConflictingSamples(s))return{ok:false,reason:'conflicting energy values at duplicate or indistinguishable physical times'};
  const pairs=mecPhysicalPairs(s);if(pairs.length<2)return{ok:false,reason:'fewer than two finite physical-time source samples'};
  for(const pair of pairs){pair[1]*=u.factor;if(!Number.isFinite(pair[1]))return{ok:false,reason:'measured source exceeds finite SI conversion range'}}
  return{ok:true,series:s,pairs,dimensionEvidence:dims,
    provenance:{caseId:Number(caseId),region,sourcePath:s.sourcePath,field:String(s.field||''),
      unit:s.unit,dimensions:String(s.dimensions||''),column:String(s.column||''),samples:pairs.length,
      patch:String(s.patch||''),patches:Array.isArray(s.patches)?s.patches.map(String):[],functionObject:String(s.functionObject||''),operation:String(s.operation||'')}}
}
function mecSample(pairs,t){
  if(!pairs.length||t<pairs[0][0]||t>pairs.at(-1)[0])return null;
  let l=0,r=pairs.length-1;
  while(l<=r){
    const k=l+Math.floor((r-l)/2);
    if(pairs[k][0]===t)
      return{value:pairs[k][1],kind:'measured'};
    if(pairs[k][0]<t)l=k+1;else r=k-1
  }
  if(l<=0||l>=pairs.length)return null;
  const a=pairs[l-1],b=pairs[l],dt=b[0]-a[0];if(!(dt>0))return null;
  const w=Number.isFinite(dt)?(t-a[0])/dt:(t/2-a[0]/2)/(b[0]/2-a[0]/2);
  const value=(1-w)*a[1]+w*b[1];
  return Number.isFinite(value)&&w>=0&&w<=1?{value,kind:'time-interpolated'}:null
}
function mecTimeGrid(sources,maxPoints=null){
  const limit=maxPoints===null||maxPoints===''?null:maxPoints;
  if(limit!==null&&(!Number.isSafeInteger(limit)||limit<2))return false;
  let start=-Infinity,end=Infinity;
  for(const s of sources){start=Math.max(start,s.pairs[0][0]);end=Math.min(end,s.pairs.at(-1)[0])}
  if(!(end>start)||!Number.isFinite(end-start))return null;
  // Merge sorted knots without allocating a concatenated duplicate grid.
  const cursor=sources.map(s=>{
    let lo=0,hi=s.pairs.length;
    while(lo<hi){const mid=lo+Math.floor((hi-lo)/2);if(s.pairs[mid][0]<start)lo=mid+1;else hi=mid}
    return lo
  }),grid=[];
  for(;;){
    let next=end;
    for(let j=0;j<sources.length;j++){const t=sources[j].pairs[cursor[j]]?.[0];if(t!==undefined&&t<next)next=t}
    if(!grid.length||grid.at(-1)!==next){if(limit!==null&&grid.length>=limit)return false;grid.push(next)}
    if(next===end)break;
    for(let j=0;j<sources.length;j++)while(sources[j].pairs[cursor[j]]?.[0]===next)cursor[j]++;
  }
  return grid
}
// Neumaier summation preserves a small measured contribution between
// larger cancelling terms, unlike naive addition or basic Kahan summation.
function mecAccumulator(){
  let sum=0,c=0;
  return {add(x){const next=sum+x;c+=Math.abs(sum)>=Math.abs(x)?(sum-next)+x:(x-next)+sum;sum=next},value(){return sum+c}}
}
function mecSum(values,project=x=>x){
  const a=mecAccumulator();for(const v of values)a.add(project(v));return a.value()
}
function mecIntegral(t,y){
  const a=mecAccumulator();
  for(let i=1;i<t.length;i++)a.add((.5*y[i-1]+.5*y[i])*(t[i]-t[i-1]));
  return a.value()
}
function mecTermEnergy(t){return t.change_J??t.integral_J}
function mecSignedEnergy(role,value){return role==='sourceIn'?-value:value}
function mecIntervalEnergy(t,grid,i){
  return t.role.startsWith('storage:')?t.values[i]-t.values[i-1]:(.5*t.values[i-1]+.5*t.values[i])*(grid[i]-grid[i-1])
}
function mecPowerStats(t,y){
  let max=0;for(const p of y)max=Math.max(max,Math.abs(p));
  if(!Number.isFinite(max))return null;
  if(max===0)return{max:0,timeRms:0,sampleRms:0};
  const span=t.at(-1)-t[0];let squares=0,weighted=0;
  for(let i=0;i<y.length;i++){
    const b=y[i]/max;squares+=b*b;
    if(i){const a=y[i-1]/max;weighted+=((t[i]-t[i-1])/span)*(a*a+a*b+b*b)/3}
  }
  return{max,timeRms:max*Math.sqrt(Math.min(1,Math.max(0,weighted))),sampleRms:max*Math.sqrt(Math.min(1,squares/y.length))}
}
// Interval closure retains the signed local balance before time cancellation.
// Every term is already aligned to the exact physical-time grid.
function mecClosureHistory(grid,terms){
  const intervals=[],cumulative=[0],acc=mecAccumulator(),absAcc=mecAccumulator();let maxAbs=0,maxAbsIndex=null;
  for(let i=1;i<grid.length;i++){
    const dt=grid[i]-grid[i-1];if(!(dt>0)||!Number.isFinite(dt))return null;
    const pieces=terms.map(t=>({role:t.role,energy_J:mecIntervalEnergy(t,grid,i)}));
    if(pieces.some(p=>!Number.isFinite(p.energy_J)))return null;
    const storage=mecSum(pieces,p=>p.role.startsWith('storage:')?p.energy_J:0),
      interfaceOut=mecSum(pieces,p=>p.role==='interfaceOut'?p.energy_J:0),
      boundaryOut=mecSum(pieces,p=>p.role==='boundaryOut'?p.energy_J:0),
      sourceIn=mecSum(pieces,p=>p.role==='sourceIn'?p.energy_J:0),
      residual=mecSum(pieces,p=>mecSignedEnergy(p.role,p.energy_J)),
      scale=mecSum(pieces,p=>Math.abs(p.energy_J));
    acc.add(residual);absAcc.add(Math.abs(residual));
    const sum=acc.value(),absSum=absAcc.value();
    if(![storage,interfaceOut,boundaryOut,sourceIn,residual,scale,sum,absSum].every(Number.isFinite))return null;
    if(maxAbsIndex===null||Math.abs(residual)>maxAbs){maxAbs=Math.abs(residual);maxAbsIndex=i-1}
    intervals.push({start_s:grid[i-1],end_s:grid[i],deltaStorage_J:storage,interfaceOut_J:interfaceOut,boundaryOut_J:boundaryOut,sourceIn_J:sourceIn,residual_J:residual,relativeResidual:scale?Math.abs(residual)/scale:null});
    cumulative.push(sum)
  }
  return{intervals,cumulativeResidual_J:cumulative,sumAbsIntervalResidual_J:absAcc.value(),maxAbsIntervalResidual_J:maxAbs,maxAbsIntervalIndex:maxAbsIndex,netResidual_J:acc.value(),meaning:'piecewise-linear power integration and per-component inventory differences over exact common-time knots'}
}
function mecEvaluate(input={}){
  const blocked=(reason,missing=[])=>({valid:false,status:'not-evaluated',reason,missing,
    noExtrapolation:true,noCaseMutation:true,interfaceValidated:false});
  const regions=input.regions||[];
  if(!Array.isArray(regions)||regions.length!==2||!regions[0]?.name||!regions[1]?.name||regions[0].name===regions[1].name)
    return blocked('Select two different, source-identified physical regions.');
  if(mecCaseId(input.caseId)===null)return blocked('A source OpenFOAM case must be identified.');
  const id=mecCaseId(input.caseId),sources=[],byRegion=[],warnings=[];
  for(const reg of regions){
    const row={name:reg.name,storage:[],extras:[],sources:[]};
    const componentMode=reg.storageComponents!==undefined;
    if(componentMode&&(reg.inventory!=null||!Array.isArray(reg.storageComponents)||reg.storageComponents.length<1||reg.storageComponents.length>3))
      return blocked(reg.name+': select either total inventory or separate storage components, not both.');
    const storage=componentMode?reg.storageComponents:[{kind:'total',series:reg.inventory}];
    const allowed=componentMode?['sensible','latent','other']:['total'],kinds=new Set();
    for(const part of storage){
      if(!allowed.includes(part?.kind)||kinds.has(part.kind))return blocked(reg.name+': duplicate or unknown storage component.');
      kinds.add(part.kind);
      const item=mecSource(part.series,'J',reg.name,id);
      if(!item.ok)return blocked(reg.name+' '+part.kind+' storage: '+item.reason);
      const bound={...item,kind:part.kind,orientation:1,provenance:{...item.provenance,role:'storage:'+part.kind,orientation:1}};
      row.storage.push(bound);row.sources.push(bound);sources.push(bound)
    }
    const interfaceFlux=mecSource(reg.interfaceFlux,'W',reg.name,id);
    if(!interfaceFlux.ok)return blocked(reg.name+': '+interfaceFlux.reason);
    const orientation=reg.interfaceOrientation;
    if(orientation!==1&&orientation!==-1)return blocked('Declare interface outward flux sign for '+reg.name+'.');
    const iface={...interfaceFlux,kind:'interfaceOut',orientation,provenance:{...interfaceFlux.provenance,role:'interfaceOut',orientation}};
    row.interfaceFlux=iface;row.sources.push(iface);sources.push(iface);
    if(reg.extras!==undefined&&(!Array.isArray(reg.extras)||reg.extras.length>16))return blocked('Invalid or excessive additional power terms.');
    for(const extra of reg.extras||[]){
      if(!['boundaryOut','sourceIn'].includes(extra?.kind))return blocked('Unknown additional energy term role.');
      const item=mecSource(extra.series,'W',reg.name,id);
      if(!item.ok)return blocked(reg.name+' additional '+extra.kind+': '+item.reason);
      const sign=extra.orientation;if(sign!==1&&sign!==-1)return blocked('Declare direction for each additional power term.');
      const bound={...item,kind:extra.kind,orientation:sign,provenance:{...item.provenance,role:extra.kind,orientation:sign}};
      row.extras.push(bound);row.sources.push(bound);sources.push(bound)
    }
    byRegion.push(row)
  }
  const unique=new Set(sources.map(s=>s.series));
  // A source can be materialized as separate objects after reimport. De-duplicate
  // by actual case/region/path/field/column, not only JavaScript object identity.
  const evidenceKeys=sources.map(({provenance:d})=>JSON.stringify([
    d.caseId,d.region,d.sourcePath.replace(/\\/g,'/'),d.column||d.field
  ]));
  if(unique.size!==sources.length||new Set(evidenceKeys).size!==evidenceKeys.length)
    return blocked('One measured source column was assigned to multiple energy terms; potential double counting.');
  const attest=input.attestations||{};
  const missing=[
    ...(attest.interfaceSameSurfaceAndNormals!==true?['interface geometry/normal orientation']:[]),
    ...(attest.storageIsComplete!==true?['energy inventory accounts for all storage modes']:[]),
    ...(attest.otherTermsComplete!==true?['other boundaries and sources are fully listed or verified zero']:[])
  ];
  if(missing.length)return blocked('Required physical coverage declarations are missing.',missing);
  const limit=input.maxPoints==null||input.maxPoints===''?null:input.maxPoints;
  if(limit!==null&&(!Number.isSafeInteger(limit)||limit<2))return blocked('Enter a whole operational time-point budget of at least two, or leave it blank.');
  const grid=mecTimeGrid(sources,limit);
  if(grid===false)return blocked('Physical-time grid exceeds the configured limit. Increase or clear the optional limit; energy balance cannot discard measured time knots.');
  if(!grid||grid.length<2)return blocked('All selected energy terms need a common time interval with at least two times.');
  const rowData=byRegion.map(reg=>{
    const inventory=[],interfacePower=[],boundaryPower=[],sourcePower=[],termValues=reg.sources.map(()=>[]);
    let interpolatedSamples=0;
    for(const t of grid){
      const inv=mecAccumulator(),boundary=mecAccumulator(),source=mecAccumulator();let iface=0;
      for(let j=0;j<reg.sources.length;j++){
        const item=reg.sources[j],sample=mecSample(item.pairs,t);
        if(!sample||!Number.isFinite(sample.value))return null;
        if(sample.kind==='time-interpolated')interpolatedSamples++;
        const value=sample.value*item.orientation;termValues[j].push(value);
        if(j<reg.storage.length)inv.add(value);
        else if(item.kind==='interfaceOut')iface=value;
        else if(item.kind==='boundaryOut')boundary.add(value);
        else source.add(value)
      }
      const iv=inv.value(),bv=boundary.value(),sv=source.value();
      if(![iv,iface,bv,sv].every(Number.isFinite))return null;
      inventory.push(iv);interfacePower.push(iface);boundaryPower.push(bv);sourcePower.push(sv)
    }
    // Difference each inventory before summation to retain small latent changes.
    const terms=reg.sources.map((item,j)=>{
      const values=termValues[j],storage=j<reg.storage.length;
      return{role:item.provenance.role,orientation:item.orientation,provenance:item.provenance,values,
        ...(storage?{start_J:values[0],end_J:values.at(-1),change_J:values.at(-1)-values[0]}:{integral_J:mecIntegral(grid,values)})}
    });
    const deltaInventory=mecSum(terms,x=>x.role.startsWith('storage:')?x.change_J:0),
      intInterface=mecSum(terms,x=>x.role==='interfaceOut'?x.integral_J:0),
      intBoundary=mecSum(terms,x=>x.role==='boundaryOut'?x.integral_J:0),
      intSources=mecSum(terms,x=>x.role==='sourceIn'?x.integral_J:0),
      residual=mecSum(terms,x=>mecSignedEnergy(x.role,mecTermEnergy(x))),
      absBudget=mecSum(terms,x=>Math.abs(mecTermEnergy(x)));
    if(![deltaInventory,intInterface,intBoundary,intSources,residual,absBudget,...terms.map(x=>x.change_J??x.integral_J)].every(Number.isFinite))return null;
    const closure=mecClosureHistory(grid,terms);if(!closure)return null;
    if(reg.sources.some(src=>src.dimensionEvidence==='missing'))
      warnings.push(reg.name+': dimensional exponents missing in at least one source (declared units validated; OpenFOAM dimensions not independently available).');
    return{name:reg.name,deltaInventory,intInterface,intBoundary,intSources,residual,
      relativeResidual:absBudget>0?Math.abs(residual)/absBudget:null,
      inventoryStart:inventory[0],inventoryEnd:inventory.at(-1),
      inventory,interfacePower,boundaryPower,sourcePower,terms,closure,storageMode:reg.storage[0].kind==='total'?'total':'components',
      provenance:reg.sources.map(s=>s.provenance),dimensions:reg.sources.map(s=>s.dimensionEvidence),
      interpolatedSamples}
  });
  if(rowData.some(x=>!x))return blocked('Incomplete synchronized observations or nonfinite energy arithmetic; conservation cannot be evaluated.');
  const netInterfacePower=grid.map((t,i)=>rowData[0].interfacePower[i]+rowData[1].interfacePower[i]),
    mismatch=mecIntegral(grid,netInterfacePower),
    stats=mecPowerStats(grid,netInterfacePower),
    interfaceEnergyScale=Math.abs(rowData[0].intInterface)+Math.abs(rowData[1].intInterface),
    interfaceRelative=interfaceEnergyScale>0?Math.abs(mismatch)/interfaceEnergyScale:null;
  const allTerms=rowData.flatMap(row=>row.terms),systemResidual=mecSum(allTerms,t=>mecSignedEnergy(t.role,mecTermEnergy(t)));
  const sumAbsRegionalResidual=rowData.reduce((n,row)=>n+Math.abs(row.residual),0),sumAbsRegionalIntervalResidual=rowData.reduce((n,row)=>n+row.closure.sumAbsIntervalResidual_J,0);
  // Accumulate from the original signed terms, not rounded regional totals.
  const systemIntervals=[],systemCumulative=[0],systemAcc=mecAccumulator();
  for(let i=1;i<grid.length;i++){
    const residual=mecSum(allTerms,t=>mecSignedEnergy(t.role,mecIntervalEnergy(t,grid,i)));
    systemIntervals.push(residual);systemAcc.add(residual);systemCumulative.push(systemAcc.value())
  }
  if(![sumAbsRegionalResidual,sumAbsRegionalIntervalResidual].every(Number.isFinite)||!systemIntervals.every(Number.isFinite)||!systemCumulative.every(Number.isFinite))return blocked('Nonfinite temporal closure.');
  if(!stats||![mismatch,interfaceEnergyScale,systemResidual,stats.timeRms,stats.sampleRms].every(Number.isFinite))return blocked('Nonfinite interface or system energy arithmetic; conservation cannot be evaluated.');
  return{
    valid:true,status:'conditional-audit',schema:'foamlens/multiregion-energy-accounting/1',
    caseId:id,regions:rowData,grid,commonTimeRange:{start:grid[0],end:grid.at(-1)},
    interface:{sumPower:netInterfacePower,rmsPowerMismatch:stats.sampleRms,timeWeightedRmsPowerMismatch:stats.timeRms,maxAbsPowerMismatch:stats.max,
      rmsPowerMismatchBasis:'sample-weighted (legacy); timeWeightedRmsPowerMismatch integrates squared piecewise-linear power over physical time',
      integratedMismatch:mismatch,relativeIntegratedMismatch:interfaceRelative,
      sourceRegions:regions.map(r=>r.name),basis:'signed outward interface power for each region; same physical interface manually confirmed'},
    system:{residual:systemResidual,absoluteResidual:Math.abs(systemResidual),sumAbsRegionalResidual_J:sumAbsRegionalResidual,sumAbsRegionalIntervalResidual_J:sumAbsRegionalIntervalResidual,intervalResidual_J:systemIntervals,cumulativeResidual_J:systemCumulative},
    attestations:{...attest},warnings,
    limitations:[
      'This is a conditional balance based on manually verified interface normals/areas, storage completeness, and listed sources, not a certified OpenFOAM conservation proof.',
      'The imported source series must already be physically integrated [J] or [W], not W/m2, J/kg, or unweighted fields. The app never guesses missing surface areas or densities.',
      'A zero residual can arise from incomplete physics or cancellation. Independently check mesh interfaces, contact resistance and boundary conditions.',
      'Only the physical-time overlap is integrated; no extrapolation, spatial interpolation or source case mutation occurs.'
    ],
    timeGridEvidence:{points:grid.length,operationalPointBudget:limit,subsampled:false,timeIdentity:'exact represented numeric seconds'},
    noExtrapolation:true,noCaseMutation:true,interfaceValidated:false
  }
}
/* FOAMLENS_MULTIREGION_ENERGY_CORE_END */

function mecClosureCsv(report){
  if(!report?.valid||report.regions.length!==2)return '';
  const head=['start_s','end_s',...['A','B'].flatMap(l=>['delta_storage_J','interface_out_J','boundary_out_J','source_in_J','residual_J','cumulative_residual_J','relative_residual'].map(k=>l+'_'+k)),'system_residual_J','system_cumulative_residual_J'];
  const lines=[head.join(',')];
  for(let i=0;i<report.grid.length-1;i++){
    const rows=report.regions.map(r=>r.closure.intervals[i]);
    lines.push([rows[0].start_s,rows[0].end_s,...rows.flatMap((v,j)=>[v.deltaStorage_J,v.interfaceOut_J,v.boundaryOut_J,v.sourceIn_J,v.residual_J,report.regions[j].closure.cumulativeResidual_J[i+1],v.relativeResidual??'']),report.system.intervalResidual_J[i],report.system.cumulativeResidual_J[i+1]].join(','))
  }
  return lines.join('\n')+'\n'
}
function mecUi(en,es){try{return typeof flUi==='function'?flUi(en,es):en}catch{return en}}
function mecEsc(v){return String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))}
let mecSources=[],mecReport=null,mecReportBindings=[];
function mecEl(id){return document.getElementById(id)}
function mecInvalidate(){
  mecReport=null;mecReportBindings=[];
  for(const id of ['mecExportJson','mecExportCsv','mecExportClosureCsv']){const b=mecEl(id);if(b)b.disabled=true}
  const report=mecEl('mecResult');if(report)report.textContent='';
}
function mecInvalidateMapping(){
  mecInvalidate();
  for(const name of ['mecConfirmInterface','mecConfirmStorage','mecConfirmCoverage']){const el=mecEl(name);if(el)el.checked=false}
}
const mecExtraFields=['Boundary','Boundary2','Boundary3','Source','Source2','Source3'];
const mecStorageFields=['Sensible','Latent','OtherStorage'];
function mecStorageMode(l){
  const components=mecEl('mec'+l+'StorageMode')?.value==='components';
  const total=mecEl('mec'+l+'Inventory'),group=mecEl('mec'+l+'Components');
  if(total)total.disabled=components;
  if(group)group.hidden=!components;
  for(const field of mecStorageFields){const el=mecEl('mec'+l+field);if(el)el.disabled=!components}
  mecInvalidateMapping()
}
function mecDescribeSeries(s){
  const d=eaDescriptor(s),unit=String(s.field?.unit||'').trim();
  return{source:s,caseId:mecCaseId(s.caseId),region:d.region||'',field:d.fieldName,sourcePath:d.sourcePath,unit,dimensions:String(s.field?.dimensions||''),
    derived:s.derived===true,column:String(d.column??''),patch:d.patch||'',patches:Array.isArray(d.patches)?d.patches.map(String):[],
    functionObject:d.functionObject||'',operation:d.operation||'',t:s.t,y:s.y,kind:mecUnit(unit)?.dimension||null}
}
function mecDescriptorKey(s){
  return JSON.stringify([s.caseId,s.region,s.field,s.sourcePath,s.unit,s.dimensions,s.derived,s.column,s.patch,s.patches,s.functionObject,s.operation,s.kind])
}
function mecBinding(s){
  return {source:s.source,key:mecDescriptorKey(s),times:Array.from(s.t),values:Array.from(s.y)}
}
function mecBindingCurrent(binding){
  if(!Array.isArray(series)||!series.includes(binding.source))return false;
  const now=mecDescribeSeries(binding.source);
  return mecDescriptorKey(now)===binding.key&&Array.isArray(now.t)&&Array.isArray(now.y)&&now.t.length===binding.times.length&&now.y.length===binding.values.length&&
    binding.times.every((v,i)=>Object.is(v,now.t[i]))&&binding.values.every((v,i)=>Object.is(v,now.y[i]))
}
function mecSeriesIndex(){
  const selected=mecCaseId(mecEl('mecCase')?.value);
  if(selected===null)return[];
  return (typeof eaCaseSeries==='function'?eaCaseSeries(selected):[]).map(mecDescribeSeries)
    .filter(s=>s.caseId!==null&&s.region&&s.sourcePath&&!s.derived&&s.kind&&mecPhysicalPairs(s).length>=2)
}

function mecOptions(rows,kind){
  return'<option value="">'+mecEsc(mecUi('Choose measured source','Elige serie medida'))+'</option>'+
    rows.filter(({item})=>item.kind===kind).map(({index,item})=>
      '<option value="'+index+'">'+mecEsc(item.field+' ['+item.unit+'] · '+item.sourcePath.split(/[\\/]/).at(-1)+
       ' · '+(item.patch||item.patches?.join(', ')||'patch unknown')+
       ' · '+mecPhysicalPairs(item).length+' samples')+'</option>').join('')
}
function mecUpdateSources(force=false){
  const latest=mecSeriesIndex();
  // A refresh cannot reuse an old index after a new OpenFOAM import or case switch.
  // If the exact source objects are unchanged, preserve user selections.
  if(!force&&latest.length===mecSources.length&&
     latest.every((item,i)=>item.source===mecSources[i].source&&mecDescriptorKey(item)===mecDescriptorKey(mecSources[i])&&item.t===mecSources[i].t&&item.y===mecSources[i].y)){
    if(mecReport&&!mecReportBindings.every(mecBindingCurrent))mecInvalidateMapping();
    return
  }
  mecInvalidateMapping();mecSources=latest;
  const groups=[...new Set(mecSources.map(s=>s.region))].sort();
  for(const letter of ['A','B']){
    const region=mecEl('mecRegion'+letter);
    region.innerHTML='<option value="">'+mecEsc(mecUi('Choose actual region','Selecciona región real'))+'</option>'+
      groups.map(g=>'<option value="'+mecEsc(g)+'">'+mecEsc(g)+'</option>').join('');
    region.value=''
  }
  mecRefreshSelectors()
}
function mecRefreshSelectors(){
  mecInvalidateMapping();
  for(const l of ['A','B']){
    const name=mecEl('mecRegion'+l)?.value||'',
      rows=mecSources.map((item,index)=>({item,index})).filter(x=>x.item.region===name);
    for(const [suffix,kind] of [['Inventory','J'],['Interface','W'],...mecStorageFields.map(f=>[f,'J']),...mecExtraFields.map(f=>[f,'W'])]){
      const select=mecEl('mec'+l+suffix),old=select.value;
      select.innerHTML=mecOptions(rows,kind);
      if(rows.some(x=>String(x.index)===old&&x.item.kind===kind))select.value=old
    }
  }
}
function mecReadSelection(id,optional=false){
  const value=mecEl(id)?.value;
  if(optional&&(value===''||value==null))return null;
  const idx=Number(value);
  if(value===''||!Number.isSafeInteger(idx)||idx<0)return undefined;
  const item=mecSources[idx];if(!item||!(Array.isArray(series)&&series.includes(item.source)))return undefined;
  const now=mecDescribeSeries(item.source);
  if(mecDescriptorKey(now)!==mecDescriptorKey(item)||now.t!==item.t||now.y!==item.y)return undefined;
  return now
}
function mecRun(){
  mecInvalidate();
  const caseId=mecCaseId(mecEl('mecCase')?.value),data=[];
  for(const suffix of ['A','B']){
    const name=mecEl('mecRegion'+suffix)?.value,int=mecReadSelection('mec'+suffix+'Interface');
    const components=mecEl('mec'+suffix+'StorageMode').value==='components';
    const inv=components?null:mecReadSelection('mec'+suffix+'Inventory');
    if(!name||!int||(!components&&!inv)){mecEl('mecStatus').textContent=mecUi('Select real regions, measured J inventory and W interface powers.','Selecciona regiones reales, inventario medido en J y potencias de interfaz en W.');return}
    const storageComponents=[];
    if(components){
      for(const [field,kind] of [['Sensible','sensible'],['Latent','latent'],['OtherStorage','other']]){
        const selected=mecReadSelection('mec'+suffix+field,true);
        if(selected===undefined){mecEl('mecStatus').textContent=mecUi('A selected storage source is missing; refresh.','Falta una fuente de almacenamiento seleccionada; actualiza.');return}
        if(selected)storageComponents.push({kind,series:selected})
      }
      if(!storageComponents.length){mecEl('mecStatus').textContent=mecUi('Select at least one measured storage component.','Selecciona al menos un componente medido de almacenamiento.');return}
    }
    const extras=[];
    for(const field of mecExtraFields){
      const kind=field.startsWith('Boundary')?'boundaryOut':'sourceIn',selected=mecReadSelection('mec'+suffix+field,true);
      if(selected)extras.push({kind,series:selected,orientation:Number(mecEl('mec'+suffix+field+'Sign').value)});
      else if(selected===undefined){mecEl('mecStatus').textContent=mecUi('A selected energy source is missing; refresh.','Falta una fuente energética seleccionada; actualiza.');return}
    }
    data.push({name,...(components?{storageComponents}:{inventory:inv}),interfaceFlux:int,
      interfaceOrientation:Number(mecEl('mec'+suffix+'InterfaceSign').value),extras})
  }
  const attestations={
    interfaceSameSurfaceAndNormals:mecEl('mecConfirmInterface').checked,
    storageIsComplete:mecEl('mecConfirmStorage').checked,
    otherTermsComplete:mecEl('mecConfirmCoverage').checked
  };
  const budgetInput=mecEl('mecMaxPoints');
  if(budgetInput.validity?.badInput){mecEl('mecStatus').textContent=mecUi('Enter a valid optional time-point budget.','Introduce un presupuesto de tiempos opcional válido.');return}
  const budget=budgetInput.value.trim();
  const report=mecEvaluate({caseId,regions:data,attestations,maxPoints:budget===''?null:Number(budget)});
  if(!report.valid){mecEl('mecStatus').textContent=report.reason+(report.missing?.length?' · '+report.missing.join('; '):'');return}
  mecReport=report;
  mecReportBindings=data.flatMap(r=>[...(r.storageComponents?r.storageComponents.map(c=>c.series):[r.inventory]),r.interfaceFlux,...r.extras.map(e=>e.series)]).map(mecBinding);
  mecEl('mecStatus').textContent=mecUi('Conditional accounting across actual shared physical time: ',
    'Balance condicionado en tiempo físico compartido: ')+report.commonTimeRange.start+'–'+report.commonTimeRange.end+' s';
  const fmt=n=>n===null||!Number.isFinite(n)?'not available':n.toLocaleString(undefined,{maximumSignificantDigits:7});
  const rows=report.regions.map(r=>'<tr><td>'+mecEsc(r.name)+'</td>'+
    [r.deltaInventory,r.intInterface,r.intBoundary,r.intSources,r.residual,r.relativeResidual===null?null:100*r.relativeResidual].map(fmt)
      .map(v=>'<td>'+mecEsc(v)+'</td>').join('')+'</tr>').join('');
  mecEl('mecResult').innerHTML='<div class="extTableWrap"><table><thead><tr>'+
    ['Region','ΔE inventory [J]','Interface outward [J]','Other outward [J]','Sources inward [J]','Residual [J]','Relative |residual| [%]']
      .map(s=>'<th>'+mecEsc(s)+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div>'+
    '<p>Interface mismatch: ∫(A outward + B outward) dt = '+mecEsc(fmt(report.interface.integratedMismatch))+
    ' J · Time-weighted RMS mismatch = '+mecEsc(fmt(report.interface.timeWeightedRmsPowerMismatch))+' W · system residual = '+
    mecEsc(fmt(report.system.residual))+' J</p>'+
    '<h4>'+mecEsc(mecUi('Individual measured terms','Términos medidos individuales'))+'</h4>'+
    '<div class="extTableWrap"><table><thead><tr>'+[mecUi('Region','Región'),mecUi('Role','Función'),mecUi('Source column','Columna fuente'),mecUi('Signed energy change / integral [J]','Cambio / integral de energía con signo [J]')].map(v=>'<th>'+mecEsc(v)+'</th>').join('')+'</tr></thead><tbody>'+
    report.regions.flatMap(r=>r.terms.map(t=>'<tr>'+[r.name,t.role,t.provenance.sourcePath+' · '+(t.provenance.column||t.provenance.field),fmt(t.change_J??t.integral_J)].map(v=>'<td>'+mecEsc(v)+'</td>').join('')+'</tr>')).join('')+'</tbody></table></div>'+
    '<h4>'+mecEsc(mecUi('Temporal closure (cancellation diagnostic)','Cierre temporal (diagnóstico de cancelación)'))+'</h4>'+
    '<div class="extTableWrap"><table><thead><tr>'+[mecUi('Region','Región'),mecUi('Sum of absolute interval residuals [J]','Suma de residuos absolutos por intervalo [J]'),mecUi('Maximum absolute interval residual [J]','Máximo residuo absoluto por intervalo [J]'),mecUi('Worst interval [s]','Peor intervalo [s]')].map(v=>'<th>'+mecEsc(v)+'</th>').join('')+'</tr></thead><tbody>'+
    report.regions.map(r=>{const p=r.closure.intervals[r.closure.maxAbsIntervalIndex];return '<tr>'+[r.name,fmt(r.closure.sumAbsIntervalResidual_J),fmt(r.closure.maxAbsIntervalResidual_J),p?fmt(p.start_s)+' – '+fmt(p.end_s):'—'].map(v=>'<td>'+mecEsc(v)+'</td>').join('')+'</tr>'}).join('')+'</tbody></table></div>'+
    '<p>'+mecEsc(mecUi('Sum of absolute regional residuals','Suma de residuos regionales absolutos'))+' = '+mecEsc(fmt(report.system.sumAbsRegionalResidual_J))+' J · '+mecEsc(mecUi('Sum of absolute regional interval residuals','Suma de residuos regionales absolutos por intervalo'))+' = '+mecEsc(fmt(report.system.sumAbsRegionalIntervalResidual_J))+' J</p>'+
    '<p class="smallnote">'+mecEsc([...report.warnings,...report.limitations].join(' '))+'</p>';
  mecEl('mecExportJson').disabled=false;mecEl('mecExportCsv').disabled=false;mecEl('mecExportClosureCsv').disabled=false
}
function mecDownload(name,body,mime){
  if(typeof downloadText==='function'){downloadText(name,body,mime);return}
  const uri=URL.createObjectURL(new Blob([body],{type:mime})),a=document.createElement('a');
  a.href=uri;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(uri),2000)
}
function mecExport(kind){
  if(!mecReport)return;
  if(mecCaseId(mecEl('mecCase')?.value)!==mecReport.caseId||!mecReportBindings.length||!mecReportBindings.every(mecBindingCurrent)){
    mecInvalidateMapping();mecEl('mecStatus').textContent=mecUi('Source data or identity changed; reevaluate before exporting.','Cambió la fuente o su identidad; vuelve a evaluar antes de exportar.');return
  }
  const report=mecReport;
  if(kind==='closure')return mecDownload('FoamLens_multiregion_interval_closure.csv',mecClosureCsv(report),'text/csv');
  if(kind==='json')return mecDownload('FoamLens_multiregion_energy.json',JSON.stringify({...report,exportedAt:new Date().toISOString()},null,2),'application/json');
  const lines=['time_s,interface_out_A_W,interface_out_B_W,interface_mismatch_W'];
  report.grid.forEach((t,i)=>lines.push([t,report.regions[0].interfacePower[i],report.regions[1].interfacePower[i],
    report.interface.sumPower[i]].join(',')));
  mecDownload('FoamLens_multiregion_interface_flux.csv',lines.join('\n')+'\n','text/csv')
}
function mecInstall(){
  const host=mecEl('paTools');if(!host||mecEl('mecPanel'))return;
  const panel=document.createElement('details');panel.id='mecPanel';panel.className='extSection';
  const label=(en,es)=>mecEsc(mecUi(en,es));
  const selection=l=>{
    const sign=(field,source)=>'<div class="field"><label>'+label('Measured sign','Signo medido')+'</label><select id="mec'+l+field+'Sign"><option value="1">'+label(source?'As recorded: inward-positive heating':'As recorded: outward-positive',source?'Registrado: calentamiento positivo entrante':'Registrado: salida positiva')+'</option><option value="-1">'+label(source?'Invert: outward-positive cooling':'Invert: inward-positive',source?'Invertir: enfriamiento positivo saliente':'Invertir: entrada positiva')+'</option></select></div>';
    const field=(id,en,es)=>'<div class="field"><label>'+label(en,es)+'</label><select id="mec'+l+id+'"></select></div>';
    return '<div class="extGrid2">'+field('RegionUnused','Actual region '+l,'Región real '+l).replace('mec'+l+'RegionUnused','mecRegion'+l)+
    '<div class="field"><label>'+label('Storage representation','Representación del almacenamiento')+'</label><select id="mec'+l+'StorageMode"><option value="total">'+label('Measured total [J]','Total medido [J]')+'</option><option value="components">'+label('Measured components [J]','Componentes medidos [J]')+'</option></select></div>'+
    field('Inventory','Stored energy [J] — measured total inventory','Energía almacenada [J] — inventario total medido')+
    '<div id="mec'+l+'Components" hidden>'+field('Sensible','Sensible inventory [J] (optional)','Inventario sensible [J] (opcional)')+field('Latent','Latent inventory [J] (optional)','Inventario latente [J] (opcional)')+field('OtherStorage','Other storage [J] (optional)','Otro almacenamiento [J] (opcional)')+'</div>'+
    field('Interface','Interface power [W] — same physical surface','Potencia de interfaz [W] — misma superficie física')+sign('Interface',false)+'</div>'+
    '<details><summary>'+label('Additional boundary and source terms (optional)','Términos adicionales de frontera y fuente (opcionales)')+'</summary><div class="extGrid2">'+
    mecExtraFields.map((id,i)=>field(id,(i<3?'Other boundary power ':'Source power ')+(i%3+1)+' [W]',(i<3?'Otra potencia de frontera ':'Potencia de fuente ')+(i%3+1)+' [W]')+sign(id,i>=3)).join('')+'</div></details>'
  };
  panel.innerHTML='<summary><strong data-fl-en="Granada · Multi-region energy accounting" data-fl-es="Granada · Balance energético multirregión">Granada · Multi-region energy accounting</strong></summary>'+
    '<div class="extSectionBody"><p class="smallnote">Read-only conditional interface/energy balance from physically integrated OpenFOAM postProcessing [J, W] sources. Regions and normals must be verified. This is separate from the automatic energy-flux decomposition audit.</p>'+
    '<div class="extGrid2"><div class="field"><label>OpenFOAM case</label><select id="mecCase"></select></div>'+
    '<div class="field"><label>Optional time-point budget (blank = all; no subsampling)</label><input type="number" min="2" step="1" placeholder="All source times" id="mecMaxPoints"></div></div>'+
    '<h4>Region A</h4>'+selection('A')+'<h4>Region B</h4>'+selection('B')+
    '<label class="extCheck"><input type="checkbox" id="mecConfirmInterface"> I checked that both interface fluxes represent the SAME interface, correct area, orientation and outward-normal convention.</label>'+
    '<label class="extCheck"><input type="checkbox" id="mecConfirmStorage"> I verified that measured J values represent COMPLETE, non-double-counted total energy inventory of both regions (including latent contributions when applicable).</label>'+
    '<label class="extCheck"><input type="checkbox" id="mecConfirmCoverage"> I verified all other boundary/source terms are represented by the selected series or physically zero — not simply missing.</label>'+
    '<div class="extActions"><button class="btn soft" type="button" id="mecRefresh">Refresh measured source catalog</button>'+
    '<button class="btn primary" type="button" id="mecCalculate">Evaluate conditional conservation</button>'+
    '<button class="btn soft" type="button" id="mecExportJson" disabled>Export evidence JSON</button>'+
    '<button class="btn soft" type="button" id="mecExportCsv" disabled>Export interface CSV</button>'+
    '<button class="btn soft" type="button" id="mecExportClosureCsv" disabled>'+label('Export interval closure CSV','Exportar cierre por intervalo CSV')+'</button></div>'+
    '<p id="mecStatus" class="smallnote" aria-live="polite"></p><div id="mecResult"></div></div>';
  host.append(panel);
  const fillCases=()=>{
    const old=mecEl('mecCase').value;
    mecEl('mecCase').innerHTML='<option value="">Select case</option>'+
      (Array.isArray(cases)?cases:[]).filter(c=>mecCaseId(c.id)!==null).map(c=>'<option value="'+mecCaseId(c.id)+'">'+mecEsc(c.name)+'</option>').join('');
    if([...mecEl('mecCase').options].some(o=>o.value===old))mecEl('mecCase').value=old;
    if(!mecEl('mecCase').value&&cases?.length)mecEl('mecCase').value=String(cases[0].id)
  };
  const refresh=()=>{fillCases();mecUpdateSources()};
  mecEl('mecCase').addEventListener('change',()=>mecUpdateSources(true));
  for(const l of ['A','B']){
    mecEl('mecRegion'+l).addEventListener('change',mecRefreshSelectors);
    mecEl('mec'+l+'StorageMode').addEventListener('change',()=>mecStorageMode(l));
    for(const name of ['Inventory','Interface','InterfaceSign',...mecStorageFields,...mecExtraFields.flatMap(f=>[f,f+'Sign'])])
      mecEl('mec'+l+name).addEventListener('change',mecInvalidateMapping);
    mecStorageMode(l)
  }
  for(const name of ['mecConfirmInterface','mecConfirmStorage','mecConfirmCoverage'])
    mecEl(name).addEventListener('change',mecInvalidate);
  mecEl('mecMaxPoints').addEventListener('input',mecInvalidate);
  mecEl('mecRefresh').onclick=refresh;mecEl('mecCalculate').onclick=mecRun;
  mecEl('mecExportJson').onclick=()=>mecExport('json');
  mecEl('mecExportCsv').onclick=()=>mecExport('csv');
  mecEl('mecExportClosureCsv').onclick=()=>mecExport('closure');
  panel.addEventListener('toggle',()=>{if(panel.open)refresh()});
  try{if(typeof flApplyBilingualText==='function')flApplyBilingualText(panel)}catch{}
  refresh()
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mecInstall,{once:true});else mecInstall();
window.FoamLensMultiregionEnergy={evaluate:mecEvaluate,source:mecSource,units:mecUnit};
