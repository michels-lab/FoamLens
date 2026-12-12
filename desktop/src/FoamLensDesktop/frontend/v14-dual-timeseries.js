/* FoamLens Desktop v1.4.1 — dual-variable Time-Series Focus. */

/* FOAMLENS_DUAL_TIMESERIES_CORE_START */
function tsdFieldAxisKey(field){
  const f=field||{};
  const quantity=String(f.quantity||f.canonical||f.name||'').trim();
  const unit=String(f.unit??'').trim();
  // The same seven OpenFOAM powers may be written as 1, 1.0 or 1e0.
  // Preserve the source text elsewhere, but compare their physical meaning
  // before assigning the two visible Time Series Y axes.
  const powers=tsdDimensionPowers(f.dimensions);
  return JSON.stringify([quantity,unit,powers??String(f.dimensions??'').trim()])
}
function tsdVariableSet(primary,secondary){
  primary=String(primary||'');secondary=String(secondary||'');
  if(!primary)return[];
  return secondary&&secondary!==primary?[primary,secondary]:[primary]
}
function tsdPrimaryChoice(vars,current=''){
  const values=(vars||[]).map(f=>String(f?.canonical||'')).filter(Boolean),wanted=String(current||'');
  return values.includes(wanted)?wanted:(values[0]||'')
}
function tsdMatchesVariable(canonical,primary,secondary){
  canonical=String(canonical||'');const selected=tsdVariableSet(primary,secondary);
  return !selected.length||selected.includes(canonical)
}
// Two series may share a numeric axis only if BOTH carry trustworthy,
// complete source dimensions and declared units. An empty or guessed unit is
// not evidence that values from separate cases/regions are comparable.
// OpenFOAM dimensions require exactly seven finite exponents. Missing or
// malformed dimensions are not evidence that different curves share units.
function tsdDimensionPowers(dimensions){
  const match=/^\[\s*([^\]]+?)\s*\]$/.exec(String(dimensions??'').trim().replace(/\s+/g,' '));
  if(!match)return null;
  const words=match[1].trim().split(/\s+/);
  // OpenFOAM dimension exponents are signed decimal/scientific numbers.
  // Number() alone accepts hex/binary/octal labels that are not physical exponents.
  if(words.length!==7||words.some(w=>!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(w)))return null;
  const powers=words.map(Number);
  return powers.every(Number.isFinite)?powers:null
}
function tsdAxisMetadataVerified(field){
  const f=field||{},unit=String(f.unit??'').trim(),quantity=String(f.quantity||f.canonical||f.name||'').trim();
  const powers=tsdDimensionPowers(f.dimensions);
  if(!powers||!unit||unit==='?'||unit.toLowerCase()==='unknown'||!quantity||
     quantity.toLowerCase()==='unknown'||quantity==='?'||/^\d+(?:\.\d+)?$/.test(quantity))return false;
  // '-' represents a VERIFIED dimensionless field only when every power is zero.
  if(unit==='-'&&powers.some(p=>p!==0))return false;
  return true
}
// A dash is a real dimensionless unit label when source dimensions support it;
// a dash without such evidence is a missing unit, not a verified property.
function tsdVerifiedEvidenceUnit(field){
  const f=field||{},unit=String(f.unit??'').trim();
  if(!unit||unit==='?'||unit.toLowerCase()==='unknown')return'';
  return unit!=='-'||tsdAxisMetadataVerified(f)?unit:''
}
function tsdAxisPlan(primaryField,secondaryField){
  if(!primaryField)return{primary:'left',secondary:'left',separate:false};
  if(!secondaryField)return{primary:'left',secondary:'left',separate:false};
  const separate=!tsdAxisMetadataVerified(primaryField)||
    !tsdAxisMetadataVerified(secondaryField)||
    tsdFieldAxisKey(primaryField)!==tsdFieldAxisKey(secondaryField);
  return{primary:'left',secondary:separate?'right':'left',separate}
}

// Preserve the literal imported scientific identity. A bare numeric column
// identifier has no demonstrated physical quantity, even if it plots correctly.
function tsdUnverifiedColumn(field){
  const f=field||{},raw=String(f.canonical??'').trim();
  if(!/^\d+(?:\.\d+)?$/.test(raw))return null;
  const display=String(f.display??'').trim(),original=String(f.original??'').trim();
  const quantity=String(f.quantity??'').trim().toLowerCase();
  if((display&&display!==raw)||(original&&original!==raw)||
     (quantity&&quantity!=='unknown'))return null;
  return raw
}
function tsdEvidenceFieldLabel(field,locale='en'){
  const column=tsdUnverifiedColumn(field);
  if(column===null)return null;
  return locale==='es'?'Columna '+column+' (sin identificar)':
    'Column '+column+' (unidentified)'
}
function tsdSourceEvidence(allSeries,canonical){
  const key=String(canonical??'');
  const rows=(allSeries||[]).filter(s=>String(s?.field?.canonical??'')===key);
  const distinct=a=>[...new Set(a.filter(Boolean))];
  const fields=rows.map(s=>s.field||{});
  const units=distinct(fields.map(tsdVerifiedEvidenceUnit));
  const dimensions=distinct(fields.map(f=>String(f.dimensions??'').trim()).filter(v=>v&&v!=='?'));
  // Provenance retains raw original dimension strings; compatibility must use
  // the seven verified numeric exponents, not formatting differences.
  const dimensionSignatures=distinct(fields.map(f=>{
    const powers=tsdDimensionPowers(f.dimensions);
    return powers?JSON.stringify(powers):String(f.dimensions??'').trim()
  }).filter(v=>v&&v!=='?'));
  const quantities=distinct(fields.map(f=>String(f.quantity??'').trim()).filter(v=>v&&v!=='unknown'));
  // A derived: key is NOT a real OpenFOAM file path; keep case/region evidence
  // but mark exact original per-frame file reference as unavailable.
  const sources=distinct(rows.flatMap(s=>{
    const direct=String(s.sourcePath||s.fileName||'').trim();
    const originals=s.fieldHistoryEvidence?.originalProfileSources;
    return [direct,...(Array.isArray(originals)?originals:[])].filter(p=>p&&!String(p).startsWith('derived:'))
  }));
  const sourceFields=distinct(rows.map(s=>String(s.postProcessing?.fieldName||'').trim()));
  // Preserve exact original case/region identity even for existing probe
  // histories that have no fieldHistoryEvidence object.
  const origins=distinct(rows.map(s=>{
    const h=s.fieldHistoryEvidence||{};
    const caseId=String(s.caseId??h.caseId??'').trim();
    const name=String(s.caseName??h.caseName??'').trim();
    const region=String((typeof tsdSourceRegion==='function'?tsdSourceRegion(s):s.region)||h.region||'').trim();
    const label=name&&caseId&&name!==caseId?name+' ['+caseId+']':(name||caseId);
    return[label,region].filter(Boolean).join(' · ')
  }));
  const unknownColumns=rows.some(s=>tsdUnverifiedColumn(s.field)!==null);
  return {
    canonical:key,curves:rows.length,sources,sourceFields,origins,units,dimensions,quantities,
    unknownColumns,
    inconsistentUnits:units.length>1,
    inconsistentDimensions:dimensionSignatures.length>1,
    inconsistentQuantities:quantities.length>1,
    incompleteUnits:fields.some(f=>!tsdVerifiedEvidenceUnit(f)),
    incompleteDimensions:fields.some(f=>!tsdDimensionPowers(f.dimensions)),
    missingSource:rows.some(s=>{
      const source=String(s.sourcePath||s.fileName||'').trim();
      const originals=s.fieldHistoryEvidence?.originalProfileSources;
      return (!source||source.startsWith('derived:'))&&
        !(Array.isArray(originals)&&originals.some(p=>String(p||'').trim()))
    }),
    histories:rows.filter(s=>s.fieldHistoryEvidence?.schema==='foamlens/field-history-evidence/1').map(s=>s.fieldHistoryEvidence),
    incompleteHistories:rows.some(s=>s.fieldHistoryEvidence?.omittedTimeCount>0),
    unverifiedHistoryDimensions:rows.some(s=>s.fieldHistoryEvidence&& !s.fieldHistoryEvidence.verifiedDimensions)
  }
}
// A time-series chart has precisely two numeric Y axes. Before plotting,
// check ACTUAL visible source records, not collapsed selector metadata.
// Unknown metadata from independent cases is not evidence of compatibility.
function tsdPlotAxisPreflight(visible){
  const vis=Array.isArray(visible)?visible:[];
  const groups=[],canonicalMetadata=new Map(),axisById=new Map();
  for(const s of vis){
    const f=s?.field||{},canonical=String(f.canonical??'').trim();
    const unit=String(f.unit??'').trim(),quantity=String(f.quantity??'').trim();
    const powers=tsdDimensionPowers(f.dimensions);
    const dimensions=powers?powers.join(','):String(f.dimensions??'').trim();
    const signature=JSON.stringify([quantity,unit,dimensions]);
    if(canonical){
      const previous=canonicalMetadata.get(canonical);
      if(previous!==undefined&&previous!==signature)
        return {ok:false,reason:'conflicting-source-metadata',groups:groups.length,axisById:new Map()};
      canonicalMetadata.set(canonical,signature)
    }
    const verified=tsdAxisMetadataVerified(f);
    const source=JSON.stringify([String(s?.caseId??''),String(s?.region??''),canonical,signature]);
    const key=verified?'verified:'+signature:'unverified:'+source;
    let index=groups.indexOf(key);
    if(index<0){index=groups.length;groups.push(key)}
    if(groups.length>2)
      return {ok:false,reason:'more-than-two-physical-axes',groups:groups.length,axisById:new Map()};
    axisById.set(s?.id,index===0?'left':'right')
  }
  return {ok:true,reason:'',groups:groups.length,axisById}
}

