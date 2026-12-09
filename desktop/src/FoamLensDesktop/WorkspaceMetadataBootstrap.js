/* Embedded document-created bootstrap: never execute a mutable AppRoot script. */
(function installFoamLensDurableMetadata(seed,win){
  if(win.top!==win||win.location.origin!=='https://foamlens.local'||win.location.pathname!=='/index.html'||!win.chrome?.webview)return;
  const storage=win.localStorage,proto=win.Storage.prototype,read=proto.getItem,write=proto.setItem,remove=proto.removeItem;
  const keys=Object.keys(seed),states=new Map(),requests=new Map();let sequence=0,failed=false;
  const bridge=win.chrome.webview;
  const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
  const valid=(key,value)=>{
    if(value===null)return true;if(typeof value!=='string'||value.length>4*1024*1024)return false;
    if(['foamlens.granada.g23.analysis-focus.v1','foamlens.analysis.category.v1'].includes(key))return value.length>0&&value.length<=256&&!/[\x00-\x1f\x7f]/.test(value);
    if(key==='foamlens.granada.analysis-results-width.v1')return value.trim()!==''&&Number.isFinite(Number(value))&&Number(value)>=0&&Number(value)<=100000;
    try{const v=JSON.parse(value);if(['foamlens.field.viewport.order.v1','foamlens.material.library.v1'].includes(key))return Array.isArray(v);
      if(!object(v))return false;
      if(key==='foamlens.session.v1')return v.schema===1;
      if(key==='foamlens.workspace.recovery.v1')return v.format==='FoamLens Workspace'&&v.schemaVersion===2&&Array.isArray(v.cases)&&Array.isArray(v.seriesState)&&object(v.ui)&&object(v.findings)&&object(v.phaseMomentum);
      return true
    }catch{return false}
  };
  const notify=()=>win.dispatchEvent(new win.CustomEvent('foamlens-durable-metadata-status'));
  function send(key){
    const state=states.get(key);if(!state||state.pending||state.blocked||state.next===undefined)return;
    const value=state.next;state.next=undefined;
    if(state.status==='current'&&state.value===value){notify();return}
    const id='workspace_metadata_'+(++sequence);state.pending=id;requests.set(id,{key,value});
    try{bridge.postMessage({type:'workspaceMetadataWrite',requestId:id,key,expected:state.token,value})}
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
    state.status='current';state.token=m.data.token;state.value=request.value;send(request.key);notify()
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
        if(browser!==null&&browser!==e.value&&valid(key,browser))state.browserConflict=browser;
        if(e.value===null)remove.call(storage,key);else write.call(storage,key,e.value);
        if(e.status==='recovered')queue(key,e.value);
      }else if(e.status==='missing'){
        const value=read.call(storage,key);if(value!==null&&valid(key,value))queue(key,value);
        else if(value!==null){state.blocked=true;failed=true}
      }else{state.blocked=true;failed=true}
    }catch{state.blocked=true;failed=true}
  }
  // Explicit removal is a durable tombstone. A cache/profile clear is not.
  proto.setItem=function(key,value){write.call(this,key,value);if(this===storage&&states.has(String(key)))queue(String(key),String(value))};
  proto.removeItem=function(key){remove.call(this,key);if(this===storage&&states.has(String(key)))queue(String(key),null)};
  win.FoamLensDurableMetadata={
    status:()=>({failed,waiting:requests.size>0||[...states.values()].some(s=>s.next!==undefined&&!s.blocked),recovered:keys.filter(k=>seed[k].status==='recovered').length,blocked:keys.filter(k=>states.get(k).blocked).length,conflicts:keys.filter(k=>states.get(k).browserConflict!==undefined).length}),
    flush:async()=>{for(let i=0;i<100;i++){if(!requests.size)return !failed;await new Promise(r=>win.setTimeout(r,25))}return false},
    backup:()=>({format:'FoamLens Local Metadata',schemaVersion:1,values:Object.fromEntries(keys.flatMap(key=>{const value=read.call(storage,key);return value!==null&&valid(key,value)?[[key,value]]:[]})),unacknowledgedBrowserValues:Object.fromEntries(keys.filter(k=>states.get(k).browserConflict!==undefined).map(k=>[k,states.get(k).browserConflict]))})
  };
})
