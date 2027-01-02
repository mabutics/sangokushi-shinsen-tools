import {attachEvents} from '../pipeline/exchanges.mjs';
import {project} from '../pipeline/publish.mjs';
import {replay} from '../pipeline/master.mjs';
import {classify} from '../pipeline/policy.mjs';
import {tacticMetrics} from '../core.mjs';
import {applyEvents} from '../pipeline/events.mjs';
import {applyNative} from '../pipeline/shu-native.mjs';
import {applyInherited} from '../pipeline/wei-inherited.mjs';
import {mergeBulk} from '../pipeline/merge.mjs';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {officers,images,roster5,roster4,checkedOn} from '../data/reviewed.mjs';
import {reviews} from '../data/tactic-reviews.mjs';
import {additions,additionImages} from '../data/additions.mjs';
import {lowRarity,lowTactics} from '../data/low-rarity.mjs';
import {portraitReviews} from '../data/portrait-reviews.mjs';
officers.push(...additions);Object.assign(images,additionImages);
const root=new URL('../data/',import.meta.url);
await mkdir(root,{recursive:true});
const stats=['strength','intelligence','leadership','speed','politics','charm'];
const troops=['cavalry','shield','archer','spear','siege'];
const generals=[],tactics=[],sources=[];
for(const [id,name,kana,faction,rarity,cost,base,growth,apt,season,slug,updated,inherent,type,summary,inherited,rate] of officers){
  const sourceId=`src-${id}`,revisionId=`${id}-r1`;
  sources.push({id:sourceId,title:`真戦ナビ：${name}`,url:`https://sangokushi-shinsen.com/${slug}/`,publisher:'真戦ナビ',kind:'secondary',publishedOrUpdatedOn:updated,checkedOn,method:'公開記事と記事内Lv.1画像の目視転記・更新注記との照合',imageReference:`https://sangokushi-shinsen.com/wp-content/uploads/${images[id]}`,rights:'画像・本文の転載許諾は未確認のため配信しない。確認した数値等の事実と独自の短い要約のみ収録。全武将の一括取得・データ再利用条件は別途確認。'});
  const a=`t-${id.slice(2)}-a`,b=`t-${id.slice(2)}-b`;
  generals.push({id,name,kana,variant:name.startsWith('SP')?'SP':'通常',faction,rarity,cost,base:Object.fromEntries(stats.map((s,i)=>[s,base[i]])),growth:Object.fromEntries(stats.map((s,i)=>[s,growth[i]])),aptitudes:Object.fromEntries(troops.map((s,i)=>[s,apt[i]])),inherentTacticId:a,inheritedTacticId:b,introducedSeason:season,playerUsable:true,sources:[sourceId],checkedOn,revisionId,applicability:{region:'JP',season:null,scenario:null,validFrom:null,validTo:null,status:'最新適用仕様の公式照合未完了'},notes:id==='g-0008'?['旧画像の速度29を採用せず、記事内の2023年12月調整告知に基づき49を採用。']:id==='g-0009'?['記事の2025年8月調整注記に基づきコスト6。登場シーズン番号は未確認。','速度は初期49・成長1.01を採用しLv.50は98.49。記事のLv.50表86.73と不一致。画像・調整注記を優先、現行ゲーム内での再確認は未完了。']:id==='g-0006'?['記事見出しの「人徳」と画像の「仁徳」に差異あり。固有戦法名はゲーム内画像を優先。']:[]});
  tactics.push({id:a,name:inherent,rank:rarity===4?'A':'S',type,activationRate:rate,activationConditions:null,target:null,description:summary,levelEffects:null,structuredEffects:[],playerUsable:true,sources:[sourceId],checkedOn,revisionId:`${a}-r1`,applicability:{region:'JP',season:null,scenario:null,validFrom:null,validTo:null},verification:'要約のみ確認。条件・対象・レベル別効果量の精査未完了'});
  tactics.push({id:b,name:inherited,rank:null,type:null,activationRate:null,activationConditions:null,target:null,description:null,levelEffects:null,structuredEffects:[],playerUsable:true,sources:[sourceId],checkedOn,revisionId:`${b}-r1`,applicability:{region:'JP',season:null,scenario:null,validFrom:null,validTo:null},verification:'名称と継承関係のみ確認'});
}
for (const tactic of tactics) {
  const review=reviews[tactic.id];
  if(!review)continue;
  tactic.activationRate=review.rate;
  tactic.activationConditions=review.conditions;
  tactic.target=review.target;
  tactic.description=review.description;
  tactic.levelEffects={endpoints:review.effects,intermediateLevels:null,interpolation:'linear'};
  tactic.verification='公開記事内の画像・調整注記を確認。中間レベルと最新日本版の公式照合は未完了。';
  tactic.sourceImages=[review.image,review.extraImage].filter(Boolean).map(path=>'https://sangokushi-shinsen.com/wp-content/uploads/'+path);
}
// 同じ戦法は同じ永続IDを参照する。趙雲・関羽の千軍一掃を統合。
generals.find(g=>g.id==='g-0010').inheritedTacticId='t-0004-b';
tactics.splice(tactics.findIndex(t=>t.id==='t-0010-b'),1);
tactics.find(t=>t.id==='t-0004-b').sources.push('src-g-0010');
for(const [id,name,faction,cost,base,growth,apt,inherentTacticId,inheritedTacticId]of lowRarity){
 const source=faction==='魏'?'wiki-low-wei':'wiki-low-wu';
 generals.push({id,name,kana:null,variant:'通常',faction,rarity:2,cost,base:Object.fromEntries(stats.map((s,i)=>[s,base[i]])),growth:Object.fromEntries(stats.map((s,i)=>[s,growth[i]])),aptitudes:Object.fromEntries(troops.map((s,i)=>[s,apt[i]])),inherentTacticId,inheritedTacticId,introducedSeason:null,playerUsable:true,sources:[source],checkedOn,revisionId:id+'-r1',applicability:{region:'JP',season:null,scenario:null,validFrom:null,validTo:null,status:'二次資料確認。最新ゲーム内・公式照合未完了'},notes:['読み・登場時期・未記載の継承関係は未確認。',...(id==='g-0022'?['資料のLv.10統率76.80と初期74・成長0.31からの76.79に差異。初期値と成長値を保持し、補正しない。']:[])]});
}
for(const[id,name,rate,target,description,endpoints,refs]of lowTactics)tactics.push({id,name,rank:null,type:'アクティブ',activationRate:rate,activationConditions:'アクティブ戦法の抽選。準備の有無は未確認。',target,description,levelEffects:{endpoints,intermediateLevels:null,interpolation:'linear'},structuredEffects:[],playerUsable:true,sources:refs,checkedOn,revisionId:id+'-r1',applicability:{region:'JP',season:null,scenario:null,validFrom:null,validTo:null},verification:'公開wikiのLv.1・Lv.10の端点確認。ランク・中間レベル・最新日本版の公式照合は未確認。'});
sources.push(...[['wiki-low-wu','星2武将(呉)'],['wiki-low-wei','星2武将(魏)'],['wiki-roster-5','全武将一覧/星5'],['wiki-roster-4','全武将一覧/星4'],['wiki-roster-low','全武将一覧/星3～1']].map(([id,path])=>({id,title:'shinsen-wiki：'+path,url:'https://wikiwiki.jp/shinsen-wiki/'+path,publisher:'shinsen-wiki / WIKIWIKI',kind:'secondary',checkedOn,method:id.startsWith('wiki-low')?'公開の個別欄を目視確認。数値などの事実と短い独自要約のみ。':'公開一覧の名前・レアリティのみ確認。数値表は転用しない。',scope:'編集型二次資料。記載漏れ・誤記・更新遅延の可能性あり。最新公式照合未完了。',rights:'本文・画像を転載しない。自動巡回・一括再利用の条件は未確認のため実施しない。'})));
const extraRoster=JSON.parse(await readFile(new URL('roster-additions.json',root),'utf8'));
const candidates=[...new Map([...roster5.map(name=>({name,rarity:5,source:'roster-5'})),...roster4.map(name=>({name,rarity:4,source:'roster-4'})),...extraRoster].map(r=>[r.rarity+':'+r.name,r])).values()].map(r=>({...r,id:'r-'+r.rarity+'-'+[...r.name].map(c=>c.codePointAt(0).toString(16)).join('-'),checkedOn,status:'二次資料候補・最新公式照合未完了',playerUsable:null}));
sources.push({id:'roster-5',title:'真戦ナビ 星5武将能力ランキング',url:'https://sangokushi-shinsen.com/ranking-5-ability/',kind:'secondary',checkedOn,scope:'2026年11月7日。星5全148名との記述、内政13名を除く135名の名簿。'}, {id:'roster-4',title:'真戦ナビ 星4武将能力ランキング',url:'https://sangokushi-shinsen.com/ranking-4-ability/',kind:'secondary',checkedOn,scope:'2023年10月28日。星4全59名という当時の名簿。最新網羅性は未確認。'}, {id:'official-home',title:'三國志 真戦 公式サイト',url:'https://sangokushi.qookkagames.jp/prism-kldd0u80/',kind:'official',checkedOn,scope:'公開情報・季節紹介を調査。完全な日本版全武将名簿は取得できず。'}, {id:'official-formula',title:'公式掲載：戦闘中の属性数値の見方',url:'https://community.qookkagames.jp/m/s1/strategy_detail/7989',kind:'official-community',checkedOn,scope:'Lv.1初期値とレベル成長、装備などの補正の区別。別リージョン由来の記事との注記あり。'}, {id:'official-growth-conflict',title:'公式掲載：部隊戦闘力を上げる方法',url:'https://community.qookkagames.jp/m/s1/strategy_detail/7911',kind:'official-community',checkedOn,scope:'趙雲の成長値の例あり。ただしLv.50に成長値を50倍する例は、二次資料の49回分と一致しない。'}, {id:'official-terms',title:'公式利用規約',url:'https://sangokushi.qookkagames.jp/prism-klzxwamv/service',kind:'official',checkedOn,scope:'知的財産権、商業利用、コンテンツ利用の条項を確認。辞典DB公開への明示的許諾は未確認。'}, {id:'navi-privacy',title:'真戦ナビ プライバシーポリシー',url:'https://sangokushi-shinsen.com/privacy/',kind:'secondary',checkedOn,scope:'確認したページではデータ再利用の明示的許諾を発見できず。robots.txtは取得ツールで閲覧不可、自動巡回は実施しない。'});
const meta={schemaVersion:'1.0.0',version:'1.0.0',status:'beta',checkedOn,region:'JP',coverage:'partial',totalPlayerGenerals:null,formula:{id:'linear-lv1-v1',expression:'base + growth * (level - 1)',status:'二次資料のLv.1とLv.50表との一致を確認。公式の成長回数・端数仕様は未確定。',rounding:'内部は百分の整数で計算し、表示は小数第2位。実ゲームの端数処理は未確認。',sources:['official-formula','official-growth-conflict','roster-5']},chartMaximum:300,releaseBlockers:['全プレイヤー使用可能武将の名簿照合が未完了','最新の日本版適用仕様・公式X発表との照合が未完了','全武将データの取得・再利用条件の追加確認が必要','全武将収録・最新公式仕様の確認後に正式リリースする']};
const snapshots=JSON.parse(await readFile(new URL('bulk/snapshots.json',root),'utf8'));
snapshots.push(JSON.parse(await readFile(new URL('bulk/game.json',root),'utf8')));
snapshots.push(JSON.parse(await readFile(new URL('bulk/game-low.json',root),'utf8')));
for(const file of ['yang','musou'])snapshots.push(JSON.parse(await readFile(new URL('bulk/'+file+'.json',root),'utf8')));
const merged=mergeBulk({generals,tactics,sources,roster:candidates,snapshots});
import {applyTacticsVideo} from '../pipeline/tactics-video.mjs';
const audit=applyTacticsVideo(merged,JSON.parse(await readFile(new URL('bulk/tactics-video.json',root),'utf8')));
import {applyDetails} from '../pipeline/skill-details.mjs';
applyDetails(merged,JSON.parse(await readFile(new URL('bulk/wei-skills.json',root),'utf8')));
import {applyWeiLow} from '../pipeline/wei-low.mjs';
applyWeiLow(merged,JSON.parse(await readFile(new URL('bulk/wei-low.json',root),'utf8')));
import {applyLowDetails} from '../pipeline/low-details.mjs';
applyLowDetails(merged,JSON.parse(await readFile(new URL('bulk/shu-low.json',root),'utf8')),
  {id:'jp-shu-low-20270101',faction:'蜀',checkedOn:'2027-01-01'});
