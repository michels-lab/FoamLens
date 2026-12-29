'use strict';

const fs=require('fs');
const path=require('path');
const assert=require('assert');

const program=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','Program.cs'),'utf8');
const ui=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','frontend','v13-performance-controls.js'),'utf8');
const workflow=fs.readFileSync(path.join(__dirname,'..','..','.github','workflows','build-foamlens-desktop.yml'),'utf8');

const passed=[];function test(name,fn){fn();passed.push(name)}

test('Desktop remains background-safe',()=>{
  for(const flag of [
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
    '--disable-features=CalculateNativeWinOcclusion'
  ]) assert(program.includes(flag),'Missing Chromium background flag '+flag);
});

test('native operations have cancellable registry',()=>{
  assert(program.includes('ConcurrentDictionary<string, CancellationTokenSource> _operations'));
  assert(program.includes('BeginOperation(string requestId)'));
  assert(program.includes('EndOperation(string requestId, CancellationTokenSource source)'));
});

test('native bridge supports explicit cancellation',()=>{
  assert(program.includes('case "cancelOperation"'));
  assert(program.includes('HandleCancelOperation(root, requestId)'));
  assert(program.includes('targetRequestId'));
  assert(program.includes('operation.Cancel()'));
});

test('folder enumeration checks cancellation repeatedly',()=>{
  assert(program.includes('EnumerateFolder(rootPath, rootName, requestId, operation.Token)'));
  assert(program.includes('private void EnumerateFolder(string rootPath, string rootName, string requestId, CancellationToken cancellationToken)'));
  const count=(program.match(/cancellationToken\.ThrowIfCancellationRequested\(\)/g)||[]).length;
  assert(count>=3,'Folder enumeration should check cancellation in directory and file loops.');
  assert(program.includes('catch (OperationCanceledException)'));
  assert(program.includes('type = "folderCancelled"'));
});

test('foamLog batch cancellation reaches worker tasks',()=>{
  assert(program.includes('CancellationToken = operation.Token'));
  assert(program.includes('catch (OperationCanceledException)'));
  assert(program.includes('type = "operationCancelled"'));
  assert(program.includes('type = "operationStart"'));
  assert(program.includes('type = "operationProgress"'));
  assert(program.includes('type = "operationComplete"'));
});

test('foamLog reader checks cancellation per line',()=>{
  assert(program.includes('ct.ThrowIfCancellationRequested()'));
});

test('large temporal files have a cancellable native streaming parser',()=>{
  assert(program.includes('case "parseTemporalFile"'));
  assert(program.includes('HandleTemporalFileAsync(root, requestId)'));
  assert(program.includes('NativeTemporalCache.GetOrParseAsync('),
    'Native parser must invoke the source-verified scientific parse cache');
  assert(program.includes('ct => ParseTemporalFileAsync(path, requestId, ct)'),
    'Cache miss must preserve actual streaming parser and cancellation token');
  assert(program.includes('cacheKind: "field"'),
    'Completed OpenFOAM field results must use the separate field cache');
  assert(program.includes('cacheEligible: result => result.Supported && result.Closed'),
    'Incomplete or unsupported scientific fields must not be cached');
  assert(program.includes('private async Task<TemporalParseResult> ParseTemporalFileAsync'));
  assert(program.includes('await reader.ReadLineAsync(ct)'));
  assert(program.includes('type = "operationProgress", requestId, operation = "temporalFile"'));
  assert(program.includes('completedBytes'));
  assert(program.includes('totalBytes'));
});

