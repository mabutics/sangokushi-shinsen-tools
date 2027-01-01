export function applyWeiLow({generals,tactics,sources},rows){
  const id='jp-wei-low-20270101',checkedOn='2027-01-01',seen=new Set();
  sources.push({id,checkedOn,title:'日本版名鑑・魏★4以下の戦法詳細',kind:'private-game',url:null,scope:'Lv.1と固有・継承の表示を確認'});
  const maxId='jp-wei-low-max-20270101';
  sources.push({id:maxId,checkedOn,title:'日本版名鑑・魏★4以下の最大レベル表示',kind:'private-game',url:null,scope:'21人の戦法Lv.10と発動率'});
  const group=generals.filter(g=>g.faction==='魏'&&g.rarity<5);
  for(const {general,name,rank,type,second,activationConditions,target,description,level1,level10,level10Second} of rows){
    const g=group.find(g=>g.name===general);
    const t=tactics.find(t=>t.id===g?.inherentTacticId);
    if(!t||seen.has(g.id)||t.name!==name||t.rank!==rank||t.type!==type||
       !Number.isFinite(second)||second<0)throw Error('魏の戦法照合失敗 '+general);
    if(!Number.isFinite(level10Second)||level10Second<0||
       Object.keys(level1).length!==Object.keys(level10).length||
       ![level1,level10].every(l=>l.activationRatePercent>=0&&l.activationRatePercent<=100))throw Error('最大レベル不正 '+general);
    seen.add(g.id);
    const endpoints={...t.levelEffects?.endpoints};
    for(const [key,n] of Object.entries(level1)){
      const prior=endpoints[key];
      if(!Number.isFinite(n)||(prior?.[0]!=null&&prior[0]!==n))throw Error(name+' 不一致 '+key);
      const max=level10[key];
      if(!Number.isFinite(max)||(prior?.[1]!=null&&prior[1]!==max))throw Error(name+' Lv.10不一致 '+key);
      endpoints[key]=[n,max];
    }
    if(t.description)t.priorSummary=t.description;
    t.sources.push(id,maxId);
    t.activationRate=level10.activationRatePercent/100;
    Object.assign(t,{checkedOn,activationConditions,target,description,
      detailCapture:{sourceId:id,second,level:1,maximum:{sourceId:maxId,second:level10Second,level:10}},
      verification:'魏★4以下 名鑑・戦法詳細（'+checkedOn+'）Lv.1動画 '+second+'秒／Lv.10動画 '+level10Second+'秒',
      levelEffects:{intermediateLevels:null,...t.levelEffects,endpoints}});
  }
  if(seen.size!==group.length)throw Error('魏★4以下の行不足');
}
