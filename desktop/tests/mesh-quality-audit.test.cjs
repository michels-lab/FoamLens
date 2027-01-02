'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert');
const source=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','frontend','v20-mesh-quality-audit.js'),'utf8');
new Function(source);
const first=source.indexOf('/* FOAMLENS_CHECKMESH_CORE_START */'),last=source.indexOf('/* FOAMLENS_CHECKMESH_CORE_END */',first);
assert(first>=0&&last>first,'scientific checkMesh parser contract is missing');
const {parse}=new Function(source.slice(first,last)+';return{parse:maPureCheckMesh}')();
const example=[
'Exec   : checkMesh -allTopology -allGeometry',
'Time = 0',
'Mesh stats',
'    points:           1520',
'    faces:            7400',
'    internal faces:   6050',
'    cells:            3200',
'    boundary patches: 5',
'    cell zones:       2',
'    face zones:       1',
'Checking topology...',
'    Number of regions: 1 (OK).',
'Checking geometry...',
'    Overall domain bounding box (0 0 0) (0.2 0.15 0.04)',
'    Max cell openness = 3.5e-16 OK.',
'    Max aspect ratio = 8.4 OK.',
'    Minimum face area = 2.0e-7. Maximum face area = 0.004. Face area magnitudes OK.',
'    Min volume = 1.0e-8. Max volume = 1.5e-4. Total volume = 0.0012.',
'    Mesh non-orthogonality Max: 67 average: 13.5',
'    Max skewness = 3.2 OK.',
'Mesh OK.'
].join('\n');
const good=parse(example,'testCheckMesh.log');
assert.strictEqual(good.status,'reported-ok');
assert.strictEqual(good.metrics.cells.value,3200);
assert.strictEqual(good.metrics.faces.value,7400);
assert.strictEqual(good.metrics.internalFaces.value,6050);
assert.strictEqual(good.metrics.maxNonOrthogonality.value,67);
assert.strictEqual(good.metrics.meanNonOrthogonality.value,13.5);
assert.strictEqual(good.metrics.maxSkewness.value,3.2);
assert.strictEqual(good.metrics.minVolume.value,1e-8);
assert.strictEqual(good.metrics.maxFaceArea.value,0.004);
assert.deepStrictEqual(good.bounds.min,[0,0,0]);
assert.deepStrictEqual(good.bounds.max,[.2,.15,.04]);
assert.strictEqual(good.metrics.points.status,'reported');
assert.strictEqual(good.metrics.minPyramidVolume.value,null,'Unreported metric must never be 0');
assert.strictEqual(good.metrics.minPyramidVolume.status,'not-reported');
assert.strictEqual(good.reported.failedChecks,null,'Do not invent the number of failed checks');
const bad=parse(example.replace('Mesh OK.','***High aspect ratio faces detected.\n  2 mesh checks failed.'),'bad.txt');
assert.strictEqual(bad.status,'failed');
assert.strictEqual(bad.reported.failedChecks,2);
assert(bad.messages.warnings.length||bad.messages.failures.length,'Report checkMesh warnings/failures');
const multi=parse('Exec : checkMesh -region fluid\nRegion: fluid\nMesh stats\n cells: 29\n faces: 50\n points: 31\nRegion: metal\nMesh stats\n cells: 12\n faces: 32\n points: 20\n','multi.log');
assert.deepStrictEqual(multi.regionLabels,['fluid','metal']);
assert.strictEqual(multi.metrics.regions.value,2);
assert.strictEqual(multi.metrics.regions.status,'observed-labels-only');
assert.strictEqual(multi.metrics.cells.value,null,'Last mesh region may not overwrite global metric');
assert.strictEqual(multi.regionAudits.length,2,'Independent region audits must be preserved');
assert.strictEqual(multi.regionAudits[0].metrics.cells.value,29);
assert.strictEqual(multi.regionAudits[1].metrics.cells.value,12);
assert.strictEqual(multi.status,'incomplete','Do not imply success without checkMesh result');
const unknown=parse('alphaL: 0.5\nU: (1 2 3)\nrandom contents');
assert.strictEqual(unknown.status,'unrecognized');
assert.strictEqual(unknown.metrics.maxSkewness.value,null);
assert(!unknown.recognized);
const okWithoutMetrics=parse('Exec : checkMesh\nMesh OK.');
assert.strictEqual(okWithoutMetrics.metrics.cells.value,null);
assert.strictEqual(okWithoutMetrics.status,'reported-ok','When the original report says Mesh OK, preserve that exact assertion');
const noFalseFailure=parse(example.replace('Mesh OK.','***Max skewness exceeds recommended limit.\nMesh OK.'));
assert.strictEqual(noFalseFailure.status,'reported-ok','An actual warning plus Mesh OK is a reported pass, with caution');
assert(noFalseFailure.messages.warnings.length>0);
assert.throws(()=>parse('x'.repeat(16*1024*1024+1)),/too large/);
for(const item of ['document.getElementById(\'datasetModeBlock\')','type="file" id="maFile"','maPureCheckMesh(content,file.name)','maExport','sourceKind','not-reported'])
  assert(source.includes(item),'Required UI/source audit gate missing: '+item);
