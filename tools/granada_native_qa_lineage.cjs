'use strict';
// Read-only provenance check. Live source and fixture ancestry are distinct
// claims. Neither is a release gate or proof of native execution.
const STEWARD_SUBJECT='chore(file-steward): refresh local audit findings [skip ci]';
const STEWARD=['docs/audits/FILE_GOVERNANCE_LOG.md','reports/file-governance/FILE_GOVERNANCE.json','reports/file-governance/FILE_GOVERNANCE.md','reports/file-governance/SUMMARY.json'];
const PROGRESS=['.michelslab/project-progress.json','README.md','docs/GIT_AUDIT_LOG.md','docs/PROJECT_PROGRESS.md'];
// Public stable release notes are documentation, not native executable inputs.
// v1.8.30 published while six original G37 native runs were active; the
// previous whitelist rejected these two 100644 docs despite unchanged code.
// This allowlist NEVER includes installer, frontend, csproj, workflows or DLLs.
const RELEASE_NOTES=['CHANGELOG.md','desktop/README.md'];
const FIXTURE_QA=[
 '.github/workflows/granada-g37-real-b13-play-stress.yml',
 'tools/granada_g37_real_b13_play_stress.ps1','tools/granada_g37_real_b13_stress_guards.test.cjs',
 'tools/granada_g37_per_restart_source_gate.cjs','tools/granada_g37_per_restart_source_gate.test.cjs',
 'docs/GRANADA_G14B_G37_PER_START_SOURCE_PNG_2026-11-03.md','docs/GRANADA_G62_G37_FRESH_B13_ARTIFACT_2026-10-30.md',
 '.github/workflows/granada-g23-windows-profile-lifecycle.yml',
 'tools/granada_g23_windows_install_profile_lifecycle.ps1','tools/granada_g23_windows_install_profile_lifecycle.test.cjs',
 'tools/granada_native_qa_lineage.cjs','tools/granada_native_qa_lineage.test.cjs',
 'AGENTS.md','.github/copilot-instructions.md'
];
const ADMIN=new Set([...STEWARD,...PROGRESS,...RELEASE_NOTES]),FIXTURE=new Set([...ADMIN,...FIXTURE_QA]);
function need(v,message){if(!v)throw Error(message)}
function exactSha(s){need(typeof s==='string'&&/^[a-f0-9]{40}$/.test(s),'Full exact SHA required');return s}
function pathsChanged(a,b){
 return [...new Set([...a.keys(),...b.keys()])].filter(p=>a.get(p)!==b.get(p)).sort()
}
function regular(v){return typeof v==='string'&&/^100644 blob [a-f0-9]{40}$/.test(v)}
// One audited legacy checkpoint (three regular progress files, no product changes).
// Do not admit other docs: subjects, even if they repeat the historical wording.
const LEGACY_G37_PROGRESS_SHA='4662c84b16124877fcaed7f811d36aab4a2517d4';
const LEGACY_G37_PROGRESS_SUBJECT='docs: record integrated G37 six native passes and exact merge';
function allowedLive(subject,sha){
 // Compatibility with one historical signed-off three-file receipt: either
 // half of that identity without the other is still invalid.
 if(sha===LEGACY_G37_PROGRESS_SHA||subject===LEGACY_G37_PROGRESS_SUBJECT){
  need(sha===LEGACY_G37_PROGRESS_SHA&&subject===LEGACY_G37_PROGRESS_SUBJECT,
    'Incorrect historical administrative checkpoint identity');
  return new Set(['.michelslab/project-progress.json','docs/GIT_AUDIT_LOG.md','docs/PROJECT_PROGRESS.md'])
 }
 if(subject===STEWARD_SUBJECT)return new Set(STEWARD);
 // File-tree changes, *not* ever-changing English commit titles, determine
 // whether the product could have changed during native execution. No code,
 // workflow, installer, fixture or build file is allowed in this scope.
 need(typeof subject==='string'&&subject.length>0&&subject.length<=512&&
   !/[\r\n]/.test(subject),'Invalid administrative commit message');
 return ADMIN
}
// record trees map each tracked leaf to mode/type/object ID. All changed
// paths are compared for EVERY first-parent step, not only endpoints.
function checkChain(tested,observed,base,end,records,mode='live'){
 exactSha(tested);exactSha(observed);need(['live','fixture'].includes(mode),'Unknown lineage mode');
 need(Array.isArray(records)&&(mode!=='fixture'||records.length<=256),'Invalid lineage records or fixture operational limit exceeded');
 const all=mode==='live'?ADMIN:FIXTURE,delta=pathsChanged(base,end);
 need(delta.every(p=>all.has(p)),'Non-allowlisted tracked tree change');
 let previous=tested,prior=base;const commits=[];
 for(const row of records){
  exactSha(row.sha);need(row.sha!==previous&&Array.isArray(row.parents)&&row.parents[0]===previous,'Not a first-parent descendant');
  if(mode==='live')need(row.parents.length===1,'Live audit drift must be linear');
  const scope=mode==='live'?allowedLive(row.subject,row.sha):FIXTURE;
  const paths=pathsChanged(prior,row.tree);
  need(paths.length>0&&paths.every(p=>scope.has(p)),'Unexpected commit path or empty commit');
  for(const p of paths){
   const old=prior.get(p),next=row.tree.get(p);
   need(regular(next)&&(old===undefined&&mode==='fixture'&&FIXTURE_QA.includes(p)||regular(old)),'Unsafe added/deleted/mode-changed audit file');
  }
  commits.push({sha:row.sha,paths});previous=row.sha;prior=row.tree
 }
 need(previous===observed&&pathsChanged(prior,end).length===0,'Incomplete first-parent lineage');
 return {schema:'foamlens/native-qa-lineage/1',mode,testedSha:tested,observedSha:observed,exactSha:tested===observed,changedPaths:delta,commits,releaseReady:false}
}
function gitReader(repo){
 const {execFileSync}=require('node:child_process'),{TextDecoder}=require('node:util');
 function git(...args){return new TextDecoder('utf-8',{fatal:true}).decode(execFileSync('git',['--no-replace-objects','-C',repo,...args],{maxBuffer:32*1024*1024,stdio:['ignore','pipe','pipe']}))}
 function tree(sha){const map=new Map();for(const row of git('ls-tree','-r','-z',sha).split('\0')){
  if(!row)continue;const t=row.indexOf('\t');need(t>0,'Malformed tree');const id=row.slice(0,t),p=row.slice(t+1);
  need(!map.has(p)&&/^[0-7]{6} (blob|commit) [a-f0-9]{40}$/.test(id),'Invalid or duplicate tracked tree entry');map.set(p,id)
 }return map}
 return {git,tree}
}

