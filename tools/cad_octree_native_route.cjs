'use strict';
// Shared production candidate adapter: the geometry is the same core
// that passes the standalone Foundation fixtures. No case-supplied code.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {faceShape,serialize,loadCore}=require('./cad_octree_transition_rebuild.cjs');
const {audit}=require('./cad_octree_snapped_audit.cjs');
const {rebuild,nativeVolumes}=require('./cad_octree_warped_rebuild.cjs');
const requireThat=(v,m)=>{if(!v)throw Error(m)};
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const word=s=>/^[A-Za-z_][A-Za-z0-9_.:-]*$/.test(s);
function tokens(text){
 requireThat(typeof text==='string'&&text.length<=48*1024*1024&&!text.includes('\0'),'Unsupported metadata size or format');
 const re=/\s+|\/\/[^\r\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|[(){}[\];]|[^\s(){}[\];"]+/gy,a=[];
 let pos=0;
 while(pos<text.length){re.lastIndex=pos;const m=re.exec(text);requireThat(m,'Invalid metadata token');pos=re.lastIndex;if(/^\s|^\/[/*]/.test(m[0]))continue;requireThat(!m[0].startsWith('#')&&!m[0].startsWith('$'),'Unsupported metadata directive');a.push({v:m[0],start:m.index,end:pos})}
 return a;
}
function cursor(text){
 const t=tokens(text);let i=0;
 const peek=()=>t[i]?.v,take=()=>{requireThat(i<t.length,'Unexpected metadata EOF');return t[i++]},expect=v=>{const a=take();requireThat(a.v===v,'Expected '+v);return a};
 const dict=()=>{
  expect('{');const out=new Map();
  while(peek()!=='}'){
   const key=take().v;requireThat(word(key)&&!out.has(key),'Invalid or duplicate metadata key '+key);
   const val=[],start=i;let stack=[];
   while(peek()!==';'||stack.length){
    const x=take(),v=x.v;requireThat(v!=='}'||stack.length,'Missing metadata semicolon');
    if(['(','[','{'].includes(v))stack.push({'(':')','[':']','{':'}'}[v]);
    else if([')',']','}'].includes(v))requireThat(stack.pop()===v,'Unbalanced metadata value');
    val.push(x);
   }
   expect(';');requireThat(i>start+1,'Empty metadata value');out.set(key,val);
  }
  expect('}');return out;
 };
 const scalar=(d,k)=>{const a=d.get(k);requireThat(a?.length===1,'Missing scalar '+k);return a[0].v};
 const integer=v=>{requireThat(/^\d+$/.test(v)&&Number.isSafeInteger(Number(v)),'Invalid native label');return Number(v)};
 const header=object=>{expect('FoamFile');const h=dict();requireThat(scalar(h,'format')==='ascii'&&scalar(h,'object')===object,'Wrong native metadata header '+object);return h};
 const end=()=>{if(peek()===';')take();requireThat(i===t.length,'Unexpected trailing metadata')};
 return {peek,take,expect,dict,scalar,integer,header,end};
}
function named(text,object){
 const c=cursor(text);c.header(object);const n=c.integer(c.take().v),out=[],seen=new Set();requireThat(n<=500000,'Metadata named-list limit');c.expect('(');
 for(let i=0;i<n;i++){const name=c.take().v;requireThat(word(name)&&!seen.has(name),'Invalid or duplicate metadata name');seen.add(name);out.push({name,dict:c.dict()})}
 c.expect(')');c.end();return out;
}
function listValue(a,kind){
 requireThat(Array.isArray(a)&&a.length>=3,'Missing native zone labels');
 const v=a.map(x=>x.v),nIndex=/^\d+$/.test(v[0])?0:1;
 const nativeKind=kind==='surfaceIndex'?'label':kind;
 if(nIndex)requireThat(v[0]==='List<'+nativeKind+'>'||v[0]===nativeKind+'List','Unexpected metadata list class');
 const n=Number(v[nIndex]);requireThat(/^\d+$/.test(v[nIndex])&&Number.isSafeInteger(n)&&n<=5000000,'Invalid native list count');
 const open=v[nIndex+1],close=v.at(-1);let items=v.slice(nIndex+2,-1);
 if(open==='{'){requireThat(close==='}'&&items.length===1,'Invalid uniform metadata');items=Array(n).fill(items[0])}
 else requireThat(open==='('&&close===')'&&items.length===n,'Native metadata count mismatch');
 if(kind==='bool')return items.map(x=>{requireThat(['0','1','true','false'].includes(x),'Invalid flipMap value');return x==='1'||x==='true'});
 return items.map(x=>{requireThat((/^\d+$/.test(x)||kind==='surfaceIndex'&&x==='-1')&&Number.isSafeInteger(Number(x)),'Invalid metadata label');return Number(x)});
}
function labelField(text,object,count){
 const c=cursor(text);c.header(object);const vals=[];while(c.peek()!==undefined){if(c.peek()===';'){c.take();break}vals.push(c.take())}c.end();
 const a=listValue(vals,object==='surfaceIndex'?'surfaceIndex':'label');requireThat(a.length===count,'Refinement lineage length mismatch');return a;
}
function boundaryText(text,source,target){
 const patches=named(text,'boundary'),edits=[];
 requireThat(patches.length===source.patches.length&&patches.length===target.patches.length,'Boundary patch inventory changed');
 for(let i=0;i<patches.length;i++){
  const {name,dict}=patches[i],a=source.patches[i],b=target.patches[i];
  requireThat(name===a.name&&a.name===b.name&&a.type===b.type&&['patch','wall'].includes(a.type),'Unsupported boundary patch change');
  for(const [key,old,next] of [['startFace',a.start,b.start],['nFaces',a.count,b.count]]){
   const x=dict.get(key);requireThat(x?.length===1&&Number(x[0].v)===old,'Source boundary range mismatch');edits.push({start:x[0].start,end:x[0].end,text:String(next)})
  }
 }
 let s=text;for(const e of edits.sort((a,b)=>b.start-a.start))s=s.slice(0,e.start)+e.text+s.slice(e.end);return s;
}
const zoneTypes={cellZones:['cellZone','cellLabels','cell'],faceZones:['faceZone','faceLabels','face'],pointZones:['pointZone','pointLabels','point']};
function readZones(text,object,limit){
 const [type,key,kind]=zoneTypes[object];
 return named(text,object).map(({name,dict})=>{
  requireThat(dict.get('type')?.length===1&&dict.get('type')[0].v===type,'Unsupported native zone type');
  requireThat([...dict.keys()].every(k=>['type',key,...(kind==='face'?['flipMap']:[])].includes(k)),'Unsupported zone metadata; refusing loss');
  const labels=listValue(dict.get(key),'label');
  requireThat(labels.every(x=>x<limit)&&new Set(labels).size===labels.length,'Zone IDs outside source or duplicate');
  const flips=kind==='face'?listValue(dict.get('flipMap'),'bool'):null;
  requireThat(flips===null||flips.length===labels.length,'Face-zone flipMap mismatch');
  return {name,labels,flips};
 });
}
function zoneText(object,zones){
 const [type,key,kind]=zoneTypes[object],list=(name,values)=>'List<'+name+'> '+values.length+'\n(\n'+values.join('\n')+'\n)';
 return 'FoamFile { version 2.0; format ascii; class regIOobject; location "constant/polyMesh"; object '+object+'; }\n'+zones.length+'\n(\n'+zones.map(z=>z.name+'\n{\n type '+type+';\n '+key+' '+list('label',z.labels)+';\n'+(kind==='face'?' flipMap '+list('bool',z.flips.map(x=>x?1:0))+';\n':'')+'}').join('\n')+'\n)\n';
}
function transferMetadata(source,target,receipt,raw,ms){
 const sourceOf=receipt.sourceOf,children=Array.from({length:source.cells.length},()=>[]),faceChildren=Array.from({length:source.faces.length},()=>[]);
 requireThat(sourceOf.length===target.cells.length&&target.faceSource.length===target.faces.length&&target.faceFlipped.length===target.faces.length,'Missing exact topology lineage');
 sourceOf.forEach((c,i)=>{requireThat(children[c],'Invalid cell lineage');children[c].push(i)});
 target.faceSource.forEach((f,i)=>{if(f===null)return;requireThat(faceChildren[f],'Invalid face lineage');faceChildren[f].push(i)});
 requireThat(children.every(a=>a.length)&&faceChildren.every(a=>a.length),'Source topology disappeared');
 requireThat(source.points.every((p,i)=>p.every((v,d)=>v===target.points[i]?.[d])),'Source point identity changed');
 const files={boundary:boundaryText(raw.boundary,source,target)},zones={},protectedFaces=new Set();
 const sourceZones=Object.fromEntries(Object.entries(zoneTypes).filter(([k])=>raw[k]!=null).map(([k,v])=>[k,readZones(raw[k],k,{cell:source.cells.length,face:source.faces.length,point:source.points.length}[v[2]])]));
 const memberships=Array.from({length:source.cells.length},()=>[]);
 for(const [i,z] of (sourceZones.cellZones||[]).entries())for(const c of z.labels)memberships[c].push(i);
 for(let f=0;f<source.neighbour.length;f++)if(memberships[source.owner[f]].join(',')!==memberships[source.neighbour[f]].join(','))protectedFaces.add(f);
 for(const z of sourceZones.faceZones||[])for(const f of z.labels)protectedFaces.add(f);
 for(const f of protectedFaces)if(faceChildren[f].length>1)requireThat(faceShape(source.points,source.faces[f]).planar,'Warped zone/interface subdivision would change original interface geometry');
 const before=nativeVolumes(source),after=nativeVolumes(target),volume=(v,ids)=>ids.reduce((s,i)=>s+v[i],0);
 for(const [object,original] of Object.entries(sourceZones)){
  const kind=zoneTypes[object][2],result=original.map(z=>{
   const labels=kind==='cell'?z.labels.flatMap(c=>children[c]):kind==='face'?z.labels.flatMap(f=>faceChildren[f]):z.labels.slice();
   const flips=kind==='face'?z.labels.flatMap((f,i)=>faceChildren[f].map(j=>z.flips[i]!==target.faceFlipped[j])):null;
   if(kind==='cell'){
    const a=volume(before,z.labels),b=volume(after,labels);requireThat(Math.abs(a-b)<=1e-9*Math.max(a,b,1e-30),'Cell-zone volume changed: '+z.name);
   }
   return {name:z.name,labels,flips}
  });
  files[object]=zoneText(object,result);
  const round=readZones(files[object],object,{cell:target.cells.length,face:target.faces.length,point:target.points.length}[kind]);
  requireThat(JSON.stringify(round)===JSON.stringify(result),'Native zone round-trip mismatch');
  zones[object]=result.map((z,i)=>({name:z.name,sourceCount:original[i].labels.length,outputCount:z.labels.length}));
 }
 const lineage={sourceOf,faceSource:target.faceSource,faceFlipped:target.faceFlipped,originalPointCount:source.points.length,sourceCellLevel:raw.cellLevel==null?null:labelField(raw.cellLevel,'cellLevel',source.cells.length),sourcePointLevel:raw.pointLevel==null?null:labelField(raw.pointLevel,'pointLevel',source.points.length),sourceSurfaceIndex:raw.surfaceIndex==null?null:labelField(raw.surfaceIndex,'surfaceIndex',source.faces.length)};
 // Foundation meshRefinement maintains intersections of original cell-centre
 // segments with CAD surfaces and recomputes changed faces. New cell centres
 // invalidate the cache, even if a face retained the same vertices. Preserve
 // original signed labels and exact bytes, never emit a stale live cache.
 const originalRefinementMetadata=Object.fromEntries(['cellLevel','pointLevel','level0Edge','refinementHistory','surfaceIndex'].filter(k=>raw[k]!=null).map(k=>[k,raw[k]]));
 // Never emit inherited levels as if they were valid native refinement
 // history: the rebuilt cells are not a restartable octree.
 return {files,lineage,zones,originalRefinementMetadata,protectedFaceCount:protectedFaces.size,refinementRestartSupported:false};
}
function run(source,target,limit){
 const started=process.hrtime.bigint();
 requireThat(Number.isSafeInteger(limit)&&limit>0&&limit<=350000,'Invalid original requested cell budget');
 requireThat(!fs.existsSync(target),'Target must be a new isolated directory');
 const poly=path.join(source,'constant','polyMesh'),read=(dir,name)=>{const p=path.join(dir,name),stat=fs.lstatSync(p);requireThat(stat.isFile()&&!stat.isSymbolicLink()&&stat.size<=48*1024*1024,'Unsafe or oversized native file '+name);return fs.readFileSync(p,'utf8')};
 const required=['points','faces','owner','neighbour','boundary'],optional=['cellZones','faceZones','pointZones','cellLevel','pointLevel','level0Edge','refinementHistory','surfaceIndex'];
 for(const entry of fs.readdirSync(poly,{withFileTypes:true})){
  requireThat(!entry.isSymbolicLink(),'Linked original topology metadata');
  if(entry.isDirectory()){requireThat(entry.name==='sets','Unsupported topology directory '+entry.name);continue}
  requireThat(entry.isFile()&&[...required,...optional].includes(entry.name),'Unsupported original topology metadata '+entry.name);
 }
 const raw=Object.fromEntries([...required,...optional.filter(n=>fs.existsSync(path.join(poly,n)))].map(n=>[n,read(poly,n)]));
 const ms=loadCore(fs,path),m=ms.poly(raw),log=read(source,'checkMesh.log');
 requireThat(read(source,'checkMesh.exit').trim()==='0','Source checkMesh did not complete');
 const count=Number(log.match(/Concave cells \(using face planes\) found, number of cells:\s*(\d+)/)?.[1]);
 const ids=ms.readSet(read(path.join(poly,'sets'),'concaveCells'),'concaveCells',m).values;
 requireThat(count===ids.length&&count>0,'Original native defect count mismatch');
 const original=audit(m,ids);requireThat(!original.missing.length&&!original.outside.length,'Original native defect ID mismatch');
 const {mesh,receipt}=rebuild(m,ids,limit,ms),meta=transferMetadata(m,mesh,receipt,raw,ms),output={...serialize(mesh),...meta.files};
 // Independent parser of exact outgoing bytes, before native checkMesh.
 const round=ms.poly(output);ms.verifyCellShells(round);requireThat(round.cells.length===receipt.outputCells,'Rebuilt serialized cell count mismatch');
 fs.mkdirSync(target);fs.mkdirSync(path.join(target,'constant','polyMesh'),{recursive:true});fs.mkdirSync(path.join(target,'system'));
 fs.copyFileSync(path.join(source,'system','controlDict'),path.join(target,'system','controlDict'));
 for(const [name,value] of Object.entries(output))fs.writeFileSync(path.join(target,'constant','polyMesh',name),value);
 const {sourceOf,...summary}=receipt;
 const resources={elapsedMs:Number(process.hrtime.bigint()-started)/1e6,maxRssKiB:process.resourceUsage().maxRSS};
 const evidence={...summary,resources,schema:'foamlens/native-octree-reconstruction/1',lineage:meta.lineage,zones:meta.zones,protectedFaceCount:meta.protectedFaceCount,refinementRestartSupported:false,originalNativeCheckSha256:hash(log),sourceHashes:Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,hash(v)])),outputHashes:Object.fromEntries(Object.entries(output).map(([k,v])=>[k,hash(v)])),originalRefinementMetadata:meta.originalRefinementMetadata,originalMetadataNotReused:Object.keys(meta.originalRefinementMetadata),qualityCertified:false,solverReady:false};
 fs.writeFileSync(path.join(target,'reconstruction-receipt.json'),JSON.stringify(evidence)+'\n');
 console.log('NATIVE_OCTREE_RECONSTRUCTION '+JSON.stringify({...summary,resources,zoneSummary:meta.zones,protectedFaceCount:meta.protectedFaceCount}));
}
module.exports={transferMetadata,readZones,zoneText,boundaryText,labelField,run};
if(require.main===module){const [source,target,limit]=process.argv.slice(2);run(path.resolve(source),path.resolve(target),Number(limit))}
