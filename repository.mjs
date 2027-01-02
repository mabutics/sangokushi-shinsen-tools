import {validateData,ranking} from './core.mjs?v=1.31.0';
export async function loadDictionary(){
  const url=new URL('./data/dictionary.json',import.meta.url);
  url.search=new URL(import.meta.url).search;
  const response=await fetch(url);
  if(!response.ok)throw Error('辞典 HTTP '+response.status);
  const data=await response.json();
  if(data.meta.version!=='1.31.0'||data.meta.region!=='JP')throw Error('辞典の版または地域が一致しません');
  const errors=validateData(data.generals,data.tactics,data.sources);
  if(errors.length)throw Error('データ整合性エラー：'+errors[0]);
  for(const group of ['sources','generals','tactics']){
    data[group+'ById']=new Map(data[group].map(item=>[item.id,item]));
  }
  data.eventByTactic=new Map(data.events.map(e=>[e.tacticId,e]));
  return data;
}
// 詳細・比較の順位は常に全武将。絞り込みランキングとは共有しない。
const cache=new WeakMap();
export function globalRank(generals,key,level,id){
  let entry=cache.get(generals);
  if(!entry||entry.level!==level){
    entry={level,stats:new Map()};
    cache.set(generals,entry);
  }
  if(!entry.stats.has(key)){
    const rows=ranking(generals,key,level);
    entry.stats.set(key,new Map(rows.map(r=>[r.general.id,r.rank+'位 / '+rows.length+'人'])));
  }
  return entry.stats.get(key).get(id)??'集計対象外';
}
