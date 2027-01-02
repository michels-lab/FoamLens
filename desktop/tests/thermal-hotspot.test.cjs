'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../src/FoamLensDesktop/frontend/v24-thermal-hotspot.js'),'utf8');
const start=src.indexOf('/* FOAMLENS_THERMAL_HOTSPOT_CORE_START */'),end=src.indexOf('/* FOAMLENS_THERMAL_HOTSPOT_CORE_END */');
const api=new Function(src.slice(start,end)+';return {flHotspotAnalyze,flHotspotFrame,flHotspotHistoryCsv,flHotspotMapCsv,flHotspotDimensions,flHotspotMax,flHotspotRadiusIndex,flHotspotOverlayData,flHotspotOverlayMarkup,flHotspotSlicePreview,flHotspotBoundaryIndex}')();
function mesh(n=3){return {cellCount:n,pointCount:1,faceCount:1,points:[0,0,0],faceOffsets:[0,1],facePoints:[0],owners:[0],neighbours:[],cellCenters:Array.from({length:3*n},(_,i)=>i%3===0?i/3:0),boundsMin:[0,0,0],boundsMax:[n,1,1]}}
function cubeMesh(xPositions=[0,1,2],options={}){
 const points=[],vertices=new Map(),faces=[],owners=[],neighbours=[],centers=[];
 const id=(x,y,z)=>{
  const key=[x,y,z].join(',');if(!vertices.has(key)){vertices.set(key,points.length/3);points.push(x,y,z)}
  return vertices.get(key)
 };
 function face(v,owner,neighbor=null){
  faces.push(v.map(x=>id(...x)));owners.push(owner);if(neighbor!==null)neighbours.push(neighbor)
 }
 const n=xPositions.length-1;
 for(let i=0;i<n-1;i++){
  const x=xPositions[i+1];
  face([[x,0,0],[x,1,0],[x,1,1],[x,0,1]],i,i+1)
 }
 for(let i=0;i<n;i++){
  const a=xPositions[i],b=xPositions[i+1];centers.push((a+b)/2,.5,.5);
  if(i===0)face([[a,0,0],[a,0,1],[a,1,1],[a,1,0]],i);
  if(i===n-1)face([[b,0,0],[b,1,0],[b,1,1],[b,0,1]],i);
  face([[a,0,0],[b,0,0],[b,0,1],[a,0,1]],i);
  if(!options.missingTop)face([[a,1,0],[a,1,1],[b,1,1],[b,1,0]],i);
  face([[a,0,0],[a,1,0],[b,1,0],[b,0,0]],i);
  face([[a,0,1],[b,0,1],[b,1,1],[a,1,1]],i)
 }
 if(options.reverseFace)faces[0].reverse();
 const offsets=[0],facePoints=[];
 for(const f of faces){facePoints.push(...f);offsets.push(facePoints.length)}
 return{points,faceOffsets:offsets,facePoints,owners,neighbours,cellCenters:centers,
  cellCount:n,faceCount:faces.length,pointCount:points.length/3,
  boundsMin:[xPositions[0],0,0],boundsMax:[xPositions.at(-1),1,1]}
}

