'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert');
const dir=path.join(__dirname,'..','src','FoamLensDesktop','frontend');
const source=fs.readFileSync(path.join(dir,'v24-scientific-case-health.js'),'utf8');
const meshSource=fs.readFileSync(path.join(dir,'v20-mesh-quality-audit.js'),'utf8');
new Function(source);
const a=source.indexOf('/* FOAMLENS_CASE_HEALTH_CORE_START */'),
      b=source.indexOf('/* FOAMLENS_CASE_HEALTH_CORE_END */',a);
assert(a>=0&&b>a,'scientific health core must be independently testable');
const api=new Function(source.slice(a,b)+';return{audit:chAudit,runtime:chRuntime,num:chNumber,pairs:chValidPairs,states:chStatuses}')();
const ma=meshSource.split('/* FOAMLENS_CHECKMESH_CORE_START */')[1].split('/* FOAMLENS_CHECKMESH_CORE_END */')[0];
const parsedMesh=new Function(ma+';return maPureCheckMesh')();
const mkCase=()=>({id:12,name:'Sample Source Case',rootPath:'case12',
 config:{source:{controlDict:'system/controlDict',fvSolution:'system/fvSolution'},
   endTime:10,deltaT:.002,maxCo:2,adjustTimeStep:true,nOuterCorrectors:3,nCorrectors:2},
 discoveryModel:{fields:[
  {name:'T',fieldClass:'volScalarField',dimensions:'[0 0 0 1 0 0 0]',
   boundaries:['wall','interface'],records:[{sourcePath:'case12/0/T'}]},
  {name:'U',fieldClass:'volVectorField',dimensions:'[0 1 -1 0 0 0 0]',
   boundaries:['wall'],records:[{sourcePath:'case12/0/U'}]}],
  dictionaries:[{name:'controlDict',sourcePath:'case12/system/controlDict'},
     {name:'fvSolution',sourcePath:'case12/system/fvSolution'}],
  timeDirectories:[0,1,2,3,10],regions:['metal'],postProcessing:[{functionPath:'heatFlux',records:[{sourcePath:'postProcessing/heatFlux/0/surfaceFieldValue.dat'}]}]},
 discovery:{regions:['metal']}
});
const l=(root,metric,y,extra={})=>({caseId:12,logRoot:root,logMetric:metric,t:[0,1,2],y,
  datasetType:'log',sourcePath:'case12/log.solver',derived:false,...extra});
