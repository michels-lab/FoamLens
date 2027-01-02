/* FoamLens Granada #156 — physical phase/momentum evidence explorer.
 * Read-only query UI for the already-existing Field Mapping, cell alignment,
 * phase classes, unit metadata and native OpenFOAM field ingestion.
 */
/* FOAMLENS_PHYSICS_EXPLORER_CORE_START */
const PE_STATS=['count','mean','median','p5','p25','p75','p95','min','max','std','volume','volumeFraction'];
const PE_VOLUME_STATS=['volume','volumeFraction'];
const PE_TYPES=['field','phase','momentum'];
const PE_SUBSETS=['whole','liquid','mushy','solid'];
function peFinite(raw){
  if(typeof raw==='number')return Number.isFinite(raw)?raw:NaN;
  if(typeof raw!=='string'||!raw.trim()||!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw.trim()))return NaN;
  let n=Number(raw);return Number.isFinite(n)?n:NaN
}
// Canonical seven-exponent vector; never remove separators, which aliases
// distinct or malformed dimensions (for example 3 followed by 0 versus 30).
function peDimensionKey(raw){
  if(typeof raw!=='string')return null;
  const m=raw.trim().match(/^\[([^\[\]]+)\]$/);
  if(!m)return null;
  const v=m[1].trim().split(/\s+/).map(peFinite);
  return v.length===7&&v.every(Number.isFinite)?'['+v.join(' ')+']':null
}
function peHasDimension(descriptor,expected){
  return descriptor?.dimensions?.length===1&&peDimensionKey(descriptor.dimensions[0])===expected
}
function peUniqueSorted(xs){
  return [...new Set(xs.map(peFinite).filter(Number.isFinite))].sort((a,b)=>a-b)
}
function peDescriptors(c,region,type,mapping={}){
  const rows=(c?.volumeFieldInventory||[]).filter(f=>String(f.region||'')===String(region||'')&&String(f.name||'').trim());
  const groups=new Map();
  for(const r of rows){
    const name=String(r.name),x=groups.get(name)||{name,region:String(region||''),times:[],sources:[],dimensions:new Set(),kind:new Set(),partitions:new Set()};
    x.times.push(r.time);if(r.sourcePath)x.sources.push(r.sourcePath);
    if(r.dimensions)x.dimensions.add(peDimensionKey(String(r.dimensions))||String(r.dimensions));
    if(r.kind)x.kind.add(String(r.kind));
    x.partitions.add(String(r.partition||''));groups.set(name,x)
  }
  // The inventory records only original file paths/time/partition. The independently
  // inspected Discovery field headers carry the authoritative dimensions and kind.
  for(const group of groups.values()){
    const inspected=(c?.discoveryModel?.fields||[]).filter(f=>
      String(f.name||'')===group.name&&String(f.region||'')===group.region);
    for(const metadata of inspected){
      if(metadata.dimensions)group.dimensions.add(peDimensionKey(String(metadata.dimensions))||String(metadata.dimensions));
      if(metadata.kind)group.kind.add(String(metadata.kind));
    }
  }
  const alpha=String(mapping.liquidFraction||'');
  const momentum=[mapping.velocity,mapping.darcyAcceleration,mapping.buoyancyAcceleration,mapping.pressureGradientAcceleration].filter(Boolean).map(String);
  const phase=[alpha,mapping.solidFraction,mapping.temperature,mapping.coolingRate,mapping.solidificationRate].filter(Boolean).map(String);
  return [...groups.values()].filter(d=>type==='field'||(type==='phase'?phase.includes(d.name):momentum.includes(d.name))).map(d=>({
    name:d.name,region:d.region,times:peUniqueSorted(d.times),sources:[...new Set(d.sources)],
    dimensions:[...d.dimensions],kinds:[...d.kind],partitions:[...d.partitions],
    role:Object.keys(mapping).find(key=>mapping[key]===d.name)||'unmapped'
  })).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}))
}
function peValidate(config,descriptor,alphaDescriptor){
  const fail=reason=>({ok:false,reason});
  if(!PE_TYPES.includes(config?.type))return fail('Choose an explicit analysis type.');
  if(!descriptor||descriptor.name!==String(config.field||'')||descriptor.region!==String(config.region||''))return fail('Selected field not independently found in this case and region.');
  if(!descriptor.times?.length)return fail('No real physical file times for this field.');
  if(!PE_SUBSETS.includes(config.subset))return fail('Unknown phase subset.');
  if(!PE_STATS.includes(config.statistic))return fail('Unsupported source statistic.');
  if(PE_VOLUME_STATS.includes(config.statistic)&&config.weighting!=='volume')return fail('Volume and volume fraction require original cell-volume weighting.');
  if(!['value','magnitude','x','y','z'].includes(config.component))return fail('Unsupported vector/scalar component.');
  if(descriptor.kinds.length>1||descriptor.dimensions.length>1)return fail('Field kind or physical dimensions vary across selected sources.');
  if(descriptor.dimensions.some(d=>!peDimensionKey(d)))return fail('Malformed original OpenFOAM dimensional exponents.');
  const kind=descriptor.kinds[0]||'unknown';
  if(kind==='scalar'&&config.component!=='value')return fail('Scalar field cannot be projected as vector component.');
  if(kind==='vector'&&config.component==='value')return fail('Vector field requires magnitude or X/Y/Z component.');
  if(!['scalar','vector'].includes(kind))return fail('Only known scalar and vector fields can be analyzed here.');
  if(config.subset!=='whole'){
    const lo=peFinite(config.low),hi=peFinite(config.high);
    if(!(lo>=0&&hi<=1&&lo<=hi))return fail('Phase thresholds must satisfy 0 ≤ low ≤ high ≤ 1.');
    if(!alphaDescriptor||alphaDescriptor.region!==descriptor.region||
       alphaDescriptor.region!==String(config.region||'')||
       alphaDescriptor.kinds.length!==1||alphaDescriptor.kinds[0]!=='scalar'||
       !alphaDescriptor.times.length||alphaDescriptor.name==='')return fail('Phase subset needs a genuinely mapped scalar alphaL from the same case and region.');
    if(!peHasDimension(alphaDescriptor,'[0 0 0 0 0 0 0]'))
      return fail('Liquid-fraction field must have sourced dimensionless OpenFOAM dimensions.');
  }
  return{ok:true,reason:'',kind,unitEvidence:descriptor.dimensions.length===1?'sourced':'missing'};
}
// Volume weighting requires a real same-time cell-volume field and explicit
// confirmation of mesh/cell ordering. No inferred geometry or resampling.
function peVolumeDescriptor(config,descriptor,volume){
  if(config.weighting!=='volume')return {ok:true};
  if(config.volumeOrderConfirmed!==true)return {ok:false,reason:'Confirm original mesh and cell ordering of the volume field.'};
  if(!volume||volume.name!==config.volumeField||volume.region!==descriptor.region||volume.kinds.length!==1||volume.kinds[0]!=='scalar'||!peHasDimension(volume,'[0 3 0 0 0 0 0]'))return {ok:false,reason:'Select a same-region source scalar cell-volume field [0 3 0 0 0 0 0].'};
  return {ok:true}
}
function peVolumeStats(values,weights,statistic){
  if(!Array.isArray(values)||!Array.isArray(weights)||values.length!==weights.length||!values.length)return null;
  let scale=0,wscale=0,min=Infinity,max=-Infinity;
  for(let i=0;i<values.length;i++){
    const x=values[i],w=weights[i];if(!Number.isFinite(x)||!Number.isFinite(w)||w<=0)return null;
    scale=Math.max(scale,Math.abs(x));wscale=Math.max(wscale,w);min=Math.min(min,x);max=Math.max(max,x)
  }
  // Compensated reductions over the source arrays; only exact quantiles
  // require an ordered auxiliary array. No per-cell normalized copies.
  const sum=term=>{let s=0,c=0;for(let i=0;i<weights.length;i++){const x=term(i),n=s+x;c+=Math.abs(s)>=Math.abs(x)?(s-n)+x:(x-n)+s;s=n}return s+c};
  for(const w of weights)if(w/wscale<=0)return null;
  const total=sum(i=>weights[i]/wscale),volume=total*wscale;
  if(!Number.isFinite(volume)||volume<=0)return null;
  const out={count:values.length,volume_m3:volume};
  if(statistic==='count')return out;
  if(statistic==='mean'||statistic==='std'){
    const mean=Math.max(-1,Math.min(1,sum(i=>(scale?values[i]/scale:0)*(weights[i]/wscale))/total));
    if(statistic==='mean')out.mean=mean*scale;
    else out.std=Math.sqrt(Math.max(0,Math.min(1,sum(i=>{const d=(scale?values[i]/scale:0)-mean;return (weights[i]/wscale)*d*d})/total)))*scale;
  }else if(statistic==='min'||statistic==='max')out[statistic]=statistic==='min'?min:max;
  else{
    const q={median:.5,p5:.05,p25:.25,p75:.75,p95:.95}[statistic];if(q===undefined)return null;
    const rows=values.map((v,i)=>({v,w:weights[i]/wscale})).sort((a,b)=>a.v-b.v);
    let cum=0;out[statistic]=rows.at(-1).v;
    for(const row of rows){cum+=row.w;if(cum>=q*total){out[statistic]=row.v;break}}
  }
  return out
}
function peVolumeFrame(fieldSet,phaseSet,volumeSet,config,classify){
  if(!peSamePartitions(fieldSet,volumeSet)||phaseSet&&!peSamePartitions(fieldSet,phaseSet))throw Error('Field, phase and volume partition sets differ');
  const values=[],weights=[],raw=peDigestBuilder();
  let total=0,totalVolumeM3=0,correction=0;
  const part=x=>String(x.partition||'');
  const volumes=new Map(volumeSet.map(x=>[part(x),x])),phases=new Map((phaseSet||[]).map(x=>[part(x),x]));
  for(const field of fieldSet){
    const volume=volumes.get(part(field)),phase=phases.get(part(field)),sources=[field,volume,...(phase?[phase]:[])];
    const counts=sources.filter(x=>!x.uniform).map(x=>x.values.length);
    if(!counts.length||!counts[0]||counts.some(n=>n!==counts[0]))throw Error('Physical cell population unknown or inconsistent in volume-weighted partition');
    const n=counts[0],at=(x,i)=>x.uniform?x.uniformValue:x.values[i];
    total+=n;
    for(let i=0;i<n;i++){
      const f=at(field,i),value=field.kind==='scalar'?peFinite(f):config.component==='magnitude'?Math.hypot(...f.map(peFinite)):peFinite(f[['x','y','z'].indexOf(config.component)]);
      const weight=peFinite(at(volume,i)),alpha=phase?peFinite(at(phase,i)):null;
      if(!Number.isFinite(value)||!Number.isFinite(weight)||weight<=0||phase&&(!Number.isFinite(alpha)||alpha<0||alpha>1))throw Error('Invalid original field, phase or positive volume value');
      const y=weight-correction,next=totalVolumeM3+y;correction=(next-totalVolumeM3)-y;totalVolumeM3=next;
      if(!phase||classify(alpha,config.low,config.high)===config.subset){values.push(value);weights.push(weight)}
    }
    // Bind all source components, phases and weights, including excluded cells.
    for(const x of sources)raw.add({time:x.time,ok:true,sources:[x.sourcePath],valueBlocks:x.uniform?[x.uniformValue]:x.values,issues:[part(x),x.kind,String(x.uniform),String(n)]})
  }
  if(!Number.isFinite(totalVolumeM3)||totalVolumeM3<=0)throw Error('Nonfinite total original cell volume');
  return {values,weights,total,countKnown:true,totalVolumeM3,rawDigest:raw.finish()}
}
function peAccumulator(config,descriptor,stats){
  if(!descriptor)return{ok:false,reason:'No original OpenFOAM source',rows:[]};
  if(!PE_STATS.includes(config.statistic)||PE_VOLUME_STATS.includes(config.statistic)&&config.weighting!=='volume')return{ok:false,reason:'Invalid statistic or missing volume weighting',rows:[]};
  const rows=[],excluded=[],expected=new Set(descriptor.times),attempted=new Set();
  let duplicate=false;
  function add(record){
    const physicalTime=peFinite(record?.time);
    if(!Number.isFinite(physicalTime)||!expected.has(physicalTime)){excluded.push({time:record?.time??null,reason:'not in source files or invalid physical time'});return}
    if(attempted.has(physicalTime)){duplicate=true;return}
    attempted.add(physicalTime);
    if(!record.ok){excluded.push({time:physicalTime,reason:String(record.reason||'missing source')});return}
    if(!Array.isArray(record.values)){excluded.push({time:physicalTime,reason:'no usable aligned cell measurements'});return}
    const sourcePaths=Array.isArray(record.sources)?record.sources:[];
    if(!sourcePaths.length||sourcePaths.some(path=>typeof path!=='string'||!path.trim())){
      excluded.push({time:physicalTime,reason:'original OpenFOAM field source path missing; cannot certify provenance'});return
    }
    let invalid=0;for(const x of record.values)if(!Number.isFinite(peFinite(x)))invalid++;
    if(invalid){excluded.push({time:physicalTime,reason:invalid+' invalid original cell values (not silently omitted)'});return}
    const values=Array.from(record.values,peFinite),
      known=record.countKnown!==false&&Number.isSafeInteger(record.total)&&record.total>=values.length;
    if(!values.length&&!(known&&record.total>0&&(config.statistic==='count'||PE_VOLUME_STATS.includes(config.statistic))&&config.subset!=='whole')){
      excluded.push({time:physicalTime,reason:'no usable aligned cell measurements for selected statistic'});return
    }
    const weighted=config.weighting==='volume';
    const summary=weighted?(values.length?peVolumeStats(values,record.weights,PE_VOLUME_STATS.includes(config.statistic)?'count':config.statistic):{count:0,volume_m3:0}):values.length?stats(values,known?record.total:null,config.statistic):{count:0};
    if(weighted&&(!known||!summary||!Number.isFinite(record.totalVolumeM3)||record.totalVolumeM3<=0||summary.volume_m3>record.totalVolumeM3*(1+1e-12))){excluded.push({time:physicalTime,reason:'invalid or missing source cell-volume evidence'});return}
    if(weighted&&config.statistic==='volume')summary.volume=summary.volume_m3;
    if(weighted&&config.statistic==='volumeFraction')summary.volumeFraction=Math.min(1,summary.volume_m3/record.totalVolumeM3);
    if(!Number.isFinite(summary[config.statistic])||(config.statistic==='count'&&!known)){excluded.push({time:physicalTime,reason:'statistic unavailable'});return}
    rows.push({timeS:physicalTime,statistic:config.statistic,value:summary[config.statistic],
      nCells:known?summary.count:null,sampleValues:values.length,
      totalCells:known?record.total:null,populationKnown:known,
      sources:[...new Set(sourcePaths.map(path=>path.trim()))],issues:record.issues||[],
      estimatesUnweighted:!weighted,...(weighted?{selectedVolumeM3:summary.volume_m3,totalVolumeM3:record.totalVolumeM3,volumeFraction:Math.min(1,summary.volume_m3/record.totalVolumeM3)}:{})})
  }
  function finish(){
  if(duplicate)return{ok:false,reason:'Duplicate source physical time makes evidence ambiguous.',rows:[]};
  for(const time of expected)if(!attempted.has(time))excluded.push({time,reason:'actual original source time was never sampled'});
  rows.sort((a,b)=>a.timeS-b.timeS);
  const distinct=peUniqueSorted(rows.map(x=>x.timeS));
  if(distinct.length!==rows.length)return{ok:false,reason:'Duplicate source physical time makes evidence ambiguous.',rows:[]};
  if(!rows.length)return{ok:false,reason:'No source-backed physical-time samples could be evaluated.',rows:[],excluded};
  return{ok:true,schema:'foamlens/physics-evidence-explorer/1',
    caseId:config.caseId,caseName:config.caseName||'',type:config.type,field:config.field,
    region:config.region,component:config.component,subset:config.subset,
    thresholds:config.subset==='whole'?null:{low:peFinite(config.low),high:peFinite(config.high)},
    statistic:config.statistic,weighting:config.weighting==='volume'?'volume':'cell',configurationEvidence:config.dictionaryEvidence||{status:'not-analyzed',files:[],summary:{discovered:0,parsed:0,entries:0,unreadable:0},interpretation:{status:'not-provided',noAutomaticPhysicsInference:true}},volumeField:config.weighting==='volume'?config.volumeField:null,volumeOrderConfirmed:config.weighting==='volume'&&config.volumeOrderConfirmed===true,dimensions:config.statistic==='volume'?'[0 3 0 0 0 0 0]':config.statistic==='volumeFraction'||config.statistic==='count'?'[0 0 0 0 0 0 0]':descriptor.dimensions.length===1?descriptor.dimensions[0]:null,sourceDimensions:descriptor.dimensions.length===1?descriptor.dimensions[0]:null,
    role:descriptor.role,physicalWindowS:{from:descriptor.times[0],to:descriptor.times.at(-1)},rows,excluded,
    observations:[
      config.weighting==='volume'?'Volume-weighted descriptive statistics use original positive cell volumes at exact field time; quantiles are inverse weighted empirical CDF. Cell ordering is user-confirmed, not independently certified.':'Results are unweighted descriptive statistics of the original available cell values, not physical volume-weighted averages.',
      'Physical times correspond to actual source field files. Unavailable times are reported, never interpolated or fabricated.',
      'A liquid/mushy/solid classification reflects the user-configured liquid fraction thresholds, not independently verified phase thermodynamics.',
      'Magnitude or component of mapped momentum fields is a sourced measurement, not proof that Darcy, buoyancy or pressure-gradient term is dominant.',
      'No causal, metallurgical recalescence or global momentum-balance conclusion follows automatically from this report.',
      'Solver dictionary entries are source observations only; includes/macros and runtime activation are not independently resolved.'
    ],
    interpretation:{status:'not-provided',userText:'',noAutomaticPhysicsInference:true},
    noExtrapolation:true,noCaseMutation:true,sourceBacked:true,
    completion:excluded.length||rows.some(r=>r.issues.length)?'partial-evidence':'sourced-evidence'
  }}
  return{add,finish}
}
function peAssemble(config,descriptor,samples,stats){
  const acc=peAccumulator(config,descriptor,stats);if(!acc.add)return acc;
  for(const row of samples||[])acc.add(row);return acc.finish()
}
function peWindow(times,from,to){
  const lo=from===''||from==null?-Infinity:peFinite(from),hi=to===''||to==null?Infinity:peFinite(to);
  if(Number.isNaN(lo)||Number.isNaN(hi)||lo>hi)throw Error('Invalid physical time window');
  const selected=peUniqueSorted(times).filter(t=>t>=lo&&t<=hi);
  if(!selected.length)throw Error('No original field times within selected window');
  return selected
}
// Build the selected field/region clocks once, rather than scanning the entire
// inventory for each frame. Keep the actual records, not synthesized paths.
function peSourceIndex(c,d){
  const index=new Map();
  for(const record of c?.volumeFieldInventory||[]){
    if(record.name!==d.name||String(record.region||'')!==d.region)continue;
    const time=peFinite(record.time);if(!Number.isFinite(time))continue;
    let rows=index.get(time);if(!rows){rows=[];index.set(time,rows)}
    rows.push(record)
  }
  return index
}
// A decomposed field can have matching phase/volume partitions and still be
// incomplete if all omit the same processor. Other original fields at the
// exact region/time are independent witnesses; never invent missing paths.
function pePartitionWitness(c,region){
  const byTime=new Map();
  for(const row of c?.volumeFieldInventory||[]){
    const time=peFinite(row.time),part=String(row.partition||'');
    if(String(row.region||'')!==region||!Number.isFinite(time)||!part)continue;
    if(!byTime.has(time))byTime.set(time,new Set());byTime.get(time).add(part)
  }
  return byTime
}
function peCheckPartitionWitness(records,time,witness){
  if(!records.length||!records.some(r=>String(r.partition||'')))return;
  const present=new Set(records.map(r=>String(r.partition||''))),expected=witness?.get(time)||new Set();
  if([...expected].some(p=>!present.has(p)))throw Error('Original decomposed field omits partition(s) evidenced by other source fields at this time: '+[...expected].filter(p=>!present.has(p)).join(', '));
}
function peExactRecords(c,d,time,index=null){
  const records=(index||peSourceIndex(c,d)).get(time)||[];
  const seen=new Set();let reconstructed=false,decomposed=false;
  for(const r of records){
    const part=String(r.partition||'');
    if(seen.has(part)||typeof r.sourcePath!=='string'||!r.sourcePath.trim())throw Error('Ambiguous original partition or missing source path');
    seen.add(part);if(part)decomposed=true;else reconstructed=true;
  }
  if(reconstructed&&decomposed)throw Error('Mixed reconstructed and decomposed source at one physical time');
  return records.slice().sort((a,b)=>String(a.partition||'').localeCompare(String(b.partition||''),undefined,{numeric:true}))
}
async function peLoadExact(c,d,time,load,alive=()=>true,index=null,witness=null){
  const records=peExactRecords(c,d,time,index),out=[];
  peCheckPartitionWitness(records,time,witness||pePartitionWitness(c,d.region));
  for(const r of records){
    if(!alive())throw Error('Source analysis cancelled');
    const x=await load(r);
    if(!alive())throw Error('Source analysis cancelled');
    if(!x?.supported||x.sourcePath!==r.sourcePath||peFinite(x.time)!==time||
       String(x.region||'')!==d.region||String(x.partition||'')!==String(r.partition||'')||
       x.kind!==d.kinds[0]||x.fieldClass!==(x.kind==='scalar'?'volScalarField':'volVectorField')||x.object!==d.name||(x.dimensions&&!peDimensionKey(String(x.dimensions)))||(d.dimensions.length===1&&(!peDimensionKey(d.dimensions[0])||peDimensionKey(String(x.dimensions||''))!==peDimensionKey(d.dimensions[0]))))
      throw Error('Original field identity, kind, dimensions or parsed source unavailable: '+r.sourcePath);
    const valid=v=>x.kind==='scalar'?Number.isFinite(peFinite(v)):Array.isArray(v)&&v.length===3&&Array.from(v,a=>Number.isFinite(peFinite(a))).every(Boolean);
    if(x.uniform){if(!valid(x.uniformValue))throw Error('Invalid uniform source values: '+r.sourcePath)}
    else if(!Array.isArray(x.values)||!Number.isSafeInteger(x.declaredCount)||x.declaredCount!==x.values.length||
      x.count!==x.values.length||x.loadMeta?.closed===false||!Array.from(x.values,valid).every(Boolean))throw Error('Incomplete original cell list: '+r.sourcePath);
    out.push(x)
  }
  return out
}
// Descriptive cell statistics of the requested component; no volume weighting.
 // Sorting is required only for exact sample quantiles. Scale before summing
 // to avoid overflow in a finite mean/RMS/std. Keep all values, never sample.
