'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const script=read('tools/granada_g29_actual_cross_version_upgrade.ps1'),workflow=read('.github/workflows/granada-official-windows-upgrade.yml');
function verify(s,w){
 assert.match(s,/RUNNER_ENVIRONMENT -eq 'github-hosted'/);
 assert.match(s,/\[version\]\$NewVersion -gt \[version\]\$OldVersion/);
 assert.match(s,/FoamLens-Setup-v\$OldVersion\.exe/);assert.match(s,/FoamLens-Setup-v\$NewVersion\.exe/);
 assert.match(s,/Install \$oldSetup[\s\S]*Install \$newSetup/);
 assert.match(s,/Probe 'verify' \$newFront/);
 assert.match(w,/ref: v1\.8\.10/);assert.match(w,/ref: v1\.8\.40/);
 assert.match(w,/768413b1f5ba7c6c77be0ddad98fbd741d210f48/);assert.match(w,/07c766a0e2fe20fdad724d2a92687c66fdddc08b/);
 assert.match(w,/\$actual -cne \$a.sha -or \$declared -cne \$a.sha/);
 assert.match(w,/realIndexedDbPreserved -ne \$true/);
 assert.match(w,/newPortableAfterUninstallVerified -ne \$true/);
 assert.match(w,/officialInstalledAndPortableRejectedUnbundledResidue -ne \$true/);
 assert.match(w,/officialAuthenticodeSigned -ne \$false/);
 assert.match(w,/bytes=69226269/);assert.match(w,/bytes=74918160/);
 assert.match(w,/newOriginalSha -cne '07c766a0e2fe20fdad724d2a92687c66fdddc08b'/);
  assert.ok(w.includes("-NewExe 'official-1.8.40/FoamLens.exe'"));
  assert.ok(w.includes("-NewInstaller 'official-1.8.40/FoamLens-Setup-v1.8.40.exe'"));
  assert.ok(w.includes("-NewVersion '1.8.40'"));
  assert.ok(w.includes("$r.oldOriginalVersion -cne '1.8.10'"));
  assert.ok(w.includes("$r.newOriginalVersion -cne '1.8.40'"));
  assert.ok(w.includes('$r.releaseReady -ne $false'));
 assert.doesNotMatch(w,/continue-on-error:\s*true|gh release create|dotnet publish/i);
}
test('official binary upgrade evidence',()=>verify(script,workflow));
test('negative: missing published SHA validation',()=>assert.throws(()=>verify(script,workflow.replace('$actual -cne $a.sha -or $declared -cne $a.sha',()=>'$actual -eq $a.sha'))));
test('negative: missing cross-version upgrade',()=>assert.throws(()=>verify(script.replace('Install $newSetup',()=> 'Write-Host $newSetup'),workflow)));

function residue(s,w){
 assert.match(s,/\[switch\]\$VerifyTrustedResidue/);
 assert.match(s,/Require \(-not\(Test-Path -LiteralPath \$residuePath\)\) 'G29 refuses to overwrite/);
 assert.match(s,/__foamlens_granada_g24_storage_probe_v1.*UNTRUSTED/);
 assert.match(s,/NativeSmoke \$installedExe 'original Installed with benign unbundled marker'[\s\S]*?Probe 'verify' \$newFront[\s\S]*?NativeSmoke \$new 'original Portable after installed version upgrade'[\s\S]*?Probe 'verify' \$newFront/);
 assert.match(s,/installed residue witness missing or altered/);
 assert.match(s,/portable residue witness missing or altered/);
 assert.match(s,/Remove-Item -LiteralPath \$residuePath -Force[\s\S]*?synthetic residue cleanup failed[\s\S]*?\$residueVerified=\$true/);
 assert.match(s,/officialInstalledAndPortableRejectedUnbundledResidue=\$residueVerified/);
 assert.match(w,/-VerifyTrustedResidue/);
 assert.match(w,/Marker exists in original release source/);
 assert.match(w,/\$r\.officialInstalledAndPortableRejectedUnbundledResidue -ne \$true/);
}
test('actual official installed and portable reject unbundled residue',()=>residue(script,workflow));
test('negative: no native installed residue launch',()=>assert.throws(()=>residue(script.replace("NativeSmoke $installedExe 'original Installed with benign unbundled marker'", "Write-Host 'skipped'"),workflow)));
test('negative: no portable witness preservation',()=>assert.throws(()=>residue(script.replace('portable residue witness missing or altered','skipped'),workflow)));
test('negative: no report enforcement',()=>assert.throws(()=>residue(script,workflow.replace('$r.officialInstalledAndPortableRejectedUnbundledResidue -ne $true','false'))));
test('negative: no source absence check',()=>assert.throws(()=>residue(script,workflow.replace('Marker exists in original release source','skipped'))));
