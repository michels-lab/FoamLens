'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert');
const base=path.join(__dirname,'..','src','FoamLensDesktop','frontend');
const moduleSrc=fs.readFileSync(path.join(base,'v24-field-f2-viewport-layout.js'),'utf8');
const existing=fs.readFileSync(path.join(base,'v14-z-field-compare.js'),'utf8');
const field=fs.readFileSync(path.join(base,'v14-field-view.js'),'utf8');
const workspace=fs.readFileSync(path.join(base,'v18-context-help-resize.js'),'utf8');
const native=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','Program.cs'),'utf8');
const trusted=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','TrustedEmbeddedFrontendExtensions.cs'),'utf8');
new Function(moduleSrc);
const start=moduleSrc.indexOf('/* FOAMLENS_F2_LAYOUT_CORE_START */');
const end=moduleSrc.indexOf('/* FOAMLENS_F2_LAYOUT_CORE_END */',start);
assert(start>=0&&end>start,'Core must be tested without browser globals');
const f=new Function(moduleSrc.slice(start,end)+
 ';return {h:pvHeight,max:pvMaxHeight,rect:pvRect,overlap:pvOverlap,within:pvWithin,buffer:pvBuffer,check:pvClassify,views:pvViews}')();
assert.strictEqual(f.views.fvViewport,'A');assert.strictEqual(f.views.fcViewport,'B');
assert.strictEqual(f.views.fcExtra3Viewport,'C');assert.strictEqual(f.views.fcExtra4Viewport,'D');
assert.strictEqual(f.views.fcDifferenceViewport,'Δ');
assert.equal(f.h(300,800),340);
assert.equal(f.h(5000,900),738);
assert.equal(f.h(810,900),738);
assert.equal(f.h(780,1300),780);
assert.equal(f.h('bad',900),460);
assert.equal(f.h(600,600),492,'High DPI windows with fewer CSS pixels cap height');
assert.equal(f.max(4000),1050);
assert.equal(f.max(500),410);
const rect=(left,top,width,height)=>({left,top,width,height,right:left+width,bottom:top+height});
assert.equal(f.overlap(rect(0,0,60,40),rect(30,20,60,40)),600);
assert.equal(f.overlap(rect(0,0,60,40),rect(100,100,50,50)),0);
assert.equal(f.within(rect(0,0,500,400),rect(3,3,450,300)),true);
assert.equal(f.within(rect(0,0,500,400),rect(-20,3,450,300)),false);
// Historical defect: parent caption fits but the leaf physical color tick
// is silently ellipsized. Detect it without inventing the field value.
const fullTick={index:0,kind:'range-tick',clientWidth:82,scrollWidth:82,clientHeight:29,scrollHeight:29};
const clippedTick={...fullTick,scrollWidth:140};
const heightClipped={...fullTick,scrollHeight:45};
const unmeasuredTick={...fullTick,clientWidth:0};
assert(moduleSrc.includes('caption?.querySelectorAll?.('),'Audit the actual legend leaves');
assert(moduleSrc.includes('textSamples,...pvClassify(snapshot)'),'Include leaf checks in local evidence');
assert(existing.includes('.fcLegendTitle{font-size:9px;font-weight:850;margin-bottom:6px;white-space:normal;overflow:visible'),
  'Owning Field comparison renderer must preserve complete field titles');
assert(field.includes('.fvLegendTitle{font-weight:700;margin-bottom:7px;white-space:normal;overflow:visible'),
  'Owning Field renderer must preserve complete source field names');
assert(field.includes('.fvPrimaryScale>strong{display:block;max-width:100%'),
  'Primary Field selector must wrap inside the caption');
assert(field.includes('.fvRegionLegendBounds{display:flex;justify-content:space-between;flex-wrap:wrap'),
  'Region bounds must wrap in the owning legend renderer');
assert(field.includes('.fvLegendTicks>span{min-width:0;white-space:normal;overflow:visible'),
  'Actual Field ticks must wrap complete source numbers');
assert(existing.includes('.fcLegendTicks span{display:block;min-width:0;white-space:normal;overflow:visible'),
  'B/C/D comparison tick numbers must not truncate');
assert(!moduleSrc.includes('text-overflow:ellipsis;word-break:normal;overflow-wrap:normal'),
  'The F2 layer must not reintroduce the original clipping defect');
const empty={scene:rect(0,0,700,460),canvas:rect(0,0,700,460),
  overlays:[],buffer:f.buffer(700,460,1.25,875,575)};