const allLogs=()=>[
 l('Courant','courantMax',[.2,1,1.2]),
 l('U','initialResidual',[.1,.01,.001]),l('U','finalResidual',[.01,.001,.0001]),
 l('p_rgh','initialResidual',[.2,.02,.002]),l('p_rgh','finalResidual',[.02,.002,.0002]),
 l('T','initialResidual',[.5,.1,.01]),l('T','finalResidual',[.05,.01,.001]),
 l('continuity','continuityGlobal',[0,1e-9,3e-9])
];
const okLog=api.runtime('Create time\nTime = 0\nTime = 1\nTime = 10\nEnd\n','log.solver');
const okMesh=parsedMesh('Exec : checkMesh\nMesh stats\n cells: 5\n faces: 10\n 0 mesh checks failed\nMesh OK.','mesh.log');
const good=api.audit({case:mkCase(),logs:allLogs(),runtime:okLog,meshReport:okMesh});
const by=(report,key)=>{const item=report.checks.find(x=>x.id===key);assert(item,key+' omitted');return item};
assert.equal(good.overall,'not-certified','no case-wide scientific certification');
assert.equal(good.schema,'foamlens/scientific-case-health/1');
assert.equal(by(good,'fields').status,'verified');
assert.equal(by(good,'time').status,'verified');
assert.equal(by(good,'completion').status,'verified');
assert.equal(by(good,'control').status,'verified');
assert.equal(by(good,'courant').status,'verified');
assert.equal(by(good,'pimple').status,'verified');
assert.equal(by(good,'residuals').status,'verified');
assert.equal(by(good,'continuity').status,'verified');
assert.equal(by(good,'mesh').status,'verified');
assert.equal(by(good,'energy').status,'warning','energy conservation is not implied by a solver history');
assert.equal(by(good,'interfaces').status,'not-applicable');
assert(good.limitations.some(s=>s.includes('NOT')||s.includes('NEVER')));
assert.equal(good.sourceInventory.logSeries,allLogs().length);
assert(good.coverage.analyzed<good.coverage.total);
assert(!good.checks.some(x=>x.status==='error'));
assert.equal(good.checks.length,12);
const deficient=api.audit({case:{id:6,name:'partial',discoveryModel:{fields:[],timeDirectories:[],regions:[]}},logs:[]});
for(const key of ['fields','time','control','courant','residuals','continuity','mesh','dimensions']){
 const state=by(deficient,key).status;
 assert(['insufficient-information','not-analyzed'].includes(state),key+' must not default to pass: '+state)
}
assert.equal(by(deficient,'completion').status,'not-analyzed');
assert.equal(deficient.overall,'not-certified');
const failed=api.audit({case:mkCase(),logs:allLogs(),runtime:api.runtime('Time = 1\nFOAM FATAL ERROR\nEnd\n'),meshReport:parsedMesh('Exec : checkMesh\n2 mesh checks failed\n')});
assert.equal(by(failed,'completion').status,'error','fatal dominates End marker');
assert.equal(by(failed,'mesh').status,'error');
assert.equal(failed.overall,'not-certified');
const exceeded=allLogs();exceeded[0].y=[.4,2.1,3];
const warnings=api.audit({case:mkCase(),logs:exceeded,runtime:api.runtime('Time = 1\n')});
assert.equal(by(warnings,'courant').status,'warning','only case-config maxCo is used as contextual limit');
assert.equal(by(warnings,'completion').status,'warning');
const noCo=mkCase();delete noCo.config.source.controlDict;
const notAssumed=api.audit({case:noCo,logs:allLogs()});
assert.equal(by(notAssumed,'courant').status,'insufficient-information','do not apply maxCo if controlDict provenance absent');
assert.equal(by(notAssumed,'control').status,'insufficient-information');
const other=allLogs().map(x=>({...x,caseId:22}));
const cross=api.audit({case:mkCase(),logs:other});
assert.equal(by(cross,'courant').status,'insufficient-information','never use another case logs');
const malformed=allLogs();malformed[0].t=[0,1,1];malformed[0].y=[0,.2,.3];
assert.equal(by(api.audit({case:mkCase(),logs:malformed}),'courant').status,'error');
const mixedInvalid=allLogs();mixedInvalid.push(l('Courant','courantMax',[.2,.1,.3],{t:[0,0,2]}));
assert.equal(by(api.audit({case:mkCase(),logs:mixedInvalid}),'courant').status,'error',
 'One invalid Courant history must not be ignored because another history is valid');
// False completion regression: do not classify a previous End as finishing a
// later/restarted physical solver calculation in the SAME original text log.
const prematureEnd=api.runtime('Time = 1\nEnd\nTime = 2\n','restart.log');
assert.equal(prematureEnd.completion,'not-demonstrated');
assert.equal(prematureEnd.hasEnd,true,'Original End marker still recorded for provenance');
assert.equal(prematureEnd.endAfterProgress,false,'Completion marker cannot predate final solver work');
assert.equal(by(api.audit({case:mkCase(),logs:allLogs(),runtime:prematureEnd}),'completion').status,
 'warning','Scientific health must not report verified completed run after subsequent progress');
const finalEnd=api.runtime('Time = 1\nEnd\nTime = 2\nEnd\n');
assert.equal(finalEnd.completion,'explicit-end-reported','A later real final End restores log-level completion');
assert.equal(api.runtime('Time = 1\nEnd\nTime = 2\nFOAM FATAL ERROR\n').completion,'failed',
 'A fatal error after End must dominate all other markers');

