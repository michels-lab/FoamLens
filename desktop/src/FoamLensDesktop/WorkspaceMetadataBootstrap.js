/* Embedded document-created bootstrap: never execute a mutable AppRoot script. */
(function installFoamLensDurableMetadata(seed,win){
  if(win.top!==win||win.location.origin!=='https://foamlens.local'||win.location.pathname!=='/index.html'||!win.chrome?.webview)return;
  const storage=win.localStorage,proto=win.Storage.prototype,read=proto.getItem,write=proto.setItem,remove=proto.removeItem,clear=proto.clear;
  const keys=Object.keys(seed),states=new Map(),requests=new Map();let sequence=0,failed=false,importing=false,rollbackFailed=false;
  const bridge=win.chrome.webview;
  const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
  const textItems=v=>Array.isArray(v)&&v.every(x=>typeof x==='string');
  const f2Views=new Set(['fvViewport','fcViewport','fcExtra3Viewport','fcExtra4Viewport','fcDifferenceViewport']);
  const f2Axes=new Set(['x','y','w','h','z']),finite=v=>typeof v==='number'&&Number.isFinite(v);
  const f2Shape=(key,v)=>{
    if(key==='foamlens.field.f2.viewheights.v1')
      return v.schema===1&&object(v.heights)&&Object.entries(v.heights).every(([id,h])=>f2Views.has(id)&&finite(h));
    if(key==='foamlens.field.comparison.deck.v1')
      return v.schema===2&&['auto','two','row','floating'].includes(v.mode)&&
        ['individual','compact','balanced','large'].includes(v.height);
    if(key!=='foamlens.field.floating.geometry.v1'||v.schema!==1||!object(v.rects)||
       !Array.isArray(v.minimized)||!v.minimized.every(id=>f2Views.has(id)))return false;
    return Object.entries(v.rects).every(([id,r])=>f2Views.has(id)&&object(r)&&
      Object.keys(r).every(axis=>f2Axes.has(axis)&&finite(r[axis]))&&
      [...f2Axes].every(axis=>finite(r[axis])));
  };
  // Mirror NativeWorkspaceMetadata.ExportPreferencesShape. Only UI choices,
  // never source paths, fields, timestamps or numerical CFD quantities.
  const exportPrefsShape=v=>{
    const exact=(obj,names)=>object(obj)&&Object.keys(obj).length===names.length&&
      names.every(name=>Object.hasOwn(obj,name));
    return exact(v,['schema','video','frames','photo'])&&v.schema===1&&
      exact(v.video,['fps','resolution','format','scale','time','axes'])&&
      exact(v.frames,['dpi','mode'])&&
      exact(v.photo,['longEdge','background','dpi','scale','time','axes','archive'])&&
      ['24','30','60'].includes(v.video.fps)&&
      ['1280x720','1920x1080','2560x1440','3840x2160'].includes(v.video.resolution)&&
      ['auto','mp4','webm','avi'].includes(v.video.format)&&
      ['scale','time','axes'].every(key=>typeof v.video[key]==='boolean')&&
      ['default','300','600'].includes(v.frames.dpi)&&
      ['single','batches'].includes(v.frames.mode)&&
      Number.isSafeInteger(v.photo.longEdge)&&v.photo.longEdge>=2&&v.photo.longEdge<=16384&&
      ['white','black','transparent'].includes(v.photo.background)&&
      ['default','300','600'].includes(v.photo.dpi)&&
      ['scale','time','axes','archive'].every(key=>typeof v.photo[key]==='boolean')
  };
  // Match native WorkspaceShape and the real workspaceRestorePlan. A backup
  // with repeated or dangling identities cannot be restored deterministically.
  const workspaceReferences=v=>{
    const identities=new Set(),seriesKeys=new Set(),nameCounts=new Map(),nameFallbacks=new Set();
    for(const c of v.cases){
      const root=typeof c.rootPath==='string'?c.rootPath:'',name=c.name;
      if(!root.trim()&&!name.trim())return false;
      const identity=root.trim()?'root:'+root:'name:'+name;
      if(identities.has(identity))return false;
      identities.add(identity);
      if(name.trim())nameCounts.set(name,(nameCounts.get(name)||0)+1);
      if(!root.trim())nameFallbacks.add(name);
    }
    if([...nameFallbacks].some(name=>nameCounts.get(name)!==1))return false;
    for(const entry of v.seriesState){
      if(!entry.key.trim()||seriesKeys.has(entry.key))return false;
      seriesKeys.add(entry.key);
    }
    // Empty source lists are valid for a settings-only workspace.
    const active=v.ui.activeContextCaseRoot;
    return active===undefined||active===null||
      typeof active==='string'&&(!active.trim()||identities.has('root:'+active));
  };
  const workspaceShape=v=>object(v.ui)&&object(v.findings)&&object(v.phaseMomentum)&&
    Array.isArray(v.cases)&&v.cases.every(x=>object(x)&&typeof x.name==='string'&&(x.rootPath==null||typeof x.rootPath==='string'))&&
    Array.isArray(v.seriesState)&&v.seriesState.every(x=>object(x)&&typeof x.key==='string')&&
    textItems(v.findings.pinned)&&textItems(v.findings.dismissed)&&
    (!Object.hasOwn(v.phaseMomentum,'mappings')||Array.isArray(v.phaseMomentum.mappings)&&v.phaseMomentum.mappings.every(x=>Array.isArray(x)&&x.length===2&&typeof x[0]==='string'&&object(x[1])))&&
    (!Object.hasOwn(v.phaseMomentum,'userObservations')||Array.isArray(v.phaseMomentum.userObservations)&&v.phaseMomentum.userObservations.every(object))&&workspaceReferences(v);
  const valid=(key,value)=>{
    if(value===null)return true;if(typeof value!=='string'||value.length>4*1024*1024)return false;
    if(['foamlens.granada.g23.analysis-focus.v1','foamlens.analysis.category.v1'].includes(key))return value.length>0&&value.length<=256&&!/[\x00-\x1f\x7f-\x9f]/.test(value);
    if(key==='foamlens.granada.analysis-results-width.v1')return /^[\x09-\x0d ]*[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?[\x09-\x0d ]*$/.test(value)&&Number.isFinite(Number(value))&&Number(value)>=0&&Number(value)<=100000;
    try{const v=JSON.parse(value);if(['foamlens.field.viewport.order.v1','foamlens.material.library.v1'].includes(key))return Array.isArray(v);
      if(!object(v))return false;
      if(key==='foamlens.session.v1')return v.schema===1;
      if(key==='foamlens.scientific.export.preferences.v1')return exportPrefsShape(v);
      if(key==='foamlens.workspace.recovery.v1')return v.format==='FoamLens Workspace'&&v.schemaVersion===2&&workspaceShape(v);
      if(['foamlens.field.f2.viewheights.v1','foamlens.field.comparison.deck.v1','foamlens.field.floating.geometry.v1'].includes(key))return f2Shape(key,v);
      return true
    }catch{return false}
  };
  const notify=()=>win.dispatchEvent(new win.CustomEvent('foamlens-durable-metadata-status'));
  // WebView2 may lose a native reply during renderer teardown or host failure.
  // A timed-out CAS is UNKNOWN, never an assumed failed write: do not replay
  // blindly or overwrite a potentially committed native generation. Preserve
  // both the browser edit and last acknowledged native value for export.
  const nativeReplyDeadlineMs=5000;
  function retireRequest(id,request){
    requests.delete(id);
    if(request.timer!=null&&typeof win.clearTimeout==='function')win.clearTimeout(request.timer)
  }
  function send(key){
    const state=states.get(key);if(!state||state.pending||state.blocked||state.next===undefined)return;
    const value=state.next;state.next=undefined;
    if(state.status==='current'&&state.value===value){
      state.browserConflict=undefined;failed=[...states.values()].some(s=>s.blocked);notify();return
    }
    const id='workspace_metadata_'+(++sequence);state.pending=id;const repair=state.repair===true;state.repair=false;
    const request={key,value,timer:null};requests.set(id,request);
    request.timer=win.setTimeout(()=>{
      if(requests.get(id)!==request)return;
      retireRequest(id,request);
      state.pending=null;state.blocked=true;state.timedOut=true;
      if(typeof value==='string'&&value!==state.value)state.browserConflict=value;
      failed=true;notify()
    },nativeReplyDeadlineMs);
    // Node regression harnesses should not be held alive by a dead bridge.
    request.timer?.unref?.();
    try{bridge.postMessage({type:'workspaceMetadataWrite',requestId:id,key,expected:state.token,value,repair})}
    catch{retireRequest(id,request);state.pending=null;state.blocked=true;failed=true;notify()}
  }
  function queue(key,value){
    const state=states.get(key);if(!state)return;
    if(!valid(key,value)){state.blocked=true;failed=true;notify();return}
    state.next=value;send(key)
  }
  bridge.addEventListener('message',event=>{
    const m=event.data||{},request=requests.get(m.requestId);if(m.type!=='nativeReply'||!request)return;
    retireRequest(m.requestId,request);const state=states.get(request.key);state.pending=null;
    if(!m.ok||m.data?.status!=='current'||typeof m.data?.token!=='string'){state.blocked=true;failed=true;notify();return}
    state.status='current';state.token=m.data.token;state.value=request.value;state.browserConflict=undefined;state.timedOut=false;
    failed=[...states.values()].some(s=>s.blocked);send(request.key);notify()
  });
  for(const key of keys){
    const e=seed[key],state={...e,pending:null,next:undefined,blocked:e.status==='corrupt'||e.status==='unavailable'};states.set(key,state);
    if(state.blocked){failed=true;continue}
    try{
      if(e.status==='current'||e.status==='recovered'){
        if(!valid(key,e.value))throw Error('invalid native metadata');
        // A valid newer browser value may have been written before shutdown
        // acknowledgement. Preserve it separately until the user can export it.
        const browser=read.call(storage,key);
        if(browser!==null&&browser!==e.value&&valid(key,browser)&&e.value!==null){
          state.browserConflict=browser;state.blocked=true;failed=true;continue
        }
        if(e.value===null)remove.call(storage,key);else write.call(storage,key,e.value);
        if(e.status==='recovered')queue(key,e.value);
      }else if(e.status==='missing'){
        const value=read.call(storage,key);if(value!==null&&valid(key,value))queue(key,value);
        else if(value!==null){state.blocked=true;failed=true}
      }else{state.blocked=true;failed=true}
    }catch{state.blocked=true;failed=true}
  }
  // Explicit removal is a durable tombstone. A cache/profile clear is not.
  proto.setItem=function(key,value){const owned=this===storage&&states.has(String(key));if(owned&&(importing||rollbackFailed||win.FoamLensMetadataReloading))return;
    // Validate BEFORE touching WebView2. A rejected scientific/workspace
    // snapshot must not replace the last known-good browser generation or
    // poison an otherwise healthy native store.
    if(owned&&!valid(String(key),String(value)))throw new TypeError('Invalid FoamLens durable metadata. Original workspace preserved.');
    try{write.call(this,key,value)}catch(e){if(owned){failed=true;notify()}throw e}if(owned)queue(String(key),String(value))};
  proto.removeItem=function(key){if(this===storage&&states.has(String(key))&&(importing||rollbackFailed||win.FoamLensMetadataReloading))return;remove.call(this,key);if(this===storage&&states.has(String(key)))queue(String(key),null)};
  // Clearing disposable browser cache is never a durable tombstone.
  // Retain the exact active browser generation, including pending CAS writes,
  // and do not preserve unrelated cache keys or copy original OpenFOAM files.
  proto.clear=function(){
    if(this!==storage)return clear.call(this);
    if(importing||rollbackFailed||win.FoamLensMetadataReloading)return;
    const owned=keys.flatMap(key=>{const v=read.call(storage,key);return v===null?[]:[[key,v]]});
    clear.call(this);
    try{
      for(const [key,value] of owned)write.call(storage,key,value)
    }catch(error){
      // The clear already ran. If restoring key B fails, browser copies of
      // C..Z have also disappeared. Keep the WHOLE original snapshot in a
      // separate exportable generation, not only the first failed key.
      for(const [key,value] of owned){
        const state=states.get(key);
        if(state.cleanupOriginal===undefined)state.cleanupOriginal=value
      }
      rollbackFailed=true;failed=true;notify();throw error
    }
  };
  win.FoamLensDurableMetadata={
    validValue:(key,value)=>states.has(key)&&valid(key,value),
    status:()=>({failed:failed||rollbackFailed,rollbackFailed,waiting:importing||requests.size>0||[...states.values()].some(s=>s.next!==undefined&&!s.blocked),recovered:keys.filter(k=>seed[k].status==='recovered').length,blocked:keys.filter(k=>states.get(k).blocked).length,conflicts:keys.filter(k=>states.get(k).browserConflict!==undefined).length,timedOut:keys.filter(k=>states.get(k).timedOut===true).length}),
    flush:async()=>{for(let i=0;i<100;i++){
      if(!requests.size&&!importing&&!rollbackFailed&&![...states.values()].some(s=>s.pending||s.next!==undefined))return !failed;
      await new Promise(r=>win.setTimeout(r,25))
    }return false},
    // Each backup generation is independently selectable. Never infer a
    // deletion from a missing key or silently prefer browser over native.
    previewBackup:(payload,generation='values')=>{
      if(!object(payload)||payload.format!=='FoamLens Local Metadata'||payload.schemaVersion!==1||
        !['values','verifiedNativeValues','unacknowledgedBrowserValues','preImportBrowserValues','preCleanupBrowserValues'].includes(generation)||!object(payload[generation]))
        throw Error('Invalid FoamLens metadata backup generation.');
      const entries=Object.entries(payload[generation]);
      if(!entries.length||entries.some(([k,v])=>!states.has(k)||typeof v!=='string'||!valid(k,v)))
        throw Error('Unsupported or invalid metadata backup values.');
      return entries.map(([key,value])=>{
        const state=states.get(key),browser=read.call(storage,key);
        return {key,browser:browser===value?'same':browser===null?'missing':'different',
          native:state.status==='current'||state.status==='recovered'?(state.value===value?'same':state.value===null?'deleted':'different'):state.status,
          blocked:state.blocked,repair:state.status==='corrupt'};
      });
    },
    importBackup:async(payload,generation='values')=>{
      win.FoamLensDurableMetadata.previewBackup(payload,generation);
      const entries=Object.entries(payload[generation]);
      if(importing||rollbackFailed||requests.size||entries.some(([k])=>{const s=states.get(k);return s.blocked&&!['corrupt','missing'].includes(s.status)&&s.browserConflict===undefined}))
        throw Error('Metadata store is busy or blocked. Export current metadata and reopen before importing.');
      importing=true;notify();
      try{
        // Check browser quota and roll back before native publication.
        const previous=entries.map(([k])=>[k,read.call(storage,k)]);
        try{for(const [k,v] of entries)write.call(storage,k,v)}
        catch(error){
          for(const [k,v] of previous){try{if(v===null)remove.call(storage,k);else write.call(storage,k,v)}catch{const state=states.get(k);state.blocked=true;state.rollbackOriginal=v;rollbackFailed=true;failed=true}}
          // A failed rollback is a partial browser transaction, never a normal
          // validation error. Keep the prior values exportable and suppress saves.
          if(rollbackFailed)return false;
          throw error
        }
        for(const [k,v] of entries){
          const state=states.get(k);
          if(state.blocked){state.repair=state.status==='corrupt';state.blocked=false}
          queue(k,v)
        }
        // Independent conflicts in omitted keys must not misreport an
        // acknowledged selected-generation import as failed. Conversely a
        // timeout or rejected CAS can never claim success for that generation.
        for(let i=0;i<100;i++){
          if(entries.every(([k])=>!states.get(k).pending)){
            return entries.every(([k,v])=>{const s=states.get(k);return !s.blocked&&s.status==='current'&&s.value===v&&s.next===undefined})
          }
          await new Promise(resolve=>win.setTimeout(resolve,25))
        }
        return false
      }finally{importing=false;notify()}
    },
    backup:()=>({format:'FoamLens Local Metadata',schemaVersion:1,
      values:Object.fromEntries(keys.flatMap(key=>{const value=read.call(storage,key);return value!==null&&valid(key,value)?[[key,value]]:[]})),
      verifiedNativeValues:Object.fromEntries(keys.flatMap(key=>{const s=states.get(key);return s.token&&s.value!==null&&valid(key,s.value)?[[key,s.value]]:[]})),
      unacknowledgedBrowserValues:Object.fromEntries(keys.flatMap(key=>{
        const s=states.get(key),browser=read.call(storage,key);
        // Keep the original conflicting generation even if later local UI
        // writes changed the browser value. The live copy is in values.
        const value=s.browserConflict!==undefined?s.browserConflict:s.rollbackOriginal!==undefined?s.rollbackOriginal:browser!==s.value?browser:null;
        return value!==null&&valid(key,value)?[[key,value]]:[]
      })),
      // A failed rollback can have FOUR distinct generations. Preserve the
      // pre-import browser value separately; absence is audit evidence only.
      preImportBrowserValues:Object.fromEntries(keys.flatMap(key=>{const value=states.get(key).rollbackOriginal;return typeof value==='string'&&valid(key,value)?[[key,value]]:[]})),
      preImportBrowserMissingKeys:keys.filter(key=>states.get(key).rollbackOriginal===null),
      // A failed localStorage.clear() restoration must not erase later keys:
      // include every original browser-owned value, even if it is absent now.
      preCleanupBrowserValues:Object.fromEntries(keys.flatMap(key=>{const value=states.get(key).cleanupOriginal;return typeof value==='string'&&valid(key,value)?[[key,value]]:[]})),
      unacknowledgedBrowserMissingKeys:keys.filter(key=>{
        const s=states.get(key);
        return s.token&&s.value!==null&&read.call(storage,key)===null
      })
    })
  };
})
