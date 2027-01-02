'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert');
const script=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','frontend','v24-cad-surface-inspector.js'),'utf8');
new Function(script);
const start=script.indexOf('/* FOAMLENS_CAD_CORE_START */'),end=script.indexOf('/* FOAMLENS_CAD_CORE_END */',start);
assert(start>=0&&end>start,'CAD parser testable core must be present');
const {parseStl,parseObj,summary,exportAsciiStl,unitScale}=
  new Function(script.slice(start,end)+';return{parseStl:cgParseStl,parseObj:cgParseObj,summary:cgSummary,exportAsciiStl:cgMakeAsciiStl,unitScale:cgUnitScale}')();

const tri=parseObj('v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n','test.obj');
assert.strictEqual(tri.triangles.length,1);
const triangleSummary=summary(tri.triangles);
assert.strictEqual(triangleSummary.boundaryEdges,3);
assert.strictEqual(triangleSummary.closedWinding,false);
assert.strictEqual(triangleSummary.area,.5);
assert.strictEqual(triangleSummary.enclosedVolumeEstimate,null);

const tet=[
'v 0 0 0','v 1 0 0','v 0 1 0','v 0 0 1',
'o shell-a','f 1 3 2','f 1 2 4','f 1 4 3','f 2 3 4'
].join('\n');
const obj=parseObj(tet,'tetra.obj'),metrics=summary(obj.triangles);
assert.deepStrictEqual(metrics.parts,[{name:'shell-a',count:4}]);
assert.strictEqual(metrics.boundaryEdges,0);
assert.strictEqual(metrics.nonManifoldEdges,0);
assert.strictEqual(metrics.orientationConflicts,0);
assert.strictEqual(metrics.closedWinding,true);
assert(Math.abs(metrics.enclosedVolumeEstimate-1/6)<1e-12,'enclosed volume is an estimate for a known tetrahedron');
assert.deepStrictEqual(metrics.bounds.size,[1,1,1]);

const reversed=parseObj(tet.replace('f 2 3 4','f 2 4 3'));
assert(summary(reversed.triangles).orientationConflicts>0,'reversed winding is detected');
assert.strictEqual(summary(reversed.triangles).enclosedVolumeEstimate,null,'no volume claims from inconsistent winding');

const twoParts=parseObj('v 0 0 0\nv 1 0 0\nv 0 1 0\no metal\nf 1 2 3\ng mold\nf -3 -2 -1','multi.obj');
assert.deepStrictEqual(summary(twoParts.triangles).parts.map(p=>p.name),['metal','mold']);
assert.throws(()=>parseObj('v 0 0 0\nf 1 1 4'),/outside vertex/);
assert.throws(()=>parseObj('v 0 0 0\nv 1 0 0\nv 0 1 0\nf 0 1 2'),/Invalid OBJ face/);
assert.throws(()=>parseObj('v NaN 0 0\nf 1 1 1'),/Non-finite/);
const {numeric:cadNumeric}=new Function(script.slice(start,end)+
  ';return {numeric:cgNumber}')();
for(const bad of [null,undefined,false,true,'',' ','0x10','0b11','0o7','Infinity','1e999']){
  assert.throws(()=>cadNumeric(bad),/Non-finite geometry coordinate/,
    'CAD coordinate must come from actual finite decimal/scientific source: '+String(bad));
}
assert.equal(cadNumeric(0),0);
assert.equal(cadNumeric('-2.5e-3'),-0.0025);
assert.throws(()=>parseObj('v 0x10 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3'),/Non-finite/);
assert.throws(()=>parseObj('v 0b10 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3'),/Non-finite/);
assert.equal(parseObj('v 0 0 0\nv 1e-3 0 0\nv 0 1 0\nf 1 2 3').triangles.length,1);

assert.throws(()=>parseObj('v 0 0 0\nv 1 0 0\nv 0 1 0'),/no supported polygon/);

