'use strict';

const fs=require('fs');
const path=require('path');
const assert=require('assert');

const root=path.join(__dirname,'..');
const modulePath=path.join(root,'src','FoamLensDesktop','frontend','v14-z-field-compare.js');
const source=fs.readFileSync(modulePath,'utf8');
new Function(source);

const begin='/* FOAMLENS_FIELD_COMPARE_CORE_START */';
const end='/* FOAMLENS_FIELD_COMPARE_CORE_END */';
const a=source.indexOf(begin),b=source.indexOf(end,a);
assert(a>=0&&b>a,'Field compare core markers missing.');
const core=source.slice(a,b+end.length);
const api=new Function(core+';return {fcPhysicalNumber,fcCloseTime,fcNearestTime,fcTimeBracket,fcResolveTime,fcInterpolateValues,fcSharedRange,fcMeshDiag,fcSyncedCamera,fcArrayEqualNumeric,fcMeshesEquivalent,fcDifferenceValues,fcDifferenceRange,fcSymmetricDifferenceRange};')();

const passed=[];
function test(name,fn){fn();passed.push(name)}
function near(a,b,e=1e-12){assert(Math.abs(Number(a)-Number(b))<=e,`${a} != ${b}`)}

function cubeMesh(){
  return{
    pointCount:8,faceCount:6,cellCount:1,internalFaceCount:0,boundaryFaceCount:6,
    boundsMin:[0,0,0],boundsMax:[1,1,1],
    points:[0,0,0,1,0,0,1,1,0,0,1,0,0,0,1,1,0,1,1,1,1,0,1,1],
    faceOffsets:[0,4,8,12,16,20,24],
    facePoints:[0,3,2,1,4,5,6,7,0,1,5,4,1,2,6,5,2,3,7,6,3,0,4,7],
    owners:[0,0,0,0,0,0],neighbours:[]
  }
}

test('Granada: Field B/C/D resolves original volume/surface/point associations unambiguously',()=>{
  const a=source.indexOf('function fcSelectedAssociation(select){');
  const b=source.indexOf('function fcCurrentFieldStorage(',a);
  const c=source.indexOf('function fcFieldFor(c,region,name,association=');
  const d=source.indexOf('function fcVectorFor(',c);
  assert(a>=0&&b>a&&c>=0&&d>c,'Original association-aware Field resolution missing');
  const groups=[
    {name:'T',kind:'scalar',storage:'volume',times:[0,1]},
    {name:'T',kind:'scalar',storage:'surface',times:[0,2]},
    {name:'U',kind:'vector',storage:'point',times:[0,3]}
  ];
  const selector={selectedOptions:[{value:'T',dataset:{storage:'surface'}}]};
  const fields=new Function('fvFieldGroups',source.slice(a,b)+source.slice(c,d)+
    ';return {fcSelectedAssociation,fcFieldFor}')(()=>groups);
  assert.strictEqual(fields.fcSelectedAssociation(selector),'surface');
  assert.strictEqual(fields.fcFieldFor({},'metal','T'),null,
    'Duplicate original field names cannot silently select the first association');
  assert.strictEqual(fields.fcFieldFor({},'metal','T','volume'),groups[0]);
  assert.strictEqual(fields.fcFieldFor({},'metal','T','surface'),groups[1]);
  assert.strictEqual(fields.fcFieldFor({},'metal','U'),groups[2]);
  assert.strictEqual(fields.fcFieldFor({},'metal','T','point'),null);
  assert.strictEqual(fields.fcSelectedAssociation({}),'');

  const bSelector=source.slice(source.indexOf('function fcRefreshSelectors('),
    source.indexOf('function fcMvp(',source.indexOf('function fcRefreshSelectors(')));
  const cdSelector=source.slice(source.indexOf('function fcExtraRefreshSelectors('),
    source.indexOf('function fcExtraInvalidateFrame(',source.indexOf('function fcExtraRefreshSelectors(')));
  for(const controls of [bSelector,cdSelector]){
    assert(controls.includes('data-storage='),'Actual source associations must exist in original option nodes');
    assert(controls.includes('option.dataset?.storage===oldAssociation'),
      'A selected face/point field must survive original catalogue refresh');
  }
  assert(source.includes("field+(association?'|'+association:'')"),
    'Independent physical-time source key must include association identity');
});

test('missing physical time is never coerced to measured t=0 in 3D synchronization',()=>{
  assert(Number.isNaN(api.fcNearestTime([null,'',false,9.8],null)));
  assert.equal(api.fcCloseTime(null,0),false);
  assert.equal(api.fcResolveTime([0,9.8],false,'exact').ok,false);
  assert.equal(api.fcTimeBracket([null,'',false,9.8],0).ok,false);
  assert.equal(api.fcResolveTime(['0','9.8'],'0','exact').ok,true);
  near(api.fcNearestTime(['0','9.8'],9.7),9.8);
});

test('independent B/C/D controls reject blank and nonphysical timestamps instead of inventing t=0',()=>{
  const start=source.indexOf('function fcSetIndependentTime(view,value){'),
    end=source.indexOf('// Independent playback is one timer',start);
  assert(start>=0&&end>start,'Must test original independent time setter');
  const active={enabled:true,timeTarget:9.8,timeSource:'B3|metal|T',
    mesh:{},fieldValues:[1000],time:9.8},
    other={id:3,timeTarget:9.8,timeSource:'C3|mold|T',
      mesh:{},fieldValues:[273],time:9.8};
  const calls=[];
  let linked=false;
  const choose=new Function('fcPhysicalNumber','fcTimesLinked','fcState',
    'fcExtraViews','fcIndependentTimeSource','fcRefreshFrame','fcExtraRefreshFrame',
    'fcScheduleToolbarSync','fcSetStatus',
    source.slice(start,end)+';return fcSetIndependentTime;')(
      api.fcPhysicalNumber,()=>linked,active,[other],
      state=>({key:state===active?'B3|metal|T':'C3|mold|T',times:[0,9.8]}),
      ()=>{calls.push('B');return Promise.resolve()},
      state=>{calls.push('C');return Promise.resolve()},
      ()=>{},()=>{});
  for(const invalid of ['', ' ', null, undefined, false, true, '0x0',
    '0b0','0o0','Infinity','NaN','0s','0,0',[],{}]){
    assert.equal(choose('B',invalid),false,'Invalid input rejected: '+String(invalid));
  }
  assert.deepEqual(calls,[],'No frame load may be started for invalid time');
  assert.equal(active.timeTarget,9.8,'B retains its last real physical timestamp');
  assert.equal(choose('B','0'),true,'Explicit OpenFOAM decimal zero is physical');
  assert.equal(active.timeTarget,0);
  assert.equal(other.timeTarget,9.8,'Selecting B may not modify C');
  assert.equal(choose(3,'0.0e0'),true,'C supports real scientific notation');
  assert.equal(other.timeTarget,0);
  assert.deepEqual(calls,['B','C'],'Only the selected view loads its own measured frame');
  linked=true;
  assert.equal(choose('B','9.8'),false,'Linked time mode blocks independent edits');
  assert.deepEqual(calls,['B','C']);
});

test('3D comparison labels are HTML-escaped if the host helper is unavailable or throws',()=>{
  const start=source.indexOf('function fcEsc(v){'),
    end=source.indexOf('function fcFmt(v)',start);
  assert(start>0&&end>start,'Production OpenFOAM label escaper missing');
  const make=host=>new Function('fvEsc',source.slice(start,end)+';return fcEsc;')(host);
  const hostile='<img src="x" onerror=\'alert(1)\'>&';
  const escaped='&lt;img src=&quot;x&quot; onerror=&#39;alert(1)&#39;&gt;&amp;';
  assert.equal(make(undefined)(hostile),escaped);
  assert.equal(make(()=>{throw new Error('no escaper')})(hostile),escaped);
  assert.equal(make(undefined)(null),'');
  assert.equal(make(v=>'SAFE:'+v)('<region>'),'SAFE:<region>',
    'An existing original host escaper remains authoritative');
});

test('Granada: Field scientific synchronization fails closed for unsupported policies',()=>{
  for(const invalid of ['legacy','',null,false,'interpolated','Nearest']){
    const result=api.fcResolveTime([0,9.8],3.2,invalid);
    assert.strictEqual(result.ok,false,'Unsupported policy must not silently select nearest: '+String(invalid));
    assert(Number.isNaN(result.time));
  }
  assert.strictEqual(api.fcResolveTime([0,9.8],3.2,'nearest').ok,true);
  assert.strictEqual(api.fcResolveTime([0,9.8],3.2,'exact').ok,false);
  assert.strictEqual(api.fcResolveTime([0,9.8],3.2,'interpolate').interpolated,true);
});

test('Granada: interpolated 3D field cannot silently drop incompatible source cells',()=>{
  assert.deepStrictEqual(api.fcInterpolateValues([1000,1010],[900],.5),[]);
  assert.deepStrictEqual(api.fcInterpolateValues([1000],[900,910],.5),[]);
  assert.deepStrictEqual(api.fcInterpolateValues([1000],null,.5),[]);
  assert.deepStrictEqual(api.fcInterpolateValues([],[],.5),[]);
  const equal=api.fcInterpolateValues([1000,1010],[900,910],.5);
  assert.deepStrictEqual(equal,[950,960]);
  assert(Number.isNaN(api.fcInterpolateValues([1000],[900],false)[0]));
});

test('Granada: inverted physical scalar bounds do not enter the shared 3D legend',()=>{
  assert.deepStrictEqual(api.fcSharedRange({min:900,max:300},{min:310,max:830}),
    {valid:true,min:310,max:830});
  assert.equal(api.fcSharedRange({min:900,max:300},{min:500,max:100}).valid,false);
  assert.equal(api.fcSharedRange({min:0,max:0},null).valid,true);
});

test('3D compare ignores missing samples, malformed interpolation and invalid geometry',()=>{
  const interpolated=api.fcInterpolateValues([null,10],[0,20],.5);
  assert(Number.isNaN(interpolated[0]));near(interpolated[1],15);
  assert(Number.isNaN(api.fcInterpolateValues([1],[3],null)[0]));
  assert(Number.isNaN(api.fcDifferenceValues([null,10],[0,3])[0]));
  assert.equal(api.fcSharedRange({min:null,max:1},{min:2,max:3}).min,2);
  assert.equal(api.fcSymmetricDifferenceRange([null,3]).count,1);
  assert.equal(api.fcArrayEqualNumeric([null,1],[0,1]),false);
});


test('3D probe descriptors preserve only physically measured finite values, never false zero',()=>{
  const start=source.indexOf('function fcProbeDescriptors(){'),stop=source.indexOf('window.FoamLensFieldCompare=',start);
  assert(start>=0&&stop>start,'Missing production 3D probe descriptor');
  const actual=source.slice(start,stop);
  const coreStart=source.indexOf('function fcPhysicalNumber(value){'),coreEnd=source.indexOf('function fcCloseTime(',coreStart);
  assert(coreStart>=0&&coreEnd>coreStart,'Missing physical numeric validator');
  const numeric=new Function(source.slice(coreStart,coreEnd)+';return fcPhysicalNumber;')();
  const fn=new Function('window','fvState','fvCase','fcState','fcCase','fcExtraViews','fcExtraCase','fcPhysicalNumber',
    actual+';return fcProbeDescriptors;');
  const make=(primary,secondary)=>fn(
    {FoamLensFieldProbe:{getLast:()=>primary}}, {caseId:1,region:'metal',fieldName:'T'},
    ()=>({name:'B13'}),{enabled:true,caseId:2,region:'mold',fieldName:'T',probe:secondary},
    ()=>({name:'B13'}),[],()=>null,numeric)();
  assert.deepStrictEqual(make({point:[0,0,0],value:null},{point:[0,0,0],value:false}),[]);
  assert.deepStrictEqual(make({point:[null,0,0],value:3},{point:['',0,0],value:1}),[]);
  assert.deepStrictEqual(make({point:[0,0,0],value:2,geometryOnly:true},{point:[0,0,0],value:0,geometryOnly:true}),[]);
  const genuine=make({point:[0,0,0],value:0},{point:[0,0,0],value:'0'});
  assert.equal(genuine.length,2);
  assert.deepStrictEqual(genuine.map(x=>x.value),[0,0]);
});