// Original histories may record their physical region in the series,
// regionName or field metadata. The global chart already uses seriesRegion()
// to recover a region from verified case discovery when no header exists.
function tsdSourceRegion(record){
  const explicit=record?.region??record?.regionName??record?.field?.region;
  if(explicit!=null)return String(explicit);
  return typeof seriesRegion==='function'?String(seriesRegion(record)||''):''
}
// A source slot is an original case + region + optional probe identity.
// JSON arrays avoid delimiter collisions in arbitrary imported names/IDs.
// An empty probe selects ALL original probes within that exact case/region.
function tsdScopeKey(caseId,region,probe=''){
  return JSON.stringify([String(caseId??''),String(region??''),String(probe??'')])
}
function tsdScopeMatches(record,choice){
  if(!choice)return true;
  let key;
  try{key=JSON.parse(choice)}catch{return false}
  if(!Array.isArray(key)||key.length!==3||key.some(x=>typeof x!=='string')||!key[0])return false;
  return String(record?.caseId??'')===key[0]&&tsdSourceRegion(record)===key[1]&&
    (!key[2]||String(record?.probe??'')===key[2])
}
function tsdSlotsMatch(record,primary,secondary,source1='',source2='',showAll=false){
  if(showAll||!primary)return true;
  const name=String(record?.field?.canonical??'');
  return name===primary&&tsdScopeMatches(record,source1)||
    !!secondary&&name===secondary&&tsdScopeMatches(record,source2)
}

/* FOAMLENS_DUAL_TIMESERIES_CORE_END */