const stl=exportAsciiStl(tri.triangles,'triangle',.001);
const result=parseStl(new TextEncoder().encode(stl).buffer,'test.stl');
assert.strictEqual(result.format,'ascii-stl');
assert.strictEqual(result.triangles.length,1);
assert(Math.abs(result.triangles[0].vertices[1][0]-.001)<1e-12);
assert.throws(()=>parseStl(new TextEncoder().encode('not a mesh').buffer),/too short|Invalid/);
assert.throws(()=>parseStl(new TextEncoder().encode('solid s\n facet normal 0 0 1\nendfacet\nendsolid s').buffer),/exactly three/);

// A binary STL's 80-byte header can legitimately start with "solid".
const binary=new ArrayBuffer(84+50),b=new Uint8Array(binary),dv=new DataView(binary);
b.set(Buffer.from('solid binary header'));dv.setUint32(80,1,true);
[[0,0,0],[1,0,0],[0,1,0]].forEach((p,k)=>p.forEach((v,j)=>dv.setFloat32(84+12+k*12+j*4,v,true)));
const parsedBinary=parseStl(binary,'binary.stl');
assert.strictEqual(parsedBinary.format,'binary-stl');
assert.strictEqual(parsedBinary.triangles.length,1);
assert.strictEqual(summary(parsedBinary.triangles).area,.5);
dv.setFloat32(84+12,Number.NaN,true);
assert.throws(()=>parseStl(binary),/Non-finite/);
assert.strictEqual(unitScale('mm'),.001);
assert.strictEqual(unitScale('m'),1);
assert.strictEqual(unitScale('in'),.0254);
assert.strictEqual(unitScale('unknown'),null,'Never guess STL/OBJ units');
assert.throws(()=>exportAsciiStl(tri.triangles,'unconfirmed',0),/Explicit positive/);
assert(!script.includes('constant/triSurface'),'Do not silently assume an OpenFOAM distribution path');
for(const s of ['data-cg-part','data-cg-unit','partsVisible','partSummaries','unit:\'unknown\'','id="cgFiles"','id="cgCanvas"','data-cg-view="top"','cgUnitWarning','cgUnitScale','sourceUnitConfirmedByUser','openFoamCaseMutated:false','FOAMLENS_CAD_CORE_END'])
  assert(script.includes(s),'CAD provenance/UI contract missing '+s);

// Batch export is an actual standalone, offline ZIP of per-region binary STL surfaces.
const {binaryStl,batchRegions,storeZip,crc32}=
 new Function(script.slice(start,end)+
   ';return {binaryStl:cgBinaryStl,batchRegions:cgVisibleRegionBatch,storeZip:cgStoreZip,crc32:cgCrc32}')();
assert.equal(crc32(new TextEncoder().encode('123456789')),0xcbf43926,'ZIP CRC-32 canonical check');
const metal=parseObj('v 0 0 0\nv 1000 0 0\nv 0 1000 0\ng metal\nf 1 2 3','metal.obj'),
 mold=parseObj('v 0 0 0\nv 100 0 0\nv 0 100 0\ng mold\nf 1 2 3','mold.obj'),
 disabled=parseObj('v 0 0 0\nv 1 0 0\nv 0 1 0\ng hidden\nf 1 2 3','hidden.obj');
