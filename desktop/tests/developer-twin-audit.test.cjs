'use strict';
// Historical filename retained for the exact-once CI suite manifest.
// Owner rule 21 (2026-11-12): do not build or test a separate Developer
// edition. This regression checks ONLY the ordinary public distribution
// boundary; historic code and user-created annotations are not modified.
const fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.resolve(__dirname,'../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const workflow=read('.github/workflows/build-foamlens-desktop.yml');
const csproj=read('desktop/src/FoamLensDesktop/FoamLensDesktop.csproj');
const program=read('desktop/src/FoamLensDesktop/Program.cs');
const frontend=read('desktop/src/FoamLensDesktop/frontend/index.html');
const installer=read('desktop/installer/FoamLens.iss');
function verifyPublicBoundary(workflow,csproj,program,frontend,installer){
 assert(!/build-developer\.ps1|FoamLensDeveloper=true|developer-publish\/FoamLensDeveloper\.exe/.test(workflow),
   'Retired separate Developer edition must not run in ordinary Windows CI');
 assert(/AssemblyName Condition="[^"]*!= 'true'">FoamLens<\/AssemblyName>/.test(csproj),
   'Ordinary public executable must retain its identity');
 assert(!frontend.includes('FOAMLENS_DEVELOPER_AUDIT_V1'),'Public UI must exclude retired audit code');
 assert(!installer.includes('FoamLensDeveloper'),'Public Setup must not install retired binary');
 assert(/#if FOAMLENS_DEVELOPER[\s\S]*AddScriptToExecuteOnDocumentCreatedAsync\(DeveloperAuditScript\(\)\)/.test(program),
   'Historical audit injection must remain compile-time isolated from ordinary public app');
 assert(workflow.includes('Smoke-test packaged FoamLens executable')&&workflow.includes('Install and smoke-test FoamLens installer'),
   'Public native QA must remain mandatory');
}
verifyPublicBoundary(workflow,csproj,program,frontend,installer);
assert(!fs.existsSync(path.join(root,'.github/workflows/granada-developer-note-triage.yml')),
 'Retired standalone Developer build workflow must not remain active');
assert.throws(()=>verifyPublicBoundary(workflow+'\n./desktop/developer/build-developer.ps1 -SkipInstaller',csproj,program,frontend,installer),/Retired separate/);
assert.throws(()=>verifyPublicBoundary(workflow,csproj,program,frontend+'FOAMLENS_DEVELOPER_AUDIT_V1',installer),/Public UI/);
assert.throws(()=>verifyPublicBoundary(workflow,csproj,program,frontend,installer+'FoamLensDeveloper'),/Public Setup/);
console.log('Public FoamLens distribution isolation PASS; retired edition was not built or tested.');
