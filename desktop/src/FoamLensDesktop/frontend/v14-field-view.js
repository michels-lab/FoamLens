/* FoamLens Desktop — OpenFOAM mesh/field visualization and streamline playback. */

/* FOAMLENS_FIELD_VIEW_CORE_START */
function fvNormPath(v){return String(v||'').replace(/\\/g,'/').replace(/\/+/g,'/').replace(/^\/|\/$/g,'')}
function fvClamp(v,a,b){v=Number(v);return Number.isFinite(v)?Math.max(a,Math.min(b,v)):a}
function fvTimeEqual(a,b){a=Number(a);b=Number(b);return Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=Math.max(1e-10,Math.max(Math.abs(a),Math.abs(b),1)*1e-10)}
function fvNearestTime(values,target){
  const a=[...new Set((values||[]).map(Number).filter(Number.isFinite))].sort((x,y)=>x-y);target=Number(target);
  if(!a.length||!Number.isFinite(target))return NaN;let best=a[0],d=Math.abs(best-target);
  for(let i=1;i<a.length;i++){const nd=Math.abs(a[i]-target);if(nd<d){best=a[i];d=nd}}return best
}
function fvAdvanceIndex(index,delta,length){
  length=Math.max(0,Math.floor(Number(length)||0));if(!length)return-1;
  return Math.max(0,Math.min(length-1,Math.floor(Number(index)||0)+(Math.sign(Number(delta))||0)))
}
function fvMeshDescriptor(file,rootPath){
  const path=fvNormPath(file?.webkitRelativePath||file?.path||file?.name||''),root=fvNormPath(rootPath);
  if(!root||!path.startsWith(root+'/'))return null;
  const rel=path.slice(root.length+1).split('/').filter(Boolean);let partition='';
  if(/^processor\d+$/i.test(rel[0]||''))partition=rel.shift();
  const pi=rel.findIndex(x=>x==='polyMesh');if(pi<1||pi!==rel.length-2)return null;
  const name=rel.at(-1);if(!['points','faces','owner','neighbour','boundary'].includes(name))return null;
  let region='',time=null,source='';
  if(rel[0]==='constant'){region=rel.slice(1,pi).join('/');source='constant'}
  else if(/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?$/i.test(rel[0])){time=Number(rel[0]);if(!Number.isFinite(time))return null;region=rel.slice(1,pi).join('/');source='time'}
  else return null;
  return{partition,region,name,time,timeLabel:time==null?'constant':rel[0],source,sourcePath:path,size:Number(file?.size)||0,file}
}
function fvBuildMeshInventory(files,rootPath){
  const groups=new Map(),required=['points','faces','owner','neighbour'];
  for(const file of files||[]){
    const d=fvMeshDescriptor(file,rootPath);if(!d)continue;
    const groupKey=(d.partition||'')+'|'+d.region;
    if(!groups.has(groupKey))groups.set(groupKey,{partition:d.partition||'',region:d.region,constant:{files:{},sourcePaths:{}},events:new Map()});
    const g=groups.get(groupKey);
    if(d.source==='constant'){g.constant.files[d.name]=file;g.constant.sourcePaths[d.name]=d.sourcePath}
    else{
      if(!g.events.has(d.time))g.events.set(d.time,{time:d.time,timeLabel:d.timeLabel,files:{},sourcePaths:{}});
      const e=g.events.get(d.time);e.files[d.name]=file;e.sourcePaths[d.name]=d.sourcePath
    }
  }
  const out=[];
  for(const raw of groups.values()){
    const baseFiles={...raw.constant.files},baseSourcePaths={...raw.constant.sourcePaths},baseComplete=required.every(k=>!!baseFiles[k]);
    let stateFiles=baseComplete?{...baseFiles}:{},statePaths=baseComplete?{...baseSourcePaths}:{},hasBasis=baseComplete;const snapshots=[];
    for(const e of [...raw.events.values()].sort((a,b)=>a.time-b.time)){
      const changed=Object.keys(e.files);
      if(!hasBasis){
        const candidateFiles={...e.files},candidatePaths={...e.sourcePaths};
        if(!required.every(k=>!!candidateFiles[k]))continue;
        stateFiles=candidateFiles;statePaths=candidatePaths;hasBasis=true
      }else{stateFiles={...stateFiles,...e.files};statePaths={...statePaths,...e.sourcePaths}}
      snapshots.push({partition:raw.partition||'',region:raw.region,time:e.time,timeLabel:e.timeLabel,files:{...stateFiles},sourcePaths:{...statePaths},complete:true,dynamic:true,changed})
    }
    const reference=baseComplete?{partition:raw.partition||'',region:raw.region,time:null,timeLabel:'constant',files:{...baseFiles},sourcePaths:{...baseSourcePaths},complete:true,dynamic:false,changed:[]}:snapshots[0]||null;
    out.push({partition:raw.partition||'',region:raw.region,files:reference?{...reference.files}:{...baseFiles},sourcePaths:reference?{...reference.sourcePaths}:{...baseSourcePaths},complete:!!reference,baseComplete,baseFiles,baseSourcePaths,snapshots,dynamic:snapshots.length>0,dynamicTimes:snapshots.map(x=>x.time)})
  }
  return out.sort((a,b)=>a.region.localeCompare(b.region,undefined,{numeric:true,sensitivity:'base'})||Number(!!a.partition)-Number(!!b.partition)||String(a.partition||'').localeCompare(String(b.partition||''),undefined,{numeric:true,sensitivity:'base'}))
}
function fvMeshSnapshotForTime(group,target){
  if(!group?.complete)return null;
  const timelineAware=Object.prototype.hasOwnProperty.call(group,'baseComplete')||Array.isArray(group.snapshots);
  if(!timelineAware)return{...group,time:null,timeLabel:'constant',dynamic:false,changed:[]};
  target=Number(target);
  let chosen=group.baseComplete?{partition:group.partition||'',region:group.region,time:null,timeLabel:'constant',files:{...(group.baseFiles||{})},sourcePaths:{...(group.baseSourcePaths||{})},complete:true,dynamic:false,changed:[]}:null;
  const snapshots=[...(group.snapshots||[])].sort((a,b)=>a.time-b.time);
  if(!Number.isFinite(target))return chosen||snapshots[0]||null;
  for(const snap of snapshots){if(snap.time<target||fvTimeEqual(snap.time,target))chosen=snap;else break}
  return chosen
}
function fvFieldRecordsAtTime(group,time){
  return (group?.records||[]).filter(r=>fvTimeEqual(Number(r?.time),Number(time)))
}
function fvResolveFieldMeshLayout(caseObj,region,fieldGroup,time){
  const records=fvFieldRecordsAtTime(fieldGroup,time),meshes=(caseObj?.meshInventory||[]).filter(g=>g?.complete&&String(g.region||'')===String(region||''));
  const reconstructedRecords=records.filter(r=>!String(r?.partition||'')),reconstructedMeshes=meshes.filter(g=>!String(g?.partition||''));
  if(reconstructedRecords.length){
    if(reconstructedRecords.length!==1)return{valid:false,mode:'invalid',reason:'duplicate-reconstructed-field',records,parts:[]};
    if(reconstructedMeshes.length!==1)return{valid:false,mode:'invalid',reason:reconstructedMeshes.length?'duplicate-reconstructed-mesh':'reconstructed-mesh-missing',records,parts:[]};
    const snapshot=fvMeshSnapshotForTime(reconstructedMeshes[0],time);if(!snapshot)return{valid:false,mode:'invalid',reason:'reconstructed-mesh-time-missing',records,parts:[]};
    return{valid:true,mode:'reconstructed',reason:'',record:reconstructedRecords[0],meshGroup:reconstructedMeshes[0],snapshot,parts:[]}
  }
  const partitionRecords=records.filter(r=>String(r?.partition||'')),byPartition=new Map();
  for(const r of partitionRecords){const p=String(r.partition);if(byPartition.has(p))return{valid:false,mode:'invalid',reason:'duplicate-field-partition:'+p,records,parts:[]};byPartition.set(p,r)}
  if(!byPartition.size)return{valid:false,mode:'invalid',reason:'field-time-unavailable',records,parts:[]};
  const meshByPartition=new Map();
  for(const g of meshes.filter(g=>String(g?.partition||''))){const p=String(g.partition);if(meshByPartition.has(p))return{valid:false,mode:'invalid',reason:'duplicate-mesh-partition:'+p,records,parts:[]};meshByPartition.set(p,g)}
  const parts=[];
  for(const p of [...byPartition.keys()].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true,sensitivity:'base'}))){
    const meshGroup=meshByPartition.get(p);if(!meshGroup)return{valid:false,mode:'invalid',reason:'mesh-partition-missing:'+p,records,parts:[]};
    const snapshot=fvMeshSnapshotForTime(meshGroup,time);if(!snapshot)return{valid:false,mode:'invalid',reason:'mesh-partition-time-missing:'+p,records,parts:[]};
    parts.push({partition:p,record:byPartition.get(p),meshGroup,snapshot})
  }
  return{valid:true,mode:'decomposed',reason:'',records,parts}
}
function fvIsProcessorPatch(patch){
  return /^processor/i.test(String(patch?.type||''))||/^processor/i.test(String(patch?.name||''))
}
function fvBoundaryPatchCoverage(mesh){
  const start=Number(mesh?.internalFaceCount)||0,end=Number(mesh?.faceCount)||0,n=Math.max(0,end-start),seen=new Uint8Array(n),patches=mesh?.boundaryPatches||[];
  if(n>0&&!patches.length)return{valid:false,reason:'boundary-patches-missing'};
  for(const p of patches){const a=Number(p?.startFace),count=Number(p?.nFaces);if(!Number.isInteger(a)||!Number.isInteger(count)||count<0||a<start||a+count>end)return{valid:false,reason:'boundary-patch-range-invalid:'+String(p?.name||'')};
    for(let fi=a;fi<a+count;fi++){const i=fi-start;if(seen[i])return{valid:false,reason:'boundary-patch-overlap:'+String(p?.name||'')};seen[i]=1}
  }
  for(let i=0;i<n;i++)if(!seen[i])return{valid:false,reason:'boundary-patch-coverage-incomplete'};
  return{valid:true,reason:''}
}
function fvCombinePartitionMeshes(parts){
  parts=(parts||[]).filter(x=>x?.mesh?.supported&&String(x?.partition||''));if(!parts.length)return{supported:false,reason:'no-valid-partition-meshes',format:'decomposed'};
  // Two passes preserve OpenFOAM ordering (ALL internal faces first, then
  // physical and processor boundary patches) without allocating a temporary
  // object and a second point-index array for *every* original mesh face.
  // On large processor meshes those retained intermediate face records were
  // comparable in size to the final mesh topology itself.
  const points=[],centers=[],ranges=[],partitionMeshes=[],min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  let pointOffset=0,cellOffset=0,internalOffset=0;
  for(const part of parts){
    const m=part.mesh,coverage=fvBoundaryPatchCoverage(m);if(!coverage.valid)return{supported:false,reason:String(part.partition)+':'+coverage.reason,format:'decomposed'};
    const localPoints=m.points||[],localCenters=m.cellCenters||[];
    for(let i=0;i<localPoints.length;i++)points.push(localPoints[i]);
    for(let i=0;i<localCenters.length;i++)centers.push(localCenters[i]);
    for(let i=0;i<localPoints.length;i+=3)for(let a=0;a<3;a++){const v=Number(localPoints[i+a]);if(Number.isFinite(v)){min[a]=Math.min(min[a],v);max[a]=Math.max(max[a],v)}}
    const range={partition:String(part.partition),pointStart:pointOffset,pointCount:Number(m.pointCount)||0,cellStart:cellOffset,cellCount:Number(m.cellCount)||0,internalFaceStart:internalOffset,internalFaceCount:Number(m.internalFaceCount)||0};
    ranges.push(range);partitionMeshes.push({partition:String(part.partition),mesh:m,range});
    pointOffset+=Number(m.pointCount)||0;cellOffset+=Number(m.cellCount)||0;internalOffset+=Number(m.internalFaceCount)||0
  }
  const faceOffsets=[0],facePoints=[],owners=[],neighbours=[],globalBoundaryPatches=[],surfaceTriangles=[],surfaceOwners=[],surfaceTriangleFaces=[],surfaceEdges=[],edgeSet=new Set(),facePartition=[],faceLocal=[];
  // Materialize each face exactly once, from its original local polyMesh
  // indices. The short-lived local face is discarded after use; neither
  // internals nor boundaries are held in another full-size face list.
  const appendFace=(m,range,fi,isInternal,face=fvMeshFacePoints(m,fi))=>{
    const globalFace=owners.length;
    for(let i=0;i<face.length;i++)facePoints.push(face[i]+range.pointStart);
    faceOffsets.push(facePoints.length);
    owners.push(Number(m.owners?.[fi])+range.cellStart);
    if(isInternal)neighbours.push(Number(m.neighbours?.[fi])+range.cellStart);
    facePartition.push(range.partition);faceLocal.push(fi);
    return globalFace
  };
  for(const {mesh:m,range} of partitionMeshes)
    for(let fi=0;fi<(m.internalFaceCount||0);fi++)appendFace(m,range,fi,true);
  for(const {mesh:m,range} of partitionMeshes){
    const patches=[...(m.boundaryPatches||[])].sort((a,b)=>Number(a.startFace)-Number(b.startFace));
    for(const patch of patches){
      const startFace=owners.length,processor=fvIsProcessorPatch(patch);
      let count=0;
      for(let fi=Number(patch.startFace);fi<Number(patch.startFace)+Number(patch.nFaces);fi++){
        const face=fvMeshFacePoints(m,fi),globalFace=appendFace(m,range,fi,false,face);count++;
        if(!processor){
          const offset=range.pointStart,owner=Number(m.owners?.[fi])+range.cellStart;
          for(let j=1;j<face.length-1;j++){surfaceTriangles.push(face[0]+offset,face[j]+offset,face[j+1]+offset);surfaceOwners.push(owner);surfaceTriangleFaces.push(globalFace)}
          for(let j=0;j<face.length;j++){
            const a=face[j]+offset,b=face[(j+1)%face.length]+offset,lo=Math.min(a,b),hi=Math.max(a,b),key=lo+':'+hi;
            if(!edgeSet.has(key)){edgeSet.add(key);surfaceEdges.push(lo,hi)}
          }
        }
      }
      globalBoundaryPatches.push({name:range.partition+':'+String(patch?.name||''),sourceName:String(patch?.name||''),type:String(patch?.type||''),partition:range.partition,startFace,nFaces:count,processor})
    }
  }
  if(!min.every(Number.isFinite)||!max.every(Number.isFinite))return{supported:false,reason:'partition-bounds-invalid',format:'decomposed'};
  return{
    supported:true,reason:'',format:'decomposed',decomposed:true,partitions:ranges.map(r=>r.partition),partitionRanges:ranges,partitionMeshes,
    points,surfaceTriangles,surfaceOwners,surfaceTriangleFaces,surfaceEdges,cellCenters:centers,faceOffsets,facePoints,owners,neighbours,
    facePartition,faceLocal,boundaryPatches:globalBoundaryPatches,boundaryPatchStatus:'decomposed-explicit',
    pointCount:pointOffset,faceCount:owners.length,internalFaceCount:internalOffset,boundaryFaceCount:owners.length-internalOffset,cellCount:cellOffset,
    boundsMin:min,boundsMax:max,cellCenterMethod:'decomposed-partition-centroids',sourceBytes:parts.reduce((n,p)=>n+(Number(p.mesh?.sourceBytes)||0),0)
  }
}
function fvCompositeSnapshotFromLayout(layout,region,time){
  if(!layout?.valid||layout.mode!=='decomposed')return null;
  return{decomposed:true,complete:true,region:String(region||''),time:Number(time),timeLabel:String(time),dynamic:layout.parts.some(p=>!!p.snapshot?.dynamic),changed:layout.parts.flatMap(p=>(p.snapshot?.changed||[]).map(x=>p.partition+':'+x)),parts:layout.parts.map(p=>({partition:p.partition,snapshot:p.snapshot}))}
}
function fvCombinePartitionFieldValues(mesh,set,component,storage){
  if(!mesh?.decomposed)return{ok:false,reason:'mesh-not-decomposed',values:[]};
  const byPart=new Map((set||[]).filter(x=>String(x?.partition||'')).map(x=>[String(x.partition),x])),out=[];let representative=null;
  for(const range of mesh.partitionRanges||[]){const parsed=byPart.get(range.partition);if(!parsed)return{ok:false,reason:'field-partition-missing:'+range.partition,values:[]};
    const expected=storage==='point'?range.pointCount:storage==='surface'?range.internalFaceCount:range.cellCount,v=pmComponentValues(parsed,component,expected);if(!v.ok||v.values.length!==expected)return{ok:false,reason:'partition-association-count-mismatch:'+range.partition,values:[]};
    if(!representative)representative=parsed;
    // Large processor fields cannot safely be spread into function arguments.
    for(let i=0;i<v.values.length;i++)out.push(v.values[i])
  }
  if(byPart.size!==(mesh.partitionRanges||[]).length)return{ok:false,reason:'field-mesh-partition-set-mismatch',values:[]};
  return{ok:true,reason:'',values:out,parsed:representative}
}
function fvCombinePartitionVectors(mesh,set){
  if(!mesh?.decomposed)return null;const byPart=new Map((set||[]).filter(x=>String(x?.partition||'')).map(x=>[String(x.partition),x])),out=[];
  for(const range of mesh.partitionRanges||[]){const parsed=byPart.get(range.partition);if(!parsed)return null;const vectors=fvVectorArray(parsed,range.cellCount);if(!vectors||vectors.length!==range.cellCount)return null;out.push(...vectors)}
  return byPart.size===(mesh.partitionRanges||[]).length?out:null
}
function fvStripComments(text){return String(text||'').replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,'')}
function fvFoamFormat(text){const s=fvStripComments(text),m=s.match(/\bformat\s+([^;\s]+)\s*;/i);return m?m[1]:'ascii'}
function fvFindMatching(text,openIndex,open='(',close=')'){
  let depth=0,quote='';for(let i=openIndex;i<text.length;i++){const ch=text[i];
    if(quote){if(ch===quote&&text[i-1]!=='\\')quote='';continue}
    if(ch==='"'||ch==="'"){quote=ch;continue}
    if(ch===open)depth++;else if(ch===close&&--depth===0)return i
  }return-1
}
function fvExtractList(text){
  const clean=fvStripComments(text),format=fvFoamFormat(clean);if(String(format).toLowerCase()!=='ascii')return{ok:false,reason:'binary-format',format};
  let start=0,fi=clean.search(/\bFoamFile\b/i);
  if(fi>=0){const b=clean.indexOf('{',fi),e=b>=0?fvFindMatching(clean,b,'{','}'):-1;if(e>=0)start=e+1}
  const tail=clean.slice(start),m=/(?:^|\s)(\d+)\s*\(/m.exec(tail);if(!m)return{ok:false,reason:'list-header-not-found',format};
  const declared=Number(m[1]),open=start+m.index+m[0].lastIndexOf('('),close=fvFindMatching(clean,open,'(',')');
  if(close<0)return{ok:false,reason:'list-close-not-found',format};
  return{ok:true,format,declared,body:clean.slice(open+1,close)}
}
function fvParsePointsText(text){
  const l=fvExtractList(text);if(!l.ok)return l;const num='[-+]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][-+]?\\d+)?',re=new RegExp('\\(\\s*('+num+')\\s+('+num+')\\s+('+num+')\\s*\\)','g');
  const points=[];let m;while((m=re.exec(l.body)))points.push(Number(m[1]),Number(m[2]),Number(m[3]));
  return points.length===l.declared*3?{ok:true,format:l.format,points,count:l.declared}:{ok:false,reason:'point-count-mismatch',format:l.format}
}
function fvParseFacesText(text){
  const l=fvExtractList(text);if(!l.ok)return l;const faces=[],re=/(\d+)\s*\(([^()]*)\)/g;let m;
  while((m=re.exec(l.body))){const n=Number(m[1]),a=(m[2].match(/[-+]?\d+/g)||[]).map(Number);if(a.length!==n)return{ok:false,reason:'face-size-mismatch',format:l.format};faces.push(a)}
  return faces.length===l.declared?{ok:true,format:l.format,faces,count:l.declared}:{ok:false,reason:'face-count-mismatch',format:l.format}
}
function fvParseLabelsText(text){
  const l=fvExtractList(text);if(!l.ok)return l;const labels=(l.body.match(/[-+]?\d+/g)||[]).map(Number);
  return labels.length===l.declared?{ok:true,format:l.format,labels,count:l.declared}:{ok:false,reason:'label-count-mismatch',format:l.format}
}
function fvPolyhedralCellCenters(points,faces,owners,neighbours,cellCount){
  const cellFaces=Array.from({length:cellCount},()=>[]);
  for(let fi=0;fi<faces.length;fi++){
    const o=Number(owners[fi]);if(o>=0&&o<cellCount)cellFaces[o].push(fi);
    if(fi<neighbours.length){const n=Number(neighbours[fi]);if(n>=0&&n<cellCount)cellFaces[n].push(fi)}
  }
  const centers=new Array(cellCount*3).fill(0);let fallbackCount=0;
  for(let cell=0;cell<cellCount;cell++){
    const refs=cellFaces[cell];if(!refs.length){fallbackCount++;continue}
    let rx=0,ry=0,rz=0,validFaces=0;
    for(const fi of refs){
      const face=faces[fi];if(!face.length)continue;let fx=0,fy=0,fz=0;
      for(const pi of face){fx+=Number(points[3*pi]);fy+=Number(points[3*pi+1]);fz+=Number(points[3*pi+2])}
      rx+=fx/face.length;ry+=fy/face.length;rz+=fz/face.length;validFaces++
    }
    if(!validFaces){fallbackCount++;continue}rx/=validFaces;ry/=validFaces;rz/=validFaces;
    let volume6=0,absVolume6=0,wx=0,wy=0,wz=0;
    for(const fi of refs){
      const face=faces[fi];if(face.length<3)continue;let fx=0,fy=0,fz=0;
      for(const pi of face){fx+=Number(points[3*pi]);fy+=Number(points[3*pi+1]);fz+=Number(points[3*pi+2])}
      fx/=face.length;fy/=face.length;fz/=face.length;const ownerSide=Number(owners[fi])===cell;
      for(let j=0;j<face.length;j++){
        let ia=face[j],ib=face[(j+1)%face.length];if(!ownerSide)[ia,ib]=[ib,ia];
        const ax=fx-rx,ay=fy-ry,az=fz-rz,bx=Number(points[3*ia])-rx,by=Number(points[3*ia+1])-ry,bz=Number(points[3*ia+2])-rz,cx=Number(points[3*ib])-rx,cy=Number(points[3*ib+1])-ry,cz=Number(points[3*ib+2])-rz;
        const crossX=by*cz-bz*cy,crossY=bz*cx-bx*cz,crossZ=bx*cy-by*cx,v6=ax*crossX+ay*crossY+az*crossZ;if(!Number.isFinite(v6)||Math.abs(v6)<=Number.EPSILON)continue;
        const tcx=(rx+fx+Number(points[3*ia])+Number(points[3*ib]))*.25,tcy=(ry+fy+Number(points[3*ia+1])+Number(points[3*ib+1]))*.25,tcz=(rz+fz+Number(points[3*ia+2])+Number(points[3*ib+2]))*.25;
        volume6+=v6;absVolume6+=Math.abs(v6);wx+=v6*tcx;wy+=v6*tcy;wz+=v6*tcz
      }
    }
    if(Number.isFinite(volume6)&&Number.isFinite(absVolume6)&&absVolume6>0&&Math.abs(volume6)>absVolume6*1e-12){centers[3*cell]=wx/volume6;centers[3*cell+1]=wy/volume6;centers[3*cell+2]=wz/volume6}
    else{centers[3*cell]=rx;centers[3*cell+1]=ry;centers[3*cell+2]=rz;fallbackCount++}
  }
  return{centers,fallbackCount}
}
function fvBuildMeshFromTexts(pointsText,facesText,ownerText,neighbourText){
  const P=fvParsePointsText(pointsText),F=fvParseFacesText(facesText),O=fvParseLabelsText(ownerText),N=fvParseLabelsText(neighbourText);
  for(const x of [P,F,O,N])if(!x.ok)return{supported:false,reason:x.reason||'parse-failed',format:x.format||''};
  if(F.faces.length!==O.labels.length)return{supported:false,reason:'owner-face-count-mismatch',format:'ascii'};
  if(N.labels.length>F.faces.length)return{supported:false,reason:'neighbour-face-count-mismatch',format:'ascii'};
  const pointCount=P.count,faces=F.faces,owners=O.labels,neighbours=N.labels;
  let maxCell=-1;for(const v of owners)maxCell=Math.max(maxCell,v);for(const v of neighbours)maxCell=Math.max(maxCell,v);
  const cellCount=maxCell+1;if(cellCount<=0)return{supported:false,reason:'no-cells',format:'ascii'};
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<pointCount;i++)for(let a=0;a<3;a++){const v=P.points[3*i+a];min[a]=Math.min(min[a],v);max[a]=Math.max(max[a],v)}
  const centroid=fvPolyhedralCellCenters(P.points,faces,owners,neighbours,cellCount);
  const centers=centroid.centers;
  const triangles=[],surfaceOwners=[],edges=[],edgeSet=new Set(),internalFaceCount=neighbours.length;
  for(let fi=internalFaceCount;fi<faces.length;fi++){
    const face=faces[fi];
    for(let j=0;j<face.length;j++){const a=face[j],b=face[(j+1)%face.length],lo=Math.min(a,b),hi=Math.max(a,b),k=lo+':'+hi;if(!edgeSet.has(k)){edgeSet.add(k);edges.push(lo,hi)}}
    for(let j=1;j<face.length-1;j++){triangles.push(face[0],face[j],face[j+1]);surfaceOwners.push(owners[fi])}
  }
  const faceOffsets=[0],facePoints=[];for(const face of faces){facePoints.push(...face);faceOffsets.push(facePoints.length)}
  return{supported:true,reason:'',format:'ascii',points:P.points,surfaceTriangles:triangles,surfaceOwners,surfaceEdges:edges,cellCenters:centers,faceOffsets,facePoints,owners:[...owners],neighbours:[...neighbours],pointCount,faceCount:faces.length,internalFaceCount,boundaryFaceCount:faces.length-internalFaceCount,cellCount,boundsMin:min,boundsMax:max,cellCenterMethod:centroid.fallbackCount?'volume-weighted-polyhedral-with-mean-face-fallback:'+centroid.fallbackCount:'volume-weighted-polyhedral'}
}
function fvPaletteStops(name){
  if(name==='coolwarm')return[[0,[0.231,0.298,0.753]],[.5,[.865,.865,.865]],[1,[.706,.016,.15]]];
  if(name==='turbo')return[[0,[.19,.071,.232]],[.2,[.16,.49,.86]],[.4,[.11,.82,.55]],[.6,[.72,.91,.18]],[.8,[.98,.54,.09]],[1,[.48,.016,.011]]];
  return[[0,[.267,.005,.329]],[.25,[.23,.322,.545]],[.5,[.128,.567,.551]],[.75,[.369,.789,.383]],[1,[.993,.906,.144]]]
}
// The three immutable palette definitions are shared by the entire Field
// workspace. Building nested stop arrays once per triangle/point color used
// to add massive short-lived allocations when scrubbing large OpenFOAM cases.
const fvPaletteStopCache=new Map();
function fvPaletteStopsStable(name){
  const key=name==='coolwarm'||name==='turbo'?name:'viridis';
  let stops=fvPaletteStopCache.get(key);
  if(!stops){stops=fvPaletteStops(key);fvPaletteStopCache.set(key,stops)}
  return stops
}
function fvColorMap(value,min,max,palette='viridis'){
  value=Number(value);min=Number(min);max=Number(max);let t=(Number.isFinite(value)&&Number.isFinite(min)&&Number.isFinite(max)&&max>min)?(value-min)/(max-min):.5;t=fvClamp(t,0,1);
  const s=fvPaletteStopsStable(palette);let a=s[0],b=s.at(-1);for(let i=1;i<s.length;i++)if(t<=s[i][0]){a=s[i-1];b=s[i];break}
  const f=b[0]===a[0]?0:(t-a[0])/(b[0]-a[0]);return a[1].map((v,i)=>v+(b[1][i]-v)*f)
}
function fvLegendGradient(name){
  return 'linear-gradient(90deg,'+fvPaletteStops(name).map(([at,rgb])=>'rgb('+rgb.map(v=>Math.round(v*255)).join(',')+') '+Math.round(at*100)+'%').join(',')+')'
}
function fvFiniteRange(values){
  let min=Infinity,max=-Infinity,sum=0,n=0;for(const raw of values||[]){const v=Number(raw);if(!Number.isFinite(v))continue;min=Math.min(min,v);max=Math.max(max,v);sum+=v;n++}
  return n?{valid:true,min,max,mean:sum/n,count:n}:{valid:false,min:NaN,max:NaN,mean:NaN,count:0}
}
function fvVecLen(v){return Math.hypot(Number(v?.[0])||0,Number(v?.[1])||0,Number(v?.[2])||0)}
function fvInsideBounds(p,min,max,pad=0){for(let i=0;i<3;i++)if(p[i]<min[i]-pad||p[i]>max[i]+pad)return false;return true}
function fvBuildSpatialHash(centers,boundsMin,boundsMax,cellCount){
  const n=Math.max(1,Number(cellCount)||Math.floor((centers?.length||0)/3)),base=fvClamp(Math.round(Math.cbrt(n)/1.7),4,40),dims=[base,base,base],span=boundsMax.map((v,i)=>Math.max(0,Number(v)-Number(boundsMin[i])));
  const maxSpan=Math.max(...span,1e-30);for(let a=0;a<3;a++)if(span[a]<maxSpan*1e-9)dims[a]=1;
  const buckets=new Map(),key=(ix,iy,iz)=>ix+'|'+iy+'|'+iz,coord=(p,a)=>dims[a]===1?0:fvClamp(Math.floor((p[a]-boundsMin[a])/Math.max(span[a],1e-30)*dims[a]),0,dims[a]-1);
  for(let i=0;i<n;i++){const p=[Number(centers[3*i]),Number(centers[3*i+1]),Number(centers[3*i+2])];if(!p.every(Number.isFinite))continue;const k=key(coord(p,0),coord(p,1),coord(p,2));if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(i)}
  const bucketSize=Math.hypot(...span.map((s,a)=>dims[a]>0?s/dims[a]:s))||maxSpan/Math.max(base,1);
  return{buckets,dims,span,boundsMin:[...boundsMin],boundsMax:[...boundsMax],bucketSize,key,coord}
}
function fvSampleVector(hash,centers,vectors,p){
  if(!hash||!fvInsideBounds(p,hash.boundsMin,hash.boundsMax,hash.bucketSize*.8))return null;
  const c=[hash.coord(p,0),hash.coord(p,1),hash.coord(p,2)],cand=[];
  for(let radius=0;radius<=2&&!cand.length;radius++)for(let dz=-radius;dz<=radius;dz++)for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
    const ix=c[0]+dx,iy=c[1]+dy,iz=c[2]+dz;if(ix<0||iy<0||iz<0||ix>=hash.dims[0]||iy>=hash.dims[1]||iz>=hash.dims[2])continue;
    const arr=hash.buckets.get(hash.key(ix,iy,iz));if(arr)cand.push(...arr)
  }
  if(!cand.length)return null;
  const nearest=cand.map(i=>{const dx=centers[3*i]-p[0],dy=centers[3*i+1]-p[1],dz=centers[3*i+2]-p[2];return{i,d2:dx*dx+dy*dy+dz*dz}}).sort((a,b)=>a.d2-b.d2).slice(0,8);
  if(!nearest.length||Math.sqrt(nearest[0].d2)>hash.bucketSize*4.5)return null;
  let wsum=0,x=0,y=0,z=0;
  for(const q of nearest){const v=vectors[q.i];if(!Array.isArray(v)||v.length<3)continue;const vx=Number(v[0]),vy=Number(v[1]),vz=Number(v[2]);if(![vx,vy,vz].every(Number.isFinite))continue;const w=1/Math.max(q.d2,1e-18);wsum+=w;x+=w*vx;y+=w*vy;z+=w*vz}
  return wsum>0?[x/wsum,y/wsum,z/wsum]:null
}
function fvPointVectorsFromCells(mesh,vectors){
  const adj=fvPointCells(mesh),out=new Array(adj.length);for(let pi=0;pi<adj.length;pi++){let x=0,y=0,z=0,n=0;for(const c of adj[pi]){const v=vectors?.[c];if(!Array.isArray(v)||v.length<3)continue;const a=Number(v[0]),b=Number(v[1]),d=Number(v[2]);if(![a,b,d].every(Number.isFinite))continue;x+=a;y+=b;z+=d;n++}out[pi]=n?[x/n,y/n,z/n]:[NaN,NaN,NaN]}return out
}
function fvTetraWeights(p,a,b,c,d,tol=1e-8){
  const sub=(u,v)=>[u[0]-v[0],u[1]-v[1],u[2]-v[2]],cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],dot=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2],v0=sub(b,a),v1=sub(c,a),v2=sub(d,a),vp=sub(p,a),den=dot(v0,cross(v1,v2));if(!(Math.abs(den)>1e-24))return null;
  const w1=dot(vp,cross(v1,v2))/den,w2=dot(v0,cross(vp,v2))/den,w3=dot(v0,cross(v1,vp))/den,w0=1-w1-w2-w3,w=[w0,w1,w2,w3];return w.every(q=>q>=-tol&&q<=1+tol)?w:null
}
function fvFindContainingCell(mesh,hash,p,lastCell=-1){
  if(lastCell>=0&&fvCellContainsPoint(mesh,lastCell,p))return lastCell;for(const cell of fvNearbyCells(hash,p,2))if(fvCellContainsPoint(mesh,cell,p))return cell;return-1
}
function fvSampleMeshVectorInCell(mesh,cell,vectors,pointVectors,p){
  const center=[Number(mesh.cellCenters?.[3*cell]),Number(mesh.cellCenters?.[3*cell+1]),Number(mesh.cellCenters?.[3*cell+2])],cv=vectors?.[cell],pts=mesh?.points||[];if(!center.every(Number.isFinite)||!Array.isArray(cv)||cv.length<3)return null;
  for(const fi of fvCellFaces(mesh)?.[cell]||[]){
    const face=fvMeshFacePoints(mesh,fi);if(face.length<3)continue;const p0=face[0];
    for(let j=1;j<face.length-1;j++){
      const ids=[p0,face[j],face[j+1]],vertices=[center,...ids.map(pi=>[Number(pts[3*pi]),Number(pts[3*pi+1]),Number(pts[3*pi+2])])],weights=fvTetraWeights(p,...vertices);if(!weights)continue;
      const vv=[cv,...ids.map(pi=>pointVectors?.[pi])],out=[0,0,0];
      for(let q=0;q<4;q++){const v=vv[q];if(!Array.isArray(v)||v.length<3||!v.slice(0,3).every(Number.isFinite))return null;for(let axis=0;axis<3;axis++)out[axis]+=weights[q]*Number(v[axis])}
      return out
    }
  }
  return Array.isArray(cv)&&cv.slice(0,3).every(Number.isFinite)?cv.slice(0,3).map(Number):null
}
function fvCreateMeshVectorSampler(mesh,hash,vectors){
  const pointVectors=fvPointVectorsFromCells(mesh,vectors);let lastCell=-1;const sample=p=>{const cell=fvFindContainingCell(mesh,hash,p,lastCell);if(cell<0){lastCell=-1;return null}lastCell=cell;return fvSampleMeshVectorInCell(mesh,cell,vectors,pointVectors,p)};sample.pointVectors=pointVectors;return sample
}
function fvClampSeedCount(count,fallback=16){return Math.max(1,Math.min(400,Math.round(Number(count)||fallback)))}
function fvSeedPlane(boundsMin,boundsMax,axis='x',count=16,position=.5){
  count=fvClampSeedCount(count);position=fvClamp(position,0,1);const ai={x:0,y:1,z:2}[axis]??0,other=[0,1,2].filter(x=>x!==ai),n=Math.ceil(Math.sqrt(count)),out=[];
  const pos=boundsMin[ai]+(boundsMax[ai]-boundsMin[ai])*position;
  for(let j=0;j<n&&out.length<count;j++)for(let i=0;i<n&&out.length<count;i++){const p=[0,0,0];p[ai]=pos;for(let k=0;k<2;k++){const a=other[k],q=(k===0?i:j),s=n===1?.5:.08+.84*q/(n-1);p[a]=boundsMin[a]+(boundsMax[a]-boundsMin[a])*s}out.push(p)}
  return out
}
function fvSeedLine(boundsMin,boundsMax,axis='x',count=16,position=.5){
  count=fvClampSeedCount(count);position=fvClamp(position,0,1);const ai={x:0,y:1,z:2}[axis]??0,other=[0,1,2].filter(x=>x!==ai),out=[];
  const cross=.08+.84*position;
  for(let i=0;i<count;i++){const p=[0,0,0],f=count===1?.5:.08+.84*i/(count-1);p[ai]=boundsMin[ai]+(boundsMax[ai]-boundsMin[ai])*f;p[other[0]]=boundsMin[other[0]]+(boundsMax[other[0]]-boundsMin[other[0]])*cross;p[other[1]]=boundsMin[other[1]]+(boundsMax[other[1]]-boundsMin[other[1]])*.5;out.push(p)}
  return out
}
function fvSeedBox(boundsMin,boundsMax,count=16){
  count=fvClampSeedCount(count);const n=Math.ceil(Math.cbrt(count)),out=[];
  for(let k=0;k<n&&out.length<count;k++)for(let j=0;j<n&&out.length<count;j++)for(let i=0;i<n&&out.length<count;i++){
    const idx=[i,j,k],p=[0,0,0];for(let a=0;a<3;a++){const f=n===1?.5:.08+.84*idx[a]/(n-1);p[a]=boundsMin[a]+(boundsMax[a]-boundsMin[a])*f}out.push(p)
  }return out
}
function fvFaceCentroid(mesh,faceIndex){
  const ids=fvMeshFacePoints(mesh,faceIndex),pts=mesh?.points||[];if(!ids.length)return null;const p=[0,0,0];let n=0;
  for(const id of ids){const x=Number(pts[3*id]),y=Number(pts[3*id+1]),z=Number(pts[3*id+2]);if(![x,y,z].every(Number.isFinite))continue;p[0]+=x;p[1]+=y;p[2]+=z;n++}
  return n?[p[0]/n,p[1]/n,p[2]/n]:null
}
function fvSeedPatch(mesh,patchName,count=16){
  count=fvClampSeedCount(count);const patches=(mesh?.boundaryPatches||[]).filter(p=>!fvIsProcessorPatch(p)),name=String(patchName||''),matches=name?patches.filter(p=>String(p.name||'')===name||String(p.sourceName||'')===name):[],patch=name?(matches.length===1?matches[0]:null):patches[0];if(!patch)return[];
  const faces=[];for(let fi=Number(patch.startFace)||0;fi<(Number(patch.startFace)||0)+(Number(patch.nFaces)||0);fi++)faces.push(fi);if(!faces.length)return[];
  const diag=Math.hypot(...[0,1,2].map(a=>(mesh.boundsMax?.[a]||0)-(mesh.boundsMin?.[a]||0)))||1,eps=diag*1e-5,out=[];
  for(let i=0;i<count;i++){const fi=faces[Math.min(faces.length-1,Math.floor((i+.5)*faces.length/count))],p=fvFaceCentroid(mesh,fi);if(!p)continue;const owner=Number(mesh.owners?.[fi]),centers=mesh.cellCenters||[],c=owner>=0?[Number(centers[3*owner]),Number(centers[3*owner+1]),Number(centers[3*owner+2])]:null;
    if(c&&c.every(Number.isFinite)){const d=[c[0]-p[0],c[1]-p[1],c[2]-p[2]],m=Math.hypot(...d)||1;out.push([p[0]+eps*d[0]/m,p[1]+eps*d[1]/m,p[2]+eps*d[2]/m])}else out.push(p)
  }return out
}
function fvCellContainsPoint(mesh,cell,p,tolerance=null){
  const pts=mesh?.points||[],faces=fvCellFaces(mesh)?.[cell]||[],owners=mesh?.owners||[],neighbours=mesh?.neighbours||[],diag=Math.hypot(...[0,1,2].map(a=>(mesh?.boundsMax?.[a]||0)-(mesh?.boundsMin?.[a]||0)))||1,tol=Number.isFinite(Number(tolerance))?Math.abs(Number(tolerance)):diag*1e-8;
  if(!faces.length||!Array.isArray(p)||p.length<3)return false;let validFaces=0;
  for(const fi of faces){
    const ids=fvMeshFacePoints(mesh,fi);if(ids.length<3)continue;const p0=[Number(pts[3*ids[0]]),Number(pts[3*ids[0]+1]),Number(pts[3*ids[0]+2])];if(!p0.every(Number.isFinite))continue;
    let nx=0,ny=0,nz=0,cx=0,cy=0,cz=0,n=0;
    for(const id of ids){const x=Number(pts[3*id]),y=Number(pts[3*id+1]),z=Number(pts[3*id+2]);if(![x,y,z].every(Number.isFinite))continue;cx+=x;cy+=y;cz+=z;n++}
    if(n<3)continue;cx/=n;cy/=n;cz/=n;
    for(let j=1;j<ids.length-1;j++){const a=[Number(pts[3*ids[j]])-p0[0],Number(pts[3*ids[j]+1])-p0[1],Number(pts[3*ids[j]+2])-p0[2]],b=[Number(pts[3*ids[j+1]])-p0[0],Number(pts[3*ids[j+1]+1])-p0[1],Number(pts[3*ids[j+1]+2])-p0[2]];nx+=a[1]*b[2]-a[2]*b[1];ny+=a[2]*b[0]-a[0]*b[2];nz+=a[0]*b[1]-a[1]*b[0]}
    const mag=Math.hypot(nx,ny,nz);if(!(mag>1e-20))continue;const owner=Number(owners[fi]),neighbour=fi<neighbours.length?Number(neighbours[fi]):-1,orientation=owner===cell?1:neighbour===cell?-1:0;if(!orientation)continue;
    const signed=orientation*((Number(p[0])-cx)*nx+(Number(p[1])-cy)*ny+(Number(p[2])-cz)*nz);if(signed>tol*mag)return false;validFaces++
  }
  return validFaces>=4
}
function fvNearbyCells(hash,p,maxRadius=2){
  if(!hash)return[];const c=[hash.coord(p,0),hash.coord(p,1),hash.coord(p,2)],out=[],seen=new Set();
  for(let radius=0;radius<=maxRadius;radius++)for(let dz=-radius;dz<=radius;dz++)for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
    const ix=c[0]+dx,iy=c[1]+dy,iz=c[2]+dz;if(ix<0||iy<0||iz<0||ix>=hash.dims[0]||iy>=hash.dims[1]||iz>=hash.dims[2])continue;const arr=hash.buckets.get(hash.key(ix,iy,iz));for(const cell of arr||[])if(!seen.has(cell)){seen.add(cell);out.push(cell)}
  }return out
}
function fvPointInMesh(mesh,p,hash=null){
  if(!mesh||!Array.isArray(p)||p.length<3||!p.every(Number.isFinite)||!fvInsideBounds(p,mesh.boundsMin,mesh.boundsMax,0))return false;
  if(!(mesh.faceOffsets?.length>1)&&!(mesh.owners?.length))return true;hash=hash||mesh._seedSpatialHash||fvBuildSpatialHash(mesh.cellCenters,mesh.boundsMin,mesh.boundsMax,mesh.cellCount);mesh._seedSpatialHash=hash;
  for(const cell of fvNearbyCells(hash,p,2))if(fvCellContainsPoint(mesh,cell,p))return true;return false
}
function fvFilterSeedsInsideMesh(mesh,seeds,count){
  count=fvClampSeedCount(count);if(!(mesh?.faceOffsets?.length>1)||!(mesh?.owners?.length))return(seeds||[]).slice(0,count);const hash=mesh._seedSpatialHash||fvBuildSpatialHash(mesh.cellCenters,mesh.boundsMin,mesh.boundsMax,mesh.cellCount);mesh._seedSpatialHash=hash;
  const valid=(seeds||[]).filter(p=>fvPointInMesh(mesh,p,hash));if(valid.length<=count)return valid;const out=[],step=valid.length/count;for(let i=0;i<count;i++)out.push(valid[Math.min(valid.length-1,Math.floor((i+.5)*step))]);return out
}
function fvStreamlineSeeds(mesh,{mode='plane',axis='x',count=16,position=.5,patch=''}={}){
  if(!mesh)return[];count=fvClampSeedCount(count);if(mode==='patch')return fvSeedPatch(mesh,patch,count);
  const candidateCount=Math.min(400,Math.max(count,Math.ceil(count*4))),raw=mode==='line'?fvSeedLine(mesh.boundsMin,mesh.boundsMax,axis,candidateCount,position):mode==='box'?fvSeedBox(mesh.boundsMin,mesh.boundsMax,candidateCount):fvSeedPlane(mesh.boundsMin,mesh.boundsMax,axis,candidateCount,position);
  return fvFilterSeedsInsideMesh(mesh,raw,count)
}
function fvIntegrateStreamline(seed,hash,centers,vectors,boundsMin,boundsMax,direction=1,step=null,maxSteps=180,maxLength=Infinity,insideTest=null,sampleVector=null){
  const diag=Math.hypot(boundsMax[0]-boundsMin[0],boundsMax[1]-boundsMin[1],boundsMax[2]-boundsMin[2])||1,h=Number(step)>0?Number(step):diag/220,p=[...seed],out=[{p:[...p],speed:0,distance:0}],dir=Math.sign(direction)||1,limitSteps=Math.max(1,Math.min(10000,Math.round(Number(maxSteps)||180))),limitLength=Number(maxLength)>0?Number(maxLength):Infinity,sample=typeof sampleVector==='function'?sampleVector:q=>fvSampleVector(hash,centers,vectors,q);let length=0;
  for(let k=0;k<limitSteps&&length+h<=limitLength+1e-12;k++){
    const v1=sample(p);if(!v1)break;const s1=fvVecLen(v1);if(!(s1>1e-14))break;
    const u1=v1.map(x=>x/s1),mid=p.map((x,a)=>x+dir*.5*h*u1[a]),v2=sample(mid);if(!v2)break;const s2=fvVecLen(v2);if(!(s2>1e-14))break;
    const u2=v2.map(x=>x/s2),next=p.map((x,a)=>x+dir*h*u2[a]);if(!fvInsideBounds(next,boundsMin,boundsMax,h*.25)||(typeof insideTest==='function'&&!insideTest(next)))break;
    length+=Math.hypot(next[0]-p[0],next[1]-p[1],next[2]-p[2]);p[0]=next[0];p[1]=next[1];p[2]=next[2];out.push({p:[...p],speed:s2,distance:length})
  }return out
}
function fvCombineStreamline(seed,hash,centers,vectors,boundsMin,boundsMax,{direction='both',step=null,maxSteps=180,maxLength=Infinity,insideTest=null,sampleVector=null}={}){
  if(direction==='forward')return fvIntegrateStreamline(seed,hash,centers,vectors,boundsMin,boundsMax,1,step,maxSteps,maxLength,insideTest,sampleVector);
  if(direction==='backward')return fvIntegrateStreamline(seed,hash,centers,vectors,boundsMin,boundsMax,-1,step,maxSteps,maxLength,insideTest,sampleVector);
  const half=Number.isFinite(Number(maxLength))?Number(maxLength)/2:maxLength,back=fvIntegrateStreamline(seed,hash,centers,vectors,boundsMin,boundsMax,-1,step,maxSteps,half,insideTest,sampleVector).reverse(),fwd=fvIntegrateStreamline(seed,hash,centers,vectors,boundsMin,boundsMax,1,step,maxSteps,half,insideTest,sampleVector);
  return back.slice(0,-1).concat(fwd)
}
function fvMeshFacePoints(mesh,faceIndex){
  const o=mesh?.faceOffsets||[],p=mesh?.facePoints||[],a=Number(o[faceIndex]),b=Number(o[faceIndex+1]);return Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>=a?p.slice(a,b):[]
}
function fvCellFaces(mesh){
  if(mesh?._cellFaces)return mesh._cellFaces;const n=Number(mesh?.cellCount)||0,out=Array.from({length:n},()=>[]),owners=mesh?.owners||[],neighbours=mesh?.neighbours||[];
  for(let fi=0;fi<owners.length;fi++){const a=Number(owners[fi]);if(a>=0&&a<n)out[a].push(fi);if(fi<neighbours.length){const b=Number(neighbours[fi]);if(b>=0&&b<n)out[b].push(fi)}}
  if(mesh)mesh._cellFaces=out;return out
}
function fvPointCells(mesh){
  if(mesh?._pointCells)return mesh._pointCells;const n=Number(mesh?.pointCount)||Math.floor((mesh?.points?.length||0)/3),sets=Array.from({length:n},()=>new Set()),owners=mesh?.owners||[],neighbours=mesh?.neighbours||[];
  for(let fi=0;fi<owners.length;fi++){const cells=[Number(owners[fi]),fi<neighbours.length?Number(neighbours[fi]):-1],fp=fvMeshFacePoints(mesh,fi);for(const pi of fp)if(pi>=0&&pi<n)for(const c of cells)if(c>=0&&c<(mesh?.cellCount||0))sets[pi].add(c)}
  const out=sets.map(x=>[...x]);if(mesh)mesh._pointCells=out;return out
}
function fvPointValuesFromCells(mesh,cellValues){
  const pts=mesh?.points||[],centers=mesh?.cellCenters||[],adj=fvPointCells(mesh),out=new Array(adj.length).fill(NaN);
  for(let pi=0;pi<adj.length;pi++){let sum=0,wsum=0,exact=NaN;const px=Number(pts[3*pi]),py=Number(pts[3*pi+1]),pz=Number(pts[3*pi+2]);
    for(const c of adj[pi]){const v=Number(cellValues?.[c]);if(!Number.isFinite(v))continue;const dx=px-Number(centers[3*c]),dy=py-Number(centers[3*c+1]),dz=pz-Number(centers[3*c+2]),d2=dx*dx+dy*dy+dz*dz;if(d2<=1e-30){exact=v;break}const w=1/Math.sqrt(d2);sum+=w*v;wsum+=w}
    out[pi]=Number.isFinite(exact)?exact:(wsum>0?sum/wsum:NaN)
  }return out
}
function fvUniqueSlicePoint(list,p,value,tol){
  for(const q of list){const dx=q.p[0]-p[0],dy=q.p[1]-p[1],dz=q.p[2]-p[2];if(dx*dx+dy*dy+dz*dz<=tol*tol){if(Number.isFinite(value)&&!Number.isFinite(q.value))q.value=value;return}}
  list.push({p:[...p],value})
}
function fvSliceTetra(vertices,values,axis,coord,tol){
  const edges=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]],hits=[];
  for(const [ia,ib] of edges){const a=vertices[ia],b=vertices[ib],va=Number(values[ia]),vb=Number(values[ib]),da=a[axis]-coord,db=b[axis]-coord,za=Math.abs(da)<=tol,zb=Math.abs(db)<=tol;
    if(za)fvUniqueSlicePoint(hits,a,va,tol);if(zb)fvUniqueSlicePoint(hits,b,vb,tol);
    if(!za&&!zb&&da*db<0){const f=da/(da-db),p=[a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1]),a[2]+f*(b[2]-a[2])],v=Number.isFinite(va)&&Number.isFinite(vb)?va+f*(vb-va):NaN;fvUniqueSlicePoint(hits,p,v,tol)}
  }
  if(hits.length<3)return[];const other=[0,1,2].filter(a=>a!==axis),centroid=[0,0,0];for(const h of hits)for(let a=0;a<3;a++)centroid[a]+=h.p[a]/hits.length;
  hits.sort((a,b)=>Math.atan2(a.p[other[1]]-centroid[other[1]],a.p[other[0]]-centroid[other[0]])-Math.atan2(b.p[other[1]]-centroid[other[1]],b.p[other[0]]-centroid[other[0]]));
  const out=[];for(let i=1;i<hits.length-1;i++)out.push([hits[0],hits[i],hits[i+1]]);return out
}
function fvSolveAffine4(matrix,rhs){
  const a=matrix.map((row,i)=>[...row,Number(rhs[i])]);for(let col=0;col<4;col++){let pivot=col;for(let r=col+1;r<4;r++)if(Math.abs(a[r][col])>Math.abs(a[pivot][col]))pivot=r;
    if(!(Math.abs(a[pivot][col])>1e-14))return null;if(pivot!==col)[a[pivot],a[col]]=[a[col],a[pivot]];
    const d=a[col][col];for(let j=col;j<=4;j++)a[col][j]/=d;for(let r=0;r<4;r++){if(r===col)continue;const q=a[r][col];if(q===0)continue;for(let j=col;j<=4;j++)a[r][j]-=q*a[col][j]}
  }return a.map(row=>row[4])
}
function fvAffinePointValue(points,values,target){
  if(!Array.isArray(points)||points.length<4||points.length!==values.length)return NaN;const m=Array.from({length:4},()=>[0,0,0,0]),b=[0,0,0,0];
  for(let i=0;i<points.length;i++){const p=points[i],v=Number(values[i]);if(!Array.isArray(p)||p.length<3||!p.slice(0,3).every(Number.isFinite)||!Number.isFinite(v))continue;const q=[1,Number(p[0]),Number(p[1]),Number(p[2])];for(let r=0;r<4;r++){b[r]+=q[r]*v;for(let c=0;c<4;c++)m[r][c]+=q[r]*q[c]}}
  const x=fvSolveAffine4(m,b);return x&&target?.length>=3?x[0]+x[1]*target[0]+x[2]*target[1]+x[3]*target[2]:NaN
}
function fvCellPointIds(mesh,cellIndex){
  const set=new Set();for(const fi of fvCellFaces(mesh)[cellIndex]||[])for(const pi of fvMeshFacePoints(mesh,fi))set.add(Number(pi));return[...set].filter(Number.isInteger)
}
function fvPointFieldCellValues(mesh,pointValues){
  const pts=mesh?.points||[],centers=mesh?.cellCenters||[],n=Number(mesh?.cellCount)||0,out=new Array(n).fill(NaN);
  for(let c=0;c<n;c++){const ids=fvCellPointIds(mesh,c),target=[Number(centers[3*c]),Number(centers[3*c+1]),Number(centers[3*c+2])],pp=[],vv=[];if(!target.every(Number.isFinite))continue;
    for(const pi of ids){const v=Number(pointValues?.[pi]),p=[Number(pts[3*pi]),Number(pts[3*pi+1]),Number(pts[3*pi+2])];if(Number.isFinite(v)&&p.every(Number.isFinite)){pp.push(p);vv.push(v)}}
    let value=fvAffinePointValue(pp,vv,target);if(!Number.isFinite(value)){let sum=0,ws=0,exact=NaN;for(let i=0;i<pp.length;i++){const dx=pp[i][0]-target[0],dy=pp[i][1]-target[1],dz=pp[i][2]-target[2],d2=dx*dx+dy*dy+dz*dz;if(d2<=1e-30){exact=vv[i];break}const w=1/Math.sqrt(d2);sum+=w*vv[i];ws+=w}value=Number.isFinite(exact)?exact:(ws>0?sum/ws:NaN)}
    out[c]=value
  }return out
}
function fvBuildPointSliceGeometry(mesh,pointValues,axis='x',position=.5){
  const ai={x:0,y:1,z:2}[axis]??0,min=mesh?.boundsMin||[0,0,0],max=mesh?.boundsMax||[1,1,1],pos=fvClamp(Number(position),0,1),coord=Number(min[ai])+(Number(max[ai])-Number(min[ai]))*pos,diag=Math.hypot(max[0]-min[0],max[1]-min[1],max[2]-min[2])||1,tol=diag*1e-9;
  const centerValues=fvPointFieldCellValues(mesh,pointValues),cellFaces=fvCellFaces(mesh),pts=mesh?.points||[],centers=mesh?.cellCenters||[],positions=[],values=[];
  for(let c=0;c<cellFaces.length;c++){const cv=Number(centerValues[c]),center=[Number(centers[3*c]),Number(centers[3*c+1]),Number(centers[3*c+2])];if(!Number.isFinite(cv)||!center.every(Number.isFinite))continue;
    for(const fi of cellFaces[c]){const face=fvMeshFacePoints(mesh,fi);if(face.length<3)continue;const p0=face[0];for(let j=1;j<face.length-1;j++){const ids=[p0,face[j],face[j+1]],vertices=[center,...ids.map(pi=>[Number(pts[3*pi]),Number(pts[3*pi+1]),Number(pts[3*pi+2])])],vals=[cv,...ids.map(pi=>Number(pointValues?.[pi]))];
      for(const tri of fvSliceTetra(vertices,vals,ai,coord,tol))for(const h of tri){positions.push(...h.p);values.push(h.value)}
    }}
  }
  return{axis,axisIndex:ai,position:pos,coordinate:coord,positions:new Float32Array(positions),values:new Float64Array(values),triangleCount:positions.length/9,interpolation:'point-field vertices + affine cell-centre reconstruction + cell-centre tetrahedralization'}
}
function fvBuildSliceGeometry(mesh,cellValues,axis='x',position=.5){
  const ai={x:0,y:1,z:2}[axis]??0,min=mesh?.boundsMin||[0,0,0],max=mesh?.boundsMax||[1,1,1],pos=fvClamp(Number(position),0,1),coord=Number(min[ai])+(Number(max[ai])-Number(min[ai]))*pos,diag=Math.hypot(max[0]-min[0],max[1]-min[1],max[2]-min[2])||1,tol=diag*1e-9;
  const pointValues=fvPointValuesFromCells(mesh,cellValues),cellFaces=fvCellFaces(mesh),pts=mesh?.points||[],centers=mesh?.cellCenters||[],positions=[],values=[];
  for(let c=0;c<cellFaces.length;c++){const cv=Number(cellValues?.[c]);if(!Number.isFinite(cv))continue;const center=[Number(centers[3*c]),Number(centers[3*c+1]),Number(centers[3*c+2])];if(!center.every(Number.isFinite))continue;
    for(const fi of cellFaces[c]){const face=fvMeshFacePoints(mesh,fi);if(face.length<3)continue;const p0=face[0];for(let j=1;j<face.length-1;j++){const ids=[p0,face[j],face[j+1]],vertices=[center,...ids.map(pi=>[Number(pts[3*pi]),Number(pts[3*pi+1]),Number(pts[3*pi+2])])],vals=[cv,...ids.map(pi=>Number(pointValues[pi]))];
      for(const tri of fvSliceTetra(vertices,vals,ai,coord,tol))for(const h of tri){positions.push(...h.p);values.push(h.value)}
    }}
  }
  return{axis,axisIndex:ai,position:pos,coordinate:coord,positions:new Float32Array(positions),values:new Float64Array(values),triangleCount:positions.length/9,interpolation:'cell-to-point inverse-distance + cell-centre tetrahedralization'}
}
function fvReadyRegions(caseObj){
  const meshes=(caseObj?.meshInventory||[]).filter(g=>g?.complete),fields=(caseObj?.discoveryModel?.fields||[]).filter(f=>['volume','surface','point'].includes(String(f?.storage||''))&&['scalar','vector'].includes(String(f?.kind||''))&&Array.isArray(f?.times)&&f.times.length);
  const regions=[...new Set(meshes.map(g=>String(g.region||'')))];
  return regions.filter(region=>meshes.filter(m=>String(m.region||'')===region).some(mesh=>fields.some(f=>String(f?.region||'')===region&&f.times.some(t=>(typeof t==='number'||typeof t==='string')&&String(t).trim()!==''&&Number.isFinite(Number(t))&&!!fvMeshSnapshotForTime(mesh,t)))))
}
function fvCaseViewAvailable(caseObj){
  return fvReadyRegions(caseObj).length>0
}
function fvAvailability(caseObj=null){
  const all=Array.isArray(cases)?cases:[],c=caseObj||all.find(fvCaseViewAvailable)||all[0]||null;
  if(!c)return{ready:false,caseObj:null,reason:flUi('Load an OpenFOAM case to use 3D Field View.','Carga un caso OpenFOAM para usar la Vista 3D de campos.'),meshRegions:[],fieldRegions:[],sharedRegions:[]};
  const meshes=(c.meshInventory||[]).filter(g=>g?.complete),fields=(c.discoveryModel?.fields||[]).filter(f=>['volume','surface','point'].includes(String(f?.storage||''))&&['scalar','vector'].includes(String(f?.kind||''))&&Array.isArray(f?.times)&&f.times.length);
  const meshRegions=[...new Set(meshes.map(g=>String(g.region||'')))],fieldRegions=[...new Set(fields.map(g=>String(g.region||'')))],shared=fvReadyRegions(c);
  if(shared.length)return{ready:true,caseObj:c,reason:flUi('3D mesh and compatible transient fields are ready.','La malla 3D y los campos transitorios compatibles están listos.'),meshRegions,fieldRegions,sharedRegions:shared};
  if(!meshes.length&&fields.length)return{ready:false,caseObj:c,reason:flUi('No complete constant/polyMesh was detected (points, faces, owner, neighbour).','No se detectó un constant/polyMesh completo (points, faces, owner, neighbour).'),meshRegions,fieldRegions,sharedRegions:[]};
  if(meshes.length&&!fields.length)return{ready:false,caseObj:c,reason:flUi('A mesh was detected, but no compatible transient cell/face/point scalar/vector fields are available for it.','Se detectó una malla, pero no hay campos transitorios escalares/vectoriales compatibles de celda/cara/punto disponibles para ella.'),meshRegions,fieldRegions,sharedRegions:[]};
  if(meshes.length&&fields.length)return{ready:false,caseObj:c,reason:flUi('Mesh and compatible fields were detected, but not in the same region/time.','Se detectaron malla y campos compatibles, pero no en la misma región/tiempo.'),meshRegions,fieldRegions,sharedRegions:[]};
  return{ready:false,caseObj:c,reason:flUi('No complete polyMesh or compatible transient cell/face/point fields were detected.','No se detectó un polyMesh completo ni campos transitorios compatibles de celda/cara/punto.'),meshRegions,fieldRegions,sharedRegions:[]};
}
/* FOAMLENS_FIELD_VIEW_CORE_END */

