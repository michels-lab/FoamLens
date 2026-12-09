'use strict';
const assert=require('assert'),fs=require('fs'),path=require('path'),vm=require('vm');
const html=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','frontend','index.html'),'utf8');
const start=html.indexOf('const flSeriesListLimits=new Map();');
const end=html.indexOf('function active(){',start);
assert(start>0&&end>start,'Actual series DOM pagination source missing');
const fragment=html.slice(start,end);
const total=3008;
const curves=Array.from({length:total},(_,i)=>({
  id:i+1,caseId:i<2500?1:2,caseName:i<2500?'Metal':'Mold',
  field:{canonical:'T',original:'T',unit:'K',display:'Temperature'},
  probe:i,visible:true,color:'#123456',fileName:'probe-'+i+'.dat',
  datasetType:'timeseries',t:[0,1],y:[1,2],
  derivedKind:null
}));
const allCurves=curves.slice();
const caseNames={1:'Metal',2:'Mold'};
let activeView='timeseries';
const rendered=[],footers=[],dom={};
function fakeElement(tag){
  const obj={tagName:tag.toUpperCase(),className:'',html:'',children:[],handlers:{},onclick:null,
    appendChild(child){this.children.push(child);},
    querySelector(key){
      if(!this.handlers[key])this.handlers[key]={onclick:null,addEventListener(){}};
      return this.handlers[key]
    }};
  Object.defineProperty(obj,'innerHTML',{get(){return this.html},set(v){this.html=v;this.children.length=0}});
  return obj
}
dom.seriesList=fakeElement('div');
const mock={
  Map,Math,
  document:{createElement:tag=>fakeElement(tag)},
  $:id=>dom[id],
  get currentDataView(){return activeView;},
  currentViewSeries:()=>allCurves,
  flUi:(en)=>en,esc:String,tr:s=>s,labelFor:s=>s.field.canonical,
  localizedFieldName:f=>f.display,
  datasetTypeOf:s=>s.datasetType,caseById:id=>({name:caseNames[id]}),
  isCaseVisible:()=>true,
  activeId:null,loadStyle(){},draw(){},updateMeta(){}
};
vm.createContext(mock);
vm.runInContext(fragment+';globalThis.renderLive=renderList;globalThis.listCaps=flSeriesListLimits',mock,{timeout:1000});
function count(){
  return dom.seriesList.children.filter(x=>x.className.startsWith('series')&&x.className!=='seriesGroupHeader'&&x.className!=='seriesListPager').length
}
function footer(){return dom.seriesList.children.find(x=>x.className==='seriesListPager')}
function groups(){return dom.seriesList.children.filter(x=>x.className==='seriesGroupHeader')}
mock.renderLive();
assert.strictEqual(count(),120,'The initial DOM may not render 3,008 curves on opening');
assert.strictEqual(groups().length,1,'Only the group with visible rows should be shown initially');
assert.strictEqual(groups()[0].innerHTML.includes('2500 curves'),true,'Group must report full series provenance');
assert(footer(),'User needs explicit access to remaining curves');
assert(footer().innerHTML.includes('120 / 3,008'),'Visible/full curve counts must remain honest');
footer().querySelector('[data-role="series-next"]').onclick();
assert.strictEqual(count(),270,'Load more must reveal exactly next 150 scientific curves');
assert.strictEqual(groups().length,1,'First 270 curves remain in the first physical case');
const afterMore=footer();
afterMore.querySelector('[data-role="series-all"]').onclick();
assert.strictEqual(count(),3008,'Show all must allow access to all scientific series');
assert.strictEqual(groups().length,2,'All physical cases must remain distinguishable');
assert(!footer(),'Pager disappears when every curve is visible');
const raw=allCurves.reduce((sum,c)=>sum+c.y[0],0);
assert.strictEqual(raw,3008,'Virtualising row display must never alter original scientific data');
assert.strictEqual(allCurves.length,3008,'No scientific curve may be discarded');
activeView='profile';
allCurves.forEach(c=>{c.datasetType='profile';c.profileAxis='x';c.profileTime=0;c.profileLine='x=0';c.profileCoordUnit='mm'});
mock.profileOrientationLabel=()=> 'x';
mock.trimZeros=String;
mock.renderLive();
assert.strictEqual(count(),120,'Another scientific view must start with a separate bounded list');
assert(footer(),'Spatial Profiles must retain explicit access to all rows');
console.log('FoamLens 2D curve list viewport PASS: 3,008 untouched raw series, 120 initial DOM rows, 150-row increments, all-row opt in and distinct physical groups.');