function core(file,tag,expr){
 const s=fs.readFileSync(path.join(__dirname,'../src/FoamLensDesktop/frontend/'+file),'utf8'),a=s.indexOf('/* FOAMLENS_'+tag+'_CORE_START */'),b=s.indexOf('/* FOAMLENS_'+tag+'_CORE_END */');
 assert(a>=0&&b>a);return new Function('const cases=[];const flUi=en=>en;'+s.slice(a,b)+';return '+expr)()
}
async function actualGeometry(){
 const field=core('v14-field-view.js','FIELD_VIEW','{mesh:fvBuildMeshFromTexts,contains:fvCellContainsPoint,slice:fvBuildSliceGeometry}');
 const geometry=core('v24-solidification-front-proxy.js','FRONT_PROXY','pfMeshGeometry');
 const original=cubeMesh([0,1,3,4]),foam=(cls,obj,body)=>'FoamFile\n{\n format ascii;\n class '+cls+';\n object '+obj+';\n}\n'+body+'\n';
 const points=Array.from({length:original.pointCount},(_,i)=>'('+original.points.slice(3*i,3*i+3).join(' ')+')');
 const faces=Array.from({length:original.faceCount},(_,i)=>{const v=original.facePoints.slice(original.faceOffsets[i],original.faceOffsets[i+1]);return v.length+'('+v.join(' ')+')'});
 const list=v=>v.length+'\n(\n'+v.join('\n')+'\n)';
 const m=field.mesh(foam('vectorField','points',list(points)),foam('faceList','faces',list(faces)),foam('labelList','owner',list(original.owners)),foam('labelList','neighbour',list(original.neighbours)));
 assert(m.supported);const g=geometry(m);assert(g.ok,g.reason);
 for(const [i,v] of [1,2,1].entries())assert(Math.abs(g.cellVolumes[i]-v)<1e-12);
 const temp=[[900,890,800],[850,860,830],[700,740,760]],times=[0,1,4];
 const group={name:'T',records:times.map(t=>({region:'metal',time:t,sourcePath:'metal/T/'+t}))};
 const load=async t=>{const values=temp[times.indexOf(t)],raw={sourcePath:'metal/T/'+t,region:'metal',time:t,supported:true,kind:'scalar',object:'T',dimensions:'[0 0 0 1 0 0 0]',uniform:false,values,count:3,declaredCount:3};
 return {...api.flHotspotFrame(group,'metal',t,{mesh:m,layout:{mode:'reconstructed'},storage:'volume',set:[raw],fieldValues:values},true),cellVolumes:g.cellVolumes}};
 const r=await api.flHotspotAnalyze({times,load,deltaK:10,contains:(m,i,p)=>field.contains(m,i,p,0)});
 assert.equal(r.verifiedCount,3);assert.equal(r.candidates[0].cellId,1);
 assert(r.candidates[0].xyzM.every((v,i)=>Math.abs(v-[2,.5,.5][i])<1e-12));assert(Math.abs(r.rows[0].nearMaxVolumeM3-3)<1e-12);
 assert(Math.abs(r.rows[0].nearMaxVolumeCentroidM[0]-1.5)<1e-12);
 assert(r.rows.every((row,i)=>Math.abs(row.uniqueXYZM[0]-[.5,2,3.5][i])<1e-12));assert(r.candidates[0].distanceToUniqueMaximumM.every((v,i)=>Math.abs(v-[1.5,0,1.5][i])<1e-12));
 // Exact box face-enclosure distance on this rectilinear mesh. The
 // conservative constraint excludes the closest cell, independently of RMSE.
 const clearance=api.flHotspotBoundaryIndex(m);
 assert(Math.abs(clearance([.1,.5,.5])-.1)<1e-12);assert(Math.abs(clearance([2,.5,.5])-.5)<1e-12);
 const rrClear=await api.flHotspotAnalyze({times,load,deltaK:10,minClearanceM:.5,contains:(m,i,p)=>field.contains(m,i,p,0)});
 assert.equal(rrClear.clearanceRejected,0);assert.equal(rrClear.candidates[0].boundaryClearanceLowerBoundM,.5);
 await assert.rejects(()=>api.flHotspotAnalyze({times,load,minClearanceM:.501,contains:()=>true}),/boundary clearance/);
 const long=mesh(1);long.faceCount=1;long.neighbours=[];long.faceOffsets=[0,3];long.facePoints=[0,1,2];long.points=[0,0,0,2,2,0,0,0,2];
 // AABB overlaps the point even though the oblique triangle does not.
 // The conservative value may be zero; it must not overclaim clearance.
 assert.equal(api.flHotspotBoundaryIndex(long)([1.5,0,1]),0);
 const originalCenters=Array.from(m.cellCenters),section=api.flHotspotSlicePreview(r,'z',.37,field.slice);
 assert(section.geom.triangleCount>0);assert.equal(section.coordinateM,.37);assert.deepEqual(Array.from(m.cellCenters),originalCenters);
 assert(section.geom.values.every(v=>Number.isFinite(v)&&v>=section.range[0]-1e-9&&v<=section.range[1]+1e-9));
 const shifted={...m,points:Array.from(m.points,v=>v+1e9),cellCenters:Array.from(m.cellCenters,v=>v+1e9),boundsMin:m.boundsMin.map(v=>v+1e9),boundsMax:m.boundsMax.map(v=>v+1e9)};
 const rr={...r,map:{...r.map,mesh:shifted,previewMesh:null}},shiftSection=api.flHotspotSlicePreview(rr,'z',.37,field.slice);
 assert.deepEqual(Array.from(shiftSection.geom.positions),Array.from(section.geom.positions));
 assert.equal(shiftSection.coordinateM,1e9+.37);
 assert.throws(()=>api.flHotspotSlicePreview(r,'z',2,field.slice),/Invalid slice/);
 const native=fs.readFileSync(path.join(__dirname,'../src/FoamLensDesktop/TrustedEmbeddedFrontendExtensions.cs'),'utf8');
 assert(native.includes('GetManifestResourceStream(BundleResource)'));
 assert(src.includes("flHotspotEl('generalAnalysisModules')"));assert(src.includes('fvLoadFrameData(q.c,q.g,q.region,t'));assert(src.includes('pfMeshGeometry(f.mesh,{volumeOnly:true})'));
 assert(!src.includes('fetch('));assert(!src.includes('cases.push('));
 console.log('Original polyMesh parser + closed unequal-volume geometry + containment + thermal source receipt integration PASS');
}
async function run(){
 await actualGeometry();
 const m=mesh(),times=[0,1,4],T=[[900,890,800],[850,860,830],[700,740,760]],A=[[1,1,1],[.1,.01,.8],[0,0,.1]];
 const load=async t=>{const i=times.indexOf(t);return {mesh:m,cellVolumes:[1,3,2],values:T[i],path:'T/'+t,phase:{mesh:m,values:A[i],path:'alpha/'+t}}};
 const cfg={times,load,contains:()=>true,phaseRole:'liquidFraction',phaseLimit:.05,deltaK:10};
 const r=await api.flHotspotAnalyze(cfg);
 assert.deepEqual(r.rows.map(x=>x.uniqueCellId),[0,1,2]);assert.equal(r.rows[0].nearMaxVolumeM3,4);assert.deepEqual(r.rows[0].nearMaxVolumeCentroidM,[.75,0,0]);assert.deepEqual(r.candidates[0].distanceToUniqueMaximumM,[1,0,1]);assert.deepEqual(r.rows.map(x=>x.displacementM),[null,1,1]);
 // Cell 1 deficit [10,0,20], squared trapezoids (50 + 600)/4.
 assert.equal(r.candidates[0].cellId,1);assert(Math.abs(r.candidates[0].rmseK-Math.sqrt(162.5))<1e-12);
 assert.deepEqual(r.candidates[0].temperaturesK,[890,860,740]);assert.equal(r.rightCensoredCells,1);
 assert.equal(r.lateCandidates[0].cellId,0);assert.equal(r.candidates[0].cellId,1);
 assert.equal(r.phaseRankingStatus,'provisional-region-not-fully-below-threshold');assert.equal(r.eligibleRightCensored,1);assert.equal(r.eligibleObservedCrossings,2);
 assert.deepEqual(r.lateCandidates[0].temperaturesK,[900,850,700]);
 // Nonuniform original intervals: a moving Tmax is not a fixed-cell cooling rate.
 assert.deepEqual(r.rows.map(x=>x.maxEnvelopeCoolingRateKPerS),[null,40,100/3]);
 assert.deepEqual(r.candidates[0].coolingRateKPerS,[null,30,40]);
 assert.equal(r.candidates[0].maxIntervalCoolingRateKPerS,40);
 assert.deepEqual(r.lateCandidates[0].coolingRateKPerS,[null,50,50]);
 const csv=api.flHotspotHistoryCsv(r).trim().split('\n').map(x=>x.split(','));
 assert.equal(new Set(csv[0]).size,csv[0].length);
 for(const row of csv)assert.equal(row.length,csv[0].length);
 for(const c of [...r.candidates,...r.lateCandidates]){
  const j=csv[0].indexOf('cell_'+c.cellId+'_interval_cooling_K_s');
  assert(j>=0);assert.equal(csv[1][j],'');assert.equal(Number(csv[2][j]),c.coolingRateKPerS[1]);
 }
 const reheating=await api.flHotspotAnalyze({times:[0,2,5],contains:()=>true,load:async t=>({mesh:mesh(1),path:'T/'+t,values:[500+2*t]})});
 assert.deepEqual(reheating.candidates[0].coolingRateKPerS,[null,-2,-2]);
 assert.equal(reheating.candidates[0].maxIntervalCoolingRateKPerS,-2);
 assert.deepEqual(reheating.rows.map(x=>x.maxEnvelopeCoolingRateKPerS),[null,-2,-2]);

 const fullySolid=await api.flHotspotAnalyze({...cfg,load:async t=>{const f=await load(t);if(t===4)f.phase.values=[0,0,0];return f}});
 assert.equal(fullySolid.phaseRankingStatus,'observed-final-brackets');assert.equal(fullySolid.eligibleRightCensored,0);assert.equal(fullySolid.lateCandidates[0].phase.firstSubsequentAtOrBelowS,4);
 assert.equal(r.latestObservedCrossing.cellId,0);assert.equal(r.latestObservedCrossing.lastAboveThresholdS,1);
 assert.equal(r.latestObservedCrossing.firstSubsequentAtOrBelowS,4);
 const box=await api.flHotspotAnalyze({...cfg,box:[[0,0,0],[0,0,0]]});assert.equal(box.candidates[0].cellId,0);
 const contained=await api.flHotspotAnalyze({...cfg,contains:(_,i)=>i!==1});assert.notEqual(contained.candidates[0].cellId,1);
 assert.equal([...api.flHotspotMapCsv(r)].join('').trim().split('\n').length,4);assert.equal(api.flHotspotHistoryCsv(r).trim().split('\n').length,4);
 const tie=api.flHotspotMax(m,[900,900,800],0);assert.equal(tie.uniqueXYZM,null);assert.equal(tie.exactMaxCount,2);assert.deepEqual(tie.nearMaxCellCenterMeanM,[.5,0,0]);
 await assert.rejects(()=>api.flHotspotAnalyze({...cfg,times:[0,0,1]}),/duplicate/);
 await assert.rejects(()=>api.flHotspotAnalyze({...cfg,load:async t=>({...await load(t),mesh:t?{...m,cellCenters:m.cellCenters.map(x=>x+1)}:m})}),/changed/);
 await assert.rejects(()=>api.flHotspotAnalyze({...cfg,load:async t=>({...await load(t),values:[null,1,2]})}),/Invalid absolute/);
 await assert.rejects(()=>api.flHotspotAnalyze({...cfg,load:async t=>({...await load(t),phase:null})}),/phase frame/);
 await assert.rejects(()=>api.flHotspotAnalyze({...cfg,contains:()=>false}),/containment/);
 let reads=0;await assert.rejects(()=>api.flHotspotAnalyze({...cfg,load:async t=>{const f=await load(t);if(++reads>times.length)f.values=[1,2,3];return f}}),/changed between/);
 assert(api.flHotspotDimensions('[0 0 0 1.0 0e0 0 0]',true));assert(!api.flHotspotDimensions('[0001000]',true));
 const group={name:'T',records:[{region:'metal',time:0,sourcePath:'T/0'}]},raw={sourcePath:'T/0',region:'metal',time:0,supported:true,kind:'scalar',dimensions:'[0 0 0 1 0 0 0]',uniform:false,values:T[0],count:3,declaredCount:3};
 const frame={mesh:m,layout:{mode:'reconstructed'},storage:'volume',set:[raw],fieldValues:T[0]};
 assert.equal(api.flHotspotFrame(group,'metal',0,frame,true).path,'T/0');assert.throws(()=>api.flHotspotFrame(group,'metal',0,{...frame,fieldValues:[1,2,3]},true),/altered/);assert.throws(()=>api.flHotspotFrame(group,'metal',0,{...frame,layout:{mode:'decomposed'}},true),/reconstructed/);
 // An in-place mutation of the same mesh object must fail closed.
 const mutated=mesh();await assert.rejects(()=>api.flHotspotAnalyze({times:[0,1],contains:()=>true,load:async t=>{if(t===1)mutated.cellCenters[0]=.25;return {mesh:mutated,path:'T/'+t,values:[10,20,30]}}}),/Mesh coordinates or topology changed/);
 // Field annotations only follow the same case, region, field, mesh and
 // exact physical output time; missing/tied frames break the path.
 const bound={...r,source:{caseId:4,region:'metal',temperatureField:'T'}},state={caseId:4,region:'metal',fieldName:'T',fieldStorage:'volume',component:'value',mesh:m,fieldValues:T[1],time:1};
 const data=api.flHotspotOverlayData(bound,state,true);assert.equal(data.timeS,1);assert.deepEqual(data.unique,[1,0,0]);assert.equal(data.segments[0].length,2);
 for(const edit of [{time:1.00001},{region:'mold'},{caseId:5},{fieldName:'U'},{fieldStorage:'point'},{component:'x'},{fieldValues:null}])assert.equal(api.flHotspotOverlayData(bound,{...state,...edit},true),null);
 assert.equal(api.flHotspotOverlayData(bound,state,false),null);
 const split={...bound,rows:bound.rows.map((row,i)=>i===1?{...row,uniqueXYZM:null}:row)};
 assert.deepEqual(api.flHotspotOverlayData(split,{...state,time:4},true).segments,[[[0,0,0]],[[2,0,0]]]);
 const markup=api.flHotspotOverlayMarkup(data,p=>({inside:true,x:p[0]+20,y:p[1]+20}),100,100);
 assert(markup.includes('Tmax 860.000 K'));assert(markup.includes('TC 1'));assert(markup.includes('<line'));
 const fieldSrc=fs.readFileSync(path.join(__dirname,'../src/FoamLensDesktop/frontend/v14-field-view.js'),'utf8');
 assert(fieldSrc.includes('window.FoamLensThermalHotspotMarkup(fvState,project,w,h)'));
 // Original internal-face connectivity separates islands. Shared vertices
 // or geometric proximity are deliberately insufficient to join regions.
 const connected=mesh(4);connected.faceCount=3;connected.owners=[0,1,2];connected.neighbours=[1,2,3];
 const cr=await api.flHotspotAnalyze({times:[0,1,2],deltaK:0,contains:()=>true,load:async time=>({mesh:connected,cellVolumes:[1,2,3,4],path:'T/'+time,values:[[100,0,100,0],[0,100,100,0],[0,0,0,100]][time]})});
 const [c0,c1,c2]=cr.rows.map(x=>x.hotRegions);
 assert.equal(c0.componentCount,2);assert.equal(c0.exactMaximumComponentCount,2);
 assert.equal(c0.largest.cellCount,1);assert.equal(c0.largest.volumeM3,3);assert.deepEqual(c0.largest.centerM,[2,0,0]);
 assert.equal(c1.componentCount,1);assert.equal(c1.largest.volumeM3,5);assert(Math.abs(c1.largest.centerM[0]-1.6)<1e-12);
 assert.equal(c1.overlapWithPrevious.sharedCellCount,1);assert.equal(c1.overlapWithPrevious.cellJaccard,1/3);assert.equal(c1.overlapWithPrevious.volumeJaccard,.5);
 assert.equal(c2.overlapWithPrevious.volumeJaccard,0);
 const crBound={...cr,source:{caseId:4,region:'metal',temperatureField:'T'}},crState={...state,mesh:connected,time:0};
 const multiple=api.flHotspotOverlayData(crBound,crState,true);assert.equal(multiple.near,null);assert.equal(multiple.ambiguousRegions,2);
 const multipleMarkup=api.flHotspotOverlayMarkup(multiple,p=>({inside:true,x:p[0]+20,y:p[1]+20}),100,100);assert(multipleMarkup.includes('Tmax nonunique: 2 hot regions'));assert(!multipleMarkup.includes('Connected hot-region centroid'));
 const joined=api.flHotspotOverlayData(crBound,{...crState,time:1},true);assert(Math.abs(joined.near[0]-1.6)<1e-12);

 const equal=await api.flHotspotAnalyze({times:[0,1],deltaK:0,contains:()=>true,load:async time=>({mesh:connected,path:'T/'+time,values:[100,0,100,0]})});
 assert.equal(equal.rows[0].hotRegions.largestTieCount,2);assert.equal(equal.rows[0].hotRegions.largest,null);
 const invalid={...connected,neighbours:[1,4,3]};
 await assert.rejects(()=>api.flHotspotAnalyze({times:[0,1],contains:()=>true,load:async time=>({mesh:invalid,path:'T/'+time,values:[100,0,100,0]})}),/adjacency/);
 assert(api.flHotspotHistoryCsv(cr).includes('hot_volume_jaccard'));
 // Nontrivial boundary BVH vs exhaustive original enclosure distances.
 const many={faceCount:101,neighbours:[],faceOffsets:[],facePoints:[],points:[]};
 for(let i=0;i<101;i++){const x=1e9+(i*17%59)/8,y=1e9+(i*13%43)/8,z=1e9+(i*11%37)/8;many.faceOffsets.push(i*3);many.facePoints.push(i*3,i*3+1,i*3+2);many.points.push(x,y,z,x+.25,y+.5,z,x,y,z+.125)}many.faceOffsets.push(303);
 const nearest=api.flHotspotBoundaryIndex(many);
 for(let i=0;i<31;i++){
  const p=[1e9+(i*19%67)/8,1e9+(i*7%47)/8,1e9+(i*5%41)/8];let expected=Infinity;
  for(let f=0;f<101;f++){const lo=many.points.slice(9*f,9*f+3),hi=lo.map((v,d)=>v+[.25,.5,.125][d]);expected=Math.min(expected,Math.hypot(...p.map((v,d)=>Math.max(lo[d]-v,v-hi[d],0))))}
  assert.equal(nearest(p),expected);
 }
 // The nominal minimum is not necessarily robust under placement error.
 const m4=mesh(4),temps=[100,95,94,90],fixture={times:[0,1],contains:()=>true,load:async t=>({mesh:m4,path:'T/'+t,values:temps})};
 // A hot cell at 0 has a cold neighbor at 1; cell 2 has a better
 // surrounding neighborhood when the geometry is rearranged.
 m4.cellCenters=[0,0,0,10,0,0,11,0,0,1,0,0];
 const nominal=await api.flHotspotAnalyze(fixture),robust=await api.flHotspotAnalyze({...fixture,uncertaintyRadiusM:1.01});
 assert.equal(nominal.candidates[0].cellId,0);assert.equal(robust.candidates[0].cellId,1);
 assert.equal(robust.candidates[0].placement.worstRmseK,6);assert.equal(robust.candidates[0].placement.sampleCount,2);
 const boxed=await api.flHotspotAnalyze({...fixture,uncertaintyRadiusM:1.01,box:[[0,0,0],[0,0,0]]});
 assert.equal(boxed.candidates[0].placement.worstRmseK,10);assert.equal(boxed.candidates[0].placement.worstCellId,3);
 const lone=await api.flHotspotAnalyze({...fixture,uncertaintyRadiusM:.1});assert.equal(lone.candidates[0].placement.coverage,'nominal-center-only');
 await assert.rejects(()=>api.flHotspotAnalyze({...fixture,uncertaintyRadiusM:-1}),/uncertainty radius/);
 // Exact thermal ties must survive the topCount display cap and remain
 // individually identifiable in the full source-cell CSV.
 {
 const tiedMesh=mesh(12),tieCfg={times:[0,1],contains:(_,i)=>i!==11,topCount:2,load:async t=>({mesh:tiedMesh,path:'T/'+t,values:Array(12).fill(500-t)})};
 const tie=await api.flHotspotAnalyze(tieCfg);
 assert.equal(tie.bestTieCount,11);assert.equal(tie.displayedCoOptimalCount,2);
 assert.deepEqual(tie.candidates.map(x=>x.exactCoOptimal),[true,true]);
 const records=[...api.flHotspotMapCsv(tie)].join('').trim().split('\n');
 assert.equal(records[0].split(',').at(-1),'exact_co_optimal');
 assert.equal(records.slice(1).filter(x=>x.split(',').at(-1)==='1').length,11);
 assert.equal(records.at(-1).split(',').at(-1),'0');
 const robustTie=await api.flHotspotAnalyze({...fixture,topCount:1,uncertaintyRadiusM:1.01});
 assert.equal(robustTie.bestTieCount,1);assert.equal(robustTie.candidates[0].exactCoOptimal,true);
 assert.equal(robustTie.map.isOptimal(0),false);
 }
 // Spatial index must agree exactly with exhaustive physical distance queries,
 // including ties and translated coordinates, not just nominal top candidates.
 const k=mesh(257),verified=Uint8Array.from({length:257},(_,i)=>i%7!==0?1:0),scores=Float64Array.from({length:257},(_,i)=>(i*13)%41);
 k.cellCenters=Array.from({length:771},(_,i)=>1e9+((Math.floor(i/3)*[17,31,47][i%3])%103)/10);
 const lookup=api.flHotspotRadiusIndex(k,verified,scores);
 for(const i of [1,23,64,129,256])for(const radius of [0,.7,3,100]){
  const p=k.cellCenters.slice(i*3,i*3+3),hits=[];
  for(let j=0;j<257;j++)if(verified[j]&&Math.hypot(...p.map((v,d)=>v-k.cellCenters[3*j+d]))<=radius)hits.push(j);
  hits.sort((a,b)=>scores[b]-scores[a]||a-b);
  assert.deepEqual(lookup(p,radius),{sampleCount:hits.length,worstRmseK:hits.length?scores[hits[0]]:null,worstCellId:hits[0]??null});
 }
 await assert.rejects(()=>api.flHotspotAnalyze({...cfg,phaseRole:'solidFraction',load:async t=>{const f=await load(t);f.phase.values=[null,0,0];return f}}),/phase fraction/);
 // Execute the actual module and legacy thermal core in a shared scope;
 // isolated new identifiers must not shadow the established engine.
 const legacy=fs.readFileSync(path.join(__dirname,'../src/FoamLensDesktop/frontend/v13-thermal-analysis.js'),'utf8');
 const l=legacy.slice(legacy.indexOf('/* FOAMLENS_THERMAL_ANALYSIS_CORE_START */'),legacy.indexOf('/* FOAMLENS_THERMAL_ANALYSIS_CORE_END */'));
 const old=new Function(l+'\n'+src+'\nreturn thPairs')();assert.deepEqual(old([0,1],[10,20]),[[0,10],[1,20]]);
 const big=mesh(100001),large=await api.flHotspotAnalyze({times:[0,2],contains:()=>true,load:async t=>({mesh:big,path:'T/'+t,values:Float64Array.from({length:big.cellCount},(_,i)=>400+i/1000+t)})});assert.equal(large.candidates[0].cellId,100000);assert.equal(large.candidates[0].rmseK,0);
 console.log('Thermal hotspot: original clocks, ties, fixed-cell ranking, phase censoring, source integrity and 100001-cell streaming PASS')
}
run().catch(e=>{console.error(e);process.exitCode=1});