function tsdUi(en,es){try{return typeof flUi==='function'?flUi(en,es):(document.getElementById('language')?.value==='es'?es:en)}catch{return en}}
// OpenFOAM case/field labels are external input. Escape in both HTML text and
// option-value attributes, including during early startup before index helpers load.
function tsdEsc(v){
  return String(v??'').replace(/[&<>"']/g,ch=>({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  })[ch])
}
// Blank, placeholder and dimensionless units are not literal "[undefined]"
// or "[]" units and must never be presented as physically verified metadata.
function tsdUnitHint(field){
  const u=String(field?.unit??'').trim();
  return !u||u==='-'||u==='?'||u.toLowerCase()==='unknown'?'':' ['+tsdEsc(u)+']'
}
function tsdInjectCss(){
  if(document.getElementById('tsdStyle'))return;
  const style=document.createElement('style');style.id='tsdStyle';style.textContent=`
.timeSeriesControls .tsdGrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,.85fr);gap:7px}
.tsdSlotScopeGrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:9px;margin:8px 0 10px;min-width:0}
.tsdSlotScopeGrid .field{min-width:0;display:grid;gap:5px}
.tsdSlotScopeGrid select{width:100%;min-width:0;max-width:100%;min-height:36px;font-size:12px}
.tsdSlotScopeGrid label{font-size:11px;font-weight:750;line-height:1.4;overflow-wrap:anywhere}
#tsdAxisSafetyNotice{margin:8px 0;padding:9px 11px;border:1px solid var(--warning,#b86b24);border-radius:9px;color:var(--text);font-size:11px;line-height:1.5;white-space:normal;overflow-wrap:anywhere}
#tsdAxisSafetyNotice[hidden]{display:none}
.tsdAxisHint{display:inline-flex;margin-left:5px;padding:1px 5px;border:1px solid var(--line);border-radius:999px;font-size:8px;font-weight:800;color:var(--muted);vertical-align:middle}
#timeSeriesVariable2:disabled{opacity:.55}
.tsdScientificEvidence{margin-top:10px;max-width:100%;min-width:0;white-space:normal;overflow-wrap:anywhere;border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--panel2)}
.tsdScientificEvidence>h4{font-size:12px;font-weight:800;margin:0 0 8px;color:var(--text)}
.tsdEvidenceGroup{display:grid;gap:6px;min-width:0;padding:10px 0;border-top:1px solid var(--line);line-height:1.5}
.tsdEvidenceGroup>strong{font-size:12px;color:var(--text)}
.tsdEvidenceQuick{font-size:11px;line-height:1.5;color:var(--text);font-weight:650;overflow-wrap:anywhere}
.tsdEvidenceDetail{font-size:10px;line-height:1.5;color:var(--muted);overflow-wrap:anywhere}
.tsdEvidencePager{display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin:2px 0 0}
.tsdEvidencePager button{min-height:34px;font-size:11px;white-space:normal;padding:7px 10px}
.tsdEvidencePager label{font-size:11px;display:inline-flex;gap:5px;align-items:center}
.tsdEvidencePager input{width:64px;min-width:0;min-height:34px;box-sizing:border-box}
.tsdEvidencePager :is(input,button):focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.tsdEvidenceWarning{margin:4px 0;color:var(--warning,#b86b24);font-size:11px;line-height:1.5;font-weight:750}
@media(max-width:720px){.timeSeriesControls .tsdGrid,.tsdSlotScopeGrid{grid-template-columns:1fr}}
`;document.head.appendChild(style)
}
function tsdEnsureUi(){
  const primary=document.getElementById('timeSeriesVariable');if(!primary)return false;
  const primaryField=primary.closest('.field'),row=primaryField?.parentElement;if(!primaryField||!row)return false;
  row.classList.add('tsdGrid');row.classList.remove('row2');
  let secondary=document.getElementById('timeSeriesVariable2');
  if(!secondary){
    const field=document.createElement('div');field.className='field';field.id='timeSeriesVariable2Field';
    field.innerHTML='<label for="timeSeriesVariable2" id="timeSeriesVariable2Label"></label><select id="timeSeriesVariable2"></select>';
    primaryField.insertAdjacentElement('afterend',field);secondary=field.querySelector('select')
  }else{
    // Windows v51 originally puts Variable 2 in a different row, leaving
    // Variable 1 and Probe before it. MOVE its original field into the
    // three-column scientific selection row; never clone its event handlers.
    const originalField=secondary.closest?.('.field');
    if(originalField&&originalField.parentElement!==row)
      primaryField.insertAdjacentElement('afterend',originalField)
  }
  let scopes=document.getElementById('tsdSlotScopeGrid');
  if(!scopes){
    scopes=document.createElement('div');
    scopes.id='tsdSlotScopeGrid';scopes.className='tsdSlotScopeGrid';
    scopes.innerHTML='<div class="field"><label id="tsdSource1Label" for="tsdSource1"></label><select id="tsdSource1"></select></div>'+
      '<div class="field"><label id="tsdSource2Label" for="tsdSource2"></label><select id="tsdSource2"></select></div>';
    row.insertAdjacentElement('afterend',scopes)
  }
  tsdUpdateLabels();return true
}
function tsdUpdateLabels(){
  const p=document.querySelector('label[for="timeSeriesVariable"]'),s=document.getElementById('timeSeriesVariable2Label');
  if(p)p.innerHTML=tsdEsc(tsdUi('Variable 1','Variable 1'))+' <span class="tsdAxisHint">'+tsdEsc(tsdUi('left Y','Y izq.'))+'</span>';
  if(s)s.innerHTML=tsdEsc(tsdUi('Variable 2 (optional)','Variable 2 (opcional)'))+' <span class="tsdAxisHint">'+tsdEsc(tsdUi('auto Y','Y auto'))+'</span>';
  const first=document.getElementById('tsdSource1Label'),second=document.getElementById('tsdSource2Label');
  if(first)first.textContent=tsdUi('Variable 1 · original case/region/probe','Variable 1 · caso/región/sonda originales');
  if(second)second.textContent=tsdUi('Variable 2 · original case/region/probe','Variable 2 · caso/región/sonda originales')
}
function tsdFields(ts){
  // A canonical name may occur in several original cases/regions. The
  // previous Map kept the last source's units and could advertise K for
  // a mixture of K and degC (or vice versa), depending on import order.
  const byCanonical=new Map();
  for(const series of ts||[]){
    const field=series?.field||{},canonical=String(field.canonical??'').trim();
    if(!canonical)continue;
    const existing=byCanonical.get(canonical);
    if(!existing){byCanonical.set(canonical,{...field,canonical});continue}
    for(const key of ['unit','dimensions','quantity']){
      if(String(existing[key]??'').trim()!==String(field[key]??'').trim()){
        // Unknown is intentional: display no invented unit/dimensions and
        // prevent physically incompatible fields sharing a certified Y axis.
        existing[key]=key==='quantity'?'unknown':'?'
      }
    }
  }
  return [...byCanonical.values()].sort((a,b)=>
    localizedFieldName(a).localeCompare(localizedFieldName(b),undefined,{numeric:true}))
}
function tsdPopulateSecondary(vars,primary,preferred=''){
  const sel=document.getElementById('timeSeriesVariable2');if(!sel)return'';
  if(!primary){sel.innerHTML='<option value="">'+tsdEsc(tsdUi('None','Ninguna'))+'</option>';sel.value='';sel.disabled=true;return''}
  // Selecting T twice is meaningful for independent physical cases/probes.
  sel.disabled=false;const choices=vars;
  sel.innerHTML='<option value="">'+tsdEsc(tsdUi('None','Ninguna'))+'</option>'+choices.map(f=>`<option value="${tsdEsc(f.canonical)}">${tsdEsc(localizedFieldName(f))}${tsdUnitHint(f)}</option>`).join('');
  if(choices.some(f=>f.canonical===preferred))sel.value=preferred;else sel.value='';
  return sel.value
}

// All available imported curves are discoverable in Data. The GLOBAL case
// context still controls plotted curves unless explicit source slots are set.
function tsdAllTimeSeries(){
  return typeof series!=='undefined'&&Array.isArray(series)?
    series.filter(s=>datasetTypeOf(s)==='timeseries'&&s.derivedKind!=='difference'):
    timeSeriesOptionsBase()
}
function tsdScopedSlotsActive(){
  const first=document.getElementById('tsdSource1'),second=document.getElementById('tsdSource2'),
    primary=document.getElementById('timeSeriesVariable');
  return !!primary?.value&&primary.dataset.showAll!=='1'&&!!(first?.value||second?.value)
}
function tsdSourceChoices(records,canonical){
  const groups=new Map(),probes=new Map();
  for(const row of records){
    if(String(row?.field?.canonical??'')!==canonical||row?.caseId==null)continue;
    const caseId=String(row.caseId),region=tsdSourceRegion(row);
    const group=tsdScopeKey(caseId,region);
    const label=String(caseById(row.caseId)?.name||row.caseName||caseId)+
      ' ['+caseId+'] · '+(region||tsdUi('default region','región predeterminada'));
    groups.set(group,label);
    const probe=String(row.probe??'');
    if(probe){
      const key=tsdScopeKey(caseId,region,probe);
      probes.set(key,label+' · '+tsdUi('probe','sonda')+' '+probe)
    }
  }
  const sort=(a,b)=>a[1].localeCompare(b[1],undefined,{numeric:true})||
    a[0].localeCompare(b[0]);
  return [...groups,...probes].sort(sort)
}
function tsdUpdateSourceSlots(records,primary,secondary,showAll){
  for(const [id,canonical,number] of [['tsdSource1',primary,1],['tsdSource2',secondary,2]]){
    const select=document.getElementById(id);if(!select)continue;
    const chosen=select.value,choices=canonical?tsdSourceChoices(records,canonical):[];
    const defaultText=tsdUi('All original sources','Todas las fuentes originales');
    const signature=JSON.stringify([canonical,defaultText,choices]);
    // Some 3,008-record cases refresh the controls frequently. Preserve
    // native <select> focus/open state when the actual source list is stable.
    if(!select.dataset||select.dataset.tsdScopeSignature!==signature){
      select.innerHTML='<option value="">'+tsdEsc(defaultText)+'</option>'+
        choices.map(([key,label])=>'<option value="'+tsdEsc(key)+'">'+tsdEsc(label)+'</option>').join('');
      if(select.dataset)select.dataset.tsdScopeSignature=signature
    }
    select.value=choices.some(([key])=>key===chosen)?chosen:'';
    select.disabled=showAll||!canonical;
    select.setAttribute('aria-label',tsdUi('Original case, region and probe for variable ','Caso, región y sonda originales para variable ')+number);
  }
}
function tsdExplicitSourceAllows(record){
  if(typeof activeAppMode!=='undefined'&&activeAppMode!=='data')return null;
  if(typeof currentDataView!=='undefined'&&currentDataView!=='timeseries')return null;
  return tsdScopedSlotsActive()?tsdMatchesFilters(record):null
}
function tsdUpdateAxisSafety(visibleRecords){
  const host=document.getElementById('timeSeriesFilterHint');
  if(!host)return;
  let warning=document.getElementById('tsdAxisSafetyNotice');
  if(!warning){
    warning=document.createElement('div');warning.id='tsdAxisSafetyNotice';
    warning.setAttribute('role','alert');host.insertAdjacentElement('afterend',warning)
  }
  const p=tsdPlotAxisPreflight(visibleRecords);
  warning.hidden=p.ok;warning.textContent=p.ok?'':p.reason==='more-than-two-physical-axes'?
    tsdUi('Plot blocked: more than two distinct physical Y scales are selected. Narrow the original source slots or choose two compatible fields. No curve data were changed.',
      'Gráfica bloqueada: hay más de dos escalas físicas Y distintas. Limita las fuentes originales o elige dos campos compatibles. No se modificaron los datos.'):
    tsdUi('Plot blocked: the same field label has conflicting original dimensions or units. Select a compatible case/region; no silent unit conversion or time interpolation was applied.',
      'Gráfica bloqueada: el mismo nombre de campo tiene dimensiones o unidades originales incompatibles. Selecciona caso/región compatibles; no se convirtieron unidades ni interpolaron tiempos.')
}
function tsdMatchesFilters(s){
  // Derived difference curves are not original probe/history sources.
  // Keep the Data plot identical to the existing source catalog exclusion.
  if(datasetTypeOf(s)!=='timeseries'||s?.derivedKind==='difference')return false;
  const primaryEl=document.getElementById('timeSeriesVariable'),primary=primaryEl?.value||'',secondary=document.getElementById('timeSeriesVariable2')?.value||'',showAll=primaryEl?.dataset.showAll==='1';
  const probe=document.getElementById('timeSeriesProbe')?.value||'',caseFilter=document.getElementById('timeSeriesFamily')?.value||'';
  const scoped=typeof tsdScopedSlotsActive==='function'&&tsdScopedSlotsActive();
  if(typeof tsdSlotsMatch==='function'?
    !tsdSlotsMatch(s,primary,secondary,
      document.getElementById('tsdSource1')?.value||'',
      document.getElementById('tsdSource2')?.value||'',showAll):
    !showAll&&!tsdMatchesVariable(s?.field?.canonical,primary,secondary))return false;
  // The legacy global Case/Probe selectors are fallback filters. When a
  // source slot is explicitly selected they MUST NOT discard the other slot.
  if(!scoped&&probe!==''&&String(s.probe)!==String(probe))return false;
  if(!scoped&&caseFilter&&caseFilter.startsWith('case:')&&String(s.caseId)!==caseFilter.slice(5))return false;
  return true
}
// Existing curves and available 3D OpenFOAM fields are different catalogs.
// Preview field identity only; parsing thousands of frames requires Build.
// Count only explicit, finite and distinct OpenFOAM physical time labels.
function tsdIndexedPhysicalTimes(raw){
  // The Field History generator and this Data catalog MUST use the same
  // lossless original-label preflight before converting physical timestamps.
  if(typeof fwPhysicalTimeIndex!=='function')
    throw Error('Original OpenFOAM physical-time index unavailable');
  const indexed=fwPhysicalTimeIndex(raw);
  return indexed.ambiguous?{times:[],invalid:indexed.invalid,ambiguous:true}:
    {times:indexed.times,invalid:indexed.invalid}
}

function tsdSourceFieldCatalog(){
  // A failed region's inventory must not hide valid fields of another case.
  // Read field metadata ONLY; Build owns the physical-frame reads.
  const fields=[],issues=[];
  let ready=[];
  try{
    ready=typeof fwFieldTsReadyCases==='function'?fwFieldTsReadyCases():[];
    if(!Array.isArray(ready))throw new Error('Invalid case inventory');
  }catch(e){
    console.error('Time Series cases inventory',e);
    issues.push({caseId:'',region:'',stage:'cases'});ready=[]
  }
  for(const c of ready){
    let regions=[];
    try{
      regions=typeof fvReadyRegions==='function'?fvReadyRegions(c):[];
      if(!Array.isArray(regions))throw new Error('Invalid region inventory');
    }catch(e){
      console.error('Time Series physical-region discovery',e);
      issues.push({caseId:String(c?.id??''),region:'',stage:'regions'});continue
    }
    for(const region of regions){
      let groups=[];
      try{
        groups=typeof fvFieldGroups==='function'?fvFieldGroups(c,region,null,'any'):[];
        if(!Array.isArray(groups))throw new Error('Invalid field inventory');
      }catch(e){
        console.error('Time Series physical field discovery',e);
        issues.push({caseId:String(c?.id??''),region:String(region||''),stage:'fields'});continue
      }
      for(const group of groups){
        if(!group||!['scalar','vector'].includes(group.kind)||!group.name||
           !Array.isArray(group.times)||!group.times.length)continue;
        const indexed=tsdIndexedPhysicalTimes(group.times);
        if(indexed.invalid)issues.push({caseId:String(c?.id??''),region:String(region||''),stage:'times'});
        if(indexed.ambiguous){
          issues.push({caseId:String(c?.id??''),region:String(region||''),stage:'ambiguous-time-precision'});
          continue
        }
        // Never parse source frames, interpolate, or invent t=0 during inventory.
        if(!indexed.times.length)continue;
        fields.push({caseId:c.id,caseName:c.name||String(c.id),region,name:group.name,
          storage:String(group.storage||''),kind:group.kind,
          components:group.kind==='vector'?['x','y','z','magnitude']:['value'],
          timeCount:indexed.times.length,firstTime:indexed.times[0],lastTime:indexed.times.at(-1)})
      }
    }
  }
  // Only bounded source-identification errors are shown; no scientific
  // values or private file paths ever enter the status.
  tsdSourceFieldCatalog.issues=issues;
  return fields
}
function tsdUpdateSourceCatalog(){
  const panel=document.getElementById('timeSeriesControls');
  if(!panel)return;
  let info=document.getElementById('tsdSourceFieldCount');
  if(!info){
    info=document.createElement('div');info.id='tsdSourceFieldCount';info.className='timeSeriesHint';
    info.setAttribute('role','status');
    const actions=panel.querySelector('.timeSeriesActions');
    (actions||panel).insertAdjacentElement('afterend',info)
  }
  const catalog=tsdSourceFieldCatalog(),datasets=typeof tsdAllTimeSeries==='function'?tsdAllTimeSeries():timeSeriesOptionsBase();
  // Different OpenFOAM associations are distinct sources, even with one
  // physical field name: T on cells, faces and points is not one history.
  const unique=new Set(catalog.map(g=>JSON.stringify([
    String(g.caseId),String(g.region),String(g.name),String(g.storage),String(g.kind)]))).size;
  const casesWithFields=new Set(catalog.map(g=>String(g.caseId))).size;
  const caseRegionsWithFields=new Set(catalog.map(g=>String(g.caseId)+'|'+String(g.region))).size;
  const issues=tsdSourceFieldCatalog.issues||[];
  info.textContent=tsdUi('Existing measured time-series: '+datasets.length+' · OpenFOAM 3D fields available for explicit history generation: '+unique+' across '+casesWithFields+' case(s), '+caseRegionsWithFields+' case-region source(s).',
    'Series temporales existentes: '+datasets.length+' · Campos OpenFOAM 3D disponibles para generar historias explícitamente: '+unique+' en '+casesWithFields+' caso(s), '+caseRegionsWithFields+' fuente(s) de caso-región.')+
    (issues.length?' '+tsdUi('Partial catalog: '+issues.length+' case/region source warning(s): incomplete metadata, invalid physical times or ambiguous time precision; available fields remain selectable. No missing frames or values were inferred.',
      'Catálogo parcial: '+issues.length+' advertencia(s) de inventario caso/región: metadatos incompletos, tiempos físicos inválidos o precisión temporal ambigua; los campos válidos siguen seleccionables. No se infirieron fotogramas ni valores faltantes.'):'');
  const details=document.getElementById('fwDataFieldHistories');
  // G59: a real imported postProcessing curve does NOT make newly imported
  // OpenFOAM 3D source fields disappear. Refresh existing source selectors
  // whenever their history workspace is open (or the empty-curves fallback
  // must expose it), without parsing a single frame or creating a curve.
  // Keep legacy collapsed details collapsed if existing curves are present.
  const sourceWorkspaceOpen=!!details&&(details.open||
    !!document.getElementById('gr176HistoryCard')||datasets.length===0);
  if(sourceWorkspaceOpen&&catalog.length){
    details.open=true;
    try{if(typeof fwRefreshFieldTsControls==='function')fwRefreshFieldTsControls()}catch(e){console.error(e)}
  }
}

function tsdPatchScientificLabels(){
  if(typeof localizedFieldName!=='function'||localizedFieldName.__tsdEvidencePatched)return;
  const original=localizedFieldName;
  localizedFieldName=function(field){
    if(typeof currentDataView!=='undefined'&&currentDataView==='timeseries'){
      const label=tsdEvidenceFieldLabel(field,tsdUi('en','es'));
      if(label!==null)return label
    }
    return original.apply(this,arguments)
  };
  localizedFieldName.__tsdEvidencePatched=true
}
function tsdUpdateScientificEvidence(){
  const hint=document.getElementById('timeSeriesFilterHint'),
    primary=document.getElementById('timeSeriesVariable'),
    secondary=document.getElementById('timeSeriesVariable2');
  if(!hint||!primary)return;
  let panel=document.getElementById('tsdScientificEvidence');
  const rows=(typeof tsdScopedSlotsActive==='function'&&tsdScopedSlotsActive()&&typeof tsdAllTimeSeries==='function'?tsdAllTimeSeries():timeSeriesOptionsBase()).filter(tsdMatchesFilters);
  if(!rows.length||primary.dataset.showAll==='1'){
    if(panel)panel.remove();
    return
  }
  const selected=[...new Set([primary.value,secondary?.value||''].filter(Boolean))];
  if(!selected.length){if(panel)panel.remove();return}
  const evidence=selected.map(id=>tsdSourceEvidence(rows,id));
  // Page only the DOM. Never drop or alter the underlying 3,008+ scientific
  // histories, their original sample arrays, or warning calculations.
  const pageSize=8,pages=tsdUpdateScientificEvidence.pages||
    (tsdUpdateScientificEvidence.pages=new Map());
  const warnings=evidence.filter(e=>e.unknownColumns||e.inconsistentUnits||
    e.inconsistentDimensions||e.inconsistentQuantities||e.incompleteUnits||
    e.incompleteDimensions||e.missingSource||e.incompleteHistories||
    e.unverifiedHistoryDimensions);
  if(!panel){
    // Core provenance MUST be visible alongside the chart, not hidden in a
    // collapsed <details> until its first warning. Advanced rows are paged.
    panel=document.createElement('section');panel.id='tsdScientificEvidence';
    panel.className='timeSeriesHint tsdScientificEvidence';
    panel.setAttribute('role','region');
    hint.insertAdjacentElement('afterend',panel)
  }
  panel.replaceChildren();
  const title=document.createElement('h4');title.id='tsdScientificEvidenceTitle';
  panel.setAttribute('aria-labelledby',title.id);
  title.textContent=tsdUi('Scientific source evidence','Evidencia de origen científico')+
    ' · '+evidence.length+' '+tsdUi('field(s)','campo(s)')+
    (warnings.length?' · '+warnings.length+' '+tsdUi('warning(s)','advertencia(s)'):'');
  panel.appendChild(title);
  for(const e of evidence){
    const group=document.createElement('div');group.className='tsdEvidenceGroup';
    const line=document.createElement('strong');
    line.textContent=e.canonical+' · '+e.curves+' '+tsdUi('curve(s)','curva(s)');
    group.appendChild(line);
    const totalRecords=Math.max(e.histories.length,e.origins.length,e.sources.length,
      e.sourceFields.length),totalPages=Math.max(1,Math.ceil(totalRecords/pageSize)),
      page=Math.min(totalPages-1,Math.max(0,pages.get(e.canonical)||0)),
      pageStart=page*pageSize,pageEnd=pageStart+pageSize,
      // Small provenance dimensions/regions remain visible on every page.
      pageOf=items=>items.length<=pageSize?items.slice(0,pageSize):
        items.slice(pageStart,pageEnd);
    // Never imply unit, physical-time coverage, or interpolation provenance
    // for imported CSV rows lacking original per-frame evidence.
    const knownCoverage=e.histories.length===e.curves&&e.histories.every(h=>
      Number.isSafeInteger(h.originalTimeCount)&&h.originalTimeCount>0&&
      Number.isSafeInteger(h.finiteSampleCount)&&h.finiteSampleCount>=0&&
      h.finiteSampleCount<=h.originalTimeCount);
    const totalSamples=knownCoverage?e.histories.reduce((sum,h)=>sum+h.originalTimeCount,0):null;
    const finiteSamples=knownCoverage?e.histories.reduce((sum,h)=>sum+h.finiteSampleCount,0):null;
    const verifiedUnit=e.units.length===1&&!e.incompleteUnits?e.units[0]:
      tsdUi('unverified or incompatible','sin verificar o incompatibles');
    const quick=document.createElement('div');quick.className='tsdEvidenceQuick';
    quick.textContent=tsdUi('Case / region','Caso / región')+': '+
      (e.origins.slice(0,2).join(' | ')||tsdUi('unverified','sin verificar'))+
      (e.origins.length>2?' · +'+(e.origins.length-2):'')+
      ' · '+tsdUi('unit','unidad')+': '+verifiedUnit+
      ' · '+tsdUi('original samples','muestras originales')+': '+
      (knownCoverage?finiteSamples+'/'+totalSamples:tsdUi('unverified','sin verificar'))+
      (knownCoverage&&e.histories.every(h=>h.temporalInterpolation===false)?
        ' · '+tsdUi('no temporal interpolation','sin interpolación temporal'):'');
    group.appendChild(quick);
    const entry=(label,values)=>{
      const node=document.createElement('div');node.className='tsdEvidenceDetail';
      node.textContent=label+': '+(values.length?values.join(' | '):tsdUi('not available','no disponible'));
      group.appendChild(node)
    };
    for(const h of e.histories.slice(pageStart,pageEnd)){
      const detail=document.createElement('div');detail.className='tsdEvidenceDetail';
      detail.textContent=tsdUi('Source history','Historia de origen')+': '+
        h.caseName+' ['+h.caseId+'] · '+(h.region||tsdUi('default region','región predeterminada'))+
        ' · '+h.field+' · '+h.component+' · '+h.sourceKind+
        ' · '+h.finiteSampleCount+'/'+h.originalTimeCount+' '+tsdUi('valid source times','tiempos de origen válidos')+
        (h.aggregation==='arithmetic-unweighted'?' · '+tsdUi('unweighted arithmetic mean','media aritmética sin ponderación'):'');
      group.appendChild(detail);
      if(h.sourceKind==='profile'&&h.spatialSampling){
        const sampling=document.createElement('div');
        const exact=h.spatialSampling.exactSourceCoordinateCount,
          resampled=h.spatialSampling.nonExactSourceCoordinateCount;
        sampling.textContent=tsdUi('Spatial sampling','Muestreo espacial')+
          ': '+h.profileAxis+' = '+String(h.profileCoordinate)+
          ' · '+tsdUi('exact source coordinates','coordenadas originales exactas')+
          ': '+exact+' · '+tsdUi('resampled coordinates','coordenadas remuestreadas')+
          ': '+resampled+' · '+tsdUi('No temporal interpolation','Sin interpolación temporal');
        group.appendChild(sampling)
      }
      if(h.sourceKind==='probe'){
        const probe=document.createElement('div'),xyz=h.probePoint;
        const valid=Array.isArray(xyz)&&xyz.length===3&&xyz.every(Number.isFinite);
        const separation=h.maxNearestElementDistance;
        probe.textContent=tsdUi('3D Probe spatial sampling','Muestreo espacial de Probe 3D')+
          ': '+tsdUi('nearest original mesh element','elemento original de malla más cercano')+
          ' · XYZ: '+(valid?xyz.map(String).join(', '):tsdUi('unverified','sin verificar'))+
          ' · '+tsdUi('maximum distance in mesh coordinates','distancia máxima en coordenadas de malla')+
          ': '+(Number.isFinite(separation)&&separation>=0?String(separation):tsdUi('unavailable','no disponible'))+
          ' · '+tsdUi('No temporal interpolation','Sin interpolación temporal');
        group.appendChild(probe)
      }
    }
    entry(tsdUi('Original case/region sources','Casos/regiones originales'),pageOf(e.origins));
    if(e.origins.length>pageSize)entry(tsdUi('Total original case/region sources','Total de fuentes caso/región'),[String(e.origins.length)]);
    entry(tsdUi('Original source fields','Campos originales'),pageOf(e.sourceFields));
    entry(tsdUi('Units','Unidades'),e.units);
    entry(tsdUi('Dimensions','Dimensiones'),e.dimensions);
    entry(tsdUi('Source files','Archivos de origen'),pageOf(e.sources));
    if(e.sources.length>pageSize)entry(tsdUi('Total original source files','Total de archivos de origen'),[String(e.sources.length)]);
    const notices=[];
    if(e.unknownColumns)notices.push(tsdUi(
      'Numeric column identifier is not a verified physical field. Confirm its source header before interpreting the curve.',
      'El identificador numérico no es un campo físico verificado. Comprueba el encabezado original antes de interpretar la curva.'));
    if(e.inconsistentUnits||e.inconsistentDimensions||e.inconsistentQuantities)
      notices.push(tsdUi(
        'Incompatible known unit/dimension/quantity metadata across curves: comparison requires review.',
        'Metadatos conocidos de unidades/dimensiones/magnitudes incompatibles: revisa la comparación.'));
    if(e.incompleteUnits)notices.push(tsdUi(
      'At least one source has no verified unit; no unit is inferred.',
      'Al menos una fuente no tiene unidades verificadas; no se infieren.'));
    if(e.incompleteDimensions)notices.push(tsdUi(
      'At least one source has missing or malformed physical dimensions; no dimensions are inferred.',
      'Al menos una fuente carece de dimensiones físicas válidas; no se infieren dimensiones.'));
    if(e.missingSource)notices.push(tsdUi(
      'At least one curve lacks a source file reference.',
      'Al menos una curva carece de referencia al archivo de origen.'));
    if(e.incompleteHistories)notices.push(tsdUi(
      'Some physical source times had no finite samples; no missing data was interpolated.',
      'Algunos tiempos físicos no dieron muestras finitas; no se interpolaron datos faltantes.'));
    if(e.unverifiedHistoryDimensions)notices.push(tsdUi(
      'One source history lacks verified per-frame dimensions; confirm its OpenFOAM header.',
      'Una historia carece de dimensiones verificadas por frame; comprueba su encabezado OpenFOAM.'));
    if(notices.length){const warning=document.createElement('p');
      warning.className='tsdEvidenceWarning';warning.textContent=notices.join(' ');
      group.appendChild(warning)}
    if(totalPages>1){
      const pager=document.createElement('nav');pager.className='tsdEvidencePager';
      pager.setAttribute('aria-label',tsdUi('Original source record pages for ','Páginas de origen de ')+e.canonical);
      const go=index=>{
        if(!Number.isSafeInteger(index)||index<0||index>=totalPages)return false;
        pages.set(e.canonical,index);
        tsdUpdateScientificEvidence();return true
      };
      const previous=document.createElement('button');previous.type='button';
      previous.className='btn soft tsdEvidencePrevious';
      previous.textContent=tsdUi('Previous 8','8 anteriores');
      previous.disabled=page===0;previous.onclick=()=>go(page-1);
      pager.appendChild(previous);
      const range=document.createElement('span');
      range.textContent=(pageStart+1)+'–'+Math.min(pageEnd,totalRecords)+' / '+totalRecords;
      pager.appendChild(range);
      const next=document.createElement('button');next.type='button';
      next.className='btn soft tsdEvidenceNext';
      next.textContent=tsdUi('Next 8','8 siguientes');
      next.disabled=page===totalPages-1;next.onclick=()=>go(page+1);
      pager.appendChild(next);
      // An explicit page jump gives access to history 3008 without
      // constructing 3008 DOM nodes or requiring hundreds of clicks.
      const jumpLabel=document.createElement('label');
      jumpLabel.textContent=tsdUi('Page','Página');
      const jump=document.createElement('input');jump.type='number';jump.min='1';
      jump.max=String(totalPages);jump.step='1';jump.value=String(page+1);
      jump.setAttribute('aria-label',tsdUi('Original record page','Página de registros originales')+' · '+e.canonical);
      jumpLabel.appendChild(jump);pager.appendChild(jumpLabel);
      const jumpButton=document.createElement('button');jumpButton.type='button';
      jumpButton.className='btn soft tsdEvidenceJump';
      jumpButton.textContent=tsdUi('Go','Ir');
      jumpButton.onclick=()=>{
        const requested=Number(jump.value);
        if(Number.isSafeInteger(requested))go(requested-1)
      };
      pager.appendChild(jumpButton);
      group.appendChild(pager)
    }
    panel.appendChild(group)
  }
}

// The dual-variable override runs after the original Data controller. Keep
// visibility scoped to its real workspace; otherwise a language/source refresh
// can resurrect a hidden Time Series panel over Profiles or Field.
function tsdShouldShowPanel(hasCurves){
  const inData=typeof activeAppMode==='undefined'||activeAppMode==='data';
  const inTimeSeries=typeof currentDataView==='undefined'||currentDataView==='timeseries';
  const builder=!!document.getElementById('gr176HistoryCard')&&
    !!document.getElementById('fwBuildFieldHistories');
  return inData&&inTimeSeries&&(!!hasCurves||builder)
}
function tsdRefreshTimeSeriesControls(){
  const panel=document.getElementById('timeSeriesControls'),vSel=document.getElementById('timeSeriesVariable'),v2Sel=document.getElementById('timeSeriesVariable2'),pSel=document.getElementById('timeSeriesProbe'),fSel=document.getElementById('timeSeriesFamily');
  if(!panel||!vSel||!v2Sel||!pSel||!fSel)return;
  const ts=typeof tsdAllTimeSeries==='function'?tsdAllTimeSeries():timeSeriesOptionsBase();
  if(!ts.length){
    // Never hide the Field History builder merely because no histories have
    // been generated; that is precisely when it must be discoverable.
    panel.classList.toggle('hidden',!tsdShouldShowPanel(false));
    vSel.innerHTML='<option value="">'+tsdEsc(tsdUi('No generated curves yet','Aún no hay curvas generadas'))+'</option>';
    v2Sel.innerHTML='<option value="">'+tsdEsc(tsdUi('None','Ninguna'))+'</option>';
    v2Sel.disabled=true;pSel.innerHTML='';fSel.innerHTML='';
    if(typeof tsdUpdateSourceSlots==='function')tsdUpdateSourceSlots([], '', '', false);
    document.getElementById('timeSeriesFocusBadge').textContent=tsdUi('0 existing curves','0 curvas existentes');
    const emptyHint=document.getElementById('timeSeriesFilterHint');
    emptyHint.setAttribute('role','status');emptyHint.setAttribute('aria-live','polite');
    emptyHint.textContent=tsdUi(
      'No measured time-series has been imported or built. Select an available 3D field below and explicitly build its physical-time history.',
      'No se ha importado o calculado una serie temporal medida. Selecciona abajo un campo 3D disponible y construye explícitamente su historia en tiempo físico.');
    delete vSel.dataset.autoinit;delete pSel.dataset.autoinit;
    tsdUpdateSourceCatalog();tsdUpdateScientificEvidence();return
  }
  panel.classList.toggle('hidden',!tsdShouldShowPanel(true));
  const oldV=vSel.value||'',oldV2=v2Sel.value||'',oldP=pSel.value||'',oldF=fSel.value||'',vars=tsdFields(ts),showAll=vSel.dataset.showAll==='1';
  vSel.innerHTML=vars.map(f=>`<option value="${tsdEsc(f.canonical)}">${tsdEsc(localizedFieldName(f))}${tsdUnitHint(f)}</option>`).join('');
  // Keep the original global-context default when the user has not yet
  // chosen a variable. Discovering other cases must not open an empty plot
  // because the alphabetically first field belongs to an unselected case.
  const defaultField=oldV||tsdPrimaryChoice(tsdFields(timeSeriesOptionsBase()),'');
  vSel.value=tsdPrimaryChoice(vars,defaultField);
  vSel.dataset.autoinit='1';
  let secondary=tsdPopulateSecondary(vars,vSel.value,showAll?'':oldV2);
  if(showAll){v2Sel.value='';v2Sel.disabled=true;secondary=''}
  if(typeof tsdUpdateSourceSlots==='function')tsdUpdateSourceSlots(ts,vSel.value,secondary,showAll);
  const selected=showAll?[]:tsdVariableSet(vSel.value,secondary);
  const byVars=selected.length?ts.filter(s=>selected.includes(s.field.canonical)):ts;
  // Resolve cases before probes. The previous byProbe -> caseMap path hid
  // loaded cases as soon as the user selected a probe present only in Case A.
  // Case choices must be based on the selected physical variables, not on
  // a probe ID belonging to a different simulation.
  const caseMap=new Map();
  for(const item of byVars)if(item.caseId!=null&&!caseMap.has(item.caseId))
    caseMap.set(item.caseId,caseById(item.caseId)||{id:item.caseId,name:item.caseName||`Case ${item.caseId}`});
  const caseOptions=[...caseMap.values()].sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),undefined,{numeric:true}));
  fSel.innerHTML='<option value="">'+tsdEsc(tsdUi('All matching cases','Todos los casos coincidentes'))+'</option>'+caseOptions.map(c=>`<option value="case:${tsdEsc(String(c.id))}">${tsdEsc(c.name||`${tsdUi('Case','Caso')} ${c.id}`)}</option>`).join('');
  if([...fSel.options].some(o=>o.value===oldF)&&!String(oldF).startsWith('family:'))fSel.value=oldF;else fSel.value='';
  // Selecting another case must immediately offer *that case's* real probes.
  // Keep a valid explicit probe; otherwise show All probes instead of a
  // fabricated or arbitrarily selected probe from the previous case.
  const byCase=byVars.filter(s=>!fSel.value||fSel.value===`case:${s.caseId}`);
  const probeEntries=[...new Set(byCase.map(s=>String(s.probe)).filter(v=>v!==''&&v!=='null'&&v!=='undefined'))]
    .sort((a,b)=>Number(a)-Number(b)||String(a).localeCompare(String(b),undefined,{numeric:true}));
  pSel.innerHTML='<option value="">'+tsdEsc(tsdUi('All probes','Todas las sondas'))+'</option>'+probeEntries.map(v=>`<option value="${tsdEsc(v)}">${tsdEsc(tr('probe'))} ${tsdEsc(v)}</option>`).join('');
  pSel.value=probeEntries.some(v=>String(v)===String(oldP))?String(oldP):'';
  const scoped=typeof tsdScopedSlotsActive==='function'&&tsdScopedSlotsActive();
  if(scoped){fSel.value='';pSel.value=''}
  fSel.disabled=scoped;pSel.disabled=scoped;
  fSel.title=pSel.title=scoped?tsdUi('Per-variable original source slots override these global filters',
    'Las fuentes independientes de cada variable sustituyen estos filtros globales'):'';
  pSel.dataset.autoinit='1';
  const caseLabel=document.querySelector('label[for="timeSeriesFamily"]');if(caseLabel)caseLabel.textContent=tsdUi('Cases','Casos');
  const matching=(scoped?tsdAllTimeSeries():timeSeriesOptionsBase()).filter(tsdMatchesFilters),uniqueCases=new Set(matching.map(s=>s.caseId)).size;
  const selectedCase=caseOptions.find(c=>`case:${c.id}`===fSel.value);
  const caseContext=selectedCase?String(selectedCase.name||`${tsdUi('Case','Caso')} ${selectedCase.id}`):tsdUi('all matching cases','todos los casos coincidentes');
  document.getElementById('timeSeriesFocusBadge').textContent=`${matching.length} ${tsdUi('curves','curvas')}`;
  const pf=vars.find(f=>f.canonical===vSel.value),sf=vars.find(f=>f.canonical===secondary),plan=tsdAxisPlan(pf,sf);
  const allButton=document.getElementById('timeSeriesShowAllVars');if(allButton){allButton.classList.toggle('primary',showAll);allButton.classList.toggle('soft',!showAll);allButton.textContent=showAll?tsdUi('Showing all variables','Mostrando todas'):tsdUi('Show all variables','Mostrar todas las variables')}
  const primaryText=showAll?tsdUi('all variables','todas las variables'):(pf?localizedFieldName(pf):''),secondaryText=!showAll&&sf?localizedFieldName(sf):'';
  const probeText=pSel.value!==''?`${tr('probe')} ${pSel.value}`:tsdUi('all probes','todas las sondas');
  const varsText=secondaryText?`${primaryText} [Y-L] + ${secondaryText} [${plan.separate?'Y-R':'Y-L'}]`:primaryText;
  const filterHint=document.getElementById('timeSeriesFilterHint');
  filterHint.setAttribute('role','status');filterHint.setAttribute('aria-live','polite');
  filterHint.textContent=matching.length?tsdUi(
    `Showing ${matching.length} matching time-series curves across ${uniqueCases} case(s) · ${caseContext} · ${varsText} · ${probeText}.`,
    `Mostrando ${matching.length} curvas temporales coincidentes en ${uniqueCases} caso(s) · ${caseContext} · ${varsText} · ${probeText}.`
  ):tsdUi(
    `No curves match · ${caseContext} · ${varsText} · ${probeText}. Try All probes, All matching cases or Show all variables.`,
    `No hay curvas coincidentes · ${caseContext} · ${varsText} · ${probeText}. Prueba Todas las sondas, Todos los casos coincidentes o Mostrar todas las variables.`
  );
  // Share the same records and safety gate used by the actual chart path.
  const plotRecords=matching.filter(s=>s?.visible!==false&&
    (typeof isCaseVisible!=='function'||isCaseVisible(s.caseId))&&
    (typeof seriesFamilyVisible!=='function'||seriesFamilyVisible(s)));
  if(typeof tsdUpdateAxisSafety==='function')tsdUpdateAxisSafety(plotRecords);
  tsdUpdateSourceCatalog();tsdUpdateScientificEvidence()
}
function tsdPatchAssignments(){
  if(typeof assignments!=='function'||assignments.__tsdPatched)return;
  const previous=assignments;
  assignments=function(vis){
    const out=previous.apply(this,arguments);
    if(currentDataView!=='timeseries')return out;
    const plan=tsdPlotAxisPreflight(vis);
    // An invalid chart is blocked at visibleCurrentSeries(), before it
    // reaches the renderer. Do not invent third-axis coordinates here.
    if(!plan.ok)return out;
    // One physical quantity preserves explicit user axis choices.
    if(plan.groups<=1)return out;
    // Two distinct compatible source families get two distinct axes even
    // when the variable names overlap across cases or user style is stale.
    for(const item of vis||[]){
      const required=plan.axisById.get(item.id)||'left';
      if(item.axis==='Left'||item.axis==='Right'){
        // Preserve explicit choices only when they already agree with
        // scientific separation; never merge incompatible source scales.
        if(out.get(item.id)===required)continue
      }
      out.set(item.id,required)
    }
    return out
  };assignments.__tsdPatched=true
}
function tsdWireCaseFilterRefresh(){
  const select=document.getElementById('timeSeriesFamily');
  if(!select||select.dataset.tsdCaseRefreshWired==='1')return false;
  // The original source's Case change handler redraws but never rebuilds
  // the dependent Probe selector. Capture before its redraw and recompute
  // with the newly selected case; attach only once across UI remounts.
  select.dataset.tsdCaseRefreshWired='1';
  select.addEventListener('change',()=>refreshTimeSeriesControls(),true);
  return true
}
function tsdInstall(){
  tsdPatchScientificLabels();tsdInjectCss();if(!tsdEnsureUi())return false;
  timeSeriesMatchesSelection=tsdMatchesFilters;
  refreshTimeSeriesControls=tsdRefreshTimeSeriesControls;
  tsdPatchAssignments();
  tsdWireCaseFilterRefresh();
  const primary=document.getElementById('timeSeriesVariable'),secondary=document.getElementById('timeSeriesVariable2');
  if(primary&&!primary.dataset.tsdModeWired){
    primary.dataset.tsdModeWired='1';primary.addEventListener('change',()=>{delete primary.dataset.showAll},true)
  }
  if(secondary&&!secondary.dataset.tsdWired){
    secondary.dataset.tsdWired='1';secondary.addEventListener('change',()=>{if(primary)delete primary.dataset.showAll;stopAllPlayback();animationLockedRanges=null;refreshTimeSeriesControls();activeId=null;pinnedPoints=[];renderList();updateMeta();draw()})
  }
  const reset=document.getElementById('timeSeriesResetFilters');if(reset&&!reset.dataset.tsdWired){reset.dataset.tsdWired='1';reset.addEventListener('click',()=>{if(primary)delete primary.dataset.showAll;if(secondary)secondary.value='';for(const id of ['tsdSource1','tsdSource2']){const el=document.getElementById(id);if(el)el.value=''}},true)}
  const all=document.getElementById('timeSeriesShowAllVars');if(all&&!all.dataset.tsdWired){all.dataset.tsdWired='1';all.addEventListener('click',()=>{if(primary){if(primary.dataset.showAll==='1')delete primary.dataset.showAll;else primary.dataset.showAll='1'}if(secondary)secondary.value='';for(const id of ['tsdSource1','tsdSource2']){const el=document.getElementById(id);if(el)el.value=''}},true)}
  for(const id of ['tsdSource1','tsdSource2']){
    const el=document.getElementById(id);
    if(el&&el.dataset.tsdWired!=='1'){
      el.dataset.tsdWired='1';
      el.addEventListener('change',()=>{
        stopAllPlayback();animationLockedRanges=null;
        refreshTimeSeriesControls();activeId=null;pinnedPoints=[];
        renderList();updateMeta();draw()
      })
    }
  }
  document.addEventListener('foamlens-language-change',()=>{tsdUpdateLabels();refreshTimeSeriesControls()});
  refreshTimeSeriesControls();return true
}
tsdInstall();
window.FoamLensDualTimeSeries={tsdFieldAxisKey,tsdVariableSet,tsdPrimaryChoice,tsdMatchesVariable,tsdAxisPlan,tsdPlotAxisPreflight,tsdUnverifiedColumn,tsdEvidenceFieldLabel,tsdSourceEvidence,tsdRefreshTimeSeriesControls,tsdExplicitSourceAllows,tsdScopeKey,tsdScopeMatches,tsdSlotsMatch};
