'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert'),vm=require('vm');
const source=fs.readFileSync(path.join(__dirname,'../src/FoamLensDesktop/frontend/index.html'),'utf8');
const start=source.indexOf('function svgEscape(s){');
const coreEnd=source.indexOf('/* FOAMLENS_SVG_SCIENTIFIC_CORE_END */',start);
const exportStart=source.indexOf('function exportSVG(){',coreEnd);
const exportEnd=source.indexOf('/* FOAMLENS_VISIBLE_CSV_CORE_START */',exportStart);
assert(start>=0&&coreEnd>start&&exportStart>coreEnd&&exportEnd>exportStart,'Actual original SVG exporter and core must be present.');
const code=source.slice(start,coreEnd+'/* FOAMLENS_SVG_SCIENTIFIC_CORE_END */'.length)+
  '\n'+source.slice(exportStart,exportEnd);
const api=new Function(code+'\nreturn {svgEscape,flSvgNumber,flSvgSourceDomain,flSvgAxisDomain,flSvgPaddedRange,flSvgFraction,flSvgGeometry,flSvgStyle,flSvgLegendPlan};')();
const passed=[];function test(name,fn){fn();passed.push(name)}
test('full physical X domain comes from all finite paired original samples, not first or last',()=>{
  const q=[{t:[4,null,8,0,3,Infinity],y:[2,3,4,5,6,7]}];
  assert.deepStrictEqual(api.flSvgSourceDomain(q),{min:0,max:8,count:4});
  assert.deepStrictEqual(api.flSvgAxisDomain(q,'',''),[0,8]);
  assert.deepStrictEqual(api.flSvgAxisDomain(q,'2','7'),[2,7]);
  assert.strictEqual(api.flSvgAxisDomain(q,'10','-1'),null);
  assert.strictEqual(api.flSvgAxisDomain(q,'0x10',''),null);
  assert.strictEqual(api.flSvgSourceDomain([{t:[null,'',false],y:[0,0,0]}]),null);
  assert.deepStrictEqual(api.flSvgAxisDomain([{t:[0],y:[0]}],'',''),[-1,1]);
});
test('strict decimal source values and user annotations preserve measured zero and reject invalid controls',()=>{
  for(const bad of [null,false,{},[],NaN,Infinity,'','0x10','1foo'])assert.strictEqual(api.flSvgNumber(bad),null,String(bad));
  assert.strictEqual(api.flSvgNumber(0),0);
  assert.strictEqual(api.flSvgNumber('  -2.5e2 '),-250);
});
test('physical axes withstand IEEE extreme finite values without inventing NaN coordinates',()=>{
  const frac=api.flSvgFraction(0,-1e308,1e308);
  assert(Number.isFinite(frac)&&Math.abs(frac-.5)<1e-12);
  assert.deepStrictEqual(api.flSvgPaddedRange(-1e308,1e308),[-1e308,1e308]);
  assert.deepStrictEqual(api.flSvgPaddedRange(300,300),[285,315]);
});
test('missing OpenFOAM source samples create actual SVG path breaks, not scientific interpolation',()=>{
  const source={t:[0,1,2,3,4],y:[0,NaN,2,3,null]};
  const g=api.flSvgGeometry(source,x=>x*100,y=>y*10,v=>v);
  assert.strictEqual(g.valid,3);
  assert.strictEqual(g.missing,2);
  assert.strictEqual(g.path,'M0.000 0.000 M200.000 20.000 L300.000 30.000');
  assert.deepStrictEqual(g.singles,[[0,0]]);
  assert.deepStrictEqual(source.t,[0,1,2,3,4]);
  assert(Number.isNaN(source.y[1]));
  const partial=api.flSvgGeometry({t:new Float64Array([0,1,2]),y:new Float32Array([0,2])},x=>x,y=>y,v=>v);
  assert.strictEqual(partial.unpaired,1);
  assert.strictEqual(partial.valid,2);
});
test('geometry can cross axis boundary and stays vector-clipped rather than dropping original endpoint',()=>{
  const q=api.flSvgGeometry({t:[-1,2],y:[0,1]},x=>x*10,y=>y*10,v=>v);
  assert(q.path.includes('M-10.000 0.000 L20.000 10.000'));
  assert(!q.path.includes('NaN'));
  const bad=api.flSvgGeometry({t:[0,1,2],y:[0,1,2]},x=>x,y=>y,v=>v===1?Infinity:v);
  assert.strictEqual(bad.path,'M0.000 0.000 M2.000 2.000');
  assert.deepStrictEqual(bad.singles,[[0,0],[2,2]]);
});
test('SVG style attributes and XML labels cannot inject scripts or control characters',()=>{
  const unsafe=api.flSvgStyle({color:'#f00" onload="alert(1)',width:Infinity,opacity:'1" onload="1'});
  assert.deepStrictEqual(unsafe,{color:'#1b6fd8',width:2,opacity:1});
  assert.strictEqual(api.flSvgStyle({color:'#001abc',width:2.5,opacity:0}).opacity,0);
  assert.strictEqual(api.svgEscape('A<&"\u0000B'),'A&lt;&amp;&quot;B');
});
test('legend packs all original curves and cannot silently crop an impossible thesis layout',()=>{
  const labels=Array.from({length:64},(_,i)=>'Original case '+i);
  const plan=api.flSvgLegendPlan(labels,1450,1200,12,true);
  assert(plan&&plan.columns>1&&plan.rows*plan.columns>=64);
  assert(plan.top+68+130<=1200);
  assert.strictEqual(api.flSvgLegendPlan(Array.from({length:500},()=> 'curve'),1450,1000,12,true),null);
  assert.strictEqual(api.flSvgLegendPlan(['A label exceeding plot width by a lot'],80,500,12,true),null);
  const inside=api.flSvgLegendPlan(['A','B','C'],1400,800,12,false);
  assert(inside&&inside.top===54);
});
function makeRuntime(curves,options={}){
  const controls={preset:{value:options.preset||'wide'},exportBg:{value:'white'},layout:{value:'single'},
    titleInput:{value:'Synthetic A vs B'},xmin:{value:''},xmax:{value:''},
    leftYMode:{value:'auto'},rightYMode:{value:'auto'},
    legend:{checked:options.legend!==false},legendPos:{value:options.legendPos||'outside'},grid:{checked:false},
    phaseLines:{checked:true},tliq:{value:options.tliq??''},tsol:{value:options.tsol??''},
    refAlphaHalf:{checked:false},refUyZero:{checked:false},refCenterX:{checked:false},
    refCustomX:{checked:false},refCustomY:{checked:false}};
  let svg=null,downloaded=false,errors=[];
  const ctx={
    console,
    $:id=>controls[id]||{value:'',checked:false},
    visibleCurrentSeries:()=>curves,
    flSetIssue:(...args)=>errors.push(args),
    flClearIssue:()=>{},
    currentDataView:'timeseries',
    presetSize:()=>[1600,1000],
    typography:()=>({title:18,tick:12,axis:14,legend:12}),
    assignments:vis=>new Map(vis.map(v=>[v.id,'left'])),
    yPlot:(_s,v)=>v,
    niceTicks:()=>[],
    tick:x=>String(x),
    tr:id=>id,
    trimZeros:x=>String(x),
    autoTitle:()=> 'Original physical series',
    xAxisLabelText:()=> 'Physical time (s)',
    axisLabel:()=> 'Temperature (K)',
    labelFor:s=>s.name||s.caseName||'Source',
    pinnedPoints:[],series:[],currentViewSeries:()=>curves,
    diagnosticFocusTime:NaN,logEvolutionActive:false,diagEs:()=>false,diagFmt:String,
    document:{createElement:()=>({click(){downloaded=true},set download(v){this.name=v},set href(v){this.link=v}})},
    Blob:class{constructor(chunks,info){svg=chunks.join('');this.type=info.type}},
    URL:{createObjectURL:()=> 'blob:original-test',revokeObjectURL:()=>{}},
    setTimeout:()=>{}
  };
  vm.runInNewContext(code+'\nexportSVG();',ctx);
  return{svg,downloaded,errors};
}
test('large typed original source remains intact and all valid source samples are counted without arbitrary preview caps',()=>{
  const t=Float64Array.from({length:120001},(_,i)=>i/8);
  const y=new Float32Array(t.length);y.fill(2);y[60000]=NaN;y[120000]=4;
  const domain=api.flSvgSourceDomain([{t,y}]);
  assert.deepStrictEqual(domain,{min:0,max:15000,count:120000});
  const geom=api.flSvgGeometry({t,y},x=>x/10,v=>v*10,v=>v);
  assert.strictEqual(geom.valid,120000);
  assert.strictEqual(geom.missing,1);
  assert.strictEqual(geom.unpaired,0);
  assert(geom.path.includes('M0.000 20.000'));
  assert(geom.path.includes('M7500.125 20.000')===false,'Missing sample 60000 never reappears');
  assert(Number.isNaN(y[60000]),'Scientific source must not be mutated');
});
test('real original exportSVG renders source-backed gaps, clip, provenance and optional real zero reference',()=>{
  const curves=[{id:1,name:'Synthetic A T',caseName:'synthetic-A',region:'metal',t:[4,0,1,3,6],y:[300,301,NaN,302,303],
    field:{quantity:'temperature',canonical:'T',unit:'K'},color:'#125abc',width:2,opacity:1}];
  const out=makeRuntime(curves,{tliq:'',tsol:'0'});
  assert(out.downloaded&&out.svg.startsWith('<svg'));
  assert(out.svg.includes('<clipPath id="flSvgScientificClip1">'));
  assert(out.svg.includes('<metadata>')&&out.svg.includes('original-finite-paired-samples'));
  assert(out.svg.includes('Synthetic A T'));
  assert(out.svg.includes('M')&&out.svg.includes(' L'));
  assert(!out.svg.includes('solidus 0'),'Reference physically outside selected plot must be excluded');
  assert(!out.svg.includes('liquidus 0'),'Blank source annotation must not become a fabricated 0');
  const origin=makeRuntime([{...curves[0],y:[-2,-1,0,1,2]}],{tliq:'',tsol:'0'});
  assert(origin.downloaded&&origin.svg.includes('solidus 0'),'Actual zero reference is valid inside supported range');
  assert(!origin.svg.includes('liquidus 0'),'Absent reference must never be coerced to zero');
  assert(!out.svg.includes('NaN')&&!out.svg.includes('Infinity'));
  assert(!out.svg.includes('onload='));
});
test('real SVG renders every legend item beyond historical 20-row cap and inside mode',()=>{
  const curves=Array.from({length:35},(_,i)=>({id:i,name:'Source '+i,caseName:'B',t:[0,1],y:[i,i+1],
    field:{quantity:'temperature',canonical:'T',unit:'K'},color:'#246aaa',width:2,opacity:1}));
  for(const pos of ['outside','inside']){
    const out=makeRuntime(curves,{legendPos:pos});
    assert(out.downloaded&&out.svg.includes('Source 34'),pos);
    assert(!out.svg.includes('NaN'),pos);
  }
  const tooMany=makeRuntime(Array.from({length:400},(_,i)=>({id:i,name:'S'+i,t:[0,1],y:[0,1],
    field:{quantity:'temperature',canonical:'T',unit:'K'},color:'#000000'})));
  assert(!tooMany.downloaded&&tooMany.errors.some(e=>e[0]==='status'));
});
test('shared original PNG and interactive canvas buildState calculate exact full measured physical extents',()=>{
  const a=source.indexOf('function buildState(W,H,panelField=null){');
  const b=source.indexOf('\nfunction ',a+10);
  const renderer=source.slice(start,coreEnd+'/* FOAMLENS_SVG_SCIENTIFIC_CORE_END */'.length)+
    '\n'+source.slice(a,b)+'\nthis.buildState=buildState;';
  const samples=[{id:1,t:[4,0,2,6,3],y:[0,1,NaN,3,2],field:{quantity:'temperature',unit:'K'},
    color:'#2468ab',width:2,opacity:1}];
  const context={visibleCurrentSeries:()=>samples,$:id=>({
      xmin:{value:''},xmax:{value:''},legend:{checked:false},leftYMode:{value:'auto'},
      rightYMode:{value:'auto'}
    }[id]||{value:'',checked:false}),
    assignments:vis=>new Map(vis.map(s=>[s.id,'left'])),yPlot:(_s,v)=>v,
    animationLockedRanges:null,currentDataView:'timeseries',
    effectiveLegendPosition:()=> 'inside',legendRowCount:()=>0,
    typography:()=>({legend:12}),sideLegendWidthOverride:NaN};
  vm.runInNewContext(renderer,context);
  const st=context.buildState(1600,1000);
  assert(st&&st.xmin===0&&st.xmax===6,'Not the first / last element [4,3]');
  assert(st.yl0<0&&st.yl1>3);
  assert(Number.isFinite(st.X(0))&&Number.isFinite(st.X(6)));
  const invalid={...context,visibleCurrentSeries:()=>[{...samples[0],y:[null,NaN,null,null,null]}]};
  vm.runInNewContext(renderer,invalid);
  assert.strictEqual(invalid.buildState(1600,1000),null,'Invalid source must not render invented 0..1 scientific axes');
});
test('actual canvas renderer preserves missing source gaps and clips segment crossings for PNG and preview',()=>{
  const b=source.indexOf('function buildState(W,H,panelField=null){');
  const be=source.indexOf('\nfunction ',b+10);
  const r=source.indexOf('function renderSingle(ctx,W,H,panelField=null,showTitle=true,fillBg=true){');
  const re=source.indexOf('\nfunction exportBackgroundFill(',r+10);
  const renderer=source.slice(start,coreEnd+'/* FOAMLENS_SVG_SCIENTIFIC_CORE_END */'.length)+
    '\n'+source.slice(b,be)+'\n'+source.slice(r,re)+'\nthis.renderSingle=renderSingle;';
  const samples=[{id:1,t:[0,1,2,3],y:[0,NaN,2,3],field:{quantity:'temperature',unit:'K'},
    color:'#2468ab',width:2,opacity:1,dash:'solid'}];
  const calls={moves:[],lines:[],rects:[],clips:0,filled:0};
  const canvas={
    save(){},restore(){},beginPath(){},closePath(){},rect(...v){calls.rects.push(v)},
    clip(){calls.clips++},moveTo(...v){calls.moves.push(v)},lineTo(...v){calls.lines.push(v)},
    stroke(){},strokeRect(){},setLineDash(){},arc(){},fill(){calls.filled++},fillRect(){},
    fillText(){},translate(){},rotate(){},measureText(text){return {width:String(text).length*10}}
  };
  const controls={xmin:{value:''},xmax:{value:''},legend:{checked:false},
    leftYMode:{value:'auto'},rightYMode:{value:'auto'},grid:{checked:false},
    minorGrid:{checked:false},markers:{checked:false},titleInput:{value:'Synthetic A'}};
  const context={visibleCurrentSeries:()=>samples,$:id=>controls[id]||{value:'',checked:false},
    assignments:vis=>new Map(vis.map(s=>[s.id,'left'])),yPlot:(_s,v)=>v,
    animationLockedRanges:null,currentDataView:'timeseries',
    effectiveLegendPosition:()=> 'inside',legendRowCount:()=>0,typography:()=>({legend:12,title:18,axis:12,tick:10}),
    sideLegendWidthOverride:NaN,plotColors:()=>({bg:'#fff',text:'#000',axis:'#222'}),
    dashArray:()=>[],offsetFor:()=>({x:0,y:0}),registerHitRegion:()=>{},
    drawPhaseLines:()=>{},drawReferenceLines:()=>{},drawLegend:()=>{},drawPinnedAndHover:()=>{},
    autoTitle:()=> 'Synthetic A',tr:()=>'',niceTicks:()=>[],
    xAxisLabelText:()=> 'Time (s)',axisLabel:()=> 'Temperature (K)'};
  vm.runInNewContext(renderer,context);
  const st=context.renderSingle(canvas,1600,1000);
  assert(st&&calls.clips===1&&calls.rects.length===1);
  assert.strictEqual(calls.moves.length,2,'Invalid middle sample must start a separate subpath');
  assert.strictEqual(calls.lines.length,1,'No spurious continuity across NaN');
  assert(calls.filled>0,'Measured singleton at the start stays visible');
  assert(Number.isNaN(samples[0].y[1]),'Original source values must not be rewritten');
  assert.strictEqual(st.xmax,3);
});
test('original PNG exports no blank fabricated scientific canvas when source samples are invalid',()=>{
  const a=source.indexOf('function exportPNG(){'),b=source.indexOf('\nfunction svgEscape(',a+10);
  assert(a>=0&&b>a,'Original PNG entrypoint must exist');
  const block=source.slice(a,b);
  assert(block.includes('buildState(W,H)'), 'PNG export checks actual source geometry before rasterizing');
  assert(block.includes('if(!valid){flSetIssue'), 'Invalid source cannot download blank branded thesis image');
  assert(!block.includes('Number(null)'), 'Missing physical data must not be interpreted as zero');
});
console.log('Scientific SVG original-source negative regression: '+passed.length+' groups PASS.');