assert.equal(empty.buffer.matches,true);
assert.equal(f.check(empty).state,'no-observed-conflict');
assert.equal(f.check({...empty,textSamples:[fullTick]}).state,'no-observed-conflict');
assert.equal(f.check({...empty,textSamples:[clippedTick]}).state,'layout-conflict');
assert(f.check({...empty,textSamples:[clippedTick]}).issues.some(x=>x.type==='scientific-label-clipped'&&x.horizontal));
assert(f.check({...empty,textSamples:[heightClipped]}).issues.some(x=>x.type==='scientific-label-clipped'&&x.vertical));
assert.equal(f.check({...empty,textSamples:[unmeasuredTick]}).state,'review');
assert(f.check({...empty,textSamples:[{...fullTick,clientHeight:0}]}).issues.some(x=>
  x.type==='scientific-label-unmeasured'),'No false pass for measured zero-height scientific legend');

assert.equal(f.check({...empty,buffer:f.buffer(700,460,2,1400,920)}).state,'no-observed-conflict');
assert.equal(f.check({...empty,buffer:f.buffer(700,460,2,1500,920)}).state,'review');
assert(f.check({...empty,canvas:rect(0,0,900,460)}).issues.some(x=>x.type==='canvas-clipped'));
assert.equal(f.check({scene:rect(0,0,0,0),canvas:null}).state,'unmeasured');
const badge={name:'badge',rect:rect(12,12,90,27),scrollWidth:90,clientWidth:90};
const cotas={name:'dimension-cotas',rect:rect(12,50,220,70),scrollWidth:200,clientWidth:220};
const scale={name:'material-legend',rect:rect(490,220,180,200),scrollWidth:175,clientWidth:180};
const noCollision=f.check({...empty,overlays:[badge,cotas,scale]});
assert.equal(noCollision.state,'no-observed-conflict');
assert.equal(f.check({...empty,overlays:[badge,{...cotas,rect:rect(12,25,180,70)}]}).state,'layout-conflict');
assert(f.check({...empty,overlays:[badge,{...cotas,rect:rect(12,25,180,70)}]})
 .issues.some(x=>x.type==='overlapping-overlays'));
assert(f.check({...empty,overlays:[{...scale,rect:rect(610,220,180,200)}]}).issues.some(x=>x.type==='overlay-clipped'));
assert(f.check({...empty,overlays:[{...cotas,scrollWidth:250,clientWidth:200}]}).issues.some(x=>x.type==='text-clipped-horizontal'));
assert(f.check({...empty,overlays:[{...cotas,scrollHeight:96,clientHeight:70}]}).issues.some(x=>x.type==='text-clipped-vertical'));
for(const dpr of [1,1.25,1.5,1.75,2]){
  for(const width of [1024,1280,1920]){
    const css=width/dpr,actual=Math.round(css*Math.min(2,dpr));
    assert(f.buffer(css,500,dpr,actual,Math.round(500*dpr)).matches,
      'DPR uses real CSS width, not physical window pixels');
  }
}
for(const token of ["fcViewGrid","fcViewportScene","fcViewToolbar","id='pvAuditPanel'",
 "b.dataset.pvControl=action","pvGrip","role','separator'","aria-orientation','horizontal'",
 "window.addEventListener('resize'","pvResetFocus()","fcScheduleLayoutRender",
 "new ResizeObserver(","new MutationObserver(","data:","pvHeight","pvAuditPanel",
 "devicePixelRatio","capturedUtc","canvasPhysicalPx","visualViewportScale",
 "foamlens.field.f2.viewheights.v1","window.FoamLensF2Layout"]){
 if(token==='data:')continue;
 assert(moduleSrc.includes(token),'Missing actual Field layout contract '+token)
}
// A 1920px desktop can show 4 panes narrower than 570 CSS px each.
// CSS media queries keyed to the whole window cannot protect these controls.
const dock=existing.slice(existing.indexOf('container-name:fc-region-dock'));
assert(dock.includes('container-type:inline-size'),'Physical regions must follow EACH pane width');
assert(dock.includes('@container fc-region-dock (max-width:570px)')&&
       dock.includes('grid-template-columns:repeat(2,minmax(0,1fr))'),
       'Two-column controls are required when A/B/C/D panes narrow');
assert(dock.includes('@container fc-region-dock (max-width:340px)')&&
       dock.includes('grid-template-columns:minmax(0,1fr)'),
       'One-column controls are required for extra narrow/high-DPI viewports');
assert(dock.includes('.fcPhysicalRegionRow select,.fcPhysicalRegionRow input{min-width:0;max-width:100%}'),
       'Native field/component selectors and opacity controls must not cause horizontal overflow');
