export function applyEvents({tactics,sources},rows){
  const checkedOn='2027-01-02',sourceId='jp-events-20270102';
  sources.push({id:sourceId,title:'日本版・事件戦法詳細（提供動画）',kind:'private-game',url:null,checkedOn,scope:'事件戦法のLv.1・10。交換条件・登場時期は未確認。'});
  for(const {second,level10Second,endpoints,...fields} of rows){
    if(tactics.some(t=>t.name===fields.name||t.id===fields.id))throw Error('戦法重複 '+fields.name);
    if(!(second>=0&&level10Second>second)||!Object.values(endpoints).every(v=>v.length===2&&v.every(Number.isFinite)))throw Error(fields.name);
    tactics.push({...fields,acquisition:'event',exchangeRequirements:null,playerUsable:true,checkedOn,
      activationRate:endpoints.activationRatePercent[1]/100,levelEffects:{endpoints,intermediateLevels:null,interpolation:'linear'},
      sources:[sourceId],introducedSeason:null,structuredEffects:null,
      verification:'日本版・事件戦法（'+checkedOn+'）Lv.1 '+second+'秒・Lv.10 '+level10Second+'秒。交換条件は未確認。',
      detailCapture:{sourceId,second,level:1,maximum:{sourceId,level:10,second:level10Second}}});
  }
}