applyLowDetails(merged,JSON.parse(await readFile(new URL('bulk/wu-low.json',root),'utf8')),
  {id:'jp-wu-low-20270101',faction:'呉',checkedOn:'2027-01-01'});
applyLowDetails(merged,JSON.parse(await readFile(new URL('bulk/qun-low.json',root),'utf8')),
  {id:'jp-qun-low-20270101',faction:'群',checkedOn:'2027-01-01'});
applyLowDetails(merged,JSON.parse(await readFile(new URL('bulk/han-low.json',root),'utf8')),
  {id:'jp-han-low-20270101',faction:'漢',checkedOn:'2027-01-01'});
const sourceId='jp-inherited-low-20270101';
merged.sources.push({id:sourceId,checkedOn:'2027-01-01',title:'日本版名鑑・継承戦法詳細画面',kind:'private-game',url:null,scope:'星4以下の継承10種・Lv.1のみ'});
const maximumId='jp-inherited-low-max-20270101';
merged.sources.push({id:maximumId,checkedOn:'2027-01-01',title:'日本版名鑑・継承戦法最大レベル表示',kind:'private-game',url:null,scope:'星4以下の継承10種・Lv.10'});
for(const {general,level1,level10,...fields} of JSON.parse(await readFile(new URL('bulk/inherited-low.json',root),'utf8'))){
  const g=merged.generals.find(g=>g.name===general&&g.rarity<5);
  const t=merged.tactics.find(t=>t.id===g?.inheritedTacticId);
  if(!t||t.name!==fields.name||t.description||t.levelEffects||t.activationRate!=null||
    Object.entries(fields).some(([k,v])=>t[k]!=null&&t[k]!==v))throw Error('継承戦法の照合失敗 '+general);
  if(!Object.values(level1).every(Number.isFinite)||!(level1.activationRatePercent>0&&level1.activationRatePercent<=100))throw Error('数値異常 '+general);
  if(Object.keys(level10).length!==Object.keys(level1).length||
    !Object.keys(level1).every(k=>Number.isFinite(level10[k])&&level10[k]>=0)||
    !(level10.activationRatePercent>0&&level10.activationRatePercent<=100))throw Error('最大値異常 '+general);
  const endpoints=Object.fromEntries(Object.entries(level1).map(([key,n])=>[key,[n,level10[key]]]));
  t.activationRate=level10.activationRatePercent/100;
  Object.assign(t,fields,{checkedOn:'2027-01-01',levelEffects:{endpoints,intermediateLevels:null},
    detailCapture:{generalId:g.id,sourceId,level:1,maximum:{sourceId:maximumId,level:10}},
    verification:'日本版名鑑・継承戦法詳細（2027-01-01）Lv.1・Lv.10確認済み'});
  t.sources.push(sourceId,maximumId);
}
for(const t of merged.tactics)if(t.levelEffects)t.levelEffects.interpolation='linear';
applyInherited(merged,JSON.parse(await readFile(new URL('bulk/wei-inherited.json',root),'utf8')));
applyNative(merged,JSON.parse(await readFile(new URL('bulk/shu-native.json',root),'utf8')));
applyInherited(merged,JSON.parse(await readFile(new URL('bulk/shu-inherited.json',root),'utf8')),'蜀');
applyNative(merged,JSON.parse(await readFile(new URL('bulk/wu-native.json',root),'utf8')),'呉');
applyInherited(merged,JSON.parse(await readFile(new URL('bulk/wu-inherited.json',root),'utf8')),'呉');
applyNative(merged,JSON.parse(await readFile(new URL('bulk/qun-native.json',root),'utf8')),'群');
applyInherited(merged,JSON.parse(await readFile(new URL('bulk/qun-inherited.json',root),'utf8')),'群');
applyNative(merged,JSON.parse(await readFile(new URL('bulk/han-native.json',root),'utf8')),'漢');
applyInherited(merged,JSON.parse(await readFile(new URL('bulk/han-inherited.json',root),'utf8')),'漢');
const ranks=JSON.parse(await readFile(new URL('bulk/special-ranks.json',root),'utf8'));
merged.sources.push(ranks.source);
for(const [name,skill] of Object.entries(ranks.generals)){
 const g=merged.generals.find(g=>g.name===name);
 const t=merged.tactics.find(t=>t.id===g?.inherentTacticId);
 if(!t||t.name!==skill||g.dictionaryStatus!=='excluded'||(t.rank!=null&&t.rank!==ranks.rank))throw Error('限定版戦法の品質照合エラー '+name);
 t.rank=ranks.rank;
 t.sources.push(ranks.source.id);
 t.verification+=' 固有戦法の品質は'+ranks.rank+'（ユーザー確認）。';
}
const readings=JSON.parse(await readFile(new URL('bulk/tactic-kana.json',root),'utf8'));
for(const {name,kana,review,userCheckedOn} of readings){
 const matches=merged.tactics.filter(t=>t.name===name);
 if(matches.length!==1||matches[0].kana||typeof review!=='boolean')throw Error('戦法読みの重複・照合不正 '+name);
 Object.assign(matches[0],{kana,kanaStatus:userCheckedOn?'user-confirmed':review?'review':'editorial',kanaSource:userCheckedOn?'ユーザー確認（'+userCheckedOn+'）':'一般読み（2027-01-01・ゲーム内未確認）'});
}
const events=JSON.parse(await readFile(new URL('bulk/events.json',root),'utf8'));
applyEvents(merged,events);
const journal=JSON.parse(await readFile(new URL('../master/revisions.json',root),'utf8'));
const ledger=replay(merged,journal);
// Preserve historical observations. Apply reviewed semantics after journal replay.
const ranges=JSON.parse(await readFile(new URL('../master/effect-ranges.json',root),'utf8'));
for(const {id,key,min,max,selection,sourceId} of ranges){
 const t=merged.tactics.find(t=>t.id===id);
 const e=t.levelEffects;
 if(!t.sources.includes(sourceId)||JSON.stringify(e.endpoints[key])!==JSON.stringify([min,max])||
    ![min,max].every(Number.isSafeInteger)||min<1||min>=max||selection!==null||e.fixedRanges?.[key])
   throw Error('固定範囲の根拠を再確認 '+id+'/'+key);
 (e.fixedRanges??={})[key]={min,max,selection};
 delete e.endpoints[key];
}
classify(merged);
attachEvents(merged);
await writeFile(new URL('history.json',root),JSON.stringify(ledger,null,2)+'\n');
Object.assign(audit,tacticMetrics(merged.tactics));
audit.kanaReview=merged.tactics.filter(t=>t.kanaStatus==='review').map(({id,name,kana})=>({id,name,kana}));
audit.reviewedDetails=merged.tactics.filter(t=>t.detailCapture?.review).map(t=>({name:t.name,...t.detailCapture.review}));
audit.partialDetails=merged.tactics.filter(t=>t.detailCapture?.pending).map(t=>({name:t.name,...t.detailCapture}));
await writeFile(new URL('tactics-audit.json',root),JSON.stringify(audit,null,2)+'\n');
generals.splice(0,generals.length,...merged.generals);tactics.splice(0,tactics.length,...merged.tactics);sources.splice(0,sources.length,...merged.sources);candidates.splice(0,candidates.length,...merged.roster);
meta.checkedOn=[...generals,...tactics].map(x=>x.checkedOn).sort().at(-1);meta.version='1.31.0';meta.schemaVersion='1.1.0';meta.portraitPolicy='approved-only';meta.coverageMetrics=merged.coverage;
meta.formula.status='能力値計算式はユーザー確認済み。内部精度と端数処理は未確認。';
meta.formula.status+=' 初期値または成長値が欠損する能力は、Lv.50に限り資料掲載値を表示する。他Lvへの逆算・補間は行わない。';
await writeFile(new URL('coverage.json',root),JSON.stringify(merged.coverage,null,2)+'\n');
await writeFile(new URL('conflicts.json',root),JSON.stringify(merged.conflicts,null,2)+'\n');
const portraits=Object.fromEntries(generals.map(g=>[g.id,portraitReviews[g.id]??{generalId:g.id,status:'unregistered',path:null,alt:`${g.name}の武将イラスト`,rights:{status:'unconfirmed',sourceUrl:null,permission:null,checkedOn:null}}]));
for(const [file,value] of Object.entries({'generals.json':generals,'tactics.json':tactics,'sources.json':sources,'roster.json':candidates,'meta.json':meta,'portraits.json':portraits})) await writeFile(new URL(file,root),JSON.stringify(value,null,2)+'\n');
console.log(`生成: 武将${generals.length}、戦法${tactics.length}、名簿候補${candidates.length}。全武将網羅ではありません。`);

await writeFile(new URL('dictionary.json',root),project({...merged,meta}));