console.log('checkMesh audit PASS: topology, geometry, explicit missing values, regions, caution, rejection, local source and export.');


const foundation='Exec : checkMesh\nMesh stats\n cells: 1512\nCell determinant (wellposedness) : minimum: 0.998785375022 average: 8.01446941215\n***Concave cells (using face planes) found, number of cells: 144\nFace interpolation weight : minimum: 0.331981403353 average: 0.7\nFace volume ratio : minimum: 0.125551236247 average: 0.792837224285\nFailed 1 mesh checks.\nEnd';
const realFailure=parse(foundation);
assert.strictEqual(realFailure.status,'failed');
assert.strictEqual(realFailure.reported.failedChecks,1);
assert.strictEqual(realFailure.metrics.concaveCells.value,144);
assert.strictEqual(realFailure.metrics.minDeterminant.value,0.998785375022);
assert.strictEqual(realFailure.metrics.minFaceWeight.value,0.331981403353);
assert.strictEqual(realFailure.metrics.minFaceVolumeRatio.value,0.125551236247);
assert.strictEqual(realFailure.metrics.underdeterminedCells.value,null);
const low=parse('Exec : checkMesh\n***Cells with small determinant (< 0.001) found, number of cells: 96\nCell determinant (wellposedness) : minimum: 0 average: 1\nFailed 1 mesh checks.');
assert.strictEqual(low.status,'failed');
assert.strictEqual(low.metrics.minDeterminant.value,0);
assert.strictEqual(low.metrics.underdeterminedCells.value,96);
assert.strictEqual(parse(foundation.replace('Failed 1 mesh checks.','')).status,'failed');
assert.strictEqual(parse('Exec : checkMesh\nFailed 2 mesh checks.\n0 mesh checks failed.\nMesh OK.').status,'failed');
assert.strictEqual(parse('Exec : checkMesh\nFailed 2 mesh checks.\n0 mesh checks failed.').reported.failedChecks,2);
assert.strictEqual(parse('Exec : checkMesh\nFailed 0 mesh checks.').status,'no-failed-checks-reported');
const mixed=parse('Exec : checkMesh\n Region: fluid\n cells: 20\nMesh OK.\n Region: solid\n cells: 10');
assert.strictEqual(mixed.status,'incomplete');
assert.strictEqual(mixed.regionAudits[1].metrics.cells.line,6);
assert.strictEqual(mixed.regionAudits[0].sourceLine,2);
assert.strictEqual(mixed.metrics.cells.value,null);
const allGood=parse('Exec : checkMesh\nRegion: fluid\nMesh OK.\nRegion: solid\nMesh OK.');
assert.strictEqual(allGood.status,'reported-ok');
const sameRegion=parse('Exec : checkMesh\nRegion: fluid\n cells: 20\nMesh OK.\nRegion: fluid\n cells: 10');
assert.strictEqual(sameRegion.status,'incomplete');
assert.strictEqual(sameRegion.regionAudits.length,2);
const regionFailed=parse('Exec : checkMesh\nRegion: fluid\nMesh OK.\nRegion: solid\nFailed 1 mesh checks.');
assert.strictEqual(regionFailed.status,'failed');
assert.strictEqual(regionFailed.regionAudits[1].messages.failures[0].line,5);
console.log('Foundation native-format regression PASS: failures, exact metrics, unknowns, repeated regions and original line references.');


