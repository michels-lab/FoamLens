/* FoamLens Desktop v1.4.1 — synchronized side-by-side 3D case comparison. */

/* FOAMLENS_FIELD_COMPARE_CORE_START */
function fcPhysicalNumber(value){
  // OpenFOAM zero is real; absent, blank and boolean data must never become zero.
  if(typeof value==='number')return Number.isFinite(value)?value:NaN;
  if(typeof value!=='string'||!value.trim()||!(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/).test(value.trim()))return NaN;
  const number=Number(value);return Number.isFinite(number)?number:NaN
}
function fcCloseTime(a,b){
  a=fcPhysicalNumber(a);b=fcPhysicalNumber(b);if(!Number.isFinite(a)||!Number.isFinite(b))return false;
  return Math.abs(a-b)<=Math.max(1e-10,Math.max(Math.abs(a),Math.abs(b),1)*1e-9)
}
function fcNearestTime(values,target){
  const a=[...new Set((values||[]).map(fcPhysicalNumber).filter(Number.isFinite))].sort((x,y)=>x-y),t=fcPhysicalNumber(target);if(!a.length||!Number.isFinite(t))return NaN;
  let best=a[0],d=Math.abs(best-t);for(let i=1;i<a.length;i++){const nd=Math.abs(a[i]-t);if(nd<d){best=a[i];d=nd}}return best
}
function fcTimeBracket(values,target){
  const a=[...new Set((values||[]).map(fcPhysicalNumber).filter(Number.isFinite))].sort((x,y)=>x-y),t=fcPhysicalNumber(target);if(!a.length||!Number.isFinite(t))return{ok:false,lower:NaN,upper:NaN,weight:NaN,exact:false};
  const near=fcNearestTime(a,t);if(fcCloseTime(near,t))return{ok:true,lower:near,upper:near,weight:0,exact:true};
  if(t<a[0]||t>a.at(-1))return{ok:false,lower:a[0],upper:a.at(-1),weight:NaN,exact:false};
  let hi=1;while(hi<a.length&&a[hi]<t)hi++;const lo=Math.max(0,hi-1),lower=a[lo],upper=a[Math.min(hi,a.length-1)],span=upper-lower;
  return span>0?{ok:true,lower,upper,weight:(t-lower)/span,exact:false}:{ok:false,lower,upper,weight:NaN,exact:false}
}
function fcResolveTime(values,target,mode='nearest'){
  // Never silently reinterpret an unsupported synchronization policy as nearest.
  if(!['nearest','exact','interpolate'].includes(mode))return{ok:false,time:NaN,delta:NaN,exact:false,interpolated:false,reason:'unsupported-sync-mode'};
  const t=fcPhysicalNumber(target),near=fcNearestTime(values,t);if(!Number.isFinite(near))return{ok:false,time:NaN,delta:NaN,exact:false,interpolated:false};
  const exact=fcCloseTime(near,t);
  if(mode==='exact')return exact?{ok:true,time:near,delta:near-t,exact:true,interpolated:false}:{ok:false,time:near,delta:near-t,exact:false,interpolated:false};
  if(mode==='interpolate'){
    const b=fcTimeBracket(values,t);if(!b.ok)return{ok:false,time:t,delta:NaN,exact:false,interpolated:false,lowerTime:b.lower,upperTime:b.upper};
    if(b.exact)return{ok:true,time:b.lower,delta:b.lower-t,exact:true,interpolated:false,lowerTime:b.lower,upperTime:b.upper,weight:0};
    return{ok:true,time:t,delta:0,exact:false,interpolated:true,lowerTime:b.lower,upperTime:b.upper,weight:b.weight}
  }
  return{ok:true,time:near,delta:near-t,exact,interpolated:false}
}
function fcInterpolateValues(a,b,weight){
  // A truncated interpolation cannot represent the original OpenFOAM field.
  // Caller must explicitly reject incompatible source arrays, not infer missing cells.
  if(!a||!b||!Number.isSafeInteger(a.length)||a.length!==b.length)return[];
  const n=a.length,rawWeight=fcPhysicalNumber(weight),w=Math.max(0,Math.min(1,rawWeight)),out=new Array(n);
  for(let i=0;i<n;i++){const x=fcPhysicalNumber(a[i]),y=fcPhysicalNumber(b[i]);out[i]=Number.isFinite(rawWeight)&&rawWeight>=0&&rawWeight<=1&&Number.isFinite(x)&&Number.isFinite(y)?x+(y-x)*w:NaN}
  return out
}
function fcSharedRange(a,b){
  const valid=x=>x&&Number.isFinite(fcPhysicalNumber(x.min))&&Number.isFinite(fcPhysicalNumber(x.max))&&fcPhysicalNumber(x.min)<=fcPhysicalNumber(x.max);
  if(!valid(a)&&!valid(b))return{valid:false,min:NaN,max:NaN};
  if(!valid(a))return{valid:true,min:fcPhysicalNumber(b.min),max:fcPhysicalNumber(b.max)};
  if(!valid(b))return{valid:true,min:fcPhysicalNumber(a.min),max:fcPhysicalNumber(a.max)};
  return{valid:true,min:Math.min(fcPhysicalNumber(a.min),fcPhysicalNumber(b.min)),max:Math.max(fcPhysicalNumber(a.max),fcPhysicalNumber(b.max))}
}
function fcMeshDiag(mesh){
  const lo=mesh?.boundsMin||[0,0,0],hi=mesh?.boundsMax||[1,1,1];return Math.hypot(Number(hi[0])-Number(lo[0]),Number(hi[1])-Number(lo[1]),Number(hi[2])-Number(lo[2]))||1
}
function fcSyncedCamera(primaryCamera,primaryMesh,compareMesh){
  const lo=compareMesh?.boundsMin||[0,0,0],hi=compareMesh?.boundsMax||[1,1,1],target=lo.map((v,i)=>(Number(v)+Number(hi[i]))/2),pdiag=fcMeshDiag(primaryMesh),cdiag=fcMeshDiag(compareMesh),ratio=Math.max(.05,Number(primaryCamera?.distance)||pdiag)/pdiag;
  // Preserve A's physical projection in the linked B/C/D cameras. Losing this
  // property used to force perspective on the compare panes even when A was
  // set to orthographic and the numeric XYZ label claimed otherwise.
  return{yaw:Number(primaryCamera?.yaw)||0,pitch:Number(primaryCamera?.pitch)||0,
    distance:cdiag*ratio,target,
    projection:primaryCamera?.projection==='perspective'?'perspective':'orthographic'}
}

function fcArrayEqualNumeric(a,b,tol=0){
  // Missing topology on BOTH source meshes cannot establish equivalence.
  if(a==null||b==null||!Number.isSafeInteger(a.length)||!Number.isSafeInteger(b.length))return false;
  if(a.length!==b.length)return false;
  for(let i=0;i<(a?.length||0);i++){const x=fcPhysicalNumber(a[i]),y=fcPhysicalNumber(b[i]);if(!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x-y)>tol)return false}
  return true
}
function fcMeshesEquivalent(a,b){
  if(!a||!b)return{ok:false,reason:'missing-mesh'};
  for(const k of ['pointCount','faceCount','cellCount','internalFaceCount','boundaryFaceCount'])if(Number(a[k])!==Number(b[k]))return{ok:false,reason:k+'-mismatch'};
  const diag=Math.max(fcMeshDiag(a),fcMeshDiag(b),1),tol=diag*1e-9;
  if(!fcArrayEqualNumeric(a.points,b.points,tol))return{ok:false,reason:'point-geometry-mismatch'};
  if(!fcArrayEqualNumeric(a.faceOffsets,b.faceOffsets,0))return{ok:false,reason:'face-offset-mismatch'};
  if(!fcArrayEqualNumeric(a.facePoints,b.facePoints,0))return{ok:false,reason:'face-connectivity-mismatch'};
  if(!fcArrayEqualNumeric(a.owners,b.owners,0))return{ok:false,reason:'owner-mismatch'};
  if(!fcArrayEqualNumeric(a.neighbours,b.neighbours,0))return{ok:false,reason:'neighbour-mismatch'};
  return{ok:true,reason:'equivalent'}
}
function fcDifferenceValues(primary,compare,mode='signed',epsilon=1e-12){
  // No scientific difference is defined by silently trimming missing cells.
  // Both genuine OpenFOAM source fields must contain the same number of values.
  if(!primary||!compare||!Number.isSafeInteger(primary.length)||primary.length!==compare.length)return[];
  const n=primary.length,out=new Array(n),eps=Math.max(Number.EPSILON,Math.abs(Number(epsilon)||1e-12));
  for(let i=0;i<n;i++){const a=fcPhysicalNumber(primary[i]),b=fcPhysicalNumber(compare[i]);if(!Number.isFinite(a)||!Number.isFinite(b)){out[i]=NaN;continue}const d=a-b;out[i]=mode==='absolute'?Math.abs(d):mode==='percent'?100*d/Math.max(Math.abs(a),eps):d}
  return out
}
// O(N) streaming statistics: do not materialize duplicate, million-cell
// arrays or spread original OpenFOAM values into V8's argument stack.
function fcDifferenceStats(values){
  let count=0,sum=0,max=0,maxAbs=0;
  for(const original of values||[]){
    const value=fcPhysicalNumber(original);
    if(!Number.isFinite(value))continue;
    count++;sum+=value;
    if(value>max)max=value;
    const abs=Math.abs(value);if(abs>maxAbs)maxAbs=abs
  }
  return{count,mean:count?sum/count:NaN,max,maxAbs}
}
function fcDifferenceRange(values,mode='signed'){
  const stats=fcDifferenceStats(values);
  if(!stats.count)return{valid:false,min:NaN,max:NaN,mean:NaN,count:0};
  if(mode==='absolute')return{valid:true,min:0,max:stats.max||1,mean:stats.mean,count:stats.count};
  const span=stats.maxAbs||1;
  return{valid:true,min:-span,max:span,mean:stats.mean,count:stats.count}
}
function fcSymmetricDifferenceRange(values){
  const stats=fcDifferenceStats(values);
  if(!stats.count)return{valid:false,min:NaN,max:NaN,mean:NaN,count:0};
  const span=stats.maxAbs||1;
  return{valid:true,min:-span,max:span,mean:stats.mean,count:stats.count}
}
/* FOAMLENS_FIELD_COMPARE_CORE_END */

async function fcLoadSynchronizedData(c,g,region,target,component,mode=fcMode(),options={}){
  const sync=fcResolveTime(g?.times||[],target,mode);if(!sync.ok)return{ok:false,sync};
  if(!sync.interpolated){
    const data=await fvLoadFrameData(c,g,region,sync.time,component,options);return{ok:true,...data,sync,sourceTimes:[sync.time]}
  }
  const [a,b]=await Promise.all([
    fvLoadFrameData(c,g,region,sync.lowerTime,component,options),
    fvLoadFrameData(c,g,region,sync.upperTime,component,options)
  ]);
  if(String(a.storage)!==String(b.storage))throw new Error(fcUi('Interpolation unavailable: field association changes between bracketing frames.','Interpolación no disponible: la asociación del campo cambia entre los frames vecinos.'));
  if(String(a.parsed?.dimensions||'')!==String(b.parsed?.dimensions||''))throw new Error(fcUi('Interpolation unavailable: dimensions change between bracketing frames.','Interpolación no disponible: las dimensiones cambian entre los frames vecinos.'));
  const compat=fcMeshesEquivalent(a.mesh,b.mesh);if(!compat.ok)throw new Error(fcUi('Interpolation unavailable because the mesh changes between bracketing frames: ','Interpolación no disponible porque la malla cambia entre los frames vecinos: ')+compat.reason);
  if((a.fieldValues?.length||0)!==(b.fieldValues?.length||0))throw new Error(fcUi('Interpolation unavailable: field sizes differ between bracketing frames.','Interpolación no disponible: los tamaños del campo difieren entre los frames vecinos.'));
  const fieldValues=fcInterpolateValues(a.fieldValues,b.fieldValues,sync.weight),range=fvFiniteRange(fieldValues);
  if(!range.valid)throw new Error(fcUi('Interpolated field contains no finite values.','El campo interpolado no contiene valores finitos.'));
  return{ok:true,...a,fieldValues,range,sync,sourceTimes:[sync.lowerTime,sync.upperTime],interpolated:true}
}
function fcSyncText(sync){
  if(!sync)return'—';
  if(sync.ok!==true||!Number.isFinite(fcPhysicalNumber(sync.time))||
    (sync.interpolated&&(!Number.isFinite(fcPhysicalNumber(sync.lowerTime))||!Number.isFinite(fcPhysicalNumber(sync.upperTime)))))
    return fcUi('Not synchronized','Sin sincronizar');
  if(sync.exact)return fcUi('Exact','Exacto');
  if(sync.interpolated)return fcUi('Interpolated','Interpolado')+' '+fcFmt(sync.lowerTime)+'↔'+fcFmt(sync.upperTime)+' s';
  return fcUi('Nearest','Más cercano')+(Number.isFinite(fcPhysicalNumber(sync.delta))?' · Δt='+(sync.delta>=0?'+':'')+fcFmt(sync.delta)+' s':'')
}
const fcState={
  enabled:false,caseId:null,region:'',fieldName:'',component:'value',fieldStorage:'volume',mesh:null,renderer:null,fieldValues:null,fieldParsed:null,time:NaN,delta:NaN,range:null,lockedRange:null,videoRangeOverride:null,
  spatialHash:null,vectorValues:null,vectorLoadSeq:0,vectorSource:'',streamlines:[],probe:null,differenceValues:null,differenceRange:null,differenceSource:null,differenceRenderer:null,seq:0,lastError:'',camera:null,visual:null,sync:null
};
function fcUi(en,es){try{return flUi(en,es)}catch{return en}}
function fcPrimaryPhysicalTime(){return fcPhysicalNumber(fvState?.time)}
function fcEsc(v){
  // Original OpenFOAM case/field labels are external inputs. A missing host
  // escaper must not turn the independent view toolbar into HTML injection.
  try{if(typeof fvEsc==='function')return fvEsc(v)}catch{}
  return String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')
}
function fcFmt(v){try{return fvFmt(v)}catch{return Number.isFinite(Number(v))?String(v):'—'}}
function fcCloneCamera(camera){
  const c=camera||fvState.camera||{};
  return{yaw:Number(c.yaw)||0,pitch:Number(c.pitch)||0,
    distance:Math.max(1e-10,Number(c.distance)||1),
    target:Array.isArray(c.target)?c.target.map(Number):[0,0,0],
    projection:c.projection==='perspective'?'perspective':'orthographic'}
}
function fcCameraLinkRequested(){return document.getElementById('fcLinkCameras')?.checked!==false}
function fcCamerasLinked(){return fcCameraLinkRequested()&&!!fvState?.mesh&&fcValidFitMesh(fvState.mesh)}
function fcVisualsSynced(){return document.getElementById('fcSyncVisuals')?.checked!==false}
function fcTimeLinkRequested(){return document.getElementById('fcLinkTimes')?.checked!==false}
function fcTimesLinked(){return fcTimeLinkRequested()&&!!fvState?.mesh&&!!fvState?.fieldValues&&Number.isFinite(fcPrimaryPhysicalTime())}
function fcLinkFallbackNotice(){
  const node=document.getElementById('fcLinkFallbackNotice');if(!node)return;
  const time=fcTimeLinkRequested()&&!fcTimesLinked(),camera=fcCameraLinkRequested()&&!fcCamerasLinked();
  node.hidden=!fcState.enabled||!(time||camera);
  const message=[time?fcUi('A has no valid physical time; B–D use their own saved times.','A no tiene tiempo físico válido; B–D usan sus propios tiempos guardados.'):'',camera?fcUi('A has no valid mesh; B–D use their own fitted cameras.','A no tiene malla válida; B–D usan sus propias cámaras ajustadas.'):''].filter(Boolean).join(' ');
  if(node.textContent!==message)node.textContent=message
}
// Independent time targets are always actual timestamps in the selected
// OpenFOAM case/region/field catalog, never synthetic frame indices.
function fcIndependentTimeSource(state){
  if(!state)return{key:'',times:[]};
  const b=state===fcState,c=b?fcCase():fcExtraCase(state),
    region=b?fcRegion():fcExtraRegion(state),
    field=b?fcCurrentFieldName():fcExtraField(state),
    association=b?(typeof fcCurrentFieldStorage==='function'?fcCurrentFieldStorage():''):(typeof fcExtraFieldStorage==='function'?fcExtraFieldStorage(state):''),
    group=c&&field?fcFieldFor(c,region,field,association):null,
    times=[...new Set((group?.times||[]).map(fcPhysicalNumber)
      .filter(Number.isFinite))].sort((a,b)=>a-b);
  return{key:c?String(c.id)+'|'+region+'|'+field+(association?'|'+association:''):'',times}
}
function fcIndependentTimeTarget(state){
  if(fcTimesLinked())return fcPrimaryPhysicalTime();
  const source=fcIndependentTimeSource(state),times=source.times;
  if(!times.length)return NaN;
  if(state.timeSource!==source.key||!times.includes(state.timeTarget)){
    const prior=state.timeSource===source.key&&Number.isFinite(state.timeTarget)?
      state.timeTarget:Number.isFinite(state.time)?state.time:fcPrimaryPhysicalTime(),
      target=Number.isFinite(prior)?prior:times[0];
    state.timeTarget=times.reduce((best,t)=>
      Math.abs(t-target)<Math.abs(best-target)?t:best,times[0]);
    state.timeSource=source.key
  }
  return state.timeTarget
}
function fcSyncIndependentTimePicker(bar){
  const picker=bar?.querySelector?.('[data-fc-independent-time]');
  if(!picker)return;
  const view=bar.dataset.fcToolbar,
    state=view==='B'?fcState:fcExtraViews.find(s=>s.id===Number(view));
  const holder=picker.closest('.fcViewTimePicker');
  if(holder)holder.hidden=fcTimesLinked();
  if(!state||fcTimesLinked())return;
  const source=fcIndependentTimeSource(state),target=fcIndependentTimeTarget(state),
    signature=source.key+'|'+source.times.join(',');
  if(picker.dataset.fcTimeOptions!==signature){
    picker.innerHTML=source.times.map(t=>
      '<option value="'+fcEsc(String(t))+'">'+fcEsc(fcFmt(t))+' s</option>').join('')||
      '<option value="">—</option>';
    picker.dataset.fcTimeOptions=signature
  }
  if(Number.isFinite(target))picker.value=String(target);
  picker.disabled=!source.times.length;
  picker.setAttribute('aria-label',fcUi('Physical time for view','Tiempo físico de vista')+' '+
    (view==='B'?'B':String.fromCharCode(64+Number(view))))
}
function fcSetIndependentTime(view,value){
  // Blank selector values, null, booleans and JavaScript 0x/0b literals are
  // NOT measured physical t=0. Preserve explicit decimal/scientific times.
  const target=fcPhysicalNumber(value);
  if(fcTimesLinked()||!Number.isFinite(target))return false;
  const state=view==='B'?fcState:fcExtraViews.find(s=>s.id===Number(view));
  if(!state||!fcState.enabled)return false;
  const source=fcIndependentTimeSource(state);
  if(!source.times.includes(target))return false;
  state.timeTarget=target;state.timeSource=source.key;
  // The per-pane player waits for the real async frame and its physical
  // layers to finish before it advances; no burst of stale GPU frame loads.
  const load=view==='B'?fcRefreshFrame():fcExtraRefreshFrame(state);
  state._fcIndependentLoad=Promise.resolve(load).then(()=>{
    // A fulfilled Promise is not proof that OpenFOAM yielded a measured
    // frame: loaders may resolve after invalidating a missing/failed field.
    // Playback must not skip through unavailable physics with a stale badge.
    // null / false / empty strings are NOT physical t=0: only the real
    // finite numeric timestamp committed by the original loader qualifies.
    const measured=typeof state.time==='number'&&Number.isFinite(state.time)?
      state.time:NaN;
    return !!state.mesh&&!!state.fieldValues&&
      Number.isFinite(measured)&&
      Math.abs(measured-target)<=1e-9*Math.max(1,Math.abs(target))&&
      fcIndependentTimeSource(state).key===source.key&&
      fcState.enabled&&!fcTimesLinked()
  }).catch(error=>{
    fcSetStatus(String(error?.message||error),true);
    return false
  });
  fcScheduleToolbarSync();
  return true
}
// Independent playback is one timer per view, never a global playback that
// silently drags other OpenFOAM regions forward. No timer survives linking,
// closing comparison, or removing a C/D view.
const fcIndependentPlayers=new Map();
function fcStopIndependentPlayback(view){
  const key=String(view),play=fcIndependentPlayers.get(key);
  if(!play)return false;
  play.cancelled=true;
  if(play.timer!=null)clearTimeout(play.timer);
  fcIndependentPlayers.delete(key);
  fcScheduleToolbarSync();
  return true
}
function fcStopAllIndependentPlayback(){
  for(const key of [...fcIndependentPlayers.keys()])fcStopIndependentPlayback(key)
}
// Native playback cadence is independently owned by each real B/C/D view.
// Wall-clock pacing never interpolates or creates OpenFOAM data.
const FC_INDEPENDENT_RATES=[.5,1,2];
function fcIndependentPlaybackRate(state){
  return FC_INDEPENDENT_RATES.includes(Number(state?.timePlaybackRate))?
    Number(state.timePlaybackRate):1
}
function fcIndependentPlaybackDelay(state){
  return Math.round(450/fcIndependentPlaybackRate(state))
}
function fcSetIndependentPlaybackOptions(view,options){
  const state=view==='B'?fcState:fcExtraViews.find(s=>s.id===Number(view));
  if(!state||fcTimesLinked()||!fcState.enabled)return false;
  if(options?.rate!=null){
    const rate=Number(options.rate);
    if(!FC_INDEPENDENT_RATES.includes(rate))return false;
    state.timePlaybackRate=rate
  }
  if(typeof options?.loop==='boolean')state.timePlaybackLoop=options.loop;
  fcScheduleToolbarSync();
  return true
}
function fcIndependentTimeStep(view,direction){
  if(fcTimesLinked()||!fcState.enabled)return false;
  const state=view==='B'?fcState:fcExtraViews.find(s=>s.id===Number(view));
  if(!state)return false;
  const source=fcIndependentTimeSource(state),current=fcIndependentTimeTarget(state),
    index=source.times.indexOf(current),next=index+(direction<0?-1:1);
  if(!Number.isFinite(current)||!source.times.length||index<0||
    next<0||next>=source.times.length)return false;
  return fcSetIndependentTime(view,source.times[next])
}
async function fcRunIndependentPlayback(view,play){
  if(fcIndependentPlayers.get(String(view))!==play||play.cancelled)return;
  const state=view==='B'?fcState:fcExtraViews.find(s=>s.id===Number(view));
  if(!state||fcTimesLinked()||!fcState.enabled||
    fcIndependentTimeSource(state).key!==play.sourceKey){
    fcStopIndependentPlayback(view);return
  }
  if(state._fcIndependentLoad){
    const ready=await state._fcIndependentLoad;
    if(fcIndependentPlayers.get(String(view))!==play||play.cancelled)return;
    if(!ready){fcStopIndependentPlayback(view);return}
  }
  if(fcIndependentPlayers.get(String(view))!==play||play.cancelled)return;
  const source=fcIndependentTimeSource(state),current=fcIndependentTimeTarget(state);
  if(!fcIndependentTimeStep(view,1)){
    // Loop only through measured catalog timestamps of the SAME source.
    // Never repeat an invalid or missing OpenFOAM frame.
    if(!state.timePlaybackLoop||current!==source.times.at(-1)||
      !fcSetIndependentTime(view,source.times[0])){
      fcStopIndependentPlayback(view);return
    }
  }
  // Per-pane cadence applies on the next real frame, never to A's player.
  play.timer=setTimeout(()=>{
    play.timer=null;fcRunIndependentPlayback(view,play)
  },fcIndependentPlaybackDelay(state))
}
function fcToggleIndependentPlayback(view){
  const key=String(view);
  if(fcIndependentPlayers.has(key))return fcStopIndependentPlayback(key);
  if(fcTimesLinked()||!fcState.enabled)return false;
  const state=view==='B'?fcState:fcExtraViews.find(s=>s.id===Number(view));
  if(!state)return false;
  const source=fcIndependentTimeSource(state),current=fcIndependentTimeTarget(state);
  if(source.times.length<2||!Number.isFinite(current))return false;
  // Pressing Play at the end starts the real catalog again from its first
  // measured frame. No interpolation/zero-time synthesis is introduced.
  if(current===source.times.at(-1))fcSetIndependentTime(view,source.times[0]);
  const play={sourceKey:source.key,timer:null,cancelled:false};
  fcIndependentPlayers.set(key,play);
  fcScheduleToolbarSync();
  fcRunIndependentPlayback(view,play);
  return true
}
function fcSyncIndependentPlaybackControls(bar){
  const picker=bar?.querySelector?.('[data-fc-independent-time]');
  if(!picker)return;
  const view=bar.dataset.fcToolbar,
    letter=view==='B'?'B':String.fromCharCode(64+Number(view)),
    state=view==='B'?fcState:fcExtraViews.find(s=>s.id===Number(view)),
    source=state&&!fcTimesLinked()?fcIndependentTimeSource(state):{times:[]},
    current=state&&!fcTimesLinked()?fcIndependentTimeTarget(state):NaN,
    index=source.times.indexOf(current),playing=fcIndependentPlayers.has(String(view));
  const title=bar.querySelector('.fcViewTimePicker > span');
  if(title)title.textContent=fcUi('Physical time','Tiempo físico')+' (s) · '+letter;
  for(const button of bar.querySelectorAll('[data-fc-time-step]')){
    button.disabled=fcTimesLinked()||!state||index<0||
      (button.dataset.fcTimeStep==='-1'?index===0:index===source.times.length-1);
    const label=fcUi(button.dataset.fcTimeStep==='-1'?'Previous measured time':'Next measured time',
      button.dataset.fcTimeStep==='-1'?'Tiempo medido anterior':'Siguiente tiempo medido')+' · '+letter;
    button.setAttribute('aria-label',label);button.title=label
  }
  const play=bar.querySelector('[data-fc-time-play]');
  const rate=bar.querySelector('[data-fc-time-rate]');
  if(rate){
    const value=String(fcIndependentPlaybackRate(state));
    if(rate.value!==value)rate.value=value;
    rate.disabled=fcTimesLinked()||!state||source.times.length<2;
    rate.setAttribute('aria-label',fcUi('Playback speed for view','Velocidad de reproducción de vista')+' '+letter);
    const caption=rate.closest('label')?.querySelector('span');
    if(caption)caption.textContent=fcUi('Speed','Velocidad')
  }
  const loop=bar.querySelector('[data-fc-time-loop]');
  if(loop){
    loop.checked=!!state?.timePlaybackLoop;
    loop.disabled=fcTimesLinked()||!state||source.times.length<2;
    loop.setAttribute('aria-label',fcUi('Repeat measured times for view','Repetir tiempos medidos de vista')+' '+letter);
    const caption=loop.closest('label')?.querySelector('span');
    if(caption)caption.textContent=fcUi('Loop','Bucle')
  }
  if(play){
    play.disabled=fcTimesLinked()||!state||source.times.length<2;
    play.textContent=playing?'❚❚':'▶';
    play.setAttribute('aria-pressed',playing?'true':'false');
    const label=(playing?
      fcUi('Pause physical time','Pausar tiempo físico'):
      fcUi('Play physical time','Reproducir tiempo físico'))+' · '+letter;
    play.setAttribute('aria-label',label);play.title=label
  }
}
function fcRefreshTimeLink(){
  if(fcTimesLinked())fcStopAllIndependentPlayback();
  if(!fcTimesLinked()){
    for(const state of [fcState,...fcExtraViews])
      if(!Number.isFinite(state.timeTarget))
        state.timeTarget=Number.isFinite(state.time)?state.time:NaN
  }
  fcScheduleToolbarSync();
  if(fcState.enabled){fcRefreshFrame();fcRefreshExtras()}
}
// A linked camera is not a copy of the primary-mesh diagonal. Its physical
// scene may contain a second visible region (e.g. sand mold around metal) and
// each compare canvas may have a very different aspect ratio from A.
// Measure the *visible source* union and fit it with the original Field fitter.
// Preserve A's relative zoom AND pan without overwriting saved independent
// camera state. Empty/hidden geometry cannot create an invented fit.
function fcLinkedPhysicalCamera(state,mesh){
  const source=fvState.camera;
  const fallback=()=>state?.camera?fcCloneCamera(state.camera):fcCloneCamera(source);
  if(!state||!mesh)return fallback();
  const primary=fvPhysicalBoundsForScene();
  const target=state._fcPhysical?fcPhysicalBoundsFor(state):
    fcValidFitMesh(mesh)?{min:mesh.boundsMin,max:mesh.boundsMax}:null;
  const valid=b=>b&&fcValidFitMesh({boundsMin:b.min,boundsMax:b.max});
  if(!valid(target))return fallback();
  if(!valid(primary)){
    // A can have an existing mesh with hidden regions; keep B's saved camera.
    if(fvState.mesh&&state.camera)return fallback();
    const local=fallback(),center=target.min.map((v,i)=>v+(target.max[i]-v)/2),
      canvas=document.getElementById(state===fcState?'fcCanvas':'fcExtra'+state.id+'Canvas'),
      fit=fvFitDistance({...target,center},local,canvas);
    local.target=center;if(Number.isFinite(fit)&&fit>0)local.distance=fit;return local
  }
  const center=b=>b.min.map((v,i)=>v+(b.max[i]-v)/2);
  const primaryCenter=center(primary),targetCenter=center(target),
    primaryMesh={boundsMin:primary.min,boundsMax:primary.max},
    targetMesh={boundsMin:target.min,boundsMax:target.max};
  const linked=fcSyncedCamera(source,primaryMesh,targetMesh);
  linked.target=targetCenter;
  const canvasA=typeof document==='undefined'?null:document.getElementById('fvCanvas');
  const canvasB=typeof document==='undefined'?null:
    document.getElementById(state===fcState?'fcCanvas':'fcExtra'+state.id+'Canvas');
  if(!canvasA||!canvasB)return linked;
  const sourceBounds={...primary,center:primaryCenter},
    targetBounds={...target,center:targetCenter};
  const idealA=fvFitDistance(sourceBounds,source,canvasA),
    idealB=fvFitDistance(targetBounds,linked,canvasB),
    actualDistance=Number(source.distance),
    ratio=actualDistance/idealA,
    distance=idealB*ratio;
  if(!Number.isFinite(idealA)||idealA<=0||
    !Number.isFinite(idealB)||idealB<=0||
    !Number.isFinite(ratio)||ratio<=0||
    !Number.isFinite(distance)||distance<=0)return linked;
  const primarySize=fcMeshDiag(primaryMesh),
    targetSize=fcMeshDiag(targetMesh);
  if(!Number.isFinite(primarySize)||!Number.isFinite(targetSize)||primarySize<=0)return linked;
  const mapped=primaryCenter.map((v,i)=>
    targetCenter[i]+((Number(source.target?.[i])-v)/primarySize)*targetSize);
  if(mapped.every(Number.isFinite))linked.target=mapped;
  linked.distance=distance;
  return linked
}
function fcCameraFor(state,mesh){
  if(fcCamerasLinked())return fcLinkedPhysicalCamera(state,mesh);
  if(!state.camera||!fvState.mesh&&mesh&&state._fcLocalCameraMesh!==mesh&&typeof fcCameraLinkRequested==='function'&&fcCameraLinkRequested()){
    state.camera=fcCloneCamera(fcLinkedPhysicalCamera(state,mesh));state._fcLocalCameraMesh=mesh
  }
  return state.camera
}
function fcMvpForCamera(camera,canvas){
  // Match the original A projection matrix. Both matrices preserve original
  // mesh coordinates; only their display projection differs.
  const c=camera||fvState.camera,d=Math.max(1e-12,c.distance),
    cp=Math.cos(c.pitch),
    eye=[c.target[0]+d*cp*Math.sin(c.yaw),
      c.target[1]+d*Math.sin(c.pitch),
      c.target[2]+d*cp*Math.cos(c.yaw)],
    basis=fvCameraBasis(c),near=Math.max(d/10000,1e-10),
    far=Math.max(d*20,near*100),
    aspect=Math.max(1,canvas.width)/Math.max(1,canvas.height),
    halfHeight=d*Math.tan(Math.PI/8),
    proj=c.projection==='perspective'?
      fvPerspective(Math.PI/4,aspect,near,far):
      fvOrtho(-halfHeight*aspect,halfHeight*aspect,-halfHeight,halfHeight,near,far),
    view=fvLookAt(eye,c.target,basis.upRef||[0,1,0]);
  return fvMat4Mul(proj,view)
}
function fcPanCamera(camera,dx,dy,canvas){
  const b=fvCameraBasis(camera),scale=Math.max(1e-12,camera.distance)*2*Math.tan(Math.PI/8)/Math.max(80,Number(canvas?.clientHeight)||500);for(let a=0;a<3;a++)camera.target[a]+=(-Number(dx)*b.right[a]+Number(dy)*b.up[a])*scale
}
function fcFitCameraState(state,mesh){
  if(!state||!fcValidFitMesh(mesh))return false;
  const min=mesh.boundsMin,max=mesh.boundsMax;
  const extent=min.map((v,i)=>max[i]-v);
  // min + half-span is safe when min+max would overflow (large same-sign
  // world coordinates). The validator also rejects any infinite camera fit.
  const center=min.map((v,i)=>v+extent[i]/2);
  const diag=Math.hypot(...extent)||1;
  const c=state.camera||fcCloneCamera(fvState.camera);
  // Use the existing perspective/orthographic viewport-aware fitter in
  // narrow comparison panels; diagonal-only fit can clip wide mold geometry.
  const canvas=typeof document==='undefined'?null:
    document.getElementById(state===fcState?'fcCanvas':'fcExtra'+state.id+'Canvas');
  const distance=canvas&&typeof fvFitDistance==='function'?
    fvFitDistance({min,max,center},c,canvas):diag*1.65;
  if(!Number.isFinite(distance)||!(distance>0))return false;
  c.target=center;c.distance=distance;state.camera=c;
  return true
}
function fcResyncCameras(){
  // On unlink, carry forward the physically fitted linked view rather than
  // jumping back to a primary-only camera that clips the visible mold.
  if(fcState.mesh)fcState.camera=fcCloneCamera(fcLinkedPhysicalCamera(fcState,fcState.mesh));
  for(const state of fcExtraViews)
    if(state.mesh)state.camera=fcCloneCamera(fcLinkedPhysicalCamera(state,state.mesh));
  fcRender();fcRenderDifference();fcRenderExtras()
}
function fcFitAllCameras(){
  // A already fits the union of its visible physical regions. The other
  // independent cameras must likewise include real loaded region overlays.
  fvCameraFitCurrent();
  if(!fcCamerasLinked()){
    const bMesh=fcFitMeshForView('B',fcState,fcState.mesh);
    if(fcValidFitMesh(bMesh))fcFitCameraState(fcState,bMesh);
    for(const state of fcExtraViews){
      const mesh=fcFitMeshForView(state.id,state,state.mesh);
      if(fcValidFitMesh(mesh))fcFitCameraState(state,mesh);
    }
  }
  fcRender();fcRenderDifference();fcRenderExtras()
}
function fcGlobalVisual(){
  return{palette:document.getElementById('fvPalette')?.value||'viridis',opacity:fvClamp(document.getElementById('fvOpacity')?.value??.92,.05,1),surface:document.getElementById('fvSurface')?.checked!==false,edges:document.getElementById('fvEdges')?.checked!==false,slice:!!document.getElementById('fvSlice')?.checked,iso:!!document.getElementById('fvIso')?.checked,vectors:!!document.getElementById('fvVectors')?.checked,streamlines:!!document.getElementById('fvStreamlines')?.checked}
}
function fcVisualFor(state,prefix='fcView2'){
  if(fcVisualsSynced())return fcGlobalVisual();const g=fcGlobalVisual();if(!state.visual)state.visual={...g};
  const palette=document.getElementById(prefix+'Palette'),opacity=document.getElementById(prefix+'Opacity');
  if(palette)state.visual.palette=palette.value||state.visual.palette||g.palette;if(opacity)state.visual.opacity=fvClamp(opacity.value,.05,1);
  for(const [suffix,key] of [['Surface','surface'],['Edges','edges'],['Slice','slice'],['Iso','iso'],['Vectors','vectors'],['Streamlines','streamlines']]){const e=document.getElementById(prefix+suffix);if(e)state.visual[key]=!!e.checked}
  return state.visual
}

