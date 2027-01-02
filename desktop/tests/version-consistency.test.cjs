'use strict';

const fs=require('fs');
const path=require('path');
const assert=require('assert');

const root=path.join(__dirname,'..');
const index=fs.readFileSync(path.join(root,'src','FoamLensDesktop','frontend','index.html'),'utf8');
const project=fs.readFileSync(path.join(root,'src','FoamLensDesktop','FoamLensDesktop.csproj'),'utf8');
const program=fs.readFileSync(path.join(root,'src','FoamLensDesktop','Program.cs'),'utf8');
const readme=fs.readFileSync(path.join(root,'README.md'),'utf8');
const installer=fs.readFileSync(path.join(root,'installer','FoamLens.iss'),'utf8');
const workflow=fs.readFileSync(path.join(root,'..','.github','workflows','build-foamlens-desktop.yml'),'utf8');
const rootLicense=fs.readFileSync(path.join(root,'..','LICENSE'),'utf8');

assert(index.includes('<title>FoamLens v51 — by Michel Duarte</title>'),'Frontend title is not v51.');
assert(index.includes('<span>Version</span><b>v51</b>'),'About/version dialog does not expose frontend v51.');
assert(index.includes("productVersion:'v51'"),'Workspace productVersion is not v51.');
assert(!index.includes('v51 development'),'Release UI still reports a frontend development build.');
assert(!index.includes('release candidate build'),'Release UI still reports a release candidate.');
assert(!index.includes("productVersion:'v51-development'"),'Workspace payload still reports a development version.');
const desktopVersion=/<Version>(\d+\.\d+\.\d+)<\/Version>/.exec(project)?.[1];
assert(desktopVersion,'Desktop project must supply a valid semantic release version');
assert(project.includes('<AssemblyVersion>'+desktopVersion+'.0</AssemblyVersion>'),
  'Desktop native assembly version must match the project release version');
assert(project.includes('<FileVersion>'+desktopVersion+'.0</FileVersion>'),
  'Desktop Windows file version must match the project release version');
// Source identity has one authority: the native project. The README
// deliberately does not duplicate the moving candidate version. Historical
// published release paragraphs may retain their actual published versions.
function verifyDesktopReadme(text){
  assert.strictEqual(text.split(/\r?\n/,1)[0],'# FoamLens Desktop','Desktop source heading must not pin a candidate version');
  assert(text.includes('The native source version is defined in [`FoamLensDesktop.csproj`](src/FoamLensDesktop/FoamLensDesktop.csproj); the packaged frontend identity is **v51**.'),'Desktop README must identify the authoritative native source and frontend');
}
verifyDesktopReadme(readme);
assert.throws(()=>verifyDesktopReadme(readme.replace('# FoamLens Desktop','# FoamLens Desktop v'+desktopVersion)),/must not pin/);
assert.throws(()=>verifyDesktopReadme(readme.replace('FoamLensDesktop.csproj','other.csproj')),/authoritative native source/);
const publicReadme=fs.readFileSync(path.join(root,'..','README.md'),'utf8');
// The public README describes published downloads, not the source candidate.
// Keep native identity strict above; separately validate the published release
// marker and its matching URLs. A newer source candidate can legitimately be
// built while the public download section still points to the previous stable.
function validatePublicRelease(readme,sourceVersion){
  const lines=readme.split(/\r?\n/).filter(line=>line.startsWith('**Latest stable release:'));
  assert.strictEqual(lines.length,1,'Public README must have exactly one stable release marker');
  const marker=/^\*\*Latest stable release: \[FoamLens Desktop v(\d+\.\d+\.\d+)\]\(https:\/\/github\.com\/michels-lab\/FoamLens\/releases\/tag\/v(\d+\.\d+\.\d+)\) · Windows · .+\*\*$/.exec(lines[0]);
  assert(marker&&marker[1]===marker[2],'Published version label and release tag must agree');
  const stable=marker[1];
  const a=stable.split('.').map(Number), b=sourceVersion.split('.').map(Number);
  const first=a.findIndex((value,i)=>value!==b[i]);
  assert(first===-1||a[first]<b[first],'Public stable version must not be newer than the native source version');
  const prefix='https://github.com/michels-lab/FoamLens/releases/download/v'+stable+'/';
  for(const edition of ['Setup','Portable']){
    const asset='FoamLens-'+edition+'-v'+stable+'.exe';
    assert(readme.includes('['+asset+']('+prefix+asset+')'),'Missing or mismatched published '+edition+' asset');
    assert(readme.includes('[SHA-256]('+prefix+asset+'.sha256)'),'Missing or mismatched published '+edition+' checksum');
  }
  return stable;
}
const publishedVersion=validatePublicRelease(publicReadme,desktopVersion);
// Test the exact public marker with a future source candidate and reject
// stale/mismatched links, future public labels and duplicated markers.
const nextVersion=desktopVersion.split('.').map(Number);nextVersion[2]++;
assert.strictEqual(validatePublicRelease(publicReadme,nextVersion.join('.')),publishedVersion);
assert.throws(()=>validatePublicRelease(publicReadme.replace('FoamLens Desktop v'+publishedVersion+']','FoamLens Desktop v0.0.0]'),desktopVersion),/label and release tag/);
assert.throws(()=>validatePublicRelease(publicReadme.replace('/releases/download/v'+publishedVersion+'/FoamLens-Setup','/releases/download/v0.0.0/FoamLens-Setup'),desktopVersion),/Setup asset/);
assert.throws(()=>validatePublicRelease(publicReadme.replace('FoamLens-Portable-v'+publishedVersion+'.exe.sha256','wrong.sha256'),desktopVersion),/Portable checksum/);
assert.throws(()=>validatePublicRelease(publicReadme,'0.0.0'),/newer/);
assert.throws(()=>validatePublicRelease(publicReadme+'\n'+publicReadme.split(/\r?\n/).find(line=>line.startsWith('**Latest stable release:')),desktopVersion),/exactly one/);
assert(fs.readFileSync(path.join(root,'..','CHANGELOG.md'),'utf8').includes('## Desktop v'+desktopVersion+' '),
  'Changelog must include exact candidate-version release notes');
