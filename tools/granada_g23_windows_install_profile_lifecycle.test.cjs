'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const installer=fs.readFileSync(path.join(root,'desktop/installer/FoamLens.iss'),'utf8');
const host=fs.readFileSync(path.join(root,'desktop/src/FoamLensDesktop/Program.cs'),'utf8');
const src=fs.readFileSync(path.join(__dirname,'granada_g23_windows_install_profile_lifecycle.ps1'),'utf8');
const workflow=fs.readFileSync(path.join(root,'.github/workflows/granada-g23-windows-profile-lifecycle.yml'),'utf8');

test('native QA uses actual official Inno user install and installed binary, not fabricated shortcuts',()=>{
 for(const k of ['Start-Inno $setup $installedDir','Start-Inno $setup $installedDir','unins000.exe','/CURRENTUSER','/MERGETASKS=!desktopicon','Native-Smoke $installed','Native-Smoke $reinstalled'])
  assert(src.includes(k),'missing actual Windows lifecycle: '+k);
 assert(installer.includes('AppId={{D60D5F20-3D55-4C0E-B8C5-4B7F0A5C9E21}'));
 assert(src.includes('originalSetupSHA256')&&src.includes('originalPortableSHA256'));
});
test('only a disposable hosted Windows Actions environment may install or remove any files',()=>{
 assert(src.includes("$env:GITHUB_ACTIONS -eq 'true' -and $env:RUNNER_ENVIRONMENT -eq 'github-hosted'"));
 assert(src.includes("$env:RUNNER_OS -eq 'Windows'"));
 assert(src.includes("Refusing to operate outside disposable GitHub workspace"));
 assert(src.includes("Refusing to overwrite or reuse any prior installer test root"));
 assert(src.includes("Refusing to overwrite existing user shortcut"));
 assert(!/Remove-Item[^\n]*(?:AppData|profileDir|developerDir|wvDir)\b/i.test(src));
 assert(!src.includes('Remove-Item -Recurse')&&!src.includes('rmdir /s'));
});
test('covers Unicode Portable relocation and byte-identical original installed EXE',()=>{
 assert(src.includes('Portable USB ruta española 日本'));
 assert(src.includes('Install same version ñ 日本'));
 assert(src.includes('(Hash $portable) -eq (Hash $relocated)'));
 assert(src.includes('(Hash $installed) -eq (Hash $portable)'));
 assert(src.includes('Native-Smoke $relocated'));
});
test('preserves actual FoamLens, WebView2 and independent developer folder synthetic user-owned markers',()=>{
 assert(host.includes('Environment.SpecialFolder.LocalApplicationData'));
 assert(host.includes('ProductDataFolder, "Desktop", "WebView2"'));
 for(const s of ["FoamLens\\Desktop","FoamLensDeveloper\\Desktop",'webview-profile','separate-developer-profile','Verify-Sentinels $markers','Native-Smoke $relocated'])
  assert(src.includes(s),'missing original user-profile preservation contract: '+s);
 assert(src.includes('syntheticProfileSentinelsPreserved=3'));
 assert(src.includes('actualWebView2LocalStorageRoundTripTested=$false'));
 assert(src.includes('crossVersionUpgradeTested=$false'));
});
test('workflow is QA-only, pinned real main, non-publishing and hashes only',()=>{
 assert(workflow.includes('ref: main'));
 assert(workflow.includes('persist-credentials: false'));
 assert(workflow.includes('node --test tools/granada_g23_windows_install_profile_lifecycle.test.cjs'));
 assert(workflow.includes('granada_g23_windows_install_profile_lifecycle.ps1'));
 assert(workflow.includes('if-no-files-found: warn'));
 assert(!workflow.includes('gh release create')&&!workflow.includes('workflow_dispatch:')===false);
 assert(!workflow.includes('QUICKCUP_FIXTURE_TOKEN'));
});
test('no synthetic user notes, original OpenFOAM or binaries go into Actions artifact',()=>{
 assert(workflow.includes('g23-evidence/report.json'));
 assert(!/path:.*(?:FoamLens\.exe|\.zip|quickcup-test|AppData)/.test(workflow));
 for(const k of ['originalMainSha','originalPortableSHA256','sourceAccuracyIndependentlyCertified=$false','signedStableReleaseApproved=$false'])
  assert(src.includes(k));
});


test('current main automatically retains native reinstall/Unicode protection for installer and session changes',()=>{
 const trigger=workflow.slice(0,workflow.indexOf('permissions:'));
 assert(trigger.includes('      - main'),'current main must activate the standalone G23 native gate');
 for(const file of [
   '.github/workflows/granada-g23-windows-profile-lifecycle.yml',
   'tools/granada_g23_windows_install_profile_lifecycle.ps1',
   'tools/granada_g23_windows_install_profile_lifecycle.test.cjs',
   'desktop/installer/FoamLens.iss',
   'desktop/src/FoamLensDesktop/Program.cs',
   'desktop/src/FoamLensDesktop/FoamLensDesktop.csproj',
   'desktop/src/FoamLensDesktop/frontend/v23-session-state.js'
 ])assert(trigger.includes("'"+file+"'"),'relevant original product change does not retrigger G23: '+file);
 assert(trigger.includes('workflow_dispatch:'),'manual original main QA must remain available');
});

test('G23 preserves tested SHA and admits only verified administrative lineage; PR never runs a main-only installer as candidate proof',()=>{
 assert(workflow.includes("if($sha -ne $env:G23_MAIN_SHA)"));
 assert(workflow.includes("node ../qa/tools/granada_native_qa_lineage.cjs . $sha $remote live"));
 assert(workflow.includes("if($LASTEXITCODE -ne 0){throw 'Main product or unverified source changed during native profile lifecycle'}"));
 assert(workflow.includes("if($still -ne $remote)"));
 assert(workflow.includes("if: ${{ github.event_name != 'pull_request' }}".replace('\\$','$')));
 assert(workflow.includes("$report.originalMainSha -ne $sha"));
 assert(workflow.includes("$report.innoInstall -ne 2"));
 assert(workflow.includes("$report.innoUninstall -ne 1"));
});

test('G23 initial and final main drift checks are independently fail closed',()=>{
 assert(workflow.includes('node qa/tools/granada_native_qa_lineage.cjs product $sha $remote live'));
 assert(workflow.includes('node ../qa/tools/granada_native_qa_lineage.cjs . $sha $remote live'));
 assert(workflow.includes('G23 live main changed after initial lineage verification'));
 assert(workflow.includes('G23 live main changed after lineage verification'));
});

test('G23 workflow final provenance block is unique, complete and followed by one metadata-only artifact step',()=>{
 const guard=w=>{
  assert.equal(w.split('      - name: Upload hashes and synthetic-test result ONLY').length,2);
  assert.equal(w.split('      - name: Check source still exact original official main after native install/uninstall').length,2);
  assert(w.includes("if($remote -notmatch '^[a-f0-9]{40}$'){throw 'G23 live main SHA unavailable'}"));
  assert(!w.split('\n').some(l=>l.startsWith('){throw')));
  assert.equal(w.split('path: g23-evidence/report.json').length,2);
 };
 guard(workflow);
 const duplicate=workflow+workflow.slice(workflow.indexOf('      - name: Upload hashes and synthetic-test result ONLY'));
 assert.throws(()=>guard(duplicate));
 assert.throws(()=>guard(workflow.replace("^[a-f0-9]{40}$'){throw 'G23 live main SHA unavailable'}","^[a-f0-9]{40}\n){throw 'G23 live main SHA unavailable'}")));
});
