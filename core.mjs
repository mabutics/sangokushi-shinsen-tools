export const STATS={strength:'武力',intelligence:'知力',leadership:'統率',speed:'速度',politics:'政治',charm:'魅力'};
export const TROOPS={cavalry:'騎兵',shield:'盾兵',archer:'弓兵',spear:'槍兵',siege:'兵器'};
export const normalize=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/\s/g,'');
export function checkLevel(level){if(!Number.isInteger(level)||level<1||level>50)throw new RangeError('レベルは1～50の整数で指定してください。');return level;}
export function ability(g,key,level){checkLevel(level);const b=g.base[key],r=g.growth[key];if(b===null||b===undefined)return null;if(level===1)return b;if(r===null||r===undefined)return null;return (Math.round(b*100)+Math.round(r*100)*(level-1))/100;}
export function value(g,key,level,mode='ability'){if(key==='total'){const v=Object.keys(STATS).map(s=>ability(g,s,level));return v.some(n=>n===null)?null:Math.round(v.reduce((a,b)=>a+b,0)*100)/100;}return mode==='growth'?(g.growth[key]??null):ability(g,key,level);}
export function filterGenerals(generals,{q='',faction='',rarity='',troop='',grade=''}={}){const n=normalize(q);return generals.filter(g=>g.playerUsable===true&&(!n||normalize(g.name).includes(n)||normalize(g.kana).includes(n))&&(!faction||g.faction===faction)&&(!rarity||g.rarity===Number(rarity))&&(!troop||!grade||g.aptitudes[troop]===grade));}
// 標準競技順位。1,1,3。表示小数2桁の同値は同順位。
export function ranking(generals,key,level,mode='ability'){checkLevel(level);return generals.filter(g=>g.playerUsable===true).map(g=>({general:g,value:value(g,key,level,mode)})).filter(r=>r.value!==null&&Number.isFinite(r.value)).sort((a,b)=>b.value-a.value||a.general.id.localeCompare(b.general.id)).map((r,i,rows)=>({...r,rank:rows.findIndex(p=>Math.round(p.value*100)===Math.round(r.value*100))+1}));}
export function validateData(generals,tactics,sources){
  const errors=[],ids=new Set(),tids=new Set(tactics.map(t=>t.id)),sids=new Set(sources.map(s=>s.id));
  const add=(ok,msg)=>{if(!ok)errors.push(msg);};
  const nullableNumber=(x,min,max)=>x===null||(typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max);
  for(const s of sources){add(/^https:\/\//.test(s.url),`出典URL不正: ${s.id}`);}
  for(const row of [...generals,...tactics]){add(typeof row.id==='string'&&row.id.length>0&&!ids.has(row.id),`ID重複/不正: ${row.id}`);ids.add(row.id);add(typeof row.name==='string'&&row.name.length>0,`名前欠損: ${row.id}`);add(typeof row.playerUsable==='boolean',`使用可否不正: ${row.id}`);add(/^\d{4}-\d{2}-\d{2}$/.test(row.checkedOn),`確認日欠損: ${row.id}`);add(Array.isArray(row.sources)&&row.sources.length>0&&row.sources.every(s=>sids.has(s)),`出典参照不正: ${row.id}`);}
  for(const g of generals){for(const key of Object.keys(STATS)){add(nullableNumber(g.base?.[key],0,300),`初期値不正: ${g.id}/${key}`);add(nullableNumber(g.growth?.[key],0,10),`成長値不正: ${g.id}/${key}`);}for(const key of Object.keys(TROOPS))add(g.aptitudes?.[key]===null||['S','A','B','C'].includes(g.aptitudes?.[key]),`適性不正: ${g.id}/${key}`);add(g.inherentTacticId===null||tids.has(g.inherentTacticId),`固有戦法参照不正: ${g.id}`);add(g.inheritedTacticId===null||tids.has(g.inheritedTacticId),`継承戦法参照不正: ${g.id}`);add(nullableNumber(g.cost,1,10),`コスト不正: ${g.id}`);add(nullableNumber(g.rarity,1,5)&&Number.isInteger(g.rarity),`レアリティ不正: ${g.id}`);}
  for(const t of tactics)add(nullableNumber(t.activationRate,0,1),`発動率不正: ${t.id}`);
  return errors;
}
export function coverageReport(generals,tactics,roster){const names=new Set(generals.map(g=>`${g.rarity}:${g.name}`));return {generals:generals.length,tactics:tactics.length,candidateRoster:roster.length,missingCandidates:roster.filter(r=>!names.has(`${r.rarity}:${r.name}`)),missingStats:generals.flatMap(g=>Object.keys(STATS).filter(s=>g.base[s]===null||g.growth[s]===null).map(s=>({id:g.id,stat:s}))),incompleteTactics:tactics.filter(t=>t.activationConditions===null||t.target===null||t.levelEffects===null||t.levelEffects.intermediateLevels===null).map(t=>t.id),complete:false};}