assert(rootLicense.startsWith('FoamLens — Proprietary Software License'),'Root license still carries a legacy product identity.');
assert(rootLicense.includes("Michel Armando Duarte Flores / Michel's Lab"),'Root license does not carry the current FoamLens/Michel\'s Lab ownership identity.');
assert(!rootLicense.includes('OpenFOAM PostPlotter'),'Legacy OpenFOAM PostPlotter naming remains in the active root license.');

const fieldView=fs.readFileSync(path.join(root,'src','FoamLensDesktop','frontend','v14-field-view.js'),'utf8');
assert(fieldView.includes("typeof flDesktopVersion==='function'?flDesktopVersion():'—'"),'Field View version dialog does not derive Desktop identity from the shared version helper.');
assert(program.includes('ProductDataFolder, "Desktop", DesktopVersionText, "app"')&&
  program.includes('private const string ProductDataFolder = "FoamLens";')&&
  program.includes('private const string ProductDataFolder = "FoamLensDeveloper";'),
  'Edition-specific Desktop app roots must use assembly version metadata and keep public and Developer profiles isolated.');
assert(program.includes('private static string DesktopVersionText'),'Desktop host does not expose one shared assembly-version source for runtime paths/UI.');
assert(!/"FoamLens",\s*"Desktop",\s*"\d+\.\d+\.\d+",\s*"app"/.test(program),
  'Desktop app bundle root must not be pinned to any release version');
// The installed host always injects versioned assembly metadata. Browser-only
// HTML must NOT impersonate any published Desktop release when that metadata
// is absent (prevents a stale hardcoded number on every subsequent release).
const desktopHelper="function flDesktopVersion(){return document.documentElement.dataset.foamLensDesktopVersion||'—'}";
assert(index.includes(desktopHelper),
  'Desktop HTML must use host-provided version; no stale/future hardcoded fallback');
const readVersion=new Function('document',desktopHelper+';return flDesktopVersion()');
assert.strictEqual(readVersion({documentElement:{dataset:{foamLensDesktopVersion:desktopVersion}}}),desktopVersion,
  'Installed Windows identity must use exact injected assembly version');
assert.strictEqual(readVersion({documentElement:{dataset:{}}}),'—',
  'Standalone browser HTML must never falsely claim an installed Desktop version');