test('3D compare uses measured primary physical time and refuses false t=0',()=>{
  const a=source.indexOf('function fcPhysicalNumber(value){'),b=source.indexOf('function fcCloseTime(',a);
  assert(a>=0&&b>a,'Missing production physical-number parser');
  const physical=new Function(source.slice(a,b)+';return fcPhysicalNumber;')();
  const start=source.indexOf('function fcPrimaryPhysicalTime(){'),end=source.indexOf('function fcEsc(',start);
  assert(start>=0&&end>start,'Missing primary physical time resolver');
  const getTime=time=>new Function('fvState','fcPhysicalNumber',
    source.slice(start,end)+';return fcPrimaryPhysicalTime;')({time},physical)();
  for(const v of [null,undefined,'',false,'  '])assert(Number.isNaN(getTime(v)),'Not measured: '+String(v));
  assert.strictEqual(getTime('0'),0);
  assert.strictEqual(getTime(9.8),9.8);
  const compare=source.slice(source.indexOf('async function fcRefreshFrame(){'),source.indexOf('function fcRefreshVisuals()',source.indexOf('async function fcRefreshFrame(){')));
  const extras=source.slice(source.indexOf('function fcExtraInvalidateFrame('),source.indexOf('async function fcRefreshExtras('));
  const swap=source.slice(source.indexOf('async function fcSwapPrimaryCompare(){'),source.indexOf('function fcVideoDescriptors()',source.indexOf('async function fcSwapPrimaryCompare(){')));
  assert(compare.includes('target=fcIndependentTimeTarget(fcState)'),
    'Compare B must use measured A time when linked or its own real catalog time when independent');
  assert(extras.includes('target=fcIndependentTimeTarget(state)'),
    'C/D must use measured A time when linked or their own real catalog time when independent');
  assert(source.includes("if(fcTimesLinked())return fcPrimaryPhysicalTime()"),
    'Linked mode must still reject missing A time; no false measured t=0');
  assert(swap.includes('if(!Number.isFinite(targetTime))return false'),'Case swapping must not load invented t=0');
  assert(swap.includes('.map(fcPhysicalNumber).filter(Number.isFinite)'),'Swapped time lists must discard missing samples');
});

test('Original Field A selector resolves same-named volume and surface fields by source association',()=>{
  const fieldSource=fs.readFileSync(path.join(root,'src','FoamLensDesktop','frontend','v14-field-view.js'),'utf8');
  const a=fieldSource.indexOf('function fvCurrentFieldGroup(){'),
    b=fieldSource.indexOf('function fvVectorGroup(){',a);
  assert(a>=0&&b>a,'Original Field A resolver must exist');
  const all=[{name:'T',kind:'scalar',storage:'volume',times:[9.8]},
    {name:'T',kind:'scalar',storage:'surface',times:[9.8]}];
  const field={value:'T',selectedOptions:[{value:'T',dataset:{storage:'surface'}}]};
  const doc={getElementById:id=>id==='fvField'?field:id==='fvRegion'?{value:'metal'}:null};
  let choices=all;
  const resolve=new Function('fvCase','fvFieldGroups','document',
    fieldSource.slice(a,b)+';return fvCurrentFieldGroup')(
    ()=>({id:2,rootPath:'/original-case'}),()=>choices,doc);
  assert.strictEqual(resolve(),all[1],'Surface field MUST NOT silently use first volume field values');
  field.selectedOptions=[{value:'T',dataset:{storage:'volume'}}];
  assert.strictEqual(resolve(),all[0]);
  field.selectedOptions=[{value:'T',dataset:{storage:'nonexistent'}}];
  assert.strictEqual(resolve(),null,'Never invent an unsupported field association');
  field.selectedOptions=[];
  assert.strictEqual(resolve(),null,'Missing association with duplicate source names is ambiguous');
  choices=[all[0]];assert.strictEqual(resolve(),all[0],'A unique legacy field remains compatible');
  field.selectedOptions=[{value:'T',dataset:{storage:'volume'}}];
  choices=[all[0],{...all[0],times:[10]}];
  assert.strictEqual(resolve(),null,'Repeated same-name and same-association original field is ambiguous too');
  assert(fieldSource.includes('data-storage="\${fvEsc(g.storage||'),
    'Actual A dropdown must carry original volume/face/point metadata');
  assert(fieldSource.includes('oldAssociation')&&fieldSource.includes('choice.selected=true'),
    'Refresh must retain the exact source association, not only the display name');
});

// Scientific negative regression: the original swap used to load the
// NEAREST timestamp (10 s) when A requested 9.8 s and B only had 9/10 s.
async function fieldSwapExactPhysicalTimeRegression(){
  const start=source.indexOf('async function fcSwapPrimaryCompare(){');
  const end=source.indexOf('// A viewport selected by the user',start);
  assert(start>=0&&end>start,'Original A/B swap function absent');
  const code=source.slice(start,end);
  async function fixture({times=[0,9.8,10],association='volume',regionReady=true,
    componentReady=true,fieldReady=true}={}){
    const node=(value,storage=association)=>({value,options:[{value,selected:false,dataset:{storage}}]});
    const dom={fvCase:node('A'),fvRegion:node('metal'),fvField:node('T'),fvComponent:node('value'),
      fcCase:node('B'),fcRegion:node('metal'),fcField:node('T'),fcComponent:node('value'),
      fcEnabled:{checked:true}};
    const groups={name:'T',kind:'scalar',storage:association,times},calls=[];
    const args={
      fcPrimaryPhysicalTime:()=>9.8,document:{getElementById:id=>dom[id]},
      cases:[{id:'A',rootPath:'/original-a'},{id:'B',rootPath:'/original-b'}],
      fvCaseViewAvailable:()=>true,fvReadyRegions:()=>regionReady?['metal']:[],
      fcCurrentFieldStorage:()=>association,fcFieldFor:()=>fieldReady?groups:null,
      fvFieldComponents:()=>componentReady?[{v:'value',t:'Value'}]:[],
      fcPhysicalNumber:x=>typeof x==='number'?x:typeof x==='string'&&x.trim()!==''?Number(x):NaN,
      fvHandleCaseChange:async()=>{calls.push('case-change')},
      fvRefreshSelectors:()=>{},fvCurrentFieldGroup:()=>groups,fvEsc:String,
      fvLoadFrame:async index=>{calls.push('frame:'+index)},
      fcRefreshSelectors:()=>{},fcRefreshFrame:async()=>{calls.push('compare')}
    };
    const fn=new Function(...Object.keys(args),code+';return fcSwapPrimaryCompare')(...Object.values(args));
    return{result:await fn(),dom,calls}
  }
  for(const options of [{times:[9,10]},{times:[]},{regionReady:false},
    {fieldReady:false},{componentReady:false}]){
    const x=await fixture(options);
    assert.strictEqual(x.result,false);
    assert.deepStrictEqual(x.calls,[],'No source selectors/cases changed on negative preflight');
    assert.strictEqual(x.dom.fvCase.value,'A');assert.strictEqual(x.dom.fcCase.value,'B');
    assert.strictEqual(x.dom.fcEnabled.checked,true);
  }
  const exact=await fixture({times:[9,9.8,10]});
  assert.strictEqual(exact.result,true);
  assert.deepStrictEqual(exact.calls,['case-change','frame:1','compare']);
  assert.strictEqual(exact.dom.fvCase.value,'B');
  assert.strictEqual(exact.dom.fcCase.value,'A');
  const surface=await fixture({times:[0,9.8],association:'surface'});
  assert.strictEqual(surface.result,true);
  assert(surface.calls.includes('frame:1'));
  assert(code.includes('sourceTimes.includes(targetTime)'), 'Missing exact original timestamp preflight');
  assert(code.includes('ptimes.indexOf(targetTime)'), 'Nearest time substitution must be forbidden');
  assert(code.includes('sourceGroup.storage'), 'Preserve real original field association');
  console.log('A/B exact-time swap PASS: negative 9.8 vs 9/10, no mutations, source association, valid 9.8 s');
}
fieldSwapExactPhysicalTimeRegression().catch(e=>{console.error(e);process.exitCode=1});

test('3D extra view invalidates stale mesh/probes/export state when primary clock is missing',()=>{
  const start=source.indexOf('function fcExtraInvalidateFrame('),end=source.indexOf('async function fcRefreshExtras(',start);
  assert(start>=0&&end>start,'Missing production stale-frame invalidation path');
  const make=new Function('fcState','fcExtraRefreshSelectors','fcExtraCase','fcExtraRegion',
    'fcExtraField','fcExtraComponent','fcIndependentTimeTarget','fcExtraDom','fcUi','fcExtraUpdateLabel','fcPhysicalRelease',
    'fcBlankInvalidFieldViewport','fcUpdateStatsGrid',
    source.slice(start,end)+';return fcExtraRefreshFrame;');
  const status={textContent:''},state={id:3,seq:5,renderer:{surfaceCount:4,edgeCount:8,probeCount:1},
    mesh:{id:12},fieldValues:[1000],range:{valid:true},fieldParsed:{},time:0,sync:{exact:true},
    probe:{point:[0,0,0]}};
  let physicalReleases=0,blanked=0,statsRefreshes=0;
  const refresh=make({enabled:true},()=>{},()=>({}),()=>'metal',()=>'T',()=>'value',
    ()=>NaN,()=>status,x=>x,()=>{},()=>{physicalReleases++},
    ()=>{blanked++},()=>{statsRefreshes++});
  refresh(state); // deterministic synchronous validation happens before the first await
  assert.equal(state.seq,6,'An earlier in-flight frame must be invalidated');
  assert.equal(physicalReleases,1,'Invalidating stale frames must also free B/C/D physical region layers');
  assert.equal(blanked,1,'Missing physical time must blank the invalid C/D GPU image');
  assert.equal(statsRefreshes,1,'Missing physical time must remove stale C/D measured statistics');
  assert.equal(state.mesh,null);
  assert.equal(state.fieldValues,null);
  assert.equal(state.probe,null);
  assert.equal(state.sync,null);
  assert(Number.isNaN(state.time));
  assert.equal(state.renderer.surfaceCount,0);
  assert.equal(state.renderer.probeCount,0);
  assert(status.textContent.includes('measured physical time'));
});

test('Granada: matching metadata without real mesh topology must not certify 3D interpolation',()=>{
  const a=cubeMesh(),b=JSON.parse(JSON.stringify(a));
  delete a.points;delete b.points;
  assert.deepStrictEqual(api.fcMeshesEquivalent(a,b),{ok:false,reason:'point-geometry-mismatch'});
  const keys=['faceOffsets','facePoints','owners','neighbours'];
  for(const key of keys){
    const m1=cubeMesh(),m2=cubeMesh();
    delete m1[key];delete m2[key];
    assert.strictEqual(api.fcMeshesEquivalent(m1,m2).ok,false,'Both missing '+key+' cannot prove same topology');
  }
  assert.strictEqual(api.fcArrayEqualNumeric(undefined,undefined),false);
  assert.strictEqual(api.fcArrayEqualNumeric([],[]),true,'Explicit empty neighbour lists remain valid');
});

test('strict mesh equivalence accepts identical topology and geometry',()=>{
  const a=cubeMesh(),b=JSON.parse(JSON.stringify(a)),r=api.fcMeshesEquivalent(a,b);
  assert.equal(r.ok,true);assert.equal(r.reason,'equivalent');
});

test('strict mesh equivalence rejects same-sized geometry that moved',()=>{
  const a=cubeMesh(),b=JSON.parse(JSON.stringify(a));b.points[0]=0.01;
  const r=api.fcMeshesEquivalent(a,b);assert.equal(r.ok,false);assert.equal(r.reason,'point-geometry-mismatch');
});

test('strict mesh equivalence rejects connectivity changes',()=>{
  const a=cubeMesh(),b=JSON.parse(JSON.stringify(a));b.facePoints[0]=1;
  const r=api.fcMeshesEquivalent(a,b);assert.equal(r.ok,false);assert.equal(r.reason,'face-connectivity-mismatch');
});

test('signed 3D difference is primary minus comparison',()=>{
  assert.deepEqual(api.fcDifferenceValues([10,5,-1],[7,8,-4]),[3,-3,3]);
  assert.deepEqual(api.fcDifferenceValues([10,5,-1],[7,8,-4],'absolute'),[3,3,3]);
});

test('physical-time synchronization supports exact nearest and bounded interpolation',()=>{
  const times=[0,1,2,4];
  const b=api.fcTimeBracket(times,.25);assert.equal(b.ok,true);near(b.lower,0);near(b.upper,1);near(b.weight,.25);
  const exact=api.fcResolveTime(times,1,'exact');assert.equal(exact.ok,true);assert.equal(exact.exact,true);
  const missing=api.fcResolveTime(times,.25,'exact');assert.equal(missing.ok,false);
  const nearest=api.fcResolveTime(times,.6,'nearest');assert.equal(nearest.ok,true);near(nearest.time,1);near(nearest.delta,.4);
  const interp=api.fcResolveTime(times,.25,'interpolate');assert.equal(interp.ok,true);assert.equal(interp.interpolated,true);near(interp.time,.25);near(interp.delta,0);near(interp.weight,.25);
  const outside=api.fcResolveTime(times,5,'interpolate');assert.equal(outside.ok,false);
  assert.deepEqual(api.fcInterpolateValues([0,10],[10,30],.5),[5,20]);
});

