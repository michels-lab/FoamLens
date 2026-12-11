/* FoamLens Desktop v1.6.1 — Field-owned command surface with contextual sidebar and explicit Split. */

const fwState={active:false,companion:'profile',layout:'3d',view:'3d',syncTime:true,inspector:false,installed:false,fieldTsSeq:0,fieldTsActiveSeq:null,fieldTsTimer:null,fieldTsKeys:new Set(),compareUserRequested:false,compareProfiles:false,compareProfileViews:[]};
function fwComparisonExplicitlyRequested(){fwState.compareUserRequested=true}
function fwComparisonDisabled(){
  // Disabling B is explicit too: reopening Field must not resurrect it.
  fwState.compareUserRequested=false;
  const toggle=document.getElementById('fcEnabled');
  if(toggle)toggle.checked=false;
  if(typeof fcState!=='undefined')fcState.enabled=false;
  if(typeof fcUpdateLayout==='function')fcUpdateLayout();
}
const fwTimeState={playing:false,timer:null,epoch:0};
let fwRenderFrame=0,fwRenderNeeds3D=false,fwRenderNeeds2D=false;
function fwScheduleRender({threeD=false,twoD=false}={}){
  fwRenderNeeds3D=fwRenderNeeds3D||!!threeD;fwRenderNeeds2D=fwRenderNeeds2D||!!twoD;
  if(fwRenderFrame)return;
  fwRenderFrame=requestAnimationFrame(()=>{
    fwRenderFrame=0;const do3D=fwRenderNeeds3D,do2D=fwRenderNeeds2D;fwRenderNeeds3D=false;fwRenderNeeds2D=false;
    if(do3D&&fwState.layout!=='plot')try{fvRender()}catch{}
    if(do2D&&fwState.layout!=='3d')try{draw()}catch{}
  })
}
const fwLineProfileState={enabled:false,a:null,b:null,seriesId:null,
  seriesIds:new Map(),down:null};
