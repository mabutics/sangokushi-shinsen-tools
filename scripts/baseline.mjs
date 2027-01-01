import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {ranking,STATS,tacticValue} from '../core.mjs';
export const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export function calculated(g,t){
  const ranks=[];
  for(let level=1;level<=50;level++){
    for(const k of [...Object.keys(STATS),'total']){
      ranks.push(digest(ranking(g,k,level).map(r=>[r.general.id,r.value,r.rank])));
    }
  }
  for(const k of Object.keys(STATS))ranks.push(digest(ranking(g,k,1,'growth').map(r=>[r.general.id,r.value,r.rank])));
  return {ranks:digest(ranks),effects:digest(t.map(x=>[x.id,Object.entries(x.levelEffects.endpoints).map(([k,p])=>[k,Array.from({length:10},(_,i)=>tacticValue(p,i+1))])]))};
}
export const read=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)));
export function snapshot(g,t,s,c){
  return {version:'1.25.0',ids:[g,t].map(rows=>rows.map(r=>r.id)),records:[g,t,s,c].map(digest),...calculated(g,t)};
}