assert(existing.includes("holder.innerHTML='<details '")&&existing.includes('data-fc-region-field')&&
       existing.includes('data-fc-region-comp')&&existing.includes('data-fc-region-opacity'),
       'Preserve original physical region field, component, opacity and visibility controls');

for(const name of ['fcComposedViewport','fcViewToolbar','fcViewGrid','fcScheduleLayoutRender']){
 assert(existing.includes(name),'Source Field multi-view should retain '+name)
}
assert(workspace.includes('foamlens.fieldWorkspace.ux.v2'),'Split layout persistence must remain separate');
assert(native.includes('TrustedEmbeddedFrontendExtensions.ReadFromRunningAssembly()'),
  'The actual Windows host must load only trusted embedded frontend modules');
assert(!native.includes('Directory.GetFiles(AppRoot, "v*-*.js")'),
  'Never reintroduce wildcard executable JS from writable user AppRoot');
assert(trusted.includes('FoamLensDesktop.AppBundle.zip')&&trusted.includes('ReadFromRunningAssembly()'),
  'Independent F2 extension must be part of the authorized embedded bundle');
assert(!moduleSrc.includes('fetch(')&&!moduleSrc.includes('XMLHttpRequest'),'Viewport evidence must not upload data');
assert(!moduleSrc.includes('cases.push(')&&!moduleSrc.includes('series.push('),'Viewport module must not mutate original OpenFOAM data');
assert(!moduleSrc.includes('fcState.camera=')&&!moduleSrc.includes('fvState.camera='),
 'The camera must remain owned by existing Field controls');
console.log('Granada #149 PASS: independent A–D heights/focus, 1024/1280/1920 CSS/DPR math, overlap/clipping, existing renderers and native packaging contracts.');