function fcVectorPatchChoices(prefix,mesh){
 const select=document.getElementById(prefix+'SeedPatch');if(!select)return;
 const raw=(mesh?.boundaryPatches||[]).filter(p=>!fvIsProcessorPatch(p)),
   named=raw.map(p=>String(p.name||p.sourceName||'')),counts=new Map();
 for(const name of named)counts.set(name,(counts.get(name)||0)+1);
 const names=named.filter(name=>name&&counts.get(name)===1),signature=JSON.stringify(names);
 if(select._fcPatchMesh===mesh&&select._fcPatchSignature===signature)return;
 const previous=select.value||'',available=names.includes(previous),
   markup=names.map(name=>'<option value="'+fcEsc(name)+'">'+fcEsc(name)+'</option>').join('');
 select.innerHTML=markup||'<option value="">'+fcUi('No boundary patches','Sin parches de frontera')+'</option>';
 if(available)select.value=previous;
 else if(previous){
   // Never silently reinterpret old region's selected boundary as new first patch.
   select.insertAdjacentHTML?.('afterbegin','<option value="">'+fcUi('Choose a boundary patch','Selecciona un parche de frontera')+'</option>');
   select.value=''
 }else select.value=names[0]||'';
 select.disabled=!names.length;
 select._fcPatchMesh=mesh;select._fcPatchSignature=signature
}
function fcVectorSettings(prefix,mesh){
 // In independent-view mode, no glyph resolution or seed can be borrowed
 // from A's DOM. Linked views deliberately honor A's controls.
 const independent=!fcVisualsSynced();
 if(independent)fcVectorPatchChoices(prefix,mesh);
 const read=(suffix,shared,fallback)=>document.getElementById(independent?prefix+suffix:shared)?.value??fallback,
  bounded=(suffix,shared,fallback,min,max)=>{
   const v=Number(read(suffix,shared,fallback));return Math.max(min,Math.min(max,Number.isFinite(v)?v:fallback))
  },
  density=String(read('VectorResolution','fvVectorResolution','adaptive')),
  target=independent?(density==='adaptive'?(typeof fvAdaptiveVectorGlyphTarget==='function'?fvAdaptiveVectorGlyphTarget(mesh):280):
    Math.max(25,Math.min(5000,Math.round(Number(density)||280)))):(typeof fvVectorGlyphTarget==='function'?fvVectorGlyphTarget(mesh):280),
  scale=independent?bounded('VectorScale','fvVectorScale',1,.35,3):(typeof fvVectorGlyphScale==='function'?fvVectorGlyphScale():1),
  lengthMode=independent?(String(read('VectorLengthMode','fvVectorLengthMode','magnitude'))==='normalized'?'normalized':'magnitude'):(typeof fvVectorLengthMode==='function'?fvVectorLengthMode():'magnitude'),
  roi=independent?null:(typeof fvVectorRoi==='function'?fvVectorRoi(mesh):null),
  originalMode=String(read('SeedMode','fvSeedMode','plane')),
  mode=['plane','line','box','patch'].includes(originalMode)?originalMode:'plane',
  originalAxis=String(read('SeedAxis','fvSeedAxis','x')),axis=['x','y','z'].includes(originalAxis)?originalAxis:'x',
  originalDirection=String(read('StreamDirection','fvStreamDirection','both')),
  direction=['forward','backward','both'].includes(originalDirection)?originalDirection:'both',
  count=Math.round(bounded('SeedCount','fvSeedCount',16,1,400)),
  position=bounded('SeedPosition','fvSeedPosition',.5,0,1),
  patch=String(read('SeedPatch','fvSeedPatch','')),
  diag=Math.hypot(...[0,1,2].map(a=>Number(mesh?.boundsMax?.[a])-Number(mesh?.boundsMin?.[a])))||1,
  step=diag*bounded('StreamStepPct','fvStreamStepPct',.45,.05,5)/100,
  maxSteps=Math.round(bounded('StreamMaxSteps','fvStreamMaxSteps',300,10,5000)),
  maxLength=diag*bounded('StreamMaxLengthPct','fvStreamMaxLengthPct',200,1,1000)/100;
 if(independent&&mode==='patch'&&!patch)throw Error(fcUi('Select an original boundary patch for this viewport','Selecciona un parche original de frontera para esta vista'));
 return {target,scale,lengthMode,roi,mode,axis,direction,count,position,patch,step,maxSteps,maxLength}
}
const fcVectorSettingIds=['VectorResolution','VectorScale','VectorLengthMode','SeedMode','SeedAxis','SeedCount','SeedPosition','SeedPatch','StreamDirection','StreamStepPct','StreamMaxSteps','StreamMaxLengthPct'];
function fcVectorSettingsMarkup(prefix){
 const select=(suffix,items)=>'<select id="'+prefix+suffix+'">'+items.map(([v,label])=>'<option value="'+v+'">'+label+'</option>').join('')+'</select>',
  num=(suffix,value,min,max,step)=>'<input id="'+prefix+suffix+'" type="number" value="'+value+'" min="'+min+'" max="'+max+'" step="'+step+'">',
  field=(suffix,en,es,widget)=>'<div class="field"><label for="'+prefix+suffix+'" data-fl-en="'+en+'" data-fl-es="'+es+'">'+fcUi(en,es)+'</label>'+widget+'</div>';
 return '<div id="'+prefix+'VectorSettings" class="fcVectorOptions hidden">'+
 '<div class="row2">'+field('VectorResolution','Glyph density','Densidad de flechas',select('VectorResolution',[['adaptive','Adaptive'],['150','150'],['300','300'],['600','600'],['1200','1200']]))+
 field('VectorScale','Glyph scale','Escala de flechas',num('VectorScale',1,.35,3,.05))+'</div>'+
 '<div class="row2">'+field('VectorLengthMode','Arrow length','Longitud de flecha',select('VectorLengthMode',[['magnitude','Magnitude'],['normalized','Normalized']]))+
 field('SeedMode','Seed geometry','Geometría de semillas',select('SeedMode',[['plane','Plane'],['line','Line'],['box','Box'],['patch','Boundary patch / Parche']]))+'</div>'+
 '<div class="row2">'+field('SeedAxis','Seed axis','Eje de semillas',select('SeedAxis',[['x','X'],['y','Y'],['z','Z']]))+
 field('SeedCount','Seed count','Cantidad de semillas',num('SeedCount',16,1,400,1))+'</div>'+
 '<div class="field hidden" id="'+prefix+'SeedPatchField"><label for="'+prefix+'SeedPatch">'+fcUi('Original boundary patch','Parche original de frontera')+'</label><select id="'+prefix+'SeedPatch"><option value="">—</option></select></div>'+
 '<div class="row2">'+field('SeedPosition','Seed position (0–1)','Posición de semillas (0–1)',num('SeedPosition',.5,0,1,.05))+
 field('StreamDirection','Integration direction','Dirección de integración',select('StreamDirection',[['both','Both'],['forward','Forward'],['backward','Backward']]))+'</div>'+
 '<div class="row2">'+field('StreamStepPct','Step (% diagonal)','Paso (% diagonal)',num('StreamStepPct',.45,.05,5,.05))+
 field('StreamMaxSteps','Maximum steps','Pasos máximos',num('StreamMaxSteps',300,10,5000,10))+'</div>'+
 '<div class="row2">'+field('StreamMaxLengthPct','Maximum length (% diagonal)','Longitud máxima (% diagonal)',num('StreamMaxLengthPct',200,1,1000,5))+'</div></div>'
}
function fcVectorControlVisibility(state,prefix){
 const visual=fcVisualFor(state,prefix),active=visual.vectors||visual.streamlines;
 const row=document.getElementById(prefix==='fcView2'?'fcVectorRow':prefix+'VectorRow');
 if(row){row.hidden=!active;row.classList?.toggle('hidden',!active)}
 const settings=document.getElementById(prefix+'VectorSettings');
 if(settings){const hide=!active||fcVisualsSynced();settings.hidden=hide;settings.classList?.toggle('hidden',hide)}
 const patchRow=document.getElementById(prefix+'SeedPatchField');
 if(patchRow){const hide=!active||fcVisualsSynced()||
   document.getElementById(prefix+'SeedMode')?.value!=='patch';
   patchRow.hidden=hide;patchRow.classList?.toggle('hidden',hide)}
}
function fcSyncVisualUi(){
  const independent=!fcVisualsSynced();document.getElementById('fcView2Visuals')?.classList.toggle('hidden',!independent);fcVectorControlVisibility(fcState,'fcView2');for(const state of fcExtraViews){fcExtraDom(state.id,'Visuals')?.classList.toggle('hidden',!independent);fcExtraVectorVisibility(state)}
}
function fcUnit(parsed){
  try{return parsed?.dimensions&&typeof pmUnitFromDimensions==='function'?pmUnitFromDimensions(parsed.dimensions):''}catch{return''}
}
function fcLegendMarkup(field,component,parsed,range,palette='viridis'){
  if(!range?.valid)return'';const unit=fcUnit(parsed),name=String(field||parsed?.object||'Field'),comp=component&&component!=='value'?' · '+String(component):'',delta=Number(range.max)-Number(range.min),uniform=typeof fvRangeUniform==='function'?fvRangeUniform(range):Math.abs(delta)<=Math.max(Math.abs(Number(range.min)),Math.abs(Number(range.max)),1)*1e-12;
  if(uniform)return '<div class="fcLegendTitle">'+fcEsc(name+comp)+(unit?' <span>['+fcEsc(unit)+']</span>':'')+'</div><div class="fcLegendUniform">'+fcUi('Uniform','Uniforme')+' · '+fcEsc(typeof fvFmtRange==='function'?fvFmtRange(range.min,range):fcFmt(range.min))+'</div>';
  const grad=typeof fvLegendGradient==='function'?fvLegendGradient(palette):'linear-gradient(90deg,#440154,#21908d,#fde725)',fmt=v=>fcEsc(typeof fvLegendNumber==='function'?fvLegendNumber(v,range):typeof fvFmtRange==='function'?fvFmtRange(v,range):fcFmt(v)),tick=v=>typeof fvLegendTick==='function'?fvLegendTick(v,range):'<span>'+fmt(v)+'</span>';
  return '<div class="fcLegendTitle">'+fcEsc(name+comp)+(unit?' <span>['+fcEsc(unit)+']</span>':'')+'</div><div class="fcLegendBar" style="background:'+fcEsc(grad)+'"></div><div class="fcLegendTicks">'+tick(range.min)+tick(Number(range.min)/2+Number(range.max)/2)+tick(range.max)+'</div><div class="fcLegendDelta">Δ '+fmt(delta)+'</div>'
}
function fcUpdateViewportLegend(id,field,component,parsed,range,palette=null){
  const e=document.getElementById(id);if(!e)return;palette=palette||document.getElementById('fvPalette')?.value||'viridis';e.innerHTML=fcLegendMarkup(field,component,parsed,range,palette);e.classList.toggle('hidden',!range?.valid)
}
function fcProbeEnabled(){try{return !!window.FoamLensFieldProbe?.isEnabled?.()}catch{return false}}
function fcProbeCore(){return window.FoamLensFieldProbe||{}}
function fcCanvasRay(canvas,event,mvp){
  const core=fcProbeCore(),invert=core.fpMat4Invert;if(!invert||!canvas||!mvp)return null;
  const rect=canvas.getBoundingClientRect(),x=2*(event.clientX-rect.left)/Math.max(rect.width,1)-1,y=1-2*(event.clientY-rect.top)/Math.max(rect.height,1),inv=invert(mvp);if(!inv)return null;
  const tx=(m,v)=>[m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12]*v[3],m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13]*v[3],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14]*v[3],m[3]*v[0]+m[7]*v[1]+m[11]*v[2]+m[15]*v[3]],pd=v=>Math.abs(Number(v[3]))>1e-30?[v[0]/v[3],v[1]/v[3],v[2]/v[3]]:null,near=pd(tx(inv,[x,y,-1,1])),far=pd(tx(inv,[x,y,1,1]));if(!near||!far)return null;
  const d=[far[0]-near[0],far[1]-near[1],far[2]-near[2]],l=Math.hypot(...d)||1;return{origin:near,dir:d.map(v=>v/l)}
}
function fcPickView(mesh,fieldValues,storage,canvas,event,mvp){
  const core=fcProbeCore(),pick=core.fpPickTriangles;if(!pick||!mesh||!fieldValues)return null;const ray=fcCanvasRay(canvas,event,mvp);if(!ray)return null;
  if(String(storage)==='surface'){
    const g=fvBuildInternalFaceBuffers(mesh),hit=pick(ray.origin,ray.dir,g.positions,{kind:'internalFace',faceIds:g.triangleFaces});
    if(hit&&hit.face!=null)hit.value=Number(fieldValues[hit.face]);return hit
  }
  const b=fvBuildSurfaceBuffers(mesh),tri=mesh.surfaceTriangles||[];
  if(String(storage)==='point')return pick(ray.origin,ray.dir,b.surfacePositions,{kind:'pointSurface',values:tri.map(i=>Number(fieldValues[i]))});
  const hit=pick(ray.origin,ray.dir,b.surfacePositions,{kind:'surface',cellIds:(mesh.surfaceOwners||[]).map(Number)});if(hit&&hit.cell!=null)hit.value=Number(fieldValues[hit.cell]);return hit
}
function fcEnsureProbeOverlay(viewport,id){
  if(!viewport)return null;let e=document.getElementById(id);if(e)return e;e=document.createElement('div');e.id=id;e.className='fcProbeMarker hidden';e.innerHTML='<span></span>';viewport.appendChild(e);return e
}
function fcUpdateProbeOverlay(viewport,canvas,id,probe,mvp){
  const e=fcEnsureProbeOverlay(viewport,id);if(!e||!canvas||!probe?.point||!mvp){e?.classList.add('hidden');return}
  const p=probe.point,v=[Number(p[0]),Number(p[1]),Number(p[2]),1],clip=[mvp[0]*v[0]+mvp[4]*v[1]+mvp[8]*v[2]+mvp[12],mvp[1]*v[0]+mvp[5]*v[1]+mvp[9]*v[2]+mvp[13],mvp[2]*v[0]+mvp[6]*v[1]+mvp[10]*v[2]+mvp[14],mvp[3]*v[0]+mvp[7]*v[1]+mvp[11]*v[2]+mvp[15]];if(Math.abs(clip[3])<1e-30){e.classList.add('hidden');return}
  const x=clip[0]/clip[3],y=clip[1]/clip[3],z=clip[2]/clip[3];if(![x,y,z].every(Number.isFinite)||z<-1||z>1){e.classList.add('hidden');return}
  const cr=canvas.getBoundingClientRect(),vr=viewport.getBoundingClientRect();e.style.left=(cr.left-vr.left+(x+1)*.5*cr.width)+'px';e.style.top=(cr.top-vr.top+(1-y)*.5*cr.height)+'px';e.classList.remove('hidden')
}
function fcComposeViewport(viewport){
  // Case metadata belongs to an actual caption below the 3D scene, not an
  // absolutely-positioned overlay that competes with the legend and geometry.
  // Keep all existing viewport/canvas IDs so renderers, probes and exports
  // continue to use their original data and camera state.
  if(!viewport||viewport.classList.contains('fcComposedViewport'))return viewport;
  const scene=document.createElement('div'),caption=document.createElement('div');
  scene.className='fcViewportScene';caption.className='fcViewportCaption';
  const label=[...viewport.children].find(el=>el.classList.contains('fcViewLabel'))||null;
  const status=[...viewport.children].find(el=>el.classList.contains('fcDifferenceStatus'))||null;
  for(const child of [...viewport.children])if(child!==label&&child!==status)scene.appendChild(child);
  if(label){label.title=label.textContent||'';caption.appendChild(label)}
  if(status)caption.appendChild(status);
  viewport.append(scene,caption);viewport.classList.add('fcComposedViewport');
  return viewport
}
// View-local selectors reuse the authoritative OpenFOAM controls and caches.
let fcDraggedView=null,fcToolbarTick=0;
const FC_VIEW_ORDER=['fvViewport','fcViewport','fcExtra3Viewport','fcExtra4Viewport','fcDifferenceViewport'];
const FC_VIEW_ORDER_KEY='foamlens.field.viewport.order.v1';
function fcViewSourceMap(view){
  if(view==='A')return{Case:'fvCase',Region:'fvRegion',Field:'fvField',Component:'fvComponent'};
  if(view==='B')return{Case:'fcCase',Region:'fcRegion',Field:'fcField',Component:'fcComponent'};
  const id=Number(view);return Number.isInteger(id)&&id>=3?Object.fromEntries(['Case','Region','Field','Component'].map(k=>[k,'fcExtra'+id+k])):null
}
// Seven source-native directions available INSIDE every A/B/C/D viewport.
// A and linked views delegate to the original Field camera; unlinked views
// retain their own camera without changing the loaded OpenFOAM field or mesh.
function fcViewCameraAngles(name){
  const angles={
    iso:[.72,.42],front:[0,0],back:[Math.PI,0],
    left:[-Math.PI/2,0],right:[Math.PI/2,0],
    top:[0,Math.PI/2-1e-4],bottom:[0,-Math.PI/2+1e-4]
  };
  return Object.prototype.hasOwnProperty.call(angles,name)?angles[name]:null
}
function fcSetViewportCamera(view,name){
  const angles=fcViewCameraAngles(name);
  if(!angles)return false;
  const isA=view==='A';
  const state=isA?null:view==='B'?fcState:fcExtraViews.find(s=>s.id===Number(view));
  if(!isA&&(!state||!fcState.enabled))return false;
  const mesh=fcFitMeshForView(view,state,isA?fvState.mesh:state.mesh);
  if(!fcValidFitMesh(mesh))return false;
  if(isA||fcCamerasLinked()){
    // The A camera is the single canonical angle in linked mode.
    // fvCameraPreset also updates the original Ribbon/camera shelf buttons.
    fvCameraPreset(name);
    if(typeof document!=='undefined')fcScheduleCameraPresetSync();
    return true
  }
  const previous=state.camera?fcCloneCamera(state.camera):null;
  const current=fcCloneCamera(fcCameraFor(state,state.mesh));
  current.yaw=angles[0];current.pitch=angles[1];
  state.camera=current;
  if(fcFitCameraState(state,mesh)===false){
    state.camera=previous;return false
  }
  if(view==='B'){fcRender();fcRenderDifference()}else fcExtraRender(state);
  if(typeof document!=='undefined')fcScheduleCameraPresetSync();
  return true
}
// Projection affects rendered geometry only, never OpenFOAM source values.
// A and linked views use A's canonical projection; unlinked B/C/D preserve
// their own camera and refit the actual visible physical meshes.
function fcSetViewportProjection(view,mode){
  if(mode!=='orthographic'&&mode!=='perspective')return false;
  const isA=view==='A';
  const state=isA?null:view==='B'?fcState:fcExtraViews.find(s=>s.id===Number(view));
  if(!isA&&(!state||!fcState.enabled))return false;
  const mesh=fcFitMeshForView(view,state,isA?fvState.mesh:state.mesh);
  if(!fcValidFitMesh(mesh))return false;
  if(isA||fcCamerasLinked()){
    fvSetPhysicalProjection(mode);
    if(fcState.enabled){fcRender();fcRenderDifference();fcRenderExtras()}
    fcScheduleCameraPresetSync();
    return true
  }
  const previous=state.camera?fcCloneCamera(state.camera):null;
  const current=fcCloneCamera(fcCameraFor(state,state.mesh));
  current.projection=mode;state.camera=current;
  if(fcFitCameraState(state,mesh)===false){state.camera=previous;return false}
  if(view==='B'){fcRender();fcRenderDifference()}else fcExtraRender(state);
  fcScheduleCameraPresetSync();
  return true
}
function fcCameraProjectionLabel(mode){
  return mode==='orthographic'?fcUi('Orthographic','Ortográfica'):
    mode==='perspective'?fcUi('Perspective','Perspectiva'):''
}
function fcCameraPresetMenu(letter){
  const items=[
    ['iso','Isometric','Isométrica'],['front','Front','Frente'],
    ['back','Back','Atrás'],['left','Left','Izquierda'],
    ['right','Right','Derecha'],['top','Top','Superior'],
    ['bottom','Bottom','Inferior']
  ];
  const title=fcUi('Camera views','Vistas de cámara');
  return '<details class="fcViewportCameraPresets"><summary data-fl-en="Camera views" data-fl-es="Vistas de cámara">'+title+'</summary>'+
    '<div class="fcViewportCameraChoices" role="group" aria-label="'+title+' '+fcEsc(letter)+'">'+
    items.map(([key,en,es])=>
      '<button type="button" data-fc-camera-preset="'+key+'" data-fl-en="'+en+'" data-fl-es="'+es+'" '+
      'aria-pressed="false" aria-label="'+fcUi('View','Vista')+' '+fcEsc(letter)+' · '+fcUi(en,es)+'" '+
      'title="'+fcUi(en,es)+'">'+fcUi(en,es)+'</button>').join('')+'</div>'+
    '<div class="fcViewportProjectionChoices" role="group" aria-label="'+fcUi('Projection for view','Proyección de vista')+' '+fcEsc(letter)+'">'+
    [['orthographic','Orthographic','Ortográfica'],['perspective','Perspective','Perspectiva']]
      .map(([key,en,es])=>'<button type="button" data-fc-projection="'+key+'" data-fl-en="'+en+'" data-fl-es="'+es+'" '+
        'aria-pressed="false" aria-label="'+fcUi('View','Vista')+' '+fcEsc(letter)+' · '+fcUi(en,es)+'" '+
        'title="'+fcUi(en,es)+'">'+fcUi(en,es)+'</button>').join('')+
    '</div></details>'
}
// A viewport's camera may be rotated by mouse, not just preset clicks.
// Compare actual yaw/pitch with circular yaw distance: e.g. PI and -PI
// represent the same angle. Do not report a preset for a custom orbit.
function fcCameraPresetFor(camera){
  if(!camera||!Number.isFinite(camera.yaw)||!Number.isFinite(camera.pitch))return null;
  const diff=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
  for(const name of ['iso','front','back','left','right','top','bottom']){
    const [yaw,pitch]=fcViewCameraAngles(name);
    if(diff(camera.yaw,yaw)<=.012&&Math.abs(camera.pitch-pitch)<=.012)return name
  }
  return 'custom'
}
function fcViewCameraState(view){
  const isA=view==='A';
  const state=isA?null:view==='B'?fcState:fcExtraViews.find(s=>s.id===Number(view));
  if(!isA&&(!state||!fcState.enabled||!state.mesh))return null;
  if(isA&&!fvState.mesh)return null;
  return isA||fcCamerasLinked()?fvState.camera:state.camera
}
function fcCameraPresetLabel(name){
  const names={
    iso:['Isometric','Isométrica'],front:['Front','Frente'],
    back:['Back','Atrás'],left:['Left','Izquierda'],right:['Right','Derecha'],
    top:['Top','Superior'],bottom:['Bottom','Inferior'],
    custom:['Custom','Personalizada']
  };
  const labels=names[name];return labels?fcUi(labels[0],labels[1]):''
}
function fcSyncCameraPresetButtons(){
  if(typeof document==='undefined')return;
  const grid=document.getElementById('fcViewGrid');if(!grid)return;
  for(const bar of grid.querySelectorAll('[data-fc-toolbar]')){
    const view=bar.dataset.fcToolbar;
    if(view==='Δ')continue;
    const menu=bar.querySelector('.fcViewportCameraPresets');
    if(!menu)continue;
    const camera=fcViewCameraState(view),
      active=fcCameraPresetFor(camera),
      projection=camera?.projection==='perspective'?'perspective':
        camera?.projection==='orthographic'?'orthographic':null;
    const title=fcUi('Camera views','Vistas de cámara');
    const label=fcCameraPresetLabel(active),projectionLabel=fcCameraProjectionLabel(projection);
    const summary=menu.querySelector('summary');
    const summaryText=label?title+' · '+label+(projectionLabel?' · '+projectionLabel:''):title;
    if(summary&&summary.textContent!==summaryText)summary.textContent=summaryText;
    if(menu.dataset.fcCameraActive!==String(active)){
      menu.dataset.fcCameraActive=String(active);
      for(const button of menu.querySelectorAll('[data-fc-camera-preset]')){
        const selected=button.dataset.fcCameraPreset===active;
        button.classList.toggle('active',selected);
        button.setAttribute('aria-pressed',selected?'true':'false')
      }
    }
    if(menu.dataset.fcProjectionActive!==String(projection)){
      menu.dataset.fcProjectionActive=String(projection);
      for(const button of menu.querySelectorAll('[data-fc-projection]')){
        const selected=button.dataset.fcProjection===projection;
        button.classList.toggle('active',selected);
        button.setAttribute('aria-pressed',selected?'true':'false')
      }
    }
  }
}
let fcPresetSyncFrame=0;
function fcScheduleCameraPresetSync(){
  if(fcPresetSyncFrame||typeof requestAnimationFrame!=='function')return;
  fcPresetSyncFrame=requestAnimationFrame(()=>{
    fcPresetSyncFrame=0;fcSyncCameraPresetButtons()
  })
}
function fcRefreshCameraPresetLabels(){
  const grid=document.getElementById('fcViewGrid');if(!grid)return;
  for(const bar of grid.querySelectorAll('[data-fc-toolbar]')){
    const letter=bar.dataset.fcToolbar==='A'||bar.dataset.fcToolbar==='B'?bar.dataset.fcToolbar:
      String.fromCharCode(64+Number(bar.dataset.fcToolbar));
    const menu=bar.querySelector('.fcViewportCameraPresets');
    if(!menu)continue;
    const summary=menu.querySelector('summary');if(summary)summary.textContent=fcUi('Camera views','Vistas de cámara');
    for(const button of menu.querySelectorAll('[data-fc-camera-preset], [data-fc-projection]')){
      const label=fcUi(button.dataset.flEn,button.dataset.flEs);
      button.textContent=label;button.title=label;
      button.setAttribute('aria-label',fcUi('View','Vista')+' '+letter+' · '+label);
    }
    menu.querySelector('[data-fc-camera-preset]')?.closest('[role="group"]')?.setAttribute('aria-label',
      fcUi('Camera views','Vistas de cámara')+' '+letter);
    menu.querySelector('[data-fc-projection]')?.closest('[role="group"]')?.setAttribute('aria-label',
      fcUi('Projection for view','Proyección de vista')+' '+letter);
  }
  fcSyncCameraPresetButtons();
}
function fcZoomViewport(view,factor){
  const state=view==='A'?null:view==='B'?fcState:fcExtraViews.find(x=>x.id===Number(view));
  const mesh=view==='A'?fvState.mesh:state?.mesh;
  if(!mesh||!Number.isFinite(Number(factor))||Number(factor)<=0)return false;
  const linked=fcCamerasLinked(),camera=view==='A'||linked?fvState.camera:fcCameraFor(state,mesh);
  if(!camera)return false;
  camera.distance=Math.max(1e-10,Math.min(1e20,(Number(camera.distance)||1)*Number(factor)));
  if(view==='A'||linked)fvRender();else if(view==='B'){fcRender();fcRenderDifference()}else fcExtraRender(state);
  return true
}
// Fit only measured / source-backed geometry that is VISIBLE in this pane.
// B/C/D may show multiple physical meshes without creating extra viewports.
function fcFitMeshForView(view,state,mesh){
  // Legacy/simple 3D views have no physical overlay scene yet. In that case
  // preserve the original primary-mesh camera fit (no synthetic regions).
  if(view==='A'||!state||!state._fcPhysical)return mesh;
  if(typeof fcPhysicalBoundsFor!=='function')return mesh;
  const bounds=fcPhysicalBoundsFor(state);
  // If the primary region is hidden and no overlays are visible, there is
  // nothing to fit: never silently re-include hidden physical geometry.
  if(!bounds)return null;
  return{boundsMin:bounds.min,boundsMax:bounds.max}
}
function fcValidFitMesh(mesh){
  const lo=mesh?.boundsMin,hi=mesh?.boundsMax;
  if(!Array.isArray(lo)||!Array.isArray(hi)||lo.length!==3||hi.length!==3||
    ![...lo,...hi].every(v=>typeof v==='number'&&Number.isFinite(v)))return false;
  const extent=lo.map((v,i)=>hi[i]-v);
  if(extent.some(v=>v<0||!Number.isFinite(v)))return false;
  const diag=Math.hypot(...extent)||1;
  return Number.isFinite(diag*1.65)&&
    lo.every((v,i)=>Number.isFinite(v+extent[i]/2));
}
function fcFitViewport(view){
  const state=view==='A'?null:view==='B'?fcState:fcExtraViews.find(x=>x.id===Number(view));
  const mesh=fcFitMeshForView(view,state,view==='A'?fvState.mesh:state?.mesh);
  if(!fcValidFitMesh(mesh))return false;
  if(fcCamerasLinked()){
    // Linked cameras fit together; separate cameras retain their own target.
    fcFitAllCameras();return true
  }
  if(view==='A'){fvCameraFitCurrent();return true}
  if(fcFitCameraState(state,mesh)===false)return false;
  if(view==='B'){fcRender();fcRenderDifference()}else fcExtraRender(state);
  return true
}
function fcVisibleViewportNeighbor(viewport,key){
  if(!viewport||!['ArrowLeft','ArrowRight'].includes(key))return null;
  let node=key==='ArrowLeft'?viewport.previousElementSibling:viewport.nextElementSibling;
  // Compare may hide B/C/D or derived Δ without removing them from the
  // original grid. Arrow moves must land on a *visible* viewport, not a ghost.
  while(node){
    if(node.classList?.contains('fvViewport')&&!node.classList.contains('hidden'))return node;
    node=key==='ArrowLeft'?node.previousElementSibling:node.nextElementSibling
  }
  return null
}
function fcMoveViewport(grid,moving,target,after=false){
  if(!grid||!moving||!target||moving===target||!grid.contains(moving)||!grid.contains(target))return false;
  const before=after?target.nextSibling:target;
  // Move the existing DOM node, not a cloned canvas or a different source.
  if(typeof grid.moveBefore==='function')grid.moveBefore(moving,before||null);
  else grid.insertBefore(moving,before||null);
  fcSaveViewportOrder(grid);fcScheduleLayoutRender();return true
}
function fcNormalizeViewportOrder(order){
  return [...new Set([...(Array.isArray(order)?order.filter(id=>FC_VIEW_ORDER.includes(id)):[]),...FC_VIEW_ORDER])]
}
function fcSaveViewportOrder(grid){
  if(!grid?.children)return;
  try{const prior=fcNormalizeViewportOrder(JSON.parse(localStorage.getItem(FC_VIEW_ORDER_KEY)||'[]'));
    const present=Array.from(grid.children,n=>n.id).filter(id=>FC_VIEW_ORDER.includes(id));
    let index=0;const merged=prior.map(id=>present.includes(id)?present[index++]:id);
    localStorage.setItem(FC_VIEW_ORDER_KEY,JSON.stringify(fcNormalizeViewportOrder(merged)))
  }catch{}
}
function fcRestoreViewportOrder(grid,reset=false){
  if(!grid?.children)return false;
  let order=FC_VIEW_ORDER;
  try{if(reset)localStorage.removeItem(FC_VIEW_ORDER_KEY);else order=fcNormalizeViewportOrder(JSON.parse(localStorage.getItem(FC_VIEW_ORDER_KEY)||'[]'))}catch{}
  const nodes=order.map(id=>Array.from(grid.children).find(n=>n.id===id)).filter(Boolean);
  const current=Array.from(grid.children).filter(n=>FC_VIEW_ORDER.includes(n.id));
  if(nodes.every((n,i)=>n===current[i]))return false;
  // Move from right to left; DOM identity, GPU context and handlers survive.
  let before=null;
  for(let i=nodes.length-1;i>=0;i--){const n=nodes[i];if(n.nextSibling!==before){if(typeof grid.moveBefore==='function')grid.moveBefore(n,before);else grid.insertBefore(n,before)}before=n}
  fcScheduleLayoutRender();return true
}
function fcVisibleDragViews(grid){
  return Array.from(grid?.children||[]).filter(n=>FC_VIEW_ORDER.includes(n.id)&&!n.classList.contains('hidden')&&n.getClientRects().length&&getComputedStyle(n).display!=='none')
}
function fcDragDestination(grid,moving,x,y){
  const visible=fcVisibleDragViews(grid);
  if(!visible.includes(moving))return null;
  const hit=visible.find(n=>{const r=n.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom});
  if(!hit||hit===moving)return null;
  return{target:hit,after:visible.indexOf(hit)>visible.indexOf(moving)}
}
function fcBindViewportDrag(handle,viewport){
  let pointer=null;
  const grid=()=>viewport.parentElement;
  const clear=()=>{for(const n of Array.from(grid()?.children||[]))n.classList.remove('fcDropTarget','fcDropBefore','fcDropAfter');viewport.classList.remove('fcDraggingView');fcDraggedView=null};
  const finish=(event,commit)=>{
    if(!pointer||event.pointerId!==pointer.id)return;
    const current=pointer;pointer=null;
    const drop=commit&&current.active?fcDragDestination(grid(),viewport,event.clientX,event.clientY):null;
    clear();
    if(handle.hasPointerCapture?.(event.pointerId))handle.releasePointerCapture(event.pointerId);
    if(drop){fcMoveViewport(grid(),viewport,drop.target,drop.after);handle.focus({preventScroll:true})}
  };
  handle.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.isPrimary===false||fcVisibleDragViews(grid()).length<2)return;
    pointer={id:event.pointerId,x:event.clientX,y:event.clientY,active:false};handle.setPointerCapture(event.pointerId)
  });
  handle.addEventListener('pointermove',event=>{
    if(!pointer||event.pointerId!==pointer.id)return;
    if(!pointer.active&&Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y)<6)return;
    pointer.active=true;event.preventDefault();clear();fcDraggedView=viewport;viewport.classList.add('fcDraggingView');
    const d=fcDragDestination(grid(),viewport,event.clientX,event.clientY);
    if(d)d.target.classList.add('fcDropTarget',d.after?'fcDropAfter':'fcDropBefore')
  });
  handle.addEventListener('pointerup',event=>finish(event,true));
  handle.addEventListener('pointercancel',event=>finish(event,false));
  handle.addEventListener('lostpointercapture',event=>finish(event,false));
  handle.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&pointer){event.preventDefault();finish({pointerId:pointer.id},false);return}
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
    const views=fcVisibleDragViews(grid()),at=views.indexOf(viewport);
    if(at<0||views.length<2)return;
    let target=null;
    if(event.key==='Home')target=views[0];else if(event.key==='End')target=views.at(-1);
    else if(event.key==='ArrowLeft'||event.key==='ArrowRight')target=views[at+(event.key==='ArrowLeft'?-1:1)];
    else{const a=viewport.getBoundingClientRect(),direction=event.key==='ArrowUp'?-1:1;
      target=views.filter(n=>n!==viewport&&direction*(n.getBoundingClientRect().top-a.top)>2).sort((x,y)=>{
        const score=n=>{const b=n.getBoundingClientRect();return Math.abs(b.top-a.top)*3+Math.abs(b.left-a.left)};return score(x)-score(y)
      })[0]
    }
    if(target&&target!==viewport){event.preventDefault();fcMoveViewport(grid(),viewport,target,views.indexOf(target)>at);handle.focus({preventScroll:true})}
  })
}
function fcScheduleToolbarSync(){
  if(fcToolbarTick)return;fcToolbarTick=requestAnimationFrame(()=>{fcToolbarTick=0;fcSyncToolbars()})
}
// A/B/C/D must start their GPU canvases at the same Y coordinate without
// subgrid (problematic on native WebView2) or fixed-height scrollable toolbars.
// Only VISUAL toolbar min-height is paired; physical case/times are untouched.
function fcAlignViewToolbarHeights(){
  const grid=document.getElementById('fcViewGrid');if(!grid)return;
  const views=[...grid.querySelectorAll('.fcComposedViewport')].filter(view=>
    !view.classList.contains('hidden')&&getComputedStyle(view).display!=='none');
  const bars=views.map(view=>view.querySelector('[data-fc-toolbar]'));
  for(const bar of bars)if(bar)bar.style.minHeight='0px';
  // Group by actual 2D row, not stale A/B/C/D indices: rearranging views or
  // enabling the derived difference viewport must never align unrelated rows.
  const rows=[];
  for(const view of views){
    const bar=view.querySelector('[data-fc-toolbar]');if(!bar)continue;
    const y=view.getBoundingClientRect().top;
    let row=rows.find(item=>Math.abs(item.top-y)<=2);
    if(!row){row={top:y,bars:[]};rows.push(row)}
    row.bars.push(bar)
  }
  for(const row of rows){
    const height=Math.ceil(Math.max(0,...row.bars.map(bar=>bar.getBoundingClientRect().height)));
    for(const bar of row.bars)bar.style.minHeight=height+'px'
  }
}
function fcSyncToolbars(){
  const grid=document.getElementById('fcViewGrid');if(!grid)return;
  grid.querySelectorAll('[data-fc-toolbar]').forEach(bar=>{
    const ids=fcViewSourceMap(bar.dataset.fcToolbar);if(!ids)return;
    for(const [key,id] of Object.entries(ids)){
      const actual=document.getElementById(id),mirror=bar.querySelector('[data-fc-bind="'+key+'"]');
      if(!mirror)continue;
      if(!actual){mirror.disabled=true;continue}
      if(mirror._fcOptions!==actual.innerHTML){mirror.innerHTML=actual.innerHTML;mirror._fcOptions=actual.innerHTML}
      if(mirror.value!==actual.value)mirror.value=actual.value;
      mirror.disabled=!!actual.disabled||!actual.options.length
    }
    // Source label reflects the REAL originating selects even when their
    // compact inspector is closed. Source field/region data stay authoritative.
    fcSyncViewSourceSummary(bar);
    // Reuse the original A–D source owners; copying is an explicit action,
    // not a new mirrored set of stale case/region/field selections.
    if(typeof fcSyncCopySources==='function')fcSyncCopySources(bar);
    fcSyncIndependentTimePicker(bar);
    fcSyncIndependentPlaybackControls(bar);
    // bar is the actual viewport toolbar from this loop; an undefined
    // toolbar name used to abort all A–D selector/physical-region refreshes.
    fcPhysicalMenu(bar.dataset.fcToolbar)
  });
  if(typeof fcAlignViewToolbarHeights==='function')fcAlignViewToolbarHeights()
}
// Collapsed per-view source controls are a presentation-only layer over the
// original OpenFOAM selectors. No duplicate source state is stored.
function fcSyncViewSourceSummary(bar){
  const details=bar?.querySelector?.('.fcViewSourceDetails');
  const summary=details?.querySelector?.('summary');
  if(!summary)return false;
  const ids=fcViewSourceMap(bar.dataset.fcToolbar);
  if(!ids)return false;
  const label=(select)=>{
    if(!select||select.value==null||String(select.value)==='')return '';
    const option=select.selectedOptions?.[0];
    return String(option?.textContent||option?.text||select.value).trim()
  };
  const caseName=label(document.getElementById(ids.Case));
  const region=label(document.getElementById(ids.Region));
  const field=label(document.getElementById(ids.Field));
  const component=label(document.getElementById(ids.Component));
  const parts=[caseName,region,field].filter(Boolean),suffix=component&&component!=='value'?component:'';
  if(suffix)parts.push(suffix);
  const prefix=(typeof fcUi==='function'?fcUi('Source','Fuente'):'Source')+' '+
    (bar.dataset.fcToolbar==='A'||bar.dataset.fcToolbar==='B'?bar.dataset.fcToolbar:
      String.fromCharCode(64+Number(bar.dataset.fcToolbar)));
  const display=parts.length?parts.join(' · '):(typeof fcUi==='function'?
    fcUi('No case loaded','Sin caso cargado'):'No case loaded');
  const full=prefix+' · '+display;
  if(summary.textContent!==full)summary.textContent=full;
  if(summary.title!==full)summary.title=full;
  return true
}
function fcAddViewportToolbar(viewport,view){
  if(!viewport||viewport.querySelector('[data-fc-toolbar]'))return;
  const mapping=fcViewSourceMap(view),letter=['A','B','Δ'].includes(view)?view:String.fromCharCode(64+Number(view));
  const bar=document.createElement('div');bar.className='fcViewToolbar';bar.dataset.fcToolbar=String(view);
  const en=fcUi('View','Vista');
  bar.addEventListener('toggle',()=>requestAnimationFrame(fcAlignViewToolbarHeights),true);
  bar.innerHTML='<button type="button" class="fcMoveHandle" draggable="false" aria-label="'+fcUi('Drag to move view','Arrastra para mover vista')+' '+letter+'" title="'+fcUi('Hold and drag to reorder; arrow keys also move this view','Mantén pulsado y arrastra para reordenar; también puedes usar las flechas')+'">⠿ '+en+' '+letter+'</button>'+
    (mapping?'<label class="fcViewPicker fcPickerCase fcQuickCase"><span>'+fcUi('Case','Caso')+' '+letter+'</span><select data-fc-bind="Case" aria-label="'+en+' '+letter+' · '+fcUi('Case','Caso')+'"></select></label>'+'<details class="fcViewSourceDetails"><summary>'+fcUi('Source options','Opciones de fuente')+' '+letter+'</summary><div class="fcViewFieldRow">'+[['Field',fcUi('Property','Propiedad')],['Region',fcUi('Region','Región')],['Component',fcUi('Component','Componente')]].map(([key,label])=>'<label class="fcViewPicker fcPicker'+key+'"><span>'+label+'</span><select data-fc-bind="'+key+'" aria-label="'+en+' '+letter+' · '+label+'"></select></label>').join('')+'</div></details>':'<span class="fcViewDiffLabel">Δ</span>')+
    (mapping&&view!=='A'?'<div class="fcViewTimePicker" hidden><span>'+fcUi('Physical time','Tiempo físico')+' (s) · '+letter+'</span>'+
      '<div class="fcViewTimeControls"><button type="button" data-fc-time-step="-1" title="'+fcUi('Previous measured time','Tiempo medido anterior')+'" aria-label="'+fcUi('Previous measured time','Tiempo medido anterior')+' '+letter+'">‹</button>'+
      '<select data-fc-independent-time aria-label="'+fcUi('Physical time for view','Tiempo físico de vista')+' '+letter+'"></select>'+
      '<button type="button" data-fc-time-step="1" title="'+fcUi('Next measured time','Siguiente tiempo medido')+'" aria-label="'+fcUi('Next measured time','Siguiente tiempo medido')+' '+letter+'">›</button>'+
      '<button type="button" data-fc-time-play aria-pressed="false" aria-label="'+fcUi('Play physical time','Reproducir tiempo físico')+' '+letter+'">▶</button></div>'+
      '<div class="fcViewPlaybackOptions"><label class="fcViewPlaybackRate"><span>'+fcUi('Speed','Velocidad')+'</span><select data-fc-time-rate aria-label="'+fcUi('Playback speed for view','Velocidad de reproducción de vista')+' '+letter+'">'+
      FC_INDEPENDENT_RATES.map(rate=>'<option value="'+rate+'" '+(rate===1?'selected':'')+'>'+rate+'×</option>').join('')+'</select></label>'+
      '<label class="fcViewPlaybackLoop"><input type="checkbox" data-fc-time-loop><span>'+fcUi('Loop','Bucle')+'</span></label></div></div>':'')+
    (mapping&&view!=='A'?'<label class="fcViewCopyFrom"><span>'+fcUi('Copy source','Copiar fuente')+'</span>'+
      '<select data-fc-copy-source aria-label="'+fcUi('Copy original field source from another view into view','Copiar fuente original de otra vista a la vista')+' '+letter+'">'+
      '<option value="">'+fcUi('From view…','Desde vista…')+'</option></select></label>':'')+
    (mapping?fcCameraPresetMenu(letter):'')+
    '<div class="fcViewZoom"><button type="button" data-fc-zoom="in" aria-label="'+fcUi('Zoom in','Acercar')+' '+letter+'" title="'+fcUi('Zoom in','Acercar')+'">+</button><button type="button" data-fc-zoom="out" aria-label="'+fcUi('Zoom out','Alejar')+' '+letter+'" title="'+fcUi('Zoom out','Alejar')+'">−</button><button type="button" data-fc-fit="1" aria-label="'+fcUi('Fit view','Ajustar vista')+' '+letter+'" title="'+fcUi('Fit visible mesh; linked cameras fit all','Ajustar malla visible; cámaras enlazadas ajustan todas')+'">'+fcUi('Fit','Ajustar')+'</button></div>';
  if(mapping){
    const holder=document.createElement('div');holder.className='fcPhysicalMenu';holder.dataset.fcRegions='1';
    const dim=document.createElement('label');dim.className='fcDimensionSwitch';
    dim.innerHTML='<input type="checkbox" data-fc-dimensions checked> '+fcUi('Dimensions','Cotas');
    bar.append(dim,holder);
    dim.querySelector('input').addEventListener('change',e=>{
      if(view==='A'){
        const actual=document.getElementById('fvShowDimensions');if(actual){actual.checked=e.target.checked;actual.dispatchEvent(new Event('change',{bubbles:true}))}
      }else{
        const state=view==='B'?fcState:fcExtraViews.find(x=>x.id===Number(view));
        if(!state)return;fcPhysicalFor(state).dimensions=e.target.checked;
        if(view==='B')fcRender();else fcExtraRender(state)
      }
    })
  }
  // Keep the original physical axes SVG over the GPU scene, but put their
  // source-backed numeric XYZ readout BELOW the canvas. Long metal+mold
  // measurements otherwise cover the mesh/time badge in narrow A–D panes.
  if(mapping&&view==='A'){
    const metrics=viewport.querySelector('.fvMeshDimensions'),
      scaleDock=viewport.querySelector('.fvRegionScaleDock'),
      caption=viewport.querySelector('.fcViewportCaption');
    if(metrics&&caption)caption.appendChild(metrics);
    // Preserve the original live Field legend and every actual material
    // scale; only their parent moves out of the rendered mesh scene.
    if(scaleDock&&caption)caption.appendChild(scaleDock)
  }
  if(mapping&&view!=='A'){
    const scene=viewport.querySelector('.fcViewportScene'),
      caption=viewport.querySelector('.fcViewportCaption');
    if(scene){
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.classList.add('fcMetricAxes');svg.setAttribute('role','img');
      svg.setAttribute('aria-label',fcUi('Physical OpenFOAM mesh dimensions','Dimensiones físicas de malla OpenFOAM'));
      const dims=document.createElement('div');dims.className='fcMetricBounds';
      dims.setAttribute('aria-live','polite');dims.hidden=true;
      scene.append(svg);
      if(caption)caption.appendChild(dims);else scene.appendChild(dims)
    }
    if(caption){
      const primaryLegend=viewport.querySelector('.fcLegend');
      if(primaryLegend)caption.appendChild(primaryLegend);
      const legends=document.createElement('div');legends.className='fcPhysicalLegends';
      caption.appendChild(legends)
    }
  }
  // Arrange the original interactive nodes into distinct source, transport
  // and display rows before binding. No duplicated selectors or clocks.
  const row=(name,selectors)=>{
    const items=selectors.map(selector=>bar.querySelector(selector)).filter(Boolean);
    if(!items.length)return;
    const group=document.createElement('div');group.className='fcToolbarRow '+name;
    for(const item of items)group.appendChild(item);
    bar.appendChild(group)
  };
  const photo=document.createElement('button');photo.type='button';photo.className='btn fcPhotoHd';photo.dataset.fcPhoto=String(view);photo.textContent=fcUi('HD Photo','Foto HD');photo.title=fcUi('Export this 3D view as high-resolution PNG','Exportar esta vista 3D como PNG de alta resolución');photo.setAttribute('aria-label',photo.title+' · '+letter);
  photo.addEventListener('click',()=>window.FoamLensMultiPanelExport?.openPhoto?.(String(view)));bar.appendChild(photo);
  row('fcToolbarSource',['.fcMoveHandle','.fcPhotoHd','.fcQuickCase','.fcViewDiffLabel']);
  row('fcToolbarSourceDetail',['.fcViewSourceDetails','.fcViewCopyFrom']);
  row('fcToolbarTime',['.fcViewTimePicker']);
  row('fcToolbarDisplay',['.fcViewportCameraPresets','.fcViewZoom','.fcDimensionSwitch']);
  row('fcToolbarMaterials',['.fcPhysicalMenu']);
  viewport.insertBefore(bar,viewport.firstChild);
  bar.querySelectorAll('[data-fc-bind]').forEach(mirror=>mirror.addEventListener('change',()=>{
    const source=document.getElementById(mapping[mirror.dataset.fcBind]);if(!source)return;
    source.value=mirror.value;source.dispatchEvent(new Event('change',{bubbles:true}));fcScheduleToolbarSync()
  }));
  bar.querySelector('[data-fc-copy-source]')?.addEventListener('change',async event=>{
    const from=event.target.value;event.target.value='';
    if(!from)return;
    try{await fcCopyFieldSourceToView(from,view)}
    catch(error){fcCopySourceStatus(view,String(error?.message||error),true)}
    finally{fcScheduleToolbarSync()}
  });
  bar.querySelector('[data-fc-independent-time]')?.addEventListener('change',event=>{
    fcStopIndependentPlayback(view);
    fcSetIndependentTime(view,event.target.value)
  });
  bar.querySelectorAll('[data-fc-time-step]').forEach(button=>
    button.addEventListener('click',()=>{
      fcStopIndependentPlayback(view);
      fcIndependentTimeStep(view,Number(button.dataset.fcTimeStep))
    }));
  bar.querySelector('[data-fc-time-play]')?.addEventListener('click',()=>
    fcToggleIndependentPlayback(view));
  bar.querySelector('[data-fc-time-rate]')?.addEventListener('change',event=>
    fcSetIndependentPlaybackOptions(view,{rate:event.target.value}));
  bar.querySelector('[data-fc-time-loop]')?.addEventListener('change',event=>
    fcSetIndependentPlaybackOptions(view,{loop:event.target.checked}));
  // Collapse and focus restoration are native details behavior; leaving this
  // menu never drops or re-creates the live original Case/Field controls.
  const sourceDetails=bar.querySelector('.fcViewSourceDetails');
  sourceDetails?.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||!sourceDetails.open)return;
    event.preventDefault();sourceDetails.open=false;
    sourceDetails.querySelector('summary')?.focus()
  });
  for(const [name,factor] of [['in',.8],['out',1.25]])bar.querySelector('[data-fc-zoom="'+name+'"]').addEventListener('click',()=>fcZoomViewport(mapping?view:'B',factor));
  bar.querySelector('[data-fc-fit]')?.addEventListener('click',()=>fcFitViewport(mapping?view:'B'));
  if(mapping){
    const cameraMenu=bar.querySelector('.fcViewportCameraPresets');
    cameraMenu?.querySelectorAll('[data-fc-camera-preset]').forEach(button=>
      button.addEventListener('click',()=>{
        if(!fcSetViewportCamera(view,button.dataset.fcCameraPreset))return;
        // Do not strand keyboard focus on a button inside a closed details.
        const details=button.closest('details');if(details){
          details.open=false;details.querySelector('summary')?.focus()
        }
      }));
    cameraMenu?.querySelectorAll('[data-fc-projection]').forEach(button=>
      button.addEventListener('click',()=>{
        if(!fcSetViewportProjection(view,button.dataset.fcProjection))return;
        const details=button.closest('details');if(details){
          details.open=false;details.querySelector('summary')?.focus()
        }
      }));
    cameraMenu?.addEventListener('keydown',event=>{
      const buttons=[...cameraMenu.querySelectorAll('[data-fc-camera-preset], [data-fc-projection]')];
      const index=buttons.indexOf(document.activeElement);
      if(event.key==='Escape'&&cameraMenu.open){
        event.preventDefault();cameraMenu.open=false;
        cameraMenu.querySelector('summary')?.focus();return
      }
      if(index<0||!['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
      event.preventDefault();
      const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:
        (index+(['ArrowRight','ArrowDown'].includes(event.key)?1:-1)+buttons.length)%buttons.length;
      buttons[next]?.focus()
    });
    const canvas=viewport.querySelector('canvas');
    // Camera motion on original A or compare canvases changes active preset.
    canvas?.addEventListener('pointermove',event=>{
      if(event.buttons)fcScheduleCameraPresetSync()
    });
    canvas?.addEventListener('wheel',fcScheduleCameraPresetSync,{passive:true});
    canvas?.addEventListener('dblclick',fcScheduleCameraPresetSync);
    fcScheduleCameraPresetSync()
  }
  const handle=bar.querySelector('.fcMoveHandle');
  fcBindViewportDrag(handle,viewport);
  fcScheduleToolbarSync()
}

// Independent multi-region GPU scenes and metric overlays for B/C/D.
// A continues to own its proven fvRegionScene, but now exposes it in its own view.
function fcPhysicalFor(state){
  if(!state._fcPhysical)state._fcPhysical={caseId:null,choices:new Map(),savedByCase:new Map(),layers:new Map(),seq:0,dimensions:true,errors:new Map()};
  return state._fcPhysical
}
function fcPhysicalRelease(state,{clearChoices=false}={}){
  if(!state)return;
  const scene=fcPhysicalFor(state);scene.seq++;
  for(const layer of scene.layers.values())fvRegionReleaseLayer(layer);
  scene.layers.clear();scene.errors.clear();
  if(clearChoices){scene.choices.clear();scene.caseId=null}
}
// Physical region metadata may arrive after the view is mounted (native case
// indexing, late region scans). Keep a real available field and a component
// supported by that field; never manufacture an absent source option.
function fcReconcilePhysicalChoice(choice,groups,preferred=''){
  if(!choice||!groups?.length)return false;
  // The same OpenFOAM name may describe a cell, face or point field.
  // Preserve the storage association in each region choice instead of
  // silently reselecting an unrelated group when metadata is refreshed.
  const exact=groups.filter(g=>g.name===choice.field&&
    (!choice.storage||String(g.storage||'')===String(choice.storage)));
  const preferredGroups=groups.filter(g=>g.name===preferred);
  const group=(exact.length===1?exact[0]:null)||
    (preferredGroups.length===1?preferredGroups[0]:null)||groups[0];
  const allowed=fvFieldComponents(group);
  const component=allowed.some(item=>item.v===choice.component)?choice.component:
    (allowed[0]?.v||'value');
  const storage=String(group.storage||'');
  const changed=choice.field!==group.name||choice.component!==component||String(choice.storage||'')!==storage;
  choice.field=group.name;choice.component=component;choice.storage=storage;
  return changed
}
// B/C/D must show the complete real physical body on first load: the
// selected 'Region' is the active field, not a command to hide its mold.
// Respect explicit per-case user hiding after the default all-regions view.
function fcPhysicalChoiceList(state,c,primary){
  const scene=fcPhysicalFor(state),key=String(c?.id??'');
  if(scene.caseId!==key){
    if(scene.caseId!==null)scene.savedByCase.set(scene.caseId,new Map([...scene.choices].map(([region,choice])=>[region,{...choice}])));
    fcPhysicalRelease(state,{clearChoices:true});
    scene.caseId=key;
    scene.choices=new Map([...scene.savedByCase.get(key)||[]].map(([region,choice])=>[region,{...choice}]));
  }
  const regions=c?fvRegionNames(c):[],allowed=new Set(regions);
  for(const region of [...scene.choices.keys()])if(!allowed.has(region))scene.choices.delete(region);
  for(const region of regions){
    const fields=fvFieldGroups(c,region,null,'any').filter(g=>['scalar','vector'].includes(g.kind));
    const preferred=state.fieldName||'';
    if(!scene.choices.has(region))
      scene.choices.set(region,{visible:true,visibilityExplicit:false,field:'',component:'value',opacity:region===primary?1:.48,palette:'viridis'});
    // Preserve user visibility/opacity/palette and any still-valid selection.
    // When indexed metadata arrives later, repair ONLY invalid field/component
    // selections using real source groups (vector defaults to magnitude).
    const choice=scene.choices.get(region);
    if(!choice.visibilityExplicit)choice.visible=true;
    fcReconcilePhysicalChoice(choice,fields,preferred)
  }
  return regions
}
function fcPhysicalViewContext(view){
  if(view==='A')return{view,c:fvCase(),primary:document.getElementById('fvRegion')?.value||'',state:fvState,viewport:document.getElementById('fcViewGrid')?.querySelector('#fvCanvas')?.closest('.fvViewport')};
  const state=view==='B'?fcState:fcExtraViews.find(v=>v.id===Number(view));
  const c=view==='B'?fcCase():state?fcExtraCase(state):null;
  const primary=view==='B'?fcRegion():state?fcExtraRegion(state):'';
  const viewport=view==='B'?document.getElementById('fcViewport'):state?fcExtraDom(state.id,'Viewport'):null;
  return state?{view,c,primary,state,viewport}:null
}
// Region overlays belong to ONE source case and ONE viewport. Selecting
// multiple physical regions is not the same action as adding a 3D B view.
// All and Only selected are explicit choices that survive catalogue refresh.
function fcApplyRegionVisibility(ctx,mode){
  if(!ctx?.c||!['all','primary'].includes(mode))return false;
  const names=fvRegionNames(ctx.c);
  if(!names.length)return false;
  if(ctx.view!=='A')fcPhysicalChoiceList(ctx.state,ctx.c,ctx.primary);
  for(const region of names){
    const choice=ctx.view==='A'?fvRegionChoice(ctx.c,region):fcPhysicalFor(ctx.state).choices.get(region);
    if(!choice)continue;
    choice.visible=mode==='all'||region===ctx.primary;
    choice.visibilityExplicit=true;
  }
  if(ctx.view==='A'){fvRegionApplyVisibility(ctx.c);fcPhysicalMenu('A')}
  else fcPhysicalReload(ctx);
  return true
}
// Multi-region controls open by default on a real multi-region case.
// A user can collapse one viewport without changing any other viewport.
function fcPhysicalMenuExpanded(holder,count){
  // Advanced metal/mold styling belongs behind one explicit disclosure, not
  // two automatically expanded per-view panels that push the original GPU scene offscreen.
  return holder.dataset.fcRegionsExpanded==='true';
}
function fcApplyPhysicalPalette(ctx,region,palette){
  if(!ctx?.c||region===ctx.primary||!['viridis','turbo','coolwarm'].includes(palette))return false;
  const scene=ctx.view==='A'?fvRegionScene:fcPhysicalFor(ctx.state);
  const choice=ctx.view==='A'?fvRegionChoice(ctx.c,region):scene.choices.get(region);
  if(!choice)return false;
  choice.palette=palette;
  // Recolor only the existing measured GPU buffer. Geometry-only layers
  // stay neutral; no other region, viewport or scientific field is changed.
  const layer=scene.layers.get(region);
  if(layer)fvRegionRecolorLayer(layer,choice);
  if(ctx.view==='A'){
    fvRegionUpdateLegend(region);fvRegionRefreshList();fvRender();
  }else if(ctx.view==='B')fcRender();
  else fcExtraRender(ctx.state);
  return true
}
// Primary opacity is controlled by the ORIGINAL 3D visual input, not by
// the secondary-overlay scene. Respect the existing linked/independent
// visual setting for B/C/D rather than making a fake per-region primary alpha.
function fcPhysicalPrimaryOpacityInput(ctx){
  if(!ctx)return null;
  const linked=ctx.view!=='A'&&fcVisualsSynced();
  const id=ctx.view==='A'||linked?'fvOpacity':
    ctx.view==='B'?'fcView2Opacity':'fcExtra'+Number(ctx.state?.id)+'Opacity';
  return document.getElementById(id)
}
function fcPhysicalOpacityValue(ctx,region,choice){
  if(region===ctx.primary){
    const control=fcPhysicalPrimaryOpacityInput(ctx);
    if(control&&Number.isFinite(Number(control.value)))
      return Math.max(.05,Math.min(1,Number(control.value)))
  }
  return Math.max(.05,Math.min(1,Number(choice?.opacity??1)))
}
function fcSetPhysicalOpacity(ctx,region,choice,raw){
  if(!ctx||!choice||!Number.isFinite(Number(raw)))return false;
  const opacity=Math.max(.05,Math.min(1,Number(raw)));
  if(region===ctx.primary){
    const original=fcPhysicalPrimaryOpacityInput(ctx);
    if(!original)return false;
    choice.opacity=opacity;
    original.value=String(opacity);
    // Existing visual listeners update the measured primary renderer, and
    // linked camera/visual policy remains exactly as the user configured it.
    original.dispatchEvent(new Event('input',{bubbles:true}));
    return true
  }
  choice.opacity=opacity;
  if(ctx.view==='A')fvRender();
  else if(ctx.view==='B')fcRender();
  else fcExtraRender(ctx.state);
  return true
}
function fcSyncPhysicalOpacitySliders(holder,ctx,catalog){
  // Native input-range nodes must survive live drags and toolbar re-renders.
  // Changing values programmatically only affects non-focused sliders.
  const choices=new Map(catalog.map(({region,ch})=>[region,ch]));
  for(const row of holder.querySelectorAll('[data-fc-region]')){
    const slider=row.querySelector('[data-fc-region-opacity]');
    if(!slider||slider===document.activeElement)continue;
    const ch=choices.get(row.dataset.fcRegion);
    if(!ch)continue;
    const opacity=fcPhysicalOpacityValue(ctx,row.dataset.fcRegion,ch);
    if(Number(slider.value)!==opacity)slider.value=String(opacity)
  }
}
function fcPhysicalMenu(view){
  const ctx=fcPhysicalViewContext(view),bar=ctx?.viewport?.querySelector('[data-fc-toolbar]');
  if(!ctx||!bar)return;
  const holder=bar.querySelector('[data-fc-regions]');if(!holder)return;
  const names=ctx.c?fvRegionNames(ctx.c):[];
  if(view!=='A')fcPhysicalChoiceList(ctx.state,ctx.c,ctx.primary);
  const choice=region=>view==='A'?fvRegionChoice(ctx.c,region):fcPhysicalFor(ctx.state).choices.get(region);
  const catalog=names.map(region=>{
    const groups=fvFieldGroups(ctx.c,region,null,'any').filter(g=>['scalar','vector'].includes(g.kind));
    const ch=choice(region);
    if(view==='A')fcReconcilePhysicalChoice(ch,groups,document.getElementById('fvField')?.value||'');
    return{region,ch,groups}
  });
  // A menu's options are source-owned. The region name/selection alone does
  // not change when a new field is indexed, so include every REAL field and
  // supported vector component in the refresh signature.
  const locale=document.getElementById('language')?.value||document.documentElement?.lang||'en';
  const key=JSON.stringify([locale,ctx.c?.id,ctx.primary,...catalog.map(({region,ch,groups})=>[
    region,ch?.visible,ch?.visibilityExplicit,ch?.field,ch?.storage,ch?.component,ch?.palette,
    view==='A'?'':fcPhysicalFor(ctx.state).errors.get(region),
    groups.map(g=>[g.name,g.kind,String(g.storage||''),fvFieldComponents(g).map(x=>x.v)])
  ])]);
  if(holder.dataset.fcMenuKey===key){
    fcSyncPhysicalOpacitySliders(holder,ctx,catalog);
    return
  }
  holder.dataset.fcMenuKey=key;
  const expanded=fcPhysicalMenuExpanded(holder,names.length);
  const rows=catalog.map(({region,ch,groups})=>{
    const matches=groups.filter(g=>g.name===ch.field&&(!ch.storage||String(g.storage||'')===String(ch.storage)));
    const field=matches.length===1?matches[0]:null;
    const components=field?fvFieldComponents(field):[{v:'value',t:fcUi('Value','Valor')}];
    const selection=ch.component||'value';
    return '<div class="fcPhysicalRegionRow" data-fc-region="'+fcEsc(region)+'">'+
      '<label class="fcPhysicalToggle"><input type="checkbox" data-fc-visible '+(ch.visible?'checked':'')+' aria-label="'+fcUi('Display region','Mostrar región')+' '+fcEsc(region||fcUi('Default region','Región predeterminada'))+'"> <b>'+fcEsc(region||fcUi('Default region','Región predeterminada'))+'</b></label>'+
      '<select data-fc-region-field aria-label="'+fcUi('Property for region','Propiedad de región')+' '+fcEsc(region)+'">'+
      groups.map(g=>'<option value="'+fcEsc(g.name)+'" data-storage="'+fcEsc(g.storage||'')+'" '+(g.name===ch.field&&String(g.storage||'')===String(ch.storage||'')?'selected':'')+'>'+fcEsc(g.name)+' · '+fcEsc(fvAssociationLabel(g.storage))+'</option>').join('')+'</select>'+
      '<select data-fc-region-comp aria-label="'+fcUi('Component for region','Componente de región')+' '+fcEsc(region)+'">'+
      components.map(o=>'<option value="'+fcEsc(o.v)+'" '+(o.v===selection?'selected':'')+'>'+fcEsc(o.t)+'</option>').join('')+'</select>'+
      (region===ctx.primary
        ? '<span class="fcPhysicalPrimaryPalette">'+fcUi('Primary view palette','Paleta de la vista principal')+'</span>'
        : '<select data-fc-region-palette aria-label="'+fcUi('Colormap for region','Mapa de color de región')+' '+fcEsc(region)+'">'+
          ['viridis','turbo','coolwarm'].map(p=>'<option value="'+p+'" '+(fvRegionPalette(ch)===p?'selected':'')+'>'+({viridis:'Viridis',turbo:'Turbo',coolwarm:'Cool–warm'}[p])+'</option>').join('')+'</select>')+
      '<label class="fcPhysicalOpacity">'+fcUi('Opacity','Opacidad')+' <input type="range" data-fc-region-opacity min=".05" max="1" step=".05" value="'+fcPhysicalOpacityValue(ctx,region,ch)+'"></label>'+
      '<span class="fcPhysicalRegionStatus" data-fc-region-status>'+fcEsc(view==='A'?'':fcPhysicalFor(ctx.state).errors.get(region)||'')+'</span></div>'
  }).join('');
  const visible=names.filter(name=>choice(name)?.visible).length;
  holder.innerHTML='<details '+(expanded?'open':'')+'><summary>'+fcUi('Physical regions','Regiones físicas')+' · '+visible+'/'+names.length+'</summary>'+
    (names.length>1?'<div class="fcPhysicalActions" role="group" aria-label="'+fcUi('Visible physical regions in this view','Regiones físicas visibles en esta vista')+'">'+
      '<button class="btn tiny" type="button" data-fc-region-all>'+fcUi('Show all regions','Mostrar todas las regiones')+'</button>'+
      '<button class="btn tiny" type="button" data-fc-region-primary>'+fcUi('Only selected region','Solo la región seleccionada')+'</button></div>':'')+
    '<div class="fcPhysicalRows">'+(rows||'<span class="smallnote">'+fcUi('No physical regions for this case','Sin regiones físicas para este caso')+'</span>')+'</div></details>';
  fcSyncPhysicalOpacitySliders(holder,ctx,catalog);
  const regionDetails=holder.querySelector('details');
  regionDetails?.addEventListener('toggle',()=>{
    // A removed/rebuilt details node cannot overwrite this viewport's choice.
    if(regionDetails.isConnected&&holder.contains(regionDetails))
      holder.dataset.fcRegionsExpanded=regionDetails.open?'true':'false';
  });
  holder.querySelector('[data-fc-region-all]')?.addEventListener('click',()=>fcApplyRegionVisibility(ctx,'all'));
  holder.querySelector('[data-fc-region-primary]')?.addEventListener('click',()=>fcApplyRegionVisibility(ctx,'primary'));
  holder.querySelectorAll('[data-fc-region]').forEach(row=>{
    const region=row.dataset.fcRegion,ch=choice(region),groups=catalog.find(entry=>entry.region===region)?.groups||[];
    row.querySelector('[data-fc-visible]').onchange=e=>{
      ch.visible=e.target.checked;ch.visibilityExplicit=true;if(view==='A'){fvRegionApplyVisibility(ctx.c);fcPhysicalMenu('A')}else fcPhysicalReload(ctx)
    };
    const forwardPrimary=(kind,value)=>{
      if(region!==ctx.primary)return false;
      const source=document.getElementById(fcViewSourceMap(view)?.[kind]);
      if(!source)return false;
      const matches=[...source.options].filter(option=>option.value===value);
      if(!matches.length)return false;
      // A same-named source field can exist on cells and faces. Updating
      // only select.value silently chooses the first matching association,
      // even if the overlay's user selected the other one.
      if(kind==='Field'&&matches.length>1){
        const exact=matches.find(option=>String(option.dataset?.storage||'')===String(ch.storage||''));
        if(!exact)return false;
        exact.selected=true
      }else if(kind==='Field'&&ch.storage&&matches[0]?.dataset?.storage&&
        String(matches[0].dataset.storage)!==String(ch.storage))return false;
      else source.value=value;
      // The selected region is owned by the ORIGINAL A/B/C/D Field controller.
      // Forward changes through its real selection listener: changing the
      // overlay metadata alone never updates the primary GPU field.
      source.dispatchEvent(new Event('change',{bubbles:true}));
      return true
    };
    row.querySelector('[data-fc-region-field]').onchange=e=>{
      ch.field=e.target.value;
      ch.storage=String(e.target.selectedOptions?.[0]?.dataset?.storage||'');
      fcReconcilePhysicalChoice(ch,groups,e.target.value);
      if(forwardPrimary('Field',ch.field))return;
      if(view==='A'){
        // A secondary region owns its measured overlay independently.
        fcPhysicalMenu('A');fvRegionLoadFrame(ctx.c,fvState.time).catch(console.error);fvRegionRefreshList()
      }else fcPhysicalReload(ctx)
    };
    row.querySelector('[data-fc-region-comp]').onchange=e=>{
      ch.component=e.target.value;
      if(forwardPrimary('Component',ch.component))return;
      if(view==='A')fvRegionLoadFrame(ctx.c,fvState.time).catch(console.error);else fcPhysicalReload(ctx)
    };
    row.querySelector('[data-fc-region-palette]')?.addEventListener('change',e=>fcApplyPhysicalPalette(ctx,region,e.target.value));
    row.querySelector('[data-fc-region-opacity]').oninput=e=>
      fcSetPhysicalOpacity(ctx,region,ch,e.target.value)
  })
}
function fcPhysicalReload(ctx){
  const state=ctx.state;fcPhysicalMenu(ctx.view);
  const redraw=()=>ctx.view==='B'?fcRender():fcExtraRender(state);
  const time=state.time;
  if(Number.isFinite(time))fcPhysicalLoad(state,ctx.c,ctx.primary,time,redraw).catch(e=>console.error('Field physical regions:',e))
  else redraw()
}
async function fcPhysicalLoad(state,c,primary,time,redraw){
  const scene=fcPhysicalFor(state),regions=fcPhysicalChoiceList(state,c,primary),seq=++scene.seq;
  // Do NOT clear or redraw the old physical scene while the next time is
  // still reading. Clearing before every await caused an empty/misfitted
  // mold/metal frame to flash between genuine OpenFOAM timesteps.
  const nextLayers=new Map(),nextErrors=new Map();
  const current=()=>seq===scene.seq;
  const discard=()=>{
    for(const [region,layer] of nextLayers)
      if(scene.layers.get(region)!==layer)fvRegionReleaseLayer(layer)
  };
  if(c&&Number.isFinite(fcPhysicalNumber(time))&&state.renderer){
    for(const region of regions){
      if(!current()){discard();return}
      const choice=scene.choices.get(region);
      if(region===primary||!choice?.visible)continue;
      try{
        const fields=fvFieldGroups(c,region,null,'any').filter(g=>['scalar','vector'].includes(g.kind)),
          matching=fields.filter(g=>g.name===choice.field&&
            (!choice.storage||String(g.storage||'')===String(choice.storage))),
          group=matching.length===1?matching[0]:null,exact=group?fvRegionExactTime(group.times,time):undefined;
        let frame=null,mesh=null,reason='';
        if(exact!==undefined){
          frame=await fvLoadFrameData(c,group,region,exact,choice.component,{includeBoundary:false});
          mesh=frame.mesh
        }else{
          mesh=await fvRegionGeometryAtTime(c,region,time);
          reason=fcUi('Geometry only; no measured field at t = ','Solo geometría; sin campo medido en t = ')+fcFmt(time)+' s'
        }
        if(!current()){discard();return}
        if(!mesh)throw new Error(fcUi('Physical mesh is unavailable for this region/time.','No existe malla física para esta región/tiempo.'));
        const data={...frame,group,sourceTime:exact===undefined?null:exact,status:reason};
        const layer=fvRegionBuildLayer(region,mesh,data,choice,time,state.renderer);
        if(layer)nextLayers.set(region,layer)
      }catch(error){
        if(!current()){discard();return}
        nextErrors.set(region,String(error?.message||error))
      }
    }
  }
  if(!current()){discard();return}
  // Atomic original-GPU swap: only now can the next physical time become
  // visible. The linked camera measures the completed union of regions.
  for(const [region,layer] of scene.layers)
    if(nextLayers.get(region)!==layer)fvRegionReleaseLayer(layer);
  scene.layers=nextLayers;scene.errors=nextErrors;
  redraw()
}
// Common depth policy for B/C/D: opaque sources first, then transparent
// surfaces sorted by view-axis depth; mesh edges last without depth writes.
// This is a region-centroid fallback, not the primary A weighted-OIT engine.
function fcPhysicalRenderLayers(state,visual,primaryCommands=[]){
  const renderer=state?.renderer,scene=state?fcPhysicalFor(state):null;if(!renderer||!scene)return;
  const gl=renderer.gl,camera=fcCameraFor(state,state.mesh),commands=primaryCommands.slice(),edges=[];
  const add=(layer,positions,colors,count,alpha,faceField=false)=>{
    if(!positions||!colors||!count)return;
    commands.push({mesh:layer.mesh,positions,colors,count,alpha,faceField})
  };
  for(const region of [...scene.layers.keys()].sort((a,b)=>a.localeCompare(b))){
    const layer=scene.layers.get(region),choice=scene.choices.get(region);
    if(!layer||!choice?.visible||layer.gl!==gl)continue;
    const opacity=fvClamp(choice.opacity,.1,1),faceField=layer.faceFieldCount>0;
    if(visual.surface){add(layer,layer.surfacePos,layer.surfaceColor,layer.surfaceCount,faceField?Math.min(opacity,.14):opacity);
      if(faceField)add(layer,layer.faceFieldPos,layer.faceFieldColor,layer.faceFieldCount,opacity,true)}
    if(visual.edges&&layer.edgeCount)edges.push({layer,opacity})
  }
  const cp=Math.cos(camera.pitch),forward=[-cp*Math.sin(camera.yaw),-Math.sin(camera.pitch),-cp*Math.cos(camera.yaw)];
  const depth=c=>{const m=c.mesh;if(!fcValidFitMesh(m))return -Infinity;return m.boundsMin.reduce((sum,v,i)=>sum+(v/2+m.boundsMax[i]/2-camera.target[i])*forward[i],0)};
  const opaque=c=>fvSurfaceDepthWritable(c.alpha,{faceField:c.faceField===true});
  const draw=c=>{gl.depthFunc(gl.LEQUAL);gl.depthMask(opaque(c));fvBindDraw(renderer,c.positions,c.colors,c.count,gl.TRIANGLES,c.alpha)};
  try{
    for(const c of commands.filter(opaque))draw(c);
    for(const c of commands.filter(c=>!opaque(c)).sort((a,b)=>depth(b)-depth(a)))draw(c);
    gl.depthMask(false);
    for(const e of edges)fvBindDraw(renderer,e.layer.edgePos,e.layer.edgeColor,e.layer.edgeCount,gl.LINES,Math.min(1,e.opacity+.07));
  }finally{gl.depthMask(true)}
}
function fcPrimaryDrawCommands(state,renderer,visual,storage){
  const commands=[],add=(positions,colors,count,alpha,faceField=false)=>{if(positions&&colors&&count)commands.push({mesh:state.mesh,positions,colors,count,alpha,faceField})};
  if(fcPhysicalFor(state).choices.get(state.region)?.visible===false)return commands;
  const opacity=visual.opacity,face=storage==='surface',interior=visual.slice||visual.iso;
  if(visual.surface){
    add(renderer.surfacePos,renderer.surfaceColor,renderer.surfaceCount,face?Math.min(opacity,.16):interior?Math.min(opacity,.28):opacity);
    if(face)add(renderer.faceFieldPos,renderer.faceFieldColor,renderer.faceFieldCount,opacity,true)
  }
  if(!face&&visual.slice)add(renderer.slicePos,renderer.sliceColor,renderer.sliceCount,fvClamp(document.getElementById('fvSliceOpacity')?.value??.96,.05,1));
  if(!face&&visual.iso)add(renderer.isoPos,renderer.isoColor,renderer.isoCount,fvClamp(document.getElementById('fvIsoOpacity')?.value??.88,.05,1));
  return commands
}
function fcPhysicalBoundsFor(state){
  const scene=fcPhysicalFor(state),meshes=[];
  const primary=state.region||'',main=scene.choices.get(primary);
  if(state.mesh&&(!main||main.visible))meshes.push(state.mesh);
  for(const [region,layer] of scene.layers)if(scene.choices.get(region)?.visible&&layer?.mesh)meshes.push(layer.mesh);
  return fvRegionUnionBounds(meshes)
}
function fcPhysicalOverlayFor(view,state,canvas,mvp,camera){
  const viewport=view==='B'?document.getElementById('fcViewport'):fcExtraDom(state.id,'Viewport');
  if(!viewport||!canvas)return;
  const svg=viewport.querySelector('.fcMetricAxes'),readout=viewport.querySelector('.fcMetricBounds');
  if(!svg||!readout)return;
  const show=viewport.querySelector('[data-fc-dimensions]')?.checked!==false,bounds=fcPhysicalBoundsFor(state),
    w=canvas.width,h=canvas.height;
  svg.setAttribute('viewBox','0 0 '+w+' '+h);
  if(!show||!bounds){svg.innerHTML='';readout.textContent=show?fcUi('No valid mesh dimensions','Sin dimensiones de malla válidas'):'';readout.hidden=!show;return}
  const span=bounds.max.map((v,i)=>v-bounds.min[i]),labels=['X','Y','Z'].map((name,i)=>{
    const u=fvMetricScale(span[i]);return name+': '+fvMetricLabel(bounds.min[i],u)+' → '+
      fvMetricLabel(bounds.max[i],u)+' '+u.unit+' (Δ'+fvMetricLabel(span[i],u)+' '+u.unit+')'
  });
  readout.textContent=labels.join(' | ')+' · '+(camera?.projection==='perspective'?fcUi('Perspective','Perspectiva'):fcUi('Orthographic · true aspect ratio','Ortográfica · escala real'));readout.hidden=false;
  svg.innerHTML=fvPhysicalAxesMarkup(bounds,mvp,w,h,canvas.getBoundingClientRect?.().width||w)
}
function fcPhysicalCaption(state,view){
  const viewport=view==='B'?document.getElementById('fcViewport'):fcExtraDom(state.id,'Viewport');
  const dock=viewport?.querySelector('.fcPhysicalLegends');if(!dock)return;
  const scene=fcPhysicalFor(state);
  const key=JSON.stringify([scene.seq,state.region,[...scene.choices].map(([r,ch])=>[r,ch.visible,ch.field,ch.storage,ch.component,ch.opacity,ch.palette])]);
  if(dock.dataset.fcCaptionKey===key)return;dock.dataset.fcCaptionKey=key;
  dock.innerHTML=[...scene.choices].filter(([region,ch])=>ch.visible&&region!==state.region).map(([region,ch])=>{
    const layer=scene.layers.get(region),error=scene.errors.get(region);
    return '<div class="fcPhysicalLegend"><b>'+fcEsc(region||fcUi('Default region','Región predeterminada'))+'</b> '+
      (error?'<span class="smallnote">'+fcEsc(error)+'</span>':fvRegionLegendMarkup(layer,ch))+'</div>'
  }).join('')
}

function fcStatsMarkup(label,mesh,range,parsed,storage,probe){
  if(!mesh||!range?.valid)return'<div class="fcStatsTitle" title="'+fcEsc(label)+'">'+fcEsc(label)+'</div><div class="smallnote">—</div>';
  const unit=fcUnit(parsed),suffix=unit?' '+fcEsc(unit):'',delta=Number(range.max)-Number(range.min),selected=probe&&Number.isFinite(Number(probe.value))?(probe.cell!=null?fcUi('Cell','Celda')+' #'+Number(probe.cell).toLocaleString():probe.face!=null?fcUi('Face','Cara')+' #'+Number(probe.face).toLocaleString():fcUi('Selected','Seleccionado'))+' · '+fcFmt(probe.value)+suffix:'—';
  return'<div class="fcStatsTitle" title="'+fcEsc(label)+'">'+fcEsc(label)+'</div><div class="fcStatsCells">'+
    '<div><span>'+fcUi('Cells','Celdas')+'</span><b>'+Number(mesh.cellCount||0).toLocaleString()+'</b></div>'+
    '<div><span>'+fcUi('Association','Asociación')+'</span><b>'+fcEsc(fvAssociationLabel(storage))+'</b></div>'+
    '<div><span>Min</span><b>'+fcFmt(range.min)+suffix+'</b></div>'+
    '<div><span>Max</span><b>'+fcFmt(range.max)+suffix+'</b></div>'+
    '<div><span>Δ</span><b>'+fcFmt(delta)+suffix+'</b></div>'+
    '<div><span>'+fcUi('Mean','Media')+'</span><b>'+fcFmt(range.mean)+suffix+'</b></div>'+
    '<div class="fcSelectedStat"><span>'+fcUi('Selected','Seleccionado')+'</span><b>'+fcEsc(selected)+'</b></div></div>'
}
function fcUpdateStatsGrid(){
  const root=document.getElementById('fcStatsGrid');if(!root)return;root.classList.toggle('hidden',!fcState.enabled);if(!fcState.enabled)return;
  const cards=[],primaryRange=fvFiniteRange(fvState.fieldValues||[]),primaryProbe=window.FoamLensFieldProbe?.getLast?.()||null;
  cards.push('<div class="fcStatsCard">'+fcStatsMarkup((fvCase()?.name||fcUi('View','Vista')+' 1')+' · '+(fvState.fieldName||'—'),fvState.mesh,primaryRange,fvState.fieldParsed,fvState.fieldStorage,primaryProbe)+'</div>');
  if(fcState.mesh&&fcState.fieldValues)cards.push('<div class="fcStatsCard">'+fcStatsMarkup((fcCase()?.name||fcUi('View','Vista')+' 2')+' · '+(fcState.fieldName||'—'),fcState.mesh,fcState.range,fcState.fieldParsed,fcState.fieldStorage,fcState.probe)+'</div>');
  for(const s of fcExtraViews)if(s.mesh&&s.fieldValues)cards.push('<div class="fcStatsCard">'+fcStatsMarkup((fcExtraCase(s)?.name||fcUi('View','Vista')+' '+s.id)+' · '+(s.fieldName||'—'),s.mesh,s.range,s.fieldParsed,s.storage,s.probe)+'</div>');
  root.innerHTML=cards.join('')
}
function fcDriveSharedCamera(canvas,state=fcState,meshFn=()=>state.mesh,renderFn=()=>{fcRender();fcRenderDifference();fcRenderExtras()}){
  if(!canvas||canvas.dataset.fcSharedCamera)return;canvas.dataset.fcSharedCamera='1';let drag=null;
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture?.(e.pointerId);const cam=fcCamerasLinked()?fvState.camera:fcCameraFor(state,meshFn());drag={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,yaw:cam.yaw,pitch:cam.pitch,distance:cam.distance,mode:e.button===1||e.button===2?'pan':fvState.interactionMode||'orbit'}});
  canvas.addEventListener('pointermove',e=>{canvas.style.cursor=fcProbeEnabled()?'crosshair':'';if(!drag)return;const cam=fcCamerasLinked()?fvState.camera:fcCameraFor(state,meshFn()),dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(drag.mode==='orbit'){cam.yaw=drag.yaw+dx*.008;cam.pitch=fvClamp(drag.pitch+dy*.008,-Math.PI/2+1e-4,Math.PI/2-1e-4)}else if(drag.mode==='pan'){fcPanCamera(cam,e.clientX-drag.lastX,e.clientY-drag.lastY,canvas);drag.lastX=e.clientX;drag.lastY=e.clientY}else if(drag.mode==='zoom')cam.distance=Math.max(1e-10,drag.distance*Math.exp(dy*.01));if(fcCamerasLinked())fvRender();else renderFn()});
  const end=()=>{drag=null};canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
  canvas.addEventListener('wheel',e=>{e.preventDefault();const cam=fcCamerasLinked()?fvState.camera:fcCameraFor(state,meshFn());cam.distance=Math.max(1e-10,cam.distance*Math.exp(e.deltaY*.001));if(fcCamerasLinked())fvRender();else renderFn()},{passive:false});
  canvas.addEventListener('dblclick',()=>{if(fcCamerasLinked())fvCameraFitCurrent();else fcFitViewport(state===fcState?'B':state.id)})
}
function fcInstallViewProbe(canvas,getContext){
  if(!canvas||canvas.dataset.fcProbe)return;canvas.dataset.fcProbe='1';let down=null;
  canvas.addEventListener('pointerdown',e=>{if(fcProbeEnabled())down={x:e.clientX,y:e.clientY}});
  canvas.addEventListener('click',e=>{if(!fcProbeEnabled())return;const d=down?Math.hypot(e.clientX-down.x,e.clientY-down.y):0;down=null;if(d>5)return;const ctx=getContext(),hit=fcPickView(ctx.mesh,ctx.values,ctx.storage,canvas,e,ctx.mvp());ctx.setProbe(hit);fcUpdateStatsGrid();ctx.render()})
}

