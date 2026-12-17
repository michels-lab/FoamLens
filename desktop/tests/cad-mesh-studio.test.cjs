'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../src/FoamLensDesktop/frontend/v24-z-cad-blockmesh-designer.js'),'utf8');
new Function(src);
function core(name,variable){const a=src.indexOf('/* FOAMLENS_'+name+'_CORE_START */'),b=src.indexOf('/* FOAMLENS_'+name+'_CORE_END */');assert(a>=0&&b>a);return new Function(src.slice(a,b)+';return '+variable)()}
const ms=core('MESH_STUDIO','msCore'),mg=core('GMSH_INSPECTOR','mgCore');
const head=(object,cls)=>'FoamFile { format ascii; class '+cls+'; object '+object+'; }\n';
const verts='((0 0 0)(1 0 0)(1 1 0)(0 1 0)(0 0 1)(1 0 1)(1 1 1)(0 1 1))';
const d=head('blockMeshDict','dictionary')+'units [mm]; vertices '+verts+'; blocks (hex (0 1 2 3 4 5 6 7) metal (2 3 4) simpleGrading (1 ((1 1 2)(1 1 1)) 1)); edges (arc 0 1 (0.5 -0.5 0)); boundary (wall {type wall; faces ((0 3 2 1));}); mergePatchPairs ();';
const plan=ms.blockDict(d);assert.equal(plan.cells,24);assert.equal(plan.arcs.size,1);assert.equal(plan.vertices[1][0],.001);assert.equal(plan.zones.metal,24);assert.equal(plan.meshGenerated,false);const p=plan.arcs.values().next().value.points;assert(Math.abs(p[12][1]+.0005)<1e-12);assert.deepEqual(p[0],[0,0,0]);assert.deepEqual(p[24],[.001,0,0]);
for(const s of [d.replace('units [mm]','units [inch]'),d.replace('arc 0 1','spline 0 1'),d.replace('0.5 -0.5 0','0.5 0 0'),d.replace('0 1 2 3 4 5 6 7','0 1 2 3 4 5 6 9'),d+' #include "other"'])assert.throws(()=>ms.blockDict(s));
// Curved edits are immutable, normalized to SI and round-trip through the original parser.
const edited=ms.editArc(plan,0,1,[.0005,-.0003,0]);
assert.notEqual(edited.arcs,plan.arcs);
assert.deepEqual(plan.arcs.get('0,1').mid,[.0005,-.0005,0]);
const exported=ms.exportBlockDict(edited),reimported=ms.blockDict(exported);
assert.deepEqual(reimported.vertices,plan.vertices);
assert.deepEqual(reimported.blocks,plan.blocks);
assert.deepEqual(reimported.patches,plan.patches);
assert.deepEqual(reimported.arcs.get('0,1').mid,[.0005,-.0003,0]);
assert.equal(reimported.scale,1);
assert.equal(reimported.meshGenerated,false);
assert.equal(ms.blockDict(ms.exportBlockDict(ms.editArc(edited,1,0,null))).arcs.size,0);
const restored=ms.editArc(ms.editArc(edited,0,1,null),1,0,[.0005,-.0002,0]);
assert.equal(restored.arcs.size,1);
for(const args of [[0,6,[1,2,3]],[0,1,[.0005,0,0]],[0,1,[NaN,0,0]],[0,1,['1',2,3]],[0,0,null]])assert.throws(()=>ms.editArc(plan,...args));
const withDefault=ms.blockDict(d+' defaultPatch { name other; type wall; }');
assert.deepEqual(ms.blockDict(ms.exportBlockDict(withDefault)).defaultPatch,withDefault.defaultPatch);
assert.throws(()=>ms.exportBlockDict(ms.blockDict(d+' defaultPatch { type wall; extra 1; }')));
console.log('Curved arc editing and normalized dictionary roundtrip PASS');
const cube={points:head('points','vectorField')+'8'+verts,faces:head('faces','faceList')+'6(4(0 3 2 1)4(4 5 6 7)4(0 1 5 4)4(1 2 6 5)4(2 3 7 6)4(3 0 4 7))',owner:head('owner','labelList')+'6(0 0 0 0 0 0)',neighbour:head('neighbour','labelList')+'0()',boundary:head('boundary','polyBoundaryMesh')+'1(wall { type wall; nFaces 6; startFace 0; })'};
const m=ms.poly(cube);assert.equal(m.cells.length,1);assert.deepEqual(ms.locate(m,'cellSet',0).point,[.5,.5,.5]);assert.equal(ms.readSet(head('badFaces','faceSet')+'1(3)','badFaces',m).values[0],3);
for(const s of ['1(6)','2(1 1)','2(1)'])assert.throws(()=>ms.readSet(head('badFaces','faceSet')+s,'badFaces',m));
assert.throws(()=>ms.poly({...cube,boundary:cube.boundary.replace('nFaces 6','nFaces 5')}));assert.throws(()=>ms.poly({...cube,points:cube.points.replace('format ascii','format binary')}));assert.throws(()=>ms.locate(m,'cellSet',1));
const reverse=ms.poly({...cube,faces:cube.faces.replace('4(0 3 2 1)','4(1 2 3 0)')});const match=ms.patchMatch(m,'wall',reverse,'wall');assert.equal(match.matched,6);assert.equal(match.opposite,1);assert.equal(match.interfaceVerified,false);assert.equal(ms.patchMatch(m,'wall',{...m,points:m.points.map(p=>[p[0]+2,p[1],p[2]])},'wall').matched,0);
const msh=['$MeshFormat','2.2 0 8','$EndMeshFormat','$PhysicalNames','3','3 101 "metal"','3 102 "mold"','2 201 "contact"','$EndPhysicalNames','$Nodes','12','1 0 0 0','2 1 0 0','3 1 1 0','4 0 1 0','5 0 0 1','6 1 0 1','7 1 1 1','8 0 1 1','9 2 0 0','10 2 1 0','11 2 0 1','12 2 1 1','$EndNodes','$Elements','3','1 5 2 101 1 1 2 3 4 5 6 7 8','2 5 2 102 2 2 9 10 3 6 11 12 7','3 3 2 201 3 2 3 7 6','$EndElements'].join('\n');
const mesh=mg.parse(msh,'mm');assert.equal(mesh.groups.get('3:101').types.HEX8,1);assert.equal(mesh.points.get(9)[0],.002);assert.equal(mesh.elements.get(2).entity,2);const contact=mg.contact(mesh,'2:201','3:101','3:102');assert.equal(contact.paired,1);assert.deepEqual(contact.rows[0],{surface:3,a:[1],b:[2]});assert.equal(contact.interfaceVerified,false);
for(const bad of [msh.replace('2.2 0 8','4.1 0 8'),msh.replace('2.2 0 8','2.2 1 8'),msh.replace('7 8\n2 5','7 99\n2 5'),msh.replace('1 5 2 101','1 17 2 101')])assert.throws(()=>mg.parse(bad,'mm'));
assert.throws(()=>mg.parse(msh,''));assert.throws(()=>mg.contact(mesh,'2:201','3:101','3:101'));const unmatched=mg.parse(msh.replace('3 3 2 201 3 2 3 7 6','3 3 2 201 3 1 4 8 5'),'mm');assert.equal(mg.contact(unmatched,'2:201','3:101','3:102').missingB,1);
console.log('Mesh Studio: curved plan, native topology/sets, patch identity and MSH2.2 HEX8 contact PASS');

