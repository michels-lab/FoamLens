'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {fixture}=require('./cad_octree_transition_rebuild.test.cjs');
const {faceShape,loadCore,serialize}=require('./cad_octree_transition_rebuild.cjs');
const {audit}=require('./cad_octree_snapped_audit.cjs');
const {triangles,qualityTriangles,triangleQuality,kernel,rebuild,nativeVolumes}=require('./cad_octree_warped_rebuild.cjs');
const ms=loadCore(fs,path);
for(const offset of [0,1e6]){
 const m=fixture(offset),a=rebuild(m,[0],200,ms);
 assert.equal(a.receipt.outputCells,21);assert.equal(a.receipt.rebuiltCells,1);assert.equal(a.receipt.splitFaces,4);
 assert(a.receipt.domainError<1e-12);assert(a.receipt.maxSourceVolumeChange<1e-12);
 assert.equal(ms.verifyCellShells(ms.poly(serialize(a.mesh))),21);
 assert.deepEqual(a.mesh.points.slice(0,m.points.length),m.points);
 assert.throws(()=>rebuild(m,[0],20,ms),/budget/);
 const warped=fixture(offset),p=warped.points.find(v=>v[0]===offset+1&&v[1]===offset+.5&&v[2]===offset+.5);
 p[0]-=.03;
 const ids=audit(warped,[]).outside;assert.deepEqual(ids,[0]);
 const result=rebuild(warped,ids,300,ms);
 assert.equal(result.receipt.outputCells,21);assert.equal(result.receipt.rebuiltCells,1);
 assert(result.receipt.domainError<1e-10);assert(result.receipt.minimumRelativeKernelMargin>0);
 assert.deepEqual(audit(result.mesh,[]).outside,[]);
 assert.deepEqual(result.mesh.points.slice(0,warped.points.length),warped.points);
 assert.equal(result.receipt.qualityCertified,false);
}
const concave=[[0,0,0],[2,0,0],[2,2,.1],[1,1,0],[0,2,0]],ids=[0,1,2,3,4],shape=faceShape(concave,ids);
assert.equal(shape.convex,false);assert.equal(shape.planar,false);
assert.equal(triangles(concave,ids,shape).length,3);
// Nearly collinear boundary vertex after snapping: the ear-only split
// produces a sliver; one shared face point preserves the oriented ring.
const near=[[0,0,0],[.5,-.00001,.00001],[1,0,0],[1,1,0],[0,1,0]],nearIds=[0,1,2,3,4],nearShape=faceShape(near,nearIds);
const ear=triangles(near,nearIds,nearShape);
const copy=near.map(v=>v.slice()),fan=qualityTriangles(copy,nearIds,nearShape);
assert.equal(fan.length,5);assert.equal(copy.length,6);
assert(Math.min(...fan.map(t=>triangleQuality(copy,t)))>0.035);
assert(Math.min(...fan.map(t=>triangleQuality(copy,t)))>Math.min(...ear.map(t=>triangleQuality(near,t))));
assert.deepEqual(copy.slice(0,5),near);
const cube=fixture(),rings=cube.cells[0].map(f=>cube.owner[f]===0?cube.faces[f]:cube.faces[f].slice().reverse());
const k=kernel(cube.points,rings,[-2,-2,-2]);assert(k.point.every(v=>v>0&&v<1));assert(k.relativeMargin>0);
const optimum=kernel(cube.points,rings,[-2,-2,-2],true);
assert(optimum.point.every(v=>Math.abs(v-.5)<1e-10));
assert(Math.abs(optimum.relativeMargin-.5/Math.sqrt(3))<1e-10);
const reverse=rings.map(x=>x.slice().reverse());assert.throws(()=>kernel(cube.points,reverse,[.5,.5,.5]),/kernel/);
assert(nativeVolumes(cube).every(v=>v>0));
console.log('Warped internal transition, constrained kernel, projected triangulation and budget guards PASS.');
