'use strict';
// Actual private regression case, read-only. Never log field values, paths,
// times, positions, cell counts or export private evidence to public artifacts.
const fs=require('node:fs'),path=require('node:path');
const root=process.argv[2];
class EvidenceError extends Error{}
function requireEvidence(ok,code){if(!ok)throw new EvidenceError(code)}
function core(file,tag,expr,prefix=''){
 const s=fs.readFileSync(path.join(__dirname,'../src/FoamLensDesktop/frontend',file),'utf8'),a=s.indexOf('/* FOAMLENS_'+tag+'_CORE_START */'),b=s.indexOf('/* FOAMLENS_'+tag+'_CORE_END */',a);
 requireEvidence(a>=0&&b>a,'core-markers');return new Function(prefix+s.slice(a,b)+';return '+expr)()
}
const numeric=/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
// Independent breadth-first connected-component reference (production
// uses disjoint-set unions). Build original internal adjacency once.
function regionReference(mesh,volumes){
 const n=mesh.cellCount,adj=Array.from({length:n},()=>[]);
 for(let i=0;i<mesh.neighbours.length;i++){const a=mesh.owners[i],b=mesh.neighbours[i];adj[a].push(b);adj[b].push(a)}
 const visited=new Uint8Array(n),mask=new Uint8Array(n),queue=new Uint32Array(n);let previous=null;
 return (values,max)=>{
  visited.fill(0);let shared=0,union=0,sharedVolume=0,unionVolume=0;
  for(let i=0;i<n;i++){mask[i]=max-values[i]<=1?1:0;if(previous){if(mask[i]||previous[i]){union++;unionVolume+=volumes[i]}if(mask[i]&&previous[i]){shared++;sharedVolume+=volumes[i]}}}
  let components=0,maxComponents=0,largestVolume=0;
  for(let i=0;i<n;i++)if(mask[i]&&!visited[i]){
   let head=0,tail=1,volume=0,containsMax=false;queue[0]=i;visited[i]=1;
   while(head<tail){const c=queue[head++];volume+=volumes[c];containsMax||=values[c]===max;for(const k of adj[c])if(mask[k]&&!visited[k]){visited[k]=1;queue[tail++]=k}}
   components++;maxComponents+=containsMax?1:0;largestVolume=Math.max(largestVolume,volume)
  }
  const result={components,maxComponents,largestVolume,overlap:previous?{shared,union,sharedVolume,unionVolume}:null};previous=mask.slice();return result
 }
}
function boundaryReference(mesh,p){
 let result=Infinity;
 for(let f=mesh.neighbours.length;f<mesh.faceCount;f++){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let j=mesh.faceOffsets[f];j<mesh.faceOffsets[f+1];j++)for(let d=0;d<3;d++){const x=mesh.points[3*mesh.facePoints[j]+d];lo[d]=Math.min(lo[d],x);hi[d]=Math.max(hi[d],x)}
  let squared=0;for(let d=0;d<3;d++){const v=p[d]<lo[d]?lo[d]-p[d]:p[d]>hi[d]?p[d]-hi[d]:0;squared+=v*v}result=Math.min(result,Math.sqrt(squared))
 }
 return result
}
function scalarReference(text,n){
 const s=text.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,'');
 requireEvidence(/\bclass\s+volScalarField\s*;/.test(s)&&/\bobject\s+T\s*;/.test(s),'reference-header');
 const uniform=s.match(/\binternalField\s+uniform\s+([^;\s]+)\s*;/);
 if(uniform){const v=Number(uniform[1]);requireEvidence(numeric.test(uniform[1])&&Number.isFinite(v)&&v>=0,'reference-uniform');return new Float64Array(n).fill(v)}
 const match=s.match(/\binternalField\s+nonuniform\s+List<\s*scalar\s*>\s+(\d+)\s*\(([\s\S]*?)\)\s*;/);
 requireEvidence(match&&Number(match[1])===n,'reference-list-count');
 const tokens=match[2].trim().split(/\s+/);requireEvidence(tokens.length===n,'reference-token-count');
 const result=new Float64Array(n);for(let i=0;i<n;i++){const v=Number(tokens[i]);requireEvidence(numeric.test(tokens[i])&&Number.isFinite(v)&&v>=0,'reference-scalar');result[i]=v}
 return result
}
async function run(){
 requireEvidence(root&&fs.existsSync(root),'fixture-unavailable');
 const read=rel=>fs.readFileSync(path.join(root,...rel.split('/')),'utf8');
 const meshFiles=['points','faces','owner','neighbour'],meshPrefix='constant/metal/polyMesh/';
 const records=fs.readdirSync(root,{withFileTypes:true}).filter(d=>d.isDirectory()&&numeric.test(d.name)&&fs.existsSync(path.join(root,d.name,'metal','T'))).map(d=>({time:Number(d.name),dir:d.name})).sort((a,b)=>a.time-b.time);
 requireEvidence(records.length>=2&&records.every((r,i)=>Number.isFinite(r.time)&&(!i||r.time>records[i-1].time)),'original-time-inventory');
 // Do not silently use constant geometry when a time-local mesh exists.
 for(const d of fs.readdirSync(root,{withFileTypes:true}).filter(d=>d.isDirectory()&&numeric.test(d.name)))
  requireEvidence(!fs.existsSync(path.join(root,d.name,'metal','polyMesh')),'dynamic-mesh-not-supported');
 const f=core('v14-field-view.js','FIELD_VIEW','{mesh:fvBuildMeshFromTexts,contains:fvCellContainsPoint}','const cases=[];const flUi=en=>en;');
 const p=core('index.html','PHASE_MOMENTUM','{parse:pmParseOpenFOAMFieldText,values:pmComponentValues}',"function stripFoamComments(s){return String(s||'').replace(/\\/\\*[\\s\\S]*?\\*\\//g,'').replace(/\\/\\/.*$/gm,'')}");
 const g=core('v24-solidification-front-proxy.js','FRONT_PROXY','pfMeshGeometry');
 const h=core('v24-thermal-hotspot.js','THERMAL_HOTSPOT','{frame:flHotspotFrame,analyze:flHotspotAnalyze,boundary:flHotspotBoundaryIndex}');
 const mesh=f.mesh(...meshFiles.map(file=>read(meshPrefix+file)));requireEvidence(mesh.supported,'original-mesh-parser');
 const geometry=g(mesh,{volumeOnly:true});requireEvidence(geometry.ok,'closed-oriented-geometry');
 const n=mesh.cellCount,contains=(m,i,x)=>geometry.cellCenterContainment?.length===n?geometry.cellCenterContainment[i]===1:f.contains(m,i,x,0);
 const times=records.map(r=>r.time),byTime=new Map(records.map(r=>[r.time,r])),group={name:'T',records:records.map(r=>({region:'metal',time:r.time,sourcePath:r.dir+'/metal/T'}))};
 const sums=new Float64Array(n),previous=new Float64Array(n),maxDeficit=new Float64Array(n),refRows=[];let loads=0,prevTime=null;
 const duration=times.at(-1)-times[0],regionRef=regionReference(mesh,geometry.cellVolumes);
 const close=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-10*Math.max(1e-20,Math.abs(a),Math.abs(b));
 const report=await h.analyze({times,deltaK:1,contains,load:async time=>{
  const record=byTime.get(time),sourcePath=record.dir+'/metal/T',text=read(sourcePath),parsed={...p.parse(text,sourcePath),time,region:'metal',partition:''};
  requireEvidence(parsed.supported,'production-field-parser');
  const values=p.values(parsed,'value',n);requireEvidence(values.ok,'production-field-component');
  const ref=scalarReference(text,n);
  requireEvidence(values.values.length===n,'field-count');
  let max=-Infinity,count=0,cell=null;
  for(let i=0;i<n;i++){requireEvidence(values.values[i]===ref[i],'independent-source-value');if(ref[i]>max){max=ref[i];count=1;cell=i}else if(ref[i]===max)count++}
  if(loads++<times.length){
   const weight=prevTime===null?0:(time-prevTime)/duration;
   for(let i=0;i<n;i++){
    const deficit=max-ref[i];sums[i]+=(previous[i]*previous[i]+deficit*deficit)*.5*weight;previous[i]=deficit;maxDeficit[i]=Math.max(maxDeficit[i],deficit)
   }
   refRows.push({time,max,count,cell:count===1?cell:null,regions:regionRef(ref,max)});prevTime=time
  }
  return {...h.frame(group,'metal',time,{mesh,layout:{mode:'reconstructed'},storage:'volume',set:[parsed],fieldValues:values.values,meshInfo:{snapshot:{time:null,sourcePaths:Object.fromEntries(meshFiles.map(k=>[k,meshPrefix+k]))}}},true),cellVolumes:geometry.cellVolumes}
 }});
 requireEvidence(loads===2*times.length&&report.rows.length===times.length,'all-original-frames-two-pass');
 for(let k=0;k<times.length;k++){
  const a=report.rows[k],b=refRows[k];requireEvidence(a.timeS===b.time&&a.temperatureK===b.max&&a.exactMaxCount===b.count&&a.uniqueCellId===b.cell,'independent-maximum');
  if(b.cell!==null)requireEvidence(a.uniqueXYZM.every((v,j)=>v===mesh.cellCenters[3*b.cell+j]),'original-maximum-xyz');
  const u=a.hotRegions,v=b.regions;requireEvidence(u.componentCount===v.components&&u.exactMaximumComponentCount===v.maxComponents,'independent-hot-connectivity');
  if(u.largest)requireEvidence(close(u.largest.volumeM3,v.largestVolume),'largest-hot-component-volume');
  if(v.overlap){const o=u.overlapWithPrevious;requireEvidence(o.sharedCellCount===v.overlap.shared&&o.unionCellCount===v.overlap.union&&close(o.sharedVolumeM3,v.overlap.sharedVolume)&&close(o.unionVolumeM3,v.overlap.unionVolume),'independent-hot-overlap')}else requireEvidence(u.overlapWithPrevious===null,'first-hot-overlap')
 }
 let verified=0,min=Infinity;
 for(let i=0;i<n;i++){
  const score=Math.sqrt(sums[i]),actual=report.map.rmse[i];
  requireEvidence(Number.isFinite(score)&&Math.abs(score-actual)<=1e-10*Math.max(1,score),'all-cell-independent-rmse');
  if(contains(mesh,i,Array.from(mesh.cellCenters.slice(3*i,3*i+3)))){verified++;min=Math.min(min,score)}
 }
 requireEvidence(verified===report.verifiedCount&&verified>0,'all-candidate-containment');
 requireEvidence(Math.abs(report.candidates[0].rmseK-min)<=1e-10*Math.max(1,min),'global-eligible-minimum');
 const clearance=h.boundary(mesh);for(const c of report.candidates)requireEvidence(close(clearance(c.xyzM),boundaryReference(mesh,c.xyzM)),'independent-boundary-clearance');
 // Verify each reported curve against a third independent source read.
 for(let k=0;k<times.length;k++){
  const ref=scalarReference(read(byTime.get(times[k]).dir+'/metal/T'),n);
  for(const c of report.candidates)requireEvidence(c.temperaturesK[k]===ref[c.cellId]&&c.maxDeficitK===maxDeficit[c.cellId],'fixed-curve-reference')
 }
 console.log(JSON.stringify({schema:'foamlens/private-thermal-reference/1',actualPrivateFixture:true,allOriginalTimes:true,allSourceScalarValues:true,independentMaxima:true,originalXYZ:true,allCellRMSE:true,globalEligibleMinimum:true,fixedCurves:true,connectedHotRegions:true,consecutiveHotOverlap:true,boundaryEnclosureParity:true,rawDataPublished:false}))
}
run().catch(e=>{const safe=e instanceof EvidenceError?e.message:'source-or-runtime-contract';console.error('Private thermal regression blocked: '+safe);process.exitCode=1});
