import {readings,confirmedNames,reviewNames,alternateReadings} from '../data/readings.mjs';
// 項目単位の統合。欠損を推測せず、原資料の値・採用元・不一致を保持する。
export const STAT_KEYS=['strength','intelligence','leadership','speed','politics','charm'];
export const TROOP_KEYS=['cavalry','shield','archer','spear','siege'];
export const ALIASES={'40周年記念呂布':'40Y呂布','董承?':'董承'};
const canonical=n=>ALIASES[n]??n;
const clone=x=>JSON.parse(JSON.stringify(x));
const key=(name,rarity)=>rarity+':'+canonical(name);
const stable=(prefix,name,rarity)=>prefix+'-'+rarity+'-'+[...canonical(name)].map(c=>c.codePointAt(0).toString(16)).join('-');
const empty=keys=>Object.fromEntries(keys.map(k=>[k,null]));
const get=(o,path)=>path.split('.').reduce((v,k)=>v?.[k],o);
function set(o,path,value){const ks=path.split('.');let n=o;for(const k of ks.slice(0,-1))n=n[k]??={};n[ks.at(-1)]=value;}
const ordinaryPaths=['name','rarity','kana','faction','cost','playerUsable','introducedSeason','inherentTacticId','inheritedTacticId',...STAT_KEYS.flatMap(k=>['base.'+k,'growth.'+k]),...TROOP_KEYS.map(k=>'aptitudes.'+k)];
export function mergeBulk(input){
 const generals=clone(input.generals),tactics=clone(input.tactics),sources=clone(input.sources),roster=clone(input.roster);
 const baseline=new Map(input.generals.map(g=>[g.id,g]));
 const index=new Map(generals.map(g=>[key(g.name,g.rarity),g]));
 const registry=new Map(roster.map(r=>[key(r.name,r.rarity),r]));
 const evidence=new Map(),conflicts=[];
 const checkedOn=input.snapshots.map(s=>s.checkedOn).sort().at(-1)??'2026-12-31';
 function ensure(name,rarity,source){
  name=canonical(name);const k=key(name,rarity);let g=index.get(k);
  if(!g){g={id:stable('g-jp',name,rarity),name,kana:null,variant:name.startsWith('SP')?'SP':name.startsWith('無双')?'無双':name==='40Y呂布'?'40周年記念':'通常',faction:null,rarity,cost:null,base:empty(STAT_KEYS),growth:empty(STAT_KEYS),aptitudes:empty(TROOP_KEYS),inherentTacticId:null,inheritedTacticId:null,introducedSeason:null,playerUsable:null,sources:[],checkedOn,revisionId:stable('g-jp',name,rarity)+'-r1',applicability:{region:'JP',season:null,scenario:null,validFrom:null,validTo:null,status:'部分収録・最新日本版公式照合未完了'},notes:['未確認項目を持つ部分収録。数値は資料掲載値であり、全項目の検証完了を意味しない。']};generals.push(g);index.set(k,g);}
  if(source&&!g.sources.includes(source))g.sources.push(source);
  if(!registry.has(k)){const r={id:stable('r',name,rarity),name,rarity,source,checkedOn,status:source?.startsWith('jp-game')?'名鑑詳細・適用時期未確認':'二次資料名簿・最新公式照合未完了',playerUsable:null};registry.set(k,r);roster.push(r);}
  if(!evidence.has(g.id))evidence.set(g.id,{});
  return g;
 }
 function observe(g,path,value,sourceId,priority,status='source-reported',sourceName=g.name){
  if(value===undefined||value===null)return;
  const fields=evidence.get(g.id)??{};evidence.set(g.id,fields);
  (fields[path]??=[]).push({value,sourceId,checkedOn:sources.find(s=>s.id===sourceId)?.checkedOn??checkedOn,region:'JP',status,sourceName,priority});
 }
 // 既存IDと個別確認値を維持。勢力は新しい一覧の記載も比較して採用する。
 for(const g of generals){ensure(g.name,g.rarity);for(const path of ordinaryPaths)observe(g,path,get(g,path),g.sources[0],path==='faction'?150:300,'manual-source-review');}
 // 名簿だけの武将も収録する。使用可否が不明なカードを勝手にNPC/使用可能と決めない。
 for(const r of roster)ensure(r.name,r.rarity,r.source);
 for(const snapshot of input.snapshots){
  if(snapshot.region!=='JP')throw new Error('海外版データはJPマスターに自動統合しない: '+snapshot.id);
  if(snapshot.format==='official-cards'){
   if(snapshot.anniversary){
    const a=snapshot.anniversary,checkedOn=snapshot.checkedOn,id='jp-x-40y',update=id+'-balance';
    sources.push({id,title:'公式X・40周年記念武将呂布（兵演春秋）',kind:'official',url:a.url,checkedOn,publishedOrUpdatedOn:'2026-09-02',scope:'政治・魅力を除くLv.50と成長、適性、固有戦法'},{id:update,title:'公式X・天威嘯陣の調整',kind:'official',url:a.update,checkedOn,publishedOrUpdatedOn:'2026-09-08',scope:'正式サーバーの発動率・逃亡ダメージ率'});
    const g=ensure('40Y呂布',5,id);ensure(g.name,5,update);
    const record=(p,v)=>observe(g,p,v,id,450,'official-image');
    if(a.confirmedBase){
     const source='jp-40y-base-20270101';
     sources.push({id:source,title:'40Y呂布・初期値・成長値（ユーザー確定）',kind:'private-game',url:null,checkedOn,scope:'政治・魅力の初期値と成長値。Lv.50は別資料で照合。'});
     ensure(g.name,5,source);
     for(const k of ['politics','charm'])observe(g,'base.'+k,a.confirmedBase[k],source,350,'user-confirmed');
     for(const k of ['politics','charm'])observe(g,'growth.'+k,a.confirmedGrowth[k],source,350,'user-confirmed');
    }
    record('cost',7);record('faction','群');
    TROOP_KEYS.forEach((k,i)=>record('aptitudes.'+k,a.grades[i]));
    STAT_KEYS.slice(0,4).forEach((k,i)=>{record('growth.'+k,a.growth[i]);record('reportedLevels.50.'+k,a.lv50[i])});
    const t={...a.skill,id:'t-native-'+g.id,checkedOn,sources:[update,id],playerUsable:true,introducedSeason:null};
    tactics.push(t);record('inherentTacticId',t.id);
   }
   for(const card of snapshot.rows){
    const {name,grades,wikiBase,growth,lv50,skill,wikiSkill,faction,cost}=card;
    const g=index.get(key(name,5));
    if(!g||g.variant!=='無双'||![wikiBase,growth,lv50].every(a=>a.length===6&&a.every(v=>Number.isFinite(v)&&v>=0))||!/^[SABC]{5}$/.test(grades))throw Error('コラボ入力不正 '+name);
    const id=snapshot.id+'-'+g.id,wiki='wiki-detail-'+g.id,checkedOn=snapshot.checkedOn;
    sources.push(card.officialUrl?{id,title:'公式X・'+name,kind:'official',url:card.officialUrl,checkedOn,publishedOrUpdatedOn:card.publishedOn,scope:'Lv.50・成長・適性・固有戦法'}:card.article?{id,title:'かず天・無双武将解説（'+name+'）',kind:'secondary',url:card.article,checkedOn,publishedOrUpdatedOn:'2024-03-31',scope:'固有戦法の発動条件と効果'}:{id,title:'公式Xの武将攻略画像（提供資料）・'+name,kind:'private-game',url:null,checkedOn,scope:'Lv.50・成長・適性・戦法。元投稿日時と適用シーズン未確認。'},
     {id:wiki,title:'shinsen-wiki 個別表・'+name,kind:'secondary',url:'https://wikiwiki.jp/shinsen-wiki/'+encodeURIComponent(name),checkedOn,scope:'個別能力表・戦法の照合'});
    ensure(name,5,id);ensure(name,5,wiki);
    const primary=card.extraUrl?id+'-detail':id;
    if(card.extraUrl){
     sources.find(s=>s.id===id).scope='コラボ武将の紹介';
     sources.push({id:primary,title:'公式X・'+name+'の能力と戦法',kind:'official',url:card.extraUrl,checkedOn,publishedOrUpdatedOn:'2025-04-13',scope:'Lv.50と成長（政治を除き、星彩は魅力も除く）、兵種適性、固有戦法'});
     ensure(name,5,primary);
    }
    const record=(path,value)=>{const secondary=card.article||(card.extraUrl&&(path.endsWith('.politics')||(card.officialCount===4&&path.endsWith('.charm'))));observe(g,path,value,secondary?wiki:primary,secondary?120:450,secondary?'source-reported':'official-image')};
    record('faction',faction);record('cost',cost);
    STAT_KEYS.forEach((k,i)=>{
     observe(g,'base.'+k,wikiBase[i],wiki,110);
     record('growth.'+k,growth[i]);record('reportedLevels.50.'+k,lv50[i]);
    });
    TROOP_KEYS.forEach((k,i)=>record('aptitudes.'+k,grades[i]));
    const t={id:'t-native-'+g.id,rank:null,activationRate:null,levelEffects:null,playerUsable:true,sources:[id],checkedOn,introducedSeason:null,verification:'公式X提供画像の要約。適用時期未確認。',...skill};
    if(card.officialUrl){t.sources=[...new Set([primary,wiki,id])];t.verification='公式X参照。戦法詳細は個別Wikiの要約。適用時期未確認。'}
    if(card.article){
     t.sources.push(wiki);t.verification='解説記事と個別Wikiを照合。最新の適用時期は未確認。';
    }
    if(card.correction){
     const correction=id+'-correction';
     sources.push({id:correction,title:'公式X・無双朱然の戦法名訂正',url:card.correction,kind:'official',checkedOn});
     ensure(name,5,correction);t.sources.push(correction);
     t.nameHistory=[{name:card.imageName,sourceId:id,status:'superseded'},{name:t.name,sourceId:correction,status:'corrected'}];
     t.verification='公式Xの訂正後の戦法名を採用。効果は提供画像のLv.10を要約。';
    }
    if(card.supplement){
     sources.push(card.supplement);
     t.sources.push(card.supplement.id);
     t.verification+=' '+card.supplement.scope;
    }
    if(wikiSkill!==skill.name){
     t.verification+=' Wiki表記「'+wikiSkill+'」との差異あり。現行ゲーム内表記は要確認。';
     conflicts.push({generalId:g.id,name,field:'inherentTacticName',selected:skill.name,selectedSource:id,observations:[{sourceId:id,value:skill.name,checkedOn},{sourceId:wiki,value:wikiSkill,checkedOn}],resolution:'pending'});
    }
    tactics.push(t);observe(g,'inherentTacticId',t.id,card.correction?id+'-correction':primary,450,card.article?'source-reported':'official-image');g.revisionId=g.id+'-20270101-card';
   }
   continue;
  }
  if(snapshot.format==='game'){
   const still=snapshot.medium==='screenshot';
   sources.push({id:snapshot.id,title:still?'日本版ゲーム内名鑑（提供スクリーンショット）':'日本版ゲーム内名鑑（'+(snapshot.rarity===5?'星5':'星4以下')+'・提供動画非公開）',kind:'private-game',url:null,checkedOn:snapshot.checkedOn,scope:'Lv.1 表示。シーズン未確認。戦法名は目視転記・再照合待ち。'});
   const seen=new Set();
   for(const [name,second,base,growth,faction,cost,grades,skill,type,rarity=snapshot.rarity,rank='S'] of snapshot.rows){
    if(!Number.isInteger(rarity)||rarity<1||rarity>5||!['D','C','B','A','S'].includes(rank)||!['魏','蜀','呉','群','漢'].includes(faction)||!Number.isInteger(cost)||cost<=0||!type)throw Error('名鑑分類不正 '+name);
    if(seen.has(name)||(still?second!==null:!Number.isFinite(second)||second<0)||base.length!==6||growth.length!==6||![...base,...growth].every(v=>Number.isFinite(v)&&v>=0)||!/^[SABC]{5}$/.test(grades)||!skill)throw Error('動画入力不正 '+name);
    seen.add(name);
    const g=ensure(name,rarity,snapshot.id);
    g.capture={sourceId:snapshot.id,second,season:null};
    const record=(path,value)=>observe(g,path,value,snapshot.id,500,'game-screen');
    for(const [path,value] of Object.entries({name,rarity,faction,cost,playerUsable:rarity===1?null:true}))record(path,value);
    STAT_KEYS.forEach((k,i)=>{record('base.'+k,base[i]);record('growth.'+k,growth[i]);});
    TROOP_KEYS.forEach((k,i)=>record('aptitudes.'+k,grades[i]));
    let t=tactics.find(t=>t.id===g.inherentTacticId);
    if(t&&t.name!==skill)throw Error('固有戦法の照合が必要 '+name);
    if(rarity<5){
     t??=tactics.find(x=>x.name===skill&&(x.rank===rank||x.rank===null)&&x.type===type);
     if(t){
      if((t.rank&&t.rank!==rank)||(t.type&&t.type!==type))throw Error('戦法分類差異 '+name);
      t.rank=rank;t.type=type;
      if(!t.sources.includes(snapshot.id))t.sources.push(snapshot.id);
      t.checkedOn=snapshot.checkedOn;
     }
    }
    if(!t){
     t={id:'t-native-'+g.id,name:skill,rank,type,activationRate:null,activationConditions:null,target:null,description:null,levelEffects:null,playerUsable:rarity===1?null:true,sources:[snapshot.id],checkedOn:snapshot.checkedOn,verification:'transcribed',introducedSeason:null};
     tactics.push(t);
    }
    if(still&&name==='楊脩')Object.assign(t,{target:'自身',description:'自身の魅力が上昇する。',verification:'名鑑のLv.1表示。上昇量は未確認。'});
    record('inherentTacticId',t.id);
   }
   continue;
  }
  if(!/^https:\/\//.test(snapshot.url))throw new Error('出典URL不正');
  if(!sources.some(s=>s.id===snapshot.id))sources.push({id:snapshot.id,title:snapshot.id.startsWith('bulk-navi')?'真戦ナビ：能力一覧（一括抽出）':'shinsen-wiki：武将一覧（一括抽出）',url:snapshot.url,kind:'secondary',checkedOn:snapshot.checkedOn,publishedOrUpdatedOn:snapshot.updatedOn,method:'公開一覧の表セルをプログラムで抽出。画像・記事本文・評価順位は保存しない。',scope:'日本語版資料。最新日本版の全件公式照合は未完了。Wikiの更新日時と内容の整合も未確認。',rights:'数値・名称等の事実のみ抽出。公開ページのrobotsと規約を確認。画像・本文の転載許諾を意味しない。'});
  const localKeys=new Set();
  for(const row of snapshot.rows){
   let name=row[0],rarity=snapshot.format==='navi4'?4:snapshot.format==='navi5'?5:snapshot.rarity;
   if(rarity===null){const matches=[...registry.values()].filter(r=>r.name===canonical(name)&&r.rarity<=3);if(matches.length!==1)throw new Error('低レアリティの名寄せ要確認: '+name);rarity=matches[0].rarity;}
   const k=key(name,rarity);if(localKeys.has(k))throw new Error('同一資料内の重複: '+k);localKeys.add(k);
   const g=ensure(name,rarity,snapshot.id);
   observe(g,'name',canonical(name),snapshot.id,100,'source-reported',name);
   observe(g,'rarity',rarity,snapshot.id,100);
   if(rarity>=2)observe(g,'playerUsable',true,snapshot.id,100);
   if(snapshot.format==='navi4'||snapshot.format==='navi5'){
    const base=row[snapshot.format==='navi4'?2:1],growth=row[snapshot.format==='navi4'?3:2];
    const count=snapshot.format==='navi4'?6:4;
    if(base.length!==count||growth.length!==count)throw new Error('能力列数不正: '+name);
    if(snapshot.format==='navi4')observe(g,'kana',row[1],snapshot.id,100);
    for(let i=0;i<count;i++){for(const v of [base[i],growth[i]])if(v!==null&&(typeof v!=='number'||!Number.isFinite(v)||v<0))throw new Error('能力値不正: '+name);observe(g,'base.'+STAT_KEYS[i],base[i],snapshot.id,100);observe(g,'growth.'+STAT_KEYS[i],growth[i],snapshot.id,100);}
   }else if(snapshot.format==='wiki'){
    if(row[4].length!==6||!/^[SABC?]{5}$/.test(row[3]))throw new Error('一覧列数/適性不正: '+name);
    observe(g,'faction',row[1],snapshot.id,200);
    observe(g,'cost',row[2],snapshot.id,100);
    for(let i=0;i<5;i++)observe(g,'aptitudes.'+TROOP_KEYS[i],row[3][i]==='?'?null:row[3][i],snapshot.id,100);
    for(let i=0;i<6;i++){if(row[4][i]!==null&&(!Number.isFinite(row[4][i])||row[4][i]<0))throw new Error('Lv.50値不正');observe(g,'reportedLevels.50.'+STAT_KEYS[i],row[4][i],snapshot.id,100);}
   }else throw new Error('未知の資料形式: '+snapshot.format);
  }
 }
 const confirmed='jp-confirmed-20270101';
 const playable=new Set(['死士','衛兵','遊騎兵','兵長']);
 sources.push({id:confirmed,title:'ユーザー確認・武将の使用可否と読み',kind:'private-game',url:null,checkedOn:'2027-01-01',scope:'星1の4人の使用可否、指定10人の本人読み'});
 const readingSource='jp-person-kana',current='jp-40y-current';
 if(generals.some(g=>g.name==='40Y呂布')){
  const g=ensure('40Y呂布',5,current);
  sources.push({id:current,title:'40Y呂布・現所属（ユーザー確認）',kind:'private-game',url:null,checkedOn,scope:'現在は漢。変更日は未確認。'});
  observe(g,'faction','漢',current,600,'user-confirmed');
  g.factionHistory=[{phase:'登場時',value:'群',sourceId:'jp-x-40y'},{phase:'現在',value:'漢',sourceId:current}];
  g.notes.push('登場時は群、現在は漢。所属変更日は未確認。');
 }
 sources.push({id:readingSource,title:'人名読み辞書（既存資料・一般読み）',kind:'editorial',url:'https://github.com/mabutics/sangokushi-shinsen-tools/blob/main/data/readings.mjs',checkedOn,scope:'修飾語を除く本人名。補完分はゲーム内表記未照合。'});
 for(const g of generals){
  if(g.rarity===1&&playable.has(g.name)){
   ensure(g.name,g.rarity,confirmed);
   observe(g,'playerUsable',true,confirmed,600,'user-confirmed');
   const entry=registry.get(key(g.name,g.rarity));
   entry.playerUsable=true;entry.usabilitySource=confirmed;
  }
  const person=g.name.replace(/^(SP|無双|40Y)/,'');
  if(!readings[person])continue;
  const parts=readings[person].split(' ');
  g.kanaParts=parts;
  g.kanaAliases=alternateReadings[person]??[];
  const existing=evidence.get(g.id)?.kana?.length;
  const reused=generals.some(other=>other.name===person&&evidence.get(other.id)?.kana?.some(o=>o.sourceId!==readingSource));
  g.kanaStatus=existing?'既存資料':reused?'同名武将から流用':'一般読み';
  if(confirmedNames.has(g.name)){
   g.kanaStatus='ユーザー確認済み';
   ensure(g.name,g.rarity,confirmed);
   observe(g,'kana',parts.join(''),confirmed,600,'user-confirmed');
  }
  if(reviewNames.has(person)){g.kanaStatus+='・要確認';g.notes.push('読みは要確認。ゲーム内の表記と異なる可能性があります。')}
  ensure(g.name,g.rarity,readingSource);
  observe(g,'kana',parts.join(''),readingSource,existing?50:350,'editorial');
 }
 for(const g of generals){
  g.fieldEvidence={};
  for(const[path,values]of Object.entries(evidence.get(g.id)??{})){
   const sorted=values.toSorted((a,b)=>b.priority-a.priority||a.sourceId.localeCompare(b.sourceId));
   const selected=sorted[0];set(g,path,selected.value);
   const distinct=new Set(values.map(v=>JSON.stringify(v.value)));
   g.fieldEvidence[path]={selectedSource:selected.sourceId,status:distinct.size>1?'conflict':selected.status,observations:values.map(({priority,...v})=>v)};
   if(g.name==="40Y呂布"&&path==="faction")g.fieldEvidence[path].status="historical-change";
   else if(path==='kana'&&selected.sourceId===confirmed)g.fieldEvidence[path].status='user-confirmed';
   else if(distinct.size>1)conflicts.push({generalId:g.id,name:g.name,field:path,selected:selected.value,selectedSource:selected.sourceId,observations:g.fieldEvidence[path].observations,resolution:'pending'});
  }
  if(g.name==='李厳'&&g.faction==='魏'){const e=g.fieldEvidence.faction;conflicts.push({generalId:g.id,name:g.name,field:'faction',selected:null,observations:e.observations,resolution:'pending',rule:'一覧の誤記疑いを保留。推測して蜀へ変更しない。'});g.faction=null;e.status='disputed';e.selectedSource=null;}
  g.checkedOn=g.sources.map(id=>sources.find(s=>s.id===id)?.checkedOn).filter(Boolean).sort().at(-1)??checkedOn;
  for(const s of STAT_KEYS){
   const reported=g.reportedLevels?.['50']?.[s],b=g.base[s],r=g.growth[s];
   if(reported!==undefined&&b!==null&&r!==null){const calculated=(Math.round(b*100)+49*Math.round(r*100))/100;if(Math.round(reported*100)!==Math.round(calculated*100))conflicts.push({generalId:g.id,name:g.name,field:'level50.'+s,selected:calculated,reported,sourceId:g.fieldEvidence['reportedLevels.50.'+s].selectedSource,resolution:'pending',rule:'初期値と成長値がある場合は暫定式を優先。掲載Lv.50から逆算しない。'});}
  }
  if(baseline.has(g.id)&&ordinaryPaths.some(p=>JSON.stringify(get(baseline.get(g.id),p))!==JSON.stringify(get(g,p))))g.revisionId=g.id+'-r2-bulk';
  g.completeness={base:STAT_KEYS.filter(k=>g.base[k]!==null).length,growth:STAT_KEYS.filter(k=>g.growth[k]!==null).length,aptitudes:TROOP_KEYS.filter(k=>g.aptitudes[k]!==null).length,inherent:g.inherentTacticId!==null,inherited:g.inheritedTacticId!==null};
  g.dictionaryStatus=g.capture?'detail':g.variant==='無双'||g.name==='40Y呂布'?'excluded':'unknown';
  if(g.dictionaryStatus==='excluded')g.notes.push('ゲーム内名鑑対象外。コラボ武将・周年呂布は別資料で確認。');

  if(g.capture&&g.rarity<5)g.revisionId=g.id+'-20270101-game';
  g.verification={status:'partial',latestJapaneseRules:false,conflictCount:conflicts.filter(c=>c.generalId===g.id).length};
  if(g.rarity===1&&g.playerUsable===null)g.notes.push('素材カードを含む候補。プレイヤー使用可否は未確認のため順位計算から除外。');
  if(g.name==='李厳'&&!g.capture)g.notes.push('Wiki一覧は勢力「魏」と記載。一般に知られる所属との差異を含め公式確認が必要。資料の記載値として保持。');
  if(g.reportedLevels&&g.completeness.base+g.completeness.growth<12)g.notes.push('初期値・成長値が不足する能力はLv.50に限り一覧の掲載値を表示。他レベルへ逆算・補間しない。');
  if(g.verification.conflictCount)g.notes.push('資料間またはLv.50計算との不一致あり。項目別の確認状況を参照。');
 }
 const coverage={dictionaryDetails:generals.filter(g=>g.capture).length,dictionaryExcluded:generals.filter(g=>g.dictionaryStatus==="excluded").length,knownRoster:roster.length,registered:generals.length,knownRosterMissing:roster.filter(r=>!index.has(key(r.name,r.rarity))).length,globalTotal:null,globalCoverage:null,complete:false,statsComplete:generals.filter(g=>g.completeness.base===6&&g.completeness.growth===6).length,metadataComplete:generals.filter(g=>g.faction!==null&&g.cost!==null&&g.completeness.aptitudes===5).length,inherentLinked:generals.filter(g=>g.inherentTacticId!==null).length,inheritedLinked:generals.filter(g=>g.inheritedTacticId!==null).length,fullyVerified:0,playerUsable:generals.filter(g=>g.playerUsable===true).length,playerUsabilityUnknown:generals.filter(g=>g.playerUsable===null).length,conflicts:conflicts.length,checkedOn};
 return {generals,tactics,sources,roster,conflicts,coverage};
}
export function diffRecords(before,after){
 const a=new Map(before.map(g=>[g.id,g])),b=new Map(after.map(g=>[g.id,g]));
 const added=after.filter(g=>!a.has(g.id)).map(g=>g.id),removed=before.filter(g=>!b.has(g.id)).map(g=>g.id),changed=[];
 const paths=[...ordinaryPaths,...STAT_KEYS.map(k=>'reportedLevels.50.'+k)];
 for(const g of after){const old=a.get(g.id);if(!old)continue;for(const field of paths){const from=get(old,field)??null,to=get(g,field)??null;if(JSON.stringify(from)!==JSON.stringify(to))changed.push({id:g.id,field,from,to});}}
 return {added,removed,changed};
}