test('3D difference supports signed absolute and percent-of-primary modes',()=>{
  assert.deepEqual(api.fcDifferenceValues([10,5],[8,8],'signed'),[2,-3]);
  assert.deepEqual(api.fcDifferenceValues([10,5],[8,8],'absolute'),[2,3]);
  const percent=api.fcDifferenceValues([10,5],[8,8],'percent');
  near(percent[0],20);near(percent[1],-60);
  assert(Number.isFinite(api.fcDifferenceValues([0],[2],'percent',1e-6)[0]));
  const absRange=api.fcDifferenceRange([2,3,1],'absolute');near(absRange.min,0);near(absRange.max,3);
  const pctRange=api.fcDifferenceRange([20,-60],'percent');near(pctRange.min,-60);near(pctRange.max,60);
});

test('Granada 3D absolute differences handle 300,000 real-size cell values without JS argument overflow',()=>{
  // Math.max(...largeArray) exceeded Node/V8's argument/stack limit and
  // crashed the difference viewport on large polyMesh field arrays.
  const n=300000,values=new Float64Array(n).fill(2);
  values[n-1]=17;
  const r=api.fcDifferenceRange(values,'absolute');
  assert.equal(r.valid,true);
  assert.equal(r.min,0);
  assert.equal(r.max,17);
  assert.equal(r.count,n);
  near(r.mean,2+15/n);
});

test('Granada 3D difference statistics consume large fields in one streaming pass',()=>{
  // The reduction works on an iterable as well as arrays/typed arrays;
  // it cannot depend on expanding or cloning the full original field.
  const measured={
    *[Symbol.iterator](){yield 2;yield -8;yield NaN;yield 4;yield null},
    map(){throw new Error('Do not copy original scientific field arrays')},
    filter(){throw new Error('Do not copy original scientific field arrays')}
  };
  const signed=api.fcDifferenceRange(measured,'signed');
  assert.equal(signed.valid,true);
  assert.equal(signed.min,-8);assert.equal(signed.max,8);
  assert.equal(signed.count,3);near(signed.mean,-2/3);
  const sym=api.fcSymmetricDifferenceRange(measured);
  assert.deepEqual(sym,signed);
  const absolute=api.fcDifferenceRange(measured,'absolute');
  assert.equal(absolute.min,0);assert.equal(absolute.max,4);
  assert.equal(absolute.count,3);near(absolute.mean,-2/3);
});

test('Granada 3D differences reject incomplete cell arrays instead of presenting a partial A-B',()=>{
  assert.deepEqual(api.fcDifferenceValues([11,22,33],[4,5],'signed'),[],
    'missing comparison cell must not truncate original source values');
  assert.deepEqual(api.fcDifferenceValues([11,22],[4,5,6],'absolute'),[],
    'extra source cell must not be silently discarded');
  assert.deepEqual(api.fcDifferenceValues(null,[1],'signed'),[],
    'missing original source is not a zero-length measured result');

  // Exercise the original runtime controller, not just a standalone helper.
  const start=source.indexOf('function fcUpdateDifference(');
  const end=source.indexOf('async function fcLoadVectorAtTime(',start);
  assert(start>=0&&end>start,'original 3D difference controller exists');
  const status={textContent:'',classList:{remove:()=>{}}},calls={issues:[],layout:0};
  const state={enabled:true,time:1,fieldStorage:'volume',
    differenceValues:[999],differenceRange:{valid:true,min:999,max:999}};
  const host={
    fcState:state,
    document:{getElementById:id=>id==='fcDifference'?{checked:true}:
      id==='fcDifferenceViewport'?{classList:{toggle:()=>{}}}:
      id==='fcDifferenceStatus'?status:null},
    fcTimesLinked:()=>true,
    fcDifferenceTimesMatch:(a,b)=>a===b,
    fvState:{time:1,fieldStorage:'volume'},
    fcSameQuantity:()=>true,
    fcMeshesEquivalent:(a,b)=>({ok:true,reason:'equivalent'}),
    fcUi:en=>en,
    flSetIssue:(element,message)=>{calls.issues.push(String(message))},
    fcUpdateLayout:()=>calls.layout++,
    fcDifferenceValues:api.fcDifferenceValues,
    fcDifferenceRange:api.fcDifferenceRange,
    fvCreateRenderer:()=>{throw new Error('No GPU upload permitted for invalid scientific fields')},
    fcRenderDifference:()=>{throw new Error('No invalid frame may be rendered')}
  };
  const update=new Function('deps',
    'const {'+Object.keys(host).join(',')+'}=deps;'+
    source.slice(start,end)+';return fcUpdateDifference;')(host);
  const mesh={cellCount:3},mismatch=[10,20],sameSize=[2,3,4];
  update(mesh,mesh,mismatch,sameSize);
  assert.equal(state.differenceValues,null);
  assert.equal(state.differenceRange,null);
  assert(calls.issues.at(-1).includes('cell field lengths'),
    'mismatched source field must report the physical mesh cell-count problem');
  assert.equal(calls.layout,1,'invalid comparison layout must be reset');
  state.differenceValues=[999];state.differenceRange={valid:true};
  update(mesh,mesh,[null,null,null],[2,3,4]);
  assert.equal(state.differenceValues,null,'all-nonfinite A-B must erase stale 3D data');
  assert.equal(state.differenceRange,null,'all-nonfinite A-B must erase stale range');
  assert.equal(calls.issues.at(-1),'no-compatible-values');
  assert.equal(calls.layout,2);
});

test('Granada: linked nearest B time cannot produce A-B at a different physical time',()=>{
  const guardStart=source.indexOf('function fcDifferenceTimesMatch('),
    guardEnd=source.indexOf('function fcUpdateDifference(',guardStart);
  assert(guardStart>=0&&guardEnd>guardStart,'Original scientific physical-time gate must exist');
  const matches=new Function('fcPhysicalNumber',
    source.slice(guardStart,guardEnd)+';return fcDifferenceTimesMatch;')(api.fcPhysicalNumber);
  assert.equal(matches(9.8,9.9),false,'Nearest B snapshot at 9.9s is not A at 9.8s');
  assert.equal(matches(9.8,9.8),true,'Actual equal source times may be compared');
  assert.equal(matches(9.8,9.8000000001),true,'Floating-point roundoff is permitted');
  assert.equal(matches(1e-7,1.005e-7),false,
    'A physical 0.5-ns offset is not roundoff in microsecond OpenFOAM frames');
  assert.equal(matches(1e-7,1e-7+1e-16),true,
    'Sub-femtosecond representation noise should not reject the same frame');
  for(const missing of [NaN,null,undefined,'',false])assert.equal(matches(9.8,missing),false,
    'Absent B measured time cannot be reinterpreted as zero');

  const a=source.indexOf('function fcUpdateDifference('),
    b=source.indexOf('async function fcLoadVectorAtTime(',a);
  assert(a>=0&&b>a,'Original linked difference controller must be exercised');
  const stats={calls:0,issues:[]},state={enabled:true,time:9.9,
    fieldStorage:'volume',differenceValues:[111],differenceRange:{valid:true}};
  const dom={getElementById:id=>id==='fcDifference'?{checked:true}:
    id==='fcDifferenceStatus'?{textContent:''}:
    id==='fcDifferenceViewport'?{classList:{toggle:()=>{}}}:null};
  const dependencies={fcState:state,document:dom,fcDifferenceTimesMatch:matches,
    fcTimesLinked:()=>true,fvState:{time:9.8,fieldStorage:'volume'},
    fcUi:(en)=>en,flSetIssue:(element,issue)=>stats.issues.push(String(issue)),
    fcUpdateLayout:()=>{stats.calls++},
    fcSameQuantity:()=>{throw new Error('Mismatch must block before comparing physical fields')},
    fcMeshesEquivalent:()=>{throw new Error('Mismatch must never build a misleading A-B mesh')}
  };
  const update=new Function('deps',
    'const {'+Object.keys(dependencies).join(',')+'}=deps;'+
    source.slice(a,b)+';return fcUpdateDifference;')(dependencies);
  update({cellCount:1},{cellCount:1},[10],[5]);
  assert.equal(state.differenceValues,null,'Old cross-time A-B values must be discarded');
  assert.equal(state.differenceRange,null,'Old cross-time color scale must be discarded');
  assert.equal(stats.calls,1,'Cross-time difference must immediately resynchronize the layout');
  assert(stats.issues[0].includes('Physical times differ'),
    'Linked nearest mode must display the true physical-time incompatibility');

  // The actual comparison layout previously treated a linked UI switch as
  // proof of equal source times, showing a third stale difference viewport.
  const layoutStart=source.indexOf('function fcUpdateLayout(){'),
    layoutEnd=source.indexOf('function fcInstallUi(){',layoutStart);
  assert(layoutStart>=0&&layoutEnd>layoutStart,'Original A/B/C/D layout required');
  let diffHidden=null;
  const notice={hidden:true,textContent:''},differenceStatus={textContent:''};
  const node=()=>({classList:{toggle:()=>{}},querySelector:()=>null});
  const panel=node(),compare=node(),statsPane=node(),
    diff={classList:{toggle:(name,on)=>{if(name==='hidden')diffHidden=on}}};
  const getElementById=id=>({
    fcEnabled:{checked:true},fieldViewPanel:panel,fcViewport:compare,
    fcDifferenceViewport:diff,fcDifference:{checked:true},fvStats:statsPane,
    fcDifferenceNotice:notice,fcDifferenceStatus:differenceStatus
  })[id]||null;
  const layoutDeps={fcState:state,fcExtraViews:[],fvState:dependencies.fvState,
    document:{getElementById},fcTimesLinked:()=>true,
    fcDifferenceTimesMatch:matches,fcDifferenceSourceMatches:()=>
      !!state.differenceRange?.valid&&!!state.differenceValues?.length,
    fcUi:en=>en,fcUpdateLabels:()=>{},fcUpdateStatsGrid:()=>{},
    fcScheduleToolbarSync:()=>{},fcScheduleLayoutRender:()=>{},
    window:{FoamLensFieldWorkspace:null}};
  const layout=new Function('deps',
    'const {'+Object.keys(layoutDeps).join(',')+'}=deps;'+
    source.slice(layoutStart,layoutEnd)+';return fcUpdateLayout;')(layoutDeps);
  state.time=9.9;layout();assert.equal(diffHidden,true,
    'A 9.8s / B 9.9s in linked nearest mode must hide false difference viewport');
  assert.equal(notice.hidden,false);
  assert(notice.textContent.includes('physical times do not match'),
    'The physical-time error must remain visible outside the hidden delta canvas');
  state.time=9.8;layout();assert.equal(diffHidden,true,
    'Equal times do not certify a difference without compatible measured field values');
  assert.equal(notice.hidden,false);
  assert(notice.textContent.includes('not available'),
    'Incompatible fields must have a visible explanatory status');
  state.differenceValues=[7];state.differenceRange={valid:true,min:7,max:7};
  layout();assert.equal(diffHidden,false,
    'Matching physical time with valid A-B values may show original difference');
  assert.equal(notice.hidden,true,'Valid delta must not show a stale incompatibility message');
  state.differenceValues=null;state.differenceRange=null;
  differenceStatus.textContent='mesh mismatch: original topology differs';
  layout();assert.equal(diffHidden,true,'A failed source compatibility check must hide stale GPU delta');
  assert(notice.textContent.includes('mesh mismatch'),
    'Original scientific compatibility reason must remain readable in the controls');
  state.time=NaN;layout();assert.equal(diffHidden,true,
    'No valid B measured timestamp must hide difference even if linked');
});

test('Granada: new B source clears old A-B before async frame requests and reports recomputation',()=>{
  const start=source.indexOf('async function fcRefreshFrame(){'),
    end=source.indexOf('function fcRefreshVisuals(){',start);
  assert(start>=0&&end>start,'Original B frame read callback must remain testable');
  const state={enabled:true,differenceValues:[110],differenceRange:{valid:true,min:0,max:110}};
  let snapshot=null,cleared=0,reported='',message='';
  const deltaStatus={textContent:'Previous A − B looked valid'};
  const host={
    fcState:state,
    fcRefreshSelectors:()=>{},
    document:{getElementById:id=>id==='fcEnabled'?{checked:true}:
      id==='fcDifferenceStatus'?deltaStatus:null},
    fcUi:en=>en,
    fcUpdateLayout:()=>{
      snapshot={values:state.differenceValues,range:state.differenceRange,
        status:deltaStatus.textContent}
    },
    fcClearRenderer:()=>cleared++,
    fcCase:()=>null,fcRegion:()=>'',fcCurrentFieldName:()=>'',fcCurrentComponent:()=> 'value',
    fcIndependentTimeTarget:()=>NaN,
    fcSetStatus:txt=>{reported=txt}
  };
  const load=new Function('deps',
    'const {'+Object.keys(host).join(',')+'}=deps;'+
    source.slice(start,end)+';return fcRefreshFrame;')(host);
  load(); // early invalid-source path commits its state before any await
  assert.equal(snapshot.values,null,'An old delta cannot survive new B case/field selection');
  assert.equal(snapshot.range,null,'Old A-B scale cannot be presented as new data');
  assert(snapshot.status.includes('Updating A − B'),
    'During new source read the user must see recomputation, not an old successful formula');
  assert.equal(cleared,1,'Missing newly selected B source still clears its original renderer');
  assert(reported.includes('Choose a loaded case/field'));
});