function fwUi(en,es){try{return flUi(en,es)}catch{return en}}
// Data/Field histories must use real OpenFOAM physical-time metadata.
// JS Number(null), Number('') and Number(false) are 0 but not measurements.
function fwMeasuredNumber(raw){
  // Missing OpenFOAM measurements must not be coerced into measured zero.
  if(typeof raw==='number')return Number.isFinite(raw)?raw:NaN;
  if(typeof raw!=='string'||!raw.trim()||!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw.trim()))return NaN;
  const parsed=Number(raw);return Number.isFinite(parsed)?parsed:NaN
}
function fwPhysicalTime(raw){
  const resolver=window.FoamLensRegionScene?.physicalTime;
  if(typeof resolver==='function')return resolver(raw);
  // The fallback is deliberately self-contained: Field/Time Series controllers
  // also evaluate this production function independently. Reject JS coercions
  // of missing values or hex/octal labels into apparently measured seconds.
  if(typeof raw==='number')return Number.isFinite(raw)?raw:NaN;
  if(typeof raw!=='string'||!raw.trim()||
    !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw.trim()))return NaN;
  const time=Number(raw);return Number.isFinite(time)?time:NaN
}
// OpenFOAM directory timestamps are decimal strings before IEEE-754 conversion.
// Distinct exact decimal times may round to the SAME JavaScript Number. Build
// histories only when the original indexed time set remains unambiguous.
function fwExactDecimalTimeKey(raw){
  if(typeof raw!=='number'&&typeof raw!=='string')return null;
  const literal=String(raw).trim(),m=/^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?$/.exec(literal);
  if(!m)return null;
  const fraction=m[3]??m[4]??'';
  let digits=((m[2]||'')+fraction).replace(/^0+/,'');
  if(!digits)return '0';
  let exponent=BigInt(m[5]||'0')-BigInt(fraction.length);
  const trailing=/0+$/.exec(digits);
  if(trailing){digits=digits.slice(0,-trailing[0].length);exponent+=BigInt(trailing[0].length)}
  return(m[1]==='-'?'-':'+')+digits+'e'+String(exponent)
}
function fwPhysicalTimeIndex(raw){
  if(!Array.isArray(raw))return{times:[],invalid:0,ambiguous:false};
  const indexed=new Map();let invalid=0,ambiguous=false;
  for(const label of raw){
    const exact=fwExactDecimalTimeKey(label),value=fwPhysicalTime(label);
    // Reject underflow: a nonzero original time must not become t=0 s.
    if(exact===null||!Number.isFinite(value)||(value===0&&exact!=='0')){invalid++;continue}
    if(indexed.has(value)&&indexed.get(value)!==exact){ambiguous=true;continue}
    indexed.set(value,exact)
  }
  // One unsafe time invalidates the whole original source index: no nearest
  // frame, artificial zero, or partial history made from colliding timestamps.
  return{times:ambiguous?[]:[...indexed.keys()].sort((a,b)=>a-b),invalid,ambiguous}
}
function fwPhysicalTimes(raw){return fwPhysicalTimeIndex(raw).times}
function fwAdoptFieldNode(id,targetId){
  const node=document.getElementById(id),target=document.getElementById(targetId);if(!node||!target)return null;
  if(node.parentNode!==target)target.appendChild(node);
  node.dataset.fwOwner='field';
  return node
}
function fwMountContextSidebar(){
  const sidebar=document.querySelector('.sidebar'),drawer=document.getElementById('fwControlsDrawer');if(!sidebar||!drawer)return false;
  if(drawer.parentElement!==sidebar)sidebar.prepend(drawer);
  drawer.classList.add('fwSidebarContext');
  return true
}
function fwFieldReady(){return typeof fvInstallUi==='function'&&fvInstallUi()}
function fwUpdateNavText(){
  const title=document.getElementById('fwTitle');if(title)title.textContent=fwUi('Field Workspace','Workspace de campos');
  const sub=document.getElementById('fwSubtitle');if(sub)sub.textContent=fwUi('OpenFOAM 3D fields and camera views','Campos OpenFOAM 3D y vistas de cámara');
  const cfg=document.getElementById('fwConfigureViews');if(cfg)cfg.textContent=fwUi('Configure 3D views','Configurar vistas 3D');
  const drawProfile=document.getElementById('fwDraw3DProfile');if(drawProfile)drawProfile.textContent=fwLineProfileState.enabled?fwUi('Pick A → B','Elige A → B'):fwUi('Draw profile','Dibujar perfil');
  const clearProfile=document.getElementById('fwClear3DProfile');if(clearProfile)clearProfile.textContent=fwUi('Clear line','Borrar línea');
  const lab=document.getElementById('fwCompanionLabel');if(lab)lab.textContent=fwUi('Companion plot','Gráfica complementaria');
  const sync=document.getElementById('fwSyncLabel');if(sync)sync.textContent=fwUi('Follow 3D physical time','Seguir tiempo físico 3D');
  const syncLabel=document.getElementById('fwProfileTimeSyncLabel');
  if(syncLabel)syncLabel.textContent=fwUi('Sync physical time','Sincronizar tiempo físico');
  const pauseAll=document.getElementById('fwPauseAllViews');
  if(pauseAll){
    pauseAll.textContent='⏸ '+fwUi('Pause all','Pausar todas');
    pauseAll.setAttribute('aria-label',fwUi('Pause playback in all 3D views','Pausar reproducción de todas las vistas 3D'))
  }
  fwSyncProfileCompanionButton();
  fwSync3DProfileCompareButton();
}
// The visible switch delegates to original camera, visual and time owners.
// Partially linked settings stay visibly mixed, not silently synchronized.
function fwBindSyncViewControls(){
   const syncView=document.getElementById('fwSyncViewsVisible');
   const required=['fcLinkTimes','fcLinkCameras','fcSyncVisuals'];
   if(!syncView||required.some(id=>!document.getElementById(id)))return false;
   if(syncView.dataset?.fwSyncBound==='1')return true;
   if(syncView.dataset)syncView.dataset.fwSyncBound='1';
   const linked=document.getElementById('fwLinkCamerasVisible'),originalLink=document.getElementById('fcLinkCameras');
   if(linked&&originalLink){linked.checked=originalLink.checked;linked.addEventListener('change',()=>{originalLink.checked=linked.checked;originalLink.dispatchEvent(new Event('change',{bubbles:true}))});originalLink.addEventListener('change',()=>{linked.checked=originalLink.checked})}
   const syncViews=document.getElementById('fwSyncViewsVisible');
   const underlying=['fcLinkTimes','fcLinkCameras','fcSyncVisuals']
     .map(id=>document.getElementById(id)).filter(Boolean);
   const syncMaster=()=>{
     if(!syncViews||underlying.length!==3)return;
     const count=underlying.filter(input=>input.checked).length;
     syncViews.checked=count===3;
     syncViews.indeterminate=count>0&&count<3;
     syncViews.title=count===3?fwUi('All 3D views synchronized','Todas las vistas 3D sincronizadas'):
       count===0?fwUi('Each view has an independent camera, appearance and physical time','Cada vista tiene cámara, apariencia y tiempo físico independientes'):
       fwUi('Mixed synchronization settings; use this switch to link or unlink all','Sincronización parcial; usa este interruptor para enlazar o separar todas')
   };
   for(const input of underlying)input.addEventListener('change',syncMaster);
   syncViews?.addEventListener('change',()=>{
     // Change the ORIGINAL switches, never create a second sync state.
     const enabled=syncViews.checked;syncViews.indeterminate=false;
     for(const input of underlying)if(input.checked!==enabled){
       input.checked=enabled;input.dispatchEvent(new Event('change',{bubbles:true}))
     }
     syncMaster()
   });
   syncMaster();
   return true
}
// Responsive companion layout uses measured content width and actual view count.
const fwSplitPrefs={mode:'auto',weight:'balanced',height:'medium',ratio:55};
let fwSplitObserver=null,fwSplitFrame=0;
function fwSplitLoad(){try{const p=JSON.parse(localStorage.getItem('foamlens.field.profile.layout.v1')||'{}');for(const [k,values] of Object.entries({mode:['auto','side','stack'],weight:['balanced','3d','profile','custom'],height:['compact','medium','large']}))if(values.includes(p[k]))fwSplitPrefs[k]=p[k];if(Number.isFinite(p.ratio))fwSplitPrefs.ratio=Math.max(30,Math.min(75,Math.round(p.ratio)))}catch{}}
function fwSplitSave(){try{localStorage.setItem('foamlens.field.profile.layout.v1',JSON.stringify(fwSplitPrefs))}catch{}}
function fwSplitPlan(width,count,mode,weight,ratio=55){
  const min3D=count>=2?632:350,minPlot=340,usable=width-12;
  const fraction=weight==='3d'?.65:weight==='profile'?.43:weight==='custom'?Math.max(.30,Math.min(.75,Number(ratio)/100||.55)):.55;
  // Automatic preserves the requested balance rather than squeezing a
  // four-view deck. Explicit side mode permits a clamped, safe split.
  const desired=Math.round(usable*fraction);
  if(mode==='stack'||usable<min3D+minPlot||(mode==='auto'&&(desired<min3D||usable-desired<minPlot)))return{arrangement:'stack',columns:'minmax(0,1fr)',actual:null};
  const first=Math.max(min3D,Math.min(usable-minPlot,desired));
  return{arrangement:'side',columns:'minmax(0,'+first+'px) minmax(0,1fr)',actual:Math.round(first/usable*100),first}
}
function fwSplitApply(){
  const grid=document.getElementById('fwGrid'),card=document.getElementById('fwPlotCard');if(!grid||fwState.layout!=='split'||!card||card.hidden||card.classList.contains('companion-none'))return;
  const width=Math.floor(grid.getBoundingClientRect().width);if(width<=0)return;
  let count=1;try{if(document.getElementById('fcEnabled')?.checked)count=2+fcExtraViews.length}catch{}
  const p=fwSplitPlan(width,count,fwSplitPrefs.mode,fwSplitPrefs.weight,fwSplitPrefs.ratio),height={compact:340,medium:460,large:620}[fwSplitPrefs.height],key=p.arrangement+'|'+p.columns+'|'+height;
  if(grid.dataset.fwSplitPlan!==key){grid.dataset.fwSplitPlan=key;grid.dataset.fwSplitArrangement=p.arrangement;grid.style.setProperty('--fwSplitColumns',p.columns);grid.style.setProperty('--fwSplitFirst',p.arrangement==='side'?p.first+'px':'0px');grid.style.setProperty('--fwProfileHeight',height+'px');fwScheduleRender({threeD:true,twoD:true})}
  const status=document.getElementById('fwSplitStatus');if(status){const label=p.arrangement==='side'?fwUi('Side by side','Lado a lado')+' · 3D '+p.actual+'% / '+fwUi('Profile','Perfil')+' '+(100-p.actual)+'%':fwUi('Stacked · full width','Apilado · ancho completo');if(status.textContent!==label)status.textContent=label}
  const ratio=document.getElementById('fwSplitRatio'),label=document.getElementById('fwSplitRatioLabel');if(ratio){ratio.disabled=fwSplitPrefs.mode==='stack';if(Number(ratio.value)!==fwSplitPrefs.ratio)ratio.value=String(fwSplitPrefs.ratio)}if(label)label.textContent=String(fwSplitPrefs.ratio)+'%';
}
function fwSplitSchedule(){if(!document.getElementById('fwGrid')||fwSplitFrame)return;fwSplitFrame=requestAnimationFrame(()=>{fwSplitFrame=0;fwSplitApply()})}
function fwSplitMount(){
  fwSplitLoad();const grid=document.getElementById('fwGrid');if(!grid)return;
  const controls=[['fwSplitMode','mode'],['fwSplitWeight','weight'],['fwSplitHeight','height']];
  for(const [id,key] of controls){const el=document.getElementById(id);if(el){el.value=fwSplitPrefs[key];el.addEventListener('change',()=>{fwSplitPrefs[key]=el.value;fwSplitSave();fwSplitSchedule()})}}
  const ratio=document.getElementById('fwSplitRatio');if(ratio){ratio.value=String(fwSplitPrefs.ratio);ratio.addEventListener('input',()=>{fwSplitPrefs.ratio=Math.max(30,Math.min(75,Number(ratio.value)));fwSplitPrefs.weight='custom';const choice=document.getElementById('fwSplitWeight');if(choice)choice.value='custom';fwSplitSave();fwSplitSchedule()})}
  document.getElementById('fwSplitReset')?.addEventListener('click',()=>{Object.assign(fwSplitPrefs,{mode:'auto',weight:'balanced',height:'medium',ratio:55});for(const [id,key] of controls){const el=document.getElementById(id);if(el)el.value=fwSplitPrefs[key]}fwSplitSave();fwSplitSchedule()});
  if(typeof ResizeObserver!=='undefined'){fwSplitObserver?.disconnect();fwSplitObserver=new ResizeObserver(fwSplitSchedule);fwSplitObserver.observe(grid)}
  window.addEventListener('resize',fwSplitSchedule)
}
function fwCreateSurface(){
  if(document.getElementById('fieldSurface'))return;
  const surface=document.createElement('section');surface.className='modeSurface fieldWorkspaceSurface';surface.id='fieldSurface';
  surface.innerHTML=`
    <div class="fwShell">
      <div class="fwHeader">
        <div><div class="fwEyebrow">OpenFOAM 3D</div><h2 id="fwTitle">Field Workspace</h2><p id="fwSubtitle">3D fields and 2D diagnostics in the same workspace</p></div>
        <div class="fwHeaderActions">
          <div class="fwHeaderCommandRow"><button class="btn" id="fwConfigureViews" type="button">Configure 3D views</button>
          <button class="btn" id="fwInspectorToggle" type="button" aria-controls="fwControlsDrawer" aria-expanded="false" data-fl-en="Inspector" data-fl-es="Inspector">Inspector</button></div>
        </div>
      </div>
      <details class="fwProfileTools"><summary data-fl-en="Spatial profile tools" data-fl-es="Herramientas de perfiles espaciales">Spatial profile tools</summary><div class="fwProfileToolsBody">
          <button class="btn" id="fwDraw3DProfile" type="button" data-fl-en="Draw profile" data-fl-es="Dibujar perfil">Draw profile</button>
          <div class="fwCompact"><label data-fl-en="Profile from view" data-fl-es="Perfil desde vista">Profile from view</label><select id="fw3DProfileView" aria-label="Original 3D viewport for A to B spatial sampling"><option value="A">View A</option></select></div>
          <div class="fwCompact"><label data-fl-en="Line samples" data-fl-es="Muestras de línea">Line samples</label><input id="fw3DProfileSamples" type="number" min="20" max="500" step="10" value="160"></div>
          <button class="btn tiny" id="fwResample3DProfile" type="button" data-fl-en="Update profile" data-fl-es="Actualizar perfil">Update profile</button>
          <button class="btn primary" id="fwCompare3DProfiles" type="button" aria-pressed="false" data-fl-en="Compare A–D profiles" data-fl-es="Comparar perfiles A–D" title="Plot the measured XYZ profiles from all available 3D views together; preserve each view's own physical time">Compare A–D profiles</button>
          <button class="btn soft" id="fwSpatialData" type="button" data-fl-en="Spatial analysis" data-fl-es="Análisis espacial" title="Read original field and mesh for ROI and weighted integration">Spatial analysis</button>
          <button class="btn soft" id="fwExport3DProfileCsv" type="button" disabled data-fl-en="Export A–D CSV" data-fl-es="Exportar CSV A–D" title="Export the original sampled field values, independent physical times, source provenance and XYZ query positions from this active comparison">Export A–D CSV</button>
          <button class="btn tiny" id="fwClear3DProfile" type="button" data-fl-en="Clear line" data-fl-es="Borrar línea">Clear line</button>
          <span class="smallnote fwProfilePickStatus" id="fw3DProfileStatus" data-fl-en="Pick two points on the 3D geometry." data-fl-es="Elige dos puntos sobre la geometría 3D.">Pick two points on the 3D geometry.</span>
          </div></details>
      <div class="fwWorkspaceBar">
        <div class="fwViewTabs" id="fwViewTabs" role="tablist" aria-label="Field workspace views">
          <button class="fwViewTab active" type="button" role="tab" aria-selected="true" data-fw-view="3d">3D</button>
        </div>
        <div class="fwSplitChooser hidden" id="fwSplitChooser"><label for="fwCompanion" data-fl-en="Second pane" data-fl-es="Segundo panel">Second pane</label><select id="fwCompanion"><option value="profile">Spatial Profile</option><option value="timeseries">Time Series</option><option value="log">Solver Logs</option></select></div>
        <div class="fwTimeTransport" id="fwTimeTransport" aria-label="Physical time playback">
          <button class="btn tiny" id="fwTimePrev" type="button" title="Previous physical-time frame" aria-label="Previous frame">‹</button>
          <button class="btn soft fwPlayControl" id="fwTimePlay" type="button" aria-pressed="false" aria-label="Play continuously in a loop" title="Play continuously · repeats after last frame">▶ Play <span aria-hidden="true">↻</span></button>
          <button class="btn tiny" id="fwTimeNext" type="button" title="Next physical-time frame" aria-label="Next frame">›</button>
          <input id="fwTimeSlider" type="range" min="0" max="0" value="0" step="1" aria-label="Physical time">
          <span class="fwTimeReadout" id="fwTimeReadout">t = —</span>
          <label class="fwSpeedControl"><span data-fl-en="Speed" data-fl-es="Velocidad">Speed</span><select id="fwTimeSpeed" aria-label="Playback speed"><option value=".25">0.25×</option><option value=".5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></label>
        </div>
      </div>
      <div class="fwGrid layout-3d" id="fwGrid">
        <main class="fw3DCard">
          <div class="fwCardHead fw3DCardHead"><div class="fw3DPrimaryActions"><strong>3D</strong><button type="button" class="btn primary" id="fwAdd3DViewVisible" data-fl-en="+ Add 3D View" data-fl-es="+ Añadir vista 3D" title="Add a view of the same OpenFOAM case or another loaded case">+ Add 3D View</button><button type="button" class="btn soft" id="fwImport3DCase" data-fl-en="Import case" data-fl-es="Importar caso" title="Choose another OpenFOAM case folder">Import case</button><button type="button" class="btn soft fwProfileSplitAction" id="fwToggle3DProfile" aria-pressed="false" data-fl-en="3D + Profile" data-fl-es="3D + Perfil" aria-label="Show real spatial profiles alongside 3D">3D + Profile</button><label class="fwProfileTimeSync" id="fwProfileTimeSyncControl"><input type="checkbox" id="fwProfileTimeSync" checked><span id="fwProfileTimeSyncLabel">Sync physical time</span></label></div><div class="fw3DHeadActions"><span class="badge" id="fw3DCount">1 view</span><button class="btn tiny fwPauseAllViews" id="fwPauseAllViews" type="button" data-fl-en="Pause all" data-fl-es="Pausar todas" aria-label="Pause playback in all 3D views" title="Pause all 3D views without resetting their selected physical times">⏸ Pause all</button><label class="fwSyncAllViews" title="Uncheck to control the cameras, appearance and physical time of each 3D view independently"><input type="checkbox" id="fwSyncViewsVisible" checked> <span data-fl-en="Synchronize views" data-fl-es="Sincronizar vistas">Synchronize views</span></label><label class="fwLinkViewCameras"><input type="checkbox" id="fwLinkCamerasVisible"> <span data-fl-en="Link cameras" data-fl-es="Enlazar cámaras">Link cameras</span></label></div></div>
          <div id="fw3DHost" role="group" aria-label="Each 3D view has its own case · region · field · component"></div>
        </main>
        <section class="fwPlotCard" id="fwPlotCard">
          <div class="fwCardHead"><strong id="fwPlotTitle">Spatial Profile</strong><span class="badge" id="fwPlotTime">—</span></div>
          <div class="fwSplitControls" role="group" aria-label="3D and profile layout">
<label><span data-fl-en="Arrangement" data-fl-es="Distribución">Arrangement</span><select id="fwSplitMode"><option value="auto" data-fl-en="Automatic" data-fl-es="Automática">Automatic</option><option value="side" data-fl-en="Side by side when space allows" data-fl-es="Lado a lado si hay espacio">Side by side when space allows</option><option value="stack" data-fl-en="Stacked" data-fl-es="Apilada">Stacked</option></select></label>
<label><span data-fl-en="Space priority" data-fl-es="Prioridad de espacio">Space priority</span><select id="fwSplitWeight"><option value="balanced" data-fl-en="Balanced" data-fl-es="Equilibrada">Balanced</option><option value="3d">3D</option><option value="profile" data-fl-en="Profile" data-fl-es="Perfil">Profile</option><option value="custom" data-fl-en="Custom" data-fl-es="Personalizada">Custom</option></select></label>
<label><span data-fl-en="Plot height" data-fl-es="Altura de gráfica">Plot height</span><select id="fwSplitHeight"><option value="compact" data-fl-en="Compact" data-fl-es="Compacta">Compact</option><option value="medium" data-fl-en="Medium" data-fl-es="Media">Medium</option><option value="large" data-fl-en="Large" data-fl-es="Grande">Large</option></select></label>
<label class="fwSplitRatioControl"><span><span data-fl-en="3D width" data-fl-es="Ancho 3D">3D width</span> · <output id="fwSplitRatioLabel">55%</output></span><input id="fwSplitRatio" type="range" min="30" max="75" step="1" value="55" aria-label="3D width percentage"></label>
<button id="fwSplitReset" class="btn tiny" type="button" data-fl-en="Reset layout" data-fl-es="Restablecer">Reset layout</button><span id="fwSplitStatus" class="smallnote" aria-live="polite"></span></div>
<div class="fwProfileClock" role="group" aria-label="Profile synchronization">
  <label><span data-fl-en="Follow physical time of" data-fl-es="Seguir tiempo físico de">Follow physical time of</span><select id="fwProfileClockView"><option value="A">A</option></select></label>
  <span id="fwProfileClockStatus" class="smallnote" aria-live="polite"></span>
</div><div class="fwCompanionHost" id="fw2DHost"></div>
          <div class="smallnote fwPlotEmpty hidden" id="fwPlotEmpty"></div>
        </section>
      </div>
      <aside class="fwControlsCard fwControlsDrawer hidden" id="fwControlsDrawer" aria-hidden="true">
        <div class="fwInspectorHead"><strong data-fl-en="Inspector" data-fl-es="Inspector">Inspector</strong><button class="btn tiny" id="fwInspectorClose" type="button" aria-label="Close inspector">×</button></div>
        <details open class="fwControlGroup" id="fw3DControlGroup"><summary><strong>3D controls</strong></summary><div class="fw3DViewCases" id="fw3DViewCases" aria-label="3D case, region, field and component by view"></div><div id="fw3DControlsHost"></div></details>
        <details open class="fwControlGroup" id="fw2DControlGroup"><summary><strong id="fw2DControlTitle">Spatial Profile controls</strong></summary><div id="fw2DControlsHost"></div></details>
      </aside>
    </div>`;
  const anchor=document.getElementById('workspaceOverview')||document.getElementById('workspace');anchor?.insertAdjacentElement('beforebegin',surface);
  const style=document.createElement('style');style.id='fwStyles';style.textContent=`
    body.appMode-field #workspace,body.appMode-field #workspaceOverview,body.appMode-field #reviewSurface,body.appMode-field #liveSurface{display:none!important}
    body.appMode-field #fieldSurface{display:block}
    .fieldWorkspaceSurface{padding:14px;overflow:auto;position:relative}
    .fwShell{display:grid;gap:12px;min-width:0}
    .fwWorkspaceBar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:8px 10px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}
    .fwViewTabs{display:flex;gap:4px;flex-wrap:wrap}.fwViewTab{border:1px solid transparent;background:transparent;color:var(--muted);padding:7px 10px;border-radius:9px;font-size:12px;font-weight:800}.fwViewTab:hover{border-color:var(--line);color:var(--text)}.fwViewTab.active{background:var(--accentSoft);border-color:color-mix(in srgb,var(--accent) 45%,var(--line));color:var(--text)}
    .fwSplitChooser{display:flex;align-items:center;gap:6px}.fwSplitChooser label{font-size:11px;color:var(--muted);font-weight:800}.fwSplitChooser.hidden{display:none!important}
    .fwTimeTransport{margin-left:auto;display:grid;grid-template-columns:32px minmax(100px,max-content) 32px minmax(90px,320px) max-content 68px;align-items:center;gap:6px;min-width:0;width:max-content;max-width:100%}.fwTimeTransport #fwTimePlay{box-sizing:border-box;min-width:100px;width:max-content!important;max-width:none!important;white-space:nowrap;overflow:visible;text-overflow:clip;display:inline-flex;gap:6px;align-items:center;justify-content:center;line-height:1.15;font-size:12px;font-weight:800;padding:8px 11px!important}.fwTimeTransport #fwTimePlay[aria-pressed="true"]{border-color:var(--accent);background:var(--accentSoft);color:var(--text)}.fwTimeTransport #fwTimePlay span{color:var(--accent);font-size:13px}.fwTimeTransport #fwTimePrev,.fwTimeTransport #fwTimeNext{min-width:32px;width:32px;padding:5px;text-align:center}.fwTimeTransport input[type="range"]{width:100%}.fwTimeReadout{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums;white-space:nowrap}.fwTimeTransport select{width:auto;min-width:66px}
    body.appMode-field .fvTimeline,body.appMode-field #profileTimeline,body.appMode-field #playbackGlobal,body.appMode-field #logPlayTime,body.appMode-field #logTimePrev,body.appMode-field #logTimeSlider,body.appMode-field #logTimeNext{display:none!important}
    .fwHeader{display:flex;justify-content:space-between;gap:18px;align-items:flex-start;padding:14px 16px;border:1px solid var(--line);border-radius:16px;background:var(--panel)}
    .fwEyebrow{font-size:11px;font-weight:900;letter-spacing:.12em;text-transform:uppercase;color:var(--accent)}
    .fwHeader h2{margin:3px 0 2px;font-size:18px}.fwHeader p{margin:0;color:var(--muted);font-size:12px}
    .fwHeaderActions{display:flex;align-items:end;justify-content:flex-end;gap:7px;flex-wrap:wrap}.fwCompact{display:grid;gap:3px}.fwCompact label{font-size:11px;color:var(--muted);font-weight:700}.fwCompact select{min-width:120px}
    .fwSyncCheck{align-self:center;white-space:nowrap}.fwMultiHint{max-width:260px;align-self:center}.fwCompareConfig,.fwAnimationConfig{outline:1px solid color-mix(in srgb,var(--accent) 32%,transparent)}
    .fwProfilePickStatus{max-width:190px;align-self:center}.fwProfileOverlay{position:absolute;inset:0;width:100%;height:100%;z-index:22;pointer-events:none;overflow:visible}.fwProfileOverlay line{stroke:#fff2a6;stroke-width:2.5;stroke-dasharray:7 4;filter:drop-shadow(0 0 2px #000)}.fwProfileOverlay circle{fill:#ffbd2e;stroke:#111;stroke-width:2}.fwProfileOverlay text{font-size:11px;font-weight:900;fill:#fff7c9;stroke:#111;stroke-width:3;paint-order:stroke}.fwCompact input[type="number"]{width:82px}
    .fwGrid{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;align-items:start;min-width:0;position:relative;width:100%;box-sizing:border-box}
    .fwGrid.layout-split{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
    #fwGrid.layout-split[data-fw-split-arrangement]:not(:has(>.fwPlotCard.companion-none)){grid-template-columns:var(--fwSplitColumns,minmax(0,1fr))!important}
    .fwSplitControls{display:none;flex-wrap:wrap;align-items:end;gap:6px;padding:8px;border-bottom:1px solid var(--line);min-width:0}.fwGrid.layout-split .fwSplitControls{display:flex}.fwSplitControls label{display:grid;gap:4px;flex:1 1 105px;min-width:0;font-size:11px;color:var(--muted)}.fwSplitControls select{min-width:0;width:100%;font-size:12px} .fwSplitControls .fwSplitRatioControl{flex:1 1 130px}.fwSplitRatioControl input{width:100%;min-width:0;accent-color:var(--accent)}.fwSplitControls .smallnote{flex:1 1 100%}.fwGrid.layout-split .fwCompanionHost{min-height:var(--fwProfileHeight,460px);overflow:hidden}.fwGrid.layout-split .fwCompanionHost .chartwrap{height:var(--fwProfileHeight,460px)!important;min-height:0!important}
    .fwGrid.layout-split:has(>.fwPlotCard.companion-none){grid-template-columns:minmax(0,1fr)!important}
    .fwProfileTimeSync{display:none;align-items:center;gap:6px;cursor:pointer;font-size:12px;font-weight:750;white-space:nowrap;color:var(--muted)}.fwProfileTimeSync input{accent-color:var(--accent)}.fwGrid.layout-split .fwProfileTimeSync{display:inline-flex}
    .fwGrid.layout-3d{grid-template-columns:minmax(0,1fr)!important}.fwGrid.layout-3d .fwPlotCard{display:none}
    .fwGrid.layout-3d>.fw3DCard,.fwGrid.layout-split:has(>.fwPlotCard.companion-none)>.fw3DCard{grid-column:1/-1;min-width:0;width:100%}
    .fwGrid.layout-plot .fw3DCard{display:none}
    .fw3DCard,.fwPlotCard,.fwControlsCard{min-width:0;border:1px solid var(--line);border-radius:16px;background:var(--panel);overflow:hidden}
    .fwCardHead{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-bottom:1px solid var(--line)}.fw3DCardHead{flex-wrap:wrap;justify-content:flex-start}.fw3DPrimaryActions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.fw3DHeadActions{display:flex;flex-wrap:wrap;align-items:center;gap:9px;margin-left:auto}.fwProfileSplitAction[aria-pressed="true"]{background:var(--accentSoft);border-color:var(--accent);color:var(--text)}.fw3DPrimaryActions #fwAdd3DViewVisible{font-size:12px;padding:7px 10px;min-height:34px;white-space:nowrap}.fwLinkViewCameras,.fwSyncAllViews{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:750;color:var(--muted);white-space:nowrap;margin:0;cursor:pointer}.fwLinkViewCameras input,.fwSyncAllViews input{accent-color:var(--accent)}.fwSyncAllViews{padding:5px 8px;border:1px solid var(--line);border-radius:9px;background:var(--panel2)}.fwSyncAllViews:has(input:checked){border-color:var(--accent)}.fwSyncAllViews input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.fw3DHeadActions .btn:disabled{opacity:.5;cursor:not-allowed}.fw3DHeadActions .fwPauseAllViews{min-height:32px;white-space:nowrap}
    #fw3DHost{padding:0;min-width:0}.fw3DCard .fieldViewPanel{display:block!important;padding:10px;min-height:0}.fw3DCard .fvViewport{min-height:460px}.fw3DCard #fvCanvas{height:460px}
    .fwCompanionHost{min-height:460px;position:relative;overflow:auto;padding:8px}.fwCompanionHost .chartwrap{display:block!important;position:relative!important;min-height:440px;height:440px;width:100%}.fwCompanionHost #canvas{display:block}
    .fwControlsCard{padding:9px;display:grid;gap:8px}.fwControlsDrawer{position:fixed;right:16px;top:142px;bottom:16px;width:min(390px,calc(100vw - 32px));z-index:760;overflow:auto;box-shadow:0 18px 48px rgba(0,0,0,.28);backdrop-filter:blur(12px)}.fwControlsDrawer.hidden{display:none!important}.sidebar>.fwControlsDrawer.fwSidebarContext{position:static;inset:auto;width:auto;max-width:none;z-index:auto;overflow:visible;box-shadow:none;backdrop-filter:none;margin:0 0 10px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}body:not(.appMode-field) .sidebar>.fwControlsDrawer.fwSidebarContext{display:none!important}.fwInspectorHead{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:2px 2px 8px;border-bottom:1px solid var(--line)}
    .fwControlGroup{border:1px solid var(--line);border-radius:12px;background:var(--panel2)}.fwControlGroup>summary{cursor:pointer;padding:9px 10px}.fwControlGroup>div{padding:0 9px 9px}
    .fw3DViewCases{display:grid;gap:8px;border-bottom:1px solid var(--line);margin-bottom:9px;padding-top:5px!important}.fw3DViewCases .fwViewCard{border:1px solid var(--line);background:var(--panel);border-radius:11px;min-width:0;overflow:hidden}.fw3DViewCases .fwViewCard.hidden{display:none!important}.fw3DViewCases .fwViewCardHead{display:flex;align-items:center;gap:9px;padding:9px 10px;cursor:pointer;list-style:none}.fw3DViewCases .fwViewCardHead::-webkit-details-marker{display:none}.fw3DViewCases .fwViewCardHead:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}.fw3DViewCases .fwViewCardLetter{flex:none;display:grid;place-items:center;width:27px;height:27px;border-radius:8px;background:var(--accentSoft);color:var(--accent);font-size:11px;font-weight:900}.fw3DViewCases .fwViewCardDescription{display:grid;gap:3px;min-width:0;flex:1}.fw3DViewCases .fwViewCardDescription strong{font-size:12px}.fw3DViewCases .fwViewCardSummary{color:var(--muted);font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block}.fw3DViewCases .fwViewCardHead:after{content:'⌄';font-weight:900;color:var(--muted)}.fw3DViewCases .fwViewCard[open]>.fwViewCardHead:after{transform:rotate(180deg)}.fw3DViewCases .fwViewCardControls{display:grid;gap:8px;padding:8px 9px 10px;border-top:1px solid var(--line);min-width:0}.fw3DViewCases .fwViewCardControls .row2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:7px;margin:0!important;padding:0!important;border:0!important}.fw3DViewCases .fwViewCardControls .row2 .field{min-width:0}.fw3DViewCases .fwViewCardControls .row2 select{min-width:0;width:100%}.fw3DViewCases .fwViewCardControls .row2 label{font-weight:800}.fw3DViewCases .fwViewCardControls .row2.hidden{display:none!important}
    .fwDataFieldHistories{margin-top:12px;border:1px solid var(--line);border-radius:12px;padding:9px;background:var(--panel2)}.fwDataFieldHistories>summary{cursor:pointer;font-size:11px;font-weight:800;padding:7px 5px;color:var(--text)}.fwDataFieldHistories[open]>summary{margin-bottom:9px}.fwDataFieldHistories .fwFieldTsControls{padding:6px;min-width:0}.fwDataFieldHistories #fwBuildFieldHistories{justify-self:start}
    .fwPlotEmpty{padding:18px}.fwPlotCard.companion-none{display:none}.fwFieldTsControls{display:grid;gap:8px;margin-bottom:10px}.fwFieldTsControls.hidden{display:none!important}.fwTsSeries{display:grid;gap:7px;padding:8px;border:1px solid var(--line);border-radius:10px;background:var(--panel2)}.fwTsSeriesHead{display:flex;align-items:center;justify-content:space-between;gap:8px}.fwTsFieldSource,.fwTsProfileOnly,.fwTsProbeOnly{display:grid;gap:7px}.fwTsFieldSource.hidden,.fwTsProfileOnly.hidden,.fwTsProbeOnly.hidden,.fwTsGlobalOnly.hidden{display:none!important}
    @media(max-width:1100px){.fwTimeTransport{margin-left:0;flex:1 1 100%;grid-template-columns:auto auto auto minmax(120px,1fr) auto auto}.fwGrid.layout-split{grid-template-columns:1fr 1fr}}
    @media(max-width:900px){.fwHeader{display:grid}.fwHeaderActions{justify-content:flex-start}.fwGrid,.fwGrid.layout-split,.fwGrid.layout-plot,.fwGrid.layout-3d{grid-template-columns:1fr}.fwTimeTransport{grid-template-columns:32px minmax(100px,max-content) 32px minmax(90px,1fr) max-content 68px;}.fwTimeReadout,#fwTimeSpeed{grid-row:auto}.fw3DCard #fvCanvas,.fw3DCard .fvViewport{height:420px;min-height:420px}}
    /* One full-width playback lane, with a readable dedicated speed control. */
    #fieldSurface .fwProfileClock{display:flex;flex-wrap:wrap;align-items:end;gap:8px;padding:8px 12px;border-bottom:1px solid var(--line)}#fieldSurface .fwProfileClock label{display:grid;gap:4px;font-size:11px;color:var(--muted)}#fieldSurface .fwProfileClock select{min-width:104px;min-height:34px}#fieldSurface .fwProfileClock .smallnote{flex:1 1 120px;overflow-wrap:anywhere}
    #fieldSurface .fwHeader{display:flex;flex-wrap:wrap;align-items:center;gap:12px}
    #fieldSurface .fwHeaderActions{flex:1 1 auto;justify-content:flex-end;min-width:0}
    #fieldSurface .fwHeaderCommandRow{display:flex;flex-wrap:wrap;gap:7px}
    #fieldSurface .fwProfileTools{border:1px solid var(--line);border-radius:12px;background:var(--panel);min-width:0}
    #fieldSurface .fwProfileTools>summary{padding:10px 14px;font-size:12px;font-weight:750;cursor:pointer}
    #fieldSurface .fwProfileToolsBody{display:flex;flex-wrap:wrap;align-items:end;gap:8px;padding:0 12px 12px;min-width:0}
    #fieldSurface .fwProfileToolsBody .fwCompact{flex:1 1 120px;max-width:230px;min-width:0}
    #fieldSurface .fwProfileToolsBody .fwCompact select,#fieldSurface .fwProfileToolsBody .fwCompact input{width:100%;min-width:0;box-sizing:border-box}
    #fieldSurface .fwProfilePickStatus{flex:1 1 100%;max-width:none;overflow-wrap:anywhere}
    #fieldSurface .fwWorkspaceBar{align-items:center;gap:8px}
    #fieldSurface #fwTimeTransport{flex:1 1 100%;display:flex;flex-wrap:wrap;align-items:center;gap:8px;width:100%;max-width:100%;margin:0;min-width:0;box-sizing:border-box}
    #fieldSurface #fwTimeSlider{flex:1 1 160px;width:auto;min-width:90px}
    #fieldSurface #fwTimeReadout{flex:0 1 auto;min-width:0;overflow-wrap:anywhere;white-space:normal;font-weight:750}
    #fieldSurface .fwSpeedControl{display:flex;align-items:center;gap:6px;flex:0 0 auto;white-space:nowrap;color:var(--muted);font-size:12px;font-weight:750}
    #fieldSurface #fwTimeSpeed{box-sizing:border-box;width:90px!important;min-width:90px!important;max-width:none!important;min-height:34px;padding:4px 8px;font-size:13px}

  `;document.head.appendChild(style);
  document.getElementById('fwCompanion')?.addEventListener('change',e=>{fwSetCompanion(e.target.value);if(fwState.view==='split'){fwSetLayout('split');document.dispatchEvent(new CustomEvent('foamlens-field-view-change',{detail:{view:'split',companion:fwState.companion}}))}});
  document.querySelectorAll('#fwViewTabs [data-fw-view]').forEach(b=>b.addEventListener('click',()=>fwActivateView(b.dataset.fwView)));
  fwSplitMount();
  document.getElementById('fwToggle3DProfile')?.addEventListener('click',()=>fwToggleProfileCompanion());
  document.getElementById('fwProfileTimeSync')?.addEventListener('change',e=>{
    fwState.syncTime=!!e.target.checked;fwFollowProfileClock()
  });
  document.getElementById('fwProfileClockView')?.addEventListener('change',()=>fwFollowProfileClock());
  document.getElementById('fwInspectorToggle')?.addEventListener('click',()=>fwSetInspector(!fwState.inspector));
  document.getElementById('fwInspectorClose')?.addEventListener('click',()=>fwSetInspector(false,true));
  document.getElementById('fwControlsDrawer')?.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&fwState.inspector){e.preventDefault();e.stopPropagation();fwSetInspector(false,true)}
  });
  document.getElementById('fwTimePrev')?.addEventListener('click',()=>fwTimeStep(-1));
  document.getElementById('fwTimeNext')?.addEventListener('click',()=>fwTimeStep(1));
  document.getElementById('fwTimePlay')?.addEventListener('click',()=>fwTimeState.playing?fwTimeStop():fwTimePlay());
  document.getElementById('fwPauseAllViews')?.addEventListener('click',fwTimePauseAllViews);
  document.getElementById('fwTimeSlider')?.addEventListener('input',e=>{fwTimeStop();fwTimeLoadIndex(Number(e.target.value))});
  document.getElementById('fwTimeSpeed')?.addEventListener('change',()=>{if(fwTimeState.playing){fwTimeStop();fwTimePlay()}});
   document.getElementById('fwAdd3DViewVisible')?.addEventListener('click',fwAdd3DView);
   document.getElementById('fwImport3DCase')?.addEventListener('click',()=>document.getElementById('addFolder')?.click());
   fwBindSyncViewControls();
  document.getElementById('fwConfigureViews')?.addEventListener('click',()=>{const p=document.getElementById('fcPanel');if(p){p.open=true;p.classList.add('fwCompareConfig');p.scrollIntoView({block:'nearest',behavior:'smooth'})}});
  document.getElementById('fwDraw3DProfile')?.addEventListener('click',fwToggle3DProfilePick);
  document.getElementById('fwClear3DProfile')?.addEventListener('click',()=>fwClear3DProfile(true));
  document.getElementById('fw3DProfileSamples')?.addEventListener('change',()=>{
    fwLeave3DProfileCompare();
    if(fwLineProfileState.a&&fwLineProfileState.b)fwBuild3DLineProfile()
  });
  document.getElementById('fw3DProfileView')?.addEventListener('change',()=>{
    fwLeave3DProfileCompare();
    if(fwLineProfileState.a&&fwLineProfileState.b)fwBuild3DLineProfile()
  });
  document.getElementById('fwResample3DProfile')?.addEventListener('click',()=>{
    fwLeave3DProfileCompare();fwBuild3DLineProfile()
  });
  document.getElementById('fwCompare3DProfiles')?.addEventListener('click',()=>{
    if(fwState.compareProfiles)fwLeave3DProfileCompare();
    else fwCompareAll3DProfiles()
  });
  document.getElementById('fwExport3DProfileCsv')?.addEventListener('click',fwExport3DProfileCsv);
  document.getElementById('fwSpatialData')?.addEventListener('click',()=>{try{if(typeof window.FoamLensSpatialDataOpen!=='function')throw Error('Spatial Data unavailable');window.FoamLensSpatialDataOpen(document.getElementById('fw3DProfileView')?.value||'A')}catch(e){fw3DProfileStatus(String(e?.message||e),true)}});
  // Editing the original Data Profile filters leaves the explicit Field
  // comparison; no sticky hidden override survives a user's manual choice.
  for(const id of ['profileSet','profileVariable','profileVariable2','profileLine',
    'profileTime','compareHeights'])
    document.getElementById(id)?.addEventListener('change',fwLeave3DProfileCompare);
  document.getElementById('fw3DViewCases')?.addEventListener('change',()=>{
    // Native selectors update each other on change. Refresh the collapsed
    // card labels *after* those original scientific option updates finish.
    setTimeout(fwRefreshViewCardSummaries,0)
  });
  fwMountContextSidebar();
  fwEnsureCompanionSurface();
  fwEnsureFieldTsControls(); // Data-only explicit scientific history builder
  fwUpdateNavText()
}
function fwSyncProfileCompanionButton(){
  const sync=document.getElementById('fwProfileTimeSync');if(sync)sync.checked=!!fwState.syncTime;
  const button=document.getElementById('fwToggle3DProfile');if(!button)return;
  const showing=fwState.layout==='split';
  button.setAttribute('aria-pressed',showing?'true':'false');
  button.textContent=showing?fwUi('3D only','Solo 3D'):fwUi('3D + Profile','3D + Perfil');
  button.setAttribute('aria-label',showing?
    fwUi('Hide spatial profile and return to full 3D','Ocultar perfil espacial y volver a 3D'):
    fwUi('Show original spatial profiles alongside 3D','Mostrar perfiles espaciales originales junto al 3D'))
}
function fwOwnProfileCompanionControls(){
  // Borrow just the original PROFILE selectors; never move the Time Series
  // Build/Cancel history panel out of its Data owner.
  const id='profileControls',node=document.getElementById(id);
  if(node&&!fwDataControlOrigins.has(id))
    fwDataControlOrigins.set(id,{parent:node.parentNode,next:node.nextSibling});
  return !!fwAdoptFieldNode(id,'fw2DControlsHost')
}
function fwToggleProfileCompanion(force){
  const enable=typeof force==='boolean'?force:fwState.layout!=='split';
  if(!enable){
    if(typeof fwLeave3DProfileCompare==='function')fwLeave3DProfileCompare();
    if(fwState.layout!=='split'){fwSyncProfileCompanionButton();return true}
    fwSetLayout('3d');
    fwReturnCompanionControlsToData();
    const manager=window.FoamLensPlotSurfaces;
    if(manager?.active?.()==='field')manager.activate?.('data',null,{restore:true});
    const group=document.getElementById('fw2DControlGroup');if(group)group.style.display='none';
    fwSyncProfileCompanionButton();
    return true
  }
  if(!fwState.active)return false;
  const manager=window.FoamLensPlotSurfaces,host=document.getElementById('fw2DHost'),
    grid=document.getElementById('fwGrid'),profile=document.getElementById('profileControls'),
    controlsHost=document.getElementById('fw2DControlsHost');
  if(!host||!grid||!profile||!controlsHost||typeof manager?.ensure!=='function'||
    typeof manager?.activate!=='function')return false;
  // Capture Data's view/pins before giving Field its own canonical canvas.
  // The manager is the sole owner of canvas identity and state restoration.
  const surface=manager.ensure('field',host);if(!surface)return false;
  if(manager.activate('field',host,{restore:true})===false)return false;
  fwOwnProfileCompanionControls();
  if(currentDataView!=='profile')try{fwPrevSetDataView('profile')}catch(e){console.warn('Field profile view:',e)}
  fwSetLayout('split');
  fwSetCompanion('profile');
  // Opening the split after a 3D frame was already loaded must not display an
  // unrelated, stale Data profile time until the *next* Play/Next action.
  // Missing physical times remain missing; never synthesize t=0.
  if(typeof fwFollowProfileClock==='function')fwFollowProfileClock();else fwSyncCompanionTime(fvState?.time);
  const group=document.getElementById('fw2DControlGroup');if(group)group.style.display='';
  fwSyncProfileCompanionButton();
  fwScheduleRender({threeD:true,twoD:true});
  return true
}
function fwSetLayout(layout){
  fwState.layout=['split','3d','plot'].includes(layout)?layout:'3d';const grid=document.getElementById('fwGrid');if(!grid)return;
  grid.classList.toggle('layout-split',fwState.layout==='split');grid.classList.toggle('layout-3d',fwState.layout==='3d');grid.classList.toggle('layout-plot',fwState.layout==='plot');
  if(typeof fwSplitSchedule==='function')fwSplitSchedule();
  fwScheduleRender({threeD:fwState.layout!=='plot',twoD:fwState.layout!=='3d'})
}
function fwSetInspector(open,returnFocus=false){
  fwMountContextSidebar();fwState.inspector=!!open;const drawer=document.getElementById('fwControlsDrawer'),toggle=document.getElementById('fwInspectorToggle');
  if(!fwState.inspector&&drawer?.contains(document.activeElement))returnFocus=true;
  drawer?.classList.toggle('hidden',!fwState.inspector);drawer?.setAttribute('aria-hidden',fwState.inspector?'false':'true');toggle?.setAttribute('aria-expanded',fwState.inspector?'true':'false');
  if(!fwState.inspector&&returnFocus&&fwState.active)toggle?.focus()
}
function fwActivateView(view){
  // Field's primary tab remains 3D. The optional companion uses its own
  // surface, never an imported Data navigation tab or a duplicate chart.
  if(fwState.layout==='split')fwToggleProfileCompanion(false);
  view='3d';fwState.view=view;
  if(view==='profile'){fwSetCompanion('profile');fwSetLayout('plot')}
  else if(view==='timeseries'){fwSetCompanion('timeseries');fwSetLayout('plot')}
  else if(view==='log'){fwSetCompanion('log');fwSetLayout('plot')}
  else if(view==='split'){if(fwState.companion==='none')fwSetCompanion('profile');fwSetLayout('split')}
  else fwSetLayout('3d');
  document.querySelectorAll('#fwViewTabs [data-fw-view]').forEach(b=>{const on=b.dataset.fwView===view;b.classList.toggle('active',on);b.setAttribute('aria-selected',on?'true':'false')});
  document.getElementById('fwSplitChooser')?.classList.toggle('hidden',view!=='split');
  const group3D=document.getElementById('fw3DControlGroup'),group2D=document.getElementById('fw2DControlGroup');
  if(group3D)group3D.style.display=(view==='3d'||view==='split')?'':'none';
  if(group2D)group2D.style.display=(view==='3d')?'none':'';
  const sidebarTitle=document.querySelector('#fwControlsDrawer .fwInspectorHead strong');if(sidebarTitle)sidebarTitle.textContent=view==='3d'?fwUi('3D controls','Controles 3D'):view==='split'?fwUi('Split controls','Controles divididos'):fwCompanionTitle(view);
  fwRefreshGlobalTime();
  document.dispatchEvent(new CustomEvent('foamlens-field-view-change',{detail:{view,companion:fwState.companion}}))
}
function fwTimeMode(){return fwState.view==='split'?'3d':fwState.view}
function fwTimeTimes(){
  try{
    const mode=fwTimeMode();
    if(mode==='profile'&&typeof profileAvailableTimes==='function')return fwPhysicalTimes(profileAvailableTimes());
    if(mode==='log'&&typeof logAvailableTimes==='function')return fwPhysicalTimes(logAvailableTimes());
    return fwPhysicalTimes(fvCurrentFieldGroup()?.times||[])
  }catch{return[]}
}
function fwTimeCurrent(){
  try{
    const mode=fwTimeMode();
    if(mode==='profile'){
      if(typeof profilePlaybackUsesGlobalClock==='function'&&profilePlaybackUsesGlobalClock()&&Number.isFinite(fwPhysicalTime(profilePlaybackClockTime)))return fwPhysicalTime(profilePlaybackClockTime);
      return fwPhysicalTime(document.getElementById('profileTime')?.value)
    }
    if(mode==='log')return fwPhysicalTime(document.getElementById('logCurrentTime')?.value);
    return fwPhysicalTime(fvState?.time)
  }catch{return NaN}
}
function fwRefreshGlobalTime(){
  const times=fwTimeTimes(),slider=document.getElementById('fwTimeSlider'),readout=document.getElementById('fwTimeReadout'),play=document.getElementById('fwTimePlay');
  if(!slider||!readout)return;slider.max=String(Math.max(0,times.length-1));let idx=0,current=fwTimeCurrent();
  if(times.length&&Number.isFinite(current)){let best=Infinity;times.forEach((t,i)=>{const d=Math.abs(t-current);if(d<best){best=d;idx=i}})}
  slider.value=String(Math.max(0,Math.min(Math.max(0,times.length-1),idx)));slider.disabled=times.length<2;if(play)play.disabled=times.length<2;
  // A selectable first timeline tick is not proof that its field frame was loaded.
  // Preserve an interpolated/explicit physical time rather than mislabeling it
  // as the nearest available snapshot.
  const hasFrame=times.length>0&&Number.isFinite(current);
  readout.textContent=hasFrame?'t = '+fvFmt(current)+' s':'t = —';
  slider.setAttribute('aria-valuetext',hasFrame?readout.textContent:fwUi('No measured frame loaded','Sin frame medido cargado'))
}
async function fwTimeLoadIndex(index){
  const times=fwTimeTimes();if(!times.length)return false;const i=Math.max(0,Math.min(times.length-1,Math.round(Number(index)||0))),time=times[i],mode=fwTimeMode();
  try{
    if(mode==='profile'){
      try{stopProfileAnimation()}catch{}
      applyProfileTimeValue(Number(time),{renderListToo:false})
    }else if(mode==='log'){
      try{stopLogAnimation()}catch{}
      syncLogTimeNavigator(Number(time))
    }else{
      fvStopPlayback();await fvLoadFrame(i);
      // fwInstall wraps fvLoadFrame to synchronize all real frame sources.
      // Do not apply the same profile frame twice for Field transport playback.
      if(!fvLoadFrame.__fwPatched)fwFollowProfileClock('A')
    }
    fwUpdateTimeBadge();fwRefreshGlobalTime();return true
  }catch(e){try{fvSetStatus(String(e?.message||e),true)}catch{}return false}
}
function fwTimeStep(delta){const slider=document.getElementById('fwTimeSlider');fwTimeStop();return fwTimeLoadIndex((Number(slider?.value)||0)+Number(delta||0))}
/* FOAMLENS_FIELD_LOOP_PLAYBACK_START */
function fwPlaybackNextIndex(current,length){
  const count=Math.max(0,Math.trunc(Number(length)||0));
  if(count<2)return -1;
  const i=Math.max(0,Math.min(count-1,Math.trunc(Number(current)||0)));
  return i===count-1?0:i+1
}
function fwTimeSetPlayLabel(playing){
  const b=document.getElementById('fwTimePlay');if(!b)return;
  b.textContent=(playing?'⏸ '+fwUi('Pause','Pausa'):'▶ '+fwUi('Play','Reproducir'))+' ↻';
  b.setAttribute('aria-pressed',playing?'true':'false');
  b.setAttribute('aria-label',playing?fwUi('Pause looping playback','Pausar reproducción en bucle'):fwUi('Play continuously in a loop','Reproducir continuamente en bucle'));
  b.title=playing?fwUi('Pause playback','Pausar reproducción'):fwUi('Repeat automatically from first time after last','Repetir automáticamente desde el primer tiempo al terminar')
}
function fwTimeStop(){
  fwTimeState.playing=false;fwTimeState.epoch=(fwTimeState.epoch||0)+1;
  if(fwTimeState.timer){clearTimeout(fwTimeState.timer);fwTimeState.timer=null}
  fwTimeSetPlayLabel(false)
}
// Explicit user action: pause the A transport AND independent B/C/D players.
 // This never re-links views, resets source choices, or rewrites measured times.