const quality=ms.qualityCSV('id,value\n0,10\n2,35\n4,80','faceSet',m,4);
assert.equal(quality.coverage,.5);assert.equal(quality.histogram.flatMap(x=>x.ids).length,3);assert.deepEqual(quality.histogram.at(-1).ids,[4]);assert.equal(quality.sourceBindingVerified,false);
for(const bad of ['id,value\n6,1','id,value\n0,1\n0,2','id,value\n1,NaN','id,value\n1,Infinity'])assert.throws(()=>ms.qualityCSV(bad,'faceSet',m));
const flat=ms.qualityCSV('id,value\n0,10\n1,10','faceSet',m);assert.equal(flat.histogram.length,1);assert.deepEqual(flat.histogram[0].ids,[0,1]);
const start=src.indexOf('/* FOAMLENS_CAD_MEASURE_CORE_START */'),end=src.indexOf('/* FOAMLENS_CAD_MEASURE_CORE_END */');
const distance=new Function(src.slice(start,end)+';return cmDistance')();assert.equal(distance([0,0,0],[.003,.004,0]).distance_m,.005);assert.throws(()=>distance([0,0,NaN],[1,2,3]));
console.log('Quality histogram and CAD measurement PASS');

const geo=ms.cellGeometry(m,0);assert(Math.abs(geo.volume_m3-1)<1e-12);assert(geo.centroid_m.every(x=>Math.abs(x-.5)<1e-12));
const area=ms.geometricMetric(m,'faceArea');assert.equal(area.values.length,6);assert(area.values.every(r=>r.value===1));assert.equal(ms.metricThreshold(area,1,1).length,6);assert.equal(ms.metricThreshold(area,0,.5).length,0);assert.throws(()=>ms.metricThreshold(area,2,1));
assert.deepEqual(ms.geometricMetric({...m,cells:[[0,1,2,3,4]]},'cellVolume').invalid,[0]);
assert.deepEqual(ms.geometricMetric(m,'nonOrthogonality').values,[]);
const two={points:[...m.points,[2,0,0],[2,1,0],[2,0,1],[2,1,1]],faces:[[1,2,6,5],m.faces[0],m.faces[1],m.faces[2],m.faces[4],m.faces[5],[1,2,9,8],[5,10,11,6],[1,8,10,5],[8,9,11,10],[2,6,11,9]],owner:[0,0,0,0,0,0,1,1,1,1,1],neighbour:[1],cells:[[0,1,2,3,4,5],[0,6,7,8,9,10]]};
const orth=ms.geometricMetric(two,'nonOrthogonality');assert.equal(orth.values.length,1);assert(Math.abs(orth.values[0].value)<1e-6);
console.log('Computed native geometry and threshold PASS');
const edgeRatio=ms.geometricMetric(m,'cellEdgeRatio');assert.equal(edgeRatio.values[0].value,1);assert.equal(edgeRatio.unit,'1');
const elongated={...m,points:m.points.map(p=>[4*p[0],p[1],p[2]])};assert.equal(ms.geometricMetric(elongated,'cellEdgeRatio').values[0].value,4);
assert.deepEqual(ms.geometricMetric({...m,cells:[[0,1,2,3,4]]},'cellEdgeRatio').invalid,[0]);
assert.deepEqual(ms.geometricMetric(m,'internalFaceOffset').values,[]);
assert(Math.abs(ms.geometricMetric(two,'internalFaceOffset').values[0].value)<1e-10);
const skewed={...two,points:two.points.map((p,i)=>i>=8?[p[0],p[1]+1,p[2]]:p)};
const offset=ms.geometricMetric(skewed,'internalFaceOffset');assert(Math.abs(offset.values[0].value-.25)<1e-10);assert.equal(offset.eligible,1);assert.match(offset.method,/not OpenFOAM skewness/);
const metricBins=ms.metricHistogram([0,1,2].map((value,id)=>({value,id})),2);assert.deepEqual(metricBins.map(b=>b.rows.map(r=>r.id)),[[0],[1,2]]);
assert.deepEqual(ms.metricHistogram([],2),[]);assert.equal(ms.metricHistogram([{id:0,value:5},{id:1,value:5}]).length,1);assert.throws(()=>ms.metricHistogram([{id:0,value:NaN}]));assert.throws(()=>ms.metricHistogram([],1));
console.log('Geometric edge ratio, internal centroid offset and non-overlapping histogram bins PASS');
const mapMesh={points:Array.from({length:100},(_,i)=>[i,0,0])};
const mapMetric={kind:'pointSet',values:mapMesh.points.map((_,id)=>({id,value:id===97?999:id===98?-1:id}))};
const qualityProjection=ms.qualityMap(mapMesh,mapMetric,null,10);
assert.equal(qualityProjection.points.length,10);assert.equal(qualityProjection.omitted,90);assert.equal(qualityProjection.min,-1);assert.equal(qualityProjection.max,999);
assert(qualityProjection.points.some(p=>p.id===97));assert(qualityProjection.points.some(p=>p.id===98));
assert.equal(new Set(qualityProjection.points.map(p=>p.id)).size,10);
const pickedQuality=ms.qualityMap(mapMesh,mapMetric,[mapMetric.values[5]],3);
assert.equal(pickedQuality.points[0].color,ms.metricColor(5,-1,999));assert.deepEqual(pickedQuality.points[0].point,[5,0,0]);
assert.equal(ms.qualityMap(mapMesh,mapMetric,[]).total,0);assert.equal(ms.qualityMap(mapMesh,mapMetric,null,1).points[0].id,97);
assert.match(ms.metricColor(2,2,2),/^#[0-9a-f]{6}$/);assert.throws(()=>ms.metricColor(NaN,0,1));assert.throws(()=>ms.qualityMap(mapMesh,mapMetric,null,0));
console.log('Quality map preserves extrema, exact IDs, stable scale and bounded samples PASS');
const nativeQualityMesh={cells:[[0,1],[0,2]],points:[[0,0,0],[1,0,0],[0,1,0]],faces:[[0,1,2],[0,1,2],[0,1,2]],neighbour:[1],patches:[{name:'wall',start:1,count:2}]};
const qualityHead=cls=>'FoamFile { format ascii; class '+cls+'; object skewness; location "0/metal"; } dimensions [0 0 0 0 0 0 0]; ';
const scalarQuality=ms.nativeQualityField(qualityHead('volScalarField')+'internalField nonuniform List<scalar> 2 (1 3); boundaryField {}',nativeQualityMesh);
assert.equal(scalarQuality.kind,'cellSet');assert.deepEqual(scalarQuality.values,[{id:0,value:1},{id:1,value:3}]);assert.equal(scalarQuality.sourceBindingVerified,false);
const surfaceQuality=qualityHead('surfaceScalarField')+'internalField uniform 2; boundaryField { wall { type calculated; value nonuniform List<scalar> 2 (4 5); } }';
assert.deepEqual(ms.nativeQualityField(surfaceQuality,nativeQualityMesh).values,[{id:0,value:2}]);
const patchQuality=ms.nativeQualityField(surfaceQuality,nativeQualityMesh,'wall');assert.deepEqual(patchQuality.values,[{id:1,value:4},{id:2,value:5}]);
const facePolygons=ms.qualityFacePolygons(nativeQualityMesh,ms.qualityMap(nativeQualityMesh,patchQuality),'faceSet');assert.equal(facePolygons.length,2);assert.deepEqual(facePolygons[0].vertices,nativeQualityMesh.points);
assert.deepEqual(ms.qualityFacePolygons(nativeQualityMesh,{points:[]},'cellSet'),[]);
assert.equal(ms.nativeQualityField(qualityHead('pointScalarField')+'internalField uniform 7;',nativeQualityMesh).values.length,3);
for(const raw of ['internalField nonuniform List<scalar> 1 (3);','internalField uniform NaN;','internalField uniform 1; internalField uniform 2;'])assert.throws(()=>ms.nativeQualityField(qualityHead('volScalarField')+raw,nativeQualityMesh));
assert.throws(()=>ms.nativeQualityField(surfaceQuality,nativeQualityMesh,'missing'));
assert.throws(()=>ms.nativeQualityField(surfaceQuality.replace('value nonuniform List<scalar> 2 (4 5);',''),nativeQualityMesh,'wall'));
assert.throws(()=>ms.nativeQualityField(surfaceQuality.replace('format ascii','format binary'),nativeQualityMesh));
console.log('Native scalar quality association, exact patch offsets and face polygon projection PASS');
const nativeV='FoamFile { format ascii; class volScalarField; object V; } dimensions [0 3 0 0 0 0 0]; internalField uniform 0.125; boundaryField {}';
const volumeReceipt={nativeVolumeStatus:'captured',nativeQualityFields:{V:nativeV}};
const actualV=ms.generatedVolume(volumeReceipt,null,nativeQualityMesh);
assert.equal(actualV.sourceBindingVerified,true);assert.equal(actualV.values.length,2);assert.equal(actualV.values[0].value,.125);
const regionV=ms.generatedVolume({regions:{metal:volumeReceipt}},'metal',nativeQualityMesh);assert.equal(regionV.region,'metal');
assert.throws(()=>ms.generatedVolume({regions:{metal:volumeReceipt}},'mold',nativeQualityMesh));
assert.throws(()=>ms.generatedVolume({...volumeReceipt,nativeVolumeStatus:'command-failed'},null,nativeQualityMesh));
for(const v of [nativeV.replace('object V','object T'),nativeV.replace('0 3 0','0 0 0')])assert.throws(()=>ms.generatedVolume({...volumeReceipt,nativeQualityFields:{V:v}},null,nativeQualityMesh));
console.log('Generated native V receipt identity and independent region binding PASS');
const sixReceipt={nativeMetricsStatus:'captured',nativeMetricsManifest:'foamlens/native-quality/1\nregion=metal\ninstance=constant\ncells=2\nfaces=3\ninternalFaces=1\n',nativeMetrics:{nonOrthogonality:'id,value\n0,15\n',cellVolume:'id,value\n0,1\n1,2\n'}};
const sixReport={regions:{metal:sixReceipt}};
assert.equal(ms.generatedMetric(sixReport,'metal',nativeQualityMesh,'nonOrthogonality').values[0].value,15);
assert.equal(ms.generatedMetric(sixReport,'metal',nativeQualityMesh,'cellVolume').sourceBindingVerified,true);
assert.throws(()=>ms.generatedMetric({regions:{mold:sixReceipt}},'mold',nativeQualityMesh,'cellVolume'));
assert.throws(()=>ms.generatedMetric({regions:{metal:{...sixReceipt,nativeMetrics:{nonOrthogonality:'id,value\n1,15\n'}}}},'metal',nativeQualityMesh,'nonOrthogonality'));
assert.throws(()=>ms.generatedMetric({regions:{metal:{...sixReceipt,nativeMetricsStatus:'command-failed'}}},'metal',nativeQualityMesh,'cellVolume'));
console.log('Native six-metric receipt region, topology and exact ID gates PASS');
{
 const added={...sixReceipt,nativeMetrics:{...sixReceipt.nativeMetrics,cellDeterminant:'id,value\n0,0\n1,0.125\n',cellSupportFaces:'id,value\n0,1\n1,1\n'}};
 const read=(metric,record=added)=>ms.generatedMetric({regions:{metal:record}},'metal',nativeQualityMesh,metric);
 const d=read('cellDeterminant');assert.equal(d.kind,'cellSet');assert.equal(d.unit,'1');assert.equal(d.values[0].value,0);assert.equal(d.values[1].value,.125);assert(d.method.includes('internal/coupled'));
 const support=read('cellSupportFaces');assert.equal(support.unit,'faces');assert.equal(support.values[0].value,1);assert(support.method.includes('not a determinant'));
 for(const [metric,data] of [['cellDeterminant','id,value\n0,-0.1\n1,1\n'],['cellDeterminant','id,value\n0,0\n'],['cellDeterminant','id,value\n1,0\n1,1\n'],['cellSupportFaces','id,value\n0,0.5\n1,1\n'],['cellSupportFaces','id,value\n0,100\n1,1\n'],['cellSupportFaces','id,value\n0,-1\n1,1\n']]){
   assert.throws(()=>read(metric,{...added,nativeMetrics:{...added.nativeMetrics,[metric]:data}}))
 }
 assert.throws(()=>read('cellDeterminant',sixReceipt));
 assert.throws(()=>read('cellDeterminant',{...added,nativeMetricsManifest:added.nativeMetricsManifest.replace('cells=2','cells=3')}));
}
console.log('Native determinant and supporting-face metrics preserve zeros, exact cell IDs and reject invalid values PASS');






const msh41=['$MeshFormat','4.1 0 8','$EndMeshFormat','$PhysicalNames','4','3 101 "metal"','3 102 "mold"','2 201 "contact"','2 202 "interface alias"','$EndPhysicalNames','$Entities','0 0 1 2','3 1 0 0 1 1 1 2 201 202 0','1 0 0 0 1 1 1 1 101 0','2 1 0 0 2 1 1 1 102 0','$EndEntities','$Nodes','2 12 10 120','3 1 0 8','10 20 30 40 50 60 70 80','0 0 0','1 0 0','1 1 0','0 1 0','0 0 1','1 0 1','1 1 1','0 1 1','3 2 0 4','90 100 110 120','2 0 0','2 1 0','2 0 1','2 1 1','$EndNodes','$Elements','3 3 1001 3003','3 1 5 1','1001 10 20 30 40 50 60 70 80','3 2 5 1','2002 20 90 100 30 60 110 120 70','2 3 3 1','3003 20 30 70 60','$EndElements'].join('\n');
const g41=mg.parse(msh41,'mm');assert.equal(g41.version,'4.1');assert.equal(g41.points.size,12);assert.equal(g41.elements.size,3);assert.deepEqual(g41.elements.get(3003).physicalTags,[201,202]);assert.equal(g41.groups.get('2:202').count,1);assert.deepEqual(g41.points.get(120),[.002,.001,.001]);
const c41=mg.contact(g41,'2:202','3:101','3:102');assert.equal(c41.paired,1);assert.equal(c41.areaCoverage,1);assert(Math.abs(c41.pairedAreaVectorMagnitude_m2-1e-6)<1e-15);assert.deepEqual(c41.rows[0],{surface:3003,a:[1001],b:[2002]});assert.equal(c41.interfaceVerified,false);
for(const bad of [msh41.replace('4.1 0 8','4.1 1 8'),msh41.replace('2 12 10 120','2 12 10 121'),msh41.replace('3003 20 30 70 60','3003 20 30 999 60'),msh41.replace('90 100 110 120','90 100 110 80'),msh41.replace('2 3 3 1','2 4 3 1')])assert.throws(()=>mg.parse(bad,'mm'));
const overlap=mg.parse(msh41.replace('2 1 0 0 2 1 1 1 102 0','2 1 0 0 2 1 1 2 101 102 0'),'mm');assert.throws(()=>mg.contact(overlap,'2:201','3:101','3:102'));
const noEntities=mg.parse(msh41.replace(/\$Entities[\s\S]*?\$EndEntities\n/,''),'mm');assert.equal(noEntities.groups.get('3:0').count,2);assert.equal(noEntities.groups.get('3:101').count,0);
console.log('Gmsh 4.1 sparse IDs, multiple physical tags, contact area and invalid cases PASS');

const normalized=mg.canonical(mesh);assert.equal(normalized.volumes,2);assert.equal(normalized.coordinates,'m');assert.equal(normalized.mapping.length,3);assert(normalized.msh.includes('9 0.002 0 0'));assert(normalized.msh.includes('"fl_3_101"'));assert.equal(normalized.nativeIdMappingVerified,false);
const roundtrip=mg.parse(normalized.msh,'m');assert.deepEqual(roundtrip.points.get(9),mesh.points.get(9));assert.equal(roundtrip.elements.size,3);assert.equal(mg.contact(roundtrip,'2:1','3:2','3:3').paired,1);
assert.throws(()=>mg.canonical(g41));const single=mg.parse(msh41.replace('2 201 202 0','1 201 0'),'mm');const normalized41=mg.canonical(single);assert.equal(normalized41.volumes,2);assert.equal(normalized41.sourceVersion,'4.1');assert.equal(mg.parse(normalized41.msh,'m').elements.get(1001).type,5);assert.throws(()=>mg.canonical(noEntities));
const receipt={schema:'foamlens/native-gmsh-mesh/1',originalCaseModified:false,meshGenerated:true,generationExit:0,plannedCells:1,files:Object.fromEntries(Object.entries(cube).map(([k,v])=>['constant/polyMesh/'+k,v]))};assert.equal(ms.fromNativeReport(receipt).cells.length,1);assert.equal(ms.fromNativeReport({...receipt,schema:'foamlens/native-cartesian-mesh/1'}).faces.length,6);
for(const bad of [{generationExit:1},{plannedCells:2},{exportError:'limit'},{files:{}},{originalCaseModified:true}])assert.throws(()=>ms.fromNativeReport({...receipt,...bad}));
console.log('Native Gmsh normalization and generated snapshot gates PASS');

const splitReceipt={...receipt,plannedCells:2,files:{},splitRequested:true,splitExit:0,regions:{metal:{expectedCells:1,files:receipt.files},mold:{expectedCells:1,files:receipt.files}}};
assert.equal(ms.fromNativeReport(splitReceipt,'metal').cells.length,1);
assert.equal(ms.fromNativeReport(splitReceipt,'mold').faces.length,6);
assert.throws(()=>ms.fromNativeReport(splitReceipt,'missing'));
assert.throws(()=>ms.fromNativeReport({...splitReceipt,splitExit:1},'metal'));
assert.throws(()=>ms.fromNativeReport({...splitReceipt,splitError:'incomplete'},'metal'));
assert.throws(()=>ms.fromNativeReport({...splitReceipt,regions:{metal:{expectedCells:2,files:receipt.files}}},'metal'));
assert.equal(ms.fromNativeReport({...receipt,schema:'foamlens/native-snappy-mesh/1',plannedCells:100}).cells.length,1);
console.log('Split region identity, count gates and adaptive mesh count PASS');

const nativeSet={...receipt,sets:{badFaces:'FoamFile { version 2.0; format ascii; class faceSet; object badFaces; }\n2\n(0 1)\n',badCells:'FoamFile { version 2.0; format ascii; class cellSet; object badCells; }\n1\n(9)\n'},setWarnings:['other omitted']};
const parsedSets=ms.generatedSets(nativeSet,null,ms.fromNativeReport(nativeSet));
assert.equal(parsedSets.sets.length,1);assert.equal(parsedSets.sets[0].kind,'faceSet');assert.deepEqual(parsedSets.sets[0].values,[0,1]);assert.equal(parsedSets.warnings.length,2);
const splitSets={...splitReceipt,regions:{...splitReceipt.regions,metal:{...splitReceipt.regions.metal,sets:nativeSet.sets}}};
assert.equal(ms.generatedSets(splitSets,'metal',ms.fromNativeReport(splitSets,'metal')).sets.length,1);assert.equal(ms.generatedSets(splitSets,'mold',ms.fromNativeReport(splitSets,'mold')).sets.length,0);
console.log('Native defect sets stay bound to exact region and IDs PASS');

const near=(x,y)=>assert(Math.abs(x-y)<1e-10);
const cellField=ms.qualityCSV('id,value\n0,300','cellSet',m);
const box=ms.parseSpatialPipeline('# inactive\nbox 0 0 0 1 1 1\nthreshold 299 301');
let roi=ms.spatialSelect(m,'cellSet',box,cellField);assert.equal(roi.selected,1);near(roi.selectedWeight,1);near(roi.integral,300);near(roi.weightedMean,300);assert.equal(roi.coverage,1);assert.deepEqual(roi.stages.map(x=>x.passed),[1,1]);
assert.equal(ms.spatialSelect(m,'cellSet',ms.parseSpatialPipeline('box 0 0 0 .4 1 1'),cellField).selected,0);
assert.equal(ms.spatialSelect(m,'cellSet',ms.parseSpatialPipeline('cylinder 0 .5 .5 1 .5 .5 .1'),cellField).selected,1);
assert.equal(ms.spatialSelect(m,'cellSet',ms.parseSpatialPipeline('slab 0 0 0 0 2 0 .4 .6'),cellField).selected,1);
assert.equal(ms.spatialSelect(m,'cellSet',ms.parseSpatialPipeline('slab 0 0 0 0 2 0 .7 .9'),cellField).selected,0);
const flux=ms.qualityCSV('id,value\n0,10\n1,-4','faceSet',m),scope={kind:'faceSet',values:[0,1,2]};
roi=ms.spatialSelect(m,'faceSet',[],flux,scope);near(roi.selectedWeight,3);near(roi.validWeight,2);near(roi.weightCoverage,2/3);near(roi.integral,6);near(roi.weightedMean,3);assert.equal(roi.fieldCount,2);
roi=ms.spatialSelect(m,'faceSet',ms.parseSpatialPipeline('threshold -5 11'),flux,scope);assert.equal(roi.unknownThreshold.length,1);assert.equal(roi.stages[0].missing,1);assert.equal(roi.selected,2);
const wide={...m,points:m.points.map(p=>[p[0]*2,p[1],p[2]])};const wf=ms.qualityCSV('id,value\n0,10','faceSet',wide);near(ms.spatialSelect(wide,'faceSet',[],wf,{kind:'faceSet',values:[0]}).integral,20);near(ms.spatialSelect(wide,'faceSet',[],wf,{kind:'faceSet',values:[0]},'perEntity').integral,10);
const pf=ms.qualityCSV('id,value\n0,7','pointSet',m);assert.equal(ms.spatialSelect(m,'pointSet',[],pf).integral,null);assert.equal(ms.spatialSelect(m,'pointSet',[],pf,null,'perEntity').integral,7);
assert.throws(()=>ms.spatialSelect(m,'cellSet',box));assert.throws(()=>ms.spatialSelect(m,'cellSet',[],flux));assert.throws(()=>ms.spatialSelect(m,'faceSet',[],flux,{kind:'faceSet',values:[0,0]}));
for(const bad of ['box 1 0 0 0 1 1','slab 0 0 0 0 0 0 0 1','cylinder 0 0 0 0 0 0 1','threshold 2 1','threshold NaN 3'])assert.throws(()=>ms.parseSpatialPipeline(bad));
console.log('Spatial ROI geometry, signed integration, partial coverage and association gates PASS');

assert.equal(ms.poly({...cube,owner:head('owner','labelList')+'6{0}'}).cells.length,1);
assert.throws(()=>ms.poly({...cube,owner:head('owner','labelList')+'6{1}'}));
const tableMeta={source:'metal/interface',coordinateUnit:'mm',association:'faceSet',field:'q',unit:'W/m²',weightUnit:'mm²',convention:'intensive',time:0};
const tableA=ms.xyzTable('id,x,y,z,value,weight,time\n0,0,0,0,10,1000000,0\n1,1000,0,0,20,2000000,0\n0,0,0,0,20,1000000,1\n1,1000,0,0,30,2000000,1\n0,0,0,0,40,1000000,3\n1,1000,0,0,,2000000,3\n0,0,0,0,50,1000000,8\n1,1000,0,0,50,2000000,8',tableMeta);
assert.equal(tableA.groups.size,4);assert.equal(tableA.groups.get(0)[1].x,1);near(tableA.groups.get(0)[1].weight,2);
const hist=ms.xyzSelect(tableA,[]);near(hist[0].integral,50);near(hist[0].weightedMean,50/3);near(hist[1].integral,80);assert.equal(hist[2].complete,false);near(hist[2].coverage,.5);
let ts=ms.timeSummary(hist,'integral',3);near(ts.timeIntegral,65);near(ts.covered_s,1);near(ts.timeCoverage,.125);assert.equal(ts.skipped,2);near(ts.sampleMean,280/3);
const selectedHist=ms.xyzSelect(tableA,ms.parseSpatialPipeline('box 0 0 0 .1 1 1'));ts=ms.timeSummary(selectedHist,'integral',3);near(ts.timeIntegral,75);near(ts.covered_s,3);assert.equal(ts.skipped,1);
const pointTable=ms.xyzTable('id,x,y,z,value,time\n1,0,0,0,4,0\n1,0,0,0,8,2',{...tableMeta,association:'pointSet'}),pointHist=ms.xyzSelect(pointTable,[]);assert.equal(pointHist[0].integral,null);near(ms.timeSummary(pointHist,'mean',3).timeIntegral,12);
const faceB=ms.xyzTable('id,x,y,z,value,weight\n91,1,0,0,-20,2\n92,0,0,0,-10,1',{...tableMeta,source:'mold/interface',coordinateUnit:'m',weightUnit:'m²'});
let pair=ms.xyzFluxPair(tableA,faceB,0,1,1,1e-6);assert.equal(pair.matched,2);near(pair.outwardA,50);near(pair.outwardB,-50);near(pair.residual,0);near(pair.areaCoverageB,1);assert.equal(pair.interfaceVerified,false);
pair=ms.xyzFluxPair(tableA,faceB,0,1,-1,1e-6);near(pair.residual,100);
const duplicate=ms.xyzTable('id,x,y,z,value,weight\n91,1,0,0,-20,2\n92,0,0,0,-10,1\n93,0,0,0,-10,1',{...tableMeta,coordinateUnit:'m',weightUnit:'m²'});pair=ms.xyzFluxPair(tableA,duplicate,0,1,1,0);assert.equal(pair.matched,1);assert.equal(pair.duplicatesB,2);near(pair.areaCoverageA,2/3);
const unequal=ms.xyzTable('id,x,y,z,value,weight\n1,0,0,0,-10,1.1',{...tableMeta,coordinateUnit:'m',weightUnit:'m²'});assert.equal(ms.xyzFluxPair(tableA,unequal,0,1,1,.01).areaMismatch,1);
const per=ms.xyzTable('id,x,y,z,value,weight\n1,0,0,0,5,1000000',{...tableMeta,convention:'perEntity',unit:'W'});near(ms.xyzSelect(per,[])[0].integral,5);
for(const bad of ['id,x,y,z,value,weight\n1,0,0,0,1,-1','id,x,y,z,value\n1,0,0,0,1\n1,1,1,1,2','id,x,y,z,value\n1,NaN,0,0,1'])assert.throws(()=>ms.xyzTable(bad,tableMeta));
assert.throws(()=>ms.xyzFluxPair(tableA,faceB,1,1,1,0));assert.throws(()=>ms.xyzFluxPair(tableA,faceB,0,0,1,0));assert.throws(()=>ms.timeSummary(hist,'integral',0));
console.log('XYZ SI units, irregular time quadrature, missing coverage and exact signed interface matching PASS');

const flatMesh={supported:true,format:'ascii',pointCount:8,faceCount:6,cellCount:1,internalFaceCount:0,points:m.points.flat(),faceOffsets:[0,4,8,12,16,20,24],facePoints:m.faces.flat(),owners:m.owner,neighbours:m.neighbour,boundaryPatches:[{name:'wall',type:'wall',startFace:0,nFaces:6}]};
const nativeTopology=ms.fieldTopology(flatMesh);assert.deepEqual(nativeTopology.cells,m.cells);
const nativeCell=ms.fieldRows({mesh:flatMesh,storage:'volume',fieldValues:[700]},'internal',nativeTopology);
assert.equal(nativeCell.rows.length,1);near(nativeCell.rows[0].weight,1);near(nativeCell.rows[0].value,700);near(nativeCell.rows[0].x,.5);
const nativeFace=ms.fieldRows({mesh:flatMesh,storage:'surface',fieldValues:[],surfaceBoundary:{values:new Map([[0,10],[1,-5]])}},'wall',nativeTopology);
assert.equal(nativeFace.rows.length,6);near(nativeFace.rows[0].weight,1);assert.equal(nativeFace.rows[2].value,null);
const nativePoints=ms.fieldRows({mesh:flatMesh,storage:'point',fieldValues:[0,1,2,3,4,5,6,7]});assert.equal(nativePoints.rows.length,8);assert.equal(nativePoints.rows[0].weight,null);
const nativeSeries=ms.nativeTable({source:'C3D04/metal',association:'cellSet',convention:'intensive',unit:'K'},[{...nativeCell,time:0,meshKey:'constant'},{...nativeCell,time:2,meshKey:'constant'}]);
assert.equal(nativeSeries.sourceBindingVerified,true);near(ms.xyzSelect(nativeSeries,[])[0].integral,700);near(ms.timeSummary(ms.xyzSelect(nativeSeries,[]),'integral',3).timeIntegral,1400);
const badGeometry=ms.nativeTable({association:'cellSet',convention:'intensive'},[{...nativeCell,time:0,invalid:[99],eligible:2}]);assert.equal(ms.xyzSelect(badGeometry,[])[0].complete,false);assert.equal(ms.xyzSelect(badGeometry,[])[0].invalidGeometry,1);
assert.throws(()=>ms.fieldTopology({...flatMesh,format:'decomposed'}));assert.throws(()=>ms.fieldTopology({...flatMesh,owners:[9,0,0,0,0,0]}));assert.throws(()=>ms.fieldRows({mesh:flatMesh,storage:'volume',fieldValues:[1,2]}));assert.throws(()=>ms.fieldRows({mesh:flatMesh,storage:'surface',fieldValues:[]},'wrong'));
assert.throws(()=>ms.nativeTable({association:'cellSet',convention:'intensive'},[{...nativeCell,time:0},{...nativeCell,time:0}]));
console.log('Original Field geometry, association, boundary missing data and native time integration PASS');

const summaryFilters=ms.parseSpatialPipeline('box 0 0 0 1 1 1');
const summaryTable={summaryOnly:true,filterKey:JSON.stringify(summaryFilters),samples:ms.xyzSelect(nativeSeries,summaryFilters).map(({rows,...r})=>({...r,rows:[]})),meta:{...nativeSeries.meta,summaryOnly:true}};
assert.equal(ms.xyzSelect(summaryTable,summaryFilters)[0].rows.length,0);
near(ms.timeSummary(ms.xyzSelect(summaryTable,summaryFilters),'integral',3).timeIntegral,1400);
assert.throws(()=>ms.xyzSelect(summaryTable,[]));
assert.throws(()=>ms.xyzFluxPair({...summaryTable,meta:tableA.meta},faceB,0,1,1,0));
console.log('Bounded native history summary, immutable ROI and no fabricated per-entity data PASS');

const overlayRows=[{id:7,x:0,y:0,z:0},{id:8,x:1,y:-1,z:0},{id:9,x:3,y:0,z:0}];
const overlay=ms.overlayPoints(overlayRows,2);assert.equal(overlay.total,3);assert.equal(overlay.sampled,2);assert.deepEqual(overlay.points.map(p=>p.id),[7,9]);
const identityMvp=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
assert.deepEqual(ms.overlayProject(ms.overlayPoints(overlayRows).points,identityMvp,200,100),[{id:7,x:100,y:50},{id:8,x:200,y:100}]);
assert.deepEqual(ms.overlayProject(overlay.points,[...identityMvp.slice(0,15),-1],200,100),[]);
const overlayCase={id:'C3D04'},overlayInfo={caseObj:overlayCase,mesh:flatMesh,view:'C',region:'metal',name:'T',component:'value',storage:'volume',time:2};
assert.equal(ms.overlayMatches(overlayInfo,overlayInfo,{},true),true);
for(const altered of [{caseObj:{id:'C3D04'}},{mesh:{...flatMesh}},{view:'B'},{region:'mold'},{name:'U'},{component:'x'},{storage:'point'},{time:3}])assert.equal(ms.overlayMatches(overlayInfo,{...overlayInfo,...altered},{},true),false);
assert.equal(ms.overlayMatches(overlayInfo,overlayInfo,{sync:{interpolated:true}},true),false);
assert.equal(ms.overlayMatches(overlayInfo,overlayInfo,{},false),false);
assert.throws(()=>ms.overlayPoints([{id:0,x:NaN,y:0,z:0}]));
console.log('Exact source ROI overlays, camera projection and capped marker sampling PASS');

{
const refinementFixture={generationUtility:'snappyHexMesh',refinementLevelStatus:'captured',files:{'constant/polyMesh/cellLevel':head('cellLevel','labelList')+'2(0 1)'}};
const refinementOverlap=ms.generatedRefinement(refinementFixture,null,two,[{name:'concaveCells',kind:'cellSet',values:[0]}]);
assert.deepEqual(refinementOverlap.levels,{0:1,1:1});assert.equal(refinementOverlap.transitionFaces,1);assert.equal(refinementOverlap.transitionCells,2);
assert.equal(refinementOverlap.concaveAtTransition,1);assert.equal(refinementOverlap.concaveCells,1);
assert.deepEqual(refinementOverlap.sets.find(v=>v.name==='FoamLens_coarseTransitionCells').values,[0]);
assert.deepEqual(refinementOverlap.sets.find(v=>v.name==='FoamLens_fineTransitionCells').values,[1]);
assert.deepEqual(refinementOverlap.sets.find(v=>v.name==='FoamLens_transitionFaces').values,[0]);
assert(refinementOverlap.sets.every(v=>v.derived===true));
assert.equal(ms.generatedRefinement(refinementFixture,null,two).concaveAtTransition,null);
assert.equal(ms.generatedRefinement(refinementFixture,'metal',two),null);
assert.equal(ms.generatedRefinement({...refinementFixture,refinementLevelStatus:'unavailable'},null,two),null);
const sameLevel=ms.generatedRefinement({...refinementFixture,files:{'constant/polyMesh/cellLevel':head('cellLevel','labelList')+'2{0}'}},null,two);
assert.equal(sameLevel.transitionCells,0);assert.deepEqual(sameLevel.sets,[]);
for(const invalid of ['1(0)','2(0 -1)','2(0 1) trailing'])assert.throws(()=>ms.generatedRefinement({...refinementFixture,files:{'constant/polyMesh/cellLevel':head('cellLevel','labelList')+invalid}},null,two));
console.log('Native refinement interface topology and concavity overlap PASS');
}


{
 const r={generationUtility:'snappyHexMesh',version:'14',distribution:'Ubuntu',refinementLevelStatus:'captured',nativeQualitySummary:{concaveCells:1,underdeterminedCells:1},qualityStatus:'checks-failed',plannedSnappyStage:'castellated',checkMeshExit:0,files:{'constant/polyMesh/cellLevel':head('cellLevel','labelList')+'2(0 1)'}};
 const nativeSets=[{name:'concaveCells',kind:'cellSet',values:[0]},{name:'underdeterminedCells',kind:'cellSet',values:[1]},{name:'lowWeightFaces',kind:'faceSet',values:[0,6]}];
 const d=ms.generatedRefinement(r,null,two,nativeSets);
 assert.deepEqual(d.defects,{concavity:{total:1,atTransition:1,outsideTransition:0},underdetermined:{total:1,atTransition:1,outsideTransition:0},lowWeight:{total:2,atTransition:1,sameLevel:0,boundary:1}});
 assert.deepEqual(d.levelRows,[{level:0,cells:1,transitionCells:1,concaveCells:1,concaveAtTransition:1,underdeterminedCells:0,underdeterminedAtTransition:0},{level:1,cells:1,transitionCells:1,concaveCells:0,concaveAtTransition:0,underdeterminedCells:1,underdeterminedAtTransition:1}]);
 assert.deepEqual(d.facePairRows,[{levelA:0,levelB:null,faces:5,lowWeightFaces:0},{levelA:0,levelB:1,faces:1,lowWeightFaces:1},{levelA:1,levelB:null,faces:5,lowWeightFaces:1}]);
 assert.deepEqual(d.sets.find(v=>v.name==='FoamLens_underdeterminedAtTransition').values,[1]);
 assert.deepEqual(d.sets.find(v=>v.name==='FoamLens_lowWeightAtTransition').values,[0]);
 assert.deepEqual(d.sets.find(v=>v.name==='FoamLens_lowWeightBoundary').values,[6]);
 assert.equal(d.qualityCertified,false);
 const missing=ms.generatedRefinement(r,null,two,[]);
 assert.equal(missing.defects.concavity,null);assert.equal(missing.defects.underdetermined,null);assert.equal(missing.defects.lowWeight,null);
 assert(missing.levelRows.every(v=>v.concaveCells===null&&v.underdeterminedCells===null));assert(missing.facePairRows.every(v=>v.lowWeightFaces===null));
 for(const sets of [[...nativeSets,nativeSets[0]],[{...nativeSets[0],kind:'faceSet'}],[{...nativeSets[0],values:[0,0]}],[{...nativeSets[1],values:[2]}],[{...nativeSets[2],values:[99]}],[{...nativeSets[0],values:[]}]])assert.throws(()=>ms.generatedRefinement(r,null,two,sets));
 const same=ms.generatedRefinement({...r,files:{'constant/polyMesh/cellLevel':head('cellLevel','labelList')+'2{0}'}},null,two,nativeSets);
 assert.deepEqual(same.defects.lowWeight,{total:2,atTransition:0,sameLevel:1,boundary:1});
 assert.equal(same.defects.concavity.outsideTransition,1);
 const entries=ms.refinementExport(r,d);
 assert.deepEqual(entries.map(v=>v.name),['refinement-defects.json','cell-levels.csv','face-level-pairs.csv','README.txt']);
 const evidence=JSON.parse(entries[0].data);assert.equal(evidence.plannedSnappyStage,'castellated');assert.equal(evidence.qualityCertified,false);
 assert(entries[1].data.includes('0,1,1,1,1,0,0'));
 assert(entries[2].data.includes('0,1,1,1'));
 assert(ms.refinementExport(r,missing)[1].data.includes('0,1,1,,,,'));
 console.log('Native defect distribution, transition/level association and unknown-safe export PASS');
}


{
 const patch='flSurface_001',mesh={...cube,boundary:cube.boundary.replace('wall {',patch+' {')};
 const files=Object.fromEntries(Object.entries(mesh).map(([k,v])=>['constant/polyMesh/'+k,v]));
 const field=value=>'FoamFile { version 2.0; format ascii; class volScalarField; location "0"; object nSurfaceLayers; }\ndimensions [0 0 0 0 0 0 0]; internalField uniform 0; boundaryField { '+patch+' { type fixedValue; value '+value+'; } }';
 const base={schema:'foamlens/native-snappy-mesh/1',generationUtility:'snappyHexMesh',generationExit:0,layerStageEnabled:true,layerFaceFieldStatus:'captured',originalCaseModified:false,meshGenerated:true,files,requestedSurfaceLayers:{[patch]:2},finalSurfaceLayerEvidence:{[patch]:{faces:6}},layerFaceField:field('nonuniform List<scalar> 6 (0 1 2 2 0 2)')};
 const ev=ms.generatedLayerCoverage(base),row=ev.rows[0];assert.deepEqual(row.counts,[2,1,3]);assert.equal(row.fullFaceFraction,.5);assert.equal(row.zeroFaces,2);assert.equal(row.partialFaces,1);assert.equal(ev.areaCoverageVerified,false);assert.equal(ev.solverReady,false);
 assert.equal(ms.generatedLayerCoverage({...base,layerFaceField:field('uniform 2')}).rows[0].fullFaces,6);
 assert.equal(ms.generatedLayerCoverage({...base,layerFaceField:field('uniform 0')}).rows[0].zeroFaces,6);
 assert.equal(ms.generatedLayerCoverage({...base,layerStageEnabled:false}),null);
 assert.equal(ms.generatedLayerCoverage({...base,layerFaceFieldStatus:'unavailable'}),null);
 assert(ms.layerCoverageCsv(ev).includes(patch+',2,6,2,1,3,0.5,2,3'));
 for(const value of ['uniform -1','uniform 3','uniform 1.5','uniform NaN','nonuniform List<scalar> 5 (0 1 2 2 0)','nonuniform List<scalar> 6 (0 1 2 2 0)','nonuniform List<vector> 6 (0 1 2 2 0 2)'])assert.throws(()=>ms.generatedLayerCoverage({...base,layerFaceField:field(value)}));
 for(const mutation of [base.layerFaceField.replace('object nSurfaceLayers','object thickness'),base.layerFaceField.replace('location "0"','location "1"'),base.layerFaceField.replace('[0 0 0 0 0 0 0]','[0 1 0 0 0 0 0]'),base.layerFaceField.replace('fixedValue','zeroGradient'),base.layerFaceField.replace(patch,'other')])assert.throws(()=>ms.generatedLayerCoverage({...base,layerFaceField:mutation}));
 assert.throws(()=>ms.generatedLayerCoverage({...base,finalSurfaceLayerEvidence:{[patch]:{faces:7}}}));
 assert.throws(()=>ms.generatedLayerCoverage({...base,requestedSurfaceLayers:{other:2}}));
 assert.throws(()=>ms.generatedLayerCoverage({...base,originalCaseModified:true}));
 console.log('Native nSurfaceLayers face-count histogram, full/partial/zero and mismatch regression PASS');
}


{
 const patch='flSurface_001',mesh={...cube,boundary:cube.boundary.replace('wall {',patch+' {'),points:cube.points.replaceAll('(1 0 0)','(2 0 0)').replaceAll('(1 1 0)','(2 1 0)').replaceAll('(1 0 1)','(2 0 1)').replaceAll('(1 1 1)','(2 1 1)')};
 const files=Object.fromEntries(Object.entries(mesh).map(([k,v])=>['constant/polyMesh/'+k,v]));
 const field='FoamFile { format ascii; class volScalarField; location "0"; object nSurfaceLayers; }\ndimensions []; internalField uniform 0; boundaryField { '+patch+' { type fixedValue; value nonuniform List<scalar> 6 (1 0 0 0 0 0); } }';
 const base={schema:'foamlens/native-snappy-mesh/1',generationUtility:'snappyHexMesh',generationExit:0,layerStageEnabled:true,layerFaceFieldStatus:'captured',originalCaseModified:false,meshGenerated:true,files,requestedSurfaceLayers:{[patch]:1},layerFaceField:field};
 const ev=ms.generatedLayerCoverage(base),row=ev.rows[0];assert.equal(row.totalAreaM2,10);assert.deepEqual(row.areaByLayersM2,[8,2]);assert.equal(row.fullFaceFraction,1/6);assert.equal(row.fullMeshAreaFraction,.2);assert.equal(ev.areaCoverageVerified,false);assert.equal(ev.qualityCertified,false);
 for(const d of ['[0 1 0 0 0 0 0]','[0]','[length]'])assert.throws(()=>ms.generatedLayerCoverage({...base,layerFaceField:field.replace('[]',d)}));
 assert.throws(()=>ms.generatedLayerCoverage({...base,layerFaceField:field.replace('dimensions [];','')}));
 assert(ms.layerCoverageCsv(ev).includes('final_mesh_area_m2'));
 console.log('Foundation dimensionless [] and nonuniform final mesh face-area coverage PASS');
}


{
 const patch='flSurface_001',mesh={...cube,boundary:cube.boundary.replace('wall {',patch+' {')};
 const files=Object.fromEntries(Object.entries(mesh).map(([k,v])=>['constant/polyMesh/'+k,v]));
 const field=(name,value)=>'FoamFile { format ascii; class volScalarField; location "0"; object '+name+'; }\ndimensions []; internalField uniform 0; boundaryField { '+patch+' { type fixedValue; value '+value+'; } }';
 const base={schema:'foamlens/native-snappy-mesh/1',version:'13',generationUtility:'snappyHexMesh',generationExit:0,layerStageEnabled:true,layerFaceFieldStatus:'captured',originalCaseModified:false,meshGenerated:true,files,requestedSurfaceLayers:{[patch]:1},layerFaceField:field('nSurfaceLayers','nonuniform List<scalar> 6 (1 1 0 0 0 0)'),layerThicknessStatuses:{thickness:'captured',thicknessFraction:'captured'},layerThicknessFields:{thickness:field('thickness','nonuniform List<scalar> 6 (.002 .004 0 0 0 0)'),thicknessFraction:field('thicknessFraction','nonuniform List<scalar> 6 (.5 1 0 0 0 0)')}};
 const ev=ms.generatedLayerThickness(base),t=ev.metrics.thickness.rows[0],f=ev.metrics.thicknessFraction.rows[0];
 assert.equal(t.retainedFaces,2);assert(Math.abs(t.areaWeightedMean-.001)<1e-14);assert(Math.abs(t.retainedAreaWeightedMean-.003)<1e-14);assert.equal(t.min,0);assert.equal(t.max,.004);assert.equal(ev.metrics.thickness.unit,'m');assert.equal(ev.metrics.thicknessFraction.unit,'1');assert.equal(f.retainedAreaWeightedMean,.75);assert.equal(t.positiveWithoutLayers,0);assert.equal(t.zeroWithLayers,0);assert.equal(ev.qualityCertified,false);
 const missing=ms.generatedLayerThickness({...base,layerThicknessStatuses:{thickness:'unavailable',thicknessFraction:'captured'}});assert.equal(missing.metrics.thickness.rows,null);assert.equal(missing.metrics.thicknessFraction.status,'captured');
 for(const bad of [field('wrong','uniform 0'),field('thickness','uniform -1'),field('thickness','nonuniform List<scalar> 5 (0 0 0 0 0)'),field('thickness','uniform 0').replace('location "0"','location "1"')]){
  const rejected=ms.generatedLayerThickness({...base,layerThicknessFields:{...base.layerThicknessFields,thickness:bad}});assert.equal(rejected.metrics.thickness.status,'rejected');assert.equal(rejected.metrics.thicknessFraction.status,'captured');
 }
 const discrepancy=ms.generatedLayerThickness({...base,layerThicknessFields:{...base.layerThicknessFields,thickness:field('thickness','uniform .002')}});assert.equal(discrepancy.metrics.thickness.rows[0].positiveWithoutLayers,4);
 const zero=ms.generatedLayerThickness({...base,layerFaceField:field('nSurfaceLayers','uniform 0'),layerThicknessFields:{thickness:field('thickness','uniform 0'),thicknessFraction:field('thicknessFraction','uniform 0')}});assert.equal(zero.metrics.thickness.rows[0].retainedAreaWeightedMean,null);assert.equal(zero.metrics.thickness.rows[0].areaWeightedMean,0);
 assert(ms.layerThicknessCsv(ev).includes('thickness,m,captured'));assert.throws(()=>ms.generatedLayerThickness({...base,version:'OpenCFD'}));assert.equal(ms.generatedLayerThickness({...base,layerStageEnabled:false}),null);
 // Native patch-local order must never be confused with global face IDs.
 const mounted=ms.fromNativeReport(base);
 const missingFaces=ms.generatedLayerMetric(base,'missingLayers','',mounted);
 assert.deepEqual(missingFaces.values.map(r=>r.value),[0,0,1,1,1,1]);
 assert.equal(missingFaces.missing,4);assert.equal(missingFaces.qualityCertified,false);
 assert.equal(missingFaces.solverReady,false);assert.equal(missingFaces.sourceBindingVerified,true);
 const thickness=ms.generatedLayerMetric(base,'thickness',patch);
 assert.equal(thickness.unit,'m');assert.equal(thickness.conflicts,0);
 assert.deepEqual(ms.metricThreshold(thickness,.002,.004).map(r=>r.id),[0,1]);
 assert.equal(ms.generatedLayerMetric({...base,version:'14'},'thicknessFraction').values[0].value,.5);
 assert.equal(ms.generatedLayerMetric({...base,layerThicknessFields:{thickness:field('thickness','uniform .002')}},'thickness').conflicts,4);
 const other='flSurface_002';
 const split={...base,requestedSurfaceLayers:{[patch]:1,[other]:2},files:{...files,'constant/polyMesh/boundary':head('boundary','polyBoundaryMesh')+'2('+patch+' { type wall; nFaces 2; startFace 0; } '+other+' { type wall; nFaces 4; startFace 2; })'},
  layerFaceField:field('nSurfaceLayers','uniform 1').replace(/ } }$/,' } '+other+' { type fixedValue; value nonuniform List<scalar> 4 (2 0 1 2); } }')};
 const q2=ms.generatedLayerMetric(split,'missingLayers',other);
 assert.deepEqual(q2.values.map(r=>[r.id,r.localFace,r.value]),[[2,0,0],[3,1,2],[4,2,1],[5,3,0]]);
 const selected=ms.metricThreshold(q2,1,2);
 assert.equal(ms.layerMetricCsv(selected).trim().split('\n').length,3);
 assert(ms.layerMetricCsv(selected).includes('3,flSurface_002,1,2,0,2,0'));
 const map=ms.qualityMap(ms.fromNativeReport(split),q2,selected);
 assert.deepEqual(ms.qualityFacePolygons(ms.fromNativeReport(split),map,'faceSet').map(v=>v.id).sort(),[3,4]);
 assert.throws(()=>ms.generatedLayerMetric({...base},'nSurfaceLayers','',mounted),/snapshot/);
 assert.throws(()=>ms.generatedLayerMetric(base,'nSurfaceLayers','bogus'));
 assert.throws(()=>ms.generatedLayerMetric(base,'unknown'));
 assert.throws(()=>ms.generatedLayerMetric({...base,version:'OpenCFD'},'thickness'));
 assert.throws(()=>ms.generatedLayerMetric({...base,layerStageEnabled:false},'missingLayers'));
 assert.throws(()=>ms.generatedLayerMetric({...base,layerThicknessStatuses:{}},'thickness'));
 assert.throws(()=>ms.generatedLayerMetric({...base,finalSurfaceLayerEvidence:{[patch]:{faces:5}}},'nSurfaceLayers'));
 assert.throws(()=>ms.generatedLayerMetric({...base,layerFaceField:field('nSurfaceLayers','uniform 2')},'nSurfaceLayers'));
 assert.throws(()=>ms.generatedLayerMetric({...base,layerThicknessFields:{thickness:field('thickness','uniform -1')}},'thickness'));
 assert(src.includes('msLayerMapPatch')&&src.includes("name:'layer-faces.csv'"));
 console.log('Layer metrics by patch, global face IDs, full export and rejected stale or malformed evidence PASS');
 console.log('Native thickness/fraction independent provenance, retained area weighting and missing/rejected fields PASS');
}
