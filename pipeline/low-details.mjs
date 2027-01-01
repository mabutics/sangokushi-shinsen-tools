// 同じ動画でLv.1とLv.10を照合した名鑑の戦法。共有戦法は出典のみ追記。
export function applyLowDetails({generals,tactics,sources},rows,{id,faction,checkedOn}){
  const group=generals.filter(g=>g.faction===faction&&g.rarity<5&&g.dictionaryStatus==='detail');
  const seen=new Set();
  sources.push({id,checkedOn,title:'日本版名鑑・'+faction+'★4以下の戦法詳細',kind:'private-game',url:null,scope:'Lv.1とLv.10の効果・発動率'});
  for(const {general,name,type,rank,second,level10Second,activationConditions,target,description,endpoints} of rows){
    const g=group.find(x=>x.name===general);
    const t=tactics.find(x=>x.id===g?.inherentTacticId);
    if(!g||!t||t.name!==name||t.type!==type||t.rank!==rank||seen.has(g.id)||
       ![second,level10Second].every(n=>Number.isFinite(n)&&n>=0))throw Error('戦法照合失敗 '+general);
    seen.add(g.id);
    for(const [key,pair] of Object.entries(endpoints)){
      const old=t.levelEffects?.endpoints[key];
      if(pair.length!==2||pair.some((v,i)=>!Number.isFinite(v)||(old?.[i]!=null&&old[i]!==v)))throw Error(name+' 数値差 '+key);
    }
    const rate=endpoints.activationRatePercent;
    if(!rate||rate.some(n=>n<0||n>100)||(t.activationRate!=null&&t.activationRate!==rate[1]/100))throw Error('発動率不一致 '+name);
    const capture={sourceId:id,generalId:g.id,second,level:1,maximum:{sourceId:id,second:level10Second,level:10}};
    if(t.detailCapture)(t.additionalCaptures??=[]).push(capture);
    else t.detailCapture=capture;
    if(!t.sources.includes(id))t.sources.push(id);
    t.verification=(t.description?t.verification+'／':'')+faction+'★4以下 '+general+'（'+checkedOn+'）Lv.1 '+second+'秒・Lv.10 '+level10Second+'秒';
    t.description??=description;
    t.target??=target;
    t.activationConditions??=activationConditions;
    t.activationRate=rate[1]/100;
    t.checkedOn=checkedOn;
    t.levelEffects={intermediateLevels:null,...t.levelEffects,endpoints:{...t.levelEffects?.endpoints,...endpoints}};
  }
  if(seen.size!==group.length)throw Error(faction+'★4以下の行不足');
}
