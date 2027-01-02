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
 const result=transferMetadata(m,mesh,receipt,raw,ms);
 assert.equal(result.refinementRestartSupported,false);
 assert.deepEqual(result.lineage.sourceCellLevel,[0,1,1,1,1]);
 assert.equal(result.lineage.sourcePointLevel.length,m.points.length);
 assert(!Object.hasOwn(result.files,'cellLevel'));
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