test('Granada: signed 3D difference cannot survive a same-time case, field, mesh or source swap',()=>{
  // Execute the ORIGINAL production success branch, then change the original
  // source inputs without changing its physical timestamp. A cached delta
  // must never survive merely because the two clocks still read 9.8 s.
  const keyStart=source.indexOf('function fcDifferenceSourceKey(){'),
    renderStart=source.indexOf('function fcRenderDifference(',keyStart),
    timeStart=source.indexOf('function fcDifferenceTimesMatch(',renderStart),
    diffStart=source.indexOf('function fcUpdateDifference(',timeStart),
    diffEnd=source.indexOf('async function fcLoadVectorAtTime(',diffStart);
  assert(keyStart>0&&renderStart>keyStart&&timeStart>renderStart&&
    diffStart>timeStart&&diffEnd>diffStart,'Original Field A-B provenance pipeline must be available');
  const sameTime=new Function('fcPhysicalNumber',source.slice(timeStart,diffStart)+
    ';return fcDifferenceTimesMatch;')(api.fcPhysicalNumber);
  const mesh={cellCount:2,id:'B14 polyMesh'},meshB={cellCount:2,id:'C14 polyMesh'},
    valuesA=[900,870],valuesB=[850,820];
  const primary={caseId:'B14',region:'metal',fieldName:'T',component:'value',
    fieldStorage:'volume',fieldParsed:{dimensions:'[0 0 0 1 0 0 0]'},
    mesh,fieldValues:valuesA,time:9.8,frameSeq:4},
    secondary={caseId:'C14',region:'metal',fieldName:'T',component:'value',
      fieldStorage:'volume',fieldParsed:{dimensions:'[0 0 0 1 0 0 0]'},
      mesh:meshB,fieldValues:valuesB,time:9.8,seq:7,
      enabled:true,differenceValues:null,differenceRange:null,differenceSource:null};
  const mode={value:'signed'},epsilon={value:'1e-12'},status={textContent:'',
    classList:{remove:()=>{}}};
  const selectedCase={value:'B14'},selectedField={value:'T',
    selectedOptions:[{dataset:{storage:'volume'}}]};
  const differenceCanvas={width:400,height:200},differenceViewport={classList:{toggle:()=>{}}};
  const dom={getElementById:id=>({
    fcDifference:{checked:true},fcDifferenceMode:mode,fcPercentEpsilon:epsilon,
    fcDifferenceCanvas:differenceCanvas,fcDifferenceViewport:differenceViewport,
    fcDifferenceStatus:status,fvCase:selectedCase,fvField:selectedField
  })[id]||null};
  const provenance=new Function('fvState','fcState','document','fcDifferenceTimesMatch',
    source.slice(keyStart,renderStart)+
    ';return {fcDifferenceSourceKey,fcDifferenceSourceMatches};')(
    primary,secondary,dom,sameTime);
  const renderer={gl:{DYNAMIC_DRAW:35048}},uploads=[],events=[];
  const deps={fcState:secondary,fvState:primary,document:dom,
    fcDifferenceTimesMatch:sameTime,fcDifferenceSourceKey:provenance.fcDifferenceSourceKey,
    fcSameQuantity:()=>true,fcMeshesEquivalent:()=>({ok:true}),
    fcDifferenceValues:api.fcDifferenceValues,fcDifferenceRange:api.fcDifferenceRange,
    fcUi:en=>en,flSetIssue:()=>{throw new Error('Valid source must not fail')},
    fcUpdateLayout:()=>events.push('layout'),fcRenderDifference:()=>events.push('draw'),
    fvCreateRenderer:()=>renderer,
    fvBuildSurfaceBuffers:()=>({surfacePositions:new Float32Array(9),
      edgePositions:new Float32Array(6)}),
    fvUploadBuffer:(r,key,data)=>uploads.push(key),
    fvConstantColors:n=>new Float32Array(n*3),
    fvSurfaceColors:()=>new Float32Array(9),
    fvCase:()=>({name:'B14'}),fcCase:()=>({name:'C14'}),
    fcFmt:v=>String(v),fcSyncText:()=> 'Exact'
  };
  const compute=new Function('deps','const {'+Object.keys(deps).join(',')+
    '}=deps;'+source.slice(diffStart,diffEnd)+
    ';return fcUpdateDifference;')(deps);
  compute(mesh,meshB,valuesA,valuesB);
  assert.deepStrictEqual(secondary.differenceValues,[50,50]);
  assert(provenance.fcDifferenceSourceMatches(),
    'A freshly calculated source-backed delta must remain renderable');
  assert(secondary.differenceSource?.primaryValues===valuesA);
  assert(secondary.differenceSource?.compareValues===valuesB);
  assert(uploads.includes('surfaceColor'),'Real original GPU colors were uploaded');

  const mustReject=(apply,restore,message)=>{
    apply();
    assert.equal(provenance.fcDifferenceSourceMatches(),false,message);
    restore();
    assert.equal(provenance.fcDifferenceSourceMatches(),true,
      'Restoring original source must recover the exact provenance contract')
  };
  mustReject(()=>primary.caseId='another same-time case',()=>primary.caseId='B14',
    'Same timestamp with a different source case is NOT the old delta');
  mustReject(()=>selectedCase.value='B15',()=>selectedCase.value='B14',
    'Selecting another original case must hide the previous delta before new bytes load');
  mustReject(()=>selectedField.selectedOptions[0].dataset.storage='surface',
    ()=>selectedField.selectedOptions[0].dataset.storage='volume',
    'Switching native volume/surface association invalidates an old delta immediately');
  mustReject(()=>primary.fieldValues=[900,870],()=>primary.fieldValues=valuesA,
    'Same numbers in a new source frame are NOT proven to be the old buffer');
  mustReject(()=>secondary.mesh={cellCount:2},()=>secondary.mesh=meshB,
    'Changed geometry cannot retain old delta GPU mesh');
  mustReject(()=>secondary.fieldName='alpha1',()=>secondary.fieldName='T',
    'Changing comparison quantity invalidates previously calculated temperature delta');
  mustReject(()=>primary.region='mold',()=>primary.region='metal',
    'Other physical region at same time cannot inherit old metal delta');
  mustReject(()=>primary.frameSeq=5,()=>primary.frameSeq=4,
    'A new in-flight source request cannot export an old delta');
  mustReject(()=>mode.value='absolute',()=>mode.value='signed',
    'Changed difference mode requires new scientific calculation');
  mustReject(()=>epsilon.value='1e-8',()=>epsilon.value='1e-12',
    'Changed percent denominator policy requires new calculation');
  mustReject(()=>primary.time=9.9,()=>primary.time=9.8,
    'Different measured source times remain invalid');

  let cleared=0;
  const draw=new Function('fcState','fvState','document','fcDifferenceSourceMatches',
    'fcBlankInvalidFieldViewport',source.slice(renderStart,timeStart)+
    ';return fcRenderDifference;')(
    secondary,primary,dom,provenance.fcDifferenceSourceMatches,()=>cleared++);
  primary.caseId='new same-time case';draw({width:800,height:400});
  assert.equal(cleared,1,
    'A stale delta export must clear the old canvas instead of rendering previous GPU pixels');
  primary.caseId='B14';

  // Native video-frame discovery is a separate export path. It must never
  // expose a delta descriptor after its source case/mesh/field was replaced.
  const videoBegin=source.indexOf('function fcVideoDescriptors(){'),
    videoEnd=source.indexOf('function fcSetVideoRanges(',videoBegin);
  assert(videoBegin>0&&videoEnd>videoBegin,'Original video catalog must be extractable');
  const videoGuardStart=source.indexOf('function fcVideoSourceCurrent(');
  assert(videoGuardStart>0&&videoGuardStart<videoBegin,
    'Original per-viewport export validation must precede video catalog');
  const nativeVideoGuard=new Function('document','fcPhysicalNumber',
    source.slice(videoGuardStart,videoBegin)+';return fcVideoSourceCurrent;')(
    dom,api.fcPhysicalNumber);
  const videoDeps={fcState:secondary,fcExtraViews:[],document:dom,
    fcVideoSourceCurrent:nativeVideoGuard,
    fcDifferenceSourceMatches:provenance.fcDifferenceSourceMatches,
    fvState:primary,fcCase:()=>({name:'C14'}),fcCurrentFieldName:()=> 'T',
    fcCurrentComponent:()=> 'value',fvFiniteRange:()=>({valid:true,min:0,max:100})};
  const videos=new Function('deps',
    'const {'+Object.keys(videoDeps).join(',')+'}=deps;'+
    source.slice(videoBegin,videoEnd)+';return fcVideoDescriptors;')(videoDeps);
  assert(videos().some(x=>x.key==='difference'),
    'Current source-backed delta must be available for video export');
  selectedCase.value='new case before load';
  assert(!videos().some(x=>x.key==='difference'),
    'Stale delta must be excluded from video exports even before an async case load');
  selectedCase.value='B14';
  assert(videos().some(x=>x.key==='difference'),
    'Original validated source permits video capture after selection is restored');
});

test('Granada: B/C/D video export rejects pending case, field, region, association and frame',()=>{
  const begin=source.indexOf('function fcVideoSourceCurrent('),
    end=source.indexOf('function fcSetVideoRanges(',begin);
  assert(begin>0&&end>begin,'Original Field video catalog and guards are required');
  const controls=new Map();
  const add=(prefix,spec)=>{
    for(const [suffix,value] of Object.entries(spec)){
      controls.set(prefix+suffix,{value,
        ...(suffix==='Field'?{selectedOptions:[{dataset:{storage:'volume'}}]}:{})})
    }
  };
  add('fc',{Case:'B14',Region:'metal',Field:'T',Component:'value'});
  add('fcExtra3',{Case:'C14',Region:'mold',Field:'T',Component:'value'});
  add('fcExtra4',{Case:'D14',Region:'metal',Field:'U',Component:'magnitude'});
  const document={getElementById:id=>id==='fcDifference'?{checked:true}:
    controls.get(id)||null};
  const measured=(id,caseId,region,fieldName,component)=>({
    id,caseId,region,fieldName,component,fieldStorage:'volume',storage:'volume',
    mesh:{cellCount:2},fieldValues:[273,274],range:{valid:true,min:273,max:274},
    fieldParsed:{dimensions:'[0 0 0 1 0 0 0]'},time:9.8
  });
  const B=measured(2,'B14','metal','T','value'),
    C=measured(3,'C14','mold','T','value'),
    D=measured(4,'D14','metal','U','magnitude');
  B.enabled=true;
  const deps={document,fcState:B,fcExtraViews:[C,D],
    fcPhysicalNumber:api.fcPhysicalNumber,fcDifferenceSourceMatches:()=>false,
    fcCase:()=>({name:'B14'}),fcExtraCase:s=>({name:s.caseId}),
    fcExtraField:s=>s.fieldName,fcExtraComponent:s=>s.component,
    fcCurrentFieldName:()=>B.fieldName,fcCurrentComponent:()=>B.component,
    fvState:{fieldName:'T',fieldParsed:{}},
    fvFiniteRange:()=>({valid:true,min:273,max:274})};
  const descriptors=new Function('deps','const {'+Object.keys(deps).join(',')+
    '}=deps;'+source.slice(begin,end)+';return fcVideoDescriptors;')(deps);
  const keys=()=>descriptors().map(x=>x.key);
  assert.deepStrictEqual(keys(),['view2','view3','view4'],
    'All three valid independent original OpenFOAM sources can export video');
  const reject=(prefix,suffix,value,excluded)=>{
    const node=controls.get(prefix+suffix),original=node.value;
    node.value=value;
    assert(!keys().includes(excluded),
      'Uncommitted '+prefix+suffix+' selection may not export old GPU frame');
    node.value=original;
    assert(keys().includes(excluded),'Restoring current selection keeps its legitimate export')
  };
  reject('fc','Case','other same-time case','view2');
  reject('fc','Region','mold','view2');
  reject('fc','Field','alpha1','view2');
  reject('fcExtra3','Case','new C14','view3');
  reject('fcExtra3','Component','magnitude','view3');
  reject('fcExtra4','Region','mold','view4');
  const field=controls.get('fcExtra4Field');
  field.selectedOptions[0].dataset.storage='surface';
  assert(!keys().includes('view4'),'Another OpenFOAM storage association invalidates D video');
  field.selectedOptions[0].dataset.storage='volume';
  C._fcFrameHold=17;
  assert(!keys().includes('view3'),'C pending asynchronous load must not export old C frame');
  C._fcFrameHold=0;
  D._fcGroupHold=12;
  assert(!keys().includes('view4'),'D pending linked transaction must not export old D frame');
  D._fcGroupHold=0;
  B.time=NaN;
  assert(!keys().includes('view2'),'No measured B time may be exported');
  B.time=9.8;
  B.fieldValues=[];
  assert(!keys().includes('view2'),'Empty B source cannot masquerade as a measured 3D field');
  B.fieldValues=[273,274];
  B.range={valid:false};
  assert(!keys().includes('view2'),'Invalid physical range cannot be exported');
  B.range={valid:true};
  assert.deepStrictEqual(keys(),['view2','view3','view4'],
    'Recovered original sources must reappear independently after validation');
});