const fvState={
  meshCache:new Map(),mesh:null,caseId:null,region:'',fieldName:'',fieldStorage:'volume',time:NaN,component:'value',
  fieldValues:null,fieldParsed:null,surfaceBoundary:null,surfaceBoundaryGeometry:null,vectorName:'',vectorValues:null,vectorTime:NaN,
  rangeMode:'current',manualRange:null,globalRange:null,globalRangeKey:'',globalRangeSeq:0,videoRangeOverride:null,
  fieldInflight:new Map(),prefetchSeq:0,
  frameSeq:0,vectorLoadSeq:0,vectorPending:false,vectorIssue:'',playing:false,timer:null,renderer:null,meshSnapshot:null,meshCacheKey:'',camera:{yaw:.72,pitch:.42,distance:2.8,target:[0,0,0],projection:'orthographic'},
  drag:null,interactionMode:'orbit',streamlines:[],spatialHash:null,sliceGeometry:null,lastStatus:''
};


// Physical OpenFOAM regions are separate scene layers. This is NOT a processor
// partition merge: each region retains its own mesh/field/time association.
const fvRegionScene={caseId:null,choices:new Map(),savedByCase:new Map(),layers:new Map(),sequence:0,fitPending:false,rangeScan:null,videoRanges:null};
function fvRegionRangeKey(region,choice,data){
  return JSON.stringify([region,data?.group?.name||'',choice?.component||'value',data?.storage||'',data?.parsed?.dimensions||null])
}
function fvRegionMeasuredRange(range){
  // Missing bounds are NOT physical zero, even when a parser accidentally
  // marks the range valid. Never invent a metal/mold temperature color scale.
  const min=fvRegionPhysicalTime(range?.min),max=fvRegionPhysicalTime(range?.max);
  return range?.valid===true&&Number.isFinite(min)&&Number.isFinite(max)&&min<=max
}
function fvRegionBeginVideoRangeScan(){fvRegionScene.rangeScan={};fvRegionScene.videoRanges=null}
function fvRegionObserveRange(region,choice,data){
  const ranges=fvRegionScene.rangeScan,r=data?.range;
  if(!ranges||!fvRegionMeasuredRange(r))return;
  const key=fvRegionRangeKey(region,choice,data),old=ranges[key];
  ranges[key]=old?{valid:true,min:Math.min(old.min,Number(r.min)),max:Math.max(old.max,Number(r.max))}:{valid:true,min:Number(r.min),max:Number(r.max)}
}
function fvRegionEndVideoRangeScan(){
  const ranges=fvRegionScene.rangeScan||{};fvRegionScene.rangeScan=null;return ranges
}
function fvRegionSetVideoRanges(ranges){
  fvRegionScene.videoRanges=ranges&&typeof ranges==='object'?{...ranges}:null
}

