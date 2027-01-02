'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../src/FoamLensDesktop/frontend/v24-thermal-hotspot.js'),'utf8');
const start=src.indexOf('/* FOAMLENS_THERMAL_HOTSPOT_CORE_START */'),end=src.indexOf('/* FOAMLENS_THERMAL_HOTSPOT_CORE_END */');
const api=new Function(src.slice(start,end)+';return {thAnalyze,thFrame,thHistoryCsv,thMapCsv,thDimensions,thMax}')();
function mesh(n=3){return {cellCount:n,pointCount:1,faceCount:1,points:[0,0,0],faceOffsets:[0,1],facePoints:[0],owners:[0],neighbours:[],cellCenters:Array.from({length:3*n},(_,i)=>i%3===0?i/3:0),boundsMin:[0,0,0],boundsMax:[n,1,1]}}
async function run(){
 const m=mesh(),times=[0,1,4],T=[[900,890,800],[850,860,830],[700,740,760]],A=[[1,1,1],[.1,.01,.8],[0,0,.1]];
 const load=async t=>{const i=times.indexOf(t);return {mesh:m,cellVolumes:[1,3,2],values:T[i],path:'T/'+t,phase:{mesh:m,values:A[i],path:'alpha/'+t}}};
 const cfg={times,load,contains:()=>true,phaseRole:'liquidFraction',phaseLimit:.05,deltaK:10};
 const r=await api.thAnalyze(cfg);
 assert.deepEqual(r.rows.map(x=>x.uniqueCellId),[0,1,2]);assert.equal(r.rows[0].nearMaxVolumeM3,4);assert.deepEqual(r.rows[0].nearMaxVolumeCentroidM,[.75,0,0]);assert.deepEqual(r.candidates[0].distanceToUniqueMaximumM,[1,0,1]);assert.deepEqual(r.rows.map(x=>x.displacementM),[null,1,1]);
 // Cell 1 deficit [10,0,20], squared trapezoids (50 + 600)/4.
 assert.equal(r.candidates[0].cellId,1);assert(Math.abs(r.candidates[0].rmseK-Math.sqrt(162.5))<1e-12);
 assert.deepEqual(r.candidates[0].temperaturesK,[890,860,740]);assert.equal(r.rightCensoredCells,1);
 assert.equal(r.latestObservedCrossing.cellId,0);assert.equal(r.latestObservedCrossing.lastAboveThresholdS,1);
 assert.equal(r.latestObservedCrossing.firstSubsequentAtOrBelowS,4);
 const box=await api.thAnalyze({...cfg,box:[[0,0,0],[0,0,0]]});assert.equal(box.candidates[0].cellId,0);
 const contained=await api.thAnalyze({...cfg,contains:(_,i)=>i!==1});assert.notEqual(contained.candidates[0].cellId,1);
 assert.equal([...api.thMapCsv(r)].join('').trim().split('\n').length,4);assert.equal(api.thHistoryCsv(r).trim().split('\n').length,4);
 const tie=api.thMax(m,[900,900,800],0);assert.equal(tie.uniqueXYZM,null);assert.equal(tie.exactMaxCount,2);assert.deepEqual(tie.nearMaxCellCenterMeanM,[.5,0,0]);
 await assert.rejects(()=>api.thAnalyze({...cfg,times:[0,0,1]}),/duplicate/);
 await assert.rejects(()=>api.thAnalyze({...cfg,load:async t=>({...await load(t),mesh:t?{...m,cellCenters:m.cellCenters.map(x=>x+1)}:m})}),/changed/);
 await assert.rejects(()=>api.thAnalyze({...cfg,load:async t=>({...await load(t),values:[null,1,2]})}),/Invalid absolute/);
 await assert.rejects(()=>api.thAnalyze({...cfg,load:async t=>({...await load(t),phase:null})}),/phase frame/);
 await assert.rejects(()=>api.thAnalyze({...cfg,contains:()=>false}),/containment/);
 let reads=0;await assert.rejects(()=>api.thAnalyze({...cfg,load:async t=>{const f=await load(t);if(++reads>times.length)f.values=[1,2,3];return f}}),/changed between/);
 assert(api.thDimensions('[0 0 0 1.0 0e0 0 0]',true));assert(!api.thDimensions('[0001000]',true));
 const group={name:'T',records:[{region:'metal',time:0,sourcePath:'T/0'}]},raw={sourcePath:'T/0',region:'metal',time:0,supported:true,kind:'scalar',dimensions:'[0 0 0 1 0 0 0]',uniform:false,values:T[0],count:3,declaredCount:3};
 const frame={mesh:m,layout:{mode:'reconstructed'},storage:'volume',set:[raw],fieldValues:T[0]};
 assert.equal(api.thFrame(group,'metal',0,frame,true).path,'T/0');assert.throws(()=>api.thFrame(group,'metal',0,{...frame,fieldValues:[1,2,3]},true),/altered/);assert.throws(()=>api.thFrame(group,'metal',0,{...frame,layout:{mode:'decomposed'}},true),/reconstructed/);
 const big=mesh(100001),large=await api.thAnalyze({times:[0,2],contains:()=>true,load:async t=>({mesh:big,path:'T/'+t,values:Float64Array.from({length:big.cellCount},(_,i)=>400+i/1000+t)})});assert.equal(large.candidates[0].cellId,100000);assert.equal(large.candidates[0].rmseK,0);
 console.log('Thermal hotspot: original clocks, ties, fixed-cell ranking, phase censoring, source integrity and 100001-cell streaming PASS')
}
run().catch(e=>{console.error(e);process.exitCode=1});