// The visible-series CSV is independent of DOM pagination and preserves
// original sample positions and missing values. Both actual platform copies.
const bulkStart='/* FOAMLENS_VISIBLE_CSV_CORE_START */',bulkEnd='/* FOAMLENS_VISIBLE_CSV_CORE_END */';
const webHtml=fs.readFileSync(path.join(__dirname,'..','..','index.html'),'utf8');
function bulkCore(source){const a=source.indexOf(bulkStart),b=source.indexOf(bulkEnd,a);assert(a>=0&&b>a);return source.slice(a,b+bulkEnd.length)}
assert.strictEqual(bulkCore(html),bulkCore(webHtml),'Web and Desktop bulk CSV contracts diverged');
const bulk=new Function(bulkCore(html)+';return flBulkCsvBuild')();
function readBulk(result){
 const lines=result.parts.join('').split('\n');
 const parse=line=>[...line.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)].map(m=>m[1].replaceAll('""','"'));
 const header=parse(lines.shift());return lines.map(line=>Object.fromEntries(parse(line).map((v,i)=>[header[i],v])));
}
{
 const s={caseId:4,caseName:' =HYPERLINK("https://invalid.example")',fileName:'source\n@x',field:{canonical:'T',unit:'°C',quantity:'temperature',association:'cell'},probe:0,region:'mold',t:new Float64Array([0,1,2]),y:[0,null,-2,3]};
 const result=bulk([s],'timeseries','C'),rows=readBulk(result);
 assert.strictEqual(result.stats.rowCount,4);assert.strictEqual(result.stats.incompleteRows,2);
 assert.strictEqual(rows[0].case[0],"'");assert.strictEqual(rows[0].source,'source\\n@x');
 assert.strictEqual(rows[0].raw_value,'0');assert.strictEqual(rows[0].display_value,'0');
 assert.strictEqual(rows[2].raw_value,'-2');assert.strictEqual(rows[2].display_value,'-2');
 assert.strictEqual(rows[1].raw_value,'');assert.strictEqual(rows[1].sample_state,'missing-value');
 assert.strictEqual(rows[3].time_s,'');assert.strictEqual(rows[3].raw_value,'3');
 assert.strictEqual(rows[3].sample_index,'3');assert.strictEqual(rows[3].sample_state,'missing-x');
 assert.strictEqual(rows[0].probe,'0');assert.strictEqual(rows[0].region,'mold');
 assert.strictEqual(rows[0].association,'cell');assert.strictEqual(rows[0].raw_unit,'°C');
 const toK=readBulk(bulk([s],'timeseries','K'))[0];assert.strictEqual(toK.display_unit,'K');assert.strictEqual(toK.display_value,'273.15');
 const unknown=readBulk(bulk([{...s,field:{quantity:'temperature'},t:[0],y:[5]}],'timeseries','C'))[0];
 assert.strictEqual(unknown.display_unit,'');assert.strictEqual(unknown.display_value,'5');
 const delta=readBulk(bulk([{...s,field:{quantity:'temperature',unit:'K',isDelta:true},t:[0],y:[5]}],'timeseries','C'))[0];
 assert.strictEqual(delta.display_value,'5');assert.strictEqual(delta.display_unit,'°C');
 assert.deepStrictEqual(s.y,[0,null,-2,3]);
}
{
 const s={caseName:'A',field:{unit:'-'},logFamily:'p',logSubIter:4,t:[0,1,2],y:[.5,false,'0x10']};
 const normal=readBulk(bulk([s],'log','K'));assert.strictEqual(normal[0].sub_iteration,'4');assert.strictEqual(normal[1].value,'');assert.strictEqual(normal[2].value,'');
 const evo={...s,derivedKind:'log_evolution',logPhysicalTime:20,t:[0,3,2.5],y:[0,.1,1]};
 const rows=readBulk(bulk([evo],'log','K'));assert.strictEqual(rows[1].physical_time_s,'20');assert.strictEqual(rows[1].sub_iteration,'3');
 assert.strictEqual(rows[2].sub_iteration,'');assert.strictEqual(rows[2].sample_state,'missing-sub-iteration');
 assert.throws(()=>bulk([s,evo],'log','K'),/Mixed log axes/);
 const noTime=readBulk(bulk([{...evo,logPhysicalTime:null}],'log','K'))[0];assert.strictEqual(noTime.physical_time_s,'');assert.strictEqual(noTime.sample_state,'missing-physical-time');
 const profile=readBulk(bulk([{field:{canonical:'T',unit:'K',quantity:'temperature'},t:[0],y:[273.15],profileTime:null,profileAxis:'x',profileCoordUnit:'mm'}],'profile','C'))[0];
 assert.strictEqual(profile.profile_time_s,'');assert.strictEqual(profile.display_value,'0');assert.strictEqual(profile.coordinate_unit,'mm');
}
{
 const large=Array.from({length:3008},(_,i)=>({id:i,caseId:i%2,caseName:'Case '+i,fileName:'source-'+i+'.dat',field:{canonical:'T',unit:'K'},t:[0,1],y:[i,i+1]}));
 const result=bulk(large,'timeseries','K'),rows=readBulk(result);
 assert.strictEqual(result.stats.rowCount,6016);assert.strictEqual(rows.length,6016);assert(result.parts.length>1);
 assert.strictEqual(rows[0].raw_value,'0');assert.strictEqual(rows.at(-1).raw_value,'3008');
 assert.strictEqual(rows.at(-1).sample_index,'1');assert.strictEqual(result.stats.incompleteRows,0);
}
console.log('Visible scientific CSV PASS: both platform cores, complete samples, axes, temperature units, formula escaping, and multi-chunk 3,008-series fixture.');