const models=[
 {name:'metal.obj',format:'obj-surface',bytes:47,triangles:metal.triangles,
  partsVisible:new Map([['metal',true]]),unit:'mm',visible:true},
 {name:'mold.obj',format:'obj-surface',bytes:46,triangles:mold.triangles,
  partsVisible:new Map([['mold',true]]),unit:'cm',visible:true},
 {name:'hidden.obj',format:'obj-surface',bytes:47,triangles:disabled.triangles,
  partsVisible:new Map([['hidden',false]]),unit:'unknown',visible:true}
];
assert.throws(()=>binaryStl(metal.triangles,0,'bad'),/Confirm/);
const actual=binaryStl(metal.triangles,.001,'metal');
assert.equal(actual.byteLength,134,'binary STL has 84 bytes header + 50 per triangle');
const actualParsed=parseStl(actual.buffer,'round-trip.stl');
assert.equal(actualParsed.format,'binary-stl');
assert(Math.abs(actualParsed.triangles[0].vertices[1][0]-1)<1e-6,'millimeters converted to meters');
assert.throws(()=>binaryStl([{vertices:[[Infinity,0,0],[0,1,0],[0,0,1]]}],1,'bad'),/Non-finite/);
const batch=batchRegions(models);
assert.equal(batch.manifest.schema,'foamlens/cad-batch-surfaces/1');
assert.equal(batch.manifest.regionCount,2);
assert.equal(batch.manifest.triangleCount,2);
assert.equal(batch.topologyWarnings,2,'open triangle surfaces require user confirmation');
assert.equal(batch.files.length,3,'two separate binary regions and manifest');
assert(batch.files[0].name.startsWith('surfaces/model001_region001_'));
assert(batch.files[1].name.startsWith('surfaces/model002_region001_'));
assert(batch.files.every(e=>e.name!=='surfaces/hidden.stl'));
assert.equal(batch.manifest.regions[0].sourceUnitConfirmedByUser,'mm');
assert.equal(batch.manifest.regions[1].sourceUnitConfirmedByUser,'cm');
assert.equal(batch.manifest.regions[0].sourceToMeterScale,.001);
assert.equal(batch.manifest.regions[1].sourceToMeterScale,.01);
assert.deepEqual(batch.manifest.regions[0].boundsMeters,[1,1,0]);
assert.equal(batch.manifest.openFoamCaseMutated,false);
assert.deepEqual(batch.manifest.toolsExecuted,[]);
assert.equal(batch.manifest.regions[0].outputFile,batch.files[0].name);
const batchArchive=storeZip(batch.files),dvZip=new DataView(batchArchive.buffer);
assert.equal(dvZip.getUint32(batchArchive.length-22,true),0x06054b50,'standard ZIP end header');
assert.equal(dvZip.getUint16(batchArchive.length-12,true),3,'3 central-directory entries');
let byteOffset=0;
const extracted=new Map(),decoder=new TextDecoder();
for(let i=0;i<batch.files.length;i++){
 assert.equal(dvZip.getUint32(byteOffset,true),0x04034b50,'ZIP local header');
 assert.equal(dvZip.getUint16(byteOffset+8,true),0,'ZIP STORE mode: offline and uncompressed');
 const length=dvZip.getUint32(byteOffset+18,true),n=dvZip.getUint16(byteOffset+26,true);
 const name=decoder.decode(batchArchive.slice(byteOffset+30,byteOffset+30+n));
 const payload=batchArchive.slice(byteOffset+30+n,byteOffset+30+n+length);
 assert.equal(dvZip.getUint32(byteOffset+14,true),crc32(payload),'ZIP CRC per file');
 assert.equal(name,batch.files[i].name,'archive order preserves region naming');
 extracted.set(name,payload);
 byteOffset+=30+n+length
}
assert.equal(dvZip.getUint32(byteOffset,true),0x02014b50,'valid central directory begins');
const restored=JSON.parse(decoder.decode(extracted.get('manifest.json')));
assert.equal(restored.regions.length,2,'manifest is inside archive');
assert.equal(restored.regions[0].outputFile,batch.files[0].name);
const firstZipStl=parseStl(extracted.get(batch.files[0].name).buffer,'metal.stl');
const secondZipStl=parseStl(extracted.get(batch.files[1].name).buffer,'mold.stl');
assert(Math.abs(firstZipStl.triangles[0].vertices[1][0]-1)<1e-6);
assert(Math.abs(secondZipStl.triangles[0].vertices[1][0]-1)<1e-6);
assert.throws(()=>batchRegions([{...models[0],unit:'unknown'}]),/Confirm/);
assert.throws(()=>batchRegions(models.map(m=>({...m,visible:false}))),/Select at least/);
assert.throws(()=>storeZip([{name:'../traversal.stl',data:new Uint8Array([1])}]),/Unsafe/);
assert.throws(()=>storeZip([{name:'same.stl',data:new Uint8Array([1])},{name:'same.stl',data:new Uint8Array([2])}]),/Unsafe/);
assert(script.includes('id="cgExportBatch"'),'native CAD viewer has one-click visible regions ZIP control');
assert(script.includes("document.getElementById('cgExportBatch').onclick=cgExportVisibleBatch"),
 'original CAD UI binds the real batch exporter');


