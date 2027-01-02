'use strict';
// Disposable manufactured fields: this is a native OpenFOAM post-processing
// reference, not a solved casting experiment or a solver accuracy claim.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const [mode,dir]=process.argv.slice(2);
if(!dir||!['prepare','verify'].includes(mode))throw Error('Usage: node tools/thermal_hotspot_foundation_fixture.cjs prepare|verify <disposable case>');
const times=[1,2,5],temps=[[900,890,800],[850,860,830],[700,740,760]],phase=[[1,1,1],[.1,.01,.8],[0,0,.1]],centers=[[.5,.5,.5],[2,.5,.5],[3.5,.5,.5]];
const header=(cls,obj)=>'FoamFile\n{\n version 2.0;\n format ascii;\n class '+cls+';\n object '+obj+';\n}\n';
const read=rel=>fs.readFileSync(path.join(dir,rel),'utf8');
const write=(rel,s)=>{const p=path.join(dir,rel);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,s)};
const dict=(name,body)=>write('system/'+name,header('dictionary',name)+body+'\n');
function prepare(){
 if(fs.existsSync(dir)&&fs.readdirSync(dir).length)throw Error('Fixture target must be an empty disposable directory');
 const vertices=[],blocks=[];
 for(const x of [0,1,3,4])vertices.push('('+x+' 0 0)','('+x+' 1 0)','('+x+' 1 1)','('+x+' 0 1)');
 for(let i=0;i<3;i++){const a=4*i,b=a+4;blocks.push('hex ('+[a,b,b+1,a+1,a+3,b+3,b+2,a+2].join(' ')+') (1 1 1) simpleGrading (1 1 1)')}
 dict('blockMeshDict','scale 1;\nvertices\n(\n'+vertices.join('\n')+'\n);\nblocks\n(\n'+blocks.join('\n')+'\n);\nedges ();\nboundary ();\ndefaultPatch { name walls; type wall; }\nmergePatchPairs ();');
 dict('controlDict','application foamRun;\nstartFrom startTime;\nstartTime 1;\nstopAt endTime;\nendTime 5;\ndeltaT 1;\nwriteControl timeStep;\nwriteInterval 1;\nwriteFormat ascii;\nwritePrecision 12;\nwriteCompression off;\ntimeFormat general;\ntimePrecision 12;\nrunTimeModifiable false;\nfunctions\n{\n    #includeFunc cellMax(T)\n    nativeProbes\n    {\n        type probes;\n        libs ("libsampling.so");\n        fields (T);\n        probeLocations ((0.5 0.5 0.5) (2 0.5 0.5) (3.5 0.5 0.5));\n        interpolationScheme cell;\n    }\n}');
 dict('fvSchemes','ddtSchemes { default steadyState; }\ngradSchemes { default Gauss linear; }\ndivSchemes { default none; }\nlaplacianSchemes { default Gauss linear corrected; }\ninterpolationSchemes { default linear; }\nsnGradSchemes { default corrected; }');
 dict('fvSolution','solvers {}');
 for(let i=0;i<times.length;i++)for(const [name,dimensions,values] of [['T','[0 0 0 1 0 0 0]',temps[i]],['alphaL','[0 0 0 0 0 0 0]',phase[i]]]){
  write(times[i]+'/'+name,header('volScalarField',name)+'dimensions '+dimensions+';\ninternalField nonuniform List<scalar>\n3\n(\n'+values.join('\n')+'\n);\nboundaryField\n{\n walls { type zeroGradient; }\n}\n')
 }
 console.log('Prepared disposable unequal-volume manufactured case; no solver results or research data asserted')
}
function core(file,tag,expr,prefix=''){
 const s=fs.readFileSync(path.join(__dirname,'../desktop/src/FoamLensDesktop/frontend',file),'utf8'),a=s.indexOf('/* FOAMLENS_'+tag+'_CORE_START */'),b=s.indexOf('/* FOAMLENS_'+tag+'_CORE_END */',a);
 assert(a>=0&&b>a);return new Function(prefix+s.slice(a,b)+';return '+expr)()
}
function walk(root){
 return fs.readdirSync(root,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(path.join(root,x.name)):[path.join(root,x.name)])
}
function nativeRows(files,columns){
 const rows=new Map();
 assert(files.length,'Native OpenFOAM postProcessing output missing');
 for(const f of files)for(const line of fs.readFileSync(f,'utf8').split(/\r?\n/)){
  const s=line.trim();if(!s||s.startsWith('#'))continue;
  const a=s.split(/\s+/).map(Number);assert.equal(a.length,columns,'Unexpected native row: '+s);assert(a.every(Number.isFinite));
  if(rows.has(a[0]))assert.deepEqual(rows.get(a[0]),a.slice(1),'Conflicting native duplicate time');
  rows.set(a[0],a.slice(1))
 }
 assert.deepEqual([...rows.keys()].sort((a,b)=>a-b),times,'Native exact physical times missing');
 return rows
}
async function verify(){
 assert.match(read('checkMesh.log'),/Mesh OK\./);
 const field=core('v14-field-view.js','FIELD_VIEW','{mesh:fvBuildMeshFromTexts,contains:fvCellContainsPoint}','const cases=[];const flUi=en=>en;');
 const geo=core('v24-solidification-front-proxy.js','FRONT_PROXY','pfMeshGeometry');
 const pm=core('index.html','PHASE_MOMENTUM','{parse:pmParseOpenFOAMFieldText,values:pmComponentValues}',"function stripFoamComments(s){return String(s||'').replace(/\\/\\*[\\s\\S]*?\\*\\//g,'').replace(/\\/\\/.*$/gm,'')}");
 const hotspot=core('v24-thermal-hotspot.js','THERMAL_HOTSPOT','{analyze:flHotspotAnalyze,frame:flHotspotFrame}');
 const m=field.mesh(...['points','faces','owner','neighbour'].map(f=>read('constant/polyMesh/'+f)));assert(m.supported,m.reason);
 const g=geo(m);assert(g.ok,g.reason);assert.equal(m.cellCount,3);
 const near=(x,y,tol=1e-9)=>assert(Math.abs(x-y)<=tol,String(x)+' != '+String(y));
 // Identify physical cell order rather than assuming blockMesh numbering.
 const cellAt=centers.map(p=>{const ids=Array.from({length:3},(_,i)=>i).filter(i=>field.contains(m,i,p,0));assert.equal(ids.length,1);return ids[0]});
 for(let i=0;i<3;i++){near(g.cellVolumes[cellAt[i]],[1,2,1][i]);for(let d=0;d<3;d++)near(m.cellCenters[3*cellAt[i]+d],centers[i][d])}
 const files=walk(path.join(dir,'postProcessing'));
 const maxima=nativeRows(files.filter(f=>f.includes('cellMax')&&/\.dat$/.test(f)),2);
 const probes=nativeRows(files.filter(f=>f.includes('nativeProbes')&&path.basename(f)==='T'),4);
 function original(t,name,temperature){
  const sourcePath=t+'/'+name,parsed={...pm.parse(read(sourcePath),sourcePath),time:t,region:'',partition:''};
  assert(parsed.supported,parsed.reason);const v=pm.values(parsed,'value',m.cellCount);assert(v.ok,v.reason);
  const group={name,records:[{region:'',time:t,sourcePath}]};
  return hotspot.frame(group,'',t,{mesh:m,layout:{mode:'reconstructed'},storage:'volume',set:[parsed],fieldValues:v.values},temperature)
 }
 const r=await hotspot.analyze({times,deltaK:10,phaseRole:'liquidFraction',phaseLimit:.05,contains:(m,i,p)=>field.contains(m,i,p,0),load:async t=>({...original(t,'T',true),cellVolumes:g.cellVolumes,phase:original(t,'alphaL',false)})});
 for(const [k,row] of r.rows.entries()){
  const p=probes.get(row.timeS),mx=maxima.get(row.timeS)[0],i=p.indexOf(Math.max(...p));
  assert.equal(p.filter(v=>v===mx).length,1,'Fixture reference maximum must be unique');
  near(row.temperatureK,mx);near(mx,Math.max(...p));assert.equal(row.uniqueCellId,cellAt[i]);
  for(let d=0;d<3;d++)near(row.uniqueXYZM[d],centers[i][d]);
  for(let j=0;j<3;j++)near(r.candidates.find(c=>c.cellId===cellAt[j]).temperaturesK[k],p[j])
 }
 // Independently integrate native probe deficits over original nonuniform times.
 for(const candidate of r.candidates){
  const j=cellAt.indexOf(candidate.cellId);let integral=0;
  for(let k=1;k<times.length;k++){const a=maxima.get(times[k-1])[0]-probes.get(times[k-1])[j],b=maxima.get(times[k])[0]-probes.get(times[k])[j];integral+=(a*a+b*b)*.5*(times[k]-times[k-1])}
  near(candidate.rmseK,Math.sqrt(integral/(times.at(-1)-times[0])))
 }
 assert.equal(r.candidates[0].cellId,cellAt[1]);assert.equal(r.rightCensoredCells,1);
 const {map,...evidence}=r;
 write('thermal-hotspot-reference.json',JSON.stringify({schema:'foamlens/native-thermal-reference/1',fixture:'manufactured scalar fields, no solver run',nativeMaxima:[...maxima],nativeProbes:[...probes],physicalProbePositionsM:centers,foamLens:evidence},null,2));
 console.log('Native Foundation blockMesh/checkMesh, cellMax and probe cross-check PASS (manufactured fields)')
}
if(mode==='prepare')prepare();else verify().catch(e=>{console.error(e);process.exitCode=1});
