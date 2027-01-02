'use strict';
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),test=require('node:test');
const src=fs.readFileSync(path.join(__dirname,'../src/FoamLensDesktop/frontend/v16-multipanel-export.js'),'utf8');
const section=(a,b)=>{const x=src.indexOf(a),y=src.indexOf(b,x);assert(x>=0&&y>x);return src.slice(x,y)};
test('axes raster success or stalled/error callback always revokes the image URL; late work never paints',async()=>{
 for(const mode of ['success','error','stall']){
  let image,draws=0,revokes=0,removed=0,late;
  class Image{
   constructor(){image=this}
   set src(uri){assert.equal(uri,'blob:axes');late=this.onload;if(mode==='success')queueMicrotask(()=>this.onload?.());if(mode==='error')queueMicrotask(()=>this.onerror?.())}
   removeAttribute(name){assert.equal(name,'src');removed++}
  }
  const fn=new Function('Image','URL',section('async function mePhotoDrawAxes(','function mePhotoSource(')+';return mePhotoDrawAxes')(
   Image,{createObjectURL:()=> 'blob:axes',revokeObjectURL:u=>{assert.equal(u,'blob:axes');revokes++}});
  const work=fn({width:1280,height:720,getContext:()=>({drawImage(){draws++}})},'<svg/>',15);
  if(mode==='success')await work;else await assert.rejects(work,/rasterization (failed|timed out)/);
  late?.();await Promise.resolve();
  assert.equal(draws,mode==='success'?1:0);assert.equal(revokes,1);assert.equal(removed,1);assert.equal(image.onload,null);assert.equal(image.onerror,null)
 }
});
test('stalled PNG encoding releases the transaction without validating or saving a late result',async()=>{
 let callback,validations=0;
 const fn=new Function('meApplyPrintDensity','meVerifyPngBlob','meDecodePngBlob',section('async function meEncodeFigurePng(','async function meCapturePhoto(')+';return meEncodeFigurePng')(
  async b=>b,async()=>{validations++},async()=>{validations++});
 const work=fn({width:24,height:12,toBlob(cb){callback=cb}},null,10);
 await assert.rejects(work,/encoding timed out/);callback(new Blob(['late'],{type:'image/png'}));await Promise.resolve();assert.equal(validations,0);
 const blob=new Blob(['encoded'],{type:'image/png'});
 assert.equal(await fn({width:24,height:12,toBlob(cb){cb(blob)}},null,100),blob);assert.equal(validations,2)
});
test('PNG decoder closes every successful, incorrect or late bitmap; waits cannot outlive the job',async()=>{
 let resolve,closed=0;
 const blob=new Blob(['fixture'],{type:'image/png'});
 const make=decode=>new Function('createImageBitmap',section('async function meDecodePngBlob(','async function meDecodePngPixels(')+';return meDecodePngBlob')(decode);
 const fn=make(()=>new Promise(r=>{resolve=r}));
 await assert.rejects(fn(blob,24,12,10),/decode timed out/);
 resolve({width:24,height:12,close(){closed++}});await Promise.resolve();await Promise.resolve();assert.equal(closed,1);
 await make(async()=>({width:24,height:12,close(){closed++}}))(blob,24,12,100);
 await assert.rejects(make(async()=>({width:23,height:12,close(){closed++}}))(blob,24,12,100),/size/);
 assert.equal(closed,3)
});