function fcCase(){return cases.find(c=>String(c.id)===String(document.getElementById('fcCase')?.value))}
function fcRegion(){return document.getElementById('fcRegion')?.value||''}
function fcMode(){return document.getElementById('fcSync')?.value||'nearest'}
function fcCurrentFieldName(){return document.getElementById('fcField')?.value||fvState.fieldName||document.getElementById('fvField')?.value||''}
function fcSelectedAssociation(select){return String(select?.selectedOptions?.[0]?.dataset?.storage||'')}
function fcCurrentFieldStorage(){return fcSelectedAssociation(document.getElementById('fcField'))}
function fcCurrentComponent(){return document.getElementById('fcComponent')?.value||fvState.component||document.getElementById('fvComponent')?.value||'value'}
function fcMeshFor(c,region){return fvMeshes(c).find(g=>String(g.region||'')===String(region||'')&&g.complete)}
function fcFieldFor(c,region,name,association=''){
  // Never silently load "T" from a face field when the user chose "T"
  // in a volume (or vice versa). OpenFOAM association is source identity.
  const matching=fvFieldGroups(c,region,null,'any').filter(g=>
    g.name===name&&['scalar','vector'].includes(g.kind)&&
    (!association||String(g.storage||'')===association));
  return matching.length===1?matching[0]:null
}
function fcVectorFor(c,region,name){
 if(!c||!name)return null;
 const matches=fvFieldGroups(c,region,'vector','volume').filter(g=>g.name===name);
 return matches.length===1?matches[0]:null
}
// Vector glyphs and streamlines belong to View B's OWN original case/region.
// Source identity is not inherited from the A viewport's vector dropdown.
function fcVectorClockForView(state){
 const scalar=state?.sync,physicalTime=fcPhysicalNumber(scalar?.time);
 if(!scalar?.ok||!Number.isFinite(physicalTime))return{ok:false,reason:'scalar-physical-time-unavailable'};
 return{ok:true,time:physicalTime,mode:scalar.interpolated===true?'interpolate':'exact'}
}
function fcVectorClockMatches(state,vectorSync){
 // Original OpenFOAM time identity is stricter than numeric closeness.
 const target=fcPhysicalNumber(state?.sync?.time),actual=fcPhysicalNumber(vectorSync?.time);
 return vectorSync?.ok===true&&Number.isFinite(target)&&Number.isFinite(actual)&&target===actual
}
function fcRefreshVectorSource(c,region,elementId='fcVector'){
 const select=document.getElementById(elementId);if(!select)return;
 const before=select.value;
 const groups=c?fvFieldGroups(c,region,'vector','volume'):[];
 const counts=new Map();
 for(const g of groups)counts.set(g.name,(counts.get(g.name)||0)+1);
 const available=groups.filter(g=>g.name&&counts.get(g.name)===1);
 const options=available.map(g=>'<option value="'+fcEsc(g.name)+'">'+fcEsc(g.name)+'</option>').join('')||
   '<option value="">'+fcUi(groups.length?'Ambiguous cell vector sources':'No cell vector available',
   groups.length?'Fuentes vectoriales ambiguas':'Sin vector de celdas')+'</option>';
 fcExtraSetOptionMarkup(select,options,false);
 select.disabled=!available.length;
 if(available.some(g=>g.name===before))select.value=before;
 else select.value=available[0]?.name||''
}
// A C/D frame can become invalid after a missing original OpenFOAM field.
// Clearing JavaScript values alone does NOT clear an already presented WebGL
// backbuffer: the ordinary render path returns early when mesh is null.
// Blank ONLY an invalidated frame; never blank a measured scene mid-load.
function fcBlankInvalidFieldViewport(canvas,renderer,viewport){
  const gl=renderer?.gl;
  if(canvas&&gl&&typeof gl.viewport==='function'&&
     typeof gl.clearColor==='function'&&typeof gl.clear==='function'){
    gl.viewport(0,0,Math.max(1,canvas.width||1),Math.max(1,canvas.height||1));
    gl.clearColor(0,0,0,0);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  }
  for(const node of viewport?.querySelectorAll?.(
    '.fcMetricAxes, .fcMetricBounds, .fcPhysicalLegends, .fcLegend, .fcProbeMarker')||[]){
    if(node.classList?.contains('fcMetricBounds')){
      node.textContent='';node.hidden=true
    }else if(node.classList?.contains('fcProbeMarker')){
      // Keep the native probe marker <span>. Future valid picks reuse it.
      node.classList.add('hidden')
    }else{
      node.innerHTML='';
      if(node.classList?.contains('fcLegend'))node.classList.add('hidden')
    }
  }
}
function fcClearRenderer(){
  // Disable/invalid states must supersede any old asynchronous B load.
  // Without this increment, a resolved old frame can repaint hidden B
  // after the user turns comparison off.
  ++fcState.seq;++fcState.vectorLoadSeq;fcState.vectorPending=false;
  fcState._fcFrameHold=0;fcState._fcGroupHold=0;
  if(!document.getElementById('fcEnabled')?.checked){
    // A/B/C/D have independent requests. Cancel in-flight C/D loads too,
    // but retain their selectors and per-case region choices for later use.
    for(const state of fcExtraViews)
      fcExtraInvalidateFrame(state,fcUi('Comparison disabled.','Comparación desactivada.'));
  }
  fcPhysicalRelease(fcState);
  const r=fcState.renderer;if(r){r.surfaceCount=0;r.edgeCount=0;r.sliceCount=0;r.isoCount=0;r.vectorCount=0;r.lineCount=0;r.probeCount=0}const dr=fcState.differenceRenderer;if(dr){dr.surfaceCount=0;dr.edgeCount=0;dr.sliceCount=0;dr.isoCount=0;dr.vectorCount=0;dr.lineCount=0}fcState.differenceValues=null;fcState.differenceRange=null;fcState.differenceSource=null;fcState.mesh=null;fcState.fieldValues=null;fcState.fieldParsed=null;fcState.range=null;fcState.time=NaN;fcState.delta=NaN;fcState.sync=null;fcState.vectorValues=null;fcState.streamlines=[];fcState.probe=null;
  fcBlankInvalidFieldViewport(document.getElementById('fcCanvas'),fcState.renderer,
    document.getElementById('fcViewport'));
  fcBlankInvalidFieldViewport(document.getElementById('fcDifferenceCanvas'),fcState.differenceRenderer,
    document.getElementById('fcDifferenceViewport'));
  fcRender();fcUpdateLabels();fcUpdateStatsGrid()
}
function fcSetStatus(text,error=false){
  fcState.lastError=error?String(text||''):'';const e=document.getElementById('fcStatus');if(e){e.textContent=String(text||'');e.classList.toggle('error',!!error)}
}
function fcUpdateLabels(){
  const primary=document.getElementById('fcPrimaryLabel'),compare=document.getElementById('fcCompareLabel'),pc=fvCase(),cc=fcCase(),pb=document.getElementById('fcPrimaryTimeBadge'),cb=document.getElementById('fcCompareTimeBadge');
  if(primary)primary.textContent=(pc?.name||fcUi('Primary case','Caso principal'))+' · '+(fvState.fieldName||document.getElementById('fvField')?.value||'—')+(Number.isFinite(fvState.time)?' · t='+fcFmt(fvState.time)+' s':'');
  if(compare)compare.textContent=(cc?.name||fcUi('Comparison case','Caso comparado'))+' · '+(fcState.fieldName||fcCurrentFieldName()||'—')+(Number.isFinite(fcState.time)?' · t='+fcFmt(fcState.time)+' s':'');
  if(pb)pb.textContent=Number.isFinite(fvState.time)?'A · t='+fcFmt(fvState.time)+' s':'A · —';
  if(cb)cb.textContent=fcTimesLinked()?'B · '+fcSyncText(fcState.sync):
    'B · '+(Number.isFinite(fcState.time)?'t='+fcFmt(fcState.time)+' s': '—')+' · '+fcUi('Independent','Independiente');
  if(typeof fcLinkFallbackNotice==='function')fcLinkFallbackNotice();
  if(primary)primary.title=primary.textContent;
  if(compare)compare.title=compare.textContent
}
function fcRefreshSelectors(preserve=true){
  const caseSel=document.getElementById('fcCase'),regionSel=document.getElementById('fcRegion'),fieldSel=document.getElementById('fcField'),componentSel=document.getElementById('fcComponent');if(!caseSel||!regionSel||!fieldSel||!componentSel)return;
  // A viewer must see EVERY imported case, including ones still indexing a
  // mesh or lacking compatible fields. Readiness controls renderability, not
  // catalog visibility. Never borrow A's selector as the B catalog.
  const loaded=(cases||[]).filter(c=>c&&c.id!=null),
    eligible=loaded.filter(c=>fvCaseViewAvailable(c)),
    oldCase=preserve?caseSel.value:'';
  // Every physical OpenFOAM frame revisits B's source selectors. Reuse the
  // original option nodes when inventories are identical instead of rebuilding
  // four expensive native WebView2 controls and losing the current focus.
  fcExtraSetOptionMarkup(caseSel,loaded.length?loaded.map(c=>'<option value="'+fcEsc(c.id)+'">'+fcEsc(c.name)+(fvCaseViewAvailable(c)?'':' · '+fcUi('3D unavailable','3D no disponible'))+'</option>').join(''):'<option value="">—</option>',!preserve);
  if(oldCase&&loaded.some(c=>String(c.id)===String(oldCase)))caseSel.value=oldCase;
  else{
    const primaryId=String(document.getElementById('fvCase')?.value||'');
    if(eligible.some(c=>String(c.id)===primaryId))caseSel.value=primaryId;
    else if(eligible.length)caseSel.value=String(eligible[0].id)
  }
  const selectedCase=fcCase(),oldRegion=preserve?regionSel.value:'',regions=typeof fvReadyRegions==='function'?fvReadyRegions(selectedCase):fvMeshes(selectedCase).filter(g=>g.complete).map(g=>String(g.region||''));
  fcExtraSetOptionMarkup(regionSel,regions.length?regions.map(r=>'<option value="'+fcEsc(r)+'">'+fcEsc(r||fcUi('Default region','Región predeterminada'))+'</option>').join(''):'<option value="">—</option>',!preserve);
  if(regions.includes(oldRegion))regionSel.value=oldRegion;else{const primaryRegion=document.getElementById('fvRegion')?.value||'';if(regions.includes(primaryRegion))regionSel.value=primaryRegion}
  const region=regionSel.value||'';
  fcRefreshVectorSource(selectedCase,region);
  const groups=fvFieldGroups(selectedCase,region,null,'any').filter(g=>['scalar','vector'].includes(g.kind)),oldField=preserve?fieldSel.value:'',oldAssociation=preserve&&typeof fcSelectedAssociation==='function'?fcSelectedAssociation(fieldSel):'';
  fcExtraSetOptionMarkup(fieldSel,groups.length?groups.map(g=>'<option value="'+fcEsc(g.name)+'" data-storage="'+fcEsc(g.storage||'')+'">'+fcEsc(g.name)+' · '+fcEsc(g.kind)+' · '+fcEsc(fvAssociationLabel(g.storage))+'</option>').join(''):'<option value="">—</option>',!preserve);
  if(oldField&&groups.some(g=>g.name===oldField&&(!oldAssociation||String(g.storage||'')===oldAssociation))){
    fieldSel.value=oldField;
    if(oldAssociation)for(const option of fieldSel.options||[])
      if(option.value===oldField&&option.dataset?.storage===oldAssociation){option.selected=true;break}
  }else{const primaryField=document.getElementById('fvField')?.value||'';if(groups.some(g=>g.name===primaryField))fieldSel.value=primaryField}
  const selectedStorage=fcSelectedAssociation(fieldSel),
    group=groups.find(g=>g.name===fieldSel.value&&String(g.storage||'')===selectedStorage)||
      (!selectedStorage?groups.find(g=>g.name===fieldSel.value):null),components=typeof fvFieldComponents==='function'?fvFieldComponents(group):[{v:'value',t:fcUi('Value','Valor')}],oldComp=preserve?componentSel.value:'';
  fcExtraSetOptionMarkup(componentSel,components.map(o=>'<option value="'+fcEsc(o.v)+'">'+fcEsc(o.t)+'</option>').join(''),!preserve);if(oldComp&&components.some(o=>o.v===oldComp))componentSel.value=oldComp;else{const primaryComp=document.getElementById('fvComponent')?.value||'value';if(components.some(o=>o.v===primaryComp))componentSel.value=primaryComp}
  const badge=document.getElementById('fcBadge');if(badge)badge.textContent=eligible.length?eligible.length+' '+fcUi('3D cases','casos 3D'):fcUi('no 3D case','sin caso 3D');
  fcUpdateLabels();fcScheduleToolbarSync()
}
function fcMvp(canvas){return fcMvpForCamera(fcCameraFor(fcState,fcState.mesh),canvas)}
function fcRender(exportSize=null){
  if((fcState._fcFrameHold||fcState._fcGroupHold)&&!exportSize)return;
  const r=fcState.renderer,canvas=document.getElementById('fcCanvas');if(!fcState.enabled||!r||!canvas||!fcState.mesh){if(typeof window!=='undefined')window.FoamLensSpatialOverlayDraw?.('B',fcState,canvas,null,false);return;}const gl=r.gl,rect=canvas.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1),forced=exportSize&&Number(exportSize.width)>1&&Number(exportSize.height)>1,w=forced?Math.round(Number(exportSize.width)):Math.max(2,Math.round(rect.width*dpr)),h=forced?Math.round(Number(exportSize.height)):Math.max(2,Math.round(rect.height*dpr));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(r.program);gl.uniformMatrix4fv(r.mvp,false,fcMvp(canvas));
  const visual=fcVisualFor(fcState,'fcView2'),showSurface=visual.surface,showEdges=visual.edges,showSlice=visual.slice,showIso=visual.iso,opacity=visual.opacity,sliceOpacity=fvClamp(document.getElementById('fvSliceOpacity')?.value??.96,.05,1),isoOpacity=fvClamp(document.getElementById('fvIsoOpacity')?.value??.88,.05,1),interiorActive=showSlice||showIso;
  const showPrimary=fcPhysicalFor(fcState).choices.get(fcState.region)?.visible!==false;
  fcPhysicalRenderLayers(fcState,visual,fcPrimaryDrawCommands(fcState,r,visual,fcState.fieldStorage));
  gl.depthMask(false);
  try{
    if(showPrimary&&showEdges)fvBindDraw(r,r.edgePos,r.edgeColor,r.edgeCount,gl.LINES,Math.min(1,opacity+.08));
    if(visual.vectors)fvBindDraw(r,r.vectorPos,r.vectorColor,r.vectorCount,gl.LINES,1);
    if(visual.streamlines)fvBindDraw(r,r.linePos,r.lineColor,r.lineCount,gl.LINES,1)
  }finally{gl.depthMask(true)}
  fcPhysicalOverlayFor('B',fcState,canvas,fcMvp(canvas),fcCameraFor(fcState,fcState.mesh));
  fcPhysicalCaption(fcState,'B');
  fcUpdateProbeOverlay(document.getElementById('fcViewport'),canvas,'fcProbeMarker',fcState.probe,fcMvp(canvas));
  if(!exportSize&&typeof window!=='undefined')window.FoamLensSpatialOverlayDraw?.('B',fcState,canvas,fcMvp(canvas),showPrimary)
}
function fcUploadMesh(mesh){
  const canvas=document.getElementById('fcCanvas');if(!canvas)return;if(!fcState.renderer)fcState.renderer=fvCreateRenderer(canvas);const r=fcState.renderer,b=fvBuildSurfaceBuffers(mesh),fb=fvBuildInternalFaceBuffers(mesh);
  fvUploadBuffer(r,'surfacePos',b.surfacePositions);r.surfaceCount=b.surfacePositions.length/3;fvUploadBuffer(r,'edgePos',b.edgePositions);r.edgeCount=b.edgePositions.length/3;fvUploadBuffer(r,'faceFieldPos',fb.positions);r.faceFieldCount=0;mesh._fcInternalTriangleFaces=fb.triangleFaces;
  fvUploadBuffer(r,'edgeColor',fvConstantColors(r.edgeCount,[.12,.16,.22]));r.sliceCount=0;r.isoCount=0;r.vectorCount=0;r.lineCount=0;fcState.spatialHash=fvBuildSpatialHash(mesh.cellCenters,mesh.boundsMin,mesh.boundsMax,mesh.cellCount)
}
function fcUpdateDerived(range){
  range=fcState.videoRangeOverride?.valid?fcState.videoRangeOverride:range;const r=fcState.renderer,mesh=fcState.mesh,values=fcState.fieldValues,storage=String(fcState.fieldStorage||'volume');if(!r||!mesh||!values||!range?.valid)return;const palette=fcVisualFor(fcState,'fcView2').palette;r.faceFieldCount=0;
  if(storage==='point')fvUploadBuffer(r,'surfaceColor',fvPointSurfaceColors(mesh,values,range.min,range.max,palette),r.gl.DYNAMIC_DRAW);
  else if(storage==='surface'){
    fvUploadBuffer(r,'surfaceColor',fvConstantColors(r.surfaceCount,[.32,.38,.46]),r.gl.DYNAMIC_DRAW);const triFaces=mesh._fcInternalTriangleFaces||[],colors=fvInternalFaceColors(triFaces,values,range.min,range.max,palette);fvUploadBuffer(r,'faceFieldColor',colors,r.gl.DYNAMIC_DRAW);r.faceFieldCount=triFaces.length*3
  }else fvUploadBuffer(r,'surfaceColor',fvSurfaceColors(mesh,values,range.min,range.max,palette),r.gl.DYNAMIC_DRAW);
  const interior=storage!=='surface',visual=fcVisualFor(fcState,'fcView2');
  if(interior&&visual.slice){
    const axis=document.getElementById('fvSliceAxis')?.value||'x',position=Number(document.getElementById('fvSlicePosition')?.value)||0,geom=storage==='point'?fvBuildPointSliceGeometry(mesh,values,axis,position):fvBuildSliceGeometry(mesh,values,axis,position);
    fvUploadBuffer(r,'slicePos',geom.positions,r.gl.DYNAMIC_DRAW);fvUploadBuffer(r,'sliceColor',fvSliceColors(geom.values,range,palette),r.gl.DYNAMIC_DRAW);r.sliceCount=geom.positions.length/3
  }else r.sliceCount=0;
  if(interior&&visual.iso&&typeof fvBuildIsoSurfaceGeometry==='function'){
    const iso=Number(document.getElementById('fvIsoValue')?.value),geom=storage==='point'&&typeof fvBuildPointIsoSurfaceGeometry==='function'?fvBuildPointIsoSurfaceGeometry(mesh,values,iso):fvBuildIsoSurfaceGeometry(mesh,values,iso);fvUploadBuffer(r,'isoPos',geom.positions,r.gl.DYNAMIC_DRAW);fvUploadBuffer(r,'isoColor',fvIsoColors(geom.positions.length/3,iso,range,palette),r.gl.DYNAMIC_DRAW);r.isoCount=geom.positions.length/3
  }else r.isoCount=0;
  r.photoPaint={mesh,values,range:{valid:true,min:range.min,max:range.max},palette};
  fcRender()
}