function fvRegionNames(c){
  const names=[...new Set((c?.meshInventory||[]).filter(g=>g?.complete).map(g=>String(g.region||'')))];
  // OpenFOAM splitMeshRegions often leaves the unsplit root polyMesh as an
  // importable mesh. It is not an additional physical solid/fluid region when
  // fields exist only beneath explicitly named region directories.
  const named=names.some(name=>name!=='');
  const rootHasPhysicalFields=(c?.discoveryModel?.fields||[]).some(f=>
    !String(f?.region||'')&&['volume','surface','point'].includes(String(f?.storage||''))&&
    Array.isArray(f?.times)&&f.times.some(t=>Number.isFinite(fvRegionPhysicalTime(t))));
  const physical=named&&!rootHasPhysicalFields?names.filter(name=>name!==''):names;
  return physical.sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}))
}
function fvRegionPhysicalTime(raw){
  // OpenFOAM physical times must be actual finite numeric metadata.
  // Number(null), Number('') and Number(false) are all 0 in JS, but none
  // represents a measured field at t=0.
  if((typeof raw!=='number'&&typeof raw!=='string')||String(raw).trim()==='')return NaN;
  const time=Number(raw);return Number.isFinite(time)?time:NaN
}
function fvRegionExactTime(times,target){
  const requested=fvRegionPhysicalTime(target);if(!Number.isFinite(requested))return undefined;
  for(const raw of times||[]){
    const time=fvRegionPhysicalTime(raw);
    if(Number.isFinite(time)&&fvTimeEqual(time,requested))return time
  }
  return undefined
}
function fvRegionPhysicalCoordinate(raw){
  // A missing mesh coordinate is not 0: Number(null), Number('') and
  // Number(false) would otherwise invent physical geometry during camera fit.
  if((typeof raw!=='number'&&typeof raw!=='string')||String(raw).trim()==='')return NaN;
  const coordinate=Number(raw);return Number.isFinite(coordinate)?coordinate:NaN
}
function fvRegionUnionBounds(meshes){
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];let n=0;
  for(const mesh of meshes||[]){
    if(!mesh?.boundsMin||!mesh?.boundsMax||mesh.boundsMin.length<3||mesh.boundsMax.length<3)continue;
    const lo=[0,1,2].map(i=>fvRegionPhysicalCoordinate(mesh.boundsMin[i]));
    const hi=[0,1,2].map(i=>fvRegionPhysicalCoordinate(mesh.boundsMax[i]));
    if(![0,1,2].every(i=>Number.isFinite(lo[i])&&Number.isFinite(hi[i])&&lo[i]<=hi[i]))continue;
    for(let i=0;i<3;i++){min[i]=Math.min(min[i],lo[i]);max[i]=Math.max(max[i],hi[i])}n++
  }
  return n?{min,max,center:min.map((v,i)=>v/2+max[i]/2),diagonal:Math.hypot(...max.map((v,i)=>v-min[i]))||1}:null
}
function fvRegionReleaseLayer(layer){
  const gl=layer?.gl;if(!gl)return;
  for(const k of ['surfacePos','surfaceColor','edgePos','edgeColor','faceFieldPos','faceFieldColor']){
    if(layer[k]){gl.deleteBuffer(layer[k]);layer[k]=null}
  }
  // Bytes describe uploaded typed-array payload, never total driver VRAM.
  layer.gpuPayloadBytes=0;
  layer.surfaceCpuPos=null;layer.surfaceCpuColor=null;
  layer.faceCpuPos=null;layer.faceCpuColor=null
}
function fvRegionGpuPayloadStats(){
  let regionCount=0,payloadBytes=0;
  for(const layer of fvRegionScene.layers.values()){
    if(!layer?.gl)continue;
    regionCount++;
    payloadBytes+=Number(layer.gpuPayloadBytes)||0
  }
  return {regionCount,payloadBytes,scope:'secondary-region WebGL buffer payload only; excludes primary renderer and driver allocations'}
}
function fvRegionClearLayers(){
  ++fvRegionScene.sequence;
  for(const layer of fvRegionScene.layers.values())fvRegionReleaseLayer(layer);
  fvRegionScene.layers.clear()
}
function fvRegionEnsureCase(c){
  const id=c?.id==null?null:String(c.id);
  if(fvRegionScene.caseId===id)return;
  // Remember explicit region overlays PER imported case, not per field view
  // or viewport count. Do not let case B inherit case A's mold/metal choices.
  fvRegionScene.savedByCase??=new Map();
  if(fvRegionScene.caseId!==null)fvRegionScene.savedByCase.set(fvRegionScene.caseId,
    new Map([...fvRegionScene.choices].map(([region,choice])=>[region,{...choice}])));
  fvRegionClearLayers();
  fvRegionScene.caseId=id;
  fvRegionScene.choices=new Map([...fvRegionScene.savedByCase.get(id)||[]].map(([region,choice])=>[region,{...choice}]));
  fvRegionScene.fitPending=true
}
function fvRegionChoice(c,region){
  fvRegionEnsureCase(c);
  if(!fvRegionScene.choices.has(region)){
    const fields=fvFieldGroups(c,region,null,'any').filter(g=>['scalar','vector'].includes(g.kind));
    const primaryName=document.getElementById('fvField')?.value||'';
    // The active region selects the physical FIELD, not the full 3D body.
    // Display the actual metal AND mold on first load, using a transparent
    // secondary mesh; only an explicit user choice may hide a region.
    const primaryRegion=document.getElementById('fvRegion')?.value||'';
    const initial=fields.find(g=>g.name===primaryName)||fields[0];
    fvRegionScene.choices.set(region,{visible:true,visibilityExplicit:false,
      field:initial?.name||'',storage:String(initial?.storage||''),component:'value',
      opacity:region===primaryRegion?1:.48,palette:document.getElementById('fvPalette')?.value||'viridis'})
  }
  const choice=fvRegionScene.choices.get(region);
  if(!choice.storage&&choice.field){
    // Older saved choices have only a field name. Recover association
    // automatically only when that original OpenFOAM name is unambiguous.
    const same=fvFieldGroups(c,region,null,'any').filter(g=>g.name===choice.field&&['scalar','vector'].includes(g.kind));
    if(same.length===1)choice.storage=String(same[0].storage||'')
  }
  // Switching the active field/region must not silently hide the physical
  // mold or metal. An explicit per-case visibility choice remains authoritative.
  if(!choice.visibilityExplicit)choice.visible=true;
  return choice
}
function fvRegionPrimaryVisible(){
  const c=fvCase(),region=document.getElementById('fvRegion')?.value||'';
  return c?fvRegionChoice(c,region).visible!==false:true
}
// Palette ownership belongs to each physical field layer, not to the primary
// Field View's colormap. Only known names ever become CSS or GPU inputs.
function fvRegionPalette(choice){
  return ['viridis','turbo','coolwarm'].includes(choice?.palette)?choice.palette:'viridis'
}
function fvRegionLegendMarkup(layer,choice){
  if(choice?.visible===false)return '<span class="smallnote">'+flUi('Region hidden','Región oculta')+'</span>';
  const range=layer?.paintRange,sourceTime=layer?.sourceTime;
  // Gray mesh-only fallback is never a measured scalar or a numerical scale.
  if(!layer||layer.geometryOnly||!layer.colored||typeof sourceTime!=='number'||!Number.isFinite(sourceTime)||
    !range?.valid||!Number.isFinite(range.min)||!Number.isFinite(range.max))
    return '<span class="smallnote">'+flUi('Geometry only · no measured field scale','Solo geometría · sin escala de campo medido')+'</span>';
  const palette=fvRegionPalette(choice),unit=layer.parsed?.dimensions&&typeof pmUnitFromDimensions==='function'
    ?pmUnitFromDimensions(layer.parsed.dimensions):'';
  const prefix=fvEsc((layer.field||'')+' · t='+fvFmt(sourceTime)+' s · '+fvAssociationLabel(layer.storage));
  const lo=fvEsc(fvLegendNumber(range.min,range)),hi=fvEsc(fvLegendNumber(range.max,range)),suffix=unit?' '+fvEsc(unit):'';
  if(range.min===range.max){
    const rgb=fvColorMap(range.min,range.min,range.max,palette).map(v=>Math.round(255*v));
    return '<div class="fvRegionLegendLabel">'+prefix+'</div>'+
      '<div class="fvUniformRange"><span class="fvUniformSwatch" style="background:rgb('+rgb.join(',')+')"></span>'+
      flUi('Uniform field','Campo uniforme')+': <b>'+lo+suffix+'</b></div>'
  }
  return '<div class="fvRegionLegendLabel">'+prefix+'</div>'+
    '<div class="fvRegionLegendBar" style="background:'+fvLegendGradient(palette)+'" aria-hidden="true"></div>'+
    '<div class="fvRegionLegendBounds"><span>'+lo+suffix+'</span><span>'+hi+suffix+'</span></div>'
}
function fvRegionUpdateLegend(region){
  const root=document.getElementById('fvMultiRegionRows');if(!root)return;
  const row=[...root.querySelectorAll('[data-fv-region-row]')].find(el=>el.dataset.fvRegionRow===region);
  const target=row?.querySelector('.fvRegionLegend');if(!target)return;
  target.innerHTML=fvRegionLegendMarkup(fvRegionScene.layers.get(region),fvRegionScene.choices.get(region))
}
function fvRegionRecolorLayer(layer,choice){
  if(!layer?.gl||layer.geometryOnly||!layer.colored||!layer.fieldValues?.length||
    !fvRegionMeasuredRange(layer.paintRange))return false;
  const gl=layer.gl,palette=fvRegionPalette(choice),mesh=layer.mesh,values=layer.fieldValues,
    min=layer.paintRange.min,max=layer.paintRange.max;
  if(!Number.isFinite(min)||!Number.isFinite(max))return false;
  let colors=null;
  if(layer.storage==='volume'&&values.length===mesh.cellCount)
    colors=fvSurfaceColors(mesh,values,min,max,palette);
  else if(layer.storage==='point'&&values.length===mesh.pointCount)
    colors=fvPointSurfaceColors(mesh,values,min,max,palette);
  if(colors&&layer.surfaceColor){
    gl.bindBuffer(gl.ARRAY_BUFFER,layer.surfaceColor);
    gl.bufferData(gl.ARRAY_BUFFER,colors,gl.DYNAMIC_DRAW);
    if(layer.surfaceCpuPos)layer.surfaceCpuColor=colors
  }
  if(layer.storage==='surface'&&values.length===mesh.internalFaceCount&&
    layer.faceFieldColor&&layer.faceTriangleFaces?.length){
    colors=fvInternalFaceColors(layer.faceTriangleFaces,values,min,max,palette);
    gl.bindBuffer(gl.ARRAY_BUFFER,layer.faceFieldColor);
    gl.bufferData(gl.ARRAY_BUFFER,colors,gl.DYNAMIC_DRAW);
    if(layer.faceCpuPos)layer.faceCpuColor=colors
  }
  if(!colors)return false;
  layer.palette=palette;return true
}
function fvRegionStatus(region,message){
  const rows=document.getElementById('fvMultiRegionRows');
  if(!rows)return;
  const row=[...rows.querySelectorAll('[data-fv-region-row]')].find(x=>x.dataset.fvRegionRow===region);
  const target=row?.querySelector('.fvRegionStatus');if(target)target.textContent=String(message||'')
}
function fvRegionRefreshList(){
  const root=document.getElementById('fvMultiRegionRows'),panel=document.getElementById('fvMultiRegionPanel'),c=fvCase();
  if(!root||!panel)return;
  fvRegionEnsureCase(c);const names=fvRegionNames(c),primary=document.getElementById('fvRegion')?.value||'';
  window.FoamLensFieldProbe?.fpRefreshRegions?.();
  panel.hidden=names.length<2;
  if(names.length<2){root.replaceChildren();return}
  root.innerHTML=names.map(region=>{
    const choice=fvRegionChoice(c,region),active=region===primary,fields=fvFieldGroups(c,region,null,'any').filter(g=>['scalar','vector'].includes(g.kind)),layer=fvRegionScene.layers.get(region);
    const options=fields.map(g=>'<option value="'+fvEsc(g.name)+'" data-storage="'+fvEsc(g.storage||'')+'"'+(choice.field===g.name&&String(choice.storage||'')===String(g.storage||'')?' selected':'')+'>'+fvEsc(g.name)+' ('+fvEsc(fvAssociationLabel(g.storage))+')</option>').join('');
    const label=fvEsc(region||flUi('Default region','Región predeterminada'));
    return '<div class="fvRegionRow" data-fv-region-row="'+fvEsc(region)+'"><label class="inlineCheck"><input type="checkbox" data-fv-region-visible '+(choice.visible?'checked ':'')+'aria-label="'+label+'">'+label+'</label>'+
      '<span class="fvRegionStatus">'+(active?flUi('Primary / probe region','Región principal / sonda'):(layer?.status||flUi('Waiting for physical-time frame','Esperando frame de tiempo físico')))+'</span>'+
      (active?'<span class="smallnote">'+flUi('Field selected above','Campo seleccionado arriba')+'</span>':
        '<select data-fv-region-field aria-label="'+label+' field">'+(options||'<option value="">'+flUi('Geometry only','Solo geometría')+'</option>')+'</select>')+
      (!active?'<input type="range" data-fv-region-opacity min=".1" max="1" step=".1" value="'+fvEsc(choice.opacity)+'" aria-label="'+label+' opacity">':'')+
      (!active?'<label class="fvRegionPaletteLabel"><span>'+flUi('Region colormap','Mapa de color regional')+'</span><select data-fv-region-palette aria-label="'+label+' colormap">'+
        ['viridis','turbo','coolwarm'].map(p=>'<option value="'+p+'"'+(fvRegionPalette(choice)===p?' selected':'')+'>'+({viridis:'Viridis',turbo:'Turbo',coolwarm:'Cool–warm'}[p])+'</option>').join('')+'</select></label>':'')+
      (!active?'<div class="fvRegionLegend" aria-live="polite">'+fvRegionLegendMarkup(layer,choice)+'</div>':'')+
      '</div>'
  }).join('')
}
function fvRegionApplyVisibility(c){
  if(!c)return;
  // Invalidate in-flight field reads first: stale hidden regions must not
  // consume GPU buffers after the user has explicitly removed them.
  ++fvRegionScene.sequence;
  for(const [region,layer] of fvRegionScene.layers){
    if(fvRegionChoice(c,region).visible)continue;
    fvRegionReleaseLayer(layer);
    fvRegionScene.layers.delete(region)
  }
  const primary=document.getElementById('fvRegion')?.value||'';
  const missing=fvRegionNames(c).some(region=>region!==primary&&fvRegionChoice(c,region).visible&&!fvRegionScene.layers.has(region));
  fvRegionRefreshList();
  if(missing&&Number.isFinite(fvRegionPhysicalTime(fvState.time))){
    fvRegionLoadFrame(c,fvState.time,{preserveLoaded:true}).catch(err=>fvSetStatus(String(err?.message||err),true))
  }else if(!fvRegionFitCamera())fvRender()
}
function fvRegionInstallEvents(){
  const root=document.getElementById('fvMultiRegionRows');if(!root||root.dataset.regionEvents)return;
  root.dataset.regionEvents='1';
  document.addEventListener('foamlens-language-change',fvRegionRefreshList);
  document.getElementById('fvRegionShowAll')?.addEventListener('click',()=>{
    const c=fvCase();if(!c)return;
    for(const region of fvRegionNames(c)){const choice=fvRegionChoice(c,region);choice.visible=true;choice.visibilityExplicit=true}
    fvRegionApplyVisibility(c)
  });
  document.getElementById('fvRegionOnlyPrimary')?.addEventListener('click',()=>{
    const c=fvCase(),primary=document.getElementById('fvRegion')?.value||'';if(!c)return;
    for(const region of fvRegionNames(c)){const choice=fvRegionChoice(c,region);choice.visible=region===primary;choice.visibilityExplicit=true}
    fvRegionApplyVisibility(c)
  });
  root.addEventListener('change',e=>{
    const row=e.target.closest('[data-fv-region-row]'),c=fvCase();if(!row||!c)return;
    const region=row.dataset.fvRegionRow,choice=fvRegionChoice(c,region);
    if(e.target.matches('[data-fv-region-visible]')){choice.visible=!!e.target.checked;choice.visibilityExplicit=true;fvRegionApplyVisibility(c);return}
    if(e.target.matches('[data-fv-region-palette]')){
      choice.palette=['viridis','turbo','coolwarm'].includes(e.target.value)?e.target.value:'viridis';
      const layer=fvRegionScene.layers.get(region);
      if(layer)fvRegionRecolorLayer(layer,choice);
      fvRegionUpdateLegend(region);fvRender();return
    }
    if(e.target.matches('[data-fv-region-field]')){
      choice.field=e.target.value;choice.storage=String(e.target.selectedOptions?.[0]?.dataset?.storage||'');choice.component='value';
      fvRegionLoadFrame(c,fvState.time).catch(err=>fvRegionStatus(region,String(err?.message||err)))
    }
  });
  root.addEventListener('input',e=>{
    const row=e.target.closest('[data-fv-region-row]'),c=fvCase();if(!row||!c||!e.target.matches('[data-fv-region-opacity]'))return;
    fvRegionChoice(c,row.dataset.fvRegionRow).opacity=fvClamp(e.target.value,.1,1);fvRender()
  })
}
function fvRegionMakeBuffer(gl,values,layer){
  const buffer=gl.createBuffer();if(!buffer)throw new Error('WebGL region buffer allocation failed');
  try{
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,values,gl.STATIC_DRAW);
    // This is the exact typed-array upload size, not an estimate of driver VRAM.
    if(layer)layer.gpuPayloadBytes+=(Number(values?.byteLength)||0);
    return buffer
  }catch(error){
    // The buffer has not been assigned to layer yet. The outer layer cleanup
    // cannot see it, so release here even if bindBuffer/bufferData throws.
    try{gl.deleteBuffer(buffer)}catch{} 
    throw error
  }
}
function fvRegionBuildLayer(region,mesh,data,choice,time,renderer=fvState.renderer){
  const gl=renderer?.gl;if(!gl)return null;
  const shape=fvBuildSurfaceBuffers(mesh),palette=fvRegionPalette(choice);
  const storage=data?.storage||'',range=data?.range,values=data?.fieldValues;
  let paintRange=fvRegionScene.videoRanges?.[fvRegionRangeKey(region,choice,data)]||range;
  // A's video ranges are local to A's scientific field, never applied to B/C/D.
  if(renderer!==fvState.renderer)paintRange=range;
  const measuredPaintRange=fvRegionMeasuredRange(range)&&fvRegionMeasuredRange(paintRange);
  let colors,colored=false;
  if(storage==='volume'&&values?.length===mesh.cellCount&&measuredPaintRange){
    colors=fvSurfaceColors(mesh,values,paintRange.min,paintRange.max,palette);colored=true
  }else if(storage==='point'&&values?.length===mesh.pointCount&&measuredPaintRange){
    colors=fvPointSurfaceColors(mesh,values,paintRange.min,paintRange.max,palette);colored=true
  }else colors=fvConstantColors(shape.surfacePositions.length/3,[.42,.48,.56]);
  // surfaceScalar/VectorField's internalField belongs to actual mesh FACES,
  // not cells or boundary patches. Triangulate those faces exactly as in View 1.
  // Never paint the outer shell with inferred or fabricated boundary values.
  const face=(storage==='surface'&&values?.length===mesh.internalFaceCount&&measuredPaintRange)
    ?fvBuildInternalFaceBuffers(mesh):null;
  const faceCount=face?.positions?.length/3||0;
  const edgeColors=fvConstantColors(shape.edgePositions.length/3,[.13,.17,.22]);
  // Keep the exact region's CPU field association for scientific probing.
  // This references the same parsed array: no fabricated values, no second
  // copy of a potentially huge OpenFOAM field.
  const layer={gl,region,mesh,probePositions:shape.surfacePositions,field:data?.group?.name||'',fieldValues:values||null,storage,range,paintRange,parsed:data?.parsed||null,time,
    sourceTime:Number.isFinite(data?.sourceTime)?data.sourceTime:null,geometryOnly:!data?.fieldValues,
    palette,faceTriangleFaces:face?.triangleFaces||null,
    status:data?.status||'',colored:colored||faceCount>0,surfaceCount:shape.surfacePositions.length/3,edgeCount:shape.edgePositions.length/3,faceFieldCount:faceCount,gpuPayloadBytes:0};
  try{
    layer.surfacePos=fvRegionMakeBuffer(gl,shape.surfacePositions,layer);
    layer.surfaceColor=fvRegionMakeBuffer(gl,colors,layer);
    layer.edgePos=fvRegionMakeBuffer(gl,shape.edgePositions,layer);
    layer.edgeColor=fvRegionMakeBuffer(gl,edgeColors,layer);
    if(faceCount>0){
      layer.faceFieldPos=fvRegionMakeBuffer(gl,face.positions,layer);
      const faceColors=fvInternalFaceColors(face.triangleFaces,values,paintRange.min,paintRange.max,palette);
      layer.faceFieldColor=fvRegionMakeBuffer(gl,faceColors,layer);
      if(face.positions.length<=FV_TRANSPARENT_TRIANGLE_LIMIT*9){
        layer.faceCpuPos=face.positions;layer.faceCpuColor=faceColors
      }
    }
    // Bounded CPU-side references are needed for global per-triangle alpha
    // sorting. Never retain a duplicate of an arbitrarily large mesh.
    if(shape.surfacePositions.length<=FV_TRANSPARENT_TRIANGLE_LIMIT*9){
      layer.surfaceCpuPos=shape.surfacePositions;layer.surfaceCpuColor=colors
    }
    return layer
  }catch(err){fvRegionReleaseLayer(layer);throw err}
}
function fvSurfaceDepthWritable(opacity,{interior=false,faceField=false}={}){
  const alpha=Number(opacity);
  // Translucent or internal-view surfaces must not write depth and hide
  // other physical regions that share the same scientific 3D scene.
  return Number.isFinite(alpha)&&alpha>=.99&&!interior&&!faceField
}
// Small scenes can composite intersecting *region bounds* more accurately by
// ordering individual translucent triangles across ALL visible physical
// regions, rather than sorting entire metal/mold objects by their centers.
// Triangle-centroid sorting is not per-fragment OIT; intersecting triangles
// and exact coplanar alpha surfaces still need a dedicated OIT technique.
const FV_TRANSPARENT_TRIANGLE_LIMIT=65536;
function fvTransparentTriangleSort(sources,camera){
  // Reject oversized scenes before even building centroid objects; the real
  // Real physical mold datasets can exceed tens of thousands of triangles.
  let declaredTriangles=0;
  for(const src of sources){
    const count=Number(src.count);
    if(!Number.isInteger(count)||count<0||count%3)return null;
    declaredTriangles+=count/3;
    if(declaredTriangles>FV_TRANSPARENT_TRIANGLE_LIMIT)return null
  }
  // Camera physical metadata cannot be fabricated by Number(null/false/'')=0.
  // Reject invalid frames and allow the existing bounded region fallback.
  const validCameraValue=raw=>(typeof raw==='number'||typeof raw==='string')&&
    String(raw).trim()!==''&&Number.isFinite(Number(raw));
  const items=[],target=camera?.target||[],d=Number(camera?.distance),
    yaw=Number(camera?.yaw),pitch=Number(camera?.pitch);
  if(target.length!==3||!target.every(validCameraValue)||
    !validCameraValue(camera?.distance)||!(d>0)||
    !validCameraValue(camera?.yaw)||!validCameraValue(camera?.pitch))return null;
  const cp=Math.cos(pitch),forward=[-cp*Math.sin(yaw),-Math.sin(pitch),-cp*Math.cos(yaw)];
  for(const src of sources){
    const pos=src.positions,col=src.colors,count=Number(src.count),alpha=Number(src.alpha);
    if(!Number.isInteger(count)||count<0||count%3||!Number.isFinite(alpha)||!(alpha>0)||
      !pos||!col||typeof pos.subarray!=='function'||typeof col.subarray!=='function'||
      pos.length<count*3||col.length<count*3)return null;
    for(let vertex=0;vertex<count;vertex+=3){
      const base=vertex*3,center=[
        (pos[base]+pos[base+3]+pos[base+6])/3,
        (pos[base+1]+pos[base+4]+pos[base+7])/3,
        (pos[base+2]+pos[base+5]+pos[base+8])/3
      ];
      if(!center.every(Number.isFinite))return null;
      // Do not upload nonfinite measured colors or attempt to sort invalid depths.
      for(let i=0;i<9;i++)if(!Number.isFinite(pos[base+i])||!Number.isFinite(col[base+i]))return null;
      const depth=center.reduce((sum,p,i)=>sum+(p-Number(target[i]))*forward[i],0);
      if(!Number.isFinite(depth))return null;
      items.push({src,base,depth});
      if(items.length>FV_TRANSPARENT_TRIANGLE_LIMIT)return null
    }
  }
  if(!items.length)return null;
  // Far-to-near sort; ties are deterministic and independent of parse order.
  items.sort((a,b)=>b.depth-a.depth||
    String(a.src.key).localeCompare(String(b.src.key))||a.base-b.base);
  const positions=new Float32Array(items.length*9),
    colors=new Float32Array(items.length*9),alpha=new Float32Array(items.length*3);
  for(let i=0;i<items.length;i++){
    const item=items[i],dst=i*9;
    positions.set(item.src.positions.subarray(item.base,item.base+9),dst);
    colors.set(item.src.colors.subarray(item.base,item.base+9),dst);
    alpha.fill(item.src.alpha,i*3,i*3+3)
  }
  return {positions,colors,alpha,triangles:items.length}
}
function fvTransparentSources(r,options){
  const sources=[],add=(key,positions,colors,count,alpha)=>{
    if(!(count>0)||fvSurfaceDepthWritable(alpha))return;
    sources.push({key,positions,colors,count,alpha})
  };
  const cp=r.transparentCpu||{};
  if(options.primaryVisible){
    if(options.showSurface){
      const face=String(fvState.fieldStorage)==='surface',
        shell=face?Math.min(options.opacity,.16):
          (options.interiorActive?Math.min(options.opacity,.28):options.opacity);
      add('0-primary-shell',cp.surfacePos,cp.surfaceColor,r.surfaceCount,shell);
      if(face){
        add('0-primary-faces',cp.faceFieldPos,cp.faceFieldColor,r.faceFieldCount,options.opacity);
        add('0-primary-boundary',cp.boundaryFieldPos,cp.boundaryFieldColor,r.boundaryFieldCount,options.opacity)
      }
    }
    if(options.showSlice)add('0-primary-slice',cp.slicePos,cp.sliceColor,r.sliceCount,options.sliceOpacity);
    if(options.showIso)add('0-primary-iso',cp.isoPos,cp.isoColor,r.isoCount,options.isoOpacity)
  }
  if(document.getElementById('fvSurface')?.checked){
    for(const [region,layer] of fvRegionScene.layers){
      if(!fvRegionScene.choices.get(region)?.visible||layer?.gl!==r.gl)continue;
      const choice=fvRegionScene.choices.get(region),
        opacity=fvClamp(choice.opacity,.1,1),face=layer.faceFieldCount>0,
        shell=face?Math.min(opacity,.14):opacity;
      add('1-'+region+'-shell',layer.surfaceCpuPos,layer.surfaceCpuColor,layer.surfaceCount,shell);
      if(face)add('1-'+region+'-faces',layer.faceCpuPos,layer.faceCpuColor,layer.faceFieldCount,opacity)
    }
  }
  return sources
}
function fvEnsureTransparentBatchRenderer(r){
  const gl=r.gl;if(r.transparentBatch)return r.transparentBatch;
  if(typeof gl.createShader!=='function'||typeof gl.createBuffer!=='function')return null;
  const program=fvProgram(gl,
    'attribute vec3 aPos;attribute vec3 aColor;attribute float aAlpha;uniform mat4 uMVP;varying vec3 vColor;varying float vAlpha;void main(){vColor=aColor;vAlpha=aAlpha;gl_Position=uMVP*vec4(aPos,1.0);}',
    'precision mediump float;varying vec3 vColor;varying float vAlpha;void main(){gl_FragColor=vec4(vColor,vAlpha);}');
  const buffers=[];
  try{
    for(let i=0;i<3;i++){const b=gl.createBuffer();if(!b)throw new Error('Sorted transparency buffer allocation failed');buffers.push(b)}
    return r.transparentBatch={program,buffers,
      pos:gl.getAttribLocation(program,'aPos'),color:gl.getAttribLocation(program,'aColor'),
      alpha:gl.getAttribLocation(program,'aAlpha'),mvp:gl.getUniformLocation(program,'uMVP')}
  }catch(error){
    for(const b of buffers)gl.deleteBuffer(b);
    gl.deleteProgram(program);
    throw error
  }
}
// WebGL2 weighted-blended OIT is an approximate PER-FRAGMENT alternative for
// intersecting translucent physical regions; it is NOT exact sorted compositing.
// Only use it for an entirely translucent surface scene. An opaque surface
// would require sharing the opaque depth attachment with the offscreen passes.
// Drivers without float blending retain the existing bounded sorter/fallback.
function fvWeightedOitSources(r,options){
  const sources=[];let opaque=false,incomplete=false;
  const add=(pos,col,count,alpha)=>{
    if(!(count>0))return;
    if(fvSurfaceDepthWritable(alpha)){opaque=true;return}
    if(!pos||!col||!Number.isFinite(alpha)||!(alpha>0)){incomplete=true;return}
    sources.push({pos,col,count,alpha})
  };
  if(options.primaryVisible){
    if(options.showSurface){
      const face=String(fvState.fieldStorage)==='surface',
        shell=face?Math.min(options.opacity,.16):
          (options.interiorActive?Math.min(options.opacity,.28):options.opacity);
      add(r.surfacePos,r.surfaceColor,r.surfaceCount,shell);
      if(face){
        add(r.faceFieldPos,r.faceFieldColor,r.faceFieldCount,options.opacity);
        add(r.boundaryFieldPos,r.boundaryFieldColor,r.boundaryFieldCount,options.opacity)
      }
    }
    if(options.showSlice)add(r.slicePos,r.sliceColor,r.sliceCount,options.sliceOpacity);
    if(options.showIso)add(r.isoPos,r.isoColor,r.isoCount,options.isoOpacity)
  }
  if(document.getElementById('fvSurface')?.checked){
    for(const [region,layer] of fvRegionScene.layers){
      if(!fvRegionScene.choices.get(region)?.visible||layer?.gl!==r.gl)continue;
      const choice=fvRegionScene.choices.get(region),
        alpha=fvClamp(choice.opacity,.1,1),face=layer.faceFieldCount>0;
      add(layer.surfacePos,layer.surfaceColor,layer.surfaceCount,face?Math.min(alpha,.14):alpha);
      if(face)add(layer.faceFieldPos,layer.faceFieldColor,layer.faceFieldCount,alpha)
    }
  }
  return opaque||incomplete||!sources.length?null:sources
}
function fvWeightedOitRelease(r){
  const oit=r.weightedOit;if(!oit)return;
  const gl=r.gl;
  for(const fbo of oit.framebuffers)try{gl.deleteFramebuffer(fbo)}catch{}
  for(const tex of oit.textures)try{gl.deleteTexture(tex)}catch{}
  for(const program of oit.programs)try{gl.deleteProgram(program)}catch{}
  try{gl.deleteBuffer(oit.quad)}catch{}
  r.weightedOit=null
}
function fvWeightedOitCreate(r,width,height){
  const gl=r.gl;
  if(typeof gl.texStorage2D!=='function'||typeof gl.getExtension!=='function'||
    !gl.getExtension('EXT_color_buffer_float')||!gl.getExtension('EXT_float_blend'))return null;
  // RGBA16F accumulation + R8 revealage: 9 bytes/pixel; cap at 2560x1440.
  if(!(width>0&&height>0)||width*height>2560*1440)return null;
  if(r.weightedOit?.width===width&&r.weightedOit?.height===height)return r.weightedOit;
  fvWeightedOitRelease(r);
  const textures=[],framebuffers=[],programs=[];
  let quad=null;
  try{
    const vertex='attribute vec3 aPos;attribute vec3 aColor;uniform mat4 uMVP;varying vec3 vColor;void main(){vColor=aColor;gl_Position=uMVP*vec4(aPos,1.0);}';
    const accum=fvProgram(gl,vertex,
      'precision highp float;varying vec3 vColor;uniform float uOpacity;void main(){float a=clamp(uOpacity,0.0,1.0);float d=1.0-gl_FragCoord.z;float w=clamp(d*d*100.0,0.02,100.0);gl_FragColor=vec4(vColor*a*w,a*w);}');
    programs.push(accum);
    const reveal=fvProgram(gl,vertex,
      'precision mediump float;uniform float uOpacity;void main(){gl_FragColor=vec4(clamp(uOpacity,0.0,1.0));}');
    programs.push(reveal);
    const composite=fvProgram(gl,
      'attribute vec2 aPos;varying vec2 vUv;void main(){vUv=(aPos+1.0)*0.5;gl_Position=vec4(aPos,0.0,1.0);}',
      'precision highp float;varying vec2 vUv;uniform sampler2D uAccum;uniform sampler2D uReveal;void main(){vec4 a=texture2D(uAccum,vUv);float coverage=clamp(1.0-texture2D(uReveal,vUv).r,0.0,1.0);gl_FragColor=vec4(a.rgb/max(a.a,0.000001),coverage);}');
    programs.push(composite);
    for(const [format,type] of [[gl.RGBA16F,gl.HALF_FLOAT],[gl.R8,gl.UNSIGNED_BYTE]]){
      const tex=gl.createTexture(),fbo=gl.createFramebuffer();
      if(!tex||!fbo)throw new Error('Weighted transparency render target allocation failed');
      textures.push(tex);framebuffers.push(fbo);
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,format,width,height,0,
        format===gl.R8?gl.RED:gl.RGBA,type,null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)
        throw new Error('Weighted transparency floating-point framebuffer unavailable')
    }
    quad=gl.createBuffer();if(!quad)throw new Error('Weighted transparency fullscreen buffer allocation failed');
    gl.bindBuffer(gl.ARRAY_BUFFER,quad);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    return r.weightedOit={width,height,textures,framebuffers,programs,quad,
      scratchBytes:width*height*9,mode:'weighted-blended-approximate'}
  }catch(error){
    for(const fbo of framebuffers)try{gl.deleteFramebuffer(fbo)}catch{}
    for(const tex of textures)try{gl.deleteTexture(tex)}catch{}
    for(const program of programs)try{gl.deleteProgram(program)}catch{}
    if(quad)try{gl.deleteBuffer(quad)}catch{}
    r.weightedOitDisabled=String(error?.message||error);
    return null
  }finally{
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.bindTexture(gl.TEXTURE_2D,null)
  }
}
function fvDrawWeightedOit(r,options,canvasOverride=null){
  r.weightedOitLastActive=false;
  // Transparency scratch targets can occupy up to 33 MiB. Returning to opaque,
  // hidden or unsupported scenes must release them instead of retaining VRAM.
  if(r.weightedOitDisabled||fvRegionScene.layers.size<1){fvWeightedOitRelease(r);return false}
  // Only native regression fixtures supply an offscreen canvas. Ordinary
  // physical OpenFOAM rendering still uses the real Field viewport.
  const gl=r.gl,canvas=canvasOverride||document.getElementById('fvCanvas');
  if(!canvas){fvWeightedOitRelease(r);return false}
  const sources=fvWeightedOitSources(r,options);
  if(!sources){fvWeightedOitRelease(r);return false}
  const oit=fvWeightedOitCreate(r,canvas.width,canvas.height);
  if(!oit){fvWeightedOitRelease(r);return false}
  let completed=false,compositeStarted=false;
  try{
    const render=(program,blendSrc,blendDst,target,clear)=>{
      gl.bindFramebuffer(gl.FRAMEBUFFER,oit.framebuffers[target]);
      gl.viewport(0,0,oit.width,oit.height);
      gl.clearColor(clear,clear,clear,clear);gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);gl.blendFunc(blendSrc,blendDst);
      const pos=gl.getAttribLocation(program,'aPos'),color=gl.getAttribLocation(program,'aColor'),
        mvp=gl.getUniformLocation(program,'uMVP'),alpha=gl.getUniformLocation(program,'uOpacity');
      if(pos<0)throw new Error('Weighted transparency position attribute missing');
      gl.uniformMatrix4fv(mvp,false,fvMvp(canvas));
      gl.enableVertexAttribArray(pos);
      try{
        if(color>=0)gl.enableVertexAttribArray(color);
        for(const source of sources){
          gl.bindBuffer(gl.ARRAY_BUFFER,source.pos);
          gl.vertexAttribPointer(pos,3,gl.FLOAT,false,0,0);
          if(color>=0){
            gl.bindBuffer(gl.ARRAY_BUFFER,source.col);
            gl.vertexAttribPointer(color,3,gl.FLOAT,false,0,0)
          }
          gl.uniform1f(alpha,source.alpha);
          gl.drawArrays(gl.TRIANGLES,0,source.count)
        }
      }finally{
        gl.disableVertexAttribArray(pos);
        if(color>=0)gl.disableVertexAttribArray(color)
      }
    };
    gl.depthMask(false);gl.disable(gl.DEPTH_TEST);
    render(oit.programs[0],gl.ONE,gl.ONE,0,0);
    render(oit.programs[1],gl.ZERO,gl.ONE_MINUS_SRC_ALPHA,1,1);
    if(gl.getError()!==gl.NO_ERROR)throw new Error('Weighted transparency framebuffer GL error');
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    compositeStarted=true;
    gl.viewport(0,0,oit.width,oit.height);
    gl.useProgram(oit.programs[2]);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,oit.textures[0]);
    gl.uniform1i(gl.getUniformLocation(oit.programs[2],'uAccum'),0);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,oit.textures[1]);
    gl.uniform1i(gl.getUniformLocation(oit.programs[2],'uReveal'),1);
    const pos=gl.getAttribLocation(oit.programs[2],'aPos');
    if(pos<0)throw new Error('Weighted transparency composite position missing');
    gl.bindBuffer(gl.ARRAY_BUFFER,oit.quad);
    gl.enableVertexAttribArray(pos);
    try{
      gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
      gl.drawArrays(gl.TRIANGLES,0,3)
    }finally{gl.disableVertexAttribArray(pos)}
    if(gl.getError()!==gl.NO_ERROR)throw new Error('Weighted transparency composition GL error');
    r.weightedOitLastActive=true;
    completed=true;
    return true
  }catch(error){
    r.weightedOitDisabled=String(error?.message||error);
    fvWeightedOitRelease(r);
    if(compositeStarted){
      // The OIT path requires an all-translucent surface scene: clear a
      // partially composited default frame before the legacy fallback draws.
      try{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.clearColor(0,0,0,0);
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}catch{}
    }
    return false
  }finally{
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null);
    gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(r.program);gl.uniformMatrix4fv(r.mvp,false,fvMvp(canvas));
    // A partially committed composite must never also receive fallback alpha.
    // A false result after any GL error is always explicitly reported.
    if(!completed)r.weightedOitLastActive=false
  }
}