const nonmonotonic=api.audit({case:mkCase(),logs:allLogs(),runtime:api.runtime('Time = 2\nTime = 1\nEnd\n')});
assert.equal(by(nonmonotonic,'completion').status,'error','Backwards time in selected run log cannot pass');
const missingPimple=mkCase();delete missingPimple.config.nCorrectors;
assert.equal(by(api.audit({case:missingPimple,logs:allLogs()}),'pimple').status,'warning',
 'Unverified corrector count is not equivalent to verified PIMPLE settings');
const warnedMesh=parsedMesh('Exec : checkMesh\nMesh stats\n cells: 8\n***Max skewness exceeds recommended limit.\nMesh OK.');
assert.equal(by(api.audit({case:mkCase(),logs:allLogs(),meshReport:warnedMesh}),'mesh').status,'warning',
 'Mesh OK with warnings must remain a caution not a green verified result');
const missingFinal=allLogs().filter(s=>s.logMetric!=='finalResidual');
assert.equal(by(api.audit({case:mkCase(),logs:missingFinal}),'residuals').status,'warning');
const missingField=mkCase();missingField.discoveryModel.fields[0].dimensions='';
assert.equal(by(api.audit({case:missingField,logs:allLogs()}),'dimensions').status,'warning');
const multi=mkCase();multi.discoveryModel.regions=['metal','mold'];
assert.equal(by(api.audit({case:multi,logs:allLogs()}),'interfaces').status,'insufficient-information');
const invalid=api.audit({case:{id:null},logs:allLogs()});
assert.equal(invalid.overall,'not-assessed');
assert.equal(api.num(null)!==api.num(null),true,'null not zero');
assert(Number.isNaN(api.num('')));

assert(Number.isNaN(api.num(false)));
assert.deepEqual(api.pairs({t:[0,1],y:[0,0]}),[[0,0],[1,0]]);
assert.equal(api.pairs({t:[0,1],y:[0,null]}),null);
assert.equal(api.pairs({t:[0,0],y:[0,1]}),null);
assert.deepEqual(api.states,['verified','warning','error','insufficient-information','not-analyzed','not-applicable']);
assert.equal(api.runtime('End\n').completion,'unknown','End alone is not a recognized OpenFOAM run');
assert.equal(api.runtime('Time = 1\nTime = .5\n').nondecreasingTime,false);
const largeRuntime=api.runtime('x'.repeat(4*1024*1024+1)+'\nTime = 1\nEnd\n');
assert.equal(largeRuntime.completion,'explicit-end-reported','large solver logs are scanned without an arbitrary byte ceiling');
assert.equal(largeRuntime.timeLast,1);
assert.ok(!source.includes('QuickCup'),'no thesis-specific case names in general software');
for(const token of ["chEl('chExport').disabled=false","chSourceLogRows(c)","maPureCheckMesh","chRuntime(data.text","reportBindingsVerifiedToCase:false",
    "overall:'not-certified'","not-analyzed","insufficient-information","timeDirectories",
    "function chExport()","window.FoamLensScientificCaseHealth"])
 assert(source.includes(token),'Missing scientific UI/evidence guarantee '+token);
console.log('Granada #155 scientific case-health PASS: full/partial/fatal, no false certainty, contextual Courant, mesh, PIMPLE, dimensions, region and source provenance.');

const startup='sigFpe : Enabling floating point exception trapping (FOAM_SIGFPE).\nCreate time\nTime = 1\nEnd\n';
assert.equal(api.runtime(startup).fatal,false);
assert.equal(api.runtime(startup).completion,'explicit-end-reported');
for(const error of ['Floating point exception (core dumped)','Segmentation fault','FOAM FATAL IO ERROR','FOAM aborting','SIGFPE','Caught signal SIGSEGV']){
 const result=api.runtime('Time = 1\n'+error+'\nEnd\n');
 assert.equal(result.fatal,true,error);assert.equal(result.completion,'failed',error);
}
console.log('Real Foundation sigFpe startup is not fatal; actual exception/abort markers retained PASS');

