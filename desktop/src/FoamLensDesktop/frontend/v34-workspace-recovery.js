/* Local-only workspace metadata recovery; native host owns durable files. */
(function(){
  const durable=window.FoamLensDurableMetadata;
  if(!durable)return;
  const key='foamlens.workspace.recovery.v1';
  let saved=null,applying=false,timer=null,lastContent=null,previewPayload=null,importIncomplete=false,reopenRequired=false;
  // File.text() resolves asynchronously: only the most recently selected
  // file may become the preview, even after cancellation or a commit.
  function recoveryPreviewReader(onChange,onError,parse){
    let generation=0;
    return {cancel(){generation++;onChange(null,false)},async select(file){
      const token=++generation;onChange(null,true);
      try{const payload=await parse(file);if(token===generation)onChange(payload,false)}
      catch(error){if(token===generation){onChange(null,false);onError(error)}}
    }}
  }
  // Local metadata backup envelope v2. Digest covers the exact canonical
  // payload bytes, not a filename or a user-editable displayed label.
  async function metadataBackupDigest(payload,cryptoApi=window.crypto){
    if(!cryptoApi?.subtle||typeof TextEncoder!=='function')throw Error('SHA-256 unavailable; no unchecked backup was exported.');
    const bytes=await cryptoApi.subtle.digest('SHA-256',new TextEncoder().encode(payload));
    return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
  }
  async function sealMetadataBackup(payload,cryptoApi=window.crypto){
    if(payload?.format!=='FoamLens Local Metadata'||payload.schemaVersion!==1)throw Error('Invalid FoamLens metadata.');
    const data=JSON.stringify(payload);
    return JSON.stringify({format:'FoamLens Local Metadata Backup',schemaVersion:2,encoding:'utf8-json',data,sha256:await metadataBackupDigest(data,cryptoApi)})
  }
  async function parseMetadataBackup(text,cryptoApi=window.crypto){
    const raw=String(text).trim(),envelope=JSON.parse(raw);
    if(envelope?.format==='FoamLens Local Metadata'&&envelope.schemaVersion===1){
      // Previous exports had no digest. Keep them usable, but surface their
      // unverified integrity and require the existing explicit import choice.
      return {payload:envelope,integrity:'legacy-unchecked'}
    }
    if(envelope?.format!=='FoamLens Local Metadata Backup'||envelope.schemaVersion!==2||envelope.encoding!=='utf8-json'||
      typeof envelope.data!=='string'||typeof envelope.sha256!=='string'||!/^[a-f0-9]{64}$/.test(envelope.sha256)||
      Object.keys(envelope).length!==5||JSON.stringify(envelope)!==raw)
      throw Error('Invalid or non-canonical FoamLens metadata backup envelope.');
    if(await metadataBackupDigest(envelope.data,cryptoApi)!==envelope.sha256)throw Error('FoamLens metadata backup SHA-256 mismatch.');
    const payload=JSON.parse(envelope.data);
    // Canonical comparison rejects duplicate keys and noncanonical payload
    // bytes even if someone recalculated the unkeyed checksum.
    if(payload?.format!=='FoamLens Local Metadata'||payload.schemaVersion!==1||JSON.stringify(payload)!==envelope.data)
      throw Error('Invalid or non-canonical FoamLens metadata payload.');
    return {payload,integrity:'sha256-verified'}
  }
  let readingPreview=false,previewIntegrity=null,exportingBackup=false;
  function readSaved(){
    try{
      const raw=localStorage.getItem(key);
      // An older or damaged browser generation must never be treated as a
      // restorable scientific session, even if its outer format looks right.
      if(!raw||!durable.validValue(key,raw))return null;
      return JSON.parse(raw)
    }catch{return null}
  }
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
    // Manually selected .foamlens.json uses the same durable contract as
    // native recovery. Reject before mutating theme/findings/phase/case state.
    if(!durable.validValue(key,JSON.stringify(payload)))
      throw Error(diagEs()?'El espacio de trabajo tiene referencias vacías, duplicadas o incompatibles; se conservó la sesión anterior.':'Workspace contains empty, duplicated or incompatible references; previous session preserved.');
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
  panel.innerHTML='<div class="surfaceCardHead"><strong id="flRecoveryTitle"></strong></div><div class="surfaceCardBody"><p id="flRecoveryStatus" role="status"></p><button type="button" class="btn" id="flRecoveryExport"></button> <button type="button" class="btn" id="flRecoveryImport"></button> <button type="button" class="btn" id="flRecoveryReplace"></button> <button type="button" class="btn" id="flRecoveryRetry"></button><input type="file" accept=".json,application/json" id="flRecoveryInput" hidden><div id="flRecoveryPreview" hidden><label id="flRecoveryGenerationLabel" for="flRecoveryGeneration"></label> <select id="flRecoveryGeneration"></select><p id="flRecoveryPreviewSummary" role="status" style="white-space:pre-line;overflow-wrap:anywhere"></p><button type="button" class="btn" id="flRecoveryCommit"></button> <button type="button" class="btn" id="flRecoveryCancel"></button></div><p id="flRecoveryPrivacy" class="smallnote"></p></div>';
  overview.prepend(panel);
  const el=id=>document.getElementById(id),ui=(en,es)=>diagEs()?es:en;
  function renderStatus(){
    const status=el('flRecoveryStatus');if(!status)return;
    const state=durable.status(),session=window.FoamLensSessionState,sessionPending=!!session?.pending?.(),sessionBusy=session?.recoveryStatus?.()==='restoring';
    el('flRecoveryTitle').textContent=ui('Local workspace recovery','Recuperación local del espacio de trabajo');
    el('flRecoveryExport').textContent=exportingBackup?ui('Preparing verified backup…','Preparando respaldo verificado…'):ui('Export metadata backup','Exportar respaldo de metadatos');
    el('flRecoveryExport').disabled=exportingBackup;
    el('flRecoveryImport').textContent=ui('Import metadata backup','Importar respaldo de metadatos');
    el('flRecoveryImport').disabled=state.waiting||sessionBusy||applying||reopenRequired||importIncomplete;
    el('flRecoveryReplace').textContent=ui('Use current workspace instead','Usar el espacio actual');
    el('flRecoveryReplace').disabled=!(saved||pendingWorkspaceRestore||sessionPending)||!hasRealWorkspaceEvidence()||state.failed||sessionBusy||applying||reopenRequired||importIncomplete;
    el('flRecoveryRetry').textContent=ui('Retry saved session','Reintentar sesión guardada');
    el('flRecoveryRetry').hidden=!sessionPending;
    el('flRecoveryRetry').disabled=!!(saved||pendingWorkspaceRestore)||!hasRealWorkspaceEvidence()||state.failed||sessionBusy||applying||reopenRequired||importIncomplete;
    el('flRecoveryPrivacy').textContent=ui('Metadata only. No OpenFOAM fields, meshes or exported figures are copied. Backups may contain local case paths and user notes.','Solo metadatos. No se copian campos OpenFOAM, mallas ni figuras exportadas. Los respaldos pueden contener rutas locales y notas del usuario.');
    status.textContent=importIncomplete?ui('Metadata import was not fully acknowledged. Export the remaining generations before reopening; automatic saves are paused.','No se confirmó toda la importación. Exporta las generaciones restantes antes de reabrir; el guardado automático está pausado.'):reopenRequired?ui('Selected metadata generation imported. Close and reopen to apply it; other keys were not changed.','Generación seleccionada importada. Cierra y vuelve a abrir para aplicarla; no se cambiaron las demás claves.'):state.rollbackFailed?ui('Browser cleanup or import was interrupted. Export the separate original metadata generations before reopening.','Se interrumpió la limpieza del navegador o una importación. Exporta por separado las generaciones originales antes de reabrir.') :state.timedOut?ui('Windows did not acknowledge a metadata save. Export both browser and verified native copies before reopening; no overwrite was assumed.','Windows no confirmó el guardado. Exporta las copias del navegador y nativa verificada antes de reabrir; no se supuso ninguna sobrescritura.') :state.failed?ui('Backup unavailable or changed elsewhere. Export remaining metadata; import a verified backup to resolve recoverable conflicts.','Respaldo no disponible o modificado en otra ventana. Exporta los metadatos restantes; importa un respaldo verificado para resolver conflictos recuperables.'):(saved||pendingWorkspaceRestore)?ui('Saved workspace found. Open its matching original cases and series to restore settings; no source paths are opened automatically.','Se encontró un espacio guardado. Abre sus casos y series originales para restaurar ajustes; no se abren rutas automáticamente.'):sessionBusy?ui('Restoring saved session; the original metadata is protected.','Restaurando la sesión guardada; se protegen los metadatos originales.'):sessionPending?ui('Saved session remains protected. Load its original field and time, then retry or use the current workspace.','La sesión guardada sigue protegida. Carga su campo y tiempo originales; después reintenta o usa el espacio actual.'):state.waiting?ui('Saving local metadata…','Guardando metadatos locales…'):state.recovered?ui('Previous verified metadata recovered.','Metadatos anteriores verificados recuperados.'):ui('Local metadata backup ready.','Respaldo local de metadatos listo.');
    renderPreview();
  }
  const generations=()=>[['values',ui('Browser copy','Copia del navegador')],['verifiedNativeValues',ui('Verified native copy','Copia nativa verificada')],['unacknowledgedBrowserValues',ui('Unacknowledged browser copy','Copia del navegador no confirmada')],['preImportBrowserValues',ui('Browser copy before interrupted import','Copia del navegador anterior a la importación interrumpida')],['preCleanupBrowserValues',ui('Browser copy before interrupted cleanup','Copia del navegador anterior a la limpieza interrumpida')]];
  function describePreview(rows){
    const label=s=>({same:ui('same','igual'),missing:ui('missing','ausente'),different:ui('different','distinta'),deleted:ui('deleted','eliminada'),corrupt:ui('corrupt','dañada'),unavailable:ui('unavailable','no disponible')}[s]||s);
    return rows.map(row=>row.key+': '+ui('browser','navegador')+' '+label(row.browser)+'; '+ui('native','nativa')+' '+label(row.native)+(row.blocked?' — '+ui('blocked','bloqueada'):'')+(row.repair?' — '+ui('repair requested','se solicita reparación'):'')).join('\n');
  }
  function renderPreview(){
    const preview=el('flRecoveryPreview');if(!preview)return;
    preview.hidden=!previewPayload&&!readingPreview;
    if(readingPreview){el('flRecoveryPreviewSummary').textContent=ui('Reading selected backup…','Leyendo el respaldo seleccionado…');el('flRecoveryCommit').disabled=true;el('flRecoveryCancel').textContent=ui('Cancel','Cancelar');return}
    if(!previewPayload)return;
    el('flRecoveryGenerationLabel').textContent=ui('Backup generation','Generación del respaldo');
    el('flRecoveryCommit').textContent=ui('Import selected generation','Importar generación seleccionada');
    el('flRecoveryCancel').textContent=ui('Cancel','Cancelar');
    const select=el('flRecoveryGeneration'),previous=select.value;
    const available=generations().filter(([id])=>{try{return durable.previewBackup(previewPayload,id).length>0}catch{return false}});
    select.replaceChildren(...available.map(([id,name])=>{const option=document.createElement('option');option.value=id;option.textContent=name;return option}));
    if(available.some(([id])=>id===previous))select.value=previous;
    const generation=select.value;
    try{
      const rows=durable.previewBackup(previewPayload,generation);
      const integrity=previewIntegrity==='sha256-verified'?ui('SHA-256 integrity verified (not a signature).','Integridad SHA-256 verificada (no es una firma).'):ui('Legacy backup: no checksum available. Verify its origin before importing.','Respaldo antiguo: sin suma de verificación. Comprueba su origen antes de importar.');
      el('flRecoveryPreviewSummary').textContent=integrity+'\n'+ui('Only listed keys will be replaced. Missing keys are not deleted.','Solo se reemplazan las claves listadas. No se eliminan las ausentes.')+'\n'+describePreview(rows);
      el('flRecoveryCommit').disabled=durable.status().waiting||applying||reopenRequired||importIncomplete||window.FoamLensSessionState?.recoveryStatus?.()==='restoring';
    }catch(e){el('flRecoveryPreviewSummary').textContent=ui('No valid compatible generation found.','No se encontró una generación válida y compatible.');el('flRecoveryCommit').disabled=true}
  }
  el('flRecoveryExport').onclick=async()=>{
    if(exportingBackup)return;
    exportingBackup=true;renderStatus();
    try{snapshot();const sealed=await sealMetadataBackup(durable.backup());downloadText('FoamLens-metadata-backup.json',sealed,'application/json')}
    catch(e){alert(String(e?.message||e))}finally{exportingBackup=false;renderStatus()}
  };
  el('flRecoveryImport').onclick=()=>el('flRecoveryInput').click();
  const reader=recoveryPreviewReader((result,reading)=>{previewPayload=result?.payload??null;previewIntegrity=result?.integrity??null;readingPreview=reading;renderPreview()},e=>alert(String(e?.message||e)),async file=>{
    if(!file||file.size>64*1024*1024)throw Error(ui('Metadata backup exceeds the operational 64 MiB limit.','El respaldo supera el límite operativo de 64 MiB.'));
    return parseMetadataBackup(await file.text())
  });
  el('flRecoveryInput').onchange=async()=>{
    const input=el('flRecoveryInput'),file=input.files?.[0];input.value='';
    if(!file||applying||reopenRequired||importIncomplete||window.FoamLensSessionState?.recoveryStatus?.()==='restoring')return;
    await reader.select(file)
  };
  el('flRecoveryGeneration').onchange=renderPreview;
  el('flRecoveryCancel').onclick=()=>reader.cancel();
  el('flRecoveryCommit').onclick=async()=>{
    if(!previewPayload||readingPreview||applying||reopenRequired||importIncomplete||durable.status().waiting||window.FoamLensSessionState?.recoveryStatus?.()==='restoring')return;
    const generation=el('flRecoveryGeneration').value,payload=previewPayload;
    let rows;
    try{rows=durable.previewBackup(previewPayload,generation)}catch(e){alert(String(e?.message||e));return}
    const integrityWarning=previewIntegrity==='legacy-unchecked'?ui('This legacy file has no checksum. Continue only if you trust its origin.','Este archivo antiguo no tiene suma de verificación. Continúa solo si confías en su origen.')+'\n':'';
    if(!confirm(integrityWarning+ui('Replace only the listed metadata keys, then close and reopen FoamLens? Export current metadata first if needed.','¿Reemplazar solo las claves listadas y después cerrar y reabrir FoamLens? Exporta los metadatos actuales antes si lo necesitas.')+'\n'+describePreview(rows)))return;
    applying=true;window.FoamLensMetadataReloading=true;clearTimeout(timer);
    try{
      reader.cancel();
      const acknowledged=await durable.importBackup(payload,generation);
      // A partially acknowledged native import is not atomic across keys.
      // Freeze automatic saves and leave export available for recovery.
      importIncomplete=!acknowledged;reopenRequired=acknowledged;previewPayload=null;renderStatus();
      if(!acknowledged)alert(ui('Not all selected metadata writes were acknowledged. Export remaining metadata before reopening.','No se confirmaron todas las escrituras seleccionadas. Exporta los metadatos restantes antes de reabrir.'));
    }catch(e){window.FoamLensMetadataReloading=false;alert(String(e?.message||e));applying=false;renderStatus();schedule()}
  };
  el('flRecoveryRetry').onclick=()=>{window.FoamLensSessionState?.retryPending?.();renderStatus()};
  el('flRecoveryReplace').onclick=()=>{if(applying||reopenRequired||importIncomplete||window.FoamLensSessionState?.recoveryStatus?.()==='restoring'||!(saved||pendingWorkspaceRestore||window.FoamLensSessionState?.pending?.())||!hasRealWorkspaceEvidence()||!confirm(ui('Replace the pending workspace recovery with the current workspace? Export a backup first if needed.','¿Reemplazar la recuperación pendiente por el espacio actual? Exporta un respaldo antes si lo necesitas.')))return;saved=null;pendingWorkspaceRestore=null;lastContent=null;window.FoamLensSessionState?.clear?.();window.FoamLensSessionState?.save?.();snapshot();renderStatus()};
  window.addEventListener('foamlens-durable-metadata-status',renderStatus);
  document.addEventListener('foamlens-session-recovery-status',renderStatus);
  document.getElementById('language')?.addEventListener('change',renderStatus);
  window.FoamLensWorkspaceRecovery={save:snapshot,pending:()=>!!saved,rootsReady};
  renderStatus();schedule()
})();