function fvDrawGlobalTransparentTriangles(r,options){
  r.transparentBatchLastActive=false;
  if(r.transparentBatchDisabled)return false;
  const sources=fvTransparentSources(r,options);
  // Oversized scenes, incomplete measured buffers and older WebGL drivers
  // retain the existing camera-axis region composite without extra GPU RAM.
  if(fvRegionScene.layers.size<1||!sources.length)return false;
  // A static frame is rendered repeatedly during UI changes, screenshots
  // and native resizing. Keep only source identities + sort signature, NOT a
  // second copy of all triangle arrays. Upload again if any measured source,
  // camera coordinate, alpha, count or GL batch changes.
  const camera=fvState.camera,old=r.transparentSortCache;
  const sameCamera=!!old&&camera?.target?.length===3&&
    old.target.every((v,i)=>Object.is(v,camera.target[i]))&&
    ['distance','yaw','pitch'].every(k=>Object.is(old[k],camera[k]));
  const sameSources=sameCamera&&old.sources.length===sources.length&&sources.every((src,i)=>{
    const prior=old.sources[i];
    return Object.is(src.key,prior.key)&&Object.is(src.positions,prior.positions)&&
      Object.is(src.colors,prior.colors)&&Object.is(src.count,prior.count)&&
      Object.is(src.alpha,prior.alpha)
  });
  const reuse=sameSources&&old.batch===r.transparentBatch;
  const ordered=reuse?null:fvTransparentTriangleSort(sources,camera);
  if(!reuse&&!ordered){r.transparentSortCache=null;return false}
  const gl=r.gl;
  if(typeof gl.createShader!=='function'||typeof gl.disableVertexAttribArray!=='function')return false;
  let batch=null;
  try{batch=fvEnsureTransparentBatchRenderer(r)}
  catch(error){r.transparentBatchDisabled=String(error?.message||error);return false}
  if(!batch)return false;
  const canvas=document.getElementById('fvCanvas');
  try{
    gl.useProgram(batch.program);gl.uniformMatrix4fv(batch.mvp,false,fvMvp(canvas));
    gl.depthMask(false);
    for(const [i,data,location,components] of [
      [0,ordered?.positions,batch.pos,3],[1,ordered?.colors,batch.color,3],
      [2,ordered?.alpha,batch.alpha,1]]){
      gl.bindBuffer(gl.ARRAY_BUFFER,batch.buffers[i]);
      if(!reuse)gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location,components,gl.FLOAT,false,0,0)
    }
    if(!reuse){
      batch.lastTriangles=ordered.triangles;
      batch.lastPayloadBytes=ordered.positions.byteLength+ordered.colors.byteLength+ordered.alpha.byteLength;
      r.transparentSortCache={batch,target:[...camera.target],distance:camera.distance,
        yaw:camera.yaw,pitch:camera.pitch,sources:sources.map(src=>({
          key:src.key,positions:src.positions,colors:src.colors,count:src.count,alpha:src.alpha
        }))};
    }
    gl.drawArrays(gl.TRIANGLES,0,batch.lastTriangles*3);
    r.transparentBatchLastActive=true;
    return true
  }catch(error){
    // A driver upload failure must not blank the viewport or leave half a
    // framebuffer. Disable the fast path for this renderer and use the
    // previous CPU-bounded region-average fallback on subsequent draws.
    r.transparentSortCache=null;
    r.transparentBatchDisabled=String(error?.message||error);
    return false
  }finally{
    gl.depthMask(true);
    for(const loc of [batch.pos,batch.color,batch.alpha])if(loc>=0)gl.disableVertexAttribArray(loc);
    gl.useProgram(r.program);gl.uniformMatrix4fv(r.mvp,false,fvMvp(canvas))
  }
}
function fvRegionWithOpaqueTieOffset(gl,region,draw){
  const available=gl?.POLYGON_OFFSET_FILL!==undefined&&typeof gl.enable==='function'&&
    typeof gl.disable==='function'&&typeof gl.polygonOffset==='function';
  if(!available){draw();return}
  const names=[...fvRegionScene.layers.keys()].sort((a,b)=>a.localeCompare(b));
  const units=1+Math.min(Math.max(0,names.indexOf(region)),7);
  gl.enable(gl.POLYGON_OFFSET_FILL);
  try{gl.polygonOffset(1,units);draw()}
  finally{gl.disable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(0,0)}
}
function fvRegionRenderLayers(pass='all',drawPrimary=null,{skipTransparentTriangles=false}={}){
  const r=fvState.renderer;if(!r)return;const gl=r.gl;
  // An opaque mesh must establish the shared depth buffer BEFORE translucent
  // geometry is blended. Sorting only secondary shells after drawing the
  // primary first makes the result physically wrong for metal inside a mold.
  const camera=fvState.camera,eye=camera?.target?.length===3&&Number.isFinite(camera.distance)&&Number.isFinite(camera.pitch)&&Number.isFinite(camera.yaw)?[
    camera.target[0]+camera.distance*Math.cos(camera.pitch)*Math.sin(camera.yaw),
    camera.target[1]+camera.distance*Math.sin(camera.pitch),
    camera.target[2]+camera.distance*Math.cos(camera.pitch)*Math.cos(camera.yaw)
  ]:null;
  const forward=eye?camera.target.map((v,i)=>Number(v)-eye[i]):null;
  const length=forward?Math.hypot(...forward):0;
  const layerDepth=layer=>{
    const m=layer?.mesh;
    // Never assign an invented depth at the origin to missing physical bounds.
    const valid=v=>(typeof v==='number'||typeof v==='string')&&
      String(v).trim()!==''&&Number.isFinite(Number(v));
    if(!eye||!(length>0)||!m?.boundsMin||!m?.boundsMax||
      m.boundsMin.length<3||m.boundsMax.length<3||
      ![0,1,2].every(i=>valid(m.boundsMin[i])&&valid(m.boundsMax[i])&&
        Number(m.boundsMin[i])<=Number(m.boundsMax[i])))return Number.NEGATIVE_INFINITY;
    // Finite physical coordinates must not overflow at an intermediate sum:
    // (min+max)/2 and (position-eye)*forward/length can become infinite
    // even when the actual midpoint and camera-axis projection are finite.
    const center=[0,1,2].map(i=>Number(m.boundsMin[i])/2+Number(m.boundsMax[i])/2);
    // View-axis depth, not radial distance: a laterally displaced mold must
    // not be sorted behind metal merely because its Euclidean distance grows.
    return center.reduce((sum,v,i)=>sum+(v-eye[i])*(forward[i]/length),0)
  };
  const sorted=[...fvRegionScene.layers].filter(([region,layer])=>
    fvRegionScene.choices.get(region)?.visible&&layer?.gl===gl);
  // Sort the PRIMARY physical region together with SECONDARY ones during
  // blending: "primary first" is not a camera/depth-based compositing rule.
  if(pass==='transparent'&&typeof drawPrimary==='function'&&fvState.mesh)
    sorted.push(['\u0000primary',{mesh:fvState.mesh,primary:true}]);
  sorted.sort((a,b)=>layerDepth(b[1])-layerDepth(a[1])||a[0].localeCompare(b[0]));
  const surface=!!document.getElementById('fvSurface')?.checked;
  const edges=!!document.getElementById('fvEdges')?.checked;
  for(const [region,layer] of sorted){
    if(layer.primary){drawPrimary();continue}
    const choice=fvRegionScene.choices.get(region),opacity=fvClamp(choice.opacity,.1,1);
    gl.depthFunc(gl.LEQUAL);
    const faceField=layer.faceFieldCount>0;
    const shellAlpha=faceField?Math.min(opacity,.14):opacity;
    const shouldDraw=alpha=>pass==='all'||(pass==='opaque')===fvSurfaceDepthWritable(alpha);
    if(surface&&shouldDraw(shellAlpha)&&!(skipTransparentTriangles&&!fvSurfaceDepthWritable(shellAlpha))){
      gl.depthMask(fvSurfaceDepthWritable(shellAlpha));
      const draw=()=>fvBindDraw(r,layer.surfacePos,layer.surfaceColor,layer.surfaceCount,gl.TRIANGLES,shellAlpha);
      if(fvSurfaceDepthWritable(shellAlpha))fvRegionWithOpaqueTieOffset(gl,region,draw);else draw()
    }
    if(surface&&faceField&&shouldDraw(opacity)&&!(skipTransparentTriangles&&!fvSurfaceDepthWritable(opacity))){
      gl.depthMask(fvSurfaceDepthWritable(opacity));
      const draw=()=>fvBindDraw(r,layer.faceFieldPos,layer.faceFieldColor,layer.faceFieldCount,gl.TRIANGLES,opacity);
      if(fvSurfaceDepthWritable(opacity))fvRegionWithOpaqueTieOffset(gl,region,draw);else draw()
    }
    // Wireframes annotate topology; never create invisible occluding depth.
    if(edges&&pass!=='opaque'){
      gl.depthMask(false);
      fvBindDraw(r,layer.edgePos,layer.edgeColor,layer.edgeCount,gl.LINES,Math.min(1,opacity+.07))
    }
    gl.depthMask(true)
  }
  gl.depthMask(true);gl.depthFunc(gl.LEQUAL)
}
function fvRegionFitCamera(){
  const c=fvCase(),primary=document.getElementById('fvRegion')?.value||'',meshes=[];
  // The primary mesh is no exception: hidden physical regions must not alter camera fit.
  if(fvState.mesh&&(!c||fvRegionChoice(c,primary).visible))meshes.push(fvState.mesh);
  for(const [region,layer] of fvRegionScene.layers)if(fvRegionScene.choices.get(region)?.visible)meshes.push(layer.mesh);
  const bounds=fvRegionUnionBounds(meshes);
  const distance=fvFitDistance(bounds,fvState.camera,document.getElementById('fvCanvas'));
  // Finite mesh endpoints do not guarantee a representable union span:
  // a mixed-sign extremum can overflow Math.hypot or the fit multiplier.
  // Preserve the last valid view instead of poisoning the camera with Infinity.
  if(!bounds||!bounds.center.every(Number.isFinite)||
    !Number.isFinite(distance)||!(distance>0))return false;
  fvState.camera.target=bounds.center;fvState.camera.distance=distance;fvRender();return true
}
// Geometry-only fallback may combine processor partitions WITHIN ONE physical
// region. Never flatten two physical regions into a fake field/mesh association.
async function fvRegionGeometryAtTime(c,region,time){
  const inventory=fvMeshes(c).filter(g=>String(g.region||'')===region);
  const reconstructed=inventory.filter(g=>!String(g.partition||''));
  if(reconstructed.length===1){
    const snap=fvMeshSnapshotForTime(reconstructed[0],time);
    if(!snap)throw new Error('Mesh unavailable at requested physical time');
    return fvLoadMesh(c,snap)
  }
  if(reconstructed.length>1)throw new Error('Ambiguous reconstructed meshes for physical region '+region);
  const partitions=inventory.filter(g=>String(g.partition||''));
  if(!partitions.length)throw new Error('No mesh for physical region '+region);
  const loaded=[];
  for(const group of partitions){
    const snap=fvMeshSnapshotForTime(group,time);
    if(!snap)throw new Error('Missing processor mesh '+group.partition+' at requested physical time');
    loaded.push({partition:String(group.partition),mesh:await fvLoadMesh(c,snap)})
  }
  const assembled=fvCombinePartitionMeshes(loaded);
  if(!assembled?.supported)throw new Error('Processor-only region geometry unavailable: '+String(assembled?.reason||'unknown'));
  return assembled
}

async function fvRegionLoadFrame(c,time,{preserveLoaded=false}={}){
  // Missing/blank/boolean metadata are NOT physical t=0. Reject the request
  // before invalidating valid layers or allocating secondary OpenFOAM meshes.
  const physicalTime=fvRegionPhysicalTime(time);
  if(!c||!Number.isFinite(physicalTime)||!fvState.renderer)return;
  time=physicalTime;
  fvRegionEnsureCase(c);
  const seq=++fvRegionScene.sequence,primary=document.getElementById('fvRegion')?.value||'';
  const current=()=>seq===fvRegionScene.sequence&&fvRegionScene.caseId===String(c.id);
  // When ONLY visibility changes, preserve existing measured or explicitly
  // geometry-only layers on the exact physical frame and current GL context.
  // Playback/case/field changes still replace the whole scene.
  const canPreserve=!!preserveLoaded&&[...fvRegionScene.layers].every(([region,layer])=>
    !!layer&&layer.gl===fvState.renderer.gl&&fvRegionScene.choices.get(region)?.visible&&
    fvTimeEqual(fvRegionPhysicalTime(layer.time),time));
  // Prepare a full physical-time snapshot away from the visible scene. The
  // old code deleted/drew each mold/metal layer BEFORE its next-time field
  // finished loading, flashing empty geometry and oscillating linked fit.
  const nextLayers=new Map(canPreserve?fvRegionScene.layers:[]),nextStatus=new Map();
  const discard=()=>{
    for(const [region,layer] of nextLayers)
      if(fvRegionScene.layers.get(region)!==layer)fvRegionReleaseLayer(layer)
  };
  const regions=fvRegionNames(c).filter(region=>region!==primary&&fvRegionChoice(c,region).visible&&
    (!canPreserve||!nextLayers.has(region))),failedVisible=[];
  // Bound simultaneous real OpenFOAM parses to protect desktop memory.
  const loadOne=async region=>{
    if(!current())return;
    const choice=fvRegionChoice(c,region);
    // Keep per-region selector layout stable during timestep I/O. The old
    // Loading status and legend replacement moved the canvas mid-frame.
    const groups=fvFieldGroups(c,region,null,'any').filter(g=>['scalar','vector'].includes(g.kind));
    const candidates=groups.filter(g=>g.name===choice.field&&
      (!choice.storage||String(g.storage||'')===String(choice.storage)));
    const selected=candidates.length===1?candidates[0]:null;
    // Ambiguous same-named fields cannot be silently displayed as physical T/U.
    const exact=selected?fvRegionExactTime(selected.times,time):undefined;
    try{
      let data=null,mesh=null,status='';
      if(exact!==undefined){
        const frame=await fvLoadFrameData(c,selected,region,exact,choice.component,{includeBoundary:false});
        mesh=frame.mesh;data={...frame,group:selected};
        const unit=frame.parsed?.dimensions&&typeof pmUnitFromDimensions==='function'?pmUnitFromDimensions(frame.parsed.dimensions):'';
        status=selected.name+' · t='+fvFmt(exact)+' s · '+fvAssociationLabel(frame.storage);
        if(frame.range?.valid)status+=' · '+fvFmtRange(frame.range.min,frame.range)+' … '+fvFmtRange(frame.range.max,frame.range)+(unit?' '+unit:'');
      }else{
        // Never map an unrelated field time to the requested physical time.
        mesh=await fvRegionGeometryAtTime(c,region,time);
        status=flUi('Geometry only; field unavailable at t = ','Solo geometría; campo no disponible en t = ')+fvFmt(time)+' s'
      }
      if(!current())return; // A newer case/frame owns the WebGL canvas.
      if(data)fvRegionObserveRange(region,choice,data);
      const layer=fvRegionBuildLayer(region,mesh,{...data,status,sourceTime:exact===undefined?null:exact},choice,time);
      if(data?.storage==='surface'){
        status+=' · '+(layer?.colored
          ?flUi('Real internal-face colors; boundary patches neutral','Colores reales de caras internas; parches de frontera neutros')
          :flUi('No renderable internal faces; neutral geometry','Sin caras internas renderizables; geometría neutra'))
      }
      if(layer){layer.status=status;nextLayers.set(region,layer)}
      nextStatus.set(region,status)
    }catch(error){if(current()){const problem=String(error?.message||error);nextStatus.set(region,problem);if(choice.visible)failedVisible.push(region+': '+problem)}}
  };
  for(let i=0;i<regions.length&&current();i+=2)
    await Promise.all(regions.slice(i,i+2).map(loadOne));
  if(!current()){discard();return}
  // Commit once, after all concurrently read regions have settled. Stale
  // requests release only their private staged GPU buffers, never the last
  // valid source frame or a newer request's real original meshes.
  for(const [region,layer] of fvRegionScene.layers)
    if(nextLayers.get(region)!==layer)fvRegionReleaseLayer(layer);
  fvRegionScene.layers=nextLayers;
  for(const [region,status] of nextStatus)fvRegionStatus(region,status);
  for(const region of regions)fvRegionUpdateLegend(region);
  if(nextLayers.size&&(fvRegionScene.fitPending||(canPreserve&&regions.length))){
    fvRegionScene.fitPending=false;fvRegionFitCamera()
  }else fvRender();
  if(failedVisible.length&&window.FoamLensAnimationExport?.isExporting?.())throw new Error('Cannot export an incomplete multiregion frame: '+failedVisible.join('; '))
}
window.FoamLensRegionScene={
  regionNames:fvRegionNames,physicalTime:fvRegionPhysicalTime,exactTime:fvRegionExactTime,unionBounds:fvRegionUnionBounds,
  state:()=>fvRegionScene,gpuPayloadStats:fvRegionGpuPayloadStats,refresh:fvRegionRefreshList,load:fvRegionLoadFrame,fit:fvRegionFitCamera,
  beginVideoRangeScan:fvRegionBeginVideoRangeScan,endVideoRangeScan:fvRegionEndVideoRangeScan,setVideoRanges:fvRegionSetVideoRanges
};

function fvEsc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function fvFmt(v){v=Number(v);if(!Number.isFinite(v))return'—';const a=Math.abs(v);return a!==0&&(a<1e-4||a>=1e5)?v.toExponential(4):v.toLocaleString(undefined,{maximumSignificantDigits:7})}
function fvFmtRange(v,range){
  v=Number(v);if(!Number.isFinite(v))return'—';const min=Number(range?.min),max=Number(range?.max),span=Math.abs(max-min),mag=Math.max(Math.abs(min),Math.abs(max),Math.abs(v),1);
  if(!Number.isFinite(span)||span===0)return fvFmt(v);if(span/mag<1e-7)return v.toPrecision(Math.min(12,Math.max(7,Math.ceil(-Math.log10(span/mag))+3)));
  const step=span/5,dec=Math.max(0,Math.min(9,Math.ceil(-Math.log10(Math.max(step,1e-15)))+1));return v.toLocaleString(undefined,{minimumFractionDigits:Math.min(dec,6),maximumFractionDigits:dec})
}
function fvLegendNumber(value,range){
  if(value===null||value===undefined||!Number.isFinite(Number(value)))return '—';
  const v=Number(value),a=Math.abs(v),lo=Number(range?.min),hi=Number(range?.max),span=Math.abs(hi-lo),mag=Math.max(Math.abs(lo),Math.abs(hi),a);
  if(v===0)return '0';
  const sig=span>0&&Number.isFinite(span)&&mag>0?Math.min(12,Math.max(5,Math.ceil(Math.log10(mag/span))+3)):5;
  if(a<1e-3||a>=1e5)return v.toExponential(sig-1).replace(/(\.\d*?[1-9])0+e/,'$1e').replace(/\.0+e/,'e');
  return Number(v.toPrecision(sig)).toString()
}
function fvLegendTick(value,range){return '<span title="'+fvEsc(String(value))+'">'+fvEsc(fvLegendNumber(value,range))+'</span>'}
function fvRangeUniform(range){const min=Number(range?.min),max=Number(range?.max),scale=Math.max(Math.abs(min),Math.abs(max),1);return Number.isFinite(min)&&Number.isFinite(max)&&Math.abs(max-min)<=scale*1e-12}
function fvFieldCacheKey(caseId,name,time,region){return[String(caseId??''),String(region||''),String(name||''),Number(time)].join('|')}
function fvUpdateCacheReadout(extra=''){
  const e=document.getElementById('fvCacheReadout');if(!e)return;const stats=typeof pmFieldCacheStats==='function'?pmFieldCacheStats():{entries:0,bytes:0,limit:0},mb=Number(stats.bytes||0)/1048576,limit=Number(stats.limit||0)/1048576;
  e.textContent=(extra?extra+' · ':'')+flUi('Field cache','Caché de campos')+': '+Number(stats.entries||0)+' · '+mb.toFixed(mb<10?1:0)+'/'+limit.toFixed(0)+' MB'
}
async function fvLoadFieldSetCached(caseId,name,time,region){
  const key=fvFieldCacheKey(caseId,name,time,region);if(fvState.fieldInflight.has(key))return fvState.fieldInflight.get(key);
  const task=(async()=>{const set=await pmLoadFieldSet(caseId,name,time,region);fvUpdateCacheReadout();return set})().finally(()=>fvState.fieldInflight.delete(key));fvState.fieldInflight.set(key,task);return task
}
function fvSetCacheLimitMb(value){
  const bytes=Math.max(64,Number(value)||512)*1048576;if(typeof pmSetFieldCacheLimit==='function')pmSetFieldCacheLimit(bytes);fvUpdateCacheReadout()
}
function fvSchedulePrefetch(c,g,region,times,index){
  const seq=++fvState.prefetchSeq,order=[index+1,index+2,index-1].filter(i=>i>=0&&i<times.length);setTimeout(async()=>{for(const i of order){if(seq!==fvState.prefetchSeq)return;try{fvUpdateCacheReadout(flUi('Prefetching','Precargando')+' '+(i+1)+'/'+times.length);await fvLoadFieldSetCached(c.id,g.name,times[i],region)}catch{}await new Promise(r=>setTimeout(r,0))}if(seq===fvState.prefetchSeq)fvUpdateCacheReadout()},0)
}
function fvCurrentRangeMode(){return document.getElementById('fvRangeMode')?.value||fvState.rangeMode||'current'}
function fvReadManualRange(){
  const min=Number(document.getElementById('fvRangeMin')?.value),max=Number(document.getElementById('fvRangeMax')?.value);return Number.isFinite(min)&&Number.isFinite(max)&&max>min?{valid:true,min,max}:null
}
function fvRangeKey(c,g,region,component){return[String(c?.id??''),String(region||''),String(g?.name||''),String(component||'value')].join('|')}
function fvDisplayRange(current){
  if(fvState.videoRangeOverride?.valid)return fvState.videoRangeOverride;const mode=fvCurrentRangeMode();if(mode==='manual')return fvReadManualRange()||current;if(mode==='global'&&fvState.globalRange?.valid)return fvState.globalRange;return current
}
function fvCase(){return caseById(Number(document.getElementById('fvCase')?.value||fvState.caseId))}
function fvMeshes(c){return (c?.meshInventory||[]).filter(g=>g.complete)}
function fvMeshForRegion(c,region){
  const groups=fvMeshes(c).filter(g=>String(g.region||'')===String(region||''));return groups.find(g=>!String(g.partition||''))||groups[0]
}
function fvFieldGroups(c,region='',kind=null,storage='volume'){
  return (c?.discoveryModel?.fields||[]).filter(g=>String(g.region||'')===String(region||'')&&['volume','surface','point'].includes(String(g.storage||''))&&(!kind||g.kind===kind)&&(storage==='any'||g.storage===storage)&&Array.isArray(g.times)&&g.times.length)
}
function fvCurrentFieldGroup(){
  const c=fvCase(),r=document.getElementById('fvRegion')?.value||'',
    field=document.getElementById('fvField'),name=field?.value||'',
    association=String(field?.selectedOptions?.[0]?.dataset?.storage||''),
    matches=fvFieldGroups(c,r,null,'any').filter(g=>g.name===name);
  // Duplicate volume/surface/point names are distinct original OpenFOAM
  // fields. Never silently resolve their association by array order.
  const resolved=association?matches.filter(g=>String(g.storage||'')===association):matches;
  // A duplicate within one association is also ambiguous; no .find-first.
  return resolved.length===1?resolved[0]:null
}
function fvVectorGroup(){
 const c=fvCase(),r=document.getElementById('fvRegion')?.value||'',
   name=document.getElementById('fvVector')?.value||'';
 const matches=fvFieldGroups(c,r,'vector','volume').filter(g=>g.name===name);
 // Never pick a random original cell-vector array with the same field name.
 return name&&matches.length===1?matches[0]:null
}
function fvMeshCacheKey(c,g){
  if(g?.decomposed)return[String(c?.id??''),g?.region||'','decomposed',g?.time??'constant',...(g.parts||[]).map(p=>String(p.partition)+':'+fvMeshCacheKey(c,p.snapshot))].join('|');
  return[String(c?.id??''),g?.partition||'',g?.region||'',g?.time??'constant',g?.sourcePaths?.points||'',g?.sourcePaths?.faces||'',g?.sourcePaths?.owner||'',g?.sourcePaths?.neighbour||'',g?.sourcePaths?.boundary||''].join('|')
}
function fvNormalizeNativeMesh(data){
  return{
    supported:!!data?.supported,reason:String(data?.reason||''),format:String(data?.format||''),
    points:(data?.points||[]).map(Number),surfaceTriangles:(data?.surfaceTriangles||[]).map(Number),surfaceOwners:(data?.surfaceOwners||[]).map(Number),surfaceEdges:(data?.surfaceEdges||[]).map(Number),surfaceTriangleFaces:(data?.surfaceTriangleFaces||[]).map(Number),
    cellCenters:(data?.cellCenters||[]).map(Number),faceOffsets:(data?.faceOffsets||[]).map(Number),facePoints:(data?.facePoints||[]).map(Number),owners:(data?.owners||[]).map(Number),neighbours:(data?.neighbours||[]).map(Number),
    pointCount:Number(data?.pointCount)||0,faceCount:Number(data?.faceCount)||0,internalFaceCount:Number(data?.internalFaceCount)||0,boundaryFaceCount:Number(data?.boundaryFaceCount)||0,
    cellCount:Number(data?.cellCount)||0,boundsMin:(data?.boundsMin||[]).map(Number),boundsMax:(data?.boundsMax||[]).map(Number),cellCenterMethod:String(data?.cellCenterMethod||''),sourceBytes:Number(data?.sourceBytes)||0,boundaryPatches:(data?.boundaryPatches||[]).map(p=>({name:String(p?.name||''),type:String(p?.type||''),startFace:Number(p?.startFace),nFaces:Number(p?.nFaces)})),boundaryPatchStatus:String(data?.boundaryPatchStatus||'not-provided')
  }
}
// Different fields and physical overlays may require the same original
// polyMesh simultaneously. Share only an in-flight mesh parse/composition,
// then use the existing bounded-by-workspace meshCache for settled meshes.
const fvMeshInflight=new Map();
async function fvLoadMesh(c,g){
  if(!c||!g?.complete)throw new Error(flUi('No complete polyMesh state is available for this region/time.','No hay un estado polyMesh completo disponible para esta región/tiempo.'));
  const key=fvMeshCacheKey(c,g);
  if(fvState.meshCache.has(key))return fvState.meshCache.get(key);
  const existing=fvMeshInflight.get(key);
  if(existing)return existing;
  const task=fvLoadMeshUncached(c,g,key);
  fvMeshInflight.set(key,task);
  const cleanup=()=>{if(fvMeshInflight.get(key)===task)fvMeshInflight.delete(key)};
  task.then(cleanup,cleanup);
  return task
}
async function fvLoadMeshUncached(c,g,key){
  if(g.decomposed){
    const parts=g.parts||[],loaded=new Array(parts.length);
    // Parse independent processor meshes concurrently without starting
    // hundreds of memory-heavy native parsers at once. Preserve original
    // partition order, critical to cell/face/point source indices.
    let next=0;
    const worker=async()=>{while(next<parts.length){
      const index=next++,part=parts[index];
      loaded[index]={partition:part.partition,mesh:await fvLoadMesh(c,part.snapshot)}
    }};
    await Promise.all(Array.from({length:Math.min(3,parts.length)},()=>worker()));
    const composite=fvCombinePartitionMeshes(loaded);if(!composite.supported)throw new Error(flUi('Decomposed mesh composition failed: ','Falló la composición de la malla descompuesta: ')+composite.reason);
    composite.meshTime=Number.isFinite(Number(g.time))?Number(g.time):null;composite.meshTimeLabel=g.timeLabel||String(g.time??'');composite.dynamicMesh=!!g.dynamic;composite.changedMeshFiles=[...(g.changed||[])];fvState.meshCache.set(key,composite);return composite
  }
  let mesh;const files=g.files||{},native=FOAMLENS_NATIVE&&['points','faces','owner','neighbour'].every(k=>files[k]?._nativeToken);
  if(native){
    const op=foamLensNativeOperation('parseOpenFOAMMesh',{
      pointsToken:files.points._nativeToken,facesToken:files.faces._nativeToken,ownerToken:files.owner._nativeToken,neighbourToken:files.neighbour._nativeToken,boundaryToken:files.boundary?._nativeToken||null
    },m=>{const done=Number(m.completedBytes)||0,total=Number(m.totalBytes)||0;if(total>0)updateAppActivity(flUi('Reading OpenFOAM mesh','Leyendo malla OpenFOAM'),`${Math.min(100,100*done/total).toFixed(0)}% · ${done.toLocaleString()} / ${total.toLocaleString()} bytes`)});
    mesh=fvNormalizeNativeMesh(await op.promise)
  }else{
    const [pt,ft,ot,nt]=await Promise.all([files.points.text(),files.faces.text(),files.owner.text(),files.neighbour.text()]);mesh=fvBuildMeshFromTexts(pt,ft,ot,nt)
  }
  if(!mesh?.supported)throw new Error(flUi('Mesh could not be parsed: ','No se pudo interpretar la malla: ')+(mesh?.reason||'unknown'));
  mesh.meshTime=g.time==null?null:Number(g.time);mesh.meshTimeLabel=g.timeLabel||'constant';mesh.dynamicMesh=!!g.dynamic;mesh.changedMeshFiles=[...(g.changed||[])];
  if(!mesh.boundaryPatches?.length)mesh.boundaryPatches=typeof fvLoadMeshBoundaryPatches==='function'&&files.boundary?await fvLoadMeshBoundaryPatches(files.boundary):[];
  fvState.meshCache.set(key,mesh);return mesh
}
async function fvEnsureMeshForTime(c,group,time,{resetCamera=false}={}){
  const snap=fvMeshSnapshotForTime(group,time);if(!snap)throw new Error(flUi('No mesh state exists at or before this field time.','No existe un estado de malla en este tiempo de campo o antes.'));
  const key=fvMeshCacheKey(c,snap);if(fvState.mesh&&fvState.meshCacheKey===key){fvState.meshSnapshot=snap;return fvState.mesh}
  const mesh=await fvLoadMesh(c,snap);fvState.mesh=mesh;fvState.meshSnapshot=snap;fvState.meshCacheKey=key;fvUpdateMeshBuffers(mesh,resetCamera);
  return mesh
}
async function fvEnsureMeshFromLayout(c,layout,region,time,{resetCamera=false}={}){
  if(!layout?.valid)throw new Error(flUi('Field/mesh layout is not valid: ','La correspondencia campo/malla no es válida: ')+(layout?.reason||'unknown'));
  if(layout.mode==='reconstructed'){
    const key=fvMeshCacheKey(c,layout.snapshot);if(fvState.mesh&&fvState.meshCacheKey===key){fvState.meshSnapshot=layout.snapshot;return fvState.mesh}
    const mesh=await fvLoadMesh(c,layout.snapshot);fvState.mesh=mesh;fvState.meshSnapshot=layout.snapshot;fvState.meshCacheKey=key;fvUpdateMeshBuffers(mesh,resetCamera);return mesh
  }
  const snap=fvCompositeSnapshotFromLayout(layout,region,time),key=fvMeshCacheKey(c,snap);if(fvState.mesh&&fvState.meshCacheKey===key){fvState.meshSnapshot=snap;return fvState.mesh}
  const mesh=await fvLoadMesh(c,snap);fvState.mesh=mesh;fvState.meshSnapshot=snap;fvState.meshCacheKey=key;fvUpdateMeshBuffers(mesh,resetCamera);return mesh
}
async function fvLoadMeshForLayout(c,layout,region,time){
  if(!layout?.valid)throw new Error(flUi('Field/mesh layout is not valid: ','La correspondencia campo/malla no es válida: ')+(layout?.reason||'unknown'));
  const snapshot=layout.mode==='reconstructed'?layout.snapshot:fvCompositeSnapshotFromLayout(layout,region,time),key=fvMeshCacheKey(c,snapshot),mesh=await fvLoadMesh(c,snapshot);return{mesh,snapshot,key}
}

