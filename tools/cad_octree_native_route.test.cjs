'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {fixture}=require('./cad_octree_transition_rebuild.test.cjs');
const {loadCore,serialize,pack}=require('./cad_octree_transition_rebuild.cjs');
const {rebuild}=require('./cad_octree_warped_rebuild.cjs');
const {transferMetadata,readZones,zoneText,labelField}=require('./cad_octree_native_route.cjs');
const ms=loadCore(fs,path);
for(const offset of [0,1e6]){
 const m=fixture(offset),{mesh,receipt}=rebuild(m,[0],200,ms),raw=serialize(m);
 raw.boundary=raw.boundary.replace('type wall;','type wall; physicalType wall; inGroups 1(wall);');
 raw.cellZones=zoneText('cellZones',[{name:'metal',labels:[0],flips:null},{name:'mold',labels:[1,2,3,4],flips:null}]);
 const iface=m.neighbour.map((_,i)=>i).filter(i=>m.owner[i]===0||m.neighbour[i]===0);
 raw.faceZones=zoneText('faceZones',[{name:'interface',labels:iface,flips:iface.map((_,i)=>i%2===0)}]);
 raw.pointZones=zoneText('pointZones',[{name:'anchors',labels:[0,1],flips:null}]);
 const head=o=>'FoamFile { version 2.0; format ascii; class labelList; object '+o+'; }\n';
 raw.cellLevel=head('cellLevel')+'5(0 1 1 1 1)';
 raw.pointLevel=head('pointLevel')+m.points.length+'{0}';
 const sourceSurfaceIndex=m.faces.map((_,i)=>i%3===0?-1:i%2);
 raw.surfaceIndex=head('surfaceIndex')+sourceSurfaceIndex.length+'('+sourceSurfaceIndex.join(' ')+')';
 const result=transferMetadata(m,mesh,receipt,raw,ms);
 assert.equal(result.refinementRestartSupported,false);
 assert.deepEqual(result.lineage.sourceCellLevel,[0,1,1,1,1]);
 assert.equal(result.lineage.sourcePointLevel.length,m.points.length);
 assert(!Object.hasOwn(result.files,'cellLevel'));
 assert(!Object.hasOwn(result.files,'surfaceIndex'));
 assert.deepEqual(result.lineage.sourceSurfaceIndex,sourceSurfaceIndex);
 assert.equal(result.originalRefinementMetadata.surfaceIndex,raw.surfaceIndex);
 assert.equal(result.originalRefinementMetadata.cellLevel,raw.cellLevel);
 assert.throws(()=>transferMetadata(m,mesh,receipt,{...raw,surfaceIndex:head('surfaceIndex')+m.faces.length+'{-2}'},ms),/Invalid metadata label/);
 assert.throws(()=>transferMetadata(m,mesh,receipt,{...raw,surfaceIndex:head('surfaceIndex')+'1(-1)'},ms),/lineage length/);
 assert.deepEqual(labelField(head('surfaceIndex')+m.faces.length+'{-1}','surfaceIndex',m.faces.length),Array(m.faces.length).fill(-1));
 assert(result.files.boundary.includes('physicalType wall; inGroups 1(wall);'));
 assert.equal(ms.poly({...serialize(mesh),...result.files}).cells.length,mesh.cells.length);
 const cells=readZones(result.files.cellZones,'cellZones',mesh.cells.length);
 assert.equal(cells[0].labels.length,17);assert.equal(cells[1].labels.length,4);
 assert(cells[0].labels.every(i=>receipt.sourceOf[i]===0));
 const faces=readZones(result.files.faceZones,'faceZones',mesh.faces.length);
 assert.equal(faces[0].labels.length,iface.length);
 for(let i=0;i<faces[0].labels.length;i++){
  const j=faces[0].labels[i],k=iface.indexOf(mesh.faceSource[j]);assert(k>=0);assert.equal(faces[0].flips[i],(k%2===0)!==mesh.faceFlipped[j]);
 }
 assert.deepEqual(readZones(result.files.pointZones,'pointZones',mesh.points.length)[0].labels,[0,1]);
 assert.equal(result.protectedFaceCount,iface.length);
 assert.throws(()=>transferMetadata(m,mesh,receipt,{...raw,cellZones:raw.cellZones.replace('cellLabels','unknownLabels')},ms),/zone metadata/);
 assert.throws(()=>transferMetadata(m,mesh,receipt,{...raw,cellLevel:head('cellLevel')+'1(0)'},ms),/lineage length/);
 assert.throws(()=>transferMetadata(m,mesh,receipt,{...raw,boundary:raw.boundary.replace('startFace '+m.patches[0].start,'startFace 999')},ms),/range mismatch/);
}
const p=pack([[0,0,0],[1,0,0],[0,1,0]],[{ids:[0,1,2],a:1,b:0,sourceFace:17}],[],2);
assert.deepEqual(p.faceSource,[17]);assert.deepEqual(p.faceFlipped,[true]);assert.deepEqual(p.faces,[[2,1,0]]);
assert.throws(()=>readZones('FoamFile {format ascii; object pointZones;} 1(a {type pointZone; pointLabels List<label> 2(0 0);})','pointZones',1),/duplicate/);
console.log('Native reconstruction source zones, oriented interface lineage, unchanged boundary metadata and refusal paths PASS');

