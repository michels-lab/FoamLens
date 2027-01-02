/* FoamLens Granada #153 — read-only OpenFOAM 3D phase volumes and cell-face front proxy.
 * Existing Field iso-surface remains independent, not rewritten.
 */
/* FOAMLENS_FRONT_PROXY_CORE_START */
function pfNumber(raw){
  if(typeof raw==='number')return Number.isFinite(raw)?raw:NaN;
  if(typeof raw!=='string'||!raw.trim()||!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw.trim()))return NaN;
  const v=Number(raw);return Number.isFinite(v)?v:NaN
}
function pfDimensionless(raw){
  if(typeof raw!=='string')return false;
  const m=raw.trim().match(/^\[([^\[\]]+)\]$/);
  if(!m)return false;
  const values=m[1].trim().split(/\s+/).map(pfNumber);
  return values.length===7&&values.every(v=>v===0)
}
function pfVec3(points,id){
  const i=3*id,a=[pfNumber(points[i]),pfNumber(points[i+1]),pfNumber(points[i+2])];
  return a.every(Number.isFinite)?a:null
}
function pfCross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function pfDot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
function pfMeshGeometry(mesh,limits={}){
  const invalid=reason=>({ok:false,reason,cellVolumes:[],faceAreas:[],faceCentroids:[],totalVolumeM3:null});
  const cells=pfNumber(mesh?.cellCount),faces=pfNumber(mesh?.faceCount),
    pts=mesh?.points||[],offset=mesh?.faceOffsets||[],ids=mesh?.facePoints||[],
    owners=mesh?.owners||[],neighbors=mesh?.neighbours||[],centers=mesh?.cellCenters||[];
  if(!Number.isSafeInteger(cells)||cells<=0||!Number.isSafeInteger(faces)||faces<=0)
    return invalid('Source polyMesh cell and face counts unavailable');
  // Bound only by representable indices, explicit caller budgets and actual
  // allocation failure, never by a fixed cell count or a sampled subset.
  const incidence=faces+neighbors.length,volumeOnly=limits.volumeOnly===true;
  if(cells>=0xffffffff||faces>0xffffffff||!Number.isSafeInteger(incidence)||incidence>0xffffffff)
    return invalid('Source topology exceeds representable Uint32 incidence indices');
  if(limits.maxCells!==undefined&&(!Number.isSafeInteger(limits.maxCells)||limits.maxCells<1||cells>limits.maxCells))
    return invalid('Explicit source cell budget exceeded or invalid');
  const workingBytes=57*cells+4+4*incidence+(volumeOnly?0:32*faces);
  if(!Number.isSafeInteger(workingBytes)||limits.maxWorkingBytes!==undefined&&(!Number.isSafeInteger(limits.maxWorkingBytes)||limits.maxWorkingBytes<1||workingBytes>limits.maxWorkingBytes))
    return invalid('Source geometry typed-array working budget exceeded or invalid; no silent sampling');
  if(pts.length%3!==0||centers.length!==3*cells||offset.length!==faces+1||
     owners.length!==faces||neighbors.length>faces||offset[0]!==0||offset.at(-1)!==ids.length)
    return invalid('Incomplete or inconsistent OpenFOAM polyMesh topology');
  const size=(mesh.boundsMin&&mesh.boundsMax)?Math.hypot(...[0,1,2].map(k=>mesh.boundsMax[k]-mesh.boundsMin[k])):NaN;
  if(!Number.isFinite(size)||size<=0)return invalid('Invalid physical mesh extent');
  let cellFaceStarts,volumes,absolute,areaClosure,areaScale,faceAreas,faceCentroids,cellFaces,cursor,cellCenterContainment;
  try{
    cellFaceStarts=new Uint32Array(cells+1);
    volumes=new Float64Array(cells);absolute=new Float64Array(cells);
    areaClosure=new Float64Array(3*cells);areaScale=new Float64Array(cells);
    faceAreas=new Float64Array(volumeOnly?0:faces);faceCentroids=new Float64Array(volumeOnly?0:3*faces);
    cellCenterContainment=new Uint8Array(cells).fill(1);
  }catch(e){if(e instanceof RangeError)return invalid('Insufficient source geometry array capacity; no sampling');throw e}
  const err=(face,reason)=>invalid('Source face '+face+': '+reason);
  for(let fi=0;fi<faces;fi++){
    const start=pfNumber(offset[fi]),end=pfNumber(offset[fi+1]),owner=pfNumber(owners[fi]),
      neighbor=fi<neighbors.length?pfNumber(neighbors[fi]):-1;
    if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||end>ids.length||end-start<3||end<=start)
      return err(fi,'invalid point range');
    if(!Number.isSafeInteger(owner)||owner<0||owner>=cells||
       (fi<neighbors.length&&(!Number.isSafeInteger(neighbor)||neighbor<0||neighbor>=cells||neighbor===owner)))
      return err(fi,'invalid owner/neighbour relation');
    cellFaceStarts[owner+1]++;if(neighbor>=0)cellFaceStarts[neighbor+1]++;
    const ring=[],seenVertices=new Set();
    for(let i=start;i<end;i++){
      const id=pfNumber(ids[i]),p=Number.isSafeInteger(id)&&id>=0&&id*3+2<pts.length?pfVec3(pts,id):null;
      if(!p||seenVertices.has(id))return err(fi,'non-finite, repeated or out-of-range vertex');
      seenVertices.add(id);ring.push(p)
    }
    const origin=ring[0],c=[0,0,0];for(const p of ring)for(let j=0;j<3;j++)c[j]+=(p[j]-origin[j])/ring.length;
    for(let j=0;j<3;j++)c[j]+=origin[j];
    const n=[0,0,0];let fa=0;
    const ownerRef=pfVec3(centers,owner),neighborRef=neighbor>=0?pfVec3(centers,neighbor):null;
    if(!ownerRef||neighbor>=0&&!neighborRef)return err(fi,'non-finite cell center');
    const od=c.map((v,j)=>v-ownerRef[j]),nd=neighborRef?c.map((v,j)=>v-neighborRef[j]):null;
    // det(a-ref,b-ref,c-ref) = dot(c-ref,cross(a-c,b-c)).
    // Reuse the same oriented cross for both incident cells and face area.
    for(let k=0;k<ring.length;k++){
      const a=ring[k],b=ring[(k+1)%ring.length],ax=a[0]-c[0],ay=a[1]-c[1],az=a[2]-c[2],bx=b[0]-c[0],by=b[1]-c[1],bz=b[2]-c[2];
      const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;
      n[0]+=x*.5;n[1]+=y*.5;n[2]+=z*.5;fa+=Math.hypot(x,y,z)*.5;
      const ov=(od[0]*x+od[1]*y+od[2]*z)/6;
      if(!Number.isFinite(ov))return err(fi,'non-finite volume contribution');
      volumes[owner]+=ov;absolute[owner]+=Math.abs(ov);
      if(nd){const nv=-(nd[0]*x+nd[1]*y+nd[2]*z)/6;
        if(!Number.isFinite(nv))return err(fi,'non-finite volume contribution');
        volumes[neighbor]+=nv;absolute[neighbor]+=Math.abs(nv)}
    }
    if(!(fa>0)||!Number.isFinite(fa))return err(fi,'zero or nonfinite face area');
    const area=Math.hypot(...n);
    if(!(area>0)||!Number.isFinite(area))return err(fi,'face orientation cancels into zero or nonfinite area vector');
    {
      // Conservative oriented-face half-space screen for the *source*
      // cell center. Scale the normal first to avoid a dimensional fixed
      // area threshold; no second JS adjacency structure is necessary.
      const ux=n[0]/area,uy=n[1]/area,uz=n[2]/area;
      const inside=(d,sign)=>{
        const signed=sign*(d[0]*ux+d[1]*uy+d[2]*uz);
        // Zero tolerance: an ambiguous center is not a verified candidate.
        return Number.isFinite(signed)&&signed>=0
      };
      if(!inside(od,1))cellCenterContainment[owner]=0;
      if(nd&&!inside(nd,-1))cellCenterContainment[neighbor]=0
    }
    if(!volumeOnly){
      faceAreas[fi]=area;
      const unit=n.map(x=>x/area),moment=[0,0,0];
      for(let k=0;k<ring.length;k++){
        const a=ring[k].map((v,j)=>v-c[j]),b=ring[(k+1)%ring.length].map((v,j)=>v-c[j]);
        const weight=pfDot(pfCross(a,b),unit)*.5/area;
        for(let j=0;j<3;j++)moment[j]+=(a[j]+b[j])*(weight/3)
      }
      const centroid=c.map((v,j)=>v+moment[j]);if(!centroid.every(Number.isFinite))return err(fi,'nonfinite face centroid');
      faceCentroids.set(centroid,3*fi)
    }
    areaScale[owner]+=area;for(let j=0;j<3;j++)areaClosure[3*owner+j]+=n[j];
    if(neighbor>=0){areaScale[neighbor]+=area;for(let j=0;j<3;j++)areaClosure[3*neighbor+j]-=n[j]}

  }
  // Numeric area closure alone accepts duplicated or disconnected shells.
  // Build compact cell->face incidence once, then check each oriented edge
  // exactly twice with opposite directions and a single connected shell.
  for(let i=1;i<cellFaceStarts.length;i++)cellFaceStarts[i]+=cellFaceStarts[i-1];
  if(cellFaceStarts[cells]!==incidence)return invalid('Source incidence count overflow');
  try{cellFaces=new Uint32Array(incidence);cursor=cellFaceStarts.slice(0,cells)}catch(e){if(e instanceof RangeError)return invalid('Insufficient source incidence array capacity');throw e}
  for(let fi=0;fi<faces;fi++){
    const owner=pfNumber(owners[fi]);cellFaces[cursor[owner]++]=fi;
    if(fi<neighbors.length){const neighbor=pfNumber(neighbors[fi]);cellFaces[cursor[neighbor]++]=fi}
  }
  let sum=0,minVolume=Infinity;
  for(let cell=0;cell<cells;cell++){
    const from=cellFaceStarts[cell],to=cellFaceStarts[cell+1],count=to-from;
    if(count<4)return invalid('Cell '+cell+' has fewer than four faces');
    const edges=new Map(),parent=Int32Array.from({length:count},(_,i)=>i);
    const root=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i};
    for(let j=0;j<count;j++){
      const fi=cellFaces[from+j],sign=pfNumber(owners[fi])===cell?1:-1,start=offset[fi],end=offset[fi+1];
      for(let k=Number(start);k<Number(end);k++){
        const a=pfNumber(ids[k]),b=pfNumber(ids[k+1===Number(end)?Number(start):k+1]),key=a<b?a+','+b:b+','+a,dir=(a<b?1:-1)*sign;
        const prior=edges.get(key);
        if(!prior)edges.set(key,{j,dir,paired:false});
        else{
          if(prior.paired||prior.j===j||prior.dir===dir)return invalid('Cell '+cell+' has a non-manifold or inconsistently oriented edge');
          prior.paired=true;parent[root(j)]=root(prior.j)
        }
      }
    }
    for(const e of edges.values())if(!e.paired)return invalid('Cell '+cell+' has an open shell edge');
    const first=root(0);for(let j=1;j<count;j++)if(root(j)!==first)return invalid('Cell '+cell+' has disconnected shell faces');
    const v=volumes[cell],a=absolute[cell],closure=Math.hypot(...[0,1,2].map(j=>areaClosure[3*cell+j]));
    if(!(v>Math.pow(size,3)*1e-21)||!(a>0)||v/a<.98)
      return invalid('Cell '+cell+' has nonpositive or inconsistent oriented tetrahedral volume; cannot claim measured volume');
    if(!Number.isFinite(closure)||!Number.isFinite(areaScale[cell])||closure>1e-7*areaScale[cell])
      return invalid('Cell '+cell+' has an open/inconsistently oriented face shell; volume not certified');
    sum+=v;minVolume=Math.min(minVolume,v)
  }
  if(!Number.isFinite(sum)||!(sum>0))return invalid('Total physical source mesh volume is invalid');
  return{ok:true,cellVolumes:volumes,faceAreas,faceCentroids,totalVolumeM3:sum,
    cells,faces,internalFaces:neighbors.length,minCellVolumeM3:minVolume,volumeOnly,cellCenterContainment,typedArrayWorkingBytes:workingBytes,
    sourceEvidence:'polyMesh vertices + owner/neighbour face orientations; signed tetrahedra around source cell centers',
    geometryGuarantee:'closed connected oriented edge shells, plus 1e-7 area closure and 0.98 signed-volume tests',
    caveat:'Irregular/nonconvex/overlapping mesh cells and dynamic remeshing require independent native mesh-quality verification; center containment is a conservative oriented-face screen, not a physical installation certificate'}
}
function pfConnectedCrossingFaces(mesh,geometry,crossed,axis){
  // Edge connectivity on the original mesh, not proximity, and not temporal tracking.
  const limit=100000,edgeLimit=800000;
  if(crossed.length>limit)return{status:'unavailable-limit',count:null,components:[],reason:'Crossing-face component limit exceeded; no decimation'};
  const offsets=mesh.faceOffsets,ids=mesh.facePoints,pts=mesh.points,parents=Int32Array.from(crossed,(_,i)=>i),ranks=new Uint8Array(crossed.length),edges=new Map();
  const find=i=>{while(parents[i]!==i){parents[i]=parents[parents[i]];i=parents[i]}return i};
  const union=(a,b)=>{a=find(a);b=find(b);if(a===b)return;if(ranks[a]<ranks[b])[a,b]=[b,a];parents[b]=a;if(ranks[a]===ranks[b])ranks[a]++};
  let nonManifoldEdges=0,edgeVisits=0;
  for(let i=0;i<crossed.length;i++){
    const fi=crossed[i],start=offsets[fi],end=offsets[fi+1];
    for(let j=start;j<end;j++){
      if(++edgeVisits>edgeLimit)return{status:'unavailable-limit',count:null,components:[],reason:'Crossing edge incidence limit exceeded; no sampling'};
      const a=ids[j],b=ids[j+1===end?start:j+1],key=a<b?a+':'+b:b+':'+a;
      const prior=edges.get(key);if(prior){union(i,prior.i);if(++prior.count===3)nonManifoldEdges++}else edges.set(key,{i,count:1})
    }
  }
  const groups=new Map();
  for(let i=0;i<crossed.length;i++){
    const fi=crossed[i],root=find(i),a=geometry.faceAreas[fi];
    let g=groups.get(root);if(!g){g={firstFace:fi,faceCount:0,areaProxyM2:0,weighted:[0,0,0],boundsMin:[Infinity,Infinity,Infinity],boundsMax:[-Infinity,-Infinity,-Infinity]};groups.set(root,g)}
    g.faceCount++;g.areaProxyM2+=a;
    for(let k=0;k<3;k++)g.weighted[k]+=a*geometry.faceCentroids[3*fi+k];
    for(let j=offsets[fi];j<offsets[fi+1];j++)for(let k=0;k<3;k++){const v=pts[3*ids[j]+k];g.boundsMin[k]=Math.min(g.boundsMin[k],v);g.boundsMax[k]=Math.max(g.boundsMax[k],v)}
  }
  if(groups.size>5000)return{status:'unavailable-limit',count:null,components:[],reason:'Component count exceeds 5000 per snapshot; no silent truncation'};
  const components=[...groups.values()].sort((a,b)=>b.areaProxyM2-a.areaProxyM2||a.firstFace-b.firstFace).map((g,i)=>({
    frameComponent:i+1,firstSourceFace:g.firstFace,faceCount:g.faceCount,areaProxyM2:g.areaProxyM2,centroidM:g.weighted.map(v=>v/g.areaProxyM2),boundsMinM:g.boundsMin,boundsMaxM:g.boundsMax,axisMinM:g.boundsMin[axis],axisMaxM:g.boundsMax[axis]
  }));
  return{status:'available',count:components.length,components,nonManifoldEdges,method:'original crossing faces connected by shared source mesh edge; identifiers local to each snapshot',temporalIdentityVerified:false}
}
function pfReconstructionAccumulator(){
  const bad=reason=>({status:'unavailable',reason,areaM2:null,centroidM:null,triangleCount:null});
  let area=0,compensation=0,n=0,failed=null;
  const centroid=[0,0,0],lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  return {add(tri){
    if(failed)return;
    const [a,b,d]=tri;
    if(![...a,...b,...d].every(Number.isFinite)){failed='Nonfinite reconstructed triangle';return}
    const weight=.5*Math.hypot(...pfCross(b.map((x,j)=>x-a[j]),d.map((x,j)=>x-a[j])));
    if(!(weight>0)||!Number.isFinite(weight)){failed='Degenerate reconstructed triangle';return}
    const adjusted=weight-compensation,next=area+adjusted;compensation=(next-area)-adjusted;
    if(!Number.isFinite(next)||!(next>0)){failed='Nonfinite reconstructed area';return}
    const f=weight/next;
    for(let j=0;j<3;j++){
      const c=a[j]/3+b[j]/3+d[j]/3;
      centroid[j]=centroid[j]*(1-f)+c*f;lo[j]=Math.min(lo[j],a[j],b[j],d[j]);hi[j]=Math.max(hi[j],a[j],b[j],d[j])
    }
    area=next;n++
  },finish(coverage=null,method='existing Field cell-to-point reconstruction and marching tetrahedra; Float64 triangular integration'){
    if(failed||!centroid.every(Number.isFinite))return bad(failed||'Nonfinite reconstructed centroid');
    if(coverage&&(coverage.skippedCells||coverage.skippedFaces||coverage.skippedTetra||coverage.plateauTetra))
      return {...bad('Incomplete or plateau-ambiguous original tetrahedral coverage; no partial area certified'),coverage};
    if(!n)return{status:'no-triangles',areaM2:0,centroidM:null,triangleCount:0,coverage,physicalInterfaceVerified:false};
    return{status:'available',areaM2:area,centroidM:centroid,boundsMinM:lo,boundsMaxM:hi,triangleCount:n,coverage,method,physicalInterfaceVerified:false}
  }}
}
function pfReconstructedMetrics(geom){
  const p=geom?.positions,n=geom?.triangleCount;
  if(!Number.isSafeInteger(n)||n<0||!p||p.length!==n*9)return{status:'unavailable',reason:'Invalid reconstructed triangle buffer',areaM2:null,centroidM:null,triangleCount:null};
  const acc=pfReconstructionAccumulator();
  for(let i=0;i<p.length;i+=9)acc.add([[p[i],p[i+1],p[i+2]],[p[i+3],p[i+4],p[i+5]],[p[i+6],p[i+7],p[i+8]]]);
  return acc.finish(geom.coverage,'existing Field cell-to-point reconstruction and marching tetrahedra; stored triangle coordinates')
}
async function pfStreamReconstruction(mesh,values,cut,{cancelled=()=>false,progress=()=>{},batchCells=512}={}){
  if(cancelled())throw Error('Source analysis cancelled');
  const traversal=fvCellIsoTraversal(mesh,values,cut),acc=pfReconstructionAccumulator();
  if(traversal.totalCells!==mesh.cellCount)throw Error('Reconstruction cell coverage does not match original mesh');
  while(!traversal.done){
    if(cancelled())throw Error('Source analysis cancelled');
    traversal.step(batchCells,tri=>acc.add(tri));progress(traversal.completedCells,traversal.totalCells);
    if(!traversal.done)await new Promise(resolve=>setTimeout(resolve,0))
  }
  if(cancelled())throw Error('Source analysis cancelled');
  return acc.finish(traversal.coverage)
}
function pfSnapshot(mesh,geometry,alpha,config={}){
  const fail=reason=>({ok:false,reason});
  if(!geometry?.ok)return fail('Physical polyMesh cell volumes unavailable: '+(geometry?.reason||'unknown'));
  const t=pfNumber(config.time),lo=pfNumber(config.low),hi=pfNumber(config.high),iso=pfNumber(config.iso);
  if(!Number.isFinite(t)||!(lo>=0&&lo<=hi&&hi<=1)||!(iso>0&&iso<1))
    return fail('Physical time, liquid/mushy limits [0,1] and front alpha iso (0,1) must be explicit and valid');
  const role=config.role;
  // Original physical semantics are operator-provided, never inferred from alpha1.
  if(role!=='liquidFraction'&&role!=='solidFraction')
    return fail('Explicit original role liquidFraction or solidFraction required');
  if(!Array.isArray(alpha)&&!ArrayBuffer.isView(alpha))
    return fail('Original phase-fraction cell values unavailable');
  if(alpha.length!==geometry.cells)return fail('Original alphaL count does not match source polyMesh cell count');
  if(!pfDimensionless(config.dimensions))
    return fail('OpenFOAM alphaL dimensionless physical exponents not verified from source field');
  const volumes={solid:0,mushy:0,liquid:0},counts={solid:0,mushy:0,liquid:0};
  let alphaWeighted=0,nonfinite=0;
  const numeric=new Float64Array(alpha.length);
  for(let i=0;i<alpha.length;i++){
    const original=pfNumber(alpha[i]);
    if(!Number.isFinite(original)||original<0||original>1){nonfinite++;continue}
    const a=role==='solidFraction'?1-original:original;
    numeric[i]=a;
    const state=a>hi?'liquid':a>lo?'mushy':'solid',v=geometry.cellVolumes[i];
    if(!Number.isFinite(v)||v<=0)return fail('Invalid physically measured source volume for cell '+i);
    volumes[state]+=v;counts[state]++;alphaWeighted+=v*a
  }
  if(nonfinite)return fail(nonfinite+' liquid-fraction cell(s) are missing/nonfinite/outside [0,1]; no resampling or clipping');
  const total=volumes.solid+volumes.mushy+volumes.liquid;
  if(Math.abs(total-geometry.totalVolumeM3)>Math.max(1e-13*geometry.totalVolumeM3,1e-18))
    return fail('Phase volumes fail conservation against measured total cell volume');
  const neighbors=mesh.neighbours||[],owners=mesh.owners||[],
    crossed=[],weights=[0,0,0],centroid=[0,0,0],areas=geometry.faceAreas,faceCentroids=geometry.faceCentroids;
  let interfaceArea=0,ambiguousFaces=0;
  const axis={x:0,y:1,z:2}[config.axis];
  if(axis===undefined)return fail('Explicit physical front-motion axis X/Y/Z required');
  for(let fi=0;fi<neighbors.length;fi++){
    const owner=Number(owners[fi]),other=Number(neighbors[fi]),a=numeric[owner]-iso,b=numeric[other]-iso;
    if(a===0||b===0){ambiguousFaces++;continue}
    if((a<0)===(b<0))continue; // Avoid underflow of a*b for tiny phase fractions.
    const area=Number(areas[fi]);if(!(area>0))return fail('Interface face area unavailable');
    interfaceArea+=area;
    for(let j=0;j<3;j++)centroid[j]+=faceCentroids[3*fi+j]*area;
    crossed.push(fi)
  }
  const front=interfaceArea>0?{
    areaProxyM2:interfaceArea,crossedInternalFaces:crossed.length,
    areaWeightedFaceCentroidM:centroid.map(v=>v/interfaceArea),
    coordinateProxyM:centroid[axis]/interfaceArea,
    ambiguousThresholdFaces:ambiguousFaces
  }:{areaProxyM2:0,crossedInternalFaces:0,areaWeightedFaceCentroidM:null,
    coordinateProxyM:null,ambiguousThresholdFaces:ambiguousFaces};
  front.connectivity=pfConnectedCrossingFaces(mesh,geometry,crossed,axis);
  const fractions={};for(const key of Object.keys(volumes))fractions[key]=volumes[key]/total;
  return{ok:true,timeS:t,region:String(config.region||''),meshCells:geometry.cells,
    totalVolumeM3:geometry.totalVolumeM3,volumesM3:volumes,fractions,cellCounts:counts,
    volumeWeightedLiquidFraction:alphaWeighted/total,
    front,frontIso:iso,phaseThresholds:{solidMushy:lo,mushyLiquid:hi},
    axis:config.axis,meshIdentity:config.meshIdentity??null,
    sourceRole:role,normalization:role==='solidFraction'?'alphaL=1-alphaS':'alphaL=original alphaL',
    method:'physical polyMesh tetrahedral cell volumes + signed internal-face iso-crossing proxy',
    caveats:[
      'The front is estimated at crossing CELL FACES, not an exact reconstructed continuous iso-surface.',
      'The coordinate is an area-weighted CENTROID of crossing source faces, not the leading edge or a physical local interface position.',
      'Volumes are region-specific, independently derived from closed oriented original polyMesh cells; no interpolation or voxel counting.',
      'Liquid/mushy/solid categories are user threshold observations, not a claim of nucleation, metallurgical microstructure or recalescence.'
    ]}
}
function pfEvolution(frames,expectedTimes=[]){
  // A missing written time never becomes an implicit valid intermediate snapshot.
  if((frames||[]).some(x=>!x?.ok))return{ok:false,reason:'Input contains an unverified frame; report it separately before evolution',rows:[]};
  const valid=(frames||[]).slice().sort((a,b)=>a.timeS-b.timeS),rows=[];
  if(valid.some(f=>!Number.isFinite(f.timeS))||Array.from(expectedTimes).some(t=>!Number.isFinite(t)))return{ok:false,reason:'Nonfinite original physical time',rows:[]};
  const seen=new Set(valid.map(f=>f.timeS)),missing=[...new Set(expectedTimes)].filter(t=>!seen.has(t)).sort((a,b)=>a-b);let missingIndex=0;
  for(let i=0;i<valid.length;i++){
    const current=valid[i],prev=i?valid[i-1]:null,dt=prev?current.timeS-prev.timeS:null;
    if(prev&&(!(dt>0)||!Number.isFinite(dt)))return{ok:false,reason:'Duplicate or decreasing source physical time',rows:[]};
    const same=prev&&current.region===prev.region&&current.axis===prev.axis&&
      current.sourceRole===prev.sourceRole&&current.frontIso===prev.frontIso&&
      current.phaseThresholds.solidMushy===prev.phaseThresholds.solidMushy&&current.phaseThresholds.mushyLiquid===prev.phaseThresholds.mushyLiquid&&
      current.meshIdentity!=null&&current.meshIdentity===prev.meshIdentity&&
      current.meshCells===prev.meshCells&&
      Math.abs(current.totalVolumeM3-prev.totalVolumeM3)<=1e-8*Math.max(current.totalVolumeM3,prev.totalVolumeM3);
    if(prev)while(missingIndex<missing.length&&missing[missingIndex]<=prev.timeS)missingIndex++;
    const missingIntermediate=!!prev&&missingIndex<missing.length&&missing[missingIndex]<current.timeS;
    const f0=prev?.front?.coordinateProxyM,f1=current.front?.coordinateProxyM;
    const measuredDifference=same&&!missingIntermediate&&prev.front.crossProcessorCoverageVerified!==false&&current.front.crossProcessorCoverageVerified!==false&&f0!==null&&f1!==null&&Number.isFinite(f0)&&Number.isFinite(f1);
    const ca=prev?.front?.connectivity,cb=current.front?.connectivity;
    const single=ca?.status==='available'&&cb?.status==='available'&&ca.count===1&&cb.count===1&&ca.nonManifoldEdges===0&&cb.nonManifoldEdges===0;
    const rates=same&&!missingIntermediate?Object.fromEntries(['solid','mushy','liquid'].map(k=>[k,(current.volumesM3[k]-prev.volumesM3[k])/dt])):null;
    if(rates&&Object.values(rates).some(v=>!Number.isFinite(v))||measuredDifference&&!Number.isFinite((f1-f0)/dt))return{ok:false,reason:'Nonfinite physical difference rate',rows:[]};
    rows.push({...current,phaseVolumeRateM3PerS:rates,frontConnectivityChange:!prev?'first-sample':!same||missingIntermediate?'not-comparable':ca?.status!=='available'||cb?.status!=='available'?'unavailable':ca.count!==cb.count?'component-count-changed':'same-count-not-tracked',singleConnectedCentroidContext:!!(single&&measuredDifference),frontCentroidVelocityProxyMPerS:measuredDifference?(f1-f0)/dt:null,
      timeGapS:dt,velocityStatus:!prev?'first-sample':!same?'not-comparable-geometry-or-region':
        missingIntermediate?'missing-original-snapshot-between':
        prev.front.crossProcessorCoverageVerified===false||current.front.crossProcessorCoverageVerified===false?'incomplete-processor-interface-coverage':
        !measuredDifference?'no-front-in-one-or-both-times':'apparent-centroid-displacement',
      prevTimeS:prev?.timeS??null})
  }
  return{ok:true,rows,method:'finite differences of area-weighted crossing-face centroids at actual consecutive source field times',
    caveat:'Apparent centroid displacement is NOT measured local phase-front propagation speed and does not account for mesh deformation or front splitting.'}
}
// Fixed-mesh, contiguous original-frame cell history. Keep only previous
// alpha and compact per-cell state, never an array of all field snapshots.
// A missed frame or changed mesh invalidates the optional whole history.
function pfCellHistory(times,mesh,geometry,config){
  if(!Array.isArray(times)||times.length<2||times.some((v,i)=>!Number.isFinite(v)||i>0&&v<=times[i-1]))throw Error('Cell history requires at least two strictly ordered original times');
  if(!geometry?.ok||mesh?.dynamicMesh||!Number.isSafeInteger(geometry.cells)||geometry.cells<=0||
     mesh.cellCenters?.length!==3*geometry.cells||geometry.cellVolumes?.length!==geometry.cells||
     !['liquidFraction','solidFraction'].includes(config.role)||!(config.low>=0&&config.low<config.high&&config.high<=1)||!(config.iso>0&&config.iso<1))throw Error('Cell history requires fixed verified mesh and distinct valid thresholds');
  const n=geometry.cells,low=config.low,high=config.high,iso=config.iso;
  const prev=new Float64Array(n),firstDown=new Float64Array(n).fill(NaN),bracketLo=new Float64Array(n).fill(NaN),bracketHi=new Float64Array(n).fill(NaN),mushy=new Float64Array(n),down=new Uint32Array(n),up=new Uint32Array(n),initial=new Uint8Array(n);
  const bins=[];let index=0,closed=false;
  const push=(t,sourceMesh,values)=>{
    if(closed||index>=times.length||t!==times[index]||sourceMesh!==mesh||sourceMesh.dynamicMesh||values?.length!==n)throw Error('Incomplete, changed or incompatible original cell history');
    // Validate all values before mutating any state.
    for(let i=0;i<n;i++){const v=pfNumber(values[i]);if(!(v>=0&&v<=1))throw Error('Invalid original alpha at cell '+i)}
    const t0=index?times[index-1]:null,dt=index?t-t0:0;
    if(index&&(!Number.isFinite(dt)||dt<=0))throw Error('Invalid original time interval');
    let firstCells=0,firstVolume=0;
    for(let i=0;i<n;i++){
      const raw=pfNumber(values[i]),a=config.role==='solidFraction'?1-raw:raw;
      if(!index){initial[i]=a<=iso?1:0;prev[i]=a;continue}
      const p=prev[i];
      // Below/equal at initial frame is left-censored. Only a first observed
      // above-to-below transition in an initially above cell yields an arrival.
      if(p>iso&&a<=iso){
        down[i]++;
        if(!initial[i]&&!Number.isFinite(firstDown[i])){
          const w=(p-iso)/(p-a);firstDown[i]=t0+w*dt;bracketLo[i]=t0;bracketHi[i]=t;
          firstCells++;firstVolume+=geometry.cellVolumes[i]
        }
      }
      if(p<=iso&&a>iso)up[i]++;
      // Piecewise linear estimate of time with low < alpha <= high.
      // This is not an observed sub-step transformation or exact kinetics.
      if(p===a){if(a>low&&a<=high)mushy[i]+=dt}
      else{
        const u=(low-p)/(a-p),v=(high-p)/(a-p);
        mushy[i]+=dt*Math.max(0,Math.min(1,Math.max(u,v))-Math.max(0,Math.min(u,v)))
      }
      prev[i]=a
    }
    if(index)bins.push({fromTimeS:t0,toTimeS:t,firstArrivalCells:firstCells,firstArrivalVolumeM3:firstVolume});
    index++
  };
  const finish=()=>{
    if(closed||index!==times.length)throw Error('Cell history has missing original frames; no complete result');
    closed=true;
    const totals={initialBelow:{cells:0,volumeM3:0},observedArrival:{cells:0,volumeM3:0},notReached:{cells:0,volumeM3:0},upwardRecrossing:{cells:0,volumeM3:0}};
    let weightedArrival=0,arrivalMin=Infinity,arrivalMax=-Infinity,weightedMushy=0,totalVolume=0;
    for(let i=0;i<n;i++){
      const v=geometry.cellVolumes[i];if(!(v>0)||!Number.isFinite(v)||!Number.isFinite(mushy[i]))throw Error('Invalid original volume or history duration');
      const k=initial[i]?'initialBelow':Number.isFinite(firstDown[i])?'observedArrival':'notReached';totals[k].cells++;totals[k].volumeM3+=v;totalVolume+=v;
      if(k==='observedArrival'){weightedArrival+=firstDown[i]*v;arrivalMin=Math.min(arrivalMin,firstDown[i]);arrivalMax=Math.max(arrivalMax,firstDown[i])}
      if(up[i]){totals.upwardRecrossing.cells++;totals.upwardRecrossing.volumeM3+=v}
      weightedMushy+=mushy[i]*v
    }
    if(!Number.isFinite(totalVolume)||!Number.isFinite(weightedArrival)||!Number.isFinite(weightedMushy))throw Error('Nonfinite aggregate cell history');
    const summary={status:'available',cells:n,firstTimeS:times[0],lastTimeS:times.at(-1),frames:times.length,thresholds:{low,high,arrival:iso},sourceRole:config.role,totalVolumeM3:totalVolume,categories:totals,
      volumeWeightedArrivalEstimateS:totals.observedArrival.cells?weightedArrival/totals.observedArrival.volumeM3:null,
      arrivalEstimateRangeS:totals.observedArrival.cells?[arrivalMin,arrivalMax]:null,volumeWeightedMushyDurationEstimateS:weightedMushy/totalVolume,intervals:bins,
      method:'first observed downward alphaL threshold crossing bracket; linear estimate inside bracket; initial-below cells left-censored; upward recrossings are threshold events, not certified remelting; mushy duration estimated by piecewise linear alphaL within complete selected window',physicalKineticsVerified:false};
    return {summary,mesh,geometry,firstDown,bracketLo,bracketHi,mushy,down,up,initial}
  };
  return {push,finish}
}
function* pfCellHistoryCsv(history,chunkSize=8192){
  if(history?.summary?.status!=='available'||!Number.isSafeInteger(chunkSize)||chunkSize<1)throw Error('Complete cell history required');
  yield 'source_cell_id,x_m,y_m,z_m,volume_m3,arrival_status,arrival_bracket_start_s,arrival_bracket_end_s,arrival_linear_estimate_s,mushy_linear_duration_s,downward_crossings,upward_recrossings\n';
  const value=v=>Number.isFinite(v)?v:'';
  let rows=[];
  for(let i=0;i<history.summary.cells;i++){
    const state=history.initial[i]?'initial-below-left-censored':Number.isFinite(history.firstDown[i])?'observed-bracket':'not-reached-in-window';
    rows.push([i,...[0,1,2].map(k=>history.mesh.cellCenters[3*i+k]),history.geometry.cellVolumes[i],state,value(history.bracketLo[i]),value(history.bracketHi[i]),value(history.firstDown[i]),history.mushy[i],history.down[i],history.up[i]].join(',')+'\n');
    if(rows.length===chunkSize){yield rows.join('');rows=[]}
  }
  if(rows.length)yield rows.join('')
}
// A center-binned slice preview; every selected native cell contributes once.
// This is not an interpolated surface, cut-cell geometry, or sampled solver field.
function pfHistorySlice(history,{axis,from,to,metric,bins=64}){
  if(history?.summary?.status!=='available')throw Error('Complete cell history required');
  const d=['x','y','z'].indexOf(axis),uv=[0,1,2].filter(k=>k!==d),lo=history.mesh.boundsMin,hi=history.mesh.boundsMax;
  if(d<0||!Number.isFinite(from)||!Number.isFinite(to)||from>to||!lo||!hi||uv.some(k=>!(hi[k]>lo[k]))||from<lo[d]||to>hi[d]||!Number.isSafeInteger(bins)||bins<8||bins>256||
      !['arrival','mushy','upward'].includes(metric))throw Error('Invalid physical slab, metric or display resolution');
  const n=bins*bins,counts=new Uint32Array(n),validCounts=new Uint32Array(n),volume=new Float64Array(n),validVolume=new Float64Array(n),weighted=new Float64Array(n);
  let selectedCells=0,eligibleCells=0,selectedVolumeM3=0,eligibleVolumeM3=0;
  const index=(v,k)=>Math.min(bins-1,Math.max(0,Math.floor(bins*(v-lo[k])/(hi[k]-lo[k]))));
  for(let i=0;i<history.summary.cells;i++){
    const p=history.mesh.cellCenters,coord=p[i*3+d];if(!Number.isFinite(coord))throw Error('Invalid original center');
    if(coord<from||coord>to)continue;
    const u=p[i*3+uv[0]],v=p[i*3+uv[1]],w=history.geometry.cellVolumes[i];
    if(!Number.isFinite(u)||!Number.isFinite(v)||u<lo[uv[0]]||u>hi[uv[0]]||v<lo[uv[1]]||v>hi[uv[1]]||!(w>0)||!Number.isFinite(w))throw Error('Original center or volume outside verified mesh bounds');
    const k=index(u,uv[0])+bins*index(v,uv[1]);counts[k]++;volume[k]+=w;selectedCells++;selectedVolumeM3+=w;
    const value=metric==='arrival'?history.firstDown[i]:metric==='mushy'?history.mushy[i]:history.up[i];
    if(!Number.isFinite(value))continue;
    validCounts[k]++;validVolume[k]+=w;weighted[k]+=value*w;eligibleCells++;eligibleVolumeM3+=w
  }
  const mean=new Float64Array(n).fill(NaN);let min=Infinity,max=-Infinity;
  for(let k=0;k<n;k++)if(validVolume[k]>0){
    const v=weighted[k]/validVolume[k];if(!Number.isFinite(v))throw Error('Nonfinite bin value');
    mean[k]=v;min=Math.min(min,v);max=Math.max(max,v)
  }
  return {axis,from,to,metric,unit:metric==='upward'?'1':'s',bins,uAxis:'xyz'[uv[0]],vAxis:'xyz'[uv[1]],uMin:lo[uv[0]],uMax:hi[uv[0]],vMin:lo[uv[1]],vMax:hi[uv[1]],counts,validCounts,volume,validVolume,mean,selectedCells,eligibleCells,selectedVolumeM3,eligibleVolumeM3,range:eligibleCells?[min,max]:null,method:'whole-cell center slab selection and volume-weighted 2D display bins; no cut geometry, no interpolation; blank arrival values remain missing'};
}
function pfHistorySliceCsv(q){
  const rows=['u_axis,v_axis,u_min_m,u_max_m,v_min_m,v_max_m,selected_cells,eligible_cells,selected_volume_m3,eligible_volume_m3,volume_weighted_mean,unit'];
  for(let k=0;k<q.counts.length;k++)if(q.counts[k]){
    const i=k%q.bins,j=Math.floor(k/q.bins),u=x=>q.uMin+(q.uMax-q.uMin)*x/q.bins,v=x=>q.vMin+(q.vMax-q.vMin)*x/q.bins;
    rows.push([q.uAxis,q.vAxis,u(i),u(i+1),v(j),v(j+1),q.counts[k],q.validCounts[k],q.volume[k],q.validVolume[k],Number.isFinite(q.mean[k])?q.mean[k]:'',q.unit].join(','))
  }
  return rows.join('\n')+'\n'
}
function pfSourceTimeWindow(rawTimes,fromIndex,toExclusive,maxFrames=null){
  const fail=reason=>({ok:false,reason,times:[]});
  if(!Array.isArray(rawTimes)||!rawTimes.length)
    return fail('No original physical times available');
  const original=Array.from(rawTimes,pfNumber);
  if(original.some(x=>!Number.isFinite(x)))
    return fail('Original source contains nonfinite or invalid physical time labels');
  const all=[...new Set(original)].sort((a,b)=>a-b);
  const from=pfNumber(fromIndex),to=pfNumber(toExclusive);
  if(!Number.isSafeInteger(from)||!Number.isSafeInteger(to)||from<0||to<=from||to>all.length)
    return fail('Invalid original time indices; select 0 <= from < to <= source count');
  const limit=maxFrames==null||maxFrames===''?null:pfNumber(maxFrames);
  if(limit!==null&&(!Number.isSafeInteger(limit)||limit<1||to-from>limit))
    return fail('Optional operational frame budget exceeded or invalid; raise or clear it without sampling');
  return{ok:true,times:all.slice(from,to),fromIndex:from,toExclusive:to,
    sourceTimesAvailable:all.length,explicitlyExcludedTimes:all.length-(to-from),maxFrames:limit,
    method:'contiguous original source-time indices, no interpolation, truncation or sampling'};
}
// A Field renderer may use fuzzy matching for navigation. Scientific front
// evidence instead requires the actually parsed files at precisely this time.
function pfIndexOriginalFrames(group,region){
  const index=new Map();
  for(const r of group?.records||[]){
    if(String(r?.region||'')!==region)continue;const t=pfNumber(r.time);
    if(!Number.isFinite(t))throw Error('Invalid original field time label');
    if(!index.has(t))index.set(t,[]);index.get(t).push(r)
  }
  return index
}
function pfExactFrameReceipt(group,region,time,frame,index=null){
  const fail=reason=>({ok:false,reason});
  if(!Number.isFinite(time)||!frame?.mesh||frame.storage!=='volume')return fail('Original volume frame unavailable');
  const records=(index||pfIndexOriginalFrames(group,region)).get(time)||[];
  const actual=frame.set;
  if(!records.length||!Array.isArray(actual)||records.length!==actual.length)return fail('Exact original source partition count differs from loaded frame');
  const expected=new Map(),paths=new Set();
  for(const r of records){
    const part=String(r.partition||'');
    if(expected.has(part)||typeof r.sourcePath!=='string'||!r.sourcePath.trim()||paths.has(r.sourcePath))return fail('Ambiguous original source partition or path');
    expected.set(part,r.sourcePath);paths.add(r.sourcePath)
  }
  if(expected.has('')&&expected.size!==1)return fail('Mixed reconstructed and processor fields at identical physical time');
  const seen=new Set();
  for(const a of actual){
    const part=String(a?.partition||'');
    if(seen.has(part)||!expected.has(part)||expected.get(part)!==a?.sourcePath||
       pfNumber(a?.time)!==time||String(a?.region||'')!==region||
       !a?.supported||a.kind!=='scalar'||!pfDimensionless(a.dimensions))
      return fail('Loaded field time, path, partition or dimensionless scalar header does not match original source');
    seen.add(part);
    const valid=x=>{const n=pfNumber(x);return n>=0&&n<=1},complete=values=>{for(let i=0;i<values.length;i++)if(!valid(values[i]))return false;return true};
    if(a.uniform){if(!valid(a.uniformValue))return fail('Invalid original uniform phase fraction')}
    else if(!Array.isArray(a.values)||a.count!==a.values.length||a.declaredCount!==a.values.length||
            a.loadMeta?.closed===false||!complete(a.values))return fail('Invalid or incomplete original phase-fraction list')
  }
  const snapshot=frame.meshInfo?.snapshot,meshTime=snapshot?.time??frame.mesh.meshTime??null;
  if(meshTime!==null&&(!Number.isFinite(pfNumber(meshTime))||pfNumber(meshTime)>time))return fail('Loaded polyMesh is later than original field time');
  if(expected.has('')&&frame.layout?.mode!=='reconstructed'||!expected.has('')&&frame.layout?.mode!=='decomposed')return fail('Original field and mesh layout disagree');
  if(frame.layout?.mode==='decomposed'){
    // Composite meshes do not stitch processor interface neighbours. Phase
    // volumes may be useful, but the front proxy must not claim completeness.
    const parts=frame.layout.parts||[];
    if(parts.length!==expected.size||new Set(parts.map(p=>String(p.partition||''))).size!==expected.size||
      parts.some(p=>!expected.has(String(p.partition||''))||p.snapshot?.time!=null&&(!Number.isFinite(pfNumber(p.snapshot.time))||pfNumber(p.snapshot.time)>time)))
      return fail('Loaded processor mesh correspondence differs from original fields');
  }
  return{ok:true,sourcePaths:[...paths],meshTime,partitionMode:frame.layout.mode,
    crossingScope:frame.layout.mode==='decomposed'?'processor-internal-faces-only':'reconstructed-internal-faces'}
}
/* FOAMLENS_FRONT_PROXY_CORE_END */
function pfUi(en,es){try{return typeof flUi==='function'?flUi(en,es):en}catch{return en}}
function pfEsc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function pfEl(id){return document.getElementById(id)}
let pfToken=0,pfLast=null,pfBinding=null,pfCaseRef=null,pfGroupRef=null,pfHistory=null,pfSlice=null;
const pfGeomCache=new WeakMap(),pfMeshIds=new WeakMap();let pfNextMeshId=1;
function pfRuntimeMeshIdentity(mesh){
  if(!pfMeshIds.has(mesh))pfMeshIds.set(mesh,pfNextMeshId++);
  return pfMeshIds.get(mesh)
}
function pfInvalidate(note=''){
  pfToken++;pfLast=null;pfBinding=null;pfHistory=null;pfSlice=null;const historyButton=pfEl('pfExportHistory');if(historyButton)historyButton.disabled=true;
  for(const id of ['pfExport','pfExportCsv','pfExportComponents','pfCancel']){const b=pfEl(id);if(b)b.disabled=true}
  const out=pfEl('pfResult');if(out)out.textContent='';
  const plot=pfEl('pfPlot'),ctx=plot?.getContext?.('2d');if(ctx)ctx.clearRect(0,0,plot.width,plot.height);
  if(note&&pfEl('pfStatus'))pfEl('pfStatus').textContent=note
}
function pfCurrent(){
  const value=pfEl('pfCase')?.value,c=Array.isArray(cases)?cases.find(x=>String(x.id)===value):null;
  const region=pfEl('pfRegion')?.value||'';
  return{c,region,groups:c?fvFieldGroups(c,region,'scalar','volume').filter(g=>
    pfDimensionless(g.dimensions)&&Array.isArray(g.times)&&g.times.length):[]}
}
function pfOptions(el,values){
  const prev=el?.value;if(!el)return;
  el.innerHTML=values.map(([v,label])=>'<option value="'+pfEsc(v)+'">'+pfEsc(label)+'</option>').join('');
  if(values.some(([v])=>String(v)===prev))el.value=prev
}
function pfRefresh(scope='cases'){
  pfInvalidate();
  const confirmed=pfEl('pfConfirmAlpha');if(confirmed)confirmed.checked=false;
  if(scope==='cases'){
    pfOptions(pfEl('pfCase'),[['','Select imported OpenFOAM case'],...(Array.isArray(cases)?cases:[]).map(c=>[c.id,c.name||c.id])])
  }
  if(scope==='cases'||scope==='regions'){
    const c=pfCurrent().c,regions=c?[...new Set((c.discoveryModel?.fields||[]).map(g=>String(g.region||'')))]:[];
    pfOptions(pfEl('pfRegion'),regions.map(r=>[r,r||'Default material region']))
  }
  const {c,region,groups}=pfCurrent();
  pfOptions(pfEl('pfAlpha'),groups.map(g=>[g.name,g.name+' · original dimensionless volume field']));
  const matches=groups.filter(g=>g.name===pfEl('pfAlpha')?.value),chosen=matches.length===1?matches[0]:null;
  const raw=Array.from(chosen?.times||[],pfNumber);
  const count=raw.every(Number.isFinite)?[...new Set(raw)].length:0;
  if(pfEl('pfFrom'))pfEl('pfFrom').value='0';
  if(pfEl('pfTo'))pfEl('pfTo').value=String(count);
  if(pfEl('pfTimeCount'))pfEl('pfTimeCount').textContent=count+
    ' original output times; current explicit index window [0,'+count+') out of '+count+
    '. Change the indices to inspect later times; never silently sample.';
  pfEl('pfStatus').textContent=c?'Select the original phase fraction role alphaL or alphaS and confirm its meaning.':
    'Import original OpenFOAM polyMesh and dimensionless phase-fraction field.'
}
function pfParams(){
  const {c,region,groups}=pfCurrent(),matches=groups.filter(g=>g.name===pfEl('pfAlpha')?.value),g=matches.length===1?matches[0]:null;
  return{c,region,g,low:pfEl('pfLow')?.value,high:pfEl('pfHigh')?.value,iso:pfEl('pfIso')?.value,
    axis:pfEl('pfAxis')?.value,role:pfEl('pfRole')?.value,
    from:pfEl('pfFrom')?.value,to:pfEl('pfTo')?.value,
    reconstruct:pfEl('pfReconstruct')?.checked===true,cellHistory:pfEl('pfCellHistory')?.checked===true,
    phaseRoleConfirmed:pfEl('pfConfirmAlpha')?.checked===true}
}
function pfDrawHistorySlice(){
  const q=pfSlice,canvas=pfEl('pfHistoryCanvas');if(!canvas||!q)return;
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const width=Math.max(260,canvas.clientWidth||640),height=280,dpr=Math.min(2,window.devicePixelRatio||1),l=65,r=22,t=26,b=42;
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
  const w=width-l-r,h=height-t-b,ratio=(q.uMax-q.uMin)/(q.vMax-q.vMin),pw=Math.min(w,h*ratio),ph=pw/ratio,x0=l+(w-pw)/2,y0=t+(h-ph)/2;
  for(let k=0;k<q.counts.length;k++)if(q.counts[k]){
    const i=k%q.bins,j=Math.floor(k/q.bins),v=q.mean[k],range=q.range;
    if(!Number.isFinite(v))ctx.fillStyle='#737b88';
    else{const f=range[1]===range[0]?.5:(v-range[0])/(range[1]-range[0]);ctx.fillStyle='hsl('+Math.round(240-240*f)+' 73% 53%)'}
    ctx.fillRect(x0+i*pw/q.bins,y0+(q.bins-j-1)*ph/q.bins,pw/q.bins+.15,ph/q.bins+.15)
  }
  ctx.strokeStyle='#8a99ad';ctx.strokeRect(x0,y0,pw,ph);ctx.font='11px sans-serif';ctx.fillStyle='#8a99ad';
  const fmt=v=>Number(v).toPrecision(5);ctx.fillText(q.uAxis.toUpperCase()+' [m] '+fmt(q.uMin)+' → '+fmt(q.uMax),l,height-8);
  ctx.fillText(q.vAxis.toUpperCase()+' [m]',4,16);ctx.fillText(fmt(q.vMax),4,y0+10);ctx.fillText(fmt(q.vMin),4,y0+ph);
  if(q.range)ctx.fillText('Blue '+fmt(q.range[0])+' → red '+fmt(q.range[1])+' ['+q.unit+']',l,16)
}
function pfPlot(report){
  const canvas=pfEl('pfPlot');if(!canvas||!report?.evolution?.rows?.length)return;
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const rows=report.evolution.rows,width=Math.max(280,canvas.clientWidth||650),height=230,dpr=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
  const x0=rows[0].timeS,x1=rows.at(-1).timeS,ylim=[0,1],left=47,right=20,top=26,bottom=35;
  ctx.strokeStyle='#8192a7';ctx.beginPath();ctx.moveTo(left,top);ctx.lineTo(left,height-bottom);ctx.lineTo(width-right,height-bottom);ctx.stroke();
  const x=t=>x0===x1?(left+width-right)/2:left+(t-x0)/(x1-x0)*(width-left-right),y=v=>top+(1-v)*(height-top-bottom);
  for(const [key,color] of [['solid','#7c8b9d'],['mushy','#f0bc64'],['liquid','#38b6b2']]){
    ctx.fillStyle=color;for(const r of rows){ctx.beginPath();ctx.arc(x(r.timeS),y(r.fractions[key]),3.3,0,Math.PI*2);ctx.fill()}
  }
  ctx.fillStyle='#a7b5c5';ctx.font='12px sans-serif';
  ctx.fillText('Solid · Mushy · Liquid — volume fractions (points only)',left+7,16);
  ctx.fillText(x0.toPrecision(4)+' s',left,height-11);
  ctx.fillText(x1.toPrecision(4)+' s',Math.max(left,width-85),height-11)
}
function pfRenderFramePage(report,page=0){
  const host=pfEl('pfFramePage'),evolution=report.evolution,axis=report.axis,pageSize=100;
  if(!host)return;
  const total=evolution.rows.length,pages=Math.max(1,Math.ceil(total/pageSize));
  page=Math.max(0,Math.min(pages-1,page|0));
  const pageRows=evolution.rows.slice(page*pageSize,(page+1)*pageSize);
  const controls='<div class="extActions"><button id="pfFramePrev" class="btn soft" type="button" '+(page===0?'disabled':'')+'>'+pfUi('Previous','Anterior')+'</button><span aria-live="polite">'+pfUi('Frames','Instantes')+' '+(total?page*pageSize+1:0)+'–'+Math.min(total,(page+1)*pageSize)+' / '+total+'</span><button id="pfFrameNext" class="btn soft" type="button" '+(page+1>=pages?'disabled':'')+'>'+pfUi('Next','Siguiente')+'</button></div>';
  const fmt=n=>n===null||!Number.isFinite(n)?'not available':n.toLocaleString(undefined,{maximumSignificantDigits:6});
  host.innerHTML=controls+'<div class="extTableWrap"><table class="extTable"><thead><tr>'+
    ['Time [s]','Solid [m³]','Mushy [m³]','Liquid [m³]','Volume-weighted αL','Front face area [m²]','Connected proxies','Reconstructed area [m²]','Centroid ['+axis+', m]','Apparent centroid speed [m/s]','Solid-category volume rate [m³/s]']
      .map(x=>'<th>'+pfEsc(x)+'</th>').join('')+'</tr></thead><tbody>'+
    pageRows.map(r=>'<tr>'+[
      r.timeS,r.volumesM3.solid,r.volumesM3.mushy,r.volumesM3.liquid,
      r.volumeWeightedLiquidFraction,r.front.areaProxyM2,r.front.connectivity.count,r.reconstruction?.areaM2??null,r.front.coordinateProxyM,r.frontCentroidVelocityProxyMPerS,r.phaseVolumeRateM3PerS?.solid??null
    ].map(x=>'<td>'+pfEsc(fmt(x))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+
    '<p class="smallnote">Front = face-crossing proxy, NOT true continuous isosurface or local propagation speed. '+pfEsc(report.caveats.join(' '))+'</p>'+
    '<details><summary>'+pfUi('Spatial front components by snapshot','Componentes espaciales del frente por instante')+'</summary>'+pageRows.map(r=>{const q=r.front.connectivity;return '<details><summary>t = '+pfEsc(r.timeS)+' s · '+pfEsc(q.count??q.status)+'</summary><p class="smallnote">'+pfEsc(q.method??q.reason??'')+' · '+pfEsc(r.frontConnectivityChange)+'</p>'+(q.components.length?'<div class="extTableWrap"><table class="extTable"><thead><tr>'+['ID (frame only)','Faces','Area proxy [m²]','Axis min [m]','Axis max [m]','Centroid [m]'].map(h=>'<th>'+pfEsc(h)+'</th>').join('')+'</tr></thead><tbody>'+q.components.slice(0,100).map(g=>'<tr>'+[g.frameComponent,g.faceCount,fmt(g.areaProxyM2),fmt(g.axisMinM),fmt(g.axisMaxM),g.centroidM.map(fmt).join(', ')].map(v=>'<td>'+pfEsc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'')+(q.components.length>100?'<p class="smallnote">First 100 shown; full component evidence in JSON/CSV.</p>':'')+'</details>'}).join('')+'</details>';
  pfEl('pfFramePrev').onclick=()=>pfRenderFramePage(report,page-1);
  pfEl('pfFrameNext').onclick=()=>pfRenderFramePage(report,page+1)
}

async function pfRun(){
  pfInvalidate('Computing measured cell volumes and threshold-crossing face proxies…');
  const token=pfToken,{c,region,g,low,high,iso,axis,role,from,to,phaseRoleConfirmed,reconstruct,cellHistory}=pfParams(),status=pfEl('pfStatus');
  if(!c||!g){status.textContent='Choose an original dimensionless phase field.';return}
  if(!['liquidFraction','solidFraction'].includes(role)){
    status.textContent='Declare source role alphaL or alphaS explicitly.';return
  }
  if(!phaseRoleConfirmed){
    status.textContent='Confirm the original phase-fraction field has the declared physical role.';return
  }
  const lo=pfNumber(low),hi=pfNumber(high),cut=pfNumber(iso);
  if(!(lo>=0&&lo<=hi&&hi<=1&&cut>0&&cut<1)){status.textContent='Phase thresholds [0,1] and front iso (0,1) invalid.';return}
  const timeWindow=pfSourceTimeWindow(g.times,from,to);
  if(!timeWindow.ok){status.textContent=timeWindow.reason;return}
  const times=timeWindow.times;
  const cancel=pfEl('pfCancel');if(cancel)cancel.disabled=false;
  const excluded=[],frames=[],sourceFrames=[];let history=null,historyFailure=null;
  const inventory=c.volumeFieldInventory,discovery=c.discoveryModel,meshInventory=c.meshInventory;
  let sourceIndex;try{sourceIndex=pfIndexOriginalFrames(g,region)}catch(e){status.textContent=e.message;if(cancel)cancel.disabled=true;return}
  for(let i=0;i<times.length;i++){
    if(token!==pfToken)return;
    const t=times[i];status.textContent='Measured snapshots '+(i+1)+'/'+times.length+' · t='+t+' s';
    try{
      const frame=await fvLoadFrameData(c,g,region,t,'value',{includeBoundary:false});
      if(token!==pfToken)return;
      const receipt=pfExactFrameReceipt(g,region,t,frame,sourceIndex);if(!receipt.ok)throw Error(receipt.reason);
      const mesh=frame.mesh,parsed=frame.parsed,dimensions=String(frame.set[0].dimensions);
      if(frame.storage!=='volume'||!pfDimensionless(dimensions)||parsed?.dimensions!=null&&!pfDimensionless(parsed.dimensions))
        throw new Error('Original source is not an explicitly dimensionless volume-cell phase-fraction field');
      let geometry=pfGeomCache.get(mesh);if(!geometry){geometry=pfMeshGeometry(mesh);if(geometry.ok)pfGeomCache.set(mesh,geometry)}
      const current=pfSnapshot(mesh,geometry,frame.fieldValues,{
        time:t,low:lo,high:hi,iso:cut,axis,region,dimensions,role,
        meshIdentity:pfRuntimeMeshIdentity(mesh)
      });
      if(!current.ok)throw new Error(current.reason);
      current.front.crossingScope=receipt.crossingScope;
      current.front.crossProcessorCoverageVerified=receipt.partitionMode==='reconstructed';
      if(reconstruct&&receipt.partitionMode==='decomposed')current.reconstruction={status:'unavailable',reason:'Processor interface topology not stitched; reconstruct the original mesh first',areaM2:null};
      else if(reconstruct){
        if(typeof fvCellIsoTraversal!=='function')current.reconstruction={status:'unavailable',reason:'Existing Field reconstruction unavailable',areaM2:null};
        else if(geometry.cellCenterContainment?.length!==geometry.cells||geometry.cellCenterContainment.some(v=>v!==1))current.reconstruction={status:'unavailable',reason:'Cell-center tetrahedralization not verified for all original cells',areaM2:null};
        else {
          const values=Float64Array.from(frame.fieldValues,x=>role==='solidFraction'?1-Number(x):Number(x));
          if(values.some(x=>x===cut))current.reconstruction={status:'unavailable',reason:'Exact threshold cell value; plateau ambiguity',areaM2:null};
          else try{current.reconstruction=await pfStreamReconstruction(mesh,values,cut,{
            cancelled:()=>token!==pfToken,progress:(done,total)=>{if(token===pfToken)status.textContent='Reconstructing t='+t+' s · '+done+'/'+total+' source cells'}
          })}catch(e){if(token!==pfToken)return;current.reconstruction={status:'unavailable',reason:'Field reconstruction failed: '+String(e?.message||e),areaM2:null}}
        }
      }else current.reconstruction={status:'not-requested',areaM2:null};
      if(cellHistory&&!historyFailure)try{
        const sourcePaths=receipt.sourcePaths;
        if(!sourcePaths.length)throw Error('Exact source field path evidence missing');
        if(!history){if(i!==0)throw Error('First selected source frame missing');history=pfCellHistory(times,mesh,geometry,{low:lo,high:hi,iso:cut,role})}
        history.push(t,mesh,frame.fieldValues)
      }catch(e){historyFailure=String(e?.message||e);history=null}
      frames.push(current);
      sourceFrames.push({timeS:t,sourcePaths:receipt.sourcePaths,
        meshSnapshotTime:receipt.meshTime,partitionMode:receipt.partitionMode,crossingScope:receipt.crossingScope,
        meshCells:mesh.cellCount,meshFaces:mesh.faceCount,dynamicMesh:!!mesh.dynamicMesh,
        dimensions,volumeMethod:geometry.sourceEvidence,geometryCaveat:geometry.caveat});
    }catch(e){excluded.push({timeS:t,reason:String(e?.message||e)});if(cellHistory){historyFailure='Missing original frame at '+t+' s';history=null}}
    if(i%3===0)await new Promise(r=>setTimeout(r,0))
  }
  if(token!==pfToken)return;
  if(!frames.length){if(cancel)cancel.disabled=true;status.textContent='No complete source frame can be validated. '+excluded.slice(0,3).map(x=>x.reason).join(' · ');return}
  if(!Array.isArray(cases)||!cases.includes(c)||c.volumeFieldInventory!==inventory||
     c.discoveryModel!==discovery||c.meshInventory!==meshInventory){
    pfInvalidate('Source case/mesh inventory changed during analysis. Re-run to preserve physical provenance.');return
  }
  const evolution=pfEvolution(frames,times);
  if(!evolution.ok){if(cancel)cancel.disabled=true;status.textContent=evolution.reason;return}
  if(cellHistory&&history&&!historyFailure)try{pfHistory=history.finish()}catch(e){historyFailure=String(e?.message||e)}
  pfLast={schema:'foamlens/solidification-front-proxy/2',caseId:c.id,caseName:c.name,
    region,field:g.name,dimensions:g.dimensions,axis,
    fieldRole:{originalRole:role,sourceSemanticEvidence:'user-confirmed',
      normalizedLiquidFraction:role==='solidFraction'?'alphaL=1-alphaS':'alphaL=original alphaL',
      verifiedThermophysicalModel:false},
    timeWindow:{fromIndex:timeWindow.fromIndex,toExclusive:timeWindow.toExclusive,
      sourceTimesAvailable:timeWindow.sourceTimesAvailable,selectedOriginalTimes:timeWindow.times,
      explicitlyExcludedTimes:timeWindow.explicitlyExcludedTimes,method:timeWindow.method},
    parameters:{low:lo,high:hi,iso:cut,reconstruct,cellHistory},cellHistory:pfHistory?.summary??{status:cellHistory?'unavailable':'not-requested',reason:historyFailure},
    sourceFrames,evolution,excluded,completion:excluded.length||sourceFrames.some(f=>f.partitionMode==='decomposed')||(reconstruct&&frames.some(f=>!['available','no-triangles'].includes(f.reconstruction?.status)))||(cellHistory&&!pfHistory)?'partial-evidence':'source-backed-evidence',
    interpretations:{automaticNucleation:false,automaticRecalescence:false,automaticMicrostructure:false},
    caveats:[
      'Each phase volume comes from verified geometric polyMesh signed cell volumes, not percentages of equally-sized cells.',
      'Processor-composite face crossing statistics omit unstitched inter-processor faces; reconstructed interface area is unavailable for those frames. Such front evidence is partial.',
      'Front area and coordinate are a FACE-CROSSING PROXY, not a genuine interpolated isosurface or independently measured solidification front.',
      'The reported apparent centroid velocity is not local front speed, especially during front splitting, topology changes or dynamic meshing.',
      'Optional reconstructed area uses the existing cell-to-point/marching tetrahedra Field engine with Float64 streaming triangular integration; geometry and interpolation are approximate, not measured physical interface. Crossing-face components share original mesh edges. IDs are snapshot-local; component counts cannot establish split/merge events or temporal identity. Phase category volume rates are finite differences, not metallurgical transformation kinetics.',
      'Only selected original output times were analyzed. Omitted/missing times are disclosed, never imputed.',
      'Solid-phase fraction alphaS is normalized to alphaL=1-alphaS only after source-role confirmation; the physical model is not independently certified.'
    ]};
  pfBinding={c,inventory,discovery,meshInventory,g,fieldName:g.name,region,
    role,fromIndex:timeWindow.fromIndex,toExclusive:timeWindow.toExclusive,
    low:lo,high:hi,iso:cut,axis,reconstruct,cellHistory};
  const fmt=n=>n===null||!Number.isFinite(n)?'not available':n.toLocaleString(undefined,{maximumSignificantDigits:6});
  pfEl('pfResult').innerHTML='<div id="pfFramePage"></div>'+
    (cellHistory?'<details open><summary>'+pfUi('Cell arrival and mushy residence','Llegada por celda y permanencia pastosa')+'</summary><p class="smallnote">'+pfEsc(pfLast.cellHistory.method??pfLast.cellHistory.reason??'Unavailable')+'</p>'+ (pfHistory?'<div class="extTableWrap"><table class="extTable"><thead><tr><th>Category</th><th>Cells</th><th>Volume [m³]</th></tr></thead><tbody>'+Object.entries(pfHistory.summary.categories).map(([k,v])=>'<tr><td>'+pfEsc(k)+'</td><td>'+pfEsc(v.cells)+'</td><td>'+pfEsc(fmt(v.volumeM3))+'</td></tr>').join('')+'</tbody></table></div><p>'+pfUi('Volume-weighted arrival estimate [s]: ','Llegada estimada ponderada por volumen [s]: ')+pfEsc(fmt(pfHistory.summary.volumeWeightedArrivalEstimateS))+' · '+pfUi('Volume-weighted mushy duration [s]: ','Duración pastosa ponderada por volumen [s]: ')+pfEsc(fmt(pfHistory.summary.volumeWeightedMushyDurationEstimateS))+'</p><div class="extTableWrap"><table class="extTable"><thead><tr><th>From [s]</th><th>To [s]</th><th>First arrivals</th><th>Volume [m³]</th></tr></thead><tbody>'+pfHistory.summary.intervals.slice(0,100).map(v=>'<tr>'+[v.fromTimeS,v.toTimeS,v.firstArrivalCells,fmt(v.firstArrivalVolumeM3)].map(z=>'<td>'+pfEsc(z)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+(pfHistory.summary.intervals.length>100?'<p class="smallnote">'+pfUi('First 100 intervals shown; full history in JSON.','Primeros 100 intervalos; historial completo en JSON.')+'</p>':''):'')+'</details>':'')+
    (excluded.length?'<p class="smallnote">Excluded exact source times: '+pfEsc(excluded.map(x=>x.timeS+': '+x.reason).join(' | '))+'</p>':'');
  pfRenderFramePage(pfLast);
  if(pfHistory){
    const host=pfEl('pfResult'),section=document.createElement('details');section.open=true;
    section.innerHTML='<summary>'+pfUi('Spatial cell-history preview','Vista espacial del historial por celda')+'</summary><p class="smallnote">'+pfUi('Cell-center slab; volume-weighted bins, not a cut mesh. Gray: selected cells without arrival evidence. Export full native cell IDs separately.','Banda de centros de celda; bins ponderados por volumen, no malla cortada. Gris: celdas seleccionadas sin evidencia de llegada. Exporta IDs nativos completos por separado.')+'</p><div class="extGrid2"><label>'+pfUi('Normal axis','Eje normal')+' <select id="pfHistoryAxis"><option>x</option><option>y</option><option>z</option></select></label><label>'+pfUi('Metric','Métrica')+' <select id="pfHistoryMetric"><option value="arrival">'+pfUi('Arrival estimate','Llegada estimada')+'</option><option value="mushy">'+pfUi('Mushy duration','Duración pastosa')+'</option><option value="upward">'+pfUi('Upward crossings','Cruces ascendentes')+'</option></select></label><label>'+pfUi('Slab from [m]','Banda desde [m]')+' <input id="pfHistoryFrom" inputmode="decimal"></label><label>'+pfUi('Slab to [m]','Banda hasta [m]')+' <input id="pfHistoryTo" inputmode="decimal"></label><label>'+pfUi('Display bins per axis','Bins visuales por eje')+' <select id="pfHistoryBins"><option>32</option><option selected>64</option><option>128</option></select></label></div><div class="extActions"><button id="pfHistorySliceRun" class="btn soft" type="button">'+pfUi('Update slab','Actualizar banda')+'</button><button id="pfHistorySliceExport" class="btn soft" type="button" disabled>'+pfUi('Export slab bins CSV','Exportar bins CSV')+'</button></div><p class="smallnote" id="pfHistorySliceStatus" aria-live="polite"></p><canvas id="pfHistoryCanvas" style="width:100%;height:280px" aria-label="Volume-weighted cell-center slab preview"></canvas>';
    host.appendChild(section);
    const clear=()=>{pfSlice=null;pfEl('pfHistorySliceExport').disabled=true;pfEl('pfHistorySliceStatus').textContent=pfUi('Update slab to compute.','Actualiza la banda para calcular.');const cv=pfEl('pfHistoryCanvas');cv.getContext('2d')?.clearRect(0,0,cv.width,cv.height)};
    const defaults=()=>{const d='xyz'.indexOf(pfEl('pfHistoryAxis').value);pfEl('pfHistoryFrom').value=pfHistory.mesh.boundsMin[d];pfEl('pfHistoryTo').value=pfHistory.mesh.boundsMax[d];clear()};
    pfEl('pfHistoryAxis').onchange=defaults;for(const id of ['pfHistoryMetric','pfHistoryFrom','pfHistoryTo','pfHistoryBins'])pfEl(id).addEventListener('input',clear);
    pfEl('pfHistorySliceRun').onclick=()=>{clear();try{pfSlice=pfHistorySlice(pfHistory,{axis:pfEl('pfHistoryAxis').value,from:pfNumber(pfEl('pfHistoryFrom').value),to:pfNumber(pfEl('pfHistoryTo').value),metric:pfEl('pfHistoryMetric').value,bins:pfNumber(pfEl('pfHistoryBins').value)});pfDrawHistorySlice();const q=pfSlice;pfEl('pfHistorySliceStatus').textContent=q.selectedCells+' '+pfUi('selected cells, ','celdas seleccionadas, ')+q.eligibleCells+' '+pfUi('with metric; volume coverage: ','con métrica; cobertura volumétrica: ')+(q.selectedVolumeM3>0?fmt(100*q.eligibleVolumeM3/q.selectedVolumeM3)+'%':'—');pfEl('pfHistorySliceExport').disabled=false}catch(e){pfEl('pfHistorySliceStatus').textContent=e.message}};
    pfEl('pfHistorySliceExport').onclick=()=>pfExport('slice');defaults();pfEl('pfHistorySliceRun').click();
  }
  status.textContent=frames.length+' selected original-time frames, '+excluded.length+
    ' unavailable in selection, '+timeWindow.explicitlyExcludedTimes+
    ' source times outside selection. Declared role: '+role+
    '. Centroid rate is NOT a measured local front velocity.';
  pfPlot(pfLast);if(cancel)cancel.disabled=true;
  pfEl('pfExport').disabled=false;pfEl('pfExportCsv').disabled=false;pfEl('pfExportComponents').disabled=false;pfEl('pfExportHistory').disabled=!pfHistory
}
function pfDownload(name,content,type){
  if(typeof downloadText==='function'){downloadText(name,content,type);return}
  const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=name;
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function pfExport(kind){
  if(!pfLast||!pfBinding)return;
  const c=pfParams().c,b=pfBinding,params=pfParams();
  if(c!==b.c||c.volumeFieldInventory!==b.inventory||c.discoveryModel!==b.discovery||
    c.meshInventory!==b.meshInventory||params.g!==b.g||params.region!==b.region||
    params.role!==b.role||params.reconstruct!==b.reconstruct||params.cellHistory!==b.cellHistory||!params.phaseRoleConfirmed||
    pfNumber(params.from)!==b.fromIndex||pfNumber(params.to)!==b.toExclusive||
    pfNumber(params.low)!==b.low||pfNumber(params.high)!==b.high||
    pfNumber(params.iso)!==b.iso||params.axis!==b.axis){
    pfInvalidate('Case, source alpha field or mesh inventory changed. Recalculate before exporting.');return
  }
  if(kind==='slice'){if(pfSlice)pfDownload('FoamLens_cell_history_slab_bins.csv',pfHistorySliceCsv(pfSlice),'text/csv')}
  else if(kind==='history'){
    if(!pfHistory)return;
    try{
      const parts=[...pfCellHistoryCsv(pfHistory)],url=URL.createObjectURL(new Blob(parts,{type:'text/csv;charset=utf-8'})),a=document.createElement('a');
      a.href=url;a.download='FoamLens_cell_arrival_mushy_history.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)
    }catch(e){pfEl('pfStatus').textContent='Cell-history export failed: '+String(e?.message||e)}
  }else if(kind==='json')pfDownload('FoamLens_solidification_front_proxy.json',
    JSON.stringify({...pfLast,exportedAt:new Date().toISOString()},null,2),'application/json');
  else if(kind==='components'){
    const h='time_s,frame_component,first_source_face,face_count,area_proxy_m2,centroid_x_m,centroid_y_m,centroid_z_m,axis_min_m,axis_max_m';
    const rows=pfLast.evolution.rows.flatMap(r=>r.front.connectivity.components.map(g=>[r.timeS,g.frameComponent,g.firstSourceFace,g.faceCount,g.areaProxyM2,...g.centroidM,g.axisMinM,g.axisMaxM].join(',')));
    pfDownload('FoamLens_front_components.csv',[h,...rows].join('\n')+'\n','text/csv')
  }else{
    const h='time_s,solid_m3,mushy_m3,liquid_m3,mean_alpha_volume_weighted,front_proxy_area_m2,front_centroid_axis_m,apparent_centroid_velocity_m_per_s,connected_face_components,reconstructed_area_m2,reconstruction_status,solid_category_rate_m3_per_s,mushy_category_rate_m3_per_s,liquid_category_rate_m3_per_s';
    const rows=pfLast.evolution.rows.map(r=>[r.timeS,r.volumesM3.solid,r.volumesM3.mushy,r.volumesM3.liquid,
      r.volumeWeightedLiquidFraction,r.front.areaProxyM2,r.front.coordinateProxyM??'',r.frontCentroidVelocityProxyMPerS??'',r.front.connectivity.count??'',r.reconstruction?.areaM2??'',r.reconstruction?.status??'not-requested',r.phaseVolumeRateM3PerS?.solid??'',r.phaseVolumeRateM3PerS?.mushy??'',r.phaseVolumeRateM3PerS?.liquid??''].join(','));
    pfDownload('FoamLens_solidification_front_proxy.csv',[h,...rows].join('\n')+'\n','text/csv')
  }
}
function pfInstall(){
  const host=document.getElementById('generalAnalysisModules')||document.getElementById('paTools');
  if(!host||pfEl('pfPanel'))return;
  const el=document.createElement('details');el.id='pfPanel';el.className='detailBlock';
  el.innerHTML='<summary><b data-fl-en="Granada · 3D Solidification Front Tracker" data-fl-es="Granada · Seguimiento 3D del frente de solidificación">Granada · 3D Solidification Front Tracker</b></summary>'+
  '<p class="smallnote">Real polyMesh cell volumes and interface crossing-face proxies, by region and actual source times. Not a local front-speed or metallurgical-nucleation diagnosis.</p>'+
  '<div class="extGrid2"><div class="field"><label>OpenFOAM source case</label><select id="pfCase"></select></div>'+
  '<div class="field"><label>Physical material region</label><select id="pfRegion"></select></div>'+
  '<div class="field"><label>Original dimensionless phase-fraction field</label><select id="pfAlpha"></select></div>'+
  '<div class="field"><label>Physical role of original field (required)</label><select id="pfRole"><option value="">Select original role</option><option value="liquidFraction">Original liquid fraction alphaL</option><option value="solidFraction">Original solid fraction alphaS (alphaL = 1 - alphaS)</option></select></div>'+
  '<div class="field"><label>Front centroid physical axis</label><select id="pfAxis"><option value="x">X</option><option value="y">Y</option><option value="z">Z</option></select></div>'+
  '<div class="field"><label>Solid / mushy α threshold</label><input id="pfLow" type="number" min="0" max="1" step="any" value=".05"></div>'+
  '<div class="field"><label>Mushy / liquid α threshold</label><input id="pfHigh" type="number" min="0" max="1" step="any" value=".95"></div>'+
  '<div class="field"><label>Original liquid-front alphaL iso</label><input id="pfIso" type="number" min="0" max="1" step="any" value=".5"></div>'+
  '<div class="field"><label>First original time index, inclusive</label><input id="pfFrom" type="number" min="0" step="1" value="0"></div>'+
  '<div class="field"><label>End original time index, exclusive</label><input id="pfTo" type="number" min="1" step="1" value="0"></div>'+
  '</div><p id="pfTimeCount" class="smallnote">Original time range; full selected source clock, no decimation.</p>'+
  '<label class="extCheck"><input id="pfConfirmAlpha" type="checkbox"> I verified the ORIGINAL phase field represents the physical role chosen above for this material; names alone are insufficient.</label>'+
  '<label class="extCheck"><input id="pfReconstruct" type="checkbox"> '+pfUi('Optional reconstructed iso-surface area (approximate, not physical interface validation)','Área reconstruida opcional de isosuperficie (aproximada, no validación física)')+'</label>'+
  '<label class="extCheck"><input id="pfCellHistory" type="checkbox"> '+pfUi('Cell arrival / mushy residence (same fixed mesh and all selected source frames; linear estimates, not measured kinetics)','Llegada por celda / permanencia pastosa (misma malla fija y todos los tiempos seleccionados; estimaciones lineales, no cinética medida)')+'</label>'+
  '<div class="extActions"><button id="pfRefresh" class="btn soft" type="button">Refresh original source fields</button>'+
  '<button id="pfRun" class="btn primary" type="button">Measure source phases and front proxy</button>'+
  '<button id="pfCancel" class="btn soft" type="button" disabled>Cancel source analysis</button>'+
  '<button id="pfExport" class="btn soft" type="button" disabled>Export JSON</button>'+
  '<button id="pfExportCsv" class="btn soft" type="button" disabled>Export CSV</button><button id="pfExportComponents" class="btn soft" type="button" disabled>'+pfUi('Components CSV','CSV componentes')+'</button><button id="pfExportHistory" class="btn soft" type="button" disabled>'+pfUi('Cell history CSV','CSV historial por celda')+'</button></div>'+
  '<p id="pfStatus" class="smallnote" aria-live="polite"></p>'+
  '<canvas id="pfPlot" style="width:100%;height:230px" aria-label="Measured source phase volume fractions at original OpenFOAM physical times"></canvas>'+
  '<div id="pfResult"></div>';
  host.appendChild(el);
  pfEl('pfRefresh').onclick=()=>pfRefresh('cases');pfEl('pfRun').onclick=()=>void pfRun();
  pfEl('pfCancel').onclick=()=>pfInvalidate('Source analysis cancelled. No partial evidence exported.');
  pfEl('pfExport').onclick=()=>pfExport('json');pfEl('pfExportCsv').onclick=()=>pfExport('csv');pfEl('pfExportComponents').onclick=()=>pfExport('components');pfEl('pfExportHistory').onclick=()=>pfExport('history');
  for(const [id,scope] of [['pfCase','cases'],['pfRegion','field'],['pfAlpha','field']])
    pfEl(id).addEventListener('change',()=>pfRefresh(scope));
  pfEl('pfRole').addEventListener('change',()=>{
    pfEl('pfConfirmAlpha').checked=false;
    pfInvalidate('Original phase role changed; reconfirm its physical meaning before analysis.');
  });
  for(const id of ['pfLow','pfHigh','pfIso','pfAxis','pfFrom','pfTo','pfConfirmAlpha','pfReconstruct','pfCellHistory'])
    for(const type of ['input','change'])
      pfEl(id).addEventListener(type,
        ()=>pfInvalidate('Source parameters changed. Re-run before exporting physical evidence.'));
  el.addEventListener('toggle',()=>{if(el.open){if(pfLast){pfPlot(pfLast);pfDrawHistorySlice()}else pfRefresh('cases')}});
  window.addEventListener('resize',()=>{if(el.open&&pfLast){pfPlot(pfLast);pfDrawHistorySlice()}});
  try{if(typeof flApplyBilingualText==='function')flApplyBilingualText(el)}catch{}
  pfRefresh('cases')
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',pfInstall,{once:true});else pfInstall();
window.FoamLensSolidificationFrontProxy={geometry:pfMeshGeometry,snapshot:pfSnapshot,evolution:pfEvolution};
