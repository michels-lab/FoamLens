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
 assert.match(w,/ref: v1\.8\.10/);assert.match(w,/ref: v1\.8\.25/);
 assert.match(w,/768413b1f5ba7c6c77be0ddad98fbd741d210f48/);assert.match(w,/88f62018c7604577b86fe6075588e6d3fb4a8991/);
 assert.match(w,/\$actual -cne \$a.sha -or \$declared -cne \$a.sha/);
 assert.match(w,/realIndexedDbPreserved -ne \$true/);
 assert.doesNotMatch(w,/continue-on-error:\s*true|gh release create|dotnet publish/i);
}
test('official binary upgrade evidence',()=>verify(script,workflow));
test('negative: missing published SHA validation',()=>assert.throws(()=>verify(script,workflow.replace('$actual -cne $a.sha -or $declared -cne $a.sha',()=>'$actual -eq $a.sha'))));
test('negative: missing cross-version upgrade',()=>assert.throws(()=>verify(script.replace('Install $newSetup',()=> 'Write-Host $newSetup'),workflow)));
