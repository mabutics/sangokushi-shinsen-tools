export const STATS={strength:'武力',intelligence:'知力',leadership:'統率',speed:'速度',politics:'政治',charm:'魅力'};
export const TROOPS={cavalry:'騎兵',shield:'盾兵',archer:'弓兵',spear:'槍兵',siege:'兵器'};
export const normalize=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/\s/g,'');
export function checkLevel(level){if(!Number.isInteger(level)||level<1||level>50)throw new RangeError('レベルは1～50の整数で指定してください。');return level;}
export function ability(g,key,level){checkLevel(level);const b=g.base[key],r=g.growth[key];if(level===1)return b??null;if(b===null||b===undefined||r===null||r===undefined)return level===50?(g.reportedLevels?.['50']?.[key]??null):null;return (Math.round(b*100)+Math.round(r*100)*(level-1))/100;}
export function value(g,key,level,mode='ability'){if(key==='total'){const v=Object.keys(STATS).map(s=>ability(g,s,level));return v.some(n=>n===null)?null:Math.round(v.reduce((a,b)=>a+b,0)*100)/100;}return mode==='growth'?(g.growth[key]??null):ability(g,key,level);}
const prefixes={SP:['sp','えすぴー','えすぴ'],無双:['無双','むそう'],'40Y':['40y','40','40周年','40周年記念','40周年記念武将','40しゅうねん','よんじゅっしゅうねん','よんじゅうしゅうねん','周年','周年記念','しゅうねん','40わい']};
const searchIndex=new WeakMap();
function matches(g,q){
 if(!q)return true;
 let terms=searchIndex.get(g);
 if(!terms){
  const prefix=g.name.match(/^(SP|無双|40Y)/)?.[0]??'';
  const name=g.name.slice(prefix.length);
  let forms=[''];
  if(g.kanaParts?.length===name.length){
   for(let i=0;i<name.length;i++)forms=forms.flatMap(s=>[s+name[i],s+g.kanaParts[i]]);
  }else forms=[name,g.kana??''];
  forms.push(...(g.kanaAliases??[]));
  terms=[...(prefixes[prefix]??[]),''].flatMap(p=>forms.map(f=>normalize(p+f)));
  searchIndex.set(g,terms);
 }
 return terms.some(t=>t.includes(q));
}
const terms=new WeakMap();
export function searchTactics(tactics,q){
 const n=normalize(q);
 return n?tactics.filter(t=>{if(!terms.has(t))terms.set(t,[normalize(t.name),normalize(t.kana)]);return terms.get(t).some(v=>v.includes(n));}):[];
}
export function filterGenerals(generals,{q='',faction='',rarity='',troop='',grade=''}={},tactics=[]){const n=normalize(q);const ids=new Set(searchTactics(tactics,n).map(t=>t.id));return generals.filter(g=>g.playerUsable!==false&&(matches(g,n)||ids.has(g.inherentTacticId)||ids.has(g.inheritedTacticId))&&(!faction||g.faction===faction)&&(!rarity||g.rarity===Number(rarity))&&(!troop||!grade||g.aptitudes[troop]===grade));}
// 標準競技順位。1,1,3。表示小数2桁の同値は同順位。
export function ranking(generals,key,level,mode='ability'){checkLevel(level);let rank=0,last;return generals.filter(g=>g.playerUsable===true).map(g=>({general:g,value:value(g,key,level,mode)})).filter(r=>r.value!==null&&Number.isFinite(r.value)).sort((a,b)=>b.value-a.value||a.general.id.localeCompare(b.general.id)).map((r,i)=>{const n=Math.round(r.value*100);if(n!==last)rank=i+1;last=n;return {...r,rank};});}
export function validateData(generals,tactics,sources){
  const errors=[],ids=new Set(),tids=new Set(tactics.map(t=>t.id)),sids=new Set(sources.map(s=>s.id));
  const add=(ok,msg)=>{if(!ok)errors.push(msg);};
  const people=new Map();
  for(const g of generals){
   const person=g.name.replace(/^(SP|無双|40Y)/,'');
   add(typeof g.kana==='string'&&/^[ぁ-んー]+$/.test(g.kana)&&! /^(えすぴ|むそう|よんじゅ|しゅうねん)/.test(g.kana),'読み不正: '+g.name);
   add(g.kanaParts?.length===person.length&&g.kanaParts.every(p=>/^[ぁ-んー]+$/.test(p))&&g.kanaParts.join('')===g.kana,'読み分割不正: '+g.name);
   add(!people.has(person)||people.get(person)===g.kana,'別版の読み不一致: '+person);
   people.set(person,g.kana);
  }
  const nullableNumber=(x,min,max)=>x===null||(typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max);
  for(const s of sources){add((['private-game','provided-reference'].includes(s.kind)&&s.url===null)||/^https:\/\//.test(s.url),`出典URL不正: ${s.id}`);}
  for(const row of [...generals,...tactics]){add(typeof row.id==='string'&&row.id.length>0&&!ids.has(row.id),`ID重複/不正: ${row.id}`);ids.add(row.id);add(typeof row.name==='string'&&row.name.length>0,`名前欠損: ${row.id}`);add((typeof row.playerUsable==='boolean'||row.playerUsable===null),`使用可否不正: ${row.id}`);add(/^\d{4}-\d{2}-\d{2}$/.test(row.checkedOn),`確認日欠損: ${row.id}`);add(Array.isArray(row.sources)&&row.sources.length>0&&row.sources.every(s=>sids.has(s)),`出典参照不正: ${row.id}`);}
  for(const g of generals){add(g.faction===null||['魏','蜀','呉','群','漢'].includes(g.faction),'勢力不正: '+g.id);for(const key of Object.keys(STATS)){add(nullableNumber(g.base?.[key],0,300),`初期値不正: ${g.id}/${key}`);add(nullableNumber(g.growth?.[key],0,10),`成長値不正: ${g.id}/${key}`);}for(const key of Object.keys(TROOPS))add(g.aptitudes?.[key]===null||['S','A','B','C'].includes(g.aptitudes?.[key]),`適性不正: ${g.id}/${key}`);add(g.inherentTacticId===null||tids.has(g.inherentTacticId),`固有戦法参照不正: ${g.id}`);add(g.inheritedTacticId===null||tids.has(g.inheritedTacticId),`継承戦法参照不正: ${g.id}`);add(nullableNumber(g.cost,1,10),`コスト不正: ${g.id}`);add(nullableNumber(g.rarity,1,5)&&Number.isInteger(g.rarity),`レアリティ不正: ${g.id}`);}
  for(const t of tactics)add(typeof t.kana==="string"&&/^[ぁ-んー]+$/.test(t.kana),"戦法読み不正: "+t.name);
  for(const t of tactics)add(nullableNumber(t.activationRate,0,1),`発動率不正: ${t.id}`);
  return errors;
}
export function tacticMetrics(tactics){
 const paired=t=>{
   const pairs=Object.values(t.levelEffects?.endpoints??{});
   return pairs.length>0&&pairs.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite));
 };
 const eventCount=tactics.filter(t=>t.acquisition==='event').length;
 return {total:tactics.length,eventCount,generalTactics:tactics.length-eventCount,
   described:tactics.filter(t=>t.description?.trim()).length,
   paired:tactics.filter(paired).length,
   interpolable:tactics.filter(t=>paired(t)&&t.levelEffects.interpolation==='linear').length,
   measuredIntermediate:tactics.filter(t=>Object.keys(t.levelEffects?.intermediateLevels??{}).length).length,
   unknownTacticUsability:tactics.filter(t=>t.playerUsable==null).length,
   incompleteTactics:tactics.filter(t=>!t.description?.trim()||!t.activationConditions||!t.target||t.activationRate==null||!paired(t)).map(t=>t.id)};
}
export function coverageReport(generals,tactics,roster,coverage={}){
const names=new Set(generals.map(g=>g.rarity+':'+g.name));
const missingStats=generals.flatMap(g=>Object.keys(STATS).filter(s=>g.base[s]===null||g.growth[s]===null).map(s=>({id:g.id,stat:s})));
return {generals:generals.length,tactics:tactics.length,candidateRoster:roster.length,missingCandidates:roster.filter(r=>!names.has(r.rarity+':'+r.name)),missingStats,...tacticMetrics(tactics),globalTotal:null,globalCoverage:null,statsComplete:generals.filter(g=>Object.keys(STATS).every(s=>g.base[s]!==null&&g.growth[s]!==null)).length,lv50Complete:generals.filter(g=>Object.keys(STATS).every(s=>ability(g,s,50)!==null)).length,metadataComplete:generals.filter(g=>g.cost!==null&&g.faction!==null&&Object.keys(TROOPS).every(k=>g.aptitudes[k]!==null)).length,fullyVerified:generals.filter(g=>g.verification?.latestJapaneseRules===true).length,resolved:coverage.resolved??0,conflictCount:coverage.pending??generals.reduce((n,g)=>n+(g.verification?.conflictCount??0),0),unknownPlayerUsability:generals.filter(g=>g.playerUsable===null).length,complete:false};
}

export function inheritedFrom(generals,id){return id?generals.filter(g=>g.inheritedTacticId===id):[];}

// 戦法Lv.1～10は9区間。表示用の丸めは呼び出し側で行う。
export function tacticValue([low,high],level){
  if(!Number.isInteger(level)||level<1||level>10)throw RangeError('戦法レベルは1～10');
  if(level===1)return low??null;
  if(level===10)return high??null;
  return Number.isFinite(low)&&Number.isFinite(high)?low+(high-low)*(level-1)/9:null;
}
