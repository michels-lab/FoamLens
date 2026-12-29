'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const {audit,render,main,MODES,VARIANTS,SIZES,png}=require('./granada_visual_review.cjs');
const workflow=fs.readFileSync(path.join(__dirname,'../.github/workflows/granada-177-g5-native-visual-review.yml'),'utf8');
const shippingWorkflow=fs.readFileSync(path.join(__dirname,'../.github/workflows/build-foamlens-desktop.yml'),'utf8');
const originalHost=fs.readFileSync(path.join(__dirname,'../desktop/src/FoamLensDesktop/Program.cs'),'utf8');
const nativeProducer=fs.readFileSync(path.join(__dirname,'make_visual_evidence.py'),'utf8');
const commit='1234567890abcdef1234567890abcdef12345678';
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');

function crc32(buffer){
  let crc=0xffffffff;
  for(const byte of buffer){
    crc^=byte;
    for(let k=0;k<8;k++)crc=(crc&1)?(0xedb88320^(crc>>>1)):(crc>>>1)
  }
  return(crc^0xffffffff)>>>0
}
function chunk(type,data){
  const marker=Buffer.from(type,'ascii'),len=Buffer.alloc(4),crc=Buffer.alloc(4);
  len.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([marker,data])));
  return Buffer.concat([len,marker,data,crc])
}
function makePng(width,height,seed){
  // Synthetic pixels, but a fully structured and DECOMPRESSIBLE PNG;
  // never call these native screenshots outside source regression tests.
  const header=Buffer.alloc(13);header.writeUInt32BE(width,0);header.writeUInt32BE(height,4);
  header[8]=8;header[9]=6;
  const row=width*4+1,raw=Buffer.alloc(row*height);
  for(let y=0;y<height;y++){
    raw[y*row]=0;
    raw[y*row+1]=seed%251;
    raw[y*row+2]=(seed*3)%253;
    raw[y*row+3]=(seed*7)%251;
    raw[y*row+4]=255
  }
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),
    chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])
}
const fixture=makePng(960,720,1);
const passed=[];
function test(label,cb){cb();passed.push(label)}
const root=fs.mkdtempSync(path.join(os.tmpdir(),'foamlens-granada-g5-'));
function make(){
  const setup=path.join(root,'setup.exe'),portable=path.join(root,'portable.exe');
  fs.writeFileSync(setup,'TEST ONLY Installer artifact');fs.writeFileSync(portable,'TEST ONLY Portable artifact');
  const doc={schema:'michelslab-rendered-ui-v1',source_commit:commit,
    artifact_sha256:{windows:digest(fs.readFileSync(setup))},
    portable_artifact_sha256:{windows:digest(fs.readFileSync(portable))},screenshots:[]};
  for(const variant of VARIANTS)for(const viewport of SIZES)for(const surface of MODES){
    // Artificial PNG-header fixtures for provenance regressions ONLY;
    // never classify their pixels as a real app screenshot.
    const bytes=makePng(viewport==='wide'?1140:640,720,doc.screenshots.length+1);
    const filename=variant+'-'+viewport+'-'+surface+'.png';fs.writeFileSync(path.join(root,filename),bytes);
    doc.screenshots.push({platform:'windows',runtime_variant:variant,viewport,surface,path:filename,
      sha256:digest(bytes),width:viewport==='wide'?1140:640,height:720,
      capture_method:variant==='installed'?'installed-windows-desktop':'running-desktop-app',
      candidate_artifact_sha256:variant==='installed'?doc.artifact_sha256.windows:doc.portable_artifact_sha256.windows});
  }
  return{doc,setup,portable};
}
const {doc,setup,portable}=make(),opts={root,sha:commit,setup,portable};
try{
  test('G71 continuous evidence audit checks real main screenshot producer without auto-publish',()=>{
    assert(workflow.includes('  push:')&&workflow.includes('branches: [main]'));
    assert(workflow.includes("'tools/make_visual_evidence.py'"));
    assert(workflow.includes("'desktop/src/FoamLensDesktop/Program.cs'"));
    assert(workflow.includes("github.event_name == 'workflow_dispatch'"),
      'Windows candidate artifact download and offline report remain manual');
    assert(!workflow.includes('gh release create'));
  });
  test('original Windows build publishes an honest 36-slot offline report but never grants visual approval',()=>{
    assert(shippingWorkflow.includes('G5 generate offline full-workspace visual review'),
      'Every native build must preserve the full-workspace review matrix');
    assert(shippingWorkflow.includes('artifacts/visual/FoamLens-G5-Review.html'));
    assert(shippingWorkflow.includes('artifacts/visual/FoamLens-G5-Matrix.json'));
    assert(shippingWorkflow.includes("if ($review.human_approved -ne $false)"),
      'Automated capture must never confer aesthetic acceptance');
    const captureStep=shippingWorkflow.slice(shippingWorkflow.indexOf('G5 generate offline full-workspace visual review'),
      shippingWorkflow.indexOf('Sync canonical Windows ICO'));
    assert(captureStep.includes('exit 0')&&captureStep.includes('Write-Warning'),
      'Partial native visual evidence must remain a publication failure, not a product build failure');
    // Git for Windows may check out workflow YAML with CRLF. Normalize only
    // the test's text search; do not alter or weaken the publishing gate.
    const normalized=shippingWorkflow.replace(/\r\n/g,'\n');
    const publishStart=normalized.indexOf('\n  publish:\n');
    assert(publishStart>=0,'Native shipping workflow must retain its publish job');
    const publish=normalized.slice(publishStart);
    assert(publish.includes('G5 block stable release without original 36-slot Windows workspace evidence'),
      'Stable publication must separately enforce all 36 native UI slots');
    assert(publish.includes('node tools/granada_visual_review.cjs'));
    assert(publish.includes('--sha "$GITHUB_SHA" --setup "$setup" --portable "$portable" --strict'),
      'Strict gate must be tied to exact source SHA and both shipped native binaries');
    assert(publish.indexOf('G5 block stable release')<publish.indexOf('G21 rebind exact signed Windows-native attestation'),
      'No later publish integrity step may substitute for missing native screenshots');
  });
  test('G5 captures nine distinct real native workspace files per CSS viewport without mock views',()=>{
    assert(originalHost.includes('CaptureGranadaSecondaryWorkspacesAsync(root, size.Name)'),
      'QuickCup native source capture must call the additional four workspace action runner');
    for(const mode of ['field-compare','analysis','review','live']){
      assert(originalHost.includes('"'+mode+'"')||originalHost.includes("'"+mode+"'"));
      assert(nativeProducer.includes('f"'+mode+'-{viewport}.png"'));
    }
    assert(nativeProducer.includes('f"time-series-{viewport}.png"'));
    assert(originalHost.includes("if(catalogAction&&!catalogAction.disabled)catalogAction.click();"),
      'G5 Data must navigate to genuine catalog before capturing, not duplicate Time Series default');
    assert(originalHost.includes('catalogSelected&&originalSources'),
      'Original B13 OpenFOAM Data screenshot must visibly show a selected, populated catalog');
    assert(originalHost.includes("document.getElementById('dataCatalogPanel')"),
      'G5 Data viewport must validate the central original source result panel');
    const dataScript=originalHost.slice(originalHost.indexOf('var dataState = await'),
      originalHost.indexOf('var t2Geometry = await'));
    assert(!dataScript.includes("getBoundingClientRect();\n                      const catalogVisible") ||
      dataScript.includes("const box=result?.getBoundingClientRect()"),
      'Collapsed sidebar filters must not invalidate the central source catalog');

    assert(originalHost.includes('CaptureCdpPngAsync(Path.Combine(root, mode + "-" + viewport + ".png"))'),
      'Each missing workspace must be captured from actual running WebView2 pixels');
    for(const id of ['flRaCompare3D','flRaAnalysisGeneral','flRaReview','flRaLive']){
      assert(originalHost.includes("'"+id+"'"),'Capture must use product toolbar '+id);
    }
    const originalCapture=originalHost.slice(
      originalHost.indexOf('private async Task CaptureGranadaSecondaryWorkspacesAsync'),
      originalHost.indexOf('private async Task CaptureCdpPngAsync'));
    assert(originalCapture.includes("document.body.classList.contains('appMode-'+expectedMode)"),
      'Native external WebView2 world must check actual product DOM body mode');
    assert(!originalCapture.includes("typeof activeAppMode"),
      'private frontend IIFE variable is not exposed to WebView2.ExecuteScriptAsync');
    assert(nativeProducer.includes('if direct_windows:'),
      'Separate MSIX capture requirements must remain unchanged');
    assert(!originalHost.includes('FAKE_GRANADA_G5_NATIVE_CAPTURE'));
  });
  test('only authentic schema, source SHA, distinct installed/portable artifact bindings qualify',()=>{
    const data=audit(doc,opts);
    assert.equal(data.status,'REQUIRES_HUMAN_REVIEW');
    assert.equal(data.human_approved,false);
    assert.equal(data.captured_slots,36);assert.equal(data.required_slots,36);
    assert.equal(data.missing_surfaces.length,0);
    assert(data.limitations.includes('All required screenshot surfaces have native captures; visual review and control operability remain unverified.'));
    assert(!data.limitations.some(x=>x.startsWith('Missing required screenshot surfaces:')));
    assert.equal(data.artifact_checks.installed.state,'verified');
    assert.equal(data.artifact_checks.portable.state,'verified');
    assert.equal(audit(doc,{root,sha:commit}).status,'INVALID',
      'even 36 full-size frames must not receive review status without verified exact candidate EXEs');
  });
  test('missing Analysis, Review, Live and Time Series cannot pass strict complete coverage',()=>{
    const copy=structuredClone(doc);
    copy.screenshots=copy.screenshots.filter(x=>!['analysis','review','live','time-series'].includes(x.surface));
    const data=audit(copy,opts);
    assert.equal(data.status,'INCOMPLETE');
    assert.deepEqual(data.missing_surfaces.filter(x=>['analysis','review','live','time-series'].includes(x)).sort(),['analysis','live','review','time-series']);
    assert.equal(data.coverage.find(x=>x.surface==='field').complete,true);
    assert(data.limitations.includes('Missing required screenshot surfaces: '+data.missing_surfaces.join(', ')+'.'));
    assert(!data.limitations.some(x=>x.includes('Missing Time Series, A–D, Analysis, Review and Live')));
  });
  test('a spoofed source commit or binary is not allowed to inherit screenshots',()=>{
    assert.equal(audit(doc,{...opts,sha:'0'.repeat(40)}).status,'INVALID');
    const bad=structuredClone(doc);
    bad.screenshots[0].candidate_artifact_sha256='0'.repeat(64);
    assert.equal(audit(bad,opts).status,'INVALID');
    const badArtifact={...opts,setup:portable};
    assert.equal(audit(doc,badArtifact).status,'INVALID');
  });
  test('tampered file SHA, dimension or path traversal is never accepted',()=>{
    let bad=structuredClone(doc);bad.screenshots[0].sha256='f'.repeat(64);
    assert.equal(audit(bad,opts).status,'INVALID');
    bad=structuredClone(doc);bad.screenshots[0].width=42;
    assert.equal(audit(bad,opts).status,'INVALID');
    bad=structuredClone(doc);bad.screenshots[0].path='../outside.png';
    const data=audit(bad,opts);
    assert.equal(data.status,'INVALID');
    assert(data.issues.some(x=>x.code==='invalid-png'));
  });
  test('duplicate slots and duplicated screenshots across different tabs fail closed',()=>{
    let bad=structuredClone(doc);
    bad.screenshots.push({...bad.screenshots[0]});
    assert.equal(audit(bad,opts).status,'INVALID');
    bad=structuredClone(doc);
    bad.screenshots[1].path=bad.screenshots[0].path;
    bad.screenshots[1].sha256=bad.screenshots[0].sha256;
    const data=audit(bad,opts);
    assert.equal(data.status,'INVALID');
    assert(data.issues.some(i=>i.code==='same-image-different-tabs'));
  });
  test('same tab cannot reuse an installed screenshot as portable evidence',()=>{
    const bad=structuredClone(doc);
    const original=bad.screenshots.find(x=>x.runtime_variant==='installed'&&x.viewport==='wide'&&x.surface==='home');
    const copied=bad.screenshots.find(x=>x.runtime_variant==='portable'&&x.viewport==='wide'&&x.surface==='home');
    copied.path=original.path;
    copied.sha256=original.sha256;
    copied.width=original.width;
    copied.height=original.height;
    const report=audit(bad,opts);
    assert.equal(report.status,'INCOMPLETE','Same-workspace equal pixels are ambiguous, not proof of corruption');
    assert(report.issues.some(x=>x.level==='warning'&&x.code==='indistinguishable-same-workspace'&&
      x.detail.includes('installed|wide|home')&&x.detail.includes('portable|wide|home')));
    assert.equal(report.captured_slots,35,'Equal pixels may not count as independently verified native captures');
  });
  test('same tab cannot reuse a wide screenshot as compact evidence',()=>{
    const bad=structuredClone(doc);
    const original=bad.screenshots.find(x=>x.runtime_variant==='installed'&&x.viewport==='wide'&&x.surface==='home');
    const copied=bad.screenshots.find(x=>x.runtime_variant==='installed'&&x.viewport==='compact'&&x.surface==='home');
    copied.path=original.path;
    copied.sha256=original.sha256;
    copied.width=original.width;
    copied.height=original.height;
    const report=audit(bad,opts);
    assert.equal(report.status,'INCOMPLETE');
    assert(report.issues.some(x=>x.level==='warning'&&x.code==='indistinguishable-same-workspace'&&
      x.detail.includes('installed|compact|home')));
    assert.equal(report.captured_slots,35);
  });
  test('identical pixels only count twice with real-process receipt binding and separate sessions',()=>{
    const altered=structuredClone(doc);
    const installed=altered.screenshots.find(x=>x.runtime_variant==='installed'&&x.viewport==='wide'&&x.surface==='home');
    const portable=altered.screenshots.find(x=>x.runtime_variant==='portable'&&x.viewport==='wide'&&x.surface==='home');
    const bytes=fs.readFileSync(path.join(root,installed.path));
    const sha=digest(bytes);
    for(const [shot,variant,session,processId] of [
      [installed,'installed','a'.repeat(32),1024],[portable,'portable','b'.repeat(32),2048]]){
      shot.path='receipted-'+variant+'-home.png';
      fs.writeFileSync(path.join(root,shot.path),bytes);
      shot.sha256=sha;shot.width=1140;shot.height=720;
      const receipt={schema:'foamlens/native-cdp-capture-receipt/1',session,processId,
        method:'Page.captureScreenshot',file:shot.path,sha256:sha,
        capturedAtUtc:'2026-11-17T21:00:00+00:00',version:'1.8.15'};
      const receiptBytes=Buffer.from(JSON.stringify(receipt));
      fs.writeFileSync(path.join(root,shot.path+'.receipt.json'),receiptBytes);
      shot.native_capture={...receipt,receiptSha256:digest(receiptBytes)};
    }
    const accepted=audit(altered,opts);
    assert.equal(accepted.status,'REQUIRES_HUMAN_REVIEW');
    assert.equal(accepted.captured_slots,36);
    assert(accepted.issues.some(x=>x.code==='independent-identical-native-pixels'&&x.level==='info'));
    const sameProcess=structuredClone(altered);
    const p=sameProcess.screenshots.find(x=>x.path==='receipted-portable-home.png');
    p.native_capture.session='a'.repeat(32);
    assert.equal(audit(sameProcess,opts).status,'INVALID',
      'A manifest cannot forge the native process receipt on disk');
    const fakeDigest=structuredClone(altered);
    fakeDigest.screenshots.find(x=>x.path==='receipted-portable-home.png').native_capture.receiptSha256='0'.repeat(64);
    assert(audit(fakeDigest,opts).issues.some(x=>x.code==='invalid-native-receipt'));
  });
  test('current 4-workspace source coverage cannot be called a complete 36-slot visual review',()=>{
    const partial=structuredClone(doc);
    partial.screenshots=partial.screenshots.filter(x=>['home','about','data','field'].includes(x.surface));
    const report=audit(partial,opts);
    assert.equal(report.status,'INCOMPLETE');
    assert.equal(report.captured_slots,16);
    assert.equal(report.required_slots,36);
    assert.deepEqual(report.missing_surfaces.sort(),
      ['time-series','field-compare','analysis','review','live'].sort());
  });

  test('G71 rejects synthetic markers, tiny PNGs, IHDR spoofs, appended bytes and corrupt image payloads',()=>{
    let bad=structuredClone(doc);
    bad.screenshots[0].capture_method='synthetic-test-only';
    assert.equal(audit(bad,opts).status,'INVALID','synthetic capture must never count as real Windows');
    const original=doc.screenshots[0],tiny=makePng(1,1,240),tinyPath='g71-tiny.png';
    fs.writeFileSync(path.join(root,tinyPath),tiny);
    bad=structuredClone(doc);
    bad.screenshots[0]={...original,path:tinyPath,sha256:digest(tiny),width:1,height:1};
    assert.equal(audit(bad,opts).status,'INVALID','1px frame must never fulfill 36 native slots');
    const append=Buffer.concat([fixture,Buffer.from('FAKE_TRAILING_CAPTURE')]),appendPath='g71-append.png';
    fs.writeFileSync(path.join(root,appendPath),append);
    bad=structuredClone(doc);
    bad.screenshots[0]={...original,path:appendPath,sha256:digest(append),width:960,height:720};
    assert.equal(audit(bad,opts).status,'INVALID','trailing payload disqualifies complete PNG');
    const corrupt=Buffer.from(fixture);corrupt[45]^=0xff;
    const corruptPath='g71-crc.png';fs.writeFileSync(path.join(root,corruptPath),corrupt);
    bad=structuredClone(doc);
    bad.screenshots[0]={...original,path:corruptPath,sha256:digest(corrupt),width:960,height:720};
    assert.equal(audit(bad,opts).status,'INVALID','valid file SHA alone cannot compensate for broken PNG CRC');
    assert.throws(()=>png(Buffer.from([137,80,78,71,13,10,26,10,0])),/Invalid PNG signature/);
  });

  test('only PNG dimensions from the file are trusted; report is offline and safe',()=>{
    assert.deepEqual(png(fixture),{width:960,height:720});
    const data=audit(doc,opts),html=render(data);
    assert(html.includes('Content-Security-Policy'));
    assert(html.includes('data:image/png;base64'));
    assert(!html.includes('http://')&&!html.includes('https://'));
    assert(html.includes('CAPTURED · REVIEW REQUIRED'));
    assert(html.includes('REQUIRES_HUMAN_REVIEW'));
    assert(html.includes('human')||html.includes('humana'));
  });
  test('CLI emits HTML + JSON; strict gate rejects incomplete matrices',()=>{
    const manifest=path.join(root,'manifest.json'),html=path.join(root,'review.html'),json=path.join(root,'review.json');
    fs.writeFileSync(manifest,JSON.stringify(doc));
    const args=['--manifest',manifest,'--output',html,'--json',json,'--sha',commit,'--setup',setup,'--portable',portable,'--strict'];
    assert.equal(main(args),0);
    assert(fs.statSync(html).size>1000);
    const report=JSON.parse(fs.readFileSync(json,'utf8'));
    assert(!JSON.stringify(report).includes('bytes'), 'JSON may not embed screenshot pixel data');
    assert.equal(report.status,'REQUIRES_HUMAN_REVIEW');
    const incomplete=structuredClone(doc);
    incomplete.screenshots=incomplete.screenshots.filter(x=>x.surface!=='field-compare');
    fs.writeFileSync(manifest,JSON.stringify(incomplete));
    assert.equal(main(args),3);
  });
  console.log('Granada G5 native evidence: '+passed.length+' regression groups passed.');
  for(const label of passed)console.log('  ✓ '+label);
}finally{fs.rmSync(root,{recursive:true,force:true})}