function fcDifferenceMvp(canvas){return fcMvp(canvas)}
// A delta is a DERIVED physical field, not a self-contained source. Every
// displayed/exported A-B must still belong to exactly the case, region,
// field, source buffers and measured times used to calculate its GPU colors.
function fcDifferenceSourceKey(){
  return JSON.stringify([
    fvState.caseId,fvState.region,fvState.fieldName,fvState.component,
    fvState.fieldStorage,fvState.fieldParsed?.dimensions||'',fvState.time,fvState.frameSeq,
    fcState.caseId,fcState.region,fcState.fieldName,fcState.component,
    fcState.fieldStorage,fcState.fieldParsed?.dimensions||'',fcState.time,fcState.seq,
    // A user can move a selector before its asynchronous OpenFOAM read has
    // committed the new case/field to the renderer. Do not expose the old
    // difference as belonging to that freshly selected source.
    ...['fvCase','fvRegion','fvField','fvComponent',
        'fcCase','fcRegion','fcField','fcComponent'].map(id=>
      document.getElementById(id)?.value??''),
    document.getElementById('fvField')?.selectedOptions?.[0]?.dataset?.storage||'',
    document.getElementById('fcField')?.selectedOptions?.[0]?.dataset?.storage||'',
    document.getElementById('fcDifferenceMode')?.value||'signed',
    Number(document.getElementById('fcPercentEpsilon')?.value)||1e-12
  ])
}
function fcDifferenceSourceMatches(){
  const previous=fcState.differenceSource;
  return !!(previous&&fcState.differenceRange?.valid&&fcState.differenceValues?.length&&
    previous.primaryMesh===fvState.mesh&&previous.compareMesh===fcState.mesh&&
    previous.primaryValues===fvState.fieldValues&&
    previous.compareValues===fcState.fieldValues&&
    previous.key===fcDifferenceSourceKey()&&
    fcDifferenceTimesMatch(fvState.time,fcState.time))
}
function fcRenderDifference(exportSize=null){
  if((fcState._fcFrameHold||fcState._fcGroupHold||fvState._fvFrameHold||fvState._fvGroupHold)&&!exportSize)return;
  if(!fcState.enabled||!document.getElementById('fcDifference')?.checked)return;
  if(!fcDifferenceSourceMatches()){
    // A hidden stale canvas is still capturable by exports/recordings.
    fcBlankInvalidFieldViewport(document.getElementById('fcDifferenceCanvas'),
      fcState.differenceRenderer,document.getElementById('fcDifferenceViewport'));
    return
  }
  const r=fcState.differenceRenderer,canvas=document.getElementById('fcDifferenceCanvas');
  if(!r||!canvas||!fvState.mesh||!fcState.differenceValues)return;
  const gl=r.gl,rect=canvas.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1),forced=exportSize&&Number(exportSize.width)>1&&Number(exportSize.height)>1,w=forced?Math.round(Number(exportSize.width)):Math.max(2,Math.round(rect.width*dpr)),h=forced?Math.round(Number(exportSize.height)):Math.max(2,Math.round(rect.height*dpr));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(r.program);gl.uniformMatrix4fv(r.mvp,false,fcDifferenceMvp(canvas));
  const opacity=fvClamp(document.getElementById('fvOpacity')?.value??.92,.05,1),showEdges=document.getElementById('fvEdges')?.checked!==false;
  fvBindDraw(r,r.surfacePos,r.surfaceColor,r.surfaceCount,gl.TRIANGLES,opacity);
  if(showEdges){gl.depthFunc(gl.LEQUAL);fvBindDraw(r,r.edgePos,r.edgeColor,r.edgeCount,gl.LINES,Math.min(1,opacity+.08))}
}
// A and B must represent the same physical instant, regardless of whether
// the UI clock is linked. The 'nearest' policy can legally select a different
// measured B frame; that is useful for side-by-side viewing, not for A-B.
function fcDifferenceTimesMatch(a,b){
  const primary=fcPhysicalNumber(a),secondary=fcPhysicalNumber(b);
  return Number.isFinite(primary)&&Number.isFinite(secondary)&&
    Math.abs(primary-secondary)<=Math.max(1e-15,
      1e-10*Math.max(Math.abs(primary),Math.abs(secondary)))
}
function fcUpdateDifference(primaryMesh,compareMesh,primaryValues,compareValues){
  const enabled=!!document.getElementById('fcDifference')?.checked,viewport=document.getElementById('fcDifferenceViewport'),status=document.getElementById('fcDifferenceStatus');
  if(!enabled){fcState.differenceValues=null;fcState.differenceRange=null;fcState.differenceSource=null;fcUpdateLayout();return}
  // Linked controls synchronize TARGET time, not necessarily the measured
  // source time. Nearest-frame B can be at a different instant from A.
  // A-B is scientifically valid only at the same EFFECTIVE physical t (s),
  // either exact or with a source-backed interpolated B frame at A's t.
  if(!fcDifferenceTimesMatch(fvState.time,fcState.time)){
    fcState.differenceValues=null;fcState.differenceRange=null;fcState.differenceSource=null;
    flSetIssue(status,fcUi('Physical times differ or are missing; A − B requires matching measured/interpolated t (s).','Los tiempos físicos difieren o faltan; A − B requiere el mismo t medido/interpolado (s).'),{analysis:'3D Difference'});
    fcUpdateLayout();return
  }
  if(!fcSameQuantity()){fcState.differenceValues=null;fcState.differenceRange=null;fcState.differenceSource=null;flSetIssue(status,'different field/component/association/dimensions; difference unavailable',{analysis:'3D Difference'});fcUpdateLayout();return}
  if(String(fvState.fieldStorage||'volume')!=='volume'||String(fcState.fieldStorage||'volume')!=='volume'){fcState.differenceValues=null;fcState.differenceRange=null;fcState.differenceSource=null;flSetIssue(status,'3D difference currently requires cell-associated volume fields',{analysis:'3D Difference'});fcUpdateLayout();return}
  const compat=fcMeshesEquivalent(primaryMesh,compareMesh);if(!compat.ok){fcState.differenceValues=null;fcState.differenceRange=null;fcState.differenceSource=null;flSetIssue(status,'mesh mismatch: '+compat.reason+'; difference unavailable',{analysis:'3D Difference'});fcUpdateLayout();return}
  // Matching topology alone is insufficient. Dynamic/corrupt OpenFOAM field
  // inputs can report fewer or more cell values; a partial A-B would imply a
  // false physical comparison and leave some geometry colored incorrectly.
  const expectedCells=primaryMesh?.cellCount;
  if(!Number.isSafeInteger(expectedCells)||expectedCells<=0||primaryValues?.length!==expectedCells||compareValues?.length!==expectedCells){
    fcState.differenceValues=null;fcState.differenceRange=null;fcState.differenceSource=null;
    flSetIssue(status,fcUi('3D difference unavailable: cell field lengths differ from the original mesh.','Diferencia 3D no disponible: los tamaños de los campos no coinciden con la malla original.'),{analysis:'3D Difference'});
    fcUpdateLayout();return
  }
  const mode=document.getElementById('fcDifferenceMode')?.value||'signed',epsilon=Number(document.getElementById('fcPercentEpsilon')?.value)||1e-12,values=fcDifferenceValues(primaryValues,compareValues,mode,epsilon),range=fcDifferenceRange(values,mode);if(!range.valid){fcState.differenceValues=null;fcState.differenceRange=null;fcState.differenceSource=null;flSetIssue(status,'no-compatible-values',{analysis:'3D Difference'});fcUpdateLayout();return}
  const canvas=document.getElementById('fcDifferenceCanvas');if(!fcState.differenceRenderer)fcState.differenceRenderer=fvCreateRenderer(canvas);const r=fcState.differenceRenderer,b=fvBuildSurfaceBuffers(primaryMesh);
  fvUploadBuffer(r,'surfacePos',b.surfacePositions);r.surfaceCount=b.surfacePositions.length/3;fvUploadBuffer(r,'edgePos',b.edgePositions);r.edgeCount=b.edgePositions.length/3;fvUploadBuffer(r,'edgeColor',fvConstantColors(r.edgeCount,[.12,.16,.22]));
  fvUploadBuffer(r,'surfaceColor',fvSurfaceColors(primaryMesh,values,range.min,range.max,mode==='absolute'?'turbo':'coolwarm'),r.gl.DYNAMIC_DRAW);
  fcState.differenceValues=values;fcState.differenceRange=range;fcState.differenceMode=mode;
  fcState.differenceSource={primaryMesh,compareMesh,primaryValues,compareValues,
    key:fcDifferenceSourceKey()};const formula=mode==='absolute'?'|A − B|':mode==='percent'?'100·(A − B)/max(|A|, ε)':'A − B',diffLabel=document.getElementById('fcDifferenceLabel'),diffBadge=document.getElementById('fcDifferenceTimeBadge');if(diffLabel)diffLabel.textContent=(mode==='absolute'?fcUi('Absolute difference','Diferencia absoluta'):mode==='percent'?fcUi('Percent difference','Diferencia porcentual'):fcUi('Signed difference','Diferencia con signo'))+' · '+formula;if(diffBadge)diffBadge.textContent='Δ · '+fcSyncText(fcState.sync);if(status){status.classList.remove('error');status.textContent=formula+' · '+(fvCase()?.name||fcUi('Primary','Principal'))+' vs '+(fcCase()?.name||fcUi('Comparison','Comparado'))+' · ['+fcFmt(range.min)+', '+fcFmt(range.max)+']'+(mode==='percent'?' %':'')}
  fcUpdateLayout();fcRenderDifference()
}
async function fcLoadVectorAtTime(c,g,region,time,mesh){
  const layout=fvResolveFieldMeshLayout(c,region,g,time);if(!layout.valid)return{ok:false,reason:layout.reason};
  const meshInfo=await fvLoadMeshForLayout(c,layout,region,time),compat=fcMeshesEquivalent(mesh,meshInfo.mesh);if(!compat.ok)return{ok:false,reason:'vector-mesh-'+compat.reason};
  const set=await fvLoadFieldSetCached(c.id,g.name,time,region);let vectors=null;
  if(mesh.decomposed){vectors=fvCombinePartitionVectors(mesh,set)}
  else{const parsed=fvPickFieldPart(set);vectors=fvVectorArray(parsed,mesh.cellCount)}
  return vectors?.length===mesh.cellCount?{ok:true,vectors,time,layout}:{ok:false,reason:'vector-field-size-mismatch'}
}
async function fcLoadSynchronizedVectors(c,g,region,target,mesh,mode=fcMode()){
  const sync=fcResolveTime(g?.times||[],target,mode);if(!sync.ok)return{ok:false,sync,reason:'time-unavailable'};
  if(!sync.interpolated){const one=await fcLoadVectorAtTime(c,g,region,sync.time,mesh);return{...one,sync}}
  const [a,b]=await Promise.all([fcLoadVectorAtTime(c,g,region,sync.lowerTime,mesh),fcLoadVectorAtTime(c,g,region,sync.upperTime,mesh)]);
  if(!a.ok||!b.ok)return{ok:false,sync,reason:a.reason||b.reason||'vector-bracket-unavailable'};
  if(a.vectors.length!==b.vectors.length)return{ok:false,sync,reason:'vector-bracket-size-mismatch'};
  const w=fcPhysicalNumber(sync.weight);
  if(!Number.isFinite(w)||w<0||w>1)return{ok:false,sync,reason:'vector-interpolation-weight-invalid'};
  const vectors=new Array(a.vectors.length);
  for(let i=0;i<vectors.length;i++){
    const v=a.vectors[i],q=b.vectors[i],result=new Array(3);
    for(let k=0;k<3;k++){
      const lo=fcPhysicalNumber(v?.[k]),hi=fcPhysicalNumber(q?.[k]);
      if(!Number.isFinite(lo)||!Number.isFinite(hi))
        return{ok:false,sync,reason:'vector-component-unavailable'};
      const sampled=lo+(hi-lo)*w;
      if(!Number.isFinite(sampled))
        return{ok:false,sync,reason:'vector-interpolation-overflow'};
      result[k]=sampled
    }
    vectors[i]=result
  }
  return{ok:true,sync,vectors,sourceTimes:[sync.lowerTime,sync.upperTime]}
}
async function fcUpdateVectors(targetTime,seq){
  const r=fcState.renderer,mesh=fcState.mesh;if(!r||!mesh)return;
  // A new vector request may supersede an older I/O request on the SAME
  // physical frame. Frame seq alone cannot catch this out-of-order reply.
  const vectorRequest=++fcState.vectorLoadSeq;
  fcState.vectorPending=false;
  const visual=fcVisualFor(fcState,'fcView2'),showV=visual.vectors,showS=visual.streamlines;
  if(typeof fcVectorControlVisibility==='function')fcVectorControlVisibility(fcState,'fcView2');
  fcState.vectorIssue='';
  try{
  if(!showV&&!showS){r.vectorCount=0;r.lineCount=0;fcState.vectorValues=null;fcState.streamlines=[];fcRender();return}
  const c=fcCase(),region=fcRegion(),name=document.getElementById('fcVector')?.value||'',
    g=fcVectorFor(c,region,name);
  if(!g){r.vectorCount=0;r.lineCount=0;fcState.vectorValues=null;fcState.streamlines=[];fcRender();return}
  const clock=fcVectorClockForView(fcState);
  if(!clock.ok){r.vectorCount=0;r.lineCount=0;fcState.vectorValues=null;fcState.streamlines=[];fcState.vectorSource='';fcState.vectorSync=null;fcRender();return}
  fcState.vectorPending=true;
  const loaded=await fcLoadSynchronizedVectors(c,g,region,clock.time,mesh,clock.mode);
  if(seq!==fcState.seq||vectorRequest!==fcState.vectorLoadSeq)return;
  if(!loaded.ok||!fcVectorClockMatches(fcState,loaded.sync)){
    r.vectorCount=0;r.lineCount=0;fcState.vectorValues=null;fcState.streamlines=[];fcState.vectorSource='';fcState.vectorSync=null;fcRender();return
  }
  const vectors=loaded.vectors;fcState.vectorValues=vectors;fcState.vectorSource=name;fcState.vectorSync=loaded.sync;
  const display=fcVectorSettings('fcView2',mesh);
  if(showV){const target=display.target,scale=display.scale,lengthMode=display.lengthMode,roi=display.roi,glyph=fvBuildVectorGlyphBuffers(mesh,vectors,target,scale,{lengthMode,roi});fvUploadBuffer(r,'vectorPos',glyph.positions,r.gl.DYNAMIC_DRAW);fvUploadBuffer(r,'vectorColor',glyph.colors,r.gl.DYNAMIC_DRAW);r.vectorCount=glyph.positions.length/3}else r.vectorCount=0;
  if(showS){
    const {mode,axis,count,position,patch,direction,step,maxSteps,maxLength}=display,
      seeds=fvStreamlineSeeds(mesh,{mode,axis,count,position,patch}),
      streamSampler=fvCreateMeshVectorSampler(mesh,fcState.spatialHash,vectors),lines=[];
    for(const seed of seeds){const line=fvCombineStreamline(seed,fcState.spatialHash,mesh.cellCenters,vectors,mesh.boundsMin,mesh.boundsMax,{direction,step,maxSteps,maxLength,insideTest:p=>fvPointInMesh(mesh,p,fcState.spatialHash),sampleVector:streamSampler});if(line.length>2)lines.push(line)}
    const speeds=lines.flatMap(l=>l.map(q=>q.speed)),vr=fvFiniteRange(speeds),buf=fvBuildLineBuffers(lines,vr.valid?vr:{min:0,max:1});fvUploadBuffer(r,'linePos',buf.positions,r.gl.DYNAMIC_DRAW);fvUploadBuffer(r,'lineColor',buf.colors,r.gl.DYNAMIC_DRAW);r.lineCount=buf.positions.length/3;fcState.streamlines=lines
  }else{r.lineCount=0;fcState.streamlines=[]}fcRender()
  }catch(error){
    // Vector rendering is optional; never clear an otherwise valid original
    // scalar frame, mesh, time or HD export just because an overlay failed.
    if(vectorRequest!==fcState.vectorLoadSeq||seq!==fcState.seq||fcState.mesh!==mesh)return;
    r.vectorCount=0;r.lineCount=0;fcState.vectorValues=null;
    fcState.streamlines=[];fcState.vectorSource='';fcState.vectorSync=null;
    fcState.vectorIssue=fcUi('Vector overlay unavailable: ','Superposición vectorial no disponible: ')+String(error?.message||error);
    try{fcRender()}catch{}
  }finally{if(vectorRequest===fcState.vectorLoadSeq)fcState.vectorPending=false}
}
function fcSameQuantity(){
  return String(fvState.fieldName||document.getElementById('fvField')?.value||'')===String(fcState.fieldName||fcCurrentFieldName()||'')&&String(fvState.component||document.getElementById('fvComponent')?.value||'value')===String(fcState.component||fcCurrentComponent()||'value')&&String(fvState.fieldStorage||'volume')===String(fcState.fieldStorage||'volume')&&String(fvState.fieldParsed?.dimensions||'')===String(fcState.fieldParsed?.dimensions||'')
}
function fcApplySharedRange(compareRange){
  const primary=fvFiniteRange(fvState.fieldValues);if(!primary.valid)return compareRange;
  if(!fcVisualsSynced()){const primaryDisplay=typeof fvDisplayRange==='function'?fvDisplayRange(primary):primary;fvUpdateSurfaceColors(fvState.fieldValues,primaryDisplay);fvUpdateSlice(primaryDisplay);if(typeof fvUpdateIso==='function')fvUpdateIso(primaryDisplay);fvLegend(primaryDisplay,fvState.fieldParsed);return compareRange}
  if(!fcSameQuantity()){const primaryDisplay=typeof fvDisplayRange==='function'?fvDisplayRange(primary):primary;fvUpdateSurfaceColors(fvState.fieldValues,primaryDisplay);fvUpdateSlice(primaryDisplay);if(typeof fvUpdateIso==='function')fvUpdateIso(primaryDisplay);fvLegend(primaryDisplay,fvState.fieldParsed);return compareRange}
  const union=fcSharedRange(primary,compareRange);if(!union.valid)return union;fvUpdateSurfaceColors(fvState.fieldValues,union);fvUpdateSlice(union);if(typeof fvUpdateIso==='function')fvUpdateIso(union);fvLegend(union,fvState.fieldParsed);return union
}
async function fcRefreshFrame(){
  fcRefreshSelectors(true);fcState.enabled=!!document.getElementById('fcEnabled')?.checked;
  // The user may have selected another case, field or physical timestamp.
  // Invalidate the old derived A-B before an asynchronous B read begins.
  // Valid A/B meshes can remain visible until their next complete payload.
  fcState.differenceValues=null;fcState.differenceRange=null;fcState.differenceSource=null;
  const deltaStatus=document.getElementById('fcDifferenceStatus');
  if(deltaStatus)deltaStatus.textContent=fcUi('Updating A − B from selected OpenFOAM sources…','Actualizando A − B desde las fuentes OpenFOAM seleccionadas…');
  fcUpdateLayout();if(!fcState.enabled){fcClearRenderer();return}
  const selected=fcCase(),region=fcRegion(),field=fcCurrentFieldName(),component=fcCurrentComponent(),target=fcIndependentTimeTarget(fcState);if(!selected||!field||!Number.isFinite(target)){fcClearRenderer();fcSetStatus(selected&&typeof fvCaseSourceDiagnosis==='function'?fvCaseSourceDiagnosis(selected).summary:fcUi('Choose a loaded case/field and an available physical time.','Elige un caso/campo cargado y un tiempo físico disponible.'),true);return}
  const group=fcFieldFor(selected,region,field,typeof fcCurrentFieldStorage==='function'?fcCurrentFieldStorage():'');if(!group){fcClearRenderer();fcSetStatus(fcUi('The selected case/region does not expose this compatible 3D field.','El caso/región seleccionado no expone este campo 3D compatible.'),true);return}
  const syncPreview=fcResolveTime(group.times,target,fcMode());if(!syncPreview.ok){fcClearRenderer();fcSetStatus(fcUi('No comparison frame can be resolved at t = ','No se puede resolver un frame comparado en t = ')+fcFmt(target)+' s.',true);return}
  const seq=++fcState.seq;fcState._fcFrameHold=seq;try{
    fcSetStatus(fcUi('Loading synchronized comparison…','Cargando comparación sincronizada…'));const loaded=await fcLoadSynchronizedData(selected,group,region,target,component,fcMode(),{includeBoundary:false});if(seq!==fcState.seq)return;if(!loaded.ok)throw new Error(fcUi('Comparison time could not be resolved.','No se pudo resolver el tiempo de comparación.'));const data=loaded,sync=loaded.sync;
    const mesh=data.mesh;if(fcState.mesh!==mesh){fcState.mesh=mesh;fcUploadMesh(mesh)}
    fcState.caseId=selected.id;fcState.region=region;fcState.fieldName=field;fcState.component=component;fcState.fieldStorage=data.storage;fcState.fieldValues=data.fieldValues;fcState.fieldParsed=data.parsed;fcState.time=sync.time;fcState.delta=sync.delta;fcState.sync=sync;fcState.range=data.range;
    const shared=fcApplySharedRange(data.range);fcUpdateDerived(shared);fcUpdateViewportLegend('fcLegend',field,component,data.parsed,shared,fcVisualFor(fcState,'fcView2').palette);fcUpdateStatsGrid();fcUpdateDifference(fvState.mesh,mesh,fvState.fieldValues,data.fieldValues);await fcUpdateVectors(target,seq);if(seq!==fcState.seq)return;fcUpdateLabels();
    fcPhysicalMenu('B');
    await fcPhysicalLoad(fcState,selected,region,fcState.time,fcRender);
    if(seq!==fcState.seq)return;
    fcSetStatus(selected.name+' · '+(region||fcUi('default region','región predeterminada'))+' · '+field+' · '+fvAssociationLabel(data.storage)+' · '+fcSyncText(sync)+(fcState.vectorIssue?' · '+fcState.vectorIssue:''))
  }catch(e){
    // A superseded async read cannot erase a newer successful B frame.
    if(seq!==fcState.seq)return;
    console.error(e);fcClearRenderer();fcSetStatus(String(e?.message||e),true)
  }finally{
    if(seq===fcState.seq&&fcState._fcFrameHold===seq){
      fcState._fcFrameHold=0;fcRender();fcRenderDifference()
    }
  }
}
function fcRefreshVisuals(){
  if(!fcState.enabled||!fcState.fieldValues)return;const shared=fcApplySharedRange(fcState.range);fcUpdateDerived(shared);fcUpdateViewportLegend('fcLegend',fcState.fieldName,fcState.component,fcState.fieldParsed,shared);fcUpdateDifference(fvState.mesh,fcState.mesh,fvState.fieldValues,fcState.fieldValues);fcUpdateVectors(fcIndependentTimeTarget(fcState),fcState.seq).catch(e=>fcSetStatus(String(e?.message||e),true))
}

