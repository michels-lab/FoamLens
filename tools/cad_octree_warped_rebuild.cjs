'use strict';
// Experimental snapped-mesh reconstruction. Never modify source mesh, CAD,
// native tolerances or the production route. Internal nonplanar polygons
// can be triangulated, which changes their discrete surface representation.
const {faceShape,pack,serialize,loadCore}=require('./cad_octree_transition_rebuild.cjs');
const {nativeFace,audit}=require('./cad_octree_snapped_audit.cjs');
const sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,k)=>a.map(x=>x*k);
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>Math.hypot(...a);
const ensure=(v,m)=>{if(!v)throw Error(m)};
const EPS=1e-10,edgeKey=(a,b)=>a<b?a+','+b:b+','+a;
function triangleQuality(points,t){
 const a=sub(points[t[1]],points[t[0]]),b=sub(points[t[2]],points[t[0]]),c=sub(b,a);
 return norm(cross(a,b))/(dot(a,a)+dot(b,b)+dot(c,c));
}
function triangles(points,ids,shape){
 if(ids.length===3)return [ids.slice()];
 const o=points[ids[0]],q=ids.map(i=>sub(points[i],o)),normal=shape.normal;
 const turn=(a,b,c)=>dot(cross(sub(q[b],q[a]),sub(q[c],q[a])),normal);
 const tol=EPS*shape.scale*shape.scale,ring=ids.map((_,i)=>i),out=[];
 // Projected ear clipping; all triangles use original vertices. Reject
 // non-simple/degenerate projections instead of silently removing edges.
 while(ring.length>3){
  let best=-1,score=-Infinity;
  for(let j=0;j<ring.length;j++){
   const a=ring[(j+ring.length-1)%ring.length],b=ring[j],c=ring[(j+1)%ring.length],t=turn(a,b,c);
   if(!(t>tol))continue;
   if(ring.some(k=>k!==a&&k!==b&&k!==c&&turn(a,b,k)>=-tol&&turn(b,c,k)>=-tol&&turn(c,a,k)>=-tol))continue;
   const quality=t/(norm(sub(q[a],q[b]))**2+norm(sub(q[b],q[c]))**2+norm(sub(q[c],q[a]))**2);
   if(quality>score){score=quality;best=j}
  }
  ensure(best>=0,'No valid projected ear (non-simple or degenerate face)');
  out.push([ring[(best+ring.length-1)%ring.length],ring[best],ring[(best+1)%ring.length]].map(i=>ids[i]));
  ring.splice(best,1)
 }
 ensure(turn(...ring)>tol,'Degenerate final projected triangle');
 out.push(ring.map(i=>ids[i]));
 const edges=new Map(),vector=[0,0,0];
 for(const t of out){
  const a=mul(cross(sub(points[t[1]],points[t[0]]),sub(points[t[2]],points[t[0]])),.5);
  for(let d=0;d<3;d++)vector[d]+=a[d];
  for(let i=0;i<3;i++){const x=t[i],y=t[(i+1)%3],key=edgeKey(x,y),e=edges.get(key)||[0,0];e[0]++;e[1]+=x<y?1:-1;edges.set(key,e)}
 }
 for(let j=0;j<ids.length;j++){const a=ids[j],b=ids[(j+1)%ids.length],key=edgeKey(a,b),e=edges.get(key);ensure(e&&e[0]===1&&e[1]===(a<b?1:-1),'Source ring edge lost');edges.delete(key)}
 ensure([...edges.values()].every(e=>e[0]===2&&e[1]===0),'Triangulation is not conformal');
 ensure(norm(sub(vector,mul(shape.normal,shape.area)))<=1e-9*shape.area,'Original face area vector changed');
 return out;
}
// A face with almost-collinear edge nodes is not well served by a
// vertex-only triangulation. Insert one shared interior face point only
// when it improves the minimum triangle quality. Its fan is an explicit
// common surface for both original cells, never an independent owner fan.
function qualityTriangles(points,ids,shape){
 const ear=triangles(points,ids,shape);
 if(ids.length<4)return ear;
 const quality=t=>t.reduce((s,x)=>Math.min(s,triangleQuality(points,x)),Infinity);
 const before=quality(ear),o=points[ids[0]],ring=ids.map(i=>sub(points[i],o));
 const mean=add(o,mul(ring.reduce(add,[0,0,0]),1/ring.length));
 const candidates=[mean,shape.center];
 let best=null,score=before;
 for(const center of candidates){
  const p=sub(center,o);
  if(ring.some((x,i)=>dot(cross(sub(ring[(i+1)%ring.length],x),sub(p,x)),shape.normal)<=EPS*shape.scale*shape.scale))continue;
  const index=points.length;points.push(center);
  const fan=ids.map((x,i)=>[x,ids[(i+1)%ids.length],index]),q=quality(fan);
  points.pop();
  if(q>score*1.05){best=center;score=q}
 }
 // Avoid adding face points to well-shaped quads: limit use to the
 // almost-collinear/skinny regime. Selection is a design heuristic, not
 // a weakened mesh acceptance criterion.
 if(!best||before>=0.035)return ear;
 const index=points.length;points.push(best);
 const fan=ids.map((x,i)=>[x,ids[(i+1)%ids.length],index]);
 const vector=fan.reduce((v,t)=>add(v,mul(cross(sub(points[t[1]],points[t[0]]),sub(points[t[2]],points[t[0]])),.5)),[0,0,0]);
 ensure(norm(sub(vector,mul(shape.normal,shape.area)))<=1e-9*shape.area,'Shared fan area vector changed');
 return fan;
}
// Exact small-dimensional active-constraint enumeration in normalized
// local coordinates: maximize the radius of a ball inside all oriented
// face half-spaces. Only used for hard cells; no threshold relaxation.
function maxMargin(planes){
 let best=null,bestRadius=-Infinity;
 function solve(rows){
  const a=rows.map(p=>[...p.n,1,p.d]);
  for(let j=0;j<4;j++){
   let k=j;for(let i=j+1;i<4;i++)if(Math.abs(a[i][j])>Math.abs(a[k][j]))k=i;
   if(Math.abs(a[k][j])<1e-12)return null;
   [a[j],a[k]]=[a[k],a[j]];const d=a[j][j];for(let l=j;l<5;l++)a[j][l]/=d;
   for(let i=0;i<4;i++)if(i!==j){const c=a[i][j];for(let l=j;l<5;l++)a[i][l]-=c*a[j][l]}
  }
  return a.map(row=>row[4])
 }
 for(let i=0;i<planes.length;i++)for(let j=i+1;j<planes.length;j++)for(let k=j+1;k<planes.length;k++)for(let l=k+1;l<planes.length;l++){
  const v=solve([planes[i],planes[j],planes[k],planes[l]]);if(!v||v.some(x=>!Number.isFinite(x)))continue;
  const x=v.slice(0,3),radius=v[3];
  if(radius<=bestRadius||planes.some(p=>dot(p.n,x)+radius>p.d+1e-10))continue;
  const verified=planes.reduce((s,p)=>Math.min(s,p.d-dot(p.n,x)),Infinity);
  if(verified>bestRadius){best=x;bestRadius=verified}
 }
 return {x:best,radius:bestRadius};
}
function kernel(points,rings,initial,forceMaximum=false){
 const vertices=[...new Set(rings.flat())].map(i=>points[i]),origin=vertices[0];
 const scale=vertices.reduce((s,v)=>Math.max(s,norm(sub(v,origin))),0);
 ensure(scale>0&&Number.isFinite(scale),'Invalid kernel scale');
 const planes=rings.map(ids=>{
  const f=faceShape(points,ids),n=f.normal;
  return {n,d:dot(n,mul(sub(f.center,origin),1/scale))};
 });
 let x=mul(sub(initial,origin),1/scale);
 // Find a strict common half-space interior, with fixed numerical margin.
 // If the intersection cannot be established, fail closed, never clip cells.
 const margin=1e-7;
 for(let i=0;!forceMaximum&&i<4096;i++){
  let worst=-Infinity,p=null;
  for(const a of planes){const e=dot(a.n,x)-a.d;if(e>worst){worst=e;p=a}}
  if(worst<=-margin)return {point:add(origin,mul(x,scale)),relativeMargin:-worst};
  x=sub(x,mul(p.n,worst+2*margin));
 }
 const optimum=maxMargin(planes);
 if(optimum.x&&optimum.radius>=margin)return {point:add(origin,mul(optimum.x,scale)),relativeMargin:optimum.radius};
 throw Error('No strict interior kernel established; maximum verified margin='+optimum.radius);
}
function pyramidScore(points,ring,apex){
 const p=ring.map(i=>points[i]).concat([apex]),local=ring.map((_,i)=>i);
 const faces=[local,...local.map((a,i)=>[local[(i+1)%local.length],a,local.length])];
 const f=faces.map(ids=>nativeFace(p,ids));
 let worst=-Infinity;
 for(let i=0;i<f.length;i++)for(let j=0;j<f.length;j++)if(i!==j){
  const d=sub(f[j].center,f[i].center),len=norm(d);
  if(!len)return Infinity;
  worst=Math.max(worst,dot(f[i].normal,d)/len)
 }
 return worst;
}
const pyramidPass=(points,ring,apex)=>pyramidScore(points,ring,apex)<=-1e-6;
function nativeVolumes(m){
 const faces=m.faces.map(ids=>{const shape=faceShape(m.points,ids),f=nativeFace(m.points,ids);return {...f,area:shape.area}});
 return m.cells.map((ids,c)=>{
  const origin=faces[ids[0]].center;
  const volume=ids.reduce((sum,i)=>sum+(m.owner[i]===c?1:-1)*faces[i].area*dot(faces[i].normal,sub(faces[i].center,origin))/3,0);
  ensure(Number.isFinite(volume)&&volume>0,'Invalid positive native-convention volume at '+c);
  return volume;
 });
}
function rebuild(m,seed,limit,ms){
 ensure(Number.isSafeInteger(limit)&&limit>=m.cells.length,'Invalid original cell budget');
 ensure(m.patches.every(p=>['wall','patch'].includes(p.type)),'Unsupported boundary type');
 ms.verifyCellShells(m);
 const selected=new Set(seed),split=new Set(),shape=m.faces.map(ids=>faceShape(m.points,ids)),tri=new Map(),apex=new Map(),margin=new Map(),queue=[...selected],queued=new Set(queue);
 ensure(queue.length&&queue.every(c=>Number.isSafeInteger(c)&&c>=0&&c<m.cells.length),'Invalid native seed IDs');
 const workingPoints=m.points.map(v=>v.slice());
 const getTri=f=>{if(!tri.has(f))tri.set(f,qualityTriangles(workingPoints,m.faces[f],shape[f]));return tri.get(f)};
 const parts=f=>split.has(f)?getTri(f):[m.faces[f]];
 const orient=(c,f,ids)=>m.owner[f]===c?ids:ids.slice().reverse();
 // Maintain the exact projected count incrementally. Repeated whole-set
 // counting inside the growing closure was quadratic in transition cells.
 let projectedCount=m.cells.length;
 for(const c of selected)projectedCount+=m.cells[c].length-1;
 const count=()=>projectedCount;
 const enqueue=c=>{if(c!==undefined){
  if(!selected.has(c)){selected.add(c);projectedCount+=m.cells[c].reduce((n,f)=>n+parts(f).length,0)-1}
  if(!queued.has(c)){queue.push(c);queued.add(c)}
 }}
 const splitFace=f=>{
  if(split.has(f))return;
  // A warped physical boundary would change CAD shape. This prototype
  // explicitly rejects that case. Planar polygon subdivision is allowed.
  ensure(f<m.neighbour.length||shape[f].planar,'Warped CAD boundary cannot be rebuilt');
  ensure(m.faces[f].length>3,'Cannot subdivide an existing triangle');
  const pieces=getTri(f),delta=pieces.length-1;
  for(const c of [m.owner[f],m.neighbour[f]])if(c!==undefined&&selected.has(c))projectedCount+=delta;
  split.add(f);enqueue(m.owner[f]);enqueue(m.neighbour[f]);
  ensure(count()<=limit,'Reconstruction exceeds original cell budget');
 };
 ensure(count()<=limit,'Reconstruction exceeds original cell budget');
 for(let q=0;q<queue.length;q++){
  const c=queue[q];queued.delete(c);
  for(const f of m.cells[c])if(!shape[f].convex||shape[f].collinear)splitFace(f);
  ensure(count()<=limit,'Reconstruction exceeds original cell budget');
  // Even unsplit warped faces must admit the same interior point on
  // every triangle of a valid explicit projected surface representation.
  const rings=m.cells[c].flatMap(f=>(shape[f].planar&&!split.has(f)?[m.faces[f]]:getTri(f)).map(ids=>orient(c,f,ids)));
  const vertices=[...new Set(rings.flat())],o=workingPoints[vertices[0]],mean=add(o,mul(vertices.map(i=>sub(workingPoints[i],o)).reduce(add,[0,0,0]),1/vertices.length));
  let k;try{k=kernel(workingPoints,rings,mean)}catch(e){
   throw Error('Cell '+c+': '+e.message+'; source rings='+JSON.stringify(m.cells[c].map(f=>({f,xyz:m.faces[f].map(i=>m.points[i]),triangulation:getTri(f)}))))
  }
  const badTriangle=point=>m.cells[c].some(f=>parts(f).some(ids=>ids.length===3&&!pyramidPass(workingPoints,orient(c,f,ids),point)));
  if(badTriangle(k.point)){
   const optimal=kernel(workingPoints,rings,mean,true);
   if(!badTriangle(optimal.point)||optimal.relativeMargin>k.relativeMargin)k=optimal;
  }
  apex.set(c,k.point);margin.set(c,k.relativeMargin);
  for(const f of m.cells[c])for(const ids of parts(f)){
   if(pyramidPass(workingPoints,orient(c,f,ids),k.point))continue;
   ensure(!split.has(f)&&ids.length>3,'Cell '+c+' has invalid pyramid on source face '+f+'; witness='+JSON.stringify({ring:ids.map(i=>workingPoints[i]),source:m.faces[f].map(i=>m.points[i]),apex:k.point,relativeMargin:k.relativeMargin,score:pyramidScore(workingPoints,orient(c,f,ids),k.point)}));
   splitFace(f);
  }
  ensure(count()<=limit,'Reconstruction exceeds original cell budget');
 }
 const n=count(),points=workingPoints,sourceOf=[],assigned=[],top=new Map();
 ensure(n===m.cells.length-selected.size+[...selected].reduce((sum,c)=>sum+m.cells[c].reduce((k,f)=>k+parts(f).length,0),0),'Incremental cell budget accounting mismatch');
 for(let c=0;c<m.cells.length;c++){
  if(!selected.has(c)){assigned[c]=sourceOf.length;sourceOf.push(c);continue}
  top.set(c,points.length);points.push(apex.get(c));
  const ix=new Map();for(const f of m.cells[c])ix.set(f,parts(f).map(()=>{const id=sourceOf.length;sourceOf.push(c);return id}));assigned[c]=ix
 }
 const id=(c,f,k)=>selected.has(c)?assigned[c].get(f)[k]:assigned[c];
 const patch=new Int32Array(m.faces.length).fill(-1);
 for(let j=0;j<m.patches.length;j++){const p=m.patches[j];for(let f=p.start;f<p.start+p.count;f++)patch[f]=j}
 const records=[];
 for(let f=0;f<m.faces.length;f++)for(let k=0;k<parts(f).length;k++){
  const a=m.owner[f],b=m.neighbour[f];records.push({ids:parts(f)[k].slice(),a:id(a,f,k),b:b===undefined?null:id(b,f,k),patch:patch[f],sourceFace:f});
 }
 for(const c of selected){
  const edges=new Map();
  for(const f of m.cells[c])for(let k=0;k<parts(f).length;k++){
   const ring=orient(c,f,parts(f)[k]),a=id(c,f,k);
   for(let j=0;j<ring.length;j++){
    const x=ring[j],y=ring[(j+1)%ring.length],key=edgeKey(x,y),prior=edges.get(key);
    if(!prior){edges.set(key,{x,y,a,done:false});continue}
    ensure(!prior.done&&prior.x===y&&prior.y===x&&prior.a!==a,'Invalid oriented rebuilt cell edge');
    prior.done=true;records.push({ids:[prior.y,prior.x,top.get(c)],a:prior.a,b:a,patch:-1});
   }
  }
  ensure([...edges.values()].every(e=>e.done),'Open rebuilt shell');
 }
 ensure(sourceOf.length===n,'Unexpected output cell count');
 // Triangulations used only for kernel checks may introduce unused
 // virtual face points. Compact new points but retain all original IDs.
 const used=new Set(records.flatMap(r=>r.ids)),remap=new Map(),compact=m.points.map(v=>v.slice());
 for(let i=m.points.length;i<points.length;i++)if(used.has(i)){remap.set(i,compact.length);compact.push(points[i])}
 for(const r of records)r.ids=r.ids.map(i=>i<m.points.length?i:remap.get(i));
 const mesh=pack(compact,records,m.patches,n);ms.verifyCellShells(mesh);
 const old=nativeVolumes(m),v=nativeVolumes(mesh),after=new Float64Array(old.length);
 for(let c=0;c<n;c++)after[sourceOf[c]]+=v[c];
 const total=a=>a.reduce((sum,x)=>sum+x,0),before=total(old),end=total(after);
 const domainError=Math.abs(before-end)/before,errors=old.map((v,i)=>Math.abs(after[i]-v)/v);
 ensure(domainError<=1e-9,'Domain native-convention volume changed');
 // Internal warped-face triangulation may redistribute the volume between
 // original neighbours. Measure it explicitly; no per-cell conservation claim.
 const maxSourceVolumeChange=errors.reduce((a,b)=>Math.max(a,b),0),meanSourceVolumeChange=total(errors)/errors.length;
 for(let j=0;j<m.patches.length;j++){
  const area=(mesh,p)=>{let a=0;for(let i=p.start;i<p.start+p.count;i++)a+=ms.faceGeometry(mesh,i).area_m2;return a};
  const a=area(m,m.patches[j]),b=area(mesh,mesh.patches[j]);
  ensure(Math.abs(a-b)<=1e-9*Math.max(a,b,1e-30),'CAD boundary area changed');
 }
 const check=audit(mesh,[]);ensure(!check.outside.length,'Independent cell-plane rejects remain: '+check.outside.length);
 return {mesh,receipt:{schema:'foamlens/experimental-warped-transition/1',sourceCells:m.cells.length,outputCells:n,seedCells:seed.length,rebuiltCells:selected.size,splitFaces:split.size,warpedSplitFaces:[...split].filter(f=>!shape[f].planar).length,sharedFacePoints:compact.length-m.points.length-selected.size,domainError,maxSourceVolumeChange,meanSourceVolumeChange,minimumRelativeKernelMargin:[...margin.values()].reduce((a,b)=>Math.min(a,b),Infinity),sourceOf,qualityCertified:false,solverReady:false}};
}
function run(){
 const fs=require('node:fs'),path=require('node:path'),[sourceRaw,targetRaw,limitRaw]=process.argv.slice(2);
 ensure(sourceRaw&&targetRaw&&limitRaw,'Usage: original-case fresh-case original-budget');
 const source=path.resolve(sourceRaw),target=path.resolve(targetRaw);
 ensure(!fs.existsSync(target),'Target must be fresh');
 const ms=loadCore(fs,path),poly=path.join(source,'constant','polyMesh'),read=f=>fs.readFileSync(path.join(poly,f),'utf8');
 const m=ms.poly(Object.fromEntries(['points','faces','owner','neighbour','boundary'].map(f=>[f,read(f)])));
 const log=fs.readFileSync(path.join(source,'checkMesh.log'),'utf8'),n=Number(log.match(/Concave cells \(using face planes\) found, number of cells:\s*(\d+)/)?.[1]);
 const ids=ms.readSet(read('sets/concaveCells'),'concaveCells',m).values;
 ensure(n===ids.length&&n>0,'Original native defect receipt mismatch');
 const sourceAudit=audit(m,ids);ensure(!sourceAudit.missing.length&&!sourceAudit.outside.length,'Original native defect IDs mismatch');
 const {mesh,receipt}=rebuild(m,ids,Number(limitRaw),ms);
 fs.mkdirSync(target);fs.mkdirSync(path.join(target,'constant','polyMesh'),{recursive:true});fs.mkdirSync(path.join(target,'system'));
 fs.copyFileSync(path.join(source,'system','controlDict'),path.join(target,'system','controlDict'));
 for(const [name,value] of Object.entries(serialize(mesh)))fs.writeFileSync(path.join(target,'constant','polyMesh',name),value);
 fs.writeFileSync(path.join(target,'warped-rebuild-receipt.json'),JSON.stringify(receipt,null,2)+'\n');
 console.log('WARPED_REBUILD '+JSON.stringify({...receipt,sourceOf:undefined}));
}
module.exports={triangles,qualityTriangles,triangleQuality,kernel,maxMargin,pyramidScore,pyramidPass,nativeVolumes,rebuild};
if(require.main===module)run();