function fvMeshStateLabel(){
  const snap=fvState.meshSnapshot;if(!snap)return'';if(snap.decomposed){const n=snap.parts?.length||0;return n+' '+flUi('processor meshes','mallas processor')+(Number.isFinite(Number(snap.time))?' · t='+fvFmt(snap.time)+' s':'')}
  return snap.time==null?flUi('mesh: constant','malla: constant'):`${flUi('mesh','malla')}: t=${fvFmt(snap.time)} s`
}

function fvMat4Mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o}
function fvPerspective(fovy,aspect,near,far){const f=1/Math.tan(fovy/2),nf=1/(near-far);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0])}

/* FOAMLENS_PHYSICAL_3D_SCALE_CORE_START */
// Projection affects only the display matrix, never OpenFOAM mesh coordinates.
function fvOrtho(left,right,bottom,top,near,far){
  return new Float32Array([2/(right-left),0,0,0,0,2/(top-bottom),0,0,0,0,-2/(far-near),0,
    -(right+left)/(right-left),-(top+bottom)/(top-bottom),-(far+near)/(far-near),1])
}
function fvPhysicalBoundsForScene(){
  const c=fvCase(),primary=document.getElementById('fvRegion')?.value||'',meshes=[];
  if(fvState.mesh&&(!c||fvRegionChoice(c,primary).visible))meshes.push(fvState.mesh);
  for(const [region,layer] of fvRegionScene.layers)
    if(fvRegionScene.choices.get(region)?.visible&&layer?.mesh)meshes.push(layer.mesh);
  return fvRegionUnionBounds(meshes)
}
function fvFitDistance(bounds,camera,canvas,padding=1.14){
  if(!bounds?.min||!bounds?.max||!bounds.center?.every(Number.isFinite))return NaN;
  // WebGL vertex attributes use Float32. A mathematically finite, but
  // non-representable source coordinate must never produce a fake camera fit.
  const glMax=3.402823466e38;
  if([...bounds.min,...bounds.max].some(v=>!Number.isFinite(v)||Math.abs(v)>glMax))return NaN;
  const w=Number(canvas?.clientWidth)||Number(canvas?.width)||800,
    h=Number(canvas?.clientHeight)||Number(canvas?.height)||500;
  const aspect=w/Math.max(1,h),tanHalf=Math.tan(Math.PI/8),basis=fvCameraBasis(camera),
    half=[0,1,2].map(i=>(bounds.max[i]-bounds.min[i])/2);
  if(!half.every(v=>Number.isFinite(v)&&v>=0)||!(aspect>0))return NaN;
  let required=0;
  for(const x of [-half[0],half[0]])for(const y of [-half[1],half[1]])
    for(const z of [-half[2],half[2]]){
      const p=[x,y,z],right=Math.abs(p.reduce((v,c,i)=>v+c*basis.right[i],0)),
        up=Math.abs(p.reduce((v,c,i)=>v+c*basis.up[i],0)),
        depth=p.reduce((v,c,i)=>v+c*basis.z[i],0);
      if(camera.projection==='perspective')
        required=Math.max(required,depth+padding*Math.max(up,right/aspect)/tanHalf);
      else required=Math.max(required,padding*Math.max(up,right/aspect)/tanHalf);
    }
  // Camera remains outside the bounding sphere with safe clipping depth.
  const dist=Math.max(required,Math.hypot(...half)*2.05,1e-10);
  return Number.isFinite(dist)?dist:NaN
}
function fvProjectWorld(point,mvp,w,h){
  if(!point||point.length<3||![...point].every(Number.isFinite))return null;
  const [x,y,z]=point,px=mvp[0]*x+mvp[4]*y+mvp[8]*z+mvp[12],
    py=mvp[1]*x+mvp[5]*y+mvp[9]*z+mvp[13],
    pz=mvp[2]*x+mvp[6]*y+mvp[10]*z+mvp[14],
    pw=mvp[3]*x+mvp[7]*y+mvp[11]*z+mvp[15];
  if(!Number.isFinite(pw)||pw<=0)return null;
  const a=px/pw,b=py/pw,c=pz/pw;
  if(![a,b,c].every(Number.isFinite))return null;
  return {x:(a+1)*w/2,y:(1-b)*h/2,depth:c,inside:c>=-1.00001&&c<=1.00001}
}
function fvMetricScale(span){
  const a=Math.abs(span);
  return a>0&&a<1e-3?{factor:1e6,unit:'µm'}:a>0&&a<.1?{factor:1000,unit:'mm'}:{factor:1,unit:'m'}
}
function fvMetricLabel(value,scale){
  const n=value*scale.factor;return Number.isFinite(n)?Number(n.toPrecision(15)).toLocaleString('en-US',{maximumFractionDigits:10}):'—'
}
// Shared projected-axis label packing, using CSS-pixel-scaled glyphs.
function fvAxisLabelLayout(candidates,width,height,scale=1){
  const used=[],out=[],font=11*scale,pad=4*scale;
  const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  for(const c of candidates.slice().sort((a,b)=>b.priority-a.priority||a.axis-b.axis||a.tick-b.tick)){
    if(!c.p?.inside||!Number.isFinite(c.p.x)||!Number.isFinite(c.p.y))continue;
    const w=Math.max(font*2,c.label.length*font*.68)+pad*2,h=font*1.45+pad,g=8*scale;
    const offsets=[[g,-h-g],[-w-g,-h-g],[g,g],[-w-g,g],[g,-h/2],[-w-g,-h/2],[0,-h-3*g],[0,3*g]];
    for(const [dx,dy] of offsets.slice(0,c.priority>=2?8:4)){
      const box={x:c.p.x+dx,y:c.p.y+dy,w,h};
      if(box.x<pad||box.y<pad||box.x+w>width-pad||box.y+h>height-pad||used.some(b=>overlap(box,b)))continue;
      used.push(box);out.push({...c,box,font,pad});break
    }
  }return out
}
function fvPhysicalAxesMarkup(bounds,mvp,w,h,cssWidth=w){
  if(!bounds||!(w>0&&h>0))return '';
  const scale=Math.max(1,Math.min(2,w/Math.max(1,cssWidth))),span=bounds.max.map((v,i)=>v-bounds.min[i]),project=p=>fvProjectWorld(p,mvp,w,h);
  const line=(a,b,color,opacity=1,width=1)=>a&&b?'<line x1="'+a.x.toFixed(2)+'" y1="'+a.y.toFixed(2)+'" x2="'+b.x.toFixed(2)+'" y2="'+b.y.toFixed(2)+'" stroke="'+color+'" stroke-opacity="'+opacity+'" stroke-width="'+(width*scale)+'"/>':'';
  const corners=Array.from({length:8},(_,i)=>[0,1,2].map(a=>(i&(1<<a))?bounds.max[a]:bounds.min[a])),screen=corners.map(project),candidates=[];
  let markup='';for(const [a,b] of [[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]])markup+=line(screen[a],screen[b],'#9cb4c9',.3,.8);
  for(let axis=0;axis<3;axis++){
    const color=['#ef5350','#66bb6a','#42a5f5'][axis],u=fvMetricScale(span[axis]),end=bounds.min.map((v,i)=>i===axis?bounds.max[i]:v),a=project(bounds.min),b=project(end);
    markup+=line(a,b,color,1,2);if(!(span[axis]>0)||!a||!b)continue;
    const length=Math.hypot(b.x-a.x,b.y-a.y)/scale,ticks=length>=145?4:length>=78?2:1;
    for(let j=1;j<=ticks;j++){
      const world=bounds.min.map((v,i)=>i===axis?v+span[i]*j/ticks:v),p=project(world);if(!p?.inside)continue;
      markup+='<circle cx="'+p.x.toFixed(2)+'" cy="'+p.y.toFixed(2)+'" r="'+(2.6*scale)+'" fill="'+color+'"/>';
      const label=(j===ticks?['X','Y','Z'][axis]+' ':'')+fvMetricLabel(world[axis],u)+(j===ticks?' '+u.unit:'');
      candidates.push({axis,tick:j,priority:j===ticks?3:1,p,label,color})
    }
  }
  for(const c of fvAxisLabelLayout(candidates,w,h,scale)){
    const b=c.box,x=b.x+c.pad,y=b.y+c.pad+c.font;
    markup+=line(c.p,{x:Math.max(b.x,Math.min(c.p.x,b.x+b.w)),y:Math.max(b.y,Math.min(c.p.y,b.y+b.h))},c.color,.65,.8);
    markup+='<text x="'+x.toFixed(2)+'" y="'+y.toFixed(2)+'" fill="#f7fbff" stroke="#08131f" stroke-width="'+(2.5*scale)+'" paint-order="stroke" font-size="'+c.font+'">'+fvEsc(c.label)+'</text>'
  }return markup
}
function fvMeshVertexNearestAt(meshes,x,y,mvp,width,height,radius=18){
  let best=null,bestD=radius*radius;
  for(const mesh of meshes||[]){
    const points=mesh?.points||[];
    // Measurement picks an actual external surface vertex, not an arbitrary
    // interior point merely overlapping the cursor in 2D projection.
    const surface=mesh?.surfaceEdges?.length?mesh.surfaceEdges:mesh?.surfaceTriangles;
    const vertices=surface?.length?new Set(surface):null;
    const candidates=vertices||Array.from({length:Math.floor(points.length/3)},(_,i)=>i);
    for(const vertex of candidates){
      const i=3*Number(vertex);if(!Number.isSafeInteger(i)||i<0||i+2>=points.length)continue;
      const point=[Number(points[i]),Number(points[i+1]),Number(points[i+2])],
        hit=fvProjectWorld(point,mvp,width,height);
      if(!hit?.inside)continue;
      const d=(hit.x-x)**2+(hit.y-y)**2;
      if(d<=bestD&&(d<bestD||!best||hit.depth<best.hit.depth)){
        best={point,hit};bestD=d
      }
    }
  }
  return best
}
function fvPhysicalDistance(a,b){
  return a?.length===3&&b?.length===3&&[...a,...b].every(Number.isFinite)?
    Math.hypot(...a.map((n,i)=>n-b[i])):NaN
}
/* FOAMLENS_PHYSICAL_3D_SCALE_CORE_END */

function fvLookAt(eye,center,up){
  let zx=eye[0]-center[0],zy=eye[1]-center[1],zz=eye[2]-center[2],zl=Math.hypot(zx,zy,zz)||1;zx/=zl;zy/=zl;zz/=zl;
  let xx=up[1]*zz-up[2]*zy,xy=up[2]*zx-up[0]*zz,xz=up[0]*zy-up[1]*zx,xl=Math.hypot(xx,xy,xz)||1;xx/=xl;xy/=xl;xz/=xl;
  const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
  return new Float32Array([xx,yx,zx,0,xy,yy,zy,0,xz,yz,zz,0,-(xx*eye[0]+xy*eye[1]+xz*eye[2]),-(yx*eye[0]+yy*eye[1]+yz*eye[2]),-(zx*eye[0]+zy*eye[1]+zz*eye[2]),1])
}
function fvCompile(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s)||'Shader compilation failed');return s}
function fvProgram(gl,vs,fs){const p=gl.createProgram();gl.attachShader(p,fvCompile(gl,gl.VERTEX_SHADER,vs));gl.attachShader(p,fvCompile(gl,gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p)||'Shader link failed');return p}
function fvCreateRenderer(canvas){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:true})||canvas.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:true});
  if(!gl)throw new Error(flUi('WebGL is unavailable on this system.','WebGL no está disponible en este sistema.'));
  const program=fvProgram(gl,'attribute vec3 aPos; attribute vec3 aColor; uniform mat4 uMVP; varying vec3 vColor; void main(){vColor=aColor;gl_Position=uMVP*vec4(aPos,1.0);}','precision mediump float; varying vec3 vColor; uniform float uOpacity; void main(){gl_FragColor=vec4(vColor,uOpacity);}');
  return{gl,program,pos:gl.getAttribLocation(program,'aPos'),color:gl.getAttribLocation(program,'aColor'),mvp:gl.getUniformLocation(program,'uMVP'),opacity:gl.getUniformLocation(program,'uOpacity'),surfacePos:null,surfaceColor:null,surfaceCount:0,faceFieldPos:null,faceFieldColor:null,faceFieldCount:0,boundaryFieldPos:null,boundaryFieldColor:null,boundaryFieldCount:0,edgePos:null,edgeColor:null,edgeCount:0,slicePos:null,sliceColor:null,sliceCount:0,isoPos:null,isoColor:null,isoCount:0,vectorPos:null,vectorColor:null,vectorCount:0,linePos:null,lineColor:null,lineCount:0,probePos:null,probeColor:null,probeCount:0}
}
function fvUploadBuffer(r,key,data,usage){
  const gl=r.gl;
  // Keep only bounded lightweight transparent source arrays for WebGL
  // transparency order; large simulations use the documented fallback.
  const isTransparentSource=['surfacePos','surfaceColor','faceFieldPos','faceFieldColor',
    'boundaryFieldPos','boundaryFieldColor','slicePos','sliceColor',
    'isoPos','isoColor'].includes(key);
  const boundedCpu=isTransparentSource&&data?.length<=FV_TRANSPARENT_TRIANGLE_LIMIT*9?data:null;
  const previous=r[key];
  const b=gl.createBuffer();if(!b)throw new Error('Field View WebGL buffer allocation failed');
  try{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,usage||gl.STATIC_DRAW)}
  catch(error){try{gl.deleteBuffer(b)}catch{}throw error}
  r[key]=b;
  // Match the CPU-visible scientific colors to the GPU buffer only AFTER the
  // replacement upload succeeds; failed uploads retain the valid old pair.
  if(isTransparentSource)(r.transparentCpu||(r.transparentCpu={}))[key]=boundedCpu;
  if(previous)gl.deleteBuffer(previous)
}
function fvBuildSurfaceBuffers(mesh){
  const tri=mesh.surfaceTriangles||[],pts=mesh.points||[],pos=new Float32Array(tri.length*3);
  for(let v=0;v<tri.length;v++){const pi=tri[v];pos[3*v]=Number(pts[3*pi])||0;pos[3*v+1]=Number(pts[3*pi+1])||0;pos[3*v+2]=Number(pts[3*pi+2])||0}
  const edges=mesh.surfaceEdges||[],ep=new Float32Array(edges.length*3);
  for(let i=0;i<edges.length;i++){const pi=edges[i];ep[3*i]=Number(pts[3*pi])||0;ep[3*i+1]=Number(pts[3*pi+1])||0;ep[3*i+2]=Number(pts[3*pi+2])||0}
  return{surfacePositions:pos,edgePositions:ep}
}
function fvSurfaceColors(mesh,values,min,max,palette){
  const owners=mesh.surfaceOwners||[],out=new Float32Array(owners.length*9),colors=new Map();
  for(let ti=0;ti<owners.length;ti++){const rgb=fvIndexedFrameColor(owners[ti],values,min,max,palette,colors);for(let v=0;v<3;v++){const base=(ti*3+v)*3;out[base]=rgb[0];out[base+1]=rgb[1];out[base+2]=rgb[2]}}
  return out
}
function fvPointSurfaceColors(mesh,values,min,max,palette){
  const tri=mesh?.surfaceTriangles||[],out=new Float32Array(tri.length*3),colors=new Map();
  for(let v=0;v<tri.length;v++){const rgb=fvIndexedFrameColor(tri[v],values,min,max,palette,colors);out[3*v]=rgb[0];out[3*v+1]=rgb[1];out[3*v+2]=rgb[2]}
  return out
}
// A rendered OpenFOAM cell, mesh vertex or internal face is shared by many
// triangles. Map its color once per *field-array/range/palette invocation*,
// not once per triangle. Discard the memo after the frame so a new measured
// field, range, component or palette can never inherit stale scientific color.
// Clear after a bounded number of distinct indices to avoid an unbounded
// color table for multi-million-element meshes.
function fvIndexedFrameColor(index,values,min,max,palette,colors){
  if(colors.has(index))return colors.get(index);
  const rgb=fvColorMap(values?.[index],min,max,palette);
  if(colors.size>=8192)colors.clear();
  colors.set(index,rgb);
  return rgb
}
function fvBuildInternalFaceBuffers(mesh){
  const pts=mesh?.points||[],positions=[],triangleFaces=[],n=Math.max(0,Number(mesh?.internalFaceCount)||0);
  for(let fi=0;fi<n;fi++){const face=fvMeshFacePoints(mesh,fi);if(face.length<3)continue;const p0=face[0];for(let j=1;j<face.length-1;j++){for(const pi of [p0,face[j],face[j+1]])positions.push(Number(pts[3*pi])||0,Number(pts[3*pi+1])||0,Number(pts[3*pi+2])||0);triangleFaces.push(fi)}}
  return{positions:new Float32Array(positions),triangleFaces}
}
function fvInternalFaceColors(triangleFaces,values,min,max,palette){
  const out=new Float32Array((triangleFaces?.length||0)*9),colors=new Map();
  for(let ti=0;ti<(triangleFaces?.length||0);ti++){const rgb=fvIndexedFrameColor(triangleFaces[ti],values,min,max,palette,colors);for(let v=0;v<3;v++){const b=(ti*3+v)*3;out[b]=rgb[0];out[b+1]=rgb[1];out[b+2]=rgb[2]}}
  return out
}
function fvAssociationLabel(storage){
  return storage==='surface'?flUi('Face (internalField)','Cara (internalField)'):storage==='point'?flUi('Point','Punto'):flUi('Cell','Celda')
}
function fvAssociationCount(mesh,storage){
  return storage==='surface'?Number(mesh?.internalFaceCount)||0:storage==='point'?Number(mesh?.pointCount)||0:Number(mesh?.cellCount)||0
}
function fvSyncAssociationControls(storage){
  const interior=String(storage||'volume')!=='surface';
  for(const id of ['fvSlice','fvSliceAxis','fvSlicePosition','fvSliceOpacity','fvIso','fvIsoValue','fvIsoOpacity','fvIsoMidrange']){const e=document.getElementById(id);if(e)e.disabled=!interior}
  if(!interior){
    const slice=document.getElementById('fvSlice');if(slice)slice.checked=false;
    const iso=document.getElementById('fvIso');if(iso)iso.checked=false;
    const r=fvState.renderer;if(r){r.sliceCount=0;r.isoCount=0}
    fvState.sliceGeometry=null;fvState.isoGeometry=null
  }
}
function fvConstantColors(vertexCount,rgb){const out=new Float32Array(vertexCount*3);for(let i=0;i<vertexCount;i++){out[3*i]=rgb[0];out[3*i+1]=rgb[1];out[3*i+2]=rgb[2]}return out}
function fvCameraFitCurrent(){
  if(fvRegionFitCamera())return;
  const c=fvCase(),primary=document.getElementById('fvRegion')?.value||'';
  if(c&&!fvRegionChoice(c,primary).visible)return;
  const m=fvState.mesh;if(!m)return;
  // The single-region fallback must meet the SAME physical bounds contract as
  // multi-region fit; otherwise an overflowed union re-poisons a valid camera.
  const bounds=fvRegionUnionBounds([m]);
  const distance=fvFitDistance(bounds,fvState.camera,document.getElementById('fvCanvas'));
  if(!bounds||!bounds.center.every(Number.isFinite)||
    !Number.isFinite(distance)||!(distance>0))return;
  fvState.camera.target=bounds.center;fvState.camera.distance=distance;fvRender()
}
function fvCameraPreset(name){
  const presets={
    front:[0,0],back:[Math.PI,0],right:[Math.PI/2,0],left:[-Math.PI/2,0],
    top:[0,Math.PI/2-1e-4],bottom:[0,-Math.PI/2+1e-4],iso:[.72,.42]
  },p=presets[String(name||'').toLowerCase()];if(!p)return;
  fvState.camera.yaw=p[0];fvState.camera.pitch=p[1];
  // Keep all seven viewport and Ribbon presets visibly in sync.
  const active=String(name).toLowerCase();
  document.querySelectorAll('[data-fv-view]').forEach(b=>{
    const selected=b.dataset.fvView===active;
    b.classList.toggle('active',selected);b.setAttribute('aria-pressed',selected?'true':'false')
  });
  for(const [suffix,preset] of [['Iso','iso'],['Front','front'],['Back','back'],['Left','left'],['Right','right'],['Top','top'],['Bottom','bottom']]){
    for(const prefix of ['flRaQuick','flRaCamera']){
      const button=document.getElementById(prefix+suffix);
      if(!button)continue;
      const selected=preset===active;button.classList.toggle('active',selected);
      button.setAttribute('aria-pressed',selected?'true':'false')
    }
  }
  fvCameraFitCurrent()
}
function fvCameraReset(){fvCameraPreset('iso')}
function fvCameraBasis(camera=fvState.camera){
  const c=camera||fvState.camera,cp=Math.cos(c.pitch),z=[cp*Math.sin(c.yaw),Math.sin(c.pitch),cp*Math.cos(c.yaw)];
  const upRef=Math.abs(z[1])>.995?[0,0,z[1]>0?-1:1]:[0,1,0];
  let right=[upRef[1]*z[2]-upRef[2]*z[1],upRef[2]*z[0]-upRef[0]*z[2],upRef[0]*z[1]-upRef[1]*z[0]],rl=Math.hypot(...right)||1;right=right.map(v=>v/rl);
  let up=[z[1]*right[2]-z[2]*right[1],z[2]*right[0]-z[0]*right[2],z[0]*right[1]-z[1]*right[0]],ul=Math.hypot(...up)||1;up=up.map(v=>v/ul);
  return{z,right,up,upRef}
}
function fvCameraPanPixels(dx,dy,canvas){
  const c=fvState.camera,b=fvCameraBasis(c),scale=Math.max(1e-12,c.distance)*2*Math.tan(Math.PI/8)/Math.max(80,Number(canvas?.clientHeight)||500);
  for(let a=0;a<3;a++)c.target[a]+=(-Number(dx)*b.right[a]+Number(dy)*b.up[a])*scale;fvRender()
}
function fvCameraZoomFactor(factor){
  factor=Number(factor);if(!(factor>0))return;fvState.camera.distance=Math.max(1e-10,fvState.camera.distance*factor);fvRender()
}
function fvUpdateAxisGizmo(){
  const root=document.getElementById('fvAxisGizmo');if(!root)return;const b=fvCameraBasis(),axes={x:[1,0,0],y:[0,1,0],z:[0,0,1]},cx=40,cy=40,s=27;
  for(const [key,a] of Object.entries(axes)){const sx=a[0]*b.right[0]+a[1]*b.right[1]+a[2]*b.right[2],sy=-(a[0]*b.up[0]+a[1]*b.up[1]+a[2]*b.up[2]),x=cx+s*sx,y=cy+s*sy,line=root.querySelector('[data-axis-line="'+key+'"]'),btn=root.querySelector('[data-axis-button="'+key+'"]');if(line){line.setAttribute('x2',x.toFixed(2));line.setAttribute('y2',y.toFixed(2))}if(btn){btn.style.left=(x-12)+'px';btn.style.top=(y-12)+'px';btn.style.zIndex=String(10+Math.round((a[0]*b.z[0]+a[1]*b.z[1]+a[2]*b.z[2])*4))}}
}
function fvMvp(canvas){
  const c=fvState.camera,d=Math.max(1e-12,c.distance),cp=Math.cos(c.pitch),eye=[c.target[0]+d*cp*Math.sin(c.yaw),c.target[1]+d*Math.sin(c.pitch),c.target[2]+d*cp*Math.cos(c.yaw)],basis=fvCameraBasis(c);
  const near=Math.max(d/10000,1e-10),far=Math.max(d*20,near*100),
    aspect=Math.max(1,canvas.width)/Math.max(1,canvas.height),halfHeight=d*Math.tan(Math.PI/8),
    proj=c.projection==='perspective'?fvPerspective(Math.PI/4,aspect,near,far):
      fvOrtho(-halfHeight*aspect,halfHeight*aspect,-halfHeight,halfHeight,near,far),
    view=fvLookAt(eye,c.target,basis.upRef);return fvMat4Mul(proj,view)
}
function fvBindDraw(r,posBuffer,colorBuffer,count,mode,opacity){
  if(!posBuffer||!colorBuffer||!count)return;const gl=r.gl;gl.bindBuffer(gl.ARRAY_BUFFER,posBuffer);gl.enableVertexAttribArray(r.pos);gl.vertexAttribPointer(r.pos,3,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,colorBuffer);gl.enableVertexAttribArray(r.color);gl.vertexAttribPointer(r.color,3,gl.FLOAT,false,0,0);gl.uniform1f(r.opacity,opacity);gl.drawArrays(mode,0,count)
}
function fvSliceColors(values,range,palette){
  const out=new Float32Array((values?.length||0)*3);for(let i=0;i<(values?.length||0);i++){const rgb=fvColorMap(values[i],range.min,range.max,palette);out[3*i]=rgb[0];out[3*i+1]=rgb[1];out[3*i+2]=rgb[2]}return out
}
function fvUpdateSlice(range=null){
  const r=fvState.renderer,mesh=fvState.mesh,enabled=!!document.getElementById('fvSlice')?.checked;if(!r||!mesh){return}
  if(fvState.fieldStorage==='surface'){r.sliceCount=0;fvState.sliceGeometry=null;const meta=document.getElementById('fvSliceMeta');if(meta)meta.textContent=flUi('Interior Slice is unavailable for face-associated surface fields because FoamLens does not silently reconstruct face data into a volume field.','El Corte interior no está disponible para campos de superficie asociados a caras porque FoamLens no reconstruye silenciosamente datos de cara como campo volumétrico.');fvRender();return}
  if(!enabled||!fvState.fieldValues){r.sliceCount=0;fvState.sliceGeometry=null;const meta=document.getElementById('fvSliceMeta');if(meta)meta.textContent=flUi('Enable the slice to inspect the reconstructed interior field.','Activa el corte para inspeccionar el campo interior reconstruido.');fvRender();return}
  const axis=document.getElementById('fvSliceAxis')?.value||'x',position=Number(document.getElementById('fvSlicePosition')?.value)||0,displayRange=range||fvDisplayRange(fvFiniteRange(fvState.fieldValues)),palette=document.getElementById('fvPalette')?.value||'viridis',pointAssoc=fvState.fieldStorage==='point',geom=pointAssoc?fvBuildPointSliceGeometry(mesh,fvState.fieldValues,axis,position):fvBuildSliceGeometry(mesh,fvState.fieldValues,axis,position);
  fvState.sliceGeometry=geom;fvUploadBuffer(r,'slicePos',geom.positions,r.gl.DYNAMIC_DRAW);fvUploadBuffer(r,'sliceColor',fvSliceColors(geom.values,displayRange,palette),r.gl.DYNAMIC_DRAW);r.sliceCount=geom.positions.length/3;
  const meta=document.getElementById('fvSliceMeta');if(meta)meta.textContent=`${axis.toUpperCase()} = ${fvFmt(geom.coordinate)} · ${geom.triangleCount.toLocaleString()} ${flUi('triangles','triángulos')} · ${pointAssoc?flUi('point-field reconstruction','reconstrucción de campo de puntos'):flUi('cell-centred reconstruction','reconstrucción desde centros de celda')}`;
  fvRender()
}