test('difference color range is symmetric around zero',()=>{
  const r=api.fcSymmetricDifferenceRange([-2,.5,5,-1]);
  assert.equal(r.valid,true);near(r.min,-5);near(r.max,5);near(r.mean,.625);assert.equal(r.count,4);
});

test('difference wiring exposes optional third 3D viewport and strict compatibility',()=>{
  for(const token of [
    'Show 3D difference','Mostrar diferencia 3D','fcDifferenceCanvas','fcDifferenceViewport',
    'fcDifferenceLabel','fcMeshesEquivalent','point-geometry-mismatch',
    "mode==='absolute'?'turbo':'coolwarm'",
    "flSetIssue(status,'mesh mismatch: '+compat.reason+'; difference unavailable'",
    "flSetIssue(status,'no-compatible-values'"
  ])assert(source.includes(token),'Missing 3D difference token: '+token);
});

test('3D comparison supports same or different cases with independent fields and components',()=>{
  for(const token of [
    'fcField','fcComponent','View 2 field','Each viewport may use its own case, region, field and component',
    'fcSameQuantity','different field/component/association/dimensions; difference unavailable',
    "eligible=loaded.filter(c=>fvCaseViewAvailable(c))"
  ])assert(source.includes(token),'Missing independent-view token: '+token);
});

test('secondary and extra 3D case selectors preserve the case explicitly chosen by the user',()=>{
  assert(source.includes("document.getElementById('fcCase').addEventListener('change',()=>{fcStopIndependentPlayback('B');fcRefreshSelectors(true)"),
    'View B must stop prior playback while preserving the user-selected case.');
  assert(!source.includes("document.getElementById('fcCase').addEventListener('change',()=>{fcRefreshSelectors(false)"),
    'View 2 still resets its Case selector to the primary case.');
  assert(source.includes("fcExtraRefreshSelectors(state,true);fcExtraRefreshFrame(state,true)"),
    'Views 3/4 must preserve the chosen case while avoiding a duplicate dependent refresh.');
  assert(source.includes("if(!selectorsReady)fcExtraRefreshSelectors(state,true)"),
    'Uncontrolled playback must still refresh real case/region/field selectors.');
  assert(!source.includes("fcExtraRefreshSelectors(state,suffix!=='Case')"),
    'Views 3/4 still reset case selection on Case change.');
});

test('secondary 3D viewport loads cell point or face associations through the generic frame loader',()=>{
  for(const token of [
    "fvFieldGroups(c,region,null,'any')",'fcLoadSynchronizedData',
    "fcState.fieldStorage=data.storage","storage==='point'","storage==='surface'",
    'fvPointSurfaceColors','fvInternalFaceColors','fvBuildPointSliceGeometry','fvBuildPointIsoSurfaceGeometry',
    '3D difference currently requires cell-associated volume fields'
  ])assert(source.includes(token),'Missing generic association-aware comparison token: '+token);
});

test('interpolated comparison rejects unsafe mesh or association changes instead of fabricating a frame',()=>{
  for(const token of [
    'fcLoadSynchronizedData','fcTimeBracket','fcInterpolateValues',
    'Interpolation unavailable: field association changes between bracketing frames.',
    'Interpolation unavailable because the mesh changes between bracketing frames:',
    'fcMeshesEquivalent(a.mesh,b.mesh)','field sizes differ between bracketing frames',
    'fcLoadSynchronizedVectors','vector-mesh-','vector-bracket-size-mismatch'
  ])assert(source.includes(token),'Missing safe interpolation token: '+token);
});

test('comparison UI exposes time badges on every viewport, generalized differences and A/B swapping',()=>{
  for(const token of [
    'fcPrimaryTimeBadge','fcCompareTimeBadge',"fcExtra'+id+'TimeBadge",'fcTimeBadge',
    'Interpolated between frames','fcDifferenceMode','Signed A − B','Absolute |A − B|','Percent of A',
    'fcPercentEpsilon','fcSwapCases','fcSwapPrimaryCompare','swapPrimaryCompare:fcSwapPrimaryCompare',
    'fcCopyAToB','fcCopyPrimarySettingsToCompare','copyPrimarySettingsToCompare:fcCopyPrimarySettingsToCompare',
    "mode==='percent'","mode==='absolute'"
  ])assert(source.includes(token),'Missing advanced comparison UI token: '+token);
});

test('3D comparison can add synchronized views three and four',()=>{
  for(const token of [
    'FC_MAX_TOTAL_VIEWS=4','fcExtraViews','fcExtraAdd','+ Add 3D view',
    'fcExtraRefreshFrame','fcExtraRender','fcRefreshExtras','repeat(2,minmax(0,1fr))'
  ])assert(source.includes(token),'Missing multi-view token: '+token);
});

test('Granada A-D comparison fits two panels without any imposed internal scrollbar',()=>{
  const styles=source.slice(source.indexOf('style.textContent='),source.indexOf('document.head.appendChild(style)'));
  assert(styles.includes('.fieldViewPanel.fcCompareMode .fcViewGrid{grid-template-columns:repeat(2,minmax(0,1fr));overflow-x:clip;min-width:0;max-width:100%'),
    'Both actual OpenFOAM canvases must fit the available width instead of overflowing at 350px each');
  assert(styles.includes('.fieldViewPanel.fcCompareMode .fcComposedViewport{display:flex;flex-direction:column'),
    'Original A/B/C/D viewport captions must have independent flex stacking instead of nested subgrid collisions');
  assert(!styles.includes('grid-template-rows:subgrid'),
    'Native WebView2 must not overlap the B source label and metric bounds using subgrid');
  assert(source.includes('function fcAlignViewToolbarHeights(){') &&
    source.includes("bar.style.minHeight=height+'px'"),
    'The actual adjacent A/B and C/D toolbar geometry must align without clipping or independent scrollbars');
  assert(styles.includes('.fcViewToolbar{display:flex;align-items:center;align-content:flex-start;flex-wrap:wrap;gap:8px;min-width:0;height:auto;min-height:0;max-height:none;overflow:visible'),
    'No scrollbars or clipped controls may be added inside viewport toolbars');
  assert(!styles.includes('overflow-x:auto;overscroll-behavior-x:contain'),
    'Remove the horizontal scroll strip added by the prior Granada');
  assert(!styles.includes('scrollbar-gutter:stable'),
    'There is no reason to reserve white scrollbar gutters inside scientific viewports');
  assert(!styles.includes('grid-template-columns:1fr}.fcComposedViewport'),
    'Do not stack B below A at the historic 980px breakpoint');
  const toolbar=source.slice(source.indexOf('function fcAddViewportToolbar('),
    source.indexOf('// Independent multi-region GPU scenes',source.indexOf('function fcAddViewportToolbar(')));
  assert(toolbar.includes('fcQuickCase')&&toolbar.includes('data-fc-bind="Case"'),
    'Each A/B/C/D pane must expose its own real case selector without opening another panel');
  assert(toolbar.includes('class="fcViewSourceDetails"><summary>'),
    'Advanced property/region/component settings must be available but initially collapsed');
  assert(!toolbar.includes('class="fcViewSourceDetails" open><summary>'),
    'Full four-field source editor must not cover the 3D scene by default');
  const regionOpen=source.slice(source.indexOf('function fcPhysicalMenuExpanded('),
    source.indexOf('function fcApplyPhysicalPalette('));
  assert(regionOpen.includes("return holder.dataset.fcRegionsExpanded==='true'"),
    'Metal/mold controls may expand only after a user chooses to open them');
  assert(!regionOpen.includes('count>1'),
    'Two physical regions must not trigger automatically expanded duplicate controls');
  assert(styles.includes('.fcViewSourceDetails>summary{')&&
    styles.includes('overflow-wrap:anywhere;white-space:normal'),
    'Long source names should wrap rather than overflow horizontally');
  for(const token of ['.fcViewTimeControls button{flex:0 0 36px;min-height:36px;min-width:36px',
    '.fcViewCopyFrom select{box-sizing:border-box;min-width:0;max-width:100%;width:100%;height:36px',
    '.fcViewportCameraChoices button,.fcViewportProjectionChoices button{cursor:pointer;min-height:36px'])
    assert(styles.includes(token),'Readable original source controls required: '+token);
});

test('Field F2 native size grip creates a fourth viewport child, never a three-track subgrid',()=>{
  const f2=fs.readFileSync(path.join(root,'src','FoamLensDesktop','frontend',
    'v24-field-f2-viewport-layout.js'),'utf8');
  assert(f2.includes("scene.insertAdjacentElement('afterend',grip)"),
    'The native F2 resize grip is physically inserted between the scene and caption');
  assert(source.includes('viewport.append(scene,caption)'),
    'Original scene and caption must retain their own real DOM nodes');
  const css=source.slice(source.indexOf('style.textContent='),source.indexOf('document.head.appendChild(style)'));
  assert(!css.includes('grid-template-rows:subgrid'),
    'A hardcoded 3-row subgrid is invalid once native F2 inserts its fourth child');
  assert(css.includes('.fieldViewPanel.fcCompareMode .fcComposedViewport{display:flex;flex-direction:column'),
    'Source toolbar, GPU scene, native F2 grip and caption must stack without overlap');
});

test('actual A/B and C/D toolbar rows align after native F2 Size grip and Δ insertion',()=>{
  const start=source.indexOf('function fcAlignViewToolbarHeights(){');
  const end=source.indexOf('function fcSyncToolbars(){',start);
  assert(start>=0&&end>start,'Source-backed real viewport aligner missing');
  const views=[['A',100,135],['B',100,218],['C',950,205],['D',950,175],['Δ',1900,84]]
    .map(([name,top,height])=>{
      const bar={style:{minHeight:''},getBoundingClientRect:()=>({height})};
      return{name,top,bar,classList:{contains:()=>false},
        getBoundingClientRect:()=>({top}),
        querySelector:()=>bar};
    });
  const grid={querySelectorAll:()=>views};
  const real=new Function('document','getComputedStyle',
    source.slice(start,end)+';return fcAlignViewToolbarHeights')(
      {getElementById:()=>grid},()=>({display:'flex'}));
  real();
  assert.deepStrictEqual(views.map(view=>view.bar.style.minHeight),
    ['218px','218px','205px','205px','84px'],
    'Native A/B and C/D canvases must start aligned; Δ is not paired with C');
  assert(source.includes("const difference=grid.querySelector('#fcDifferenceViewport');if(difference)grid.appendChild(difference)"),
    'The derived difference viewport cannot be inserted between source C and D');
});

test('Granada screenshot: physical selects and caption labels remain legible without clipping',()=>{
  const styles=source.slice(source.indexOf('style.textContent='),source.indexOf('document.head.appendChild(style)'));
  assert(styles.includes('.fcPhysicalRegionRow select{box-sizing:border-box;display:block;min-width:0;max-width:100%;width:100%;height:auto;min-height:44px'),
    'metal/mold field, component and palette controls must not have the old 30px clipped height');
  assert(!styles.includes('.fcPhysicalRegionRow select{min-width:0;width:100%;height:30px}'),
    'Old native select CSS with clipped option baselines must never return');
  assert(styles.includes('.fcPhysicalRegionRow{min-width:0;grid-template-columns:repeat(2,minmax(0,1fr))'),
    'Even at two real scenes per row, the inspector controls must fit their parent pane');
  assert(styles.includes('#fcViewGrid .fcViewportCaption > .fcViewLabel{position:static!important;display:block!important'),
    'B real case/field/time title must not position itself over the measurement dimensions');
  assert(styles.includes('white-space:normal!important;overflow-wrap:anywhere;word-break:break-word;text-shadow:none!important'),
    'Long case/source identifiers must wrap inside their own viewport without duplicate text shadows');
  assert(styles.includes('.fcStatsTitle{font-size:12px;line-height:1.5;font-weight:700'),
    'Statistics title must have a reliable readable line box');
  assert(styles.includes('word-break:break-word;white-space:normal;text-shadow:none'),
    'Long stats field names cannot bleed horizontally out of their card');
  assert(source.includes("bar.addEventListener('toggle',()=>requestAnimationFrame(fcAlignViewToolbarHeights),true)"),
    'When metal/mold is manually expanded, partner GPU canvas must remain aligned');
});
test('multi-view comparison exposes descriptors and independent fixed ranges for video',()=>{
  for(const token of ['fcVideoDescriptors','fcSetVideoRanges','getVideoDescriptors:fcVideoDescriptors','setVideoRanges:fcSetVideoRanges','videoRangeOverride'])
    assert(source.includes(token),'Missing multi-view video token: '+token);
});

