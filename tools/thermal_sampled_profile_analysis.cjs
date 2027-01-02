'use strict';
// Sampled-line thermal analysis, not a volume-field replacement.
// Use original OpenFOAM raw profile coordinates and declared axes/lines.
const ensure=(v,m)=>{if(!v)throw Error(m)};
function parseLines(source,group){
 const clean=source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\r\n]*/g,'');
 const escaped=group.replace(/[.*+?^$()|[\]\\]/g,'\\$&');
 ensure(/^[A-Za-z_][A-Za-z0-9_]*$/.test(group),'Invalid group');
 const start=clean.match(new RegExp('\\b'+escaped+'\\s*\\{'));
 ensure(start,'Missing declared profile group '+group);
 const open=start.index+start[0].lastIndexOf('{');let depth=0,end=-1;
 for(let i=open;i<clean.length;i++){if(clean[i]==='{')depth++;else if(clean[i]==='}'&&--depth===0){end=i;break}}
 ensure(end>open,'Unclosed profile group');const body=clean.slice(open+1,end);
 ensure(/\bregion\s+metal\s*;/.test(body)&&/\bsetFormat\s+raw\s*;/.test(body),'Expected original metal raw sampling');
 const lines=[];
 for(const m of body.matchAll(/\b([A-Za-z_]\w*)\s*\{([^{}]*)\}/g)){
  const b=m[2];if(!/\btype\s+lineUniform\s*;/.test(b))continue;
  const axis=b.match(/\baxis\s+([xyz])\s*;/)?.[1],a=b.match(/\bstart\s*\(([^()]+)\)\s*;/)?.[1],z=b.match(/\bend\s*\(([^()]+)\)\s*;/)?.[1],n=Number(b.match(/\bnPoints\s+(\d+)\s*;/)?.[1]);
  ensure(axis&&a&&z&&Number.isSafeInteger(n)&&n>1,'Invalid original line '+m[1]);
  const from=a.trim().split(/\s+/).map(Number),to=z.trim().split(/\s+/).map(Number),d='xyz'.indexOf(axis);
  ensure(from.length===3&&to.length===3&&[...from,...to].every(Number.isFinite)&&from[d]!==to[d],'Invalid declared line geometry');
  lines.push({group,name:m[1],axis,d,from,to,n})
 }
 ensure(lines.length&&new Set(lines.map(x=>x.name)).size===lines.length,'Invalid original line catalog');return lines;
}
function parseProfile(source,line){
 const rows=source.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),header=rows.shift();
 ensure(header?.startsWith('#'),'Missing original raw profile header');
 const h=header.slice(1).trim().split(/\s+/),i=h.indexOf('T');
 ensure(h[0]===line.axis&&i>0&&h.lastIndexOf('T')===i,'Temperature or axis header mismatch');
 const values=[],seen=new Set(),span=line.to[line.d]-line.from[line.d],eps=1e-6; // raw OpenFOAM coordinate print precision (m); no clamping
 for(const row of rows){
  ensure(!row.startsWith('#'),'Unexpected extra profile header');
  const tokens=row.split(/\s+/);ensure(tokens.every(x=>/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/.test(x)),'Invalid original numeric token');
  const v=tokens.map(Number);
  ensure(v.length===h.length&&v.every(Number.isFinite),'Invalid raw profile row');
  const x=v[0],temperatureK=v[i],t=(x-line.from[line.d])/span;
  ensure(temperatureK>0&&x>=Math.min(line.from[line.d],line.to[line.d])-eps&&x<=Math.max(line.from[line.d],line.to[line.d])+eps&&!seen.has(x),'Invalid or duplicate source coordinate/temperature');
  seen.add(x);values.push({axisCoordinateM:x,xyzM:line.from.map((a,j)=>j===line.d?x:a+t*(line.to[j]-a)),temperatureK});
 }
 ensure(values.length>0&&values.length<=line.n,'Invalid original sample count');return values;
}
// Discover exact common on-disk write-time spellings; no silent
// intersection of groups or dropping of incomplete time directories.
function discoverTimes(groups,readDirectories){
 ensure(groups.length&&new Set(groups).size===groups.length,'Invalid time groups');
 const catalogs=groups.map(group=>{
  const entries=readDirectories(group).filter(x=>x.isDirectory()).map(x=>x.name);
  const map=new Map();
  for(const name of entries){
   if(!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/.test(name))continue;
   const t=Number(name);ensure(Number.isFinite(t)&&t>=0&&!map.has(t),'Duplicate/nonfinite original time '+group+'/'+name);map.set(t,name)
  }
  ensure(map.size>1,'Insufficient original time directories: '+group);return map
 });
 const times=[...catalogs[0].keys()].sort((a,b)=>a-b);
 for(let i=1;i<catalogs.length;i++)ensure(catalogs[i].size===times.length&&times.every(t=>catalogs[i].has(t)),'Selected groups have different original time coverage');
 return {times,byGroup:new Map(groups.map((g,i)=>[g,catalogs[i]]))};
}
async function analyze({times,lines,load}){
 ensure(Array.isArray(times)&&times.length>1&&times.every((t,i)=>Number.isFinite(t)&&(!i||t>times[i-1])),'Explicit increasing physical times required');
 ensure(lines.length&&new Set(lines.map(x=>x.group+'/'+x.name)).size===lines.length,'Duplicate declared line');
 const samples=[],history=[],sources=[],integral=[],correction=[],maxGap=[];let previous=null,previousMax=null;
 for(const time of times){
  const frame=[];
  // Deliberately only the selected original times, not inferred missing frames.
  for(const line of lines){
   const {text,sourceId}=await load(time,line);
   ensure(typeof sourceId==='string'&&sourceId,'Original source identity required');
   const raw=parseProfile(text,line);
   sources.push({time,group:line.group,line:line.name,sourceId,rows:raw.length});
   for(const row of raw)frame.push({...row,group:line.group,line:line.name,id:line.group+'/'+line.name+'/'+row.axisCoordinateM});
  }
  ensure(new Set(frame.map(v=>v.id)).size===frame.length,'Duplicate sampled identity');
  if(!samples.length){for(const v of frame){samples.push({id:v.id,group:v.group,line:v.line,xyzM:v.xyzM});integral.push(0);correction.push(0);maxGap.push(0)}}
  else ensure(frame.length===samples.length&&frame.every((v,i)=>v.id===samples[i].id&&v.xyzM.every((q,j)=>q===samples[i].xyzM[j])),'Original sample coordinates/order changed');
  let max=-Infinity,min=Infinity;for(const v of frame){max=Math.max(max,v.temperatureK);min=Math.min(min,v.temperatureK)}
  const exact=frame.filter(v=>v.temperatureK===max),near=frame.filter(v=>max-v.temperatureK<=1);
  history.push({timeS:time,sampledMaxK:max,sampledMinK:min,exactSampleCount:exact.length,unique:exact.length===1?{id:exact[0].id,xyzM:exact[0].xyzM}:null,exactLocations:exact.length<=20?exact.map(v=>({id:v.id,xyzM:v.xyzM})):null,within1KSampleCount:near.length});
  for(let i=0;i<frame.length;i++){
   const gap=max-frame[i].temperatureK;maxGap[i]=Math.max(maxGap[i],gap);
   if(previous){const before=previousMax-previous[i].temperatureK;const term=(time-history.at(-2).timeS)*(before*before+gap*gap)/2,y=term-correction[i],sum=integral[i]+y;correction[i]=(sum-integral[i])-y;integral[i]=sum}
  }
  previous=frame;previousMax=max;
 }
 const duration=times.at(-1)-times[0],ranked=samples.map((s,i)=>({...s,rmseK:Math.sqrt(integral[i]/duration),maxDeficitK:maxGap[i]})).sort((a,b)=>a.rmseK-b.rmseK||a.maxDeficitK-b.maxDeficitK||a.id.localeCompare(b.id));
 ensure(ranked.every(x=>Number.isFinite(x.rmseK)&&Number.isFinite(x.maxDeficitK)),'Nonfinite thermal rank');
 const best=ranked[0],bestTiedCandidates=ranked.filter(x=>x.rmseK===best.rmseK&&x.maxDeficitK===best.maxDeficitK).map(x=>({id:x.id,xyzM:x.xyzM,rmseK:x.rmseK,maxDeficitK:x.maxDeficitK})),bestTieCount=bestTiedCandidates.length;
 const candidates=ranked.slice(0,10);for(const c of candidates)c.temperaturesK=[];
 // Re-read each selected candidate's original line from the same source.
 const sourceByKey=new Map(sources.map(x=>[x.time+'/'+x.group+'/'+x.line,x]));
 for(const time of times){
  const cache=new Map();
  for(const c of candidates){
   const key=c.group+'/'+c.line;
   if(!cache.has(key)){
    const line=lines.find(x=>x.group===c.group&&x.name===c.line),raw=await load(time,line);
    ensure(raw.sourceId===sourceByKey.get(time+'/'+key).sourceId,'Original source identity changed between reads');
    cache.set(key,parseProfile(raw.text,line))
   }
   const hit=cache.get(key).find(x=>key+'/'+x.axisCoordinateM===c.id);
   ensure(hit,'Candidate source coordinate missing on repeat read');c.temperaturesK.push(hit.temperatureK)
  }
 }
 return {schema:'foamlens/sampled-profile-thermal-reference/1',timesS:times,sampleRows:samples.length,profileCount:lines.length,history,candidates,bestTieCount,bestTiedCandidates,sources,scope:'Only recorded line-interpolated samples at explicit original times. Not a full-volume maximum, a cell-centre optimizer, a physical installation certificate, or an experimental validation.',metric:'Trapezoidal integral of squared deficit from the maximum of the sampled rows, divided by selected time duration, then square root.'}
}
module.exports={parseLines,parseProfile,discoverTimes,analyze};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),[root,...args]=process.argv.slice(2);
 (async()=>{
  const groupArgs=args.filter(x=>x.startsWith('--groups=')),all=args.filter(x=>x==='--all-times'),raw=args.filter(x=>!x.startsWith('--groups=')&&x!=='--all-times');
  ensure(root&&groupArgs.length<=1&&(all.length===1&&raw.length===0||all.length===0&&raw.length>1),'Usage: case-directory (original-time original-time [...] | --all-times) [--groups=horizontalProfiles,verticalProfiles]');
  const groups=[['additional3DProfiles','additional3DProfiles'],['horizontalProfiles','lineProfiles'],['verticalProfiles','lineProfiles']];
  const chosen=groupArgs.length?groupArgs[0].slice(9).split(','):groups.map(x=>x[0]);
  ensure(chosen.length&&new Set(chosen).size===chosen.length&&chosen.every(g=>groups.some(x=>x[0]===g)),'Invalid explicit profile groups');
  const configs=new Map(),hash=text=>crypto.createHash('sha256').update(text,'utf8').digest('hex');
  const lines=groups.filter(([g])=>chosen.includes(g)).flatMap(([group,name])=>{if(!configs.has(name))configs.set(name,fs.readFileSync(path.join(root,'system',name),'utf8'));return parseLines(configs.get(name),group)});
  ensure(raw.every(x=>/^\d+(?:\.\d+)?$/.test(x)),'Invalid original time directory spelling');
  const explicit=raw.map(Number),timeNames=new Map(explicit.map((t,i)=>[t,raw[i]]));
  const catalog=all.length?discoverTimes(chosen,g=>fs.readdirSync(path.join(root,'postProcessing','metal',g),{withFileTypes:true})):
   {times:explicit,byGroup:new Map(chosen.map(g=>[g,timeNames]))};
  const times=catalog.times;
  const result=await analyze({times,lines,load:async(t,l)=>{const relative=path.join('postProcessing','metal',l.group,catalog.byGroup.get(l.group).get(t),l.name+'.xy');const text=fs.readFileSync(path.join(root,relative),'utf8');return{text,sourceId:crypto.createHash('sha256').update(text,'utf8').digest('hex')}}});
  console.log(JSON.stringify({...result,timeSelection:all.length?'all-present-original-write-times':'explicit-original-times',configs:[...configs].map(([name,text])=>({path:'system/'+name,sha256:hash(text)}))},null,2))
 })().catch(e=>{console.error(e.message);process.exitCode=1})
}
