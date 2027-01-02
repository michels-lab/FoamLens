'use strict';
// Read-only diagnostic for the original snapped mesh. Use a mean-point fan
// and projected triangle areas, the Foundation face centre convention.
const fs=require('node:fs'),path=require('node:path');
const {faceShape,loadCore}=require('./cad_octree_transition_rebuild.cjs');
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>Math.hypot(...a);
const requireThat=(v,m)=>{if(!v)throw Error(m)};
function nativeFace(points,ids){
 const origin=points[ids[0]],q=ids.map(i=>sub(points[i],origin));
 const mean=mul(q.reduce(add,[0,0,0]),1/q.length);
 const fan=q.map((v,i)=>cross(sub(v,mean),sub(q[(i+1)%q.length],mean)));
 const area2=fan.reduce(add,[0,0,0]),length=norm(area2);
 requireThat(length>0&&Number.isFinite(length),'Degenerate source face');
 const normal=mul(area2,1/length);
 const moment=fan.reduce((s,a,i)=>add(s,mul(add(add(q[i],q[(i+1)%q.length]),mean),dot(a,normal))),[0,0,0]);
 return {normal,center:add(origin,mul(moment,1/(3*length)))};
}
function audit(m,sourceIds){
 const all=m.faces.map(f=>nativeFace(m.points,f)),rows=[],outside=[];
 const sourceSet=new Set(sourceIds);
 const defectFaces=new Set(),warpedInternal=new Set(),warpedBoundary=new Set(),nonconvex=new Set();
 let coplanarOnly=0,positiveCells=0,marginalCells=0;
 for(let c=0;c<m.cells.length;c++){
  let coplanar=0,positive=0,other=0,max=-Infinity,witness=null;
  for(const a of m.cells[c])for(const b of m.cells[c])if(a!==b){
   const A=all[a],B=all[b],n=mul(A.normal,m.owner[a]===c?1:-1),nb=mul(B.normal,m.owner[b]===c?1:-1),d=sub(B.center,A.center);
   const len=norm(d),cos=len?dot(d,n)/len:0;
   if(cos>max){max=cos;witness=[a,b]}
   if(cos> -1e-6){
    if(cos>1e-6)positive++;
    else if(dot(n,nb)>=1-1e-10&&Math.abs(cos)<=1e-6)coplanar++;
    else other++;
   }
  }
  if(!sourceSet.has(c)){if(coplanar+positive+other)outside.push(c);continue}
  if(coplanar&&!positive&&!other)coplanarOnly++;
  else if(positive)positiveCells++;
  else marginalCells++;
  rows.push({cell:c,coplanar,positive,other,maxCos:max,witness});
  for(const f of m.cells[c])defectFaces.add(f);
 }
 for(const f of defectFaces){
  const shape=faceShape(m.points,m.faces[f]);
  if(!shape.planar)(f<m.neighbour.length?warpedInternal:warpedBoundary).add(f);
  if(!shape.convex)nonconvex.add(f);
 }
 const missing=rows.filter(r=>!r.coplanar&&!r.positive&&!r.other).map(r=>r.cell);
 return {sourceCells:m.cells.length,nativeRejected:sourceIds.length,independentRejected:rows.length-missing.length+outside.length,coplanarOnly,positiveCells,marginalCells,warpedInternal:warpedInternal.size,warpedBoundary:warpedBoundary.size,nonconvex:nonconvex.size,missing,outside,rows,warpedInternalIds:[...warpedInternal],warpedBoundaryIds:[...warpedBoundary],nonconvexIds:[...nonconvex],qualityCertified:false,solverReady:false};
}
function run(){
 const source=path.resolve(process.argv[2]),poly=path.join(source,'constant','polyMesh'),read=f=>fs.readFileSync(path.join(poly,f),'utf8');
 const ms=loadCore(fs,path),m=ms.poly(Object.fromEntries(['points','faces','owner','neighbour','boundary'].map(f=>[f,read(f)])));
 ms.verifyCellShells(m);
 const log=fs.readFileSync(path.join(source,'checkMesh.log'),'utf8');
 const match=log.match(/Concave cells \(using face planes\) found, number of cells:\s*(\d+)/);
 const ids=match?ms.readSet(read('sets/concaveCells'),'concaveCells',m).values:[];
 requireThat(match?ids.length===Number(match[1]):/Concave cell check OK/.test(log),'Indeterminate native concavity result');
 const report=audit(m,ids);
 fs.writeFileSync(path.join(source,'snapped-root-audit.json'),JSON.stringify(report,null,2)+'\n');
 const {rows,warpedInternalIds,warpedBoundaryIds,nonconvexIds,...summary}=report;
 console.log('SNAPPED_ROOT_AUDIT '+JSON.stringify({case:path.basename(source),...summary}));
 requireThat(!report.missing.length&&!report.outside.length,'Independent face-centre audit did not reproduce exact native IDs');
}
module.exports={nativeFace,audit};
if(require.main===module)run();
