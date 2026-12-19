'use strict';
const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../desktop/src/FoamLensDesktop/frontend/v24-z-cad-blockmesh-designer.js'),'utf8');
const start=src.indexOf('/* FOAMLENS_BLOCKMESH_DESIGN_CORE_START */'),end=src.indexOf('/* FOAMLENS_BLOCKMESH_DESIGN_CORE_END */');
if(start<0||end<=start)throw Error('Missing production plan source');
const plan=new Function(src.slice(start,end)+';return cmbConformalNativeRequest;')();
function prepare(input,mode='auto'){
 const s=input.snappy;
 const bytes=(s.surfaces||[{stlBase64:s.stlBase64}]).map(q=>Buffer.from(q.stlBase64,'base64'));
 return plan(input,bytes,mode)
}
module.exports={prepare};
if(require.main===module)process.stdout.write(JSON.stringify(prepare(JSON.parse(fs.readFileSync(0,'utf8')),process.argv[2]||'auto')));