function fvPhysicalSceneMeshes(){
  const c=fvCase(),primary=document.getElementById('fvRegion')?.value||'',meshes=[];
  if(fvState.mesh&&(!c||fvRegionChoice(c,primary).visible))meshes.push(fvState.mesh);
  for(const [region,layer] of fvRegionScene.layers)
    if(fvRegionScene.choices.get(region)?.visible&&layer?.mesh)meshes.push(layer.mesh);
  return meshes
}
const fvPhysicalMeasure={active:false,points:[]};
function fvPhysicalOverlayRender(canvas){
  const root=document.getElementById('fvPhysicalAxes'),metrics=document.getElementById('fvMeshDimensions'),
    note=document.getElementById('fvMeasureInfo'),dock=document.getElementById('fvSecondaryScaleLegends'),
    title=document.getElementById('fvPrimaryScaleName');
  if(!root)return;
  const bounds=fvRegionUnionBounds(fvPhysicalSceneMeshes()),w=canvas.width,h=canvas.height,
    mvp=fvMvp(canvas),axes=!!document.getElementById('fvShowDimensions')?.checked;
  root.setAttribute('viewBox','0 0 '+w+' '+h);
  const primary=document.getElementById('fvRegion')?.value||'';
  if(title)title.textContent=(primary||flUi('Default region','Región predeterminada'))+' · '+flUi('Primary','Principal');
  if(dock){
    dock.innerHTML=[...fvRegionScene.layers].filter(([region,layer])=>
      fvRegionScene.choices.get(region)?.visible&&layer).map(([region,layer])=>
      '<div class="fvSecondaryScale"><strong>'+fvEsc(region||flUi('Default region','Región predeterminada'))+'</strong>'+
      fvRegionLegendMarkup(layer,fvRegionScene.choices.get(region))+'</div>').join('')
  }
  if(!bounds){
    root.replaceChildren();if(metrics)metrics.textContent=flUi('No valid mesh dimensions','Sin dimensiones de malla válidas');
    if(note)note.textContent=fvPhysicalMeasure.active?flUi('Select a loaded mesh to measure','Selecciona una malla cargada para medir'):'';
    return
  }
  const span=bounds.max.map((x,i)=>x-bounds.min[i]);
  if(metrics){
    metrics.hidden=!axes;
    const lines=['X','Y','Z'].map((label,i)=>{
      const u=fvMetricScale(span[i]);
      return label+': '+fvMetricLabel(bounds.min[i],u)+' → '+fvMetricLabel(bounds.max[i],u)+
        ' '+u.unit+' (Δ'+fvMetricLabel(span[i],u)+' '+u.unit+')'
    });
    metrics.textContent=lines.join('  |  ')+'  ·  '+(fvState.camera.projection==='perspective'?
      flUi('Perspective · lengths from source mesh','Perspectiva · cotas de la malla original'):
      flUi('Orthographic · true aspect ratio','Ortográfica · proporciones reales'))
  }
  let markup='';
  const project=p=>fvProjectWorld(p,mvp,w,h);
  const line=(a,b,stroke,alpha=.75,width=1)=>{
    if(!a||!b)return '';
    return '<line x1="'+a.x.toFixed(2)+'" y1="'+a.y.toFixed(2)+
      '" x2="'+b.x.toFixed(2)+'" y2="'+b.y.toFixed(2)+
      '" stroke="'+stroke+'" stroke-opacity="'+alpha+'" stroke-width="'+width+'"/>'
  };
  if(axes)markup+=fvPhysicalAxesMarkup(bounds,mvp,w,h,canvas.getBoundingClientRect().width);
  if(fvPhysicalMeasure.points.length){
    const a=project(fvPhysicalMeasure.points[0]),b=fvPhysicalMeasure.points[1]?project(fvPhysicalMeasure.points[1]):null;
    markup+=line(a,b,'#ffd166',1,2.4);
    for(const p of [a,b].filter(Boolean))markup+='<circle cx="'+p.x.toFixed(2)+'" cy="'+p.y.toFixed(2)+
      '" r="5.5" stroke="#ffd166" fill="#071420" stroke-width="2"/>';
  }
  if(fvRegionPrimaryVisible()&&typeof window!=='undefined'&&typeof window.FoamLensThermalHotspotMarkup==='function')markup+=window.FoamLensThermalHotspotMarkup(fvState,project,w,h)||'';
  root.innerHTML=markup;
  if(note){
    note.hidden=!fvPhysicalMeasure.active&&!fvPhysicalMeasure.points.length;
    if(fvPhysicalMeasure.points.length===2){
      const d=fvPhysicalDistance(...fvPhysicalMeasure.points),u=fvMetricScale(d);
      note.textContent=flUi('Vertex-to-vertex distance','Distancia entre vértices')+': '+
        fvMetricLabel(d,u)+' '+u.unit+' · '+flUi('Source mesh','Malla original')
    }else if(fvPhysicalMeasure.active){
      note.textContent=fvPhysicalMeasure.points.length?flUi('Select second mesh vertex','Selecciona el segundo vértice'):
        flUi('Click a visible mesh vertex, then a second one','Selecciona dos vértices visibles de la malla')
    }else note.textContent=''
  }
}
function fvMeasurePick(e,canvas){
  const rect=canvas.getBoundingClientRect(),w=canvas.width,h=canvas.height;
  if(!(rect.width>0&&rect.height>0))return;
  const hit=fvMeshVertexNearestAt(fvPhysicalSceneMeshes(),(e.clientX-rect.left)*w/rect.width,
    (e.clientY-rect.top)*h/rect.height,fvMvp(canvas),w,h,
    18*w/rect.width);
  if(!hit){const info=document.getElementById('fvMeasureInfo');
    if(info)info.textContent=flUi('No mesh vertex within 18 px · zoom closer','No hay vértice a menos de 18 px · acerca la vista');
    return}
  if(fvPhysicalMeasure.points.length>=2)fvPhysicalMeasure.points=[];
  fvPhysicalMeasure.points.push(hit.point);
  fvRender()
}
function fvSetPhysicalProjection(name){
  if(!['orthographic','perspective'].includes(name))return;
  fvState.camera.projection=name;
  for(const key of ['orthographic','perspective'])
    document.getElementById('fvProjection'+(key==='orthographic'?'Ortho':'Perspective'))?.classList.toggle('active',key===name);
  fvCameraFitCurrent()
}