const {readStoredZip,restoreBatch}=
 new Function(script.slice(start,end)+';return {readStoredZip:cgReadStoredZip,restoreBatch:cgRestoreRegionBatch}')();
const restoredPackage=restoreBatch(batchArchive);
assert.equal(restoredPackage.manifest.regionCount,2);
assert.equal(restoredPackage.models.length,2,'one model per original named region');
assert.deepStrictEqual(restoredPackage.models.map(m=>[...m.partsVisible.keys()]),[['metal'],['mold']]);
assert.deepStrictEqual(restoredPackage.models.map(m=>m.unit),['m','m'],
 'binary STL was already scaled to meters: no double scaling');
assert.deepStrictEqual(restoredPackage.models.map(m=>m.sourceProvenance.originalUnit),['mm','cm']);
assert(restoredPackage.models.every(m=>m.format==='foamlens-zip-binary-stl'));
assert(restoredPackage.models.every(m=>m.summary.triangles===1));
assert(Math.abs(restoredPackage.models[0].summary.bounds.size[0]-1)<1e-6);
assert(Math.abs(restoredPackage.models[1].summary.bounds.size[0]-1)<1e-6);
assert.equal(readStoredZip(batchArchive).length,3);
const reexportBatch=batchRegions(restoredPackage.models);
const reexportedModels=restoreBatch(storeZip(reexportBatch.files)).models;
assert.equal(reexportedModels.length,2,'source-owned multi-region batch still works after reimport');
assert(Math.abs(reexportedModels[0].summary.bounds.size[0]-1)<1e-6);
const badZip=batchArchive.slice();badZip[35]^=1;
assert.throws(()=>readStoredZip(badZip),/CRC|differs|mismatch|unsupported|truncated/);
function rewrittenManifest(edit){
 const manifest=JSON.parse(JSON.stringify(batch.manifest));edit(manifest);
 return storeZip([...batch.files.slice(0,-1),{name:'manifest.json',data:JSON.stringify(manifest)}])
}
assert.throws(()=>restoreBatch(rewrittenManifest(m=>{m.schema='invalid'})),/manifest/i);
assert.throws(()=>restoreBatch(rewrittenManifest(m=>{m.regions[0].outputCoordinates='mm'})),/provenance|manifest/i);
assert.throws(()=>restoreBatch(rewrittenManifest(m=>{m.regions[0].sourceToMeterScale=1000})),/units/i);
assert.throws(()=>restoreBatch(rewrittenManifest(m=>{m.regions[0].boundsMeters[0]=999})),/dimensions/i);
assert.throws(()=>restoreBatch(rewrittenManifest(m=>{m.regions[0].boundsMeters=null})),/bounds/i);
assert.throws(()=>restoreBatch(rewrittenManifest(m=>{m.regions[0].areaSquareMeters=999})),/surface area/i);
assert.throws(()=>restoreBatch(rewrittenManifest(m=>{m.regions[0].areaSquareMeters=null})),/surface area/i);
assert.throws(()=>restoreBatch(rewrittenManifest(m=>{m.regions[0].sourceTopology.triangles=3})),/triangle/i);
assert.throws(()=>restoreBatch(rewrittenManifest(m=>{m.regions[1].outputFile=m.regions[0].outputFile})),/duplicate|manifest/i);
assert.throws(()=>restoreBatch(storeZip(batch.files.slice(0,-1))),/manifest/i);
assert.throws(()=>readStoredZip(new Uint8Array([80,75,3,4])),/ZIP|size/i);
const deflatedArchive=batchArchive.slice();
new DataView(deflatedArchive.buffer).setUint16(8,8,true);
assert.throws(()=>readStoredZip(deflatedArchive),/Compressed|header|unsupported/);
assert(script.includes('accept=".stl,.obj,.zip'),'CAD UI accepts a FoamLens ZIP');
assert(script.includes('cgRestoreRegionBatch(await file.arrayBuffer()).models'),'ZIP enters original inventory');
assert(script.includes('cgModels.push(...prepared)'),'append only after full ZIP validation');

