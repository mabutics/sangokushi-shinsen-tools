import {normalize} from './core.mjs?v=1.30.0';

const values=x=>[...new Set([x].flat().filter(Boolean))];
const byKana=new Intl.Collator('ja');
// ゲーム表示の複合語だけを検索用に分解。説明から効果を推測しない。
export function tagsOf(t){
  return values(values(t.effectCategory).flatMap(label=>{
    const parts=/^(計略|兵刃)(単体|複数)$/.exec(label);
    return parts?[label,parts[1],parts[2]]:[label];
  }));
}
export function catalog({generals,tactics,events}){
  const entries=new Map(tactics.map(t=>[t.id,{
    t,owners:[],teachers:[],methods:[],categories:values(t.effectCategory),tags:tagsOf(t),
    names:[normalize(t.name),normalize(t.kana)],body:normalize(t.description),
    rate:t.activationRate==null?null:Math.round(t.activationRate*1e6)/1e4
  }]));
  for(const g of generals){
    entries.get(g.inherentTacticId)?.owners.push(g);
    entries.get(g.inheritedTacticId)?.teachers.push(g);
  }
  const materials=new Map(generals.map(g=>[g.id,[]]));
  for(const event of events){
    const item=entries.get(event.tacticId);
    item.event=event;
    for(const g of generals){
      const named=event.allOf.some(c=>c.generalIds?.includes(g.id));
      const candidate=event.allOf.some(c=>!c.generalIds && c.faction===g.faction && c.rarity===g.rarity);
      if(named||candidate)materials.get(g.id).push({item,named,candidate});
    }
  }
  for(const row of entries.values()){
    if(row.owners.length)row.methods.push('固有');
    if(row.teachers.length)row.methods.push('継承');
    if(row.event)row.methods.push('事件');
  }
  return {entries,materials,rows:[...entries.values()]};
}

export function selectTactics(rows,filter={}){
  const q=normalize(filter.q),body=normalize(filter.body);
  const score=r=>!q?0:r.names.includes(q)?0:r.names.some(n=>n.startsWith(q))?1:2;
  return rows.filter(r=>
    (!q||r.names.some(n=>n.includes(q)))&&(!body||r.body.includes(body))&&
    (!filter.rank||r.t.rank===filter.rank)&&(!filter.type||r.t.type===filter.type)&&
    (!filter.troop||r.t.applicableTroops?.includes(filter.troop))&&
    (!filter.method||r.methods.includes(filter.method))&&
    (!filter.category||r.tags.includes(filter.category))&&
    (filter.min==null||filter.min===''||r.rate!=null&&r.rate>=Number(filter.min))&&
    (filter.max==null||filter.max===''||r.rate!=null&&r.rate<=Number(filter.max))
  ).sort((a,b)=>score(a)-score(b)||
    (filter.sort==='rate'?(b.rate??-1)-(a.rate??-1):
     filter.sort==='rank'?'SABCD'.indexOf(a.t.rank)-'SABCD'.indexOf(b.t.rank):0)||
    byKana.compare(a.t.kana,b.t.kana)||byKana.compare(a.t.name,b.t.name));
}