// Real frontend route and export policy, bound to exact serialized mesh.
async function uiReceipt(){
 const crypto=require('node:crypto'),src=fs.readFileSync(path.join(__dirname,'../desktop/src/FoamLensDesktop/frontend/v24-z-cad-blockmesh-designer.js'),'utf8');
 const take=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+1);assert(i>=0&&j>i);return src.slice(i,j)};
 const ui=new Function('msCore',take('function flVerifyMeshOutputReceipt','function flNativeTopologyDiagnosticEntries')+';return{topology:flVerifyNativeMeshTopology,verify:flVerifyNativeOctree,kind:flNativeExportKind}')(ms);
 const request=new Function(take('function cmbConformalNativeRequest','/* FOAMLENS_BLOCKMESH_DESIGN_CORE_END */')+';return cmbConformalNativeRequest')();
 const original={axes:[],zones:[],snappy:{maxCells:200,inside:[1,2,3]}};
 const selected=request(original,[],'octree-rebuild');
 assert.equal(selected.payload.octreeReconstruction,true);assert.deepEqual(selected.payload.snappy,original.snappy);assert.equal(selected.conformal,null);
 const m=fixture(),{mesh,receipt}=rebuild(m,[0],200,ms),raw=serialize(m),meta=transferMetadata(m,mesh,receipt,raw,ms),output={...serialize(mesh),...meta.files};
 const files=Object.fromEntries(Object.entries(output).map(([k,v])=>['constant/polyMesh/'+k,v]));
 const hashes=Object.fromEntries(Object.entries(output).map(([k,v])=>[k,crypto.createHash('sha256').update(v).digest('hex')]));
 const native={schema:'foamlens/native-snappy-mesh/1',generationUtility:'snappyHexMesh',generationExit:0,meshGenerated:true,version:'14',requestedVersion:'14',splitRequested:false,regions:{},files,checkMeshExit:0,qualityStatus:'mesh-ok-reported',octreeReconstructionRequested:true,octreeReconstructionStatus:'promoted',octreeReconstructionReceipt:{...receipt,schema:'foamlens/native-octree-reconstruction/1',refinementRestartSupported:false,lineage:meta.lineage,outputHashes:hashes}};
 native.topologyReceipt=await ui.topology(native,null,{parse:r=>ms.poly(Object.fromEntries(Object.entries(r.files).map(([k,v])=>[k.split('/').at(-1),v]))),yieldFrame:async()=>{}});
 const digest=crypto.webcrypto.subtle.digest.bind(crypto.webcrypto.subtle);
 assert.equal(await ui.verify(native,200,digest),true);native.octreeNativeAccepted=true;assert.equal(ui.kind(native),'mesh');
 assert.equal(ui.kind({...native,layerStageEnabled:true}),'diagnostic');
 assert.equal(await ui.verify(native,20,digest),false);
 assert.equal(await ui.verify({...native,files:{...files,'constant/polyMesh/points':files['constant/polyMesh/points']+'\n'}},200,digest),false);
 assert.equal(await ui.verify({...native,qualityStatus:'checks-failed'},200,digest),false);
 assert.equal(await ui.verify({...native,octreeReconstructionStatus:'rejected'},200,digest),false);
 assert.equal(await ui.verify({...native,octreeReconstructionReceipt:null},200,digest),false);
 console.log('Original frontend route, independent topology, exact mesh hashes and diagnostic export gates PASS');
}
uiReceipt().catch(e=>{console.error(e);process.exitCode=1});
if(process.argv[2]){
 const m=fixture(),{mesh,receipt}=rebuild(m,[0],200,ms),raw=serialize(m);
 const iface=m.neighbour.map((_,i)=>i).filter(i=>m.owner[i]===0||m.neighbour[i]===0);
 raw.cellZones=zoneText('cellZones',[{name:'metal',labels:[0],flips:null},{name:'mold',labels:[1,2,3,4],flips:null}]);
 raw.faceZones=zoneText('faceZones',[{name:'interface',labels:iface,flips:iface.map(f=>m.owner[f]!==0)}]);
 raw.pointZones=zoneText('pointZones',[{name:'anchors',labels:[0,1],flips:null}]);
 const meta=transferMetadata(m,mesh,receipt,raw,ms),target=process.argv[2],poly=path.join(target,'constant','polyMesh');
 fs.mkdirSync(poly,{recursive:true});fs.mkdirSync(path.join(target,'system'));
 fs.writeFileSync(path.join(target,'system','controlDict'),'FoamFile {version 2.0; format ascii; class dictionary; object controlDict;}\napplication blockMesh; startFrom startTime; startTime 0; stopAt endTime; endTime 1; deltaT 1; writeControl timeStep; writeInterval 1; writeFormat ascii; writePrecision 12; writeCompression off; timeFormat general; timePrecision 6; runTimeModifiable false;\n');
 for(const [name,value] of Object.entries({...serialize(mesh),...meta.files}))fs.writeFileSync(path.join(poly,name),value);
 fs.writeFileSync(path.join(target,'expected.json'),JSON.stringify({cells:mesh.cells.length,metal:17,mold:4,interfaceFaces:iface.length}));
}