assert(!/function flDesktopVersion\(\)[^\n]*\|\|['"]\d+\.\d+\.\d+['"]/.test(index),
  'Browser HTML may not hardcode an obsolete Desktop release identity');
assert(!/<html[^>]*\sdata-desktop-version(?:\s|=|>)/i.test(index),'The root HTML element must never carry the visible data-desktop-version label attribute.');
assert(program.includes('GetName().Version?.ToString(3)')&&program.includes('data-foamlens-desktop-version'), 'Desktop host does not bind the packaged frontend to isolated assembly-version metadata.');
assert(!program.includes('$"<html lang=\"en\" data-desktop-version='),'Desktop host still puts the presentation label attribute on the root HTML element.');
assert(program.includes('Regex.IsMatch(html, @"<html[^>]*\\sdata-desktop-version'),
  'Desktop host materialization no longer rejects destructive root data-desktop-version collisions.');
assert(!program.includes('html = html.Replace("1.4.9", "1.8.0", StringComparison.Ordinal);'),'Desktop host still depends on the historical 1.4.9→1.8.0 string replacement.');
assert(!/\?\?\s*["']v?\d+\.\d+\.\d+(?:\.\d+)?["']/.test(program),
  'Desktop host must not fall back to a real release version when assembly metadata is unavailable.');
assert(program.includes('FoamLens assembly version metadata is unavailable.'),
  'Desktop host must fail clearly instead of impersonating a historical release version.');
assert(!index.includes('FoamLens · v39')&&!index.includes('Desktop v1.3.2'), 'About still contains stale version literals.');
// The real Windows pipeline passes the exact .csproj version into ISCC.
// Do not leave an implicit fallback that might brand a standalone installer
// with stale metadata when run by a developer or another CI workflow.
assert(installer.includes('#ifndef MyAppVersion')&&
  installer.includes('#error MyAppVersion must be supplied from native FoamLensDesktop.csproj'),
  'Inno Setup must reject standalone builds without explicit native version');
assert(!/#define MyAppVersion\s+["']\d+\.\d+\.\d+["']/.test(installer),
  'Inno Setup must never silently default to an earlier release version');
assert(workflow.includes('"/DMyAppVersion=$v"'),
  'Windows CI must explicitly pass the version resolved from the native project');
assert(workflow.includes('# FoamLens CI — release validation'),'CI workflow does not use the version-agnostic release-validation identity.');
assert(!/FoamLens CI — v\d+\.\d+\.\d+ release validation/.test(workflow),'CI workflow identity is still pinned to a product version.');
assert(workflow.includes('FoamLens-Windows-v${{ steps.ver.outputs.version }}'),'CI artifact version is not derived from the project version.');
assert(workflow.includes("github.event_name == 'push' && github.ref == 'refs/heads/main' && startsWith(github.event.head_commit.message, 'release:')"),'Main must support explicit chat-driven releases through a release: commit.');
assert(!workflow.includes("github.event_name == 'push' && github.ref == 'refs/heads/main' }}"),'Ordinary main builds must not publish without explicit release intent.');
assert(workflow.includes('gh release create "$tag" "${assets[@]}" --target "$GITHUB_SHA"'),
  'New stable tags must point to the exact Windows/QuickCup/G5-validated source commit, not a moving main branch.');
assert(workflow.includes("startsWith(github.ref, 'refs/tags/')"),'Tagged builds must retain the explicit public-release path.');
assert(workflow.includes("github.event_name == 'workflow_dispatch' && inputs.publish == true"),'Manual release publication must require workflow_dispatch with publish=true.');
assert(workflow.includes("CHANGELOG.md")&&workflow.includes("--notes-file artifacts/release-notes.md")&&workflow.includes("visual_release_gate.py"),'GitHub release must use changelog notes and verified UI screenshot evidence.');
assert(index.includes("function flBuildIdentity(){return 'FoamLens v51 / Desktop v'+flDesktopVersion()}"),'Global export provenance identity is not derived from the Desktop version helper.');
assert((index.match(/data-desktop-version/g)||[]).length>=3,'Desktop version is not visibly surfaced in launch/sidebar/footer.');
assert(index.includes("document.title='FoamLens v51 · '+label+' — by Michel Duarte'"),'Window title does not expose the Desktop version.');
assert(index.includes('.desktopVersionBadge{'),'Desktop version badge styling is missing.');

const frontendDir=path.join(root,'src','FoamLensDesktop','frontend');
let provenanceUses=0;
for(const name of fs.readdirSync(frontendDir).filter(x=>/\.(?:js|html)$/i.test(x))){
  const source=fs.readFileSync(path.join(frontendDir,name),'utf8');
  for(const line of source.split(/\r?\n/).filter(x=>/generatedBy\s*:/.test(x))){
    provenanceUses++;
    assert(!/v51-development|Desktop v1\.3\.|Desktop v1\.4\.1/i.test(line),
      'Stale generatedBy provenance in '+name+': '+line.trim());
  }
}
assert(provenanceUses>=5,'Expected versioned export provenance was not found.');
console.log('Version consistency passed: Desktop v'+desktopVersion+' / frontend v51, updater and protected GitHub release gate aligned.');