{
 const runtime=api.runtime('Time = 1\nEnd\nExec : foamRun\nCreate time\n','appended.log');
 assert.equal(runtime.completion,'not-demonstrated');assert.equal(runtime.segmentCount,2);assert.equal(runtime.timeLast,null);
 assert.equal(by(api.audit({case:mkCase(),runtime}),'completion').status,'warning');
 const restart=api.runtime('Time = 8\nEnd\nExec : foamRun\nCreate time\nTime = 2\nTime = 10\nEnd\n');
 assert.equal(restart.segmentCount,2);assert.equal(restart.nondecreasingTime,true);assert.equal(restart.timeLast,10);assert.equal(restart.completion,'explicit-end-reported');
 const rankLog=api.runtime('[0,0]<stdout>:Time = 1\n[0,1]<stdout>:Time = 9\n[rank 0] Time = 2\n[rank 1] End\n[0] Time = 10\n[0] End\n');
 assert.equal(rankLog.observedTimes,3);assert.equal(rankLog.timeLast,10);assert.deepEqual(rankLog.ranks,[0,1]);assert.equal(rankLog.hasRankEnd,true);assert.equal(rankLog.completion,'explicit-end-reported');
 assert.equal(api.runtime('[rank 1] Time = 10\n[rank 1] End\n').completion,'not-demonstrated');
 assert.equal(api.runtime('[0] Time = 10\n[0] End\n[1] Solving for U\n').completion,'not-demonstrated');
 assert.equal(api.runtime('[0] Time = 10\n[0] End\n[1] FOAM FATAL ERROR\n').completion,'failed');
 assert.equal(api.runtime('[0,0]<stderr>:sigFpe : Enabling floating point exception trapping (FOAM_SIGFPE).\n[0] Time = 10\n[0] End\n').fatal,false);
 assert.equal(api.runtime('Exec : checkMesh\nEnd\n').completion,'not-demonstrated');
 assert.equal(api.runtime('Time = 2\nTime = 1\nEnd\nExec : foamRun\nTime = 10\nEnd').nondecreasingTime,false);
 const early=api.audit({case:mkCase(),runtime:api.runtime('Time = 2\nEnd\n')});
 assert.equal(by(early,'completion').status,'warning');assert.equal(early.runtimeEvidence.endMismatch,true);assert.equal(early.runtimeEvidence.latestTime_s,2);assert.equal(early.runtimeEvidence.originalCaseBindingVerified,false);
 const late=api.audit({case:mkCase(),runtime:api.runtime('Time = 12\nEnd\n')});assert.equal(by(late,'completion').status,'warning');
 const history=api.runtime(Array.from({length:45},(_,i)=>'Exec : foamRun\nTime = '+i+'\nEnd\n').join(''));
 assert.equal(history.segmentCount,45);assert.equal(history.segments.length,32);assert.equal(history.segmentsOmitted,13);assert.equal(history.eventsOmitted,10);
 const largeN=250001,clock=Float64Array.from({length:largeN},(_,i)=>i*.001),values=Float64Array.from({length:largeN},(_,i)=>i===largeN-1?3:.25);
 const big=api.audit({case:mkCase(),logs:[l('Courant','courantMax',values,{t:clock}),l('continuity','continuityGlobal',values,{t:clock})]});
 assert.equal(by(big,'courant').status,'warning');assert(by(big,'courant').details.includes('250001 samples'));assert.equal(by(big,'continuity').status,'verified');assert(by(big,'continuity').details.includes('value 3'));
 const badCo=api.audit({case:mkCase(),logs:[l('Courant','courantMax',[0,-1,2])]});assert.equal(by(badCo,'courant').status,'error');
 const badResidual=api.audit({case:mkCase(),logs:[l('U','initialResidual',[0,-1,2]),l('U','finalResidual',[0,1,2])]});assert.equal(by(badResidual,'residuals').status,'error');
 const finalOnly=api.audit({case:mkCase(),logs:[l('U','finalResidual',[0,1,2])]});assert.equal(by(finalOnly,'residuals').status,'warning');
 const missingBC=mkCase();missingBC.discoveryModel.fields[0].boundaries=[];assert.equal(by(api.audit({case:missingBC}),'dimensions').status,'warning');
 const noRegions=mkCase();noRegions.discoveryModel.regions=[];noRegions.discovery.regions=[];assert.equal(by(api.audit({case:noRegions}),'interfaces').status,'insufficient-information');
 console.log('Rank-aware restart/termination, sourced endTime mismatch and bounded scientific log reductions PASS');
}