// Stream first-parent changes through Git's raw tree diff, not one entire
// 650+ entry tree per administrative commit. This catches even a product edit
// subsequently reverted and accepts arbitrary numbers of safe doc-only commits.
function verifyLive(repo,tested,observed,reader){
 const {git,tree}=reader,initial=tree(tested),end=tree(observed);
 const overall=pathsChanged(initial,end);
 need(overall.every(p=>ADMIN.has(p)),'Live QA source tree changed during native execution');
 const ids=git('rev-list','--first-parent','--reverse',tested+'..'+observed).trim().split(/\s+/).filter(Boolean);
 let previous=tested;const commits=[];
 for(const sha of ids){
  exactSha(sha);
  const parents=git('show','-s','--format=%P',sha).trim().split(/\s+/).filter(Boolean);
  need(parents.length===1&&parents[0]===previous,'Live QA lineage is not a linear first-parent continuation');
  const subject=git('show','-s','--format=%s',sha).trim(),scope=allowedLive(subject,sha);
  const raw=git('diff-tree','--no-commit-id','--raw','--no-renames','-r','-z',previous,sha);
  const cells=raw.split('\0'),paths=[];
  for(let i=0;i<cells.length;){
   const header=cells[i++];if(!header)continue;
   const match=/^:(\d{6}) (\d{6}) ([a-f0-9]{40}) ([a-f0-9]{40}) M$/.exec(header);
   need(match&&match[1]==='100644'&&match[2]==='100644'&&match[3]!==match[4],
     'Unsafe added, deleted, symlinked, merged or mode-changed native QA file');
   const path=cells[i++];
   need(typeof path==='string'&&scope.has(path)&&!paths.includes(path),
     'Unexpected native QA source path or duplicate diff');
   paths.push(path)
  }
  need(paths.length>0,'Empty administrative change is not a verifiable native QA descendant');
  commits.push({sha,paths:paths.sort()});
  previous=sha
 }
 need(previous===observed,'Incomplete native QA first-parent history');
 return {schema:'foamlens/native-qa-lineage/1',mode:'live',testedSha:tested,
  observedSha:observed,exactSha:tested===observed,changedPaths:overall,
  commits,releaseReady:false}
}

function verify(repo,tested,observed,mode){
 exactSha(tested);exactSha(observed);need(['live','fixture'].includes(mode),'Unknown native QA lineage mode');
 const reader=gitReader(repo),{git,tree}=reader;
 for(const sha of [tested,observed])need(git('cat-file','-t',sha).trim()==='commit','Expected actual commit object');
 git('merge-base','--is-ancestor',tested,observed);
 if(mode==='live')return verifyLive(repo,tested,observed,reader);
 const ids=git('rev-list','--first-parent','--reverse',tested+'..'+observed).trim().split(/\s+/).filter(Boolean);
 need(ids.length<=256,'Fixture administrative chain operational budget exceeded');
 const records=ids.map(sha=>({sha,parents:git('show','-s','--format=%P',sha).trim().split(/\s+/),subject:git('show','-s','--format=%s',sha).trim(),tree:tree(sha)}));
 return checkChain(tested,observed,tree(tested),tree(observed),records,mode)
}
if(require.main===module){
 try{const [repo,tested,observed,mode]=process.argv.slice(2);need(repo&&mode,'Usage: node granada_native_qa_lineage.cjs REPO TESTED_SHA OBSERVED_SHA live|fixture');process.stdout.write(JSON.stringify(verify(repo,tested,observed,mode))+'\n')}
 catch(e){process.stderr.write('Native QA provenance blocked: '+String(e.message).split('\n')[0]+'\n');process.exitCode=1}
}
module.exports={checkChain,verify,pathsChanged,STEWARD_SUBJECT,STEWARD,PROGRESS,RELEASE_NOTES,FIXTURE_QA};
