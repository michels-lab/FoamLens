'use strict';
const assert=require('node:assert/strict');
const {nativeFace,audit}=require('./cad_octree_snapped_audit.cjs');
const {fixture}=require('./cad_octree_transition_rebuild.test.cjs');
const approx=(a,b,eps=1e-11)=>a.forEach((x,i)=>assert(Math.abs(x-b[i])<=eps));
const triangle=[[0,0,0],[3,0,0],[0,3,0]];
const t=nativeFace(triangle,[0,1,2]);
approx(t.normal,[0,0,1]);approx(t.center,[1,1,0]);
const warped=[[0,0,0],[2,0,0],[2,2,.2],[0,2,0]];
const f=nativeFace(warped,[0,1,2,3]),reverse=nativeFace(warped,[3,2,1,0]),rotated=nativeFace(warped,[2,3,0,1]);
approx(f.center,reverse.center);approx(f.center,rotated.center);approx(f.normal,reverse.normal.map(x=>-x));approx(f.normal,rotated.normal);
const shifted=nativeFace(warped.map(p=>p.map(x=>x+1e6)),[0,1,2,3]);
approx(f.center,shifted.center.map(x=>x-1e6),1e-8);
assert.throws(()=>nativeFace([[0,0,0],[1,0,0],[2,0,0]],[0,1,2]),/Degenerate/);
for(const offset of [0,1e6]){
 const m=fixture(offset),report=audit(m,[0]);
 assert.equal(report.nativeRejected,1);assert.equal(report.independentRejected,1);assert.equal(report.coplanarOnly,1);
 assert.equal(report.positiveCells,0);assert.equal(report.warpedInternal,0);assert.equal(report.warpedBoundary,0);
 assert.deepEqual(report.missing,[]);assert.deepEqual(report.outside,[]);
 const wrong=audit(m,[1]);assert.deepEqual(wrong.missing,[1]);assert.deepEqual(wrong.outside,[0]);
}
console.log('Native face-centre convention and exact independent defect classification passed.');