const transientMesh=parsedMesh('Exec : checkMesh\nTime = 0\n cells: 5\nMesh OK.\nTime = 1\n cells: 8');
const transientHealth=by(api.audit({case:mkCase(),logs:allLogs(),meshReport:transientMesh}),'mesh');
assert.equal(transientHealth.status,'warning');
assert(transientHealth.details.includes('2 time-labeled section(s)'));
const rejectedTransient=parsedMesh('Exec : checkMesh\nTime = 0\nMesh OK.\nTime = 1\nFailed 1 mesh checks.');
assert.equal(by(api.audit({case:mkCase(),logs:allLogs(),meshReport:rejectedTransient}),'mesh').status,'error');
console.log('Case Health preserves time-separated checkMesh status and source counts PASS');

{
 const summary=logs=>by(api.audit({case:mkCase(),logs}),'residuals');
 const pair=[l('U','initialResidual',[.2,.1,.05]),l('U','finalResidual',[.01,.005,.001])];
 assert.equal(summary(pair).status,'verified');
 for(const changed of [
 {...pair[1],sourcePath:'case12/log.old'},
 {...pair[1],logSubIter:1},
 {...pair[1],t:[1,2,3]},
 {...pair[1],t:[0,1,2.000001]},
 {...pair[1],derivedKind:'difference'},
 {...pair[1],sourcePath:'',fileName:''}
 ]) assert.notEqual(summary([pair[0],changed]).status,'verified','Do not pair unrelated solver histories');
 assert.equal(summary([...pair,{...pair[1]}]).status,'warning','Ambiguous duplicate source histories');
 assert.equal(summary(pair.map(x=>({...x,sourcePath:''}))).status,'warning','No source identity');
 assert.equal(summary(pair.map(x=>({...x,t:Float64Array.from(x.t)}))).status,'verified');
 assert.equal(summary([pair[0],{...pair[1],y:[1,NaN,2]}]).status,'error');
 const timeMissing=api.audit({case:mkCase(),runtime:api.runtime('Exec : foamRun\nSolving for U\nExecutionTime = 5 s\nEnd\n')});
 assert.equal(by(timeMissing,'completion').status,'warning','End without physical clock is evidence of marker only');
 assert.equal(timeMissing.runtimeEvidence.latestTime_s,null);
 console.log('Exact source file, subiteration and clock residual pairing plus missing physical end clock PASS');
}

// An invalid authoritative Time marker is evidence of a bad clock, not a
// line to silently discard before reporting a verified terminal End.
{
 for(const bad of ['NaN','1e999','','broken']){
  const runtime=api.runtime('Time = 10\nTime = '+bad+'\nEnd');
  assert.equal(runtime.completion,'invalid-clock');assert.equal(runtime.invalidClockCount,1);
  assert.equal(by(api.audit({case:mkCase(),runtime}),'completion').status,'error');
 }
 const rank=api.runtime('Time = 10\n[1] Time = NaN\nEnd');assert.equal(rank.completion,'explicit-end-reported');
 const malformed=mkCase();malformed.discoveryModel.fields[0].dimensions='[0 30 0 0 0 0]';
 assert.equal(by(api.audit({case:malformed}),'dimensions').status,'error');
 malformed.discoveryModel.fields[0].dimensions='[0 0 0 1.0 0 0 0]';
 assert.equal(by(api.audit({case:malformed}),'dimensions').status,'verified');
 console.log('Invalid authoritative clocks and malformed original dimension vectors PASS');
}
