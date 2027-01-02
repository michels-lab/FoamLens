'use strict';
// Experimental local transition topology, never the production generator.
// Preserve source boundary and every unsplit face. Rebuild only selected
// cells and the neighbours of faces requiring conformal subdivision.
const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=v=>Math.hypot(...v);
const ensure=(v,m)=>{if(!v)throw Error(m)};
const edgeKey=(a,b)=>a<b?a+','+b:b+','+a;
const GEOMETRY_EPS=1e-10,STRICT_PLANE_COS=1e-6;
function faceShape(points,ids){
 const p=ids.map(i=>points[i]),o=p[0],q=p.map(v=>sub(v,o));let areaVector=[0,0,0],scale=0;
 for(let j=1;j<q.length-1;j++)areaVector=add(areaVector,mul(cross(q[j],q[j+1]),.5));
 for(const v of q)scale=Math.max(scale,norm(v));
 const area=norm(areaVector);
 ensure(Number.isFinite(area)&&area>0&&scale>0,'Degenerate face');
 const normal=mul(areaVector,1/area);let moment=[0,0,0];
 for(let j=1;j<q.length-1;j++){const w=dot(cross(q[j],q[j+1]),normal)/(2*area);moment=add(moment,mul(add(q[j],q[j+1]),w/3))}
 const center=add(o,moment),planar=q.every(v=>Math.abs(dot(v,normal))<=GEOMETRY_EPS*scale);
 let convex=true,collinear=false;
 for(let j=0;j<q.length;j++){
  const u=sub(q[j],q[(j+q.length-1)%q.length]),v=sub(q[(j+1)%q.length],q[j]),den=norm(u)*norm(v);
  ensure(den>0&&Number.isFinite(den),'Degenerate face edge');
  const turn=dot(cross(u,v),normal)/den;
  if(turn < -GEOMETRY_EPS||Math.abs(turn)<=GEOMETRY_EPS&&dot(u,v)<0)convex=false;
  if(Math.abs(turn)<=GEOMETRY_EPS)collinear=true
 }
 return {normal,center,area,planar,convex,collinear,scale};
}
function planeAudit(m){
 const shape=m.faces.map(f=>faceShape(m.points,f)),rows=[];
 for(let c=0;c<m.cells.length;c++){
  let max=-Infinity,witness=null,positive=0,coplanar=0,other=0;
  for(const a of m.cells[c])for(const b of m.cells[c])if(a!==b){
   const A=shape[a],B=shape[b],na=mul(A.normal,m.owner[a]===c?1:-1),nb=mul(B.normal,m.owner[b]===c?1:-1);
   const d=sub(B.center,A.center),distance=norm(d),score=distance?dot(d,na)/distance:0;
   ensure(Number.isFinite(score),'Invalid plane score');
   if(score>max){max=score;witness=[a,b]}
   if(score> -STRICT_PLANE_COS){
    if(score>STRICT_PLANE_COS)positive++;
    else if(dot(na,nb)>=1-GEOMETRY_EPS&&Math.abs(score)<=STRICT_PLANE_COS)coplanar++;
    else other++;
   }
  }
  if(positive||coplanar||other)rows.push({cell:c,maxCos:max,witness,positive,coplanar,other});
 }
 return rows;
}
function pack(points,records,patches,n){
 const internal=[],boundary=patches.map(()=>[]);
 for(const rec of records){
  let {ids,a,b,patch}=rec;let flipped=false;
  ensure(a>=0&&a<n&&(b===null||b>=0&&b<n&&b!==a),'Invalid rebuilt cell incidence');
  if(b!==null){if(a>b){[a,b]=[b,a];ids=ids.slice().reverse();flipped=true}internal.push({ids,a,b,sourceFace:rec.sourceFace??null,flipped})}
  else{ensure(Number.isInteger(patch)&&boundary[patch],'Missing boundary patch');boundary[patch].push({ids,a,b,sourceFace:rec.sourceFace??null,flipped})}
 }
 internal.sort((a,b)=>a.a-b.a||a.b-b.b);
 const faces=[],owner=[],neighbour=[],cells=Array.from({length:n},()=>[]),outPatches=[],faceSource=[],faceFlipped=[];
 const append=({ids,a,b,sourceFace,flipped})=>{const i=faces.length;faceSource.push(sourceFace);faceFlipped.push(flipped);faces.push(ids);owner.push(a);cells[a].push(i);if(b!==null){neighbour.push(b);cells[b].push(i)}};
 internal.forEach(append);
 for(let i=0;i<patches.length;i++){outPatches.push({...patches[i],start:faces.length,count:boundary[i].length});boundary[i].forEach(append)}
 return {points,faces,owner,neighbour,cells,patches:outPatches,faceSource,faceFlipped};
}
function rebuild(m,seed,limit,ms){
 ensure(Number.isSafeInteger(limit)&&limit>=m.cells.length,'Invalid explicit cell budget');
 ensure(m.patches.every(p=>['wall','patch'].includes(p.type)),'Only ordinary wall/patch boundaries supported by prototype');
 ms.verifyCellShells(m);
 const selected=new Set(seed),queue=[...selected],fan=new Set(),shapes=new Map();
 ensure(queue.length&&queue.every(c=>Number.isSafeInteger(c)&&c>=0&&c<m.cells.length),'Invalid source defect cell IDs');
 const shape=f=>{if(!shapes.has(f))shapes.set(f,faceShape(m.points,m.faces[f]));return shapes.get(f)};
 const enqueue=c=>{if(c!==undefined&&!selected.has(c)){selected.add(c);queue.push(c)}};
 for(let j=0;j<queue.length;j++)for(const f of m.cells[queue[j]]){
  const s=shape(f);
  // Do not silently planarize a warped face or modify CAD boundaries.
  ensure(s.planar&&s.convex,'Unsupported nonplanar or nonconvex source face '+f);
  if(s.collinear){fan.add(f);enqueue(m.owner[f]);enqueue(m.neighbour[f])}
 }
 let count=m.cells.length-selected.size;
 for(const c of selected)for(const f of m.cells[c])count+=fan.has(f)?m.faces[f].length:1;
 ensure(count<=limit,'Transition rebuild exceeds original explicit cell budget');
 const points=m.points.map(v=>v.slice()),pieces=new Map();
 for(const f of fan){
  const ids=m.faces[f],center=points.length;points.push(shape(f).center.slice());
  pieces.set(f,ids.map((a,j)=>[a,ids[(j+1)%ids.length],center]));
 }
 const parts=f=>pieces.get(f)||[m.faces[f]],sourceOf=[],assigned=[],apex=new Map();
 const originalVolume=m.cells.map((_,c)=>ms.cellGeometry(m,c).volume_m3);
 for(let c=0;c<m.cells.length;c++){
  if(!selected.has(c)){assigned[c]=sourceOf.length;sourceOf.push(c);continue}
  const center=ms.cellGeometry(m,c).centroid_m;
  for(const f of m.cells[c]){
   const s=shape(f),out=mul(s.normal,m.owner[f]===c?1:-1);
   ensure(dot(sub(center,s.center),out)<-GEOMETRY_EPS*s.scale,'Source centroid outside strict face kernel: cell '+c);
  }
  apex.set(c,points.length);points.push(center.slice());
  const index=new Map();
  for(const f of m.cells[c])index.set(f,parts(f).map(()=>{const id=sourceOf.length;sourceOf.push(c);return id}));
  assigned[c]=index;
 }
 const id=(c,f,k)=>selected.has(c)?assigned[c].get(f)[k]:assigned[c];
 const patchIndex=new Int32Array(m.faces.length).fill(-1);
 for(let j=0;j<m.patches.length;j++){const p=m.patches[j];for(let f=p.start;f<p.start+p.count;f++)patchIndex[f]=j}
 const records=[],baseFaceMap=[];
 for(let f=0;f<m.faces.length;f++){
  const a=m.owner[f],b=m.neighbour[f];
  const p=parts(f);
  for(let k=0;k<p.length;k++){
   records.push({ids:p[k].slice(),a:id(a,f,k),b:b===undefined?null:id(b,f,k),patch:patchIndex[f]});
   baseFaceMap.push({sourceFace:f,vertices:p[k].slice()});
  }
 }
 for(const c of selected){
  const pending=new Map(),top=apex.get(c);
  for(const f of m.cells[c])for(let k=0;k<parts(f).length;k++){
   const ring=m.owner[f]===c?parts(f)[k]:parts(f)[k].slice().reverse(),a=id(c,f,k);
   for(let j=0;j<ring.length;j++){
    const x=ring[j],y=ring[(j+1)%ring.length],key=edgeKey(x,y),prior=pending.get(key);
    if(!prior){pending.set(key,{x,y,a,done:false});continue}
    ensure(!prior.done&&prior.x===y&&prior.y===x&&prior.a!==a,'Source face subdivision is not an oriented closed shell');
    prior.done=true;records.push({ids:[prior.y,prior.x,top],a:prior.a,b:a,patch:-1});
   }
  }
  ensure([...pending.values()].every(v=>v.done),'Open reconstructed transition shell');
 }
 ensure(sourceOf.length===count,'Unexpected rebuilt count');
 const mesh=pack(points,records,m.patches,count);
 ms.verifyCellShells(mesh);
 const rebuiltVolume=new Float64Array(m.cells.length);
 for(let c=0;c<mesh.cells.length;c++)rebuiltVolume[sourceOf[c]]+=ms.cellGeometry(mesh,c).volume_m3;
 let maxRelativeVolumeError=0;
 for(let c=0;c<originalVolume.length;c++){
  const error=Math.abs(rebuiltVolume[c]-originalVolume[c])/originalVolume[c];
  ensure(error<=1e-9,'Per-source-cell volume conservation failed at '+c);maxRelativeVolumeError=Math.max(error,maxRelativeVolumeError);
 }
 for(let p=0;p<m.patches.length;p++){
  const area=(mesh,patch)=>{let sum=0;for(let f=patch.start;f<patch.start+patch.count;f++)sum+=ms.faceGeometry(mesh,f).area_m2;return sum};
  const a=area(m,m.patches[p]),b=area(mesh,mesh.patches[p]);ensure(Math.abs(a-b)<=1e-9*Math.max(a,b,1e-30),'Original boundary area changed');
 }
 // Independently verify all original base faces by geometric area, including
 // internal interfaces: new side faces do not replace source face geometry.
 const baseAreas=new Float64Array(m.faces.length);
 for(const f of baseFaceMap)baseAreas[f.sourceFace]+=faceShape(points,f.vertices).area;
 for(let f=0;f<m.faces.length;f++)ensure(Math.abs(baseAreas[f]-shape(f).area)<=1e-9*shape(f).area,'Original face area changed at '+f);
 const audit=planeAudit(mesh);
 return {mesh,receipt:{schema:'foamlens/experimental-local-transition/1',sourceCells:m.cells.length,outputCells:count,seedCells:seed.length,rebuiltCells:selected.size,subdividedSourceFaces:fan.size,sourceOf,rebuiltSourceIds:[...selected].sort((a,b)=>a-b),maxRelativeVolumeError,independentRejectedCells:audit.length,independentWitnesses:audit,qualityCertified:false,solverReady:false}};
}
function serialize(m){
 const head=(object,cl)=>'FoamFile { version 2.0; format ascii; class '+cl+'; location "constant/polyMesh"; object '+object+'; }\n';
 const list=a=>a.length+'\n(\n'+a.join('\n')+'\n)\n';
 return {
 points:head('points','vectorField')+list(m.points.map(p=>'('+p.join(' ')+')')),
 faces:head('faces','faceList')+list(m.faces.map(p=>p.length+'('+p.join(' ')+')')),
 owner:head('owner','labelList')+list(m.owner),neighbour:head('neighbour','labelList')+list(m.neighbour),
 boundary:head('boundary','polyBoundaryMesh')+list(m.patches.map(p=>p.name+'\n{ type '+p.type+'; nFaces '+p.count+'; startFace '+p.start+'; }'))
 };
}
function loadCore(fs,path){
 const staged=path.join(__dirname,'mesh-parser.js');
 const src=fs.readFileSync(fs.existsSync?.(staged)?staged:path.join(__dirname,'../desktop/src/FoamLensDesktop/frontend/v24-z-cad-blockmesh-designer.js'),'utf8');
 const a=src.indexOf('/* FOAMLENS_MESH_STUDIO_CORE_START */'),b=src.indexOf('/* FOAMLENS_MESH_STUDIO_CORE_END */');
 ensure(a>=0&&b>a,'Missing original production mesh parser');return new Function(src.slice(a,b)+';return msCore;')();
}
function run(){
 const fs=require('node:fs'),path=require('node:path'),[input,output,limitRaw]=process.argv.slice(2);
 ensure(input&&output&&limitRaw,'Usage: source-case new-case explicit-cell-budget');
 const source=path.resolve(input),target=path.resolve(output),limit=Number(limitRaw);
 ensure(!fs.existsSync(target),'Target must be a new isolated case');
 const ms=loadCore(fs,path),poly=path.join(source,'constant','polyMesh'),read=f=>fs.readFileSync(path.join(poly,f),'utf8');
 const m=ms.poly(Object.fromEntries(['points','faces','owner','neighbour','boundary'].map(f=>[f,read(f)])));
 ensure(fs.readFileSync(path.join(source,'checkMesh.exit'),'utf8').trim()==='0','Missing native checkMesh receipt');
 const log=fs.readFileSync(path.join(source,'checkMesh.log'),'utf8'),native=ms.readSet(read('sets/concaveCells'),'concaveCells',m).values;
 const total=Number(log.match(/Concave cells \(using face planes\) found, number of cells:\s*(\d+)/)?.[1]);
 ensure(total===native.length&&total>0,'Native concavity set/log mismatch');
 const sourceAudit=planeAudit(m),nativeSet=new Set(native),classified=sourceAudit.filter(row=>nativeSet.has(row.cell));
 const root={nativeRejected:native.length,independentRejected:sourceAudit.length,matched:classified.length,coplanarOnly:classified.filter(r=>r.coplanar>0&&!r.positive&&!r.other).length,positive:classified.filter(r=>r.positive>0).length,other:classified.filter(r=>r.other>0).length,witnesses:classified};
 // This prototype intentionally requires exact independent parity on the
 // planar castellated fixture. No claims for warped snapped surfaces.
 ensure(root.matched===native.length&&sourceAudit.length===native.length,'Independent cell-plane audit differs from original native IDs');
 const {mesh,receipt}=rebuild(m,native,limit,ms);
 fs.mkdirSync(target);fs.mkdirSync(path.join(target,'constant','polyMesh'),{recursive:true});fs.mkdirSync(path.join(target,'system'));
 fs.copyFileSync(path.join(source,'system','controlDict'),path.join(target,'system','controlDict'));
 for(const [name,value] of Object.entries(serialize(mesh)))fs.writeFileSync(path.join(target,'constant','polyMesh',name),value);
 fs.writeFileSync(path.join(target,'transition-receipt.json'),JSON.stringify({...receipt,sourceAudit:root},null,2)+'\n');
 console.log('LOCAL_TRANSITION_PROTOTYPE '+JSON.stringify({...receipt,sourceOf:undefined,rebuiltSourceIds:undefined,independentWitnesses:undefined,sourceAudit:{...root,witnesses:undefined}}));
}
module.exports={faceShape,planeAudit,pack,rebuild,serialize,loadCore};
if(require.main===module)run();
