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
const nativeQualityMesh={cells:[[],[]],points:[[0,0,0],[1,0,0],[0,1,0]],faces:[[0,1,2],[0,1,2],[0,1,2]],neighbour:[1],patches:[{name:'wall',start:1,count:2}]};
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


async function stagingAndCancellationRegression(src,assert,digest,encode){
 const begin=src.indexOf('async function flVerifyMeshStaging('),end=src.indexOf('function flWslPreview(',begin);
 const verify=new Function(src.slice(begin,end)+';return flVerifyMeshStaging')();
 const hex=async b=>Array.from(new Uint8Array(await digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 const make=async (files,other={})=>({stagingIsolated:true,stagingVerified:true,stagingChallengeVerified:true,stagingVerification:'wsl-sha256-before-host-sha256-after',stagingControlDict:'control\n',dictionary:'block\n',expectedRegionInput:null,snappyDictionary:null,surfaceFeaturesDictionary:null,...other,
  stagingInputs:await Promise.all(Object.entries(files).map(async([path,value])=>{const bytes=typeof value==='string'?encode(value):value;return{path,bytes:bytes.byteLength,sha256:await hex(bytes)}}))});
 const baseFiles={'system/controlDict':'control\n','system/blockMeshDict':'block\n'},base=await make(baseFiles);
 const run=(r,o={})=>verify(r,o,digest,encode);
 assert.equal(await run(base),true);
 for(const change of [{stagingVerified:false},{stagingChallengeVerified:false},{stagingChallengeVerified:undefined},{stagingVerification:'host-only'},{dictionary:'different\n'},{stagingControlDict:'wrong\n'},{expectedRegionInput:'metal\n'},{stagingInputs:base.stagingInputs.slice(1)},{stagingInputs:[...base.stagingInputs,base.stagingInputs[0]]},{stagingInputs:[...base.stagingInputs,{path:'unexpected',bytes:1,sha256:'0'.repeat(64)}]},{stagingInputs:base.stagingInputs.map(e=>({...e,sha256:'f'.repeat(64)}))}]){
  await assert.rejects(()=>run({...base,...change}));
 }
 const stl=Uint8Array.from([1,2,3,4]),file='constant/geometry/surface_001.stl',snappyFiles={...baseFiles,'system/snappyHexMeshDict':'snappy\n',[file]:stl,'system/surfaceFeaturesDict':'features\n'};
 const snappy=await make(snappyFiles,{snappyDictionary:'snappy\n',surfaceFeaturesDictionary:'features\n'});
 const opts={surfaces:[{file:'surface_001.stl',bytes:stl}],explicitFeatures:true};
 assert.equal(await run(snappy,opts),true);
 await assert.rejects(()=>run(snappy,{...opts,surfaces:[{file:'surface_001.stl',bytes:Uint8Array.from([1,2,3,9])}]}));
 await assert.rejects(()=>run(snappy,{...opts,explicitFeatures:false}));
 await assert.rejects(()=>run(snappy,{...opts,surfaces:[{file:'surface_002.stl',bytes:stl}]}));
 const gmsh=await make({'system/controlDict':'control\n','source.msh':'msh\n','expected-regions.txt':'metal\nmold\n'},{expectedRegionInput:'metal\nmold\n'});
 assert.equal(await run(gmsh,{msh:'msh\n',split:true}),true);
 await assert.rejects(()=>run(gmsh,{msh:'different\n',split:true}));
 await assert.rejects(()=>run(gmsh,{msh:'msh\n',split:false}));
 const hostOnly=await make({...baseFiles,'native-quality-src/Make/files':'opaque host-attested source'});
 assert.equal(await run(hostOnly),true);
 const a=src.indexOf('function flMeshRequestDeadline('),b=src.indexOf('function flSetEntries(',a);
 const listeners=new Set(),sent=[],bridge={postMessage:m=>sent.push(m),addEventListener:(n,f)=>listeners.add(f),removeEventListener:(n,f)=>listeners.delete(f)};
 const timers=[];const api=new Function('window','setTimeout','clearTimeout',src.slice(a,b)+';return flMeshNativeRequest')({chrome:{webview:bridge}},(fn,ms)=>{timers.push({fn,ms});return timers.length},()=>{});
 const dispatch=(taskId,data)=>{for(const f of [...listeners])f({data:{type:'nativeReply',requestId:taskId,ok:true,data}})};
 const x=api('runCartesianMesh',{}),xId=sent.at(-1).requestId;assert.equal(x.cancelled(),false);
 const rejection=assert.rejects(()=>x.promise,/cancelled/);x.cancel();x.cancel();assert.equal(x.cancelled(),true);
 assert.equal(sent.filter(v=>v.type==='cancelOperation').length,1);assert.equal(listeners.size,0);await rejection;dispatch(xId,{ok:true});assert.equal(listeners.size,0);
 const y=api('runCartesianMesh',{}),yId=sent.at(-1).requestId;dispatch(yId,{ok:true});assert.deepEqual(await y.promise,{ok:true});
 y.cancel();assert.equal(y.cancelled(),true);assert.equal(sent.filter(v=>v.type==='cancelOperation').length,1);
 for(const [type,payload,ms] of [['runCartesianMesh',{snappy:{}},1205000],['runCartesianMesh',{splitRegions:true},2765000],['runGmshMesh',{},685000],['probeFoamMeshEnvironment',{},60000]]){const z=api(type,payload);assert.equal(timers.at(-1).ms,ms);const denied=assert.rejects(z.promise,/timed out/);timers.at(-1).fn();await denied;assert.equal(listeners.size,0)}
}

stagingAndCancellationRegression(src,assert,require('node:crypto').webcrypto.subtle.digest.bind(require('node:crypto').webcrypto.subtle),s=>new TextEncoder().encode(s)).then(()=>console.log('Independent staged bytes and late-success cancellation PASS')).catch(e=>{console.error(e);process.exitCode=1});

{
 const a=src.indexOf('/* FOAMLENS_BLOCKMESH_DESIGN_CORE_START */'),b=src.indexOf('/* FOAMLENS_BLOCKMESH_DESIGN_CORE_END */');
 const c=src.indexOf('function flCartesianPlanMatches('),d=src.indexOf('async function flVerifyMeshStaging(',c);
 const api=new Function(src.slice(a,b)+src.slice(c,d)+';return {plan:cmbPlan,dict:cmbDictionary,verify:flVerifyRequestedMeshPlan,match:flCartesianPlanMatches}')();
 const p=api.plan({axes:['0\n0.1 2 1\n0.3 4 1','-0.05\n0 3 1','0\n0.01 5 2'],patches:['xMin','xMax','yMin','yMax','zMin','zMax'],zones:'0 0 0 metal\n1 0 0 mold'});
 const expected=api.dict(p),actual=expected.replace('// Cartesian plan only; review and run in a new case.','').replaceAll('0.1','0.10000000000000001').replaceAll('\n','\r\n');
 const receipt={splitRequested:true,dictionary:actual,expectedRegionInput:'mold\nmetal\n'},opts={dictionary:expected,regionNames:['metal','mold']};
 assert(api.verify(receipt,opts));
 for(const bad of [
  {...receipt,dictionary:actual.replace('0.10000000000000001','0.2')},
  {...receipt,dictionary:actual.replace('metal','mold')},
  {...receipt,dictionary:actual.replace('simpleGrading (1 1 2)','simpleGrading (1 1 3)')},
  {...receipt,dictionary:actual+' #include "other"'},
  {...receipt,expectedRegionInput:'metal\nmetal\n'},
  {...receipt,expectedRegionInput:'metal\nother\n'},
  {...receipt,expectedRegionInput:'metal\nmold'},
  {...receipt,splitRequested:false}
 ])assert.throws(()=>api.verify(bad,opts));
 assert(api.verify({splitRequested:false,dictionary:actual,expectedRegionInput:null},{dictionary:expected}));
 assert(api.verify({splitRequested:true,expectedRegionInput:'fl_3_1\nfl_3_2\n'},{regionNames:['fl_3_2','fl_3_1']}));
 assert.throws(()=>api.verify({splitRequested:true,expectedRegionInput:'fl_3_1\nfl_3_3\n'},{regionNames:['fl_3_1','fl_3_2']}));
 assert(src.includes('flVerifyRequestedMeshPlan(r,{dictionary:cmbDictionary(p)'));
 assert(src.includes('flVerifyRequestedMeshPlan(report,{regionNames:splitRegions?canonical.mapping'));
 console.log('Requested Cartesian geometry, grading, named zones and exact Gmsh region inventory independently bound PASS');
}

{
 const a=src.indexOf('function flVerifyMeshOutputReceipt('),b=src.indexOf('async function flVerifyMeshStaging(',a);
 const verify=new Function(src.slice(a,b)+';return flVerifyMeshOutputReceipt')();
 const files=Object.fromEntries(['points','faces','owner','neighbour','boundary'].map(n=>['constant/polyMesh/'+n,'synthetic '+n]));
 const base={meshGenerated:true,generationExit:0,version:'14',requestedVersion:'14',plannedCells:3,splitRequested:false,files,regions:{}};
 assert.equal(verify(base),true);
 const split={...base,splitRequested:true,splitExit:0,files:{},regions:{metal:{expectedCells:1,files},mold:{expectedCells:2,files}}};
 const expected={metal:1,mold:2};
 assert.equal(verify(split,expected),true);
 for(const bad of [
  {...split,regions:{metal:split.regions.metal}},
  {...split,regions:{metal:split.regions.metal,other:split.regions.mold}},
  {...split,regions:{metal:{expectedCells:2,files},mold:{expectedCells:1,files}}},
  {...split,regions:{...split.regions,mold:{expectedCells:2,files:{'constant/polyMesh/points':'partial'}}}},
  {...split,splitError:'transfer limit'},
  {...split,files},
  {...split,splitExit:1},
  {...split,version:'13'}
 ])assert.throws(()=>verify(bad,expected));
 assert.throws(()=>verify(split,{metal:1,mold:1}));
 assert.throws(()=>verify({...base,files:{'constant/polyMesh/points':'partial'}}));
 assert.throws(()=>verify({...base,exportError:'transfer limit'}));
 assert.throws(()=>verify({...base,meshGenerated:false,generationExit:1}));
 assert.throws(()=>verify({...base,regions:split.regions}));
 assert.throws(()=>verify({...base,version:'13'}));
 assert.equal(verify({...split,splitError:'transfer limit',regions:{}},expected),true);
 assert.equal(verify({...split,splitExit:1,files,regions:{}},expected),true);
 assert.equal(verify({...base,exportError:'transfer limit',files:{}}),true);
 assert.equal(verify({...base,meshGenerated:false,generationExit:1,files:{}}),true);
 assert.deepEqual(normalized.regionCells,{fl_3_101:1,fl_3_102:1});
 assert.equal(Object.values(normalized41.regionCells).reduce((a,b)=>a+b,0),normalized41.volumes);
 assert(src.includes('flNativeTopologyReceipt(r,payload.splitRegions===true?p.zoneCells:null'));
 assert(src.includes('flNativeTopologyReceipt(report,splitRegions?canonical.regionCells:null'));
 console.log('Independent split-output region identity, counts, completeness and diagnostic fallback PASS');
}


(async()=>{
 const a=src.indexOf('function flVerifyMeshOutputReceipt('),b=src.indexOf('async function flVerifyMeshStaging(',a);
 const api=new Function('msCore',src.slice(a,b)+';return {verify:flVerifyNativeMeshTopology,receipt:flVerifyMeshOutputReceipt}')(ms);
 const files=Object.fromEntries(Object.entries(cube).map(([k,v])=>['constant/polyMesh/'+k,v]));
 const base={schema:'foamlens/native-cartesian-mesh/1',originalCaseModified:false,meshGenerated:true,generationExit:0,version:'14',requestedVersion:'14',plannedCells:1,splitRequested:false,files,regions:{}};
 const opts={yieldFrame:async()=>{}};
 const good=await api.verify(base,null,opts);
 assert.equal(good.status,'verified');assert.equal(good.totalCells,1);assert.deepEqual(good.regions,[{region:null,cells:1,faces:6,points:8,internalFaces:0,closedOrientedCells:1}]);assert.equal(good.qualityCertified,false);
 // Same valid metadata but actual owner/neighbour topology contradicts it.
 const wrong={...base,plannedCells:2};assert(api.receipt(wrong));await assert.rejects(()=>api.verify(wrong,null,opts),/cell count/);
 const malformed={...base,files:{...files,'constant/polyMesh/faces':files['constant/polyMesh/faces'].replace('4(0 3 2 1)','4(0 3 2 9)')}};
 assert(api.receipt(malformed));await assert.rejects(()=>api.verify(malformed,null,opts));
 const split={...base,plannedCells:2,splitRequested:true,splitExit:0,files:{},regions:{metal:{expectedCells:1,files},mold:{expectedCells:1,files}}},expected={metal:1,mold:1};
 const valid=await api.verify(split,expected,opts);assert.equal(valid.totalCells,2);assert.deepEqual(valid.regions.map(r=>r.region),['metal','mold']);
 const bad={...split,plannedCells:3,regions:{...split.regions,mold:{expectedCells:2,files}}};
 assert(api.receipt(bad,{metal:1,mold:2}));await assert.rejects(()=>api.verify(bad,{metal:1,mold:2},opts),/cell count/);
 let yields=0,parsed=0;
 await assert.rejects(()=>api.verify(split,expected,{yieldFrame:async()=>{yields++},cancelled:()=>yields===2,parse:(r,n)=>{parsed++;return ms.fromNativeReport(r,n)}}),/cancelled/);
 assert.equal(parsed,1);
 assert.equal((await api.verify({...base,meshGenerated:false,generationExit:1,files:{}},null,opts)).status,'not-generated');
 assert.equal((await api.verify({...base,exportError:'transfer',files:{}},null,opts)).status,'not-transferred');
 const snappy=await api.verify({...base,schema:'foamlens/native-snappy-mesh/1',plannedCells:100},null,opts);
 assert.equal(snappy.totalCells,1);assert.equal(snappy.qualityCertified,false);
 assert(src.includes('r.topologyReceipt=await flNativeTopologyReceipt'));assert(src.includes('report.topologyReceipt=await flNativeTopologyReceipt'));
 console.log('Actual polyMesh parse, per-region count, non-substitution and cancellation PASS');
})().catch(e=>{console.error(e);process.exitCode=1});


(async()=>{
 const a=src.indexOf('function flVerifyMeshOutputReceipt('),b=src.indexOf('async function flVerifyMeshStaging(',a);
 const api=new Function('msCore',src.slice(a,b)+';return {verify:flNativeTopologyReceipt,kind:flNativeExportKind,entries:flNativeTopologyDiagnosticEntries}')(ms);
 const files=Object.fromEntries(Object.entries(cube).map(([k,v])=>['constant/polyMesh/'+k,v]));
 const base={schema:'foamlens/native-cartesian-mesh/1',generationUtility:'blockMesh',checkMeshExit:0,qualityStatus:'mesh-ok-reported',originalCaseModified:false,meshGenerated:true,generationExit:0,version:'14',requestedVersion:'14',plannedCells:1,splitRequested:false,files,regions:{}};
 const options={yieldFrame:async()=>{}};
 const open={...base,files:{...files,'constant/polyMesh/faces':head('faces','faceList')+'1(4(0 1 2 3))','constant/polyMesh/owner':head('owner','labelList')+'1(0)','constant/polyMesh/boundary':head('boundary','polyBoundaryMesh')+'1(wall {type wall; nFaces 1; startFace 0;})'}};
 const openReceipt=await api.verify(open,null,options);assert.equal(openReceipt.status,'rejected');assert.match(openReceipt.reason,/fewer than four faces/);
 const good={...base,topologyReceipt:await api.verify(base,null,options)};assert.equal(api.kind(good),'mesh');assert.deepEqual(api.entries(good),[]);
 const bad={...base,plannedCells:2};bad.topologyReceipt=await api.verify(bad,null,options);
 assert.equal(bad.topologyReceipt.status,'rejected');assert.equal(bad.topologyReceipt.totalCells,null);assert.equal(bad.topologyReceipt.qualityCertified,false);assert.equal(api.kind(bad),'diagnostic');assert.equal(api.entries(bad)[0].name,'DIAGNOSTIC_ONLY.txt');assert.equal(bad.files,files);
 const split={...base,plannedCells:2,splitRequested:true,splitExit:0,files:{},regions:{metal:{expectedCells:1,files,checkMeshLog:'metal log'},mold:{expectedCells:1,files:{},checkMeshLog:'mold log'}}};split.topologyReceipt=await api.verify(split,{metal:1,mold:1},options);
 assert.equal(split.topologyReceipt.status,'rejected');assert.deepEqual(api.entries(split).map(x=>x.name),['DIAGNOSTIC_ONLY.txt','diagnostics/metal/checkMesh.log','diagnostics/mold/checkMesh.log']);
 const fallback={...base,splitRequested:true,splitExit:1,topologyReceipt:{status:'verified'}};assert.equal(api.kind(fallback),'diagnostic');
 assert.equal(api.kind({...good,generationUtility:'snappyHexMesh'}),'diagnostic');
 await assert.rejects(()=>api.verify(base,null,{...options,cancelled:()=>true}),/cancelled/);
 assert(src.includes('if(flHasNativeMesh(nativeReport)){for(const'));assert(src.includes('if(flHasNativeMesh(native.report)){for(const'));
 console.log('Rejected native output remains diagnostic-only, logs retained, cancellation propagates PASS');
})().catch(e=>{console.error(e);process.exitCode=1});


{
 const rev={...m,faces:m.faces.map(v=>v.slice().reverse())};
 const good=ms.patchMatch(m,'wall',rev,'wall');assert.equal(good.matched,6);assert.equal(good.opposite,6);assert.equal(good.conformalGeometryReported,true);assert.equal(good.interfaceVerified,false);
 const same=ms.patchMatch(m,'wall',m,'wall');assert.equal(same.sameWinding,6);assert.equal(same.conformalGeometryReported,false);
 const cycle={...rev,faces:rev.faces.map(v=>v.slice(2).concat(v.slice(0,2)))};
 assert.equal(ms.patchMatch(m,'wall',cycle,'wall').conformalGeometryReported,true);
 const scrambled={...rev,faces:rev.faces.map((v,i)=>i===0?[v[0],v[2],v[1],v[3]]:v)};
 const wrong=ms.patchMatch(m,'wall',scrambled,'wall');assert.equal(wrong.matched,5);assert.equal(wrong.conformalGeometryReported,false);assert(wrong.invalidB===1||wrong.nonCyclicPairs===1);
 const dup={...rev,points:rev.points.map((p,i)=>i===1?rev.points[0]:p)};assert.equal(ms.patchMatch(m,'wall',dup,'wall').conformalGeometryReported,false);
 const a=src.indexOf('function flNativeExportKind('),b=src.indexOf('function flNativeTopologyDiagnosticEntries(',a);
 const kind=new Function(src.slice(a,b)+';return flNativeExportKind')();
 const base={topologyReceipt:{status:'verified'},checkMeshExit:0,qualityStatus:'mesh-ok-reported',splitRequested:false,generationUtility:'blockMesh'};
 assert.equal(kind(base),'mesh');for(const status of ['checks-failed','undetermined','not-run','command-failed',undefined])assert.equal(kind({...base,qualityStatus:status}),'diagnostic');
 assert.equal(kind({...base,checkMeshExit:1}),'diagnostic');assert.equal(kind({...base,checkMeshExit:null}),'diagnostic');
 const ok={checkMeshExit:0,qualityStatus:'mesh-ok-reported'},split={...base,splitRequested:true,splitExit:0,regions:{metal:ok,mold:ok}};
 assert.equal(kind(split),'mesh');assert.equal(kind({...split,regions:{metal:ok,mold:{...ok,qualityStatus:'checks-failed'}}}),'diagnostic');assert.equal(kind({...split,regions:{metal:ok,mold:{}}}),'diagnostic');assert.equal(kind({...split,regions:{metal:ok}}),'diagnostic');
 console.log('Cyclic face correspondence, opposite normals and independent all-region quality export PASS');
}

// Synthetic field/mesh association: covers zero, partial and full layers,
// actual final boundary areas and malformed/mismatched fields. Native CI
// separately validates the production field from Foundation 13 and 14.
{
 const files=Object.fromEntries(Object.entries({...cube,boundary:cube.boundary.replace('1(wall {','1(flSurface_001 {')}).map(([k,v])=>['constant/polyMesh/'+k,v]));
 const layerFaceField='FoamFile { format ascii; class volScalarField; location "0"; object nSurfaceLayers; } dimensions []; internalField uniform 0; boundaryField { flSurface_001 { type fixedValue; value nonuniform List<scalar> 6 (0 1 2 2 1 0); } }';
 const report={schema:'foamlens/native-snappy-mesh/1',generationUtility:'snappyHexMesh',generationExit:0,originalCaseModified:false,meshGenerated:true,version:'14',files,requestedSurfaceLayers:{flSurface_001:2},layerStageEnabled:true,layerFaceFieldStatus:'captured',layerFaceField};
 const v=ms.generatedLayerCoverage(report),q=v.rows[0];
 assert.deepEqual(q.counts,[2,2,2]);assert.equal(q.fullFaceFraction,1/3);assert.equal(q.fullMeshAreaFraction,1/3);
 assert.equal(q.totalAreaM2,6);assert.equal(v.solverReady,false);
 assert.equal(ms.layerCoverageCsv(v).trim().split('\n').length,4);
 for(const field of [layerFaceField.replace('6 (0','5 (0'),layerFaceField.replace('2 2','3 2'),layerFaceField.replace('nSurfaceLayers','thickness'),layerFaceField.replace('dimensions []','dimensions [0 1 0 0 0 0 0]')])assert.throws(()=>ms.generatedLayerCoverage({...report,layerFaceField:field}));
 assert.equal(ms.generatedLayerCoverage({...report,layerFaceFieldStatus:'unavailable'}),null);
 console.log('Native final wall layer coverage, actual areas and invalid field rejection PASS');
}

{
 const report={generationUtility:'snappyHexMesh',refinementLevelStatus:'captured',files:{'constant/polyMesh/cellLevel':head('cellLevel','labelList')+'2(0 1)'}};
 const d=ms.generatedRefinement(report,null,two,[{name:'concaveCells',kind:'cellSet',values:[0]},{name:'lowWeightFaces',kind:'faceSet',values:[0,1]}]);
 assert.deepEqual(d.levels,{0:1,1:1});assert.equal(d.transitionFaces,1);assert.equal(d.transitionCells,2);
 assert.equal(d.concaveAtTransition,1);assert.equal(d.concaveCells,1);assert.deepEqual(d.defects.lowWeight,{total:2,atTransition:1,sameLevel:0,boundary:1});
 assert.deepEqual(d.sets.find(v=>v.name==='FoamLens_transitionFaces').values,[0]);assert(d.sets.every(v=>v.derived===true));
 assert.equal(ms.generatedRefinement(report,null,two).concaveAtTransition,null);
 assert.equal(ms.generatedRefinement(report,'metal',two),null);
 assert.equal(ms.generatedRefinement({...report,refinementLevelStatus:'unavailable'},null,two),null);
 const same=ms.generatedRefinement({...report,files:{'constant/polyMesh/cellLevel':head('cellLevel','labelList')+'2{0}'}},null,two);
 assert.equal(same.transitionFaces,0);
 for(const invalid of ['1(0)','2(0 -1)','2(0 1) trailing'])assert.throws(()=>ms.generatedRefinement({...report,files:{'constant/polyMesh/cellLevel':head('cellLevel','labelList')+invalid}},null,two));
 assert.throws(()=>ms.generatedRefinement(report,null,two,[{name:'concaveCells',kind:'cellSet',values:[0,0]}]));
 console.log('Native cellLevel transition localization and explicitly derived defect sets PASS');
}

{
 const points=[[2,1,0],[1,1,0],[1,2,0],[0,2,0],[0,0,0],[2,0,0]];
 for(const offset of [0,1e6,1e12]){
  const shifted=points.map(p=>p.map(x=>x+offset));
  for(const order of [[0,1,2,3,4,5],[5,4,3,2,1,0]]){
   const geo=ms.faceGeometry({points:shifted,faces:[order]},0);
   assert.equal(geo.area_m2,3);
   const expected=offset+5/6;
   assert(Math.abs(geo.centroid_m[0]-expected)<=Math.max(1e-12,Math.abs(offset)*Number.EPSILON));
   assert(Math.abs(geo.centroid_m[1]-expected)<=Math.max(1e-12,Math.abs(offset)*Number.EPSILON));
   assert.equal(geo.centroid_m[2],offset);
  }
 }
 assert.equal(ms.verifyCellShells(m),1);
 assert.equal(ms.verifyCellShells(two),2);
 assert.throws(()=>ms.verifyCellShells({...m,cells:[[0]]}),/fewer than four/);
 assert.throws(()=>ms.verifyCellShells({...m,cells:[[0,1,2,3,4]]}),/open shell/);
 assert.throws(()=>ms.verifyCellShells(reverse),/inconsistent oriented edge/);
 const disconnected={points:[...m.points,...m.points.map(p=>p.map(x=>x+2))],faces:[...m.faces,...m.faces.map(f=>f.map(i=>i+8))],owner:Array(12).fill(0),neighbour:[],cells:[Array.from({length:12},(_,i)=>i)]};
 assert.throws(()=>ms.verifyCellShells(disconnected),/disconnected shell/);
 console.log('Signed concave face centroid and closed connected oriented cell-shell gate PASS');
}
