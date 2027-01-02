'use strict';

const fs=require('fs');
const path=require('path');
const assert=require('assert');

const index=fs.readFileSync(path.join(__dirname,'..','src','FoamLensDesktop','frontend','index.html'),'utf8');
const begin='/* FOAMLENS_INCREMENTAL_FIELD_CORE_START */',end='/* FOAMLENS_INCREMENTAL_FIELD_CORE_END */';
const a=index.indexOf(begin),b=index.indexOf(end,a);
assert(a>=0&&b>a,'Incremental field parser core markers missing.');
const core=index.slice(a,b+end.length);
const api=new Function(core+'\nreturn {PM_FIELD_NATIVE_THRESHOLD,PM_FIELD_HEAD_BYTES,PM_FIELD_CHUNK_BYTES,pmFieldKindFromClass,pmFieldComponentCount,pmLargeFieldState,pmParseLargeFieldValueLine,pmConsumeLargeFieldChunk,pmLargeFieldHeader};')();

const passed=[];function test(name,fn){fn();passed.push(name)}

test('scalar nonuniform values survive chunk boundaries',()=>{
  const st=api.pmLargeFieldState('scalar',5);
  api.pmConsumeLargeFieldChunk(st,'1\n2\n3',false);
  api.pmConsumeLargeFieldChunk(st,'\n4\n5\n)\n;\n',false);
  if(st.carry&&!st.done)api.pmParseLargeFieldValueLine(st.carry,st);
  assert.deepStrictEqual(st.values,[1,2,3,4,5]);
  assert.strictEqual(st.done,true);
});

test('vector nonuniform values survive chunk boundaries',()=>{
  const st=api.pmLargeFieldState('vector',3);
  api.pmConsumeLargeFieldChunk(st,'(1 2 3)\n(4 5',false);
  api.pmConsumeLargeFieldChunk(st,' 6)\n(7 8 9)\n);\n',false);
  if(st.carry&&!st.done)api.pmParseLargeFieldValueLine(st.carry,st);
  assert.deepStrictEqual(st.values,[[1,2,3],[4,5,6],[7,8,9]]);
  assert.strictEqual(st.done,true);
});

test('tensor values survive chunk boundaries',()=>{
  const st=api.pmLargeFieldState('tensor',2);
  api.pmConsumeLargeFieldChunk(st,'(1 2 3 4 5 6 7 8',false);
  api.pmConsumeLargeFieldChunk(st,' 9)\n(9 8 7 6 5 4 3 2 1)\n);\n',false);
  if(st.carry&&!st.done)api.pmParseLargeFieldValueLine(st.carry,st);
  assert.deepStrictEqual(st.values,[[1,2,3,4,5,6,7,8,9],[9,8,7,6,5,4,3,2,1]]);
  assert.strictEqual(st.done,true);
});

test('sphericalTensor values stream as one-component tuples',()=>{
  const st=api.pmLargeFieldState('sphericalTensor',3);
  api.pmConsumeLargeFieldChunk(st,'(1)\n(2)\n',false);
  api.pmConsumeLargeFieldChunk(st,'(3)\n);\n',false);
  assert.deepStrictEqual(st.values,[[1],[2],[3]]);
  assert.strictEqual(st.done,true);
});

test('declaredCount cannot hide excess or missing list closure',()=>{
  const st=api.pmLargeFieldState('scalar',2);
  api.pmConsumeLargeFieldChunk(st,'10\n20\n99\n100\n',false);
  assert.deepStrictEqual(st.values,[10,20]);assert.equal(st.done,true);assert.equal(st.error,'excess-field-values');assert.equal(st.closed,false);
  const unclosed=api.pmLargeFieldState('scalar',2);api.pmConsumeLargeFieldChunk(unclosed,'10\n20\n',true);
  assert.equal(unclosed.done,false);assert.equal(unclosed.closed,false);
});
test('explicit list close requires matching count and semicolon',()=>{
  const st=api.pmLargeFieldState('scalar',2);
  api.pmConsumeLargeFieldChunk(st,'1\n2\n)\n;\n99\n',false);
  assert.deepStrictEqual(st.values,[1,2]);assert.equal(st.closed,true);assert.equal(st.done,true);
  const short=api.pmLargeFieldState('scalar',3);api.pmConsumeLargeFieldChunk(short,'1 2);',true);assert.equal(short.error,'cell-count-mismatch');
});
test('streaming preserves nested tuple tokens and comment boundaries',()=>{
  const st=api.pmLargeFieldState('vector',2);
  api.pmConsumeLargeFieldChunk(st,'(1 2\n/* note\n',false);api.pmConsumeLargeFieldChunk(st,'continued */ 3) (4 5 6));',true);
  assert.deepEqual(st.values,[[1,2,3],[4,5,6]]);assert.equal(st.closed,true);
});
test('header parser recognizes OpenFOAM scalar nonuniform metadata',()=>{
  const h=api.pmLargeFieldHeader('FoamFile\n{\n format ascii;\n class volScalarField;\n object T;\n}\ndimensions [0 0 0 1 0 0 0];\ninternalField nonuniform List<scalar>\n123\n(\n','case/0/T');
  assert.strictEqual(h.format,'ascii');
  assert.strictEqual(h.fieldClass,'volScalarField');
  assert.strictEqual(h.kind,'scalar');
  assert.strictEqual(h.declaredCount,123);
  assert(h.listStart>0);
});

test('header parser recognizes OpenFOAM vector nonuniform metadata',()=>{
  const h=api.pmLargeFieldHeader('FoamFile{ format ascii; class volVectorField; object U; }\ndimensions [0 1 -1 0 0 0 0];\ninternalField nonuniform List<vector> 9 (\n','case/0/U');
  assert.strictEqual(h.kind,'vector');
  assert.strictEqual(h.declaredCount,9);
});