const fcExtraViews=[];
const FC_MAX_TOTAL_VIEWS=4;
function fcExtraDom(id,suffix){return document.getElementById('fcExtra'+id+suffix)}
function fcExtraCase(state){return (cases||[]).find(c=>String(c.id)===String(fcExtraDom(state.id,'Case')?.value||state.caseId||''))}
function fcExtraRegion(state){return fcExtraDom(state.id,'Region')?.value||state.region||''}
function fcExtraField(state){return fcExtraDom(state.id,'Field')?.value||state.fieldName||''}
function fcExtraFieldStorage(state){return fcSelectedAssociation(fcExtraDom(state.id,'Field'))}
function fcExtraComponent(state){return fcExtraDom(state.id,'Component')?.value||state.component||'value'}
function fcExtraMvp(state,canvas){return fcMvpForCamera(fcCameraFor(state,state.mesh),canvas)}
function fcExtraRender(state,exportSize=null){
  if(state&&(state._fcFrameHold||state._fcGroupHold)&&!exportSize)return;
  if(!fcState.enabled||!state?.renderer||!state.mesh){if(state&&typeof window!=='undefined')window.FoamLensSpatialOverlayDraw?.(String.fromCharCode(64+Number(state.id)),state,null,null,false);return;}const canvas=fcExtraDom(state.id,'Canvas'),r=state.renderer;if(!canvas)return;const gl=r.gl,rect=canvas.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1),forced=exportSize&&Number(exportSize.width)>1&&Number(exportSize.height)>1,w=forced?Math.round(Number(exportSize.width)):Math.max(2,Math.round(rect.width*dpr)),h=forced?Math.round(Number(exportSize.height)):Math.max(2,Math.round(rect.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(r.program);gl.uniformMatrix4fv(r.mvp,false,fcExtraMvp(state,canvas));
  const visual=fcVisualFor(state,'fcExtra'+state.id),opacity=visual.opacity,showEdges=visual.edges,showSlice=visual.slice,showIso=visual.iso,interior=state.storage!=='surface';
  const showPrimary=fcPhysicalFor(state).choices.get(state.region)?.visible!==false;
  fcPhysicalRenderLayers(state,visual,fcPrimaryDrawCommands(state,r,visual,state.storage));
  if(showPrimary&&(visual.edges||visual.vectors||visual.streamlines)){
    gl.depthMask(false);
    try{
      if(visual.edges)fvBindDraw(r,r.edgePos,r.edgeColor,r.edgeCount,gl.LINES,Math.min(1,opacity+.08));
      if(visual.vectors)fvBindDraw(r,r.vectorPos,r.vectorColor,r.vectorCount,gl.LINES,1);
      if(visual.streamlines)fvBindDraw(r,r.linePos,r.lineColor,r.lineCount,gl.LINES,1)
    }finally{gl.depthMask(true)}
  }
  fcPhysicalOverlayFor(String(state.id),state,canvas,fcExtraMvp(state,canvas),fcCameraFor(state,state.mesh));
  fcPhysicalCaption(state,String(state.id));
  fcUpdateProbeOverlay(fcExtraDom(state.id,'Viewport'),canvas,'fcExtra'+state.id+'ProbeMarker',state.probe,fcExtraMvp(state,canvas));
  if(!exportSize&&typeof window!=='undefined')window.FoamLensSpatialOverlayDraw?.(String.fromCharCode(64+Number(state.id)),state,canvas,fcExtraMvp(state,canvas),showPrimary)
}
function fcExtraUpload(state,data){
  const canvas=fcExtraDom(state.id,'Canvas');if(!canvas)return;
  if(!state.renderer)state.renderer=fvCreateRenderer(canvas);
  const r=state.renderer,mesh=data.mesh,
    range=state.videoRangeOverride?.valid?state.videoRangeOverride:data.range,
    palette=fcVisualFor(state,'fcExtra'+state.id).palette;
  // Frame values change far more often than an OpenFOAM polyMesh. Building
  // surface triangulation and re-uploading static positions/edges on every
  // physical timestep was O(mesh triangles) CPU + GPU work for C and D.
  // Cache *only* GPU geometry belonging to this precise mesh and renderer;
  // colors, scientific values, legends and optional slices remain per-frame.
  let geometry=state.geometryUpload;
  if(!geometry||geometry.mesh!==mesh||geometry.renderer!==r||
     !r.surfacePos||!r.edgePos||!r.edgeColor){
    const b=fvBuildSurfaceBuffers(mesh);
    fvUploadBuffer(r,'surfacePos',b.surfacePositions);
    fvUploadBuffer(r,'edgePos',b.edgePositions);
    fvUploadBuffer(r,'edgeColor',fvConstantColors(b.edgePositions.length/3,[.12,.16,.22]));
    geometry={mesh,renderer:r,surfaceCount:b.surfacePositions.length/3,
      edgeCount:b.edgePositions.length/3,faceTriangles:null,faceCount:0,graySurface:false};
    state.geometryUpload=geometry;
    // Index cell centers only for a requested streamline, never on 128+
    // scalar frames or when vectors are rendered as independent glyphs.
    state.spatialHash=null;state.spatialHashMesh=null;
    // Old C/D vector buffers belong to the OLD native mesh: invalidate.
    ++state.vectorLoadSeq;state.vectorPending=false;r.vectorCount=0;r.lineCount=0;
    state.vectorValues=null;state.streamlines=[]
  }
  r.surfaceCount=geometry.surfaceCount;r.edgeCount=geometry.edgeCount;
  state.storage=data.storage;const visual=fcVisualFor(state,'fcExtra'+state.id);
  if(data.storage==='point'){
    geometry.graySurface=false;
    fvUploadBuffer(r,'surfaceColor',fvPointSurfaceColors(mesh,data.fieldValues,range.min,range.max,palette),r.gl.DYNAMIC_DRAW)
  }else if(data.storage==='surface'){
    if(!geometry.graySurface||!r.surfaceColor){
      fvUploadBuffer(r,'surfaceColor',fvConstantColors(r.surfaceCount,[.32,.38,.46]),r.gl.DYNAMIC_DRAW);
      geometry.graySurface=true
    }
    if(!geometry.faceTriangles||!r.faceFieldPos){
      const fb=fvBuildInternalFaceBuffers(mesh);
      fvUploadBuffer(r,'faceFieldPos',fb.positions,r.gl.DYNAMIC_DRAW);
      geometry.faceTriangles=fb.triangleFaces;geometry.faceCount=fb.positions.length/3
    }
    r.faceFieldCount=geometry.faceCount;
    fvUploadBuffer(r,'faceFieldColor',fvInternalFaceColors(geometry.faceTriangles,data.fieldValues,range.min,range.max,palette),r.gl.DYNAMIC_DRAW)
  }else{
    geometry.graySurface=false;
    fvUploadBuffer(r,'surfaceColor',fvSurfaceColors(mesh,data.fieldValues,range.min,range.max,palette),r.gl.DYNAMIC_DRAW)
  }
  const interior=data.storage!=='surface';if(interior&&visual.slice){const axis=document.getElementById('fvSliceAxis')?.value||'x',position=Number(document.getElementById('fvSlicePosition')?.value)||0,geom=data.storage==='point'?fvBuildPointSliceGeometry(mesh,data.fieldValues,axis,position):fvBuildSliceGeometry(mesh,data.fieldValues,axis,position);fvUploadBuffer(r,'slicePos',geom.positions,r.gl.DYNAMIC_DRAW);fvUploadBuffer(r,'sliceColor',fvSliceColors(geom.values,range,palette),r.gl.DYNAMIC_DRAW);r.sliceCount=geom.positions.length/3}else r.sliceCount=0;
  if(interior&&visual.iso&&typeof fvBuildIsoSurfaceGeometry==='function'){const iso=Number(document.getElementById('fvIsoValue')?.value),geom=data.storage==='point'&&typeof fvBuildPointIsoSurfaceGeometry==='function'?fvBuildPointIsoSurfaceGeometry(mesh,data.fieldValues,iso):fvBuildIsoSurfaceGeometry(mesh,data.fieldValues,iso);fvUploadBuffer(r,'isoPos',geom.positions,r.gl.DYNAMIC_DRAW);fvUploadBuffer(r,'isoColor',fvIsoColors(geom.positions.length/3,iso,range,palette),r.gl.DYNAMIC_DRAW);r.isoCount=geom.positions.length/3}else r.isoCount=0;
  r.photoPaint={mesh,values:data.fieldValues,range:{valid:true,min:range.min,max:range.max},palette};
  state.mesh=mesh;state.range=data.range;state.fieldValues=data.fieldValues;state.fieldParsed=data.parsed;fcUpdateViewportLegend('fcExtra'+state.id+'Legend',state.fieldName,state.component,data.parsed,range,palette);fcExtraRender(state);fcUpdateStatsGrid()
}
function fcExtraUpdateLabel(state){
  const e=fcExtraDom(state.id,'Label'),badge=fcExtraDom(state.id,'TimeBadge'),c=fcExtraCase(state);if(e)e.textContent=(c?.name||fcUi('View','Vista')+' '+state.id)+' · '+(state.fieldName||fcExtraField(state)||'—')+(Number.isFinite(state.time)?' · t='+fcFmt(state.time)+' s':'');if(badge)badge.textContent=String.fromCharCode(64+Number(state.id))+' · '+
    (fcTimesLinked()?fcSyncText(state.sync):
      (Number.isFinite(state.time)?'t='+fcFmt(state.time)+' s':'—')+' · '+fcUi('Independent','Independiente'))
}
// Changing a <select>.innerHTML destroys all of its option nodes and
// forces browser style/layout work. C/D field catalogs may contain hundreds
// of original OpenFOAM fields; during playback they are unchanged. Reuse the
// *original* option nodes when their source-backed markup is identical.
function fcExtraSetOptionMarkup(select,markup,force=false){
  if(!force&&select.innerHTML===markup)return false;
  select.innerHTML=markup;
  return true
}
function fcExtraRefreshSelectors(state,preserve=true){
  const caseSel=fcExtraDom(state.id,'Case'),regionSel=fcExtraDom(state.id,'Region'),fieldSel=fcExtraDom(state.id,'Field'),compSel=fcExtraDom(state.id,'Component');if(!caseSel||!regionSel||!fieldSel||!compSel)return;
  const loaded=(cases||[]).filter(c=>c&&c.id!=null),
    eligible=loaded.filter(c=>fvCaseViewAvailable(c)),oldCase=preserve?caseSel.value:'';
  fcExtraSetOptionMarkup(caseSel,loaded.map(c=>'<option value="'+fcEsc(c.id)+'">'+fcEsc(c.name)+(fvCaseViewAvailable(c)?'':' · '+fcUi('3D unavailable','3D no disponible'))+'</option>').join('')||'<option value="">—</option>',!preserve);
  if(oldCase&&loaded.some(c=>String(c.id)===String(oldCase)))caseSel.value=oldCase;
  else if(eligible.some(c=>String(c.id)===String(document.getElementById('fvCase')?.value||'')))caseSel.value=String(document.getElementById('fvCase').value);
  else if(eligible.length)caseSel.value=String(eligible[0].id);
  const selected=fcExtraCase(state),regions=typeof fvReadyRegions==='function'?fvReadyRegions(selected):[],oldRegion=preserve?regionSel.value:'';fcExtraSetOptionMarkup(regionSel,regions.map(r=>'<option value="'+fcEsc(r)+'">'+fcEsc(r||fcUi('Default region','Región predeterminada'))+'</option>').join('')||'<option value="">—</option>',!preserve);if(regions.includes(oldRegion))regionSel.value=oldRegion;else if(regions.includes(document.getElementById('fvRegion')?.value||''))regionSel.value=document.getElementById('fvRegion').value;
  fcRefreshVectorSource(selected,regionSel.value||'','fcExtra'+state.id+'Vector');
  const groups=fvFieldGroups(selected,regionSel.value||'',null,'any').filter(g=>['scalar','vector'].includes(g.kind)),oldField=preserve?fieldSel.value:'',oldAssociation=preserve&&typeof fcSelectedAssociation==='function'?fcSelectedAssociation(fieldSel):'';fcExtraSetOptionMarkup(fieldSel,groups.map(g=>'<option value="'+fcEsc(g.name)+'" data-storage="'+fcEsc(g.storage||'')+'">'+fcEsc(g.name)+' · '+fcEsc(g.kind)+' · '+fcEsc(fvAssociationLabel(g.storage))+'</option>').join('')||'<option value="">—</option>',!preserve);if(oldField&&groups.some(g=>g.name===oldField&&(!oldAssociation||String(g.storage||'')===oldAssociation))){fieldSel.value=oldField;if(oldAssociation)for(const option of fieldSel.options||[])if(option.value===oldField&&option.dataset?.storage===oldAssociation){option.selected=true;break}}else if(groups.some(g=>g.name===document.getElementById('fvField')?.value))fieldSel.value=document.getElementById('fvField').value;
  const selectedStorage=fcSelectedAssociation(fieldSel),
    group=groups.find(g=>g.name===fieldSel.value&&String(g.storage||'')===selectedStorage)||
      (!selectedStorage?groups.find(g=>g.name===fieldSel.value):null),components=fvFieldComponents(group),oldComp=preserve?compSel.value:'';fcExtraSetOptionMarkup(compSel,components.map(o=>'<option value="'+fcEsc(o.v)+'">'+fcEsc(o.t)+'</option>').join(''),!preserve);if(oldComp&&components.some(o=>o.v===oldComp))compSel.value=oldComp;else if(components.some(o=>o.v===(document.getElementById('fvComponent')?.value||'value')))compSel.value=document.getElementById('fvComponent')?.value||'value';
  state.caseId=caseSel.value;state.region=regionSel.value;state.fieldName=fieldSel.value;state.component=compSel.value;fcExtraUpdateLabel(state);fcScheduleToolbarSync()
}
// Original C/D OpenFOAM vector overlay controller. No View A field, case,
// region or vector dropdown may determine a C/D vector data source.
function fcExtraVectorVisibility(state){
 fcVectorControlVisibility(state,'fcExtra'+state.id)
}
async function fcExtraUpdateVectors(state,target,seq){
 const r=state.renderer,mesh=state.mesh;if(!r||!mesh)return;
 const request=++state.vectorLoadSeq,visual=fcVisualFor(state,'fcExtra'+state.id);
 state.vectorPending=false;
 const render=()=>fcExtraRender(state);
 const clear=()=>{r.vectorCount=0;r.lineCount=0;state.vectorValues=null;state.streamlines=[];state.vectorSource='';state.vectorSync=null;render()};
 try{
 fcExtraVectorVisibility(state);
 if(!visual.vectors&&!visual.streamlines){state.vectorIssue='';clear();return}
 const c=fcExtraCase(state),region=fcExtraRegion(state),
   name=fcExtraDom(state.id,'Vector')?.value||'',group=fcVectorFor(c,region,name);
 if(!group){state.vectorIssue=fcUi('No unique original cell-vector source in this view','No hay fuente vectorial de celdas única para esta vista');clear();return}
 const clock=fcVectorClockForView(state);
 if(!clock.ok){state.vectorIssue=fcUi('Scalar physical time unavailable for vector overlay','Tiempo físico escalar no disponible para vectores');clear();return}
 state.vectorPending=true;
 const loaded=await fcLoadSynchronizedVectors(c,group,region,clock.time,mesh,clock.mode);
 if(seq!==state.seq||request!==state.vectorLoadSeq||state.mesh!==mesh)return;
 if(!loaded.ok||!fcVectorClockMatches(state,loaded.sync)){
   state.vectorIssue=fcUi('No vector at the displayed scalar physical time','No hay vector en el tiempo físico escalar mostrado')+
     (loaded.reason?' · '+String(loaded.reason):'');clear();return
 }
 const vectors=loaded.vectors;state.vectorValues=vectors;state.vectorSource=name;
 state.vectorSync=loaded.sync;state.vectorIssue='';
 const display=fcVectorSettings('fcExtra'+state.id,mesh);
 if(visual.vectors){
   const glyph=fvBuildVectorGlyphBuffers(mesh,vectors,display.target,display.scale,{lengthMode:display.lengthMode,roi:display.roi});
   fvUploadBuffer(r,'vectorPos',glyph.positions,r.gl.DYNAMIC_DRAW);
   fvUploadBuffer(r,'vectorColor',glyph.colors,r.gl.DYNAMIC_DRAW);
   r.vectorCount=glyph.positions.length/3
 }else r.vectorCount=0;
 if(visual.streamlines){
   if(state.spatialHashMesh!==mesh||!state.spatialHash){
     state.spatialHash=fvBuildSpatialHash(mesh.cellCenters,mesh.boundsMin,mesh.boundsMax,mesh.cellCount);
     state.spatialHashMesh=mesh
   }
   const {mode:seedMode,axis,count,position,patch,direction,step,maxSteps,maxLength}=display,
     seeds=fvStreamlineSeeds(mesh,{mode:seedMode,axis,count,position,patch}),
     sampler=fvCreateMeshVectorSampler(mesh,state.spatialHash,vectors),lines=[];
   for(const seed of seeds){
     const line=fvCombineStreamline(seed,state.spatialHash,mesh.cellCenters,vectors,mesh.boundsMin,mesh.boundsMax,
       {direction,step,maxSteps,maxLength,
        insideTest:point=>fvPointInMesh(mesh,point,state.spatialHash),sampleVector:sampler});
     if(line.length>2)lines.push(line)
   }
   const speeds=lines.flatMap(line=>line.map(point=>point.speed)),
     range=fvFiniteRange(speeds),buffers=fvBuildLineBuffers(lines,range.valid?range:{min:0,max:1});
   fvUploadBuffer(r,'linePos',buffers.positions,r.gl.DYNAMIC_DRAW);
   fvUploadBuffer(r,'lineColor',buffers.colors,r.gl.DYNAMIC_DRAW);
   r.lineCount=buffers.positions.length/3;state.streamlines=lines
 }else{r.lineCount=0;state.streamlines=[]}
 render()
 }catch(error){
   if(request!==state.vectorLoadSeq||seq!==state.seq||state.mesh!==mesh)return;
   r.vectorCount=0;r.lineCount=0;state.vectorValues=null;
   state.streamlines=[];state.vectorSource='';state.vectorSync=null;
   state.vectorIssue=fcUi('Vector overlay unavailable: ','Superposición vectorial no disponible: ')+String(error?.message||error);
   const status=fcExtraDom(state.id,'Status');if(status)status.textContent=state.vectorIssue;
   try{render()}catch{}
 }finally{if(request===state.vectorLoadSeq)state.vectorPending=false}
}
function fcExtraInvalidateFrame(state,message){
  // A past measured frame must not survive a missing physical timestamp in UI or exports.
  ++state.seq;++state.vectorLoadSeq;state.vectorPending=false;state._fcFrameHold=0;state._fcGroupHold=0;
  if(state.renderer)for(const key of ['surfaceCount','edgeCount','sliceCount','isoCount','faceFieldCount','vectorCount','lineCount','probeCount'])state.renderer[key]=0;
  fcPhysicalRelease(state);
  state.mesh=null;state.geometryUpload=null;state.spatialHash=null;state.spatialHashMesh=null;state.vectorValues=null;state.vectorSource='';state.vectorSync=null;state.vectorIssue='';state.streamlines=[];state.fieldValues=null;state.fieldParsed=null;state.range=null;state.time=NaN;state.delta=NaN;state.sync=null;state.probe=null;
  fcBlankInvalidFieldViewport(fcExtraDom(state.id,'Canvas'),state.renderer,
    fcExtraDom(state.id,'Viewport'));
  fcExtraUpdateLabel(state);
  fcUpdateStatsGrid();
  const status=fcExtraDom(state.id,'Status');if(status)status.textContent=message
}
async function fcExtraRefreshFrame(state,selectorsReady=false){
  if(!fcState.enabled)return;
  // Direct playback/sync calls still refresh from the real OpenFOAM catalog;
  // handlers that just refreshed selectors must not do the same work twice.
  if(!selectorsReady)fcExtraRefreshSelectors(state,true);const c=fcExtraCase(state),region=fcExtraRegion(state),field=fcExtraField(state),component=fcExtraComponent(state),target=fcIndependentTimeTarget(state),status=fcExtraDom(state.id,'Status');
  if(!c||!field||!Number.isFinite(target)){fcExtraInvalidateFrame(state,c&&typeof fvCaseSourceDiagnosis==='function'?fvCaseSourceDiagnosis(c).summary:fcUi('A measured physical time and compatible field are required.','Se requiere un tiempo físico medido y un campo compatible.'));return}
  const group=fcFieldFor(c,region,field,typeof fcExtraFieldStorage==='function'?fcExtraFieldStorage(state):'');if(!group){fcExtraInvalidateFrame(state,fcUi('Selected field is unavailable in this region.','La variable seleccionada no está disponible en esta región.'));return}
  const syncPreview=fcResolveTime(group.times,target,fcMode());if(!syncPreview.ok){fcExtraInvalidateFrame(state,fcUi('No synchronized frame at this physical time.','No hay frame sincronizado en este tiempo físico.'));return}
  const seq=++state.seq;state._fcFrameHold=seq;try{if(status)status.textContent=fcUi('Loading synchronized view…','Cargando vista sincronizada…');const data=await fcLoadSynchronizedData(c,group,region,target,component,fcMode(),{includeBoundary:false});if(seq!==state.seq)return;
    if(!data.ok){
      // A resolved read with ok=false is still a failed OpenFOAM frame.
      // Never leave a prior physical scene, time badge, probe or exportable
      // values visible at the newly selected C/D physical timestamp.
      fcExtraInvalidateFrame(state,fcUi(
        'The selected OpenFOAM frame is unavailable; old data were cleared.',
        'El frame OpenFOAM seleccionado no está disponible; se descartaron los datos anteriores.'));
      return
    }
    const sync=data.sync;state.caseId=c.id;state.region=region;state.fieldName=field;state.component=component;state.time=sync.time;state.delta=sync.delta;state.sync=sync;fcExtraUpload(state,data);fcExtraUpdateLabel(state);fcPhysicalMenu(String(state.id));
    await fcExtraUpdateVectors(state,target,seq);if(seq!==state.seq)return;
    await fcPhysicalLoad(state,c,region,state.time,()=>fcExtraRender(state));
    if(seq!==state.seq)return;
    if(status)status.textContent=fcSyncText(sync)+(state.vectorIssue?' · '+state.vectorIssue:'')}catch(e){
    // On fast playback the older frame may reject after a newer C/D upload.
    // Only the still-current request is allowed to clear the viewport.
    if(seq!==state.seq)return;
    fcExtraInvalidateFrame(state,String(e?.message||e))
  }finally{
    if(seq===state.seq&&state._fcFrameHold===seq){
      state._fcFrameHold=0;fcExtraRender(state)
    }
  }
}
async function fcRefreshExtras(){
  // C/D are independent physical OpenFOAM regions/meshes and each owns its
  // own renderer, selectors, source-time sequence and cancellation guard.
  // Avoid making a slow C read block D's valid measured frame behind it.
  // Two view loads maximum (A and B occupy the other available slots).
  await Promise.all(fcExtraViews.map(state=>fcExtraRefreshFrame(state)))
}
function fcRenderExtras(){for(const state of fcExtraViews)fcExtraRender(state)}
function fcExtraRemove(id){
  const i=fcExtraViews.findIndex(v=>v.id===id);if(i<0)return false;
  // Invalidate any pending await fcLoadSynchronizedData/physical layer load.
  // A removed view cannot later commit stale data or GPU resources.
  ++fcExtraViews[i].seq;
  fcStopIndependentPlayback(id);
  fcExtraViews[i].geometryUpload=null;
  fcPhysicalRelease(fcExtraViews[i],{clearChoices:true});fcExtraViews.splice(i,1);fcExtraDom(id,'Controls')?.remove();fcExtraDom(id,'Viewport')?.remove();fcUpdateLayout();fcScheduleToolbarSync();return true
}
function fcExtraAdd(){
  if(2+fcExtraViews.length>=FC_MAX_TOTAL_VIEWS)return false;
  // Field can be entered after startup. Never reserve C/D before their real
  // DOM hosts exist: the old order silently consumed slots on premature clicks.
  const controls=document.getElementById('fcExtraControls'),grid=document.getElementById('fcViewGrid');
  if(!controls||!grid)return false;
  let id=3;while(fcExtraViews.some(v=>v.id===id))id++;const state={id,seq:0,vectorLoadSeq:0,vectorPending:false,vectorValues:null,vectorSource:'',vectorIssue:'',streamlines:[],spatialHash:null,renderer:null,mesh:null,fieldValues:null,fieldParsed:null,range:null,videoRangeOverride:null,geometryUpload:null,time:NaN,delta:NaN,caseId:null,region:'',fieldName:'',component:'value',storage:'volume',probe:null,camera:null,visual:null,sync:null};fcExtraViews.push(state);
  const card=document.createElement('div');card.id='fcExtra'+id+'Controls';card.className='fcExtraCard';card.innerHTML='<div class="fcExtraHead"><b>'+fcUi('View','Vista')+' '+id+'</b><button class="btn tiny" type="button" id="fcExtra'+id+'Remove">×</button></div><div class="row2"><div class="field"><label>'+fcUi('Case','Caso')+'</label><select id="fcExtra'+id+'Case"></select></div><div class="field"><label>'+fcUi('Region','Región')+'</label><select id="fcExtra'+id+'Region"></select></div></div><div class="row2"><div class="field"><label>'+fcUi('Field','Variable')+'</label><select id="fcExtra'+id+'Field"></select></div><div class="field"><label>'+fcUi('Component','Componente')+'</label><select id="fcExtra'+id+'Component"></select></div></div><div class="field hidden" id="fcExtra'+id+'VectorRow" hidden><label>'+fcUi('Cell vector for this view','Vector de celdas de esta vista')+'</label><select id="fcExtra'+id+'Vector"></select></div><div class="fcExtraVisuals hidden" id="fcExtra'+id+'Visuals"><div class="row2"><div class="field"><label>'+fcUi('Colormap','Mapa de color')+'</label><select id="fcExtra'+id+'Palette"><option value="viridis">Viridis</option><option value="turbo">Turbo</option><option value="coolwarm">Cool–warm</option></select></div><div class="field"><label>'+fcUi('Opacity','Opacidad')+'</label><input id="fcExtra'+id+'Opacity" type="range" min=".05" max="1" step=".05" value=".92"></div></div><div class="fvChecks"><label class="inlineCheck"><input id="fcExtra'+id+'Surface" type="checkbox" checked> '+fcUi('Surface','Superficie')+'</label><label class="inlineCheck"><input id="fcExtra'+id+'Edges" type="checkbox" checked> '+fcUi('Edges','Aristas')+'</label><label class="inlineCheck"><input id="fcExtra'+id+'Slice" type="checkbox"> Slice</label><label class="inlineCheck"><input id="fcExtra'+id+'Iso" type="checkbox"> Iso</label><label class="inlineCheck"><input id="fcExtra'+id+'Vectors" type="checkbox"> '+fcUi('Vectors','Vectores')+'</label><label class="inlineCheck"><input id="fcExtra'+id+'Streamlines" type="checkbox"> '+fcUi('Streamlines','Líneas de corriente')+'</label></div></div><div class="smallnote" id="fcExtra'+id+'Status"></div>';controls.appendChild(card);
  fcExtraDom(id,'Visuals')?.insertAdjacentHTML?.('beforeend',fcVectorSettingsMarkup('fcExtra'+id));
  const viewport=document.createElement('div');viewport.id='fcExtra'+id+'Viewport';viewport.className='fvViewport fcViewport';viewport.innerHTML='<canvas id="fcExtra'+id+'Canvas" aria-label="Synchronized multi-view OpenFOAM field visualization"></canvas><div class="fcTimeBadge" id="fcExtra'+id+'TimeBadge">View '+id+' · —</div><div class="fcViewLabel" id="fcExtra'+id+'Label"></div><div class="fcLegend hidden" id="fcExtra'+id+'Legend"></div>';grid.appendChild(viewport);const difference=grid.querySelector('#fcDifferenceViewport');if(difference)grid.appendChild(difference);fcComposeViewport(viewport);fcAddViewportToolbar(viewport,id);fcRestoreViewportOrder(grid);
  fcExtraDom(id,'Remove').onclick=()=>fcExtraRemove(id);for(const suffix of ['Case','Region','Field','Component'])fcExtraDom(id,suffix).addEventListener('change',()=>{
    fcStopIndependentPlayback(id);
    state.probe=null;
    fcExtraRefreshSelectors(state,true);fcExtraRefreshFrame(state,true)
  });
  for(const suffix of ['Palette','Opacity','Surface','Edges','Slice','Iso','Vectors','Streamlines'])fcExtraDom(id,suffix)?.addEventListener(suffix==='Opacity'?'input':'change',()=>{state.visual=null;if(state.mesh&&state.fieldValues&&state.range)fcExtraUpload(state,{mesh:state.mesh,storage:state.storage,fieldValues:state.fieldValues,parsed:state.fieldParsed,range:state.range});else fcExtraRender(state);if(suffix==='Vectors'||suffix==='Streamlines')fcExtraUpdateVectors(state,fcIndependentTimeTarget(state),state.seq).catch(e=>{const status=fcExtraDom(id,'Status');if(status)status.textContent=String(e?.message||e)});fcExtraVectorVisibility(state)});fcExtraDom(id,'Vector').addEventListener('change',()=>fcExtraUpdateVectors(state,fcIndependentTimeTarget(state),state.seq).catch(e=>{const status=fcExtraDom(id,'Status');if(status)status.textContent=String(e?.message||e)}));
  for(const suffix of fcVectorSettingIds)fcExtraDom(id,suffix)?.addEventListener(['VectorScale','SeedPosition','StreamStepPct'].includes(suffix)?'input':'change',
    ()=>fcExtraUpdateVectors(state,fcIndependentTimeTarget(state),state.seq).catch(e=>{const status=fcExtraDom(id,'Status');if(status)status.textContent=String(e?.message||e)}));
  fcSyncVisualUi();const extraCanvas=fcExtraDom(id,'Canvas');fcDriveSharedCamera(extraCanvas,state,()=>state.mesh,()=>fcExtraRender(state));fcInstallViewProbe(extraCanvas,()=>({mesh:state.mesh,values:state.fieldValues,storage:state.storage,mvp:()=>fcExtraMvp(state,extraCanvas),setProbe:hit=>{state.probe=hit},render:()=>fcExtraRender(state)}));
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>fcExtraRender(state)).observe(viewport);fcExtraRefreshSelectors(state,false);fcExtraRefreshFrame(state,true);fcUpdateLayout();fcScheduleToolbarSync();return true
}
// Granada Field G6: one explicit action copies ONLY the authoritative case,
// region, field and component to another ACTIVE viewport. 3D time, cameras,
// physical overlay visibility, palette and the donor's selections stay independent.
function fcCopyableSourceViews(target){
  const enabled=document.getElementById('fcEnabled')?.checked===true;
  const live=['A',...(enabled?['B',...fcExtraViews.map(state=>String(state.id))]:[])];
  return live.filter(view=>String(view)!==String(target)&&!!fcViewSourceMap(view))
}
function fcSyncCopySources(bar){
  const picker=bar?.querySelector?.('[data-fc-copy-source]');
  if(!picker)return;
  const target=bar.dataset.fcToolbar,options=fcCopyableSourceViews(target);
  const markup='<option value="">'+fcUi('From view…','Desde vista…')+'</option>'+
    options.map(view=>'<option value="'+fcEsc(view)+'">'+fcUi('View','Vista')+' '+
      (view==='A'||view==='B'?view:String.fromCharCode(64+Number(view)))+'</option>').join('');
  if(picker._fcCopyOptions!==markup){picker.innerHTML=markup;picker._fcCopyOptions=markup}
  picker.disabled=!options.length
}
function fcCopySourceStatus(view,message,error=false){
  const id=String(view)==='B'?'fcStatus':'fcExtra'+Number(view)+'Status',
    target=document.getElementById(id);
  if(target){target.textContent=String(message||'');target.classList?.toggle('error',!!error)}
}
// Do not auto-convert physical quantities; selectors on both views are the
// ORIGINAL OpenFOAM controls. Fail before mutating a target if its source
// identity cannot be proved using real original case/region/field metadata.
function fcCopySourceSnapshot(from,target){
  const source=fcViewSourceMap(from),destination=fcViewSourceMap(target);
  if(!source||!destination||String(from)===String(target)||String(target)==='A')return null;
  if(!fcCopyableSourceViews(target).includes(String(from)))return null;
  const fromValues={};
  for(const [kind,id] of Object.entries(source)){
    const el=document.getElementById(id);
    if(!el)return null;
    fromValues[kind]=String(el.value??'')
  }
  const c=(cases||[]).find(item=>String(item.id)===fromValues.Case&&fvCaseViewAvailable(item));
  if(!c||!fromValues.Field)return null;
  const regions=typeof fvReadyRegions==='function'?fvReadyRegions(c):[];
  if(!regions.includes(fromValues.Region))return null;
  const sourceGroups=fvFieldGroups(c,fromValues.Region,null,'any')
    .filter(group=>['scalar','vector'].includes(group.kind)&&group.name===fromValues.Field);
  // Same-name groups with different cell/face/point associations are
  // ambiguous in the original Field picker; reject, never silently change
  // the physical association when copying to another viewport.
  if(sourceGroups.length!==1)return null;
  const components=fvFieldComponents(sourceGroups[0]);
  if(!components.some(item=>String(item.v)===fromValues.Component))return null;
  for(const id of Object.values(destination))if(!document.getElementById(id))return null;
  return {source:fromValues,target:destination}
}
async function fcCopyFieldSourceToView(from,target){
  const snapshot=fcCopySourceSnapshot(String(from),String(target));
  if(!snapshot)throw new Error(fcUi(
    'Cannot copy that source: choose a loaded view with an unambiguous original OpenFOAM case, region, field and component.',
    'No se puede copiar: elige una vista cargada con caso, región, campo y componente OpenFOAM originales inequívocos.'));
  const targetView=String(target),
    state=targetView==='B'?fcState:fcExtraViews.find(view=>String(view.id)===targetView);
  if(!state)throw new Error(fcUi('Target 3D view does not exist.','La vista 3D de destino no existe.'));
  const controls=Object.fromEntries(Object.entries(snapshot.target)
    .map(([kind,id])=>[kind,document.getElementById(id)])),
    refresh=targetView==='B'?()=>fcRefreshSelectors(true):()=>fcExtraRefreshSelectors(state,true);
  // The target's original selectors enforce real available values after each
  // dependent step (case → region → field → vector component). Preflight above
  // guards all scientific values before the first mutation.
  fcStopIndependentPlayback(target);
  controls.Case.value=snapshot.source.Case;refresh();
  controls.Region.value=snapshot.source.Region;refresh();
  controls.Field.value=snapshot.source.Field;refresh();
  controls.Component.value=snapshot.source.Component;
  state.probe=null;
  if(targetView==='B')await fcRefreshFrame();
  else await fcExtraRefreshFrame(state,true);
  fcScheduleToolbarSync();
  const letter=view=>view==='A'||view==='B'?view:String.fromCharCode(64+Number(view));
  fcCopySourceStatus(target,
    fcUi('Source copied','Fuente copiada')+' '+letter(from)+' → '+letter(target)+
    ' · '+snapshot.source.Case+' / '+(snapshot.source.Region||'—')+
    ' / '+snapshot.source.Field+' / '+snapshot.source.Component);
  return true
}
async function fcCopyPrimarySettingsToCompare(){
  // The legacy Copy A→B button now copies the CASE as well as the original
  // region, field and component. It keeps the established visual-copy option.
  await fcCopyFieldSourceToView('A','B');
  if(!fcVisualsSynced()){const g=fcGlobalVisual(),palette=document.getElementById('fcView2Palette'),opacity=document.getElementById('fcView2Opacity');if(palette)palette.value=g.palette;if(opacity)opacity.value=String(g.opacity);for(const [suffix,key] of [['Surface','surface'],['Edges','edges'],['Slice','slice'],['Iso','iso'],['Vectors','vectors'],['Streamlines','streamlines']]){const e=document.getElementById('fcView2'+suffix);if(e)e.checked=!!g[key]}fcState.visual=null}
  fcRefreshVisuals();return true
}
async function fcSwapPrimaryCompare(){
  const targetTime=fcPrimaryPhysicalTime();
  if(!Number.isFinite(targetTime))return false;
  const p={caseId:String(document.getElementById('fvCase')?.value||''),region:document.getElementById('fvRegion')?.value||'',field:document.getElementById('fvField')?.value||'',component:document.getElementById('fvComponent')?.value||'value'},q={caseId:String(document.getElementById('fcCase')?.value||''),region:document.getElementById('fcRegion')?.value||'',field:document.getElementById('fcField')?.value||'',component:document.getElementById('fcComponent')?.value||'value'};
  if(!p.caseId||!q.caseId)return false;
  // Swapping A/B is NOT an implicit resampling operation. Preflight the
  // original B case/region/field/component/association and exact physical
  // timestamp BEFORE mutating either view's selectors or GPU state.
  const origin=(cases||[]).filter(c=>String(c?.id)===q.caseId&&fvCaseViewAvailable(c));
  if(origin.length!==1)return false;
  const regions=typeof fvReadyRegions==='function'?fvReadyRegions(origin[0]):[];
  if(!regions.includes(q.region))return false;
  const requestedStorage=fcCurrentFieldStorage(),
    sourceGroup=fcFieldFor(origin[0],q.region,q.field,requestedStorage);
  if(!sourceGroup||!fvFieldComponents(sourceGroup).some(item=>String(item.v)===q.component))return false;
  const sourceTimes=[...new Set((sourceGroup.times||[]).map(fcPhysicalNumber).filter(Number.isFinite))].sort((a,b)=>a-b);
  if(!sourceTimes.includes(targetTime))return false;
  const enabled=document.getElementById('fcEnabled'),wasEnabled=!!enabled?.checked;if(enabled)enabled.checked=false;
  try{
    const pc=document.getElementById('fvCase');pc.value=q.caseId;await fvHandleCaseChange();
    const pr=document.getElementById('fvRegion');if([...pr.options].some(o=>o.value===q.region))pr.value=q.region;fvRefreshSelectors(true);
    const pf=document.getElementById('fvField');
    // The same OpenFOAM field name can identify volume, face or point data.
    const exactOption=[...(pf?.options||[])].find(o=>o.value===q.field&&
      String(o.dataset?.storage||'')===String(sourceGroup.storage||''));
    if(!exactOption)throw Error('Swapped source association no longer available');
    pf.value=q.field;exactOption.selected=true;
    const pg=fvCurrentFieldGroup(),pcomp=document.getElementById('fvComponent');
    if(!pg||pg.name!==q.field||String(pg.storage||'')!==String(sourceGroup.storage||'')||
       !fvFieldComponents(pg).some(o=>String(o.v)===q.component))
      throw Error('Swapped field identity changed during case loading');
    if(pcomp){pcomp.innerHTML=fvFieldComponents(pg).map(o=>'<option value="'+fvEsc(o.v)+'">'+fvEsc(o.t)+'</option>').join('');
      pcomp.value=q.component}
    const ptimes=[...new Set((pg?.times||[]).map(fcPhysicalNumber).filter(Number.isFinite))].sort((a,b)=>a-b);
    const pi=ptimes.indexOf(targetTime);
    if(pi<0)throw Error('Swapped source has no exact original physical time; no frame substituted');
    await fvLoadFrame(pi,{resetCamera:false});

    fcRefreshSelectors(false);const qc=document.getElementById('fcCase');qc.value=p.caseId;fcRefreshSelectors(true);
    const qr=document.getElementById('fcRegion');if([...qr.options].some(o=>o.value===p.region))qr.value=p.region;fcRefreshSelectors(true);
    const qf=document.getElementById('fcField');if([...qf.options].some(o=>o.value===p.field))qf.value=p.field;fcRefreshSelectors(true);
    const qcomp=document.getElementById('fcComponent');if([...qcomp.options].some(o=>o.value===p.component))qcomp.value=p.component;
  }finally{if(enabled)enabled.checked=wasEnabled}
  await fcRefreshFrame();return true
}
// A viewport selected by the user is not necessarily the same original
// OpenFOAM source currently committed to its GPU canvas. During async case,
// field or region changes, never label/export an older B/C/D frame as new.
function fcVideoSourceCurrent(state,id){
  if(!state?.mesh||!state.fieldValues?.length||!state.range?.valid||
    !Number.isFinite(fcPhysicalNumber(state.time))||
    state._fcFrameHold||state._fcGroupHold)return false;
  const prefix=id==='B'?'fc':'fcExtra'+id,controls=[
    ['Case',state.caseId],['Region',state.region],['Field',state.fieldName],
    ['Component',state.component]
  ];
  for(const [suffix,loaded] of controls){
    const selector=document.getElementById(prefix+suffix);
    if(selector&&String(selector.value??'')!==String(loaded??''))return false
  }
  const field=document.getElementById(prefix+'Field'),
    association=String(field?.selectedOptions?.[0]?.dataset?.storage||'');
  if(association&&association!==String(id==='B'?state.fieldStorage||'':state.storage||''))
    return false;
  return true
}
function fcVideoDescriptors(){
  const out=[];if(fcState.enabled&&fcVideoSourceCurrent(fcState,'B'))out.push({key:'view2',canvasId:'fcCanvas',labelId:'fcCompareLabel',caseName:fcCase()?.name||'',fieldName:fcState.fieldName||fcCurrentFieldName(),component:fcState.component||fcCurrentComponent(),time:fcState.time,range:fvFiniteRange(fcState.fieldValues),dimensions:fcState.fieldParsed?.dimensions||''});
  for(const s of fcExtraViews)if(fcState.enabled&&fcVideoSourceCurrent(s,s.id))out.push({key:'view'+s.id,canvasId:'fcExtra'+s.id+'Canvas',labelId:'fcExtra'+s.id+'Label',caseName:fcExtraCase(s)?.name||'',fieldName:s.fieldName||fcExtraField(s),component:s.component||fcExtraComponent(s),time:s.time,range:fvFiniteRange(s.fieldValues),dimensions:s.fieldParsed?.dimensions||''});
  if(fcState.enabled&&document.getElementById('fcDifference')?.checked&&fcDifferenceSourceMatches())out.push({key:'difference',canvasId:'fcDifferenceCanvas',labelId:'',caseName:'Δ',fieldName:(fvState.fieldName||'')+' − '+(fcState.fieldName||''),component:(fcState.differenceMode||'signed')+' difference',time:fvState.time,range:fcState.differenceRange,dimensions:fvState.fieldParsed?.dimensions||''});return out
}
function fcSetVideoRanges(ranges){
  fcState.videoRangeOverride=ranges?.view2?.valid?ranges.view2:null;for(const s of fcExtraViews)s.videoRangeOverride=ranges?.['view'+s.id]?.valid?ranges['view'+s.id]:null;
  if(fcState.enabled&&fcState.fieldValues){const r=fcState.videoRangeOverride||fcState.range;fcUpdateDerived(r);for(const s of fcExtraViews)if(s.mesh&&s.fieldValues){const data={mesh:s.mesh,storage:s.storage,fieldValues:s.fieldValues,parsed:s.fieldParsed,range:s.range};fcExtraUpload(s,data)}}
}
let fcLayoutRenderFrame=0;
function fcPerformLayoutRender(){
  if(typeof fvRender==='function'){
    const primaryRender=fvRender.__fcBase||fvRender;
    primaryRender()
  }
  fcRender();fcRenderDifference();fcRenderExtras()
}
function fcFlushLayoutRender(){
  if(fcLayoutRenderFrame){cancelAnimationFrame(fcLayoutRenderFrame);fcLayoutRenderFrame=0}
  fcPerformLayoutRender()
}
function fcScheduleLayoutRender(){
  if(fcLayoutRenderFrame)return;
  fcLayoutRenderFrame=requestAnimationFrame(()=>{
    fcLayoutRenderFrame=0;
    fcPerformLayoutRender()
  })
}
function fcUpdateLayout(){
  // The enabled state is owned by the actual Compare checkbox, never stale frames.
  fcState.enabled=!!document.getElementById('fcEnabled')?.checked;
  if(!fcState.enabled)fcStopAllIndependentPlayback();
  const panel=document.getElementById('fieldViewPanel'),compare=document.getElementById('fcViewport');if(!panel||!compare)return;panel.classList.toggle('fcCompareMode',fcState.enabled);compare.classList.toggle('hidden',!fcState.enabled);for(const state of fcExtraViews)fcExtraDom(state.id,'Viewport')?.classList.toggle('hidden',!fcState.enabled);const diff=document.getElementById('fcDifferenceViewport'),
    differenceRequested=fcState.enabled&&!!document.getElementById('fcDifference')?.checked,
    samePhysicalTime=fcDifferenceTimesMatch(fvState.time,fcState.time),
    differenceReady=fcDifferenceSourceMatches(),
    showDiff=differenceRequested&&samePhysicalTime&&differenceReady;
  if(diff)diff.classList.toggle('hidden',!showDiff);
  panel.classList.toggle('fcDifferenceMode',showDiff);
  // A hidden invalid delta pane must not also hide the scientific reason.
  // Place its real status in the compare controls, outside the 3D canvas.
  const notice=document.getElementById('fcDifferenceNotice');
  if(notice){
    notice.hidden=!differenceRequested||showDiff;
    if(!notice.hidden){
      const problem=document.getElementById('fcDifferenceStatus')?.textContent?.trim();
      notice.textContent=!samePhysicalTime?
        fcUi('A − B unavailable: physical times do not match.','A − B no disponible: los tiempos físicos no coinciden.'):
        fcState.differenceValues?.length&&!differenceReady?
        fcUi('A − B outdated: original case, field or source data changed. Recalculate difference.','A − B obsoleta: cambió el caso, campo o fuente original. Recalcula la diferencia.'):
        problem||fcUi('A − B is not available for the selected fields or geometry.','A − B no está disponible para estos campos o geometría.')
    }else notice.textContent=''
  }document.getElementById('fvStats')?.classList.toggle('hidden',fcState.enabled);fcUpdateLabels();fcUpdateStatsGrid();window.FoamLensFieldWorkspace?.promoteCaseSelectors?.();fcScheduleToolbarSync();window.FoamLensFieldWorkspace?.refreshViewCount?.();fcScheduleLayoutRender()
}
function fcInstallUi(){
  if(document.getElementById('fcPanel'))return true;const controls=document.getElementById('fieldViewControls'),status=document.getElementById('fvStatus'),panel=document.getElementById('fieldViewPanel'),primary=panel?.querySelector('.fvViewport');if(!controls||!status||!panel||!primary)return false;
  const box=document.createElement('details');box.className='analysisExt';box.id='fcPanel';box.open=false;box.innerHTML='<summary class="analysisExtHead"><strong data-fl-en="Synchronized 3D case comparison" data-fl-es="Comparación 3D sincronizada de casos">Synchronized 3D case comparison</strong><span class="badge" id="fcBadge">—</span></summary><div class="extSectionBody">'+
    '<div class="fvChecks"><label class="inlineCheck"><input id="fcEnabled" type="checkbox"> <span data-fl-en="Compare side by side" data-fl-es="Comparar lado a lado">Compare side by side</span></label><label class="inlineCheck"><input id="fcDifference" type="checkbox"> <span data-fl-en="Show 3D difference" data-fl-es="Mostrar diferencia 3D">Show 3D difference</span></label></div><div class="smallnote" id="fcDifferenceNotice" role="status" aria-live="polite" hidden></div>'+
    '<div class="row2" style="margin-top:8px"><div class="field"><label data-fl-en="View 2 case" data-fl-es="Caso de vista 2">View 2 case</label><select id="fcCase"></select></div><div class="field"><label data-fl-en="Region" data-fl-es="Región">Region</label><select id="fcRegion"></select></div></div>'+
    '<div class="row2"><div class="field"><label data-fl-en="View 2 field" data-fl-es="Variable de vista 2">View 2 field</label><select id="fcField"></select></div><div class="field"><label data-fl-en="Component" data-fl-es="Componente">Component</label><select id="fcComponent"></select></div></div>'+
    '<div class="field hidden" id="fcVectorRow" hidden><label for="fcVector" data-fl-en="View B vector source (cell field)" data-fl-es="Fuente vectorial vista B (celdas)">View B vector source (cell field)</label><select id="fcVector" aria-label="View B original cell vector field"></select></div>'+
    '<div class="field"><label data-fl-en="Physical-time synchronization" data-fl-es="Sincronización por tiempo físico">Physical-time synchronization</label><select id="fcSync"><option value="nearest" data-fl-en="Nearest available (show Δt)" data-fl-es="Más cercano disponible (mostrar Δt)">Nearest available (show Δt)</option><option value="exact" data-fl-en="Exact time only" data-fl-es="Solo tiempo exacto">Exact time only</option><option value="interpolate" data-fl-en="Interpolated between frames" data-fl-es="Interpolado entre frames">Interpolated between frames</option></select></div>'+
    '<div class="row2"><div class="field"><label data-fl-en="3D difference" data-fl-es="Diferencia 3D">3D difference</label><select id="fcDifferenceMode"><option value="signed">Signed A − B</option><option value="absolute">Absolute |A − B|</option><option value="percent">Percent of A</option></select></div><div class="field"><label data-fl-en="Percent ε" data-fl-es="ε porcentual">Percent ε</label><input id="fcPercentEpsilon" type="number" min="0" step="any" value="1e-12"></div></div>'+
    '<p class="smallnote" id="fcLinkFallbackNotice" role="status" hidden></p>'+
    '<div class="fcExtraActions"><button class="btn soft" id="fcSwapCases" type="button" data-fl-en="⇄ Swap A / B" data-fl-es="⇄ Intercambiar A / B">⇄ Swap A / B</button><button class="btn" id="fcCopyAToB" type="button" data-fl-en="Copy A → B settings" data-fl-es="Copiar ajustes A → B">Copy A → B settings</button></div>'+
    '<div class="fvChecks fcLinkRow"><label class="inlineCheck"><input id="fcLinkTimes" type="checkbox" checked> <span data-fl-en="Sync physical time across views" data-fl-es="Sincronizar tiempo físico de las vistas">Sync physical time across views</span></label><label class="inlineCheck"><input id="fcLinkCameras" type="checkbox" checked> <span data-fl-en="Link cameras" data-fl-es="Enlazar cámaras">Link cameras</span></label><button class="btn tiny" id="fcResyncCameras" type="button" data-fl-en="Re-sync" data-fl-es="Re-sincronizar">Re-sync</button><button class="btn tiny" id="fcFitAll" type="button" data-fl-en="Fit all" data-fl-es="Ajustar todas">Fit all</button><label class="inlineCheck"><input id="fcSyncVisuals" type="checkbox" checked> <span data-fl-en="Sync visual settings" data-fl-es="Sincronizar ajustes visuales">Sync visual settings</span></label></div>'+
    '<div class="fcExtraCard hidden" id="fcView2Visuals"><div class="row2"><div class="field"><label data-fl-en="View 2 colormap" data-fl-es="Mapa de color Vista 2">View 2 colormap</label><select id="fcView2Palette"><option value="viridis">Viridis</option><option value="turbo">Turbo</option><option value="coolwarm">Cool–warm</option></select></div><div class="field"><label data-fl-en="View 2 opacity" data-fl-es="Opacidad Vista 2">View 2 opacity</label><input id="fcView2Opacity" type="range" min=".05" max="1" step=".05" value=".92"></div></div><div class="fvChecks"><label class="inlineCheck"><input id="fcView2Surface" type="checkbox" checked> Surface</label><label class="inlineCheck"><input id="fcView2Edges" type="checkbox" checked> Edges</label><label class="inlineCheck"><input id="fcView2Slice" type="checkbox"> Slice</label><label class="inlineCheck"><input id="fcView2Iso" type="checkbox"> Iso</label><label class="inlineCheck"><input id="fcView2Vectors" type="checkbox"> Vectors</label><label class="inlineCheck"><input id="fcView2Streamlines" type="checkbox"> Streamlines</label></div></div>'+
    '<div class="smallnote" data-fl-en="Each viewport may use its own case, region, field and component. Disable Synchronize views for independent cameras, appearance and physical timestamps. A 3D difference requires compatible physical times and the same quantity." data-fl-es="Cada vista puede usar su propio caso, región, variable y componente. Desactiva Sincronizar vistas para mover sus cámaras, ajustar su apariencia y elegir tiempos físicos independientes. La diferencia 3D requiere tiempos compatibles y la misma cantidad física.">Each viewport can use independent cameras, visual settings and physical timestamps; 3D difference requires matching physical times and quantities.</div>'+
    '<div class="fcExtraActions"><button class="btn soft" id="fcAddView" type="button" data-fl-en="+ Add 3D view" data-fl-es="+ Añadir vista 3D">+ Add 3D view</button><span class="smallnote" data-fl-en="Up to 4 synchronized viewports" data-fl-es="Hasta 4 viewports sincronizados">Up to 4 synchronized viewports</span></div><div id="fcExtraControls"></div>'+
    '<div class="extStatus" id="fcStatus"></div></div>';status.insertAdjacentElement('beforebegin',box);
  document.getElementById('fcView2Visuals')?.insertAdjacentHTML?.('beforeend',fcVectorSettingsMarkup('fcView2'));
  const grid=document.createElement('div');grid.id='fcViewGrid';grid.className='fcViewGrid';primary.parentElement.insertBefore(grid,primary);grid.appendChild(primary);
  const primaryTimeBadge=document.createElement('div');primaryTimeBadge.id='fcPrimaryTimeBadge';primaryTimeBadge.className='fcTimeBadge';primaryTimeBadge.textContent='A · —';primary.appendChild(primaryTimeBadge);const primaryLabel=document.createElement('div');primaryLabel.id='fcPrimaryLabel';primaryLabel.className='fcViewLabel';primary.appendChild(primaryLabel);
  const second=document.createElement('div');second.id='fcViewport';second.className='fvViewport fcViewport hidden';second.innerHTML='<canvas id="fcCanvas" aria-label="Synchronized comparison 3D OpenFOAM field visualization"></canvas><div class="fcTimeBadge" id="fcCompareTimeBadge">B · —</div><div class="fcViewLabel" id="fcCompareLabel"></div><div class="fcLegend hidden" id="fcLegend"></div>';grid.appendChild(second);
  const diff=document.createElement('div');diff.id='fcDifferenceViewport';diff.className='fvViewport fcViewport hidden';diff.innerHTML='<canvas id="fcDifferenceCanvas" aria-label="3D OpenFOAM difference field visualization"></canvas><div class="fcTimeBadge" id="fcDifferenceTimeBadge">Δ · —</div><div class="fcViewLabel" id="fcDifferenceLabel">Δ field · A − B</div><div class="extStatus fcDifferenceStatus" id="fcDifferenceStatus"></div>';grid.appendChild(diff);
  for(const viewport of [primary,second,diff])fcComposeViewport(viewport);fcAddViewportToolbar(primary,'A');fcAddViewportToolbar(second,'B');fcAddViewportToolbar(diff,'Δ');fcRestoreViewportOrder(grid);
  const statsGrid=document.createElement('div');statsGrid.id='fcStatsGrid';statsGrid.className='fcStatsGrid hidden';grid.insertAdjacentElement('afterend',statsGrid);
  const style=document.createElement('style');style.id='fcStyles';style.textContent='.fcViewGrid{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;min-width:0;align-items:stretch;align-content:start;width:100%;box-sizing:border-box}.fieldViewPanel.fcCompareMode .fcViewGrid{grid-template-columns:repeat(2,minmax(0,1fr));overflow-x:clip;min-width:0;max-width:100%;padding-bottom:0}.fieldViewPanel.fcCompareMode.fcDifferenceMode .fcViewGrid{grid-template-columns:repeat(2,minmax(0,1fr))}.fieldViewPanel.fcCompareMode .fcComposedViewport{display:flex;flex-direction:column;min-width:0;max-width:100%;width:100%;box-sizing:border-box}.fcViewport.hidden{display:none}.fcComposedViewport{display:flex;flex-direction:column;min-height:0;min-width:0;overflow:hidden}.fcViewportScene{position:relative;min-width:0;height:clamp(340px,36vw,500px);min-height:340px;flex:0 0 auto;overflow:hidden}.fcViewportCaption{display:flex;align-items:start;min-width:0;max-width:100%;padding:10px 12px;border-top:1px solid var(--line);background:var(--panel2)}.fcViewportCaption:empty{display:none}.fcComposedViewport .fcViewportScene>canvas{display:block;width:100%;height:100%;min-height:0;touch-action:none}.fcComposedViewport .fcViewportScene>#fvCanvas{height:100%;min-height:0}.fcViewport .fcViewportScene>#fcCanvas,.fcViewport .fcViewportScene>#fcDifferenceCanvas,.fcViewport .fcViewportScene>canvas[id^="fcExtra"]{display:block;width:100%;height:100%;min-height:0;touch-action:none}.fcTimeBadge{position:absolute;left:12px;top:12px;z-index:8;padding:5px 9px;border:1px solid var(--line);border-radius:999px;background:color-mix(in srgb,var(--panel) 94%,transparent);font-size:11px;font-weight:850;backdrop-filter:blur(8px)}.fcViewLabel{position:static;display:block;min-width:0;width:100%;max-width:100%;box-sizing:border-box;margin:0;padding:0;border:0;border-radius:0;background:transparent;font-size:12px;line-height:1.5;font-weight:650;white-space:normal;overflow-wrap:anywhere;word-break:break-word;text-overflow:clip;text-shadow:none;box-shadow:none;backdrop-filter:none}.fcLegend{position:absolute;right:12px;bottom:12px;width:min(180px,44%);padding:9px 10px;border:1px solid var(--line);border-radius:12px;background:color-mix(in srgb,var(--panel) 90%,transparent);backdrop-filter:blur(8px);z-index:7}.fcLegend.hidden{display:none}.fcLegendTitle{font-size:9px;font-weight:850;margin-bottom:6px;white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere;word-break:break-word;line-height:1.45}.fcLegendTitle span{color:var(--muted);font-weight:700}.fcLegendBar{height:10px;border-radius:999px;margin-bottom:5px}.fcLegendTicks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;font-size:8px;color:var(--muted)}.fcLegendTicks span{display:block;min-width:0;white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere;word-break:break-word;line-height:1.45;text-align:center}.fcLegendTicks span:first-child{text-align:left}.fcLegendTicks span:last-child{text-align:right}.fcLegendDelta{margin-top:4px;font-size:8px;color:var(--muted)}.fcLegendUniform{font-size:9px;color:var(--text);padding:6px 0}.fcProbeMarker{position:absolute;z-index:9;transform:translate(-50%,-50%);width:28px;height:28px;border:2px solid #ffd34d;border-radius:50%;box-shadow:0 0 0 3px rgba(0,0,0,.5),0 0 13px rgba(255,211,77,.55);pointer-events:none}.fcProbeMarker:before,.fcProbeMarker:after{content:"";position:absolute;left:50%;top:50%;background:#fff3b0;transform:translate(-50%,-50%)}.fcProbeMarker:before{width:145%;height:2px}.fcProbeMarker:after{width:2px;height:145%}.fcProbeMarker span{position:absolute;left:50%;top:50%;width:6px;height:6px;border-radius:50%;background:#ffb300;transform:translate(-50%,-50%)}.fcProbeMarker.hidden{display:none}.fcStatsGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr));align-items:start;gap:10px;margin-top:10px;min-width:0}.fcStatsGrid.hidden{display:none}.fcStatsCard{padding:10px;min-width:0;max-width:100%;border:1px solid var(--line);border-radius:12px;background:var(--panel)}.fcStatsTitle{font-size:12px;line-height:1.5;font-weight:700;margin-bottom:9px;min-width:0;max-width:100%;width:100%;box-sizing:border-box;overflow-wrap:anywhere;word-break:break-word;white-space:normal;text-shadow:none}.fcStatsCells{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;min-width:0}.fcStatsCells>div{padding:8px 9px;border:1px solid var(--line);border-radius:9px;background:var(--panel2);min-width:0;min-height:56px}.fcStatsCells span{display:block;color:var(--muted);font-size:8px}.fcStatsCells b{display:block;margin-top:3px;font-size:12px;line-height:1.4;white-space:normal;overflow:visible;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}.fcSelectedStat{grid-column:span 2}.fcViewToolbar{display:flex;align-items:center;align-content:flex-start;flex-wrap:wrap;gap:8px;min-width:0;height:auto;min-height:0;max-height:none;overflow:visible;box-sizing:border-box;padding:10px;border-bottom:1px solid var(--line);background:var(--panel2)}.fcMoveHandle{background:var(--panel);border:1px dashed var(--line);border-radius:8px;padding:9px 10px;min-height:36px;color:var(--text);cursor:grab;white-space:nowrap;font-weight:800;font-size:12px}.fcMoveHandle{touch-action:none;user-select:none;-webkit-user-select:none}.fcMoveHandle:active{cursor:grabbing}.fcDropBefore{box-shadow:inset 4px 0 var(--accent)}.fcDropAfter{box-shadow:inset -4px 0 var(--accent)}.fcDropTarget{outline:2px solid var(--accent);outline-offset:-2px}.fcDraggingView{opacity:.48}.fcViewFieldRow{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,135px),1fr));min-width:0;gap:6px;width:100%}.fcViewPicker{display:grid;gap:3px;flex:1 1 115px;min-width:0;max-width:100%;margin:0}.fcQuickCase{flex:1 1 200px;max-width:min(100%,320px)}.fcViewPicker span{font-size:11px;font-weight:750;color:var(--text)}.fcViewPicker select{height:36px;padding:5px 7px;width:100%;min-width:0!important;max-width:100%;font-size:12px;text-overflow:ellipsis}.fcPickerRegion,.fcPickerComponent{flex:1 1 88px;max-width:145px}.fcViewZoom{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:3px;margin-left:auto;flex:0 0 auto}.fcViewZoom button{border:1px solid var(--line);border-radius:8px;background:var(--panel);color:var(--text);min-width:38px;height:38px;font-size:19px;font-weight:750;cursor:pointer}.fcViewZoom [data-fc-fit]{width:auto;min-width:64px;padding:0 10px;font-size:12px;font-weight:750}.fcViewZoom button:hover{border-color:var(--accent);color:var(--accent)}.fcPhysicalMenu{flex:1 0 100%;min-width:0}.fcPhysicalMenu details{border-top:1px solid var(--line);padding-top:5px}.fcPhysicalMenu summary{cursor:pointer;font-weight:750;font-size:10px;color:var(--text);width:max-content;max-width:100%;padding:4px 7px;border:1px solid var(--line);border-radius:7px}.fcPhysicalActions{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:8px 0}.fcPhysicalActions .btn{font-size:12px;min-height:36px}.fcPhysicalRows{display:flex;flex-direction:column;gap:7px;margin-top:7px}.fcPhysicalRegionRow{display:grid;grid-template-columns:minmax(100px,1fr) minmax(110px,1.6fr) minmax(90px,1fr) minmax(110px,1fr);align-items:center;gap:7px;border:1px solid var(--line);border-radius:8px;padding:7px}.fcPhysicalToggle{display:flex;align-items:center;gap:8px;font-size:12px;min-width:0;line-height:1.4}.fcPhysicalRegionRow select{box-sizing:border-box;display:block;min-width:0;max-width:100%;width:100%;height:auto;min-height:44px;padding:8px 10px;font-size:13px;line-height:1.35;vertical-align:middle;text-overflow:ellipsis}.fcPhysicalOpacity{display:flex;align-items:center;flex-wrap:wrap;gap:7px;font-size:12px;line-height:1.4;min-width:0}.fcPhysicalOpacity input{min-width:45px;width:100%}.fcPhysicalRegionStatus{grid-column:1/-1;font-size:9px;color:var(--muted)}.fcDimensionSwitch{margin-left:auto;display:flex;align-items:center;gap:5px;font-size:10px;white-space:nowrap}.fcMetricAxes{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:5}.fcMetricBounds{position:absolute;z-index:6;top:39px;left:9px;max-width:calc(100% - 20px);border:1px solid var(--line);border-radius:9px;background:color-mix(in srgb,var(--panel) 90%,transparent);padding:5px 7px;font-size:9px;line-height:1.45;pointer-events:none}.fcMetricBounds[hidden]{display:none}.fcPhysicalLegends{display:flex;flex-wrap:wrap;gap:8px;width:100%}.fcPhysicalLegend{min-width:120px;max-width:220px;font-size:9px}.fcPhysicalLegend .fvRegionLegendBar{height:8px}.fcViewportCaption:has(.fcPhysicalLegends:not(:empty)){flex-wrap:wrap}.fcPhysicalLegend .fvRegionLegendBounds{display:flex;justify-content:space-between}@media(max-width:700px){.fcPhysicalRegionRow{grid-template-columns:minmax(90px,1fr) minmax(100px,1.2fr)}.fcPhysicalRegionStatus{grid-column:1/-1}}.fieldViewPanel.fcCompareMode .fvLegend{width:min(190px,45%)}.fcExtraActions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px}.fcExtraCard{margin-top:8px;padding:8px;border:1px solid var(--line);border-radius:10px;background:var(--panel2)}.fcExtraHead{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px}@media(max-width:980px){.fcComposedViewport .fcViewportScene{height:420px}}';// Layout must adapt to EACH A/B/C/D pane width, not global browser width.
  // The original 4-column control grid overflows narrow side-by-side viewports.
  // Responsive columns are based on the Field panel's *actual* content
  // width, not the monitor width (the sidebar and Windows DPI change both).
  // Keep four original A/B/C/D sources in one row at wide widths; never
  // reintroduce the explicitly rejected horizontal-scrollbar layout.
  style.textContent += "/* Wide-window multi-view: all four original A/B/C/D cases form ONE aligned\n   row when the actual Field panel has enough CSS pixels. A third/fourth pane\n   must never force 4 cramped cards on a narrow WebView2 desktop window.\n   Width of the panel (not entire screen) accounts for sidebars and DPI. */\n#fieldViewPanel{container-name:fc-field-space;container-type:inline-size}\n@container fc-field-space (min-width:1040px){\n  #fieldViewPanel.fcCompareMode #fcViewGrid:has(> #fcExtra3Viewport:not(.hidden)):not(:has(> #fcExtra4Viewport:not(.hidden))){grid-template-columns:repeat(3,minmax(0,1fr))}\n}\n@container fc-field-space (min-width:1320px){\n  #fieldViewPanel.fcCompareMode #fcViewGrid:has(> #fcExtra4Viewport:not(.hidden)){grid-template-columns:repeat(4,minmax(0,1fr))}\n}\n@container fc-field-space (max-width:699px){\n  #fieldViewPanel.fcCompareMode #fcViewGrid{grid-template-columns:minmax(0,1fr)}\n}\n#fieldViewPanel #fcViewGrid{max-width:100%;min-width:0;overflow-x:clip;align-items:start;align-content:start}\n#fieldViewPanel #fcViewGrid>.fcViewport{min-width:0;max-width:100%}\n/* Prevent the four pane toolbars from forcing the columns wider than their\n   grid tracks; controls wrap within their own pane, never a page-wide strip. */\n#fieldViewPanel #fcViewGrid .fcViewToolbar{min-width:0;max-width:100%;overflow-wrap:anywhere}\n";
  style.textContent += `
    /* XYZ numeric values and independent real region scales live in the
       caption, never in a floating block over the measured 3D mesh. */
    #fcViewGrid .fcViewportCaption{display:flex;flex-direction:column;align-items:stretch;gap:8px;min-width:0;max-width:100%;width:100%;box-sizing:border-box;overflow-wrap:anywhere;isolation:isolate}
    #fcViewGrid .fcViewportCaption > .fcViewLabel{position:static!important;display:block!important;float:none!important;inset:auto!important;transform:none!important;max-width:100%!important;width:100%;min-height:0!important;height:auto!important;font-size:12px!important;line-height:1.5!important;white-space:normal!important;overflow-wrap:anywhere;word-break:break-word;text-shadow:none!important;z-index:auto}
    #fcViewGrid .fcViewportCaption .fvMeshDimensions,
    #fcViewGrid .fcViewportCaption .fcMetricBounds{position:static!important;inset:auto!important;top:auto!important;left:auto!important;max-width:100%!important;width:100%;min-width:0;box-sizing:border-box;white-space:normal;overflow-wrap:anywhere;pointer-events:none;margin:0;padding:7px 9px;font:10px/1.5 ui-monospace,monospace;border:1px solid var(--line);border-radius:9px;background:var(--panel2);color:var(--text)}
    #fcViewGrid .fcViewportCaption [hidden]{display:none!important}
    #fcViewGrid .fcViewportCaption .fvRegionScaleDock{position:static!important;inset:auto!important;max-height:none!important;overflow:visible!important;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));align-items:start;gap:8px;width:100%!important;max-width:100%!important;min-width:0;box-sizing:border-box;pointer-events:none}
    #fcViewGrid .fcViewportCaption #fvSecondaryScaleLegends{display:flex;flex-wrap:wrap;gap:8px;min-width:0}
    #fcViewGrid .fcViewportCaption .fvPrimaryScale,
    #fcViewGrid .fcViewportCaption .fvSecondaryScale{min-width:0;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere}
    #fcViewGrid .fcViewportCaption .fcLegend{position:static!important;inset:auto!important;width:100%!important;max-width:100%!important;min-width:0;box-sizing:border-box;margin:0}
    #fcViewGrid .fcViewportCaption .fcPhysicalLegends{min-width:0;max-width:100%;width:100%;display:flex;flex-wrap:wrap;gap:8px}
    #fcViewGrid .fcViewportCaption .fcPhysicalLegend{min-width:min(100%,120px);max-width:100%;overflow-wrap:anywhere}
    .fcViewTimePicker{display:grid;gap:4px;flex:0 1 220px;min-width:min(100%,180px);max-width:100%;font-size:12px;color:var(--text)}
    .fcViewTimePicker[hidden]{display:none!important}
    .fcViewTimePicker span{font-weight:750;color:var(--muted)}
    .fcViewTimePicker select{box-sizing:border-box;min-width:0;width:100%;height:36px;border-radius:7px;font-size:12px}
    .fcViewTimeControls{display:flex;align-items:center;gap:4px;min-width:0}
    .fcViewTimeControls select{flex:1 1 70px;min-width:62px}
    .fcViewTimeControls button{flex:0 0 36px;min-height:36px;min-width:36px;cursor:pointer;border:1px solid var(--line);background:var(--panel);border-radius:7px;color:var(--text);font-size:14px}
    .fcViewTimeControls button[data-fc-time-play]{flex-basis:38px}
    .fcViewTimeControls button[aria-pressed="true"]{border-color:var(--accent);color:var(--accent);background:var(--accentSoft)}
    .fcViewTimeControls button:disabled{opacity:.35;cursor:default}
    .fcViewPlaybackOptions{display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;min-width:0;max-width:100%}
    .fcViewPlaybackRate,.fcViewPlaybackLoop{display:inline-flex;align-items:center;gap:5px;min-width:0;cursor:pointer;font-size:11px}
    .fcViewPlaybackRate select{width:62px!important;height:27px;min-height:27px;font-size:11px}
    .fcViewPlaybackLoop input{accent-color:var(--accent)}
    .fcViewPlaybackOptions [disabled]{opacity:.45}
    .fcViewCopyFrom{display:grid;gap:4px;flex:0 1 180px;min-width:min(100%,130px);max-width:100%;font-size:11px;font-weight:750;color:var(--muted)}
    .fcViewCopyFrom select{box-sizing:border-box;min-width:0;max-width:100%;width:100%;height:36px;padding:4px 6px;border-radius:8px;border:1px solid var(--line);background:var(--panel);color:var(--text);font-size:11px}
    .fcViewCopyFrom select:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
    .fcViewCopyFrom select:disabled{opacity:.5;cursor:not-allowed}
    .fcViewSourceDetails{flex:1 1 190px;min-width:0;max-width:100%;align-self:center}
    .fcViewSourceDetails>summary{cursor:pointer;list-style:revert;box-sizing:border-box;min-height:38px;max-width:100%;padding:9px 10px;border:1px solid var(--line);border-radius:8px;background:var(--panel);font-size:12px;line-height:1.35;font-weight:750;color:var(--text);overflow-wrap:anywhere;white-space:normal}
    .fcViewSourceDetails>summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
    .fcViewSourceDetails[open]{flex:1 0 100%}
    .fcViewSourceDetails .fcViewFieldRow{padding:8px 0 3px;max-width:100%}
    .fcViewportCameraPresets{flex:0 1 auto;position:relative;min-width:0}
    .fcViewportCameraPresets summary{cursor:pointer;list-style:revert;font-size:12px;min-height:36px;display:flex;align-items:center;padding:5px 9px;border:1px solid var(--line);border-radius:8px;background:var(--panel);color:var(--text);white-space:nowrap}
    .fcViewportCameraChoices,.fcViewportProjectionChoices{display:flex;flex-wrap:wrap;gap:5px;max-width:100%;padding:7px 0}
    .fcViewportProjectionChoices{border-top:1px solid var(--line);margin-top:5px}
    .fcViewportCameraChoices button,.fcViewportProjectionChoices button{cursor:pointer;min-height:36px;border:1px solid var(--line);border-radius:7px;background:var(--panel);color:var(--text);font-size:12px;padding:7px 9px}
    .fcViewportCameraChoices button:hover,.fcViewportCameraChoices button:focus-visible,.fcViewportProjectionChoices button:hover,.fcViewportProjectionChoices button:focus-visible{border-color:var(--accent);outline-offset:2px}
    .fcViewportCameraChoices button[aria-pressed="true"],.fcViewportProjectionChoices button[aria-pressed="true"]{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 14%,var(--panel));font-weight:800}
    .fcViewportCameraPresets[open]{flex:1 0 100%}
    /* Use the pane's actual width: independent time owns an entire row. */
    #fcViewGrid .fcViewToolbar{display:flex;flex-direction:column;align-items:stretch;gap:7px;padding:10px;min-width:0}
    #fcViewGrid .fcToolbarRow{display:flex;flex-wrap:wrap;align-items:center;gap:7px;width:100%;min-width:0}
    #fcViewGrid .fcToolbarRow:has(>.fcViewTimePicker[hidden]){display:none}
    #fcViewGrid .fcToolbarSource .fcMoveHandle{flex:0 0 auto}
    #fcViewGrid .fcToolbarSource button.fcPhotoHd{display:inline-flex!important;align-items:center;justify-content:center;flex:0 0 auto!important;min-width:82px!important;min-height:34px!important;width:auto!important;height:auto!important;box-sizing:border-box;padding:5px 9px!important;visibility:visible!important;white-space:nowrap!important;overflow-wrap:normal!important;border:1px solid var(--accent);background:var(--accentSoft);color:var(--text);font-size:11px;font-weight:750}
    #fcViewGrid .fcToolbarSource .fcQuickCase{flex:1 1 140px;max-width:none;min-width:0}
    #fcViewGrid .fcToolbarSourceDetail .fcViewSourceDetails{flex:1 1 180px;min-width:0}
    #fcViewGrid .fcToolbarSourceDetail .fcViewCopyFrom{flex:1 1 120px;min-width:0;max-width:none}
    #fcViewGrid .fcToolbarTime .fcViewTimePicker{flex:1 1 100%;min-width:0;max-width:none;width:100%;grid-template-columns:minmax(0,1fr);padding:8px;box-sizing:border-box;border:1px solid var(--line);border-radius:8px;background:var(--panel)}
    #fcViewGrid .fcViewTimeControls{display:grid;grid-template-columns:36px minmax(56px,1fr) 36px 36px;gap:4px}
    #fcViewGrid .fcViewPlaybackOptions{display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap}
    #fcViewGrid .fcViewPlaybackRate{display:inline-flex;gap:6px;align-items:center;flex:0 0 auto;white-space:nowrap}
    #fcViewGrid .fcViewPlaybackRate select{box-sizing:border-box;width:86px!important;min-width:86px!important;max-width:none!important;height:32px;padding:4px 8px;font-size:12px;line-height:normal}
    #fcViewGrid .fcToolbarDisplay .fcViewZoom{margin-left:0;justify-content:flex-start}
    #fcViewGrid .fcToolbarMaterials .fcPhysicalMenu{flex:1 1 100%;width:100%;min-width:0}
    #fcViewGrid .fcViewToolbar .pvActions{width:100%;justify-content:flex-end}
    .fcPhysicalMenu{container-name:fc-region-dock;container-type:inline-size}
    .fcPhysicalRegionRow{min-width:0;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start}
    .fcPhysicalPrimaryPalette{font-size:10px;color:var(--muted);line-height:1.35;overflow-wrap:anywhere}
    .fcPhysicalRegionRow>*,.fcPhysicalRegionRow select,.fcPhysicalRegionRow input{min-width:0;max-width:100%}
    .fcPhysicalRegionRow .fcPhysicalToggle b{min-width:0;overflow-wrap:anywhere}
    @container fc-region-dock (max-width:570px){
      .fcPhysicalRegionRow{grid-template-columns:repeat(2,minmax(0,1fr))}
      .fcPhysicalRegionStatus{grid-column:1/-1}
    }
    @container fc-region-dock (max-width:340px){
      .fcPhysicalRegionRow{grid-template-columns:minmax(0,1fr)}
    }
  `;
  document.head.appendChild(style);
  try{flApplyBilingualText(box)}catch{}
  document.getElementById('fcEnabled').addEventListener('change',()=>{
    fcState.lockedRange=null;
    const refresh=fcRefreshFrame();
    // After reopening the comparison, previously created C/D panels must
    // load their OWN selected case/region/field, not display stale GPU data.
    if(document.getElementById('fcEnabled')?.checked)
      Promise.resolve(refresh).then(()=>{
        if(document.getElementById('fcEnabled')?.checked)return fcRefreshExtras();
      }).catch(error=>fcSetStatus(String(error?.message||error),true));
  });document.getElementById('fcDifference').addEventListener('change',()=>{fcState.lockedRange=null;fcRefreshFrame()});document.getElementById('fcAddView').addEventListener('click',fcExtraAdd);
  document.getElementById('fcCase').addEventListener('change',()=>{fcStopIndependentPlayback('B');fcRefreshSelectors(true);fcState.lockedRange=null;fcState.probe=null;fcRefreshFrame()});
  document.getElementById('fcRegion').addEventListener('change',()=>{fcStopIndependentPlayback('B');fcRefreshSelectors(true);fcState.lockedRange=null;fcRefreshFrame()});
  document.getElementById('fcField').addEventListener('change',()=>{fcStopIndependentPlayback('B');fcRefreshSelectors(true);fcState.lockedRange=null;fcRefreshFrame()});
  document.getElementById('fcComponent').addEventListener('change',()=>{fcStopIndependentPlayback('B');fcState.lockedRange=null;fcRefreshFrame()});
  document.getElementById('fcVector').addEventListener('change',()=>{
    if(fcState.enabled)fcUpdateVectors(fcIndependentTimeTarget(fcState),fcState.seq)
      .catch(e=>fcSetStatus(String(e?.message||e),true))
  });
  document.getElementById('fcSync').addEventListener('change',()=>fcRefreshFrame());document.getElementById('fcDifferenceMode').addEventListener('change',()=>fcRefreshVisuals());document.getElementById('fcPercentEpsilon').addEventListener('change',()=>fcRefreshVisuals());document.getElementById('fcSwapCases').addEventListener('click',()=>fcSwapPrimaryCompare().catch(e=>fcSetStatus(String(e?.message||e),true)));document.getElementById('fcCopyAToB').addEventListener('click',()=>fcCopyPrimarySettingsToCompare().catch(e=>fcSetStatus(String(e?.message||e),true)));
  document.getElementById('fcLinkTimes').addEventListener('change',fcRefreshTimeLink);
  document.getElementById('fcLinkCameras').addEventListener('change',()=>{if(!fcCamerasLinked())fcResyncCameras();fcRender();fcRenderDifference();fcRenderExtras();fcScheduleCameraPresetSync()});document.getElementById('fcResyncCameras').addEventListener('click',fcResyncCameras);document.getElementById('fcFitAll').addEventListener('click',fcFitAllCameras);document.getElementById('fcSyncVisuals').addEventListener('change',()=>{fcSyncVisualUi();fcRefreshVisuals();fcRefreshExtras()});for(const id of ['fcView2Palette','fcView2Opacity','fcView2Surface','fcView2Edges','fcView2Slice','fcView2Iso','fcView2Vectors','fcView2Streamlines'])document.getElementById(id)?.addEventListener(id==='fcView2Opacity'?'input':'change',()=>{fcState.visual=null;fcRefreshVisuals();fcVectorControlVisibility(fcState,'fcView2')});
  for(const suffix of fcVectorSettingIds)document.getElementById('fcView2'+suffix)?.addEventListener(['VectorScale','SeedPosition','StreamStepPct'].includes(suffix)?'input':'change',
    ()=>fcUpdateVectors(fcIndependentTimeTarget(fcState),fcState.seq).catch(e=>fcSetStatus(String(e?.message||e),true)));
  fcSyncVisualUi();const compareCanvas=document.getElementById('fcCanvas');fcDriveSharedCamera(compareCanvas,fcState,()=>fcState.mesh,()=>fcRender());fcInstallViewProbe(compareCanvas,()=>({mesh:fcState.mesh,values:fcState.fieldValues,storage:fcState.fieldStorage,mvp:()=>fcMvp(compareCanvas),setProbe:hit=>{fcState.probe=hit},render:()=>fcRender()}));
  if(typeof ResizeObserver!=='undefined'){new ResizeObserver(()=>fcRender()).observe(second);new ResizeObserver(()=>fcRenderDifference()).observe(diff);}
  fcRefreshSelectors(false);fcUpdateLayout();fcScheduleToolbarSync();
  // The workspace shell may have appeared before this original 3D panel:
  // bind the visible sync switch at the moment all native owners exist.
  if(typeof fwBindSyncViewControls==='function')fwBindSyncViewControls();
  return true
}
let fcLinkedPlaybackSeq=0;
function fcInstall(){
  const mount=()=>fcInstallUi();if(!mount()){const retry=()=>{if(mount())return;requestAnimationFrame(retry)};requestAnimationFrame(retry)}
  if(typeof fvLoadFrame==='function'&&!fvLoadFrame.__fcPatched){const previous=fvLoadFrame;fvLoadFrame=async function(...args){
    // A/B/C/D synchronized playback is ONE visual transaction: a new A may
    // finish before B, mold overlays or slower C/D OpenFOAM partitions.
    // Leave all canvases displaying the previous coherent timestep until
    // every current request has finished, avoiding the per-view flash.
    const epoch=++fcLinkedPlaybackSeq,
      linked=fcState.enabled&&fcTimesLinked(),extras=[...fcExtraViews];
    fvState._fvGroupHold=linked?epoch:0;
    fcState._fcGroupHold=linked?epoch:0;
    for(const state of extras)state._fcGroupHold=linked?epoch:0;
    try{
      const reading=previous.apply(this,args),owner=fvState.frameSeq,
        result=await reading;
      if(owner!==fvState.frameSeq||epoch!==fcLinkedPlaybackSeq)return result;
      if(fcState.enabled&&fcTimesLinked()){
        // Each viewport retains its own case/region/field and GPU data.
        // Only their presentation is synchronized; no field is invented.
        await Promise.all([fcRefreshFrame(),fcRefreshExtras()])
      }else if(fcState.enabled&&!fcTimesLinked()){
        // Independent clocks: an A step must not reload B/C/D.
        fcUpdateDifference(fvState.mesh,fcState.mesh,fvState.fieldValues,fcState.fieldValues);
        fcUpdateLabels();fcScheduleToolbarSync()
      }
      return result
    }finally{
      if(epoch===fcLinkedPlaybackSeq){
        fvState._fvGroupHold=0;fcState._fcGroupHold=0;
        for(const state of extras)state._fcGroupHold=0;
        if(linked){fvRender();fcRender();fcRenderDifference();fcRenderExtras()}
      }
    }
  };fvLoadFrame.__fcPatched=true}
  if(typeof fvRender==='function'&&!fvRender.__fcPatched){const previous=fvRender;fvRender=function(...args){const x=previous.apply(this,args);fcRender();fcRenderDifference();fcRenderExtras();return x};fvRender.__fcPatched=true;fvRender.__fcBase=previous}
  for(const id of ['fvCase','fvRegion','fvField','fvComponent'])document.getElementById(id)?.addEventListener('change',()=>setTimeout(()=>{fcRefreshSelectors(true);for(const state of fcExtraViews)fcExtraRefreshSelectors(state,true);fcState.lockedRange=null;fcRefreshFrame();fcRefreshExtras()},0));
  for(const id of ['fvPalette','fvSurface','fvEdges','fvOpacity','fvRangeMode','fvRangeMin','fvRangeMax','fvSlice','fvSliceAxis','fvSlicePosition','fvSliceOpacity','fvIso','fvIsoValue','fvIsoOpacity','fvVectors','fvStreamlines','fvVector','fvVectorResolution','fvVectorScale','fvSeedMode','fvSeedAxis','fvSeedCount','fvSeedPosition','fvSeedPatch','fvStreamDirection','fvStreamStepPct','fvStreamMaxSteps','fvStreamMaxLengthPct'])document.getElementById(id)?.addEventListener(id==='fvSlicePosition'||id==='fvIsoValue'||id==='fvOpacity'||id==='fvSliceOpacity'||id==='fvIsoOpacity'||id==='fvVectorScale'||id==='fvSeedPosition'?'input':'change',()=>setTimeout(fcRefreshVisuals,0));
  document.addEventListener('click',event=>{
    if(event.target?.closest?.('[data-fv-view], [id^="flRaCamera"], [id^="flRaQuick"], #fvResetCamera'))
      fcScheduleCameraPresetSync()
  });
  document.addEventListener('foamlens-language-change',()=>{const p=document.getElementById('fcPanel');if(p)try{flApplyBilingualText(p)}catch{};fcRefreshSelectors(true);fcUpdateLabels();fcRefreshCameraPresetLabels();fcScheduleToolbarSync()});
}
fcInstall();
function fcViewStateDescriptors(){
  const out=[{id:'view1',camera:fcCloneCamera(fvState.camera),visual:{...fcGlobalVisual()},caseId:fvState.caseId,field:fvState.fieldName,time:fvState.time}];
  if(fcState.enabled)out.push({id:'view2',camera:fcState.camera?fcCloneCamera(fcState.camera):fcCloneCamera(fcSyncedCamera(fvState.camera,fvState.mesh,fcState.mesh)),visual:{...fcVisualFor(fcState,'fcView2')},caseId:fcState.caseId,field:fcState.fieldName,time:fcState.time});
  for(const state of fcExtraViews)out.push({id:'view'+state.id,camera:state.camera?fcCloneCamera(state.camera):fcCloneCamera(fcSyncedCamera(fvState.camera,fvState.mesh,state.mesh)),visual:{...fcVisualFor(state,'fcExtra'+state.id)},caseId:state.caseId,field:state.fieldName,time:state.time});
  return out
}
function fcProbeDescriptors(){
  // A probe without measured field data is not a physical zero.
  const measured=probe=>probe?.point?.length===3
    &&probe.point.every(v=>Number.isFinite(fcPhysicalNumber(v)))
    &&Number.isFinite(fcPhysicalNumber(probe.value))
    &&!probe.geometryOnly;
  const out=[],primary=window.FoamLensFieldProbe?.getLast?.();
  if(measured(primary))out.push({id:'view1',view:1,caseId:Number(fvState.caseId),caseName:fvCase()?.name||'',region:fvState.region||'',field:fvState.fieldName||'',component:fvState.component||'value',point:primary.point.map(fcPhysicalNumber),cell:primary.cell??null,face:primary.face??null,value:fcPhysicalNumber(primary.value)});
  if(fcState.enabled&&measured(fcState.probe))out.push({id:'view2',view:2,caseId:Number(fcState.caseId),caseName:fcCase()?.name||'',region:fcState.region||'',field:fcState.fieldName||'',component:fcState.component||'value',point:fcState.probe.point.map(fcPhysicalNumber),cell:fcState.probe.cell??null,face:fcState.probe.face??null,value:fcPhysicalNumber(fcState.probe.value)});
  for(const s of fcExtraViews)if(measured(s.probe))out.push({id:'view'+s.id,view:Number(s.id),caseId:Number(s.caseId),caseName:fcExtraCase(s)?.name||'',region:s.region||'',field:s.fieldName||'',component:s.component||'value',point:s.probe.point.map(fcPhysicalNumber),cell:s.probe.cell??null,face:s.probe.face??null,value:fcPhysicalNumber(s.probe.value)});
  return out
}
function fcPhysicalRegionDescriptors(){
  const descriptor=(view,state)=>{
    const scene=fcPhysicalFor(state),bounds=fcPhysicalBoundsFor(state);
    const viewport=view==='view2'?document.getElementById('fcViewport'):fcExtraDom(state.id,'Viewport');
    return{id:view,caseId:String(state.caseId||''),primaryRegion:String(state.region||''),
      time:Number.isFinite(fcPhysicalNumber(state.time))?fcPhysicalNumber(state.time):null,
      bounds:bounds?{min:[...bounds.min],max:[...bounds.max]}:null,
      metricsText:viewport?.querySelector('.fcMetricBounds')?.textContent||'',
      dimensionsVisible:viewport?.querySelector('[data-fc-dimensions]')?.checked!==false,
      regions:[...scene.choices].map(([region,choice])=>{
        const layer=scene.layers.get(region),primary=region===String(state.region||'');
        return{region,visible:!!choice.visible,field:choice.field,component:choice.component,
          opacity:choice.opacity,primary,loaded:primary?!!state.mesh:!!layer,
          sourceTime:primary?(Number.isFinite(fcPhysicalNumber(state.time))?fcPhysicalNumber(state.time):null):(layer?.sourceTime??null),
          geometryOnly:!primary&&!!layer?.geometryOnly,
          gpuPayloadBytes:primary?null:(layer?.gpuPayloadBytes??null)}
      })}
  };
  const views=[];
  if(fcState.enabled)views.push(descriptor('view2',fcState));
  for(const state of fcExtraViews)views.push(descriptor('view'+state.id,state));
  return views
}
window.FoamLensFieldCompare={isEnabled:()=>fcState.enabled,fcCloseTime,fcNearestTime,fcTimeBracket,fcResolveTime,fcInterpolateValues,fcLoadSynchronizedVectors,fcSharedRange,fcMeshDiag,fcSyncedCamera,fcMeshesEquivalent,fcDifferenceValues,fcDifferenceRange,fcSymmetricDifferenceRange,fcRefreshFrame,getVideoDescriptors:fcVideoDescriptors,setVideoRanges:fcSetVideoRanges,refreshExtras:fcRefreshExtras,updateStats:fcUpdateStatsGrid,getProbeDescriptors:fcProbeDescriptors,getViewStates:fcViewStateDescriptors,getPhysicalRegionDescriptors:fcPhysicalRegionDescriptors,resyncCameras:fcResyncCameras,fitAllCameras:fcFitAllCameras,copyPrimarySettingsToCompare:fcCopyPrimarySettingsToCompare,swapPrimaryCompare:fcSwapPrimaryCompare,flushLayoutRender:fcFlushLayoutRender,renderAtSize(key,width,height){if(key==='view2'){fcRender({width,height});return document.getElementById('fcCanvas')}if(key==='difference'){fcRenderDifference({width,height});return document.getElementById('fcDifferenceCanvas')}const id=Number(String(key||'').replace(/^view/,'')),state=fcExtraViews.find(x=>Number(x.id)===id);if(state){fcExtraRender(state,{width,height});return fcExtraDom(state.id,'Canvas')}return null}};