test('synchronized View 2 follows the shared vector resolution and glyph-size controls',()=>{
  for(const token of [
    "fvVectorGlyphTarget(mesh)","fvVectorGlyphScale()","fvVectorResolution","fvVectorScale"
  ])assert(source.includes(token),'Missing synchronized vector-resolution token: '+token);
  assert(!source.includes('fvBuildVectorGlyphBuffers(mesh,vectors,280)'),
    'Synchronized View 2 still hard-codes 280 glyphs.');
});

test('each synchronized 3D viewport owns an independent scientific legend',()=>{
  for(const token of [
    'fcLegendMarkup','fcUpdateViewportLegend','fcLegend',
    'id="fcExtra\'+id+\'Legend"',"fcExtra'+state.id+'Legend",
    'fcLegendTitle','fcLegendBar','fcLegendTicks','fcLegendDelta',
    "fcUpdateViewportLegend('fcLegend',field,component,data.parsed,shared,fcVisualFor(fcState,'fcView2').palette)"
  ])assert(source.includes(token),'Missing per-viewport legend token: '+token);
  assert(source.includes('second.innerHTML=\'<canvas id="fcCanvas"'),
    'View 2 canvas markup is missing.');
  assert(source.includes('id="fcLegend"'),
    'View 2 has no independent legend container.');
});

test('every synchronized 3D viewport supports linked or independent cameras',()=>{
  for(const token of [
    'fcDriveSharedCamera','dataset.fcSharedCamera',
    "canvas.addEventListener('pointerdown'","canvas.addEventListener('pointermove'",
    "canvas.addEventListener('wheel'","canvas.addEventListener('dblclick'",
    'fcLinkCameras','fcCamerasLinked','fcCameraFor','fcCloneCamera',
    'fcResyncCameras','fcFitAllCameras','camera:null,visual:null',
    "fcDriveSharedCamera(compareCanvas,fcState","fcDriveSharedCamera(extraCanvas,state"
  ])assert(source.includes(token),'Missing linked/independent camera token: '+token);
});

test('comparison view visual synchronization can be disabled without losing independent legends',()=>{
  for(const token of [
    'fcSyncVisuals','fcVisualsSynced','fcVisualFor',
    'fcView2Palette','fcView2Opacity','fcView2Surface','fcView2Edges',
    'fcView2Slice','fcView2Iso','fcView2Vectors','fcView2Streamlines',
    "if(!fcVisualsSynced())","fcExtra'+id+'Palette","fcExtra'+id+'Opacity",
    "fcExtra'+id+'Surface","fcExtra'+id+'Edges","fcExtra'+id+'Slice","fcExtra'+id+'Iso"
  ])assert(source.includes(token),'Missing per-viewport visual-independence token: '+token);
});

test('each 3D viewport keeps its own Probe selection and statistics table',()=>{
  for(const token of [
    'probe:null','fcInstallViewProbe','fcPickView','fcProbeMarker',
    'fcStatsGrid','fcStatsCard','fcStatsMarkup','fcUpdateStatsGrid',
    "fcUi('Selected','Seleccionado')","fcState.probe=hit","state.probe=hit",
    'window.FoamLensFieldProbe?.getLast?.()','ProbeMarker'
  ])assert(source.includes(token),'Missing per-view Probe/statistics token: '+token);
  assert(source.includes("document.getElementById('fvStats')?.classList.toggle('hidden',fcState.enabled)"),'Legacy single-view statistics are not replaced by per-view tables during comparison.');
});

test('compare badges distinguish unresolved physical frames from real exact, nearest and interpolated times',()=>{
  const start=source.indexOf('function fcSyncText(sync){'),stop=source.indexOf('const fcState=',start);
  assert(start>0&&stop>start,'Source-owned temporal badge handler must exist');
  const actual=source.slice(start,stop);
  const english=new Function('fcUi','fcFmt',core+actual+';return fcSyncText;')((en,es)=>en,String);
  const spanish=new Function('fcUi','fcFmt',core+actual+';return fcSyncText;')((en,es)=>es,String);
  const noExact=api.fcResolveTime([0,1],0.25,'exact');
  const outOfRange=api.fcResolveTime([0,1],2,'interpolate');
  assert.equal(noExact.ok,false);assert.equal(outOfRange.ok,false);
  assert.equal(english(null),'—');
  assert.equal(english(noExact),'Not synchronized');
  assert.equal(spanish(outOfRange),'Sin sincronizar');
  assert.equal(english({ok:true,time:null,exact:true}),'Not synchronized');
  assert.equal(english({ok:true,time:0.5,interpolated:true,lowerTime:null,upperTime:1}),'Not synchronized');
  assert.equal(english(api.fcResolveTime([0,1],0,'exact')),'Exact');
  assert(english(api.fcResolveTime([0,1],0.6,'nearest')).startsWith('Nearest'));
  assert(english(api.fcResolveTime([0,1],0.25,'interpolate')).startsWith('Interpolated'));
});

test('atomic staged multiregion source frames never clear a visible viewport during I/O',()=>{
  const start=source.indexOf('async function fcPhysicalLoad(state,c,primary,time,redraw){');
  const end=source.indexOf('function fcPhysicalRenderLayers(',start);
  assert(start>=0&&end>start,'Original secondary-region frame loader missing');
  const loader=source.slice(start,end);
  assert(loader.includes('const nextLayers=new Map(),nextErrors=new Map()'),
    'Secondary regions must stage the complete next physical frame');
  assert(loader.includes('if(!current()){discard();return}'),
    'Superseded original OpenFOAM reads must discard private GPU resources');
  assert(loader.includes('scene.layers=nextLayers;scene.errors=nextErrors;'),
    'Region buffers and errors must be committed together');
  assert(loader.indexOf('scene.layers=nextLayers')>loader.indexOf('await fvLoadFrameData('),
    'Visible regions may not be replaced before real field reads resolve');
  assert(!loader.includes('scene.layers.clear()'),
    'Never blank the visible 3D regions at the beginning of an asynchronous timestep');
  assert(!loader.includes('scene.layers.set(region,layer);redraw()'),
    'Never render incomplete successive metal/mold regions');
  assert.equal((loader.match(/\bredraw\(\)/g)||[]).length,1,
    'One complete physical snapshot should trigger one redraw');
  const renderStart=source.indexOf('function fcRender(exportSize=null){');
  assert(renderStart>0,'Original View B renderer missing');
  assert(source.slice(renderStart,renderStart+200).includes('fcState._fcFrameHold||fcState._fcGroupHold'),
    'Linked playback must preserve the last complete B canvas while loading');
});

test('View B vector source follows its own original case and rejects ambiguous cell vectors',()=>{
  const begin=source.indexOf('function fcVectorFor(c,region,name){'),
    end=source.indexOf('// A C/D frame',begin);
  assert(begin>0&&end>begin,'Original View B vector source owner must remain discoverable');
  const caseA={id:'A'},caseB={id:'B'},caseEmpty={id:'empty'};
  const groups={A:[{name:'U',kind:'vector',storage:'volume'}],
    B:[{name:'W',kind:'vector',storage:'volume'},{name:'Q',kind:'vector',storage:'volume'}],
    empty:[]};
  const select={value:'',disabled:false,innerHTML:''};
  const primary={value:'U'},nodes={fcVector:select,fvVector:primary};
  const sourceCode=source.slice(begin,end)+';return {fcVectorFor,fcRefreshVectorSource}';
  const api=new Function('fvFieldGroups','document','fcUi','fcEsc','fcExtraSetOptionMarkup',sourceCode)(
    c=>groups[c?.id]||[],
    {getElementById:id=>nodes[id]||null},en=>en,String,
    (node,markup)=>{node.innerHTML=markup;
      const values=[...markup.matchAll(/<option value="([^"]*)"/g)].map(m=>m[1]);
      if(!values.includes(node.value))node.value=values[0]||''
    });
  api.fcRefreshVectorSource(caseB,'metal');
  assert.equal(select.value,'W','B must pick its own case vector when A U does not exist');
  assert.equal(primary.value,'U','B source selection must not modify A');
  groups.B.splice(1,0,{name:'U',kind:'vector',storage:'volume'});
  select.value='';api.fcRefreshVectorSource(caseB,'metal');
  assert.equal(select.value,'W','Source B must not inherit A preferred U even if U exists in B');
  groups.B.splice(1,1);
  select.value='Q';api.fcRefreshVectorSource(caseB,'metal');
  assert.equal(select.value,'Q','B own vector choice survives refresh and frame update');
  assert.equal(api.fcVectorFor(caseB,'metal','Q'),groups.B[1]);
  groups.B.push({...groups.B[0]});
  api.fcRefreshVectorSource(caseB,'metal');
  assert.equal(select.value,'Q','Ambiguous W must not displace valid independent Q');
  assert.strictEqual(api.fcVectorFor(caseB,'metal','W'),null,
    'Duplicate original cell vector arrays are not first-wins');
  api.fcRefreshVectorSource(caseEmpty,'metal');
  assert.equal(select.disabled,true,'No vector source must be a disabled, honest control');
  assert.equal(select.value,'');
  api.fcRefreshVectorSource(caseA,'metal');
  assert.equal(select.value,'U','B can explicitly choose U when it exists in its own case');
  const loader=source.slice(source.indexOf('async function fcUpdateVectors('),
    source.indexOf('function fcSameQuantity('));
  assert(loader.includes("document.getElementById('fcVector')?.value"),
    'View B arrows and streamlines must NOT read A fvVector source');
  assert(loader.includes('vectorRequest!==fcState.vectorLoadSeq'),
    'Out-of-order vector responses on one physical timestep must be discarded');
  assert(source.includes('id="fcVector"')&&source.includes("getElementById('fcVector').addEventListener('change'"),
    'The original field comparison workspace must expose and wire the B selector');
});
test('original Field A/B vector converter refuses null, booleans, gaps and nonfinite components',()=>{
  const fieldSource=fs.readFileSync(path.join(root,'src','FoamLensDesktop','frontend','v14-field-view.js'),'utf8');
  const begin=fieldSource.indexOf('function fvVectorPhysicalComponent('),
    end=fieldSource.indexOf('function fvBuildLineBuffers(',begin);
  assert(begin>0&&end>begin,'Real original vector parser must expose its strict owner');
  const vectors=new Function(fieldSource.slice(begin,end)+';return fvVectorArray')();
  const make=uniformValue=>({supported:true,kind:'vector',uniform:true,uniformValue});
  assert.deepStrictEqual(vectors(make([0,0,0]),2),[[0,0,0],[0,0,0]],
    'A measured U=(0,0,0) is valid and must not be omitted');
  assert.deepStrictEqual(vectors(make(['1e-2','-.5','3']),1),[[.01,-.5,3]]);
  assert.deepStrictEqual(vectors(make(new Float64Array([1,2,3])),1),[[1,2,3]],
    'Native typed vector components remain supported');
  assert.strictEqual(vectors({supported:true,kind:'vector',values:['123']},1),null,
    'A scalar string cannot be treated as a three-component vector');
  assert.deepStrictEqual(vectors({supported:true,kind:'vector',
    values:[new Float64Array([4,5,6])]},1),[[4,5,6]]);
  for(const gap of [null,undefined,false,true,'','   ',NaN,Infinity,-Infinity,{},'Infinity','0x20']){
    assert.strictEqual(vectors(make([gap,0,1]),1),null,
      'Missing or non-decimal original vector component cannot become physical 0: '+String(gap));
    assert.strictEqual(vectors({supported:true,kind:'vector',uniform:false,
      values:[[0,gap,1]]},1),null,
      'Nonuniform original vector component cannot become 0: '+String(gap))
  }
  assert.deepStrictEqual(vectors({supported:true,kind:'vector',values:[[0,1,2]]},1),[[0,1,2]]);
  assert.strictEqual(vectors(make([1,2]),2),null,
    'Incomplete uniform vector is not an original three-dimensional velocity');
  assert.strictEqual(vectors(make([1,2,3]),-1),null,
    'Impossible negative cell inventory may not allocate repeated vectors');
});
async function testSynchronizedVectorInterpolationIntegrity(){
  const begin=source.indexOf('async function fcLoadSynchronizedVectors('),
    end=source.indexOf('async function fcUpdateVectors(',begin);
  assert(begin>0&&end>begin,'Original B interpolated-vector owner must exist');
  let weight=.5,parts={0:[[1,1,1]],1:[[3,3,3]]};
  const physical=raw=>{
    if(typeof raw==='number')return Number.isFinite(raw)?raw:NaN;
    if(typeof raw!=='string'||!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw.trim()))return NaN;
    const n=Number(raw);return Number.isFinite(n)?n:NaN;
  };
  const load=new Function('fcMode','fcResolveTime','fcLoadVectorAtTime','fcPhysicalNumber',
    source.slice(begin,end)+';return fcLoadSynchronizedVectors;')(
    ()=> 'interpolate',
    ()=>({ok:true,interpolated:true,lowerTime:0,upperTime:1,weight}),
    async(c,g,r,t)=>({ok:true,vectors:parts[t]}),
    physical);
  const valid=await load({}, {times:[0,1]},'metal',.5,{cellCount:1});
  assert(valid.ok);assert.deepStrictEqual(valid.vectors,[[2,2,2]]);
  for(const invalid of [null,NaN,Infinity,-.1,1.1,'']){
    weight=invalid;
    assert.equal((await load({}, {times:[0,1]},'metal',.5,{cellCount:1})).ok,false,
      'An unknown or out-of-bracket interpolation weight may not become 0');
  }
  weight=.5;
  for(const bad of [null,undefined,NaN,false,'']){
    parts[0]=[[bad,1,1]];
    const invalid=await load({}, {times:[0,1]},'metal',.5,{cellCount:1});
    assert.equal(invalid.ok,false,'Vector interpolation must fail on missing physical component');
    assert.equal(invalid.reason,'vector-component-unavailable')
  }
  parts={0:[[1e308,0,0]],1:[[-1e308,0,0]]};
  const overflow=await load({}, {times:[0,1]},'metal',.5,{cellCount:1});
  assert.equal(overflow.ok,false,'Overflow must not produce Infinity velocity');
  assert.equal(overflow.reason,'vector-interpolation-overflow');
}
testSynchronizedVectorInterpolationIntegrity()
  .then(()=>console.log('Original vector interpolation physical-value integrity PASS'))
  .catch(error=>{console.error(error);process.exitCode=1});


