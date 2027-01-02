import {normalize} from './core.mjs?v=1.30.0';
import {displayLabel,canonicalKey,unit} from './effects.mjs?v=1.30.0';
const ja=new Intl.Collator('ja');
export function ordered(rows,query){
 const q=normalize(query);
 const exact=g=>Number(!!q && [g.name,g.kana].some(x=>normalize(x)===q));
 const base=g=>g.name.replace(/^(SP|無双|40周年|40Y)/,'');
 return [...rows].sort((a,b)=>exact(b)-exact(a)||
  ja.compare(normalize(a.kana),normalize(b.kana))||ja.compare(base(a),base(b))||
  a.name.length-b.name.length||ja.compare(a.name,b.name)||a.id.localeCompare(b.id));
}
const anchors={
 '計略%':/計略攻撃/g,'回復率%':/兵力を回復/g,'治療率%':/兵力を回復/g,
 '反撃ダメージ率%':/反撃する/g,'統率低下':/統率を下げる/g,
 '増産率%':/産出量を(?:増やす|増加|高める)/g,
 '収益増加率%':/屯田収益を高める/g,
 '武力上昇':/武力を上げる/g,'統率上昇':/統率を上げる/g,
 '与ダメージ低下%':/与ダメージを下げる/g,
 '与ダメージ増加%':/与ダメージを増やす/g,
 '被ダメージ増加%':/被ダメージを増やす/g,
 
 '兵刃率%':/(?<![与被])兵刃(?:攻撃|ダメージ)/g,
 '兵刃ダメージ率%':/(?<![与被])兵刃(?:攻撃|ダメージ)/g,
 '兵刃%':/兵刃攻撃/g,'計略率%':/計略攻撃/g,'計略ダメージ率%':/計略攻撃/g,
 'アクティブ発動率上昇%':/アクティブ戦法の発動率/g,
 '速度低下':/速度を下げる/g,allUp:/全属性が上昇/g,
 followChance:/戦法に連動して対象の敵に確率/g,enemyDown:/与ダメージを下げる/g,
 leaderReductionPercent:/主将なら開始前に武力依存の被ダメージ軽減/g
};
export function explain(t){
 let body=t.description;
 const notes=[],pending=[],single=[];
 const oneSentence=body.split('。').filter(Boolean).length===1;
 for(const [key,[lo,hi]] of Object.entries(t.levelEffects?.endpoints??{})){
  if(lo==null||hi==null||lo===hi)continue;
  const suffix=unit(key)==='percent'?'%':'';
  const text=displayLabel(key).replace(/（%）$/,'')+' '+lo+suffix+'→'+hi+suffix;
  const anchor=Object.hasOwn(anchors,key)?anchors[key]:null;
  if(anchor && body.match(anchor)?.length===1 && !/[%％]/.test(t.description)){
    body=body.replace(anchor,m=>m+'（'+text+'）');
  }else if(oneSentence && canonicalKey(key)!=='activationRatePercent' && !/[%％]/.test(t.description)){
    single.push(text);
  }else{
    notes.push(text);
    if(canonicalKey(key)!=='activationRatePercent')pending.push(key);
  }
 }
 if(single.length)body=body.replace(/。?$/, '（'+single.join('、')+'）。');
 return {body,notes,pending};
}
