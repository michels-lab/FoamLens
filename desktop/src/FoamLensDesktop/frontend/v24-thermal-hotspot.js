/* Isolate this module from the legacy Thermal Analysis script in the concatenated desktop bundle. */
(()=>{
'use strict';
/* FoamLens — thermal hotspot and fixed thermocouple screening from original OpenFOAM frames. */
/* FOAMLENS_THERMAL_HOTSPOT_CORE_START */
function flHotspotNumber(x){
 if(typeof x==='number')return Number.isFinite(x)?x:NaN;
 if(typeof x!=='string'||!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(x.trim()))return NaN;
 return Number.isFinite(Number(x))?Number(x):NaN
}
function flHotspotDimensions(raw,temperature){
 if(typeof raw!=='string')return false;
 const m=raw.trim().match(/^\[([^\[\]]+)\]$/);if(!m)return false;
 const v=m[1].trim().split(/\s+/).map(flHotspotNumber);
 return v.length===7&&v.every((n,i)=>n===(temperature&&i===3?1:0))
}
function flHotspotTimes(raw){
 if(!Array.isArray(raw)||!raw.length)throw Error('No original physical times');
 const t=raw.map(flHotspotNumber);if(t.some(v=>!Number.isFinite(v))||new Set(t).size!==t.length)throw Error('Invalid or duplicate original time');
 return t.sort((a,b)=>a-b)
}
function flHotspotFrame(group,region,time,frame,temperature){
 const rec=(group.records||[]).filter(x=>String(x.region||'')===region&&flHotspotNumber(x.time)===time);
 if(rec.length!==1||String(rec[0].partition||'')||!rec[0].sourcePath||frame?.layout?.mode!=='reconstructed'||frame.storage!=='volume'||frame.set?.length!==1)throw Error('Exact reconstructed source field and mesh required; reconstruct processor data first');
 const a=frame.set[0],m=frame.mesh,n=m?.cellCount,v=frame.fieldValues;
 if(a.sourcePath!==rec[0].sourcePath||flHotspotNumber(a.time)!==time||String(a.region||'')!==region||String(a.partition||'')||!a.supported||a.kind!=='scalar'||!flHotspotDimensions(a.dimensions,temperature)||(a.object!=null&&a.object!==group.name))throw Error('Original field header, path, time, region or dimensions mismatch');
 const meshTime=frame.meshInfo?.snapshot?.time??m.meshTime??null;
 if(meshTime!==null&&(!Number.isFinite(flHotspotNumber(meshTime))||flHotspotNumber(meshTime)>time))throw Error('Mesh snapshot is later than field');
 if(!Number.isSafeInteger(n)||n<1||v?.length!==n||m.cellCenters?.length!==3*n)throw Error('Original cell association mismatch');
 if(!a.uniform&&(!Array.isArray(a.values)&&!ArrayBuffer.isView(a.values)||a.count!==n||a.declaredCount!==n||a.values.length!==n||a.loadMeta?.closed===false))throw Error('Incomplete original scalar list');
 for(let i=0;i<n;i++){
  const x=flHotspotNumber(a.uniform?a.uniformValue:a.values[i]);
  if(!Number.isFinite(x)||x<0||(!temperature&&x>1)||v[i]!==x)throw Error('Invalid or altered original scalar value at cell '+i)
 }
 return {mesh:m,values:v,path:rec[0].sourcePath,meshTime,meshPaths:frame.meshInfo?.snapshot?.sourcePaths||frame.layout?.snapshot?.sourcePaths||null}
}
function flHotspotSameMesh(a,b){
 if(!a||!b||a.cellCount!==b.cellCount||a.faceCount!==b.faceCount||a.pointCount!==b.pointCount)return false;
 for(const key of ['points','faceOffsets','facePoints','owners','neighbours','cellCenters']){
  const x=a[key],y=b[key];if(!x||!y||x.length!==y.length)return false;
  if(x!==y)for(let i=0;i<x.length;i++)if(x[i]!==y[i])return false
 }
 return true
}
function flHotspotXYZ(mesh,i){return [mesh.cellCenters[3*i],mesh.cellCenters[3*i+1],mesh.cellCenters[3*i+2]]}
function flHotspotMax(mesh,v,delta,volumes=null){
 let max=-Infinity;for(const x of v){if(!Number.isFinite(x)||x<0)throw Error('Invalid absolute temperature');if(x>max)max=x}
 let ties=0,first=-1,near=0,centroid=[0,0,0],lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],volume=0,volumeCentroid=[0,0,0];
 if(volumes&&volumes.length!==v.length)throw Error('Missing physical cell volumes');
 for(let i=0;i<v.length;i++){
  if(v[i]===max){if(first<0)first=i;ties++}
  if(max-v[i]<=delta){const p=flHotspotXYZ(mesh,i);near++;for(let j=0;j<3;j++){if(!Number.isFinite(p[j]))throw Error('Invalid cell center');centroid[j]+=(p[j]-centroid[j])/near;lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j])}
   if(volumes){const w=volumes[i];if(!Number.isFinite(w)||w<=0||!Number.isFinite(volume+w))throw Error('Invalid measured cell volume');volume+=w;for(let j=0;j<3;j++)volumeCentroid[j]+=(p[j]-volumeCentroid[j])*(w/volume)}
  }
 }
 return {temperatureK:max,exactMaxCount:ties,uniqueCellId:ties===1?first:null,uniqueXYZM:ties===1?flHotspotXYZ(mesh,first):null,nearMaxCellCount:near,nearMaxCellCenterMeanM:centroid,nearMaxBoundsM:[lo,hi],nearMaxVolumeM3:volumes?volume:null,nearMaxVolumeCentroidM:volumes?volumeCentroid:null}
}
// Original internal-face adjacency. A point/edge touch is not connectivity.
// Only two masks and reusable linear arrays are retained, never a time-cell
// matrix or a dense adjacency matrix.
function flHotspotRegions(mesh,volumes=null){
 const n=mesh.cellCount,owners=mesh.owners,neighbors=mesh.neighbours;
 if(!Number.isSafeInteger(n)||n<1||n>=0xffffffff||!owners||!neighbors||neighbors.length>owners.length||owners.length!==mesh.faceCount)throw Error('Invalid hot-region topology');
 if(volumes&&(volumes.length!==n||!volumes.every(v=>Number.isFinite(v)&&v>0)))throw Error('Invalid hot-region volumes');
 for(let f=0;f<neighbors.length;f++)if(!Number.isSafeInteger(owners[f])||!Number.isSafeInteger(neighbors[f])||owners[f]<0||owners[f]>=n||neighbors[f]<0||neighbors[f]>=n||owners[f]===neighbors[f])throw Error('Invalid internal-face hot-region adjacency');
 const parent=new Uint32Array(n),rank=new Uint8Array(n),counts=new Uint32Array(n),weights=volumes?new Float64Array(n):null,hasMaximum=new Uint8Array(n);
 let current=new Uint8Array(n),previous=new Uint8Array(n),started=false;
 function root(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i}
 function join(a,b){a=root(a);b=root(b);if(a===b)return;if(rank[a]<rank[b])[a,b]=[b,a];parent[b]=a;if(rank[a]===rank[b])rank[a]++}
 return (values,max,delta)=>{
  if(values.length!==n||!Number.isFinite(max)||!Number.isFinite(delta)||delta<0)throw Error('Invalid hot-region frame');
  rank.fill(0);counts.fill(0);hasMaximum.fill(0);if(weights)weights.fill(0);
  let overlap=0,union=0,overlapVolume=0,unionVolume=0,hotCount=0;
  for(let i=0;i<n;i++){
   const v=values[i];if(!Number.isFinite(v)||v>max)throw Error('Invalid hot-region temperature');
   const active=max-v<=delta?1:0;current[i]=active;
   if(active){parent[i]=i;hotCount++}
   if(started){
    if(active||previous[i]){union++;if(volumes)unionVolume+=volumes[i]}
    if(active&&previous[i]){overlap++;if(volumes)overlapVolume+=volumes[i]}
   }
  }
  for(let f=0;f<neighbors.length;f++){const a=owners[f],b=neighbors[f];if(current[a]&&current[b])join(a,b)}
  for(let i=0;i<n;i++)if(current[i]){const r=root(i);counts[r]++;if(weights)weights[r]+=volumes[i];if(values[i]===max)hasMaximum[r]=1}
  let componentCount=0,maxComponents=0,largestWeight=-Infinity,largestRoot=null,largestTieCount=0;
  for(let i=0;i<n;i++)if(counts[i]){
   componentCount++;maxComponents+=hasMaximum[i];
   const w=weights?weights[i]:counts[i];
   if(!Number.isFinite(w)||w<=0)throw Error('Invalid hot-region component weight');
   if(w>largestWeight){largestWeight=w;largestRoot=i;largestTieCount=1}else if(w===largestWeight)largestTieCount++
  }
  if(!hotCount||!componentCount)throw Error('No source cells in hot region');
  let largest=null;
  if(largestTieCount===1){
   const center=[0,0,0];let mass=0,firstCell=null;
   for(let i=0;i<n;i++)if(current[i]&&root(i)===largestRoot){
    if(firstCell===null)firstCell=i;const w=volumes?volumes[i]:1,p=flHotspotXYZ(mesh,i);mass+=w;
    for(let j=0;j<3;j++)center[j]+=(p[j]-center[j])*(w/mass)
   }
   largest={representativeCellId:firstCell,cellCount:counts[largestRoot],volumeM3:volumes?largestWeight:null,centerM:center,containsExactMaximum:!!hasMaximum[largestRoot]}
  }
  if(volumes&&(!Number.isFinite(overlapVolume)||!Number.isFinite(unionVolume)))throw Error('Invalid hot-region overlap volume');
  const result={componentCount,exactMaximumComponentCount:maxComponents,largestBy:volumes?'volume':'cell-count',largestTieCount,largest,
   overlapWithPrevious:started?{sharedCellCount:overlap,unionCellCount:union,cellJaccard:overlap/union,sharedVolumeM3:volumes?overlapVolume:null,unionVolumeM3:volumes?unionVolume:null,volumeJaccard:volumes?overlapVolume/unionVolume:null}:null};
  [previous,current]=[current,previous];started=true;return result
 }
}
function flHotspotDigest(v){
 // Noncryptographic repeat-read check, not authentication or a substitute for source provenance.
 const bytes=new DataView(new ArrayBuffer(8));let a=2166136261,b=0x9e3779b9;
 for(const x of v){bytes.setFloat64(0,x,true);for(let k=0;k<8;k++){const z=bytes.getUint8(k);a=Math.imul(a^z,16777619);b=Math.imul(b^z,2246822519)}}
 return (a>>>0).toString(16)+':'+(b>>>0).toString(16)+':'+v.length
}
// Exact discrete radius queries over the original, containment-verified cell
// centers. Balanced spatial tree avoids a dense pairwise distance matrix.
// Fully contained nodes contribute their precomputed maximum and count.
function flHotspotMeshDigest(mesh){
 return [mesh.cellCount,mesh.faceCount,mesh.pointCount,...['points','faceOffsets','facePoints','owners','neighbours','cellCenters'].map(k=>{
  if(!mesh[k])throw Error('Missing original mesh '+k);
  return flHotspotDigest(mesh[k])
 })].join('|')
}
// Conservative clearance to original material boundary: distance to a
// face's axis-aligned enclosure is never larger than distance to that face.
// Rejecting a candidate may be conservative for oblique faces. No claim of
// drill access through the mold or continuous installation certification.
function flHotspotBoundaryIndex(mesh){
 const first=mesh.neighbours.length,end=mesh.faceCount,offset=mesh.faceOffsets,ids=mesh.facePoints,points=mesh.points;
 if(!Number.isSafeInteger(first)||!Number.isSafeInteger(end)||first>=end||offset.length!==end+1)throw Error('Original material boundary unavailable');
 const n=end-first,lo=new Float64Array(3*n),hi=new Float64Array(3*n),faces=Array.from({length:n},(_,i)=>i);
 for(let i=0;i<n;i++){
  const f=first+i,a=offset[f],b=offset[f+1];if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||a<0||b>ids.length||b-a<3)throw Error('Invalid original boundary face');
  for(let d=0;d<3;d++){lo[3*i+d]=Infinity;hi[3*i+d]=-Infinity}
  for(let j=a;j<b;j++){
   const id=ids[j];if(!Number.isSafeInteger(id)||id<0||3*id+2>=points.length)throw Error('Invalid original boundary vertex');
   for(let d=0;d<3;d++){const v=points[3*id+d],k=3*i+d;if(!Number.isFinite(v))throw Error('Invalid original boundary coordinates');lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v)}
  }
 }
 function build(list){
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const i of list)for(let d=0;d<3;d++){min[d]=Math.min(min[d],lo[3*i+d]);max[d]=Math.max(max[d],hi[3*i+d])}
  const node={min,max};if(list.length<=24){node.ids=list;return node}
  const spans=max.map((x,d)=>x-min[d]),axis=spans.indexOf(Math.max(...spans));
  list.sort((a,b)=>(lo[3*a+axis]*.5+hi[3*a+axis]*.5)-(lo[3*b+axis]*.5+hi[3*b+axis]*.5)||a-b);
  const mid=list.length>>1;node.left=build(list.slice(0,mid));node.right=build(list.slice(mid));return node
 }
 const root=build(faces);
 const distance=(p,min,max)=>Math.hypot(Math.max(min[0]-p[0],p[0]-max[0],0),Math.max(min[1]-p[1],p[1]-max[1],0),Math.max(min[2]-p[2],p[2]-max[2],0));
 return p=>{
  if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))throw Error('Invalid candidate clearance position');
  let nearest=Infinity;
  function visit(node,bound){
   if(bound>=nearest)return;
   if(node.ids){for(const i of node.ids){const k=3*i,v=Math.hypot(Math.max(lo[k]-p[0],p[0]-hi[k],0),Math.max(lo[k+1]-p[1],p[1]-hi[k+1],0),Math.max(lo[k+2]-p[2],p[2]-hi[k+2],0));nearest=Math.min(nearest,v)}}
   else{const a=distance(p,node.left.min,node.left.max),b=distance(p,node.right.min,node.right.max);if(a<=b){visit(node.left,a);visit(node.right,b)}else{visit(node.right,b);visit(node.left,a)}}
  }
  visit(root,distance(p,root.min,root.max));if(!Number.isFinite(nearest))throw Error('Nonfinite boundary clearance');return nearest
 }
}
function flHotspotRadiusIndex(mesh,verified,rmse){
 const ids=[];for(let i=0;i<verified.length;i++)if(verified[i])ids.push(i);
 const points=mesh.cellCenters;
 function build(list){
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];let worst=-Infinity,worstCell=null;
  for(const id of list){for(let d=0;d<3;d++){const v=points[id*3+d];min[d]=Math.min(min[d],v);max[d]=Math.max(max[d],v)}
   if(rmse[id]>worst||rmse[id]===worst&&(worstCell===null||id<worstCell)){worst=rmse[id];worstCell=id}
  }
  const node={min,max,worst,worstCell,count:list.length};
  if(list.length<=32){node.ids=list;return node}
  const span=max.map((v,i)=>v-min[i]),axis=span.indexOf(Math.max(...span));
  list.sort((a,b)=>points[3*a+axis]-points[3*b+axis]||a-b);
  const mid=list.length>>1;node.left=build(list.slice(0,mid));node.right=build(list.slice(mid));return node
 }
 const root=ids.length?build(ids):null;
 return (p,radius)=>{
  let count=0,worst=-Infinity,worstCell=null;
  const add=(n,w,id)=>{count+=n;if(w>worst||w===worst&&(worstCell===null||id<worstCell)){worst=w;worstCell=id}};
  function visit(node){
   if(!node)return;
   const near=node.min.map((v,d)=>Math.max(v-p[d],p[d]-node.max[d],0));
   if(Math.hypot(...near)>radius)return;
   const far=node.min.map((v,d)=>Math.max(Math.abs(v-p[d]),Math.abs(node.max[d]-p[d])));
   if(Math.hypot(...far)<=radius){add(node.count,node.worst,node.worstCell);return}
   if(node.ids){for(const i of node.ids)if(Math.hypot(points[3*i]-p[0],points[3*i+1]-p[1],points[3*i+2]-p[2])<=radius)add(1,rmse[i],i)}
   else{visit(node.left);visit(node.right)}
  }
  visit(root);return {sampleCount:count,worstRmseK:count?worst:null,worstCellId:worstCell}
 }
}
// Signed cooling over an original output interval, not a point derivative.
// Positive = cooling; negative = reheating. Never infer an intermediate time.
function flHotspotIntervalCooling(previous,current,dt){
 const rate=(previous-current)/dt;
 if(!Number.isFinite(dt)||dt<=0||!Number.isFinite(rate))throw Error('Nonfinite thermal interval cooling rate');
 return rate
}
async function flHotspotAnalyze({times,load,deltaK=1,topCount=10,box=null,contains,phaseRole=null,phaseLimit=.05,uncertaintyRadiusM=0,minClearanceM=0,progress=()=>{},check=()=>{},yieldWork=async()=>{}}){
 times=flHotspotTimes(times);if(times.length<2)throw Error('Select at least two original physical times');
 const duration=times.at(-1)-times[0];
 if(!Number.isFinite(duration)||duration<=0||!Number.isFinite(deltaK)||deltaK<0||!Number.isSafeInteger(topCount)||topCount<1||topCount>100)throw Error('Invalid time interval, near-maximum band or displayed candidate count');
 if(!Number.isFinite(minClearanceM)||minClearanceM<0)throw Error('Invalid minimum boundary clearance in metres');
 if(!Number.isFinite(uncertaintyRadiusM)||uncertaintyRadiusM<0)throw Error('Invalid placement uncertainty radius in metres');
 if(box&&(!Array.isArray(box)||box.length!==2||box.some(p=>p.length!==3||!p.every(Number.isFinite))||box[0].some((x,i)=>x>box[1][i])))throw Error('Invalid physical candidate box');
 if(phaseRole!==null&&(!['liquidFraction','solidFraction'].includes(phaseRole)||!Number.isFinite(phaseLimit)||phaseLimit<0||phaseLimit>=1))throw Error('Declare original phase role and valid liquid threshold');
 let mesh=null,meshDigest=null,volumes=null,regions=null,sum,comp,prevGap,maxGap,lastLiquid,firstSolid,initialLiquid,finalLiquid,crossings,previousAlpha,eligible;
 const rows=[],receipts=[];let previous=null;
 function phaseValue(x){return phaseRole==='solidFraction'?1-x:x}
 for(let k=0;k<times.length;k++){
  check();const time=times[k],f=await load(time);check();
  if(!mesh){
   mesh=f.mesh;meshDigest=flHotspotMeshDigest(mesh);volumes=f.cellVolumes??null;const n=mesh.cellCount;
   if(!Number.isSafeInteger(n)||n<1||mesh.cellCenters?.length!==3*n||!mesh.cellCenters.every(Number.isFinite))throw Error('Invalid source cell centers');
   regions=flHotspotRegions(mesh,volumes);sum=new Float64Array(n);comp=new Float64Array(n);prevGap=new Float64Array(n);maxGap=new Float64Array(n);eligible=new Uint8Array(n);
   for(let i=0;i<n;i++){const p=flHotspotXYZ(mesh,i);eligible[i]=!box||p.every((v,j)=>v>=box[0][j]&&v<=box[1][j])?1:0}
   if(phaseRole){lastLiquid=new Float64Array(n).fill(NaN);firstSolid=new Float64Array(n).fill(NaN);initialLiquid=new Uint8Array(n);finalLiquid=new Uint8Array(n);crossings=new Uint32Array(n);previousAlpha=new Uint8Array(n)}
  }else if(!flHotspotSameMesh(mesh,f.mesh)||flHotspotMeshDigest(f.mesh)!==meshDigest)throw Error('Mesh coordinates or topology changed; fixed-cell thermocouple optimization requires an unchanged reconstructed mesh');
  if(f.values?.length!==mesh.cellCount||!f.path)throw Error('Incomplete temperature frame');
  if(phaseRole&&(!f.phase||!flHotspotSameMesh(mesh,f.phase.mesh)||flHotspotMeshDigest(f.phase.mesh)!==meshDigest||f.phase.values?.length!==mesh.cellCount||!f.phase.path))throw Error('Missing matching original phase frame');
  const row={timeS:time,...flHotspotMax(mesh,f.values,deltaK,volumes)};
  row.hotRegions=regions(f.values,row.temperatureK,deltaK);
  row.maxEnvelopeCoolingRateKPerS=previous?flHotspotIntervalCooling(previous.temperatureK,row.temperatureK,time-previous.timeS):null;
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
    const raw=f.phase.values[i],a=Number.isFinite(raw)?phaseValue(raw):NaN;if(!Number.isFinite(a)||a<0||a>1)throw Error('Invalid source phase fraction');
    const liquid=a>phaseLimit;
    if(k===0)initialLiquid[i]=liquid?1:0;
    if(liquid){lastLiquid[i]=time;firstSolid[i]=NaN}
    else if(k&&previousAlpha[i]){firstSolid[i]=time;crossings[i]++}
    previousAlpha[i]=finalLiquid[i]=liquid?1:0
   }
  }
  rows.push(row);receipts.push({timeS:time,temperaturePath:f.path,phasePath:f.phase?.path??null,meshTime:f.meshTime??null,meshPaths:f.meshPaths??null,temperatureDigest:flHotspotDigest(f.values),phaseDigest:f.phase?flHotspotDigest(f.phase.values):null});
  previous=row;progress(k+1,times.length,'scan');await yieldWork();check()
 }
 const phaseAt=i=>!phaseRole?null:({status:finalLiquid[i]?'right-censored':!Number.isFinite(lastLiquid[i])?'left-censored':(!initialLiquid[i]||crossings[i]>1)?'observed-remelting-then-solid':'observed-final-crossing',lastAboveThresholdS:Number.isFinite(lastLiquid[i])?lastLiquid[i]:null,firstSubsequentAtOrBelowS:Number.isFinite(firstSolid[i])?firstSolid[i]:null,observedDownCrossings:crossings[i]});
 const rmse=new Float64Array(mesh.cellCount),verified=new Uint8Array(mesh.cellCount),worstRmse=new Float64Array(mesh.cellCount).fill(NaN),radiusSamples=new Uint32Array(mesh.cellCount),clearance=minClearanceM?new Float64Array(mesh.cellCount).fill(NaN):null,best=[],lateCandidates=[];let candidateCount=0,verifiedCount=0,lateLower=-Infinity,lateUpper=-Infinity,lateId=null,lateCount=0,rightCensored=0,eligibleRightCensored=0,eligibleObservedCrossings=0,clearanceRejected=0;
 const boundary=minClearanceM?flHotspotBoundaryIndex(mesh):null;
 for(let i=0;i<mesh.cellCount;i++){
  if(i&&i%16384===0){progress(i,mesh.cellCount,'ranking');await yieldWork();check()}
  const v=sum[i]+comp[i];if(!Number.isFinite(v)||v<0)throw Error('Invalid accumulated deficit');rmse[i]=Math.sqrt(v);
  if(phaseRole){if(finalLiquid[i])rightCensored++;else if(Number.isFinite(firstSolid[i])&&(firstSolid[i]>lateUpper||firstSolid[i]===lateUpper&&lastLiquid[i]>lateLower)){lateId=i;lateLower=lastLiquid[i];lateUpper=firstSolid[i];lateCount=1}else if(Number.isFinite(firstSolid[i])&&firstSolid[i]===lateUpper&&lastLiquid[i]===lateLower)lateCount++}
  if(eligible[i])candidateCount++;
  // Include nearby positions outside the nominal installation box when
  // evaluating an error in positioning. Never treat unverified cells as safe.
  if(!eligible[i]&&!uncertaintyRadiusM)continue;
  if(typeof contains==='function'&&contains(mesh,i,flHotspotXYZ(mesh,i))){verified[i]=1;if(eligible[i])verifiedCount++}
 }
 const query=uncertaintyRadiusM?flHotspotRadiusIndex(mesh,verified,rmse):null;
 for(let i=0;i<mesh.cellCount;i++){
  if(i&&i%4096===0){progress(i,mesh.cellCount,'robust ranking');await yieldWork();check()}
  if(!eligible[i]||!verified[i])continue;
  const p=flHotspotXYZ(mesh,i);
  if(boundary){clearance[i]=boundary(p);if(clearance[i]<minClearanceM){clearanceRejected++;continue}}
  const robust=query?query(p,uncertaintyRadiusM):{sampleCount:1,worstRmseK:rmse[i],worstCellId:i};
  if(!robust.sampleCount||!Number.isFinite(robust.worstRmseK))throw Error('Placement screening lost the nominal cell');
  worstRmse[i]=robust.worstRmseK;radiusSamples[i]=robust.sampleCount;
  const candidate={cellId:i,xyzM:p,rmseK:rmse[i],maxDeficitK:maxGap[i],boundaryClearanceLowerBoundM:clearance?clearance[i]:null,phase:phaseAt(i),placement:{...robust,radiusM:uncertaintyRadiusM,additionalSampleCount:robust.sampleCount-1,coverage:robust.sampleCount>1?'discrete-neighbor-centers':'nominal-center-only'}};
  const score=candidate.placement.worstRmseK;
  let at=best.findIndex(x=>score<x.placement.worstRmseK||score===x.placement.worstRmseK&&(candidate.rmseK<x.rmseK||candidate.rmseK===x.rmseK&&(candidate.maxDeficitK<x.maxDeficitK||candidate.maxDeficitK===x.maxDeficitK&&candidate.cellId<x.cellId)));
  if(at<0)at=best.length;if(at<topCount){best.splice(at,0,candidate);if(best.length>topCount)best.pop()}
  if(candidate.phase?.status==='right-censored')eligibleRightCensored++;
  if(Number.isFinite(candidate.phase?.firstSubsequentAtOrBelowS)){
   eligibleObservedCrossings++;
   // Separate metallurgical ranking: later observed final threshold bracket,
   // then the same explicitly selected thermal criterion. No weighted blend.
   const ph=candidate.phase;
   let j=lateCandidates.findIndex(x=>ph.firstSubsequentAtOrBelowS>x.phase.firstSubsequentAtOrBelowS||ph.firstSubsequentAtOrBelowS===x.phase.firstSubsequentAtOrBelowS&&(ph.lastAboveThresholdS>x.phase.lastAboveThresholdS||ph.lastAboveThresholdS===x.phase.lastAboveThresholdS&&(score<x.placement.worstRmseK||score===x.placement.worstRmseK&&(candidate.rmseK<x.rmseK||candidate.rmseK===x.rmseK&&candidate.cellId<x.cellId))));
   if(j<0)j=lateCandidates.length;if(j<topCount){lateCandidates.splice(j,0,candidate);if(lateCandidates.length>topCount)lateCandidates.pop()}
  }
 }
 if(!best.length)throw Error('No eligible source cell center passed containment and requested boundary clearance; adjust candidate box or inspect mesh');
 // The cell ID only determines presentation order, never scientific uniqueness.
 // Count all exact co-optima independently of the displayed topCount cap.
 const optimum=best[0],isOptimal=i=>Number.isFinite(worstRmse[i])&&worstRmse[i]===optimum.placement.worstRmseK&&rmse[i]===optimum.rmseK&&maxGap[i]===optimum.maxDeficitK;
 let bestTieCount=0;
 for(let i=0;i<mesh.cellCount;i++){
  if(i&&i%16384===0){await yieldWork();check()}
  if(isOptimal(i))bestTieCount++
 }
 for(const b of best)b.exactCoOptimal=isOptimal(b.cellId);
 // Second pass uses the same exact original frames. Retain curves only for
 // the displayed candidates, not a cells-by-time matrix.
 const curves=[...new Map([...best,...lateCandidates].map(b=>[b.cellId,b])).values()];
 for(const b of curves){b.temperaturesK=[];b.distanceToUniqueMaximumM=[];b.coolingRateKPerS=[];b.maxIntervalCoolingRateKPerS=null}
 for(let k=0;k<times.length;k++){
  check();const f=await load(times[k]);check();
  if(!flHotspotSameMesh(mesh,f.mesh)||flHotspotMeshDigest(f.mesh)!==meshDigest||f.path!==receipts[k].temperaturePath||flHotspotDigest(f.values)!==receipts[k].temperatureDigest||(phaseRole&&(f.phase?.path!==receipts[k].phasePath||!flHotspotSameMesh(mesh,f.phase.mesh)||flHotspotMeshDigest(f.phase.mesh)!==meshDigest||flHotspotDigest(f.phase.values)!==receipts[k].phaseDigest)))throw Error('Source changed between ranking and curve extraction; rerun');
  for(const b of curves){const value=f.values[b.cellId],rate=k?flHotspotIntervalCooling(b.temperaturesK[k-1],value,times[k]-times[k-1]):null;b.temperaturesK.push(value);b.coolingRateKPerS.push(rate);if(rate!==null)b.maxIntervalCoolingRateKPerS=b.maxIntervalCoolingRateKPerS===null?rate:Math.max(b.maxIntervalCoolingRateKPerS,rate);const p=rows[k].uniqueXYZM;b.distanceToUniqueMaximumM.push(p?Math.hypot(...p.map((v,j)=>v-b.xyzM[j])):null)}progress(k+1,times.length,'curves');await yieldWork();check()
 }
 return {schema:'foamlens/thermal-hotspot/1',meshDigest,times,rows,receipts,candidates:best,bestTieCount,displayedCoOptimalCount:best.filter(b=>b.exactCoOptimal).length,lateCandidates,eligibleRightCensored,eligibleObservedCrossings,phaseRankingStatus:!phaseRole?'not-requested':rightCensored?'provisional-region-not-fully-below-threshold':lateCandidates.length?'observed-final-brackets':'no-observed-crossings',candidateCount,verifiedCount,clearanceRejected,clearanceEligibleCount:verifiedCount-clearanceRejected,cellCount:mesh.cellCount,deltaK,box,uncertaintyRadiusM,minClearanceM,rankingCriterion:uncertaintyRadiusM?'minimize worst sampled-neighbor RMSE, then nominal RMSE':'minimize nominal RMSE',phaseRole,phaseLimit:phaseRole?phaseLimit:null,
  latestObservedCrossing:lateId===null?null:{representativeCellId:lateId,cellId:lateId,xyzM:flHotspotXYZ(mesh,lateId),sameBracketCellCount:lateCount,...phaseAt(lateId)},rightCensoredCells:rightCensored,
  method:'Original cell-centered Tmax; exact ties have no unique XYZ. Near-max region is all original cells within deltaK of Tmax; measured cell-volume sum and volume-weighted center are reported when source geometry is available, alongside unweighted center mean. Hot components use original internal-face adjacency; largest component is null for equal-weight ties. Consecutive hot-set overlap is measured on unchanged original cells, not a material trajectory or component identity. Fixed source cell centers ranked by trapezoidal time-weighted squared temperature deficit, no temporal interpolation of fields. Exact co-optima share worst sampled RMSE, nominal RMSE and maximum deficit; the cell ID only orders their display, and the full cell-map CSV marks every co-optimum. Optional placement radius ranks by worst RMSE of containment-verified discrete cell centers within the sphere (including nominal), not a continuous uncertainty bound or proof of installation access. Optional clearance uses the minimum distance to original boundary face enclosures, a conservative lower bound, not an exact surface distance or a mold insertion-path guarantee. Phase crossing is a bracket between original outputs, not exact solidification time. Late-candidate ranking is separate: latest observed final crossing bracket, then thermal score; right-censored positions remain unresolved. Signed cooling rates are (T_previous - T_current)/delta_t over original output intervals, positive for cooling and negative for reheating; first sample has no rate. The Tmax envelope rate is not a local material cooling rate. Fixed-cell candidate rates use the same source cell at both endpoints; no instantaneous derivative or time interpolation.',
  map:{mesh,rmse,maxGap,eligible,verified,worstRmse,radiusSamples,clearance,phaseAt,isOptimal}}
}
function* flHotspotMapCsv(report){
 yield 'cell_id,x_m,y_m,z_m,rmse_K,max_deficit_K,in_candidate_box,containment_verified,worst_sampled_rmse_K,placement_sample_count,boundary_clearance_lower_bound_m,phase_status,last_above_s,first_at_or_below_s,observed_downcrossings,exact_co_optimal\n';
 let chunk='';
 for(let i=0;i<report.cellCount;i++){
  const a=report.map.phaseAt(i);chunk+=[i,...flHotspotXYZ(report.map.mesh,i),report.map.rmse[i],report.map.maxGap[i],report.map.eligible[i],report.map.verified[i],Number.isFinite(report.map.worstRmse[i])?report.map.worstRmse[i]:'',report.map.radiusSamples[i],Number.isFinite(report.map.clearance?.[i])?report.map.clearance[i]:'',a?.status??'',a?.lastAboveThresholdS??'',a?.firstSubsequentAtOrBelowS??'',a?.observedDownCrossings??'',report.map.isOptimal(i)?1:0].join(',')+'\n';
  if(chunk.length>=65536){yield chunk;chunk=''}
 }
 if(chunk)yield chunk
}
// Field uses actual world coordinates and its existing camera projection.
// Do not draw a path across a nonunique maximum or an unavailable frame.
// Reuse the Field reconstruction, translating before Float32 display
// geometry is produced. Original positions and cell errors stay untouched.
function flHotspotSlicePreview(report,axis,position,builder){
 if(!['x','y','z'].includes(axis)||!Number.isFinite(position)||position<0||position>1||typeof builder!=='function')throw Error('Invalid slice preview parameters');
 const m=report.map.mesh,origin=Array.from(m.boundsMin),span=Array.from(m.boundsMax,(v,i)=>v-origin[i]);
 if(origin.length!==3||!origin.every(Number.isFinite)||span.some(v=>!Number.isFinite(v)||v<0)||span['xyz'.indexOf(axis)]<=0)throw Error('Invalid source bounds for section');
 if(!report.map.previewMesh)report.map.previewMesh={...m,points:Float64Array.from(m.points,(v,i)=>v-origin[i%3]),cellCenters:Float64Array.from(m.cellCenters,(v,i)=>v-origin[i%3]),boundsMin:[0,0,0],boundsMax:span};
 const geom=builder(report.map.previewMesh,report.map.rmse,axis,position),ai='xyz'.indexOf(axis);
 if(geom.positions.length!==geom.values.length*3||geom.positions.length%9)throw Error('Malformed section geometry');
 let lo=Infinity,hi=-Infinity;for(const v of report.map.rmse){if(!Number.isFinite(v))throw Error('Invalid original RMSE map');lo=Math.min(lo,v);hi=Math.max(hi,v)}
 return {geom,origin,span,axisIndex:ai,coordinateM:origin[ai]+span[ai]*position,range:[lo,hi]}
}
function flHotspotNonuniqueMarker(row){return !row.uniqueXYZM&&row.hotRegions?.componentCount===1?row.hotRegions.largest?.centerM??null:null}
function flHotspotOverlayData(report,state,meshMatches){
 if(!report?.source||!state?.mesh||!state.fieldValues||!meshMatches||String(state.caseId)!==String(report.source.caseId)||String(state.region||'')!==String(report.source.region)||state.fieldName!==report.source.temperatureField||state.fieldStorage!=='volume'||state.component!=='value')return null;
 const i=report.times.indexOf(state.time);if(i<0)return null;
 const segments=[];let segment=[];
 for(let j=0;j<=i;j++){
  const p=report.rows[j].uniqueXYZM;
  if(p){segment.push(p)}else{if(segment.length)segments.push(segment);segment=[]}
 }
 if(segment.length)segments.push(segment);
 const row=report.rows[i];
 return {timeS:row.timeS,temperatureK:row.temperatureK,unique:row.uniqueXYZM,near:flHotspotNonuniqueMarker(row),ambiguousRegions:row.uniqueXYZM?0:row.hotRegions?.componentCount??0,segments,candidates:report.candidates.slice(0,3).map((c,j)=>({xyzM:c.xyzM,rank:j+1}))}
}
function flHotspotOverlayMarkup(data,project,w,h){
 if(!data)return '';
 const visible=p=>{const q=project(p);return q?.inside&&Number.isFinite(q.x)&&Number.isFinite(q.y)&&q.x>=0&&q.x<=w&&q.y>=0&&q.y<=h?q:null};
 const fmt=n=>n.toFixed(2),line=(a,b)=>a&&b?'<line x1="'+fmt(a.x)+'" y1="'+fmt(a.y)+'" x2="'+fmt(b.x)+'" y2="'+fmt(b.y)+'" stroke="#ff7658" stroke-width="2" stroke-dasharray="5 3"/>':'';
 let markup='<g data-foamlens-overlay="thermal-hotspot" pointer-events="none">';
 for(const segment of data.segments){let prev=null;for(const p of segment){const q=visible(p);markup+=line(prev,q);prev=q}}
 const mark=(p,color,label,square=false)=>{
  const q=p&&visible(p);if(!q)return '';
  const x=fmt(q.x),y=fmt(q.y),shape=square?'<rect x="'+fmt(q.x-5)+'" y="'+fmt(q.y-5)+'" width="10" height="10"':'<circle cx="'+x+'" cy="'+y+'" r="5.5"';
  return shape+' fill="#102030" stroke="'+color+'" stroke-width="2"/><text x="'+fmt(Math.min(w-10,q.x+9))+'" y="'+fmt(Math.max(13,q.y-8))+'" fill="'+color+'" stroke="#102030" stroke-width="3" paint-order="stroke" font-size="12">'+label+'</text>'
 };
 markup+=mark(data.unique,'#ff7658','Tmax '+data.temperatureK.toPrecision(6)+' K');
 markup+=mark(data.near,'#efbc58','Connected hot-region centroid',true);
 if(!data.unique&&!data.near&&data.ambiguousRegions>1)markup+='<text x="12" y="24" fill="#efbc58" stroke="#102030" stroke-width="3" paint-order="stroke" font-size="12">Tmax nonunique: '+data.ambiguousRegions+' hot regions</text>';
 for(const c of data.candidates)markup+=mark(c.xyzM,'#38d5e5','TC '+c.rank);
 return markup+'</g>'
}
function flHotspotHistoryCsv(report){
 const shownIds=new Set(report.candidates.map(c=>c.cellId)),lateOnly=report.lateCandidates.filter(c=>!shownIds.has(c.cellId));
 const historyCandidates=[...report.candidates,...lateOnly];
 const h=['time_s','Tmax_K','exact_max_count','unique_x_m','unique_y_m','unique_z_m','near_max_cell_count','near_mean_x_m','near_mean_y_m','near_mean_z_m','near_volume_m3','near_volume_centroid_x_m','near_volume_centroid_y_m','near_volume_centroid_z_m','unique_displacement_m','apparent_speed_m_s','hot_component_count','exact_max_component_count','largest_component_tie_count','largest_component_cells','largest_component_volume_m3','largest_component_x_m','largest_component_y_m','largest_component_z_m','shared_hot_cells','hot_cell_jaccard','shared_hot_volume_m3','hot_volume_jaccard',...report.candidates.map(c=>'cell_'+c.cellId+'_K'),...report.candidates.map(c=>'cell_'+c.cellId+'_distance_to_unique_max_m'),'Tmax_envelope_interval_cooling_K_s',...lateOnly.map(c=>'cell_'+c.cellId+'_K'),...historyCandidates.map(c=>'cell_'+c.cellId+'_interval_cooling_K_s')];
 return [h.join(','),...report.rows.map((r,i)=>[r.timeS,r.temperatureK,r.exactMaxCount,...(r.uniqueXYZM||['','','']),r.nearMaxCellCount,...r.nearMaxCellCenterMeanM,r.nearMaxVolumeM3??'',...(r.nearMaxVolumeCentroidM||['','','']),r.displacementM??'',r.apparentSpeedMPerS??'',r.hotRegions?.componentCount??'',r.hotRegions?.exactMaximumComponentCount??'',r.hotRegions?.largestTieCount??'',r.hotRegions?.largest?.cellCount??'',r.hotRegions?.largest?.volumeM3??'',...(r.hotRegions?.largest?.centerM||['','','']),r.hotRegions?.overlapWithPrevious?.sharedCellCount??'',r.hotRegions?.overlapWithPrevious?.cellJaccard??'',r.hotRegions?.overlapWithPrevious?.sharedVolumeM3??'',r.hotRegions?.overlapWithPrevious?.volumeJaccard??'',...report.candidates.map(c=>c.temperaturesK[i]),...report.candidates.map(c=>c.distanceToUniqueMaximumM[i]??''),r.maxEnvelopeCoolingRateKPerS??'',...lateOnly.map(c=>c.temperaturesK[i]),...historyCandidates.map(c=>c.coolingRateKPerS[i]??'')].join(','))].join('\n')+'\n'
}
/* FOAMLENS_THERMAL_HOTSPOT_CORE_END */
function flHotspotEl(id){return document.getElementById(id)}
function flHotspotUi(en,es){return typeof flUi==='function'?flUi(en,es):en}
let flHotspotRunId=0,flHotspotReport=null,flHotspotBinding=null;
let flHotspotOverlayMeshCache=new WeakMap(),flHotspotOverlayValueCache=new WeakMap();
function flHotspotInvalidate(note=''){flHotspotRunId++;flHotspotReport=null;flHotspotBinding=null;flHotspotOverlayMeshCache=new WeakMap();flHotspotOverlayValueCache=new WeakMap();for(const id of ['flHotspotJson','flHotspotCsv','flHotspotMap','flHotspotCancel'])if(flHotspotEl(id))flHotspotEl(id).disabled=true;if(flHotspotEl('flHotspotResults'))flHotspotEl('flHotspotResults').textContent='';for(const id of ['flHotspotCurve','flHotspotPath','flHotspotSection']){const c=flHotspotEl(id);if(c)c.getContext('2d')?.clearRect(0,0,c.width,c.height)}if(flHotspotEl('flHotspotSectionMeta'))flHotspotEl('flHotspotSectionMeta').textContent='';if(typeof fvRender==='function'&&typeof fvState!=='undefined'&&fvState.renderer)fvRender();if(note&&flHotspotEl('flHotspotStatus'))flHotspotEl('flHotspotStatus').textContent=note}
function flHotspotOptions(el,items){const prev=el.value;el.replaceChildren();for(const [value,label] of items){const o=document.createElement('option');o.value=String(value);o.textContent=String(label);el.appendChild(o)}if(items.some(x=>String(x[0])===prev))el.value=prev}
function flHotspotCurrent(){
 const c=cases.find(x=>String(x.id)===flHotspotEl('flHotspotCase').value),region=flHotspotEl('flHotspotRegion').value,groups=c?fvFieldGroups(c,region,'scalar','volume'):[];
 const select=(id,temp)=>{const name=flHotspotEl(id).value,found=groups.filter(g=>g.name===name&&flHotspotDimensions(g.dimensions,temp));return found.length===1?found[0]:null};
 return {c,region,g:select('flHotspotTemp',true),phase:flHotspotEl('flHotspotPhase').value?select('flHotspotPhase',false):null,phaseName:flHotspotEl('flHotspotPhase').value,role:flHotspotEl('flHotspotRole').value}
}
function flHotspotRefresh(scope='cases'){
 flHotspotInvalidate();if(scope==='cases')flHotspotOptions(flHotspotEl('flHotspotCase'),[['','—'],...cases.map(c=>[c.id,c.name||c.id])]);
 const c=cases.find(x=>String(x.id)===flHotspotEl('flHotspotCase').value);
 if(scope!=='fields')flHotspotOptions(flHotspotEl('flHotspotRegion'),[...new Set((c?.discoveryModel?.fields||[]).map(g=>String(g.region||'')))].map(r=>[r,r||flHotspotUi('Default region','Región predeterminada')]));
 const region=flHotspotEl('flHotspotRegion').value,groups=c?fvFieldGroups(c,region,'scalar','volume'):[];
 flHotspotOptions(flHotspotEl('flHotspotTemp'),groups.filter(g=>flHotspotDimensions(g.dimensions,true)).map(g=>[g.name,g.name]));
 flHotspotOptions(flHotspotEl('flHotspotPhase'),[['',flHotspotUi('None','Ninguno')],...groups.filter(g=>flHotspotDimensions(g.dimensions,false)).map(g=>[g.name,g.name])]);
 const g=flHotspotCurrent().g;
 try{const t=flHotspotTimes(g?.times);flHotspotEl('flHotspotFrom').value=t[0];flHotspotEl('flHotspotTo').value=t.at(-1);flHotspotEl('flHotspotStatus').textContent=t.length+' '+flHotspotUi('original times available','tiempos originales disponibles')}catch{flHotspotEl('flHotspotFrom').value='';flHotspotEl('flHotspotTo').value='';flHotspotEl('flHotspotStatus').textContent=flHotspotUi('Select a temperature volume field','Selecciona un campo volumétrico de temperatura')}
}
function flHotspotConfig(){const x=flHotspotCurrent(),raw=flHotspotEl('flHotspotBox').value.trim(),nums=raw?raw.split(',').map(flHotspotNumber):null;if(nums&&(nums.length!==6||!nums.every(Number.isFinite)))throw Error('Candidate box: xmin,ymin,zmin,xmax,ymax,zmax in metres');return {...x,from:flHotspotNumber(flHotspotEl('flHotspotFrom').value),to:flHotspotNumber(flHotspotEl('flHotspotTo').value),deltaK:flHotspotNumber(flHotspotEl('flHotspotBand').value),phaseLimit:flHotspotNumber(flHotspotEl('flHotspotLimit').value),uncertaintyRadiusM:flHotspotNumber(flHotspotEl('flHotspotRadius').value)*.001,minClearanceM:flHotspotNumber(flHotspotEl('flHotspotClearance').value)*.001,box:nums?[nums.slice(0,3),nums.slice(3)]:null}}
function flHotspotKey(q){return JSON.stringify([q.c?.id,q.region,q.g?.name,q.phaseName,q.role,q.from,q.to,q.deltaK,q.phaseLimit,q.uncertaintyRadiusM,q.minClearanceM,q.box])}
function flHotspotBound(b){const now=flHotspotConfig();return now.c===b.c&&now.g===b.g&&now.phase===b.phase&&now.c.volumeFieldInventory===b.inventory&&now.c.meshInventory===b.meshInventory&&now.c.discoveryModel===b.discovery&&flHotspotKey(now)===b.key}
async function flHotspotRun(){
 flHotspotInvalidate();const token=flHotspotRunId,status=flHotspotEl('flHotspotStatus');flHotspotEl('flHotspotCancel').disabled=false;
 try{
  const q=flHotspotConfig();if(!q.c||!q.g||!Number.isFinite(q.from)||!Number.isFinite(q.to)||q.from>q.to||q.phaseName&&!q.phase)throw Error('Choose unique original case, region, temperature and time window');
  if(q.phase&&!['liquidFraction','solidFraction'].includes(q.role))throw Error('Declare physical phase-field role');
  const times=flHotspotTimes(q.g.times).filter(t=>t>=q.from&&t<=q.to);
  if(q.phase){const set=new Set(flHotspotTimes(q.phase.times));if(times.some(t=>!set.has(t)))throw Error('Phase field does not cover every selected temperature time exactly')}
  const b={...q,key:flHotspotKey(q),inventory:q.c.volumeFieldInventory,meshInventory:q.c.meshInventory,discovery:q.c.discoveryModel};
  const check=()=>{if(token!==flHotspotRunId||!flHotspotBound(b))throw Error('Source selection changed or analysis cancelled')};
  const load=async t=>{
   const f=flHotspotFrame(q.g,q.region,t,await fvLoadFrameData(q.c,q.g,q.region,t,'value',{includeBoundary:false}),true);
   if(q.phase)f.phase=flHotspotFrame(q.phase,q.region,t,await fvLoadFrameData(q.c,q.phase,q.region,t,'value',{includeBoundary:false}),false);
   return f
  };
  // Validate closed source polyhedra once through the existing scientific geometry engine before screening.
  let checkedMesh=null,geometry=null;
  const verifiedLoad=async t=>{const f=await load(t);if(!checkedMesh){geometry=pfMeshGeometry(f.mesh,{volumeOnly:true});if(!geometry.ok)throw Error('Source geometry: '+geometry.reason);checkedMesh=f.mesh}f.cellVolumes=geometry.cellVolumes;return f};
  const report=await flHotspotAnalyze({times,load:verifiedLoad,deltaK:q.deltaK,box:q.box,phaseRole:q.phase?q.role:null,phaseLimit:q.phaseLimit,uncertaintyRadiusM:q.uncertaintyRadiusM,minClearanceM:q.minClearanceM,contains:(_,i)=>geometry.cellCenterContainment[i]===1,check,yieldWork:()=>new Promise(resolve=>setTimeout(resolve,0)),progress:(i,n,stage)=>{status.textContent=stage+' '+i+'/'+n}});
  check();report.source={caseId:q.c.id,caseName:q.c.name,region:q.region,temperatureField:q.g.name,phaseField:q.phase?.name??null,sourceTimeCount:q.g.times.length,capturedAt:new Date().toISOString()};
  flHotspotReport=report;flHotspotBinding=b;flHotspotRender(report);if(flHotspotEl('flHotspotOverlay')?.checked&&typeof fvRender==='function')fvRender();for(const id of ['flHotspotJson','flHotspotCsv','flHotspotMap'])flHotspotEl(id).disabled=false;status.textContent=flHotspotUi('Analysis complete. Numerical screening only; verify installation access and sensor uncertainty.','Análisis completo. Cribado numérico; verifica acceso de instalación e incertidumbre del sensor.');
 }catch(e){if(token===flHotspotRunId)status.textContent=String(e?.message||e)}finally{if(token===flHotspotRunId)flHotspotEl('flHotspotCancel').disabled=true}
}
function flHotspotRender(r){
 const target=flHotspotEl('flHotspotResults');target.replaceChildren();
 const note=document.createElement('p');note.textContent=r.verifiedCount+'/'+r.candidateCount+' '+flHotspotUi('candidate centers passed containment.','centros candidatos pasaron contención.')+' '+(r.phaseRole?(' · '+r.rightCensoredCells+' '+flHotspotUi('cells still above liquid threshold at end','celdas aún por encima del umbral al final')):'');target.appendChild(note);
 const criteria=document.createElement('p');criteria.textContent=r.uncertaintyRadiusM?flHotspotUi('Ranked by worst sampled RMSE within placement radius. One sample means no resolved neighboring uncertainty; this is not continuous coverage.','Orden por peor RMSE muestreado dentro del radio de colocación. Una muestra significa que no se resolvió la incertidumbre vecinal; no es cobertura continua.'):flHotspotUi('Ranked by nominal RMSE.','Orden por RMSE nominal.');target.appendChild(criteria);
 const ties=document.createElement('p');ties.textContent=r.bestTieCount>1?r.bestTieCount+' '+flHotspotUi('exactly co-optimal eligible centers; showing ','centros elegibles exactamente empatados; se muestran ')+r.displayedCoOptimalCount+'. '+flHotspotUi('All co-optima are marked in the cell-map CSV. Cell ID is only the display tie-break.','Todos los empates se marcan en el CSV por celda. El ID de celda solo ordena la presentación.'):flHotspotUi('One exact optimum under the selected discrete criterion.','Un óptimo exacto según el criterio discreto seleccionado.');target.appendChild(ties);
 if(r.minClearanceM){const p=document.createElement('p');p.textContent=r.clearanceEligibleCount+' '+flHotspotUi('centers meet conservative boundary clearance; rejected: ','centros cumplen separación conservadora a frontera; rechazados: ')+r.clearanceRejected+'. '+flHotspotUi('Not a mold access certificate.','No certifica acceso por el molde.');target.appendChild(p)}
 const regionTitle=document.createElement('h4');regionTitle.textContent=flHotspotUi('Connected hot regions','Regiones calientes conectadas');target.appendChild(regionTitle);
 const picker=document.createElement('select'),details=document.createElement('p');picker.setAttribute('aria-label',flHotspotUi('Hot-region physical time','Tiempo físico de región caliente'));for(const row of r.rows){const opt=document.createElement('option');opt.value=String(row.timeS);opt.textContent=row.timeS+' s';picker.appendChild(opt)}
 const describe=()=>{const row=r.rows.find(x=>x.timeS===Number(picker.value)),v=row?.hotRegions;if(!v){details.textContent='';return}const overlap=v.overlapWithPrevious;details.textContent=v.componentCount+' '+flHotspotUi('face-connected regions','regiones conectadas por caras')+' · '+v.exactMaximumComponentCount+' '+flHotspotUi('regions containing an exact maximum','regiones con máximo exacto')+' · '+(v.largest?flHotspotUi('largest center XYZ [m]: ','centro de región mayor XYZ [m]: ')+v.largest.centerM.map(x=>x.toPrecision(7)).join(', '):flHotspotUi('largest region tied','empate entre regiones mayores'))+' · '+flHotspotUi('Overlap with previous hot set: ','Solapamiento con zona caliente anterior: ')+(overlap?(100*(overlap.volumeJaccard??overlap.cellJaccard)).toFixed(2)+'%':'—')+'. '+flHotspotUi('Overlap is not a material trajectory.','El solapamiento no es una trayectoria material.')};picker.onchange=describe;target.append(picker,details);describe();
 const cooling=document.createElement('p');cooling.textContent=flHotspotUi('Signed interval cooling: positive = cooling, negative = reheating. CSV contains fixed-cell rates and the separate Tmax envelope rate; neither is an instantaneous derivative.','Enfriamiento por intervalo con signo: positivo = enfriamiento, negativo = recalentamiento. El CSV incluye tasas de celda fija y, por separado, la envolvente Tmax; ninguna es una derivada instantánea.');target.appendChild(cooling);
 const table=document.createElement('table'),head=document.createElement('tr');for(const v of ['Cell','Optimal','X [m]','Y [m]','Z [m]','RMSE [K]','Worst sampled RMSE [K]','Placement samples','Boundary clearance ≥ [mm]','Max ΔT [K]','Max interval cooling [K/s]','Phase bracket [s]']){const td=document.createElement('th');td.textContent=v;head.appendChild(td)}table.appendChild(head);
 for(const b of r.candidates){const tr=document.createElement('tr');for(const v of [b.cellId,b.exactCoOptimal?flHotspotUi('Yes','Sí'):'—',...b.xyzM,b.rmseK,b.placement.worstRmseK,b.placement.sampleCount,b.boundaryClearanceLowerBoundM===null?'—':b.boundaryClearanceLowerBoundM*1000,b.maxDeficitK,b.maxIntervalCoolingRateKPerS??'—',b.phase?b.phase.status+' · '+(b.phase.lastAboveThresholdS??'—')+' → '+(b.phase.firstSubsequentAtOrBelowS??'—'):'—']){const td=document.createElement('td');td.textContent=typeof v==='number'?v.toPrecision(8):v;tr.appendChild(td)}table.appendChild(tr)}target.appendChild(table);
 if(r.phaseRole){
  const label=document.createElement('h4');label.textContent=flHotspotUi('Separate late-solidification ranking','Clasificación independiente de solidificación tardía');target.appendChild(label);
  const info=document.createElement('p');info.textContent=r.eligibleObservedCrossings+' '+flHotspotUi('eligible observed crossings','cruces observados elegibles')+' · '+r.eligibleRightCensored+' '+flHotspotUi('eligible positions unresolved at final time','posiciones elegibles no resueltas al tiempo final')+'. '+flHotspotUi('Later bracket first, then thermal score; no blended weights.','Primero intervalo más tardío, luego criterio térmico; sin pesos combinados.');target.appendChild(info);
  const late=document.createElement('table'),header=document.createElement('tr');for(const v of ['Cell','X [m]','Y [m]','Z [m]','Last above [s]','First below [s]','RMSE [K]','Worst sampled [K]','Max interval cooling [K/s]']){const th=document.createElement('th');th.textContent=v;header.appendChild(th)}late.appendChild(header);
  for(const b of r.lateCandidates){const tr=document.createElement('tr');for(const v of [b.cellId,...b.xyzM,b.phase.lastAboveThresholdS,b.phase.firstSubsequentAtOrBelowS,b.rmseK,b.placement.worstRmseK,b.maxIntervalCoolingRateKPerS??'—']){const td=document.createElement('td');td.textContent=typeof v==='number'?v.toPrecision(8):String(v);tr.appendChild(td)}late.appendChild(tr)}target.appendChild(late)
 }
 if(r.latestObservedCrossing){const p=document.createElement('p');const a=r.latestObservedCrossing;p.textContent=flHotspotUi('Latest observed crossing bracket: ','Último intervalo de cruce observado: ')+a.lastAboveThresholdS+' → '+a.firstSubsequentAtOrBelowS+' s · '+a.sameBracketCellCount+' '+flHotspotUi('cell(s) share this bracket; representative XYZ [m]: ','celda(s) comparten el intervalo; XYZ representativo [m]: ')+a.xyzM.join(', ');target.appendChild(p)}
 if(r.rightCensoredCells){const p=document.createElement('p');p.textContent=flHotspotUi('The last solidifying region cannot be determined: some cells are still above the threshold at the final output.','No se puede determinar la última región en solidificar: hay celdas por encima del umbral al final.');target.appendChild(p)}
 flHotspotDraw(r)
}
function flHotspotDraw(r){
 const canvas=flHotspotEl('flHotspotCurve'),ctx=canvas.getContext('2d');if(!ctx)return;const w=canvas.width=Math.max(300,canvas.clientWidth),h=canvas.height=230,l=65,b=30;
 let lo=Infinity,hi=-Infinity;for(const a of r.rows){hi=Math.max(hi,a.temperatureK);lo=Math.min(lo,a.temperatureK)}for(const a of r.candidates)for(const v of a.temperaturesK)lo=Math.min(lo,v);
 const x=t=>l+(t-r.times[0])/(r.times.at(-1)-r.times[0])*(w-l-15),y=v=>15+(hi-v)/(hi-lo||1)*(h-b-15);
 ctx.strokeStyle='#8494a6';ctx.beginPath();ctx.moveTo(l,10);ctx.lineTo(l,h-b);ctx.lineTo(w-10,h-b);ctx.stroke();ctx.fillStyle='#8494a6';ctx.font='12px sans-serif';ctx.fillText(hi.toPrecision(5)+' K',2,20);ctx.fillText(lo.toPrecision(5)+' K',2,h-b);ctx.fillText(r.times[0]+' s',l,h-8);ctx.fillText(r.times.at(-1)+' s',w-85,h-8);
 for(const [j,vals] of [r.rows.map(q=>q.temperatureK),...r.candidates.slice(0,3).map(q=>q.temperaturesK)].entries()){ctx.strokeStyle=['#f05b48','#18a8be','#50af76','#a58ad8'][j];ctx.beginPath();vals.forEach((v,i)=>i?ctx.lineTo(x(r.times[i]),y(v)):ctx.moveTo(x(r.times[i]),y(v)));ctx.stroke()}
 const c=flHotspotEl('flHotspotPath'),g=c.getContext('2d');if(!g)return;const cw=c.width=Math.max(300,c.clientWidth),ch=c.height=240;
 const axis=flHotspotEl('flHotspotProjection').value==='xz'?[0,2]:flHotspotEl('flHotspotProjection').value==='yz'?[1,2]:[0,1],mesh=r.map.mesh,min=mesh.boundsMin,max=mesh.boundsMax;
 const span=axis.map(i=>max[i]-min[i]),scale=Math.min((cw-80)/(span[0]||1),(ch-55)/(span[1]||1)),px=p=>40+(p[axis[0]]-min[axis[0]])*scale,py=p=>ch-30-(p[axis[1]]-min[axis[1]])*scale;
 g.strokeStyle='#8494a6';g.strokeRect(40,ch-30-span[1]*scale,span[0]*scale,span[1]*scale);g.fillStyle='#8494a6';g.font='12px sans-serif';g.fillText('XYZ'[axis[0]]+' [m]',cw-45,ch-8);g.fillText('XYZ'[axis[1]]+' [m]',2,15);
 let previous=null;for(const row of r.rows){const p=row.uniqueXYZM;if(p){g.strokeStyle='#f05b48';if(previous){g.beginPath();g.moveTo(px(previous),py(previous));g.lineTo(px(p),py(p));g.stroke()}g.fillStyle='#f05b48';g.fillRect(px(p)-2,py(p)-2,4,4)}else{const q=flHotspotNonuniqueMarker(row);if(q){g.strokeStyle='#e8ad43';g.strokeRect(px(q)-3,py(q)-3,6,6)}}previous=p}
 g.fillStyle='#18a8be';for(const b of r.candidates){g.beginPath();g.arc(px(b.xyzM),py(b.xyzM),4,0,Math.PI*2);g.fill()}
}
function flHotspotExport(kind){try{if(!flHotspotReport||!flHotspotBound(flHotspotBinding)||flHotspotMeshDigest(flHotspotReport.map.mesh)!==flHotspotReport.meshDigest){flHotspotInvalidate('Source changed; rerun');return}const r=flHotspotReport;let data,name,type;if(kind==='map'){data=[...flHotspotMapCsv(r)];name='FoamLens_thermal_cell_map.csv';type='text/csv'}else if(kind==='csv'){data=[flHotspotHistoryCsv(r)];name='FoamLens_hotspot_history.csv';type='text/csv'}else{const {map,...summary}=r;data=[JSON.stringify(summary,null,2)];name='FoamLens_hotspot_evidence.json';type='application/json'}const url=URL.createObjectURL(new Blob(data,{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}catch(e){flHotspotEl('flHotspotStatus').textContent=String(e?.message||e)}}
// This is an annotation only: no GPU buffer, source field, case or mesh is
// overwritten. A different source or time never receives stale markers.
function flHotspotDrawSection(){
 const canvas=flHotspotEl('flHotspotSection'),meta=flHotspotEl('flHotspotSectionMeta');
 try{
  if(!flHotspotReport||!flHotspotBinding||!flHotspotBound(flHotspotBinding)||flHotspotMeshDigest(flHotspotReport.map.mesh)!==flHotspotReport.meshDigest)throw Error('Calculate current source evidence first');
  const axis=flHotspotEl('flHotspotSectionAxis').value,position=flHotspotNumber(flHotspotEl('flHotspotSectionPosition').value),r=flHotspotSlicePreview(flHotspotReport,axis,position,fvBuildSliceGeometry);
  const g=canvas.getContext('2d'),w=canvas.width=Math.max(300,canvas.clientWidth),h=canvas.height=300,d=[0,1,2].filter(i=>i!==r.axisIndex),span=d.map(i=>r.span[i]);
  const scale=Math.min((w-100)/(span[0]||1),(h-60)/(span[1]||1)),x=v=>50+v*scale,y=v=>h-40-v*scale;
  const [lo,hi]=r.range,p=r.geom.positions,values=r.geom.values;
  let painted=0;for(let i=0;i<p.length;i+=9){
   const v=values[i/3]/3+values[i/3+1]/3+values[i/3+2]/3;
   if(!Number.isFinite(v))continue;
   const color=fvColorMap(v,lo,hi,'viridis').map(c=>Math.round(c*255));
   g.fillStyle='rgb('+color.join(',')+')';g.beginPath();g.moveTo(x(p[i+d[0]]),y(p[i+d[1]]));g.lineTo(x(p[i+3+d[0]]),y(p[i+3+d[1]]));g.lineTo(x(p[i+6+d[0]]),y(p[i+6+d[1]]));g.closePath();g.fill();painted++;
  }
  g.fillStyle='#8494a6';g.font='12px sans-serif';g.fillText('XYZ'[d[0]]+' [m] '+r.origin[d[0]].toPrecision(5)+' → '+(r.origin[d[0]]+span[0]).toPrecision(5),50,h-14);
  g.fillText('XYZ'[d[1]]+' [m]',5,15);
  for(let i=0;i<100;i++){const c=fvColorMap(lo+(hi-lo)*i/99,lo,hi,'viridis').map(v=>Math.round(v*255));g.fillStyle='rgb('+c.join(',')+')';g.fillRect(w-35,h-40-i*2,12,2.1)}
  g.fillStyle='#8494a6';g.fillText(hi.toPrecision(4),w-44,h-245);g.fillText(lo.toPrecision(4),w-44,h-26);
  meta.textContent=axis.toUpperCase()+' = '+r.coordinateM.toPrecision(10)+' m · '+painted+' '+flHotspotUi('triangles · interpolated nominal RMSE [K], not original cell evidence','triángulos · RMSE nominal interpolado [K], no evidencia original por celda');
 }catch(e){canvas.getContext('2d')?.clearRect(0,0,canvas.width,canvas.height);meta.textContent=String(e?.message||e)}
}
function flHotspotFieldMarkup(state,project,w,h){
 try{
  if(!flHotspotEl('flHotspotOverlay')?.checked||!flHotspotReport||!flHotspotBinding||!flHotspotBound(flHotspotBinding))return '';
  if(!state?.mesh||!state.fieldValues||typeof state.fieldValues!=='object')return '';
  // Compare original geometry and field receipts once per immutable loader
  // object; camera movements never rehash the entire field.
  if(!flHotspotOverlayMeshCache.has(state.mesh))flHotspotOverlayMeshCache.set(state.mesh,flHotspotMeshDigest(state.mesh)===flHotspotReport.meshDigest&&flHotspotSameMesh(state.mesh,flHotspotReport.map.mesh));
  const index=flHotspotReport.times.indexOf(state.time);
  if(index<0)return '';
  if(!flHotspotOverlayValueCache.has(state.fieldValues))flHotspotOverlayValueCache.set(state.fieldValues,flHotspotDigest(state.fieldValues));
  if(flHotspotOverlayValueCache.get(state.fieldValues)!==flHotspotReport.receipts[index].temperatureDigest)return '';
  const data=flHotspotOverlayData(flHotspotReport,state,flHotspotOverlayMeshCache.get(state.mesh));
  return flHotspotOverlayMarkup(data,project,w,h)
 }catch{return ''}
}
function flHotspotInstall(){
 const host=flHotspotEl('generalAnalysisModules')||flHotspotEl('paTools');if(!host||flHotspotEl('flHotspotPanel'))return;
 const el=document.createElement('details');el.id='flHotspotPanel';el.className='detailBlock';
 el.innerHTML='<summary><b data-fl-en="Thermal hotspot & thermocouple optimizer" data-fl-es="Punto caliente térmico y optimizador de termopar">Thermal hotspot & thermocouple optimizer</b></summary>'+
 '<p class="smallnote">'+flHotspotUi('Original reconstructed static mesh; cell-center screening using closed oriented shells and conservative face half-spaces, not a sensor-installation certificate.','Malla original reconstruida y fija; cribado de centros con envolventes cerradas y semiespacios orientados conservadores, no certificación de instalación del sensor.')+'</p>'+
 '<div class="extGrid2"><label>'+flHotspotUi('Case','Caso')+' <select id="flHotspotCase"></select></label><label>'+flHotspotUi('Material region','Región material')+' <select id="flHotspotRegion"></select></label><label>'+flHotspotUi('Temperature field [K]','Campo de temperatura [K]')+' <select id="flHotspotTemp"></select></label><label>'+flHotspotUi('Optional phase field','Campo de fase opcional')+' <select id="flHotspotPhase"></select></label><label>'+flHotspotUi('Phase role','Rol de fase')+' <select id="flHotspotRole"><option value="">—</option><option value="liquidFraction">αL</option><option value="solidFraction">αS</option></select></label><label>'+flHotspotUi('Liquid threshold','Umbral líquido')+' <input id="flHotspotLimit" value=".05" type="number" step="any"></label><label>'+flHotspotUi('From [s]','Desde [s]')+' <input id="flHotspotFrom" type="number" step="any"></label><label>'+flHotspotUi('To [s]','Hasta [s]')+' <input id="flHotspotTo" type="number" step="any"></label><label>'+flHotspotUi('Near-max band [K]','Banda cercana al máximo [K]')+' <input id="flHotspotBand" value="1" type="number" step="any"></label></div>'+
 '<label>'+flHotspotUi('Placement uncertainty radius [mm] (0: nominal only)','Radio de incertidumbre de colocación [mm] (0: solo nominal)')+' <input id="flHotspotRadius" type="number" min="0" step="any" value="0"></label>'+
 '<label>'+flHotspotUi('Minimum nominal boundary clearance [mm] (0: disabled; include sensor radius and placement tolerance)','Separación nominal mínima de frontera [mm] (0: desactivada; incluye radio del sensor y tolerancia de colocación)')+' <input id="flHotspotClearance" type="number" min="0" step="any" value="0"></label>'+
 '<label>'+flHotspotUi('Optional candidate box in m (xmin,ymin,zmin,xmax,ymax,zmax)','Caja candidata opcional en m (xmin,ymin,zmin,xmax,ymax,zmax)')+' <input id="flHotspotBox"></label>'+
 '<label><input id="flHotspotOverlay" type="checkbox"> '+flHotspotUi('Show source-matched path and top 3 thermocouples in Field view A (annotations, no depth occlusion)','Mostrar trayectoria y 3 termopares en vista A de Field, si coincide la fuente (anotaciones sin oclusión)')+'</label>'+
 '<div class="extActions"><button id="flHotspotRefresh" class="btn soft">'+flHotspotUi('Refresh cases','Actualizar casos')+'</button><button id="flHotspotRun" class="btn primary">'+flHotspotUi('Analyze hotspot and positions','Analizar punto caliente y posiciones')+'</button><button id="flHotspotCancel" class="btn soft" disabled>'+flHotspotUi('Cancel','Cancelar')+'</button><button id="flHotspotJson" class="btn soft" disabled>JSON</button><button id="flHotspotCsv" class="btn soft" disabled>'+flHotspotUi('History CSV','CSV historial')+'</button><button id="flHotspotMap" class="btn soft" disabled>'+flHotspotUi('All-cell CSV','CSV todas las celdas')+'</button></div><p id="flHotspotStatus" aria-live="polite" class="smallnote"></p><div id="flHotspotResults"></div>'+
 '<p class="smallnote">'+flHotspotUi('Red: Tmax; cyan/green/purple: first three ranked cell histories.','Rojo: Tmax; cian/verde/morado: primeras tres curvas candidatas.')+'</p><canvas id="flHotspotCurve" style="width:100%;height:230px"></canvas><label>'+flHotspotUi('Physical projection','Proyección física')+' <select id="flHotspotProjection"><option value="xy">XY</option><option value="xz">XZ</option><option value="yz">YZ</option></select></label><p class="smallnote">'+flHotspotUi('Red: unique maxima; amber squares: centroid only when a nonunique maximum lies in one connected hot region; cyan: fixed candidates. Bounding rectangle, not surface geometry.','Rojo: máximos únicos; cuadrados ámbar: centroide solo si el máximo no único está en una región caliente conectada; cian: candidatos fijos. Rectángulo envolvente, no geometría superficial.')+'</p><canvas id="flHotspotPath" style="width:100%;height:240px"></canvas>'+
 '<div class="extGrid2"><label>'+flHotspotUi('RMSE section normal','Normal del corte RMSE')+' <select id="flHotspotSectionAxis"><option value="x">X</option><option value="y">Y</option><option value="z" selected>Z</option></select></label><label>'+flHotspotUi('Section fraction (0–1)','Fracción de corte (0–1)')+' <input id="flHotspotSectionPosition" type="number" min="0" max="1" step=".01" value=".5"></label></div><button id="flHotspotSectionRun" class="btn soft">'+flHotspotUi('Draw nominal RMSE section','Dibujar corte de RMSE nominal')+'</button><p id="flHotspotSectionMeta" class="smallnote" aria-live="polite"></p><canvas id="flHotspotSection" style="width:100%;height:300px"></canvas>';
 host.appendChild(el);flHotspotEl('flHotspotRefresh').onclick=()=>flHotspotRefresh();flHotspotEl('flHotspotRun').onclick=()=>void flHotspotRun();flHotspotEl('flHotspotCancel').onclick=()=>flHotspotInvalidate(flHotspotUi('Cancelled','Cancelado'));
 for(const id of ['flHotspotCase','flHotspotRegion'])flHotspotEl(id).onchange=()=>flHotspotRefresh(id==='flHotspotCase'?'regions':'fields');
 flHotspotEl('flHotspotTemp').onchange=()=>flHotspotRefresh('fields');
 for(const id of ['flHotspotPhase','flHotspotRole','flHotspotLimit','flHotspotFrom','flHotspotTo','flHotspotBand','flHotspotRadius','flHotspotClearance','flHotspotBox'])flHotspotEl(id).addEventListener('input',()=>flHotspotInvalidate(flHotspotUi('Inputs changed; rerun','Parámetros cambiados; vuelve a calcular')));
 for(const [id,kind] of [['flHotspotJson','json'],['flHotspotCsv','csv'],['flHotspotMap','map']])flHotspotEl(id).onclick=()=>flHotspotExport(kind);
 flHotspotEl('flHotspotSectionRun').onclick=flHotspotDrawSection;
 for(const id of ['flHotspotSectionAxis','flHotspotSectionPosition'])flHotspotEl(id).addEventListener('change',()=>{const c=flHotspotEl('flHotspotSection');c.getContext('2d')?.clearRect(0,0,c.width,c.height);flHotspotEl('flHotspotSectionMeta').textContent=flHotspotUi('Draw updated section','Dibuja el corte actualizado')});
 flHotspotEl('flHotspotOverlay').onchange=()=>{if(typeof fvRender==='function')fvRender()};
 flHotspotEl('flHotspotProjection').onchange=()=>{if(flHotspotReport)flHotspotDraw(flHotspotReport)};
 el.addEventListener('toggle',()=>{if(el.open){if(flHotspotReport)flHotspotDraw(flHotspotReport);else if(!flHotspotEl('flHotspotCase').value)flHotspotRefresh()}});
 window.addEventListener('resize',()=>{if(el.open&&flHotspotReport)flHotspotDraw(flHotspotReport)});
 flHotspotRefresh()
}
if(typeof window!=='undefined'){
 window.FoamLensThermalHotspotMarkup=flHotspotFieldMarkup;
 window.FoamLensThermalHotspot=Object.freeze({maximum:flHotspotMax,placementIndex:flHotspotRadiusIndex,analyze:flHotspotAnalyze,overlayData:flHotspotOverlayData})
}
if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',flHotspotInstall,{once:true});else flHotspotInstall()}

})();