test('original C/D vector rendering and source selectors belong to independent viewports',()=>{
 const extra=source.slice(source.indexOf('function fcExtraAdd(){'),
   source.indexOf('// Granada Field G6:',source.indexOf('function fcExtraAdd(){')));
 const render=source.slice(source.indexOf('function fcExtraRender('),
   source.indexOf('function fcExtraUpload(',source.indexOf('function fcExtraRender(')));
 const refresh=source.slice(source.indexOf('function fcExtraRefreshSelectors('),
   source.indexOf('function fcExtraVectorVisibility(',source.indexOf('function fcExtraRefreshSelectors(')));
 const frame=source.slice(source.indexOf('async function fcExtraRefreshFrame('),
   source.indexOf('async function fcRefreshExtras('));
 assert(extra.includes("id+'Vector\"")&&extra.includes("id+'Vectors\"")&&extra.includes("id+'Streamlines\""),
  'C/D must expose their own case-bound vector source and independent overlay toggles');
 assert(extra.includes("fcExtraDom(id,'Vector').addEventListener('change'"),
  'C/D vector source selection must trigger its own active load');
 assert(refresh.includes("fcRefreshVectorSource(selected,regionSel.value||'','fcExtra'+state.id+'Vector')"),
  'C/D source selectors must refresh from original selected case and region');
 assert(render.includes("if(visual.vectors)fvBindDraw(r,r.vectorPos"),
  'C/D actual WebGL renderer must draw glyphs, not merely fill nonexistent buffers');
 assert(render.includes("if(visual.streamlines)fvBindDraw(r,r.linePos"),
  'C/D actual WebGL renderer must draw streamlines');
 assert(frame.includes("await fcExtraUpdateVectors(state,target,seq);if(seq!==state.seq)return;"),
  'C/D atomic measured frame must include selected vector overlay before visible commit');
});
test('original independent B/C/D vector density, seeds and contextual controls never read A settings',()=>{
 const start=source.indexOf('function fcVectorPatchChoices('),end=source.indexOf('function fcSyncVisualUi(',start);
 assert(start>0&&end>start,'Real shared vector owner function missing');
 const opts={
   fvVectorResolution:'2400',fvVectorScale:'3',fvSeedAxis:'x',fvSeedCount:'100',
   fvSeedMode:'patch',fvSeedPatch:'wall',fvStreamDirection:'backward',
   fcView2VectorResolution:'150',fcView2VectorScale:'1.7',
   fcView2VectorLengthMode:'normalized',fcView2SeedMode:'line',
   fcView2SeedAxis:'y',fcView2SeedCount:'7',fcView2StreamDirection:'forward',
   fcExtra3VectorResolution:'600',fcExtra3VectorScale:'0.6',fcExtra3SeedAxis:'z',
   fcExtra3SeedCount:'33',fcExtra3SeedMode:'box',fcExtra3StreamDirection:'both'
 };
 const node={};for(const [id,value] of Object.entries(opts))node[id]={value};
 const toggles={},makeNode=id=>({hidden:true,classList:{toggle:(cls,hide)=>{toggles[id]=hide}}});
 for(const id of ['fcVectorRow','fcView2VectorSettings','fcExtra3VectorRow','fcExtra3VectorSettings'])node[id]=makeNode(id);
 let linked=false,visual={vectors:true,streamlines:false};
 const doc={getElementById:id=>node[id]||null};
 const o=new Function('document','fcVisualsSynced','fvAdaptiveVectorGlyphTarget',
  'fvVectorGlyphTarget','fvVectorGlyphScale','fvVectorLengthMode','fvVectorRoi','fcUi','fcVisualFor',
  source.slice(start,end)+';return {style:fcVectorSettings,markup:fcVectorSettingsMarkup,context:fcVectorControlVisibility}')(
    doc,()=>linked,()=>280,()=>2400,()=>3,()=> 'magnitude',()=>({enabled:true}),en=>en,()=>visual);
 const mesh={boundsMin:[0,0,0],boundsMax:[2,2,2],cellCount:500};
 const b=o.style('fcView2',mesh),c=o.style('fcExtra3',mesh);
 assert.equal(b.target,150);assert.equal(c.target,600);
 assert.equal(b.scale,1.7);assert.equal(c.scale,.6);
 assert.equal(b.lengthMode,'normalized');assert.equal(c.lengthMode,'magnitude');
 assert.equal(b.axis,'y');assert.equal(c.axis,'z');
 assert.equal(b.mode,'line');assert.equal(c.mode,'box');
 assert.equal(b.count,7);assert.equal(c.count,33);
 assert.equal(b.direction,'forward');assert.equal(c.direction,'both');
 assert.equal(b.roi,null);assert.equal(c.roi,null);
 assert(!o.markup('fcExtra3').includes('fvSeedAxis'), 'C/D HTML must not bind A seed axis');
 assert(o.markup('fcExtra3').includes('id="fcExtra3SeedAxis"'));
 assert(o.markup('fcView2').includes('id="fcView2VectorResolution"'));
 o.context({},'fcView2');o.context({},'fcExtra3');
 assert.equal(node.fcVectorRow.hidden,false);assert.equal(node.fcExtra3VectorRow.hidden,false);
 assert.equal(node.fcView2VectorSettings.hidden,false);assert.equal(node.fcExtra3VectorSettings.hidden,false);
 visual={vectors:false,streamlines:false};
 o.context({},'fcView2');o.context({},'fcExtra3');
 assert.equal(node.fcVectorRow.hidden,true);assert.equal(node.fcExtra3VectorSettings.hidden,true);
 // Only the intentional Link visual settings switch may use A controls.
 linked=true;visual={vectors:true,streamlines:true};
 const syncB=o.style('fcView2',mesh),syncC=o.style('fcExtra3',mesh);
 assert.equal(syncB.target,2400);assert.equal(syncC.target,2400);
 assert.equal(syncB.count,100);assert.equal(syncC.mode,'patch');
 assert.equal(syncB.axis,'x');assert.equal(syncB.roi.enabled,true);
 o.context({},'fcView2');assert.equal(node.fcView2VectorSettings.hidden,true);
 assert.equal(node.fcVectorRow.hidden,false);
 linked=false;node.fcView2SeedCount.value='999999';node.fcView2VectorScale.value='NaN';
 const invalid=o.style('fcView2',mesh);
 assert.equal(invalid.count,400,'Excess original seed count must not cause unbounded integration');
 assert.equal(invalid.scale,1,'Invalid numeric UI must not poison glyph geometry');
 assert(source.includes("fcVectorSettings('fcView2',mesh)")&&source.includes("fcVectorSettings('fcExtra'+state.id,mesh)"),
  'Real renderers must use own viewport settings, not merely show decorative controls');
 assert(source.includes("fcVectorSettingsMarkup('fcView2')")&&source.includes("fcVectorSettingsMarkup('fcExtra'+id)"),
  'Both original viewport UI constructors must install own controls');
});

