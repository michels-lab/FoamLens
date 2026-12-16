'use strict';

const fs=require('fs');
const path=require('path');
const assert=require('assert');

const root=path.join(__dirname,'..');
const modulePath=path.join(root,'src','FoamLensDesktop','frontend','v14-field-view.js');
const programPath=path.join(root,'src','FoamLensDesktop','Program.cs');
const source=fs.readFileSync(modulePath,'utf8');
const program=fs.readFileSync(programPath,'utf8');
const index=fs.readFileSync(path.join(root,'src','FoamLensDesktop','frontend','index.html'),'utf8');
const animationSource=fs.readFileSync(path.join(root,'src','FoamLensDesktop','frontend','v14-animation-export.js'),'utf8');
const compareSource=fs.readFileSync(path.join(root,'src','FoamLensDesktop','frontend','v14-z-field-compare.js'),'utf8');
const plotSurfaceSource=fs.readFileSync(path.join(root,'src','FoamLensDesktop','frontend','v14-zy-plot-surfaces.js'),'utf8');
const workspaceSource=fs.readFileSync(path.join(root,'src','FoamLensDesktop','frontend','v14-zz-field-workspace.js'),'utf8');
const ribbonSource=fs.readFileSync(path.join(root,'src','FoamLensDesktop','frontend','v15-ribbon-ui.js'),'utf8');

new Function(source);
new Function(animationSource);
new Function(compareSource);
new Function(plotSurfaceSource);
new Function(workspaceSource);
new Function(ribbonSource);

const begin='/* FOAMLENS_FIELD_VIEW_CORE_START */';
const end='/* FOAMLENS_FIELD_VIEW_CORE_END */';
const a=source.indexOf(begin),b=source.indexOf(end,a);
assert(a>=0&&b>a,'Field View core markers missing.');
const core=source.slice(a,b+end.length);
const api=new Function('const cases=[];const flUi=(en)=>en;'+core+';return {fvBuildMeshInventory,fvBuildMeshFromTexts,fvNearestTime,fvAdvanceIndex,fvColorMap,fvLegendGradient,fvBuildSpatialHash,fvSeedPlane,fvSeedLine,fvSeedBox,fvSeedPatch,fvCellContainsPoint,fvPointInMesh,fvFilterSeedsInsideMesh,fvPointVectorsFromCells,fvTetraWeights,fvFindContainingCell,fvSampleMeshVectorInCell,fvCreateMeshVectorSampler,fvStreamlineSeeds,fvIntegrateStreamline,fvCombineStreamline,fvReadyRegions,fvCaseViewAvailable,fvAvailability,fvMeshFacePoints,fvCellFaces,fvPointCells,fvPointValuesFromCells,fvSliceTetra,fvBuildSliceGeometry,fvResolveFieldMeshLayout,fvCombinePartitionMeshes,fvBoundaryPatchCoverage};')();

function fvClampProxy(v,a,b){v=Number(v);return Number.isFinite(v)?Math.max(a,Math.min(b,v)):a}
function fvFiniteRangeProxy(values){let min=Infinity,max=-Infinity,count=0;for(const raw of values||[]){const v=Number(raw);if(!Number.isFinite(v))continue;if(v<min)min=v;if(v>max)max=v;count++}return count?{valid:true,min,max,count}:{valid:false,min:NaN,max:NaN,count:0}}
function fvColorMapProxy(v,min,max){return api.fvColorMap(v,min,max,'turbo')}
function fvBuildSpatialHashProxy(centers,min,max,count){return api.fvBuildSpatialHash(centers,min,max,count)}
const vectorStart=source.indexOf('function fvAdaptiveVectorGlyphTarget');
const vectorEnd=source.indexOf('function fvRefreshSeedPatchOptions',vectorStart);
assert(vectorStart>=0&&vectorEnd>vectorStart,'Vector-analysis kernel markers missing.');
const vectorCore=source.slice(vectorStart,vectorEnd);
const vectorApi=new Function(
  'const fvState={spatialHash:null};'+
  'const fvClamp='+fvClampProxy.toString()+';'+
  'const fvFiniteRange='+fvFiniteRangeProxy.toString()+';'+
  'const fvColorMap=(v,min,max)=>[0.5,0.5,0.5];'+
  'const fvBuildSpatialHash='+fvBuildSpatialHashProxy.toString().replace('return api.fvBuildSpatialHash(centers,min,max,count)','return {buckets:new Map()}')+';'+
  vectorCore+
  ';return {fvNormalizeVectorRoi,fvVectorCellInRoi,fvVectorEligibleCells,fvSelectVectorGlyphCells,fvBuildVectorGlyphBuffers};'
)();

const passed=[];
function test(name,fn){fn();passed.push(name)}
function near(a,b,e=1e-12){assert(Math.abs(Number(a)-Number(b))<=e,`${a} != ${b}`)}

function foamFile(cls,obj,body){
  return 'FoamFile\n{\n format ascii;\n class '+cls+';\n object '+obj+';\n}\n'+body+'\n';
}

const points=foamFile('vectorField','points','8\n(\n(0 0 0)\n(1 0 0)\n(1 1 0)\n(0 1 0)\n(0 0 1)\n(1 0 1)\n(1 1 1)\n(0 1 1)\n)');
const faces=foamFile('faceList','faces','6\n(\n4(0 3 2 1)\n4(4 5 6 7)\n4(0 1 5 4)\n4(1 2 6 5)\n4(2 3 7 6)\n4(3 0 4 7)\n)');
const owner=foamFile('labelList','owner','6\n(\n0\n0\n0\n0\n0\n0\n)');
const neighbour=foamFile('labelList','neighbour','0\n(\n)');

test('browser fallback parses a one-cell OpenFOAM cube mesh',()=>{
  const mesh=api.fvBuildMeshFromTexts(points,faces,owner,neighbour);
  assert.equal(mesh.supported,true);
  assert.equal(mesh.pointCount,8);
  assert.equal(mesh.faceCount,6);
  assert.equal(mesh.internalFaceCount,0);
  assert.equal(mesh.boundaryFaceCount,6);
  assert.equal(mesh.cellCount,1);
  assert.equal(mesh.surfaceOwners.length,12);
  assert.equal(mesh.surfaceTriangles.length,36);
  assert.equal(mesh.surfaceEdges.length,24);
  assert.equal(mesh.faceOffsets.length,7);
  assert.equal(mesh.facePoints.length,24);
  assert.equal(mesh.owners.length,6);
  assert.equal(mesh.neighbours.length,0);
  assert.deepEqual(mesh.faceOffsets,[0,4,8,12,16,20,24]);
  assert.deepEqual(mesh.boundsMin,[0,0,0]);
  assert.deepEqual(mesh.boundsMax,[1,1,1]);
  assert(Math.abs(mesh.cellCenters[0]-.5)<1e-12);
  assert(Math.abs(mesh.cellCenters[1]-.5)<1e-12);
  assert(Math.abs(mesh.cellCenters[2]-.5)<1e-12);
});

test('polyhedral cell centroid is volume weighted on an asymmetric square pyramid',()=>{
  const pyramidPoints=foamFile('vectorField','points','5\n(\n(-1 -1 0)\n(1 -1 0)\n(1 1 0)\n(-1 1 0)\n(0 0 3)\n)');
  const pyramidFaces=foamFile('faceList','faces','5\n(\n4(0 3 2 1)\n3(0 1 4)\n3(1 2 4)\n3(2 3 4)\n3(3 0 4)\n)');
  const pyramidOwner=foamFile('labelList','owner','5\n(\n0\n0\n0\n0\n0\n)');
  const pyramidNeighbour=foamFile('labelList','neighbour','0\n(\n)');
  const mesh=api.fvBuildMeshFromTexts(pyramidPoints,pyramidFaces,pyramidOwner,pyramidNeighbour);
  assert.equal(mesh.supported,true);
  near(mesh.cellCenters[0],0,1e-12);
  near(mesh.cellCenters[1],0,1e-12);
  near(mesh.cellCenters[2],.75,1e-12);
  assert.notEqual(mesh.cellCenters[2],.8,'regressed to mean of face centres');
  assert.equal(mesh.cellCenterMethod,'volume-weighted-polyhedral');
});

test('polyMesh slice reconstruction cuts a unit cube at the requested plane',()=>{
  const mesh=api.fvBuildMeshFromTexts(points,faces,owner,neighbour);
  const cut=api.fvBuildSliceGeometry(mesh,[10],'x',.37);
  assert(cut.triangleCount>0);
  assert.equal(cut.positions.length,cut.triangleCount*9);
  assert.equal(cut.values.length,cut.triangleCount*3);
  for(let i=0;i<cut.positions.length;i+=3)assert(Math.abs(cut.positions[i]-.37)<1e-6,'slice vertex escaped x=0.37');
  for(const v of cut.values)assert(Math.abs(v-10)<1e-9,'uniform cell value was not preserved on slice');
  let area=0;
  for(let i=0;i<cut.positions.length;i+=9){
    const y0=cut.positions[i+1],z0=cut.positions[i+2],y1=cut.positions[i+4],z1=cut.positions[i+5],y2=cut.positions[i+7],z2=cut.positions[i+8];
    area+=Math.abs((y1-y0)*(z2-z0)-(z1-z0)*(y2-y0))*.5;
  }
  assert(Math.abs(area-1)<1e-5,'unit-cube slice area should be 1, got '+area);
  assert(/tetrahedralization/.test(cut.interpolation));
});

test('mesh inventory recognizes default and named-region polyMesh groups',()=>{
  const files=[];
  for(const name of ['points','faces','owner','neighbour']){
    files.push({name,webkitRelativePath:'case/constant/polyMesh/'+name,size:10});
    files.push({name,webkitRelativePath:'case/constant/fluid/polyMesh/'+name,size:10});
  }
  const inv=api.fvBuildMeshInventory(files,'case');
  assert.equal(inv.length,2);
  assert(inv.every(x=>x.complete));
  assert.deepEqual(inv.map(x=>x.region),['','fluid']);
});

test('mesh inventory keeps reconstructed and processor-local polyMesh states separate',()=>{
  const files=[];
  for(const prefix of ['case/constant/metal/polyMesh','case/processor0/constant/metal/polyMesh','case/processor1/constant/metal/polyMesh'])
    for(const name of ['points','faces','owner','neighbour','boundary'])
      files.push({name,webkitRelativePath:prefix+'/'+name,size:10});
  const inv=api.fvBuildMeshInventory(files,'case');
  assert.equal(inv.length,3);
  assert.deepEqual(inv.map(x=>x.partition),['','processor0','processor1']);
  assert(inv.every(x=>x.region==='metal'&&x.complete));
  assert(inv[0].sourcePaths.points.includes('/constant/metal/polyMesh/points'));
  assert(inv[1].sourcePaths.points.includes('/processor0/constant/metal/polyMesh/points'));
  assert(inv[2].sourcePaths.points.includes('/processor1/constant/metal/polyMesh/points'));
});

test('processor dynamic mesh snapshots inherit only within their own partition',()=>{
  const files=[];
  for(const p of ['processor0','processor1'])for(const name of ['points','faces','owner','neighbour'])
    files.push({name,webkitRelativePath:'case/'+p+'/constant/polyMesh/'+name,size:10});
  files.push({name:'points',webkitRelativePath:'case/processor0/1/polyMesh/points',size:10});
  const inv=api.fvBuildMeshInventory(files,'case');
  const p0=inv.find(x=>x.partition==='processor0'),p1=inv.find(x=>x.partition==='processor1');
  assert.equal(p0.dynamic,true);assert.deepEqual(p0.dynamicTimes,[1]);
  assert.equal(p1.dynamic,false);assert.deepEqual(p1.dynamicTimes,[]);
  assert(p0.snapshots[0].sourcePaths.points.includes('/processor0/1/polyMesh/points'));
  assert(p0.snapshots[0].sourcePaths.faces.includes('/processor0/constant/polyMesh/faces'));
  assert(p1.sourcePaths.points.includes('/processor1/constant/polyMesh/points'));
});

test('multi-region cases enable Field View when a meshed region has volume fields',()=>{
  const c={meshInventory:[{region:'metal',complete:true},{region:'mold',complete:true}],discoveryModel:{fields:[
    {region:'metal',storage:'volume',kind:'scalar',times:[0,1],name:'T'},
    {region:'metal',storage:'volume',kind:'vector',times:[0,1],name:'U'},
    {region:'mold',storage:'volume',kind:'scalar',times:[0,1],name:'T'}
  ]}};
  assert.equal(api.fvCaseViewAvailable(c),true);
  assert.equal(api.fvCaseViewAvailable({meshInventory:[{region:'metal',complete:true}],discoveryModel:{fields:[{region:'mold',storage:'volume',kind:'scalar',times:[0]}]}}),false);
  assert.equal(api.fvCaseViewAvailable({meshInventory:[{region:'metal',complete:true}],discoveryModel:{fields:[{region:'metal',storage:'point',kind:'scalar',times:[0],name:'pointT'}]}}),true);
  assert.equal(api.fvCaseViewAvailable({meshInventory:[{region:'metal',complete:true}],discoveryModel:{fields:[{region:'metal',storage:'surface',kind:'vector',times:[0],name:'phiFace'}]}}),true);
});

test('Field View excludes a mesh-only default region when named regions contain compatible fields',()=>{
  const c={meshInventory:[
    {region:'',complete:true,baseComplete:true,baseFiles:{},baseSourcePaths:{},snapshots:[]},
    {region:'metal',complete:true,baseComplete:true,baseFiles:{},baseSourcePaths:{},snapshots:[]},
    {region:'mold',complete:true,baseComplete:true,baseFiles:{},baseSourcePaths:{},snapshots:[]}
  ],discoveryModel:{fields:[
    {region:'metal',storage:'volume',kind:'scalar',times:[0,1],name:'T'},
    {region:'metal',storage:'volume',kind:'vector',times:[0,1],name:'U'},
    {region:'mold',storage:'volume',kind:'scalar',times:[0,1],name:'T'}
  ]}};
  assert.deepEqual(api.fvReadyRegions(c),['metal','mold']);
  const a=api.fvAvailability(c);
  assert.equal(a.ready,true);
  assert.deepEqual(a.sharedRegions,['metal','mold']);
  assert(!a.sharedRegions.includes(''));
});

test('field-to-mesh layout resolves processor partitions one-to-one',()=>{
  const c={meshInventory:[
    {partition:'processor0',region:'metal',complete:true},
    {partition:'processor1',region:'metal',complete:true}
  ]};
  const g={records:[
    {partition:'processor0',time:1,sourcePath:'processor0/1/metal/T'},
    {partition:'processor1',time:1,sourcePath:'processor1/1/metal/T'}
  ]};
  const x=api.fvResolveFieldMeshLayout(c,'metal',g,1);
  assert.equal(x.valid,true);assert.equal(x.mode,'decomposed');
  assert.deepEqual(x.parts.map(p=>p.partition),['processor0','processor1']);
  assert.equal(x.parts[0].record.sourcePath,'processor0/1/metal/T');
  assert.equal(x.parts[1].record.sourcePath,'processor1/1/metal/T');
});

test('field-to-mesh layout rejects a missing processor mesh instead of borrowing another topology',()=>{
  const c={meshInventory:[{partition:'processor0',region:'metal',complete:true}]};
  const g={records:[
    {partition:'processor0',time:1},
    {partition:'processor1',time:1}
  ]};
  const x=api.fvResolveFieldMeshLayout(c,'metal',g,1);
  assert.equal(x.valid,false);assert.equal(x.mode,'invalid');
  assert.equal(x.reason,'mesh-partition-missing:processor1');
});

test('reconstructed field and mesh take precedence over processor copies',()=>{
  const reconstructed={partition:'',region:'metal',complete:true};
  const c={meshInventory:[reconstructed,{partition:'processor0',region:'metal',complete:true}]};
  const g={records:[{partition:'',time:1,sourcePath:'1/metal/T'},{partition:'processor0',time:1,sourcePath:'processor0/1/metal/T'}]};
  const x=api.fvResolveFieldMeshLayout(c,'metal',g,1);
  assert.equal(x.valid,true);assert.equal(x.mode,'reconstructed');
  assert.equal(x.record.sourcePath,'1/metal/T');
  assert.equal(x.meshGroup,reconstructed);
});

test('decomposed mesh composition keeps processor interfaces out of the physical surface',()=>{
  const make=(partition,shift,patches)=>({
    supported:true,points:[shift,0,0, shift+1,0,0, shift,1,0, shift,0,1],
    faceOffsets:[0,3,6,9,12],facePoints:[0,2,1, 0,1,3, 1,2,3, 2,0,3],
    owners:[0,0,0,0],neighbours:[],cellCenters:[shift+.25,.25,.25],
    pointCount:4,faceCount:4,internalFaceCount:0,boundaryFaceCount:4,cellCount:1,
    boundsMin:[shift,0,0],boundsMax:[shift+1,1,1],boundaryPatches:patches,sourceBytes:100
  });
  const p0=make('processor0',0,[{name:'wall0',type:'wall',startFace:0,nFaces:3},{name:'proc0to1',type:'processor',startFace:3,nFaces:1}]);
  const p1=make('processor1',1,[{name:'proc1to0',type:'processor',startFace:0,nFaces:1},{name:'wall1',type:'wall',startFace:1,nFaces:3}]);
  assert.equal(api.fvBoundaryPatchCoverage(p0).valid,true);
  assert.equal(api.fvBoundaryPatchCoverage(p1).valid,true);
  const m=api.fvCombinePartitionMeshes([{partition:'processor0',mesh:p0},{partition:'processor1',mesh:p1}]);
  assert.equal(m.supported,true);
  assert.equal(m.decomposed,true);
  assert.equal(m.pointCount,8);assert.equal(m.cellCount,2);assert.equal(m.faceCount,8);
  assert.deepEqual(m.partitions,['processor0','processor1']);
  assert.deepEqual(m.partitionRanges.map(r=>[r.partition,r.cellStart,r.cellCount,r.pointStart,r.pointCount]),[
    ['processor0',0,1,0,4],['processor1',1,1,4,4]
  ]);
  const processorFaces=new Set(m.boundaryPatches.filter(p=>p.processor).flatMap(p=>Array.from({length:p.nFaces},(_,i)=>p.startFace+i)));
  assert.deepEqual([...processorFaces].sort((a,b)=>a-b),[3,4]);
  assert.equal(m.surfaceOwners.length,6);
  assert(m.surfaceTriangleFaces.every(fi=>!processorFaces.has(fi)),'processor interface leaked into physical surface');
});


test('streamed internal and boundary faces preserve original OpenFOAM indices, patch order and scientific topology',()=>{
  const sourceStart=source.indexOf('function fvCombinePartitionMeshes(parts){');
  const sourceEnd=source.indexOf('\n}',sourceStart)+2;
  const implementation=source.slice(sourceStart,sourceEnd);
  assert(implementation.includes('for(const {mesh:m,range} of partitionMeshes)'),
    'Production must directly walk original processor meshes in internal-then-boundary order');
  assert(!implementation.includes('internal.push(')&&!implementation.includes('boundary.push('),
    'No temporary per-face internal or boundary record lists should survive');
  const make=(shift)=>({
    supported:true,
    points:[shift,0,0, shift+1,0,0, shift+1,1,0, shift,1,0, shift,0,1, shift+1,0,1],
    cellCenters:[shift+.25,.25,.25,shift+.75,.25,.5],
    pointCount:6,cellCount:2,
    faceOffsets:[0,4,7,11,14,17],
    facePoints:[0,1,2,3, 0,1,4, 1,2,5,4, 0,3,4, 2,3,5],
    owners:[0,1,0,1,0],neighbours:[1,0],
    internalFaceCount:2,faceCount:5,boundaryFaceCount:3,
    // Deliberately unordered. The original compositing algorithm sorts
    // patches by local startFace before constructing global faces.
    boundaryPatches:[
      {name:'wall',type:'wall',startFace:3,nFaces:2},
      {name:'processorPair',type:'processor',startFace:2,nFaces:1}
    ],
    sourceBytes:123
  });
  const meshes=[{partition:'processor0',mesh:make(0)},{partition:'processor1',mesh:make(2)}];
  const out=api.fvCombinePartitionMeshes(meshes);
  assert.equal(out.supported,true,out.reason);
  assert.equal(out.pointCount,12);
  assert.equal(out.cellCount,4);
  assert.equal(out.internalFaceCount,4);
  assert.equal(out.boundaryFaceCount,6);
  assert.equal(out.faceCount,10);
  assert.deepStrictEqual(out.facePartition,
    ['processor0','processor0','processor1','processor1','processor0','processor0','processor0','processor1','processor1','processor1']);
  assert.deepStrictEqual(out.faceLocal,[0,1,0,1,2,3,4,2,3,4]);
  assert.deepStrictEqual(out.faceOffsets,[0,4,7,11,14,18,21,24,28,31,34],
    'Face vertex offsets must remain internal-first, then sorted boundary patches');
  assert.deepStrictEqual(out.owners,[0,1,2,3,0,1,0,2,3,2]);
  assert.deepStrictEqual(out.neighbours,[1,0,3,2]);
  assert.deepStrictEqual(out.boundaryPatches.map(p=>[p.name,p.startFace,p.nFaces,p.processor]),[
    ['processor0:processorPair',4,1,true],['processor0:wall',5,2,false],
    ['processor1:processorPair',7,1,true],['processor1:wall',8,2,false]
  ]);
  assert.deepStrictEqual(out.surfaceTriangleFaces,[5,6,8,9],
    'Processor interface faces must be excluded from the physical surface');
  assert.deepStrictEqual(out.surfaceOwners,[1,0,3,2]);
  assert.deepStrictEqual(out.surfaceTriangles,[
    0,3,4, 2,3,5, 6,9,10, 8,9,11
  ]);
  assert.deepStrictEqual(out.partitionRanges.map(p=>[p.partition,p.pointStart,p.cellStart,p.internalFaceStart]),[
    ['processor0',0,0,0],['processor1',6,2,2]
  ]);
  assert.equal(out.sourceBytes,246);
  const processorIds=new Set(out.boundaryPatches.filter(p=>p.processor)
    .flatMap(p=>Array.from({length:p.nFaces},(_,i)=>p.startFace+i)));
  assert(out.surfaceTriangleFaces.every(i=>!processorIds.has(i)),
    'An original internal processor interface must never color the physical surface');
});

test('streamed large OpenFOAM polyMesh composes tens of thousands of internal and boundary faces',()=>{
  const internals=18000,boundaries=12000,points=[0,0,0,1,0,0,0,1,0,0,0,1],
    faceOffsets=new Int32Array(internals+boundaries+1),
    facePoints=new Int32Array((internals+boundaries)*3),
    owners=new Int32Array(internals+boundaries),neighbours=new Int32Array(internals);
  for(let i=0;i<internals+boundaries;i++){
    faceOffsets[i+1]=(i+1)*3;facePoints.set([0,1,2],i*3);
  }
  const mesh={supported:true,points,cellCenters:[.25,.25,.25,.75,.25,.25],
    pointCount:4,cellCount:2,faceCount:internals+boundaries,
    internalFaceCount:internals,boundaryFaceCount:boundaries,
    faceOffsets,facePoints,owners,neighbours,boundaryPatches:[
      {name:'processorInterface',type:'processor',startFace:internals,nFaces:1000},
      {name:'wall',type:'wall',startFace:internals+1000,nFaces:boundaries-1000}
    ]};
  const combined=api.fvCombinePartitionMeshes([{partition:'processor0',mesh}]);
  assert.equal(combined.supported,true,combined.reason);
  assert.equal(combined.internalFaceCount,internals);
  assert.equal(combined.boundaryFaceCount,boundaries);
  assert.equal(combined.faceOffsets.length,internals+boundaries+1);
  assert.equal(combined.facePoints.length,(internals+boundaries)*3);
  assert.equal(combined.surfaceTriangleFaces.length,boundaries-1000);
  assert.equal(combined.surfaceTriangleFaces[0],internals+1000);
  assert.equal(combined.surfaceTriangleFaces.at(-1),internals+boundaries-1);
  assert.equal(combined.neighbours.length,internals);
  assert.equal(combined.facePartition.length,internals+boundaries);
});

test('decomposed composition refuses mesh partitions without complete patch topology',()=>{
  const mesh={supported:true,points:[0,0,0],faceOffsets:[0,1],facePoints:[0],owners:[0],neighbours:[],cellCenters:[0,0,0],pointCount:1,faceCount:1,internalFaceCount:0,boundaryFaceCount:1,cellCount:1,boundaryPatches:[]};
  const m=api.fvCombinePartitionMeshes([{partition:'processor0',mesh}]);
  assert.equal(m.supported,false);
  assert(/boundary-patches-missing/.test(m.reason));
});

test('time navigation uses physical values without index assumptions',()=>{
  assert.equal(api.fvNearestTime([0,.1,.4,1],.31),.4);
  assert.equal(api.fvAdvanceIndex(2,1,4),3);
  assert.equal(api.fvAdvanceIndex(3,1,4),3);
  assert.equal(api.fvAdvanceIndex(0,-1,4),0);
});

test('colormap stays finite and normalized',()=>{
  for(const palette of ['viridis','turbo','coolwarm']){
    for(const v of [-1,0,.5,1,2]){
      const c=api.fvColorMap(v,0,1,palette);
      assert.equal(c.length,3);
      assert(c.every(x=>Number.isFinite(x)&&x>=0&&x<=1));
    }
  }
});



test('shared palette stops preserve exact legacy color mappings without per-triangle stop allocations',()=>{
  const from=source.indexOf('function fvPaletteStops(name){');
  const to=source.indexOf('function fvLegendGradient(name){',from);
  assert(from>=0&&to>from,'Production original palette stops and mapper missing');
  const palette=new Function('fvClamp',source.slice(from,to)+
    ';return {fvPaletteStops,fvPaletteStopsStable,fvColorMap,fvPaletteStopCache};')(
    (v,min,max)=>Math.max(min,Math.min(max,Number(v))));
  const oldColor=(value,min,max,p)=>{
    value=Number(value);min=Number(min);max=Number(max);
    let t=(Number.isFinite(value)&&Number.isFinite(min)&&Number.isFinite(max)&&max>min)
      ?(value-min)/(max-min):.5;
    t=Math.max(0,Math.min(1,t));
    const s=palette.fvPaletteStops(p);
    let a=s[0],b=s.at(-1);
    for(let i=1;i<s.length;i++)if(t<=s[i][0]){a=s[i-1];b=s[i];break}
    const f=b[0]===a[0]?0:(t-a[0])/(b[0]-a[0]);
    return a[1].map((v,i)=>v+(b[1][i]-v)*f)
  };
  for(const name of ['viridis','coolwarm','turbo','unknown']){
    const a=palette.fvPaletteStopsStable(name);
    const b=palette.fvPaletteStopsStable(name);
    assert.strictEqual(a,b,'Same palette must use a single immutable set of stops');
    const key=name==='coolwarm'||name==='turbo'?name:'viridis';
    assert.deepStrictEqual(a,palette.fvPaletteStops(key));
    for(const range of [[0,1],[100,100],[100,500]]){
      for(const v of [undefined,null,NaN,-Infinity,-1,0,.5,1,2,250,Infinity]){
        assert.deepStrictEqual(palette.fvColorMap(v,...range,name),oldColor(v,...range,name),
          'Source physical values and default nonfinite mapping must not change')
      }
    }
  }
  assert.equal(palette.fvPaletteStopCache.size,3,
    'An arbitrary palette name must not create an unbounded color-stop cache');
});

test('large 3D cell, point and internal-face colors memoize source indices per frame without changing measured RGB',()=>{
  const start=source.indexOf('function fvSurfaceColors('),stop=source.indexOf('function fvConstantColors(',start);
  assert(start>=0&&stop>start,'Real Field association color pipeline missing');
  let paints=0;
  const colors=new Function('fvColorMap',source.slice(start,stop)+
    ';return {fvSurfaceColors,fvPointSurfaceColors,fvInternalFaceColors,fvIndexedFrameColor};')(
    (...args)=>{paints++;return api.fvColorMap(...args)});
  const expected=(indices,values,min,max,palette,face)=>{
    const result=new Float32Array(indices.length*(face?9:3));
    for(let i=0;i<indices.length;i++){
      const rgb=api.fvColorMap(values?.[indices[i]],min,max,palette);
      const count=face?3:1;
      for(let v=0;v<count;v++){
        const b=(i*count+v)*3;
        result[b]=rgb[0];result[b+1]=rgb[1];result[b+2]=rgb[2]
      }
    }
    return result
  };
  const values=Float64Array.from({length:96},(_,i)=>i*3.4+210);
  const owners=Array.from({length:6400},(_,i)=>i%96);
  const mesh={surfaceOwners:owners};
  for(const palette of ['viridis','turbo','coolwarm']){
    paints=0;
    const actual=colors.fvSurfaceColors(mesh,values,210,530,palette);
    assert.deepStrictEqual(actual,expected(owners,values,210,530,palette,true),
      'Original cell-associated scientific RGB and triangle ownership must not change');
    assert.equal(paints,96,'Color conversion must occur once per measured source cell');
  }
  const vertices=Array.from({length:9000},(_,i)=>(i*7)%64);
  const pointValues=Float64Array.from({length:64},(_,i)=>.2*i);
  paints=0;
  assert.deepStrictEqual(colors.fvPointSurfaceColors({surfaceTriangles:vertices},pointValues,0,12,'turbo'),
    expected(vertices,pointValues,0,12,'turbo',false));
  assert.equal(paints,64,'Triangle vertices must reuse source point RGB');
  const faces=Array.from({length:8000},(_,i)=>(i*5)%29);
  const faceValues=Float64Array.from({length:29},(_,i)=>i*2.5);
  paints=0;
  assert.deepStrictEqual(colors.fvInternalFaceColors(faces,faceValues,0,70,'coolwarm'),
    expected(faces,faceValues,0,70,'coolwarm',true));
  assert.equal(paints,29,'Multiple triangles of the same internal face must use its one color');
  // Missing/nonfinite values still obey the original legend's fallback
  // semantics. Do not substitute zero for absent experimental measurements.
  const sparse=[NaN,null,undefined,5,Infinity,-Infinity];
  const ids=[0,1,2,3,4,5,0,2,3,1,5];
  paints=0;
  assert.deepStrictEqual(colors.fvSurfaceColors({surfaceOwners:ids},sparse,0,10,'viridis'),
    expected(ids,sparse,0,10,'viridis',true));
  assert.equal(paints,6);
  const changing=Float64Array.from([300,305,310]);
  const repeated=[0,1,2,0,1,2,0,1,2];
  const previous=colors.fvSurfaceColors({surfaceOwners:repeated},changing,300,310,'viridis');
  changing[0]=375;
  const changed=colors.fvSurfaceColors({surfaceOwners:repeated},changing,300,400,'viridis');
  assert.notDeepStrictEqual(previous,changed,'New measured source arrays/ranges must not reuse old frame RGB');
  assert.deepStrictEqual(changed,expected(repeated,changing,300,400,'viridis',true));
  assert.notDeepStrictEqual(changed,colors.fvSurfaceColors({surfaceOwners:repeated},changing,300,400,'turbo'),
    'Changed palette must recompute scientifically correct RGB');
  // Bound memo memory independently of the number of OpenFOAM mesh elements.
  const bounded=new Map(),unique=14000;
  for(let i=0;i<unique;i++){
    colors.fvIndexedFrameColor(i,[],0,1,'viridis',bounded);
    assert(bounded.size<=8192,'Color memo must remain bounded even for huge meshes')
  }
  assert.deepStrictEqual(colors.fvIndexedFrameColor(7,[6],0,10,'coolwarm',new Map()),
    api.fvColorMap(undefined,0,10,'coolwarm'));
  // Measure the cache by calls rather than asserting an ungrounded FPS claim.
  paints=0;
  for(let t=0;t<32;t++){
    values[0]=220+t;
    colors.fvSurfaceColors(mesh,values,210,530,'viridis')
  }
  assert.equal(paints,32*96,'A new physical frame must recolor each unique cell exactly once');
});

