export function applyWeiLow({generals,tactics,sources},rows){
  const id='jp-wei-low-20270101',checkedOn='2027-01-01',seen=new Set();
  sources.push({id,checkedOn,title:'日本版名鑑・魏★4以下の戦法詳細',kind:'private-game',url:null,scope:'Lv.1、固有・継承の表示を確認。Lv.10は既存資料のみ'});
  const group=generals.filter(g=>g.faction==='魏'&&g.rarity<5);
  for(const {general,name,rank,type,second,activationConditions,target,description,level1} of rows){
    const g=group.find(g=>g.name===general);
    const t=tactics.find(t=>t.id===g?.inherentTacticId);
    if(!t||seen.has(g.id)||t.name!==name||t.rank!==rank||t.type!==type||
       !Number.isFinite(second)||second<0)throw Error('魏の戦法照合失敗 '+general);
    seen.add(g.id);
    const endpoints={...t.levelEffects?.endpoints};
    for(const [key,n] of Object.entries(level1)){
      const prior=endpoints[key];
      if(!Number.isFinite(n)||(prior?.[0]!=null&&prior[0]!==n))throw Error(name+' 不一致 '+key);
      endpoints[key]=[n,prior?.[1]??null];
    }
    if(t.description)t.priorSummary=t.description;
    t.sources.push(id);
    Object.assign(t,{checkedOn,activationConditions,target,description,
      detailCapture:{sourceId:id,second,level:1},
      verification:'魏★4以下 名鑑・戦法詳細 '+second+'秒（'+checkedOn+'）／Lv.1確認。'+
        (Object.values(endpoints).some(p=>p[1]==null)?'Lv.10未確認の項目は補間対象外。':'Lv.10は既存資料に基づく。'),
      levelEffects:{intermediateLevels:null,...t.levelEffects,endpoints}});
  }
  if(seen.size!==group.length)throw Error('魏★4以下の行不足');
}