// Granada Field compact height menu: original Maximize + physical resize grip
// remain immediately accessible, while per-view +/-/Reset move to their own
// native <details> group. Exercise the real bilingual labeling function.
{
  const begin=moduleSrc.indexOf('function pvSyncSizeButtons(){');
  const end=moduleSrc.indexOf('function pvReconcileFocus(){',begin);
  assert(begin>0&&end>begin,'original size control synchronization required');
  const buttons=action=>({
    dataset:{pvControl:action},textContent:'',title:'',attributes:{},
    setAttribute(k,v){this.attributes[k]=v}
  });
  function view(id){
    const summary={textContent:'',attributes:{},setAttribute(k,v){this.attributes[k]=v}};
    const menuButtons=new Map(['less','more','reset'].map(name=>[name,buttons(name)]));
    const menu={querySelector:key=>key==='summary'?summary:
      menuButtons.get(key.match?.(/data-pv-control="([^"]+)"/)?.[1])||null};
    return{id,summary,menuButtons,querySelector:key=>key==='.pvSizeMenu'?menu:null}
  }
  const children=['fvViewport','fcViewport','fcExtra3Viewport','fcExtra4Viewport'].map(view);
  let lang='en';
  const update=new Function('pvEl','pvViews','pvFocusLabel',moduleSrc.slice(begin,end)+
    ';return pvSyncSizeButtons;')(
    id=>id==='fcViewGrid'?{children}:null,
    f.views,(en,es)=>lang==='es'?es:en);
  update();
  for(const v of children){
    const letter=f.views[v.id];
    assert.equal(v.summary.textContent,'Size');
    assert.equal(v.summary.attributes['aria-label'],'View '+letter+' · Panel height');
    assert.equal(v.menuButtons.get('more').textContent,'+ Height');
    assert.equal(v.menuButtons.get('less').attributes['aria-label'],'View '+letter+' · − Height');
    assert.equal(v.menuButtons.get('reset').textContent,'Reset');
  }
  lang='es';update();
  for(const v of children){
    assert.equal(v.summary.textContent,'Tamaño');
    assert.equal(v.summary.attributes['aria-label'],'Vista '+f.views[v.id]+' · Altura del panel');
    assert.equal(v.menuButtons.get('less').textContent,'− Altura');
    assert.equal(v.menuButtons.get('more').textContent,'+ Altura');
    assert.equal(v.menuButtons.get('reset').textContent,'Restablecer');
  }
  const mountStart=moduleSrc.indexOf('function pvMountViewport(viewport){');
  const mountEnd=moduleSrc.indexOf('function pvStyles(){',mountStart);
  assert(mountStart>0&&mountEnd>mountStart);
  const mount=moduleSrc.slice(mountStart,mountEnd);
  assert(mount.includes("if(action==='focus')div.append(b);else sizeButtons.append(b)"),
    'Maximize stays visible while only height controls move to menu');
  assert(mount.includes("b.dataset.pvControl=action"),
    'native source action handlers must remain untouched');
  assert(mount.includes("size.addEventListener('keydown'"),
    'source menu must support Escape and focus restoration');
  assert(mount.includes("summary.focus()"),
    'dismissed height menu must restore focus to its visible summary');
  assert(moduleSrc.includes('#fcViewGrid .pvSizeMenu[open]{flex:1 0 100%}'),
    'expanded height controls must wrap without covering mesh');
  assert(moduleSrc.includes('scene.insertAdjacentElement(\'afterend\',grip)'),
    'original physical drag grip must remain visible');
  console.log('Granada Field compact height menu PASS: original A/B/C/D buttons, localized menu, focus and drag grip');
}


// Granada Field numeric XYZ caption classification: mesh axes remain in the
// scene while measured length readouts/legends live in a separate caption.
// Their own clipping is checked without falsely reporting mesh-overlay
// collisions or hiding the original OpenFOAM metric information.
{
  const scene=rect(0,0,320,360),canvas=rect(0,0,320,360);
  const caption=rect(0,360,320,135);
  const badge={name:'time-badge',rect:rect(12,12,80,28)};
  const cotas={name:'dimension-cotas',rect:rect(10,375,300,56),
    scrollWidth:294,clientWidth:300,scrollHeight:54,clientHeight:56};
  const legends={name:'physical-legends',rect:rect(10,438,300,42),
    scrollWidth:295,clientWidth:300,scrollHeight:41,clientHeight:42};
  const measured={scene,canvas,caption,overlays:[badge],annotations:[cotas,legends],
    buffer:f.buffer(320,360,1.5,480,540)};
  assert.equal(f.check(measured).state,'no-observed-conflict',
    'source-backed XYZ below canvas must not collide with the time badge');
  assert.deepStrictEqual(f.check(measured).issues,[]);
  const oldOverlay={name:'old-metric-floating',rect:rect(10,20,300,60)};
  assert(f.check({...measured,overlays:[badge,oldOverlay]}).issues.some(x=>
    x.type==='overlapping-overlays'),
    'actual old floating XYZ readout would obscure the time badge');
  const clipped={...measured,annotations:[{...cotas,rect:rect(10,375,410,56)}]};
  assert(f.check(clipped).issues.some(x=>
    x.type==='caption-annotation-clipped'&&x.a==='dimension-cotas'),
    'long XYZ text exceeding its actual panel must be flagged');
  const textClipped={...measured,annotations:[{...legends,scrollWidth:401,clientWidth:300}]};
  assert(f.check(textClipped).issues.some(x=>
    x.type==='caption-text-clipped-horizontal'&&x.a==='physical-legends'),
    'physical scale legends cut off by the caption must be flagged');
  const missingCaption={...measured,caption:null};
  assert.equal(f.check(missingCaption).state,'review',
    'a missing caption requires review, not fake source-backed proof');
  assert(f.check(missingCaption).issues.some(x=>x.type==='caption-unmeasured'));
  assert(moduleSrc.includes("['metric-bounds','.fcMetricBounds']"),
    'B/C/D metrics must be included in the actual runtime layout audit');
  assert(moduleSrc.includes("['material-legend','.fvRegionScaleDock']"),
    'A actual primary and physical material legends must be audited within caption');
  assert(moduleSrc.includes("['compare-legend','.fcLegend']"),
    'B/C/D original primary measured color scales must be audited within caption');
  assert(moduleSrc.includes("dock=caption?.querySelector('.fvRegionScaleDock')"),
    'the Field source audit must never classify the moved A legend as a mesh overlay');
  const compareLegend={name:'compare-legend',rect:rect(10,438,300,42),
    scrollWidth:280,clientWidth:300,scrollHeight:41,clientHeight:42};
  assert.equal(f.check({...measured,annotations:[cotas,compareLegend]}).state,'no-observed-conflict',
    'B/C/D source-backed color scale below canvas must not count as mesh obscuration');
  assert(moduleSrc.includes("['dimension-cotas','.fvMeshDimensions']"),
    'A metric readout remains audited from its existing original element');
  assert(moduleSrc.includes('annotations:annotations.map(x=>({name:x.name,rect:x.rect}))'),
    'runtime evidence must report exact observed caption annotations');
  assert(!moduleSrc.includes("['dimension-cotas','.fvMeshDimensions'],\n      ['physical-measure'"),
    'A readout must not be incorrectly counted as a canvas overlay');
  console.log('Granada Field metric caption audit PASS: narrow layout, real XYZ/legend clipping and no false canvas collisions');
}

// Floating geometry operates on original view IDs without changing source ownership.
{
 const floats=new Function(moduleSrc.slice(start,end)+';return {rect:pvFloatRect,move:pvFloatMove}')();
 const r=floats.rect({x:130,y:100,w:500,h:560,z:2},1200);
 assert.deepStrictEqual(r,{x:130,y:100,w:500,h:560,z:2});
 assert.deepStrictEqual(floats.move(r,240,180,1200),{x:370,y:280,w:500,h:560,z:2});
 assert.deepStrictEqual(floats.move(r,-900,-900,1200),{x:0,y:0,w:500,h:560,z:2});
 assert.deepStrictEqual(floats.move(r,100,80,1200,true),{x:130,y:100,w:600,h:640,z:2});
 assert.equal(floats.rect(r,280).w,280);assert.equal(floats.rect(r,280).x,0);
 assert.equal(floats.move(r,2000,0,1200,true).w,1070);
 assert.equal(floats.move(r,-2000,-2000,1200,true).h,300);
 assert(moduleSrc.includes('requestFullscreen()')&&moduleSrc.includes('document.exitFullscreen()'));
 assert(moduleSrc.includes('pvFloatApply(grid,views)')&&moduleSrc.includes('foamlens.field.floating.geometry.v1'));
 assert(native.includes('ContainsFullScreenElementChanged')&&native.includes('Screen.FromControl(this).Bounds')&&native.includes('WindowState = _viewFullscreenPriorState'));
 console.log('Floating geometry and native fullscreen contract PASS');
}

// All eight resize handles preserve the opposite edge and never escape the deck.
{
 const f=new Function(moduleSrc.slice(start,end)+';return {rect:pvFloatRect,move:pvFloatMove}')();
 const r={x:130,y:100,w:500,h:560,z:2};
 assert.deepStrictEqual(f.move(r,-100,-80,1200,'nw'),{x:30,y:20,w:600,h:640,z:2});
 assert.deepStrictEqual(f.move(r,100,-80,1200,'ne'),{x:130,y:20,w:600,h:640,z:2});
 assert.deepStrictEqual(f.move(r,-100,80,1200,'sw'),{x:30,y:100,w:600,h:640,z:2});
 assert.equal(f.move(r,9999,0,1200,'w').x+r.w-180,630);
 let checks=0;
 for(const width of [240,320,640,900,1280,1920])for(const edge of ['n','s','e','w','nw','ne','sw','se'])for(const dx of [-1000,-40,0,40,1000])for(const dy of [-3000,-80,0,80,3000]){
   const a=f.rect(r,width),b=f.move(a,dx,dy,width,edge);
   assert(b.x>=0&&b.x+b.w<=width&&b.w>=Math.min(320,width));
   assert(b.y>=0&&b.y<=2400&&b.h>=300&&b.h<=1400);
   if(!edge.includes('w'))assert.equal(b.x,a.x);else assert.equal(b.x+b.w,a.x+a.w);
   if(!edge.includes('n'))assert.equal(b.y,a.y);else assert.equal(b.y+b.h,a.y+a.h);
   checks++;
 }
 assert(moduleSrc.includes('minimized:[...pvFloatMinimized]'));
 console.log('Eight floating resize directions: '+checks+' combinations PASS');
}


// Runtime-derived DOM regression: viewport audit measures individual legend
// nodes even when their parent caption dimensions remain within the viewport.
{
  const startMeasure=moduleSrc.indexOf('function pvSampleOverlay(scene,query,name){');
  const endMeasure=moduleSrc.indexOf('function pvAudit(){',startMeasure);
  assert(startMeasure>=0&&endMeasure>startMeasure,'Must execute real viewport measuring code');
  const actual=new Function('window','pvViews','pvRect','pvBuffer','pvClassify',
    moduleSrc.slice(startMeasure,endMeasure)+';return pvMeasure')(
      {devicePixelRatio:1,getComputedStyle:()=>({display:'block',visibility:'visible'})},
      f.views,f.rect,f.buffer,f.check);
  const leaf={
    classList:{contains:()=>false},
    getBoundingClientRect:()=>rect(0,460,82,29),
    clientWidth:82,scrollWidth:132,clientHeight:29,scrollHeight:29
  };
  const caption={
    getBoundingClientRect:()=>rect(0,460,700,90),
    querySelector:()=>null,
    querySelectorAll:selector=>selector.includes('.fcLegendTicks span')?[leaf]:[]
  };
  const canvas={width:700,height:460,getBoundingClientRect:()=>rect(0,0,700,460)};
  const scene={
    getBoundingClientRect:()=>rect(0,0,700,460),
    querySelector:selector=>selector==='canvas'?canvas:null
  };
  const viewport={id:'fvViewport',
    querySelector:selector=>selector==='.fcViewportScene'?scene:
      selector==='.fcViewportCaption'?caption:null};
  const bad=actual(viewport);
  assert.equal(bad.view,'A');
  assert.equal(bad.state,'layout-conflict');
  assert.equal(bad.textSamples.length,1);
  assert(bad.issues.some(x=>x.type==='scientific-label-clipped'&&x.horizontal));
  assert(!JSON.stringify(bad).includes('caseName'),'Keep local measurement metadata anonymous');
  leaf.scrollWidth=82;
  const good=actual(viewport);
  assert.equal(good.state,'no-observed-conflict');
  assert.equal(good.textSamples[0].scrollWidth,82);
  leaf.scrollHeight=40;
  assert(actual(viewport).issues.some(x=>x.type==='scientific-label-clipped'&&x.vertical));
  leaf.scrollHeight=29;leaf.clientWidth=0;
  assert(actual(viewport).issues.some(x=>x.type==='scientific-label-unmeasured'),
    'Visible parent with collapsed numeric leaf is not a clean scientific figure');
  console.log('Scientific legend leaf DOM regression PASS: horizontal/vertical truncation and restored full number');
}


// Root regression: a transient narrow-DPI Field deck must not erase the user's saved wide layout.
{
  const runtimeStart=moduleSrc.indexOf('const pvFloatKey='),
    runtimeEnd=moduleSrc.indexOf('async function pvToggleFullscreen(',runtimeStart);
  assert(runtimeStart>0&&runtimeEnd>runtimeStart,
    'Execute original owning floating runtime, not a copied geometry algorithm');
  const current=moduleSrc.slice(start,end)+moduleSrc.slice(runtimeStart,runtimeEnd);
  const run=new Function('assert',`
    let pvDeckMode='floating',pvFocus=null;
    const data=new Map();
    const localStorage={getItem:key=>data.get(key)||null,setItem:(key,value)=>data.set(key,value)};
    const document={fullscreenElement:null},window={innerHeight:920};
    const makeClasses=()=>{const names=new Set();return{
      contains:key=>names.has(key),toggle(key,present){if(present)names.add(key);else names.delete(key)},
      add(key){names.add(key)},remove(key){names.delete(key)}
    }};
    const makeStyle=()=>{const styles=new Map();return{
      getPropertyValue:key=>styles.get(key)||'',
      setProperty:(key,value)=>styles.set(key,String(value)),
      removeProperty:key=>styles.delete(key)
    }};
    const grid={id:'fcViewGrid',clientWidth:1640,style:makeStyle(),
      classList:makeClasses(),children:[],
      getBoundingClientRect(){return{width:this.clientWidth}}};
    const views=['fvViewport','fcViewport','fcExtra3Viewport','fcExtra4Viewport']
      .map(id=>({id,classList:makeClasses(),style:makeStyle(),parentElement:grid,
        querySelector(){return null}}));
    grid.children=views;
    const pvEl=id=>id==='fcViewGrid'?grid:views.find(v=>v.id===id)||null;
    const pvRedraw=()=>{},pvFocusLabel=x=>x;
    ${current}
    const saved=[
      {x:980,y:70,w:600,h:560,z:1},
      {x:450,y:200,w:430,h:420,z:2},
      {x:120,y:330,w:520,h:620,z:3},
      {x:290,y:390,w:440,h:700,z:4}
    ];
    views.forEach((v,i)=>{pvFloating[v.id]={...saved[i]}});
    pvFloatApply(grid,views);
    views.forEach((v,i)=>assert.deepStrictEqual(pvFloatRendered[v.id],saved[i],
      'wide-desktop baseline: '+v.id));
    grid.clientWidth=420;pvFloatApply(grid,views);
    views.forEach((v,i)=>{
      assert.deepStrictEqual(pvFloating[v.id],saved[i],
        '200% DPI transient reflow must not rewrite original preferred placement: '+v.id);
      assert(pvFloatRendered[v.id].w<=420&&pvFloatRendered[v.id].x>=0&&
        pvFloatRendered[v.id].x+pvFloatRendered[v.id].w<=420,
        'display must fit the actual narrow Field deck: '+v.id)
    });
    pvFloatFront(views[0]);assert.deepStrictEqual(
      {x:pvFloating.fvViewport.x,w:pvFloating.fvViewport.w},
      {x:980,w:600},'bringing to front is Z only; never an implicit geometry save');
    let handlers={};
    const handle={addEventListener:(k,fn)=>{handlers[k]=fn},setPointerCapture(){}};
    pvFloatBind(handle,views[0]);
    const event=(kind,x,y)=>handlers[kind]({pointerId:8,clientX:x,clientY:y,
      button:0,isPrimary:true,preventDefault(){},stopImmediatePropagation(){}});
    event('pointerdown',100,100);
    // Pointerdown legitimately raises the Z order; snapshot after focus.
    const savedBefore={...pvFloating.fvViewport};
    event('pointermove',110,170);
    assert.equal(pvFloatRendered.fvViewport.y,140,
      'pointer movement must preview the actual visible frame');
    assert.deepStrictEqual(pvFloating.fvViewport,savedBefore,
      'a pointer preview is not a user-committed stored rectangle');
    event('pointercancel',110,170);
    assert.deepStrictEqual(pvFloating.fvViewport,savedBefore,
      'pointer cancellation leaves the original wide placement intact');
    event('pointerdown',100,100);
    const beforeLostCapture={...pvFloating.fvViewport};
    event('pointermove',130,170);event('lostpointercapture',130,170);
    assert.deepStrictEqual(pvFloating.fvViewport,beforeLostCapture,
      'lost pointer capture must not commit a temporary narrow layout');
    assert.equal(pvFloatRendered.fvViewport.y,beforeLostCapture.y,
      'lost pointer capture must visibly restore original Y');
    const shapeBeforeZ=views.map(v=>({x:pvFloating[v.id].x,w:pvFloating[v.id].w}));
    pvFloatZ=9900;pvFloatFront(views[0]);
    assert(pvFloatZ<100,'high-Z recovery must normalize original four view priorities');
    views.forEach((v,i)=>assert.deepStrictEqual(
      {x:pvFloating[v.id].x,w:pvFloating[v.id].w},shapeBeforeZ[i],
      'Z rollover must preserve original visible scientific geometry: '+v.id));
    grid.clientWidth=1640;pvFloatApply(grid,views);
    views.forEach((v,i)=>{
      assert.equal(pvFloatRendered[v.id].x,saved[i].x,'restored wide X: '+v.id);
      assert.equal(pvFloatRendered[v.id].w,saved[i].w,'restored wide width: '+v.id)
    });
    grid.clientWidth=420;pvFloatApply(grid,views);
    event('pointerdown',100,100);event('pointermove',120,140);event('pointerup',120,140);
    assert.equal(pvFloating.fvViewport.w,600,
      'moving the header at 200% DPI must preserve preferred wide viewport width');
    assert.equal(pvFloating.fvViewport.x,0,
      'moving the displayed window explicitly commits its new CSS X position');
    assert.equal(pvFloating.fvViewport.y,110,
      'explicit pointer release persists the requested new Y');
    grid.clientWidth=1640;pvFloatApply(grid,views);
    assert.equal(pvFloatRendered.fvViewport.w,600,
      'a MOVE must not unintentionally resize the original 600 px scientific pane');
    grid.clientWidth=420;pvFloatApply(grid,views);
    handlers.keydown({key:'ArrowDown',shiftKey:true,
      preventDefault(){},stopImmediatePropagation(){}});
    assert.equal(pvFloating.fvViewport.y,150,
      'accessible keyboard movement commits from displayed coordinates');
    assert.equal(pvFloating.fvViewport.w,600,
      'keyboard move must not quietly persist a 200% DPI-clamped width');
    // Explicit resize is different: the user actually asked to resize a
    // window, so its new physical CSS width MUST be retained on restart.
    const edgeHandlers={};
    const edge={addEventListener:(k,fn)=>{edgeHandlers[k]=fn},setPointerCapture(){}};
    pvFloatBind(edge,views[0],'e');
    const edgeEvent=(kind,x)=>edgeHandlers[kind]({pointerId:9,clientX:x,
      clientY:100,button:0,isPrimary:true,preventDefault(){},stopImmediatePropagation(){}});
    edgeEvent('pointerdown',100);edgeEvent('pointermove',70);edgeEvent('pointerup',70);
    assert.equal(pvFloating.fvViewport.w,390,
      'a genuine east-edge resize commits the 390 px result after 200% DPI clamp');
    grid.clientWidth=1640;pvFloatApply(grid,views);
    assert.equal(pvFloatRendered.fvViewport.w,390,
      'the intentional resize (unlike a MOVE) persists after widening');
    grid.clientWidth=420;pvFloatApply(grid,views);
    pvFloatMinimized.add('fcViewport');pvFloatApply(grid,views);
    assert(pvFloatMinimized.has('fcViewport'),
      'minimized state remains separate from viewport dimensions');
    pvFloatSave();const currentSave=data.get(pvFloatKey);
    assert(currentSave&&JSON.parse(currentSave).rects.fcViewport.x===450,
      'unmodified view B must retain its wide layout in local persistence');
    pvFloating={};pvFloatLoad();grid.clientWidth=1640;pvFloatApply(grid,views);
    assert.equal(pvFloatRendered.fcViewport.x,450,
      'app restart must restore an untouched independent B placement after high DPI');
    assert.equal(pvFloatRendered.fvViewport.w,390,
      'app restart must honor the explicit A resize, not DPI-driven temporary clamps');
    // G60: recover four independent windows on a different display with one
    // real contextual action, without resetting the approved Field workspace.
    const initialSaved={...pvFloating.fcViewport};
    assert.equal(pvFloatTile(),true,'A-D floating arrangement must be available');
    const wide=views.map(v=>({...pvFloating[v.id]}));
    assert(wide.every(r=>r.y===8&&r.w>=320&&r.x>=0&&r.x+r.w<=1640),
      'wide desktop must tile A-D into one readable row');
    assert(new Set(wide.map(r=>r.x)).size===4,
      'four independent original windows must not be superimposed');
    assert.notDeepStrictEqual(wide[1],initialSaved,
      'fit is an explicit user action that may replace the old saved placement');
    grid.clientWidth=620;pvFloatApply(grid,views);
    assert.deepStrictEqual(pvFloating.fcViewport,wide[1],
      'a later DPI reflow must not overwrite a user-selected wide tiling');
    assert.equal(pvFloatTile(),true,'narrow view deck has a native tiling action');
    const narrow=views.map(v=>({...pvFloating[v.id]}));
    assert(narrow.every(r=>r.x+r.w<=620&&r.x>=0&&r.w>=320),
      'narrow monitor must never cut off floating windows horizontally');
    assert(narrow.every((r,i)=>i===0||r.y>=narrow[i-1].y+narrow[i-1].h),
      'narrow monitor must stack A-D without collision');
    const beforeNotFloating=JSON.stringify(pvFloating);
    pvDeckMode='auto';
    assert.equal(pvFloatTile(),false,'contextual command must not affect tiled/default Field modes');
    assert.equal(JSON.stringify(pvFloating),beforeNotFloating,
      'inactive floating command must not mutate independent original geometry');
    pvDeckMode='floating';pvFloatSave();
    pvFloating={};pvFloatLoad();grid.clientWidth=620;pvFloatApply(grid,views);
    assert.deepStrictEqual(pvFloating.fcViewport,narrow[1],
      'the explicit narrow tiling must survive a cold desktop restart');
    // The original difference viewport (Δ) is an independent fifth view,
    // not another representation of A or a fabricated CFD field.
    const difference={id:'fcDifferenceViewport',classList:makeClasses(),
      style:makeStyle(),parentElement:grid,querySelector(){return null}};
    grid.children.push(difference);grid.clientWidth=1640;
    pvFloatApply(grid,[...views,difference]);
    assert.equal(pvFloatTile(),true,'physical comparison Δ participates in the original recovery');
    const originalFive=grid.children.map(v=>({...pvFloating[v.id]}));
    assert.equal(originalFive.length,5);
    assert(originalFive.slice(0,4).every(r=>r.y===8),
      'four original A-D panes stay on one row when wide enough');
    assert(originalFive[4].y>=originalFive[0].y+originalFive[0].h,
      'difference panel must occupy its own second row, not overlap A');
    assert(originalFive[4].w>=1600,
      'Δ must use the available row width for a legible independent comparison, not a tiny quarter-width tile');
    assert(originalFive.every(r=>r.x>=0&&r.x+r.w<=1640),
      'every visible scientific viewport fits current available width');
    grid.clientWidth=420;pvFloatApply(grid,[...views,difference]);
    assert.deepStrictEqual(pvFloating.fcDifferenceViewport,originalFive[4],
      'temporarily shrinking to 200% CSS width must not corrupt Δ source pane');
    grid.clientWidth=1640;pvFloatApply(grid,[...views,difference]);
    assert.deepStrictEqual(pvFloatRendered.fcDifferenceViewport,originalFive[4],
      'original Delta independent pane returns after widening without a reset');
    return {views:views.length,recovered:views.length,gestureCancel:true,
      pointerAndKeyboardCommit:true,restartRestores:true,tileWide:true,tileNarrow:true,deltaPreserved:true}
  `);
  const result=run(assert);
  assert.equal(result.recovered,5);
  console.log('Granada Field floating DPI persistence PASS: A-D 200% transient layout, pointer preview/cancel, explicit commit, Z focus, minimization and cold restart');
}