test('legend gradient follows the selected colormap',()=>{
  const viridis=api.fvLegendGradient('viridis'),turbo=api.fvLegendGradient('turbo'),coolwarm=api.fvLegendGradient('coolwarm');
  assert(/^linear-gradient\(90deg,/.test(viridis));
  assert.notEqual(viridis,turbo);
  assert.notEqual(viridis,coolwarm);
  assert.notEqual(turbo,coolwarm);
});

test('mesh-aware streamline sampler preserves a uniform vector exactly inside a real cell',()=>{
  const mesh=api.fvBuildMeshFromTexts(points,faces,owner,neighbour),hash=api.fvBuildSpatialHash(mesh.cellCenters,mesh.boundsMin,mesh.boundsMax,mesh.cellCount),sampler=api.fvCreateMeshVectorSampler(mesh,hash,[[2,-3,4]]);
  for(const p of [[.5,.5,.5],[.2,.3,.4],[.8,.7,.6]]){
    const v=sampler(p);assert(v,'mesh-aware sampler rejected an interior cube point');near(v[0],2,1e-10);near(v[1],-3,1e-10);near(v[2],4,1e-10)
  }
  assert.equal(sampler([1.2,.5,.5]),null);
});

test('streamline integrator follows a uniform cell-centred velocity field',()=>{
  const centers=[],vectors=[];
  for(let i=0;i<12;i++){centers.push(.25+i*.5,.5,.5);vectors.push([1,0,0])}
  const min=[0,0,0],max=[6,1,1];
  const hash=api.fvBuildSpatialHash(centers,min,max,vectors.length);
  const line=api.fvIntegrateStreamline([1,.5,.5],hash,centers,vectors,min,max,1,.1,25);
  assert(line.length>8);
  assert(line.at(-1).p[0]>line[0].p[0]);
  assert(line.every(q=>Number.isFinite(q.speed)));
});

test('streamline seed density is real up to the advertised 400 seeds',()=>{
  const min=[0,0,0],max=[1,2,3];
  assert.equal(api.fvSeedPlane(min,max,'x',100,.5).length,100);
  assert.equal(api.fvSeedPlane(min,max,'y',400,.25).length,400);
  assert.equal(api.fvSeedLine(min,max,'z',73,.5).length,73);
  assert.equal(api.fvSeedBox(min,max,125).length,125);
});

test('volume seed modes reject points that are only inside the bounding box but outside the actual polyhedral mesh',()=>{
  const pyramidPoints=foamFile('vectorField','points','5\n(\n(-1 -1 0)\n(1 -1 0)\n(1 1 0)\n(-1 1 0)\n(0 0 3)\n)');
  const pyramidFaces=foamFile('faceList','faces','5\n(\n4(0 3 2 1)\n3(0 1 4)\n3(1 2 4)\n3(2 3 4)\n3(3 0 4)\n)');
  const pyramidOwner=foamFile('labelList','owner','5\n(\n0\n0\n0\n0\n0\n)');
  const pyramidNeighbour=foamFile('labelList','neighbour','0\n(\n)');
  const mesh=api.fvBuildMeshFromTexts(pyramidPoints,pyramidFaces,pyramidOwner,pyramidNeighbour);
  assert.equal(api.fvCellContainsPoint(mesh,0,[0,0,.75]),true);
  assert.equal(api.fvPointInMesh(mesh,[0,0,.75]),true);
  assert.equal(api.fvPointInMesh(mesh,[.9,.9,2.5]),false,'bounding-box-only point leaked into the pyramid mesh');
  const seeds=api.fvStreamlineSeeds(mesh,{mode:'box',count:80});
  assert(seeds.length>0&&seeds.length<=80);
  assert(seeds.every(p=>api.fvPointInMesh(mesh,p)),'Box seeding emitted a point outside the real cell geometry');
});

test('boundary-patch seeding uses actual patch faces and nudges seeds inward',()=>{
  const mesh={
    points:[0,0,0, 1,0,0, 1,1,0, 0,1,0],
    faceOffsets:[0,4],facePoints:[0,1,2,3],owners:[0],
    cellCenters:[.5,.5,.5],boundsMin:[0,0,0],boundsMax:[1,1,1],
    boundaryPatches:[{name:'wall',sourceName:'wall',type:'wall',startFace:0,nFaces:1}]
  };
  const seeds=api.fvSeedPatch(mesh,'wall',4);
  assert.equal(seeds.length,4);
  assert(seeds.every(p=>p[2]>0&&p[2]<1e-3),'patch seeds were not nudged into the owner cell');
  assert.deepStrictEqual(api.fvSeedPatch(mesh,'missing-wall',4),[],
    'A missing original OpenFOAM patch cannot silently seed the first unrelated patch');
  assert.deepStrictEqual(api.fvStreamlineSeeds(mesh,{mode:'patch',patch:'missing-wall',count:4}),[]);
  const duplicated={...mesh,boundaryPatches:[mesh.boundaryPatches[0],{...mesh.boundaryPatches[0]}]};
  assert.deepStrictEqual(api.fvSeedPatch(duplicated,'wall',4),[],
    'Duplicate original same-name patches cannot be resolved by first match');
});

test('streamline direction and physical path-length controls are enforced',()=>{
  const centers=[],vectors=[];
  for(let i=0;i<24;i++){centers.push(.125+i*.25,.5,.5);vectors.push([1,0,0])}
  const min=[0,0,0],max=[6,1,1],hash=api.fvBuildSpatialHash(centers,min,max,vectors.length),seed=[3,.5,.5];
  const forward=api.fvCombineStreamline(seed,hash,centers,vectors,min,max,{direction:'forward',step:.1,maxSteps:100,maxLength:.35});
  const backward=api.fvCombineStreamline(seed,hash,centers,vectors,min,max,{direction:'backward',step:.1,maxSteps:100,maxLength:.35});
  const both=api.fvCombineStreamline(seed,hash,centers,vectors,min,max,{direction:'both',step:.1,maxSteps:100,maxLength:.7});
  assert(forward.at(-1).p[0]>forward[0].p[0]);
  assert(backward.at(-1).p[0]<backward[0].p[0]);
  assert(forward.at(-1).distance<=.35+1e-9);
  assert(backward.at(-1).distance<=.35+1e-9);
  assert(both.length>forward.length);
});

test('Field View product module is wired to native mesh, transient fields and WebGL',()=>{
  for(const token of ['parseOpenFOAMMesh','pmLoadFieldSet','pmComponentValues','getContext(\'webgl2\'','fvIntegrateStreamline','fvBuildVectorGlyphBuffers','fvBuildSliceGeometry','fvUpdateSlice','slicePos','fieldViewPanel','fieldViewControls','fvVectors','fvStreamlines','id="fvSlice"','id="fvSliceAxis"','id="fvSlicePosition"','id="fvSliceOpacity"','not claimed to be bit-identical to ParaView/VTK']){
    assert(source.includes(token),'Missing Field View wiring token: '+token);
  }
  assert(!source.includes("setDataView('field3d')"),'Field View wiring regressed to the retired Data navigation path.');
});


test('3D case switching preserves the explicit user selection and invalidates stale case work',()=>{
  for(const token of [
    'async function fvHandleCaseChange()',
    'fvState.caseId=selectedId',
    '++fvState.frameSeq',
    '++fvState.prefetchSeq',
    '++fvState.globalRangeSeq',
    'fvState.mesh=null',
    'fvState.globalRange=null',
    'fvRefreshSelectors(true)',
    "await fvLoadSelection()",
    "3D case switch did not persist",
    "3D renderer is not bound to the selected case"
  ])assert(source.includes(token),'Missing safe 3D case-switch token: '+token);
  assert(!source.includes("document.getElementById('fvCase').onchange=()=>{fvRefreshSelectors(false);fvLoadSelection()}"),
    '3D Case onchange still discards the case selected by the user.');
  assert(source.includes("document.getElementById('fvCase').onchange=()=>fvHandleCaseChange()"),
    '3D Case selector is not wired through the safe case-switch handler.');
});

test('vector ROI sampling selects only cells inside normalized mesh bounds',()=>{
  const mesh={boundsMin:[0,0,0],boundsMax:[10,2,2],cellCenters:[]};
  const vectors=[];
  for(let i=0;i<10;i++){mesh.cellCenters.push(i+.5,1,1);vectors.push([i+1,0,0])}
  const roi=vectorApi.fvNormalizeVectorRoi(mesh,{enabled:true,min:[.2,0,0],max:[.6,1,1]});
  assert.equal(roi.enabled,true);
  near(roi.worldMin[0],2);near(roi.worldMax[0],6);
  const eligible=vectorApi.fvVectorEligibleCells(mesh,vectors,roi);
  assert.deepEqual(eligible,[2,3,4,5]);
  const selected=vectorApi.fvSelectVectorGlyphCells(mesh,vectors,3,roi);
  assert.equal(selected.length,3);
  assert(selected.every(i=>eligible.includes(i)),'ROI sampler selected a cell outside the ROI.');
  assert(selected.every(i=>vectorApi.fvVectorCellInRoi(mesh,i,roi)));
});

test('normalized vector glyphs keep equal arrow length while magnitude mode preserves relative magnitude',()=>{
  const mesh={boundsMin:[0,0,0],boundsMax:[4,1,1],cellCenters:[.5,.5,.5,1.5,.5,.5,2.5,.5,.5,3.5,.5,.5]};
  const vectors=[[1,0,0],[2,0,0],[4,0,0],[8,0,0]];
  const fixed=vectorApi.fvBuildVectorGlyphBuffers(mesh,vectors,4,1,{lengthMode:'normalized'});
  const scaled=vectorApi.fvBuildVectorGlyphBuffers(mesh,vectors,4,1,{lengthMode:'magnitude'});
  assert.equal(fixed.glyphCount,4);assert.equal(scaled.glyphCount,4);
  assert.equal(fixed.lengthMode,'normalized');assert.equal(scaled.lengthMode,'magnitude');
  assert(fixed.lengths.every(x=>Math.abs(x-fixed.lengths[0])<1e-12),'Normalized arrows do not have a constant length.');
  assert(scaled.lengths[3]>scaled.lengths[2]&&scaled.lengths[2]>scaled.lengths[1]&&scaled.lengths[1]>scaled.lengths[0],
    'Magnitude-proportional arrows do not increase with vector magnitude.');
  near(scaled.lengths[3]/scaled.lengths[0],8,1e-10);
  near(scaled.lengths[2]/scaled.lengths[0],4,1e-10);
});

test('vector glyph metadata distinguishes requested eligible and actually rendered cells',()=>{
  const mesh={boundsMin:[0,0,0],boundsMax:[8,1,1],cellCenters:[]},vectors=[];
  for(let i=0;i<8;i++){mesh.cellCenters.push(i+.5,.5,.5);vectors.push([i===2?0:i+1,0,0])}
  const roi={enabled:true,min:[.25,0,0],max:[.75,1,1]};
  const glyph=vectorApi.fvBuildVectorGlyphBuffers(mesh,vectors,20,1,{lengthMode:'normalized',roi});
  assert.equal(glyph.requested,20);
  assert.equal(glyph.eligibleCount,4);
  assert.equal(glyph.selectedCells.length,3,'zero-magnitude eligible cell should not render a glyph');
  assert.equal(glyph.glyphCount,3);
  assert(glyph.selectedCells.every(i=>i>=2&&i<=5));
});

test('vector and streamline visualization expose independent real-resolution controls',()=>{
  for(const token of [
    'fvVectorControls','fvStreamlineControls','fvVectorResolution','fvVectorScale','fvVectorLengthMode','fvVectorRoiMode','fvVectorRoiControls',
    'Vector resolution','Seed density','max="400"','value="100"',
    'fvSeedMode','fvSeedPatch','fvStreamDirection','fvStreamStepPct','fvStreamMaxSteps','fvStreamMaxLengthPct',
    'Boundary patch','Box / Volume','Forward','Backward','integration points','fvPointInMesh','fvFilterSeedsInsideMesh','requestedSeeds',
    'fvAdaptiveVectorGlyphTarget','fvVectorGlyphTarget','fvVectorGlyphScale',
    'fvNormalizeVectorRoi','fvVectorEligibleCells','fvVectorCellInRoi','fvSelectVectorGlyphCells','glyphCount','requested','eligibleCount','lengthMode',
    "document.getElementById('fvVectorControls')?.classList.toggle('hidden'",
    "document.getElementById('fvStreamlineControls')?.classList.toggle('hidden'"
  ])assert(source.includes(token),'Missing flow-resolution control token: '+token);
  assert(!source.includes('fvBuildVectorGlyphBuffers(mesh,vectors,280)'),
    'Vector glyph density is still hard-coded to 280.');
  assert(source.includes('option value="2400"'),
    'High-resolution 2400-glyph option is missing.');
});

test('Field navigation is owned by the Ribbon with no legacy mode-button fallback',()=>{
  assert(!workspaceSource.includes('createdModeButton'),
    'Field workspace still creates a legacy modeField fallback.');
  assert(!workspaceSource.includes("b.id='modeField'"),
    'Field workspace still synthesizes the hidden legacy Field navigation button.');
  assert(ribbonSource.includes("document.getElementById('modeField')?.remove()"),
    'Ribbon does not retire the legacy Field button after mounting.');
  assert(!ribbonSource.includes("flRibbonClick('modeField')"),
    'Ribbon still falls back to the hidden legacy Field button.');
});

test('Field View is a top-level Ribbon workspace instead of a Data dataset sub-tab',()=>{
  for(const token of [
    "body.appMode-field #fieldSurface{display:block}",
    "setAppMode=function(mode){if(mode==='field')"
  ])assert(workspaceSource.includes(token),'Missing top-level Field workspace token: '+token);
  assert(!workspaceSource.includes("setDataView=function(mode){if(mode==='field3d'"),
    'Field workspace still aliases 3D through Data navigation.');
  assert(!source.includes("setDataView=function(mode){if(mode==='field3d'"),
    'Field View still patches Data navigation for 3D.');
  assert(!source.includes("tab.id='fieldViewTab'"),
    'Field View still creates a legacy Data dataset tab.');
  assert(source.includes("if(document.getElementById('fieldViewControls')&&document.getElementById('fieldViewPanel'))return true"),
    'Field View installation is not keyed to its owned Field UI.');
});


test('multi-view workspace supports linked or independent cameras and visual settings',()=>{
  for(const token of [
    'fcLinkCameras','fcResyncCameras','fcFitAll','fcSyncVisuals',
    'fcCloneCamera','fcCameraFor','fcCamerasLinked','fcFitAllCameras','fcResyncCameras',
    'fcView2Palette','fcView2Opacity','fcView2Surface','fcView2Edges','fcView2Slice','fcView2Iso',
    'fcView2Vectors','fcView2Streamlines','fcVisualsSynced','fcVisualFor',
    "if(!fcVisualsSynced())","camera:null,visual:null"
  ])assert(compareSource.includes(token),'Missing independent multi-view token: '+token);
});

test('Field workspace can define a native Spatial Profile by picking A and B in 3D',()=>{
  for(const token of [
    'fwDraw3DProfile','fw3DProfileSamples','fwClear3DProfile','fw3DProfileOverlay',
    'fwHandle3DProfileClick','fpPickAtEvent','fwSampleFieldAtPoint','fwBuild3DLineProfile',
    "datasetType:'profile'","derivedKind:'field3d_line_profile'",
    "profileAxis:'s'","profilePointA","profilePointB","profileSampleCount",
    'toggle3DProfile','build3DProfile','get3DProfile'
  ])assert((workspaceSource+'\n'+source).includes(token),'Missing 3D-defined Spatial Profile token: '+token);
});

test('Field workspace shows 3D only while preserving internal scientific plot-surface compatibility',()=>{
  for(const token of [
    'fw3DHost','fw2DHost','fwCompanion','Spatial Profile','fwSetCompanion',
    'data-fw-view="3d"',"view='3d';fwState.view=view;",
    "fwState={active:false,companion:'profile',layout:'3d',view:'3d'",
    "view==='split'","fwSetLayout('split')",
    "FoamLensPlotSurfaces?.ensure?.('field',host)",
    "FoamLensPlotSurfaces?.activate?.('field',host,{restore:false})",
    "fwAdoptFieldNode('fieldViewPanel','fw3DHost')","fwAdoptFieldNode('fieldViewControls','fw3DControlsHost')",
    'fwSyncCompanionTime','applyProfileTimeValue'
  ])assert(workspaceSource.includes(token),'Missing explicit Field view/Split token: '+token);
  for(const hidden of ['profile','timeseries','log','split'])
    assert(!workspaceSource.includes('data-fw-view="'+hidden+'"'),'Data view leaked into Field: '+hidden);
  assert(!workspaceSource.includes("fwMove('canvas'?.parentElement?.id"),
    'Dead/invalid canvas move remains in the Field workspace.');
  assert(!workspaceSource.includes('appendChild(chart)'),
    'Field workspace still reparents the shared 2D chart.');
  assert(!workspaceSource.includes('fwRestoreCompanionNodes'),
    'Field workspace still contains the legacy shared-chart restore path.');
  assert(plotSurfaceSource.includes("['data',{view:currentDataView||'timeseries'"),
    'Stable Data / Analysis / Field plot-surface state is missing.');
});

test('Field workspace Time Series can derive curves directly from selectable 3D OpenFOAM fields',()=>{
  for(const token of [
    'fwFieldTsControls','fwTsEnable2','fwTsSource${slot}','fwTsFieldSource${slot}',
    'fwTsCase${slot}','fwTsRegion${slot}','fwTsField${slot}','fwTsComponent${slot}',
    'fwTsStat${slot}','fwBuildFieldTimeSeries','fwBuildOneFieldHistory',
    'fvLoadFrameData(c,group,region,times[i],component',
    "derivedKind:'field_history_workspace'",
    "datasetType:'timeseries'",
    '3D field history'
  ])assert(workspaceSource.includes(token),'Missing 3D-derived Time Series token: '+token);
  assert(workspaceSource.includes("stat==='delta'"),'3D field Time Series does not expose delta as a temporal statistic.');
  assert(workspaceSource.includes('timeSeriesOptionsBase().length||fieldHistoryAvailable'),'Field workspace still treats Time Series as unavailable when only 3D fields exist.');
});

test('Field workspace exposes multi-case 3D controls instead of hiding comparison inside Analysis',()=>{
  for(const token of [
    'fwAdd3DView','+ Add 3D View','Configure 3D views','fcEnabled','fcExtraAdd',
    'FC_MAX_TOTAL_VIEWS','fcExtraViews','fcCase','fcField','fcComponent',
    'Each 3D view has its own case · region · field · component'
  ])assert((workspaceSource+'\n'+compareSource).includes(token),'Missing visible multi-case 3D token: '+token);
  assert(compareSource.includes('FC_MAX_TOTAL_VIEWS=4'),'3D comparison no longer supports four synchronized views.');
  for(const token of [
    "fcExtra'+id+'Case","fcExtra'+id+'Region","fcExtra'+id+'Field","fcExtra'+id+'Component",
    "for(const suffix of ['Case','Region','Field','Component'])"
  ])assert(compareSource.includes(token),'Views C/D lost independent case/region/field/component selection: '+token);
});

test('multi-view layout coalesces its render cascade without racing explicit high-resolution renders',()=>{
  for(const token of [
    'let fcLayoutRenderFrame=0',
    'function fcPerformLayoutRender()',
    'const primaryRender=fvRender.__fcBase||fvRender',
    'function fcFlushLayoutRender()',
    'cancelAnimationFrame(fcLayoutRenderFrame)',
    'function fcScheduleLayoutRender()',
    'fcLayoutRenderFrame=requestAnimationFrame',
    'fvRender.__fcBase=previous',
    'flushLayoutRender:fcFlushLayoutRender',
    'fcUpdateStatsGrid()',
    'window.FoamLensFieldWorkspace?.promoteCaseSelectors?.()',
    'fcScheduleLayoutRender()'
  ])assert(compareSource.includes(token),'Missing multi-view render coalescing/high-resolution safety token: '+token);
  const updateLayout=compareSource.match(/function fcUpdateLayout\(\)\{([\s\S]*?)\n\}/)?.[1]||'';
  assert(updateLayout.indexOf('fcUpdateStatsGrid()')>=0&&updateLayout.indexOf('fcScheduleLayoutRender()')>updateLayout.indexOf('fcUpdateStatsGrid()'),
    'Field comparison stats must be refreshed before the single coalesced layout render.');
  assert(!compareSource.includes('setTimeout(()=>{fvRender();fcRender();fcRenderDifference();fcRenderExtras()},0)'),
    'Multi-view layout still renders the comparison cascade twice.');
});

test('all visible synchronized 3D views remain eligible for the same exported animation',()=>{
  for(const token of [
    'vaDescriptorList','getVideoDescriptors','All synchronized 3D views are composited into the same video',
    'Visible views are included in video export'
  ])assert((animationSource+'\n'+workspaceSource).includes(token),'Missing multi-view video token: '+token);
});

test('Video keeps the dragged viewport order and excludes hidden or absent canvases',()=>{
  const start=animationSource.indexOf('function vaDescriptorList(){');
  const end=animationSource.indexOf('function vaAccumulateRanges(',start);
  const nodes={};
  for(const [id,rank,hidden] of [['A',2,false],['B',1,false],['C',3,true],['D',0,false]]){
    nodes[id]={rank,closest:()=>({classList:{contains:c=>c==='hidden'&&hidden}}),
      compareDocumentPosition(other){return this.rank<other.rank?4:this.rank>other.rank?2:0}};
  }
  const primary={key:'primary',canvasId:'A',time:0},others=[{key:'view2',canvasId:'B',time:3},{key:'view3',canvasId:'C'},{key:'view4',canvasId:'D',time:5},{key:'missing',canvasId:'X'}];
  const descriptorList=new Function('window','document',animationSource.slice(start,end)+';return vaDescriptorList;')(
    {FoamLensFieldView:{getVideoDescriptor:()=>primary},FoamLensFieldCompare:{getVideoDescriptors:()=>others}},
    {getElementById:id=>nodes[id]||null});
  const list=descriptorList();
  assert.deepStrictEqual(list.map(d=>d.key),['view4','view2','primary']);
  assert.strictEqual(list[2],primary,'Reordering must not rewrite source identity');
  assert.equal(list[2].time,0,'Real zero remains valid');
  nodes.A.rank=-1;assert.deepStrictEqual(descriptorList().map(d=>d.key),['primary','view4','view2']);
  // Evaluate the real source validation dependency, not a hand-written
  // replacement; Field View's source-alone test must follow the export API.
  const catalogStart=animationSource.indexOf('function vaFreezeTimeCatalog('),
   catalogEnd=animationSource.indexOf('function vaTimeSourceKey(',catalogStart),
   a=animationSource.indexOf('function vaFrameSelection('),
   b=animationSource.indexOf('async function vaExport(',a);
  assert(catalogStart>=0&&catalogEnd>catalogStart&&a>=0&&b>a);
  const selection=new Function('vaUi',
   animationSource.slice(catalogStart,catalogEnd)+animationSource.slice(a,b)+
   ';return vaFrameSelection')((en)=>en);
  assert.equal(selection([0,1,2],'0','0','1').end,0,'Explicit first-frame end must not expand to entire timeline');
  assert.throws(()=>selection([0,1,2],'0','bad','1'));assert.throws(()=>selection([0,1,2],'0','-1','1'));
  assert.throws(()=>selection([0,1,1,2],'0','3','1'),/catalog|catálogo/,'Duplicate times must fail instead of producing a misleading video');
  assert.throws(()=>selection([0,NaN,2],'0','2','1'),/catalog|catálogo/,'Missing physical timestamps must not be silently dropped');
  assert(animationSource.includes("descriptors.find(d=>d.key==='primary')?.time"),'Reordered first pane must not become the video primary clock');
  assert(animationSource.includes('sourceTime:supports[k].sourceTime'),'Unknown or derived view time cannot be serialized as a measured timestamp');
});

test('Field View exposes explicit 3D navigation presets and an interactive XYZ gizmo',()=>{
  for(const token of [
    'fvOrbitMode','fvPanMode','fvZoomMode','fvFitCamera',
    'data-fv-view="front"','data-fv-view="back"','data-fv-view="left"','data-fv-view="right"',
    'data-fv-view="top"','data-fv-view="bottom"','data-fv-view="iso"',
    'fvAxisGizmo','data-axis-button="x"','data-axis-button="y"','data-axis-button="z"',
    'fvCameraPreset','fvCameraPanPixels','fvCameraZoomFactor','fvUpdateAxisGizmo'
  ])assert(source.includes(token),'Missing 3D navigation token: '+token);
  assert(source.includes("e.button===1||e.button===2?'pan'"),'Middle/right-drag pan fallback is missing.');
  assert(source.includes("canvas.addEventListener('dblclick',fvCameraFitCurrent)"),'Double-click fit behavior is missing.');
});


test('Field View uses intelligent color ranges with adaptive precision and explicit delta',()=>{
  for(const token of [
    'Smart · current frame','Global · all times','fvRangeMode','fvRangeMin','fvRangeMax',
    'fvFmtRange','fvRangeUniform','Uniform field','<span>Δ</span>','fvComputeGlobalRange'
  ])assert(source.includes(token),'Missing intelligent range token: '+token);
  assert(!source.includes('id="fvLockRange"'),'Obsolete Lock color range checkbox is still present.');
});

test('Field View prefetches temporal fields through one bounded shared LRU cache',()=>{
  for(const token of [
    'fieldInflight:new Map()','fvLoadFieldSetCached','fvSchedulePrefetch',
    'index+1,index+2,index-1','fvCacheLimit','fvSetCacheLimitMb','Prefetching'
  ])assert(source.includes(token),'Missing Field View prefetch token: '+token);
  for(const token of [
    'let pmFieldCacheLimit=512*1024*1024','function pmFieldCacheGet','function pmFieldCachePut',
    'function pmFieldCacheTrim','function pmSetFieldCacheLimit','function pmFieldCacheStats',
    'function pmClearFieldCache(){pmFieldCache.clear();pmFieldCacheBytes=0}'
  ])assert(index.includes(token),'Missing bounded shared field-cache token: '+token);
  assert(!index.includes('function pmClearFieldCache(){pmClearFieldCache()'),'Shared field-cache clear became recursive.');
});

test('non-primary canvases are no longer globally forced absolute over the application',()=>{
  assert(index.includes('.chartwrap > canvas#canvas{position:absolute;inset:0;width:100%;height:100%}'),
    'Primary 2D canvas does not have a scoped layout rule.');
  assert(!index.includes('\ncanvas{position:absolute;inset:0;width:100%;height:100%}'),
    'A global absolute canvas rule can overlay unrelated 3D/analysis canvases.');
});

test('Field View exports synchronized multi-view animation with fixed scientific ranges',()=>{
  for(const token of [
    'Animation / Video','fvVideoStart','fvVideoEnd','fvVideoFps','fvVideoResolution','fvVideoFormat',
    'captureStream','MediaRecorder','vaPreload','vaAccumulateRanges','vaApplyRanges',
    'All synchronized 3D views are composited into the same video'
  ])assert(animationSource.includes(token),'Missing animation-export token: '+token);
});


test('video format is verified against non-empty actual media and never guessed',()=>{
  const a=animationSource.indexOf('function vaRecordingResult('),b=animationSource.indexOf('function vaDelay(',a);
  assert(a>=0&&b>a);
  const result=new Function(animationSource.slice(a,b)+';return vaRecordingResult')();
  assert.deepStrictEqual(result({mimeType:'video/mp4;codecs=avc1'},[{size:12,type:'video/mp4'}],'mp4'),{type:'video/mp4;codecs=avc1',ext:'mp4'});
  assert.deepStrictEqual(result({mimeType:''},[{size:12,type:'video/webm'}],'auto'),{type:'video/webm',ext:'webm'});
  assert.throws(()=>result({mimeType:'video/webm'},[{size:12,type:'video/webm'}],'mp4'),/instead of requested/);
  assert.throws(()=>result({mimeType:'video/mp4'},[{size:12,type:'video/webm'}],'auto'),/one supported media container/);
  assert.throws(()=>result({mimeType:''},[{size:12,type:''}],'auto'),/one supported media container/);
  assert.throws(()=>result({mimeType:'video/mp4'},[{size:0,type:'video/mp4'}],'mp4'),/no media data/);
  // Run the actual production codec-selection function rather than relying
  // on the removed inline preflight spelling. Explicit format strictness
  // remains mandatory, while Auto must support the independent AVI backend.
  const backendStart=animationSource.indexOf('function vaVideoBackend(format){'),
    backendEnd=animationSource.indexOf('async function vaJpegVideoFrame(',backendStart);
  assert(backendStart>=0&&backendEnd>backendStart,'Original codec selection is missing');
  const build=new Function('vaMime','vaUi',animationSource.slice(backendStart,backendEnd)+';return vaVideoBackend');
  const unavailable=build(()=>'',en=>en),supported=build(format=>format==='auto'?'video/webm;codecs=vp9':'video/mp4',en=>en);
  assert.deepStrictEqual(unavailable('auto'),{kind:'avi',mime:'video/x-msvideo'});
  assert.deepStrictEqual(unavailable('avi'),{kind:'avi',mime:'video/x-msvideo'});
  assert.throws(()=>unavailable('mp4'),/unavailable/);
  assert.throws(()=>unavailable('webm'),/unavailable/);
  assert.throws(()=>unavailable('wrong'),/Unknown video format/);
  assert.deepStrictEqual(supported('auto'),{kind:'recorder',mime:'video/webm;codecs=vp9'});
  assert.deepStrictEqual(supported('mp4'),{kind:'recorder',mime:'video/mp4'});
  assert(animationSource.includes("encodedFrameCountBasis:'not-measured-webm'"));
  assert(animationSource.includes('sourceFrameCount:physicalFrames.length'));
});
test('video compositing never resets the capture canvas on same-size frames',async()=>{
  // Real async compositor must stage the whole frame before touching captureStream.
  const a=animationSource.indexOf('function vaVideoAnnotations('),b=animationSource.indexOf('function vaMime(',a);
  assert(a>=0&&b>a,'Original video compositor unavailable');
  const ctx={fillRect(){},fillText(){},drawImage(){}};
  const document={createElement(kind){assert.equal(kind,'canvas');return{width:0,height:0,getContext:()=>ctx}}};
  let w=300,h=150,resets=0;
  const out={get width(){return w},set width(v){w=v;resets++},
    get height(){return h},set height(v){h=v;resets++},getContext:()=>ctx};
  const draw=new Function('document','vaUi',animationSource.slice(a,b)+';return vaDrawComposite')(document,en=>en);
  await draw(out,1920,1080,[]);assert.equal(resets,2);
  await draw(out,1920,1080,[]);assert.equal(resets,2,'same-size frame must not clear capture buffer by resizing');
  await draw(out,1280,720,[]);assert.equal(resets,4);
});


test('video legend comes from each viewport actual painted source, including delta and visible regions',()=>{
  const a=animationSource.indexOf('function vaViewLegends('),b=animationSource.indexOf('async function vaDrawComposite(',a);
  const seen=[],d={key:'view2',time:0},state={};
  const palette=[{region:'mold',field:'T',component:'value',unit:'K',time:0,min:300,max:500,palette:'turbo',stops:[[0,[0,0,1]],[1,[1,0,0]]],uniformRgb:[.5,.5,.5]}];
  const api=new Function('mePhotoSource','meSameDescriptor','mePhotoLegends',animationSource.slice(a,b)+';return {vaViewLegends,vaDrawGradient,vaLegendEvidence};')(
    view=>{seen.push(view);return{state,descriptor:d}},(expected,actual)=>expected===actual,(key,s,desc)=>{assert.equal(s,state);assert.equal(desc,d);return palette});
  assert.strictEqual(api.vaViewLegends(d),palette);assert.deepStrictEqual(seen,['B']);
  assert.throws(()=>api.vaViewLegends({key:'difference',time:0}),/source changed/);assert.equal(seen.at(-1),'Δ');
  const stops=[],ctx={createLinearGradient(){return{addColorStop:(at,color)=>stops.push([at,color])}},fillRect(){}};
  api.vaDrawGradient(ctx,0,0,100,10,palette[0]);assert.deepStrictEqual(stops,[[0,'rgb(0,0,255)'],[1,'rgb(255,0,0)']]);
  api.vaDrawGradient(ctx,0,0,100,10,{...palette[0],min:300,max:300});assert.equal(ctx.fillStyle,'rgb(128,128,128)');
  assert.deepStrictEqual(api.vaLegendEvidence(palette[0]),{region:'mold',field:'T',component:'value',unit:'K',sourceTime:0,min:300,max:500,palette:'turbo'});
  assert(animationSource.includes('paintedLegends:painted[k].legends'));
  assert(!animationSource.includes('function vaPaletteCssStops('));
});
test('video composer includes actual per-region scales and rejects unreadable layout without dropping data',async()=>{
  const a=animationSource.indexOf('function vaDrawGradient('),b=animationSource.indexOf('function vaMime(',a);
  const labels=[],stops=[],canvas={width:640,height:480};
  const ctx={fillRect(){},fillText(){},drawImage(){},createLinearGradient(){return{addColorStop:(at,color)=>stops.push(color)}}};
  const dom={getElementById:()=>canvas,createElement(kind){assert.equal(kind,'canvas');return{width:0,height:0,getContext:()=>ctx}}};
  const out={width:0,height:0,getContext:()=>ctx},legend=(region,palette)=>({region,field:'T',unit:'K',time:0,min:300,max:400,palette,stops:[[0,palette==='turbo'?[0,0,1]:[0,1,0]],[1,[1,0,0]]],uniformRgb:[.5,.5,.5]});
  const draw=new Function('document','vaViewLegends','mePhotoLegendText','vaFmt','vaUi',animationSource.slice(a,b)+';return vaDrawComposite;')(
    dom,d=>d.legends,(ctx,text)=>labels.push(text),String,en=>en);
  const d={key:'primary',canvasId:'fvCanvas',caseName:'case',fieldName:'T',time:0,legends:[legend('metal','turbo'),legend('mold','viridis')]};
  const painted=await draw(out,1920,1080,[d]);assert.deepStrictEqual(painted[0].legends.map(l=>l.palette),['turbo','viridis']);
  assert(labels.includes('metal · T · [K]')&&labels.includes('mold · T · [K]'));
  assert(stops.includes('rgb(0,0,255)')&&stops.includes('rgb(0,255,0)'));
  await assert.rejects(()=>draw(out,1920,1080,[{...d,legends:Array.from({length:100},()=>legend('metal','turbo'))}]),/Too many visible scales/);
});


test('video export locks original case, region, association, field, component and visible view order while time advances',()=>{
 const a=animationSource.indexOf('function vaStableIdentity('),b=animationSource.indexOf('function vaCurrentSourcePlan(',a);
 const api=new Function(animationSource.slice(a,b)+';return {vaBuildSourcePlan,vaSameSourcePlan}')();
 const descriptors=[{key:'primary',canvasId:'fvCanvas',caseName:'same name',fieldName:'T',component:'value',dimensions:'K',time:0},{key:'view2',canvasId:'fcCanvas',caseName:'B',fieldName:'T',component:'value',dimensions:'K',time:0}];
 const identities={primary:{caseId:1,region:'metal',association:'volume',time:0,frameSeq:3},view2:{caseId:2,region:'mold',association:'volume',time:0,frameSeq:2}};
 const plan=api.vaBuildSourcePlan(descriptors,k=>identities[k]);
 const same=(d=descriptors,i=identities)=>api.vaSameSourcePlan(plan,api.vaBuildSourcePlan(d,k=>i[k]));
 assert(same(descriptors.map(d=>({...d,time:20})),{...identities,primary:{...identities.primary,time:20,frameSeq:4}}));
 assert(!same(descriptors.slice().reverse()));assert(!same(descriptors.slice(0,1)));
 for(const key of ['caseId','region','association'])assert(!same(descriptors,{...identities,primary:{...identities.primary,[key]:'changed'}}));
 for(const key of ['caseName','fieldName','component','dimensions','canvasId'])assert(!same([{...descriptors[0],[key]:'changed'},descriptors[1]]));
 assert.throws(()=>api.vaBuildSourcePlan([descriptors[0],descriptors[0]],k=>identities[k]),/duplicate/);
 assert.throws(()=>api.vaBuildSourcePlan(descriptors,()=>null),/identity unavailable/);
 const delta=[{key:'difference',canvasId:'delta',fieldName:'T − T',component:'signed difference'}];
 const d1={primary:identities.primary,comparison:identities.view2,mode:'signed'},d2={...d1,comparison:{...d1.comparison,caseId:3}};
 assert(!api.vaSameSourcePlan(api.vaBuildSourcePlan(delta,()=>d1),api.vaBuildSourcePlan(delta,()=>d2)));
 const region=new Map([['metal',{visible:true,field:'T',storage:'volume',component:'value',opacity:1,palette:'viridis'}],['mold',{visible:true,field:'T',storage:'volume',component:'value',opacity:.48,palette:'turbo'}]]);
 const original=api.vaBuildSourcePlan(descriptors,k=>identities[k],()=>region);
 assert(api.vaSameSourcePlan(original,api.vaBuildSourcePlan(descriptors,k=>identities[k],()=>new Map([...region].reverse()))));
 for(const patch of [{visible:false},{field:'U'},{storage:'surface'},{component:'x'},{opacity:.3},{palette:'coolwarm'}]){
  const changed=new Map(region);changed.set('mold',{...region.get('mold'),...patch});
  assert(!api.vaSameSourcePlan(original,api.vaBuildSourcePlan(descriptors,k=>identities[k],()=>changed)));
 }
});
test('cancelled video sessions never deliver partial files or restore a different source selection',()=>{
 const a=animationSource.indexOf('function vaCheckSession('),b=animationSource.indexOf('function vaAccumulateRanges(',a);
 const state={exporting:true,cancelRequested:false,timeCatalog:null},cancel={disabled:false};
 let originalTimes=[0,20];
 const catalogStart=animationSource.indexOf('function vaFreezeTimeCatalog(');
 const catalogEnd=animationSource.indexOf('function vaTimeSourceKey(',catalogStart);
 const catalog=new Function('vaUi','vaTimes',animationSource.slice(catalogStart,catalogEnd)+
  ';return {vaFreezeTimeCatalog,vaRequireTimeCatalog}')(en=>en,()=>originalTimes);
 const api=new Function('vaState','vaDescriptorList','vaCurrentSourcePlan','vaSameSourcePlan','vaUi','vaSetStatus','document','vaRequireTimeCatalog',
  animationSource.slice(a,b)+';return {vaCheckSession,vaRequestCancel}')(
 state,()=>['original'],d=>d,(a,b)=>JSON.stringify(a)===JSON.stringify(b),en=>en,()=>{},{getElementById:()=>cancel},catalog.vaRequireTimeCatalog);
 assert.doesNotThrow(()=>api.vaCheckSession(['original']));
 state.timeCatalog=catalog.vaFreezeTimeCatalog(originalTimes);
 assert.doesNotThrow(()=>api.vaCheckSession(['original']));
 originalTimes=[0,10,20];
 assert.throws(()=>api.vaCheckSession(['original']),/catalog changed/,'An unchanged case with a changed full time index must be rejected');
 originalTimes=[0,20];
 assert.doesNotThrow(()=>api.vaCheckSession(['original']));
 state.timeCatalog=null;
 assert.throws(()=>api.vaCheckSession(['other']),/source selection/);
 assert.equal(api.vaRequestCancel(),true);assert.equal(cancel.disabled,true);assert.equal(api.vaRequestCancel(),false);
 assert.throws(()=>api.vaCheckSession(['original']),/cancelled/);
 assert(animationSource.includes('await vaStopAndWait(recorder,stopped);vaRequireAnnotations(annotations);vaCheckSession(plan)'));
 assert(animationSource.includes('await vaVerifyMediaContainer(blob,ext);vaCheckSession(plan)'));
 assert(animationSource.includes('if(plan&&vaSameSourcePlan(plan,vaCurrentSourcePlan())){const restoreIndex=vaRestoreTimeIndex(vaTimes(),originalTime);if(restoreIndex>=0)await fvLoadFrame(restoreIndex)}'));
 assert(animationSource.includes('id="fvVideoCancel"'));
});


;(async()=>{
 const a=animationSource.indexOf('async function vaVerifyMediaContainer('),b=animationSource.indexOf('function vaDelay(',a);
 const api=new Function(animationSource.slice(a,b)+';return {vaVerifyMediaContainer,vaStopAndWait}')();
 const mp4=new Blob([new Uint8Array([0,0,0,24,102,116,121,112,105,115,111,109])],{type:'video/mp4'});
 const webm=new Blob([new Uint8Array([26,69,223,163,0,0,0,0,0,0,0,0])],{type:'video/webm'});
 assert.deepStrictEqual(await api.vaVerifyMediaContainer(mp4,'mp4'),{bytes:12,header:'ftyp'});
 assert.deepStrictEqual(await api.vaVerifyMediaContainer(webm,'webm'),{bytes:12,header:'EBML'});
 await assert.rejects(()=>api.vaVerifyMediaContainer(mp4,'webm'),/header/);
 await assert.rejects(()=>api.vaVerifyMediaContainer(new Blob([new Uint8Array(12)],{type:'video/mp4'}),'mp4'),/header/);
 await assert.rejects(()=>api.vaVerifyMediaContainer(new Blob([new Uint8Array(8)]),'webm'),/incomplete/);
 let stopped=0;const recorder={state:'recording',stop(){stopped++;this.state='inactive'}};
 await api.vaStopAndWait(recorder,Promise.resolve(),50);assert.equal(stopped,1);
 await api.vaStopAndWait(recorder,Promise.resolve(),50);assert.equal(stopped,1);
 await assert.rejects(()=>api.vaStopAndWait(recorder,new Promise(()=>{}),1),/did not finish/);
 await assert.rejects(()=>api.vaStopAndWait(recorder,Promise.reject(Error('encoder error')),50),/encoder error/);
 console.log('Video media byte signature and bounded recorder termination PASS');
})().catch(error=>{console.error(error);process.exitCode=1});

test('video recorder releases all WebView2 media tracks on success and scientific frame errors',()=>{
  const start=animationSource.indexOf('function vaReleaseRecordingSession(');
  const end=animationSource.indexOf('async function vaExport(',start);
  assert(start>=0&&end>start,'Recording resource owner must be a real executable function');
  const release=new Function('console',animationSource.slice(start,end)+';return vaReleaseRecordingSession')({warn:()=>{}});
  const events=[],first={readyState:'live',stop(){events.push('track1');this.readyState='ended'}},
    second={readyState:'live',stop(){events.push('track2');this.readyState='ended'}},
    recorder={state:'recording',stop(){events.push('recorder');this.state='inactive'}};
  const session={recorder,stream:{getTracks:()=>[first,second]}};
  release(session);
  assert.deepStrictEqual(events,['recorder','track1','track2'],
    'Recording must stop before releasing video tracks when scientific export aborts');
  release(session);
  assert.deepStrictEqual(events,['recorder','track1','track2'],
    'Cleanup must be idempotent after a successful final recorder stop');
  assert.doesNotThrow(()=>release(null));
  const failures=[];
  release({recorder:{state:'recording',stop(){throw new Error('recorder shutdown failed')}},
    stream:{getTracks:()=>[{readyState:'live',stop(){failures.push('surviving track')}},{readyState:'live',stop(){throw new Error('unavailable track')}},{readyState:'live',stop(){failures.push('last track')}}]}});
  assert.deepStrictEqual(failures,['surviving track','last track'],
    'One failed recorder or track cleanup must not leave other media capture tracks alive');
  assert(animationSource.includes('recording={stream:capture.stream,recorder:null}')&&
    animationSource.includes('recording.recorder=recorder')&&
    animationSource.includes('finally{vaReleaseRecordingSession(recording);'),
    'Scientific export must own the actual captured stream before MediaRecorder construction and release it in finally');
  assert(animationSource.includes('vaReleaseRecordingSession(recording);recording=null;capture=null;recorder=null;stopped=null;')&&
    animationSource.includes("if(format!=='auto')throw error;"),
    'Failed MediaRecorder startup must release every track before the Auto fallback; explicit codec errors stay strict');
  assert(animationSource.includes('stopped.catch(()=>{})'),
    'An early OpenFOAM error cannot cause an unhandled MediaRecorder stop rejection');
});

test('Field and video reject false zero timestamps from empty OpenFOAM metadata',()=>{
  const a=animationSource.indexOf('function vaScientificTime('),b=animationSource.indexOf('function vaRefreshTimeSelectors()',a);
  assert(a>=0&&b>a);
  const snippet=animationSource.slice(a,b);
  const mk=(times,window)=>new Function('vaPrimaryGroup','window','vaUi',
    snippet+';return {timeline:vaTimes(),freeze:vaFreezeTimeCatalog}')(
    ()=>({times}),window,en=>en);
  const valid=t=>(typeof t==='number'||typeof t==='string')&&String(t).trim()!==''&&Number.isFinite(Number(t))?Number(t):NaN;
  const invalidWithResolver=mk([null,'',false,undefined,NaN,'invalid','0',9.8],{FoamLensRegionScene:{physicalTime:valid}});
  assert.equal(invalidWithResolver.timeline.length,8,'No raw physical index may be silently dropped');
  assert.deepStrictEqual(invalidWithResolver.timeline.filter(Number.isFinite),[0,9.8]);
  assert.throws(()=>invalidWithResolver.freeze(invalidWithResolver.timeline),/catalog/);
  const invalidNative=mk([null,false,'',3],{});
  assert.equal(invalidNative.timeline.length,4);
  assert.throws(()=>invalidNative.freeze(invalidNative.timeline),/catalog/);
  // Real host physicalTime can coerce null/booleans/hex through Number.
  // The original video source must validate raw OpenFOAM folder metadata FIRST.
  for(const input of [null,false,true,'0x10','0b11','0o10']){
    const unsafe=mk([input,20],{FoamLensRegionScene:{physicalTime:t=>Number(t)}});
    assert.equal(unsafe.timeline.length,2,'Original clock inventory is never silently shortened');
    assert(unsafe.timeline.some(Number.isNaN),'Invalid raw case folder became a fabricated physical time: '+String(input));
    assert.throws(()=>unsafe.freeze(unsafe.timeline),/catalog/);
  }
  const actual=mk(['0',9.8],{});
  assert.deepStrictEqual(actual.timeline,[0,9.8]);
  assert.doesNotThrow(()=>actual.freeze(actual.timeline));
  assert(source.includes("(g.times||[]).map(fvRegionPhysicalTime).filter(Number.isFinite)"));
  assert(source.includes("if(!times.length)throw new Error('Selected OpenFOAM field has no valid physical timestamps."));
  assert(source.includes("(typeof t==='number'||typeof t==='string')&&String(t).trim()!==''&&Number.isFinite(Number(t))&&!!fvMeshSnapshotForTime(mesh,t)"));
});

test('OpenFOAM video frame provenance distinguishes measured, missing, hidden and stale regions',()=>{
  const start=animationSource.indexOf('function vaPublicCaseId('),end=animationSource.indexOf('function vaDownloadProvenance()',start);
  assert(start>0&&end>start,'Missing executable per-frame provenance function');
  const capture=new Function(animationSource.slice(start,end)+';return vaFrameEvidence;')();
  const main={time:9.8,fieldName:'T',dimensions:'[0 0 0 1 0 0 0]'};
  const choices=new Map([['metal',{visible:true,opacity:1}],['mold',{visible:true,opacity:.48}]]);
  const original={sourceTime:9.8,fieldValues:[303.063],geometryOnly:false,field:'T',storage:'volume',
    parsed:{dimensions:'[0 0 0 1 0 0 0]'}};
  const scene={caseId:'1',choices,layers:new Map([['mold',original]])};
  const single=capture(9.8,main,{caseId:'single',choices:new Map(),layers:new Map()},'fluid');
  assert.deepStrictEqual(single.regions.map(r=>r.region),['fluid'],
    'Single-region video must include the primary scientific field even without a multi-region chooser');
  assert.deepStrictEqual(single.regions.map(r=>r.state),['field']);
  const frame=capture(9.8,main,scene,'metal');
  assert.deepStrictEqual(frame.regions.map(r=>r.state),['field','field']);
  assert.equal(frame.regions[1].sourceTime,9.8);
  assert.equal(frame.regions[1].region,'mold');
  scene.layers.set('mold',{fieldValues:null,sourceTime:null,geometryOnly:true});
  const missing=capture(9.8,main,scene,'metal');
  assert.equal(missing.regions[1].state,'geometry-only');
  assert.equal(missing.regions[1].sourceTime,null);
  assert.equal(missing.regions[1].field,null);
  choices.get('mold').visible=false;
  assert.equal(capture(9.8,main,scene,'metal').regions[1].state,'hidden');
  choices.get('mold').visible=true;
  scene.layers.delete('mold');
  assert.throws(()=>capture(9.8,main,scene,'metal'),/Visible OpenFOAM region missing/);
  scene.layers.set('mold',{...original,sourceTime:7});
  assert.throws(()=>capture(9.8,main,scene,'metal'),/time mismatch/);
  assert.throws(()=>capture(9.8,{...main,time:0},scene,'metal'),/Primary field frame/);
  assert.throws(()=>capture(9.8,{...main,time:9.8+1e-11},scene,'metal'),/Primary field frame/);
  scene.layers.set('mold',{...original,sourceTime:9.8+1e-11});
  assert.throws(()=>capture(9.8,main,scene,'metal'),/time mismatch/);
  assert.throws(()=>capture(null,main,scene,'metal'),/Missing physical time/);
  assert(animationSource.includes('physicalFrames.push({frameIndex:frame,...evidence,views:descriptors.map'),
    'One provenance record per source sample is required');
  assert(animationSource.includes('fvVideoProvenance')&&animationSource.includes('vaDownloadProvenance'),
    'User must be able to download the per-video provenance sidecar');
  assert(source.includes('sourceTime:exact===undefined?null:exact'),
    'Secondary provenance source time must come from the actual matched OpenFOAM field');
});

test('Field workspace owns one central viewport plus a contextual sidebar',()=>{
  for(const token of [
    'fw3DHost','fw2DHost','fwPlotTitle','fw3DControlsHost','fw2DControlsHost',
    'fwControlsDrawer','fwInspectorToggle','fwSetInspector','fwMountContextSidebar',
    "sidebar.prepend(drawer)",".sidebar>.fwControlsDrawer.fwSidebarContext{position:static",
    'fwEnsureCompanionSurface','fwActivateCompanionSurface',
    "fwAdoptFieldNode('fieldViewPanel','fw3DHost')",
    "fwAdoptFieldNode('fieldViewControls','fw3DControlsHost')",
    'fwGrid.layout-3d .fwPlotCard{display:none}',
    'fwGrid.layout-plot .fw3DCard{display:none}'
  ])assert(workspaceSource.includes(token),'Missing central Field viewport/context sidebar token: '+token);
  assert(!workspaceSource.includes('grid-template-columns:minmax(0,1fr) 340px'),
    '3D focus still reserves a permanent controls column.');
});

test('Field View stays discoverable from Ribbon and Overview even when no compatible 3D case is loaded',()=>{
  const a=api.fvAvailability(null);
  assert.equal(a.ready,false);
  assert(/Load an OpenFOAM case/i.test(a.reason));
  assert(ribbonSource.includes("['field','cube','3D / Field','3D / Campo']"),
    'Official Field Ribbon tab definition is missing.');
  assert(source.includes("workspaceGoFieldView"),'Overview quick action for Field View is missing.');
  assert(source.includes("q.onclick=()=>{try{setAppMode('field')}"),
    'Overview Field action does not enter the Field workspace directly.');
  assert(!source.includes("setDataView('field3d')"),
    'Overview still falls back through the retired Data field3d route.');
  assert(/Load an OpenFOAM case/i.test(a.reason),'Unavailable Field View does not explain its missing input.');
  assert(!source.includes("tab.id='fieldViewTab'"),'Legacy Data Field View tab still exists.');
});

test('native host smokes the Ribbon-owned Field surface and rejects legacy navigation',()=>{
  assert(program.includes('const string mainIifeMarker = "const FOAMLENS_NATIVE=";'));
  assert(program.includes('var scriptClose = html.IndexOf("</script>", mainMarker'));
  assert(program.includes('html.LastIndexOf(iifeClose, scriptClose, StringComparison.Ordinal)'));
  assert(program.includes("document.getElementById('flRibbonTab-field')"));
  assert(program.includes('legacyFieldButtonAbsent'));
  assert(program.includes('legacyFieldDatasetTabAbsent'));
  assert(program.includes('FoamLens v1.6 Field Ribbon/surface did not mount cleanly'));
});


test('iso-surface marching tetrahedra reconstructs a linear phi=0.5 plane',()=>{
  const isoSource=fs.readFileSync(path.join(root,'src','FoamLensDesktop','frontend','v14-isosurface.js'),'utf8');
  new Function(isoSource);
  const b='/* FOAMLENS_ISOSURFACE_CORE_START */',e='/* FOAMLENS_ISOSURFACE_CORE_END */',i=isoSource.indexOf(b),j=isoSource.indexOf(e,i);
  assert(i>=0&&j>i,'Iso-surface core markers missing.');
  const coreIso=isoSource.slice(i,j+e.length);
  const isoApi=new Function(coreIso+';return {fvIsoTetra,fvIsoTriangleArea};')();
  const verts=[[0,0,0],[1,0,0],[0,1,0],[0,0,1]],vals=[0,1,1,1],tris=isoApi.fvIsoTetra(verts,vals,.5,1e-12);
  assert.equal(tris.length,1);
  const pts=tris[0];
  for(const p of pts)near(p[0]+p[1]+p[2],.5,1e-10);
  near(isoApi.fvIsoTriangleArea(...pts),Math.sqrt(3)/8,1e-10);
});

test('iso-surface product wiring is present in Field View',()=>{
  const isoSource=fs.readFileSync(path.join(root,'src','FoamLensDesktop','frontend','v14-isosurface.js'),'utf8');
  for(const token of [
    'Iso-surface / contour','Iso-superficie / contorno','fvIsoValue','fvIsoOpacity',
    'fvBuildIsoSurfaceGeometry','marching tetrahedra','fvUpdateIso','fvIsoPanel'
  ])assert(isoSource.includes(token),'Missing iso-surface token: '+token);
  for(const token of ['isoPos:null','isoColor:null','isoCount:0',"if(typeof fvUpdateIso==='function')fvUpdateIso(displayRange)"])
    assert(source.includes(token),'Missing Field View iso rendering token: '+token);
});


test('point-associated fields color actual mesh vertices without cell conversion',()=>{
  const start=source.indexOf('function fvPointSurfaceColors'),end=source.indexOf('function fvConstantColors',start);
  assert(start>=0&&end>start,'Field-association helper block missing.');
  const assocSource=source.slice(start,end);
  const assoc=new Function(
    "const flUi=(en)=>en;"+
    "const fvColorMap=(v)=>[Number(v),0,0];"+
    "const fvMeshFacePoints=(mesh,fi)=>{const a=mesh.faceOffsets[fi],b=mesh.faceOffsets[fi+1];return mesh.facePoints.slice(a,b)};"+
    assocSource+";return {fvPointSurfaceColors,fvBuildInternalFaceBuffers,fvInternalFaceColors,fvAssociationCount};"
  )();
  const mesh={surfaceTriangles:[0,1,2],points:[0,0,0,1,0,0,0,1,0],pointCount:3,internalFaceCount:0,cellCount:1,faceOffsets:[0],facePoints:[]};
  const colors=assoc.fvPointSurfaceColors(mesh,[.1,.5,.9],0,1,'viridis');
  near(colors[0],.1,1e-6);near(colors[3],.5,1e-6);near(colors[6],.9,1e-6);
  assert.equal(assoc.fvAssociationCount(mesh,'point'),3);
});

test('surface-associated fields triangulate real internal faces and preserve face identity',()=>{
  const start=source.indexOf('function fvPointSurfaceColors'),end=source.indexOf('function fvConstantColors',start);
  const assocSource=source.slice(start,end);
  const assoc=new Function(
    "const flUi=(en)=>en;"+
    "const fvColorMap=(v)=>[Number(v),0,0];"+
    "const fvMeshFacePoints=(mesh,fi)=>{const a=mesh.faceOffsets[fi],b=mesh.faceOffsets[fi+1];return mesh.facePoints.slice(a,b)};"+
    assocSource+";return {fvBuildInternalFaceBuffers,fvInternalFaceColors,fvAssociationCount};"
  )();
  const mesh={points:[0,0,0,1,0,0,1,1,0,0,1,0],faceOffsets:[0,4],facePoints:[0,1,2,3],internalFaceCount:1,pointCount:4,cellCount:2};
  const g=assoc.fvBuildInternalFaceBuffers(mesh);
  assert.equal(g.positions.length,18);
  assert.deepEqual(g.triangleFaces,[0,0]);
  const colors=assoc.fvInternalFaceColors(g.triangleFaces,[.75],0,1,'viridis');
  assert.equal(colors.length,18);for(let i=0;i<colors.length;i+=3)near(colors[i],.75,1e-6);
  assert.equal(assoc.fvAssociationCount(mesh,'surface'),1);
});

test('Field View association wiring keeps face data distinct while point fields support explicit interior reconstruction',()=>{
  for(const token of [
    "fvFieldGroups(c,r,null,'any')",
    "fvAssociationLabel",
    "fvSyncAssociationControls",
    "fieldStorage:'volume'",
    "faceFieldPos:null",
    "faceFieldColor:null",
    "faceFieldCount:0",
    "fvLoadSurfaceBoundaryValues",
    "boundary faces with explicit values",
    "Field/mesh association-count mismatch",
    "fvFieldGroups(c,r,'vector','volume')",
    "fvBuildPointSliceGeometry",
    "const interior=String(storage||'volume')!=='surface'",
    "does not silently reconstruct face data into a volume field"
  ])assert(source.includes(token),'Missing field-association wiring token: '+token);
  const isoSource=fs.readFileSync(path.join(root,'src','FoamLensDesktop','frontend','v14-isosurface.js'),'utf8');
  assert(isoSource.includes("String(fvState.fieldStorage||'volume')==='surface'"));
  assert(isoSource.includes('fvBuildPointIsoSurfaceGeometry'));
  assert(isoSource.includes("flSetIssue(meta,'iso-surface-association-incompatible'"));
  assert(!isoSource.includes('silently reinterpret face data as a volume field'));
});

test('native host exposes cancellable read-only OpenFOAM mesh parsing',()=>{
  assert(program.includes('case "parseOpenFOAMMesh":'));
  assert(program.includes('HandleOpenFoamMeshAsync(root, requestId)'));
  assert(program.includes('operation = "openFoamMesh"'));
  assert(program.includes('OpenFoamMeshParseResult'));
  assert(program.includes('ComputePolyhedralCellCenters('));
  assert(program.includes('"volume-weighted-polyhedral"'));
  assert(program.includes('owners[faceIndex] == cell'));
  assert(!program.includes('boundsMin, boundsMax, "mean-face-centres", sourceBytes'));
  assert(program.includes('FaceOffsets'));
  assert(program.includes('FacePoints'));
  assert(program.includes('Owners'));
  assert(program.includes('Neighbours'));
  assert(program.includes('ParseOpenFoamMeshBytes('));
  assert(program.includes('faceCompactList'));
  assert(program.includes('TryReadBinaryScalar('));
  assert(program.includes('TryReadBinaryLabel('));
  assert(program.includes('RunBinaryMeshParserSelfTest();'));
  assert(program.includes('binary-lsb-label32-scalar64-assumed'));
  const start=program.indexOf('private async Task HandleOpenFoamMeshAsync');
  const finish=program.indexOf('private async Task HandleOpenFoamFieldAsync',start);
  const body=program.slice(start,finish);
  assert(body.includes('CancellationToken'));
  assert(body.includes('File.ReadAllBytesAsync'));
  assert(!/FileAccess\.Write|WriteAll|Delete\(|Move\(/.test(body));
});

test('browser fallback stays explicit about binary mesh limitation',()=>{
  const binaryHeader='FoamFile\\n{\\n format binary;\\n class vectorField;\\n object points;\\n}\\n';
  const r=api.fvBuildMeshFromTexts(binaryHeader,binaryHeader,binaryHeader,binaryHeader);
  assert.equal(r.supported,false);
  assert.equal(r.reason,'binary-format');
});

test('versioned frontend extensions come only from trusted embedded ZIP, never writable local JS',()=>{
  const helper=fs.readFileSync(path.join(root,'src','FoamLensDesktop','TrustedEmbeddedFrontendExtensions.cs'),'utf8');
  const method=program.split('private void ApplyFrontendExtensions()',2)[1]
    .split('private static HttpClient CreateUpdateHttpClient()',1)[0];
  assert(method.includes('TrustedEmbeddedFrontendExtensions.ReadFromRunningAssembly()'),
    'Native host must load approved modules from executable-embedded bundle');
  assert(method.includes('string.Join(Environment.NewLine, bundledExtensions)'),
    'The injected main IIFE must consume the official embedded modules');
  assert(!method.includes('Directory.GetFiles(AppRoot, "v*-*.js")'),
    'Do not reintroduce executing unbundled local JS from writable AppRoot');
  assert(!method.includes('extensionPaths.Select(path => File.ReadAllText(path'),
    'Never read arbitrary on-disk JavaScript for execution');
  assert(helper.includes('GetManifestResourceStream(BundleResource)'),
    'Trusted frontend source must originate from the actual embedded application resource');
  assert(!helper.includes('Directory.GetFiles')&&!helper.includes('File.ReadAllText'),
    'The product trusted-source helper must not consult mutable user JS files');
});

test('Field selector remount prefers the loaded renderer field and component',()=>{
  assert(source.includes("oldField=preserve?(fvState.fieldName||fieldSel.value):''"),
    'Field selector remount can fall back to a stale DOM field instead of the loaded 3D field.');
  assert(source.includes("oldComp=preserve?(fvState.component||comp.value):comp.value"),
    'Component selector remount can fall back to a stale DOM component instead of renderer state.');
});


const regionBegin=source.indexOf('const fvRegionScene='),regionEnd=source.indexOf('function fvEsc(s)',regionBegin);
assert(regionBegin>0&&regionEnd>regionBegin,'Physical-region scene code missing.');
const regionCode=source.slice(regionBegin,regionEnd);
const scaleStart=source.indexOf('/* FOAMLENS_PHYSICAL_3D_SCALE_CORE_START */');
const scaleEnd=source.indexOf('/* FOAMLENS_PHYSICAL_3D_SCALE_CORE_END */',scaleStart);
assert(scaleStart>=0&&scaleEnd>scaleStart,'Physical 3D scale production kernels missing');
const physicalScaleCore=source.slice(scaleStart,scaleEnd);
const cameraFitStub='const fvCameraBasis=()=>({right:[1,0,0],up:[0,1,0],z:[0,0,1]});\n'+physicalScaleCore+'\n';
const physicalFit=new Function(cameraFitStub+';return fvFitDistance')();
const regionApi=new Function(
  'const window={}; const fvTimeEqual=(a,b)=>Number.isFinite(Number(a))&&Number.isFinite(Number(b))&&Math.abs(Number(a)-Number(b))<=Math.max(1e-10,Math.max(Math.abs(Number(a)),Math.abs(Number(b)),1)*1e-10);'+
  regionCode+';return {fvRegionNames,fvRegionExactTime,fvRegionUnionBounds,fvRegionBeginVideoRangeScan,fvRegionObserveRange,fvRegionMeasuredRange,fvRegionEndVideoRangeScan,fvRegionSetVideoRanges,fvRegionRangeKey,fvRegionScene,fvSurfaceDepthWritable};'
)();


test('multiregion union bounds exclude absent/nonfinite mesh coordinates rather than inventing x=0',()=>{
  const good={boundsMin:[2,3,4],boundsMax:[6,7,8]};
  assert.deepStrictEqual(regionApi.fvRegionUnionBounds([good]).min,[2,3,4]);
  assert.deepStrictEqual(regionApi.fvRegionUnionBounds([good]).max,[6,7,8]);
  assert.deepStrictEqual(regionApi.fvRegionUnionBounds([good]).center,[4,5,6]);
  const invalid=[
    {boundsMin:[null,0,0],boundsMax:[1,1,1]},
    {boundsMin:[false,0,0],boundsMax:[1,1,1]},
    {boundsMin:['',0,0],boundsMax:[1,1,1]},
    {boundsMin:[0,0,0],boundsMax:['',1,1]},
    {boundsMin:[0,0],boundsMax:[1,1,1]},
    {boundsMin:[0,0,0],boundsMax:[1,1]},
    {boundsMin:[9,0,0],boundsMax:[3,1,1]},
    {boundsMin:[Infinity,0,0],boundsMax:[1,1,1]},
    {boundsMin:[0,0,0],boundsMax:[NaN,1,1]}
  ];
  for(const mesh of invalid){
    assert.strictEqual(regionApi.fvRegionUnionBounds([mesh]),null,'Invalid mesh must not set camera bounds');
    assert.deepStrictEqual(regionApi.fvRegionUnionBounds([good,mesh]).min,[2,3,4],
      'Invalid mesh must not displace valid region in shared scene');
    assert.deepStrictEqual(regionApi.fvRegionUnionBounds([good,mesh]).max,[6,7,8]);
  }
  const numericStrings={boundsMin:['-1','0','0.5'],boundsMax:['1e1','2','3']};
  assert.deepStrictEqual(regionApi.fvRegionUnionBounds([good,numericStrings]).min,[-1,0,0.5]);
  assert.deepStrictEqual(regionApi.fvRegionUnionBounds([good,numericStrings]).max,[10,7,8]);
});


test('real multiregion field color and video ranges reject missing/reversed limits without fake zero',()=>{
  const valid={valid:true,min:0,max:300};
  assert.equal(regionApi.fvRegionMeasuredRange(valid),true);
  assert.equal(regionApi.fvRegionMeasuredRange({valid:true,min:'0',max:'3e2'}),true);
  for(const min of [null,false,'',undefined,NaN,Infinity]){
    assert.equal(regionApi.fvRegionMeasuredRange({valid:true,min,max:300}),false);
  }
  for(const max of [null,false,'',undefined,NaN,Infinity]){
    assert.equal(regionApi.fvRegionMeasuredRange({valid:true,min:0,max}),false);
  }
  assert.equal(regionApi.fvRegionMeasuredRange({valid:true,min:310,max:300}),false);
  assert.equal(regionApi.fvRegionMeasuredRange({valid:false,min:0,max:300}),false);
  const input={group:{name:'T'},storage:'volume',parsed:{dimensions:'[0 0 0 1 0 0 0]'}};
  const choice={component:'value'},key=regionApi.fvRegionRangeKey('mold',choice,input);
  regionApi.fvRegionBeginVideoRangeScan();
  for(const range of [
    {valid:true,min:null,max:300},{valid:true,min:0,max:false},
    {valid:true,min:300,max:100},{valid:true,min:NaN,max:300}
  ])regionApi.fvRegionObserveRange('mold',choice,{...input,range});
  assert.deepStrictEqual(regionApi.fvRegionEndVideoRangeScan(),{});
  regionApi.fvRegionBeginVideoRangeScan();
  regionApi.fvRegionObserveRange('mold',choice,{...input,range:valid});
  assert.deepStrictEqual(regionApi.fvRegionEndVideoRangeScan()[key],valid);
  // The real GPU-building production path must validate both measured source
  // range and fixed video range before generating colored surface buffers.
  const start=source.indexOf('function fvRegionBuildLayer(');
  const stop=source.indexOf('function fvSurfaceDepthWritable(',start);
  const build=source.slice(start,stop);
  assert(build.includes('measuredPaintRange=fvRegionMeasuredRange(range)&&fvRegionMeasuredRange(paintRange)'));
  assert(build.includes("values?.length===mesh.cellCount&&measuredPaintRange"));
  assert(build.includes("values?.length===mesh.pointCount&&measuredPaintRange"));
  assert(build.includes("values?.length===mesh.internalFaceCount&&measuredPaintRange"));
});

test('physical OpenFOAM region colormaps use independent measured field legends and GPU buffers',()=>{
  const begin=regionCode.indexOf('function fvRegionPalette(');
  const end=regionCode.indexOf('function fvRegionStatus(',begin);
  assert(begin>=0&&end>begin,'Missing independent region palette + legend pipeline');
  const used=[],gl={ARRAY_BUFFER:34962,DYNAMIC_DRAW:35048,
    bindBuffer:(type,id)=>used.push(['bind',id]),
    bufferData:(type,values,usage)=>used.push(['upload',Array.from(values),usage])};
  const palette='coolwarm';
  const helpers=new Function('flUi','fvEsc','fvFmt','fvFmtRange','fvAssociationLabel',
    'fvLegendGradient','pmUnitFromDimensions','fvSurfaceColors','fvPointSurfaceColors','fvInternalFaceColors',
    'fvRegionMeasuredRange',source.slice(source.indexOf('function fvLegendNumber('),source.indexOf('function fvRangeUniform('))+regionCode.slice(begin,end)+
    ';return {fvRegionPalette,fvRegionLegendMarkup,fvRegionRecolorLayer}')(
      english=>english,s=>String(s).replace(/</g,'&lt;'),String,String,s=>s,
      name=>'linear-gradient(90deg, '+name+', #fff)',
      ()=> 'K',
      (...args)=>{used.push(['volumePalette',args.at(-1)]);return new Float32Array([.1,.2,.3])},
      (...args)=>{used.push(['pointPalette',args.at(-1)]);return new Float32Array([.4,.5,.6])},
      (...args)=>{used.push(['facePalette',args.at(-1)]);return new Float32Array([.7,.8,.9])},
      regionApi.fvRegionMeasuredRange);
  const choice={visible:true,palette};
  const layer={gl,region:'mold',storage:'volume',mesh:{cellCount:1,pointCount:3,internalFaceCount:1},
    field:'T',fieldValues:new Float64Array([303.063]),sourceTime:9.8,time:9.8,geometryOnly:false,colored:true,
    paintRange:{valid:true,min:300,max:1000},parsed:{dimensions:'[0 0 0 1 0 0 0]'},surfaceColor:{id:'mold-surface'}};
  const primaryPalette='viridis';
  assert.equal(helpers.fvRegionRecolorLayer(layer,choice),true);
  assert(used.some(x=>x[0]==='volumePalette'&&x[1]===palette));
  assert(used.some(x=>x[0]==='bind'&&x[1]===layer.surfaceColor));
  assert.equal(layer.palette,palette);
  assert.equal(primaryPalette,'viridis','Secondary map must not mutate primary color controls');
  const legend=helpers.fvRegionLegendMarkup(layer,choice);
  assert(legend.includes('linear-gradient(90deg, coolwarm'));
  assert(legend.includes('300 K')&&legend.includes('1000 K'));
  assert(legend.includes('T · t=9.8 s'));
  assert(!legend.includes('&lt;script'));
  const before=used.length;
  assert.equal(helpers.fvRegionRecolorLayer({...layer,geometryOnly:true,sourceTime:null},choice),false);
  assert.equal(used.length,before,'Geometry-only meshes must not be recolored as measured data');
  assert(!helpers.fvRegionLegendMarkup({...layer,geometryOnly:true,sourceTime:null},choice).includes('fvRegionLegendBar'));
  assert(!helpers.fvRegionLegendMarkup({...layer,sourceTime:null},choice).includes('fvRegionLegendBar'));
  assert(!helpers.fvRegionLegendMarkup({...layer,paintRange:{valid:false}},choice).includes('fvRegionLegendBar'));
  assert(!helpers.fvRegionLegendMarkup({...layer,paintRange:{valid:true,min:NaN,max:500}},choice).includes('fvRegionLegendBar'));
  assert(!helpers.fvRegionLegendMarkup(layer,{...choice,visible:false}).includes('fvRegionLegendBar'));
  assert.equal(helpers.fvRegionPalette({palette:'untrusted'}),'viridis');

  used.length=0;
  const point={...layer,storage:'point',fieldValues:new Float64Array([1,2,3]),surfaceColor:{id:'point-color'}};
  assert.equal(helpers.fvRegionRecolorLayer(point,{visible:true,palette:'turbo'}),true);
  assert(used.some(x=>x[0]==='pointPalette'&&x[1]==='turbo'));
  used.length=0;
  const surface={...layer,storage:'surface',fieldValues:new Float64Array([303.063]),
    faceFieldColor:{id:'face-color'},faceTriangleFaces:[0,0],surfaceColor:null};
  assert.equal(helpers.fvRegionRecolorLayer(surface,{visible:true,palette:'coolwarm'}),true);
  assert(used.some(x=>x[0]==='facePalette'&&x[1]==='coolwarm'));
  assert(used.some(x=>x[0]==='bind'&&x[1]===surface.faceFieldColor));
  assert(regionCode.includes("e.target.matches('[data-fv-region-palette]')"),
    'Changing a secondary palette must update its own layer rather than the global primary control');
  assert(regionCode.includes('fvRegionUpdateLegend(region)'),'Loaded regions must refresh their own measured legend');
  assert(source.includes('.fvRegionRow .fvRegionLegend{grid-column:1/-1'),
    'Legend must be allocated inside the inspector rather than overlaying the scientific canvas');
});

test('one 3D canvas recognizes distinct physical regions without treating processor partitions as regions',()=>{
  const sourceCase={meshInventory:[
    {region:'solid',complete:true},
    {region:'fluid',complete:true},
    {region:'solid',complete:true,partition:'processor0'},
    {region:'unfinished',complete:false}
  ]};
  assert.deepStrictEqual(regionApi.fvRegionNames(sourceCase),['fluid','solid']);
  assert(regionCode.includes('fvRegionBuildLayer('));
  assert(regionCode.includes("function fvRegionRenderLayers(pass='all',drawPrimary=null,{skipTransparentTriangles=false}={})"),
    'Real renderer must allow omitting already batched alpha triangles without double blending');
  assert(source.includes("fvRegionRenderLayers('opaque')")&&source.includes("fvRegionRenderLayers('transparent'")&&source.includes('fvUpdateAxisGizmo()'),'Opaque and translucent physical passes must share the Field scene and XYZ gizmo');
  assert(regionCode.includes("const inventory=fvMeshes(c).filter(g=>String(g.region||'')===region)"),'Processor fallback must remain scoped to ONE physical region');
  assert(regionCode.includes('fvCombinePartitionMeshes(loaded)'),'Processor-only submeshes within the same physical region should be reconstructible');
  for(const token of ['id="fvMultiRegionPanel"','id="fvMultiRegionRows"','id="fvRegionShowAll"','id="fvRegionOnlyPrimary"'])
    assert(source.includes(token),'Missing physical region control: '+token);
});

test('native Windows QuickCup exercises actual independent mold legend without covering 3D data',()=>{
  const begin=program.indexOf('private async Task CaptureScientificWorkspaceEvidenceAsync()');
  const end=program.indexOf('private async Task CaptureCdpPngAsync(',begin);
  assert(begin>=0&&end>begin,'Native scientific evidence workflow missing');
  const actual=program.slice(begin,end);
  for(const required of [
    "window.FoamLensFieldWorkspace?.setInspector?.(true)",
    "regionRow?.querySelector('[data-fv-region-palette]')",
    "regionRow?.querySelector('.fvRegionLegend')",
    "colorBar.getBoundingClientRect().width>70",
    "regionPalette.dispatchEvent(new Event('change',{bubbles:true}))",
    "updated?.palette===next",
    "primaryPalette?.value===primaryPaletteBefore",
    "regionLegendMeasured&&independentRegionPalette",
    'field-{size.Name}.png'
  ])assert(actual.includes(required),'Missing actual OpenFOAM Win32 UI evidence: '+required);
  assert(source.includes('const nextLayers=new Map(canPreserve?fvRegionScene.layers:[]),nextStatus=new Map();')&&
    !source.includes("fvRegionStatus(region,flUi('Loading region…','Cargando región…'));fvRegionUpdateLegend(region);"),
    'Keep the previous correctly labeled physical frame stable while next-time regions load; no temporary blank legend or layout jump');
  assert(source.includes('nextStatus.set(region,problem)')&&
    source.includes('for(const [region,status] of nextStatus)fvRegionStatus(region,status);')&&
    source.includes('for(const region of regions)fvRegionUpdateLegend(region);'),
    'An OpenFOAM read failure must update the physical legend and status only after the new source scene is settled');
});

test('default field view shows real metal and mold together with secondary transparency',()=>{
  const scene=new Function([
    'const window={};',
    'const document={getElementById:id=>id==="fvRegion"?{value:"metal"}:id==="fvField"?{value:"T"}:null};',
    'const fvFieldGroups=(c,region)=>[{name:"T",kind:"scalar",storage:"volume"}];',
    'const fvTimeEqual=(a,b)=>Math.abs(Number(a)-Number(b))<1e-9;',
    regionCode,
    'const c={id:1};',
    'return {primary:fvRegionChoice(c,"metal"),secondary:fvRegionChoice(c,"mold")};'
  ].join('\n'))();
  assert.equal(scene.primary.visible,true);
  assert.equal(scene.secondary.visible,true,'real mold must render by default on A alongside metal');
  assert.equal(scene.primary.opacity,1);
  assert(scene.secondary.opacity>0&&scene.secondary.opacity<.65,
    'The default enclosing mold overlay stays translucent so metal remains visible');
  assert.equal(scene.primary.field,'T');
  assert.equal(scene.secondary.field,'T');
});

test('split multi-region inventories ignore archived unsplit root polyMesh without its own fields',()=>{
  const fixture={meshInventory:[
    {region:'',complete:true},{region:'metal',complete:true},{region:'mold',complete:true}
  ],discoveryModel:{fields:[
    {region:'metal',name:'T',storage:'volume',times:[0,9.8]},
    {region:'mold',name:'T',storage:'volume',times:[0,9.8]}
  ]}};
  assert.deepStrictEqual(regionApi.fvRegionNames(fixture),['metal','mold'],
    'Unsplit root mesh is not a third physical region when it has no physical field');
  fixture.discoveryModel.fields.push({region:'',name:'T',storage:'volume',times:[0,9.8]});
  assert.deepStrictEqual(regionApi.fvRegionNames(fixture),['','metal','mold'],
    'A genuinely field-bearing default region remains a selectable physical layer');
  assert(program.includes("canvas.getContext('webgl2')===gl"),
    'Native physical-region smoke must recognize the actual WebGL2 renderer');
});

test('secondary region field data uses exact physical time; other times show explicit neutral geometry',()=>{
  assert.equal(regionApi.fvRegionExactTime([0,.1,.2],.1+1e-12),.1);
  assert.equal(regionApi.fvRegionExactTime([0,.1,.2],.15),undefined,'Never silently take closest field time');
  assert.equal(regionApi.fvRegionExactTime([],0),undefined);
  for(const token of [
    'fvLoadFrameData(c,selected,region,exact',
    'fvRegionGeometryAtTime(c,region,time)',
    'Geometry only; field unavailable at t = ',
    "data?.storage==='surface'",
    "if(choice.visible)failedVisible.push(region+"
  ])assert(regionCode.includes(token),'Missing scientific provenance/safety: '+token);
});

test('region rendering never fabricates physical t=0 from missing OpenFOAM time metadata',()=>{
  assert.equal(regionApi.fvRegionExactTime([null,'',false,undefined,NaN,'not-a-time'],0),undefined,
    'Absent/malformed region times must NEVER color a physically nonexistent t=0 field');
  assert.equal(regionApi.fvRegionExactTime(['0',null],0),0,'A real numeric-string t=0 must be preserved');
  assert.equal(regionApi.fvRegionExactTime([0,'9.8'],9.8),9.8);
  assert.equal(regionApi.fvRegionExactTime([0,9.8],null),undefined,'Missing target frame is not a physical timestamp');
  assert.equal(regionApi.fvRegionExactTime([0,9.8],false),undefined,'Boolean target frame cannot mean 0 s');
  const specimen={meshInventory:[{region:'',complete:true},{region:'metal',complete:true},{region:'mold',complete:true}],
    discoveryModel:{fields:[
      {region:'',name:'T',storage:'volume',times:[null,'',false]},
      {region:'metal',name:'T',storage:'volume',times:[0,9.8]},
      {region:'mold',name:'T',storage:'volume',times:[0,9.8]}
    ]}};
  assert.deepStrictEqual(regionApi.fvRegionNames(specimen),['metal','mold'],
    'Archived unsplit parent mesh with missing times must not become an extra physical region');
  specimen.discoveryModel.fields[0].times=['0'];
  assert.deepStrictEqual(regionApi.fvRegionNames(specimen),['','metal','mold'],
    'A genuine field-bearing root region with explicit t=0 must still be kept');
});

test('real multi-region frame loader rejects missing clock metadata before releasing valid WebGL layers',()=>{
  const a=source.indexOf('async function fvRegionLoadFrame(c,time,');
  const b=source.indexOf('window.FoamLensRegionScene=',a);
  assert(a>=0&&b>a,'Actual physical-region async loader must be extracted');
  const physicalTimeStart=source.indexOf('function fvRegionPhysicalTime(raw){');
  const physicalTimeEnd=source.indexOf('function fvRegionExactTime(',physicalTimeStart);
  assert(physicalTimeStart>=0&&physicalTimeEnd>physicalTimeStart);
  const harness=new Function([
    'const events=[];',
    'const fvState={renderer:{gl:{}},time:9.8};',
    'const fvRegionScene={caseId:"fixture",layers:new Map(),choices:new Map(),sequence:0,fitPending:false};',
    'const c={id:"fixture"};',
    'const document={getElementById:id=>id==="fvRegion"?{value:"metal"}:null};',
    'const fvRegionEnsureCase=()=>events.push("ensure-case");',
    'const fvRegionReleaseLayer=layer=>events.push("release:"+layer.label);',
    'const fvRender=()=>events.push("draw");',
    'const fvRegionRefreshList=()=>{};',
    'const fvRegionNames=()=>["metal"];',
    'const fvRegionChoice=()=>({visible:true});',
    'const fvRegionFitCamera=()=>true;',
    'const window={};',
    source.slice(physicalTimeStart,physicalTimeEnd),
    source.slice(a,b),
    'return {events,scene:fvRegionScene,run:(value)=>{',
    '  fvRegionScene.layers.set("mold",{label:"valid-9.8"});',
    '  const before=fvRegionScene.sequence, at=events.length;',
    '  const promise=fvRegionLoadFrame(c,value);',
    '  promise.catch(err=>{throw err});',
    '  return {sequenceChanged:fvRegionScene.sequence!==before,layerSurvived:fvRegionScene.layers.has("mold"),',
    '    operations:events.slice(at)};',
    '}};'
  ].join('\n'))();
  for(const invalid of [null,undefined,'', '  ', false, true, NaN, Infinity, 'not-a-physical-time']){
    const result=harness.run(invalid);
    assert.equal(result.sequenceChanged,false,'Invalid '+String(invalid)+' may not invalidate current frame');
    assert.equal(result.layerSurvived,true,'Invalid '+String(invalid)+' must not evict valid OpenFOAM GPU layer');
    assert.deepStrictEqual(result.operations,[],'Invalid frame may not trigger rendering or mesh loading');
  }
  for(const valid of [0,'0',9.8,'9.8']){
    const result=harness.run(valid);
    assert.equal(result.sequenceChanged,true,'Genuine physical time '+valid+' must remain loadable');
    assert.equal(result.layerSurvived,false,'A real frame refresh must replace old layer data');
    assert(result.operations.includes('release:valid-9.8'),'Valid frame must clean prior GPU data');
  }
  assert(regionCode.includes('if(missing&&Number.isFinite(fvRegionPhysicalTime(fvState.time)))'),
    'Region visibility must never translate a missing selected time into t=0 on reload');
});

test('camera includes geometry bounds of all visible physically independent regions',()=>{
  const a={boundsMin:[0,0,0],boundsMax:[1,1,1]};
  const b={boundsMin:[2,-1,0],boundsMax:[4,1,3]};
  const bounds=regionApi.fvRegionUnionBounds([a,b]);
  assert.deepStrictEqual(bounds.min,[0,-1,0]);
  assert.deepStrictEqual(bounds.max,[4,1,3]);
  assert.deepStrictEqual(bounds.center,[2,0,1.5]);
  assert(Math.abs(bounds.diagonal-Math.sqrt(29))<1e-12);
  assert.equal(regionApi.fvRegionUnionBounds([{boundsMin:[5,5,5],boundsMax:[1,1,1]}]),null);
  assert(regionCode.includes('fvRegionReleaseLayer(layer)'),'Previous GPU buffers must be explicitly freed');
  assert(regionCode.includes('i+=2')&&regionCode.includes('Promise.all(regions.slice(i,i+2).map(loadOne))'),'Concurrent OpenFOAM multi-region parsing must stay bounded');
  assert(regionCode.includes('if(!current())return; // A newer case/frame owns the WebGL canvas.'),'Stale frame must not upload buffers to new case');
});



test('camera fit excludes hidden primary and secondary regions without inventing bounds',()=>{
  const setup=[
    'const window={};',
    'const c={id:1};',
    'const document={getElementById:id=>id==="fvRegion"?{value:"solid"}:null};',
    'const fvCase=()=>c;',
    'const fvState={mesh:{boundsMin:[-500,-500,-500],boundsMax:[500,500,500]},camera:{target:null,distance:0}};',
    'const fvRender=()=>{};',
    'const fvTimeEqual=(a,b)=>a===b;'
  ].join('\n');
  const exercise=[
    'fvRegionScene.caseId="1";',
    'fvRegionScene.choices.set("solid",{visible:false,visibilityExplicit:true});',
    'fvRegionScene.choices.set("fluid",{visible:true,visibilityExplicit:true});',
    'fvRegionScene.layers.set("fluid",{mesh:{boundsMin:[2,0,0],boundsMax:[4,2,2]}});',
    'const fit=fvRegionFitCamera(),target=fvState.camera.target.slice(),distance=fvState.camera.distance;',
    'fvRegionScene.choices.get("fluid").visible=false;',
    'const none=fvRegionFitCamera();',
    'return {fit,target,distance,none};'
  ].join('\n');
  const observed=new Function(setup+cameraFitStub+regionCode+exercise)();
  assert.equal(observed.fit,true,'A visible non-primary region must define the camera');
  assert.deepStrictEqual(observed.target,[3,1,1],'Hidden primary geometry must not affect framing');
  near(observed.distance,physicalFit(regionApi.fvRegionUnionBounds([{boundsMin:[2,0,0],boundsMax:[4,2,2]}]),{projection:'orthographic'},null));
  assert.equal(observed.none,false,'Nothing visible means there is no camera bound to fit');
  assert(source.includes("if(c&&!fvRegionChoice(c,primary).visible)return;"),
    'Single-region fallback must not refit a hidden primary mesh');
  assert(regionCode.includes("if(!fvRegionFitCamera())fvRender()"),
    'Visibility changes must refit newly displayed physical regions');
});


test('real union-bounds camera fit rejects unrepresentable distance without poisoning the last view',()=>{
  const setup=[
    'const window={};',
    'const c={id:1};',
    'const document={getElementById:id=>id==="fvRegion"?{value:"solid"}:null};',
    'const fvCase=()=>c;',
    'let renders=0;const fvRender=()=>{renders++};',
    'const fvState={mesh:{boundsMin:[-1e308,0,0],boundsMax:[1e308,0,0]},',
    '  camera:{target:[2,3,4],distance:5}};',
    'const fvTimeEqual=(a,b)=>a===b;'
  ].join('\n');
  const exercise=[
    'fvRegionScene.caseId="1";fvRegionScene.choices.set("solid",{visible:true});',
    'const mixedSign=fvRegionFitCamera();',
    'const cameraAfterMixedSign={target:fvState.camera.target.slice(),distance:fvState.camera.distance};',
    'fvState.mesh={boundsMin:[0,0,0],boundsMax:[1.4e308,0,0]};',
    'const multiplierOverflow=fvRegionFitCamera();',
    'const cameraAfterMultiplier={target:fvState.camera.target.slice(),distance:fvState.camera.distance};',
    'fvState.mesh={boundsMin:[0,0,0],boundsMax:[2,2,2]};',
    'const valid=fvRegionFitCamera();',
    'return {mixedSign,multiplierOverflow,cameraAfterMixedSign,cameraAfterMultiplier,',
    'valid,target:fvState.camera.target,distance:fvState.camera.distance,renders};'
  ].join('\n');
  const result=new Function(setup+cameraFitStub+regionCode+exercise)();
  assert.equal(result.mixedSign,false,'Unrepresentable mixed-sign physical bounds must not fit');
  assert.equal(result.multiplierOverflow,false,'Finite diagonal with overflowing distance multiplier must not fit');
  assert.deepStrictEqual(result.cameraAfterMixedSign,{target:[2,3,4],distance:5});
  assert.deepStrictEqual(result.cameraAfterMultiplier,{target:[2,3,4],distance:5});
  assert.equal(result.valid,true,'A normal measured region still fits correctly');
  assert.deepStrictEqual(result.target,[1,1,1]);
  near(result.distance,physicalFit(regionApi.fvRegionUnionBounds([{boundsMin:[0,0,0],boundsMax:[2,2,2]}]),{projection:'orthographic'},null));
  assert.equal(result.renders,1,'Invalid physical fits must not trigger extra renderer frames');
});

test('single-region camera fallback preserves valid view when physical bounds or fit overflow',()=>{
  const begin=source.indexOf('function fvCameraFitCurrent(){');
  const end=source.indexOf('function ',begin+9);
  assert(begin>=0&&end>begin,'Production single-region camera fit is missing');
  const code=source.slice(begin,end);
  // regionCode contains the exact production union-bounds implementation.
  const setup=[
    'let renders=0;',
    'const window={};',
    'const document={getElementById:id=>id==="fvRegion"?{value:"fluid"}:null};',
    'const fvCase=()=>null;',
    'const fvRender=()=>{renders++};',
    'const fvState={mesh:null,camera:{target:[4,5,6],distance:8}};'
  ].join('\n');
  const run=new Function(setup+cameraFitStub+regionCode+code+`
    fvRegionFitCamera=()=>false; // Force the real single-region fallback; regionCode declares this function.
    fvState.mesh={boundsMin:[-1e308,0,0],boundsMax:[1e308,0,0]};
    fvCameraFitCurrent();
    const mixed={target:fvState.camera.target.slice(),distance:fvState.camera.distance};
    fvState.mesh={boundsMin:[0,0,0],boundsMax:[1.4e308,0,0]};
    fvCameraFitCurrent();
    const scaled={target:fvState.camera.target.slice(),distance:fvState.camera.distance};
    fvState.mesh={boundsMin:[0,0,0],boundsMax:[2,2,2]};
    fvCameraFitCurrent();
    return{mixed,scaled,final:fvState.camera,renders};
  `)();
  assert.deepStrictEqual(run.mixed,{target:[4,5,6],distance:8});
  assert.deepStrictEqual(run.scaled,{target:[4,5,6],distance:8});
  assert.deepStrictEqual(run.final.target,[1,1,1]);
  near(run.final.distance,physicalFit(regionApi.fvRegionUnionBounds([{boundsMin:[0,0,0],boundsMax:[2,2,2]}]),{projection:'orthographic'},null));
  assert.equal(run.renders,1,'Invalid region bounds must not trigger extra frames');
});

test('real Windows native smoke forces coincident metal and mold into opaque WebGL and checks offset cleanup',()=>{
  const from=program.indexOf('const mainAlpha=document.getElementById(');
  const to=program.indexOf('physicalScene.opaqueInterfaceDepthPolicy=opaqueDepth',from);
  assert(from>0&&to>from,'Native opaque-interface acceptance is missing');
  const check=program.slice(from,to);
  for(const token of [
    "mainAlpha.value='1';moldChoice.opacity=1;fvRender();",
    'gl.isEnabled(gl.POLYGON_OFFSET_FILL)',
    'gl.getParameter(gl.POLYGON_OFFSET_FACTOR)',
    'gl.getParameter(gl.POLYGON_OFFSET_UNITS)',
    'gl.getError()',
    'opaqueDepth.polygonOffsetEnabled||opaqueDepth.polygonOffsetFactor!==0',
    'opaqueDepth.polygonOffsetUnits!==0||opaqueDepth.webglError!==0',
    'mainAlpha.value=savedMainAlpha;moldChoice.opacity=savedMoldAlpha;fvRender()'
  ])assert(check.includes(token),'Native real OpenFOAM GL state acceptance must check '+token);
  assert(source.includes('if(opaque)')===false||source.includes('fvSurfaceDepthWritable(shellAlpha)'),
    'Must not apply opaque GL polygon offset to translucent physical surfaces');
});

test('production renderer applies deterministic coplanar depth tie-offset only to opaque secondary triangles',()=>{
  const begin=regionCode.indexOf('function fvSurfaceDepthWritable(');
  const end=regionCode.indexOf('function fvRegionFitCamera()',begin);
  assert(begin>0&&end>begin);
  const run=new Function('moldOpacity','withExtension',[
    'const events=[],draws=[];let enabled=false,offset=[0,0];',
    'const gl={TRIANGLES:4,LINES:1,LEQUAL:515,POLYGON_OFFSET_FILL:32823,',
    'enable(x){if(x===32823)enabled=true},disable(x){if(x===32823)enabled=false},',
    'polygonOffset(f,u){offset=[f,u];events.push(["offset",f,u])},',
    'depthMask(){},depthFunc(){}};',
    'if(!withExtension){delete gl.POLYGON_OFFSET_FILL;delete gl.polygonOffset;delete gl.disable}',
    'const fvState={renderer:{gl},camera:{}};',
    'const fvRegionScene={layers:new Map(),choices:new Map()};',
    'const shape=name=>({gl,mesh:{boundsMin:[0,0,0],boundsMax:[1,1,1]},',
    'surfacePos:name,surfaceColor:name+"-colors",surfaceCount:3,edgeCount:0,faceFieldCount:0});',
    // Deliberately reverse alphabetical insertion order to prove camera order
    // and import order are NOT the tie-break source.
    'fvRegionScene.layers.set("mold",shape("mold"));fvRegionScene.layers.set("fluid",shape("fluid"));',
    'fvRegionScene.choices.set("mold",{visible:true,opacity:moldOpacity});',
    'fvRegionScene.choices.set("fluid",{visible:true,opacity:1});',
    'const fvClamp=(value,min,max)=>Math.max(min,Math.min(max,Number(value)));',
    'const document={getElementById:id=>id==="fvSurface"?{checked:true}:{checked:false}};',
    'const fvBindDraw=(renderer,pos,col,count,mode,alpha)=>draws.push({pos,alpha,enabled,offset:offset.slice()});',
    regionCode.slice(begin,end),
    "fvRegionRenderLayers('opaque');fvRegionRenderLayers('transparent');",
    'return {draws,events,enabled,offset};'
  ].join('\n'));
  const opaque=run(1,true);
  assert.deepStrictEqual(opaque.draws.map(d=>d.pos),['fluid','mold'],
    'Opaque identical-depth physical regions must use deterministic names, not import order');
  assert(opaque.draws.every(d=>d.enabled&&d.offset[0]===1&&d.offset[1]>0),
    'Secondary opaque triangles must use a positive depth tie offset');
  assert.deepStrictEqual(opaque.draws.map(d=>d.offset[1]),[1,2],
    'Priority must stay stable across camera changes and input file ordering');
  assert.equal(opaque.enabled,false,'Polygon offset state must be disabled after physical scene render');
  assert.deepStrictEqual(opaque.offset,[0,0],'Polygon offset values must not leak into annotations or next frame');
  const mixed=run(.48,true);
  assert.deepStrictEqual(mixed.draws.map(d=>d.pos),['fluid','mold']);
  assert.equal(mixed.draws[0].enabled,true);
  assert.equal(mixed.draws[1].enabled,false,
    'Translucent secondary faces must remain unbiased and must not write an artificial depth');
  const fallback=run(1,false);
  assert.deepStrictEqual(fallback.draws.map(d=>d.pos),['fluid','mold'],
    'Depth tie handling must degrade without crashing if the GL context is incomplete');
  assert(fallback.draws.every(d=>d.enabled===false));
  const cleanup=new Function(regionCode.slice(begin,end)+
    'const events=[];const gl={POLYGON_OFFSET_FILL:32823,enable(){events.push("enable")},'+
    'disable(){events.push("disable")},polygonOffset(a,b){events.push(a+","+b)}};'+
    'const fvRegionScene={layers:new Map([["mold",{}]])};'+
    'try{fvRegionWithOpaqueTieOffset(gl,"mold",()=>{throw Error("forced draw failure")})}catch{};return events;')();
  assert.deepStrictEqual(cleanup,['enable','1,1','disable','0,0'],
    'Even a failing WebGL draw must restore shared polygon offset state');
});

test('actual cross-region transparent triangle sorting handles camera reversal, ties and memory ceiling',()=>{
  const start=source.indexOf('const FV_TRANSPARENT_TRIANGLE_LIMIT=');
  const end=source.indexOf('function fvRegionWithOpaqueTieOffset(',start);
  assert(start>0&&end>start);
  const kernel=source.slice(start,end);
  const api=new Function(kernel+';return {fvTransparentTriangleSort,FV_TRANSPARENT_TRIANGLE_LIMIT}')();
  const triangle=z=>new Float32Array([0,0,z,1,0,z,0,1,z]);
  const color=c=>new Float32Array([c,0,0,c,0,0,c,0,0]);
  const camera={target:[0,0,0],distance:10,pitch:0,yaw:0};
  const primary={key:'0-metal',positions:triangle(2),colors:color(.2),count:3,alpha:.6};
  const mold={key:'1-mold',positions:triangle(-2),colors:color(.9),count:3,alpha:.35};
  const sorted=api.fvTransparentTriangleSort([primary,mold],camera);
  assert.equal(sorted.triangles,2);
  assert.deepStrictEqual([...sorted.positions.slice(0,9)], [...mold.positions]);
  assert.deepStrictEqual([...sorted.positions.slice(9)], [...primary.positions]);
  for(const [i,expected] of [.35,.35,.35,.6,.6,.6].entries())near(sorted.alpha[i],expected,1e-6);
  assert.deepStrictEqual([...sorted.colors.slice(0,9)],[...mold.colors]);
  const reversed=api.fvTransparentTriangleSort([mold,primary],{...camera,yaw:Math.PI});
  assert.deepStrictEqual([...reversed.positions.slice(0,9)],[...primary.positions]);
  const tie=api.fvTransparentTriangleSort([
    {...mold,positions:triangle(0)},{...primary,positions:triangle(0)}
  ],camera);
  assert.deepStrictEqual([...tie.colors.slice(0,9)],[...primary.colors],
    'Co-planar alpha triangles must use deterministic region IDs, not import order');
  const max=api.FV_TRANSPARENT_TRIANGLE_LIMIT;
  assert.equal(max,65536,'Production cap must fit the documented real 23,112-triangle QuickCup mold');
  assert.equal(api.fvTransparentTriangleSort([{
    key:'huge',positions:new Float32Array((max+1)*9),
    colors:new Float32Array((max+1)*9),count:(max+1)*3,alpha:.5
  }],camera),null,'No unbounded transparent CPU sort for large meshes');
  assert.equal(api.fvTransparentTriangleSort([{...primary,colors:null}],camera),null,
    'A missing measured color buffer must not be fabricated');
  // Number(null), Number(false) and Number('') are 0 in JavaScript, but
  // are not real physical camera coordinates or time/position metadata.
  for(const value of [null,false,true,'', ' ',NaN,Infinity,{},undefined]){
    for(let axis=0;axis<3;axis++){
      const target=[0,0,0];target[axis]=value;
      assert.equal(api.fvTransparentTriangleSort([primary,mold],{...camera,target}),null,
        'Missing or invalid physical camera axis '+axis+': '+String(value));
    }
    for(const property of ['distance','yaw','pitch']){
      assert.equal(api.fvTransparentTriangleSort([primary,mold],{...camera,[property]:value}),null,
        'Invalid camera '+property+' cannot trigger scientific alpha sorting: '+String(value));
    }
  }
  assert.equal(api.fvTransparentTriangleSort([primary,mold],{...camera,distance:0}),null,
    'A zero-length camera vector has no valid physical viewing direction');
  const fromNumericStrings=api.fvTransparentTriangleSort([primary,mold],
    {...camera,target:['0','0','0'],distance:'10',yaw:'0',pitch:'0'});
  assert(fromNumericStrings&&fromNumericStrings.triangles===2,
    'Explicit finite numeric-string camera metadata remains valid');
  assert.deepStrictEqual([...fromNumericStrings.positions.slice(0,9)],[...mold.positions]);
  for(const [name,property] of [['NaN',NaN],['Infinity',Infinity]]){
    const brokenPos=new Float32Array(primary.positions);brokenPos[0]=property;
    const brokenColor=new Float32Array(primary.colors);brokenColor[0]=property;
    assert.equal(api.fvTransparentTriangleSort([{...primary,positions:brokenPos}],camera),null,
      name+' coordinate cannot become scientific geometry');
    assert.equal(api.fvTransparentTriangleSort([{...primary,colors:brokenColor}],camera),null,
      name+' color cannot reach WebGL');
  }
  assert.equal(api.fvTransparentTriangleSort([{...primary,positions:[...primary.positions]}],camera),null,
    'Unsupported non-typed buffers must fall back instead of throwing on subarray');
  assert.equal(api.fvTransparentTriangleSort([{...primary,colors:[...primary.colors]}],camera),null,
    'Unsupported non-typed color buffers must fall back instead of throwing on subarray');
  assert.equal(api.fvTransparentTriangleSort([primary],{
    target:[1.7e308,1.7e308,1.7e308],distance:10,yaw:Math.PI/4,pitch:Math.PI/4
  }),null,'An overflowed camera projection must not be sorted as finite depth');
});

test('production GPU alpha-batch reuses three buffers and restores primary program and depth',()=>{
  const begin=source.indexOf('const FV_TRANSPARENT_TRIANGLE_LIMIT=');
  const end=source.indexOf('function fvRegionWithOpaqueTieOffset(',begin);
  const kernel=source.slice(begin,end);
  const setup=[
    'const events=[],buffers=[],original={id:"primary"};',
    'const gl={ARRAY_BUFFER:34962,DYNAMIC_DRAW:35048,TRIANGLES:4,FLOAT:5126,',
    'createShader(){return {}},createBuffer(){const b={id:buffers.length};buffers.push(b);return b},',
    'getAttribLocation(p,n){return {aPos:0,aColor:1,aAlpha:2}[n]},getUniformLocation(){return {}},',
    'useProgram(p){events.push(["program",p.id])},uniformMatrix4fv(){},',
    'depthMask(v){events.push(["depth",v])},bindBuffer(){},',
    'bufferData(t,d){events.push(["upload",d.byteLength])},',
    'enableVertexAttribArray(){},disableVertexAttribArray(x){events.push(["disable",x])},',
    'vertexAttribPointer(){},drawArrays(m,s,c){events.push(["draw",c])}};',
    'const fvProgram=()=>({id:"transparent"}),fvMvp=()=>new Float32Array(16);',
    'const fvSurfaceDepthWritable=alpha=>Number(alpha)>=.99;',
    'const fvClamp=(v,l,h)=>Math.max(l,Math.min(h,Number(v)));',
    'const document={getElementById:id=>id==="fvSurface"?{checked:true}:id==="fvCanvas"?{}:null};',
    'const fvState={camera:{target:[0,0,0],distance:10,pitch:0,yaw:0},fieldStorage:"volume"};',
    'const pos=z=>new Float32Array([0,0,z,1,0,z,0,1,z]);',
    'const col=c=>new Float32Array([c,0,0,c,0,0,c,0,0]);',
    'const renderer={gl,program:original,mvp:{},surfaceCount:3,',
    'transparentCpu:{surfacePos:pos(2),surfaceColor:col(.2)}};',
    'const mold={gl,surfaceCount:3,surfaceCpuPos:pos(-2),surfaceCpuColor:col(.9),faceFieldCount:0};',
    'const fvRegionScene={layers:new Map([["mold",mold]]),choices:new Map([["mold",{visible:true,opacity:.45}]])};'
  ].join('\n');
  const exercise=[
    'const worked=fvDrawGlobalTransparentTriangles(renderer,{',
    'primaryVisible:true,showSurface:true,showSlice:false,showIso:false,',
    'opacity:.7,interiorActive:false});',
    'return {worked,events,batch:renderer.transparentBatch,buffers:buffers.length}'
  ].join('\n');
  const result=new Function(setup+kernel+exercise)();
  assert.equal(result.worked,true);
  assert.deepStrictEqual(result.events.filter(x=>x[0]==='draw'),[['draw',6]]);
  assert.equal(result.buffers,3);
  assert.equal(result.batch.lastTriangles,2);
  assert.deepStrictEqual(result.events.filter(x=>x[0]==='upload').map(x=>x[1]),[72,72,24]);
  assert.equal(result.events[result.events.length-1][1],'primary');
  assert(result.events.some(x=>x[0]==='depth'&&x[1]===false));
  assert(result.events.some(x=>x[0]==='depth'&&x[1]===true));
  for(const x of [0,1,2])assert(result.events.some(e=>e[0]==='disable'&&e[1]===x));
  assert(source.includes('skipTransparentTriangles:triangleSorted'),
    'Successful triangle batching must not double-blend old region-center draws');
});

test('unchanged physical alpha frame reuses sorted GPU upload; camera, alpha and data changes invalidate',()=>{
  const begin=source.indexOf('const FV_TRANSPARENT_TRIANGLE_LIMIT=');
  const end=source.indexOf('function fvRegionWithOpaqueTieOffset(',begin);
  const program=source.slice(begin,end);
  assert(begin>0&&end>begin);
  const harness=[
    'const events=[];',
    'const gl={ARRAY_BUFFER:34962,DYNAMIC_DRAW:35048,TRIANGLES:4,FLOAT:5126,',
    'createShader(){return {}},createBuffer(){return {}},',
    'getAttribLocation(p,k){return {aPos:0,aColor:1,aAlpha:2}[k]},',
    'getUniformLocation(){return {}},useProgram(){},uniformMatrix4fv(){},depthMask(){},',
    'bindBuffer(){},bufferData(t,a){events.push(["upload",a.byteLength])},',
    'enableVertexAttribArray(){},disableVertexAttribArray(){},vertexAttribPointer(){},',
    'drawArrays(m,s,count){events.push(["draw",count])}};',
    'const fvProgram=()=>({}),fvMvp=()=>new Float32Array(16);',
    'const fvSurfaceDepthWritable=alpha=>Number(alpha)>=.99;',
    'const fvClamp=(v,a,b)=>Math.max(a,Math.min(b,Number(v)));',
    'const document={getElementById:id=>id==="fvSurface"?{checked:true}:id==="fvCanvas"?{}:null};',
    'const fvState={fieldStorage:"volume",camera:{target:[0,0,0],distance:10,yaw:0,pitch:0}};',
    'const pos=new Float32Array([0,0,-1,1,0,-1,0,1,-1]);',
    'let colors=new Float32Array([.5,0,0,.5,0,0,.5,0,0]);',
    'const renderer={gl,program:{},mvp:{},surfaceCount:3,transparentCpu:{surfacePos:pos,surfaceColor:colors}};',
    'const layer={gl,surfaceCount:3,surfaceCpuPos:new Float32Array([0,0,1,1,0,1,0,1,1]),',
    'surfaceCpuColor:new Float32Array([.3,0,0,.3,0,0,.3,0,0]),faceFieldCount:0};',
    'const fvRegionScene={layers:new Map([["solid",layer]]),',
    'choices:new Map([["solid",{visible:true,opacity:.5}]])};',
    program,
    'const options={primaryVisible:true,showSurface:true,showSlice:false,showIso:false,',
    'opacity:.6,interiorActive:false};',
    'const draw=()=>fvDrawGlobalTransparentTriangles(renderer,options);',
    'const count=k=>events.filter(e=>e[0]===k).length;',
    'if(!draw())throw Error("first draw");const first={upload:count("upload"),draw:count("draw")};',
    'if(!draw())throw Error("unchanged draw");const stable={upload:count("upload"),draw:count("draw")};',
    'fvState.camera.yaw=.5;if(!draw())throw Error("rotated draw");const rotate=count("upload");',
    'fvRegionScene.choices.get("solid").opacity=.4;if(!draw())throw Error("opacity draw");',
    'const opacity=count("upload");',
    'renderer.transparentCpu.surfaceColor=new Float32Array(colors);',
    'if(!draw())throw Error("recolored draw");const recolor=count("upload");',
    'return{first,stable,rotate,opacity,recolor,draws:count("draw"),',
    'cacheOnlySignature:!Object.hasOwn(renderer.transparentSortCache,"positions"),',
    'lastBytes:renderer.transparentBatch.lastPayloadBytes};'
  ].join('\n');
  const result=new Function(harness)();
  assert.deepStrictEqual(result.first,{upload:3,draw:1});
  assert.deepStrictEqual(result.stable,{upload:3,draw:2},
    'A static scientific Field scene must draw again without sorting/reuploading');
  assert.equal(result.rotate,6,'Camera change must invalidate GPU order');
  assert.equal(result.opacity,9,'Region opacity must invalidate GPU alpha');
  assert.equal(result.recolor,12,'A replacement measured color buffer must invalidate GPU upload');
  assert.equal(result.draws,5);
  assert.equal(result.cacheOnlySignature,true,'Cache must not retain a second full triangle payload');
  assert.equal(result.lastBytes,2*(72+72+24)/2,'Upload budget must match measured 2-triangle geometry');
});

test('QuickCup-scale 23112-triangle alpha draws cache uploads with bounded measured host payload',()=>{
  const begin=source.indexOf('const FV_TRANSPARENT_TRIANGLE_LIMIT=');
  const end=source.indexOf('function fvRegionWithOpaqueTieOffset(',begin);
  assert(begin>=0&&end>begin);
  const input=[
    'const uploads=[],draws=[];',
    'const gl={ARRAY_BUFFER:34962,DYNAMIC_DRAW:35048,TRIANGLES:4,FLOAT:5126,',
    'createShader(){return {}},createBuffer(){return {}},getAttribLocation(p,n){return {aPos:0,aColor:1,aAlpha:2}[n]},',
    'getUniformLocation(){return {}},useProgram(){},uniformMatrix4fv(){},depthMask(){},',
    'bindBuffer(){},bufferData(t,a){uploads.push(a.byteLength)},',
    'enableVertexAttribArray(){},disableVertexAttribArray(){},vertexAttribPointer(){},',
    'drawArrays(mode,start,count){draws.push(count)}};',
    'const fvProgram=()=>({}),fvMvp=()=>new Float32Array(16);',
    'const fvSurfaceDepthWritable=alpha=>Number(alpha)>=.99;',
    'const fvClamp=(v,a,b)=>Math.max(a,Math.min(b,Number(v)));',
    'const document={getElementById:id=>id==="fvSurface"?{checked:true}:id==="fvCanvas"?{}:null};',
    'const fvState={fieldStorage:"volume",camera:{target:[0,0,0],distance:10,yaw:0,pitch:0}};',
    'const triangles=23111,positions=new Float32Array(triangles*9),colors=new Float32Array(triangles*9);',
    'for(let i=0;i<triangles;i++){const base=i*9;for(let j=0;j<3;j++){',
    'positions[base+j*3]=j===1?1:0;positions[base+j*3+1]=j===2?1:0;',
    'positions[base+j*3+2]=i/triangles;colors[base+j*3]=.45}}',
    'const renderer={gl,program:{},mvp:{},surfaceCount:triangles*3,',
    'transparentCpu:{surfacePos:positions,surfaceColor:colors}};',
    'const layer={gl,surfaceCount:3,surfaceCpuPos:new Float32Array([0,0,-1,1,0,-1,0,1,-1]),',
    'surfaceCpuColor:new Float32Array([.7,0,0,.7,0,0,.7,0,0]),faceFieldCount:0};',
    'const fvRegionScene={layers:new Map([["mold",layer]]),',
    'choices:new Map([["mold",{visible:true,opacity:.4}]])};',
    source.slice(begin,end),
    'const opts={primaryVisible:true,showSurface:true,showSlice:false,showIso:false,',
    'opacity:.6,interiorActive:false};',
    'const firstStart=Date.now();if(!fvDrawGlobalTransparentTriangles(renderer,opts))throw Error("first draw");',
    'const coldMs=Date.now()-firstStart,bytes=uploads.reduce((a,b)=>a+b,0);',
    'const warmStart=Date.now();',
    'for(let i=0;i<4;i++)if(!fvDrawGlobalTransparentTriangles(renderer,opts))throw Error("warm draw");',
    'const warmMs=Date.now()-warmStart;',
    'return{triangles:renderer.transparentBatch.lastTriangles,uploads:uploads.length,',
    'bufferBytes:bytes,draws:draws.length,coldMs,warmMs,',
    'signatureOnly:!Object.hasOwn(renderer.transparentSortCache,"positions")};'
  ].join('\n');
  const result=new Function(input)();
  assert.equal(result.triangles,23112);
  assert.equal(result.uploads,3,'Four repeated frames must not re-upload unchanged scientific triangles');
  assert.equal(result.draws,5);
  assert.equal(result.bufferBytes,23112*84,
    'Actual CPU→GPU upload bytes must be bounded by 2 float3 vectors plus alpha per vertex');
  assert.equal(result.signatureOnly,true);
  console.log('Field QuickCup-scale alpha benchmark: '+JSON.stringify({
    source:'generated geometry, not actual OpenFOAM GPU/VRAM',triangles:result.triangles,
    firstDrawMs:result.coldMs,fourCachedDrawsMs:result.warmMs,
    uploadBytes:result.bufferBytes,cachedUploads:0,hostRssBytes:process.memoryUsage().rss
  }));
});

test('WebGL2 weighted per-fragment transparency is capability-gated, bounded and restores rendering state',()=>{
  const begin=source.indexOf('function fvWeightedOitSources(');
  const end=source.indexOf('function fvDrawGlobalTransparentTriangles(',begin);
  assert(begin>0&&end>begin,'Weighted OIT production helper must exist');
  const kernel=source.slice(begin,end);
  const setup=[
    'const calls=[],events=[],attrs=new Set();let throwInDraw=false;',
    'const gl={ARRAY_BUFFER:1,STATIC_DRAW:2,TRIANGLES:4,FLOAT:8,FRAMEBUFFER:9,FRAMEBUFFER_COMPLETE:10,',
    'COLOR_ATTACHMENT0:11,TEXTURE_2D:12,RGBA16F:13,HALF_FLOAT:14,R8:15,UNSIGNED_BYTE:16,RED:17,RGBA:18,',
    'TEXTURE_MIN_FILTER:19,TEXTURE_MAG_FILTER:20,NEAREST:21,TEXTURE_WRAP_S:22,TEXTURE_WRAP_T:23,CLAMP_TO_EDGE:24,',
    'COLOR_BUFFER_BIT:25,BLEND:26,DEPTH_TEST:27,ONE:28,ZERO:29,ONE_MINUS_SRC_ALPHA:30,',
    'SRC_ALPHA:31,TEXTURE0:32,TEXTURE1:33,NO_ERROR:0,',
    'texStorage2D(){},getExtension(k){return k==="EXT_color_buffer_float"||k==="EXT_float_blend"?{}:null},',
    'createTexture(){return {}},createFramebuffer(){return {}},bindTexture(){},texParameteri(){},',
    'texImage2D(){},bindFramebuffer(){},framebufferTexture2D(){},checkFramebufferStatus(){return 10},',
    'createBuffer(){return {}},bindBuffer(){},bufferData(){},',
    'deleteFramebuffer(){events.push(["deleteFramebuffer"])},deleteTexture(){events.push(["deleteTexture"])},deleteProgram(){},deleteBuffer(){},',
    'viewport(){},clearColor(){},clear(){},useProgram(){},blendFunc(a,b){events.push(["blend",a,b])},',
    'depthMask(v){events.push(["depthMask",v])},disable(){},enable(){},',
    'getAttribLocation(p,n){return n==="aPos"?0:n==="aColor"?1:-1},',
    'getUniformLocation(){return {}},uniformMatrix4fv(){},uniform1f(){},uniform1i(){},',
    'enableVertexAttribArray(i){attrs.add(i)},disableVertexAttribArray(i){attrs.delete(i)},vertexAttribPointer(){},',
    'drawArrays(mode,off,count){if(throwInDraw)throw Error("simulated GPU draw failure");calls.push(count)},getError(){return 0},activeTexture(){}};',
    'const r={gl,program:{},mvp:{},surfacePos:{},surfaceColor:{},surfaceCount:3};',
    'const fvState={fieldStorage:"volume",camera:{target:[0,0,0],yaw:0,pitch:0,distance:10}};',
    'const fvRegionScene={layers:new Map([["mold",{gl,surfacePos:{},surfaceColor:{},surfaceCount:3,faceFieldCount:0}]]),',
    'choices:new Map([["mold",{visible:true,opacity:.5}]])};',
    'let width=32,height=32;',
    'const document={getElementById(id){if(id==="fvCanvas")return {width,height};',
    'if(id==="fvSurface")return {checked:true};return null}};',
    'const fvSurfaceDepthWritable=alpha=>Number(alpha)>=.99;',
    'const fvClamp=(v,a,b)=>Math.max(a,Math.min(b,Number(v)));',
    'const fvProgram=()=>({}),fvMvp=()=>new Float32Array(16);'
  ].join('\n');
  const exercise=[
    'const opts={primaryVisible:true,showSurface:true,showSlice:false,showIso:false,',
    'opacity:.7,interiorActive:false};',
    'const worked=fvDrawWeightedOit(r,opts),draws=calls.slice();',
    'const memory=r.weightedOit?.scratchBytes,mode=r.weightedOit?.mode;',
    'throwInDraw=true;const failed=fvDrawWeightedOit(r,opts);',
    'const failedAttrs=attrs.size,failedReleased=r.weightedOit===null;',
    'const failedReason=String(r.weightedOitDisabled||"");',
    'throwInDraw=false;r.weightedOitDisabled=null;',
    'const retried=fvDrawWeightedOit(r,opts);',
    'const opaque=fvDrawWeightedOit(r,{...opts,opacity:1});',
    'const opaqueReleased=r.weightedOit===null;',
    'const disabledGl={...gl,texStorage2D:undefined},saved=r.gl;r.gl=disabledGl;',
    'const noWebgl2=fvDrawWeightedOit(r,opts);r.gl=saved;',
    'width=3000;height=2000;const tooLarge=fvDrawWeightedOit(r,opts);',
    'return{worked,draws,memory,mode,failed,failedAttrs,failedReleased,failedReason,retried,opaque,opaqueReleased,noWebgl2,tooLarge,',
    'deallocatedTextures:events.filter(x=>x[0]==="deleteTexture").length,',
    'additiveBlend:events.some(x=>x[0]==="blend"&&x[1]===gl.ONE&&x[2]===gl.ONE),',
    'revealBlend:events.some(x=>x[0]==="blend"&&x[1]===gl.ZERO&&x[2]===gl.ONE_MINUS_SRC_ALPHA),',
    'depthRestored:events.some(x=>x[0]==="depthMask"&&x[1]===true)};'
  ].join('\n');
  const result=new Function(setup+kernel+exercise)();
  assert.equal(result.worked,true,'Two independent physical translucent sources must use WebGL2 weighted path');
  assert.deepStrictEqual(result.draws,[3,3,3,3,3],
    'Two surface draws in each accumulation/reveal pass plus one fullscreen composite');
  assert.equal(result.memory,32*32*9,'RGBA16F and R8 targets must have a declared bounded footprint');
  assert.equal(result.mode,'weighted-blended-approximate','Never claim weighted OIT as exact sorting');
  assert.equal(result.failed,false,'A failed GPU draw must use the safe fallback');
  assert.equal(result.failedAttrs,0,'Failed OIT draw may not leave enabled attributes on the fallback');
  assert.equal(result.failedReleased,true,'GPU draw failures must free OIT scratch render targets');
  assert(result.failedReason.includes('simulated GPU draw failure'),'OIT error must report why fallback activated');
  assert.equal(result.retried,true,'A new valid draw may re-create scratch targets after renderer recovery');
  assert.equal(result.opaque,false,'An opaque depth-writing surface must use existing safe fallback');
  assert.equal(result.opaqueReleased,true,'Opaque physical frames must release unused floating-point targets');
  assert(result.deallocatedTextures>=4,'Failure and opacity switch must each release both temporary GPU textures');
  assert.equal(result.noWebgl2,false,'WebGL1 devices must retain the existing renderer');
  assert.equal(result.tooLarge,false,'Large screenshots must not allocate unbounded float render targets');
  assert(result.additiveBlend&&result.revealBlend&&result.depthRestored,
    'OIT must use commutative alpha accumulation/revealage and restore GL depth state');
  assert(source.includes('const triangleSorted=weightedOit||fvDrawGlobalTransparentTriangles'),
    'OIT must leave previous sorted/fallback methods in place');
  // Constant-color crossed fragments must produce the same weighted result
  // irrespective of input order. This is mathematical, NOT native pixel proof.
  const composite=layers=>{
    const accum=layers.reduce((s,x)=>({r:s.r+x.r*x.alpha*x.weight,
      b:s.b+x.b*x.alpha*x.weight,a:s.a+x.alpha*x.weight}),{r:0,b:0,a:0});
    const cover=1-layers.reduce((p,x)=>p*(1-x.alpha),1);
    return{r:accum.r/accum.a*cover,b:accum.b/accum.a*cover,coverage:cover}
  };
  const crossing=[{r:1,b:0,alpha:.5,weight:2},{r:0,b:1,alpha:.5,weight:3}];
  assert.deepStrictEqual(composite(crossing),composite([...crossing].reverse()),
    'Accumulation and revealage must not depend on global triangle order');
});

test('OIT and transparent-sort provenance flags refer to the current physical render, not stale frames',()=>{
  const render=source.slice(source.indexOf('function fvRender(exportSize=null){'),source.indexOf('function fvUpdateMeshBuffers(',source.indexOf('function fvRender(exportSize=null){')));
  const reset=render.indexOf('r.transparentBatchLastActive=false;');
  const tryOit=render.indexOf('const weightedOit=fvDrawWeightedOit(r,transparentOptions);');
  const trySorted=render.indexOf('const triangleSorted=weightedOit||fvDrawGlobalTransparentTriangles');
  assert(reset>=0&&reset<tryOit&&tryOit<trySorted,
    'A successful weighted render must clear prior-frame sorted-GPU telemetry even when fallback is short-circuited');
});

test('packaged real OpenFOAM smoke verifies crossed-triangle weighted WebGL2 pixels independently of source order',()=>{
  assert(source.includes('function fvDrawWeightedOit(r,options,canvasOverride=null)'),
    'Production OIT must support a separate regression canvas without replacing owner viewport');
  assert(program.includes('physicalScene.weightedCrossedPixelProof=weightedCrossedPixelProof'),
    'Native evidence must record tested output rather than only shader capability');
  assert(program.includes('physicalScene.weightedOit.active&&!weightedCrossedPixelProof.supported'),
    'Real hardware OIT activation must never silently skip crossed-pixel acceptance');
  assert(program.includes('physicalScene.weightedOit.active&&physicalScene.transparentBatch.active'),
    'Packaged real-region smoke must reject stale simultaneous OIT and sorted-triangle diagnostics');
  assert(program.includes('fvDrawWeightedOit(testRenderer,opts,off)'),
    'Native pixel regression must execute the actual production OIT renderer');
  assert(program.includes('const first=draw(true),reversed=draw(false)'),
    'The crossed physical surfaces must render in opposite source orders');
  assert(program.includes('Math.abs(v-reversed[i][j])'),
    'Native pixel colors must be compared in both source orders');
  assert(program.includes('maxDiff<=8&&nonBlank&&error===0'),
    'Pixel evidence must fail for unstable color, blank framebuffer or GL errors');
  assert(program.includes('fvState.camera=savedCamera;fvState.fieldStorage=savedStorage;'),
    'Native synthetic fixture must restore the real measured camera and field association');
  assert(program.includes('fvRegionScene.layers=savedLayers;fvRegionScene.choices=savedChoices;'),
    'Actual measured OpenFOAM region selections must be preserved after the fixture');
  assert(program.includes('scope:\'real WebGL2 offscreen raster of crossed synthetic surfaces'),
    'Synthetic GPU geometry may never be mislabeled as measured OpenFOAM data');
});

test('one-million-triangle GPU scene stays out of bounded transparency sort and records actual Node resident memory',()=>{
  const begin=source.indexOf('const FV_TRANSPARENT_TRIANGLE_LIMIT=');
  const end=source.indexOf('function fvRegionWithOpaqueTieOffset(',begin);
  const sort=new Function(source.slice(begin,end)+';return fvTransparentTriangleSort')();
  const count=1000000,before=process.memoryUsage().rss;
  const positions=new Float32Array(count*9),colors=new Float32Array(count*9);
  // Touch each OS page to make RSS observation meaningful; these are controlled
  // geometry buffers, not invented measurements from OpenFOAM.
  for(let i=0;i<positions.length;i+=1024){positions[i]=1;colors[i]=.5}
  const allocatedRss=process.memoryUsage().rss;
  const result=sort([{key:'million-triangle-synthetic-load',
    positions,colors,count:count*3,alpha:.5}],{
    target:[0,0,0],distance:10,yaw:0,pitch:0
  });
  assert.equal(result,null,'A 1M triangle synthetic load may not create an unbounded global GPU sort');
  assert.equal(positions.byteLength+colors.byteLength,72000000);
  assert(allocatedRss>0&&before>0);
  console.log('  measured Node RSS bytes before=' + before +
    ' after allocation=' + allocatedRss +
    ' (host JS process only; synthetic geometry; not VRAM and not real OpenFOAM RAM)');
});

test('installed WebView2 uses actual GPU pixel readback and logs scoped process memory',()=>{
  for(const phrase of [
    "const ordered=fvTransparentTriangleSort([",
    "offscreen.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true})",
    'ctx.readPixels(16,16,1,1,ctx.RGBA,ctx.UNSIGNED_BYTE,pixel)',
    'Math.abs(pixel[0]-128)<=12',
    'Math.abs(pixel[2]-64)<=12',
    'physicalScene.transparentPixelProof=transparentPixelProof',
    'physicalScene.transparentBatch={active:',
    'glError:error',
    'scope:'
  ])assert(program.includes(phrase),'Missing native true WebGL pixel verification: '+phrase);
  assert(program.includes('pixelProof.TryGetProperty("ok"'),
    'Native host must reject an incorrect GPU overlap pixel result');
  for(const phrase of [
    'smokeHostWorkingSetBefore',
    'host.WorkingSet64',
    'host.PeakWorkingSet64',
    'host.PrivateMemorySize64',
    'SampleWebView2Resident()',
    '_web.CoreWebView2.Environment.GetProcessInfos()',
    'if (!seen.Add(info.ProcessId)) continue',
    'privateBytes = checked(privateBytes + process.PrivateMemorySize64)',
    'smokeWebViewBefore = SampleWebView2Resident()',
    'afterWeb = SampleWebView2Resident()',
    'residentWorkingSetBeforeBytes = totalBefore',
    'residentWorkingSetAfterBytes = totalAfter',
    'webView2ProcessesBefore = smokeWebViewBefore.Observed',
    'webView2ProcessesAfter = afterWeb.Observed',
    'webView2UnreadableBefore = smokeWebViewBefore.Unreadable',
    'webView2UnreadableAfter = afterWeb.Unreadable',
    'includesGpuDriverVram = false',
    'crashpad and GPU driver VRAM excluded'
  ])assert(program.includes(phrase),'Resident-process memory evidence scope missing: '+phrase);
  assert(source.includes('batch.lastPayloadBytes=ordered.positions.byteLength+'),
    'GPU scratch upload accounting must be explicit and must not claim driver VRAM');
});

test('primary GPU failed replacement preserves previous measured buffer and matching CPU colors',()=>{
  const begin=source.indexOf('function fvUploadBuffer(r,key,data,usage){');
  const end=source.indexOf('function fvBuildSurfaceBuffers(',begin);
  assert(begin>0&&end>begin,'Real primary buffer upload code must be extractable');
  const code=source.slice(begin,end);
  const result=new Function([
    'const FV_TRANSPARENT_TRIANGLE_LIMIT=65536;',
    'const old={id:"old"},fresh={id:"new"},removed=[];let fail=true;',
    'const gl={ARRAY_BUFFER:34962,STATIC_DRAW:35044,',
    'createBuffer(){return fresh},bindBuffer(){},',
    'bufferData(){if(fail)throw Error("simulated GPU memory failure")},',
    'deleteBuffer(b){removed.push(b.id)}};',
    'const measured=new Float32Array([.1,.2,.3]),next=new Float32Array([.9,.8,.7]);',
    'const r={gl,surfaceColor:old,transparentCpu:{surfaceColor:measured}};',
    code,
    'let error="";try{fvUploadBuffer(r,"surfaceColor",next)}catch(e){error=e.message}',
    'const failed={error,keptGPU:r.surfaceColor===old,keptCPU:r.transparentCpu.surfaceColor===measured,',
    'removed:removed.slice()};',
    'fail=false;fvUploadBuffer(r,"surfaceColor",next);',
    'return{failed,recoveredGPU:r.surfaceColor===fresh,recoveredCPU:r.transparentCpu.surfaceColor===next,removed}'
  ].join('\n'))();
  assert.deepStrictEqual(result.failed,{
    error:'simulated GPU memory failure',keptGPU:true,keptCPU:true,removed:['new']});
  assert.equal(result.recoveredGPU,true);
  assert.equal(result.recoveredCPU,true);
  assert.deepStrictEqual(result.removed,['new','old'],
    'Original valid buffer must only be released once after successful replacement');
});

test('transparent primary and secondary regions share a non-occluding depth policy',()=>{
  const writable=regionApi.fvSurfaceDepthWritable;
  assert.equal(writable(1),true,'Opaque exterior surfaces should write depth');
  assert.equal(writable(.92),false,'A translucent primary shell must not hide underlying physical regions');
  assert.equal(writable(.8,{faceField:false}),false,'Translucent secondary regions must not occlude neighboring regions');
  assert.equal(writable(1,{faceField:true}),false,'Neutral shell surrounding real internal faces must not hide the face field');
  assert.equal(writable(1,{interior:true}),false,'Interior slice/iso views must not be masked by the outer shell');
  assert(source.includes('const shellAlpha=faceAssoc?Math.min(opacity,.16):(interiorActive?Math.min(opacity,.28):opacity)'));
  assert(regionCode.includes('gl.depthMask(fvSurfaceDepthWritable(shellAlpha))'));
});

test('real physical region renderer never lets translucent faces or wireframes write depth',()=>{
  const first=regionCode.indexOf('function fvSurfaceDepthWritable(');
  const last=regionCode.indexOf('function fvRegionFitCamera()',first);
  assert(first>=0&&last>first,'Actual region render/depth implementation must be extractable');
  const implementation=regionCode.slice(first,last);
  const simulate=(alpha,hasFaces)=>new Function('alpha','hasFaces',[
    'const draws=[];let depth=true;',
    'const gl={TRIANGLES:4,LINES:1,LEQUAL:515,depthMask(value){depth=!!value},depthFunc(){}};',
    'const fvState={renderer:{gl},camera:{}};',
    'const layer={gl,mesh:{boundsMin:[0,0,0],boundsMax:[1,1,1]},surfacePos:"shell",surfaceColor:"shell-col",surfaceCount:3,',
    'faceFieldPos:"measured-face",faceFieldColor:"face-col",faceFieldCount:hasFaces?3:0,edgePos:"wire",edgeColor:"wire-col",edgeCount:2};',
    'const fvRegionScene={layers:new Map([["mold",layer]]),choices:new Map([["mold",{visible:true,opacity:alpha}]])};',
    'const fvClamp=(value,lo,hi)=>Math.max(lo,Math.min(hi,Number(value)));',
    'const document={getElementById:id=>id==="fvSurface"||id==="fvEdges"?{checked:true}:null};',
    'const fvBindDraw=(renderer,pos,col,count,mode,opacity)=>draws.push({pos,mode,opacity,depth});',
    implementation,
    'fvRegionRenderLayers();return {draws,depth};'
  ].join('\n'))(alpha,hasFaces);
  const translucent=simulate(.48,true);
  assert.deepStrictEqual(translucent.draws.map(d=>d.pos),['shell','measured-face','wire']);
  assert.deepStrictEqual(translucent.draws.map(d=>d.depth),[false,false,false],
    'Translucent measured internal faces and their wireframe must not occlude other regions');
  assert.equal(translucent.depth,true,'Restore depth writes after each region pass');
  const opaqueFace=simulate(1,true);
  assert.deepStrictEqual(opaqueFace.draws.map(d=>d.depth),[false,true,false],
    'A real opaque internal face may occlude; its unknown boundary shell and wireframe must not');
  const opaqueVolume=simulate(1,false);
  assert.deepStrictEqual(opaqueVolume.draws.map(d=>d.depth),[true,false],
    'Opaque measured volume shells may write depth, but wireframe must remain an annotation');
});

test('real primary Field renderer does not let transparent slice, iso or line annotations mask neighboring regions',()=>{
  const begin=source.indexOf('function fvRender(exportSize=null){');
  const end=source.indexOf('function fvUpdateMeshBuffers(',begin);
  assert(begin>=0&&end>begin,'Actual Field render function must be extractable');
  const implementation=source.slice(begin,end);
  const observed=new Function([
    'let depth=true;const draws=[];',
    'const gl={TRIANGLES:4,LINES:1,LEQUAL:515,COLOR_BUFFER_BIT:16384,DEPTH_BUFFER_BIT:256,DEPTH_TEST:2929,BLEND:3042,',
    'SRC_ALPHA:770,ONE_MINUS_SRC_ALPHA:771,viewport(){},clearColor(){},clear(){},enable(){},blendFunc(){},',
    'useProgram(){},uniformMatrix4fv(){},depthFunc(){},depthMask(value){depth=!!value}};',
    'const r={gl,program:1,mvp:2,probeCount:1};',
    'for(const key of ["surface","slice","iso","edge","vector","line","probe"]){r[key+"Pos"]=key;r[key+"Color"]=key+"-color";r[key+"Count"]=3}',
    'const fvState={renderer:r,fieldStorage:"volume",mesh:{cellCount:1},fieldValues:[273]};',
    'const canvas={width:0,height:0,getBoundingClientRect(){return {width:750,height:450}}};',
    'const checked=new Set(["fvSurface","fvEdges","fvSlice","fvIso","fvVectors","fvStreamlines"]);',
    'const values={fvOpacity:".65",fvSliceOpacity:".55",fvIsoOpacity:".45"};',
    'const document={getElementById:id=>id==="fvCanvas"?canvas:(checked.has(id)?{checked:true}:({value:values[id]||"1"}))};',
    'const window={devicePixelRatio:1};',
    'const fvClamp=(value,lo,hi)=>Math.max(lo,Math.min(hi,Number(value)));',
    'const fvSurfaceDepthWritable=(opacity,opts={})=>Number.isFinite(Number(opacity))&&Number(opacity)>=.99&&!opts.interior&&!opts.faceField;',
    'const fvRegionPrimaryVisible=()=>true;const fvMvp=()=>new Float32Array(16);',
    'const fvDrawWeightedOit=()=>false;const fvDrawGlobalTransparentTriangles=()=>false;',
    'const fvRegionRenderLayers=(pass,drawPrimary)=>{draws.push({pos:"region-pass-"+pass,depth});if(drawPrimary)drawPrimary()};const fvUpdateAxisGizmo=()=>{};const fvPhysicalOverlayRender=()=>{};',
    'const fvBindDraw=(renderer,pos,col,count,mode,opacity)=>draws.push({pos,depth,opacity});',
    implementation,
    'fvRender();return {draws,depth};'
  ].join('\n'))();
  for(const label of ['surface','slice','iso','edge','vector','line','probe']){
    const item=observed.draws.find(d=>d.pos===label);
    assert(item,'Expected physical renderer to draw '+label);
    assert.equal(item.depth,false,label+' must not write invisible depth ahead of other regions');
  }
  assert.equal(observed.depth,true,'Final WebGL depth state must be restored');
});

test('physical regions allocate and draw distinct meshes in one shared WebGL depth context',()=>{
  const setup=[
    'const calls=[];',
    'const gl={ARRAY_BUFFER:34962,STATIC_DRAW:35044,TRIANGLES:4,LINES:1,LEQUAL:515,',
    'createBuffer(){const b={id:calls.filter(x=>x[0]==="make").length+1};calls.push(["make",b.id]);return b},',
    'bindBuffer(){},bufferData(){},deleteBuffer(b){calls.push(["delete",b.id])},depthFunc(){},depthMask(){}};',
    'const fvState={renderer:{gl},mesh:null,camera:{}};const window={};',
    'const document={getElementById(id){if(id==="fvSurface"||id==="fvEdges")return {checked:true};if(id==="fvPalette")return {value:"viridis"};return null}};',
    'const fvTimeEqual=(a,b)=>Math.abs(Number(a)-Number(b))<1e-8;',
    'const fvClamp=(v,a,b)=>Math.max(a,Math.min(b,Number(v)));',
    'const fvBuildSurfaceBuffers=()=>({surfacePositions:new Float32Array(9),edgePositions:new Float32Array(6)});',
    'const fvConstantColors=n=>new Float32Array(n*3);',
    'const fvSurfaceColors=()=>new Float32Array(9);const fvPointSurfaceColors=()=>new Float32Array(9);',
    'const fvBindDraw=(r,p,col,count,mode,opacity)=>calls.push(["draw",count,mode,opacity,r.gl===gl]);'
  ].join('\n');
  const exercise=[
    'fvRegionScene.choices.set("solid",{visible:true,opacity:1});',
    'fvRegionScene.choices.set("fluid",{visible:true,opacity:.8});',
    'const mesh={cellCount:1,pointCount:3};',
    'const solid=fvRegionBuildLayer("solid",mesh,{storage:"volume",fieldValues:[2],range:{valid:true,min:0,max:3},group:{name:"T"}},{visible:true,opacity:1},1);',
    'const fluid=fvRegionBuildLayer("fluid",mesh,{storage:"point",fieldValues:[1,2,3],range:{valid:true,min:1,max:3},group:{name:"U"}},{visible:true,opacity:.8},1);',
    'fvRegionScene.layers.set("solid",solid);fvRegionScene.layers.set("fluid",fluid);fvRegionRenderLayers();',
    'fvRegionReleaseLayer(solid);fvRegionReleaseLayer(fluid);',
    'return calls;'
  ].join('\n');
  const calls=new Function(setup+regionCode+exercise)();
  const draws=calls.filter(x=>x[0]==='draw');
  assert.equal(draws.length,4);
  assert(draws.every(x=>x[4]),'Physical layers must use the same GL context');
  assert.equal(calls.filter(x=>x[0]==='make').length,8);
  assert.equal(calls.filter(x=>x[0]==='delete').length,8,'Every GPU buffer must be released');
});


test('hidden physical regions release GPU layers and are never eagerly loaded',()=>{
  assert(regionCode.includes('function fvRegionApplyVisibility(c)'),'Visibility must be owned by one region manager');
  assert(regionCode.includes('++fvRegionScene.sequence;'),'Visibility changes must invalidate stale field reads');
  assert(regionCode.includes('fvRegionReleaseLayer(layer);'),'Invisible region buffers must be freed');
  assert(regionCode.includes('region!==primary&&fvRegionChoice(c,region).visible'),'Never parse fields for hidden secondary regions');
  assert(regionCode.includes('!fvRegionScene.layers.has(region)'),'Re-enabling a hidden region must request its missing layer');
  assert(!source.includes('fvRegionClearLayers();fvSetStatus(')&&
    source.includes('fvState._fvFrameHold=seq;')&&source.includes('await fvRegionLoadFrame(c,time)')&&
    source.includes('fvRegionScene.layers=nextLayers;'),
    'Changing time must stage original measured regions and commit A once, not erase its existing GPU scene before source I/O');
  const setup=[
    'const window={};',
    'const calls=[];const gl={deleteBuffer:b=>calls.push(b)};',
    'const document={getElementById:id=>id==="fvRegion"?{value:"solid"}:null};',
    'const c={id:1,meshInventory:[{region:"solid",complete:true},{region:"fluid",complete:true}]};',
    'const fvCase=()=>c;const fvTimeEqual=(a,b)=>a===b;',
    'const fvState={mesh:{boundsMin:[0,0,0],boundsMax:[1,1,1]},renderer:{gl},time:0,camera:{target:[],distance:1}};',
    'const fvRender=()=>{};'
  ].join('\n');
  const exercise=[
    'fvRegionScene.caseId="1";',
    'fvRegionScene.choices.set("solid",{visible:true});',
    'fvRegionScene.choices.set("fluid",{visible:false,visibilityExplicit:true});',
    'fvRegionScene.layers.set("fluid",{gl,surfacePos:1,surfaceColor:2,edgePos:3,edgeColor:4,mesh:{boundsMin:[-9,0,0],boundsMax:[-8,1,1]}});',
    'fvRegionApplyVisibility(c);',
    'return {remaining:fvRegionScene.layers.size,deletions:calls.slice(),camera:fvState.camera.target};'
  ].join('\n');
  const observed=new Function(setup+cameraFitStub+regionCode+exercise)();
  assert.equal(observed.remaining,0,'Hidden secondary geometry must not remain in memory');
  assert.deepStrictEqual(observed.deletions,[1,2,3,4],'Every hidden layer GL buffer must be released');
  assert.deepStrictEqual(observed.camera,[.5,.5,.5],'Hidden physical geometry must not affect camera fitting');
});


test('visible same-time physical layers survive independent region activation without reload or GPU destruction',()=>{
  const begin=source.indexOf('async function fvRegionLoadFrame(c,time,');
  const end=source.indexOf('window.FoamLensRegionScene=',begin);
  const parseStart=source.indexOf('function fvRegionPhysicalTime(raw){');
  const parseEnd=source.indexOf('function fvRegionUnionBounds(',parseStart);
  assert(begin>0&&end>begin&&parseStart>0&&parseEnd>parseStart);
  const asyncScript=[
    'const assert=require("node:assert/strict");',
    'const events=[],gl={},c={id:1};',
    'const fvState={renderer:{gl},time:9.8};',
    'const fvRegionScene={caseId:"1",sequence:0,choices:new Map(),layers:new Map(),fitPending:false};',
    'const choices=new Map([["metal",{visible:true,field:"T"}],["mold",{visible:true,field:"T"}],["fluid",{visible:false,field:"T"}]]);',
    'fvRegionScene.choices=choices;',
    'const document={getElementById:id=>id==="fvRegion"?{value:"metal"}:null};',
    'const fvTimeEqual=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-9;',
    'const fvRegionEnsureCase=()=>{};',
    'const fvRegionNames=()=>["metal","mold","fluid"];',
    'const fvRegionChoice=(c,region)=>choices.get(region);',
    'const fvRegionReleaseLayer=layer=>events.push("delete:"+layer.region);',
    'const fvRender=()=>events.push("render");',
    'const fvRegionFitCamera=()=>{events.push("fit");return true};',
    'const fvRegionStatus=()=>{};const fvRegionUpdateLegend=()=>{};',
    'const fvSetStatus=()=>{};const flUi=x=>x;const fvFmt=String;',
    'const fvAssociationLabel=()=> "volume";const fvFmtRange=String;',
    'const fvRegionObserveRange=()=>{};',
    'const fvFieldGroups=(c,r)=>[{name:"T",kind:"scalar",times:[9.8],storage:"volume"}];',
    'const fvLoadFrameData=async(c,g,region,time)=>{events.push("read:"+region);return {mesh:{region},storage:"volume",fieldValues:[300],range:{valid:true,min:299,max:301}}};',
    'const fvRegionBuildLayer=(r,m,d,choice,time)=>({gl,region:r,time,mesh:m,fieldValues:d.fieldValues,sourceTime:d.sourceTime});',
    'const fvRegionRefreshList=()=>{};',
    source.slice(parseStart,parseEnd),
    source.slice(begin,end),
    'async function main(){',
    '  const existing={gl,region:"mold",time:9.8,fieldValues:[301]};',
    '  fvRegionScene.layers.set("mold",existing);choices.get("fluid").visible=true;',
    '  await fvRegionLoadFrame(c,9.8,{preserveLoaded:true});',
    '  assert.equal(fvRegionScene.layers.get("mold"),existing,"mold must retain its actual GPU layer");',
    '  assert.equal(fvRegionScene.layers.get("fluid").sourceTime,9.8);',
    '  assert.deepEqual(events.filter(e=>e.startsWith("read:")),["read:fluid"]);',
    '  assert.deepEqual(events.filter(e=>e.startsWith("delete:")),[]);',
    '  assert(events.includes("fit"),"newly shown region must refit the physical union");',
    '  const fluid=fvRegionScene.layers.get("fluid");events.length=0;',
    '  await fvRegionLoadFrame(c,9.8,{preserveLoaded:true});',
    '  assert.equal(fvRegionScene.layers.get("mold"),existing);',
    '  assert.equal(fvRegionScene.layers.get("fluid"),fluid);',
    '  assert.deepEqual(events.filter(e=>e.startsWith("read:")||e.startsWith("delete:")),[],',
    '    "showing a region already loaded must not consume more OpenFOAM or GPU resources");',
    '  events.length=0;await fvRegionLoadFrame(c,9.8);',
    '  assert.deepEqual(events.filter(e=>e.startsWith("delete:")).sort(),["delete:fluid","delete:mold"]);',
    '  assert.deepEqual(events.filter(e=>e.startsWith("read:")).sort(),["read:fluid","read:mold"]);',
    '  assert.notEqual(fvRegionScene.layers.get("mold"),existing);',
    '  fvRegionScene.layers.get("mold").time=0;events.length=0;',
    '  await fvRegionLoadFrame(c,9.8,{preserveLoaded:true});',
    '  assert.deepEqual(events.filter(e=>e.startsWith("delete:")).sort(),["delete:fluid","delete:mold"],',
    '    "a stale physical-time layer must force a full refresh, never reuse measurements");',
    '  assert.deepEqual(events.filter(e=>e.startsWith("read:")).sort(),["read:fluid","read:mold"]);',
    '  console.log("Field 3D exact-frame layer preservation and fallback PASS");',
    '}',
    'main().catch(err=>{console.error(err);process.exitCode=1});'
  ].join('\n');
  const {spawnSync}=require('node:child_process');
  const result=spawnSync(process.execPath,['-e',asyncScript],{encoding:'utf8',timeout:15000});
  assert.equal(result.status,0,result.stderr||result.stdout);
  assert(result.stdout.includes('layer preservation and fallback PASS'));
  assert(regionCode.includes('fvRegionLoadFrame(c,fvState.time,{preserveLoaded:true})'),
    'Actual visibility switch must opt into preserving only exact-frame loaded regions');
});

test('secondary WebGL GPU payload accounting releases every buffer after repeated large-frame replacements',()=>{
  const setup=[
    'const live=new Map(),uploads=[];let created=0,deleted=0,peakBytes=0;',
    'let bound=null;',
    'const gl={ARRAY_BUFFER:34962,STATIC_DRAW:35044,',
    'createBuffer(){return {id:++created}},bindBuffer(type,b){bound=b},',
    'bufferData(type,values){const bytes=values.byteLength;live.set(bound,bytes);uploads.push(bytes);',
    'peakBytes=Math.max(peakBytes,[...live.values()].reduce((a,b)=>a+b,0))},',
    'deleteBuffer(b){if(!live.has(b))throw Error("double-delete or never-uploaded buffer");live.delete(b);deleted++}};',
    'const fvState={renderer:{gl}};const window={};',
    'const document={getElementById:()=>null};',
    'const fvBuildSurfaceBuffers=()=>({surfacePositions:new Float32Array(90000),edgePositions:new Float32Array(12000)});',
    'const fvConstantColors=n=>new Float32Array(n*3);',
    'const fvSurfaceColors=()=>new Float32Array(90000);',
    'const fvPointSurfaceColors=()=>new Float32Array(90000);'
  ].join('\n');
  const exercise=[
    'const mesh={cellCount:1,pointCount:1,internalFaceCount:0};let expected=0;',
    'for(let n=0;n<40;n++){',
    '  const layer=fvRegionBuildLayer("mold",mesh,null,{palette:"viridis"},n);',
    '  fvRegionScene.layers.set("mold",layer);',
    '  const stats=fvRegionGpuPayloadStats();',
    '  if(stats.regionCount!==1||stats.payloadBytes!==layer.gpuPayloadBytes)throw Error("miscount");',
    '  if(stats.payloadBytes!==2*(90000+12000)*4)throw Error("unexpected buffer bytes");',
    '  expected=stats.payloadBytes;',
    '  fvRegionReleaseLayer(layer);fvRegionReleaseLayer(layer);fvRegionScene.layers.clear();',
    '  if(fvRegionGpuPayloadStats().payloadBytes!==0)throw Error("stale bytes");',
    '}',
    'return {created,deleted,remaining:live.size,peakBytes,expected,uploads:uploads.length,stats:fvRegionGpuPayloadStats()};'
  ].join('\n');
  const result=new Function(setup+regionCode+exercise)();
  assert.equal(result.remaining,0,'No WebGL resource may survive 40 frame replacements');
  assert.equal(result.created,result.deleted,'Every created region buffer must be released');
  assert.equal(result.uploads,40*4);
  assert.equal(result.peakBytes,result.expected,'Live GPU payload must remain bounded by one physical frame');
  assert.equal(result.stats.regionCount,0);
  assert.equal(result.stats.payloadBytes,0);
  assert(result.stats.scope.includes('excludes primary renderer'),
    'Measurement must never claim to be total GPU-driver VRAM');
});

test('secondary WebGL upload failure frees its untracked buffer and already-uploaded region buffers exactly once',()=>{
  const setup=[
    'const allocated=new Set(),released=[];let bound=null,created=0,attempts=0;',
    'const gl={ARRAY_BUFFER:34962,STATIC_DRAW:35044,',
    'createBuffer(){const b={id:++created};allocated.add(b);return b},',
    'bindBuffer(type,b){bound=b},',
    'bufferData(){if(++attempts===4)throw Error("simulated GPU upload failure")},',
    'deleteBuffer(b){if(!allocated.delete(b))throw Error("double-delete");released.push(b.id)}};',
    'const fvState={renderer:{gl}};const window={};',
    'const document={getElementById:()=>null};',
    'const fvBuildSurfaceBuffers=()=>({surfacePositions:new Float32Array(9),edgePositions:new Float32Array(6)});',
    'const fvConstantColors=n=>new Float32Array(n*3);',
    'const fvSurfaceColors=()=>new Float32Array(9);',
    'const fvPointSurfaceColors=()=>new Float32Array(9);'
  ].join('\n');
  const exercise=[
    'let problem="";try{fvRegionBuildLayer("mold",{cellCount:1},null,{palette:"viridis"},9.8)}',
    'catch(error){problem=error.message}',
    'return {problem,created,remaining:allocated.size,released};'
  ].join('\n');
  const result=new Function(setup+regionCode+exercise)();
  assert.equal(result.problem,'simulated GPU upload failure');
  assert.equal(result.created,4,'The fourth buffer fails during upload after allocation');
  assert.equal(result.remaining,0,'Failing untracked buffer and three tracked buffers must all be freed');
  assert.deepStrictEqual(result.released.slice().sort((a,b)=>a-b),[1,2,3,4]);
});

test('secondary surface fields color actual internal mesh faces and keep unknown boundaries neutral',()=>{
  assert(regionCode.includes("fvBuildInternalFaceBuffers(mesh)"),'Face data requires real mesh face geometry');
  assert(regionCode.includes("fvInternalFaceColors(face.triangleFaces,values,paintRange.min,paintRange.max,palette)"),
    'Face colors must map their exact internalFace indices, never cell or boundary indices');
  assert(source.includes("Real internal-face colors; boundary patches neutral"),'Scientific surface-field provenance must be visible');
  const setup=[
    'const calls=[];const gl={ARRAY_BUFFER:34962,STATIC_DRAW:35044,TRIANGLES:4,LINES:1,LEQUAL:515,',
    'createBuffer(){const b={id:calls.filter(x=>x[0]==="make").length+1};calls.push(["make",b.id]);return b},',
    'bindBuffer(){},bufferData(){},deleteBuffer(b){calls.push(["delete",b.id])},depthFunc(){},depthMask(){}};',
    'const fvState={renderer:{gl},mesh:null,camera:{}};const window={};',
    'const document={getElementById(id){if(id==="fvSurface"||id==="fvEdges")return {checked:true};if(id==="fvPalette")return {value:"viridis"};return null}};',
    'const fvTimeEqual=(a,b)=>Math.abs(Number(a)-Number(b))<1e-8;',
    'const fvClamp=(v,a,b)=>Math.max(a,Math.min(b,Number(v)));',
    'const fvBuildSurfaceBuffers=()=>({surfacePositions:new Float32Array(9),edgePositions:new Float32Array(6)});',
    'const fvBuildInternalFaceBuffers=()=>({positions:new Float32Array(9),triangleFaces:[1]});',
    'const fvInternalFaceColors=(faces,vals,min,max)=>{calls.push(["faceValues",faces.map(i=>vals[i]),min,max]);return new Float32Array(9)};',
    'const fvConstantColors=n=>new Float32Array(n*3);',
    'const fvSurfaceColors=()=>new Float32Array(9);const fvPointSurfaceColors=()=>new Float32Array(9);',
    'const fvBindDraw=(r,p,col,count,mode,opacity)=>calls.push(["draw",count,mode,opacity]);'
  ].join('\n');
  const exercise=[
    'fvRegionScene.choices.set("fluid",{visible:true,opacity:.8});',
    'const mesh={cellCount:1,pointCount:3,internalFaceCount:2};',
    'const layer=fvRegionBuildLayer("fluid",mesh,{storage:"surface",fieldValues:[101,303],range:{valid:true,min:100,max:400},group:{name:"phi"}},{component:"value"},1);',
    'fvRegionScene.layers.set("fluid",layer);fvRegionRenderLayers();',
    'const colored=layer.colored,faceCount=layer.faceFieldCount;',
    'fvRegionReleaseLayer(layer);return {calls,colored,faceCount};'
  ].join('\n');
  const {calls,colored,faceCount}=new Function(setup+regionCode+exercise)();
  assert.equal(colored,true);
  assert.equal(faceCount,3);
  assert.deepStrictEqual(calls.find(x=>x[0]==='faceValues'),['faceValues',[303],100,400]);
  assert.equal(calls.filter(x=>x[0]==='make').length,6);
  assert.equal(calls.filter(x=>x[0]==='delete').length,6,'All internal-face GPU buffers must be released');
  const draws=calls.filter(x=>x[0]==='draw');
  assert.equal(draws.length,3,'Neutral shell, real colored face and edges share one GL viewport');
  assert(draws[0][3]<=.14,'Unknown boundaries must remain neutral/translucent');
  assert.equal(draws[1][3],.8,'Real internal-face colors use requested region opacity');
});


test('packaged Windows real metal-mold smoke reports bounded secondary GPU upload payload, not claimed VRAM',()=>{
  const start=program.indexOf("const initialGpu=api.gpuPayloadStats?.();");
  const end=program.indexOf("physicalScene.missingFrame=missingFrame",start);
  assert(start>0&&end>start,'Real native GPU-payload acceptance must remain reachable');
  const native=program.slice(start,end);
  for(const required of [
    "secondaryGpuPayloadBytes:Number(initialGpu?.payloadBytes||0)",
    "secondaryGpuRegions:Number(initialGpu?.regionCount||0)",
    "initialGpu?.regionCount===expected.length-1",
    "Number(initialGpu?.payloadBytes)>0",
    "restoredGpu=api.gpuPayloadStats?.()",
    "missingFrame.restoredGpuPayloadBytes=Number(restoredGpu?.payloadBytes||0)",
    "missingFrame.restoredGpuPayloadBytes!==physicalScene.secondaryGpuPayloadBytes"
  ])assert(native.includes(required),'Missing installed WebView2 evidence: '+required);
  assert(regionCode.includes('gpuPayloadStats:fvRegionGpuPayloadStats'),
    'Per-region payload stats API must be available to real native smoke');
  assert(regionCode.includes('excludes primary renderer and driver allocations'),
    'Do not mislabel upload bytes as physical GPU VRAM');
});

test('native OpenFOAM smoke removes only discovered timestamps and verifies geometry-only fallback recovery',()=>{
  const start=program.indexOf('const missingRegion=expected.find(name=>name!==primary);');
  const end=program.indexOf('physicalScene.missingFrame=missingFrame',start);
  assert(start>0&&end>start,'Exact packaged multi-region negative-frame acceptance is missing');
  const native=program.slice(start,end);
  for(const required of [
    'const originalTimes=selectedGroup.times;',
    'const valid=api.physicalTime(raw);',
    '!fvTimeEqual(valid,fvState.time)',
    'await api.load(c,fvState.time);',
    'geometryOnly:unavailable?.geometryOnly===true',
    'sourceTime:unavailable?.sourceTime??null',
    'hasScale=!!legend?.querySelector',
    'explicitMissing=!!legend&&/Geometry only|Solo geometría/',
    'sameWebGL:unavailable?.gl===gl',
    'selectedGroup.times=originalTimes;',
    'missingFrame.restoredMeasured='
  ])assert(native.includes(required),'Missing native physical-geometry acceptance '+required);
  assert(!native.includes('times=[0]')&&!native.includes('times=[9.8]'),
    'Native missing-field test must not fabricate availability timestamps or measured values');
});

test('Windows regression uses genuinely missing on-disk mold T at 9.8, not altered measurements',()=>{
  const workflow=require('fs').readFileSync(
    require('path').join(root,'../.github/workflows/build-foamlens-desktop.yml'),'utf8');
  for(const token of [
    '"SmokeCase_Asymmetric"',
    'missing_t = asymmetric / "9.8" / "mold" / "T"',
    'earlier_t = asymmetric / "0" / "mold" / "T"',
    'metal_t = asymmetric / "9.8" / "metal" / "T"',
    'missing_t.unlink()',
    "FOAMLENS_SMOKE_ASYMMETRIC_CASE='SmokeCase_Asymmetric'"
  ])assert(workflow.includes(token),'Asymmetric source-file fixture missing: '+token);
  for(const token of [
    'asymmetricCase = asymmetricCaseName',
    'if(options.asymmetricCase)',
    'await selectSmokeCase(options.asymmetricCase)',
    "const moldGroup=fvFieldGroups(c2,moldName,null,'any').find(g=>g.name==='T')",
    'moldTimes.some(t=>fvTimeEqual(t,previous.time))',
    'await fvLoadFrame(targetIndex);',
    'await api.load(c2,fvState.time);',
    'layer.geometryOnly===true&&layer.sourceTime===null',
    "legend?.querySelector('.fvRegionLegendBar')",
    'physicalScene.asymmetric=asymmetric',
    'await selectSmokeCase(previous.caseName)',
    'restoreIndex<0'
  ])assert(program.includes(token),'Native real-case asynchronous-grid acceptance missing: '+token);
  assert(!workflow.includes('echo "synthetic mold field"'),'Do not invent numeric OpenFOAM measurement files');
});

test('native packaged Windows smoke validates real metal and mold physical meshes in ONE WebGL scene',()=>{
  assert(program.includes('FOAMLENS_SMOKE_EXPECT_REGIONS'),'Real OpenFOAM multiregion requirement must be forwarded to native smoke');
  assert(program.includes('await api.load(c,fvState.time)'),'Packaged smoke must await actual secondary OpenFOAM mesh/field loading');
  assert(program.includes("scene.layers.get(name)"),'Packaged smoke must inspect each real secondary region');
  assert(program.includes("s.field==='T'&&s.exactTime&&s.cells>0"),'Do not accept geometry-only or mismatched physical-time rendering');
  assert(program.includes('layer?.gl===gl'),'All real regions must share the primary WebGL renderer');
  assert(program.includes('field-real-multiregion.png'),'Save real composite pixels for visual audit');
  assert(program.includes('FoamLens real OpenFOAM physical multiregion WebGL smoke passed'),'Installed smoke must report validated composite scene');
});

test('multiregion video waits for the exact physical frame and rejects missing visible layers',()=>{
  assert(animationSource.includes('isExporting:()=>vaState.exporting'),'Video exporting state must be exposed to Field frames');
  assert(source.includes('await fvRegionLoadFrame(c,time);if(seq!==fvState.frameSeq)return;')&&
    source.includes('fvState._fvFrameHold=seq;'),
    'Every Field timestep, including video export, must await secondary regions before presenting its complete original physical frame');
  assert(source.includes('failedVisible.push(region+'),
    'Missing visible physical regions must be recorded as export failures');
  assert(source.includes('Cannot export an incomplete multiregion frame:'),
    'Video must fail closed instead of silently exporting only the primary region');
});


test('video color scale remains fixed per physical region, field, component, units and across timesteps',()=>{
  const solid={group:{name:'T'},storage:'volume',parsed:{dimensions:[0,0,0,1,0,0,0]},range:{valid:true,min:300,max:500}};
  const later={...solid,range:{valid:true,min:250,max:630}};
  const fluid={...solid,group:{name:'U'},parsed:{dimensions:[0,1,-1,0,0,0,0]},range:{valid:true,min:0,max:12}};
  regionApi.fvRegionBeginVideoRangeScan();
  regionApi.fvRegionObserveRange('solid',{component:'value'},solid);
  regionApi.fvRegionObserveRange('solid',{component:'value'},later);
  regionApi.fvRegionObserveRange('fluid',{component:'value'},fluid);
  const ranges=regionApi.fvRegionEndVideoRangeScan(),key=regionApi.fvRegionRangeKey('solid',{component:'value'},solid);
  assert.equal(Object.keys(ranges).length,2);
  assert.deepStrictEqual(ranges[key],{valid:true,min:250,max:630});
  regionApi.fvRegionSetVideoRanges(ranges);
  assert.equal(regionApi.fvRegionScene.videoRanges[key].max,630);
  regionApi.fvRegionSetVideoRanges(null);
  assert.equal(regionApi.fvRegionScene.videoRanges,null);
  assert(animationSource.includes('ranges.regions=window.FoamLensRegionScene?.endVideoRangeScan?.()'),
    'Secondary physical-region video ranges must be captured across preload frames');
  assert(animationSource.includes('setVideoRanges?.(ranges?.regions||null)'),
    'Final fixed physical-region range must be applied before recording');
  assert(source.includes('paintRange=fvRegionScene.videoRanges?.[fvRegionRangeKey(region,choice,data)]||range'),
    'Each region must color using its own fixed video range');
});

test('native Windows background smoke distinguishes true stall from permitted WebView timer coalescing',()=>{
  assert(program.includes("window.__foamLensBackgroundTimer=setInterval("),
    'Real WebView2 minimized-background smoke must run a scheduled callback');
  assert(program.includes('backgroundTicks < 1'),
    'At least one executed callback must prove background progress; hidden WebView timers may run once per second');
  assert(program.includes('background execution stalled while minimized'),
    'Zero callbacks must still fail scientific background execution smoke');
  assert(program.includes('clearInterval(window.__foamLensBackgroundTimer)'),
    'Native smoke must release its diagnostic timer');
});

console.log('FoamLens Field View regression suite passed: '+passed.length+' checks.');
for(const name of passed)console.log('  ✓ '+name);

test('comparison view metadata lives under scenes and long numeric values are responsive',()=>{
  const compare=compareSource;
  assert(compare.includes('function fcComposeViewport('),'Scene/caption split missing');
  assert(compare.includes("caption.className='fcViewportCaption'"),'Metadata caption must be outside WebGL scene');
  assert(compare.includes("scene.className='fcViewportScene'"),'3D canvas must have its own scene container');
  assert(compare.includes('fcComposeViewport(viewport)')&&compare.includes('fcComposeViewport(primary)')===false,
    'Every newly added viewport must share a structural scene/caption solution');
  assert(compare.includes('for(const viewport of [primary,second,diff])fcComposeViewport(viewport)'),
    'Primary, secondary and difference scenes must share one layout policy');
  assert(compare.includes('.fcViewLabel{position:static;display:block'),
    'Long case path must never be absolutely positioned over the 3D canvas');
  assert(compare.includes('.fcStatsCells{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))'),
    '2-view statistics must not compress seven numeric statistics into 4 narrow columns');
  assert(compare.includes('overflow-wrap:anywhere;font-variant-numeric:tabular-nums'),
    'Scientific values must remain readable instead of being clipped by ellipsis');
  assert(compare.includes('.fcLegendTicks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))'),
    'Legend tick values must not overlap in narrow comparison viewports');
});


test('field case selector keeps explicit A-case on metadata refresh and Compare swaps',()=>{
  const start=source.indexOf('const mount=()=>{if(!fvInstallUi())return false;');
  const end=source.indexOf('};',start);
  assert(start>=0&&end>start,'Field integration mount selector policy missing');
  const mountCode=source.slice(start,end+2);
  const mountedOptions=count=>{
    const calls=[];
    new Function('fvInstallUi','fvRefreshSelectors','document',mountCode+';mount();')(
      ()=>true,preserve=>calls.push(preserve),
      {getElementById:()=>({options:Array(count).fill({value:'case'})})}
    );
    return calls
  };
  assert.deepStrictEqual(mountedOptions(0),[false],
    'New empty selector must pick the initial 3D case once');
  assert.deepStrictEqual(mountedOptions(3),[true],
    'Existing 3D case selection must survive metadata/dataset refresh and Swap A/B');
  assert(!source.includes('setTimeout(()=>{mount();fvRefreshSelectors(true)},0)'),
    'Duplicate refresh must not rebuild or reselect A after asynchronous updates');
});


test('actual Field renderer composites opaque physical regions before transparent metal and mold',()=>{
  const renderBegin=source.indexOf('function fvRender(exportSize=null){');
  const renderEnd=source.indexOf('function fvUpdateMeshBuffers(',renderBegin);
  const regionBegin=regionCode.indexOf('function fvSurfaceDepthWritable(');
  const regionEnd=regionCode.indexOf('function fvRegionFitCamera()',regionBegin);
  assert(renderBegin>0&&renderEnd>renderBegin&&regionBegin>0&&regionEnd>regionBegin);
  const harness=new Function('primaryOpacity','moldOpacity','primaryDepth','moldDepth','showMold','primaryX','moldX','invalidBounds',[
    'const draws=[];let depth=true;',
    'const gl={TRIANGLES:4,LINES:1,LEQUAL:515,COLOR_BUFFER_BIT:16384,DEPTH_BUFFER_BIT:256,DEPTH_TEST:2929,BLEND:3042,',
    'SRC_ALPHA:770,ONE_MINUS_SRC_ALPHA:771,viewport(){},clearColor(){},clear(){},enable(){},blendFunc(){},',
    'useProgram(){},uniformMatrix4fv(){},depthFunc(){},depthMask(v){depth=!!v}};',
    'const canvas={width:0,height:0,getBoundingClientRect(){return {width:750,height:450}}};',
    'const checks=new Map([["fvSurface",true],["fvEdges",false],["fvSlice",false],["fvIso",false],["fvVectors",false],["fvStreamlines",false]]);',
    'const document={getElementById(id){return id==="fvCanvas"?canvas:checks.has(id)?{checked:checks.get(id)}:id==="fvOpacity"?{value:primaryOpacity}:null}};',
    'const window={devicePixelRatio:1};',
    'const bounds=(z,x=0)=>({boundsMin:[x-.2,-.2,z],boundsMax:[x+.2,.2,z+1]});',
    'const r={gl,program:1,mvp:2,surfacePos:"metal",surfaceColor:"metal-col",surfaceCount:3,probeCount:0};',
    'const fvState={renderer:r,fieldStorage:"volume",mesh:bounds(primaryDepth,primaryX||0),fieldValues:[273],camera:{target:[0,0,0],distance:10,pitch:0,yaw:0}};',
    'const moldMesh=bounds(moldDepth,moldX||0);if(invalidBounds==="null")moldMesh.boundsMin[2]=null;',
    'if(invalidBounds==="false")moldMesh.boundsMin[2]=false;',
    'if(invalidBounds==="empty")moldMesh.boundsMin[2]="";',
    'if(invalidBounds==="short")moldMesh.boundsMin=[0,0];',
    'const fvRegionScene={layers:new Map([["mold",{gl,mesh:moldMesh,surfacePos:"mold",surfaceColor:"mold-col",surfaceCount:3,edgeCount:0,faceFieldCount:0}]]),',
    'choices:new Map([["mold",{visible:showMold,opacity:moldOpacity}]])};',
    'const fvClamp=(v,a,b)=>Math.max(a,Math.min(b,Number(v)));',
    'const fvRegionPrimaryVisible=()=>true;const fvMvp=()=>new Float32Array(16);const fvUpdateAxisGizmo=()=>{};const fvPhysicalOverlayRender=()=>{};',
    'const fvBindDraw=(renderer,pos,col,count,mode,opacity)=>draws.push({pos,depth,opacity});',
    regionCode.slice(regionBegin,regionEnd),
    source.slice(renderBegin,renderEnd),
    'fvRender();return {draws,depth};'
  ].join('\n'));
  const summarize=x=>x.draws.filter(d=>d.pos==='metal'||d.pos==='mold');
  const opaqueMold=summarize(harness(.65,1,2,7,true));
  assert.deepStrictEqual(opaqueMold.map(d=>d.pos),['mold','metal'],
    'Opaque measured mold must establish the depth buffer before translucent metal blending');
  assert.deepStrictEqual(opaqueMold.map(d=>d.depth),[true,false],
    'Only opaque layer may write the depth buffer');
  const metalFar=summarize(harness(.65,.48,1,6,true));
  assert.deepStrictEqual(metalFar.map(d=>d.pos),['metal','mold'],
    'Far metal must blend before near translucent mold even though the selected region is primary');
  const moldFar=summarize(harness(.65,.48,7,1,true));
  assert.deepStrictEqual(moldFar.map(d=>d.pos),['mold','metal'],
    'Far translucent mold must blend before near selected metal');
  assert.deepStrictEqual(moldFar.map(d=>d.depth),[false,false]);
  const lateralMold=summarize(harness(.65,.48,1,6,true,0,100));
  assert.deepStrictEqual(lateralMold.map(d=>d.pos),['metal','mold'],
    'Camera-axis depth must defeat misleading radial distance when a physically near mold is far off-center');
  const opaqueMetal=summarize(harness(1,.48,1,6,true));
  assert.deepStrictEqual(opaqueMetal.map(d=>d.pos),['metal','mold'],
    'Opaque metal draws before a translucent enclosing mold, independent of distance');
  assert.deepStrictEqual(opaqueMetal.map(d=>d.depth),[true,false]);
  for(const badBounds of ['null','false','empty','short']){
    const result=summarize(harness(.65,.48,1,6,true,0,0,badBounds));
    assert.deepStrictEqual(result.map(x=>x.pos),['metal','mold'],
      'Missing '+badBounds+' bounds cannot use a fabricated zero');
    assert(result.every(x=>x.depth===false),'Translucent geometry must not write opaque depth');
  }
  const isolated=summarize(harness(.65,.48,1,6,false));
  assert.deepStrictEqual(isolated.map(d=>d.pos),['metal'],
    'Hidden physical regions must never draw, even if their buffers remain allocated');
});

test('field marker renders after all physical layers; translucent shells sort by depth rather than import order',()=>{
  const start=source.indexOf('function fvRender(exportSize=null){');
  const end=source.indexOf('function fvUpdateMeshBuffers(',start);
  const render=source.slice(start,end);
  assert(render.indexOf("fvRegionRenderLayers('opaque');")>=0);
  assert(render.indexOf("fvRegionRenderLayers('transparent'")<render.indexOf('if(r.probeCount){gl.depthFunc(gl.ALWAYS)'),
    'The pinned probe must remain visible after translucent physical shells render');
  assert(regionCode.includes('sorted.sort((a,b)=>layerDepth(b[1])-layerDepth(a[1])'),
    'Unsorted translucent regions must not depend on discovery order');
  assert(render.includes('gl.depthMask(false);fvBindDraw(r,r.probePos'),
    'Probe overlay must not corrupt the scientific depth buffer');
});

test('finite large physical-region bounds keep correct transparent fallback order',()=>{
  const begin=regionCode.indexOf('function fvSurfaceDepthWritable(');
  const end=regionCode.indexOf('function fvRegionFitCamera()',begin);
  assert(begin>=0&&end>begin,'Production Field depth composition is missing');
  const run=new Function([
    'const draws=[];',
    'const gl={LEQUAL:515,TRIANGLES:4,LINES:1,depthMask(){},depthFunc(){}};',
    'const document={getElementById(id){return id==="fvSurface"?{checked:true}:id==="fvEdges"?{checked:false}:null}};',
    'const region=(name,z)=>({gl,mesh:{boundsMin:[0,0,z],boundsMax:[0,0,z]},surfacePos:name,surfaceColor:name+"-color",surfaceCount:3,faceFieldCount:0,edgeCount:0});',
    'const fvRegionScene={layers:new Map([["a-near",region("near",-9e307)],["z-far",region("far",-1e308)]]),',
    'choices:new Map([["a-near",{visible:true,opacity:.4}],["z-far",{visible:true,opacity:.4}]])};',
    'const fvState={renderer:{gl},mesh:null,camera:{target:[0,0,0],distance:10,pitch:0,yaw:0}};',
    'const fvClamp=(value,lo,hi)=>Math.max(lo,Math.min(hi,Number(value)));',
    'const fvBindDraw=(r,pos)=>draws.push(pos);',
    regionCode.slice(begin,end),
    'fvRegionRenderLayers("transparent");return draws;'
  ].join('\n'));
  assert.deepStrictEqual(run(),['far','near'],
    'Finite OpenFOAM mesh bounds must sort by measured camera depth rather than overflow-to-Infinity and lexical tie order');
});


(async()=>{
  // Run the actual production loader with source-shaped case/field identities.
  // Native field-file caching alone does not remove duplicate concurrent
  // component decoding, range computation or partition mapping in A–D.
  const begin=source.indexOf('const fvFrameDataInflight=new WeakMap();');
  const inner=source.indexOf('async function fvLoadFrameDataUncached(',begin);
  const end=source.indexOf('\n}',inner)+2;
  assert(begin>=0&&inner>begin&&end>inner,
    'Real shared frame loader and original decoder are required');
  let unblock;
  const gate=new Promise(resolve=>{unblock=resolve});
  const stats={layout:0,mesh:0,field:0,component:0,boundary:0,range:0};
  const denied=new Set();
  const helpers={
    fvResolveFieldMeshLayout:(c,region,g,time)=>{
      stats.layout++;
      return {valid:true,mode:'reconstructed',snapshot:{region,time}}
    },
    fvLoadMeshForLayout:async(c,layout,region,time)=>{
      stats.mesh++;await gate;
      if(denied.has(time))throw Error('Original OpenFOAM field geometry unavailable');
      return {mesh:{cellCount:3,region,time},key:'mesh:'+region+':'+time,
        snapshot:layout.snapshot}
    },
    fvLoadFieldSetCached:async(caseId,name,time,region)=>{
      stats.field++;return {parsed:{name,time,region}}
    },
    fvPickFieldPart:set=>set.parsed,
    fvAssociationCount:()=>3,
    pmComponentValues:(parsed,component,expected)=>{
      stats.component++;
      assert.equal(expected,3);
      return{ok:true,values:[290,300,310]}
    },
    fvLoadSurfaceBoundaryValues:async()=>{
      stats.boundary++;
      return {values:new Map([['face-0',400]])}
    },
    fvFiniteRange:values=>{
      stats.range++;
      return{valid:true,min:Math.min(...values),max:Math.max(...values),count:values.length}
    },
    fvCombinePartitionFieldValues:()=>{throw Error('Reconstructed path expected')},
    flUi:en=>en
  };
  const loader=new Function('helpers',
    'const {'+Object.keys(helpers).join(',')+'}=helpers;'+source.slice(begin,end)+
    ';return {fvLoadFrameData,fvFrameDataInflight};')(helpers);
  const c={id:'B3'},g={name:'T',storage:'surface'};
  const same=Array.from({length:4},()=>loader.fvLoadFrameData(c,g,'metal',9.8,'value',
    {includeBoundary:true}));
  assert.equal(stats.layout,1,'Four identical A–D requests must create one frame layout');
  assert.equal(stats.mesh,1,'Only one original geometry preparation may run concurrently');
  assert.equal(loader.fvFrameDataInflight.get(c).get(g).size,1,
    'Exactly one in-flight task should be retained for the original source');
  unblock();
  const ready=await Promise.all(same);
  assert.equal(stats.mesh,1);assert.equal(stats.field,1);
  assert.equal(stats.component,1,'A–D must share one physical component decode');
  assert.equal(stats.boundary,1,'Same requested boundary mode should be read once');
  assert.equal(stats.range,1,'Identical source measurements need one finite-range pass');
  assert(ready.every(x=>x===ready[0]),
    'All consumers must receive the exact same settled, read-only frame data');
  assert.equal(ready[0].range.max,400,'Explicit boundary values must be preserved');
  assert.equal(loader.fvFrameDataInflight.get(c).get(g).size,0,
    'Settled field arrays must not be retained in a permanent cache');

  const before=stats.mesh;
  await loader.fvLoadFrameData(c,g,'metal',9.8,'value',{includeBoundary:true});
  assert.equal(stats.mesh,before+1,
    'A settled frame must not be retained in memory and must be independently reloadable');

  const cTwin={id:'B3'},gTwin={name:'T',storage:'surface'};
  const beforeVariants=stats.mesh;
  const distinct=[
    loader.fvLoadFrameData(c,g,'metal',10,'value',{includeBoundary:true}),
    loader.fvLoadFrameData(c,g,'metal',10,'value',{includeBoundary:false}),
    loader.fvLoadFrameData(c,g,'mold',10,'value',{includeBoundary:false}),
    loader.fvLoadFrameData(c,g,'metal',11,'value',{includeBoundary:false}),
    loader.fvLoadFrameData(c,g,'metal',10,'x',{includeBoundary:false}),
    loader.fvLoadFrameData(c,gTwin,'metal',10,'value',{includeBoundary:false}),
    loader.fvLoadFrameData(cTwin,g,'metal',10,'value',{includeBoundary:false})
  ];
  const unique=await Promise.all(distinct);
  assert.equal(stats.mesh,beforeVariants+7,
    'Different physical times, region, component, boundary mode or original source identity must not coalesce');
  assert.equal(unique[0].range.max,400);
  assert.equal(unique[1].range.max,310,
    'Boundary-excluded comparison frames must not inherit boundary-inclusive range');
  assert(unique.every(x=>x.mesh),'Every independent selection needs its own valid original mesh');

  const failedBefore=stats.mesh;
  denied.add(19.6);
  const failed=await Promise.allSettled([
    loader.fvLoadFrameData(c,g,'metal',19.6,'value',{includeBoundary:false}),
    loader.fvLoadFrameData(c,g,'metal',19.6,'value',{includeBoundary:false})
  ]);
  assert(failed.every(x=>x.status==='rejected'),'Both callers must see the real parse error');
  assert.equal(stats.mesh,failedBefore+1,'Concurrent rejected work must also be coalesced');
  assert.equal(loader.fvFrameDataInflight.get(c).get(g).size,0,
    'A rejected frame must be cleared promptly; do not cache failures');
  denied.delete(19.6);
  const recovered=await loader.fvLoadFrameData(c,g,'metal',19.6,'value',{includeBoundary:false});
  assert.equal(stats.mesh,failedBefore+2);
  assert.equal(recovered.range.max,310,'Retry after failure must read fresh physical values');
  console.log('Field A–D in-flight OpenFOAM frame coalescing PASS: same source, independent selections, boundary safety, memory cleanup and retry.');
})().catch(error=>{console.error(error);process.exitCode=1});


test('large original processor coordinate arrays combine without JavaScript spread argument limits',()=>{
  // Realistic per-processor lengths previously raised "Maximum call stack
  // size exceeded" on browsers that limit rest-argument count.
  const pts=new Float64Array(240003),centers=new Float64Array(210000);
  for(let i=0;i<pts.length;i++)pts[i]=i%3+(Math.floor(i/3)%100)/1000;
  for(let i=0;i<centers.length;i++)centers[i]=(i%3)+.5;
  const mesh={
    supported:true,points:pts,cellCenters:centers,
    pointCount:pts.length/3,cellCount:centers.length/3,
    faceOffsets:[0,3],facePoints:[0,1,2],owners:[0],neighbours:[],
    faceCount:1,internalFaceCount:0,boundaryFaceCount:1,
    boundaryPatches:[{name:'wall',type:'wall',startFace:0,nFaces:1}]
  };
  const out=api.fvCombinePartitionMeshes([{partition:'processor0',mesh}]);
  assert.equal(out.supported,true,out.reason);
  assert.equal(out.points.length,pts.length);
  assert.equal(out.cellCenters.length,centers.length);
  assert.equal(out.pointCount,80001);
  assert.equal(out.cellCount,70000);
  assert.equal(out.surfaceTriangles.length,3);
  assert.deepStrictEqual(out.partitionRanges.map(x=>x.partition),['processor0']);
  assert.equal(out.points[pts.length-1],pts[pts.length-1]);
  assert.equal(out.cellCenters[centers.length-1],centers[centers.length-1]);
});

test('large original decomposed scalar field combines without spread and preserves processor offsets',()=>{
  const start=source.indexOf('function fvCombinePartitionFieldValues('),
    end=source.indexOf('\n}',start)+2;
  assert(start>=0&&end>start,'Real OpenFOAM partition component combiner required');
  const combine=new Function('pmComponentValues',source.slice(start,end)+
    ';return fvCombinePartitionFieldValues;')(
    (part,component,expected)=>{
      assert.equal(component,'value');
      return {ok:part.data.length===expected,values:part.data}
    });
  const n=160000,values0=Float64Array.from({length:n},(_,i)=>200+i/100),
    values1=Float64Array.from({length:n},(_,i)=>400+i/100);
  const m={decomposed:true,partitionRanges:[
    {partition:'processor0',cellCount:n,pointCount:1,internalFaceCount:0},
    {partition:'processor1',cellCount:n,pointCount:1,internalFaceCount:0}
  ]};
  const p0={partition:'processor0',data:values0},p1={partition:'processor1',data:values1};
  const result=combine(m,[p1,p0],'value','volume');
  assert.equal(result.ok,true,result.reason);
  assert.strictEqual(result.parsed,p0,'Representative dimensions stay tied to first mesh partition');
  assert.equal(result.values.length,n*2);
  assert.equal(result.values[0],values0[0]);
  assert.equal(result.values[n-1],values0[n-1]);
  assert.equal(result.values[n],values1[0]);
  assert.equal(result.values[n*2-1],values1[n-1]);
  assert.equal(combine(m,[p0],'value','volume').reason,'field-partition-missing:processor1');
  const missingCount={partition:'processor1',data:values1.subarray(1)};
  assert.equal(combine(m,[p0,missingCount],'value','volume').reason,
    'partition-association-count-mismatch:processor1');
});

(async()=>{
  // Exercise original fvLoadMesh + fvLoadMeshUncached, with artificially gated
  // processor reads to verify concurrency, identity, bounded capacity,
  // source order, failure cleanup and recovery against actual production code.
  const begin=source.indexOf('const fvMeshInflight=new Map();'),
    uncached=source.indexOf('async function fvLoadMeshUncached(',begin),
    end=source.indexOf('\n}',uncached)+2;
  assert(begin>=0&&uncached>begin&&end>uncached,'Original mesh load pipeline missing');
  let unblock;const gate=new Promise(resolve=>{unblock=resolve});
  const opened=[],active={current:0,peak:0},events={parses:0,composites:0},meshCache=new Map();
  const fsFiles=()=>({
    points:{text:async()=>{
      opened.push('points');active.current++;active.peak=Math.max(active.peak,active.current);
      await gate;active.current--;return 'points'
    }},
    faces:{text:async()=> 'faces'},
    owner:{text:async()=> 'owner'},
    neighbour:{text:async()=> 'neighbour'}
  });
  const snapshot=i=>({id:'part-'+i,complete:true,files:fsFiles(),time:9.8,
    timeLabel:'9.8',dynamic:false});
  const c={id:'B3'},parts=Array.from({length:7},(_,i)=>({
    partition:'processor'+i,snapshot:snapshot(i)
  }));
  const composite={id:'composite-B3',complete:true,decomposed:true,
    region:'metal',time:9.8,parts,timeLabel:'9.8',changed:[]};
  const helpers={
    fvState:{meshCache},
    fvMeshCacheKey:(c,g)=>String(c.id)+':'+g.id,
    flUi:en=>en,FOAMLENS_NATIVE:false,
    fvBuildMeshFromTexts:()=>{
      events.parses++;
      return{supported:true,points:[0,0,0],boundaryPatches:[{name:'wall'}]}
    },
    fvCombinePartitionMeshes:loaded=>{
      events.composites++;
      assert.deepStrictEqual(loaded.map(x=>x.partition),parts.map(x=>x.partition),
        'Bounded workers must not shuffle OpenFOAM processor order');
      assert(loaded.every(x=>x.mesh?.supported));
      return{supported:true,partitionRanges:loaded.map(x=>x.partition),decomposed:true}
    }
  };
  const apiLoad=new Function('helpers',
    'const {'+Object.keys(helpers).join(',')+'}=helpers;'+source.slice(begin,end)+
    ';return {fvLoadMesh,fvMeshInflight};')(helpers);
  const requests=Array.from({length:4},()=>apiLoad.fvLoadMesh(c,composite));
  assert.equal(opened.length,3,
    'Only 3 processor mesh reads may start concurrently, even across 4 A–D callers');
  assert.equal(apiLoad.fvMeshInflight.size,4,
    'One composite and only its three active processor parses should be pending');
  unblock();
  const results=await Promise.all(requests);
  assert.equal(opened.length,7,'Seven distinct processor meshes should each be parsed once');
  assert.equal(active.peak,3,'Large processor parsing must be capped to three in flight');
  assert.equal(events.parses,7);
  assert.equal(events.composites,1,'All A–D consumers must share one source composite');
  assert(results.every(x=>x===results[0]),
    'All identical requests must receive the exact same original polyMesh object');
  assert.deepStrictEqual(results[0].partitionRanges,parts.map(x=>x.partition));
  assert.equal(apiLoad.fvMeshInflight.size,0,'Settled in-flight records must be released');
  assert.equal(meshCache.size,8,'Source and composite meshes retain existing mesh cache semantics');
  const cached=await apiLoad.fvLoadMesh(c,composite);
  assert.strictEqual(cached,results[0],'Subsequent call must reuse settled source-backed polyMesh');
  assert.equal(events.parses,7);

  let failOnce=true;
  const bad=snapshot('failure');
  bad.files.points.text=async()=>{
    if(failOnce){failOnce=false;throw Error('Simulated native polyMesh read failure')}
    return 'points'
  };
  const first=await Promise.allSettled([apiLoad.fvLoadMesh(c,bad),apiLoad.fvLoadMesh(c,bad)]);
  assert(first.every(r=>r.status==='rejected'),'An in-flight source failure must reach every caller');
  assert.equal(apiLoad.fvMeshInflight.size,0,'Failed loads must not leave poisoned promises');
  assert.equal(meshCache.has('B3:part-failure'),false,'Failed meshes must not populate the cache');
  const recovered=await apiLoad.fvLoadMesh(c,bad);
  assert.equal(recovered.supported,true,'Original mesh must reload after transient parse failure');
  assert.equal(apiLoad.fvMeshInflight.size,0);
  console.log('Field decomposed mesh Granada PASS: 7 processors, <=3 concurrent, 4 A–D callers, exact order, retry.');
})().catch(error=>{console.error(error);process.exitCode=1});

// Original installed/portable smoke must decode the ordinary video recorder output, then cancel in recording phase.
test('native video test checks actual media and recording cancellation',()=>{
 for(const token of ["videoApi.exportVideo({download:false})","decodeScientificVideo(output.blob)","decoded.width===1280","videoApi.getPhase()!=='recording'","cancelled===null","nativeVideoValid,nativeVideoEvidence","!nativeVideoValid.GetBoolean()"])assert(program.includes(token),'missing native video contract '+token);
});

test('Scientific video selection rejects stale indices and reports the actual sampled end',()=>{
 const a=animationSource.indexOf('function vaFrameSelection('),b=animationSource.indexOf('async function vaExport(',a);
 const catalogStart=animationSource.indexOf('function vaFreezeTimeCatalog(');
 const catalogEnd=animationSource.indexOf('function vaTimeSourceKey(',catalogStart);
 const api=new Function('vaUi',animationSource.slice(catalogStart,catalogEnd)+
  animationSource.slice(a,b)+';return {vaFrameSelection,vaRestoreTimeIndex}')(en=>en);
 const times=[0,1e-11,1,2,3,4,5];
 assert.deepStrictEqual(api.vaFrameSelection(times,'0','5','2'),{start:0,end:5,step:2,total:3,last:4,requestedStart:0,requestedEnd:4,lastTime:3});
 assert.equal(api.vaFrameSelection(times,'1','1','99').lastTime,1e-11);
 assert.equal(api.vaFrameSelection(times,'0','0','1').total,1);
 for(const args of [['0','7','1'],['-1','1','1'],['1.5','3','1'],['3','1','1'],['0','1','0'],['0','1','1.5'],['0','1','Infinity']])assert.throws(()=>api.vaFrameSelection(times,...args));
 assert.equal(api.vaRestoreTimeIndex([0,1,2,3],2),2);
 assert.equal(api.vaRestoreTimeIndex([0,.5,1,2,3],2),3);
 assert.equal(api.vaRestoreTimeIndex([0,1,2+1e-11],2),-1);
 assert.equal(api.vaRestoreTimeIndex([0,1],null),-1);
 assert(animationSource.includes("String(times[start])+'-'+String(times[last])+'s.'"));
 assert(animationSource.includes('actualEnd:times[last],sourceSampleCount:total'));
});
test('Video range and receipt never turn missing physical values into zero or expose local IDs',()=>{
 const a=animationSource.indexOf('function vaAccumulateRanges('),b=animationSource.indexOf('function vaApplyRanges(',a);
 const range=new Function(animationSource.slice(a,b)+';return vaAccumulateRanges')();
 const target={};range(target,[{key:'primary',range:{valid:true,min:0,max:20}}]);
 range(target,[{key:'primary',range:{valid:true,min:-3,max:10}},{key:'view2',range:{valid:false,min:null,max:null}}]);
 assert.deepStrictEqual(target,{primary:{valid:true,min:-3,max:20}});
 for(const [min,max] of [[null,20],['',20],[false,20],['0',20],[20,10],[NaN,20],[0,Infinity]])assert.throws(()=>range({},[{key:'primary',range:{valid:true,min,max}}]),/Invalid measured/);
 const c=animationSource.indexOf('function vaPublicCaseId('),d=animationSource.indexOf('function vaDownloadProvenance(',c);
 const api=new Function(animationSource.slice(c,d)+';return {vaPublicCaseId,vaPublicIdentity,vaFrameEvidence}')();
 for(const id of ['C:\\private\\case','/home/user/case','foo/bar','https://host/case','a'+String.fromCharCode(10)+'b'])assert.equal(api.vaPublicCaseId(id),null);
 assert.equal(api.vaPublicCaseId('case-1'),'case-1');assert.equal(api.vaPublicCaseId(0),0);
 assert.deepStrictEqual(api.vaPublicIdentity({primary:{caseId:'/private/case',region:'metal',association:'volume'},comparison:{caseId:'case-2',region:'fluid',association:'point'},mode:'signed'}),{primary:{caseId:null,region:'metal',association:'volume'},comparison:{caseId:'case-2',region:'fluid',association:'point'},mode:'signed'});
 assert.equal(api.vaFrameEvidence(0,{time:0,fieldName:'T'},{caseId:'/private/case',choices:new Map(),layers:new Map()},'metal').caseId,null);
});

test('Video time provenance distinguishes original, nearest, interpolated, independent and derived values',()=>{
 const a=animationSource.indexOf('function vaFrameTimeSupport('),b=animationSource.indexOf('function vaTimeSupports(',a);
 const support=new Function(animationSource.slice(a,b)+';return vaFrameTimeSupport')();
 const near={linked:true,mode:'nearest',fixedTime:null},interp={linked:true,mode:'interpolate',fixedTime:null},independent={linked:false,mode:'nearest',fixedTime:4};
 const native=support('primary',0,0);assert.equal(native.sourceTime,0);assert.equal(native.basis,'native');
 const n=support('view2',3,4,near,{ok:true,time:3,exact:false});assert.equal(n.basis,'nearest');assert.equal(n.sourceTime,3);assert.equal(n.delta,-1);
 const i=support('view2',4,4,interp,{ok:true,time:4,interpolated:true,lowerTime:2,upperTime:6,weight:.5});assert.equal(i.basis,'interpolated');assert.equal(i.sourceTime,null);assert.deepStrictEqual(i.sourceTimes,[2,6]);assert.equal(i.weight,.5);
 const fixed=support('view3',4,8,independent,{ok:true,time:4,exact:true});assert.equal(fixed.independent,true);assert.equal(fixed.targetTime,4);assert.equal(fixed.sourceTime,4);
 const difference=support('difference',4,4,interp,{ok:true,time:4,interpolated:true,lowerTime:2,upperTime:6,weight:.5});assert.equal(difference.basis,'difference');assert.equal(difference.sourceTime,null);assert.equal(difference.operands.primary.sourceTime,4);assert.deepStrictEqual(difference.operands.comparison.sourceTimes,[2,6]);
 for(const sync of [null,{ok:false,time:4},{ok:true,time:5},{ok:true,time:4,interpolated:true,lowerTime:null,upperTime:6,weight:.5},{ok:true,time:4,interpolated:true,lowerTime:2,upperTime:6,weight:0},{ok:true,time:4,interpolated:true,lowerTime:4,upperTime:6,weight:.5}])assert.throws(()=>support('view2',4,4,interp,sync));
 assert.throws(()=>support('primary',0,1));assert.throws(()=>support('view2',4,4,near,{ok:true,time:4,interpolated:true,lowerTime:2,upperTime:6,weight:.5}));
 assert(animationSource.includes("fcStopAllIndependentPlayback==='function'"));assert(animationSource.includes('timeSupport:supports[k]'));
 const c=animationSource.indexOf('function vaStableIdentity('),d=animationSource.indexOf('function vaCurrentSourcePlan(',c);
 const api=new Function(animationSource.slice(c,d)+';return {vaBuildSourcePlan,vaSameSourcePlan}')();
 const desc=[{key:'view2',canvasId:'fcCanvas'}],identity=()=>({caseId:2,region:'metal',association:'volume'}),plan=api.vaBuildSourcePlan(desc,identity,()=>null,()=>near);
 assert(!api.vaSameSourcePlan(plan,api.vaBuildSourcePlan(desc,identity,()=>null,()=>interp)));
 assert(!api.vaSameSourcePlan(plan,api.vaBuildSourcePlan(desc,identity,()=>null,()=>independent)));
 const e=animationSource.indexOf('function vaLegendEvidence('),f=animationSource.indexOf('async function vaDrawComposite(',e);
 const legend=new Function(animationSource.slice(e,f)+';return vaLegendEvidence')();
 const base={region:'metal',time:4,min:300,max:400};assert.equal(legend(base,i,{region:'metal'}).sourceTime,null);assert.equal(legend(base,i,{region:'metal'}).renderedTime,4);assert.equal(legend({...base,region:'mold'},i,{region:'metal'}).sourceTime,4);assert.equal(legend(base,difference).sourceTime,null);
});

test('Video selectors bind exact source and physical times, not mutable catalog indices',()=>{
 const a=animationSource.indexOf('function vaScientificTime('),b=animationSource.indexOf('function vaRefreshTimeSelectors(',a);
 const catalogStart=animationSource.indexOf('function vaFreezeTimeCatalog(');
 const catalogEnd=animationSource.indexOf('function vaTimeSourceKey(',catalogStart);
 const api=new Function('vaUi',animationSource.slice(catalogStart,catalogEnd)+
  animationSource.slice(a,b)+';return {vaOptionTime,vaRebindTimeIndex,vaValidateTimeSelectors}')(en=>en);
 const key='case A|metal|T',other='case B|metal|T',times=[0,1e-11,1,2],option=(value,time,k=key)=>({value:String(value),dataset:{videoSourceKey:k},selectedOptions:[{dataset:{physicalTime:String(time)}}]});
 assert.equal(api.vaRebindTimeIndex(times,key,key,1,0),2);
 assert.equal(api.vaRebindTimeIndex(times,key,key,1e-11,0),1);
 assert.equal(api.vaRebindTimeIndex(times,key,key,1e-10,0),-1);
 assert.equal(api.vaRebindTimeIndex(times,key,other,1,3),3);
 assert.equal(api.vaRebindTimeIndex([],key,key,1,0),-1);
 assert.equal(api.vaRebindTimeIndex(times,key,key,NaN,0),-1);
 assert.equal(api.vaOptionTime(option(0,0)),0);
 assert(Number.isNaN(api.vaOptionTime({selectedOptions:[{dataset:{physicalTime:''}}]})));
 assert.doesNotThrow(()=>api.vaValidateTimeSelectors(times,key,option(0,0),option(2,1)));
 assert.throws(()=>api.vaValidateTimeSelectors(times,key,option(0,0),option(1,1)),/timeline changed/);
 assert.throws(()=>api.vaValidateTimeSelectors(times,key,option(0,0,other),option(2,1)),/timeline changed/);
 assert.throws(()=>api.vaValidateTimeSelectors(times,key,option('',0),option(2,1)),/timeline changed/);
 assert.throws(()=>api.vaValidateTimeSelectors(times,key,option(0,0),option(3,2+1e-11)),/timeline changed/);
 assert(animationSource.includes('vaValidateTimeSelectors(times,vaTimeSourceKey(),startControl,endControl)'));
});
async function testDecodedVideoReceipt(){
 const a=animationSource.indexOf('async function vaVerifyDecodedVideo('),b=animationSource.indexOf('async function vaStopAndWait(',a);
 const verify=new Function(animationSource.slice(a,b)+';return vaVerifyDecodedVideo')();
 const make=(opts={})=>{
  const events=[],video={videoWidth:1280,videoHeight:720,readyState:2,duration:.4,...opts,load(){events.push('load');if(this.src){if(this.fail)this.onerror?.();else if(!this.hang)this.onloadeddata?.()}},removeAttribute(name){events.push(name);delete this.src}};
  const env={createVideo:()=>video,createUrl:()=>{events.push('url');return 'blob:test'},revokeUrl:url=>{assert.equal(url,'blob:test');events.push('revoke')}};
  return {env,events,video}
 };
 const ok=make();assert.deepStrictEqual(await verify({},1280,720,ok.env),{decodedWidth:1280,decodedHeight:720,firstFrameDecoded:true,durationSeconds:.4});
 assert.deepStrictEqual(ok.events,['url','load','src','load','revoke']);assert.equal(ok.video.onloadeddata,null);
 const unknown=make({duration:Infinity});assert.equal((await verify({},1280,720,unknown.env)).durationSeconds,null);
 for(const [opts,pattern] of [[{videoWidth:1279},/dimensions/],[{readyState:1},/frame availability/],[{fail:true,error:{code:3}},/could not be decoded/],[{hang:true},/timed out/]]){
   const failed=make(opts);await assert.rejects(()=>verify({},1280,720,failed.env,1),pattern);assert(failed.events.includes('revoke'));assert.equal(failed.video.onerror,null)
 }
 assert(animationSource.includes('await vaVerifyDecodedVideo(blob,width,height);vaCheckSession(plan)'));
 assert(animationSource.includes('container:ext,...media,...decoded,captureMode:'));
}
testDecodedVideoReceipt().then(()=>console.log('Actual video decode receipt, mismatch/error/timeout and URL cleanup PASS')).catch(e=>{console.error(e);process.exitCode=1});


async function testMp4SampleEvidence(){
 const a=animationSource.indexOf('async function vaMp4VideoSampleEvidence('),b=animationSource.indexOf('// Verify the real encoder output',a);
 const api=new Function(animationSource.slice(a,b)+';return {vaMp4VideoSampleEvidence,vaEncodedSampleEvidence,vaFrameHoldMs}')();
 const bytes=(...values)=>Uint8Array.from(values),str=s=>bytes(...[...s].map(c=>c.charCodeAt(0))),u32=n=>bytes(n>>>24,n>>>16,n>>>8,n);
 const join=(...parts)=>{const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let i=0;for(const p of parts){out.set(p,i);i+=p.length}return out};
 const box=(name,...parts)=>{const payload=join(...parts);return join(u32(8+payload.length),str(name),payload)};
 const track=(id,kind,n,variable=false)=>box('trak',box('tkhd',u32(0),u32(0),u32(0),u32(id)),box('mdia',box('hdlr',u32(0),u32(0),str(kind)),box('minf',box('stbl',box('stsz',u32(0),u32(variable?0:16),u32(n),...(variable?Array.from({length:n},()=>u32(16)):[]))))));
 const frag=(id,n,flags=0,payload=bytes())=>box('traf',box('tfhd',u32(0),u32(id)),box('trun',u32(flags),u32(n),payload));
 const ftyp=box('ftyp',str('isom')),mdat=box('mdat',bytes(1,2,3,4));
 const mp4=(...parts)=>new Blob([join(...parts)],{type:'video/mp4'});
 const regular=mp4(ftyp,box('moov',track(9,'soun',50),track(1,'vide',5,true)),mdat);
 const r=await api.vaEncodedSampleEvidence(regular,'mp4',3);assert.equal(r.encodedFrameCount,5);assert.equal(r.initialSampleCount,5);assert.equal(r.fragmentSampleCount,0);assert.equal(r.videoTrackId,1);assert.equal(r.sourceSampleMappingVerified,false);
 const fragmented=mp4(ftyp,box('moov',track(1,'vide',0),track(7,'soun',0)),box('moof',frag(1,2,0x200,join(u32(16),u32(16))),frag(7,99)),mdat,box('moof',frag(1,3)),mdat);
 const fr=await api.vaEncodedSampleEvidence(fragmented,'mp4',5);assert.equal(fr.encodedFrameCount,5);assert.equal(fr.fragmentSampleCount,5);assert.equal(fr.videoFragments,2);
 assert.equal((await api.vaEncodedSampleEvidence(fragmented,'webm',5)).encodedFrameCount,null);
 await assert.rejects(()=>api.vaEncodedSampleEvidence(fragmented,'mp4',6),/fewer video samples/);
 await assert.rejects(()=>api.vaEncodedSampleEvidence(mp4(ftyp,box('moov',track(1,'vide',0)),mdat),'mp4',1),/no declared samples/);
 await assert.rejects(()=>api.vaEncodedSampleEvidence(mp4(ftyp,box('moov',track(1,'vide',2),track(2,'vide',2)),mdat),'mp4',1),/Ambiguous MP4 video tracks/);
 await assert.rejects(()=>api.vaEncodedSampleEvidence(mp4(ftyp,box('moov',track(1,'vide',0)),box('moof',frag(1,3,0x200,u32(16))),mdat),'mp4',1),/inconsistent MP4 video run/);
 await assert.rejects(()=>api.vaEncodedSampleEvidence(mp4(ftyp,box('moov',track(1,'vide',2))),'mp4',1),/Missing MP4/);
 await assert.rejects(()=>api.vaEncodedSampleEvidence(mp4(ftyp,join(u32(999),str('moov'))),'mp4',1),/box size/);
 await assert.rejects(()=>api.vaEncodedSampleEvidence(regular,'mp4',3,()=>{throw Error('cancelled')}),/cancelled/);
 assert.equal(api.vaFrameHoldMs(24),43);assert.equal(api.vaFrameHoldMs(60),18);assert.throws(()=>api.vaFrameHoldMs(0),/FPS/);
 const actual=animationSource.slice(animationSource.indexOf('async function vaExport('),animationSource.indexOf('function vaInstallUi('));
 assert(actual.includes('await vaDelay(holdMs)'));assert(!actual.includes('1000/fps-spent'));assert(actual.includes("observedDwellMs=backend.kind==='recorder'?performance.now()-paintedAt:null"));assert(actual.indexOf('await vaEncodedSampleEvidence')<actual.indexOf('a.click()'));
 console.log('MP4 regular/fragmented video sample evidence, malformed metadata and post-paint dwell PASS');
}
testMp4SampleEvidence().catch(e=>{console.error(e);process.exitCode=1});


test('Scientific video rejects contradictory synchronization and interpolation evidence',()=>{
 const a=animationSource.indexOf('function vaFrameTimeSupport('),b=animationSource.indexOf('function vaTimeSupports(',a);
 const support=new Function(animationSource.slice(a,b)+';return vaFrameTimeSupport')();
 const exact={linked:true,mode:'exact'},interp={linked:true,mode:'interpolate'},near={linked:true,mode:'nearest'};
 assert.throws(()=>support('view2',3,4,exact,{ok:true,time:3,exact:false}));
 assert.throws(()=>support('view2',3,4,interp,{ok:true,time:3,exact:true}));
 assert.throws(()=>support('view2',4,4,interp,{ok:true,time:4,interpolated:true,lowerTime:2,upperTime:6,weight:.9}));
 assert.equal(support('view2',4,4,interp,{ok:true,time:4,interpolated:true,lowerTime:2,upperTime:6,weight:.5}).weight,.5);
 assert.equal(support('view2',3,4,near,{ok:true,time:3,exact:false}).basis,'nearest');
 assert.equal(support('view2',4+1e-10,4,exact,{ok:true,time:4+1e-10,exact:true}).basis,'tolerance-match');
 assert.equal(support('view2',0,0,exact,{ok:true,time:0,exact:true}).sourceTime,0);
 assert.throws(()=>support('view2',1e308,-1e308,near,{ok:true,time:1e308}));
 assert.throws(()=>support('view2',0,0,interp,{ok:true,time:0,interpolated:true,lowerTime:-1e308,upperTime:1e308,weight:.5}));
 assert.throws(()=>support('view2',4,4,interp,{ok:true,time:4,interpolated:true,exact:true,lowerTime:2,upperTime:6,weight:.5}));
 assert(animationSource.includes('vaTimeSupports(descriptors,times[i],plan);vaAccumulateRanges'));
 assert(animationSource.includes("originalTime=vaDescriptorList().find(d=>d.key==='primary')?.time"));
});

async function testPlannedVideoTimeAndTolerance(){
 const extract=(a,b)=>animationSource.slice(animationSource.indexOf(a),animationSource.indexOf(b,animationSource.indexOf(a)));
 const loadSource=extract('async function vaLoadPlannedTime(','async function vaPreload(');
 const indexSource=extract('function vaRestoreTimeIndex(','async function vaExport(');
 const label=new Function('vaUi',extract('function vaTimeSupportLabel(','function vaFrameTimeSupport(')+';return vaTimeSupportLabel')((en,es)=>en);
 const support={basis:'tolerance-match',delta:1e-10,targetTime:4,sourceTime:4+1e-10,independent:false};
 assert(label(support).includes('Tolerance match'));assert(label(support).includes('1e-10'));
 assert(label({basis:'difference',operands:{comparison:support}}).includes('B: Tolerance match'));
 assert(label({basis:'difference',operands:{comparison:{basis:'nearest',delta:2}}}).includes('B: Nearest'));
 const legend=new Function(extract('function vaLegendEvidence(','async function vaDrawComposite(')+';return vaLegendEvidence')();
 const receipt=legend({region:'metal',time:4+1e-10},support,{region:'metal'});
 assert.equal(receipt.sourceTime,4+1e-10);assert.equal(receipt.targetTime,4);assert.equal(receipt.timeBasis,'tolerance-match');
 assert(!legend({region:'mold',time:4},support,{region:'metal'}).timeBasis);
 async function trial({time=2,times=[0,1,2],wrong=false,cancel=false,sourceChange=false}={}){
   let loads=[],guard=0,actual=null;
   const run=new Function('vaCheckSession','vaTimes','vaUi','fvLoadFrame','vaDescriptorList',indexSource+loadSource+';return vaLoadPlannedTime')((plan,ds)=>{guard++;if(cancel||sourceChange&&guard>1)throw Error('source changed')},()=>times,(en,es)=>en,async i=>{loads.push(i);actual=wrong?1:times[i]},()=>[{key:'primary',time:actual}]);
   let err=null,out;try{out=await run(time,{})}catch(e){err=e.message}return{loads,guard,err,out}
 }
 for(const [opts,index,error] of [[{times:[0,.5,1,2]},3,false],[{times:[0,2]},1,false],[{times:[0,1,3]},null,true],[{wrong:true},2,true],[{cancel:true},null,true],[{sourceChange:true},2,true],[{time:0},0,false],[{time:null},null,true]]){
   const z=await trial(opts);assert.equal(z.loads[0]??null,index);assert.equal(!!z.err,error)
 }
 assert.equal(animationSource.split('vaLoadPlannedTime(times[i],plan)').length,3);
 assert(animationSource.includes('vaLoadPlannedTime(times[start],plan)'));
}
testPlannedVideoTimeAndTolerance().then(()=>console.log('Physical video catalog rebind and explicit tolerance evidence PASS')).catch(e=>{console.error(e);process.exitCode=1});


async function testOriginalViewAExactVectorTime(){
 const begin=source.indexOf('async function fvUpdateStreamlines('),
   end=source.indexOf('function fvStopPlayback(',begin);
 assert(begin>=0&&end>begin,'Original A vector overlay time owner missing');
 let vectorTime=19.999999999,called=0,painted=0,vectorStatus='';
 const renderer={lineCount:12,vectorCount:9},state={
   frameSeq:7,vectorLoadSeq:0,mesh:{},renderer,streamlines:[{p:[0,0,0]}],
   vectorValues:[[1,0,0]],vectorTime:20,vectorName:'U'};
 const warning={textContent:''};
 const doc={getElementById:id=>({
   fvStreamlines:{checked:false},fvVectors:{checked:true},
   fvRegion:{value:'metal'},fvVectorMeta:warning
 })[id]||null};
 const load=new Function('fvState','document','fvCase','fvVectorGroup',
   'fvNearestTime','fvRender','flUi','pmLoadFieldSet','fvSetStatus',
   source.slice(begin,end)+';return fvUpdateStreamlines;')(
     state,doc,()=>({id:'C3'}),()=>({name:'U',times:[vectorTime]}),
     ()=>vectorTime,()=>painted++,(en)=>en,
     async()=>{called++;throw Error('exact measured vector read reached')},
     message=>{vectorStatus=message});
 await load(20,7);
 assert.equal(called,0,'A must not read a nearby vector field for T at 20 s');
 assert.equal(renderer.lineCount,0);
 assert.equal(renderer.vectorCount,0);
 assert.equal(state.vectorValues,null);
 assert(Number.isNaN(state.vectorTime));
 assert.match(warning.textContent,/physical time/);
 assert.equal(painted,1);
 vectorTime=20;state.fieldValues=[320];state.time=20;
 await load(20,7);
 assert.equal(called,1);
 assert.deepStrictEqual(state.fieldValues,[320],
   'Original scalar field must remain visible if optional vector read fails');
 assert.equal(state.time,20);
 assert.equal(renderer.vectorCount,0);
 assert.equal(renderer.lineCount,0);
 assert.match(vectorStatus,/exact measured vector read reached/);
 assert.match(state.vectorIssue,/exact measured vector read reached/);
}
testOriginalViewAExactVectorTime().then(
 ()=>console.log('Original A vector physical time strict matching regression PASS')
).catch(error=>{console.error(error);process.exitCode=1});


async function testOriginalViewAVectorSourceEpoch(){
 const begin=source.indexOf('async function fvUpdateStreamlines('),
   end=source.indexOf('function fvStopPlayback(',begin);
 assert(begin>=0&&end>begin);
 let chosen='U',rendered=[],upload=[],warning='',error='';
 const control={checked:true},nodes={fvStreamlines:{checked:false},
   fvVectors:control,fvRegion:{value:'metal'},fvVectorMeta:{textContent:''},
   fvStreamMeta:{textContent:''}};
 const pending=new Map(),mesh={cellCount:1};
 const state={frameSeq:9,vectorLoadSeq:0,mesh,
   renderer:{gl:{DYNAMIC_DRAW:5},lineCount:8,vectorCount:4},
   fieldValues:[450],fieldName:'T',time:20,
   vectorValues:[[99,0,0]],vectorName:'Old',vectorTime:10,streamlines:[]};
 const load=new Function('fvState','document','fvCase','fvVectorGroup','fvNearestTime',
   'fvRender','flUi','pmLoadFieldSet','fvSetStatus','fvPickFieldPart',
   'fvVectorArray','fvVectorGlyphTarget','fvVectorGlyphScale',
   'fvVectorLengthMode','fvVectorRoi','fvBuildVectorGlyphBuffers',
   'fvUploadBuffer','fvFmt',
   source.slice(begin,end)+';return fvUpdateStreamlines;')(
     state,{getElementById:key=>nodes[key]||null},()=>({id:'C14'}),
     ()=>({name:chosen,times:[20]}),()=>20,
     ()=>rendered.push(state.vectorName),(en)=>en,
     (id,name)=>new Promise((resolve,reject)=>pending.set(name,{resolve,reject})),
     message=>{error=message},x=>x,
     parsed=>parsed.vectors,()=>50,()=>1,()=> 'magnitude',()=>null,
     (_,vectors)=>({positions:[vectors[0][0],0,0],colors:[0,0,0],
       glyphCount:1,requested:50,eligibleCount:1,lengthMode:'magnitude',roi:{enabled:false}}),
     (r,key,data)=>upload.push([key,[...data]]),x=>String(x)
   );
 const old=load(20,9);
 assert.equal(state.vectorPending,true,'A vector source must be held while OpenFOAM read is pending');
 assert.equal(state.renderer.vectorCount,0,
   'The OLD velocity arrows must disappear before the new physical-frame vector read resolves');
 assert.equal(state.renderer.lineCount,0);
 assert.equal(state.vectorValues,null);
 chosen='W';const latest=load(20,9);
 pending.get('W').resolve({vectors:[[4,0,0]]});await latest;
 assert.equal(state.vectorPending,false,'A selected vector must be marked committed');
 pending.get('U').resolve({vectors:[[1,0,0]]});await old;
 assert.equal(state.vectorPending,false,'A stale vector response cannot reopen pending state');
 assert.equal(state.vectorName,'W');
 assert.equal(state.vectorTime,20);
 assert.deepStrictEqual(state.vectorValues,[[4,0,0]]);
 assert.deepStrictEqual(upload.filter(([key])=>key==='vectorPos').map(x=>x[1][0]),[4],
   'Old same-frame U response must never reach View A GPU after W');
 assert.deepStrictEqual(rendered,['W']);
 // A truly failed optional vector read clears only vector GPU buffers,
 // NOT an original T / phase-change scalar scene at t=20.
 chosen='bad';const failed=load(20,9);
 assert.equal(state.vectorPending,true);
 pending.get('bad').reject(new Error('native vector missing'));await failed;
 assert.equal(state.vectorPending,false,'Failed optional vector source must release capture block');
 assert.deepStrictEqual(state.fieldValues,[450]);
 assert.equal(state.time,20);
 assert.equal(state.vectorValues,null);
 assert.equal(state.renderer.vectorCount,0);
 assert.equal(state.renderer.lineCount,0);
 assert.match(state.vectorIssue,/native vector missing/);
 assert.match(error,/native vector missing/);
 // Toggling off while an old vector read is in flight invalidates it.
 chosen='U';const stale=load(20,9);
 control.checked=false;
 await load(20,9);
 pending.get('U').resolve({vectors:[[8,0,0]]});await stale;
 assert.equal(state.vectorName,'');
 assert.equal(state.vectorValues,null);
 assert.equal(state.renderer.vectorCount,0);
}
testOriginalViewAVectorSourceEpoch().then(
 ()=>console.log('Original View A vector same-frame race and scalar-preserving errors PASS')
).catch(error=>{console.error(error);process.exitCode=1});
