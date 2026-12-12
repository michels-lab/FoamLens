/* FoamLens Desktop v1.6.0 — persistent cross-workspace session state. */

const flSessionKey='foamlens.session.v1';
let flSessionRestoring=false,flSessionFieldRestoring=false,flSessionInstalled=false,flSessionPending=null,flSessionSaveTimer=null,flSessionObserver=null,flSessionLastRestorePromise=Promise.resolve(false),flSessionRestoreGeneration=0,flSessionLastReplayStatus='idle';
let flSessionAutoRestoreToken=null,flSessionAutoRestoreBlocked=false;

function flSessionLoad(){
  try{
    const raw=localStorage.getItem(flSessionKey);if(!raw)return null;
    const value=JSON.parse(raw);return value&&typeof value==='object'&&Number(value.schema)===1?value:null
  }catch{return null}
}
function flSessionContextSnapshot(){
  const c=typeof caseById==='function'?caseById(activeContextCaseId):null;
  return{
    caseRoot:String(c?.rootPath||''),
    caseName:String(c?.name||''),
    region:String(activeContextRegion||'')
  }
}
function flSessionFieldSelectionSnapshot(){
  const field=document.getElementById('fvField'),component=document.getElementById('fvComponent');
  const rawTime=fvState?.time;
  const time=typeof rawTime==='number'||(typeof rawTime==='string'&&rawTime.trim()!=='')?Number(rawTime):NaN;
  return{
    fieldName:String(field?.value||fvState?.fieldName||''),
    // Original OpenFOAM volume/surface/point association is part of the
    // source identity. Field name alone can select a DIFFERENT measured array.
    association:String(field?.selectedOptions?.[0]?.dataset?.storage||fvState?.fieldStorage||''),
    component:String(component?.value||fvState?.component||'value'),
    time:Number.isFinite(time)?time:null
  }
}
function flSessionSnapshot(){
  return{
    schema:1,
    savedAt:new Date().toISOString(),
    activeMode:String(activeAppMode||'workspace'),
    context:flSessionContextSnapshot(),
    plots:window.FoamLensPlotSurfaces?.serialize?.()||null,
    field:window.FoamLensWorkspaceUx?.getState?.()||null,
    fieldSelection:flSessionFieldSelectionSnapshot()
  }
}
function flSessionSaveNow(){
  if(flSessionRestoring||flSessionFieldRestoring||window.FoamLensMetadataReloading)return false;
  // An empty startup must not replace a saved session while its original cases are absent.
  if(flSessionPending)return false;
  try{localStorage.setItem(flSessionKey,JSON.stringify(flSessionSnapshot()));return true}catch{return false}
}
function flSessionScheduleSave(){
  if(flSessionRestoring)return;
  clearTimeout(flSessionSaveTimer);flSessionSaveTimer=setTimeout(flSessionSaveNow,180)
}
function flSessionFindCase(saved){
  if(!saved||!Array.isArray(cases)||!cases.length)return null;
  const root=String(saved.caseRoot||''),name=String(saved.caseName||'');
  const matches=cases.filter(c=>root?String(c?.rootPath||'')===root:name&&String(c?.name||'')===name);
  return matches.length===1?matches[0]:null
}
function flSessionHasWorkspaceData(){
  return !!((Array.isArray(cases)&&cases.length)||(Array.isArray(series)&&series.length)||document.body.classList.contains('hasWorkspaceData'))
}
function flSessionSafeMode(mode){
  mode=['workspace','data','field','analysis','review','live'].includes(mode)?mode:'workspace';
  if(!flSessionHasWorkspaceData())return'workspace';
  if(mode==='field'){
    try{if(!cases.some(c=>fvCaseViewAvailable(c)))return'data'}catch{return'data'}
  }
  return mode
}
function flSessionRestoreFieldSelection(saved){
  if(!saved||typeof saved!=='object'||typeof fvRefreshSelectors!=='function'||typeof fvLoadFrame!=='function')return Promise.resolve(false);
  return(async()=>{
    flSessionFieldRestoring=true;
    try{
      fvRefreshSelectors(false);
      const field=document.getElementById('fvField'),requestedField=String(saved.fieldName||''),
        expectedAssociation=typeof saved.association==='string'?saved.association:'';
      if(!requestedField||!field)return false;
      const matches=[...field.options].map((option,index)=>({option,index}))
        .filter(({option})=>option.value===requestedField&&
          (!expectedAssociation||String(option.dataset?.storage||'')===expectedAssociation));
      // Legacy snapshots had only field names. Do not guess when the same
      // name exists in more than one original OpenFOAM association.
      if(matches.length!==1)return false;
      field.value=requestedField;field.selectedIndex=matches[0].index;
      const group=typeof fvCurrentFieldGroup==='function'?fvCurrentFieldGroup():null;
      if(expectedAssociation&&String(group?.storage||'')!==expectedAssociation)return false;
      const component=document.getElementById('fvComponent');
      if(component&&group&&typeof fvFieldComponents==='function'){
        const requestedComponent=String(saved.component||'value');
        component.innerHTML=fvFieldComponents(group).map(o=>'<option value="'+o.v+'">'+fvEsc(o.t)+'</option>').join('');
        if(![...component.options].some(o=>o.value===requestedComponent))return false;
        component.value=requestedComponent
      }
      if(!component||!group||typeof fvFieldComponents!=='function')return false;
      // Use the same physical-time normalization and sorted indices as fvLoadFrame.
      const physical=value=>typeof value==='number'?value:typeof value==='string'&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value.trim())?Number(value):NaN;
      const normalize=typeof fvRegionPhysicalTime==='function'?fvRegionPhysicalTime:physical;
      const originalTimes=group?.times;
      if(!Array.isArray(originalTimes)||!originalTimes.length)return false;
      const times=originalTimes.map(normalize).sort((a,b)=>a-b);
      // Never drop an invalid timestamp and remap a saved Field selection.
      // A duplicate physical sample is ambiguous even if fvLoadFrame could
      // display one. Keep pending recovery until original data is repaired.
      if(times.some((t,i)=>!Number.isFinite(t)||(i>0&&t<=times[i-1])))return false;
      const rawTime=saved.time;
      const requestedTime=physical(rawTime);let index=0;
      // Never substitute a nearby or missing physical time for the saved frame.
      if(!Number.isFinite(requestedTime))return false;
      index=times.indexOf(requestedTime);
      if(index<0)return false;
      await fvLoadFrame(index);
      return String(fvState?.fieldName||'')===requestedField&&
        (!expectedAssociation||String(fvState?.fieldStorage||'')===expectedAssociation)&&
        String(fvState?.component||'')===String(saved.component||'value')&&fvState?.time===requestedTime
    }catch(e){
      console.warn('Session Field selection restore failed',e);return false
    }finally{flSessionFieldRestoring=false}
  })()
}
function flSessionRestoreSnapshot(payload,{force=false}={}){
  if(!payload||typeof payload!=='object')return false;
  if(!force&&!flSessionHasWorkspaceData())return false;
  // G63: supersede older asynchronous Field continuations on a newer restore.
  const restoreGeneration=++flSessionRestoreGeneration;
  flSessionLastReplayStatus='pending';
  flSessionRestoring=true;
  try{
    if(payload.context&&Array.isArray(cases)&&cases.length){
      const match=flSessionFindCase(payload.context);
      const requestedRegion=String(payload.context.region||'');
      window.FoamLensContextStore?.set?.({
        caseId:match?.id??null,
        region:requestedRegion
      },{source:'session-restore',apply:false})
    }
    if(payload.field)window.FoamLensWorkspaceUx?.applyState?.(payload.field);
    const target=flSessionSafeMode(payload.activeMode);
    setAppMode(target);
    // G59c: mode navigation may capture/mutate the currently active plot's
    // Data view. Rehydrate the SAVED physical plot state only AFTER navigation
    // so a stored Catalog/Data view cannot silently become Time Series.
    // This is source state restoration, not a new chart or data import.
    if(payload.plots)window.FoamLensPlotSurfaces?.hydrate?.(payload.plots,{activate:false});
    if(target==='data'||target==='analysis')window.FoamLensPlotSurfaces?.activate?.(target,null,{restore:true});
    // G60: an asynchronous Field frame restore can update plot state after the
    // synchronous navigation/hydration above, overwriting an inactive Data
    // Catalog selection. Replay the original saved plot snapshot only after
    // the original frame restoration has settled; do not invent data/frames.
    const restoringField=target==='field'&&payload.fieldSelection;
    // G67: even if no Field frame can be scheduled (e.g. the real 3D case is
    // not yet compatible), the initial Data snapshot can be overwritten by
    // the synchronous render below. Its protected post-render replay belongs
    // to the SAME restoration, not an invented 3D frame or a new selection.
    const originalFrame=restoringField
      ? Promise.resolve(flSessionRestoreFieldSelection(payload.fieldSelection))
      : Promise.resolve(false);
    flSessionLastRestorePromise=originalFrame.then(restored=>{
      if(!payload.plots)flSessionLastReplayStatus='no-plots';
      else if(restoreGeneration!==flSessionRestoreGeneration)flSessionLastReplayStatus='superseded';
      else if(activeAppMode!==target)flSessionLastReplayStatus='mode-changed';
      else{
        window.FoamLensPlotSurfaces?.hydrate?.(payload.plots,{activate:false});
        flSessionLastReplayStatus=restoringField?'applied':'applied-no-field'
      }
      return restored
    });
    // G67: report the exact non-Field path if no frame was scheduled. A
    // saved snapshot can be valid while Field is temporarily unavailable.
    if(!restoringField)flSessionLastReplayStatus='no-field';
    try{renderList();updateMeta();if(currentDataView==='catalog')renderDataCatalog();else draw()}catch(e){console.warn('Session lightweight render refresh failed',e)}
  }finally{flSessionRestoring=false}
  document.dispatchEvent(new CustomEvent('foamlens-session-restored',{detail:{mode:activeAppMode,context:flSessionContextSnapshot()}}));
  return true
}
function flSessionTryRestore(){
  if(!flSessionPending||flSessionAutoRestoreToken||flSessionAutoRestoreBlocked)return false;
  if(!flSessionHasWorkspaceData())return false;
  // Wait for the exact saved context case, rather than accidentally selecting
  // a different imported case with the same display name.
  if((flSessionPending.context?.caseRoot||flSessionPending.context?.caseName)&&!flSessionFindCase(flSessionPending.context))return false;
  const pending=flSessionPending,token={};
  flSessionAutoRestoreToken=token;
  // Keep the original snapshot protected from autosave until actual replay
  // settles. A failure must remain recoverable, not consume the saved session.
  const finish=complete=>{
    if(flSessionAutoRestoreToken!==token)return;
    flSessionAutoRestoreToken=null;
    if(flSessionPending!==pending){flSessionNotifyRecovery();return}
    flSessionAutoRestoreBlocked=!complete;
    if(complete){
      flSessionPending=null;
      if(!flSessionSaveNow()){flSessionPending=pending;flSessionAutoRestoreBlocked=true}
    }
    flSessionNotifyRecovery()
  };
  try{
    if(!flSessionRestoreSnapshot(pending)){finish(false);return false}
    const generation=flSessionRestoreGeneration;
    const needsFrame=pending.activeMode==='field'&&!!pending.fieldSelection?.fieldName;
    Promise.resolve(flSessionLastRestorePromise).then(frame=>{
      finish(generation===flSessionRestoreGeneration&&(!needsFrame||frame===true))
    },()=>finish(false));
    flSessionNotifyRecovery();
    return true
  }catch(e){console.warn('Saved session recovery failed',e);finish(false);return false}
}
function flSessionNotifyRecovery(){
  document.dispatchEvent(new CustomEvent('foamlens-session-recovery-status'))
}
function flSessionRetryPending(){
  if(!flSessionPending||flSessionAutoRestoreToken)return false;
  flSessionAutoRestoreBlocked=false;return flSessionTryRestore()
}
function flSessionClear(){
  clearTimeout(flSessionSaveTimer);flSessionPending=null;
  flSessionAutoRestoreToken=null;flSessionAutoRestoreBlocked=false;++flSessionRestoreGeneration;
  try{localStorage.removeItem(flSessionKey)}catch{}
  flSessionNotifyRecovery()
}
function flSessionPatchNavigation(){
  const prevSetAppMode=setAppMode;
  setAppMode=function(...args){
    // G63b: invalidating only on a subsequent session restore misses a
    // Field -> Data -> Field round-trip while an older Field frame is pending.
    // The user has started a NEW navigation even if the final mode matches.
    const externalNavigation=!flSessionRestoring&&String(args[0])!==String(activeAppMode);
    const result=prevSetAppMode.apply(this,args);
    if(externalNavigation)++flSessionRestoreGeneration;
    flSessionScheduleSave();
    return result
  };
  const prevSetDataView=setDataView;
  setDataView=function(...args){const result=prevSetDataView.apply(this,args);flSessionScheduleSave();return result}
}
function flSessionInstall(){
  if(flSessionInstalled)return true;flSessionInstalled=true;
  flSessionPending=flSessionLoad();
  flSessionPatchNavigation();
  for(const event of ['foamlens-context-change','foamlens-plot-state-change','foamlens-plot-surface-change','foamlens-field-view-change'])
    document.addEventListener(event,flSessionScheduleSave);
  document.addEventListener('change',flSessionScheduleSave,true);
  document.addEventListener('click',flSessionScheduleSave,true);
  window.addEventListener('beforeunload',flSessionSaveNow);
  window.addEventListener('pagehide',flSessionSaveNow);
  flSessionObserver=new MutationObserver(()=>{if(flSessionPending)flSessionTryRestore()});
  flSessionObserver.observe(document.body,{attributes:true,attributeFilter:['class']});
  if(flSessionPending)flSessionTryRestore();else flSessionSaveNow();
  window.FoamLensSessionState={
    key:flSessionKey,
    load:flSessionLoad,
    snapshot:flSessionSnapshot,
    save:flSessionSaveNow,
    restoreSnapshot:flSessionRestoreSnapshot,
    restoreStored:(options={})=>{const saved=flSessionLoad();return saved?flSessionRestoreSnapshot(saved,options):false},
    tryRestore:flSessionTryRestore,
    retryPending:flSessionRetryPending,
    recoveryStatus:()=>flSessionAutoRestoreToken?'restoring':flSessionAutoRestoreBlocked?'blocked':flSessionPending?'pending':'idle',
    clear:flSessionClear,
    pending:()=>!!flSessionPending,
    whenRestored:()=>flSessionLastRestorePromise,
    replayStatus:()=>flSessionLastReplayStatus
  };
  return true
}
flSessionInstall();
