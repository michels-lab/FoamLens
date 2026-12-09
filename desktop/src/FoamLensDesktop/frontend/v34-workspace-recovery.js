/* Local-only workspace metadata recovery; native host owns durable files. */
(function(){
  const durable=window.FoamLensDurableMetadata;
  if(!durable)return;
  const key='foamlens.workspace.recovery.v1';
  let saved=null,applying=false,timer=null,lastContent=null;
  function readSaved(){try{const p=JSON.parse(localStorage.getItem(key)||'null');return p?.format==='FoamLens Workspace'&&p.schemaVersion===2&&Array.isArray(p.cases)&&Array.isArray(p.seriesState)?p:null}catch{return null}}
  saved=readSaved();
  function rootsReady(payload,loaded){
    return payload.cases.every(x=>loaded.filter(c=>x.rootPath?String(c.rootPath||'')===String(x.rootPath):String(c.name||'')===String(x.name||'')).length===1)
  }
  function snapshot(){
    if(applying||window.FoamLensMetadataReloading||saved||pendingWorkspaceRestore||!hasRealWorkspaceEvidence())return false;
    try{
      const value=workspacePayload(),comparable=JSON.stringify({...value,savedAt:null});
      if(comparable===lastContent)return true;
      localStorage.setItem(key,JSON.stringify(value));lastContent=comparable;return true
    }catch{return false}
  }
  function recover(){
    if(!saved||applying||!hasRealWorkspaceEvidence()||!rootsReady(saved,cases))return false;
    const loadedKeys=new Set(series.map(seriesWorkspaceKey));
    if(saved.seriesState.some(x=>!loadedKeys.has(x.key)))return false;
    if(typeof workspaceRestorePlan==='function'&&!workspaceRestorePlan(saved))return false;
    // The existing workspace loader has a name fallback. Do not hand it a
    // different same-name case before exact identities are all present.
    applying=true;
    try{const original=saved;applyWorkspacePayload(original);if(pendingWorkspaceRestore)return false;saved=null;lastContent=null;window.FoamLensSessionState?.tryRestore?.();return true}
    catch{return false}finally{applying=false;renderStatus()}
  }
  function schedule(){
    if(window.FoamLensMetadataReloading)return;
    clearTimeout(timer);timer=setTimeout(()=>{if(saved)recover();else window.FoamLensSessionState?.tryRestore?.();snapshot();renderStatus()},400)
  }
  const priorApply=applyWorkspacePayload;
  applyWorkspacePayload=function(payload){
    if(applying)return priorApply.apply(this,arguments);
    // Existing explicit Open Workspace supersedes pending auto-recovery only
    // after its loader accepts the chosen file. Never clear on failed import.
    const result=priorApply.apply(this,arguments);
    saved=null;lastContent=null;window.FoamLensSessionState?.clear?.();schedule();return result
  };
  const priorReview=refreshWorkspaceReview;
  refreshWorkspaceReview=function(...args){const result=priorReview.apply(this,args);if(!applying)schedule();return result};
  for(const event of ['change','click','foamlens-context-change','foamlens-plot-state-change','foamlens-field-view-change'])document.addEventListener(event,schedule,true);
  window.addEventListener('pagehide',snapshot);
  const overview=document.getElementById('workspaceOverview');
  if(!overview)return;
  const panel=document.createElement('section');panel.className='surfaceCard';panel.id='flWorkspaceRecovery';
  panel.innerHTML='<div class="surfaceCardHead"><strong id="flRecoveryTitle"></strong></div><div class="surfaceCardBody"><p id="flRecoveryStatus" role="status"></p><button type="button" class="btn" id="flRecoveryExport"></button> <button type="button" class="btn" id="flRecoveryImport"></button> <button type="button" class="btn" id="flRecoveryReplace"></button> <button type="button" class="btn" id="flRecoveryRetry"></button><input type="file" accept=".json,application/json" id="flRecoveryInput" hidden><p id="flRecoveryPrivacy" class="smallnote"></p></div>';
  overview.prepend(panel);
  const el=id=>document.getElementById(id),ui=(en,es)=>diagEs()?es:en;
  function renderStatus(){
    const status=el('flRecoveryStatus');if(!status)return;
    const state=durable.status(),session=window.FoamLensSessionState,sessionPending=!!session?.pending?.(),sessionBusy=session?.recoveryStatus?.()==='restoring';
    el('flRecoveryTitle').textContent=ui('Local workspace recovery','Recuperación local del espacio de trabajo');
    el('flRecoveryExport').textContent=ui('Export metadata backup','Exportar respaldo de metadatos');
    el('flRecoveryImport').textContent=ui('Import metadata backup','Importar respaldo de metadatos');
    el('flRecoveryImport').disabled=state.waiting;
    el('flRecoveryReplace').textContent=ui('Use current workspace instead','Usar el espacio actual');
    el('flRecoveryReplace').disabled=!(saved||pendingWorkspaceRestore||sessionPending)||!hasRealWorkspaceEvidence()||state.failed||sessionBusy;
    el('flRecoveryRetry').textContent=ui('Retry saved session','Reintentar sesión guardada');
    el('flRecoveryRetry').hidden=!sessionPending;
    el('flRecoveryRetry').disabled=!!(saved||pendingWorkspaceRestore)||!hasRealWorkspaceEvidence()||state.failed||sessionBusy;
    el('flRecoveryPrivacy').textContent=ui('Metadata only. No OpenFOAM fields, meshes or exported figures are copied. Backups may contain local case paths and user notes.','Solo metadatos. No se copian campos OpenFOAM, mallas ni figuras exportadas. Los respaldos pueden contener rutas locales y notas del usuario.');
    status.textContent=state.failed?ui('Backup unavailable or changed elsewhere. Export remaining metadata; import a verified backup to resolve recoverable conflicts.','Respaldo no disponible o modificado en otra ventana. Exporta los metadatos restantes; importa un respaldo verificado para resolver conflictos recuperables.'):(saved||pendingWorkspaceRestore)?ui('Saved workspace found. Open its matching original cases and series to restore settings; no source paths are opened automatically.','Se encontró un espacio guardado. Abre sus casos y series originales para restaurar ajustes; no se abren rutas automáticamente.'):sessionBusy?ui('Restoring saved session; the original metadata is protected.','Restaurando la sesión guardada; se protegen los metadatos originales.'):sessionPending?ui('Saved session remains protected. Load its original field and time, then retry or use the current workspace.','La sesión guardada sigue protegida. Carga su campo y tiempo originales; después reintenta o usa el espacio actual.'):state.waiting?ui('Saving local metadata…','Guardando metadatos locales…'):state.recovered?ui('Previous verified metadata recovered.','Metadatos anteriores verificados recuperados.'):ui('Local metadata backup ready.','Respaldo local de metadatos listo.');
  }
  el('flRecoveryExport').onclick=()=>{snapshot();downloadText('FoamLens-metadata-backup.json',JSON.stringify(durable.backup(),null,2),'application/json')};
  el('flRecoveryImport').onclick=()=>el('flRecoveryInput').click();
  el('flRecoveryInput').onchange=async()=>{
    const input=el('flRecoveryInput'),file=input.files?.[0];input.value='';if(!file)return;
    if(!confirm(ui('Replace metadata keys from this backup and then close and reopen FoamLens? Export current metadata first if needed.','¿Reemplazar los metadatos del respaldo y después cerrar y volver a abrir FoamLens? Exporta los actuales antes si lo necesitas.')))return;
    applying=true;window.FoamLensMetadataReloading=true;clearTimeout(timer);
    try{
      if(file.size>64*1024*1024)throw Error(ui('Metadata backup exceeds the operational 64 MiB limit.','El respaldo supera el límite operativo de 64 MiB.'));
      const payload=JSON.parse(await file.text());
      if(!await durable.importBackup(payload))throw Error(ui('Not all metadata writes were acknowledged. Export before reopening.','No se confirmaron todas las escrituras. Exporta antes de volver a abrir.'));
      // Explicit reload uses the native verified state. Suppress old workspace
      // and session saves from the unloading document.
      window.FoamLensMetadataReloading=true;
      alert(ui('Metadata backup imported. Close and reopen FoamLens to apply it.','Respaldo importado. Cierra y vuelve a abrir FoamLens para aplicarlo.'))
    }catch(e){window.FoamLensMetadataReloading=false;alert(String(e?.message||e));applying=false;renderStatus()}
  };
  el('flRecoveryRetry').onclick=()=>{window.FoamLensSessionState?.retryPending?.();renderStatus()};
  el('flRecoveryReplace').onclick=()=>{if(window.FoamLensSessionState?.recoveryStatus?.()==='restoring'||!(saved||pendingWorkspaceRestore||window.FoamLensSessionState?.pending?.())||!hasRealWorkspaceEvidence()||!confirm(ui('Replace the pending workspace recovery with the current workspace? Export a backup first if needed.','¿Reemplazar la recuperación pendiente por el espacio actual? Exporta un respaldo antes si lo necesitas.')))return;saved=null;pendingWorkspaceRestore=null;lastContent=null;window.FoamLensSessionState?.clear?.();window.FoamLensSessionState?.save?.();snapshot();renderStatus()};
  window.addEventListener('foamlens-durable-metadata-status',renderStatus);
  document.addEventListener('foamlens-session-recovery-status',renderStatus);
  document.getElementById('language')?.addEventListener('change',renderStatus);
  window.FoamLensWorkspaceRecovery={save:snapshot,pending:()=>!!saved,rootsReady};
  renderStatus();schedule()
})();
