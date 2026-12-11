'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','frontend','index.html'),'utf8');
function slice(a,b){const i=html.indexOf(a),j=html.indexOf(b,i);assert.ok(i>=0&&j>i,'Parser owner missing: '+a);return html.slice(i,j)}
const functions=
 slice('function fileParts(','function stripFoamComments(')+
 slice('function isTimeSegment(','function caseDescriptorFromFile(')+
 slice('function caseDescriptorFromFile(','function updateOperationElapsed(')+
 slice('function profileTimeFromFile(','function profileLineFromFile(')+
 slice('function profileOutputPathFromFile(','function profileHeaderTokens(')+
 ';return{fileParts,profileTimeFromFile,profileOutputPathFromFile,caseDescriptorFromFile};';
function file(p){return{webkitRelativePath:p,name:p.split('/').at(-1)}}
function run(){
 const real=new Function(functions)();
 const a=file('B14/postProcessing/0/line.xy'),b=file('B14/postProcessing/10/line.xy');
 assert.equal(real.profileTimeFromFile(a).value,0);
 assert.equal(real.profileTimeFromFile(b).value,10);
 assert.equal(real.profileOutputPathFromFile(a),'','A true root-level time directory is not a profile-set name');
 assert.equal(real.profileOutputPathFromFile(b),'','Physical-time folders cannot split one original source');
 const ca=real.caseDescriptorFromFile(a),cb=real.caseDescriptorFromFile(b);
 assert.equal(ca.caseKey,'B14');
 assert.equal(ca.outputPath,'');
 assert.equal(cb.outputPath,'');
 assert.equal(ca.outputKey,cb.outputKey,'Case inventory must group all physical times as one source');
 assert.equal(ca.outputKey,'B14/postProcessing');
 const named=file('B14/postProcessing/sets/1e-6/line.xy');
 assert.equal(real.profileTimeFromFile(named).value,0.000001);
 assert.equal(real.profileOutputPathFromFile(named),'sets');
 assert.equal(real.caseDescriptorFromFile(named).outputPath,'sets');
 const nested=file('B14/postProcessing/sets/metal/20/line.xy');
 assert.equal(real.profileOutputPathFromFile(nested),'sets/metal');
 assert.equal(real.caseDescriptorFromFile(nested).outputPath,'sets/metal');
 assert.equal(real.profileTimeFromFile(nested).value,20);
 const raw=file('B14/postProcessing/profiles.csv');
 assert.ok(Number.isNaN(real.profileTimeFromFile(raw).value));
 assert.equal(real.profileOutputPathFromFile(raw),'');
 assert.equal(real.caseDescriptorFromFile(raw).outputKey,'B14/postProcessing');
 const numericParent=file('2026/postProcessing/sets/profile.xy');
 assert.ok(Number.isNaN(real.profileTimeFromFile(numericParent).value),
  'Numeric case roots are never OpenFOAM physical time stamps');
 assert.equal(real.profileOutputPathFromFile(numericParent),'sets');
 assert.equal(real.caseDescriptorFromFile(numericParent).caseKey,'2026');
 const underflow=file('B14/postProcessing/sets/1e-999/line.xy');
 const overflow=file('B14/postProcessing/sets/1e309/line.xy');
 const realZero=file('B14/postProcessing/sets/0e-999/line.xy');
 assert.ok(Number.isNaN(real.profileTimeFromFile(underflow).value),
   'Nonzero original timestamp must never silently underflow to t=0');
 assert.equal(real.profileTimeFromFile(underflow).label,'1e-999');
 assert.ok(Number.isNaN(real.profileTimeFromFile(overflow).value),
   'Overflowing original timestamp must never become an infinite frame');
 assert.equal(real.profileTimeFromFile(overflow).label,'1e309');
 assert.equal(real.profileTimeFromFile(realZero).value,0,'Genuine exact zero remains accepted');
 assert.equal(real.profileOutputPathFromFile(underflow),'sets');
 assert.equal(real.caseDescriptorFromFile(underflow).outputPath,'sets');
 const logs=file('B14/logs/0/log.out');
 assert.equal(real.caseDescriptorFromFile(logs).outputPath,'logs',
  'Real foamLog case discovery must be unaffected');
 assert.equal(real.caseDescriptorFromFile(file('line.xy')),null,
  'Unattributed profile file must not fabricate an OpenFOAM case');
 console.log('PASS original importer: time-root profile sets, nested postProcessing paths, physical clocks, logs and case identity');
}
module.exports={run};
if(require.main===module)run();