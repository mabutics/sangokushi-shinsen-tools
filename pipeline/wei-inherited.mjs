export function applyInherited({generals,tactics,sources},rows,faction='魏'){
  if(!['魏','蜀','呉','群','漢'].includes(faction))throw Error('対象外');
  const sourceId='jp-'+({魏:'wei',蜀:'shu',呉:'wu',群:'qun',漢:'han'})[faction]+'-inherited-20270101',checkedOn='2027-01-01';
  const group=generals.filter(g=>g.faction===faction&&g.rarity===5&&g.inheritedTacticId);
  const seen=new Set(),ids=new Set();
  sources.push({id:sourceId,title:'日本版名鑑・'+faction+'★5継承戦法詳細',kind:'private-game',url:null,scope:'Lv.1・10の発動率と効果量',checkedOn});
  for(const {captures,endpoints,...fields} of rows){
    const logs=captures.map(({general,second,level10Second})=>{
      const g=group.find(x=>x.name===general);
      if(!g||seen.has(g.id)||![second,level10Second].every(Number.isFinite)||second<0||second>=level10Second)throw Error('確認位置・武将不正 '+general);
      seen.add(g.id);
      return {sourceId,generalId:g.id,second,level:1,maximum:{sourceId,level:10,second:level10Second}};
    });
    const t=tactics.find(x=>x.name===fields.name);
    if(!t||!logs.length||ids.has(t.id)||logs.some(l=>group.find(g=>g.id===l.generalId).inheritedTacticId!==t.id))throw Error('継承ID不一致 '+fields.name);
    ids.add(t.id);
    for(const [key,pair] of Object.entries(endpoints)){
      const prev=t.levelEffects?.endpoints[key];
      if(pair.length!==2||pair.some((v,i)=>!Number.isFinite(v)||v<0||(prev?.[i]!=null&&prev[i]!==v)))throw Error(t.name+' 数値差 '+key);
    }
    const rate=endpoints.activationRatePercent;
    if(!rate||rate.some(x=>x>100))throw Error(t.name+' 発動率不正');
    for(const [key,value] of Object.entries({...fields,activationRate:rate[1]/100})){
      if(value!=null&&t[key]!=null&&t[key]!==value)throw Error(t.name+' 項目差 '+key);
      t[key]??=value;
    }
    if(!t.description)throw Error(t.name+' 説明不足');
    t.levelEffects={intermediateLevels:null,...t.levelEffects,interpolation:'linear',endpoints:{...t.levelEffects?.endpoints,...endpoints}};
    t.checkedOn=checkedOn;
    t.sources.push(sourceId);
    t.verification=(t.detailCapture?t.verification+'／':'')+faction+'★5継承（'+checkedOn+'）'+captures.map(c=>c.general+' Lv.1 '+c.second+'秒・Lv.10 '+c.level10Second+'秒').join('／');
    for(const log of logs){
      if(t.detailCapture)(t.additionalCaptures??=[]).push(log);
      else t.detailCapture=log;
    }
  }
  if(seen.size!==group.length)throw Error(faction+'★5継承の照合漏れ');
}
