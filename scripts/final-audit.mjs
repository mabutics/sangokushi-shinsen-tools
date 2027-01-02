import {read} from './baseline.mjs';
import {validateEvents} from '../pipeline/exchanges.mjs';
import {ability,ranking,STATS,tacticValue,validateData} from '../core.mjs';
import assert from 'node:assert/strict';
import {writeFileSync,readFileSync} from 'node:fs';
import {project} from '../pipeline/publish.mjs';
const [generals,tactics,sources,meta,roster,events,conflicts]=['generals','tactics','sources','meta','roster','../master/events','conflicts'].map(read);
const db={generals,tactics,sources,meta,roster,events};
const path=p=>new URL('../'+p,import.meta.url);
assert.deepEqual(validateData(generals,tactics,sources),[]);
validateEvents(events,db);
assert.equal(project(db),readFileSync(path('data/dictionary.json'),'utf8'));
const count=(a,f)=>a.filter(f).length;
const unique=a=>new Set(a).size;
const keys=Object.keys(STATS);
const n=generals.length,m=tactics.length;
const sid=new Set(sources.map(s=>s.id));
const tid=new Set(tactics.map(t=>t.id));
for(const a of [generals,tactics]){
 for(const key of ['id','name'])assert.equal(unique(a.map(r=>r[key])),a.length);
 for(const r of a){
  assert(r.name.trim()&&r.kana.trim()&&r.verification&&r.checkedOn&&typeof r.playerUsable==='boolean',r.id);
  assert(r.sources.length&&r.sources.every(s=>sid.has(s)),r.id);
 }
}
let raw=0,comp=0,rounded=0,baseScreen=0,growthScreen=0;
const diffs=[],observed={},cent=x=>Math.round(x*100);
for(const g of generals){
 assert(tid.has(g.inherentTacticId));
 assert(g.inheritanceStatus==='linked'?tid.has(g.inheritedTacticId):g.inheritanceStatus==='none'&&g.inheritedTacticId==null);
 assert(['魏','蜀','呉','群','漢'].includes(g.faction)&&Number.isInteger(g.cost)&&g.cost>0&&Number.isInteger(g.rarity)&&g.rarity>=1&&g.rarity<=5);
 assert(Object.keys(g.aptitudes).length===5&&Object.values(g.aptitudes).every(x=>['S','A','B','C'].includes(x)));
 for(const k of keys){
  for(const f of ['base','growth']){
   const v=g[f][k];
   assert(Number.isFinite(v)&&v>=0&&cent(v)/100===v,g.name+k);
   if(g.fieldEvidence[f+'.'+k].observations.some(o=>o.status==='game-screen'&&o.value===v)){
    if(f==='base')baseScreen++;else growthScreen++;
   }
  }
  for(let level=1;level<=50;level++){
   const value=ability(g,k,level);
   const ideal=g.base[k]+g.growth[k]*(level-1);
   assert.equal(value,Number(ideal.toFixed(2)));
   assert.equal(Number(value.toFixed(2)),value);
   if(ideal!==value)rounded++;
   raw++;
  }
  const calc=ability(g,k,50),selected=g.reportedLevels?.[50]?.[k];
  if(selected!=null){
   comp++;
   if(calc!==selected)diffs.push([g.name,STATS[k],calc,selected]);
  }
  for(const o of g.fieldEvidence['reportedLevels.50.'+k]?.observations??[]){
   if(o.value==null)continue;
   const z=observed[o.status]??={total:0,diff:0};
   z.total++;if(o.value!==calc)z.diff++;
  }
 }
}
let checks=0,rankImpact=0;
for(let l=1;l<=50;l++)for(const k of [...keys,'total']){
 const rows=ranking(generals,k,l);
 const points=g=>(k==='total'?keys:[k]).reduce((s,key)=>s+cent(g.base[key])+cent(g.growth[key])*(l-1),0);
 const active=generals.filter(g=>g.playerUsable);
 const values=active.map(points);
 assert.equal(rows.length,active.length);
 for(const r of rows){
  const p=points(r.general);
  assert.equal(r.value,p/100);
  assert.equal(r.rank,1+count(values,v=>v>p));checks++;
 }
 if(l===50){
  const alt=active.map(g=>(k==='total'?keys:[k]).reduce((s,key)=>s+cent(g.reportedLevels?.[50]?.[key]??ability(g,key,50)),0));
  for(const r of rows)if(r.rank!==1+count(alt,v=>v>alt[active.indexOf(r.general)]))rankImpact++;
 }
}
let pairs=0,rates=0;
for(const t of tactics){
 assert(['S','A','B','C','D'].includes(t.rank)&&['指揮','アクティブ','突撃','パッシブ','内政','兵種','陣法'].includes(t.type));
 assert(t.activationConditions&&t.target&&t.description&&t.effectCategory&&t.applicableTroops.length);
 assert(Number.isFinite(t.activationRate)&&t.activationRate>=0&&t.activationRate<=1);
 const e=t.levelEffects.endpoints;
 assert(Object.keys(e).length&&t.levelEffects.interpolation==='linear');
 const rate=e.activationRatePercent??e['発動率%'];
 if(rate){assert.equal(rate[1]/100,t.activationRate,t.name);rates++}
 for(const p of Object.values(e)){
  assert(p.length===2&&p.every(Number.isFinite));
  for(let l=1;l<=10;l++)assert(Math.abs(tacticValue(p,l)-(p[0]*(10-l)+p[1]*(l-1))/9)<1e-8);
  pairs++;
 }
}
const journal=read('../master/revisions');
const ledger=read('history').history;
assert.deepEqual(ledger.map(h=>[h.revision,h.id,h.field,h.to]),journal.flatMap(r=>r.changes.map(c=>[r.id,c.id,c.field,c.to])));
for(const t of tactics){
 if(t.detailCapture)assert(sid.has(t.detailCapture.sourceId));
 if(t.detailCapture?.maximum)assert(sid.has(t.detailCapture.maximum.sourceId));
}
for(const g of generals)if(g.capture)assert(sid.has(g.capture.sourceId));
const conditions=events.flatMap(e=>e.allOf);
const pending=conflicts.filter(c=>c.resolution==='pending');
const rows=events.map(e=>{
 const t=tactics.find(t=>t.id===e.tacticId);
 const req=e.allOf.map(c=>(c.generalIds?c.generalIds.map(id=>generals.find(g=>g.id===id).name).join('／'):c.faction+'★'+c.rarity)+' ×'+c.count).join(' ＋ ');
 return '|'+[e.id,e.year+'年'+(e.month?e.month+'月':''),e.name,t.name,req,e.second].join('|')+'|';
});
const measured=read('../master/level-observations');
const comparisons=measured.map(o=>{
 const t=tactics.find(t=>t.id===o.tacticId);
 assert(t&&t.name===o.name&&o.status==='game-screen'&&o.checkedOn&&o.source);
 const p=t.levelEffects.endpoints[o.key];
 assert.equal(p[0],o.start);
 const est=tacticValue(p,o.level);
 return [t.name,o.key,o.value,est.toFixed(2),o.value===Number(est.toFixed(2))?'一致':'要検証'];
});
const report=`# 初期マスターDB最終監査 ｜ ${meta.version} ベータ

2027-01-02 日本版。比較基準は1.26.3（d2f011a、263武将・402戦法）。件数は入力から再集計。node scripts/final-audit.mjs --write で更新、引数なしで保存済み報告と照合する。

## 判定

収録範囲の必須欄と事件の画面表示条件は充足。初期入力作業は完了、ゲーム仕様の最終検証は未完了。正式版への移行を保留する。日本版全体の母数は不明。

|対象|充足・整合性|画面根拠の範囲|
|---|---|---|
|武将|ID・名前各${n}種。読み・陣営・星・コスト・5適性・使用可否・出典・確認状態・固有参照 ${n}/${n}。継承あり${count(generals,g=>g.inheritanceStatus==='linked')}、なし${count(generals,g=>g.inheritanceStatus==='none')}|名鑑等の画面記録 ${count(generals,g=>g.capture)}人。初期値・成長各${n*6}項目中、画面一致 ${baseScreen}・${growthScreen}。最新日本版全項目確認済み${count(generals,g=>g.verification.latestJapaneseRules)}人|
|戦法|ID・名前各${m}種。読み・品質・タイプ・発動率と条件・対象・説明・効果端点・適用兵種・効果分類・使用可否・出典と確認記録 ${m}/${m}|詳細画面の記録 ${count(tactics,t=>t.detailCapture)}件。残りは資料・カード等による個別確認。一般読み${count(tactics,t=>t.kanaStatus==='editorial')}件。全数実測を意味しない|
|事件|交換先 ${events.length}/${count(tactics,t=>t.acquisition==='event')}、必要枠${conditions.length}、名指し候補の延べ参照${conditions.flatMap(c=>c.generalIds??[]).length}、必要枚数の単純合計${conditions.reduce((s,c)=>s+c.count,0)}枚|全件で事件年表と消費欄を確認。月表示あり${count(events,e=>e.month!=null)}件。年のみの表示は月をnullとした|

ID重複、参照切れ、構造検査での異常、必須欄の欠損は0。追記履歴と生成履歴のID・項目・値を照合。保存した配信用JSONと正本の再投影をバイト比較。既存の観測と履歴は凍結入力および追記履歴に残す。交換条件の正本は master/events.json。戦法側の旧 exchangeRequirements:null と確認文は取得当時の記録で、現在の判定には使わない。一般読みや資料値は画面確認と区別する。

## 能力・ランキング

Lv.1～50の6能力 ${raw}点を初期値＋成長×(Lv−1)の独立計算と比較。入力は小数2桁以内。内部では両入力を100倍して整数に丸めて加算し、100で割る。画面はtoFixed(2)。浮動小数点の単純加算と厳密等値にならない${rounded}点も2桁表示では全件一致。6能力と合計の${checks}順位を上位人数＋1と照合し差0。全武将の各レベルをゲーム画面で実測したものではない。

Lv.50掲載値${comp}項目中${comp-diffs.length}一致。Lv.50の比較資料はゲーム実測ではない。公式画像の観測${observed['official-image'].total}件は差${observed['official-image'].diff}、外部資料の観測${observed['source-reported'].total}件は差${observed['source-reported'].diff}（重複資料を含む）。補正のないLv.2～50のゲーム画面一式はない。40Y呂布の育成画面は補正を分離できず比較対象外。掲載値優先に仮変更した場合のみLv.50で延べ${rankImpact}順位が変わる。実データと現行式は維持。

|武将|能力|計算|比較資料|
|---|---|---:|---:|
${diffs.map(r=>'|'+r.join('|')+'|').join('\n')}

資料差${unique(conflicts.map(c=>c.generalId))}人${conflicts.length}件中、解決${conflicts.length-pending.length}件。上表は既に画面の初期値・成長を優先したもの。再調査対象に戻さない。
${conflicts.filter(c=>c.adoption).map(c=>c.name+' '+c.field+' 採用 '+c.selected+'（'+sources.find(s=>s.id===c.selectedSource)?.url+'）。旧Wiki '+c.observations[0].value+'。'+c.reason+' '+c.adoption.approvedOn).join('\n')}
${pending.map(c=>c.name+' '+c.field+' 採用 '+c.selected+'（'+sources.find(s=>s.id===c.selectedSource)?.url+'）。旧Wiki '+c.observations[0].value+'。画面またはユーザーの独立した確定に至らず保留。').join('\n')}

## 戦法の端点と中間表示

固定範囲${tactics.reduce((n,t)=>n+Object.keys(t.levelEffects.fixedRanges??{}).length,0)}件は補間対象外。登録済み${pairs}組でLv.1・10端点とLv.2～9の線形補間${pairs*8}点を別式で照合。発動率は0～1、端点の発動率は百分率。${rates}件の明示キーで最大時と一致。残りは単一値等で同一の端点照合は対象外。二喬の強化画面にあるLv.2を別記録とし、既存端点は変更していない。

|戦法|項目|画面%|補間%|判定|
|---|---|---:|---:|---|
${comparisons.map(r=>'|'+r.join('|')+'|').join('\n')}

無垢なる花の表示差は切り捨て、内部精度、端点の適用時期を特定できない。能力値の処理とは別課題。取得済みの構造化入力と公開項目を照合した範囲で、今回の交換欄の未反映なし。過去動画の全フレーム再読や説明全文の再検証は行っていない。

## 事件交換一覧

日本版の提供動画 jp-event-map-20270102 の秒位置。＋は全条件、／は候補群から指定枚数。全件消費。複数候補で同名の複数枚が使えるか、SP版への代替や画面外の制約は未確定。選択操作は行っていない。交換素材表示の不足画面なし。

|事件ID|年代|事件名|戦法|必要素材|秒|
|---|---|---|---|---|---:|
${rows.join('\n')}

## 残件

初期マスター完成承認済み。能力値の内部精度と無垢なる花の補間は現行維持。交換候補の重複・SP代替は手持ち管理時に検証。正式版前に最新日本版の名簿・適用仕様・再利用条件を確認する。初回シーズン、期間別条件、シミュレーション向け効果・戦闘処理、NPC・土地、画像、所持・編成は対象外。
`;
if(process.argv.includes('--write'))writeFileSync(path('FINAL_DATA_AUDIT.md'),report);
else assert.equal(readFileSync(path('FINAL_DATA_AUDIT.md'),'utf8').replaceAll('\r\n','\n'),report);

