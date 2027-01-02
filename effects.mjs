export const effectLabels={extraAttack:'通常攻撃追加率（%）',leaderAttack:'主将時の追加率（%）',desertion:'逃亡ダメージ率（%）',repeatEvade:'再発動・回避率（%）',negate:'制御無効率（%）',duelChance:'力比べ確率（%）',resultChance:'強化・回復抽選率（%）',allUp:'全属性上昇率（%）',followChance:'連動率（%）',enemyDown:'敵の与ダメージ低下率（%）',defDown:'統率低下量',extend:'延長確率（%）',check:'行動前の判定確率（%）',counter:'反撃ダメージ率（%）',abdication:'禅譲確率（%）',gain:'能力獲得割合（%）',armyReduction:'自軍被ダメージ軽減（%）',strike:'1撃のダメージ率（%）',"activationRatePercent":"発動率（%）","strengthIncrease":"武力上昇値","speedReduction":"速度低下値","friendDamagePercent":"友軍の与ダメージ増加率（%）","selfReductionPercent":"自身の被ダメージ軽減率（%）","leaderRecoveryPercent":"主将時の回復換算率（%）","interruptPercent":"阻止確率（%）","baseDamagePercent":"基本ダメージ率（%）","leaderDamagePercent":"主将時基本ダメージ率（%）","duelAttacks":"決闘の通常攻撃回数","leaderReductionPercent":"主将時の軽減・低下率（%）","durationTurns":"持続ターン数","attributes":"戦闘属性上昇値","additionalChancePercent":"追加効果の抽選確率（%）","additionalAttributes":"追加戦闘属性上昇値","damageOrRecoveryPercent":"追加ダメージ・回復率（%）","normalAttackChancePercent":"通常攻撃後の抽選確率（%）","leaderInitialChancePercent":"主将初回行動前の抽選確率（%）","recoveryPercent":"回復率（%）","weaknessChancePercent":"虚弱の抽選確率（%）","leaderWeaknessChancePercent":"主将時の虚弱抽選確率（%）","damagePercent":"ダメージ率（%）","leadershipReductionPercent":"統率低下率（%）","leaderTurn6DamagePercent":"主将第6ターンのダメージ率（%）","yellowTurbanIncreasePercent":"黄巾軍への追加ダメージ率（%）","strategyReductionPercent":"計略与ダメージ低下率（%）"};
export const canonicalKey=k=>k==='発動率%'?'activationRatePercent':k;
export function unit(key){
 const k=canonicalKey(key);
 if(k.endsWith('%')||k.endsWith('Percent')||effectLabels[k]?.includes('（%）'))return 'percent';
 if(k==='durationTurns'||k.endsWith('ターン数'))return 'turns';
 if(['duelAttacks','デバフ数','回数'].includes(k))return 'count';
 if(['strengthIncrease','speedReduction','attributes','additionalAttributes','defDown','奪取量'].includes(k)||/武力|知力|速度|統率|魅力|政治|能力|属性/.test(k))return 'points';
 return 'unknown';
}
export function displayLabel(k){
 const key=canonicalKey(k);
 return effectLabels[key]??key.replace(/%$/,'（%）');
}
export function effectErrors(t){
 const errors=[],keys=new Set();
 const effects=t.levelEffects;
 if(!effects?.endpoints||effects.interpolation!=='linear')return ['効果形式 '+t.id];
 for(const [key,pair] of Object.entries(effects.endpoints)){
   const id=canonicalKey(key);
   const valid=Array.isArray(pair)&&pair.length===2&&pair.every(Number.isFinite);
   if(!valid||keys.has(id)||!id.trim())errors.push('端点不正 '+t.id+'/'+key);
   keys.add(id);
   if(valid&&id==='activationRatePercent'&&(pair.some(v=>v<0||v>100)||t.activationRate==null||Math.abs(pair[1]-100*t.activationRate)>1e-8))
     errors.push('発動率不整合 '+t.id);
 }
 for(const [key,r] of Object.entries(effects.fixedRanges??{})){
   if(keys.has(canonicalKey(key))||unit(key)!=='count'||!Number.isSafeInteger(r?.min)||!Number.isSafeInteger(r.max)||r.min<1||r.max<=r.min||r.selection!==null)
     errors.push('固定範囲不正 '+t.id+'/'+key);
 }
 if(!keys.size)errors.push('効果なし '+t.id);
 return errors;
}

export function effectKind(e,key){
 if(Object.hasOwn(e.fixedRanges??{},key))return 'fixedRange';
 if(!Object.hasOwn(e.endpoints,key))return null;
 const [a,b]=e.endpoints[key];
 return a===b?'fixed':'levelDependent';
}