test('temporal cache, checksum and streaming parser execute off the WinForms UI thread',()=>{
  const start=program.indexOf('private async Task HandleTemporalFileAsync(');
  const end=program.indexOf('private async Task<TemporalParseResult> ParseTemporalFileAsync(',start);
  assert(start>=0&&end>start,'Real temporal request handler must be present');
  const handler=program.slice(start,end);
  assert(handler.includes('await Task.Run('),'Native temporal parsing must not run on UI dispatcher');
  assert(/Task\.Run\([\s\S]*?NativeTemporalCache\.GetOrParseAsync\([\s\S]*?operation\.Token\)/.test(handler),
    'Worker must contain the actual source-verified cache, parser and cancellation');
  assert(program.includes('if (InvokeRequired) BeginInvoke('),
    'Progress replies from native workers must be marshalled back to WebView2');
});

test('native temporal parser preserves vector magnitudes and probe metadata',()=>{
  assert(program.includes('SplitTemporalTokens(line)'));
  assert(program.includes('TryParseTemporalValue(tokens[j], out var value)'));
  assert(program.includes('Math.Sqrt(sum)'));
  assert(program.includes('ParseProbeHeader(line)'));
  assert(program.includes('new Dictionary<int, string>()'));
});

test('UI displays progress and sends cancel request',()=>{
  for(const token of [
    'nativeOperationHud','folderProgress','operationProgress',
    "type:'cancelOperation'","targetRequestId:pcActiveRequest",
    'Cancelling…'
  ]) assert(ui.includes(token),'Missing performance control token '+token);
});

test('cancellation does not modify OpenFOAM case files',()=>{
  assert(!program.includes('File.WriteAllTextAsync(path'));
  assert(!program.includes('File.Delete(path'));
  assert(!program.includes('Directory.Delete(rootPath'));
});

test('runtime smoke verifies JavaScript keeps progressing while minimized',()=>{
  for(const token of [
    'window.__foamLensBackgroundTicks=0',
    'WindowState = FormWindowState.Minimized',
    'FoamLens background execution stalled while minimized',
    'FoamLens minimized-window background smoke passed'
  ]) assert(program.includes(token),'Missing minimized background smoke token '+token);
});

test('runtime visual smoke checks overflow and captures a rendered PNG',()=>{
  for(const token of [
    "page:horizontal-overflow",
    "content-clipped",
    "outside-viewport",
    "CapturePreviewAsync",
    "FOAMLENS_SMOKE_SCREENSHOT",
    "FoamLens visual smoke screenshot is unexpectedly small"
  ]) assert(program.includes(token),'Missing runtime visual smoke token '+token);
});

test('runtime smoke exercises version-derived 3D multi-view and video primitives inside WebView2',()=>{
  for(const token of [
    'FoamLens v{DesktopVersionText} 3D runtime UI smoke passed',
    "'fcExtra'+id+'Viewport'",
    "'fcExtra'+id+'Canvas'",
    "primaryCanvasPosition",
    "fieldCanvasPosition",
    "rangeModes",
    "cameraPresetCount",
    "vaOfflineEncoder('auto',160,90,12)",
    "await encoder.add(canvas,i)",
    "await encoder.finish(5)",
    "vaRequirePlaybackDuration(decoded.durationSeconds,5,12)",
    "Native fixed-clock video frame count mismatch",
    "nativeAviFallback",
    "window.__foamLensVideoSmokeResult=null",
    "videoSmokeDeadline.Elapsed < TimeSpan.FromSeconds(45)",
    "window.__foamLensVideoSmokeResult",
    "FoamLens WebView2 video runtime smoke passed"
  ]) assert(program.includes(token),'Missing version-derived runtime-smoke token '+token);
});

test('real scientific export must complete while minimized before restoring the window',()=>{
  for(const token of [
    "window.__foamLensBackgroundVideoStage='go'",
    'WindowState = FormWindowState.Minimized',
    'Scientific video test window was not minimized',
    'Native minimized scientific video did not finish',
    'Native scientific video completed while Windows was minimized.'
  ])assert(program.includes(token),'Missing actual background export gate '+token);
  assert(!program.includes('canvas.captureStream('),'Native smoke must not exercise retired wall-clock recording');
});

test('packaged runtime drives View 2 case, legend and Probe through public UI/runtime APIs',()=>{
  for(const token of [
    'window.__foamLensSecondaryVisualSmokeResult=null',
    'window.FoamLensFieldCompare',
    "typeof api?.fcRefreshFrame!=='function'",
    'api.getVideoDescriptors()',
    'api.getProbeDescriptors()',
    "caseSel.dispatchEvent(new Event('change',{bubbles:true}))",
    "fieldSel.dispatchEvent(new Event('change',{bubbles:true}))",
    'casePersisted',
    "document.getElementById('fcLegend')",
    'legendVisible',
    'legendText',
    'window.FoamLensFieldProbe?.fpSetEnabled?.(true)',
    "canvas.dispatchEvent(new MouseEvent('click'",
    "document.getElementById('fcProbeMarker')",
    'probeDescriptorFound',
    'markerVisible',
    'probeEnabled',
    'secondaryField',
    'FoamLens View 2 case/legend/Probe runtime smoke failed',
    'FoamLens synchronized View 2 legend/Probe smoke passed'
  ])assert(program.includes(token),'Missing View 2 public-UI runtime-smoke token '+token);
});

test('packaged Windows smoke uses a real B13 fixture plus distinct complete case identities to exercise 3D case switching',()=>{
  for(const token of [
    'window.__foamLensSmokeImportNativeRefs=async function(refs,options={})',
    'await runProjectScan(files)',
    'await importSelectedAsCases()',
    "setAppMode('field')",
    'selectSmokeCase',
    'await fvHandleCaseChange()',
    'Requested smoke region is unavailable',
    'Requested smoke field is unavailable',
    'fvState.fieldName=options.field',
    'initialCaseId',
    'switchedCaseId',
    'caseSwitchChanged',
    'rendererCaseId',
    'readyCaseCount',
    'BuildSmokeNativeFileRefs',
    'FOAMLENS_SMOKE_OPENFOAM_CASE',
    'FOAMLENS_SMOKE_MIN_CASES',
    'FOAMLENS_SMOKE_INITIAL_CASE',
    'FOAMLENS_SMOKE_SWITCH_CASE',
    'FOAMLENS_SMOKE_REGION',
    'FOAMLENS_SMOKE_FIELD',
    'FOAMLENS_SMOKE_TIME',
    'FOAMLENS_SMOKE_MIN_FIELD_SPAN',
    'span:Number(range?.max)-Number(range?.min)',
    "legendText:document.getElementById('fvLegend')?.innerText||''",
    'fieldWorkspaceActive',
    'companionChartMounted',
    'surfaceVertices',
    'glError',
    'FoamLens 3D case selector did not switch the rendered case',
    'FoamLens real OpenFOAM packaged runtime smoke passed'
  ])assert(program.includes(token),'Missing real multi-case packaged runtime token '+token);
  assert(program.includes('if (_smokeTest)'),'Real-case import helper is not smoke-gated.');
  for(const token of [
    'Prepare Windows-safe multi-case 3D runtime fixture',
    'Upload Windows-safe multi-case 3D runtime fixture',
    'QuickCup-MultiCase-Windows-runtime',
    'Download Windows-safe multi-case 3D runtime fixture',
    'multi-case-runtime-windows',
    'SmokeCase_A',
    'SmokeCase_B',
    'SmokeCase_C',
    'B13_prghPressure_airGapOF14',
    'case identities backed by complete B13',
    'invalid = re.compile',
    "$env:FOAMLENS_SMOKE_MIN_CASES='4'",
    "$env:FOAMLENS_SMOKE_INITIAL_CASE='SmokeCase_A'",
    "$env:FOAMLENS_SMOKE_SWITCH_CASE='B13_prghPressure_airGapOF14'",
    "$env:FOAMLENS_SMOKE_REGION='metal'",
    "$env:FOAMLENS_SMOKE_FIELD='T'",
    "$env:FOAMLENS_SMOKE_TIME='9.8'",
    "$env:FOAMLENS_SMOKE_MIN_FIELD_SPAN='1'",
    'WaitForExit(300000)'
  ])assert(workflow.includes(token),'Missing Windows V12/V13 smoke workflow token '+token);
  assert(!workflow.includes('Checkout private B13 runtime fixture'),'Windows must not git-checkout QuickCup paths that are invalid on NTFS.');
  const fixtureEnvUses=(workflow.match(/FOAMLENS_SMOKE_OPENFOAM_CASE/g)||[]).length;
  assert(fixtureEnvUses>=2,'Multi-case runtime fixture must be supplied to portable and installed smoke tests.');
});

test('Windows artifacts preserve successful runtime evidence logs and rendered screenshots',()=>{
  for(const token of [
    'FoamLens-Portable-smoke.log','FoamLens-Installed-smoke.log',
    'FoamLens-Portable-smoke.png','FoamLens-Installed-smoke.png',
    "Select-String -Pattern '3D runtime UI smoke passed|video runtime smoke passed|real OpenFOAM packaged runtime smoke passed|synchronized View 2 legend/Probe smoke passed|Windows smoke test passed'",
    "throw 'FoamLens portable smoke log was not created.'",
    "throw 'FoamLens installed smoke log was not created.'"
  ])assert(workflow.includes(token),'Missing packaged runtime evidence token '+token);
});

test('scientific scanner yields are independent of render frames',()=>{
  const index=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','frontend','index.html'),'utf8');
  assert(index.includes('function backgroundWorkYield(delay=0)'));
  assert(index.includes("globalThis.scheduler?.postTask"));
  assert(index.includes('function scannerYield(){return backgroundWorkYield(0)}'));
  assert(index.includes('function scanTick(){return backgroundWorkYield(35)}'));
  assert(!index.includes('function scannerYield(){return new Promise(resolve=>requestAnimationFrame'));
  assert(!index.includes('function scanTick(){return new Promise(r=>requestAnimationFrame'));
});

console.log('Native performance/cancellation regression suite passed: '+passed.length+' checks.');
for(const name of passed)console.log('  ✓ '+name);
