import {STATS,ability} from './core.mjs?v=1.29.0';
import {globalRank} from './repository.mjs?v=1.29.0';

export function difference(a,b){
  if(!Number.isFinite(a)||!Number.isFinite(b))return null;
  return (Math.round(a*100)-Math.round(b*100))/100;
}
export function compareStats(generals,pair,levels){
  const rows=Object.entries(STATS).map(([key,label])=>({key,label,values:[],growth:[],ranks:[]}));
  // Group lookups by level to reuse the ranking cache.
  pair.forEach((g,i)=>{
    for(const r of rows){
      r.values.push(ability(g,r.key,levels[i]));
      r.growth.push(g.growth[r.key]);
      r.ranks.push(globalRank(generals,r.key,levels[i],g.id));
    }
  });
  return rows.map(r=>({...r,delta:difference(...r.values),growthDelta:difference(...r.growth)}));
}