function peSelectedStats(values,total,statistic){
  const count=values.length,out={count};
  if(!count||statistic==='count')return out;
  let min=Infinity,max=-Infinity,scale=0;
  for(const x of values){if(!Number.isFinite(x))return out;min=Math.min(min,x);max=Math.max(max,x);scale=Math.max(scale,Math.abs(x))}
  if(statistic==='min'||statistic==='max'){out[statistic]=statistic==='min'?min:max;return out}
  if(statistic==='mean'||statistic==='std'){
    let sum=0,correction=0;
    for(const x of values){const y=scale?x/scale:0,t=sum+y;correction+=Math.abs(sum)>=Math.abs(y)?(sum-t)+y:(y-t)+sum;sum=t}
    const mean=Math.max(-1,Math.min(1,(sum+correction)/count));
    if(statistic==='mean'){out.mean=mean*scale;return out}
    let square=0,extra=0;
    for(const x of values){const diff=(scale?x/scale:0)-mean,y=diff*diff,t=square+y;extra+=Math.abs(square)>=Math.abs(y)?(square-t)+y:(y-t)+square;square=t}
    out.std=Math.sqrt(Math.max(0,Math.min(1,(square+extra)/count)))*scale;return out
  }
  const q={median:.5,p5:.05,p25:.25,p75:.75,p95:.95}[statistic];
  if(q===undefined)return out;
  const sorted=Float64Array.from(values);sorted.sort();
  const p=(count-1)*q,lo=Math.floor(p),hi=Math.ceil(p),w=p-lo;
  out[statistic]=sorted[lo]*(1-w)+sorted[hi]*w;return out
}
// Use the existing component projector, but reject any reduction in length
// (e.g. finite components whose vector norm overflows). Otherwise filtering
// an invalid vector could silently shift cell-to-phase correspondence.
function peStrictProjection(set,component,project){
  for(const x of set){const p=project(x,component);const expected=x.uniform?1:x.values.length;
    if(!p?.ok||!Array.isArray(p.values)||p.values.length!==expected||!p.values.every(Number.isFinite))throw Error('Nonfinite or omitted original projected cells: '+x.sourcePath)
  }
}
function peRawFieldDigest(time,sets){
  const raw=peDigestBuilder();
  for(const x of sets.flat())raw.add({time,ok:true,sources:[x.sourcePath],valueBlocks:x.uniform?[x.uniformValue]:x.values,issues:[String(x.partition||''),x.kind,String(x.uniform),String(x.count??'')]});
  return raw.finish()
}
function peSamePartitions(a,b){
  const key=x=>String(x.partition||'');
  const aa=new Set(a.map(key)),bb=new Set(b.map(key));
  return aa.size===a.length&&bb.size===b.length&&aa.size===bb.size&&[...aa].every(k=>bb.has(k))
}
function peCsv(report){
  const quote=x=>'"'+String(x??'').replace(/"/g,'""')+'"';
  const rows=[['time_s','status','statistic','value','selected_cells','total_cells','dimensions','case_id','region','field','component','subset','sources_json','issues_json','weighting','volume_field','selected_volume_m3','total_volume_m3','volume_fraction']];
  for(const r of report.rows)rows.push([r.timeS,'available',r.statistic,r.value,r.nCells,r.totalCells,report.dimensions,report.caseId,report.region,report.field,report.component,report.subset,JSON.stringify(r.sources),JSON.stringify(r.issues),report.weighting,report.volumeField,r.selectedVolumeM3,r.totalVolumeM3,r.volumeFraction]);
  for(const r of report.excluded)rows.push([r.time,'unavailable',report.statistic,null,null,null,report.dimensions,report.caseId,report.region,report.field,report.component,report.subset,'[]',JSON.stringify([r.reason]),report.weighting,report.volumeField,null,null,null]);
  return rows.map(r=>r.map(quote).join(',')).join('\n')+'\n'
}
// An exported scientific report must still describe the exact ORIGINAL cell
// values and paths it was calculated from, even if the selected case object
// and inventory arrays were mutated in place after the analysis. A pair of
// rolling numerical fingerprints is a change detector, NOT a cryptographic
// authenticity claim. Re-reading and recomputing the actual result is
// independently required before export.
function peDigestBuilder(){
  const bytes=new DataView(new ArrayBuffer(8));
  let h1=0x811c9dc5,h2=0x9e3779b9,count=0;
  const mix=value=>{
    const b=value&255;h1=Math.imul(h1^b,16777619)>>>0;
    h2=(Math.imul(h2^b,2246822519)+3266489917)>>>0;
  };
  const tag=text=>{
    const str=String(text);
    // Length delimiters prevent concatenated records from aliasing.
    for(let n=str.length,i=0;i<4;i++){mix(n);n=Math.floor(n/256)}
    for(let i=0;i<str.length;i++){const c=str.charCodeAt(i);mix(c);mix(c>>>8)}
  };
  function add(record){
    tag(JSON.stringify({time:record?.time??null,ok:record?.ok===true,
      reason:String(record?.reason||''),total:record?.total??null,
      countKnown:record?.countKnown===true,sources:record?.sources||[],
      issues:record?.issues||[],rawDigest:record?.rawDigest||null,totalVolumeM3:record?.totalVolumeM3??null}));
    const weights=record?.weights||[];tag(String(weights.length));for(const w of weights){bytes.setFloat64(0,peFinite(w),true);for(let k=0;k<8;k++)mix(bytes.getUint8(k))}
    const values=Array.isArray(record?.values)?record.values:[];
    const blocks=Array.isArray(record?.valueBlocks)?record.valueBlocks:null;
    const write=raw=>{bytes.setFloat64(0,peFinite(raw),true);for(let k=0;k<8;k++)mix(bytes.getUint8(k))};
    if(blocks){
      // Same one-level flattening and digest order as the original dense
      // vector payload, without allocating another full scalar array.
      let length=0;
      for(let i=0;i<blocks.length;i++)if(i in blocks){
        const block=blocks[i];
        if(Array.isArray(block)){for(let j=0;j<block.length;j++)if(j in block)length++}
        else length++
      }
      count+=length;tag(String(length));
      for(let i=0;i<blocks.length;i++)if(i in blocks){
        const block=blocks[i];
        if(Array.isArray(block)){for(let j=0;j<block.length;j++)if(j in block)write(block[j])}
        else write(block)
      }
    }else{
      count+=values.length;tag(String(values.length));
      for(const raw of values)write(raw)
    }
  }
  return{add,finish:()=>[h1.toString(16).padStart(8,'0'),h2.toString(16).padStart(8,'0'),count].join(':')}
}
function peEvidenceDigest(samples){
  const digest=peDigestBuilder();for(const record of samples||[])digest.add(record);return digest.finish()
}
async function peScan(config,descriptor,times,read,stats,alive,progress=()=>{},yieldNow=async()=>{}){
  const acc=peAccumulator(config,{...descriptor,times},stats),digest=peDigestBuilder();
  if(!acc.add)return{report:acc,sourceDigest:null};
  for(let i=0;i<times.length;i++){
    if(!alive())return{cancelled:true};
    let row;try{row=await read(times[i])}catch(e){row={time:times[i],ok:false,reason:String(e?.message||e)}}
    if(!alive())return{cancelled:true};
    acc.add(row);digest.add(row);row=null;
    progress(i+1,times.length);
    if((i&7)===7)await yieldNow()
  }
  if(!alive())return{cancelled:true};
  return{report:acc.finish(),sourceDigest:digest.finish()}
}
async function peReauditEvidence(bound,read,stats,alive){
  const fail=reason=>({ok:false,reason});
  if(!bound||typeof read!=='function'||typeof stats!=='function'||typeof alive!=='function'||
     !Array.isArray(bound.fieldSet)||!bound.fieldSet.length||!bound.config||
     !bound.descriptor||typeof bound.reportSignature!=='string'||
     typeof bound.sourceDigest!=='string')
    return fail('Original source evidence or verification contract missing.');
  const scan=await peScan(bound.config,bound.descriptor,bound.fieldSet,read,stats,alive);
  if(scan.cancelled)return fail('Source selection changed while verifying export.');
  const updated=scan.report;
  if(!updated.ok||scan.sourceDigest!==bound.sourceDigest||
     JSON.stringify(updated)!==bound.reportSignature)
    return fail('Original numerical source evidence changed; repeat analysis before exporting.');
  return{ok:true,report:updated}
}

const PE_DICTIONARY_FILES=new Set(['fvmodels','fvoptions','fvschemes','fvsolution']);
function peDictionaryEvidence(c,region=''){
  const wanted=String(region||'');
  const discovered=(c?.discoveryModel?.dictionaries||[]).filter(d=>
    PE_DICTIONARY_FILES.has(String(d.name||d.fileName||'').toLowerCase())&&
    (!wanted||!d.region||String(d.region)===wanted));
  const entries=Array.isArray(c?.physicalMetadataEntries)?c.physicalMetadataEntries:[];
  const errors=Array.isArray(c?.physicalMetadataErrors)?c.physicalMetadataErrors:[];
  const discoveredRegion=new Map(discovered.map(d=>[String(d.sourcePath||''),String(d.region||'')]));
  const files=discovered.map(d=>{
    const name=String(d.name||d.fileName||''),sourcePath=String(d.sourcePath||'');
    const fileRegion=discoveredRegion.get(sourcePath)||'';
    const found=entries.filter(e=>String(e.sourcePath||'')===sourcePath&&
      String(e.fileName||'').toLowerCase()===name.toLowerCase()&&
      (!wanted||!fileRegion||fileRegion===wanted));
    const error=errors.find(e=>String(e.sourcePath||'')===sourcePath);
    const oversized=Number(d.size)>8*1024*1024;
    const status=oversized?'not-parsed-size-limit':error?'parse-error':found.length?'parsed':'no-readable-entries';
    return{fileName:name,section:String(d.section||''),region:String(d.region||''),sourcePath,
      sizeBytes:Number.isFinite(Number(d.size))?Number(d.size):null,status,
      entries:found.map(e=>({path:String(e.path||e.key||''),key:String(e.key||''),rawValue:String(e.rawValue??e.value??''),
        dimensions:String(e.dimensions||''),sourcePath:String(e.sourcePath||'')})) ,
      error:error?String(error.error||'dictionary read failed'):''
    }
  });
  const parsed=files.filter(f=>f.status==='parsed').length;
  return{schema:'foamlens/openfoam-dictionary-evidence/1',region:wanted||'all',
    status:!files.length?'not-discovered':parsed===files.length?'sourced':'partial',
    files,summary:{discovered:files.length,parsed,entries:files.reduce((n,f)=>n+f.entries.length,0),
      unreadable:files.filter(f=>f.status!=='parsed').length},
    limitations:[
      'Dictionary values are direct source observations only; they do not prove a model was active during every solver time or applied to the selected region.',
      'OpenFOAM #include and macro expansion is not resolved by this evidence view.',
      'Evidence is bound to the imported File snapshot; re-import the case to observe later on-disk dictionary edits.',
      'No force dominance, causality, constitutive behavior or physical validity is inferred from dictionary names or coefficients.'
    ],
    interpretation:{status:'not-provided',noAutomaticPhysicsInference:true}
  }
}
/* FOAMLENS_PHYSICS_EXPLORER_CORE_END */
function peUi(en,es){try{return typeof flUi==='function'?flUi(en,es):en}catch{return en}}
function peEsc(x){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
let peLast=null,peBound=null,peRequest=0,peActiveDescriptors=[];
function peEl(id){return document.getElementById(id)}
function peInvalidate(msg=''){
  peRequest++;peLast=null;peBound=null;
  for(const id of ['peExport','peExportCsv','peCancel']){const b=peEl(id);if(b)b.disabled=true}
  const out=peEl('peResult');if(out)out.textContent='';
  const cv=peEl('pePlot'),ctx=cv?.getContext?.('2d');if(ctx)ctx.clearRect(0,0,cv.width,cv.height);
  if(msg&&peEl('peStatus'))peEl('peStatus').textContent=msg
}
function peSelectedCase(){return (Array.isArray(cases)?cases:[]).find(c=>String(c.id)===String(peEl('peCase')?.value))}
function peContext(){
  const c=peSelectedCase(),region=peEl('peRegion')?.value||'',type=peEl('peType')?.value||'field';
  const mapping=c?(typeof fmMappingForRegion==='function'?fmMappingForRegion(c,region):pmMappingForCase(c,region)):{};
  return{c,region,type,mapping}
}
function peOption(value,label){return'<option value="'+peEsc(value)+'">'+peEsc(label)+'</option>'}
function peChoose(el,items,old){
  if(!el)return;el.innerHTML=items.map(([k,v])=>peOption(k,v)).join('');
  if(items.some(([k])=>String(k)===String(old)))el.value=old
}
function peWeightingControls(){
  const weighted=peEl('peWeighting').value==='volume',old=peEl('peStatistic').value;
  peEl('peVolumeControls').hidden=!weighted;peEl('peVolumeConfirmLabel').hidden=!weighted;
  peChoose(peEl('peStatistic'),PE_STATS.filter(x=>weighted||!PE_VOLUME_STATS.includes(x)).map(x=>[x,x==='volume'?peUi('Selected volume [m³]','Volumen seleccionado [m³]'):x==='volumeFraction'?peUi('Selected volume fraction [0–1]','Fracción volumétrica seleccionada [0–1]'):x]),old);
  if(!weighted)peEl('peVolumeConfirm').checked=false
}
function peRefresh(type='cases'){
  peInvalidate();
  const all=Array.isArray(cases)?cases:[];
  if(type==='cases'){
    const c=peEl('peCase'),old=c.value;
    peChoose(c,[['','Select real OpenFOAM case'],...all.map(x=>[x.id,x.name||x.id])],old);
    if(!c.value&&all.some(x=>String(x.id)===String(activeContextCaseId)))c.value=String(activeContextCaseId)
  }
  if(type==='cases'||type==='region'){
    const {c}=peContext(),sel=peEl('peRegion'),old=sel.value;
    const regions=c?[...new Set((c.volumeFieldInventory||[]).map(x=>String(x.region||'')))]:[];
    peChoose(sel,[...regions.map(r=>[r,r||'Default region'])],old)
  }
  const {c,region,type:analysis,mapping}=peContext(),sel=peEl('peField'),old=sel.value;
  peActiveDescriptors=c?peDescriptors(c,region,analysis,mapping):[];
  peChoose(sel,peActiveDescriptors.map(d=>[d.name,d.name+' · '+d.role]),old);
  const d=peActiveDescriptors.find(d=>d.name===sel.value),scalar=d?.kinds.length===1&&d.kinds[0]==='scalar',
    comp=peEl('peComponent'),oldComp=comp.value;
  peChoose(comp,scalar?[['value','Scalar value']]:[['magnitude','Vector magnitude'],['x','X'],['y','Y'],['z','Z']],oldComp);
  const hasAlpha=peActiveDescriptors.find(d=>d.name===mapping.liquidFraction)||
    (c?peDescriptors(c,region,'field',mapping).find(d=>d.name===mapping.liquidFraction):null);
  const validAlpha=hasAlpha&&hasAlpha.kinds.length===1&&hasAlpha.kinds[0]==='scalar'&&
    peHasDimension(hasAlpha,'[0 0 0 0 0 0 0]');
  const ss=peEl('peSubset'),selected=ss.value;
  peChoose(ss,[['whole','Whole material domain'],...(validAlpha?[['liquid','Liquid'],['mushy','Mushy'],['solid','Solid']]:[])],selected);
  const volumes=c?peDescriptors(c,region,'field',mapping).filter(d=>d.kinds.length===1&&d.kinds[0]==='scalar'&&peHasDimension(d,'[0 3 0 0 0 0 0]')):[];
  peChoose(peEl('peVolumeField'),[['','Select original cell volume'],...volumes.map(d=>[d.name,d.name+' [m³]'])],peEl('peVolumeField')?.value);
  peEl('peVolumeConfirm').checked=false;peWeightingControls();
  peEl('peStatus').textContent=c?('Detected '+peActiveDescriptors.length+
    ' distinct real source fields. '+(validAlpha?'Phase subsets available.':'Phase subsets unavailable: map a verified dimensionless liquid fraction.')):
    'Import a real case first. No synthetic fields.'
}
async function peRead(c,descriptor,alpha,config,time,alive=()=>true,indexes={}){
  // Reuse the actual native/JS parser, bypass its metadata-only cache for auditable replay.
  const load=r=>pmLoadRecord(r,{fresh:true});
  const fieldSet=await peLoadExact(c,descriptor,time,load,alive,indexes.field,indexes.witness);
  if(!fieldSet?.length)return{time,ok:false,reason:'source field missing at actual time'};
  const issues=[],records=[];
  if(config.weighting==='volume'){
    const v=indexes.volumeDescriptor;
    if(!peVolumeDescriptor(config,descriptor,v).ok||!v.times.includes(time))return {time,ok:false,reason:'Original cell-volume field missing or unverified at exact time'};
    const volumeSet=await peLoadExact(c,v,time,load,alive,indexes.volume,indexes.witness);
    if(!volumeSet.length)return {time,ok:false,reason:'Original cell-volume field unavailable'};
    const phaseSet=config.subset==='whole'?null:alpha&&alpha.times.includes(time)?await peLoadExact(c,alpha,time,load,alive,indexes.phase,indexes.witness):[];
    if(phaseSet&&!phaseSet.length)return {time,ok:false,reason:'Exact phase source missing'};
    return {time,ok:true,...peVolumeFrame(fieldSet,phaseSet,volumeSet,config,pmClassifyPhase),sources:[...fieldSet,...(phaseSet||[]),...volumeSet].map(f=>f.sourcePath),issues}
  }
  peStrictProjection(fieldSet,config.component,pmComponentValues);
  if(config.subset==='whole'){
    const aligned=pmAlignedComponents(fieldSet,config.component);
    issues.push(...aligned.issues);
    if(issues.length)return{time,ok:false,reason:'Incomplete or unaligned original partitions: '+issues.join('; ')};
    for(const chunk of aligned.chunks)for(const v of chunk.a)records.push(v);
    if(!aligned.chunks.length)return{time,ok:false,reason:issues.join('; ')||'no aligned source'};
    const known=aligned.chunks.every(x=>x.countKnown!==false);
    if(!known&&config.statistic==='count')return{time,ok:false,reason:'uniform-only field cannot supply known physical cell count'};
    if(!known&&aligned.chunks.length>1)return{time,ok:false,reason:'Partition cell counts unknown; cannot combine uniform representatives with other cell populations'};
    if(!known)issues.push('Uniform source value; physical population count unavailable');
    return{time,ok:true,values:records,total:known?records.length:null,countKnown:known,
      sources:fieldSet.map(f=>f.sourcePath).filter(Boolean),issues,rawDigest:peRawFieldDigest(time,[fieldSet])}
  }
  if(!alpha)return{time,ok:false,reason:'no dimensionless liquid fraction source'};
  if(!alpha.times.includes(time))return{time,ok:false,reason:'phase subset alphaL missing at requested physical time'};
  const phaseSet=await peLoadExact(c,alpha,time,load,alive,indexes.phase,indexes.witness);
  if(!phaseSet?.length)return{time,ok:false,reason:'phase subset source missing'};
  if(!peSamePartitions(fieldSet,phaseSet))return{time,ok:false,reason:'Source and phase partition sets differ'};
  peStrictProjection(phaseSet,'value',pmComponentValues);
  const aligned=pmAlignedComponents(fieldSet,config.component,phaseSet,'value');
  issues.push(...aligned.issues);
  if(issues.length)return{time,ok:false,reason:'Incomplete or unaligned source/phase partitions: '+issues.join('; ')};
  if(!aligned.chunks.length)return{time,ok:false,reason:'no cell-aligned source'};
  if(aligned.chunks.some(chunk=>chunk.b.some(v=>!Number.isFinite(peFinite(v))||peFinite(v)<0||peFinite(v)>1)))
    return{time,ok:false,reason:'Source liquid fractions outside [0, 1] or non-finite; phase membership cannot be inferred'};
  let total=0;const raw=peDigestBuilder();
  raw.add({time,ok:true,values:[],sources:[],rawDigest:peRawFieldDigest(time,[fieldSet,phaseSet])});
  for(const chunk of aligned.chunks){
    // Include unselected values and phase membership in the source receipt.
    raw.add({time,ok:true,values:chunk.a,sources:[String(chunk.partition||'')],issues:['field']});
    raw.add({time,ok:true,values:chunk.b,sources:[String(chunk.partition||'')],issues:['phase']});
    const selection=pmFilterByPhase(chunk.a,chunk.b,config.subset,config.low,config.high);
    for(const v of selection.values)records.push(v);total+=selection.total
  }
  const known=aligned.chunks.every(x=>x.countKnown!==false);
  if(!known&&aligned.chunks.length>1)return{time,ok:false,reason:'Partition cell counts unknown; cannot combine phase-filtered uniform representatives with other cell populations'};
  if(!known)issues.push('Uniform source value; physical population count unavailable');
  return{time,ok:true,values:records,total:known?total:null,countKnown:known,
    sources:[...fieldSet,...phaseSet].map(f=>f.sourcePath).filter(Boolean),issues,rawDigest:raw.finish()}
}
function peChart(r){
  const el=peEl('pePlot');if(!el||!r?.rows?.length)return;
  const ctx=el.getContext('2d');if(!ctx)return;
  const width=Math.max(270,el.clientWidth||610),height=215,dpr=Math.min(2,window.devicePixelRatio||1);
  el.width=Math.round(width*dpr);el.height=Math.round(height*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
  const x0=r.rows[0].timeS,x1=r.rows.at(-1).timeS,xmin=48,xmax=width-18,ymin=25,ymax=height-30;
  let min=Infinity,max=-Infinity;for(const row of r.rows){min=Math.min(min,row.value);max=Math.max(max,row.value)}
  ctx.strokeStyle='#708399';ctx.beginPath();ctx.moveTo(xmin,ymin);ctx.lineTo(xmin,ymax);ctx.lineTo(xmax,ymax);ctx.stroke();
  const xp=t=>x0===x1?(xmin+xmax)/2:xmin+(t-x0)/(x1-x0)*(xmax-xmin),
    yp=y=>min===max?(ymin+ymax)/2:ymax-(y-min)/(max-min)*(ymax-ymin);
  // Render POINTS ONLY: connecting across missing files would imply an interpolated trajectory.
  ctx.fillStyle='#4ca9db';
  for(const p of r.rows){ctx.beginPath();ctx.arc(xp(p.timeS),yp(p.value),3.4,0,2*Math.PI);ctx.fill()}
  ctx.fillStyle='#aebccc';ctx.font='11px sans-serif';
  ctx.fillText(x0.toPrecision(5)+' s',xmin,height-9);
  ctx.fillText(x1.toPrecision(5)+' s',Math.max(xmin,xmax-85),height-9);
  ctx.fillText((r.statistic==='volume'?'m³':r.statistic==='volumeFraction'?'volume fraction':r.statistic)+' · exact source points',xmin+7,15)
}

function peDictionaryHtml(evidence){
  const files=evidence?.files||[],rows=files.flatMap(f=>f.entries.length?f.entries.map(e=>({file:f,path:e.path,value:e.rawValue,dimensions:e.dimensions,status:f.status})):
    [{file:f,path:'—',value:f.error||f.status,dimensions:'',status:f.status}]);
  if(!files.length)return'<div class="smallnote"><b>Solver dictionary evidence:</b> No fvModels, fvOptions, fvSchemes or fvSolution source file was discovered for this case/region.</div>';
  const shown=rows.slice(0,100);
  return'<details class="smallnote" style="margin-top:8px"><summary><b>Solver dictionary evidence</b> · '+peEsc(evidence.summary.parsed)+' / '+peEsc(evidence.summary.discovered)+' files parsed · '+peEsc(evidence.summary.entries)+' entries</summary>'+
    '<p>Direct source observations only. Includes/macros are not expanded; this does not prove runtime activation or physical dominance.</p>'+
    '<div class="extTableWrap"><table class="extTable"><thead><tr><th>Source</th><th>Dictionary path</th><th>Observed value</th><th>Dimensions / status</th></tr></thead><tbody>'+
    shown.map(r=>'<tr>'+[r.file.sourcePath,r.path,r.value,r.dimensions||r.status].map(v=>'<td>'+peEsc(v)+'</td>').join('')+'</tr>').join('')+
    '</tbody></table></div>'+(rows.length>shown.length?'<p>Preview: first 100 entries; JSON export contains all entries.</p>':'')+'</details>'
}
async function peRun(){
  peInvalidate('Loading source OpenFOAM fields at exact written times…');
  const token=peRequest,{c,region,type,mapping}=peContext();
  if(!c){peEl('peStatus').textContent='Choose a source OpenFOAM case';return}
  const field=peEl('peField').value,d=peActiveDescriptors.find(d=>d.name===field),
    alpha=peDescriptors(c,region,'field',mapping).find(x=>x.name===mapping.liquidFraction),
    cfg={caseId:c.id,caseName:c.name,type,field,region,component:peEl('peComponent').value,
      statistic:peEl('peStatistic').value,subset:peEl('peSubset').value,
      low:peEl('peLow').value,high:peEl('peHigh').value,from:peEl('peFrom').value,to:peEl('peTo').value,weighting:peEl('peWeighting').value,volumeField:peEl('peVolumeField').value,volumeOrderConfirmed:peEl('peVolumeConfirm').checked,dictionaryEvidence:peDictionaryEvidence(c,region)};
  const checked=peValidate(cfg,d,alpha);
  const volume=peDescriptors(c,region,'field',mapping).find(x=>x.name===cfg.volumeField),volumeCheck=checked.ok?peVolumeDescriptor(cfg,d,volume):checked;
  if(!volumeCheck.ok){peEl('peStatus').textContent=volumeCheck.reason;return}
  if(!checked.ok){peEl('peStatus').textContent=checked.reason;return}
  const initialInventory=c.volumeFieldInventory,initialModel=c.discoveryModel,initialMetadata=c.physicalMetadataEntries,initialMetadataErrors=c.physicalMetadataErrors,initialMetadataFiles=c.physicalMetadataFiles;
  let allTimes;try{allTimes=peWindow(d.times,cfg.from,cfg.to)}catch(e){peEl('peStatus').textContent=e.message;return}
  const alive=()=>token===peRequest&&peSelectedCase()===c&&c.volumeFieldInventory===initialInventory&&c.discoveryModel===initialModel&&c.physicalMetadataEntries===initialMetadata&&c.physicalMetadataErrors===initialMetadataErrors&&c.physicalMetadataFiles===initialMetadataFiles,
    indexes={field:peSourceIndex(c,d),phase:alpha?peSourceIndex(c,alpha):null,volumeDescriptor:volume,volume:volume?peSourceIndex(c,volume):null,witness:pePartitionWitness(c,region)};
  peEl('peCancel').disabled=false;
  const scan=await peScan(cfg,d,allTimes,time=>peRead(c,d,alpha,cfg,time,alive,indexes),peSelectedStats,alive,
    (done,total)=>{peEl('peStatus').textContent=done+' / '+total+' original physical times analyzed'},
    ()=>typeof scannerYield==='function'?scannerYield():Promise.resolve());
  if(token!==peRequest)return;
  peEl('peCancel').disabled=true;
  if(scan.cancelled||!alive()){peInvalidate('Source selection changed; analysis cancelled.');return}
  const report=scan.report;
  if(!report.ok){peEl('peStatus').textContent=report.reason;return}
  peLast=report;peBound={case:c,inventory:c.volumeFieldInventory,model:c.discoveryModel,metadataEntries:c.physicalMetadataEntries,metadataErrors:c.physicalMetadataErrors,metadataFiles:c.physicalMetadataFiles,
    descriptor:d,mapping,fieldSet:allTimes,alpha:alpha||null,volume:volume||null,config:cfg,
    reportSignature:JSON.stringify(report),sourceDigest:scan.sourceDigest,report};
  const fmt=n=>Number(n).toLocaleString(undefined,{maximumSignificantDigits:7});
  peEl('peStatus').textContent=report.rows.length+' source point(s), '+report.excluded.length+
    ' unavailable time(s); observations only, not a physical-mechanism diagnosis.';
  peEl('peResult').innerHTML='<div class="extTableWrap"><table class="extTable"><thead><tr>'+
    ['Physical time [s]','Statistic','Value','Physical cells','Selected volume [m³]','Volume fraction','Sources'].map(x=>'<th>'+peEsc(x)+'</th>').join('')+
    '</tr></thead><tbody>'+report.rows.slice(0,100).map(x=>'<tr>'+
      [fmt(x.timeS),x.statistic,fmt(x.value),x.nCells??'Unknown',x.selectedVolumeM3==null?'—':fmt(x.selectedVolumeM3),x.volumeFraction==null?'—':fmt(x.volumeFraction),x.sources.join(', ')||'Source paths unavailable']
      .map(y=>'<td>'+peEsc(y)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+ (report.rows.length>100?'<p class="smallnote">Preview: first 100 of '+report.rows.length+' rows; JSON/CSV includes all original rows.</p>':'')+
    (report.excluded.length?'<div class="smallnote">Unavailable times: '+peEsc(report.excluded.slice(0,30).map(x=>x.time+': '+x.reason).join('; ')+(report.excluded.length>30?' … full exclusions in export':''))+'</div>':'')+
    peDictionaryHtml(report.configurationEvidence)+
    '<div class="smallnote"><b>Observations:</b> '+peEsc(report.observations.join(' '))+
    ' <b>Interpretation:</b> not provided; scientific interpretation requires independent physical evidence.</div>';
  peChart(report);peEl('peExport').disabled=false;peEl('peExportCsv').disabled=false
}
async function peExport(format='json'){
  if(!peLast||!peBound)return;
  const bound=peBound,token=peRequest,{c,region,type,mapping}=peContext();
  const current=peDescriptors(c,region,type,mapping).find(x=>x.name===peLast.field);
  const config={caseId:c?.id,caseName:c?.name,type,field:peEl('peField')?.value,
    region,component:peEl('peComponent')?.value,statistic:peEl('peStatistic')?.value,
    subset:peEl('peSubset')?.value,low:peEl('peLow')?.value,high:peEl('peHigh')?.value,from:peEl('peFrom')?.value,to:peEl('peTo')?.value,weighting:peEl('peWeighting')?.value,volumeField:peEl('peVolumeField')?.value,volumeOrderConfirmed:peEl('peVolumeConfirm')?.checked,dictionaryEvidence:peDictionaryEvidence(c,region)};
  if(c!==bound.case||c?.volumeFieldInventory!==bound.inventory||
      c?.discoveryModel!==bound.model||c?.physicalMetadataEntries!==bound.metadataEntries||c?.physicalMetadataErrors!==bound.metadataErrors||c?.physicalMetadataFiles!==bound.metadataFiles||JSON.stringify(current)!==JSON.stringify(bound.descriptor)||
      JSON.stringify(mapping)!==JSON.stringify(bound.mapping)||
      JSON.stringify(config)!==JSON.stringify(bound.config)||
      JSON.stringify(peLast)!==bound.reportSignature){
    peInvalidate('Case, source metadata, measured report or inputs changed. Re-run before export.');return
  }
  const button=peEl('peExport');if(button?.disabled)return;
  button.disabled=true;peEl('peExportCsv').disabled=true;peEl('peCancel').disabled=false;
  const status=peEl('peStatus');
  if(status)status.textContent='Re-reading original OpenFOAM samples before scientific export…';
  const currentAlpha=peDescriptors(c,region,'field',mapping).find(x=>x.name===mapping.liquidFraction),
    volume=peDescriptors(c,region,'field',mapping).find(x=>x.name===config.volumeField),
    indexes={field:peSourceIndex(c,current),phase:currentAlpha?peSourceIndex(c,currentAlpha):null,volumeDescriptor:volume,volume:volume?peSourceIndex(c,volume):null,witness:pePartitionWitness(c,region)};
  if(config.weighting==='volume'&&JSON.stringify(volume||null)!==JSON.stringify(bound.volume)){peInvalidate('Original volume metadata changed; repeat analysis.');return}
  if(typeof pmParseMetadataFiles!=='function'){peInvalidate('Fresh solver dictionary replay is unavailable; re-import the case before export.');return}
  const dictionaryPaths=new Set((c.discoveryModel?.dictionaries||[]).filter(d=>PE_DICTIONARY_FILES.has(String(d.name||'').toLowerCase())).map(d=>String(d.sourcePath||'')));
  const dictionaryFiles=(c.physicalMetadataFiles||[]).filter(d=>PE_DICTIONARY_FILES.has(String(d.fileName||'').toLowerCase())&&dictionaryPaths.has(String(d.sourcePath||'')));
  const dictionaryReplay=await pmParseMetadataFiles(dictionaryFiles);
  if(token!==peRequest||peBound!==bound)return;
  const replayEvidence=peDictionaryEvidence({...c,physicalMetadataEntries:dictionaryReplay.entries,physicalMetadataErrors:dictionaryReplay.errors},region);
  if(JSON.stringify(replayEvidence)!==JSON.stringify(bound.config.dictionaryEvidence)){
    peInvalidate('Imported solver dictionary evidence changed or became unreadable; re-import and re-run before export.');return
  }
  const check=await peReauditEvidence(bound,
    time=>peRead(c,current,currentAlpha,config,time,()=>token===peRequest&&peBound===bound,indexes),peSelectedStats,
    ()=>token===peRequest&&peBound===bound&&peSelectedCase()===c);
  if(token!==peRequest||peBound!==bound)return;
  if(!check.ok){peInvalidate(check.reason);return}
  const csv=format==='csv',text=csv?peCsv(check.report):JSON.stringify({...check.report,exportedAt:new Date().toISOString()},null,2),
    name='FoamLens_phase_momentum_evidence.'+(csv?'csv':'json'),mime=csv?'text/csv':'application/json';
  if(typeof downloadText==='function')downloadText(name,text,mime);
  else{const u=URL.createObjectURL(new Blob([text],{type:mime})),a=document.createElement('a');
    a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1200)}
  if(status)status.textContent='Source verified again. Exported evidence corresponds to original cell values.';
  if(button)button.disabled=false;peEl('peExportCsv').disabled=false;peEl('peCancel').disabled=true
}
function peInstall(){
  const host=document.getElementById('generalAnalysisModules')||document.getElementById('paTools');
  if(!host||peEl('pePanel'))return;
  const box=document.createElement('details');box.id='pePanel';box.className='detailBlock';
  box.innerHTML='<summary><b data-fl-en="Granada · Phase / Momentum Evidence Explorer" data-fl-es="Granada · Explorador de evidencia de fase y momentum">Granada · Phase / Momentum Evidence Explorer</b></summary>'+
   '<p class="smallnote">Source-backed field statistics. Uses existing Field Mapping and phase classification. No automatic mechanism verdict. Only exact OpenFOAM source-file times.</p>'+
   '<div class="extGrid2"><div class="field"><label>Case</label><select id="peCase"></select></div>'+
   '<div class="field"><label>Analysis type</label><select id="peType"><option value="field">Source field</option><option value="phase">Phase change</option><option value="momentum">Momentum</option></select></div>'+
   '<div class="field"><label>Material region</label><select id="peRegion"></select></div>'+
   '<div class="field"><label>Original mapped variable</label><select id="peField"></select></div>'+
   '<div class="field"><label>Component</label><select id="peComponent"></select></div>'+
   '<div class="field"><label>Spatial subset</label><select id="peSubset"></select></div>'+
   '<div class="field"><label>Statistic</label><select id="peStatistic">'+PE_STATS.map(x=>peOption(x,x==='volume'?peUi('Selected volume [m³]','Volumen seleccionado [m³]'):x==='volumeFraction'?peUi('Selected volume fraction [0–1]','Fracción volumétrica seleccionada [0–1]'):x)).join('')+'</select></div>'+
   '<div class="field"><label>'+peUi('Weighting','Ponderación')+'</label><select id="peWeighting"><option value="cell">'+peUi('Cell count','Por celda')+'</option><option value="volume">'+peUi('Original cell volume','Volumen original de celda')+'</option></select></div>'+
   '<div class="field" id="peVolumeControls" hidden><label>'+peUi('Original cell-volume field','Campo original de volumen')+'</label><select id="peVolumeField"></select></div>'+
   '<label id="peVolumeConfirmLabel" hidden><input type="checkbox" id="peVolumeConfirm"> '+peUi('I verified same mesh and cell ordering for the volume and analyzed fields.','Verifiqué la misma malla y orden de celdas para el volumen y campos analizados.')+'</label>'+
   '<div class="field"><label>Original physical source times</label><span class="smallnote">All selected exact field times; no interpolation</span></div>'+
   '<div class="field"><label>From [s] (optional)</label><input id="peFrom" type="number" step="any"></div>'+
   '<div class="field"><label>To [s] (optional)</label><input id="peTo" type="number" step="any"></div>'+
   '<div class="field"><label>Solid / mushy liquid-fraction threshold</label><input id="peLow" type="number" min="0" max="1" step="any" value=".05"></div>'+
   '<div class="field"><label>Mushy / liquid threshold</label><input id="peHigh" type="number" min="0" max="1" step="any" value=".95"></div></div>'+
   '<div class="extActions"><button type="button" class="btn soft" id="peRefresh">Refresh original sources</button>'+
   '<button type="button" class="btn primary" id="peRun">Analyze and plot source statistics</button>'+
   '<button type="button" class="btn soft" id="peCancel" disabled>Cancel</button>'+
   '<button type="button" class="btn soft" id="peExport" disabled>Export auditable JSON</button>'+
   '<button type="button" class="btn soft" id="peExportCsv" disabled>Export all CSV</button></div>'+
   '<p id="peStatus" class="smallnote" aria-live="polite"></p><canvas id="pePlot" style="width:100%;height:215px" aria-label="Discrete original OpenFOAM field time statistics"></canvas>'+
   '<div id="peResult"></div>';
  host.appendChild(box);
  peEl('peRefresh').onclick=()=>peRefresh('cases');peEl('peRun').onclick=()=>void peRun();
  peEl('peExport').onclick=()=>void peExport('json');peEl('peExportCsv').onclick=()=>void peExport('csv');peEl('peCancel').onclick=()=>peInvalidate('Analysis or export cancelled. No partial output retained.');
  for(const [id,scope] of [['peCase','cases'],['peRegion','field'],['peType','field'],['peField','component']]){
    peEl(id).addEventListener('change',()=>peRefresh(scope))
  }
  for(const id of ['peWeighting','peVolumeField'])peEl(id).addEventListener('change',()=>{peEl('peVolumeConfirm').checked=false;peWeightingControls();peInvalidate('Weighting changed; confirm source alignment and re-run.')});
  for(const id of ['peComponent','peSubset','peStatistic','peLow','peHigh','peFrom','peTo','peVolumeConfirm'])
    peEl(id).addEventListener(['peLow','peHigh','peFrom','peTo'].includes(id)?'input':'change',
      ()=>peInvalidate('Inputs changed. Re-run source analysis before exporting.'));
  box.addEventListener('toggle',()=>{if(box.open){if(peLast)peChart(peLast);else peRefresh('cases')}});
  try{if(typeof flApplyBilingualText==='function')flApplyBilingualText(box)}catch{}
  peRefresh('cases')
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',peInstall,{once:true});else peInstall();
window.FoamLensPhysicsEvidenceExplorer={descriptors:peDescriptors,validate:peValidate,assemble:peAssemble};