test('original B/C/D native boundary patch mode rejects stale source and processor-only patches',()=>{
 const start=source.indexOf('function fcVectorPatchChoices('),
  end=source.indexOf('function fcSyncVisualUi(',start);
 assert(start>=0&&end>start);
 const select={value:'',innerHTML:'',disabled:false,
   insertAdjacentHTML(position,html){this.innerHTML=html+this.innerHTML}},
   mode={value:'patch'};
 const nodes={fcExtra3SeedPatch:select,fcExtra3SeedMode:mode};
 const api=new Function('document','fcVisualsSynced','fvIsProcessorPatch',
   'fcUi','fcEsc',
   source.slice(start,end)+';return {settings:fcVectorSettings,patches:fcVectorPatchChoices}')(
    {getElementById:id=>nodes[id]||null},()=>false,
    p=>p.type==='processor',en=>en,x=>String(x).replaceAll('&','&amp;'));
 const mesh=names=>({boundsMin:[0,0,0],boundsMax:[1,1,1],
   boundaryPatches:names.map(name=>({name,type:name==='processor0'?'processor':'wall'}))});
 const first=mesh(['wall','inlet','processor0']);
 const a=api.settings('fcExtra3',first);
 assert.equal(a.mode,'patch');assert.equal(a.patch,'wall');
 assert(!select.innerHTML.includes('processor0'));
 select.value='inlet';const b=api.settings('fcExtra3',first);
 assert.equal(b.patch,'inlet');
 const replacement=mesh(['outlet','processor0']);
 assert.throws(()=>api.settings('fcExtra3',replacement),/Select an original boundary patch/,
   'Disappeared inlet may not silently turn into outlet on C/D source switch');
 assert.equal(select.value,'');
 select.value='outlet';assert.equal(api.settings('fcExtra3',replacement).patch,'outlet');
 assert.throws(()=>api.settings('fcExtra3',mesh(['processor0'])),/Select an original boundary patch/,
   'A processor partition is not an original physical seeding boundary');
 assert.equal(select.disabled,true);
 assert(source.includes('fvStreamlineSeeds(mesh,{mode:seedMode,axis,count,position,patch})'),
   'Real C/D streamline renderer must consume its selected native patch');
});
async function testOriginalIndependentExtraVectorRace(){
  const clockStart=source.indexOf('function fcVectorClockForView('),
    clockEnd=source.indexOf('function fcRefreshVectorSource(',clockStart);
  assert(clockStart>0&&clockEnd>clockStart,'Original shared physical-time vector contract missing');
  const clockSource=source.slice(clockStart,clockEnd);
  const physicalNumber=value=>typeof value==='number'&&Number.isFinite(value)?value:NaN;
 const styleSource=source.slice(source.indexOf('function fcVectorPatchChoices('),source.indexOf('function fcSyncVisualUi(',source.indexOf('function fcVectorPatchChoices(')));
 const begin=source.indexOf('function fcExtraVectorVisibility('),
   end=source.indexOf('function fcExtraInvalidateFrame(',begin);
 assert(begin>=0&&end>begin,'Source-owned C/D vector streamlines pipeline missing');
 let hashBuilds=0;
 const events=[],pending=new Map(),nodes={
   fcExtra3Vector:{value:'W'},fcExtra3VectorRow:{hidden:true},
   fcExtra4Vector:{value:'V'},fcExtra4VectorRow:{hidden:true}
 };
 const states=[3,4].map(id=>({id,seq:20,vectorLoadSeq:0,sync:{ok:true,time:20,interpolated:false},
   mesh:{cellCount:1,boundsMin:[0,0,0],boundsMax:[1,1,1],cellCenters:[0,0,0]},
   renderer:{gl:{DYNAMIC_DRAW:1},vectorCount:0,lineCount:0},
   spatialHash:{},streamlines:[]}));
 let visual={vectors:true,streamlines:false};
 const load=new Function('fcPhysicalNumber','fcVisualsSynced','fcExtraDom','fcVisualFor','fcExtraRender','fcExtraCase',
   'fcExtraRegion','fcVectorFor','fcLoadSynchronizedVectors','fcMode','fcUi',
   'document','fvVectorGlyphTarget','fvVectorGlyphScale','fvVectorLengthMode',
   'fvVectorRoi','fvBuildVectorGlyphBuffers','fvUploadBuffer','fvStreamlineSeeds',
   'fvCreateMeshVectorSampler','fvCombineStreamline','fvPointInMesh',
   'fvFiniteRange','fvBuildLineBuffers','fvBuildSpatialHash',
   clockSource+styleSource+source.slice(begin,end)+';return fcExtraUpdateVectors')(
     physicalNumber,()=>true,(id,suffix)=>nodes['fcExtra'+id+suffix],()=>visual,
     state=>events.push(['draw',state.id,state.vectorSource]),
     state=>({id:'case'+state.id}),
     state=>state.id===3?'metal':'mold',
     (c,region,name)=>({name,region}),
     (c,g,r)=>new Promise(resolve=>pending.set(c.id+':'+g.name,resolve)),
     ()=>'exact',(en)=>en,{getElementById:id=>nodes[id]||null},
     ()=>1,()=>1,()=>'magnitude',()=>null,
     (m,v)=>{if(v[0][0]===-123)throw Error('invalid glyph geometry');return{positions:[v[0][0],0,0],colors:[0,0,0]}},
     (renderer,key,data)=>events.push(['upload',renderer,key,[...data]]),
     ()=>[],()=>null,()=>[],()=>true,()=>({valid:false}),
     ()=>({positions:[],colors:[]}),()=>{hashBuilds++;return {originalMeshIndex:hashBuilds}});
 // View C and D must not block one another or borrow A/B fields.
 const c=load(states[0],20,20),d=load(states[1],20,20);
 assert.equal(states[0].vectorPending,true);assert.equal(states[1].vectorPending,true);
 assert(pending.has('case3:W'));assert(pending.has('case4:V'));
 pending.get('case4:V')({ok:true,vectors:[[4,0,0]],sync:{ok:true,time:20}});await d;
 assert.equal(states[1].vectorPending,false);assert.equal(states[0].vectorPending,true);
 nodes.fcExtra3Vector.value='Q';
 const cNew=load(states[0],20,20);
 pending.get('case3:Q')({ok:true,vectors:[[2,0,0]],sync:{ok:true,time:20}});await cNew;
 assert.equal(states[0].vectorPending,false);
 pending.get('case3:W')({ok:true,vectors:[[1,0,0]],sync:{ok:true,time:20}});await c;
 assert.deepStrictEqual(states.map(s=>s.vectorSource),['Q','V']);
 assert.deepStrictEqual(states.map(s=>s.vectorValues[0][0]),[2,4]);
 assert.deepStrictEqual(events.filter(x=>x[0]==='draw').map(x=>x.slice(1)),[[4,'V'],[3,'Q']],
   'A late C original field cannot replace the newer Q on the same physical time');
 assert.equal(nodes.fcExtra3VectorRow.hidden,false);
 assert.equal(hashBuilds,0,'Cell hash must not build for glyph-only C/D vector displays');
 // The mesh hash is a derivative of the ORIGINAL C mesh. Build it lazily
 // for streamlines, reuse it across vector frames, replace on mesh change.
 const dHashBefore=states[1].spatialHash;
 visual={vectors:false,streamlines:true};
 const firstLines=load(states[0],20,20);
 pending.get('case3:Q')({ok:true,vectors:[[2,0,0]],sync:{ok:true,time:20}});
 await firstLines;
 assert.equal(hashBuilds,1,'First C streamline owns exactly one spatial index');
 const again=load(states[0],20,20);
 pending.get('case3:Q')({ok:true,vectors:[[3,0,0]],sync:{ok:true,time:20}});
 await again;
 assert.equal(hashBuilds,1,'C must reuse original mesh index on unchanged physical mesh');
 states[0].mesh={cellCount:1,boundsMin:[0,0,0],boundsMax:[2,2,2],cellCenters:[0,0,0]};
 const newMesh=load(states[0],20,20);
 pending.get('case3:Q')({ok:true,vectors:[[4,0,0]],sync:{ok:true,time:20}});
 await newMesh;
 assert.equal(hashBuilds,2,'Different OpenFOAM mesh requires a distinct streamline index');
 assert.equal(states[1].spatialHash,dHashBefore,'D must never borrow C streamline spatial index');
 visual={vectors:false,streamlines:false};
 await load(states[0],20,20);
 assert.equal(states[0].renderer.vectorCount,0);
 assert.equal(states[0].renderer.lineCount,0);
 assert.equal(states[0].vectorValues,null);
 assert.equal(nodes.fcExtra3VectorRow.hidden,true,
   'C controls must stay contextual when vector overlays are inactive');
 // A malformed OPTIONAL derived vector may not erase a correctly loaded scalar
 // field (or its physical time) from C/D: the renderer remains exportable.
 visual={vectors:true,streamlines:false};
 const scalarMesh=states[0].mesh;states[0].fieldValues=[273.15];states[0].time=20;
 const badOverlay=load(states[0],20,20);
 pending.get('case3:Q')({ok:true,vectors:[[-123,0,0]],sync:{ok:true,time:20}});
 await badOverlay;
 assert.equal(states[0].mesh,scalarMesh);
 assert.deepStrictEqual(states[0].fieldValues,[273.15]);
 assert.equal(states[0].time,20);
 assert.equal(states[0].renderer.vectorCount,0);
 assert.equal(states[0].renderer.lineCount,0);
 assert(states[0].vectorIssue.includes('invalid glyph geometry'),
   'C must report the unavailable overlay without inventing or clearing scalar physics');
}
testOriginalIndependentExtraVectorRace().then(
  ()=>console.log('Original C/D vector-source independent async race PASS')
).catch(error=>{console.error(error);process.exitCode=1});

console.log('FoamLens 3D difference field regression suite passed: '+passed.length+' checks.');
for(const name of passed)console.log('  ✓ '+name);

assert(source.includes('function fcComposeViewport('),'Multi-view scene/caption ownership missing');
assert(source.includes('.fcStatsCells{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))'),
  'Comparison scientific statistics must be legible in narrow viewports');

async function testRealViewBVectorSourceRace(){
  const clockStart=source.indexOf('function fcVectorClockForView('),
    clockEnd=source.indexOf('function fcRefreshVectorSource(',clockStart);
  assert(clockStart>0&&clockEnd>clockStart,'Original shared physical-time vector contract missing');
  const clockSource=source.slice(clockStart,clockEnd);
  const physicalNumber=value=>typeof value==='number'&&Number.isFinite(value)?value:NaN;
  // Execute the real B source async controller against two independently
  // completing original OpenFOAM vector loads. No clock or mesh data fabricated
  // beyond a minimal fixture; no source array is ever mutated.
  const styleSource=source.slice(source.indexOf('function fcVectorPatchChoices('),source.indexOf('function fcSyncVisualUi(',source.indexOf('function fcVectorPatchChoices(')));
  const begin=source.indexOf('async function fcUpdateVectors('),
    end=source.indexOf('function fcSameQuantity()',begin);
  assert(begin>=0&&end>begin,'Original B vector loader source missing');
  let selected='U',visual={vectors:true,streamlines:false};
  const requested=new Map(),uploads=[],rendered=[];
  const state={seq:7,vectorLoadSeq:0,sync:{ok:true,time:20,interpolated:false},mesh:{cellCount:1},
    renderer:{gl:{DYNAMIC_DRAW:9},vectorCount:0,lineCount:0}};
  const load=new Function('fcPhysicalNumber','fcVisualsSynced','fcState','fcVisualFor','fcCase','fcRegion','document',
    'fcVectorFor','fcLoadSynchronizedVectors','fcMode','fvVectorGlyphTarget',
    'fvVectorGlyphScale','fvVectorLengthMode','fvVectorRoi',
    'fvBuildVectorGlyphBuffers','fvUploadBuffer','fcRender','fcUi',
    clockSource+styleSource+source.slice(begin,end)+';return fcUpdateVectors')(
      physicalNumber,()=>true,state,()=>visual,()=>({id:'B3'}),()=> 'metal',
      {getElementById:id=>id==='fcVector'?{value:selected}:null},
      (c,region,name)=>({name}),
      (c,group)=>new Promise(resolve=>requested.set(group.name,resolve)),
      ()=> 'exact',()=>1,()=>1,()=> 'magnitude',()=>null,
      (mesh,vectors)=>{if(vectors[0][0]===-123)throw Error('invalid glyph geometry');return{positions:[vectors[0][0],0,0],colors:[0,0,0]}},
      (r,key,data)=>uploads.push({key,data:[...data]}),
      ()=>rendered.push(state.vectorSource),en=>en);
  const oldRequest=load(20,7);
  assert.equal(state.vectorPending,true);
  selected='W';
  const newRequest=load(20,7);
  requested.get('W')({ok:true,vectors:[[2,0,0]],sync:{ok:true,time:20}});
  await newRequest;
  assert.equal(state.vectorPending,false);
  requested.get('U')({ok:true,vectors:[[1,0,0]],sync:{ok:true,time:20}});
  await oldRequest;
  assert.equal(state.vectorPending,false,'Late B response may not reopen or close newer request');
  assert.equal(state.vectorSource,'W',
    'Late U from the same time cannot overwrite newly selected B vector W');
  assert.deepStrictEqual(state.vectorValues,[[2,0,0]]);
  assert.deepStrictEqual(rendered,['W']);
  assert.deepStrictEqual(uploads.filter(x=>x.key==='vectorPos')
    .map(x=>x.data[0]),[2],'GPU uploads must contain ONLY latest B source');
  // Switching off vectors while an older read is in flight also supersedes it.
  visual={vectors:true,streamlines:false};
  selected='U';const stale=load(20,7);
  visual={vectors:false,streamlines:false};
  await load(20,7);
  requested.get('U')({ok:true,vectors:[[3,0,0]],sync:{ok:true,time:20}});await stale;
  assert.equal(state.renderer.vectorCount,0);
  assert.equal(state.renderer.lineCount,0);
  assert.equal(state.vectorValues,null,
    'Disabled overlays cannot restore a late field into hidden B');
  // An OpenFOAM vector saved at a *nearby* physical frame may not be
  // silently painted over scalar T at 20 s, even in nearest mode.
  visual={vectors:true,streamlines:false};selected='Q';
  const wrongTime=load(20,7);
  requested.get('Q')({ok:true,vectors:[[99,0,0]],
    sync:{ok:true,time:20+1e-12,exact:true}});
  await wrongTime;
  assert.equal(state.vectorValues,null,
    'Vector values from a nearby but different physical time must not render');
  assert.equal(state.renderer.vectorCount,0);
  const clock=new Function('fcPhysicalNumber',
    clockSource+';return {choose:fcVectorClockForView,match:fcVectorClockMatches}')(
    physicalNumber);
  assert.deepStrictEqual(clock.choose({sync:{ok:true,time:20,interpolated:false}}),
    {ok:true,time:20,mode:'exact'});
  assert.deepStrictEqual(clock.choose({sync:{ok:true,time:20.5,interpolated:true}}),
    {ok:true,time:20.5,mode:'interpolate'});
  assert.equal(clock.match({sync:{ok:true,time:20}},{ok:true,time:20+1e-12}),false);
  assert.equal(clock.match({sync:{ok:true,time:20}},{ok:true,time:20}),true);
  // Optional vector glyph failures must not discard B's original scalar T.
  const originalMesh=state.mesh;state.fieldValues=[400];state.time=20;
  selected='F';const corruptedOverlay=load(20,7);
  requested.get('F')({ok:true,vectors:[[-123,0,0]],sync:{ok:true,time:20}});
  await corruptedOverlay;
  assert.equal(state.mesh,originalMesh);
  assert.deepStrictEqual(state.fieldValues,[400]);
  assert.equal(state.time,20);
  assert.equal(state.renderer.vectorCount,0);
  assert(state.vectorIssue.includes('invalid glyph geometry'));
  assert.equal(clock.match({sync:{ok:true,time:0}},{ok:true,time:-0}),true,
    'IEEE-754 sign of physical zero must not hide a real OpenFOAM t=0 vector');

}
testRealViewBVectorSourceRace()
  .then(()=>console.log('Original View B async vector race and disabled overlay regressions PASS'))
  .catch(error=>{console.error(error);process.exitCode=1});
