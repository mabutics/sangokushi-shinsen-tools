import {digest,read,snapshot} from '../scripts/baseline.mjs';
import {priority} from './policy.mjs';
import assert from 'node:assert/strict';

// 凍結した初期データを検証してから、追記形式の改訂を再生する。
export function replay(db,journal){
  const {generals,tactics,sources,conflicts}=db;
  assert.deepEqual(snapshot(generals,tactics,sources,conflicts),read('../tests/baseline'),'1.25.0 原本または計算結果が変化');
  const history=[];
  for(const revision of journal){
    assert(!history.some(h=>h.revision===revision.id));
    const source=revision.source;
    assert(!sources.some(s=>s.id===source.id));
    sources.push(source);
    for(const change of revision.changes){
      const before=applyChange(db,revision,change);
      history.push({revision:revision.id,sourceId:source.id,checkedOn:source.checkedOn,
        effectiveOn:revision.effectiveOn,region:revision.region,reason:revision.reason,...change,before});
    }
  }
  return {history,checksum:digest(history)};
}
const writable={
  tactics:['name','kana','rank','type','description','activationConditions','target','activationRate','levelEffects','effectCategory','applicableTroops','playerUsable'],
  generals:['name','kana','faction','base','growth','aptitudes','cost','inherentTacticId','inheritedTacticId','playerUsable']
};
export function applyChange(db,revision,change){
  const {source,region,effectiveOn,reason,status}=revision;
  const {collection,id,field,from,to}=change;
  assert(region==='JP'&&reason?.trim()&&/^\d{4}-\d{2}-\d{2}$/.test(source.checkedOn));
  assert(effectiveOn===null||(/^\d{4}-\d{2}-\d{2}$/.test(effectiveOn)&&effectiveOn<=source.checkedOn),'予告は適用不可');
  assert(writable[collection]?.includes(field)&&to!=null&&to!=='','削除・ID変更・未知項目は保留');
  const row=db[collection].find(x=>x.id===id);
  assert(row&&db.sources.some(s=>s.id===source.id));
  assert.deepEqual(row[field]??null,from,'更新元不一致 '+id);
  assert(source.checkedOn>=row.checkedOn,'資料が古い');
  const observation={sourceId:source.id,region,status,checkedOn:source.checkedOn,value:to};
  const rank=priority(observation,db.sources);
  const review=revision.review?.decision==='approved'&&!!revision.review.reference;
  const appliedUpdate=rank===3&&source.kind==='official'&&effectiveOn&&effectiveOn>row.checkedOn;
  assert(review||rank<=2||appliedUpdate||(from===null&&rank===3),'根拠不足・矛盾は要確認');
  if(from!==null&&!appliedUpdate&&!review){
    const old=row.fieldEvidence?.[field]?.observations??[];
    assert(old.length&&old.every(o=>priority(o,db.sources)>rank),'既存の確認値を保護');
  }
  if(['base','growth','aptitudes'].includes(field)){
    assert.deepEqual(Object.keys(to).sort(),Object.keys(from).sort());
    assert(Object.values(to).every(v=>v!=null));
  }
  if(field==='levelEffects')for(const [key,p] of Object.entries(from?.endpoints??{})){
    assert(p.every((v,i)=>v==null||Number.isFinite(to.endpoints?.[key]?.[i])),'効果欠落');
  }
  row[field]=to;
  if(!row.sources.includes(source.id))row.sources.push(source.id);
  row.checkedOn=source.checkedOn;
  if(collection==='generals'){
    for(const key of ['base','growth','aptitudes'].includes(field)?Object.keys(to):[null]){
      const path=key?field+'.'+key:field;
      if(key&&to[key]===from[key])continue;
      const e=row.fieldEvidence[path]??={observations:[]};
      e.observations.push({...observation,value:key?to[key]:to});
      Object.assign(e,{selectedSource:source.id,status});
    }
  }
  return from;
}
