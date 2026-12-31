'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.join(__dirname,'..','src','FoamLensDesktop');
const program=fs.readFileSync(path.join(root,'Program.cs'),'utf8');
const tcModule=fs.readFileSync(path.join(root,'frontend','v24-thermocouple-xyz-mapping.js'),'utf8');
const existing=fs.readFileSync(path.join(root,'frontend','v14-experimental-validation.js'),'utf8');
const probe=fs.readFileSync(path.join(root,'frontend','v14-zz-field-workspace.js'),'utf8');
new Function(tcModule);
// Native G35 security contract: trust only embedded bundle JS, never stale AppRoot files.
assert(program.includes('TrustedEmbeddedFrontendExtensions.ReadFromRunningAssembly()'),
  'Native host must use trusted embedded AppBundle extension loader');
assert(!program.includes('Directory.GetFiles(AppRoot, "v*-*.js")'),
  'Original stale AppRoot wildcard reintroduction is forbidden');
const workflow=fs.readFileSync(path.join(__dirname,'..','..','.github','workflows','build-foamlens-desktop.yml'),'utf8');
assert(workflow.includes('Copy-Item desktop/src/FoamLensDesktop/frontend/v*-*.js bundle_tmp/'),
  'Bundle packaging must include the real new 3D thermocouple module');
for(const token of ['function evParseTable(','function evAutoColumns(','function evCompareCurves('])
  assert(existing.includes(token),'Reuse existing experimental import and comparison core: '+token);
for(const token of ["JSON.stringify(['field3d-probe-history'",'probePoint:[...xyz]','fieldHistoryEvidence.spatialSampling','sourcePath:\'derived:\'+key','fvLoadFrameData('])
  assert(probe.includes(token),'Real field sampled 3D Probe history must exist: '+token);
for(const token of ['generalAnalysisModules',"box.id='tcTools'","tcEl('tcImport').onclick",
 "tcEl('tcCalculate').onclick","tcEl('tcExportJson').onclick",
 "tcEl('tcExportCsv').onclick","tcInvalidate("])
  assert(tcModule.includes(token),'Thermocouple Analysis UI absent: '+token);
assert(tcModule.includes('tcActiveMesh(runtime.source)!==runtime.mesh')&&tcModule.includes('series.includes(runtime.source)')&&
 tcModule.includes('tcEvidenceCurrent(tcRuntime)')&&tcModule.includes('tcBindingCurrent(binding,current[i])'),
 'Export must invalidate if real case mesh or sampled probe source changes after evaluation');
assert(!tcModule.includes('fetch(')&&!tcModule.includes('XMLHttpRequest'),'No uploads or case mutation in XYZ tool');
assert(!tcModule.includes('createTimeseries')&&!tcModule.includes('postProcessing/'+'metal'),
  'Do not generate fabricated OpenFOAM output');
console.log('Granada #152 source loader and scientific UI integration PASS.');

// Exercise the actual producer's pure identity/evidence helpers together with
// the consumer; fixtures are synthetic, not claims of physical validation.
const tokenStart=probe.indexOf('function fwFieldTsGroupToken('),tokenEnd=probe.indexOf('function fwFieldTsGroup(',tokenStart);
const evidenceStart=probe.indexOf('function fwFieldTsHistoryEvidence('),evidenceEnd=probe.indexOf('function fwFieldTsField(',evidenceStart);
assert(tokenStart>=0&&tokenEnd>tokenStart&&evidenceStart>=0&&evidenceEnd>evidenceStart);
const producer=new Function(probe.slice(tokenStart,tokenEnd)+probe.slice(evidenceStart,evidenceEnd)+
 ';return {token:fwFieldTsGroupToken,evidence:fwFieldTsHistoryEvidence}')();
const coreStart=tcModule.indexOf('/* FOAMLENS_TC_MAPPING_CORE_START */'),coreEnd=tcModule.indexOf('/* FOAMLENS_TC_MAPPING_CORE_END */');
const consumer=new Function(tcModule.slice(coreStart,coreEnd)+';return tcProbeSourceConsistent')();
const xyz=[.123456789123,.2,.3],group={name:'T',storage:'cell',kind:'scalar'},times=[0,1,2],dimensions='[0 0 0 1 0 0 0]';
const evidence=producer.evidence({id:7,name:'synthetic'},'region',group,'value','probe',times,times,dimensions,null);
evidence.probePoint=xyz;evidence.maxNearestElementDistance=.01;evidence.spatialSampling={method:'nearest-source-element',coordinateReference:'native-openfoam-mesh'};
const identity=JSON.stringify(['field3d-probe-history','7','region',producer.token(group),'value','view1',xyz]);
const record={caseId:7,region:'region',probePoint:xyz,fieldHistoryKey:identity,sourcePath:'derived:'+identity,field:{unit:'K',dimensions},fieldHistoryEvidence:evidence,t:times,y:[300,301,302]};
assert(consumer(record),'Original producer identity/evidence helpers must be accepted by Thermocouple consumer');
assert(!consumer({...record,fieldHistoryEvidence:{...evidence,omittedTimeCount:1}}),'Missing original source frames must not silently be interpolated');
console.log('Current Field producer identity/evidence integration PASS.');
