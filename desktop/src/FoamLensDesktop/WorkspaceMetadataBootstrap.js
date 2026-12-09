/* Embedded document-created bootstrap: never execute a mutable AppRoot script. */
(function installFoamLensDurableMetadata(seed,win){
  if(win.top!==win||win.location.origin!=='https://foamlens.local'||win.location.pathname!=='/index.html'||!win.chrome?.webview)return;
  const storage=win.localStorage,proto=win.Storage.prototype,read=proto.getItem,write=proto.setItem,remove=proto.removeItem;
  const keys=Object.keys(seed),states=new Map(),requests=new Map();let sequence=0,failed=false;
  const bridge=win.chrome.webview;
  const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
  const textItems=v=>Array.isArray(v)&&v.every(x=>typeof x==='string');
  const workspaceShape=v=>object(v.ui)&&object(v.findings)&&object(v.phaseMomentum)&&
    Array.isArray(v.cases)&&v.cases.every(x=>object(x)&&typeof x.name==='string'&&(x.rootPath==null||typeof x.rootPath==='string'))&&
    Array.isArray(v.seriesState)&&v.seriesState.every(x=>object(x)&&typeof x.key==='string')&&
    textItems(v.findings.pinned)&&textItems(v.findings.dismissed)&&
    (!Object.hasOwn(v.phaseMomentum,'mappings')||Array.isArray(v.phaseMomentum.mappings)&&v.phaseMomentum.mappings.every(x=>Array.isArray(x)&&x.length===2&&typeof x[0]==='string'&&object(x[1])))&&
    (!Object.hasOwn(v.phaseMomentum,'userObservations')||Array.isArray(v.phaseMomentum.userObservations)&&v.phaseMomentum.userObservations.every(object));
  const valid=(key,value)=>{
    if(value===null)return true;if(typeof value!=='string'||value.length>4*1024*1024)return false;
    if(['foamlens.granada.g23.analysis-focus.v1','foamlens.analysis.category.v1'].includes(key))return value.length>0&&value.length<=256&&!/[\x00-\x1f\x7f]/.test(value);
    if(key==='foamlens.granada.analysis-results-width.v1')return value.trim()!==''&&Number.isFinite(Number(value))&&Number(value)>=0&&Number(value)<=100000;
    try{const v=JSON.parse(value);if(['foamlens.field.viewport.order.v1','foamlens.material.library.v1'].includes(key))return Array.isArray(v);
      if(!object(v))return false;
      if(key==='foamlens.session.v1')return v.schema===1;
      if(key==='foamlens.workspace.recovery.v1')return v.format==='FoamLens Workspace'&&v.schemaVersion===2&&workspaceShape(v);
      return true
    }catch{return false}
  };
  const notify=()=>win.dispatchEvent(new win.CustomEvent('foamlens-durable-metadata-status'));
  function send(key){
    const state=states.get(key);if(!state||state.pending||state.blocked||state.next===undefined)return;
    const value=state.next;state.next=undefined;
    if(state.status==='current'&&state.value===value){
      state.browserConflict=undefined;failed=[...states.values()].some(s=>s.blocked);notify();return
    }
    const id='workspace_metadata_'+(++sequence);state.pending=id;const repair=state.repair===true;state.repair=false;requests.set(id,{key,value});
    try{bridge.postMessage({type:'workspaceMetadataWrite',requestId:id,key,expected:state.token,value,repair})}
    catch{requests.delete(id);state.pending=null;state.blocked=true;failed=true;notify()}
  }
  function queue(key,value){
    const state=states.get(key);if(!state)return;
    if(!valid(key,value)){state.blocked=true;failed=true;notify();return}
    state.next=value;send(key)
  }
  bridge.addEventListener('message',event=>{
    const m=event.data||{},request=requests.get(m.requestId);if(m.type!=='nativeReply'||!request)return;
    requests.delete(m.requestId);const state=states.get(request.key);state.pending=null;
    if(!m.ok||m.data?.status!=='current'||typeof m.data?.token!=='string'){state.blocked=true;failed=true;notify();return}
    state.status='current';state.token=m.data.token;state.value=request.value;state.browserConflict=undefined;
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
  proto.setItem=function(key,value){const owned=this===storage&&states.has(String(key));if(owned&&win.FoamLensMetadataReloading)return;
    try{write.call(this,key,value)}catch(e){if(owned){failed=true;notify()}throw e}if(owned)queue(String(key),String(value))};
  proto.removeItem=function(key){if(this===storage&&states.has(String(key))&&win.FoamLensMetadataReloading)return;remove.call(this,key);if(this===storage&&states.has(String(key)))queue(String(key),null)};
  win.FoamLensDurableMetadata={
    status:()=>({failed,waiting:requests.size>0||[...states.values()].some(s=>s.next!==undefined&&!s.blocked),recovered:keys.filter(k=>seed[k].status==='recovered').length,blocked:keys.filter(k=>states.get(k).blocked).length,conflicts:keys.filter(k=>states.get(k).browserConflict!==undefined).length}),
    flush:async()=>{for(let i=0;i<100;i++){if(!requests.size)return !failed;await new Promise(r=>win.setTimeout(r,25))}return false},
    // Import only an explicit, fully validated metadata backup. Missing keys are
    // not deletion requests; corrupt native generations cannot be overwritten.
    importBackup:async(payload)=>{
      if(!object(payload)||payload.format!=='FoamLens Local Metadata'||payload.schemaVersion!==1||!object(payload.values))throw Error('Invalid FoamLens metadata backup.');
      const entries=Object.entries(payload.values);
      if(!entries.length||entries.some(([k,v])=>!states.has(k)||typeof v!=='string'||!valid(k,v)))throw Error('Unsupported or invalid metadata backup values.');
      if(requests.size||entries.some(([k])=>{const s=states.get(k);return s.blocked&&!['corrupt','missing'].includes(s.status)&&s.browserConflict===undefined}))
        throw Error('Metadata store is busy or blocked. Export current metadata and reopen before importing.');
      // Check total browser quota with rollback if a setItem fails, before any
      // native message is posted. Acknowledgements are per key, not a batch commit.
      const previous=entries.map(([k])=>[k,read.call(storage,k)]);
      try{for(const [k,v] of entries)write.call(storage,k,v)}
      catch(error){for(const [k,v] of previous){try{if(v===null)remove.call(storage,k);else write.call(storage,k,v)}catch{}}throw error}
      for(const [k,v] of entries){
        const state=states.get(k);
        // Explicitly chosen backup may resolve a browser conflict or repair
        // double corruption. Native CAS and repair status still checked.
        if(state.blocked){state.repair=state.status==='corrupt';state.blocked=false}
        queue(k,v)
      }
      return win.FoamLensDurableMetadata.flush()
    },
    backup:()=>({format:'FoamLens Local Metadata',schemaVersion:1,values:Object.fromEntries(keys.flatMap(key=>{const value=read.call(storage,key);return value!==null&&valid(key,value)?[[key,value]]:[]})),verifiedNativeValues:Object.fromEntries(keys.filter(k=>states.get(k).token&&states.get(k).value!==null).map(k=>[k,states.get(k).value])),unacknowledgedBrowserValues:Object.fromEntries(keys.filter(k=>states.get(k).browserConflict!==undefined).map(k=>[k,states.get(k).browserConflict]))})
  };
})