function fvRender(exportSize=null){
  // A playback frame is presented only after its real multi-region payload
  // is complete, preventing blank/half-painted intermediate OpenFOAM times.
  if((fvState._fvFrameHold||fvState._fvGroupHold)&&!exportSize)return;
  const r=fvState.renderer,canvas=document.getElementById('fvCanvas');if(!r||!canvas)return;const gl=r.gl,rect=canvas.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1),forced=exportSize&&Number(exportSize.width)>1&&Number(exportSize.height)>1,w=forced?Math.round(Number(exportSize.width)):Math.max(2,Math.round(rect.width*dpr)),h=forced?Math.round(Number(exportSize.height)):Math.max(2,Math.round(rect.height*dpr));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  // A missing measured OpenFOAM source must not redraw buffers belonging
  // to the previous case/time. Active frame holds above prevent flicker
  // while the NEXT valid physical timestep is still loading.
  if(!fvState.mesh||!fvState.fieldValues){
    const axes=document.getElementById('fvPhysicalAxes'),
      dimensions=document.getElementById('fvMeshDimensions'),
      secondary=document.getElementById('fvSecondaryScaleLegends');
    if(axes)axes.replaceChildren();
    if(dimensions){dimensions.textContent='';dimensions.hidden=true}
    if(secondary)secondary.innerHTML='';
    if(typeof window!=='undefined')window.FoamLensSpatialOverlayDraw?.('A',fvState,canvas,null,false);
    return
  }
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(r.program);gl.uniformMatrix4fv(r.mvp,false,fvMvp(canvas));
  const primaryVisible=fvRegionPrimaryVisible(),showSurface=primaryVisible&&document.getElementById('fvSurface')?.checked!==false,showEdges=primaryVisible&&document.getElementById('fvEdges')?.checked!==false,showSlice=primaryVisible&&!!document.getElementById('fvSlice')?.checked,showIso=primaryVisible&&!!document.getElementById('fvIso')?.checked,opacity=fvClamp(document.getElementById('fvOpacity')?.value??.92,.05,1),sliceOpacity=fvClamp(document.getElementById('fvSliceOpacity')?.value??.96,.05,1),isoOpacity=fvClamp(document.getElementById('fvIsoOpacity')?.value??.88,.05,1),interiorActive=showSlice||showIso;
  // One shared WebGL scene: write opaque physical geometry to depth first,
  // then composite transparent primary/secondary regions back-to-front.
  // This preserves the primary mesh's real field association and GPU buffers.
  const drawPrimarySurface=pass=>{
    if(!primaryVisible)return;
    const draw=(pos,col,count,mode,alpha)=>{
      if((pass==='opaque')!==fvSurfaceDepthWritable(alpha))return;
      gl.depthFunc(gl.LEQUAL);gl.depthMask(fvSurfaceDepthWritable(alpha));
      fvBindDraw(r,pos,col,count,mode,alpha);gl.depthMask(true)
    };
    if(showSurface){
      const faceAssoc=fvState.fieldStorage==='surface';
      const shellAlpha=faceAssoc?Math.min(opacity,.16):(interiorActive?Math.min(opacity,.28):opacity);
      draw(r.surfacePos,r.surfaceColor,r.surfaceCount,gl.TRIANGLES,shellAlpha);
      // Only real, explicitly measured internal and boundary faces receive
      // colors. Neutral shell geometry is never mistaken for measured values.
      if(faceAssoc){
        draw(r.faceFieldPos,r.faceFieldColor,r.faceFieldCount,gl.TRIANGLES,opacity);
        draw(r.boundaryFieldPos,r.boundaryFieldColor,r.boundaryFieldCount,gl.TRIANGLES,opacity)
      }
    }
    if(showSlice)draw(r.slicePos,r.sliceColor,r.sliceCount,gl.TRIANGLES,sliceOpacity);
    if(showIso)draw(r.isoPos,r.isoColor,r.isoCount,gl.TRIANGLES,isoOpacity)
  };
  drawPrimarySurface('opaque');
  fvRegionRenderLayers('opaque');
  const transparentOptions={primaryVisible,showSurface,showSlice,showIso,
    opacity,sliceOpacity,isoOpacity,interiorActive};
  // Mode diagnostics must describe THIS rendered frame, not the previous one.
  // Short-circuiting on successful OIT skips the sorted renderer entirely.
  r.transparentBatchLastActive=false;
  const weightedOit=fvDrawWeightedOit(r,transparentOptions);
  const triangleSorted=weightedOit||fvDrawGlobalTransparentTriangles(r,transparentOptions);
  fvRegionRenderLayers('transparent',triangleSorted?null:()=>drawPrimarySurface('transparent'),
    {skipTransparentTriangles:triangleSorted});
  // Overlay annotations after the actual physical region composite.
  // These must remain non-occluding and should not establish fake depths.
  gl.depthMask(false);gl.depthFunc(gl.LEQUAL);
  if(showEdges)fvBindDraw(r,r.edgePos,r.edgeColor,r.edgeCount,gl.LINES,Math.min(1,opacity+.08));
  if(primaryVisible&&document.getElementById('fvVectors')?.checked)fvBindDraw(r,r.vectorPos,r.vectorColor,r.vectorCount,gl.LINES,1);
  if(primaryVisible&&document.getElementById('fvStreamlines')?.checked)fvBindDraw(r,r.linePos,r.lineColor,r.lineCount,gl.LINES,1);
  gl.depthMask(true);
  // A pin may belong to any physical region, including a mold behind an
  // enclosing translucent shell. Draw its scientific marker after ALL regions.
  if(r.probeCount){gl.depthFunc(gl.ALWAYS);gl.depthMask(false);fvBindDraw(r,r.probePos,r.probeColor,r.probeCount,gl.LINES,1);gl.depthMask(true);gl.depthFunc(gl.LEQUAL)}
  fvUpdateAxisGizmo();fvPhysicalOverlayRender(canvas);
  if(!exportSize&&typeof window!=='undefined')window.FoamLensSpatialOverlayDraw?.('A',fvState,canvas,fvMvp(canvas),primaryVisible)
}
function fvUpdateMeshBuffers(mesh,resetCamera=true){
  const canvas=document.getElementById('fvCanvas');if(!fvState.renderer)fvState.renderer=fvCreateRenderer(canvas);const r=fvState.renderer,b=fvBuildSurfaceBuffers(mesh),fb=fvBuildInternalFaceBuffers(mesh);mesh._internalTriangleFaces=fb.triangleFaces;
  fvUploadBuffer(r,'surfacePos',b.surfacePositions);r.surfaceCount=b.surfacePositions.length/3;fvUploadBuffer(r,'faceFieldPos',fb.positions);r.faceFieldCount=0;fvUploadBuffer(r,'edgePos',b.edgePositions);r.edgeCount=b.edgePositions.length/3;
  fvUploadBuffer(r,'edgeColor',fvConstantColors(r.edgeCount,[.12,.16,.22]));fvUploadBuffer(r,'surfaceColor',fvConstantColors(r.surfaceCount,[.4,.55,.7]));r.sliceCount=0;r.isoCount=0;r.probeCount=0;fvState.sliceGeometry=null;fvState.isoGeometry=null;if(typeof fpClear==='function')fpClear();
  fvState.spatialHash=fvBuildSpatialHash(mesh.cellCenters,mesh.boundsMin,mesh.boundsMax,mesh.cellCount);if(resetCamera)fvCameraReset();else fvRender()
}
function fvUpdateSurfaceColors(values,range,storage=fvState.fieldStorage){
  const r=fvState.renderer,m=fvState.mesh;if(!r||!m||!range?.valid&&!(Number.isFinite(range?.min)&&Number.isFinite(range?.max)))return;const palette=document.getElementById('fvPalette')?.value||'viridis';
  r.faceFieldCount=0;
  if(storage==='point'){
    fvUploadBuffer(r,'surfaceColor',fvPointSurfaceColors(m,values,range.min,range.max,palette),r.gl.DYNAMIC_DRAW)
  }else if(storage==='surface'){
    fvUploadBuffer(r,'surfaceColor',fvConstantColors(r.surfaceCount,[.32,.38,.46]),r.gl.DYNAMIC_DRAW);
    const triFaces=m._internalTriangleFaces||[];fvUploadBuffer(r,'faceFieldColor',fvInternalFaceColors(triFaces,values,range.min,range.max,palette),r.gl.DYNAMIC_DRAW);r.faceFieldCount=triFaces.length*3;
    if(typeof fvUpdateExplicitBoundaryBuffers==='function')fvUpdateExplicitBoundaryBuffers(range,palette)
  }else{
    fvUploadBuffer(r,'surfaceColor',fvSurfaceColors(m,values,range.min,range.max,palette),r.gl.DYNAMIC_DRAW)
  }
  r.photoPaint={mesh:m,values,range:{valid:true,min:range.min,max:range.max},palette};
  fvRender()
}
function fvSetStatus(text,error=false){const el=document.getElementById('fvStatus');if(!el)return;if(error&&typeof flSetIssue==='function'){flSetIssue(el,text,{view:'Field View',field:document.getElementById('fvField')?.value||'',region:document.getElementById('fvRegion')?.value||'',time:Number(document.getElementById('fvTime')?.textContent)});return}if(typeof flClearIssue==='function')flClearIssue(el);el.textContent=String(text||'');el.classList.toggle('error',!!error)}
function fvSetStats(mesh,range,parsed){
  const e=document.getElementById('fvStats');if(!e)return;const unit=parsed?.dimensions&&typeof pmUnitFromDimensions==='function'?pmUnitFromDimensions(parsed.dimensions):'',delta=Number(range?.max)-Number(range?.min),suffix=unit?' '+fvEsc(unit):'';
  e.innerHTML=`<div><span>${flUi('Cells','Celdas')}</span><b>${Number(mesh?.cellCount||0).toLocaleString()}</b></div><div><span>${flUi('Association','Asociación')}</span><b>${fvEsc(fvAssociationLabel(fvState.fieldStorage))}</b></div><div><span>Min</span><b>${fvFmtRange(range?.min,range)}${suffix}</b></div><div><span>Max</span><b>${fvFmtRange(range?.max,range)}${suffix}</b></div><div><span>Δ</span><b>${fvFmtRange(delta,{min:0,max:Math.abs(delta)})}${suffix}</b></div><div><span>${flUi('Mean','Media')}</span><b>${fvFmtRange(range?.mean,range)}${suffix}</b></div>`
}
function fvLegend(range,parsed){
  const e=document.getElementById('fvLegend');if(!e)return;const unit=parsed?.dimensions&&typeof pmUnitFromDimensions==='function'?pmUnitFromDimensions(parsed.dimensions):'',palette=document.getElementById('fvPalette')?.value||'viridis',uniform=fvRangeUniform(range),mode=fvCurrentRangeMode(),title=fvEsc(parsed?.object||fvState.fieldName||'Field');
  if(uniform){const rgb=fvColorMap(range?.min,range?.min,range?.max,palette).map(v=>Math.round(v*255));e.innerHTML=`<div class="fvLegendTitle">${title}${unit?` <span>[${fvEsc(unit)}]</span>`:''}</div><div class="fvUniformRange"><span class="fvUniformSwatch" style="background:rgb(${rgb.join(',')})"></span><b>${flUi('Uniform field','Campo uniforme')}: ${fvFmtRange(range?.min,range)}</b></div><div class="fvLegendMode">${fvEsc(mode)}</div>`;return}
  e.innerHTML=`<div class="fvLegendTitle">${title}${unit?` <span>[${fvEsc(unit)}]</span>`:''}</div><div class="fvLegendBar" style="background:${fvEsc(fvLegendGradient(palette))}"></div><div class="fvLegendTicks">${fvLegendTick(range?.min,range)}${fvLegendTick(Number(range?.min)/2+Number(range?.max)/2,range)}${fvLegendTick(range?.max,range)}</div><div class="fvLegendMode">${fvEsc(mode)} · Δ ${fvFmtRange(Number(range?.max)-Number(range?.min),{min:0,max:Math.abs(Number(range?.max)-Number(range?.min))})}</div>`
}
function fvPickFieldPart(set){const exact=(set||[]).find(x=>!x.partition);if(exact)return exact;return (set||[]).length===1?set[0]:null}
function fvFieldComponents(group){return group?.kind==='vector'?[{v:'magnitude',t:flUi('Magnitude','Magnitud')},{v:'x',t:'X'},{v:'y',t:'Y'},{v:'z',t:'Z'}]:[{v:'value',t:flUi('Value','Valor')}]}
// Field A/B/C/D and physical region overlays can request the exact same
// measured frame concurrently. The native field and mesh caches already
// coalesce reads, but decoding components and mapping processor partitions
// were still repeated for every viewport. Share *only* in-flight preparations,
// keyed by actual case/field object identity and the entire source selection.
// Nothing persists after settle, so large field arrays cannot accumulate here.
const fvFrameDataInflight=new WeakMap();
async function fvLoadFrameData(c,g,region,time,component,{includeBoundary=true}={}){
  const options={includeBoundary};
  if(!c||typeof c!=='object'||!g||typeof g!=='object')
    return fvLoadFrameDataUncached(c,g,region,time,component,options);
  let groups=fvFrameDataInflight.get(c);
  if(!groups){groups=new WeakMap();fvFrameDataInflight.set(c,groups)}
  let requests=groups.get(g);
  if(!requests){requests=new Map();groups.set(g,requests)}
  const key=JSON.stringify([region,time,component,includeBoundary]);
  let pending=requests.get(key);
  if(!pending){
    pending=fvLoadFrameDataUncached(c,g,region,time,component,options);
    requests.set(key,pending);
    const release=()=>{if(requests.get(key)===pending)requests.delete(key)};
    // Both outcomes remove the promise. Avoid an unobserved rejected promise
    // from .finally(), which would otherwise surface during fast scrubbing.
    pending.then(release,release)
  }
  return pending
}
async function fvLoadFrameDataUncached(c,g,region,time,component,{includeBoundary=true}={}){
  const layout=fvResolveFieldMeshLayout(c,region,g,time);if(!layout.valid)throw new Error(flUi('No safe field/mesh correspondence exists for this timestep: ','No existe una correspondencia campo/malla segura para este timestep: ')+layout.reason);
  const meshInfo=await fvLoadMeshForLayout(c,layout,region,time),mesh=meshInfo.mesh,set=await fvLoadFieldSetCached(c.id,g.name,time,region),storage=String(g.storage||'volume');let parsed,fieldValues,surfaceBoundary=null;
  if(layout.mode==='decomposed'){
    const combined=fvCombinePartitionFieldValues(mesh,set,component,storage);if(!combined.ok)throw new Error(flUi('Decomposed field could not be aligned to its processor meshes: ','El campo descompuesto no pudo alinearse con sus mallas processor: ')+combined.reason);
    parsed=combined.parsed;fieldValues=combined.values;
    if(includeBoundary&&storage==='surface'&&typeof fvLoadDecomposedSurfaceBoundaryValues==='function')surfaceBoundary=await fvLoadDecomposedSurfaceBoundaryValues(g,time,set,component,mesh)
  }else{
    parsed=fvPickFieldPart(set);if(!parsed)throw new Error(flUi('A unique reconstructed field could not be selected.','No se pudo seleccionar un campo reconstruido único.'));
    const expected=fvAssociationCount(mesh,storage),vals=pmComponentValues(parsed,component,expected);if(!vals.ok||vals.values.length!==expected)throw new Error(`${flUi('Field/mesh association-count mismatch','No coincide el número de elementos de la asociación campo/malla')}: ${storage} · ${vals.values.length} vs ${expected}`);
    fieldValues=vals.values;
    if(includeBoundary&&storage==='surface'&&typeof fvLoadSurfaceBoundaryValues==='function')surfaceBoundary=await fvLoadSurfaceBoundaryValues(g,time,parsed,component,mesh)
  }
  const rangeValues=surfaceBoundary?.values?.size?[...fieldValues,...surfaceBoundary.values.values()]:fieldValues,range=fvFiniteRange(rangeValues);if(!range.valid)throw new Error(flUi('The selected field has no finite values.','El campo seleccionado no tiene valores finitos.'));
  return{layout,meshInfo,mesh,set,storage,parsed,fieldValues,surfaceBoundary,range}
}
async function fvComputeGlobalRange(){
  const c=fvCase(),region=document.getElementById('fvRegion')?.value||'',g=fvCurrentFieldGroup(),component=document.getElementById('fvComponent')?.value||'value';if(!c||!g)return null;
  const key=fvRangeKey(c,g,region,component);if(fvState.globalRangeKey===key&&fvState.globalRange?.valid)return fvState.globalRange;const seq=++fvState.globalRangeSeq,times=(g.times||[]).map(Number).filter(Number.isFinite).sort((a,b)=>a-b);let min=Infinity,max=-Infinity,count=0;
  for(let i=0;i<times.length;i++){if(seq!==fvState.globalRangeSeq)return null;const data=await fvLoadFrameData(c,g,region,times[i],component,{includeBoundary:true});min=Math.min(min,data.range.min);max=Math.max(max,data.range.max);count+=data.range.count||0;fvUpdateCacheReadout(flUi('Global range','Rango global')+' '+(i+1)+'/'+times.length);await new Promise(r=>setTimeout(r,0))}
  if(seq!==fvState.globalRangeSeq||!Number.isFinite(min)||!Number.isFinite(max))return null;fvState.globalRange={valid:true,min,max,count};fvState.globalRangeKey=key;fvUpdateCacheReadout();if(fvCurrentRangeMode()==='global'&&fvState.fieldValues){const current=fvFiniteRange(fvState.fieldValues),range=fvDisplayRange(current);fvUpdateSurfaceColors(fvState.fieldValues,range);fvUpdateSlice(range);if(typeof fvUpdateIso==='function')fvUpdateIso(range);fvLegend(range,fvState.fieldParsed)}return fvState.globalRange
}
async function fvLoadFrame(index=null,options={}){
  const c=fvCase(),region=document.getElementById('fvRegion')?.value||'',g=fvCurrentFieldGroup();if(!c||!g)return;if(typeof fpClear==='function')fpClear();
  const times=(g.times||[]).map(fvRegionPhysicalTime).filter(Number.isFinite).sort((a,b)=>a-b),slider=document.getElementById('fvTimeSlider');if(!times.length)throw new Error('Selected OpenFOAM field has no valid physical timestamps.');let i=index==null?Number(slider?.value)||0:Number(index);i=Math.max(0,Math.min(times.length-1,Math.round(i)));if(slider){slider.max=String(Math.max(0,times.length-1));slider.value=String(i)}
  const time=times[i],seq=++fvState.frameSeq,component=document.getElementById('fvComponent')?.value||'value';
  // WebGL keeps displaying the last complete, correctly labeled frame while
  // all original physical regions for the next source time are prepared.
  fvState._fvFrameHold=seq;
  fvSetStatus(`${flUi('Loading','Cargando')} ${g.name} · t=${fvFmt(time)} s…`);
  try{
  const data=await fvLoadFrameData(c,g,region,time,component,{includeBoundary:true});if(seq!==fvState.frameSeq)return;
  const {layout,meshInfo,mesh,storage,parsed,fieldValues,surfaceBoundary,range}=data;
  if(fvState.meshCacheKey!==meshInfo.key||fvState.mesh!==mesh){fvState.mesh=mesh;fvState.meshSnapshot=meshInfo.snapshot;fvState.meshCacheKey=meshInfo.key;fvUpdateMeshBuffers(mesh,!!options.resetCamera)}else fvState.meshSnapshot=meshInfo.snapshot;
  const displayRange=fvDisplayRange(range);fvState.caseId=c.id;fvState.region=region;fvState.fieldName=g.name;fvState.fieldStorage=storage;fvSyncAssociationControls(storage);fvState.time=time;fvState.component=component;fvState.fieldValues=fieldValues;fvState.fieldParsed=parsed;fvState.surfaceBoundary=surfaceBoundary;
  const assoc=document.getElementById('fvAssociation');if(assoc){const coverage=storage==='surface'&&surfaceBoundary?(' · '+surfaceBoundary.explicitFaces.toLocaleString()+'/'+surfaceBoundary.totalFaces.toLocaleString()+' '+flUi('boundary faces with explicit values','caras de frontera con valor explícito')):'',decomp=layout.mode==='decomposed'?(' · '+layout.parts.length+' '+flUi('processor partitions','particiones processor')):'';assoc.textContent=flUi('Association: ','Asociación: ')+fvAssociationLabel(storage)+coverage+decomp}
  // Progressive frame presentation: expose the surface/legend immediately, then build heavier derived geometry.
  fvUpdateSurfaceColors(fieldValues,displayRange,storage);fvSetStats(mesh,range,parsed);fvLegend(displayRange,parsed);const read=document.getElementById('fvTimeReadout');if(read)read.textContent=`t = ${fvFmt(time)} s · ${i+1}/${times.length}${fvMeshStateLabel()?' · '+fvMeshStateLabel():''}`;
  fvSetStatus(`${c.name} · ${region||flUi('default region','región predeterminada')} · ${g.name} · ${fvAssociationLabel(storage)} · t=${fvFmt(time)} s${layout.mode==='decomposed'?' · '+layout.parts.length+' processors':''}${fvMeshStateLabel()?' · '+fvMeshStateLabel():''}`);
  if(!options.scientificExport&&window.FoamLensPerformance?.mode?.()!=='baseline')await new Promise(resolve=>requestAnimationFrame(()=>resolve()));if(seq!==fvState.frameSeq)return;
  fvUpdateSlice(displayRange);if(typeof fvUpdateIso==='function')fvUpdateIso(displayRange);await fvRegionLoadFrame(c,time);if(seq!==fvState.frameSeq)return;
  fvSchedulePrefetch(c,g,region,times,i);fvUpdateStreamlines(time,seq).catch(e=>{if(seq===fvState.frameSeq)fvSetStatus(String(e?.message||e),true)});
  if(fvCurrentRangeMode()==='global'&&(!fvState.globalRange?.valid||fvState.globalRangeKey!==fvRangeKey(c,g,region,component)))fvComputeGlobalRange().catch(e=>fvSetStatus(String(e?.message||e),true))
  }catch(error){
    if(seq===fvState.frameSeq)fvSetStatus(String(error?.message||error),true);
    throw error
  }finally{
    // Never unlock a superseded read; only its newest source owner may
    // advance WebGL from the previous complete physical-time image.
    if(seq===fvState.frameSeq&&fvState._fvFrameHold===seq){
      fvState._fvFrameHold=0;fvRender()
    }
  }
}
function fvVectorPhysicalComponent(raw){
  // Missing OpenFOAM vector coordinates are unknown, NEVER velocity zero.
  // Number(null), Number(false), and Number('') all incorrectly become 0.
  if(typeof raw==='number')return Number.isFinite(raw)?raw:NaN;
  if(typeof raw!=='string'||!(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/).test(raw.trim()))return NaN;
  const value=Number(raw);return Number.isFinite(value)?value:NaN
}
function fvVectorArray(parsed,count){
  if(!parsed?.supported||parsed.kind!=='vector'||!Number.isSafeInteger(count)||count<0)return null;
  if(parsed.uniform){
    const original=parsed.uniformValue;
    if(!(Array.isArray(original)||ArrayBuffer.isView(original))||original.length!==3)return null;
    const v=Array.from(original,fvVectorPhysicalComponent);
    return v.every(Number.isFinite)?Array.from({length:count},()=>v.slice()):null
  }
  if(!Array.isArray(parsed.values)||parsed.values.length!==count)return null;
  const out=[];
  for(const components of parsed.values){
    if(!(Array.isArray(components)||ArrayBuffer.isView(components))||components.length<3)return null;
    const v=Array.from(components).slice(0,3).map(fvVectorPhysicalComponent);
    if(v.length!==3||!v.every(Number.isFinite))return null;
    out.push(v)
  }
  return out
}
function fvBuildLineBuffers(lines,range){
  const positions=[],colors=[],palette='turbo';for(const line of lines||[])for(let i=1;i<line.length;i++){for(const q of [line[i-1],line[i]]){positions.push(...q.p);const rgb=fvColorMap(q.speed,range.min,range.max,palette);colors.push(...rgb)}}
  return{positions:new Float32Array(positions),colors:new Float32Array(colors)}
}
function fvAdaptiveVectorGlyphTarget(mesh){
  const n=Math.max(1,Number(mesh?.cellCount)||Math.floor((mesh?.cellCenters?.length||0)/3));
  return fvClamp(Math.round(Math.sqrt(n)*6),180,1200)
}
function fvVectorGlyphTarget(mesh){
  const raw=document.getElementById('fvVectorResolution')?.value||'adaptive';
  if(raw==='adaptive')return fvAdaptiveVectorGlyphTarget(mesh);
  return fvClamp(Math.round(Number(raw)||300),25,5000)
}
function fvVectorGlyphScale(){
  return fvClamp(Number(document.getElementById('fvVectorScale')?.value)||1,.35,3)
}
function fvNormalizeVectorRoi(mesh,roi=null){
  const full={enabled:false,min:[0,0,0],max:[1,1,1],worldMin:(mesh?.boundsMin||[0,0,0]).slice(),worldMax:(mesh?.boundsMax||[0,0,0]).slice()};
  if(!roi||roi.enabled===false)return full;
  const lo=[],hi=[],worldMin=[],worldMax=[],bmin=mesh?.boundsMin||[0,0,0],bmax=mesh?.boundsMax||[0,0,0];
  for(let k=0;k<3;k++){const a=fvClamp(Number(roi.min?.[k]??0),0,1),b=fvClamp(Number(roi.max?.[k]??1),0,1),mn=Math.min(a,b),mx=Math.max(a,b),span=Number(bmax[k])-Number(bmin[k]);lo.push(mn);hi.push(mx);worldMin.push(Number(bmin[k])+span*mn);worldMax.push(Number(bmin[k])+span*mx)}
  return{enabled:true,min:lo,max:hi,worldMin,worldMax}
}
function fvVectorCellInRoi(mesh,ci,roi=null){
  const r=fvNormalizeVectorRoi(mesh,roi);if(!r.enabled)return true;const c=mesh?.cellCenters||[],x=Number(c[3*ci]),y=Number(c[3*ci+1]),z=Number(c[3*ci+2]);return Number.isFinite(x)&&Number.isFinite(y)&&Number.isFinite(z)&&x>=r.worldMin[0]&&x<=r.worldMax[0]&&y>=r.worldMin[1]&&y<=r.worldMax[1]&&z>=r.worldMin[2]&&z<=r.worldMax[2]
}
function fvVectorRoi(mesh=fvState.mesh){
  const enabled=(document.getElementById('fvVectorRoiMode')?.value||'full')==='box',read=id=>fvClamp(Number(document.getElementById(id)?.value),0,1);
  return fvNormalizeVectorRoi(mesh,{enabled,min:[read('fvVectorRoiXMin'),read('fvVectorRoiYMin'),read('fvVectorRoiZMin')],max:[read('fvVectorRoiXMax'),read('fvVectorRoiYMax'),read('fvVectorRoiZMax')]})
}
function fvVectorLengthMode(){return(document.getElementById('fvVectorLengthMode')?.value||'magnitude')==='normalized'?'normalized':'magnitude'}
function fvVectorEligibleCells(mesh,vectors,roi=null){
  const centers=mesh?.cellCenters||[],total=Math.min(Math.floor(centers.length/3),vectors?.length||0),eligible=[];for(let i=0;i<total;i++)if(fvVectorCellInRoi(mesh,i,roi))eligible.push(i);return eligible
}
function fvSelectVectorGlyphCells(mesh,vectors,target,roi=null){
  const centers=mesh?.cellCenters||[],total=Math.min(Math.floor(centers.length/3),vectors?.length||0),eligible=fvVectorEligibleCells(mesh,vectors,roi);
  const limit=Math.max(0,Math.min(eligible.length,Math.round(target)||1));if(!limit)return[];if(limit>=eligible.length)return eligible;
  const allowed=new Set(eligible),hash=fvState.spatialHash||fvBuildSpatialHash(centers,mesh.boundsMin,mesh.boundsMax,total),picked=[],used=new Set();
  if(hash?.buckets?.size){
    const entries=[...hash.buckets.entries()].sort((a,b)=>String(a[0]).localeCompare(String(b[0]))),bucketCells=[];
    for(const [,indices] of entries){
      let best=-1,bestMag=-Infinity;for(const ci of indices||[]){if(!allowed.has(ci))continue;const v=vectors[ci]||[],mag=Math.hypot(Number(v[0]),Number(v[1]),Number(v[2]));if(Number.isFinite(mag)&&mag>bestMag){best=ci;bestMag=mag}}
      if(best>=0)bucketCells.push(best)
    }
    if(bucketCells.length){const take=Math.min(limit,bucketCells.length),step=bucketCells.length/take;for(let k=0;k<take;k++){const ci=bucketCells[Math.min(bucketCells.length-1,Math.floor((k+.5)*step))];if(!used.has(ci)){used.add(ci);picked.push(ci)}}}
  }
  if(picked.length<limit){const remaining=eligible.filter(ci=>!used.has(ci)),need=limit-picked.length,step=remaining.length/Math.max(1,need);for(let k=0;k<need&&remaining.length;k++){const ci=remaining[Math.min(remaining.length-1,Math.floor((k+.5)*step))];if(!used.has(ci)){used.add(ci);picked.push(ci)}}}
  return picked.slice(0,limit)
}
function fvBuildVectorGlyphBuffers(mesh,vectors,maxGlyphs=260,glyphScale=1,options={}){
  const centers=mesh?.cellCenters||[],count=Math.min(Math.floor(centers.length/3),vectors?.length||0),diag=Math.hypot(mesh.boundsMax[0]-mesh.boundsMin[0],mesh.boundsMax[1]-mesh.boundsMin[1],mesh.boundsMax[2]-mesh.boundsMin[2])||1;
  const mags=new Array(count);for(let i=0;i<count;i++){const v=vectors[i]||[];mags[i]=Math.hypot(Number(v[0]),Number(v[1]),Number(v[2]))}
  const range=fvFiniteRange(mags),positions=[],colors=[],lengths=[],selectedCells=[],roi=fvNormalizeVectorRoi(mesh,options.roi),cells=fvSelectVectorGlyphCells(mesh,vectors,maxGlyphs,roi),scale=fvClamp(Number(glyphScale)||1,.35,3),lengthMode=options.lengthMode==='normalized'?'normalized':'magnitude';
  let glyphCount=0;
  for(const ci of cells){
    const v=vectors[ci]||[],mag=mags[ci];if(!(mag>1e-14)||!v.every(Number.isFinite))continue;
    const u=[v[0]/mag,v[1]/mag,v[2]/mag],relative=range.valid&&range.max>1e-14?fvClamp(mag/range.max,0,1):1,len=diag*(lengthMode==='normalized'?.035:.053*relative)*scale;
    const p=[centers[3*ci],centers[3*ci+1],centers[3*ci+2]],q=[p[0]+u[0]*len,p[1]+u[1]*len,p[2]+u[2]*len];
    const ref=Math.abs(u[2])<.86?[0,0,1]:[0,1,0],cross=[u[1]*ref[2]-u[2]*ref[1],u[2]*ref[0]-u[0]*ref[2],u[0]*ref[1]-u[1]*ref[0]],cl=Math.hypot(...cross)||1,perp=cross.map(x=>x/cl);
    const head=len*.28,wing=len*.11,base=[q[0]-u[0]*head,q[1]-u[1]*head,q[2]-u[2]*head],left=[base[0]+perp[0]*wing,base[1]+perp[1]*wing,base[2]+perp[2]*wing],right=[base[0]-perp[0]*wing,base[1]-perp[1]*wing,base[2]-perp[2]*wing],rgb=fvColorMap(mag,range.min,range.max,'turbo');
    for(const seg of [[p,q],[q,left],[q,right]])for(const point of seg){positions.push(...point);colors.push(...rgb)}
    lengths.push(len);selectedCells.push(ci);glyphCount++
  }
  return{positions:new Float32Array(positions),colors:new Float32Array(colors),range,glyphCount,requested:Math.max(1,Math.round(maxGlyphs)||1),eligibleCount:fvVectorEligibleCells(mesh,vectors,roi).length,selectedCells,lengths,roi,lengthMode}
}
function fvRefreshSeedPatchOptions(mesh=fvState.mesh){
  const sel=document.getElementById('fvSeedPatch');if(!sel)return;const patches=(mesh?.boundaryPatches||[]).filter(p=>!fvIsProcessorPatch(p)),old=sel.value;sel.innerHTML=patches.length?patches.map(p=>'<option value="'+fvEsc(p.name||p.sourceName||'')+'">'+fvEsc(p.name||p.sourceName||'patch')+'</option>').join(''):'<option value="">—</option>';if(patches.some(p=>String(p.name||p.sourceName||'')===old))sel.value=old
}
function fvSyncStreamSeedUi(){
  const mode=document.getElementById('fvSeedMode')?.value||'plane';document.getElementById('fvSeedPatchField')?.classList.toggle('hidden',mode!=='patch');document.getElementById('fvSeedGeometryRow')?.classList.toggle('hidden',mode==='box'||mode==='patch')
}
async function fvUpdateStreamlines(time,seq=fvState.frameSeq){
  const showStreamlines=!!document.getElementById('fvStreamlines')?.checked,showVectors=!!document.getElementById('fvVectors')?.checked,mesh=fvState.mesh,r=fvState.renderer;if(!r||!mesh)return;
  // A source change at the SAME physical time must invalidate an older I/O
  // reply. Frame sequence alone is not a vector-source identity check.
  const vectorRequest=++fvState.vectorLoadSeq;
  fvState.vectorPending=false;fvState.vectorIssue='';
  const clearOverlay=()=>{
    r.lineCount=0;r.vectorCount=0;fvState.vectorValues=null;
    fvState.vectorName='';fvState.vectorTime=NaN;fvState.streamlines=[];
    const vectorMeta=document.getElementById('fvVectorMeta');if(vectorMeta)vectorMeta.textContent='';
    const streamMeta=document.getElementById('fvStreamMeta');if(streamMeta)streamMeta.textContent=''
  };
  if(seq!==fvState.frameSeq)return;
  // Scalar A becomes visible after its own load. If its new U is still
  // streaming, old velocity from another physical time must NOT ride along.
  // Clear derived GPU counts synchronously before any vector I/O await.
  clearOverlay();
  if(!showStreamlines&&!showVectors){fvRender();return}
  const c=fvCase(),region=document.getElementById('fvRegion')?.value||'',g=fvVectorGroup();if(!c||!g){clearOverlay();fvRender();return}
  const vt=fvNearestTime(g.times,time);
  if(!Number.isFinite(vt)||vt!==time){
    clearOverlay();
    const warning=document.getElementById('fvVectorMeta');
    if(warning)warning.textContent=flUi('No cell-vector sample at the displayed physical time',
      'No hay vector de celdas en el tiempo físico mostrado');
    fvRender();return
  }
  try{
  fvState.vectorPending=true;
  const set=await pmLoadFieldSet(c.id,g.name,vt,region);
  if(seq!==fvState.frameSeq||vectorRequest!==fvState.vectorLoadSeq||fvState.mesh!==mesh)return;
  let vectors;
  if(mesh.decomposed){const layout=fvResolveFieldMeshLayout(c,region,g,vt);if(!layout.valid||layout.mode!=='decomposed')throw new Error(flUi('Vector field partitions do not match the decomposed mesh.','Las particiones del campo vectorial no coinciden con la malla descompuesta.'));vectors=fvCombinePartitionVectors(mesh,set)}
  else{const parsed=fvPickFieldPart(set);if(!parsed)throw new Error(flUi('Original cell vector unavailable','Vector original de celdas no disponible'));vectors=fvVectorArray(parsed,mesh.cellCount)}
  if(!vectors||vectors.length!==mesh.cellCount)throw new Error(flUi('The selected vector field does not match the mesh cell count.','El campo vectorial seleccionado no coincide con el número de celdas de la malla.'));
  fvState.vectorValues=vectors;fvState.vectorName=g.name;fvState.vectorTime=vt;

  let glyphs=null;
  if(showVectors){
    const target=fvVectorGlyphTarget(mesh),scale=fvVectorGlyphScale(),lengthMode=fvVectorLengthMode(),roi=fvVectorRoi(mesh);glyphs=fvBuildVectorGlyphBuffers(mesh,vectors,target,scale,{lengthMode,roi});fvUploadBuffer(r,'vectorPos',glyphs.positions,r.gl.DYNAMIC_DRAW);fvUploadBuffer(r,'vectorColor',glyphs.colors,r.gl.DYNAMIC_DRAW);r.vectorCount=glyphs.positions.length/3
  }else r.vectorCount=0;

  let lines=[],seedCount=0,requestedSeeds=0,pointCount=0,mode='plane',direction='both',step=0,maxLength=Infinity;
  if(showStreamlines){
    fvRefreshSeedPatchOptions(mesh);fvSyncStreamSeedUi();mode=document.getElementById('fvSeedMode')?.value||'plane';direction=document.getElementById('fvStreamDirection')?.value||'both';
    const requested=fvClampSeedCount(document.getElementById('fvSeedCount')?.value||16);requestedSeeds=requested;const axis=document.getElementById('fvSeedAxis')?.value||'x',position=Number(document.getElementById('fvSeedPosition')?.value)||.5,patch=document.getElementById('fvSeedPatch')?.value||'',diag=Math.hypot(mesh.boundsMax[0]-mesh.boundsMin[0],mesh.boundsMax[1]-mesh.boundsMin[1],mesh.boundsMax[2]-mesh.boundsMin[2])||1;
    step=diag*Math.max(.0005,Number(document.getElementById('fvStreamStepPct')?.value||.45)/100);const maxSteps=Math.max(10,Math.min(5000,Math.round(Number(document.getElementById('fvStreamMaxSteps')?.value)||300))),maxLengthPct=Math.max(1,Number(document.getElementById('fvStreamMaxLengthPct')?.value)||200);maxLength=diag*maxLengthPct/100;
    const seeds=fvStreamlineSeeds(mesh,{mode,axis,count:requested,position,patch}),streamSampler=fvCreateMeshVectorSampler(mesh,fvState.spatialHash,vectors);seedCount=seeds.length;
    for(const seed of seeds){const line=fvCombineStreamline(seed,fvState.spatialHash,mesh.cellCenters,vectors,mesh.boundsMin,mesh.boundsMax,{direction,step,maxSteps,maxLength,insideTest:p=>fvPointInMesh(mesh,p,fvState.spatialHash),sampleVector:streamSampler});if(line.length>2){lines.push(line);pointCount+=line.length}}
    const speeds=lines.flatMap(l=>l.map(q=>q.speed)),range=fvFiniteRange(speeds),b=fvBuildLineBuffers(lines,range.valid?range:{min:0,max:1});fvUploadBuffer(r,'linePos',b.positions,r.gl.DYNAMIC_DRAW);fvUploadBuffer(r,'lineColor',b.colors,r.gl.DYNAMIC_DRAW);r.lineCount=b.positions.length/3
  }else r.lineCount=0;
  fvState.streamlines=lines;fvRender();
  const vectorMeta=document.getElementById('fvVectorMeta');if(vectorMeta)vectorMeta.textContent=showVectors?((glyphs?.glyphCount||0).toLocaleString()+' '+flUi('vector glyphs','glyphs vectoriales')+' · '+flUi('requested','solicitados')+' '+Number(glyphs?.requested||0).toLocaleString()+' · '+flUi('eligible','elegibles')+' '+Number(glyphs?.eligibleCount||0).toLocaleString()+' · '+(glyphs?.lengthMode==='normalized'?flUi('normalized length','longitud normalizada'):flUi('magnitude-proportional length','longitud proporcional a magnitud'))+' · '+(glyphs?.roi?.enabled?'ROI ['+glyphs.roi.min.map(fvFmt).join(',')+']→['+glyphs.roi.max.map(fvFmt).join(',')+']':flUi('full domain','dominio completo'))+' · '+g.name+' @ '+fvFmt(vt)+' s'):'';
  const streamMeta=document.getElementById('fvStreamMeta');if(streamMeta)streamMeta.textContent=showStreamlines?(flUi('Seeds','Semillas')+' '+seedCount.toLocaleString()+'/'+requestedSeeds.toLocaleString()+' · '+lines.length.toLocaleString()+' '+flUi('streamlines','líneas de corriente')+' · '+pointCount.toLocaleString()+' '+flUi('integration points','puntos de integración')+' · '+mode+' · '+direction+' · '+flUi('step','paso')+' '+fvFmt(step)+' · '+g.name+' @ '+fvFmt(vt)+' s'):''
  }catch(error){
    // A scalar T/phase field is measured and exportable independently of the
    // optional velocity overlay. Never leave old arrows visible at a new time.
    if(seq!==fvState.frameSeq||vectorRequest!==fvState.vectorLoadSeq||fvState.mesh!==mesh)return;
    clearOverlay();
    fvState.vectorIssue=flUi('Vector overlay unavailable: ','Superposición vectorial no disponible: ')+String(error?.message||error);
    const warning=document.getElementById('fvVectorMeta');if(warning)warning.textContent=fvState.vectorIssue;
    fvSetStatus(fvState.vectorIssue,true);
    try{fvRender()}catch{}
  }finally{if(vectorRequest===fvState.vectorLoadSeq)fvState.vectorPending=false}
}
function fvStopPlayback(){fvState.playing=false;if(fvState.timer){clearTimeout(fvState.timer);fvState.timer=null}const b=document.getElementById('fvPlay');if(b)b.textContent='▶ '+flUi('Play','Reproducir')}
function fvSchedulePlayback(){
  fvStopPlayback();fvState.playing=true;const b=document.getElementById('fvPlay');if(b)b.textContent='⏸ '+flUi('Pause','Pausa');
  const tick=async()=>{if(!fvState.playing)return;const s=document.getElementById('fvTimeSlider'),n=Number(s?.max)||0,i=Number(s?.value)||0,next=i>=n?0:i+1;try{await fvLoadFrame(next)}catch(e){fvSetStatus(String(e?.message||e),true);fvStopPlayback();return}if(fvState.playing){const speed=Math.max(.1,Number(document.getElementById('fvSpeed')?.value)||1);fvState.timer=setTimeout(tick,Math.max(40,500/speed))}};tick()
}
function fvInstallCamera(){
  const canvas=document.getElementById('fvCanvas');if(!canvas||canvas.dataset.fvCamera)return;canvas.dataset.fvCamera='1';
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{if(fvPhysicalMeasure.active&&e.button===0){fvMeasurePick(e,canvas);return}canvas.setPointerCapture?.(e.pointerId);const mode=e.button===1||e.button===2?'pan':fvState.interactionMode||'orbit';fvState.drag={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,yaw:fvState.camera.yaw,pitch:fvState.camera.pitch,distance:fvState.camera.distance,mode}});
  canvas.addEventListener('pointermove',e=>{const d=fvState.drag;if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(d.mode==='orbit'){fvState.camera.yaw=d.yaw+dx*.008;fvState.camera.pitch=fvClamp(d.pitch+dy*.008,-Math.PI/2+1e-4,Math.PI/2-1e-4);fvRender()}else if(d.mode==='pan'){fvCameraPanPixels(e.clientX-d.lastX,e.clientY-d.lastY,canvas);d.lastX=e.clientX;d.lastY=e.clientY}else if(d.mode==='zoom'){fvState.camera.distance=Math.max(1e-10,d.distance*Math.exp(dy*.01));fvRender()}});
  const end=()=>{fvState.drag=null};canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
  canvas.addEventListener('wheel',e=>{e.preventDefault();fvCameraZoomFactor(Math.exp(e.deltaY*.001))},{passive:false});canvas.addEventListener('dblclick',fvCameraFitCurrent)
}
function fvRefreshSelectors(preserve=true){
  const caseSel=document.getElementById('fvCase');if(!caseSel)return;const allCases=Array.isArray(cases)?cases:[],oldCase=preserve?caseSel.value:'';
  caseSel.innerHTML=allCases.map(c=>`<option value="${c.id}">${fvEsc(c.name)}${fvCaseViewAvailable(c)?' · 3D ready':''}</option>`).join('');
  if(oldCase&&allCases.some(c=>String(c.id)===oldCase))caseSel.value=oldCase;
  else if(activeContextCaseId!=null&&allCases.some(c=>Number(c.id)===Number(activeContextCaseId)))caseSel.value=String(activeContextCaseId);
  else{const firstReady=allCases.find(fvCaseViewAvailable);if(firstReady)caseSel.value=String(firstReady.id)}
  const c=fvCase(),regionSel=document.getElementById('fvRegion'),oldRegion=preserve?regionSel.value:'',meshRegions=[...new Set(fvMeshes(c).map(g=>String(g.region||'')))],readyRegions=fvReadyRegions(c),regionOptions=readyRegions.length?readyRegions:meshRegions;
  regionSel.innerHTML=regionOptions.length?regionOptions.map(r=>`<option value="${fvEsc(r)}">${fvEsc(r||flUi('Default region','Región predeterminada'))}</option>`).join(''):'<option value="">—</option>';
  if(regionOptions.includes(oldRegion)&&(!readyRegions.length||readyRegions.includes(oldRegion)))regionSel.value=oldRegion;
  else if(activeContextRegion&&regionOptions.includes(activeContextRegion))regionSel.value=activeContextRegion;
  else if(regionOptions.length)regionSel.value=regionOptions[0];
  const region=regionSel.value||'',fieldSel=document.getElementById('fvField'),
    oldField=preserve?(fvState.fieldName||fieldSel.value):'',
    oldAssociation=preserve?String(fieldSel.selectedOptions?.[0]?.dataset?.storage||fvState.fieldStorage||''):'',
    groups=fvFieldGroups(c,region,null,'any').filter(g=>['scalar','vector'].includes(g.kind));
  fieldSel.innerHTML=groups.length?groups.map(g=>`<option value="${fvEsc(g.name)}" data-storage="${fvEsc(g.storage||'')}">${fvEsc(g.name)} · ${fvEsc(g.kind)} · ${fvEsc(fvAssociationLabel(g.storage))}</option>`).join(''):'<option value="">—</option>';
  // Preserve the actual selected OpenFOAM association, not only a duplicate
  // display name. Legacy names without storage may bind only when unique.
  const oldGroup=groups.filter(g=>g.name===oldField),
    choice=[...(fieldSel.options||[])].find(o=>o.value===oldField&&
      (!oldAssociation||String(o.dataset?.storage||'')===oldAssociation));
  if(choice&&(oldAssociation||oldGroup.length===1))choice.selected=true;
  const g=fvCurrentFieldGroup(),comp=document.getElementById('fvComponent'),oldComp=preserve?(fvState.component||comp.value):comp.value;comp.innerHTML=fvFieldComponents(g).map(o=>`<option value="${o.v}">${fvEsc(o.t)}</option>`).join('');if([...comp.options].some(o=>o.value===oldComp))comp.value=oldComp;
  const vectorSel=document.getElementById('fvVector'),oldVector=vectorSel.value,vg=fvFieldGroups(c,region,'vector','volume');vectorSel.innerHTML=vg.length?vg.map(g=>`<option value="${fvEsc(g.name)}">${fvEsc(g.name)}</option>`).join(''):'<option value="">—</option>';if(vg.some(g=>g.name===oldVector))vectorSel.value=oldVector;
  const times=g?.times||[],slider=document.getElementById('fvTimeSlider');slider.max=String(Math.max(0,times.length-1));if(Number(slider.value)>Number(slider.max))slider.value=slider.max;
  const readyCases=allCases.filter(fvCaseViewAvailable);
  fvRegionRefreshList();
  const availability=fvAvailability(c),status=document.getElementById('fvStatus');if(status&&!availability.ready){status.textContent=availability.reason;status.classList.add('error')}
}
async function fvHandleCaseChange(){
  const caseSel=document.getElementById('fvCase'),selectedId=Number(caseSel?.value);if(!Number.isFinite(selectedId))return;
  fvStopPlayback();
  // Invalidate any frame/vector/global-range work belonging to the previous case.
  ++fvState.frameSeq;++fvState.prefetchSeq;++fvState.globalRangeSeq;
  fvState.caseId=selectedId;fvState.region='';fvState.fieldName='';fvState.fieldStorage='volume';fvState.time=NaN;
  fvRegionClearLayers();fvState.fieldValues=null;fvState.fieldParsed=null;fvState.surfaceBoundary=null;fvState.surfaceBoundaryGeometry=null;
  fvState.vectorName='';fvState.vectorValues=null;fvState.vectorTime=NaN;fvState.streamlines=[];fvState.spatialHash=null;fvState.sliceGeometry=null;
  fvState.mesh=null;fvState.meshSnapshot=null;fvState.meshCacheKey='';fvState.globalRange=null;fvState.globalRangeKey='';fvState.videoRangeOverride=null;
  if(typeof fpClear==='function')fpClear();
  // Preserve the case the user explicitly selected, while rebuilding region/field/component choices for that case.
  fvRefreshSelectors(true);
  const region=document.getElementById('fvRegion')?.value||'',field=document.getElementById('fvField')?.value||'';
  fvSetStatus(flUi('Switching 3D case…','Cambiando caso 3D…')+' '+(fvCase()?.name||selectedId));
  await fvLoadSelection();
  if(Number(fvState.caseId)!==selectedId)throw new Error(flUi('3D case switch did not persist.','El cambio de caso 3D no persistió.'));
  const loadedCase=fvCase();
  if(!loadedCase||Number(loadedCase.id)!==selectedId)throw new Error(flUi('3D renderer is not bound to the selected case.','El renderer 3D no está vinculado al caso seleccionado.'));
}
// On an unavailable selected case or a failed active frame load, invalidate
// both A's measured values and its graphics. A superseded asynchronous load
// is not permitted to erase a newer valid user selection.
function fvInvalidateUnavailableSelection(){
  ++fvState.frameSeq;
  fvState._fvFrameHold=0;fvState._fvGroupHold=0;
  fvState.mesh=null;fvState.meshSnapshot=null;fvState.meshCacheKey='';
  fvState.time=NaN;fvState.fieldValues=null;fvState.fieldParsed=null;
  fvState.surfaceBoundary=null;fvState.surfaceBoundaryGeometry=null;
  fvState.vectorValues=null;fvState.vectorTime=NaN;fvState.spatialHash=null;
  fvState.streamlines=[];fvState.sliceGeometry=null;fvState.isoGeometry=null;
  fvState.globalRange=null;fvState.globalRangeKey='';
  fvRegionClearLayers();
  const r=fvState.renderer;
  if(r)for(const key of ['surfaceCount','faceFieldCount','boundaryFieldCount',
      'edgeCount','sliceCount','isoCount','vectorCount','lineCount','probeCount'])r[key]=0;
  const readout=document.getElementById('fvTimeReadout');
  if(readout)readout.textContent='t = —';
  const badge=document.getElementById('fcPrimaryTimeBadge');
  if(badge)badge.textContent='A · —';
  const legend=document.getElementById('fvLegend');
  if(legend)legend.innerHTML='';
  const association=document.getElementById('fvAssociation');
  if(association)association.textContent=flUi('Association: —','Asociación: —');
  fvSetStats(null,null,null);
  fvRender()
}
// Read-only diagnostic from the imported index, not a claim about files on disk.
function fvCaseSourceDiagnosis(c){
  const meshes=c?.meshInventory||[],fields=(c?.discoveryModel?.fields||[]).filter(f=>['volume','surface','point'].includes(String(f?.storage||''))&&['scalar','vector'].includes(String(f?.kind||''))&&Array.isArray(f?.times)&&f.times.length);
  const names=[...new Set([...meshes,...fields].map(x=>String(x.region||'')))],required=['points','faces','owner','neighbour'];
  const rows=names.map(region=>{
    const groups=meshes.filter(m=>String(m.region||'')===region),fg=fields.filter(f=>String(f.region||'')===region),times=[...new Set(fg.flatMap(f=>f.times).filter(t=>typeof t==='number'||typeof t==='string'&&t.trim()).map(Number).filter(Number.isFinite))].sort((a,b)=>a-b);
    const incomplete=groups.filter(g=>!g.complete).map(g=>{const known=g.baseSourcePaths||g.sourcePaths||g.baseFiles||g.files;return{partition:g.partition||'',missing:known?required.filter(k=>!known[k]):null}});
    return{region,meshGroups:groups.length,completeGroups:groups.filter(g=>g.complete).length,fields:fg.length,times,incomplete}
  });
  const summary=(c?.name||flUi('No selected case','Sin caso seleccionado'))+' · '+flUi('Indexed mesh groups: ','Grupos de malla indexados: ')+meshes.length+' · '+flUi('Compatible fields: ','Campos compatibles: ')+fields.length+' · '+fvAvailability(c).reason;
  return{summary,rows}
}
function fvCaseDiagnosisMarkup(c){
  const d=fvCaseSourceDiagnosis(c),availability=fvAvailability(c);
  const mesh=d.rows.some(row=>row.completeGroups>0),fields=d.rows.some(row=>row.fields>0);
  const code=!c?'field-case-missing':!mesh?'field-mesh-missing':!fields?'field-results-missing':!availability.ready?'field-region-mismatch':'field-selection-missing';
  const issue=flIssueDescriptor(availability.reason,{code,analysis:'3D Field',view:'A'});
  return '<div class="smallnote" style="overflow-wrap:anywhere"><b>'+fvEsc(issue.problem)+'</b><div>'+fvEsc(issue.cause)+'</div><div>'+fvEsc(issue.action)+'</div></div><div class="smallnote" style="overflow-wrap:anywhere">'+fvEsc(d.summary)+'</div>'+
    (d.rows.length?d.rows.map(row=>'<div style="margin-top:6px;padding:6px;border:1px solid var(--line);border-radius:6px;overflow-wrap:anywhere"><b>'+fvEsc(row.region||flUi('Default region','Región predeterminada'))+'</b> · '+row.completeGroups+'/'+row.meshGroups+' '+flUi('complete mesh groups','grupos de malla completos')+' · '+row.fields+' '+flUi('fields','campos')+' · '+row.times.length+' '+flUi('saved times','tiempos guardados')+(row.times.length?' ('+fvEsc(String(row.times[0]))+' – '+fvEsc(String(row.times.at(-1)))+' s)':'')+row.incomplete.map(g=>'<div class="smallnote">'+fvEsc(g.partition||'constant/polyMesh')+' · '+fvEsc(g.missing?.length?flUi('Not indexed: ','No indexado: ')+g.missing.join(', '):flUi('Incomplete mesh inventory','Inventario de malla incompleto'))+'</div>').join('')+'</div>').join(''):'<div>'+flUi('No mesh or field regions were indexed.','No se indexaron regiones de malla ni campos.')+'</div>')+
    '<div class="smallnote">'+flUi('Imported index only. Missing index entries do not prove files were deleted. Reimport the case root after external changes.','Solo inventario importado. Una entrada no indexada no demuestra que se borró el archivo. Reimporta la raíz tras cambios externos.')+'</div>'
}
async function fvLoadSelection(){
  fvStopPlayback();fvRefreshSelectors(true);const c=fvCase(),availability=fvAvailability(c),region=document.getElementById('fvRegion')?.value||'',fg=fvCurrentFieldGroup();
  if(!availability.ready||!c||!fg){fvInvalidateUnavailableSelection();const detail=fvCaseSourceDiagnosis(c).summary;fvSetStatus(detail,true);const legend=document.getElementById('fvLegend');if(legend)legend.innerHTML='<div class="fvLegendTitle">'+fvEsc(availability.reason)+'</div>'+fvCaseDiagnosisMarkup(c);fvRender();return false}
  let requestSeq=fvState.frameSeq;
  try{
    fvSetStatus(flUi('Loading mesh and field…','Cargando malla y campo…'));
    fvState.caseId=c.id;fvState.region=region;
    fvState.mesh=null;fvState.meshSnapshot=null;fvState.meshCacheKey='';
    const request=fvLoadFrame(0,{resetCamera:true});
    requestSeq=fvState.frameSeq;
    await request;
    // An older completed read is not success for a newer user selection.
    return requestSeq===fvState.frameSeq&&!!fvState.mesh&&!!fvState.fieldValues
  }catch(error){
    // Only the still-current selected source can clear A's previous frame.
    if(requestSeq===fvState.frameSeq){
      fvInvalidateUnavailableSelection();
      console.error(error);fvSetStatus(String(error?.message||error),true)
    }
    return false
  }
}
function fvSyncComponent(){
  const g=fvCurrentFieldGroup(),comp=document.getElementById('fvComponent'),old=comp.value;comp.innerHTML=fvFieldComponents(g).map(o=>`<option value="${o.v}">${fvEsc(o.t)}</option>`).join('');if([...comp.options].some(o=>o.value===old))comp.value=old;
  const s=document.getElementById('fvTimeSlider');s.max=String(Math.max(0,(g?.times?.length||1)-1));s.value='0';fvState.globalRange=null;fvState.globalRangeKey='';fvLoadFrame(0).catch(e=>fvSetStatus(String(e?.message||e),true))
}
function fvUiHtml(){
  return`<div class="fieldViewControls hidden" id="fieldViewControls">
    <div class="analysisTitle"><strong data-fl-en="3D Field View" data-fl-es="Vista 3D de campos">3D Field View</strong><span class="badge">OpenFOAM polyMesh</span></div>
    <div class="row2"><div class="field"><label data-fl-en="Case" data-fl-es="Caso">Case</label><select id="fvCase"></select></div><div class="field"><label data-fl-en="Region" data-fl-es="Región">Region</label><select id="fvRegion"></select></div></div>
    <div class="row2"><div class="field"><label data-fl-en="Color by" data-fl-es="Colorear por">Color by</label><select id="fvField"></select></div><div class="field"><label data-fl-en="Component" data-fl-es="Componente">Component</label><select id="fvComponent"></select></div></div>
    <div class="smallnote" id="fvAssociation" data-fl-en="Association: —" data-fl-es="Asociación: —">Association: —</div>
    <details class="analysisExt" id="fvMultiRegionPanel" hidden open><summary class="analysisExtHead"><strong data-fl-en="Physical regions · same 3D scene" data-fl-es="Regiones físicas · misma escena 3D">Physical regions · same 3D scene</strong></summary><div class="extSectionBody"><div class="fvToolRow" style="margin-bottom:8px"><button type="button" class="btn tiny" id="fvRegionShowAll" data-fl-en="Show all" data-fl-es="Mostrar todas">Show all</button><button type="button" class="btn tiny" id="fvRegionOnlyPrimary" data-fl-en="Only primary" data-fl-es="Solo principal">Only primary</button></div><div id="fvMultiRegionRows"></div><p class="smallnote" data-fl-en="All mesh regions are enabled by default. Primary region owns probing. Secondary regions use exact physical times or a neutral geometry-only shell; gray is not a fabricated field value." data-fl-es="Todas las regiones están activas por defecto. La región principal controla las sondas. Las regiones secundarias usan tiempos físicos exactos o geometría neutra; el gris no representa valores inventados.">All mesh regions are enabled by default. Primary region owns probing. Secondary regions use exact physical times or a neutral geometry-only shell; gray is not a fabricated field value.</p></div></details>
    <div class="row2"><div class="field"><label data-fl-en="Colormap" data-fl-es="Mapa de color">Colormap</label><select id="fvPalette"><option value="viridis">Viridis</option><option value="turbo">Turbo</option><option value="coolwarm">Cool–warm</option></select></div><div class="field"><label data-fl-en="Color range" data-fl-es="Rango de color">Color range</label><select id="fvRangeMode"><option value="current" data-fl-en="Smart · current frame" data-fl-es="Inteligente · frame actual">Smart · current frame</option><option value="global" data-fl-en="Global · all times" data-fl-es="Global · todos los tiempos">Global · all times</option><option value="manual" data-fl-en="Manual" data-fl-es="Manual">Manual</option></select></div></div>
    <div class="row2 hidden" id="fvManualRange"><div class="field"><label>Min</label><input id="fvRangeMin" type="number" step="any"></div><div class="field"><label>Max</label><input id="fvRangeMax" type="number" step="any"></div></div>
    <div class="fvChecks"><label class="inlineCheck"><input id="fvSurface" type="checkbox" checked> <span data-fl-en="Surface" data-fl-es="Superficie">Surface</span></label><label class="inlineCheck"><input id="fvEdges" type="checkbox" checked> <span data-fl-en="Mesh edges" data-fl-es="Aristas de malla">Mesh edges</span></label></div>
    <div class="row2"><div class="field"><label data-fl-en="Surface opacity" data-fl-es="Opacidad de superficie">Surface opacity</label><input id="fvOpacity" type="range" min=".05" max="1" step=".05" value=".92"></div><div class="field"><label data-fl-en="Frame cache" data-fl-es="Caché de frames">Frame cache</label><select id="fvCacheLimit"><option value="256">256 MB</option><option value="512" selected>512 MB</option><option value="1024">1 GB</option><option value="2048">2 GB</option></select></div></div>
    <div class="fvTimeline"><input id="fvTimeSlider" type="range" min="0" max="0" step="1" value="0"><div class="fvTimelineActions"><button class="btn tiny" id="fvPrev" type="button">‹</button><button class="btn soft" id="fvPlay" type="button">▶ Play</button><button class="btn tiny" id="fvNext" type="button">›</button><select id="fvSpeed"><option value=".25">0.25×</option><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></div><div class="smallnote" id="fvTimeReadout">t = —</div><div class="smallnote" id="fvCacheReadout"></div></div>
    <details class="analysisExt" open><summary class="analysisExtHead"><strong data-fl-en="Interior slice" data-fl-es="Corte interior">Interior slice</strong><span class="badge">polyMesh</span></summary><div class="extSectionBody">
      <div class="fvChecks"><label class="inlineCheck"><input id="fvSlice" type="checkbox"> <span data-fl-en="Show slice" data-fl-es="Mostrar corte">Show slice</span></label></div>
      <div class="row2"><div class="field"><label data-fl-en="Plane normal" data-fl-es="Normal del plano">Plane normal</label><select id="fvSliceAxis"><option value="x">X</option><option value="y">Y</option><option value="z">Z</option></select></div><div class="field"><label data-fl-en="Slice opacity" data-fl-es="Opacidad del corte">Slice opacity</label><input id="fvSliceOpacity" type="range" min=".05" max="1" step=".05" value=".96"></div></div>
      <div class="field"><label data-fl-en="Plane position" data-fl-es="Posición del plano">Plane position</label><input id="fvSlicePosition" type="range" min=".001" max=".999" step=".005" value=".5"></div>
      <div class="smallnote" id="fvSliceMeta" data-fl-en="Values are reconstructed from cell-centred fields using adjacent-cell interpolation and cell tetrahedralization; results are not claimed to be bit-identical to ParaView/VTK." data-fl-es="Los valores se reconstruyen desde campos centrados en celdas mediante interpolación de celdas adyacentes y tetraedrización; no se afirma equivalencia bit a bit con ParaView/VTK.">Values are reconstructed from cell-centred fields using adjacent-cell interpolation and cell tetrahedralization; results are not claimed to be bit-identical to ParaView/VTK.</div>
    </div></details>
    <details class="analysisExt" open><summary class="analysisExtHead"><strong data-fl-en="Vector field visualization" data-fl-es="Visualización de campo vectorial">Vector field visualization</strong><span class="badge">U(x,t)</span></summary><div class="extSectionBody">
      <div class="field"><label data-fl-en="Vector field" data-fl-es="Campo vectorial">Vector field</label><select id="fvVector"></select></div>
      <div class="fvVizToggle"><label class="inlineCheck"><input id="fvVectors" type="checkbox"> <strong data-fl-en="Vectors" data-fl-es="Vectores">Vectors</strong></label></div>
      <div class="fvVizSubpanel hidden" id="fvVectorControls">
        <div class="row2"><div class="field"><label data-fl-en="Vector resolution" data-fl-es="Resolución de vectores">Vector resolution</label><select id="fvVectorResolution"><option value="adaptive" data-fl-en="Adaptive" data-fl-es="Adaptativa">Adaptive</option><option value="150">150 glyphs</option><option value="300">300 glyphs</option><option value="600">600 glyphs</option><option value="1200">1,200 glyphs</option><option value="2400">2,400 glyphs</option></select></div><div class="field"><label data-fl-en="Glyph size" data-fl-es="Tamaño de flecha">Glyph size</label><input id="fvVectorScale" type="range" min=".35" max="3" step=".05" value="1"></div></div>
        <div class="row2"><div class="field"><label data-fl-en="Arrow length" data-fl-es="Longitud de flecha">Arrow length</label><select id="fvVectorLengthMode"><option value="magnitude" data-fl-en="Magnitude proportional" data-fl-es="Proporcional a magnitud">Magnitude proportional</option><option value="normalized" data-fl-en="Normalized / fixed" data-fl-es="Normalizada / fija">Normalized / fixed</option></select></div><div class="field"><label data-fl-en="Sampling region" data-fl-es="Región de muestreo">Sampling region</label><select id="fvVectorRoiMode"><option value="full" data-fl-en="Full domain" data-fl-es="Dominio completo">Full domain</option><option value="box" data-fl-en="Box ROI" data-fl-es="ROI de caja">Box ROI</option></select></div></div>
        <div id="fvVectorRoiControls" class="hidden"><div class="smallnote" data-fl-en="ROI bounds are normalized fractions of the mesh bounds (0–1)." data-fl-es="Los límites ROI son fracciones normalizadas de los límites de la malla (0–1).">ROI bounds are normalized fractions of the mesh bounds (0–1).</div><div class="row2"><div class="field"><label>X min / max</label><div class="row2"><input id="fvVectorRoiXMin" type="number" min="0" max="1" step=".05" value="0"><input id="fvVectorRoiXMax" type="number" min="0" max="1" step=".05" value="1"></div></div><div class="field"><label>Y min / max</label><div class="row2"><input id="fvVectorRoiYMin" type="number" min="0" max="1" step=".05" value="0"><input id="fvVectorRoiYMax" type="number" min="0" max="1" step=".05" value="1"></div></div></div><div class="field"><label>Z min / max</label><div class="row2"><input id="fvVectorRoiZMin" type="number" min="0" max="1" step=".05" value="0"><input id="fvVectorRoiZMax" type="number" min="0" max="1" step=".05" value="1"></div></div></div>
        <div class="smallnote" id="fvVectorMeta" data-fl-en="Vectors are sampled spatially across the cell-centred vector field." data-fl-es="Los vectores se muestrean espacialmente a través del campo vectorial centrado en celdas.">Vectors are sampled spatially across the cell-centred vector field.</div>
      </div>
      <div class="fvVizToggle"><label class="inlineCheck"><input id="fvStreamlines" type="checkbox"> <strong data-fl-en="Streamlines" data-fl-es="Líneas de corriente">Streamlines</strong></label></div>
      <div class="fvVizSubpanel hidden" id="fvStreamlineControls">
        <div class="row2"><div class="field"><label data-fl-en="Seed mode" data-fl-es="Modo de semillas">Seed mode</label><select id="fvSeedMode"><option value="plane">Plane</option><option value="line">Line</option><option value="box">Box / Volume</option><option value="patch">Boundary patch</option></select></div><div class="field"><label data-fl-en="Seed density" data-fl-es="Densidad de semillas">Seed density</label><input id="fvSeedCount" type="number" min="1" max="400" step="1" value="100"></div></div>
        <div class="row2" id="fvSeedGeometryRow"><div class="field"><label data-fl-en="Seed axis" data-fl-es="Eje de semillas">Seed axis</label><select id="fvSeedAxis"><option value="x">X</option><option value="y">Y</option><option value="z">Z</option></select></div><div class="field"><label data-fl-en="Plane / line position" data-fl-es="Posición de plano / línea">Plane / line position</label><input id="fvSeedPosition" type="range" min="0" max="1" step=".01" value=".5"></div></div>
        <div class="field hidden" id="fvSeedPatchField"><label data-fl-en="Boundary patch" data-fl-es="Patch de frontera">Boundary patch</label><select id="fvSeedPatch"></select></div>
        <div class="row2"><div class="field"><label data-fl-en="Integration direction" data-fl-es="Dirección de integración">Integration direction</label><select id="fvStreamDirection"><option value="both">Both</option><option value="forward">Forward</option><option value="backward">Backward</option></select></div><div class="field"><label data-fl-en="Step (% domain diagonal)" data-fl-es="Paso (% diagonal del dominio)">Step (% domain diagonal)</label><input id="fvStreamStepPct" type="number" min=".05" max="5" step=".05" value=".45"></div></div>
        <div class="row2"><div class="field"><label data-fl-en="Max steps / direction" data-fl-es="Máx. pasos / dirección">Max steps / direction</label><input id="fvStreamMaxSteps" type="number" min="10" max="5000" step="10" value="300"></div><div class="field"><label data-fl-en="Max length (% diagonal)" data-fl-es="Longitud máx. (% diagonal)">Max length (% diagonal)</label><input id="fvStreamMaxLengthPct" type="number" min="1" max="1000" step="5" value="200"></div></div>
        <div class="smallnote" id="fvStreamMeta" data-fl-en="Streamlines are integrated from the instantaneous cell-centered vector field." data-fl-es="Las líneas de corriente se integran a partir del campo vectorial instantáneo centrado en celdas.">Streamlines are integrated from the instantaneous cell-centered vector field.</div>
      </div>
      </div>
    </div></details>
    <div class="extStatus" id="fvStatus"></div>
  </div>`
}
function fvPanelHtml(){
  return`<div class="fieldViewPanel" id="fieldViewPanel">
      <div class="fvViewTools" aria-label="3D navigation controls">
        <div class="fvToolRow"><button class="btn tiny active" id="fvOrbitMode" type="button" data-fl-en="Orbit" data-fl-es="Orbitar">Orbit</button><button class="btn tiny" id="fvPanMode" type="button" data-fl-en="Pan" data-fl-es="Desplazar">Pan</button><button class="btn tiny" id="fvZoomMode" type="button">Zoom</button><button class="btn tiny" id="fvFitCamera" type="button" data-fl-en="Fit Model" data-fl-es="Ajustar modelo">Fit Model</button><button class="btn tiny" id="fvResetCamera" type="button" data-fl-en="Reset" data-fl-es="Restablecer">Reset</button></div>
        <div class="fvToolRow fvPhysicalToolbar" aria-label="Dimensional inspection">
          <button class="btn tiny active" id="fvProjectionOrtho" type="button" data-fl-en="True Scale · Ortho" data-fl-es="Escala real · Orto">True Scale · Ortho</button>
          <button class="btn tiny" id="fvProjectionPerspective" type="button" data-fl-en="Perspective" data-fl-es="Perspectiva">Perspective</button>
          <label class="inlineCheck"><input type="checkbox" id="fvShowDimensions" checked> <span data-fl-en="Dimensions" data-fl-es="Cotas">Dimensions</span></label>
          <button class="btn tiny" id="fvMeasureTool" type="button" data-fl-en="Measure" data-fl-es="Medir">Measure</button>
          <button class="btn tiny" id="fvMeasureClear" type="button" data-fl-en="Clear measurement" data-fl-es="Borrar medida">Clear measurement</button>
        </div>
        <details class="fvNavPresets"><summary data-fl-en="Camera views · X/Y/Z" data-fl-es="Vistas de cámara · X/Y/Z">Camera views · X/Y/Z</summary><div class="fvToolRow fvPresetRow" aria-label="Seven physical camera directions"><button class="btn tiny" data-fv-view="front" type="button" title="Front · view from +Z toward −Z" aria-label="Front view from positive Z toward negative Z" data-fl-en="Front · +Z" data-fl-es="Frontal · +Z">Front · +Z</button><button class="btn tiny" data-fv-view="back" type="button" title="Back · view from −Z toward +Z" aria-label="Back view from negative Z toward positive Z" data-fl-en="Back · −Z" data-fl-es="Posterior · −Z">Back · −Z</button><button class="btn tiny" data-fv-view="left" type="button" title="Left · view from −X toward +X" aria-label="Left view from negative X toward positive X" data-fl-en="Left · −X" data-fl-es="Izquierda · −X">Left · −X</button><button class="btn tiny" data-fv-view="right" type="button" title="Right · view from +X toward −X" aria-label="Right view from positive X toward negative X" data-fl-en="Right · +X" data-fl-es="Derecha · +X">Right · +X</button><button class="btn tiny" data-fv-view="top" type="button" title="Top · view from +Y toward −Y" aria-label="Top view from positive Y toward negative Y" data-fl-en="Top · +Y" data-fl-es="Superior · +Y">Top · +Y</button><button class="btn tiny" data-fv-view="bottom" type="button" title="Bottom · view from −Y toward +Y" aria-label="Bottom view from negative Y toward positive Y" data-fl-en="Bottom · −Y" data-fl-es="Inferior · −Y">Bottom · −Y</button><button class="btn tiny" data-fv-view="iso" type="button" title="Isometric · view from +X/+Y/+Z" aria-label="Isometric view from positive X Y and Z" data-fl-en="Isometric · XYZ" data-fl-es="Isométrica · XYZ">Isometric · XYZ</button></div></details>
      </div>
    <div class="fvViewport" id="fvViewport">
      <canvas id="fvCanvas" aria-label="3D OpenFOAM field visualization"></canvas>
      <svg id="fvPhysicalAxes" class="fvPhysicalAxes" role="img" aria-label="Metric axes and mesh bounds from OpenFOAM points"></svg>
      <div id="fvMeshDimensions" class="fvMeshDimensions" aria-live="polite"></div>
      <div id="fvMeasureInfo" class="fvMeasureInfo" aria-live="polite" hidden></div>
      <div class="fvRegionScaleDock" id="fvRegionScaleDock">
        <div class="fvPrimaryScale"><strong id="fvPrimaryScaleName"></strong><div class="fvLegend" id="fvLegend"></div></div>
        <div id="fvSecondaryScaleLegends"></div>
      </div>
      <div class="fvAxisGizmo" id="fvAxisGizmo" aria-label="Interactive XYZ orientation gizmo">
        <svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="3" class="fvGizmoOrigin"/><line x1="40" y1="40" x2="67" y2="40" data-axis-line="x" class="fvAxisLine fvAxisX"/><line x1="40" y1="40" x2="40" y2="13" data-axis-line="y" class="fvAxisLine fvAxisY"/><line x1="40" y1="40" x2="40" y2="67" data-axis-line="z" class="fvAxisLine fvAxisZ"/></svg>
        <button type="button" data-axis-button="x" data-fv-view="right" aria-label="View along positive X">X</button><button type="button" data-axis-button="y" data-fv-view="top" aria-label="View along positive Y">Y</button><button type="button" data-axis-button="z" data-fv-view="front" aria-label="View along positive Z">Z</button>
      </div>
    </div>
    <div class="fvStats" id="fvStats"></div>
    <div class="smallnote fvHelp" data-fl-en="Orbit, pan and zoom remain interactive while frames load. Use the view presets or click X/Y/Z in the orientation gizmo." data-fl-es="Orbitar, desplazar y zoom permanecen interactivos mientras cargan los frames. Usa las vistas predefinidas o haz clic en X/Y/Z del eje de orientación.">Orbit, pan and zoom remain interactive while frames load. Use the view presets or click X/Y/Z in the orientation gizmo.</div>
  </div>`
}
function fvCss(){
  return`.fieldViewPanel{display:none;min-height:560px;padding:12px}.fieldViewPanel.active{display:block}.workspace.fvMode{grid-template-columns:minmax(0,1fr)}.workspace.fvMode #seriesPanel{display:none}.fvViewport{position:relative;min-height:500px;border:1px solid var(--line);border-radius:16px;overflow:hidden;background:radial-gradient(circle at 50% 42%,rgba(40,64,90,.23),rgba(5,13,23,.96) 68%)}#fvCanvas{display:block;width:100%;height:500px;touch-action:none;cursor:grab}#fvCanvas:active{cursor:grabbing}.fvLegend{position:absolute;right:14px;bottom:14px;width:min(240px,42%);padding:10px;border:1px solid var(--line);border-radius:12px;background:color-mix(in srgb,var(--panel) 88%,transparent);backdrop-filter:blur(8px);font-size:10px}.fvPhysicalAxes{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}.fvMeshDimensions,.fvMeasureInfo{position:absolute;left:12px;max-width:calc(100% - 132px);border:1px solid var(--line);border-radius:10px;background:rgba(7,20,34,.86);color:#e9f3ff;backdrop-filter:blur(6px);padding:7px 9px;font:11px/1.45 ui-monospace,monospace;overflow-wrap:anywhere;pointer-events:none}.fvMeshDimensions{top:12px}.fvMeasureInfo{bottom:12px}.fvRegionScaleDock{position:absolute;right:14px;bottom:14px;max-height:calc(100% - 118px);overflow-y:auto;overflow-x:hidden;width:min(245px,43%);display:grid;gap:6px;pointer-events:none}.fvRegionScaleDock .fvLegend{position:static;width:auto;background:none;padding:6px 0 0;border:0;backdrop-filter:none}.fvPrimaryScale,.fvSecondaryScale{padding:9px;border:1px solid var(--line);border-radius:12px;background:rgba(7,20,34,.9);color:#ecf5ff;font-size:10px;overflow-wrap:anywhere}.fvPrimaryScale>strong{display:block;max-width:100%;white-space:normal;overflow-wrap:anywhere;word-break:break-word}.fvPrimaryScale strong,.fvSecondaryScale strong{color:#e9f3ff}.fvSecondaryScale .fvRegionLegendBar{height:10px;border-radius:9px;margin:5px 0}.fvSecondaryScale .fvRegionLegendBounds{display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px 10px;white-space:normal;overflow:visible;overflow-wrap:anywhere}.fvSecondaryScale .fvRegionLegendLabel{color:#abc0d9}.fvPhysicalToolbar{align-items:center}.fvPhysicalToolbar .inlineCheck{margin:0 3px;font-size:10px}.fvRegionScaleDock .fvLegendTicks{color:#c3d6e8}.fvLegendTitle{font-weight:700;margin-bottom:7px;white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere;word-break:break-word;line-height:1.45}.fvLegendTitle span{color:var(--muted);font-weight:500}.fvLegendBar{height:12px;border-radius:999px;background:linear-gradient(90deg,rgb(68,1,84),rgb(59,82,139),rgb(33,145,140),rgb(94,201,98),rgb(253,231,37))}.fvLegendTicks{display:flex;justify-content:space-between;gap:4px;margin-top:5px;color:var(--muted)}.fvLegendTicks>span{min-width:0;white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere;word-break:break-word;line-height:1.45}.fvViewTools{position:static;display:flex;flex-direction:row;gap:7px;align-items:center;justify-content:space-between;flex-wrap:wrap;max-width:100%;margin:0 0 9px;padding:6px 7px;border:1px solid var(--line);border-radius:11px;background:var(--panel2)}.fvViewTools .btn{font-size:10px;min-height:30px;padding:5px 8px}.fvNavPresets{min-width:0}.fvNavPresets[open]{flex:1 0 100%}.fvNavPresets summary{cursor:pointer;font-size:10px;padding:5px 9px;border:1px solid var(--line);border-radius:9px}.fvPresetRow{margin-top:6px}.fvToolRow{display:flex;gap:5px;flex-wrap:wrap}.fvViewTools .btn.active{border-color:var(--accent);background:var(--accentSoft);color:var(--text)}.fvAxisGizmo{position:absolute;right:12px;top:12px;width:80px;height:80px;border:1px solid var(--line);border-radius:14px;background:color-mix(in srgb,var(--panel) 82%,transparent);backdrop-filter:blur(8px)}.fvAxisGizmo svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.fvAxisLine{stroke-width:2.5;stroke-linecap:round}.fvAxisX{stroke:#ef5350}.fvAxisY{stroke:#66bb6a}.fvAxisZ{stroke:#42a5f5}.fvGizmoOrigin{fill:var(--text)}.fvAxisGizmo button{position:absolute;width:24px;height:24px;padding:0;border-radius:50%;border:1px solid var(--line);background:var(--panel2);color:var(--text);font-size:10px;font-weight:900;cursor:pointer}.fvAxisGizmo button[data-axis-button=x]{border-color:#ef5350}.fvAxisGizmo button[data-axis-button=y]{border-color:#66bb6a}.fvAxisGizmo button[data-axis-button=z]{border-color:#42a5f5}.fvUniformRange{display:flex;align-items:center;gap:7px;color:var(--text)}.fvUniformSwatch{width:18px;height:12px;border-radius:999px;border:1px solid var(--line)}.fvLegendMode{margin-top:5px;color:var(--muted);font-size:9px}.fvStats{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;margin-top:10px}.fvStats>div{padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:var(--panel2);min-width:0}.fvStats span{display:block;color:var(--muted);font-size:9px}.fvStats b{display:block;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fvRegionRow{display:grid;grid-template-columns:minmax(100px,1fr) minmax(120px,1.6fr);gap:6px 10px;align-items:center;margin:6px 0;padding:7px;border:1px solid var(--line);border-radius:10px;min-width:0}.fvRegionRow .fvRegionStatus{color:var(--muted);font-size:10px;overflow-wrap:anywhere}.fvRegionRow .fvRegionPaletteLabel{display:flex;align-items:center;gap:6px;font-size:10px;min-width:0}.fvRegionRow .fvRegionPaletteLabel span{flex:1;overflow-wrap:anywhere}.fvRegionRow .fvRegionPaletteLabel select{flex:1;min-width:0}.fvRegionRow .fvRegionLegend{grid-column:1/-1;min-width:0;padding-top:6px;border-top:1px solid var(--line);font-size:10px}.fvRegionRow .fvRegionLegendLabel{color:var(--muted);overflow-wrap:anywhere}.fvRegionRow .fvRegionLegendBar{height:9px;border-radius:5px;margin:5px 0}.fvRegionRow .fvRegionLegendBounds{display:flex;justify-content:space-between;gap:8px;font-variant-numeric:tabular-nums}.fvRegionRow select,.fvRegionRow input[type=range]{width:100%;min-width:0}.fvRegionRow .inlineCheck{overflow-wrap:anywhere}.fvHelp{margin-top:8px}.fvChecks{display:flex;gap:10px;flex-wrap:wrap;margin:8px 0}.fvVizToggle{margin:9px 0 5px;padding:7px 9px;border:1px solid var(--line);border-radius:10px;background:var(--panel2)}.fvVizSubpanel{margin:0 0 10px 12px;padding:9px 10px;border-left:2px solid var(--accent);background:color-mix(in srgb,var(--panel2) 72%,transparent);border-radius:0 10px 10px 0}.fvVizSubpanel.hidden{display:none!important}.fvTimeline{margin:9px 0 12px}.fvTimeline>input[type=range]{width:100%}.fvTimelineActions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:6px}.fvTimelineActions select{width:auto;min-width:72px}.fvStatus.error{color:#d85b65}.fieldViewControls input[type=range]{width:100%}@media(max-width:780px){.fvStats{grid-template-columns:repeat(2,minmax(0,1fr))}.fvViewport,#fvCanvas{min-height:420px;height:420px}.fvLegend{width:min(220px,55%)}}`
}
function fvInstallUi(){
  if(document.getElementById('fieldViewControls')&&document.getElementById('fieldViewPanel'))return true;
  // Field elements have a permanent Field-only origin, independent of Data's
  // catalog, plotting canvas and sidebar. Field Workspace adopts them on entry.
  // No 3D control or viewport may ever be mounted under Data/Load Data.
  let fieldRoot=document.getElementById('flFieldBootstrapHost');
  if(!fieldRoot){
    fieldRoot=document.createElement('div');
    fieldRoot.id='flFieldBootstrapHost';
    fieldRoot.dataset.foamlensOwner='field';
    fieldRoot.hidden=true;
    document.body.appendChild(fieldRoot)
  }
  fieldRoot.insertAdjacentHTML('beforeend',fvUiHtml());
  fieldRoot.insertAdjacentHTML('beforeend',fvPanelHtml());
  const style=document.createElement('style');style.id='fvStyles';style.textContent=fvCss();document.head.appendChild(style);flApplyBilingualText(document);fvInstallCamera();fvRegionInstallEvents();
  document.getElementById('fvCase').onchange=()=>fvHandleCaseChange().catch(e=>{console.error(e);fvSetStatus(String(e?.message||e),true)});document.getElementById('fvRegion').onchange=()=>{fvRegionClearLayers();fvRegionScene.fitPending=true;fvRefreshSelectors(true);fvLoadSelection()};document.getElementById('fvField').onchange=()=>fvSyncComponent();
  document.getElementById('fvComponent').onchange=()=>{fvState.globalRange=null;fvState.globalRangeKey='';fvLoadFrame().catch(e=>fvSetStatus(String(e?.message||e),true))};
  const refreshRange=()=>{if(!fvState.fieldValues)return;const current=fvFiniteRange(fvState.surfaceBoundary?.values?.size?[...fvState.fieldValues,...fvState.surfaceBoundary.values.values()]:fvState.fieldValues),range=fvDisplayRange(current);fvUpdateSurfaceColors(fvState.fieldValues,range);fvUpdateSlice(range);if(typeof fvUpdateIso==='function')fvUpdateIso(range);fvLegend(range,fvState.fieldParsed)};
  document.getElementById('fvPalette').onchange=()=>{refreshRange();fvRegionLoadFrame(fvCase(),fvState.time).catch(e=>console.warn('Multi-region colors:',e))};
  document.getElementById('fvRangeMode').onchange=()=>{fvState.rangeMode=fvCurrentRangeMode();document.getElementById('fvManualRange')?.classList.toggle('hidden',fvState.rangeMode!=='manual');fvState.globalRange=null;fvState.globalRangeKey='';refreshRange();if(fvState.rangeMode==='global')fvComputeGlobalRange().catch(e=>fvSetStatus(String(e?.message||e),true))};
  for(const id of ['fvRangeMin','fvRangeMax'])document.getElementById(id).addEventListener('input',refreshRange);
  document.getElementById('fvCacheLimit').onchange=e=>fvSetCacheLimitMb(e.target.value);
  document.getElementById('fvSurface').onchange=fvRender;document.getElementById('fvEdges').onchange=fvRender;document.getElementById('fvOpacity').oninput=fvRender;
  document.getElementById('fvTimeSlider').oninput=e=>{fvStopPlayback();fvLoadFrame(Number(e.target.value)).catch(err=>fvSetStatus(String(err?.message||err),true))};
  document.getElementById('fvPrev').onclick=()=>{fvStopPlayback();const s=document.getElementById('fvTimeSlider');fvLoadFrame(fvAdvanceIndex(s.value,-1,Number(s.max)+1)).catch(e=>fvSetStatus(String(e?.message||e),true))};
  document.getElementById('fvNext').onclick=()=>{fvStopPlayback();const s=document.getElementById('fvTimeSlider');fvLoadFrame(fvAdvanceIndex(s.value,1,Number(s.max)+1)).catch(e=>fvSetStatus(String(e?.message||e),true))};
  document.getElementById('fvPlay').onclick=()=>fvState.playing?fvStopPlayback():fvSchedulePlayback();document.getElementById('fvResetCamera').onclick=fvCameraReset;document.getElementById('fvFitCamera').onclick=fvCameraFitCurrent;
  document.getElementById('fvProjectionOrtho').onclick=()=>fvSetPhysicalProjection('orthographic');
  document.getElementById('fvProjectionPerspective').onclick=()=>fvSetPhysicalProjection('perspective');
  document.getElementById('fvShowDimensions').onchange=()=>fvRender();
  document.getElementById('fvMeasureTool').onclick=()=>{
    fvPhysicalMeasure.active=!fvPhysicalMeasure.active;
    document.getElementById('fvMeasureTool').classList.toggle('active',fvPhysicalMeasure.active);
    fvState.drag=null;fvRender()
  };
  document.getElementById('fvMeasureClear').onclick=()=>{fvPhysicalMeasure.points=[];fvRender()};
  const setMode=mode=>{fvState.interactionMode=mode;for(const [id,value] of [['fvOrbitMode','orbit'],['fvPanMode','pan'],['fvZoomMode','zoom']])document.getElementById(id)?.classList.toggle('active',value===mode)};
  document.getElementById('fvOrbitMode').onclick=()=>setMode('orbit');document.getElementById('fvPanMode').onclick=()=>setMode('pan');document.getElementById('fvZoomMode').onclick=()=>setMode('zoom');
  document.querySelectorAll('[data-fv-view]').forEach(b=>b.addEventListener('click',()=>fvCameraPreset(b.dataset.fvView)));
  document.getElementById('fvSlice').onchange=()=>fvUpdateSlice();
  document.getElementById('fvSliceAxis').onchange=()=>fvUpdateSlice();
  document.getElementById('fvSlicePosition').oninput=()=>fvUpdateSlice();
  document.getElementById('fvSliceOpacity').oninput=fvRender;
  const syncVectorPanels=()=>{document.getElementById('fvVectorControls')?.classList.toggle('hidden',!document.getElementById('fvVectors')?.checked);document.getElementById('fvStreamlineControls')?.classList.toggle('hidden',!document.getElementById('fvStreamlines')?.checked);document.getElementById('fvVectorRoiControls')?.classList.toggle('hidden',(document.getElementById('fvVectorRoiMode')?.value||'full')!=='box')};
  for(const id of ['fvVectors','fvStreamlines','fvVector','fvVectorResolution','fvVectorScale','fvVectorLengthMode','fvVectorRoiMode','fvVectorRoiXMin','fvVectorRoiXMax','fvVectorRoiYMin','fvVectorRoiYMax','fvVectorRoiZMin','fvVectorRoiZMax','fvSeedMode','fvSeedAxis','fvSeedCount','fvSeedPosition','fvSeedPatch','fvStreamDirection','fvStreamStepPct','fvStreamMaxSteps','fvStreamMaxLengthPct'])document.getElementById(id).addEventListener(['fvVectorScale','fvSeedPosition'].includes(id)?'input':'change',()=>{syncVectorPanels();fvSyncStreamSeedUi();fvUpdateStreamlines(fvState.time).catch(e=>fvSetStatus(String(e?.message||e),true))});
  syncVectorPanels();fvSyncStreamSeedUi();
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>fvRender()).observe(document.getElementById('fvCanvas'));
  const goData=document.getElementById('workspaceGoData'),actions=goData?.parentElement;if(actions&&!document.getElementById('workspaceGoFieldView')){const q=document.createElement('button');q.className='btn';q.id='workspaceGoFieldView';q.type='button';q.setAttribute('data-fl-en','Open 3D Field View');q.setAttribute('data-fl-es','Abrir Vista 3D');q.textContent=flUi('Open 3D Field View','Abrir Vista 3D');q.onclick=()=>{try{setAppMode('field')}catch(e){console.error(e)}};goData.insertAdjacentElement('afterend',q);flApplyBilingualText(q)}
  return true
}
function fvApplyHeader(){
  const pt=document.getElementById('plotTitle');if(pt)pt.textContent=flUi('3D OpenFOAM Field View','Vista 3D de campos OpenFOAM');
  const pi=document.getElementById('plotInfo');if(pi)pi.textContent=flUi('Mesh + transient fields','Malla + campos transitorios')
}
function fvApplyBuildIdentity(){
  const overlay=document.getElementById('versionOverlay');if(!overlay)return;
  for(const block of overlay.querySelectorAll('.detailBlock')){
    const label=String(block.querySelector('span')?.textContent||'').trim().toLowerCase();
    if(label==='version'){const detail=block.querySelector('div');if(detail)detail.textContent='Desktop v'+(typeof flDesktopVersion==='function'?flDesktopVersion():'—')}
  }
}
function fvInstallIntegration(){
  fvApplyBuildIdentity();
  // Default-select a case only when the 3D selector has not yet been populated.
  // Metadata/dataset refreshes must preserve explicit A-case selection, including
  // swaps with the independent B view.
  const mount=()=>{if(!fvInstallUi())return false;fvRefreshSelectors(!!document.getElementById('fvCase')?.options?.length);return true};
  mount();
  if(!document.getElementById('fieldViewPanel')){
    const retry=()=>{if(mount())return;requestAnimationFrame(retry)};requestAnimationFrame(retry)
  }
  const prevApply=applyCandidateMetadata;applyCandidateMetadata=async function(c,candidate){const x=await prevApply.apply(this,arguments);c.meshInventory=fvBuildMeshInventory(candidate?.allFiles||[],c?.rootPath||'');c.discovery={...(c.discovery||{}),hasMesh:c.meshInventory.some(g=>g.complete),meshRegions:c.meshInventory.filter(g=>g.complete).map(g=>g.region||'')};setTimeout(mount,0);return x};
  try{const prevRefresh=refreshDatasetControls;refreshDatasetControls=function(...args){const x=prevRefresh.apply(this,args);setTimeout(mount,0);return x}}catch{}
  document.addEventListener('foamlens-language-change',()=>{const c=document.getElementById('fieldViewControls'),p=document.getElementById('fieldViewPanel'),q=document.getElementById('workspaceGoFieldView');if(c)flApplyBilingualText(c);if(p)flApplyBilingualText(p);if(q)flApplyBilingualText(q);if(document.body.classList.contains('appMode-field')){fvApplyHeader();fvRefreshSelectors(true)}});
  window.FoamLensFieldView={fvBuildMeshInventory,fvNormalizeVectorRoi,fvVectorCellInRoi,fvVectorEligibleCells,fvSelectVectorGlyphCells,fvBuildVectorGlyphBuffers,fvBuildMeshFromTexts,fvNearestTime,fvAdvanceIndex,fvColorMap,fvSeedPlane,fvSeedLine,fvSeedBox,fvSeedPatch,fvCellContainsPoint,fvPointInMesh,fvFilterSeedsInsideMesh,fvPointVectorsFromCells,fvTetraWeights,fvFindContainingCell,fvSampleMeshVectorInCell,fvCreateMeshVectorSampler,fvStreamlineSeeds,fvIntegrateStreamline,fvCombineStreamline,fvReadyRegions,fvCaseViewAvailable,fvAvailability,setVideoRangeOverride(range){fvState.videoRangeOverride=range?.valid?{valid:true,min:Number(range.min),max:Number(range.max)}:null;if(fvState.fieldValues){const current=fvFiniteRange(fvState.fieldValues),display=fvDisplayRange(current);fvUpdateSurfaceColors(fvState.fieldValues,display);fvUpdateSlice(display);if(typeof fvUpdateIso==='function')fvUpdateIso(display);fvLegend(display,fvState.fieldParsed)}},getVideoDescriptor(){const range=fvFiniteRange(fvState.fieldValues);return{key:'primary',canvasId:'fvCanvas',labelId:'fcPrimaryLabel',caseName:fvCase()?.name||'',fieldName:fvState.fieldName||'',component:fvState.component||'',time:fvState.time,range,dimensions:fvState.fieldParsed?.dimensions||''}},renderAtSize(width,height){fvRender({width,height});return document.getElementById('fvCanvas')}}
}
fvInstallIntegration();
