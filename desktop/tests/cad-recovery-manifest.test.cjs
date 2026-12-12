'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const root=path.join(__dirname,'../..'),source=fs.readFileSync(path.join(root,'tools/cad_native_openfoam_smoke.cs'),'utf8');
const start=source.indexOf('void ValidateRecoveryManifest('),end=source.indexOf('// Exact invariant:',start);
assert(start>=0&&end>start);const contract=source.slice(start,end);
const expected=JSON.parse('['+contract.match(/string\[\] expected=\{([^}]+)\}/)[1]+']');
assert.equal(expected.length,new Set(expected).size);assert.equal(expected.length,9);
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'foamlens-cad-manifest-'));
try{for(const version of ['13','14']){
 const dest=path.join(temp,version+'.json');cp.execFileSync(process.execPath,[path.join(root,'tools/cad_recovery_native_fixture.cjs'),version,dest]);
 const rows=JSON.parse(fs.readFileSync(dest,'utf8'));assert.deepEqual(rows.map(v=>v.name).sort(),expected.slice().sort());
 for(const v of rows){assert.equal(Object.hasOwn(v,'original'),v.name.startsWith('snappy-'));assert.equal(Object.hasOwn(v,'changedAbsoluteSizing'),v.name.endsWith('-absolute-small'));assert.equal(Object.hasOwn(v,'changedLayerFeatureAngle'),v.name.endsWith('-angle100')||v.name.endsWith('-absolute-small'))}
 assert(source.includes('ValidateRecoveryManifest(recoveryFixtures.RootElement);'));assert(source.includes('ValidateRecoveryManifest(fixtures.RootElement);'));
 assert(!/recoveryFixtures\.RootElement\.GetArrayLength\(\)\s*!=\s*8/.test(source),'Stale native manifest count');
 const variant=rows.find(v=>v.changedAbsoluteSizing),baseline=rows.find(v=>v.name.endsWith('-angle100'));
 assert.deepEqual(variant.payload.axes,baseline.payload.axes);assert.deepEqual(variant.payload.snappy.surfaces,baseline.payload.snappy.surfaces);assert.deepEqual(variant.payload.snappy.inside,baseline.payload.snappy.inside);assert.equal(variant.background,baseline.background);
 const uniform=variant.uniformLayerControl;assert.equal(uniform.background,13824);assert.equal(uniform.expectedRetainedBeforeLayers,12096);assert.equal(uniform.expectedRetainedVolume,.875);assert.equal(uniform.localResolutionEquivalent,false);assert.deepEqual(uniform.payload.snappy,variant.payload.snappy);assert.deepEqual(uniform.payload.axes.map(a=>a.counts),[[24],[24],[24]]);
 const fine=variant.uniformTargetControl;assert.equal(fine.background,32768);assert.equal(fine.expectedRetainedBeforeLayers,28672);assert.equal(fine.expectedRetainedVolume,.875);assert.equal(fine.explicitBudget,40000);assert.equal(fine.localResolutionEquivalent,false);assert.equal(fine.projectedResolution.notCoarserThanProjectedTargets,true);assert.equal(uniform.projectedResolution.notCoarserThanProjectedTargets,false);assert.deepEqual(fine.payload.axes.map(a=>a.counts),[[32],[32],[32]]);assert.deepEqual(fine.payload.snappy,{...uniform.payload.snappy,maxCells:40000});
 assert.equal(variant.uniformRelativeControls.length,2);for(const [i,r] of variant.uniformRelativeControls.entries()){assert.equal(r.angle,[60,100][i]);assert.deepEqual(r.payload.axes,fine.payload.axes);assert.equal(r.layerSizing.nominalFinalThicknessM,.0078125);assert.equal(r.layerSizing.actualThicknessVerified,false);assert.deepEqual(r.payload.snappy,{...fine.payload.snappy,layerSettings:{expansionRatio:1.2,finalLayerThickness:.25,minThickness:.1,relativeSizes:true,featureAngle:r.angle}});}
}}finally{fs.rmSync(temp,{recursive:true,force:true})}
console.log('Native recovery manifest identity, producer/consumer agreement and physical variant invariants PASS');
