'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test');
const {checkChain,verify,STEWARD_SUBJECT}=require('./granada_native_qa_lineage.cjs');
const sha=n=>String(n).padStart(40,'0'),blob=n=>'100644 blob '+sha(n);
const a=sha(1),b=sha(2),c=sha(3);
const base=new Map([['README.md',blob(1)],['docs/GIT_AUDIT_LOG.md',blob(1)],['reports/file-governance/SUMMARY.json',blob(1)],['desktop/src/FoamLensDesktop/Program.cs',blob(1)],['tools/native-quality/foamlensMeshQuality.C',blob(1)]]);
const mutate=(t,p,v)=>{const next=new Map(t);if(v==null)next.delete(p);else next.set(p,v);return next};
const rec=(s,p,subject,tree)=>({sha:s,parents:[p],subject,tree});
const progress=mutate(base,'docs/GIT_AUDIT_LOG.md',blob(2)),steward=mutate(progress,'reports/file-governance/SUMMARY.json',blob(2));
const rows=[rec(b,a,'docs(granada): checkpoint',progress),rec(c,b,STEWARD_SUBJECT,steward)];
test('exact and real observed administrative sequence retain original SHA, no release',()=>{
 assert.equal(checkChain(a,a,base,base,[]).exactSha,true);
 const r=checkChain(a,c,base,steward,rows);assert.equal(r.exactSha,false);assert.equal(r.testedSha,a);assert.equal(r.observedSha,c);assert.equal(r.commits.length,2);assert.equal(r.releaseReady,false)
});
test('reject product, hidden revert, unrelated parent, forged stewardship and unsafe modes',()=>{
 for(const [p,value] of [['desktop/src/FoamLensDesktop/Program.cs',blob(2)],['tools/native-quality/foamlensMeshQuality.C',blob(2)],['README.md','120000 blob '+sha(2)],['README.md',null],['docs/PROJECT_PROGRESS.md',blob(2)]]){
  const t=mutate(base,p,value);assert.throws(()=>checkChain(a,b,base,t,[rec(b,a,'docs(granada): spoof',t)]))
 }
 const p=mutate(base,'desktop/src/FoamLensDesktop/Program.cs',blob(2));
 assert.throws(()=>checkChain(a,c,base,base,[rec(b,a,'docs(granada): spoof',p),rec(c,b,'docs(granada): revert',base)]));
 assert.throws(()=>checkChain(a,b,base,progress,[rec(b,c,'docs(granada): checkpoint',progress)]));
 assert.throws(()=>checkChain(a,b,base,progress,[rec(b,a,STEWARD_SUBJECT,progress)]));
 assert.equal(checkChain(a,b,base,progress,[rec(b,a,'unknown subject but verified docs-only',progress)]).changedPaths[0],'docs/GIT_AUDIT_LOG.md');
 assert.throws(()=>checkChain(a,b,base,progress,[]));
 assert.throws(()=>checkChain(a,b,base,progress,[{...rec(b,a,'docs(granada): merge',progress),parents:[a,c]}]));
 assert.throws(()=>checkChain('HEAD',b,base,progress,rows));
});
test('fixture-only comparison permits explicit QA and managed instruction delta but no product/build changes',()=>{
 let t=mutate(base,'tools/granada_native_qa_lineage.cjs',blob(2));
 const r=[{...rec(b,a,'Merge QA',t),parents:[a,c]}];
 assert.equal(checkChain(a,b,base,t,r,'fixture').mode,'fixture');
 assert.throws(()=>checkChain(a,b,base,t,r,'live'));
 t=mutate(base,'.github/workflows/build-foamlens-desktop.yml',blob(2));
 assert.throws(()=>checkChain(a,b,base,t,[rec(b,a,'QA',t)],'fixture'));
 const p=mutate(base,'desktop/src/FoamLensDesktop/Program.cs',blob(2));
 assert.throws(()=>checkChain(a,c,base,base,[rec(b,a,'QA',p),rec(c,b,'QA revert',base)],'fixture'));
});
test('actual temporary Git commits: real ancestry, no endpoint-only shortcut',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
 const repo=fs.mkdtempSync(path.join(os.tmpdir(),'foamlens-qa-lineage-'));
 const g=(...args)=>execFileSync('git',['-C',repo,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 const put=(p,s)=>{const file=path.join(repo,p);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,s)};
 const commit=m=>{g('add','-A');g('commit','-qm',m);return g('rev-parse','HEAD')};
 try{
  g('init','-q');g('config','user.email','synthetic@example.invalid');g('config','user.name','Synthetic QA');g('config','core.autocrlf','false');
  put('README.md','base');put('docs/GIT_AUDIT_LOG.md','base');put('desktop/src/FoamLensDesktop/Program.cs','original');const first=commit('fixture');
  put('docs/GIT_AUDIT_LOG.md','next');const second=commit('docs(granada): checkpoint');
  assert.equal(verify(repo,first,second,'live').commits.length,1);
  // Reproduce the live Dec 10 failure: progress and File Steward commits
  // accumulated during six genuine Windows starts; none edited the product.
  let administrative=second;
  for(let i=0;i<8;i++){
   put('docs/GIT_AUDIT_LOG.md','checked administrative progress '+i);
   administrative=commit(i%2?'chore(progress): verified state':'docs(Granada): verified state')
  }
  const actual=verify(repo,first,administrative,'live');
  assert.equal(actual.commits.length,9,'more than four real first-parent administrative commits');
  assert.deepEqual(actual.changedPaths,['docs/GIT_AUDIT_LOG.md']);
  assert.equal(actual.releaseReady,false,'administrative QA continuity cannot grant release');
  put('desktop/src/FoamLensDesktop/Program.cs','mutated');commit('docs(granada): spoof');
  put('desktop/src/FoamLensDesktop/Program.cs','original');const last=commit('docs(granada): revert');
  assert.throws(()=>verify(repo,first,last,'live'));assert.throws(()=>verify(repo,first,last,'fixture'));
 }finally{fs.rmSync(repo,{recursive:true,force:true})}
});

