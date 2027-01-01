import {readFile,writeFile} from 'node:fs/promises';
import {validateData,STATS,TROOPS,ability} from '../core.mjs';
const read=async file=>JSON.parse(await readFile(new URL('../data/'+file+'.json',import.meta.url),'utf8'));
const [gs,ts,ss,cs,meta,roster]=await Promise.all(['generals','tactics','sources','conflicts','meta','roster'].map(read));
const errors=validateData(gs,ts,ss),byId=new Map(ts.map(t=>[t.id,t])),keys=Object.keys(STATS);
const empty=v=>v==null||v===''||Array.isArray(v)&&!v.length;
const group=(rows,key)=>Object.values(Object.groupBy(rows,key)).filter(a=>a.length>1);
const names=a=>a.map(g=>g.name).join('、')||'なし';
const ident=g=>[g.name,g.rarity,g.variant].join('/');
for(const [label,rows,key] of [['武将ID',gs,g=>g.id],['武将名・星・版',gs,ident],['戦法ID',ts,t=>t.id],['戦法名',ts,t=>t.name],['出典ID',ss,s=>s.id],['参考名簿',roster,g=>g.rarity+g.name]]){
 for(const dup of group(rows,key))errors.push(label+'重複 '+key(dup[0]));
}
for(const r of roster)if(!gs.some(g=>g.rarity===r.rarity&&g.name===r.name))errors.push('未収録 '+r.name);
const required=['id','name','variant','kana','faction','rarity','cost','inherentTacticId','playerUsable','sources','checkedOn'];
const missing=g=>[...required.filter(k=>empty(g[k])),...keys.flatMap(k=>['base','growth'].filter(f=>empty(g[f]?.[k])).map(f=>f+'.'+k)),...Object.keys(TROOPS).filter(k=>empty(g.aptitudes?.[k])).map(k=>'aptitudes.'+k)];
const diff=[];
for(const g of gs){
 if(!Number.isInteger(g.cost)||![true,false,null].includes(g.playerUsable)||!Number.isFinite(Date.parse(g.checkedOn)))errors.push('型・日付 '+g.name);
 if(g.sources.some(id=>!ss.some(s=>s.id===id)))errors.push('出典参照 '+g.name);
 for(const k of keys){
  const v=ability(g,k,50),r=g.reportedLevels?.[50]?.[k];
  if(v!=null&&(!Number.isFinite(v)||v<0||v>meta.chartMaximum))errors.push('尺度外 '+g.name+k);
  if(v!=null&&r!=null&&Math.round(v*100)!==Math.round(r*100))diff.push(g.name+' '+STATS[k]+' '+v+' / '+r);
 }
}
const repeated=group(gs.filter(g=>keys.every(k=>g.reportedLevels?.[50]?.[k]!=null)),g=>keys.map(k=>g.reportedLevels[50][k]).join('/'));
const fields={rank:'ランク',type:'種別',activationRate:'発動率',activationConditions:'条件',target:'対象',description:'説明',levelEffects:'レベル効果',playerUsable:'使用可否'};
const lacks=(t,k)=>k==='activationRate'&&t.levelEffects?.endpoints.activationRatePercent?.every(Number.isFinite)?false:empty(t[k]);
const lacking=t=>t?.detailCapture?.level===1&&Object.values(t.levelEffects.endpoints).some(pair=>pair[1]==null)?'Lv.10未確認：'+Object.entries(t.levelEffects.endpoints).filter(([,p])=>p[1]==null).map(([k])=>k==='activationRatePercent'?'発動率':k).join('、'):t?.detailCapture?.pending?'末尾未確認：'+t.detailCapture.pending:t?Object.entries(fields).filter(([k])=>lacks(t,k)).map(([,v])=>v).join('、')||'なし':'参照なし';
const optional=g=>g.introducedSeason==null;
const report=['# 武将DB監査 '+meta.checkedOn+' / '+meta.version,'',
'再実行は node scripts/build-data.mjs → node scripts/validate.mjs → node scripts/audit.mjs --write。未確認と0を区別する。名簿外の未発見武将は集計できない。','',
'## 辞典の必須項目','',
'名簿 '+gs.length+'件中、必須項目充足 '+gs.filter(g=>!missing(g).length).length+'件。使用可否不明はランキングから除外。ゲーム仕様の公式確認とは別に集計。','',
...gs.filter(g=>missing(g).length).map(g=>'- '+g.name+' '+missing(g).join('、')),
'','ID・同一名同一星同一版の重複、参照、数値範囲、読み分割、同名版の読み一致などのエラー '+errors.length+'件。'+errors.join('、'),
'','## 資料差と再確認候補','',
'未解決 '+cs.filter(c=>c.resolution==='pending').length+'件、解決済み '+cs.filter(c=>c.resolution==='resolved').length+'件。過去の資料差 '+cs.length+'件 / '+new Set(cs.map(c=>c.generalId)).size+'人。下表の資料差は [原値と出典](data/conflicts.json) の項目名。範囲内でも正確さを保証しない。','',
'重点確認する読み '+names(gs.filter(g=>g.kanaStatus.includes('要確認'))),'',
'Lv.50の全6掲載値が同じ組（別版も含む。誤記とは断定しない） '+(repeated.map(names).join(' / ')||'なし'),'',
'Lv.50の計算値 / 掲載値が異なる項目 '+diff.length+'件。推測による上書きは行わない。','',...diff.map(x=>'- '+x),'',
'## 後続工程と任意項目','',
'継承なし '+gs.filter(g=>g.inheritanceStatus==='none').length+'件、未確認 '+gs.filter(g=>g.inheritanceStatus==='unknown').length+'件。初回実装時期の未記録 '+gs.filter(optional).length+'件は完成判定外。現行の利用・獲得条件は別途管理する。','',
'戦法 '+ts.length+'件。以下の欠損数は戦法単位で、非該当の可能性を含む。レベル効果は中間レベルまで確定したことを意味しない。','',
...Object.entries(fields).map(([k,v])=>'- '+v+' '+ts.filter(t=>lacks(t,k)).length+'件'),'',
'## 武将別の全件明細','',
'|武将|読み|必須欠損|資料差|初回実装（任意）|継承|固有戦法の未記録欄|',
'|---|---|---|---|---|---|---|',
...gs.map(g=>[g.name,g.kana,missing(g).join('、')||'なし',cs.filter(c=>c.generalId===g.id).map(c=>c.field).join('、')||'なし',g.introducedSeason??'未記録',byId.get(g.inheritedTacticId)?.name??(g.inheritanceStatus==='none'?'なし':'未確認'),lacking(byId.get(g.inherentTacticId))].join('|')).map(s=>'|'+s+'|'),''];
export const output=report.join('\n');
if(process.argv.includes('--write'))await writeFile(new URL('../DB_AUDIT.md',import.meta.url),output);
console.log(report.slice(0,20).join('\n'));
if(errors.length)process.exitCode=1;