console.log('FoamLens CAD surface PASS: OBJ groups/negative indices, closed/open topology, winding, ASCII/binary STL, units and export.');

{
// Translation of a closed surface must not change its physical volume.
 const offsetTetra=o=>parseObj('v '+o+' '+o+' '+o+'\nv '+(o+1)+' '+o+' '+o+'\nv '+o+' '+(o+1)+' '+o+'\nv '+o+' '+o+' '+(o+1)+'\nf 1 3 2\nf 1 2 4\nf 1 4 3\nf 2 3 4').triangles;
 for(const o of [0,1e6,1e9,1e12,-1e12]){
  const m=summary(offsetTetra(o));assert(m.closedWinding);assert(Math.abs(m.enclosedVolumeEstimate-1/6)<1e-12);
 }
 const collapsed=[{vertices:[[1e9,0,0],[1e9+1,0,0],[1e9,1,0]],part:'s'}];
 assert.throws(()=>binaryStl(collapsed,1,'s'),/degenerates at binary STL precision/);
 const rounded=[{vertices:[[1e9,0,0],[1e9+100,0,1],[1e9,100,0]],part:'s'}];
 const bytes=binaryStl(rounded,1,'s'),dv=new DataView(bytes.buffer);
 const n=[0,1,2].map(i=>dv.getFloat32(84+i*4,true)),v=parseStl(bytes).triangles[0].vertices;
 assert.equal(v[1][0]-v[0][0],128);assert(Math.abs(n[0]*128+n[2])<1e-6);assert(Math.abs(Math.hypot(...n)-1)<1e-6);
 const batch=batchRegions([{name:'offset.obj',format:'obj-surface',bytes:100,triangles:rounded,partsVisible:new Map([['s',true]]),unit:'m',visible:true}]);
 assert.deepStrictEqual(batch.manifest.regions[0].boundsMeters,[128,100,1]);
 assert.doesNotThrow(()=>restoreBatch(storeZip(batch.files)));
 console.log('Translation-invariant volume, float32 facet integrity and delivered manifest PASS');
}