test('unbounded in-memory first-parent history checks every intermediate tree including hidden edits',()=>{
 let prior=base,old=a,records=[];
 for(let i=0;i<9;i++){
  const next=mutate(prior,'docs/GIT_AUDIT_LOG.md',blob(70+i)),shaNext=sha(70+i);
  records.push(rec(shaNext,old,i%2?'chore(progress): record evidence':'docs(Granada): progress',next));
  prior=next;old=shaNext
 }
 const pass=checkChain(a,old,base,prior,records);
 assert.equal(pass.commits.length,9);assert.equal(pass.releaseReady,false);
 const hijack=mutate(records[4].tree,'desktop/src/FoamLensDesktop/Program.cs',blob(99));
 const forged=records.map((r,i)=>i===4?{...r,tree:hijack}:r);
 assert.throws(()=>checkChain(a,old,base,prior,forged),/Non-allowlisted|Unexpected commit path/);
});

test('G37 postmerge legacy checkpoint is bound to the exact audited SHA, subject and three progress paths',()=>{
 const legacy='4662c84b16124877fcaed7f811d36aab4a2517d4',subject='docs: record integrated G37 six native passes and exact merge';
 const r=checkChain(a,legacy,base,progress,[rec(legacy,a,subject,progress)]);
 assert.equal(r.testedSha,a);assert.equal(r.observedSha,legacy);assert.equal(r.releaseReady,false);
 assert.throws(()=>checkChain(a,b,base,progress,[rec(b,a,subject,progress)]));
 assert.throws(()=>checkChain(a,legacy,base,progress,[rec(legacy,a,'docs: another report',progress)]));
 for(const [p,v] of [['README.md',blob(2)],['desktop/src/FoamLensDesktop/Program.cs',blob(2)],['docs/GIT_AUDIT_LOG.md','120000 blob '+sha(2)],['docs/GIT_AUDIT_LOG.md',null]]){
  const t=mutate(base,p,v);
  assert.throws(()=>checkChain(a,legacy,base,t,[rec(legacy,a,subject,t)]));
 }
 assert.throws(()=>checkChain(a,legacy,base,progress,[{...rec(legacy,a,subject,progress),parents:[a,c]}]));
});
