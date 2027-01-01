import {digest,read,snapshot} from '../scripts/baseline.mjs';
import {priority} from './policy.mjs';
import assert from 'node:assert/strict';

// 凍結した初期データを検証してから、追記形式の改訂を再生する。
export function replay(db,journal){
  const {generals,tactics,sources,conflicts}=db;
  assert.deepEqual(snapshot(generals,tactics,sources,conflicts),read('../tests/baseline'),'1.25.0 原本または計算結果が変化');
  const history=[];
  for(const revision of journal){
    assert(revision.id&&revision.changes.length>0);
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
  Object.assign(db.coverage,{registered:generals.length,knownRoster:db.roster.length,
    playerUsable:generals.filter(g=>g.playerUsable===true).length,
    inherentLinked:generals.filter(g=>g.inherentTacticId).length,
    inheritedLinked:generals.filter(g=>g.inheritedTacticId).length});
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
  if(change.operation==='confirm'){
    assert(collection==='generals'&&from===to&&to!=null);
    const row=db.generals.find(g=>g.id===id);
    const c=db.conflicts.find(c=>c.generalId===id&&c.field===field);
    assert(row&&c&&c.selected===to&&row.fieldEvidence[field]);
    assert.equal(field.split('.').reduce((v,k)=>v[k],row),to);
    assert(source.checkedOn>=row.checkedOn&&db.sources.includes(source));
    assert((source.kind==='private-game'&&status==='game-screen')||
      (source.kind==='official'&&status==='official-image'&&source.url));
    assert(!c.observations.some(o=>o.sourceId===source.id));
    const before={selected:c.selected,selectedSource:c.selectedSource};
    c.observations=[...c.observations];
    c.observations.push({sourceId:source.id,value:to,region,status,checkedOn:source.checkedOn,sourceName:row.name});
    if(c.observations.every(o=>priority(o,db.sources)>=priority({status},db.sources))){
      c.originalSelectedSource??=c.selectedSource;
      c.selectedSource=source.id;
    }
    return before;
  }
  if(change.operation==='add'){
    assert(['generals','tactics'].includes(collection)&&from===null&&id===to.id);
    assert(/^[gt]-[a-z0-9-]+$/.test(id)&&id.startsWith(collection==='generals'?'g-':'t-'));
    assert(![...db.generals,...db.tactics].some(x=>x.id===id),'既存IDの再利用');
    assert(!db[collection].some(x=>x.name===to.name),'既存名との重複');
    assert(source.kind==='official'&&effectiveOn||['game-screen','user-confirmed'].includes(status),'新規追加の根拠不足');
    assert(to.sources.includes(source.id)&&to.checkedOn===source.checkedOn);
    db[collection].push(structuredClone(to));
    if(collection==='generals'){
      db.roster.push({id:'r-'+id,name:to.name,rarity:to.rarity,source:source.id,checkedOn:source.checkedOn,playerUsable:to.playerUsable});
    }
    return null;
  }
  assert(!change.operation||change.operation==='update');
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
  if(field==='name'&&collection==='generals'){
    const item=db.roster.find(x=>x.name===from&&x.rarity===row.rarity);
    assert(item);
    item.name=to;
  }
  row[field]=structuredClone(to);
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