{
 const largeCount=200001,bytes=new Uint8Array(84+50*largeCount),dv=new DataView(bytes.buffer);
 dv.setUint32(80,largeCount,true);
 for(let i=0;i<largeCount;i++){dv.setFloat32(84+i*50+24,1,true);dv.setFloat32(84+i*50+40,1,true)}
 assert.equal(parseStl(bytes).triangles.length,largeCount,'Native-supported triangle count must pass the actual parser');
 const oversized=new Uint8Array(84+50*300001);new DataView(oversized.buffer).setUint32(80,300001,true);
 assert.throws(()=>parseStl(oversized),/triangle safety limit/);
 const rounded=[{vertices:[[1e9,0,0],[1e9+100,0,1],[1e9,100,0]],part:'s'}];
 const models=[{name:'offset.obj',format:'obj-surface',bytes:100,triangles:rounded,partsVisible:new Map([['s',true]]),unit:'m',visible:true}];
 const batch=batchRegions(models);
 assert.deepStrictEqual(batch.manifest.regions[0].boundsMinMeters,[1e9,0,0]);
 assert.deepStrictEqual(batch.manifest.regions[0].boundsMaxMeters,[1e9+128,100,1]);
 const staging=new Function(script.slice(start,end)+';return cgOpenFoamPrepare')()(models,'foundation13');
 assert.deepStrictEqual(staging.domain.boundsSizeMeters,[128,100,1]);
 const manifest=JSON.parse(JSON.stringify(batch.manifest));manifest.regions[0].boundsMinMeters[0]+=1;
 assert.throws(()=>restoreBatch(storeZip([...batch.files.slice(0,-1),{name:'manifest.json',data:JSON.stringify(manifest)}])),/Absolute region dimensions/);
 console.log('Actual 200001-facet parser and serialized absolute staging bounds PASS');
}

{
 const vertices=['v 2 1 0','v 1 1 0','v 1 2 0','v 0 2 0','v 0 0 0','v 2 0 0'].join('\n');
 const concave=vertices+'\nf 1 2 3 4 5 6',reverse=vertices+'\nf 6 5 4 3 2 1';
 for(const text of [concave,reverse]){
  const r=parseObj(text);assert.equal(r.triangles.length,4);assert(Math.abs(summary(r.triangles).area-3)<1e-12);
  const signs=r.triangles.map(t=>{const [a,b,c]=t.vertices;return Math.sign((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))});
  assert(signs.every(s=>s===signs[0]&&s!==0),'All original winding must be preserved');
 }
 assert.throws(()=>parseObj('v 0 0 0\nv 2 2 0\nv 0 2 0\nv 2 0 0\nf 1 2 3 4'),/self-intersecting/i);
 assert.throws(()=>parseObj('v 0 0 0\nv 1 0 0\nv 1 1 1\nv 0 1 0\nf 1 2 3 4'),/Nonplanar/);
 const collinear=parseObj('v 0 0 0\nv 1 0 0\nv 2 0 0\nv 2 1 0\nv 0 1 0\nf 1 2 3 4 5');
 assert.equal(collinear.triangles.length,3);assert.equal(summary(collinear.triangles).area,2);
 console.log('Concave OBJ face triangulation, orientation, collinear boundary and invalid polygon rejection PASS');
}

{
 const make=(name,shift)=>exportAsciiStl([{vertices:[[shift,0,0],[shift+1,0,0],[shift,1,0]]}],name,1);
 const first=make('metal',0),second=make('mold',2),repeat=make('metal',4);
 const parseText=x=>parseStl(new TextEncoder().encode(x));
 const combined=parseText(first+second+repeat);
 assert.deepStrictEqual(combined.triangles.map(t=>t.part),['metal','mold','metal [2]']);
 assert.deepStrictEqual(summary(combined.triangles).parts.map(t=>t.name),['metal','mold','metal [2]']);
 assert.throws(()=>parseText(first.replace('endsolid metal','')),/incomplete/);
 assert.throws(()=>parseText(first.replace('endsolid metal','endsolid wrong')),/label differs/);
 assert.throws(()=>parseText(first.replace('  outer loop\n','')),/outside facet loop/);
 assert.throws(()=>parseText(first.replace('  endloop\n','')),/Incomplete STL facet loop/);
 assert.throws(()=>exportAsciiStl([{vertices:[[0,0,0],[1,0,0],[2,0,0]]}],'bad',1),/degenerates/);
 assert.throws(()=>exportAsciiStl([{vertices:[[1e308,0,0],[0,1,0],[0,0,1]]}],'bad',10),/Non-finite/);
 console.log('Named ASCII STL regions, complete facets and shared validated exporters PASS');
}
