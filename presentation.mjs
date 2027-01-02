import {summaries,ranges} from './summaries.mjs?v=1.33.0';
import {normalize} from './core.mjs?v=1.32.0';
import {displayLabel,canonicalKey,unit} from './effects.mjs?v=1.32.0';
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
const plain=(_,text)=>text;
export function explain(t,level,format=plain){
 let body=t.description;
 const notes=[],pending=[],single=[];
 const oneSentence=body.split('。').filter(Boolean).length===1;
 for(const [key,[lo,hi]] of Object.entries(t.levelEffects?.endpoints??{})){
  if(lo==null||hi==null)continue;
  if(lo===hi){
   if(level && canonicalKey(key)!=='activationRatePercent'){
    const fixed=lo+(unit(key)==='percent'?'%':unit(key)==='turns'?'ターン':'');
    if(!t.description.includes(fixed))notes.push(displayLabel(key).replace(/（%）$/,'')+' '+fixed);
   }
   continue;
  }
  const suffix=unit(key)==='percent'?'%':'';
  const text=displayLabel(key).replace(/（%）$/,'')+' '+(level ? format(key,(level===1?lo:hi)+suffix) : lo+suffix+'→'+hi+suffix);
  if(level && canonicalKey(key)==='activationRatePercent')continue;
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

// 確認済みの文脈のみ。数値は端点から取得し、説明文は独自要約。
const templates={
 乱世の奸雄:'友軍2人の与ダメージを{friendDamagePercent}増やし、自身の被ダメージを{selfReductionPercent}軽減する。どちらも知力に依存。主将時は副将がダメージを与えるたびに、その{leaderRecoveryPercent}分の兵力を自身が回復する。',
 黄巾平定:'第2ターンに味方全体に砂嵐耐性を与え、敵全体を{durationTurns}ターンの逃亡状態にする。毎ターン防御を無視したダメージ（{damagePercent}、武力と知力の高い方に依存）を与える。黄巾軍にはダメージ率が{yellowTurbanIncreasePercent}増す。',
 初級鼓舞:'味方1人の武力を2ターン、{strengthIncrease}上げる。',
 初級応急:'味方1人に2ターンの応急を付与。被ダメージ時に50%の確率で回復する（回復率{recoveryPercent}、知力依存）。',
 坐釣鯨鰲:'通常攻撃ができなくなる（解除不可）。行動時に燃焼中の敵がいなければ、1ターン有効な防御効果を1回得る。防御効果を消費するたびに燃焼中の敵へ兵刃ダメージを与える。ダメージ率は{防御消費1回あたりの倍率（Lv.1参考値）%}×戦闘中の防御消費累計回数。',
 無垢なる花:'他の味方が戦場にいて自身の兵種適性が最低なら、通常攻撃の対象から外れ全属性が{allUp}上昇。戦法に連動し{followChance}の確率で対象の敵に兵刃攻撃（{damagePercent}）を行い、与ダメージを1ターン{enemyDown}下げる。連動確率・攻撃・低下量は武力依存。',
 追傷:'通常攻撃後、対象の回復を{durationTurns}ターン無効にする。',
 強攻:'自身が{durationTurns}ターン連撃状態になる。',
 駆散:'敵全体の強化を解除し、自身の知力を{durationTurns}ターン、{知力上昇}上げる。',
 浄化:'味方2人の武力・知力・速度を{durationTurns}ターン、それぞれ{各能力上昇}上げ、弱体状態を解除する。',
 百錬成鋼:'自身の武力・統率・知力・速度をそれぞれ{各能力上昇}上げる。',
 名文雷震:'単体に計略ダメージ（{計略ダメージ率%}、知力依存）を与える。対象の計略被ダメージを{durationTurns}ターン{計略被ダメージ増加%}増やす。{友軍を対象にする確率%}の確率で友軍が対象になる。',
 仁者無敵:'敵2人に砕心または封印を1ターン付与する。{2ターン持続する確率%}の確率で2ターン持続する。',
 声東撃西:'敵2人に計略ダメージ（{計略ダメージ率%}、知力依存）を与え、速度を{durationTurns}ターン、{速度低下}下げる。',
 風声鶴唳:'敵2人に計略ダメージ（{計略ダメージ率%}）を与え、{砂嵐持続ターン数}ターンの砂嵐（ダメージ率{砂嵐ダメージ率%}）を付与。どちらも知力依存。',
 偃旗息鼓:'味方2人の与計略ダメージを{強化持続ターン数}ターン{与計略ダメージ増加%}増やし、敵1人に計略ダメージ（{計略ダメージ率%}、知力依存）を与える。'
};
export function endpoint(t,level,format=plain){
 if(![1,10].includes(level))throw RangeError('Lv.1 / Lv.10');
 const pairs=t.levelEffects.endpoints;
 const pattern=summaries[t.id]??templates[t.name];
 if(pattern){
  const body=pattern.replace(/\{([^}]+)\}/g,(_,key)=>{
   if(ranges[t.id]===key)return format(key,pairs[key].join('～'));
   const n=pairs[key]?.[level===1?0:1];
   if(!Number.isFinite(n))throw Error(t.id+' '+key);
   return format(key,n+(unit(key)==='percent'?'%':''));
  });
  return {body:body+(t.name==='坐釣鯨鰲'&&level===1?'（係数は参考値）':''),pending:[]};
 }
 const {body,notes,pending}=explain(t,level,format);
 return {body:notes.length?body.replace(/。?$/,'')+'（'+notes.join('、')+'）。':body,pending};
}

// 端点挿入時のキーを保持し、本文の数字は検索しない。
export function summaryParts(t,level){
 const pairs=t.levelEffects.endpoints;
 function part(key,text){
  const [a,b]=pairs[key]??[];
  return {key,text,changed:ranges[t.id]!==key&&Number.isFinite(a)&&Number.isFinite(b)&&a!==b};
 }
 const values=[];
 const {body}=endpoint(t,level,(key,text)=>{
  values.push(part(key,text));
  return '\u0000'+(values.length-1)+'\u0000';
 });
 const parts=body.split('\u0000').map((text,i)=>i%2?values[Number(text)]:{text,changed:false});
 const key=pairs['発動率%']?'発動率%':'activationRatePercent';
 const rate=pairs[key]?.[level===1?0:1]??(t.activationRate==null?null:Number((t.activationRate*100).toFixed(4)));
 return {parts,rate:part(key,rate==null?'未確認':rate+'%')};
}