test('header parser recognizes tensor family metadata',()=>{
  const tensor=api.pmLargeFieldHeader('FoamFile{ format ascii; class volTensorField; object gradU; }\ninternalField nonuniform List<tensor> 4 (\n','case/0/gradU');
  const symm=api.pmLargeFieldHeader('FoamFile{ format ascii; class volSymmTensorField; object R; }\ninternalField nonuniform List<symmTensor> 4 (\n','case/0/R');
  const spherical=api.pmLargeFieldHeader('FoamFile{ format ascii; class volSphericalTensorField; object K; }\ninternalField nonuniform List<sphericalTensor> 4 (\n','case/0/K');
  assert.strictEqual(tensor.kind,'tensor');assert.strictEqual(tensor.componentCount,9);
  assert.strictEqual(symm.kind,'symmTensor');assert.strictEqual(symm.componentCount,6);
  assert.strictEqual(spherical.kind,'sphericalTensor');assert.strictEqual(spherical.componentCount,1);
});

test('Desktop field chunks stay below native readSlice limit',()=>{
  assert.strictEqual(api.PM_FIELD_NATIVE_THRESHOLD,4*1024*1024);
  assert.strictEqual(api.PM_FIELD_HEAD_BYTES,512*1024);
  assert.strictEqual(api.PM_FIELD_CHUNK_BYTES,1024*1024);
  assert(api.PM_FIELD_CHUNK_BYTES<=4*1024*1024);
});

test('pmLoadRecord uses incremental parser only for large native files',()=>{
  const start=index.indexOf('async function pmLoadRecord(');
  const end=index.indexOf('async function pmLoadFieldSet',start);
  assert(start>=0&&end>start,'Original field loader body missing');
  const body=index.slice(start,end);
  assert(body.includes('FOAMLENS_NATIVE&&record.file?._nativeToken'));
  assert(body.includes('await pmParseLargeOpenFOAMField(record.file,record.sourcePath)'));
  assert(body.includes('pmParseOpenFOAMFieldText(await record.file.text(),record.sourcePath)'));
});

test('large parser stops reading when state is done',()=>{
  const start=index.indexOf('async function pmParseLargeOpenFOAMField');
  const end=index.indexOf('function pmComponentValues',start);
  const body=index.slice(start,end);
  assert(body.includes('while(offset<size&&!state.done)'));
  assert(body.includes('declaredCount:meta.declaredCount'));
  assert(body.includes('bytesRead:offset'));
});

test('incremental field parser is fixture agnostic',()=>{
  for(const banned of ['QuickCup','B3_reference','B6_adaptiveDt','C6_adaptiveDt','metal'])assert(!core.includes(banned),'Fixture leaked into field parser core: '+banned);
});


async function testFreshRead(){
  const start=index.indexOf('async function pmLoadRecord('), end=index.indexOf('async function pmLoadFieldSet',start);
  assert(start>=0&&end>start);
  const a=index.indexOf('/* FOAMLENS_PHASE_MOMENTUM_CORE_START */'),b=index.indexOf('/* FOAMLENS_PHASE_MOMENTUM_CORE_END */',a);
  assert(a>=0&&b>a);
  const parse=new Function(index.slice(a,b)+'\nreturn pmParseOpenFOAMFieldText;')();
  for(const native of [false,true]){
    let value=300,reads=0,gets=0,puts=0,cancel=false;
    const cache=new Map(),field=()=> 'FoamFile { format ascii; class volScalarField; object T; }\ndimensions [0 0 0 1 0 0 0];\ninternalField uniform '+value+';\n';
    const file={size:field().length,lastModified:1234,text:async()=>{reads++;return field()}};
    if(native)file._nativeToken='test-token';
    const record={file,sourcePath:'case/0/T',time:0,region:'',partition:''};
    const load=new Function('FOAMLENS_NATIVE','pmFieldCacheGet','pmFieldCachePut','pmParseOpenFOAMFieldText','pmParseNativeOpenFOAMField','pmParseLargeOpenFOAMField','PM_FIELD_NATIVE_THRESHOLD',index.slice(start,end)+'\nreturn pmLoadRecord;')(
      native,k=>{gets++;return cache.get(k)},(k,v)=>{puts++;cache.set(k,v);return v},parse,
      async(f,p)=>{if(cancel)throw Error('cancelled by user');return parse(await f.text(),p)},
      async()=>{throw Error('unexpected large field path')},api.PM_FIELD_NATIVE_THRESHOLD);
    const original=await load(record);
    assert.strictEqual(original.supported,true);
    assert.strictEqual(original.uniformValue,300);
    value=310;
    assert.strictEqual(field().length,file.size);
    assert.strictEqual((await load(record)).uniformValue,300);
    assert.strictEqual((await load(record,{fresh:true})).uniformValue,310);
    assert.strictEqual((await load(record)).uniformValue,300);
    value=320;
    assert.strictEqual((await load(record,{fresh:true})).uniformValue,320);
    assert.strictEqual(reads,3);
    assert.strictEqual(gets,3);
    assert.strictEqual(puts,1);
    if(native){cancel=true;await assert.rejects(()=>load(record,{fresh:true}),/cancelled/);assert.strictEqual(reads,3);assert.strictEqual(puts,1)}
  }
  passed.push('fresh replay rereads unchanged-metadata source through browser/native dispatch; ordinary cache and cancellation preserved');
}

testFreshRead().then(()=>{console.log('Incremental OpenFOAM field parser regression suite passed: '+passed.length+' checks.');for(const name of passed)console.log('  ✓ '+name)}).catch(e=>{console.error(e);process.exitCode=1});