function fwTimePauseAllViews(){
  fwTimeStop();
  try{fvStopPlayback()}catch{}
  if(typeof fcStopAllIndependentPlayback==='function')fcStopAllIndependentPlayback();
  fwRefreshGlobalTime()
}
function fwTimePlay(){
  if(fwTimeTimes().length<2)return;
  fwTimeStop();fwTimeState.playing=true;
  const epoch=fwTimeState.epoch;fwTimeSetPlayLabel(true);
  const tick=async()=>{
    if(!fwTimeState.playing||fwTimeState.epoch!==epoch)return;
    const count=fwTimeTimes().length,slider=document.getElementById('fwTimeSlider'),
      next=fwPlaybackNextIndex(slider?.value,count);
    if(next<0){fwTimeStop();return}
    const loaded=await fwTimeLoadIndex(next);
    if(!fwTimeState.playing||fwTimeState.epoch!==epoch)return;
    if(!loaded){fwTimeStop();return}
    const speed=Math.max(.1,Number(document.getElementById('fwTimeSpeed')?.value)||1);
    fwTimeState.timer=setTimeout(tick,Math.max(40,500/speed))
  };
  tick()
}
/* FOAMLENS_FIELD_LOOP_PLAYBACK_END */

function fwFieldTsReadyCases(){return (cases||[]).filter(c=>typeof fvCaseViewAvailable==='function'&&fvCaseViewAvailable(c))}
function fwFieldTsCase(slot){return (cases||[]).find(c=>String(c.id)===String(document.getElementById('fwTsCase'+slot)?.value||''))}
function fwFieldTsRegion(slot){return document.getElementById('fwTsRegion'+slot)?.value||''}
// A 3D field is identified by its original name, storage association and kind.
// Volume T, surface T and point T are different physical source arrays.
function fwFieldTsGroupToken(group){
  return JSON.stringify([String(group?.name||''),String(group?.storage||''),String(group?.kind||'')])
}
function fwFieldTsGroup(slot){
  const c=fwFieldTsCase(slot),region=fwFieldTsRegion(slot),
    token=document.getElementById('fwTsField'+slot)?.value||'';
  if(!c||!token)return null;
  const matches=fvFieldGroups(c,region,null,'any').filter(g=>
    fwFieldTsGroupToken(g)===token&&fwPhysicalTimes(g.times).length>0);
  // Multiple records with identical identities are ambiguous; never pick
  // the first silently and label it a verified original source.
  return matches.length===1?matches[0]:null
}
function fwFieldTsMetric(range,stat){
  if(range?.valid!==true)return NaN;
  const min=fwMeasuredNumber(range.min),max=fwMeasuredNumber(range.max);
  if(!Number.isFinite(min)||!Number.isFinite(max)||min>max)return NaN;
  if(stat==='min')return min;
  if(stat==='max')return max;
  if(stat==='delta')return max-min;
  return fwMeasuredNumber(range.mean)
}
function fwFieldTsStatLabel(stat){
  return stat==='min'?'Min':stat==='max'?'Max':stat==='delta'?'Δ':fwUi('Mean','Media')
}
function fwFieldTsCanonical(group,component,stat){
  return 'field3d:'+JSON.stringify([String(group?.name||'field'),
    String(group?.storage||''),String(group?.kind||''),String(component||'value'),String(stat||'mean')])
}
function fwFieldTsSourceKey(c,region,group,component,stat){
  return JSON.stringify(['field3d-history',String(c?.id??''),String(region||''),
    fwFieldTsGroupToken(group),String(component||'value'),String(stat||'mean')])
}
// G54: each physical-time sample must retain the field's ORIGINAL dimensions.
// A changed/missing header must not inherit the first frame's unit silently.
function fwFieldTsHeaderDimensions(parsed){
  return typeof parsed?.dimensions==='string'?parsed.dimensions.trim().replace(/\s+/g,' '):''
}
function fwFieldTsRequireDimensions(previous,parsed){
  const actual=fwFieldTsHeaderDimensions(parsed);
  if(previous!==null&&previous!==actual)
    throw new Error(fwUi(
      'OpenFOAM field dimensions change or disappear between physical frames; no mixed-unit history was committed.',
      'Las dimensiones del campo OpenFOAM cambiaron o desaparecieron entre tiempos físicos; no se guardó una historia con unidades mezcladas.'));
  return actual
}
// Evidence is descriptive only. Plot points are the measured original values;
// a global mean is the arithmetic (NOT volume-weighted) available-field mean.
function fwFieldTsHistoryEvidence(c,region,group,component,source,times,x,dimensions,stat){
  return{
    schema:'foamlens/field-history-evidence/1',
    caseId:String(c?.id??''),caseName:String(c?.name??''),region:String(region||''),
    field:String(group?.name||''),storage:String(group?.storage||''),
    fieldKind:String(group?.kind||''),component:String(component||'value'),
    sourceKind:source,statistic:stat||null,dimensions:dimensions||'',
    verifiedDimensions:!!dimensions,
    originalTimeCount:times.length,finiteSampleCount:x.length,
    omittedTimeCount:times.length-x.length,
    originalFirstTime:times[0],originalLastTime:times[times.length-1],
    sampleFirstTime:x[0],sampleLastTime:x[x.length-1],
    temporalInterpolation:false,
    aggregation:source==='global'?(stat==='mean'?'arithmetic-unweighted':stat):
      source==='probe'?'nearest-source-element':'profile-coordinate-sampling'
  }
}
function fwFieldTsField(group,component,stat,parsed){
  const dimensions=fwFieldTsHeaderDimensions(parsed),
    unit=dimensions&&typeof pmUnitFromDimensions==='function'?pmUnitFromDimensions(dimensions):'',
    name=String(group?.name||'Field'),storage=String(group?.storage||''),
    comp=component&&component!=='value'?' · '+component:'',
    assoc=storage?' · '+fvAssociationLabel(storage):'',metric=fwFieldTsStatLabel(stat);
  return{canonical:fwFieldTsCanonical(group,component,stat),
    display:name+comp+assoc+' · '+metric,unit:unit||'-',
    quantity:'field3d_'+name+'_'+storage+'_'+component+'_'+stat,dimensions,
    original:'OpenFOAM 3D field history'}
}

