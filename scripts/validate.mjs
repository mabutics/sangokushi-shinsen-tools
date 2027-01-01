import {effectErrors} from '../effects.mjs';
import {decisions} from '../pipeline/policy.mjs';
import {readFile,writeFile} from 'node:fs/promises';
import {STATS,ability,validateData,coverageReport} from '../core.mjs';
import {approvedPortrait} from '../portraits.mjs';
const read=async name=>JSON.parse(await readFile(new URL(`../data/${name}.json`,import.meta.url),'utf8'));
const [generals,tactics,sources,roster,meta]=await Promise.all(['generals','tactics','sources','roster','meta'].map(read));
const errors=validateData(generals,tactics,sources);
for(const g of generals)for(const [field,e]of Object.entries(g.fieldEvidence??{})){if(e.selectedSource!==null&&!sources.some(s=>s.id===e.selectedSource))errors.push('項目出典不正: '+g.id+'/'+field);for(const o of e.observations)if(!sources.some(s=>s.id===o.sourceId)||!/^\d{4}-\d{2}-\d{2}$/.test(o.checkedOn))errors.push('観測記録不正: '+g.id+'/'+field);}
const coverage=await read('coverage');if(coverage.registered!==generals.length||coverage.knownRoster!==roster.length)errors.push('充足率レポートとデータ件数が不一致');
for(const t of tactics)errors.push(...effectErrors(t));
const conflicts=await read('conflicts');
const checked=decisions({generals,sources,conflicts});
if(checked.some((c,i)=>c.resolution!==conflicts[i].resolution||c.reason!==conflicts[i].reason)||
   coverage.pending!==checked.filter(c=>c.resolution==='pending').length||
   coverage.pending+coverage.resolved!==conflicts.length)errors.push('資料差の集計・採用根拠不整合');
const allIds=new Set([...generals,...tactics].map(x=>x.id));
const eventIds=new Set(tactics.filter(t=>t.acquisition==='event').map(t=>t.id));
const linked=new Set();
for(const g of generals){
 if(!['none','linked','unknown'].includes(g.inheritanceStatus)||(g.inheritanceStatus==='linked')!==(g.inheritedTacticId!=null))errors.push('継承状態不整合 '+g.id);
 for(const id of [g.inherentTacticId,g.inheritedTacticId].filter(Boolean)){
   linked.add(id);
   if(eventIds.has(id))errors.push('事件戦法を武将に直接紐付け '+id);
 }
}
for(const t of tactics)if(!linked.has(t.id)&&!eventIds.has(t.id))errors.push('取得関係なし '+t.id);
for(const h of (await read('history')).history){
 if(!allIds.has(h.id)||!sources.some(s=>s.id===h.sourceId))errors.push('履歴参照不正 '+h.id);
}
const portraits=await read('portraits');
for(const g of generals){const p=portraits[g.id];if(!p||p.generalId!==g.id)errors.push(`画像参照不正: ${g.id}`);else if(p.path!==null&&(!approvedPortrait(p)||meta.portraitPolicy==='hold'))errors.push(`画像登録の許諾・保留条件違反: ${g.id}`);}
for(const id of Object.keys(portraits))if(!generals.some(g=>g.id===id))errors.push(`画像の武将参照不正: ${id}`);
for(const r of roster)if(!r.id||!sources.some(s=>s.id===r.source))errors.push(`名簿出典/ID不正: ${r.name}`);
if(new Set(roster.map(g=>`${g.rarity}:${g.name}`)).size!==roster.length)errors.push('参考名簿に重複があります。');
for(const g of generals)for(const s of Object.keys(STATS))if(ability(g,s,50)>meta.chartMaximum)errors.push(`固定尺度超過: ${g.id}/${s}`);
const report={checkedOn:meta.checkedOn,...coverageReport(generals,tactics,roster,coverage),errors,releaseBlockers:meta.releaseBlockers};
await writeFile(new URL('../data/validation-report.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({...report,missingCandidates:`${report.missingCandidates.length}人（詳細はdata/validation-report.json）`},null,2));
if(errors.length)process.exitCode=1;
