'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{test}=require('node:test');
const root=path.resolve(__dirname,'..');
const ps=fs.readFileSync(path.join(root,'tools/granada_g37_real_b13_play_stress.ps1'),'utf8');
const source=fs.readFileSync(path.join(root,'desktop/src/FoamLensDesktop/Program.cs'),'utf8');
const wf=fs.readFileSync(path.join(root,'.github/workflows/granada-g37-real-b13-play-stress.yml'),'utf8');
function guarded(p,c,w){
 assert.match(c,/playNotCollapsed=!!playRect&&playRect\.width>=100&&playRect\.height>=28/,'must keep unchanged real 1140 Play geometry');
 assert.match(c,/throw new InvalidOperationException\("Real Field toolbar\/canvas geometry or physical region evidence failed/,'native original physical Field failures stay fail closed');
 assert.match(p,/RUNNER_ENVIRONMENT -eq 'github-hosted'/,'never touch a user workstation');
 assert.match(p,/FOAMLENS_SMOKE_OPENFOAM_CASE=\$fixture/,'actually load measured B13 OpenFOAM fields');
 assert.match(p,/B13_prghPressure_airGapOF14\/9\.8\/\$r\/T/,'actual metal+mold at 9.8 seconds');
 assert.match(p,/FOAMLENS_SMOKE_EXPECT_REGIONS='metal;mold'/,'real two-region gate');
 assert.match(p,/FOAMLENS_SMOKE_MIN_CASES='4'/,'preserve five-case case selector');
 assert.match(p,/foreach\(\$n in 1\.\.3\)\{\s*Native-Smoke \$exe 'portable' \$n/,'require three Portable native starts');
 assert.match(p,/Native-Smoke \$installedExe 'installed' \$n\s*\}/,'require three Installed native starts');
 const firstInno=p.indexOf('Run-Inno $installerExe $installOptions');
 assert.ok(firstInno>=0 && firstInno < p.indexOf("Native-Smoke $exe 'portable' $n"),'original Windows Inno MUST install before any six-run WebView2 subprocesses');
 assert.match(p,/function Run-Inno\(\[string\]\$path,\[string\[\]\]\$installOptions,\[string\]\$label\)/,'installer must use explicit bound arguments, not PowerShell automatic $args');
 assert.match(p,/Start-Process -FilePath \$path -ArgumentList \$installOptions -PassThru/,'silent Inno options must be passed to real setup process');
 assert.doesNotMatch(p,/\[string\[\]\]\$args/,'PowerShell reserved $args caused silent setup to become interactive');
 assert.match(p,/installOptions=@\('\/VERYSILENT'/,'genuine silent installer options must be present');
 assert.match(p,/FOAMLENS_BRAND_EVIDENCE_DIR=/,'require real native Field screenshots');
 assert.match(p,/field-wide\.png/,'must inspect 1140px rendered Field');
 assert.match(p,/field-compact\.png/,'must inspect compact Field');
 assert.match(p,/FoamLens real OpenFOAM packaged runtime smoke passed/,'real science, not fake renders');
 assert.match(p,/FoamLens Windows smoke test passed/,'real original Play/Camera native gate');
 assert.match(p,/Get-FileHash -LiteralPath \$installedExe/,'installed and portable identical');
 assert.match(p,/originalProductReleaseReady=\$false/,'no false stable release');
 assert.match(w,/run-id: \$\{\{ env\.G37_B13_FIXTURE_RUN_ID \}\}/,'must download independently produced source-verified B13 artifact');
 assert.match(w,/\$sourceJobs\.Count -ne 1/,'original QuickCup builder must complete successfully');
 assert.match(w,/\$fixtureArtifacts\.Count -ne 1/,'artifact must be unique, real and unexpired');
 assert.doesNotMatch(w,/run-id:\s*\d+/,'no permanently pinned expiring artifact run id');
 assert.match(w,/QuickCup-MultiCase-Windows-runtime/,'real 407 MB original B13 fixture');
 assert.match(w,/actions: read/,'read-only artifact permission');
 assert.match(w,/originalProductSourceUntouched -ne \$true/,'fail closed if source is changed');
 assert.match(w,/completedAttempts\.Count -ne 6/,'six source-backed original real starts required');
 assert.doesNotMatch(w,/continue-on-error:\s*true|contents:\s*write/,'do not waive errors or permit publishing');
}
test('real six-cycle Windows B13 stress contract and original product checks remain immutable',()=>guarded(ps,source,wf));
test('negative regression: missing Installed cycles cannot be green',()=>{
 assert.throws(()=>guarded(ps.replace("Native-Smoke $installedExe 'installed' $n","Write-Host skipped"),source,wf),/three Installed/);
});
test('negative regression: installer before WebView2 is required to avoid real Inno lock contention',()=>{
 const moved=ps.replace('Run-Inno $installerExe $installOptions',"Write-Host 'skipped setup'");
 assert.throws(()=>guarded(moved,source,wf),/original Windows Inno MUST install/);
});
test('negative regression: do not use PowerShell reserved automatic $args for Inno Setup',()=>{
 const broken=ps.replace('function Run-Inno([string]$path,[string[]]$installOptions,[string]$label)',
                         'function Run-Inno([string]$path,[string[]]$args,[string]$label)');
 assert.throws(()=>guarded(broken,source,wf),/explicit bound arguments/);
});
test('negative regression: original physical Play width cannot be lowered',()=>{
 assert.throws(()=>guarded(ps,source.replace('playRect.width>=100','playRect.width>=68'),wf),/unchanged real 1140 Play/);
});
test('negative regression: missing actual QuickCup case cannot be called a physical run',()=>{
 assert.throws(()=>guarded(ps.replace('FOAMLENS_SMOKE_OPENFOAM_CASE=$fixture','FOAMLENS_SMOKE_OPENFOAM_CASE=\"\"'),source,wf),/measured B13/);
});
test('negative regression: cannot mark original stable ready',()=>{
 assert.throws(()=>guarded(ps.replace('originalProductReleaseReady=$false','originalProductReleaseReady=$true'),source,wf),/false stable/);
});

test('negative regression: a nonzero native exit must emit sanitized stage and failed cycle before raw log cleanup',()=>{
 assert.match(ps,/function Safe-FailureEvidence\(\[string\]\$nativeLog/);
 assert.match(ps,/if\(\$p\.ExitCode -ne 0\)/);
 assert.match(ps,/\$script:failureEvidence=Safe-FailureEvidence \$rawFailure \$variant \$n/);
 assert.match(ps,/sanitizedFailure=\$script:failureEvidence/);
 assert.match(ps,/fieldLayoutFailure=\$true/);
 assert.match(ps,/playNotCollapsed/);
 assert.match(ps,/fieldContractJsonParseable/);
 assert.match(ps,/nonScientificPixelMeasures/);
 const damaged=ps.replace('$script:failureEvidence=Safe-FailureEvidence $rawFailure $variant $n ([int]$p.ExitCode)',
   'Write-Host unchecked');
 assert.doesNotMatch(damaged,/\$script:failureEvidence=Safe-FailureEvidence \$rawFailure \$variant \$n/);
});
test('failure evidence cannot print raw WebView2 logs, images or privately sourced field values',()=>{
 assert.doesNotMatch(ps,/Write-(?:Host|Output)\s+\$(?:rawFailure|nativeLog|raw)\b/);
 const uploadOnly=wf.split('uses: actions/upload-artifact@v4').at(-1);
 assert(uploadOnly!==wf,'original sanitized artifact upload guard absent');
 assert.match(uploadOnly,/path:\s*g37-sanitized\/report\.json/);
 assert.doesNotMatch(uploadOnly,/path:\s*(?:quickcup-runtime-fixture|g37-private-raw-WebView2)/);
 assert.match(ps,/if\(Test-Path -LiteralPath \$captures\)\{Remove-Item -LiteralPath \$captures/);
 assert.match(ps,/realQuickCupCompleted=\$nativeLog\.Contains/);
 assert.match(ps,/secondViewCompleted=\$nativeLog\.Contains/);
});

test('post-merge File Steward audit records are allowed but no product science or Field owner files are granted',()=>{
 const list=wf.match(/\$allowed=@\(([\s\S]*?)\)/);
 assert.ok(list,'G37 requires explicit allowed-file list');
 for(const p of ['docs/audits/FILE_GOVERNANCE_LOG.md','reports/file-governance/FILE_GOVERNANCE.json','reports/file-governance/FILE_GOVERNANCE.md','reports/file-governance/SUMMARY.json'])assert.ok(list[1].includes("'"+p+"'"),p);
 assert.doesNotMatch(list[1],/desktop\/src|\.github\/workflows\/build-foamlens-desktop\.yml/,'original live product source is never an allowed G37 change');
 const csFiles=[...list[1].matchAll(/'([^']+\.cs)'/g)].map(m=>m[1]);
 assert.deepEqual(csFiles,['tools/granada_g27_culture_probe/Program.cs'],'only independent G27 QA witness C# is permitted, never a product C# source file');
});

test('G40 main reentry binds live main SHA; QA branch owns only its explicit diff',()=>{
 assert.match(wf,/\$runRef='\$\{\{ github\.ref \}\}'/,'evaluate actual GitHub run ref');
 assert.match(wf,/\$currentMain=\(\(git ls-remote origin refs\/heads\/main\)/,'resolve real live main SHA');
 assert.match(wf,/if\(\$runRef -eq 'refs\/heads\/main'\)/,'main is checked independently');
 assert.match(wf,/if\(\$sha -ne \$currentMain\)/,'never run a stale main binary as latest');
 assert.match(wf,/elseif\(\$runRef -in @\(/,'QA branch needs a separate ownership rule');
 assert.match(wf,/\$branchBase=\(git merge-base HEAD origin\/main\)/,'diff against branch point, not obsolete G37 main');
 assert.match(wf,/git diff --name-only \$branchBase HEAD/,'check only QA branch changes');
 assert.match(wf,/\} else \{throw 'G37 unrecognized Git ref/,'ref must be allowlisted');
 const mainScope=wf.split("if($runRef -eq 'refs/heads/main'){")[1]?.split("} elseif($runRef")[0]||'';
 assert.match(mainScope,/node tools\/granada_native_qa_lineage\.cjs \. \$sha \$currentMain live/,'after-trigger main drift must compare original exact native source with audited latest main');
 assert.match(mainScope,/\$LASTEXITCODE -ne 0\)\{throw 'G42 unverified main product or administrative lineage'/,'no bypass of provenance helper');
 assert.doesNotMatch(mainScope,/git diff --name-only \$historicalBase/,'reject broad historical-basis product source false positives');
 const allowlist=wf.match(/\$allowed=@\(([\s\S]*?)\)/)?.[1]||'';
 assert.ok(allowlist.includes("'docs/GRANADA_G40_G37_MAIN_REENTRY_2026-10-27.md'"));
 assert.doesNotMatch(allowlist,/desktop\/src/,'never permit product owner changes on a QA branch');
});

test('G40 main automatically checks relevant original Field changes, not metadata-only commits',()=>{
 const push=wf.split('  push:')[1]?.split('  workflow_dispatch:')[0]||'';
 assert.match(push,/\r?\n\s+- main\r?\n/,'current real main must trigger original B13 regression on Windows CRLF and Unix LF');
 assert.match(push,/\r?\n\s+paths:\r?\n/,'path filter required on Windows CRLF and Unix LF');
 for(const file of [
   '.github/workflows/granada-g37-real-b13-play-stress.yml',
   'tools/granada_g37_real_b13_play_stress.ps1',
   'desktop/src/FoamLensDesktop/Program.cs',
   'desktop/src/FoamLensDesktop/frontend/v14-zz-field-workspace.js',
   'desktop/src/FoamLensDesktop/frontend/v31-granada-wide-field-ribbon.js',
   'desktop/src/FoamLensDesktop/frontend/v32-granada-field-cameras.js',
   'desktop/src/FoamLensDesktop/frontend/v33-granada-wide-play-cascade-guard.js'
 ])assert.ok(push.includes("'"+file+"'"),'missing science/Field watcher '+file);
 // Product-scoped globs are required for future source changes; a global
 // or documentation glob remains forbidden by the same authoritative guard.
 fullProductReentryGuard(wf);
 assert.match(wf,/run-id: \$\{\{ env\.G37_B13_FIXTURE_RUN_ID \}\}/,'must use original independently produced real fixture');
 assert.match(wf,/completedAttempts\.Count -ne 6/,'must never drop six real native attempts');
});

test('G42 original tested SHA is immutable, bounded per-commit lineage is required and final live source is checked',()=>{
 const guard=workflow=>{
  const main=workflow.split("if($runRef -eq 'refs/heads/main'){")[1]?.split("} elseif($runRef")[0]||'';
  assert.match(main,/git fetch --no-tags origin main/);
  assert.match(main,/git merge-base --is-ancestor \$sha \$currentMain/);
  assert.match(main,/node tools\/granada_native_qa_lineage\.cjs \. \$sha \$currentMain live/);
  assert.match(main,/\$LASTEXITCODE -ne 0\)\{throw 'G42 unverified main product or administrative lineage'/);
  assert.match(main,/\$stillCurrent -ne \$currentMain/);
  assert.match(workflow,/\$sha -ne '\$\{\{ github\.sha \}\}'/);
  assert.match(workflow,/node tools\/granada_native_qa_lineage\.cjs \. \$env:G37_ACTUAL_SHA \$endMain live/);
  assert.match(workflow,/\$still -ne \$endMain/);
  assert.match(workflow,/originalProductReleaseReady -ne \$false/);
 };
 guard(wf);
 for(const changed of [
  wf.replace('git merge-base --is-ancestor $sha $currentMain','Write-Host trust-all'),
  wf.replace('node tools/granada_native_qa_lineage.cjs . $sha $currentMain live','Write-Host trust-all'),
  wf.replace("$LASTEXITCODE -ne 0){throw 'G42 unverified main product or administrative lineage'","$false){throw 'G42 unverified main product or administrative lineage'"),
  wf.replace('$stillCurrent -ne $currentMain','$false'),
  wf.replace('node tools/granada_native_qa_lineage.cjs . $env:G37_ACTUAL_SHA $endMain live','Write-Host trust-all')
 ])assert.throws(()=>guard(changed));
});

test('G57 smoke-only numerical case is isolated from original normal WebView2 user session',()=>{
  assert.match(source,/var originalWebView2Data = Path\.Combine\(/,
    'normal WebView2 persistent user data root must be explicit');
  assert.match(source,/var isolatedG56Smoke = _smokeTest && string\.Equals\(/,
    'G56 WebView2 isolation must require original packaged --smoke-test');
  assert.match(source,/Environment\.GetEnvironmentVariable\("FOAMLENS_SMOKE_TIMESERIES_B13"\)/,
    'G56 isolated profile requires exact opt-in smoke flag');
  assert.match(source,/\? Path\.Combine\(originalWebView2Data, "G56-PrivateNumericSmoke"\)\s*: originalWebView2Data;/,
    'regular product user profile must be completely unchanged');
  assert.match(source,/CoreWebView2Environment\.CreateAsync\(null, userData, options\)/,
    'actual rendered native browser must bind scoped profile, not a fake stub');
  assert.match(ps,/G57 SANITIZED numerical witness:/,
    'numerical source evidence must surface boolean-only original real success');
  assert.match(ps,/G57 SANITIZED native completion:/,
    'later Installed failure must not hide earlier real Portable source validation');
  assert.match(ps,/Need \(\$script:attempts\.Count -eq 6\)/,
    'six genuine native starts remain mandatory even after G56 proof');
});

test('G62 fixture resolver fails closed on missing source provenance',()=>{
 const guard=w=>{
  assert.match(w,/git merge-base --is-ancestor \$candidate\.head_sha \$source/);
  assert.match(w,/node tools\/granada_native_qa_lineage\.cjs \. \$candidate\.head_sha \$source fixture/);
  assert.match(w,/\$jobs\.total_count -ne @\(\$jobs\.jobs\)\.Count/);
  assert.match(w,/\$artifactList\.total_count -ne @\(\$artifactList\.artifacts\)\.Count/);
  assert.match(w,/\$artifact\.digest -notmatch '\^sha256:/);
  assert.match(w,/\$artifact\.expired -ne \$false/);
  assert.match(w,/G37_B13_FIXTURE_ARTIFACT_ID=/);
  assert.match(w,/G37_B13_FIXTURE_DIGEST=/);
  assert.match(w,/\$sourceJobs\.Count -ne 1/);
  assert.match(w,/\$fixtureArtifacts\.Count -ne 1/);
  assert.match(w,/if\(-not \$resolved\)\{throw 'G62:/);
  assert.doesNotMatch(w,/run-id:\s*\d+/);
 };
 guard(wf);
 for(const broken of [
  wf.replace('git merge-base --is-ancestor $candidate.head_sha $source','Write-Host trust-any'),
  wf.replace('node tools/granada_native_qa_lineage.cjs . $candidate.head_sha $source fixture','Write-Host trust-all'),
  wf.replace('$artifactList.total_count -ne @($artifactList.artifacts).Count','$false'),
  wf.replace('$jobs.total_count -ne @($jobs.jobs).Count','$false'),
  wf.replace('$sourceJobs.Count -ne 1','$false'),
  wf.replace('$fixtureArtifacts.Count -ne 1','$false'),
  wf.replace('if(-not $resolved){throw','if($false){throw'),
  wf.replace('run-id: $'+'{{ env.G37_B13_FIXTURE_RUN_ID }}','run-id: 40439636990')
 ])assert.throws(()=>guard(broken));
});
test('G62 PR verifies source but never runs native six-cycle job before merge',()=>{
 assert.match(wf,/pull_request:\s*\n\s*branches:\s*\n\s*- main/);
 assert.match(wf,/six-genuine-native-windows-B13:\s*\n\s*if: \$\{\{ github.event_name != 'pull_request' \}\}/);
});

test('G37 source version binds build, real executable, installer path and final six-cycle receipt',()=>{
 const guard=(w,p)=>{
  assert.match(w,/SelectNodes\('\/Project\/PropertyGroup\/Version'\)/);
  assert.match(w,/\$versions\.Count -ne 1/);
  assert.match(w,/G37_SOURCE_VERSION=\$v/);
  assert.match(w,/\/DMyAppVersion=\$v/);
  assert.match(w,/-SourceVersion \$env:G37_SOURCE_VERSION/);
  assert.match(w,/\$r\.sourceVersion -cne \$env:G37_SOURCE_VERSION/);
  assert.match(w,/\$r\.portableFileVersionVerified -ne \$true/);
  assert.match(p,/\[Parameter\(Mandatory\)\]\[string\]\$SourceVersion/);
  assert.match(p,/FoamLens-Setup-v\$SourceVersion\.exe/);
  assert.match(p,/\$numericFileVersion -ceq "\$SourceVersion\.0"/);
  assert.match(p,/sourceVersion=\$SourceVersion/);
  assert.doesNotMatch(w+p,/1\.8\.10/);
 };
 guard(wf,ps);
 for(const broken of [wf.replace('/DMyAppVersion=$v','/DMyAppVersion=1.8.10'),wf.replace('-SourceVersion $env:G37_SOURCE_VERSION',''),wf.replace('$r.sourceVersion -cne $env:G37_SOURCE_VERSION','$false')])assert.throws(()=>guard(broken,ps));
 assert.throws(()=>guard(wf,ps.replace('$numericFileVersion -ceq "$SourceVersion.0"','$true')));
});

test('independent original fixture metadata stays bound through the sanitized actual native receipt',()=>{
 const fields=[['fixtureSourceSha','G37_B13_FIXTURE_SOURCE_SHA'],['fixtureRunId','G37_B13_FIXTURE_RUN_ID'],['fixtureArtifactId','G37_B13_FIXTURE_ARTIFACT_ID'],['fixtureAdvertisedDigest','G37_B13_FIXTURE_DIGEST']];
 for(const [field,env] of fields){
  assert.ok(ps.includes(field+'=$env:'+env));
  assert.ok(wf.includes('$r.'+field+' -cne $env:'+env));
 }
 assert.match(wf,/\$fixtureArtifacts\.Count -ne 1/);
 assert.match(wf,/\$artifact\.expired -ne \$false/);
 assert.match(ps,/not a claim of independently hashing the ZIP/);
});

test('G37 artifact receipt uses the selected record, never PowerShell automatic Matches, and downloads by exact artifact ID',()=>{
 const guard=w=>{
  assert.doesNotMatch(w,/\$matches\b/i);
  assert.match(w,/\$artifact=\$fixtureArtifacts\[0\]/);
  assert.match(w,/G37_B13_FIXTURE_ARTIFACT_ID=\$\(\$artifact\.id\)/);
  assert.match(w,/G37_B13_FIXTURE_DIGEST=\$\(\$artifact\.digest\)/);
  const retrieve=w.split('name: Retrieve provenance-checked REAL original B13 metal and mold fixture')[1].split('name: Fail closed')[0];
  assert.match(retrieve,/artifact-ids: \$\{\{ env\.G37_B13_FIXTURE_ARTIFACT_ID \}\}/);
  assert.doesNotMatch(retrieve,/\n\s+name: QuickCup-MultiCase-Windows-runtime/);
 };
 const resolver=wf.slice(wf.indexOf('      - name: Resolve independently generated'));
 guard(resolver);
 for(const broken of [
  resolver.replaceAll('$fixtureArtifacts','$matches'),
  resolver.replace('$($artifact.id)','$($fixtureArtifacts[0].id)'),
  resolver.replace('$($artifact.digest)','$($fixtureArtifacts[0].digest)'),
  resolver.replace('artifact-ids: $'+'{{ env.G37_B13_FIXTURE_ARTIFACT_ID }}','name: QuickCup-MultiCase-Windows-runtime')
 ])assert.throws(()=>guard(broken));
 assert.match(wf,/ScriptBlock|scriptblock/);
 assert.match(wf,/regression did not reproduce the old Matches collision/);
});

test('final native acceptance requires six distinct case-sensitive mode/cycle pairs with real booleans and exact numerical witness',()=>{
 const guard=w=>{
  const block=w.split('# BEGIN G37 exact cycle receipt block (executed by PowerShell regression)')[1]?.split('# END G37 exact cycle receipt block')[0]||'';
  assert.match(block,/foreach\(\$mode in @\('portable','installed'\)\)/);
  assert.match(block,/foreach\(\$cycle in 1\.\.3\)/);
  assert.match(block,/\$_.mode -ceq \$mode -and \(\$_.cycle -is \[int\] -or \$_.cycle -is \[long\]\) -and \$_.cycle -eq \$cycle/);
  assert.match(block,/\$cycleRecords.Count -ne 1/);
  assert.match(block,/\$record\.\$flag -isnot \[bool\] -or -not \$record\.\$flag/);
  for(const flag of ['originalProductNativeExit','measuredB13MetalAndMoldOriginalSource','originalTimeSeriesWideAndCompactScreenshots','realFieldPlayWide1140AndCompact640','bothOriginalWebView2FieldPng','sourceAndPngEvidencePassed','originalMetalMoldShaUnchangedPerStart','originalFieldWideAndCompactPngCrcDecoded'])assert.ok(block.includes("'"+flag+"'"));
  assert.match(block,/\$expectedNumeric=\(\$mode -ceq 'portable' -and \$cycle -eq 1\)/);
  assert.match(block,/\$record.originalB13TwoRegionTimeSeriesNumbersVerified -isnot \[bool\] -or \$record.originalB13TwoRegionTimeSeriesNumbersVerified -ne \$expectedNumeric/);
 };
 guard(wf);
 for(const broken of [
  wf.replace('$cycleRecords.Count -ne 1','$false'),
  wf.replace('$_.mode -ceq $mode','$_.mode -eq $mode'),
  wf.replace('($_.cycle -is [int] -or $_.cycle -is [long]) -and ',''),
  wf.replace('$record.$flag -isnot [bool] -or ',''),
  wf.replace("$expectedNumeric=($mode -ceq 'portable' -and $cycle -eq 1)","$expectedNumeric=$true"),
  wf.replace("'realFieldPlayWide1140AndCompact640',","")
 ])assert.throws(()=>guard(broken));
 assert.match(wf,/malformed native cycle receipt accepted/);
});

// Download-by-ID otherwise nests even one archive under its artifact name.
test('G37 exact-ID extraction keeps the verified fixture at the runtime root',()=>{
 const retrieve=wf.split('name: Retrieve provenance-checked REAL original B13 metal and mold fixture')[1].split('name: Fail closed')[0];
 const guard=w=>{assert.match(w,/artifact-ids: \$\{\{ env\.G37_B13_FIXTURE_ARTIFACT_ID \}\}/);assert.match(w,/merge-multiple: true/);assert.match(w,/path: quickcup-runtime-fixture/)};
 guard(retrieve);assert.throws(()=>guard(retrieve.replace('merge-multiple: true','merge-multiple: false')));
});

function integratedReentryGuard(workflow){
 const push=workflow.split('  push:')[1]?.split('  workflow_dispatch:')[0]||'';
 for(const file of ["desktop/src/FoamLensDesktop/frontend/v16-multipanel-export.js","desktop/tests/multipanel-performance.test.cjs","desktop/src/FoamLensDesktop/frontend/v14-field-view.js","desktop/src/FoamLensDesktop/frontend/v14-z-field-compare.js","desktop/src/FoamLensDesktop/frontend/v24-field-f2-viewport-layout.js","desktop/src/FoamLensDesktop/frontend/v14-animation-export.js","desktop/src/FoamLensDesktop/frontend/v24-granada-g6-export-preflight.js","desktop/src/FoamLensDesktop/FoamLensDesktop.csproj","desktop/installer/FoamLens.iss"]){
  assert.ok(push.includes("'"+file+"'"),'missing native integration trigger '+file);
 }
 assert.ok(push.split(/\r?\n/).some(l=>l.trim()==='- fix/granada-g37-hd-integrated-reentry-20261209'),'scoped QA push missing');
 assert.ok(workflow.includes("'refs/heads/fix/granada-g37-hd-integrated-reentry-20261209'"),'scoped QA branch missing');
 const allowed=workflow.match(/\$allowed=@\(([\s\S]*?)\)/)?.[1]||'';
 assert.doesNotMatch(allowed,/desktop\/src|desktop\/installer/,'QA branch must not mutate product or package');
}
test('integrated G37 reruns on HD, Field renderer, export preflight and packaging changes',()=>integratedReentryGuard(wf));
test('negative: prior HD omission and every omitted product trigger fail closed',()=>{
 for(const file of ["desktop/src/FoamLensDesktop/frontend/v16-multipanel-export.js","desktop/tests/multipanel-performance.test.cjs","desktop/src/FoamLensDesktop/frontend/v14-field-view.js","desktop/src/FoamLensDesktop/frontend/v14-z-field-compare.js","desktop/src/FoamLensDesktop/frontend/v24-field-f2-viewport-layout.js","desktop/src/FoamLensDesktop/frontend/v14-animation-export.js","desktop/src/FoamLensDesktop/frontend/v24-granada-g6-export-preflight.js","desktop/src/FoamLensDesktop/FoamLensDesktop.csproj","desktop/installer/FoamLens.iss"])assert.throws(()=>integratedReentryGuard(wf.replace("      - '"+file+"'","      # omitted")),/missing native integration trigger/);
 assert.throws(()=>integratedReentryGuard(wf.replace("'refs/heads/fix/granada-g37-hd-integrated-reentry-20261209'","'refs/heads/unrelated'")),/scoped QA branch missing/);
});

test('G37 progress-lineage QA branch has a native push trigger and explicit source guard',()=>{
 const branch='fix/granada-g37-progress-lineage-20261209';
 const push=wf.split('  push:')[1].split('  workflow_dispatch:')[0];
 assert.ok(push.includes('      - '+branch+'\n')||push.includes('      - '+branch+'\r\n'));
 assert.ok(wf.includes("'refs/heads/"+branch+"'"));
});

function fullProductReentryGuard(workflow){
 const push=workflow.split('  push:')[1]?.split('  workflow_dispatch:')[0]||'';
 const paths=push.split(/\r?\n/).map(l=>l.trim()).filter(l=>l.startsWith("- '")).map(l=>l.slice(3,-1));
 const scopes=['desktop/src/**','desktop/installer/**','desktop/tests/**','.github/workflows/build-foamlens-desktop.yml','tools/native-quality/**'];
 for(const scope of scopes)assert.ok(paths.includes(scope),'missing complete native product trigger '+scope);
 for(const p of paths){
  assert.ok(!/[*?\[\]]/.test(p)||scopes.includes(p),'unbounded or unapproved trigger '+p);
  assert.ok(!/\.md$/i.test(p),'documentation-only trigger '+p);
 }
 // No exclusions can remove a newly introduced scientific module from
 // the complete source/package scope.
 assert.ok(!paths.some(p=>p.startsWith('!')),'product trigger exclusions are not allowed');
 const match=file=>paths.some(p=>p===file||p.endsWith('/**')&&file.startsWith(p.slice(0,-2)));
 for(const file of ['desktop/src/FoamLensDesktop/frontend/v24-thermal-hotspot.js','desktop/src/FoamLensDesktop/frontend/v24-solidification-front-proxy.js','desktop/src/FoamLensDesktop/frontend/v24-thermocouple-xyz-mapping.js','desktop/src/FoamLensDesktop/NativeCartesianMesh.cs','desktop/src/FoamLensDesktop/frontend/future-module.js','desktop/installer/future-package.iss','desktop/tests/future-science.cjs','tools/native-quality/future-check.C'])assert.ok(match(file),'uncovered native input '+file);
 for(const file of ['docs/audits/FILE_GOVERNANCE_LOG.md','reports/file-governance/SUMMARY.json','.michelslab/project-progress.json','desktop/README.md'])assert.ok(!match(file),'metadata-only drift must not launch full private native stress');
}
test('G37 exact-main stress is retriggered by all existing and future desktop product inputs, not report-only churn',()=>fullProductReentryGuard(wf));
test('negative: any removed full product trigger or added exclusion fails closed',()=>{
 for(const scope of ['desktop/src/**','desktop/installer/**','desktop/tests/**','.github/workflows/build-foamlens-desktop.yml','tools/native-quality/**'])assert.throws(()=>fullProductReentryGuard(wf.replace("      - '"+scope+"'","      # omitted scope")),/missing complete native product trigger/);
 assert.throws(()=>fullProductReentryGuard(wf.replace("      - 'desktop/src/**'","      - 'desktop/src/**'\n      - '!desktop/src/FoamLensDesktop/frontend/**'")),/exclusions|unbounded/);
 for(const bad of ['**','desktop/**','docs/**','reports/**','README.md'])assert.throws(()=>fullProductReentryGuard(wf.replace("      - 'desktop/src/**'","      - 'desktop/src/**'\n      - '"+bad+"'")),/unbounded|documentation-only/);
});
