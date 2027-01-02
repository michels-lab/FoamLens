'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../src/FoamLensDesktop/frontend/v24-solidification-front-proxy.js'),'utf8');
const geometry=new Function(src.slice(src.indexOf('/* FOAMLENS_FRONT_PROXY_CORE_START */'),src.indexOf('/* FOAMLENS_FRONT_PROXY_CORE_END */'))+';return pfMeshGeometry')();
// Non-overlapping, positively oriented, closed tetrahedra on a 3D grid.
// Full topology, not a mocked cell count, sparse input or duplicated shell.
function tetraGrid(n){
 const points=new Float64Array(n*12),cellCenters=new Float64Array(n*3),faceOffsets=new Uint32Array(n*4+1),facePoints=new Uint32Array(n*12),owners=new Uint32Array(n*4);
 for(let i=0;i<n;i++){
  const x=(i%100)*2,y=(Math.floor(i/100)%100)*2,z=Math.floor(i/10000)*2,b=4*i;
  points.set([x,y,z,x+1,y,z,x,y+1,z,x,y,z+1],i*12);
  cellCenters.set([x+.25,y+.25,z+.25],i*3);
  facePoints.set([b,b+2,b+1,b,b+1,b+3,b,b+3,b+2,b+1,b+2,b+3],i*12);
  for(let j=0;j<4;j++){faceOffsets[4*i+j]=12*i+3*j;owners[4*i+j]=i}
 }
 faceOffsets[n*4]=n*12;
 return{cellCount:n,faceCount:n*4,pointCount:n*4,points,cellCenters,faceOffsets,facePoints,owners,neighbours:new Uint32Array(0),boundsMin:[0,0,0],boundsMax:[199,199,Math.floor((n-1)/10000)*2+1]}
}
const n=Number(process.argv[2]||600001);assert(Number.isSafeInteger(n)&&n>0);
const m=tetraGrid(n),start=Date.now(),g=geometry(m,{volumeOnly:true});
assert(g.ok,g.reason);assert.equal(g.cellVolumes.length,n);
let maxError=0;for(const v of g.cellVolumes)maxError=Math.max(maxError,Math.abs(v-1/6));
assert(maxError<1e-12);assert(Math.abs(g.totalVolumeM3-n/6)<n*1e-10);
assert(g.cellCenterContainment.every(v=>v===1));assert.equal(g.faceAreas.length,0);assert.equal(g.faceCentroids.length,0);
assert.equal(g.typedArrayWorkingBytes,73*n+4);
assert(!geometry(m,{maxCells:n-1,volumeOnly:true}).ok||n===1);
console.log(JSON.stringify({cells:n,faces:m.faceCount,allCellsChecked:true,maxCellVolumeErrorM3:maxError,typedArrayWorkingBytes:g.typedArrayWorkingBytes,elapsedMs:Date.now()-start}));
