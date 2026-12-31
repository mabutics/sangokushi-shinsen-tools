import {readFile,writeFile} from 'node:fs/promises';
const candidate=process.argv[2];if(!candidate)throw new Error('node scripts/import-snapshots.mjs CANDIDATE.json');
const root=new URL('../data/',import.meta.url),target=new URL('bulk/snapshots.json',root);
const [current,incoming,catalog]=await Promise.all([readFile(target,'utf8').then(JSON.parse),readFile(candidate,'utf8').then(JSON.parse),readFile(new URL('source-catalog.json',root),'utf8').then(JSON.parse)]);
const map=new Map(current.map(s=>[s.id,s])),seen=new Set();
for(const snapshot of incoming){
 const source=catalog.find(s=>s.id===snapshot.id);
 if(!source||source.collection!=='enabled'||snapshot.region!=='JP'||snapshot.url!==source.url||snapshot.format!==source.format||!Array.isArray(snapshot.rows)||snapshot.rows.length<source.minRows||seen.has(snapshot.id))throw new Error('取り込み条件不一致: '+snapshot.id);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(snapshot.checkedOn)||snapshot.checkedOn<(map.get(snapshot.id)?.checkedOn??''))throw new Error('確認日が不正または既存より古い: '+snapshot.id);
 seen.add(snapshot.id);map.set(snapshot.id,snapshot);
}
await writeFile(target,JSON.stringify([...map.values()],null,2)+'\n');
console.log('取得成功した '+seen.size+' ソースを入力に反映。未取得ソースは既存入力を保持。build:data・差分・検証・画面確認が別途必要。');