const weightOnly=parse('Exec : checkMesh\n***Faces with small interpolation weight (< 0.05) found, number of faces: 24');
assert.strictEqual(weightOnly.status,'failed');
assert.strictEqual(weightOnly.metrics.lowWeightFaces.value,24);
assert.strictEqual(weightOnly.metrics.concaveCells.value,null);
assert.strictEqual(parse('Exec : checkMesh\nMesh OK.\nFailed 2 mesh checks.').status,'failed');
assert(parse('Exec : checkMesh\nMesh OK.\nFailed 2 mesh checks.').notes.some(n=>n.includes('Conflicting')));

async function testImportRace(){
  const nodes={maFile:{files:[]},maStatus:{},maBody:{},maExport:{disabled:true}};
  const fakeDocument={getElementById:id=>nodes[id],readyState:'loading',addEventListener(){}};
  const ui=new Function('document','window',source+';return {read:maReadSelected,report:()=>maLastReport};')(fakeDocument,{});
  let resolveOld,rejectOld;
  const old={name:'old.log',size:10,text:()=>new Promise((r,j)=>{resolveOld=r;rejectOld=j})};
  const newer={name:'new.log',size:10,text:async()=> 'Exec : checkMesh\nMesh OK.'};
  nodes.maFile.files=[old];
  const first=ui.read();
  nodes.maFile.files=[newer];
  await ui.read();
  resolveOld('Exec : checkMesh\nFailed 1 mesh checks.');
  await first;
  assert.strictEqual(ui.report().sourceFile,'new.log');
  assert.strictEqual(nodes.maExport.disabled,false);
  nodes.maFile.files=[old];
  const second=ui.read();
  nodes.maFile.files=[newer];
  await ui.read();
  rejectOld(new Error('late read failure'));
  await second;
  assert.strictEqual(ui.report().sourceFile,'new.log');
  assert(!String(nodes.maStatus.textContent).includes('late read failure'));
  nodes.maFile.files=[{name:'too-big.log',size:13*1024*1024}];
  await ui.read();
  assert.strictEqual(ui.report(),null);
  assert.strictEqual(nodes.maExport.disabled,true);
  nodes.maFile.files=[{name:'bad.log',size:10,text:async()=>{throw Error('read failure')}}];
  await ui.read();
  assert.strictEqual(ui.report(),null);
  assert.strictEqual(nodes.maExport.disabled,true);
  assert(String(nodes.maStatus.textContent).includes('read failure'));
  console.log('checkMesh import transaction PASS: stale success/error, oversized and unreadable replacements.');
}
testImportRace().catch(e=>{console.error(e);process.exitCode=1;});

