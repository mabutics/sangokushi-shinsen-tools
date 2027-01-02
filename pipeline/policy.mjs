import {ability} from '../core.mjs';

import {readFileSync} from 'node:fs';
const adoptions=JSON.parse(readFileSync(new URL('../master/adoptions.json',import.meta.url),'utf8'));

// 同じ日本版・適用期間の観測に限って比較する。
export function priority(o,sources){
  if(['game-screen','screenshot-reviewed','video-reviewed'].includes(o.status))return 1;
  if(o.status==='user-confirmed')return 2;
  if(o.status==='official-image'||sources.find(s=>s.id===o.sourceId)?.kind==='official')return 3;
  return 4;
}
export function preferred(observations,sources){
  const candidates=observations.filter(o=>o.value!=null&&(!o.region||o.region==='JP'));
  const rank=Math.min(...candidates.map(o=>priority(o,sources)));
  const top=candidates.filter(o=>priority(o,sources)===rank);
  if(!top.length||new Set(top.map(o=>o.value)).size>1)return null;
  return {...top[0],rank};
}
export function decisions({generals,sources,conflicts}){
  return conflicts.map(c=>{
    const g=generals.find(g=>g.id===c.generalId);
    if(!g)throw Error(c.generalId);
    const calc=c.field.startsWith('level50.');
    const key=c.field.split('.')[1];
    const fields=calc?['base.'+key,'growth.'+key]:[c.field];
    const proof=fields.map(field=>{
      const e=g.fieldEvidence[field];
      const best=preferred(c.originalSelectedSource && !calc ? [...c.observations].reverse().concat(e.observations) : e.observations,sources);
      const current=field.split('.').reduce((v,k)=>v[k],g);
      if(best&&best.value!==current)throw Error('採用値と優先根拠が不一致 '+g.name+field);
      return best;
    });
    const current=calc?ability(g,key,50):c.field.split('.').reduce((v,k)=>v[k],g);
    if(current!==c.selected)throw Error('差異記録を再確認 '+g.name+c.field);
    const rank=Math.max(...proof.map(o=>o?.rank??5));
    const adoption=adoptions.find(a=>a.generalId===c.generalId && a.field===c.field);
    if(adoption && rank===3 && adoption.selected===current && adoption.selectedSource===c.selectedSource &&
       proof[0].sourceId===adoption.selectedSource && proof[0].status==='official-image' &&
       proof[0].checkedOn<=adoption.approvedOn && ability(g,c.field.split('.').at(-1),50)===current){
      return {...c,previousResolution:c.resolution,resolution:'resolved',reason:adoption.reason,
        adoption:{status:adoption.status,approvedOn:adoption.approvedOn},
        basis:[{sourceId:proof[0].sourceId,checkedOn:proof[0].checkedOn,rank}]};
    }
    const resolved=rank<=2&&(!calc||priority({sourceId:c.sourceId},sources)>rank);
    const reason=resolved?(calc?'初期値と成長値の根拠を優先しLv.50を計算。式は別途検証。':'下位資料より優先。')+(rank===1?'ゲーム画面確認済み':'ユーザー確認済み'):'画面・ユーザーの確定根拠不足または同順位の矛盾';
    const {adoption:oldAdoption,...record}=c;
    return {...record,previousResolution:c.resolution,resolution:resolved?'resolved':'pending',reason,
      basis:proof.map(o=>o?{sourceId:o.sourceId,checkedOn:o.checkedOn,rank:o.rank}:null)};
  });
}
export function classify(db){
  db.conflicts=decisions(db);
  const pending=db.conflicts.filter(c=>c.resolution==='pending').length;
  Object.assign(db.coverage,{conflicts:db.conflicts.length,pending,resolved:db.conflicts.length-pending,
    formulaStatus:'provisional',decisions:db.conflicts.map(({generalId,field,resolution,reason})=>({generalId,field,resolution,reason}))});
}
