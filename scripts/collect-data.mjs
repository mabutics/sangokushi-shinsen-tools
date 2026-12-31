import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {extract} from '../pipeline/extract.mjs';
import {robotsAllowed} from '../pipeline/robots.mjs';
const root=new URL('../',import.meta.url),cache=new URL('.cache/collection/',root);
const catalog=JSON.parse(await readFile(new URL('data/source-catalog.json',root),'utf8'));
const args=process.argv.slice(2),fetchMode=args.includes('--fetch'),dateIndex=args.indexOf('--checked-on'),checkedOn=args[dateIndex+1];
const ua='ShinsenDictionaryMaintenance/1.2 (+https://github.com/mabutics/sangokushi-shinsen-tools)';
if(!fetchMode){console.log(JSON.stringify(catalog.map(({id,collection,blocker})=>({id,collection,blocker})),null,2));process.exit(0);}
if(dateIndex<0||!/^\d{4}-\d{2}-\d{2}$/.test(checkedOn))throw new Error('--checked-on YYYY-MM-DD を必須とする');
await mkdir(cache,{recursive:true});
const wait=ms=>new Promise(r=>setTimeout(r,ms)),lastAccess=new Map(),robots=new Map(),receipts=[];
async function get(url){
 const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password||u.search)throw new Error('許可されていないURL形式');
 const origin=u.origin,previous=lastAccess.get(origin)??0;await wait(Math.max(0,2000-(Date.now()-previous)));lastAccess.set(origin,Date.now());
 const id=createHash('sha256').update(url).digest('hex'),bodyPath=new URL(id+'.html',cache),metaPath=new URL(id+'.json',cache);let previousMeta={};
 try{previousMeta=JSON.parse(await readFile(metaPath,'utf8'));}catch{}
 const headers={'User-Agent':ua,'Accept':'text/html,text/plain;q=0.9'};
 if(previousMeta.etag)headers['If-None-Match']=previousMeta.etag;if(previousMeta.lastModified)headers['If-Modified-Since']=previousMeta.lastModified;
 const r=await fetch(url,{headers,redirect:'error',signal:AbortSignal.timeout(15000)});
 if(r.status===304){const body=await readFile(bodyPath,'utf8');receipts.push({url,status:304,checkedOn,sha256:createHash('sha256').update(body).digest('hex')});return body;}
 if(!r.ok)throw new Error('HTTP '+r.status+' '+url);
 if(Number(r.headers.get('content-length'))>5_000_000)throw new Error('取得サイズ超過');
 let bytes=0;const chunks=[];for await(const chunk of r.body){bytes+=chunk.length;if(bytes>5_000_000)throw new Error('取得サイズ超過');chunks.push(chunk);}
 const body=Buffer.concat(chunks).toString('utf8');const sha256=createHash('sha256').update(body).digest('hex');
 await writeFile(bodyPath,body);await writeFile(metaPath,JSON.stringify({url,etag:r.headers.get('etag'),lastModified:r.headers.get('last-modified'),sha256,checkedOn},null,2));
 receipts.push({url,status:r.status,checkedOn,sha256});return body;
}
const snapshots=[],sourceErrors=[];
try{
 for(const source of catalog.filter(s=>s.collection==='enabled')){
  try{
  const days=(Date.parse(checkedOn)-Date.parse(source.policyCheckedOn))/86400000;if(!Number.isFinite(days)||days<0||days>90)throw new Error('取得条件の再確認が必要: '+source.id);
  const origin=new URL(source.url).origin;if(!robots.has(origin))robots.set(origin,await get(origin+'/robots.txt'));
  const decision=robotsAllowed(robots.get(origin),source.url,ua);if(!decision.allowed)throw new Error('robots/用途指定により停止: '+source.id+' '+decision.reason);
  const html=await get(source.url);const rows=extract(html,source);
  snapshots.push({id:source.id,format:source.format,...(source.rarity!==undefined?{rarity:source.rarity}:{}),url:source.url,checkedOn,updatedOn:null,region:source.region,rows});
  }catch(e){sourceErrors.push({sourceId:source.id,url:source.url,error:e.message});}
 }
 await writeFile(new URL('candidate-snapshots.json',cache),JSON.stringify(snapshots,null,2)+'\n');
 await writeFile(new URL('receipt.json',cache),JSON.stringify({checkedOn,status:sourceErrors.length?(snapshots.length?'partial':'failed'):'candidate',receipts,sourceErrors},null,2)+'\n');
 if(sourceErrors.length){console.error(JSON.stringify(sourceErrors,null,2));process.exitCode=1;}
 console.log('取得候補 '+snapshots.length+'一覧を.cache/collection/candidate-snapshots.jsonへ出力。項目差分・適用地域・欠損・不一致を確認し、import-snapshots.mjsで成功したソースのみ統合してbuild:dataを実行する。本番へ自動反映しない。');
}catch(e){await writeFile(new URL('receipt.json',cache),JSON.stringify({checkedOn,status:'failed',error:e.message,receipts},null,2)+'\n');throw e;}