const transient=parse('Exec : checkMesh\nTime = 0\n cells: 20\nMesh OK.\nTime = 1\n cells: 30');
assert.strictEqual(transient.status,'incomplete');
assert.strictEqual(transient.metrics.cells.value,null);
assert.strictEqual(transient.timeAudits.length,2);
assert.strictEqual(transient.timeAudits[0].timeLabel,'0');
assert.strictEqual(transient.timeAudits[1].timeLabel,'1');
assert.strictEqual(transient.timeAudits[0].metrics.cells.value,20);
assert.strictEqual(transient.timeAudits[1].metrics.cells.value,30);
assert.strictEqual(transient.timeAudits[1].metrics.cells.line,6);
assert.strictEqual(transient.timeAudits[1].status,'incomplete');
const ordered=parse('Exec : checkMesh\nTime = 1e-06\nRegion: metal\n cells: 2\nMesh OK.\nRegion: mold\n cells: 3\nMesh OK.\nTime = 2e-06\nRegion: metal\n cells: 4\nMesh OK.\nRegion: mold\n cells: 5');
assert.strictEqual(ordered.status,'incomplete');
assert.strictEqual(ordered.regionAudits.length,4);
assert.deepStrictEqual(ordered.regionAudits.map(v=>[v.region,v.timeLabel]),[['metal','1e-06'],['mold','1e-06'],['metal','2e-06'],['mold','2e-06']]);
assert.strictEqual(ordered.regionAudits[3].metrics.cells.value,5);
assert.strictEqual(ordered.metrics.cells.value,null);
const regionFirst=parse('Exec : checkMesh\nRegion: metal\nTime = constant\n cells: 12\nMesh OK.\nTime = 0\n cells: 12\nMesh OK.');
assert.strictEqual(regionFirst.status,'reported-ok');
assert.deepStrictEqual(regionFirst.regionAudits.map(v=>[v.region,v.timeLabel]),[['metal','constant'],['metal','0']]);
assert.strictEqual(parse('Exec : checkMesh\nTime = 0\nMesh OK.\nTime = 1').status,'incomplete');
assert.strictEqual(parse('Exec : checkMesh\nTime = constant\nMesh OK.').timeLabel,'constant');
assert.strictEqual(parse('Exec : checkMesh\nTime = 0\nTime = 1\nMesh OK.').status,'incomplete');
assert.strictEqual(parse('Exec : checkMesh\nMesh OK.\nTime = 1\n cells: 3').status,'incomplete');
const restarted=parse('Exec : checkMesh -region metal\nRegion: metal\nTime = 0\n cells: 4\nMesh OK.\nEnd\nExec : checkMesh\nTime = 0\n cells: 8');
assert.strictEqual(restarted.status,'incomplete');
assert.strictEqual(restarted.regionAudits[0].region,'metal');
assert.strictEqual(restarted.timeAudits[0].region,null);
assert.strictEqual(restarted.timeAudits[0].metrics.cells.value,8);
assert.strictEqual(restarted.timeAudits[0].sourceLine,8);
assert.strictEqual(parse('Exec : checkMesh\nMesh OK.\nEnd\nExec : checkMesh\n').status,'incomplete');
assert.strictEqual(parse('Exec : checkMesh\nMesh OK.\nEnd\nExec : checkMesh\nMesh OK.').status,'reported-ok');
assert.strictEqual(parse('Exec : checkMesh\nTime = 0\nMesh OK.\nTime = 1\nFailed 1 mesh checks.').status,'failed');
const rendered={maBody:{},maStatus:{}};
const fakeDocument={getElementById:id=>rendered[id],readyState:'loading',addEventListener(){}};
const render=new Function('document','window',source+';return maRender')(fakeDocument,{});
render(transient);
assert(rendered.maBody.innerHTML.includes('Time = 0'));
assert(rendered.maBody.innerHTML.includes('Time = 1'));
assert(rendered.maBody.innerHTML.includes('incomplete'));
render(parse('Exec : checkMesh\nRegion: <unsafe>\nTime = 0\nMesh OK.\nTime = 1\nMesh OK.'));
assert(!rendered.maBody.innerHTML.includes('<unsafe>'));
assert(rendered.maBody.innerHTML.includes('&lt;unsafe&gt;'));
console.log('Time, region and invocation provenance PASS: independent metrics, labels, no inherited Mesh OK, escaped presentation.');

{
 for(const line of ['cells: 12.5','cells: -1','Max skewness = 1e','Max skewness = 0x20','Max skewness = 1e999','Mesh non-orthogonality Max: NaN average: 4','Overall domain bounding box (1 0 0) (0 1 1)']){
  const report=parse('Exec : checkMesh\n'+line+'\nMesh OK.');
  assert.equal(report.status,'incomplete',line);assert(report.invalidMetricCount>0);assert(report.messages.invalidMetrics.length>0);
 }
 assert.equal(parse('Exec : checkMesh\nMesh OK.\nFOAM FATAL IO ERROR').status,'failed');
 const legitimate=parse('Exec : checkMesh\nMin volume = 1.0e-8. Max volume = 1.5e-4. Total volume = 0.0012.\nMesh OK.');
 assert.equal(legitimate.status,'reported-ok');assert.equal(legitimate.metrics.minVolume.value,1e-8);
 assert.equal(legitimate.metrics.totalVolume.value,.0012);
 console.log('Malformed numeric checkMesh evidence and fatal IO errors cannot report a clean pass');
}