function fwFieldTsSource(slot){return document.getElementById('fwTsSource'+slot)?.value||'global'}
function fwProbeChoices(){
  const out=[],primary=window.FoamLensFieldProbe?.getLast?.();
  if(primary?.point?.length===3&&primary.point.every(v=>Number.isFinite(fwMeasuredNumber(v)))&&!primary.geometryOnly&&Number.isFinite(fwMeasuredNumber(primary.value)))out.push({
    id:'view1',view:1,caseId:primary.caseId??fvState.caseId,caseName:fvCase()?.name||'',
    region:primary.region??fvState.region??'',field:primary.fieldName||fvState.fieldName||'',
    component:fvState.component||'value',point:primary.point.map(Number),
    cell:primary.cell??null,face:primary.face??null,value:fwMeasuredNumber(primary.value)
  });
  for(const d of window.FoamLensFieldCompare?.getProbeDescriptors?.()||[])if(d?.point?.length===3&&!out.some(x=>x.id===d.id))out.push({...d,point:d.point.map(Number)});
  return out
}
function fwNearestFlatIndex(flat,count,p){
  let best=-1,bestD2=Infinity;for(let i=0;i<count;i++){const x=Number(flat[3*i]),y=Number(flat[3*i+1]),z=Number(flat[3*i+2]);if(![x,y,z].every(Number.isFinite))continue;const dx=x-p[0],dy=y-p[1],dz=z-p[2],d2=dx*dx+dy*dy+dz*dz;if(d2<bestD2){bestD2=d2;best=i}}
  return{index:best,d2:bestD2}
}
function fwFaceCentroid(mesh,fi){
  const ids=fvMeshFacePoints(mesh,fi);if(!ids.length)return null;let x=0,y=0,z=0,n=0;for(const pi of ids){const a=Number(mesh.points?.[3*pi]),b=Number(mesh.points?.[3*pi+1]),d=Number(mesh.points?.[3*pi+2]);if([a,b,d].every(Number.isFinite)){x+=a;y+=b;z+=d;n++}}return n?[x/n,y/n,z/n]:null
}
function fwSampleFieldAtPoint(data,point){
  if(!data?.mesh||!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite))return{value:NaN,index:-1,distance:NaN};
  const mesh=data.mesh,values=data.fieldValues||[],storage=String(data.storage||'volume'),diag=Math.hypot(mesh.boundsMax?.[0]-mesh.boundsMin?.[0],mesh.boundsMax?.[1]-mesh.boundsMin?.[1],mesh.boundsMax?.[2]-mesh.boundsMin?.[2])||1;
  if(typeof fvInsideBounds==='function'&&!fvInsideBounds(point,mesh.boundsMin,mesh.boundsMax,diag*1e-6))return{value:NaN,index:-1,distance:NaN};
  if(storage==='point'){
    const q=fwNearestFlatIndex(mesh.points||[],Number(mesh.pointCount)||Math.floor((mesh.points?.length||0)/3),point);return{value:fwMeasuredNumber(values[q.index]),index:q.index,distance:Math.sqrt(q.d2)}
  }
  if(storage==='surface'){
    let best=-1,bestD2=Infinity;for(let fi=0;fi<Math.min(Number(mesh.internalFaceCount)||0,values.length);fi++){const p=fwFaceCentroid(mesh,fi);if(!p)continue;const dx=p[0]-point[0],dy=p[1]-point[1],dz=p[2]-point[2],d2=dx*dx+dy*dy+dz*dz;if(d2<bestD2){bestD2=d2;best=fi}}return{value:fwMeasuredNumber(values[best]),index:best,distance:Math.sqrt(bestD2)}
  }
  const q=fwNearestFlatIndex(mesh.cellCenters||[],Number(mesh.cellCount)||Math.floor((mesh.cellCenters?.length||0)/3),point);return{value:fwMeasuredNumber(values[q.index]),index:q.index,distance:Math.sqrt(q.d2)}
}
function fwProfileSeriesAll(){return (series||[]).filter(s=>datasetTypeOf(s)==='profile'&&Number.isFinite(fwPhysicalTime(s.profileTime)))}
// A source's region is part of its physical identity, even when imported
// profile sets, names, line keys and times are otherwise identical.
// The imported profile parser does not store a region directly; use the
// existing Data source-path resolver, but NEVER guess in a multi-region case.
function fwProfileTsRegion(s){
  if(!s)return null;
  const c=typeof caseById==='function'?caseById(s.caseId):null;
  const known=Array.isArray(c?.discovery?.regions)?c.discovery.regions.map(String):[];
  // Resolve ORIGINAL file identity before honoring optional imported labels.
  // A stale/mislabeled 'metal' row pointing to mold (or an ambiguous path)
  // cannot become a plausible but scientifically false Time Series curve.
  const parts=String(s.sourcePath||s.fileName||'').replace(/\\/g,'/').split('/');
  const matching=known.filter(region=>region&&parts.includes(region));
  if(matching.length>1)return null;
  const explicit=s.region??s.regionName??s.field?.region;
  if(explicit!=null){
    const declared=String(explicit);
    return (!known.length||known.includes(declared))&&
      (!matching.length||matching[0]===declared)?declared:null
  }
  if(matching.length===1)return matching[0];
  if(known.length===1)return known[0];
  if(known.length>1)return null;
  const inferred=typeof seriesRegion==='function'?String(seriesRegion(s)??''):'';
  return inferred||''
}
function fwProfileTsRegionToken(region){return JSON.stringify(String(region??''))}
function fwProfileTsRegionValue(token){
  try{const value=JSON.parse(String(token));return typeof value==='string'?value:null}
  catch{return null}
}
// Empty profileOutputPath is a legitimate imported source grouping, not a
// missing selection. Use a reversible source token so no real user path can
// collide with the UI placeholder or with another output set.
function fwProfileTsSetToken(path){return JSON.stringify(String(path??''))}
function fwProfileTsSetValue(token){
  try{const value=JSON.parse(String(token));return typeof value==='string'?value:null}
  catch{return null}
}
function fwProfileTsSelection(slot){
  return{
    caseId:document.getElementById('fwTsProfileCase'+slot)?.value||'',
    regionToken:document.getElementById('fwTsProfileRegion'+slot)?.value||'',
    set:fwProfileTsSetValue(document.getElementById('fwTsProfileSet'+slot)?.value||''),
    field:document.getElementById('fwTsProfileField'+slot)?.value||'',
    line:document.getElementById('fwTsProfileLine'+slot)?.value||'',
    // An untouched/cleared coordinate is NOT physical position zero.
    position:fwPhysicalTime(document.getElementById('fwTsProfilePosition'+slot)?.value)
  }
}
// One original field and spatial coordinate system must own all physical
// profile times. UI selection and the eventual atomic builder share this
// scientific identity; neither may infer units from only the first row.
function fwProfileTsPhysicalIdentity(row){
  return JSON.stringify([
    String(row?.field?.dimensions||'').trim().replace(/\s+/g,' '),
    String(row?.field?.unit||''),
    String(row?.profileCoordUnit||''),
    String(row?.profileAxis||'')
  ])
}
function fwProfilePositionBounds(rows){
  // The physically selectable domain is the INTERSECTION across original
  // time frames. The former union advertised coordinates not supported by
  // all times, and converted an apparently valid selection into a partial
  // time history without the user knowing in advance.
  let min=-Infinity,max=Infinity,count=0,frames=0;
  for(const row of rows||[]){
    const coordinates=row?.t;
    if(!Array.isArray(coordinates)&&
      !(ArrayBuffer.isView(coordinates)&&Number.isSafeInteger(coordinates.length)))
      return{min:NaN,max:NaN,count,frames,reason:'missing-frame-coordinates'};
    let frameMin=Infinity,frameMax=-Infinity,finite=0;
    for(const raw of coordinates){
      const value=fwMeasuredNumber(raw);
      if(!Number.isFinite(value))continue;
      frameMin=Math.min(frameMin,value);frameMax=Math.max(frameMax,value);
      count++;finite++
    }
    if(!finite)return{min:NaN,max:NaN,count,frames,reason:'missing-frame-coordinates'};
    min=Math.max(min,frameMin);max=Math.min(max,frameMax);frames++
  }
  if(!frames)return{min:NaN,max:NaN,count,frames,reason:'empty-source'};
  if(min>max)return{min:NaN,max:NaN,count,frames,reason:'no-common-domain'};
  return{min,max,count,frames,reason:''}
}
function fwRefreshProfileTsSlot(slot,preserve=true){
  const cSel=document.getElementById('fwTsProfileCase'+slot),
    rSel=document.getElementById('fwTsProfileRegion'+slot),
    setSel=document.getElementById('fwTsProfileSet'+slot),
    fieldSel=document.getElementById('fwTsProfileField'+slot),
    lineSel=document.getElementById('fwTsProfileLine'+slot),
    pos=document.getElementById('fwTsProfilePosition'+slot),
    meta=document.getElementById('fwTsProfileMeta'+slot);
  if(!cSel||!rSel||!setSel||!fieldSel||!lineSel||!pos)return;
  const enabled=slot===1||!!document.getElementById('fwTsEnable2')?.checked;
  const all=fwProfileSeriesAll(),old={
    caseId:preserve?cSel.value:'',regionToken:preserve?rSel.value:'',
    set:preserve?setSel.value:'',field:preserve?fieldSel.value:'',
    line:preserve?lineSel.value:'',
    position:preserve?fwMeasuredNumber(pos.value):NaN
  };
  const caseMap=new Map();
  for(const row of all){
    const key=String(row.caseId??row.caseName??'');
    if(!caseMap.has(key))caseMap.set(key,{
      id:key,name:caseById(row.caseId)?.name||row.caseName||fwUi('Case','Caso')
    })
  }
  const caseOpts=[...caseMap.values()];
  cSel.innerHTML=caseOpts.map(x=>'<option value="'+fvEsc(x.id)+'">'+fvEsc(x.name)+'</option>').join('')||'<option value="">—</option>';
  if(caseOpts.some(x=>x.id===old.caseId))cSel.value=old.caseId;
  const byCase=all.filter(row=>String(row.caseId??row.caseName??'')===String(cSel.value));
  const regions=[...new Set(byCase.map(fwProfileTsRegion).filter(r=>r!==null))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
  const unresolved=byCase.filter(row=>fwProfileTsRegion(row)===null).length;
  rSel.innerHTML=regions.map(r=>'<option value="'+fvEsc(fwProfileTsRegionToken(r))+'">'+
    fvEsc(r||fwUi('Default region','Región predeterminada'))+'</option>').join('')||
    '<option value="null">'+fwUi('Unresolved source region','Región de origen sin identificar')+'</option>';
  if(regions.some(r=>fwProfileTsRegionToken(r)===old.regionToken))rSel.value=old.regionToken;
  rSel.disabled=!enabled||!regions.length;
  const region=fwProfileTsRegionValue(rSel.value);
  let filtered=byCase.filter(row=>region!==null&&fwProfileTsRegion(row)===region);
  const sets=[...new Set(filtered.map(row=>String(row.profileOutputPath||'')))].sort();
  setSel.innerHTML=sets.map(x=>'<option value="'+fvEsc(fwProfileTsSetToken(x))+'">'+
    fvEsc(x||fwUi('Ungrouped original profile files','Archivos originales de perfil sin grupo'))+'</option>').join('')||
    '<option value="null">'+fwUi('No profile files','No hay archivos de perfil')+'</option>';
  if(sets.some(x=>fwProfileTsSetToken(x)===old.set))setSel.value=old.set;
  setSel.disabled=!enabled||!sets.length;
  const selectedSet=fwProfileTsSetValue(setSel.value);
  filtered=filtered.filter(row=>selectedSet!==null&&String(row.profileOutputPath||'')===selectedSet);
  const fields=[...new Map(filtered.map(row=>[row.field?.canonical,row.field])).values()].filter(Boolean);
  fieldSel.innerHTML=fields.map(x=>'<option value="'+fvEsc(x.canonical)+'">'+fvEsc(localizedFieldName(x))+
    (x.unit&&x.unit!=='-'?' ['+fvEsc(x.unit)+']':'')+'</option>').join('')||'<option value="">—</option>';
  if(fields.some(x=>x.canonical===old.field))fieldSel.value=old.field;
  filtered=filtered.filter(row=>row.field?.canonical===fieldSel.value);
  const lines=[...new Map(filtered.map(row=>[row.profileLineKey||row.profileLine||'',row.profileLine||row.profileLineKey||'Profile'])).entries()];
  lineSel.innerHTML=lines.map(([k,v])=>'<option value="'+fvEsc(k)+'">'+fvEsc(v)+'</option>').join('')||'<option value="">—</option>';
  if(lines.some(([k])=>k===old.line))lineSel.value=old.line;
  filtered=filtered.filter(row=>(row.profileLineKey||row.profileLine||'')===lineSel.value);
  const comparable=filtered.every(row=>fwProfileTsPhysicalIdentity(row)===
    fwProfileTsPhysicalIdentity(filtered[0]));
  const bounds=comparable?fwProfilePositionBounds(filtered):
    {min:NaN,max:NaN,reason:'incompatible-source'};
  const xmin=bounds.min,xmax=bounds.max,
    unit=filtered.find(row=>row.profileCoordUnit)?.profileCoordUnit||'';
  if(Number.isFinite(xmin)&&Number.isFinite(xmax)){
    pos.disabled=!enabled;pos.min=String(xmin);pos.max=String(xmax);pos.step='any';
    if(Number.isFinite(old.position)&&old.position>=xmin&&old.position<=xmax)
      pos.value=String(old.position);
    else pos.value=String(xmin/2+xmax/2);
  }else{
    pos.value='';pos.disabled=true;
    pos.removeAttribute?.('min');pos.removeAttribute?.('max')
  }
  if(meta){
    meta.textContent=(Number.isFinite(xmin)?
      fwUi('Available position','Posición disponible')+': '+fvFmt(xmin)+'–'+fvFmt(xmax)+(unit?' '+unit:''):
      bounds.reason==='incompatible-source'?
        fwUi('Mixed original profile units, dimensions or coordinate axes; no position inferred',
          'Unidades, dimensiones o ejes incompatibles entre perfiles originales; no se infiere posición'):
      bounds.reason==='no-common-domain'?
        fwUi('No common spatial coordinate across original times',
          'No hay coordenada espacial común entre los tiempos originales'):
        fwUi('No resolved profile source','No hay fuente de perfil identificada'))+
      (unresolved?' · '+unresolved+' '+fwUi(
        'profile source(s) have ambiguous regions and are excluded, not merged',
        'fuente(s) de perfil tienen regiones ambiguas y quedan excluidas, sin combinarse'):'');
  }
}
function fwRefreshProbeTsSlot(slot,preserve=true){
  const sel=document.getElementById('fwTsProbe'+slot),meta=document.getElementById('fwTsProbeMeta'+slot);if(!sel)return;const old=preserve?sel.value:'',items=fwProbeChoices();
  sel.innerHTML=items.map(d=>'<option value="'+fvEsc(d.id)+'">'+fvEsc(fwUi('View','Vista')+' '+d.view+' · '+(d.caseName||'')+' · '+(d.field||''))+'</option>').join('')||'<option value="">'+fwUi('No pinned probes','No hay probes fijados')+'</option>';if(items.some(d=>d.id===old))sel.value=old;
  const d=items.find(x=>x.id===sel.value);if(meta)meta.textContent=d?('XYZ = '+d.point.map(fvFmt).join(', ')+(d.cell!=null?' · '+fwUi('cell','celda')+' #'+d.cell:d.face!=null?' · '+fwUi('face','cara')+' #'+d.face:'')):fwUi('Activate Probe in a 3D view and click geometry first.','Activa Probe en una vista 3D y haz clic en la geometría primero.')
}
function fwEnsureFieldTsControls(){
  let root=document.getElementById('fwFieldTsControls');if(root)return root;
  root=document.createElement('div');root.id='fwFieldTsControls';root.className='fwFieldTsControls hidden';
  const row=slot=>`
    <div class="fwTsSeries" data-fw-ts-slot="${slot}">
      <div class="fwTsSeriesHead"><strong>${fwUi('Series','Serie')} ${slot}</strong>${slot===2?'<label class="inlineCheck"><input id="fwTsEnable2" type="checkbox"> <span>'+fwUi('Enable','Activar')+'</span></label>':''}</div>
      <div class="field"><label>${fwUi('Source','Fuente')}</label><select id="fwTsSource${slot}"><option value="global">${fwUi('Global field statistic','Estadístico global del campo')}</option><option value="probe">Probe</option><option value="profile">${fwUi('Spatial profile','Perfil espacial')}</option></select></div>
      <div class="fwTsFieldSource" id="fwTsFieldSource${slot}">
        <div class="row2"><div class="field"><label>${fwUi('Case','Caso')}</label><select id="fwTsCase${slot}"></select></div><div class="field"><label>${fwUi('Region','Región')}</label><select id="fwTsRegion${slot}"></select></div></div>
        <div class="row2"><div class="field"><label>${fwUi('Variable','Variable')}</label><select id="fwTsField${slot}"></select></div><div class="field"><label>${fwUi('Component','Componente')}</label><select id="fwTsComponent${slot}"></select></div></div>
        <div class="field fwTsGlobalOnly" id="fwTsStatWrap${slot}"><label>${fwUi('Temporal statistic','Estadístico temporal')}</label><select id="fwTsStat${slot}"><option value="mean">${fwUi('Mean','Media')}</option><option value="min">Min</option><option value="max">Max</option><option value="delta">Δ (Max − Min)</option></select></div>
        <div class="fwTsProbeOnly hidden" id="fwTsProbeWrap${slot}"><div class="field"><label>${fwUi('Pinned 3D probe','Probe 3D fijado')}</label><select id="fwTsProbe${slot}"></select></div><div class="smallnote" id="fwTsProbeMeta${slot}"></div></div>
      </div>
      <div class="fwTsProfileOnly hidden" id="fwTsProfileWrap${slot}">
        <div class="row2"><div class="field"><label>${fwUi('Profile case','Caso del perfil')}</label><select id="fwTsProfileCase${slot}"></select></div><div class="field"><label>${fwUi('Profile region','Región del perfil')}</label><select id="fwTsProfileRegion${slot}"></select></div></div>
        <div class="row2"><div class="field"><label>${fwUi('Profile set','Conjunto de perfiles')}</label><select id="fwTsProfileSet${slot}"></select></div><div class="field"><label>${fwUi('Variable','Variable')}</label><select id="fwTsProfileField${slot}"></select></div></div>
        <div class="row2"><div class="field"><label>${fwUi('Profile / line','Perfil / línea')}</label><select id="fwTsProfileLine${slot}"></select></div><div class="field"><label>${fwUi('Position on profile','Posición en el perfil')}</label><input id="fwTsProfilePosition${slot}" type="number" step="any"></div></div>
        <div class="smallnote" id="fwTsProfileMeta${slot}"></div>
      </div>
    </div>`;
  root.innerHTML='<div class="analysisTitle"><strong>'+fwUi('3D field history','Historia temporal de campo 3D')+'</strong><span class="badge" id="fwTsStatusBadge">—</span></div><div class="smallnote">'+fwUi('Build time histories directly from OpenFOAM 3D fields even when no probe/postProcessing time series exists.','Construye historias temporales directamente desde campos 3D de OpenFOAM aunque no exista una serie de probe/postProcessing.')+'</div>'+row(1)+row(2)+'<button class="btn primary" id="fwBuildFieldHistories" type="button" data-fl-en="Build field histories" data-fl-es="Construir historias de campo">Build field histories</button><div class="smallnote" id="fwTsStatus" role="status"></div>';
  // Data owns 2D scientific plots, including histories sampled from real 3D fields.
  // The generator stays collapsed; no expensive OpenFOAM parse on tab entry.
  const dataHost=document.getElementById('timeSeriesControls');
  if(dataHost){
    let details=document.getElementById('fwDataFieldHistories');
    if(!details){
      details=document.createElement('details');details.id='fwDataFieldHistories';details.className='fwDataFieldHistories';
      details.innerHTML='<summary data-fl-en="Create time series from 3D OpenFOAM fields" data-fl-es="Crear series desde campos 3D OpenFOAM">Create time series from 3D OpenFOAM fields</summary>';
      dataHost.appendChild(details);
      details.addEventListener('toggle',()=>{if(details.open)fwRefreshFieldTsControls()});
    }
    details.appendChild(root);
    root.classList.remove('hidden');
  }
  const schedule=()=>{if(fwFieldTsInvalidateSelection())return;fwFieldTsSetStatus(fwUi('Ready. Select Build field histories to parse OpenFOAM data.','Listo. Selecciona Construir historias de campo para leer los datos OpenFOAM.'))};
  for(const slot of [1,2]){
    document.getElementById('fwTsSource'+slot)?.addEventListener('change',()=>{fwRefreshFieldTsSlot(slot,true,'source');schedule()});
    document.getElementById('fwTsCase'+slot)?.addEventListener('change',()=>{fwRefreshFieldTsSlot(slot,false,'case');schedule()});
    document.getElementById('fwTsRegion'+slot)?.addEventListener('change',()=>{fwRefreshFieldTsSlot(slot,true,'region');schedule()});
    document.getElementById('fwTsField'+slot)?.addEventListener('change',()=>{fwRefreshFieldTsSlot(slot,true,'field');schedule()});
    document.getElementById('fwTsComponent'+slot)?.addEventListener('change',schedule);
    document.getElementById('fwTsStat'+slot)?.addEventListener('change',schedule);
    document.getElementById('fwTsProbe'+slot)?.addEventListener('change',()=>{fwRefreshProbeTsSlot(slot,true);schedule()});
    for(const id of ['fwTsProfileCase','fwTsProfileRegion','fwTsProfileSet','fwTsProfileField','fwTsProfileLine'])document.getElementById(id+slot)?.addEventListener('change',()=>{fwRefreshProfileTsSlot(slot,true);schedule()});
    document.getElementById('fwTsProfilePosition'+slot)?.addEventListener('change',schedule)
  }
  document.getElementById('fwTsEnable2')?.addEventListener('change',()=>{fwRefreshFieldTsSlot(2,true,'enable');schedule()});
  document.getElementById('fwBuildFieldHistories')?.addEventListener('click',()=>fwBuildFieldTimeSeries().catch(e=>fwFieldTsSetStatus(String(e?.message||e),true)));
  return root
}
function fwFieldTsSetStatus(text,error=false){
  const e=document.getElementById('fwTsStatus'),b=document.getElementById('fwTsStatusBadge');if(e){e.textContent=String(text||'');e.classList.toggle('error',!!error)}if(b)b.textContent=error?fwUi('error','error'):String(text||'—').slice(0,36)
}
// G53: changing an original case/region/field/probe/profile selection invalidates
// the running read before a stale old-source history can be committed.
function fwFieldTsInvalidateSelection(){
  if(fwState.fieldTsActiveSeq==null||fwState.fieldTsActiveSeq!==fwState.fieldTsSeq)return false;
  ++fwState.fieldTsSeq;
  fwFieldTsSetStatus(fwUi(
    'Source selection changed. Previous history build cancelled; build again using the new selection.',
    'Cambió la selección de origen. Se canceló la generación anterior; vuelve a generar con la nueva selección.'));
  return true
}
// G52 Block 2: source-owned counts, never a fabricated percentage or curve.
// Original atomic series commit and cancellation checks remain untouched.
function fwFieldTsReportProgress(slot,completed,total,seq,source){
  if(seq!==fwState.fieldTsSeq||![1,2].includes(slot)||!['global','probe','profile'].includes(source))return false;
  if(!Number.isSafeInteger(total)||total<1||!Number.isSafeInteger(completed)||completed<1||completed>total)return false;
  const stride=Math.max(1,Math.ceil(total/24));
  if(completed!==1&&completed!==total&&completed%stride!==0)return false;
  document.dispatchEvent(new CustomEvent('foamlens-field-history-progress',{
    detail:{slot,completed,total,seq,source}
  }));
  return true
}
function fwRefreshFieldTsSlot(slot,preserve=true,reason=''){
  const cSel=document.getElementById('fwTsCase'+slot),rSel=document.getElementById('fwTsRegion'+slot),fSel=document.getElementById('fwTsField'+slot),compSel=document.getElementById('fwTsComponent'+slot),sourceSel=document.getElementById('fwTsSource'+slot);if(!cSel||!rSel||!fSel||!compSel||!sourceSel)return;
  const enabled=slot===1||!!document.getElementById('fwTsEnable2')?.checked,source=fwFieldTsSource(slot);
  sourceSel.disabled=!enabled;
  for(const el of [cSel,rSel,fSel,compSel,document.getElementById('fwTsStat'+slot),document.getElementById('fwTsProbe'+slot),document.getElementById('fwTsProfileCase'+slot),document.getElementById('fwTsProfileRegion'+slot),document.getElementById('fwTsProfileSet'+slot),document.getElementById('fwTsProfileField'+slot),document.getElementById('fwTsProfileLine'+slot),document.getElementById('fwTsProfilePosition'+slot)])if(el)el.disabled=!enabled;
  document.getElementById('fwTsFieldSource'+slot)?.classList.toggle('hidden',source==='profile');
  document.getElementById('fwTsStatWrap'+slot)?.classList.toggle('hidden',source!=='global');
  document.getElementById('fwTsProbeWrap'+slot)?.classList.toggle('hidden',source!=='probe');
  document.getElementById('fwTsProfileWrap'+slot)?.classList.toggle('hidden',source!=='profile');
  if(source==='probe')fwRefreshProbeTsSlot(slot,preserve);
  if(source==='profile')fwRefreshProfileTsSlot(slot,preserve);
  // A manual Case change must keep the user's chosen case, even if Field 3D
  // currently shows another case. Reset only dependent region/field selectors.
  const ready=fwFieldTsReadyCases(),oldCase=(preserve||reason==='case')?cSel.value:'';
  cSel.innerHTML=ready.map(c=>'<option value="'+fvEsc(c.id)+'">'+fvEsc(c.name)+'</option>').join('')||'<option value="">—</option>';
  const preferredId=slot===1?(fvState.caseId??document.getElementById('fvCase')?.value):(typeof fcState!=='undefined'&&fcState.enabled?fcState.caseId:(fvState.caseId??document.getElementById('fvCase')?.value));
  if(oldCase&&ready.some(c=>String(c.id)===String(oldCase)))cSel.value=oldCase;else if(ready.some(c=>String(c.id)===String(preferredId)))cSel.value=String(preferredId);
  const selected=fwFieldTsCase(slot),regions=selected&&typeof fvReadyRegions==='function'?fvReadyRegions(selected):[],oldRegion=preserve?rSel.value:'';
  rSel.innerHTML=regions.map(r=>'<option value="'+fvEsc(r)+'">'+fvEsc(r||fwUi('Default','Predeterminada'))+'</option>').join('')||'<option value="">—</option>';
  const preferredRegion=slot===1?(fvState.region||document.getElementById('fvRegion')?.value||''):(typeof fcState!=='undefined'&&fcState.enabled?fcState.region:(fvState.region||''));
  if(regions.includes(oldRegion))rSel.value=oldRegion;else if(regions.includes(preferredRegion))rSel.value=preferredRegion;
  // Match Time Series inventory: only fields with an explicit finite indexed
  // OpenFOAM physical time can be selected for actual history generation.
  // Do not parse any field frame while rebuilding the source selector.
  const groups=selected?fvFieldGroups(selected,rSel.value||'',null,'any')
    .filter(g=>['scalar','vector'].includes(g.kind)&&fwPhysicalTimes(g.times).length>0):[],oldField=preserve?fSel.value:'';
  // Keep independent volume, surface and point sources selectable even when
  // they share the exact same original OpenFOAM field name.
  fSel.innerHTML=groups.map(g=>'<option value="'+fvEsc(fwFieldTsGroupToken(g))+'">'+fvEsc(g.name)+' · '+fvEsc(g.kind)+' · '+fvEsc(fvAssociationLabel(g.storage))+'</option>').join('')||'<option value="">—</option>';
  const preferredField=slot===1?(fvState.fieldName||document.getElementById('fvField')?.value||''):(typeof fcState!=='undefined'&&fcState.enabled?fcState.fieldName:(fvState.fieldName||''));
  const preferredStorage=slot===1?fvState.fieldStorage:(typeof fcState!=='undefined'&&fcState.enabled?fcState.fieldStorage:fvState.fieldStorage);
  const preferred=groups.find(g=>g.name===preferredField&&g.storage===preferredStorage)||groups.find(g=>g.name===preferredField);
  if(groups.some(g=>fwFieldTsGroupToken(g)===oldField))fSel.value=oldField;
  else if(preferred)fSel.value=fwFieldTsGroupToken(preferred);
  const group=groups.find(g=>fwFieldTsGroupToken(g)===fSel.value),components=group?fvFieldComponents(group):[],oldComp=preserve?compSel.value:'';
  compSel.innerHTML=components.map(o=>'<option value="'+fvEsc(o.v)+'">'+fvEsc(o.t)+'</option>').join('')||'<option value="value">'+fwUi('Value','Valor')+'</option>';
  const preferredComp=slot===1?(fvState.component||'value'):(typeof fcState!=='undefined'&&fcState.enabled?fcState.component:'value');
  if(components.some(o=>o.v===oldComp))compSel.value=oldComp;else if(components.some(o=>o.v===preferredComp))compSel.value=preferredComp
}
function fwRefreshFieldTsControls(){
  const root=fwEnsureFieldTsControls(),details=document.getElementById('fwDataFieldHistories');
  if(!root||!details?.open)return;
  fwRefreshFieldTsSlot(1,true);fwRefreshFieldTsSlot(2,true)
}

function fwProbeMatchesFieldSource(probe,c,region){
  return !!probe&&!!c&&String(probe.caseId)===String(c.id)&&String(probe.region||'')===String(region||'')
}
async function fwBuildProbeFieldHistory(slot,seq){
  const c=fwFieldTsCase(slot),region=fwFieldTsRegion(slot),group=fwFieldTsGroup(slot),component=document.getElementById('fwTsComponent'+slot)?.value||'value',probeId=document.getElementById('fwTsProbe'+slot)?.value||'',probe=fwProbeChoices().find(d=>d.id===probeId);
  if(!c||!group) return null;if(!probe)throw new Error(fwUi('Select a pinned 3D Probe first.','Selecciona primero un Probe 3D fijado.'));
  // A point from the neighboring mold/metal must never be silently sampled
  // against a different OpenFOAM region or case merely because XYZ overlaps.
  if(!fwProbeMatchesFieldSource(probe,c,region))
    throw new Error(fwUi('The pinned Probe belongs to a different physical case or region. Select its exact case and region first.',
      'El Probe fijado pertenece a otro caso o región física. Selecciona primero su caso y región exactos.'));
  // Take a physical XYZ snapshot BEFORE any asynchronous frame I/O.
  // Otherwise moving/re-pinning the view while frames load would combine
  // values from several different mesh locations under one scientific curve.
  const xyz=Array.isArray(probe.point)&&probe.point.length===3?probe.point.map(Number):null;
  if(!xyz||!xyz.every(Number.isFinite))throw new Error(fwUi(
    'The pinned Probe has no valid original XYZ coordinate.',
    'El Probe fijado no tiene coordenadas XYZ originales válidas.'));
  const originalView=String(probe.view??'');
  const sameOriginalProbe=()=>{
    const live=fwProbeChoices().find(d=>d.id===probeId);
    return !!live&&fwProbeMatchesFieldSource(live,c,region)&&
      String(live.view??'')===originalView&&
      Array.isArray(live.point)&&live.point.length===3&&
      live.point.every((v,i)=>Number(v)===xyz[i])
  };
  const times=fwPhysicalTimes(group.times),x=[],y=[];let parsed0=null,maxDistance=0,frameDimensions=null;
  if(!times.length)throw new Error(fwUi('No valid OpenFOAM physical times for this Probe history.','No hay tiempos físicos OpenFOAM válidos para esta historia de Probe.'));
  for(let i=0;i<times.length;i++){
    if(seq!==fwState.fieldTsSeq||!sameOriginalProbe())return null;
    const data=await fvLoadFrameData(c,group,region,times[i],component,{includeBoundary:false});
    if(seq!==fwState.fieldTsSeq||!sameOriginalProbe())return null;
    frameDimensions=fwFieldTsRequireDimensions(frameDimensions,data.parsed);
    parsed0=parsed0||data.parsed;
    const sample=fwSampleFieldAtPoint(data,xyz);
    if(Number.isFinite(sample.value)){
      x.push(times[i]);y.push(sample.value);
      maxDistance=Math.max(maxDistance,Number(sample.distance)||0)
    }
    fwFieldTsReportProgress(slot,i+1,times.length,seq,'probe');
    if(i%3===2)await new Promise(r=>setTimeout(r,0))
  }
  if(seq!==fwState.fieldTsSeq||!sameOriginalProbe())return null;
  if(!x.length)throw new Error(fwUi('The selected Probe position does not intersect usable field data through time.','La posición del Probe seleccionado no intersecta datos utilizables del campo a través del tiempo.'));
  const key=JSON.stringify(['field3d-probe-history',String(c.id),String(region),
      fwFieldTsGroupToken(group),String(component),String(probeId),xyz]),
    base=fwFieldTsField(group,component,'mean',parsed0),
    assoc=group.storage?' · '+fvAssociationLabel(group.storage):'',
    field={...base,canonical:'probe:'+fwFieldTsCanonical(group,component,probeId)+':'+JSON.stringify(xyz),
      display:String(group.name)+(component!=='value'?' · '+component:'')+assoc+' · Probe '+String(probe.view),
      quantity:'field3d_probe_'+group.name+'_'+String(group.storage||'')+'_'+component,
      original:'OpenFOAM 3D field sampled at fixed XYZ'};
  const existing=(series||[]).find(s=>s.fieldHistoryKey===key),loc='XYZ '+xyz.map(fvFmt).join(', ');
  const fieldHistoryEvidence=fwFieldTsHistoryEvidence(c,region,group,component,'probe',times,x,frameDimensions,null);
  fieldHistoryEvidence.probePoint=[...xyz];
  fieldHistoryEvidence.maxNearestElementDistance=Number.isFinite(maxDistance)?maxDistance:null;
  fieldHistoryEvidence.spatialSampling={method:'nearest-source-element',coordinateReference:'native-openfoam-mesh'};
  const update={caseId:c.id,caseName:c.name,region,field,probe:'View '+probe.view,location:loc,t:x,y,visible:true,probePoint:[...xyz],fieldHistoryEvidence};
  return existing?{...existing,...update}:
    {datasetType:'timeseries',fileName:'3D Probe field history',sourcePath:'derived:'+key,
      color:null,width:2.2,dash:c.dash||'solid',opacity:1,axis:'Auto',customLabel:'',
      derivedKind:'field_history_workspace',fieldHistoryKey:key,...update}
}
async function fwBuildProfileHistory(slot,seq){
  const q=fwProfileTsSelection(slot);
  if(!q.caseId||q.set===null||!q.field||!q.line)return null;
  const region=fwProfileTsRegionValue(q.regionToken);
  if(region===null)throw new Error(fwUi(
    'The profile source region is ambiguous. Select a region resolved from the original OpenFOAM case before building.',
    'La región del perfil es ambigua. Selecciona una región identificada desde el caso OpenFOAM original antes de generar.'));
  if(!Number.isFinite(q.position))throw new Error(fwUi(
    'Enter a valid position on the spatial profile before sampling its time history.',
    'Introduce una posición válida en el perfil espacial antes de construir su historia temporal.'));
  const rows=fwProfileSeriesAll().filter(row=>
    String(row.caseId??row.caseName??'')===String(q.caseId)&&
    fwProfileTsRegion(row)===region&&
    (row.profileOutputPath||'')===q.set&&row.field?.canonical===q.field&&
    (row.profileLineKey||row.profileLine||'')===q.line
  ).sort((a,b)=>fwPhysicalTime(a.profileTime)-fwPhysicalTime(b.profileTime));
  if(!rows.length)throw new Error(fwUi(
    'No original profile rows match this exact case/region/field/line source.',
    'Ninguna fila de perfil original coincide con este caso/región/campo/línea.'));
  // Each row belongs to one physical region and one coordinate direction.
  // Equal line labels in mold/metal or X/Y profiles do not imply equivalence.
  const first=rows[0];
  if(rows.some(row=>fwProfileTsPhysicalIdentity(row)!==fwProfileTsPhysicalIdentity(first)))
    throw new Error(fwUi(
      'Profile units, dimensions, coordinate units or axes differ across physical times.',
      'Las unidades, dimensiones, unidades de coordenadas o ejes del perfil difieren entre tiempos físicos.'));
  if(rows.some((row,i)=>i>0&&fwPhysicalTime(row.profileTime)===fwPhysicalTime(rows[i-1].profileTime)))
    throw new Error(fwUi(
      'Duplicate physical profile times: choose an unambiguous source before building history.',
      'Tiempos físicos duplicados en perfiles: selecciona una fuente inequívoca antes de generar la historia.'));
  // The selector and the actual scientific transaction must enforce the SAME
  // physical domain. A stale UI/keyboard/API selection must never silently
  // produce a shorter time history from only a subset of original frames.
  const domain=fwProfilePositionBounds(rows);
  if(!Number.isFinite(domain.min)||!Number.isFinite(domain.max)||
     q.position<domain.min||q.position>domain.max)
    throw new Error(fwUi(
      'The requested profile position has no common spatial domain across all original physical times.',
      'La posición solicitada no pertenece a un dominio espacial común a todos los tiempos físicos originales.'));
  const x=[],y=[];let exactSpatialPoints=0,resampledSpatialPoints=0;
  for(let i=0;i<rows.length;i++){
    if(seq!==fwState.fieldTsSeq)return null;
    const t=fwPhysicalTime(rows[i].profileTime);
    if(!Number.isFinite(t))continue;
    const pairs=playbackSpatialPairs(rows[i]),value=playbackSpatialValueAt(pairs,q.position);
    if(Number.isFinite(value)){
      x.push(t);y.push(value);
      // The actual spatial sampler may reuse a near grid point or
      // piecewise-linearly interpolate. Neither is an original measured
      // field value at the exact requested coordinate.
      if(pairs.some(pair=>pair[0]===q.position))exactSpatialPoints++;
      else resampledSpatialPoints++
    }
    fwFieldTsReportProgress(slot,i+1,rows.length,seq,'profile');
    if(i%10===9)await new Promise(r=>setTimeout(r,0))
  }
  if(!x.length)throw new Error(fwUi(
    'The selected position is outside the available profile domain.',
    'La posición seleccionada está fuera del dominio disponible del perfil.'));
  // JSON preserves reserved characters in arbitrary region names and the
  // complete IEEE-754 coordinate; toPrecision(12) conflated distinct samples.
  const key=JSON.stringify(['profile-history',String(q.caseId),region,q.set,q.field,q.line,String(q.position)]);
  const base=first,unit=base.profileCoordUnit||'';
  const field={...base.field,
    canonical:'profile:'+JSON.stringify([String(base.field.canonical),region,q.line,String(q.position)]),
    display:localizedFieldName(base.field)+' · '+(base.profileLine||q.line)+
      ' @ '+fvFmt(q.position)+(unit?' '+unit:''),
    original:'Spatial profile sampled at fixed coordinate over physical time'};
  const existing=(series||[]).find(item=>item.fieldHistoryKey===key),
    caseObj=caseById(base.caseId),
    loc=(region?region+' · ':'')+(base.profileLine||q.line)+' @ '+
      fvFmt(q.position)+(unit?' '+unit:'');
  const group={name:base.field?.canonical||q.field},
    caseSource={id:base.caseId,name:caseObj?.name||base.caseName||''};
  const fieldHistoryEvidence=fwFieldTsHistoryEvidence(
    caseSource,region,group,'value','profile',
    rows.map(row=>fwPhysicalTime(row.profileTime)),x,
    String(base.field?.dimensions||'').trim().replace(/\s+/g,' '),null);
  fieldHistoryEvidence.originalProfileSources=[...new Set(rows.map(row=>
    String(row.sourcePath||row.fileName||'').trim()).filter(Boolean))];
  fieldHistoryEvidence.profileAxis=String(base.profileAxis||'');
  fieldHistoryEvidence.profileCoordinate=q.position;
  fieldHistoryEvidence.spatialSampling={
    method:'source-grid-or-tolerant-nearest-or-piecewise-linear',
    exactSourceCoordinateCount:exactSpatialPoints,
    nonExactSourceCoordinateCount:resampledSpatialPoints
  };
  const update={caseId:base.caseId,caseName:caseObj?.name||base.caseName||'',
    region,field,location:loc,t:x,y,visible:true,fieldHistoryEvidence};
  return existing?{...existing,...update}:
    {datasetType:'timeseries',fileName:'Profile time history',sourcePath:'derived:'+key,probe:null,
      color:null,width:2.2,dash:caseObj?.dash||base.dash||'solid',opacity:1,axis:'Auto',
      customLabel:'',derivedKind:'field_history_workspace',fieldHistoryKey:key,profileHistory:true,...update}
}
async function fwBuildOneFieldHistory(slot,seq){
  if(slot===2&&!document.getElementById('fwTsEnable2')?.checked)return null;
  const source=fwFieldTsSource(slot);if(source==='probe')return fwBuildProbeFieldHistory(slot,seq);if(source==='profile')return fwBuildProfileHistory(slot,seq);
  const c=fwFieldTsCase(slot),region=fwFieldTsRegion(slot),group=fwFieldTsGroup(slot),component=document.getElementById('fwTsComponent'+slot)?.value||'value',stat=document.getElementById('fwTsStat'+slot)?.value||'mean';
  if(!c||!group)return null;
  const times=fwPhysicalTimes(group.times),x=[],y=[];let parsed0=null,frameDimensions=null;
  if(!times.length)throw new Error(fwUi('No valid OpenFOAM physical times for the selected field.','No hay tiempos físicos OpenFOAM válidos para el campo seleccionado.'));
  for(let i=0;i<times.length;i++){
    if(seq!==fwState.fieldTsSeq)return null;
    const data=await fvLoadFrameData(c,group,region,times[i],component,{includeBoundary:false});if(seq!==fwState.fieldTsSeq)return null;
    frameDimensions=fwFieldTsRequireDimensions(frameDimensions,data.parsed);parsed0=parsed0||data.parsed;const value=fwFieldTsMetric(data.range,stat);if(Number.isFinite(value)){x.push(times[i]);y.push(value)}
    fwFieldTsReportProgress(slot,i+1,times.length,seq,'global');
    if(i%3===2)await new Promise(r=>setTimeout(r,0))
  }
  if(!x.length)throw new Error(fwUi('No finite 3D field-history values were produced.','No se produjeron valores finitos para la historia temporal 3D.'));
  const key=fwFieldTsSourceKey(c,region,group,component,stat),field=fwFieldTsField(group,component,stat,parsed0);
  const existing=(series||[]).find(s=>s.fieldHistoryKey===key);
  const fieldHistoryEvidence=fwFieldTsHistoryEvidence(c,region,group,component,'global',times,x,frameDimensions,stat);
  const update={caseId:c.id,caseName:c.name,region,field,t:x,y,visible:true,location:region||'',dash:c.dash||existing?.dash||'solid',fieldHistoryEvidence};
  return existing?{...existing,...update}:
    {datasetType:'timeseries',fileName:'3D field history',sourcePath:'derived:'+key,probe:null,
      color:null,width:2.2,opacity:1,axis:'Auto',customLabel:'',
      derivedKind:'field_history_workspace',fieldHistoryKey:key,...update}
}
// Prepare all derived series before changing the visible chart. A failing
// second Probe or cancelled case load must not erase earlier valid curves.
// GRANADA G55 — No unit/dimension comparison by name alone.
// Two independent cases may expose the same canonical field with incompatible
// physical metadata. Reject the ENTIRE generation before any chart mutation.
function fwFieldTsValidateComparableDrafts(drafts){
  const known=new Map(),dimensionless='[0 0 0 0 0 0 0]';
  for(const draft of drafts||[]){
    const f=draft?.field||{},canonical=String(f.canonical||'').trim();
    if(!canonical)throw new Error(fwUi(
      'The selected source has no verified field identity; no history was committed.',
      'La fuente seleccionada no tiene identidad de campo verificada; no se guardó la historia.'));
    const dimensions=String(f.dimensions||'').trim().replace(/\s+/g,' ');
    const unit=String(f.unit||'').trim();
    const quantity=String(f.quantity||'').trim();
    const current={dimensions,unit,quantity};
    const prior=known.get(canonical);
    if(!prior){known.set(canonical,current);continue}
    const unverifiable=x=>!x.dimensions||!x.unit||x.unit==='?'||
      (x.unit==='-'&&x.dimensions!==dimensionless);
    if(unverifiable(prior)||unverifiable(current)||
       prior.dimensions!==current.dimensions||
       prior.unit!==current.unit||prior.quantity!==current.quantity){
      throw new Error(fwUi(
        'Same-name Time Series fields have incompatible or unverified units, dimensions or quantities across selected sources. Both histories were rejected; no values were converted.',
        'Los campos con el mismo nombre tienen unidades, dimensiones o magnitudes incompatibles o sin verificar entre fuentes. Se rechazaron ambas historias sin convertir valores.'));
    }
  }
  return true
}
function fwCommitFieldHistoryDrafts(drafts){
  const unique=new Map();
  for(const draft of drafts||[])if(draft?.fieldHistoryKey)unique.set(draft.fieldHistoryKey,draft);
  if(!unique.size)return [];
  let assignedId=nextId;
  const ready=[];
  // Stage new colors and identifiers without mutating chart state.
  for(const [key,draft] of unique){
    const old=(series||[]).find(s=>s.fieldHistoryKey===key);
    const candidate={...draft,visible:true};
    if(old){candidate.id=old.id;candidate.color=old.color||candidate.color}
    else {candidate.id=assignedId++;candidate.color=candidate.color||automaticSeriesColor(candidate)}
    ready.push({key,old,candidate})
  }
  // This section contains no await and cannot leave half-loaded data visible.
  for(const item of series||[])if(item.derivedKind==='field_history_workspace')item.visible=false;
  for(const {key,old,candidate} of ready){
    if(old)Object.assign(old,candidate);
    else series.push(candidate);
    fwState.fieldTsKeys.add(key)
  }
  nextId=assignedId;
  const byKey=new Map(ready.map(({key,old,candidate})=>[key,old||candidate]));
  return drafts.map(draft=>byKey.get(draft.fieldHistoryKey)).filter(Boolean)
}
async function fwBuildFieldTimeSeries(){
  if(activeAppMode!=='data'||currentDataView!=='timeseries')return;
  // One source epoch owns each build. Repeated Build clicks must not parse twice.
  if(fwState.fieldTsActiveSeq===fwState.fieldTsSeq)return;
  const seq=++fwState.fieldTsSeq;fwState.fieldTsActiveSeq=seq;
  // Snapshot the number of requested sources at the start of the generation.
  // Selection changes advance fieldTsSeq and cancel this entire transaction.
  const twoSourcesRequested=!!document.getElementById('fwTsEnable2')?.checked;
  fwFieldTsSetStatus(fwUi('Building 3D field histories…','Construyendo historias temporales 3D…'));
  try{
  const drafts=[];
  for(const slot of [1,2]){
    const draft=await fwBuildOneFieldHistory(slot,seq);
    if(seq!==fwState.fieldTsSeq)return;
    // Never silently commit just one history when the user requested TWO.
    // This applies to field, pinned-Probe and profile-based histories alike.
    if(twoSourcesRequested&&!draft)throw new Error(fwUi(
      'Source '+slot+' did not produce a real time history. Both requested sources must succeed; the previous curves were kept.',
      'La fuente '+slot+' no produjo una historia temporal real. Ambas fuentes deben generarse; se conservaron las curvas anteriores.'));
    if(draft)drafts.push(draft)
  }
  if(seq!==fwState.fieldTsSeq)return;
  if(!drafts.length){fwFieldTsSetStatus(fwUi('Choose at least one 3D-ready field.','Elige al menos un campo 3D disponible.'),true);return}
  // The commit layer deduplicates by source key. If slots point at the
  // same case/region/field/probe/profile it would report two but plot one.
  if(drafts.some(d=>!d.fieldHistoryKey))throw new Error(fwUi(
    'A selected history has no original source identity; nothing was committed.',
    'Una historia seleccionada no tiene identidad de fuente original; no se guardó nada.'));
  if(twoSourcesRequested&&(drafts.length!==2||drafts[0].fieldHistoryKey===drafts[1].fieldHistoryKey))
    throw new Error(fwUi(
      'Both source slots resolve to the same history. Choose a different case, region, field, Probe or profile for Source 2; previous curves were kept.',
      'Ambas fuentes corresponden a la misma historia. Elige otro caso, región, campo, Probe o perfil para la Fuente 2; se conservaron las curvas anteriores.'));
  // Scientific integrity gate precedes original atomic chart commit.
  fwFieldTsValidateComparableDrafts(drafts);
  const built=fwCommitFieldHistoryDrafts(drafts);
  try{refreshDatasetControls()}catch{};try{refreshTimeSeriesControls()}catch{}
  const p=document.getElementById('timeSeriesVariable'),s2=document.getElementById('timeSeriesVariable2'),probe=document.getElementById('timeSeriesProbe'),family=document.getElementById('timeSeriesFamily');
  if(p){delete p.dataset.showAll;if([...p.options].some(o=>o.value===built[0].field.canonical))p.value=built[0].field.canonical}
  if(s2){const second=built[1]?.field?.canonical||'';if(second&&second!==built[0].field.canonical&&[...s2.options].some(o=>o.value===second)){s2.disabled=false;s2.value=second}else s2.value=''}
  // Two real histories may originate from different probes or viewports.
  // Keep both curves visible instead of reselecting the first probe.
  if(probe){probe.value='';probe.dataset.autoinit='1'}if(family)family.value='';
  try{refreshTimeSeriesControls()}catch{};try{renderList();updateMeta();draw()}catch(e){console.error(e)}
  // Show provenance for BOTH successful sources, not just an anonymous "1/2".
  // All timestamps and counts originate in the parsed physical source data.
  const coverage=built.map((item,i)=>{
    const ev=item.fieldHistoryEvidence;if(!ev)return'';
    const identity=[ev.caseName||ev.caseId,ev.region||fwUi('default region','región predeterminada'),
      ev.field+(ev.component&&ev.component!=='value'?'/'+ev.component:'')+
        (ev.storage?' ('+ev.storage+')':'')].filter(Boolean).join(' / ');
    const span=Number.isFinite(ev.sampleFirstTime)&&Number.isFinite(ev.sampleLastTime)?
      ' · t='+ev.sampleFirstTime+'–'+ev.sampleLastTime+' s':'';
    return(i+1)+': '+identity+' · '+ev.finiteSampleCount+'/'+ev.originalTimeCount+span
  }).filter(Boolean).join(' | ');
  fwFieldTsSetStatus(built.length+' '+fwUi(built.length===1?'3D field curve':'3D field curves',built.length===1?'curva de campo 3D':'curvas de campo 3D')+(coverage?' · '+fwUi('valid samples','muestras válidas')+' '+coverage:''));
  const empty=document.getElementById('fwPlotEmpty');empty?.classList.add('hidden')
  }catch(error){
    // A late IO failure from a cancelled build must never overwrite the newer
    // source's loading state or incorrectly appear as its failure.
    if(seq!==fwState.fieldTsSeq)return;
    throw error
  }finally{
    // A stale read must not release a later user's active generation.
    if(fwState.fieldTsActiveSeq===seq)fwState.fieldTsActiveSeq=null
  }
}


function fw3DProfileStatus(text,error=false){
  const e=document.getElementById('fw3DProfileStatus');if(!e)return;e.textContent=String(text||'');e.classList.toggle('error',!!error)
}
function fwEnsure3DProfileOverlay(){
  const viewport=document.getElementById('fvCanvas')?.closest('.fvViewport');if(!viewport)return null;let svg=document.getElementById('fw3DProfileOverlay');if(svg)return svg;
  svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.id='fw3DProfileOverlay';svg.classList.add('fwProfileOverlay');svg.setAttribute('aria-hidden','true');svg.innerHTML='<line id="fw3DProfileLine" x1="0" y1="0" x2="0" y2="0"></line><circle id="fw3DProfileA" r="6"></circle><circle id="fw3DProfileB" r="6"></circle><text id="fw3DProfileAText">A</text><text id="fw3DProfileBText">B</text>';viewport.appendChild(svg);return svg
}
function fwProject3DProfilePoint(point){
  const canvas=document.getElementById('fvCanvas'),core=window.FoamLensFieldProbe;if(!canvas||!core?.fpTransform4||!core?.fpPerspectiveDivide||!Array.isArray(point))return null;
  const clip=core.fpTransform4(fvMvp(canvas),[Number(point[0]),Number(point[1]),Number(point[2]),1]),ndc=core.fpPerspectiveDivide(clip);if(!ndc||!ndc.every(Number.isFinite)||ndc[2]<-1||ndc[2]>1)return null;
  const cr=canvas.getBoundingClientRect(),vr=canvas.closest('.fvViewport')?.getBoundingClientRect();if(!vr)return null;return{x:cr.left-vr.left+(ndc[0]+1)*.5*cr.width,y:cr.top-vr.top+(1-ndc[1])*.5*cr.height}
}
function fwUpdate3DProfileOverlay(){
  const svg=fwEnsure3DProfileOverlay();if(!svg)return;const a=fwLineProfileState.a?fwProject3DProfilePoint(fwLineProfileState.a):null,b=fwLineProfileState.b?fwProject3DProfilePoint(fwLineProfileState.b):null,line=document.getElementById('fw3DProfileLine'),ca=document.getElementById('fw3DProfileA'),cb=document.getElementById('fw3DProfileB'),ta=document.getElementById('fw3DProfileAText'),tb=document.getElementById('fw3DProfileBText');
  svg.style.display=a?'':'none';if(!a)return;for(const [el,p] of [[ca,a],[ta,a]]){el?.setAttribute('x',String(p.x));el?.setAttribute('cx',String(p.x));el?.setAttribute('y',String(p.y-10));el?.setAttribute('cy',String(p.y))}
  if(ta){ta.setAttribute('x',String(a.x+8));ta.setAttribute('y',String(a.y-8))}
  if(!b){line?.setAttribute('visibility','hidden');cb?.setAttribute('visibility','hidden');tb?.setAttribute('visibility','hidden');return}
  line?.setAttribute('visibility','visible');line?.setAttribute('x1',String(a.x));line?.setAttribute('y1',String(a.y));line?.setAttribute('x2',String(b.x));line?.setAttribute('y2',String(b.y));cb?.setAttribute('visibility','visible');cb?.setAttribute('cx',String(b.x));cb?.setAttribute('cy',String(b.y));tb?.setAttribute('visibility','visible');tb?.setAttribute('x',String(b.x+8));tb?.setAttribute('y',String(b.y-8))
}
function fwRefresh3DProfileSourceViews(){
  const select=document.getElementById('fw3DProfileView');if(!select)return;
  const old=select.value||'A',enabled=document.getElementById('fcEnabled')?.checked===true;
  const views=['A',...(enabled?['B',...(typeof fcExtraViews!=='undefined'?
    fcExtraViews.filter(v=>[3,4].includes(Number(v.id))).map(v=>String.fromCharCode(64+Number(v.id))):[])]:[])];
  const options=views.map(view=>'<option value="'+view+'">'+fwUi('View','Vista')+' '+view+'</option>').join('');
  if(select.innerHTML!==options)select.innerHTML=options;
  select.value=views.includes(old)?old:'A';
  // A removed/hidden 3D viewport cannot keep an apparently live curve in
  // a previously generated comparison. This does not delete saved series.
  if(typeof fwState!=='undefined'&&fwState.compareProfiles&&
    (views.length!==fwState.compareProfileViews?.length||
      views.some((view,i)=>view!==fwState.compareProfileViews[i])))
    fwLeave3DProfileCompare()
}
// 3D A→B line geometry is picked on viewport A in shared world XYZ; its
// actual sampled field may belong to any loaded independent A/B/C/D viewport.
// Do not infer frames, interpolate timestamps or mix values from another case.
function fwCurrent3DProfileField(view='A'){
  const letter=String(view||'A'),extraId=letter.length===1?letter.charCodeAt(0)-64:NaN;
  let state=null,c=null,region='',storage='',name='',component='value';
  if(letter==='A'){
    state=fvState;c=fvCase();region=String(fvState.region||document.getElementById('fvRegion')?.value||'');
    name=String(fvState.fieldName||'');component=String(fvState.component||'value');
    storage=String(fvState.fieldStorage||'');
  }else if(letter==='B'&&document.getElementById('fcEnabled')?.checked){
    state=fcState;c=fcCase();region=String(state.region||'');
    name=String(state.fieldName||'');component=String(state.component||'value');
    storage=String(state.fieldStorage||'');
  }else if([3,4].includes(extraId)&&document.getElementById('fcEnabled')?.checked){
    state=fcExtraViews.find(v=>v.id===extraId);
    if(state){c=fcExtraCase(state);region=String(state.region||'');
      name=String(state.fieldName||'');component=String(state.component||'value');
      storage=String(state.storage||'')}
  }
  // State fields are the LAST LOADED original frame, not optimistic selector
  // values. Require the true selected case/region/field to still match them.
  const ids=letter==='A'?['fvCase','fvRegion','fvField','fvComponent']:
    letter==='B'?['fcCase','fcRegion','fcField','fcComponent']:
    [`fcExtra${extraId}Case`,`fcExtra${extraId}Region`,
      `fcExtra${extraId}Field`,`fcExtra${extraId}Component`];
  if(!state||!c||!state.mesh||!state.fieldValues||!name||
    // A pending case reload must not make the PREVIOUS case's GPU field look
    // like a measurement of the newly selected OpenFOAM case.
    (state.caseId!=null&&String(state.caseId)!==String(c.id))||
    String(document.getElementById(ids[0])?.value||'')!==String(c.id)||
    String(document.getElementById(ids[1])?.value||'')!==region||
    String(document.getElementById(ids[2])?.value||'')!==name||
    String(document.getElementById(ids[3])?.value||'value')!==component)return null;
  const time=fwPhysicalTime(state.time);
  if(!Number.isFinite(time))return null;
  const parsed=letter==='A'?state.fieldParsed:state.fieldParsed,dimensions=parsed?.dimensions,
    unit=dimensions&&typeof pmUnitFromDimensions==='function'?pmUnitFromDimensions(dimensions):'-',
    field={canonical:'field3d:'+JSON.stringify([name,storage,component]),
      display:name+(component!=='value'?' · '+component:''),
      unit:unit||'-',dimensions:typeof dimensions==='string'?dimensions:'',
      quantity:'field3d_line_profile_'+storage,
      original:'OpenFOAM 3D field '+name+' · '+letter};
  return{view:letter,caseObj:c,region,storage,name,component,field,
    mesh:state.mesh,values:state.fieldValues,time}
}
function fwToggle3DProfilePick(){
  const enabling=!fwLineProfileState.enabled;
  if(enabling){
    // A different A→B line is a different physical comparison. Remove this
    // tool's previous line curves rather than mixing old/new geometries.
    fwClear3DProfile(true);
    fwLineProfileState.enabled=true;
    fw3DProfileStatus(fwUi('Click point A on the rendered 3D geometry.','Haz clic en el punto A sobre la geometría 3D.'))
  }else{
    fwLineProfileState.enabled=false;
    fw3DProfileStatus(fwLineProfileState.a&&fwLineProfileState.b?
      fwUi('3D profile line ready.','Línea de perfil 3D lista.'):
      fwUi('3D profile picking off.','Selección de perfil 3D desactivada.'))
  }
  fwUpdateNavText();fwUpdate3DProfileOverlay()
}
function fwClear3DProfile(removeSeries=false){
  fwLeave3DProfileCompare();
  fwLineProfileState.enabled=false;fwLineProfileState.a=null;fwLineProfileState.b=null;
  if(removeSeries){
    const ids=new Set([...(fwLineProfileState.seriesIds?.values()||[]),fwLineProfileState.seriesId]
      .filter(id=>id!=null));
    for(let i=(series||[]).length-1;i>=0;i--)if(ids.has(series[i]?.id))series.splice(i,1);
    fwLineProfileState.seriesId=null;fwLineProfileState.seriesIds?.clear();
    if(ids.size){try{refreshDatasetControls()}catch{};try{renderList();updateMeta();draw()}catch{}}
  }
  document.getElementById('fw3DProfileOverlay')?.remove();
  fw3DProfileStatus(fwUi('Pick two points on the 3D geometry.','Elige dos puntos sobre la geometría 3D.'));
  fwUpdateNavText()
}
// Granada Field G8 — plot the REAL independently loaded sources together.
// Never modify the canonical Data Profile filters or align disjoint physical
// timestamps. The native chart renders original derived series by ID.
function fwSync3DProfileCompareButton(){
  const btn=document.getElementById('fwCompare3DProfiles');if(!btn)return;
  const active=fwState.compareProfiles&&fwState.active&&fwState.layout==='split';
  btn.setAttribute('aria-pressed',active?'true':'false');
  btn.textContent=active?fwUi('Exit comparison','Salir de comparación'):
    fwUi('Compare A–D profiles','Comparar perfiles A–D');
  const exportBtn=document.getElementById('fwExport3DProfileCsv');
  if(exportBtn){
    exportBtn.disabled=!active;
    exportBtn.textContent=fwUi('Export A–D CSV','Exportar CSV A–D')
  }
}
function fwLeave3DProfileCompare({render=true}={}){
  if(typeof fwState==='undefined'||!fwState.compareProfiles)return false;
  fwState.compareProfiles=false;fwState.compareProfileViews=[];
  fwSync3DProfileCompareButton();
  if(render&&fwState.active&&fwState.layout==='split'){
    try{refreshProfileTimes(document.getElementById('profileTime')?.value||'')}catch{}
    try{renderList();updateMeta();draw()}catch(e){console.warn('Restore Data profile filters',e)}
  }
  return true
}
// Same association/units used by the original chart's two Y axes.
// Missing dimensions must NEVER be inferred equivalent between cases.
function fw3DProfileDimensionKey(info){
  const dims=String(info?.field?.dimensions||'').trim();
  const unit=String(info?.field?.unit||'-');
  return dims? 'measured:'+dims+'|'+unit:
    'unknown:'+String(info?.caseObj?.id)+'|'+info?.region+'|'+
    info?.name+'|'+info?.storage+'|'+info?.component
}
function fwCompareAll3DProfiles(){
  const a=fwLineProfileState.a,b=fwLineProfileState.b,
    source=document.getElementById('fw3DProfileView');
  if(!a||!b||!a.every(Number.isFinite)||!b.every(Number.isFinite)||
    !(Math.hypot(...b.map((v,i)=>v-a[i]))>0)){
    fw3DProfileStatus(fwUi('Draw a valid A→B XYZ line before comparing views.',
      'Dibuja una línea XYZ A→B válida antes de comparar vistas.'),true);return false
  }
  fwRefresh3DProfileSourceViews();
  const views=[...(source?.options||[])].map(option=>String(option.value));
  if(views.length<2){
    fw3DProfileStatus(fwUi('Add at least two 3D views before comparing their profiles.',
      'Añade al menos dos vistas 3D antes de comparar sus perfiles.'),true);return false
  }
  const count=Math.max(20,Math.min(500,Math.round(Number(document.getElementById('fw3DProfileSamples')?.value)||160))),
    dims=new Set(),infoByView=new Map();
  // PREPARE EVERY source without changing or replacing any curve. An unloaded
  // frame, a missing mesh overlap, or a third unit cannot partially commit.
  for(const view of views){
    const info=fwCurrent3DProfileField(view);
    if(!info){
      fw3DProfileStatus(fwUi('Load the real case/field/physical time in view ',
        'Carga caso, campo y tiempo físico reales en la vista ')+view+'.',true);return false
    }
    const key=fw3DProfileDimensionKey(info);
    dims.add(key);
    if(dims.size>2){
      fw3DProfileStatus(fwUi('Comparison supports at most two verified dimensions (left/right Y). Select compatible sources.',
        'La comparación admite máximo dos dimensiones verificadas (Y izquierda/derecha). Elige fuentes compatibles.'),true);
      return false
    }
    const data={mesh:info.mesh,fieldValues:info.values,storage:info.storage};
    let usable=0;
    for(let i=0;i<count;i++){
      const fraction=i/(count-1),point=a.map((v,k)=>v+(b[k]-v)*fraction);
      if(Number.isFinite(fwSampleFieldAtPoint(data,point).value))usable++;
    }
    if(usable<2){
      fw3DProfileStatus(fwUi('The shared XYZ line has insufficient original field samples in view ',
        'La línea XYZ no tiene suficientes muestras originales en la vista ')+view+'.',true);
      return false
    }
    infoByView.set(view,info)
  }
  // Keep the Field and Data graph owners: the original chart is moved into
  // 3D + Profile; the Data workspace never inherits a permanent filter.
  if(!fwState.active||!fwToggleProfileCompanion(true))return false;
  for(const view of views){
    const curve=fwBuild3DLineProfile({select:false,viewOverride:view});
    if(!curve){fw3DProfileStatus(fwUi('A source changed during comparison. Retry with loaded frames.',
      'Una fuente cambió durante la comparación. Reintenta con frames cargados.'),true);return false}
  }
  fwState.compareProfileViews=views.slice();fwState.compareProfiles=true;fwSync3DProfileCompareButton();
  const stamp=views.map(view=>view+' t='+fvFmt(infoByView.get(view).time)+' s').join(' · ');
  fw3DProfileStatus(fwUi('Comparing original XYZ profiles: ','Comparando perfiles XYZ originales: ')+stamp+
    ' · '+fwUi('Each source keeps its own time.','Cada fuente conserva su tiempo.'));
  try{renderList();updateMeta();draw()}catch(e){console.warn('Field compare chart redraw:',e)}
  return true
}
// Granada Field G9 — direct export of ACTUAL spatial samples in a tidy CSV.
// Export the saved original source snapshots without re-running a solver,
// interpolating frames or silently converting temperature/velocity units.
function fw3DProfileCsvCell(value){
  if(typeof value==='number'){
    if(!Number.isFinite(value))throw Error('CSV contains a nonfinite numeric sample');
    return String(value)
  }
  const raw=String(value??'');
  // A case/region/field name originates in imported OpenFOAM data. Protect
  // spreadsheet users against formula injection without losing its text.
  const safe=/^\s*[=+\-@]/u.test(raw)?"'"+raw:raw;
  return '"'+safe.replaceAll('"','""')+'"'
}
function fw3DProfileCsvBuild(){
  if(!fwState.active||fwState.layout!=='split'||!fwState.compareProfiles)
    throw Error(fwUi('Run Compare A–D profiles first.',
      'Primero ejecuta Comparar perfiles A–D.'));
  const views=fwState.compareProfileViews;
  if(!Array.isArray(views)||views.length<2||views.length>4||
    views.some((v,i)=>!['A','B','C','D'].includes(v)||views.indexOf(v)!==i))
    throw Error('Invalid original A–D view inventory for CSV export');
  const available=[...(document.getElementById('fw3DProfileView')?.options||[])]
    .map(o=>String(o.value));
  if(views.length!==available.length||views.some((v,i)=>v!==available[i]))
    throw Error('3D view inventory changed since comparison. Rebuild the comparison.');
  const a=fwLineProfileState.a,b=fwLineProfileState.b;
  if(!Array.isArray(a)||!Array.isArray(b)||a.length!==3||b.length!==3||
    !a.every(v=>typeof v==='number'&&Number.isFinite(v))||
    !b.every(v=>typeof v==='number'&&Number.isFinite(v)))
    throw Error('A valid original 3D A–B line is required');
  const length=Math.hypot(...a.map((v,i)=>b[i]-v));
  if(!(length>0))throw Error('Original 3D A–B line length is zero');
  const header=['source_view','case_id','case_name','region','field','component',
    'field_storage','openfoam_dimensions','value_unit','physical_time_s',
    'sample_index','distance_along_line_m','query_x_m','query_y_m','query_z_m',
    'raw_field_value','line_a_x_m','line_a_y_m','line_a_z_m',
    'line_b_x_m','line_b_y_m','line_b_z_m','requested_line_samples',
    'valid_line_samples'];
  const rows=[header];
  let total=0;
  // Validate every curve and loaded provenance BEFORE emitting any download.
  // A stale or corrupted third view cannot create a partial CSV.
  for(const view of views){
    const id=fwLineProfileState.seriesIds?.get(view),
      curve=(series||[]).find(s=>s.id===id&&s.derivedKind==='field3d_line_profile'&&
        s.profileSourceView===view),
      info=fwCurrent3DProfileField(view);
    if(!curve||!info)throw Error('Missing or stale original Field source in view '+view);
    const samePoints=points=>Array.isArray(points)&&points.length===3;
    if(String(curve.caseId)!==String(info.caseObj.id)||
      String(curve.caseName)!==String(info.caseObj.name)||
      curve.region!==info.region||curve.profileOriginalField!==info.name||
      curve.profileOriginalComponent!==info.component||
      curve.profileOriginalStorage!==info.storage||
      curve.field?.canonical!==info.field.canonical||
      String(curve.field?.dimensions||'')!==String(info.field.dimensions||'')||
      String(curve.field?.unit||'-')!==String(info.field.unit||'-')||
      curve.profileCoordUnit!=='m'||curve.profileAxis!=='s'||
      !samePoints(curve.profilePointA)||!samePoints(curve.profilePointB)||
      curve.profilePointA.some((v,i)=>v!==a[i])||
      curve.profilePointB.some((v,i)=>v!==b[i])||
      fwPhysicalTime(curve.profileTime)!==fwPhysicalTime(info.time))
      throw Error('Original field/time/line changed in view '+view+'; compare again before export');
    const xs=curve.t,ys=curve.y,requested=curve.profileSampleCount;
    if(!Array.isArray(xs)||!Array.isArray(ys)||xs.length!==ys.length||
      xs.length<2||!Number.isInteger(requested)||requested<20||requested>500||
      xs.length>requested)
      throw Error('Invalid native spatial profile samples in view '+view);
    let previous=-Infinity;
    const pairs=[];
    for(let i=0;i<xs.length;i++){
      const dist=xs[i],value=ys[i],epsilon=1e-10*Math.max(1,length);
      if(typeof dist!=='number'||!Number.isFinite(dist)||
        typeof value!=='number'||!Number.isFinite(value)||
        dist<=previous||dist<0||dist>length+epsilon)
        throw Error('Invalid original spatial coordinates or values in view '+view);
      previous=dist;
      const fraction=Math.max(0,Math.min(1,dist/length)),
        xyz=a.map((v,k)=>v+(b[k]-v)*fraction);
      if(!xyz.every(Number.isFinite))throw Error('Invalid sampled XYZ query coordinates');
      pairs.push([view,String(curve.caseId),curve.caseName,curve.region,
        info.name,info.component,info.storage,
        info.field.dimensions||'',info.field.unit||'-',
        fwPhysicalTime(info.time),i,dist,...xyz,value,
        ...a,...b,requested,xs.length])
    }
    rows.push(...pairs);total+=pairs.length
  }
  const csv='\uFEFF'+rows.map(row=>row.map(fw3DProfileCsvCell).join(',')).join('\r\n')+'\r\n';
  return{csv,rows:total,views:views.length,
    name:'FoamLens_Field_original_profiles_'+views.join('-')+'.csv'}
}
function fwExport3DProfileCsv(){
  try{
    const result=fw3DProfileCsvBuild();
    if(typeof downloadText!=='function')throw Error('Native CSV download is unavailable');
    downloadText(result.name,result.csv,'text/csv;charset=utf-8');
    fw3DProfileStatus(fwUi('Exported original A–D profiles: ',
      'Perfiles originales A–D exportados: ')+result.rows+
      fwUi(' samples from ',' muestras de ')+result.views+
      fwUi(' views, independent physical times.',' vistas, tiempos físicos independientes.'));
    return result
  }catch(error){
    fw3DProfileStatus(fwUi('CSV export blocked: ','Exportación CSV bloqueada: ')+
      String(error?.message||error),true);
    return null
  }
}
function fwBuild3DLineProfile({select=true,viewOverride=null}={}){
  const a=fwLineProfileState.a,b=fwLineProfileState.b;
  if(!a||!b)return null;
  const view=viewOverride||document.getElementById('fw3DProfileView')?.value||'A',
    info=fwCurrent3DProfileField(view);
  if(!info){
    fw3DProfileStatus(fwUi('Load a real 3D frame in the selected view before sampling its profile.',
      'Carga un frame 3D real en la vista seleccionada antes de muestrear su perfil.'),true);
    return null
  }
  const time=fwPhysicalTime(info.time);
  if(!Number.isFinite(time)){
    fw3DProfileStatus(fwUi('A valid original OpenFOAM physical timestamp is required.',
      'Se requiere un tiempo físico OpenFOAM original válido.'),true);
    return null
  }
  const mesh=info.mesh,values=info.values,
    count=Math.max(20,Math.min(500,Math.round(Number(document.getElementById('fw3DProfileSamples')?.value)||160))),
    length=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
  if(!(length>0)){
    fw3DProfileStatus(fwUi('A and B must be different points.','A y B deben ser puntos diferentes.'),true);
    return null
  }
  const x=[],y=[],data={mesh,fieldValues:values,storage:info.storage};let maxNearest=0;
  for(let i=0;i<count;i++){
    const f=i/(count-1),p=[a[0]+(b[0]-a[0])*f,
      a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f],
      sample=fwSampleFieldAtPoint(data,p);
    if(Number.isFinite(sample.value)){
      x.push(length*f);y.push(Number(sample.value));
      maxNearest=Math.max(maxNearest,Number(sample.distance)||0)
    }
  }
  if(x.length<2){
    fw3DProfileStatus(fwUi('The shared A→B XYZ line does not intersect usable data in the selected view.',
      'La línea XYZ A→B no intersecta datos utilizables de la vista elegida.'),true);
    return null
  }
  const outputPath='Field Workspace / 3D line',lineKey='field-workspace-3d-line',
    caseObj=info.caseObj,source='derived:field-workspace-3d-line:'+caseObj.id+':'+info.region+':'+view,
    existingId=fwLineProfileState.seriesIds?.get(view)??(view==='A'?fwLineProfileState.seriesId:null),
    existing=(series||[]).find(q=>q.id===existingId)||null;
  const payload={datasetType:'profile',caseId:caseObj.id,caseName:caseObj.name,
    region:info.region,fileName:'3D A→B field profile',sourcePath:source,field:info.field,
    probe:null,location:'View '+view+' · 3D A→B',profileAxis:'s',
    profileOrientation:'spatial',profileLine:'3D A→B',
    profileLineKey:lineKey,profileLineSort:0,profileTime:time,
    profileTimeLabel:String(time),profileCoordUnit:'m',
    profileOutputPath:outputPath,t:x,y,visible:true,width:2.2,
    dash:caseObj.dash||'solid',opacity:1,axis:'Auto',customLabel:'',
    derivedKind:'field3d_line_profile',profileSourceView:view,
    profileOriginalField:info.name,profileOriginalComponent:info.component,
    profileOriginalStorage:info.storage,
    profilePointA:[...a],profilePointB:[...b],
    profileSampleCount:count,profileNearestDistance:maxNearest};
  let item=existing;
  if(item)Object.assign(item,payload);
  else{item={id:nextId++,...payload,color:null};item.color=automaticSeriesColor(item);series.push(item)}
  if(!fwLineProfileState.seriesIds)fwLineProfileState.seriesIds=new Map();
  fwLineProfileState.seriesIds.set(view,item.id);
  if(view==='A')fwLineProfileState.seriesId=item.id;
  fw3DProfileStatus(fwUi('3D profile from view','Perfil 3D desde vista')+' '+view+
    ': '+x.length+'/'+count+' '+fwUi('samples','muestras')+
    ' · '+caseObj.name+' / '+(info.region||'—')+
    ' · L='+fvFmt(length)+' m · '+info.name+
    (info.component!=='value'?' · '+info.component:'')+' · t='+fvFmt(time)+' s');
  try{
    refreshDatasetControls();
    if(select){
      fwSetCompanion('profile');const set=document.getElementById('profileSet'),
        variable=document.getElementById('profileVariable'),line=document.getElementById('profileLine');
      if(set){set.value=outputPath;refreshDatasetControls()}
      if(variable){variable.value=info.field.canonical;refreshProfileSelectorsFromVariable()}
      if(line)line.value=lineKey;
      refreshProfileTimes(info.time);renderList();updateMeta();draw()
    }
  }catch(e){console.warn('3D line profile UI refresh:',e)}
  return item
}
function fwSet3DProfileLine(a,b,{select=true}={}){
  const clean=p=>Array.isArray(p)&&p.length===3?p.map(Number):null,aa=clean(a),bb=clean(b);
  if(!aa||!bb||!aa.every(Number.isFinite)||!bb.every(Number.isFinite))
    throw new Error(fwUi('A and B must be finite XYZ points.','A y B deben ser puntos XYZ finitos.'));
  // Replacing world-XYZ endpoints invalidates all previously derived lines.
  // They must not remain plotted alongside the new geometry as comparables.
  const changed=!fwLineProfileState.a||!fwLineProfileState.b||
    aa.some((v,i)=>v!==fwLineProfileState.a[i])||
    bb.some((v,i)=>v!==fwLineProfileState.b[i]);
  if(changed)fwClear3DProfile(true);
  fwLineProfileState.enabled=false;fwLineProfileState.a=aa;fwLineProfileState.b=bb;
  fwUpdateNavText();fwUpdate3DProfileOverlay();
  return fwBuild3DLineProfile({select})
}
function fwHandle3DProfileClick(event){
  if(!fwLineProfileState.enabled)return;event.preventDefault();event.stopImmediatePropagation();const pick=window.FoamLensFieldProbe?.fpPickAtEvent?.(event);if(!pick?.point){fw3DProfileStatus(fwUi('Click visible rendered geometry for point ','Haz clic en geometría renderizada visible para el punto ')+(fwLineProfileState.a?'B.':'A.'),true);return}
  if(!fwLineProfileState.a){fwLineProfileState.a=pick.point.map(Number);fwLineProfileState.b=null;fw3DProfileStatus(fwUi('Point A selected. Click point B.','Punto A seleccionado. Haz clic en el punto B.'));fwUpdate3DProfileOverlay();return}
  fwLineProfileState.b=pick.point.map(Number);fwLineProfileState.enabled=false;fwUpdateNavText();fwUpdate3DProfileOverlay();fwBuild3DLineProfile({select:true})
}
function fwInstall3DProfilePicker(){
  const canvas=document.getElementById('fvCanvas');if(!canvas||canvas.dataset.fwProfilePicker)return;canvas.dataset.fwProfilePicker='1';canvas.addEventListener('click',fwHandle3DProfileClick,true)
}

// The existing 2D control DOM has one canonical Data owner; Field borrows it
// only while active and restores exact original parents/order when leaving.
const fwDataControlIds=['playbackGlobal','timeSeriesControls','profileControls','logControls'];
const fwDataControlOrigins=new Map();
function fwOwnCompanionControls(){
  for(const id of fwDataControlIds){
    const node=document.getElementById(id);
    if(node&&!fwDataControlOrigins.has(id)){
      fwDataControlOrigins.set(id,{parent:node.parentNode,next:node.nextSibling})
    }
    fwAdoptFieldNode(id,'fw2DControlsHost')
  }
}
function fwReturnCompanionControlsToData(){
  // Reverse ensures each stored next sibling is already back in its owner.
  for(const id of [...fwDataControlIds].reverse()){
    const node=document.getElementById(id),origin=fwDataControlOrigins.get(id);
    if(!node||!origin?.parent?.isConnected)continue;
    const before=origin.next?.parentNode===origin.parent?origin.next:null;
    origin.parent.insertBefore(node,before);
    node.dataset.fwOwner='data'
  }
}
function fwEnsureCompanionSurface(){
  const host=document.getElementById('fw2DHost');if(!host)return null;
  return window.FoamLensPlotSurfaces?.ensure?.('field',host)||null
}
function fwActivateCompanionSurface(){
  const host=document.getElementById('fw2DHost');if(!host)return false;
  fwEnsureCompanionSurface();
  return window.FoamLensPlotSurfaces?.activate?.('field',host,{restore:false})!==false
}
function fwCompanionTitle(mode){
  return mode==='profile'?fwUi('Spatial Profile','Perfil espacial'):mode==='timeseries'?fwUi('Time Series','Series temporales'):mode==='log'?fwUi('Solver Logs','Logs del solver'):fwUi('No companion plot','Sin gráfica complementaria')
}
function fwSetCompanion(mode){
  mode=['profile','timeseries','log','none'].includes(mode)?mode:'profile';fwState.companion=mode;
  const select=document.getElementById('fwCompanion');if(select&&select.value!==mode)select.value=mode;
  if(fwState.active&&fwState.view!=='3d')fwOwnCompanionControls();
  // Field 3D must not activate a Data plot as a navigation side effect.
  const card=document.getElementById('fwPlotCard'),group=document.getElementById('fw2DControlGroup'),empty=document.getElementById('fwPlotEmpty'),title=document.getElementById('fwPlotTitle'),controlTitle=document.getElementById('fw2DControlTitle');
  card?.classList.toggle('companion-none',mode==='none');if(group)group.style.display=mode==='none'?'none':'';
  if(title)title.textContent=fwCompanionTitle(mode);if(controlTitle)controlTitle.textContent=fwCompanionTitle(mode)+' '+fwUi('controls','controles');
  if(mode==='none'){if(empty){empty.classList.remove('hidden');empty.textContent=fwUi('3D-only workspace. Choose a companion plot at any time.','Workspace solo 3D. Elige una gráfica complementaria cuando quieras.')}return}
  const coreMode=mode==='profile'?'profile':mode==='log'?'log':'timeseries';
  // A 3D-only Field session cannot change the current Data plot or its saved
  // catalog/profile choice. This path was silently mutating Data to 'profile'
  // during Field workspace settings/session restore, corrupting round-trips.
  if(fwState.active&&fwState.view!=='3d'){
    try{fwPrevSetDataView(coreMode)}catch(e){console.error(e)}
  }
  const chart=window.FoamLensPlotSurfaces?.surface?.('field');if(chart&&fwState.view!=='3d')chart.classList.remove('hidden','flPlotSurfaceInactive');
  if(fwState.view!=='3d')fwRefreshFieldTsControls();
  const fieldHistoryAvailable=mode==='timeseries'&&fwFieldTsReadyCases().some(c=>fvReadyRegions(c).some(r=>fvFieldGroups(c,r,null,'any').some(g=>['scalar','vector'].includes(g.kind)&&(g.times||[]).length)));
  if(empty){const has=mode==='profile'?profileOptionsBase().length:mode==='timeseries'?(timeSeriesOptionsBase().length||fieldHistoryAvailable):logContextOptionsBase().length;empty.classList.toggle('hidden',!!has);empty.textContent=has?'':fwUi('No compatible data are loaded for this companion view.','No hay datos compatibles cargados para esta vista complementaria.')}
  // Expensive 3D field histories are explicitly generated under Data
  // Time Series only; no automatic parse from a hidden Field companion.
  fwScheduleRender({threeD:fwState.layout!=='plot',twoD:fwState.view!=='3d'});setTimeout(fwUpdateTimeBadge,0)
}
function fwUpdateTimeBadge(){
  const e=document.getElementById('fwPlotTime');if(!e)return;
  if(fwState.companion==='profile'){
    const input=document.getElementById('profileTimeInput')?.value;
    const selected=document.getElementById('profileTime')?.value;
    const t=fwPhysicalTime(typeof input==='string'&&input.trim()!==''?input:selected);
    e.textContent=Number.isFinite(t)?'t = '+fvFmt(t)+' s':'—'
  }else if(fwState.companion==='log'){
    const t=fwPhysicalTime(document.getElementById('logCurrentTime')?.value);
    e.textContent=Number.isFinite(t)?'t = '+fvFmt(t)+' s':'—'
  }else e.textContent=fwState.companion==='timeseries'?fwUi('time history','historia temporal'):'—'
}
function fwSyncCompanionTime(time){
  const requested=fwPhysicalTime(time);
  // Never mutate Data's saved profile clock while the Field plot is hidden.
  if(!fwState.active||fwState.layout!=='split'||!fwState.syncTime||!Number.isFinite(requested))return;
  try{
    if(fwState.companion==='profile'&&profileOptionsBase().length)
      applyProfileTimeValue(requested,{renderListToo:false});
    else if(fwState.companion==='log'&&logContextOptionsBase().length){
      const times=fwPhysicalTimes(logAvailableTimes()),t=times.length?nearestValue(times,requested):null;
      if(t!=null)syncLogTimeNavigator(t)
    }
  }catch(e){console.warn('Field Workspace time sync:',e)}
  fwUpdateTimeBadge()
}
// Follow one explicitly selected, committed 3D source. The companion
// retains its independent field/case selections; only the clock is shared.
function fwProfileClockView(){return document.getElementById('fwProfileClockView')?.value||'A'}
function fwRefreshProfileClockViews(){
  const select=document.getElementById('fwProfileClockView');if(!select)return;
  const old=select.value||'A',enabled=document.getElementById('fcEnabled')?.checked===true;
  const views=['A',...(enabled?['B',...fcExtraViews.filter(v=>[3,4].includes(Number(v.id))).map(v=>String.fromCharCode(64+Number(v.id)))]:[])];
  const options=views.map(v=>'<option value="'+v+'">'+fwUi('View','Vista')+' '+v+'</option>').join('');
  if(select.innerHTML!==options)select.innerHTML=options;
  select.value=views.includes(old)?old:'A';
  if(select.value!==old)fwFollowProfileClock()
}
function fwFollowProfileClock(completedView=null){
  if(!fwState.active||fwState.layout!=='split')return;
  const view=fwProfileClockView();if(completedView&&view!==completedView)return;
  const status=document.getElementById('fwProfileClockStatus'),picker=document.getElementById('fwProfileClockView');
  if(picker)picker.disabled=!fwState.syncTime;
  if(!fwState.syncTime){if(status)status.textContent=fwUi('Independent profile time','Tiempo de perfil independiente');return}
  const frame=fwCurrent3DProfileField(view);
  if(!frame){if(status)status.textContent=fwUi('Waiting for a valid loaded frame in view ','Esperando un frame válido cargado en vista ')+view;return}
  fwSyncCompanionTime(frame.time);
  if(status)status.textContent=fwUi('Requested from view ','Solicitado desde vista ')+view+' · '+String(frame.time)+' s'
}
function fwUpdateViewCount(){
  fwRefresh3DProfileSourceViews();
  if(typeof fwRefreshProfileClockViews==='function')fwRefreshProfileClockViews();
  if(typeof fwSplitSchedule==='function')fwSplitSchedule();
  const e=document.getElementById('fw3DCount');if(!e)return;let n=1;
  try{if(document.getElementById('fcEnabled')?.checked)n=2+fcExtraViews.length}catch{}e.textContent=n+' '+(n===1?fwUi('view','vista'):fwUi('views','vistas'));
  const add=document.getElementById('fwAdd3DViewVisible');if(add){add.disabled=n>=4;add.title=n>=4?fwUi('Maximum of four views','Máximo de cuatro vistas'):fwUi('Add a view: same case or another loaded case, with its own property','Añadir vista del mismo caso u otro, con variable independiente')}
}
function fwAdd3DView(){
  const panel=document.getElementById('fcPanel');if(panel){panel.open=true;panel.classList.add('fwCompareConfig')}
  try{
    const enabled=document.getElementById('fcEnabled');
    if(enabled&&!enabled.checked){
      // A single imported case starts in A only. When B is explicitly
      // requested, initialize B from A, including the selected REGION,
      // rather than silently using the first listed region (often metal).
      const ready=(cases||[]).filter(c=>fvCaseViewAvailable(c));
      if(ready.length===1){
        const primaryCase=document.getElementById('fvCase'),compareCase=document.getElementById('fcCase');
        if(primaryCase&&compareCase)compareCase.value=primaryCase.value;
        if(typeof fcRefreshSelectors==='function')fcRefreshSelectors(false);
        const primaryRegion=document.getElementById('fvRegion'),compareRegion=document.getElementById('fcRegion');
        if(primaryRegion&&compareRegion&&[...compareRegion.options].some(option=>option.value===primaryRegion.value)){
          compareRegion.value=primaryRegion.value;
          if(typeof fcRefreshSelectors==='function')fcRefreshSelectors(true)
        }
      }
      fwComparisonExplicitlyRequested();
      enabled.checked=true;enabled.dispatchEvent(new Event('change',{bubbles:true}));
      fwUpdateViewCount();setTimeout(()=>(document.querySelector('#fcViewport [data-fc-bind="Case"]')||document.getElementById('fcCase'))?.focus(),0);return
    }
    if(typeof fcExtraAdd==='function'&&2+fcExtraViews.length<FC_MAX_TOTAL_VIEWS){
      const added=fcExtraAdd();if(added)fwComparisonExplicitlyRequested();fwUpdateViewCount();
      if(!added){
        fvSetStatus(fwUi('3D view controls are not ready yet. Open Field and try again.',
          'Los controles 3D aún no están listos. Abre Field e inténtalo de nuevo.'),true);
        return
      }
      const id=fcExtraViews.at(-1)?.id;if(id)setTimeout(()=>(document.querySelector('#fcExtra'+id+'Viewport [data-fc-bind="Case"]')||document.getElementById('fcExtra'+id+'Case'))?.focus(),0);
      return
    }
    fvSetStatus(fwUi('Maximum of four synchronized 3D views reached.','Se alcanzó el máximo de cuatro vistas 3D sincronizadas.'),false)
  }catch(e){console.error(e)}
}
// Adopt the real selectors (and their original change handlers) rather than
// cloning them. Each view gets Case/Region and Field/Component next to each
// other, including views C/D created after Field was opened.
function fwPromoteViewControlRow(host,selectorId,letter,kind,extraId=null){
  // Move the original paired controls, not cloned selects: their Region and
  // Component peers, scientific values and existing change handlers survive.
  const row=document.getElementById(selectorId)?.closest('.row2');if(!row)return null;
  const en='View '+letter+' · '+(kind==='case'?'Case':'Field');
  const es='Vista '+letter+' · '+(kind==='case'?'Caso':'Variable');
  const label=row.querySelector('label');
  if(label){label.dataset.flEn=en;label.dataset.flEs=es;label.textContent=fwUi(en,es)}
  row.dataset.fwControlView=letter;row.dataset.fwControlKind=kind;
  if(extraId!=null){row.classList.add('fwViewExtraControlRow');row.dataset.viewId=String(extraId)}
  if(row.parentElement!==host)host.appendChild(row);
  return row
}
function fwEnsureViewCard(host,letter,extraId=null){
  const cardId='fwViewCard'+letter;
  let card=document.getElementById(cardId);
  if(!card){
    card=document.createElement('details');card.id=cardId;card.className='fwViewCard';card.open=true;card.dataset.fwCard=letter;
    const head=document.createElement('summary');head.className='fwViewCardHead';
    const symbol=document.createElement('span');symbol.className='fwViewCardLetter';symbol.textContent=letter;
    const description=document.createElement('span');description.className='fwViewCardDescription';
    const title=document.createElement('strong');title.id=cardId+'Title';
    const status=document.createElement('span');status.className='fwViewCardSummary';status.id=cardId+'Summary';
    description.appendChild(title);description.appendChild(status);head.appendChild(symbol);head.appendChild(description);
    const controls=document.createElement('div');controls.className='fwViewCardControls';
    card.appendChild(head);card.appendChild(controls);host.appendChild(card)
  }
  if(extraId!=null){card.dataset.fwExtra=String(extraId);card.classList.add('fwViewExtraCard')}
  return card
}
function fwViewCardControlIds(letter){
  const prefix=letter==='A'?'fv':letter==='B'?'fc':'fcExtra'+(letter.charCodeAt(0)-64);
  return[prefix+'Case',prefix+'Region',prefix+'Field',prefix+'Component']
}
function fwRefreshViewCardSummaries(){
  for(const letter of ['A','B','C','D']){
    const card=document.getElementById('fwViewCard'+letter);if(!card)continue;
    const title=document.getElementById(card.id+'Title');
    if(title)title.textContent=fwUi('View','Vista')+' '+letter+' · '+(letter==='A'?fwUi('Primary','Principal'):fwUi('Compare','Comparación'));
    const selection=fwViewCardControlIds(letter).map(id=>document.getElementById(id));
    const optionText=(select,fallback)=>{
      if(!select)return fallback;
      const current=select.selectedOptions?.[0];
      return String(current?.textContent||current?.text||select.value||fallback).trim()
    };
    const [caseName,region,field,component]=[
      optionText(selection[0],fwUi('No case','Sin caso')),
      optionText(selection[1],fwUi('No region','Sin región')),
      optionText(selection[2],fwUi('No field','Sin variable')),
      optionText(selection[3],fwUi('No component','Sin componente'))
    ];
    const summary=document.getElementById(card.id+'Summary');
    if(summary){summary.textContent=caseName+' · '+region+' | '+field+' · '+component;summary.title=summary.textContent}
  }
}
function fwPromoteViewCaseSelectors(){
  const host=document.getElementById('fw3DViewCases');if(!host)return false;
  const enabled=!!document.getElementById('fcEnabled')?.checked;
  const views=[{letter:'A',id:null},{letter:'B',id:null}];
  if(typeof fcExtraViews!=='undefined')for(const state of fcExtraViews){
    const id=Number(state?.id);if(Number.isInteger(id)&&id>=3&&id<=4)
      views.push({letter:String.fromCharCode(64+id),id})
  }
  const present=new Set();
  let primaryReady=false;
  for(const {letter,id} of views){
    const card=fwEnsureViewCard(host,letter,id),controls=card.querySelector('.fwViewCardControls');
    const ids=fwViewCardControlIds(letter);
    const caseRow=fwPromoteViewControlRow(controls,ids[0],letter,'case',id);
    const fieldRow=fwPromoteViewControlRow(controls,ids[2],letter,'field',id);
    if(!caseRow||!fieldRow){if(letter!=='A')card.remove();continue}
    present.add(letter);
    if(letter==='A')primaryReady=true;
    card.classList.toggle('hidden',letter!=='A'&&!enabled);
    // Keep the rows themselves scoped as hidden too. WebView2 native smoke
    // and accessibility tooling inspect the computed style of the original
    // selector's closest .row2; a hidden ancestor alone does not make that
    // row's own computed display equal 'none'.
    caseRow.classList.toggle('hidden',letter!=='A'&&!enabled);
    fieldRow.classList.toggle('hidden',letter!=='A'&&!enabled);
    caseRow.classList.toggle('fwViewACaseRow',letter==='A');
    fieldRow.classList.toggle('fwViewAFieldRow',letter==='A');
    caseRow.classList.toggle('fwViewBCaseRow',letter==='B');
    fieldRow.classList.toggle('fwViewBFieldRow',letter==='B');
  }
  // C/D source controls were adopted from their viewport cards. Remove the
  // *whole* borrowed inspector card when a 3D viewport is truly deleted,
  // but retain them hidden if comparison is merely switched off.
  for(const letter of ['C','D']){
    const card=document.getElementById('fwViewCard'+letter);
    if(card&&!present.has(letter))card.remove()
  }
  host.dataset.viewCount=enabled?String(present.size):'1';
  fwRefreshViewCardSummaries();
  return primaryReady
}

// The Data context may currently point at a case with an incomplete polyMesh
// or field inventory. On FIRST mount of an empty 3D canvas choose a genuinely
// ready imported case, not an empty placeholder that blocks linked B/C/D time.
// Explicit later case changes remain the original user's selection.
function fwRecoverInitialRenderableCase(){
  const select=document.getElementById('fvCase');
  if(!select||typeof fvCaseViewAvailable!=='function'||typeof fvRefreshSelectors!=='function')return false;
  if(fvState?.mesh||Number.isFinite(fvState?.time))return false;
  const loaded=Array.isArray(cases)?cases:[],
    selected=loaded.find(c=>String(c?.id)===String(select.value)),
    firstReady=loaded.find(c=>fvCaseViewAvailable(c));
  if(!firstReady||fvCaseViewAvailable(selected))return false;
  select.value=String(firstReady.id);
  fvRefreshSelectors(true);
  return true
}
function fwMount3D(){
  if(!fwFieldReady())return false;
  const panel=document.getElementById('fieldViewPanel'),controls=document.getElementById('fieldViewControls');if(!panel||!controls)return false;
  fwAdoptFieldNode('fieldViewPanel','fw3DHost');fwAdoptFieldNode('fieldViewControls','fw3DControlsHost');fwAdoptFieldNode('fcPanel','fw3DControlsHost');panel.classList.add('active');controls.classList.remove('hidden');
  const compare=document.getElementById('fcPanel');if(compare){compare.open=false;compare.classList.add('fwCompareConfig')}
  fwPromoteViewCaseSelectors();
  // The 3D controls may mount after the Field shell: bind only when every
  // original sync switch exists and keep the handler idempotent on re-entry.
  fwBindSyncViewControls();
  const animation=document.getElementById('fvAnimationPanel');if(animation)animation.classList.add('fwAnimationConfig');
  document.getElementById('workspace')?.classList.remove('fvMode');
  try{fvRefreshSelectors(true);fwRecoverInitialRenderableCase()}catch{};fwInstall3DProfilePicker();fwRefresh3DProfileSourceViews();if(!fvState.mesh)setTimeout(()=>fvLoadSelection().catch?.(()=>{}),0);fwScheduleRender({threeD:true});setTimeout(fwUpdate3DProfileOverlay,0);return true
}
function fwEnter(){
  if(!fwState.active)fwState.dataViewBeforeField=typeof currentDataView==='string'?currentDataView:'timeseries';
  fwCreateSurface();if(!fwMount3D())return;
  fwState.active=true;activeAppMode='field';
  for(const m of ['workspace','data','analysis','review','live','field'])document.body.classList.toggle('appMode-'+m,m==='field');
  document.querySelectorAll('.modeNavBtn').forEach(b=>b.classList.toggle('active',b.dataset.mode==='field'));
  const top=document.querySelector('.top h2');if(top)top.textContent=fwUi('Field Workspace','Workspace de campos');
  const trail=document.getElementById('contextTrail');if(trail)trail.textContent=fwUi('Field View','Vista 3D');
  fwMountContextSidebar();fwSetInspector(true);
  if(!fwState.compareUserRequested){
    fwComparisonDisabled();
    if(typeof fcClearRenderer==='function')fcClearRenderer()
  }
  fwPromoteViewCaseSelectors();
  fwActivateView('3d');fwUpdateViewCount();fwRefreshGlobalTime();fwScheduleRender({threeD:true,twoD:fwState.layout!=='3d'});setTimeout(()=>{fwUpdateTimeBadge();fwRefreshGlobalTime()},0)
}
function fwLeave(){
  if(!fwState.active)return;if(typeof fwLeave3DProfileCompare==='function')fwLeave3DProfileCompare({render:false});fwState.active=false;
  // G59: Field exit must not hide the ORIGINAL 3D history generator once
  // the G3/T2 Data workspace has adopted that same DOM node. Data already
  // owns visibility by app mode; no new builder, duplicate handlers or CSS
  // force-show. Preserve legacy Field-owned hiding for the old layout.
  const historyControls=document.getElementById('fwFieldTsControls');
  if(historyControls){
    if(historyControls.closest('#gr176HistoryCard'))historyControls.classList.remove('hidden');
    else historyControls.classList.add('hidden');
  }
  ++fwState.fieldTsSeq;
  // Field's independent B/C/D players are source-owned timers. Leaving the
  // workspace must stop them without resetting the real chosen timestamps,
  // even when a slow OpenFOAM frame load is still pending.
  if(typeof fcStopAllIndependentPlayback==='function')fcStopAllIndependentPlayback();
  try{fvStopPlayback()}catch{};fwTimeStop();fwSetInspector(false);
  fwReturnCompanionControlsToData();
  // Leaving Field must not leave a stale split flag, but the plot manager
  // still captures the FIELD plot before activating/restoring Data below.
  if(fwState.layout==='split'){fwSetLayout('3d');fwSyncProfileCompanionButton()}
  // The plot-surface manager captures the outgoing Field view *after* this
  // handler returns. Do not overwrite currentDataView beforehand or the Field
  // snapshot inherits Data's previous view (and loses its own plot selection).
  // Without independent plot surfaces, keep the legacy Data fallback.
  const previous=fwState.dataViewBeforeField;
  const independentFieldSurface=window.FoamLensPlotSurfaces?.active?.()==='field';
  if(!independentFieldSurface&&previous&&typeof currentDataView==='string'&&previous!==currentDataView){
    currentDataView=previous;
    try{updateDatasetViewUI()}catch(e){console.error(e)}
  }
  fwState.dataViewBeforeField=null;
  // Preserve an explicitly requested same-case A/B comparison across navigation.
  // A-only remains the default through compareUserRequested=false; only the
  // actual user disable action may turn an already-requested comparison off.
}
function fwInstall(){
  if(fwState.installed)return;fwState.installed=true;fwCreateSurface();
  // Own the 3D controls immediately, even before the user first opens Field.
  // Leaving them under Data's Load Data card exposed comparison and animation
  // controls in Data; CSS hiding could never fix that ownership error.
  if(fwFieldReady()){
    fwAdoptFieldNode('fieldViewControls','fw3DControlsHost');
    fwAdoptFieldNode('fcPanel','fw3DControlsHost');
    fwAdoptFieldNode('fieldViewPanel','fw3DHost');
  }
  const oldGo=document.getElementById('workspaceGoFieldView');if(oldGo)oldGo.onclick=()=>setAppMode('field');
  const prevApp=setAppMode;setAppMode=function(mode){if(mode==='field'){fwEnter();return}if(fwState.active)fwLeave();return prevApp.apply(this,arguments)};
  const prevTrail=updateContextTrail;updateContextTrail=function(){if(activeAppMode==='field'){const t=document.getElementById('contextTrail');if(t)t.textContent=fwUi('Field View','Vista 3D');return}return prevTrail.apply(this,arguments)};
  if(typeof fvLoadFrame==='function'&&!fvLoadFrame.__fwPatched){const prev=fvLoadFrame;fvLoadFrame=async function(...args){const result=await prev.apply(this,args);fwFollowProfileClock('A');fwRefreshGlobalTime();if(!fwState.compareProfiles&&fwLineProfileState.a&&fwLineProfileState.b&&
    (document.getElementById('fw3DProfileView')?.value||'A')==='A')
    fwBuild3DLineProfile({select:false});return result};fvLoadFrame.__fwPatched=true}
  if(typeof fvRender==='function'&&!fvRender.__fwProfileOverlayPatched){const prevRender=fvRender;fvRender=function(...args){const result=prevRender.apply(this,args);fwUpdate3DProfileOverlay();return result};fvRender.__fwProfileOverlayPatched=true}
  if(typeof fcRefreshFrame==='function'&&!fcRefreshFrame.__fwClockPatched){
    const original=fcRefreshFrame;fcRefreshFrame=async function(...args){const result=await original.apply(this,args);fwFollowProfileClock('B');return result};fcRefreshFrame.__fwClockPatched=true
  }
  if(typeof fcExtraRefreshFrame==='function'&&!fcExtraRefreshFrame.__fwClockPatched){
    const original=fcExtraRefreshFrame;fcExtraRefreshFrame=async function(...args){const result=await original.apply(this,args);const id=Number(args[0]?.id);if([3,4].includes(id))fwFollowProfileClock(String.fromCharCode(64+id));return result};fcExtraRefreshFrame.__fwClockPatched=true
  }
  // Keep adopted C/D selectors and view count coherent immediately after
  // Add/Remove, including clicks on the viewport's own remove button.
  if(typeof fcExtraAdd==='function'&&!fcExtraAdd.__fwCardsPatched){
    const original=fcExtraAdd;fcExtraAdd=function(...args){const result=original.apply(this,args);if(result){fwPromoteViewCaseSelectors();fwUpdateViewCount()}return result};fcExtraAdd.__fwCardsPatched=true
  }
  if(typeof fcExtraRemove==='function'&&!fcExtraRemove.__fwCardsPatched){
    const original=fcExtraRemove;fcExtraRemove=function(...args){const result=original.apply(this,args);if(result){fwPromoteViewCaseSelectors();fwUpdateViewCount()}return result};fcExtraRemove.__fwCardsPatched=true
  }
  document.addEventListener('foamlens-language-change',()=>{fwUpdateNavText();fwRefreshViewCardSummaries();if(fwState.active){const top=document.querySelector('.top h2');if(top)top.textContent=fwUi('Field Workspace','Workspace de campos');fwSetCompanion(fwState.companion)}});
  document.addEventListener('change',e=>{
    // A chosen 3D source can be refreshed asynchronously after selection.
    // Never continue showing a stale source-owned comparison after edits.
    const id=String(e.target?.id||'');
    if(fwState.compareProfiles&&/^(fv|fc)(Case|Region|Field|Component)$/.test(id)||
      fwState.compareProfiles&&/^fcExtra[34](Case|Region|Field|Component)$/.test(id))
      fwLeave3DProfileCompare();
    if(e.target?.id==='fcEnabled'){if(e.isTrusted){if(e.target.checked)fwComparisonExplicitlyRequested();else fwComparisonDisabled()}setTimeout(()=>{fwPromoteViewCaseSelectors();fwUpdateViewCount()},0)}else if(String(e.target?.id||'').startsWith('fcExtra'))setTimeout(fwUpdateViewCount,0)});
}
let fwPrevSetDataView=setDataView;
fwInstall();
window.FoamLensFieldWorkspace={refreshViewCount:fwUpdateViewCount,enter:fwEnter,requestCompare:fwComparisonExplicitlyRequested,disableCompare:fwComparisonDisabled,promoteCaseSelectors:fwPromoteViewCaseSelectors,setCompanion:fwSetCompanion,add3DView:fwAdd3DView,setLayout:fwSetLayout,setView:fwActivateView,setInspector:fwSetInspector,getState:()=>({view:fwState.view,layout:fwState.layout,companion:fwState.companion,inspector:fwState.inspector,syncTime:fwState.syncTime,compareUserRequested:fwState.compareUserRequested}),syncTime:fwSyncCompanionTime,timeController:{play:fwTimePlay,stop:fwTimeStop,step:fwTimeStep,loadIndex:fwTimeLoadIndex,refresh:fwRefreshGlobalTime,current:fwTimeCurrent,pauseAll:fwTimePauseAllViews},toggle3DProfile:fwToggle3DProfilePick,clear3DProfile:fwClear3DProfile,build3DProfile:fwBuild3DLineProfile,set3DProfileLine:fwSet3DProfileLine,get3DProfile:()=>({enabled:fwLineProfileState.enabled,a:fwLineProfileState.a?fwLineProfileState.a.slice():null,b:fwLineProfileState.b?fwLineProfileState.b.slice():null,seriesId:fwLineProfileState.seriesId}),export3DProfileCsv:fwExport3DProfileCsv,profileCompareActive:()=>fwState.active&&fwState.layout==='split'&&fwState.compareProfiles,profileCompareIncludes:s=>s?.derivedKind==='field3d_line_profile'&&fwState.compareProfileViews?.includes(s.profileSourceView)&&fwLineProfileState.seriesIds?.get(s.profileSourceView)===s.id,compare3DProfiles:fwCompareAll3DProfiles,exitProfileComparison:fwLeave3DProfileCompare};
