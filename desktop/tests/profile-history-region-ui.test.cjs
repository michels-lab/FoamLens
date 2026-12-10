'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','frontend','v14-zz-field-workspace.js'),'utf8');
function extract(a,b){const i=src.indexOf(a),j=src.indexOf(b,i);assert.ok(i>=0&&j>i,'Missing owner '+a);return src.slice(i,j)}
const original=extract('function fwProfileSeriesAll(','function fwRefreshProbeTsSlot(')+
 ';return {region:fwProfileTsRegion,token:fwProfileTsRegionToken,decode:fwProfileTsRegionValue,setToken:fwProfileTsSetToken,setDecode:fwProfileTsSetValue,refresh:fwRefreshProfileTsSlot};';
function esc(v){return String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function decode(v){return String(v??'').replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&')}
function select(){let v='',html='',options=[];return{
 disabled:false,get options(){return options},get innerHTML(){return html},
 set innerHTML(x){html=String(x);options=[...html.matchAll(/<option value="([^"]*)"/g)].map(m=>({value:decode(m[1])}));v=options[0]?.value||''},
 get value(){return v},set value(x){v=options.some(o=>o.value===String(x))?String(x):(options[0]?.value||'')}
}}
function seriesRow(caseId,region,time,y){return{
 caseId,caseName:caseId,datasetType:'profile',profileTime:time,
 profileOutputPath:'set',profileLineKey:'y20',profileLine:'Y 20mm',
 profileAxis:'y',profileCoordUnit:'mm',
 field:{canonical:'T',unit:'K',dimensions:'[0 0 0 1 0 0 0]'},
 sourcePath:'/'+caseId+'/'+region+'/postProcessing/set/'+time+'/a.xy',
 t:[0,1],y:[y,y+1]
}}
async function run(){
 const cases=[{id:'B14',name:'B14',discovery:{regions:['metal','mold']}},
 {id:'C14',name:'C14',discovery:{regions:['metal','mold']}}];
 const rows=[seriesRow('B14','metal',0,100),seriesRow('B14','metal',10,120),
 seriesRow('B14','mold',0,900),seriesRow('B14','mold',10,920),
 seriesRow('B14','unknown',5,500),
 seriesRow('C14','unknown',0,42)];
 const nodes={fwTsEnable2:{checked:false}};
 for(const slot of [1,2]){
  for(const n of ['ProfileCase','ProfileRegion','ProfileSet','ProfileField','ProfileLine'])
   nodes['fwTs'+n+slot]=select();
  nodes['fwTsProfilePosition'+slot]={value:'',disabled:false,removeAttribute(k){delete this[k]}};
  nodes['fwTsProfileMeta'+slot]={textContent:''};
 }
 const originalFn=new Function('series','document','datasetTypeOf','fwPhysicalTime',
  'fwMeasuredNumber','caseById','seriesRegion','fwUi','fvEsc','fvFmt',
  'localizedFieldName',original);
 const api=originalFn(rows,{getElementById:id=>nodes[id]||null},
   s=>s.datasetType,Number,x=>x===''?NaN:Number(x),
   id=>cases.find(c=>String(c.id)===String(id)),
   s=>cases.find(c=>c.id===s.caseId)?.discovery.regions.find(r=>
      String(s.sourcePath).split('/').includes(r))||'',
   en=>en,esc,String,f=>f.canonical);
 api.refresh(1,false);
 assert.deepEqual(nodes.fwTsProfileRegion1.options.map(o=>api.decode(o.value)),['metal','mold']);
 assert.match(nodes.fwTsProfileMeta1.textContent,/ambiguous regions/);
 assert.equal(nodes.fwTsProfilePosition1.disabled,false);
 nodes.fwTsProfileRegion1.value=api.token('mold');api.refresh(1,true);
 assert.equal(nodes.fwTsProfileRegion1.value,api.token('mold'));
 assert.equal(nodes.fwTsProfileField1.value,'T');
 assert.equal(nodes.fwTsProfileLine1.value,'y20');
 nodes.fwTsProfilePosition1.value='0.75';
 api.refresh(1,true);
 assert.equal(nodes.fwTsProfilePosition1.value,'0.75');
 api.refresh(2,false);
 assert.equal(nodes.fwTsProfilePosition2.disabled,true,'Inactive second source must remain disabled');
 assert.equal(nodes.fwTsProfileRegion2.disabled,true);
 nodes.fwTsEnable2.checked=true;api.refresh(2,false);
 nodes.fwTsProfileRegion2.value=api.token('metal');api.refresh(2,true);
 assert.equal(nodes.fwTsProfileRegion1.value,api.token('mold'));
 assert.equal(nodes.fwTsProfileRegion2.value,api.token('metal'));
 nodes.fwTsProfileCase1.value='C14';api.refresh(1,true);
 assert.equal(nodes.fwTsProfileRegion1.disabled,true,'Unknown multi-region case must not become selectable');
 assert.equal(nodes.fwTsProfilePosition1.disabled,true);
 assert.match(nodes.fwTsProfileMeta1.textContent,/ambiguous regions/);
 nodes.fwTsProfileCase1.value='B14';api.refresh(1,true);
 assert.equal(nodes.fwTsProfileRegion1.disabled,false);

 assert.equal(nodes.fwTsProfilePosition1.disabled,false);
 // Source paths with no postProcessing grouping must appear in the real
 // selection and preserve the independent empty-string source identity.
 rows.push({...seriesRow('B14','metal',0,88),profileOutputPath:'',sourcePath:'/B14/metal/0/ungrouped.xy'});
 rows.push({...seriesRow('B14','metal',10,89),profileOutputPath:'set|special "a"',sourcePath:'/B14/metal/10/special.xy'});
 nodes.fwTsProfileRegion1.value=api.token('metal');api.refresh(1,true);
 const encodedSets=nodes.fwTsProfileSet1.options.map(x=>x.value);
 assert(encodedSets.includes(api.setToken('')));
 assert(encodedSets.includes(api.setToken('set')));
 assert(encodedSets.includes(api.setToken('set|special "a"')));
 assert.equal(api.setDecode(api.setToken('set|special "a"')),'set|special "a"');
 nodes.fwTsProfileSet1.value=api.setToken('');
 api.refresh(1,true);
 assert.equal(nodes.fwTsProfileSet1.value,api.setToken(''));
 assert.equal(nodes.fwTsProfilePosition1.disabled,false);
 assert.match(nodes.fwTsProfileSet1.innerHTML,/Ungrouped original profile files/);
 nodes.fwTsProfileSet1.value=api.setToken('set|special "a"');
 api.refresh(1,true);
 assert.equal(nodes.fwTsProfileSet1.value,api.setToken('set|special "a"'));
 assert.equal(nodes.fwTsProfilePosition1.disabled,false);
 // Original time-dependent spatial domains: union [0,3] cannot be exposed
 // when the two actual physical-time frames have disjoint coordinate support.
 nodes.fwTsProfileSet1.value=api.setToken('set');api.refresh(1,true);
 const later=rows.find(r=>r.caseId==='B14'&&r.sourcePath.includes('/metal/')&&r.profileTime===10&&r.profileOutputPath==='set');
 assert.ok(later,'Original 10-second profile fixture missing');
 later.t=[2,3];api.refresh(1,true);
 assert.equal(nodes.fwTsProfilePosition1.disabled,true,'No shared spatial domain across physical times');
 assert.match(nodes.fwTsProfileMeta1.textContent,/No common spatial coordinate/);
 later.t=[0,1];later.profileCoordUnit='m';api.refresh(1,true);
 assert.equal(nodes.fwTsProfilePosition1.disabled,true,'Mixed mm/m profile coordinates cannot have one numeric axis');
 assert.match(nodes.fwTsProfileMeta1.textContent,/Mixed original profile units/);
 later.profileCoordUnit='mm';
 later.t=[0.25,1.5];api.refresh(1,true);
 assert.equal(nodes.fwTsProfilePosition1.disabled,false);
 assert.equal(nodes.fwTsProfilePosition1.min,'0.25','Minimum must be shared-domain lower bound');
 assert.equal(nodes.fwTsProfilePosition1.max,'1','Maximum must be shared-domain upper bound');
 later.t=[0,1];api.refresh(1,true);
 assert.equal(nodes.fwTsProfilePosition1.min,'0');
 assert.equal(nodes.fwTsProfilePosition1.max,'1');
 console.log('PASS: source-owned bilingual profile region selectors and two independent slot DOM transactions');
}
module.exports={run};
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1});
