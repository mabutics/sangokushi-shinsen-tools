export function applyDetails({generals,tactics,sources},rows){
  const id='jp-wei-skills-20270101',checkedOn='2027-01-01';
  sources.push({id,title:'日本版・魏★5固有戦法詳細',kind:'private-game',url:null,checkedOn,scope:'名鑑のLv.1・10表示。説明の末尾未確認は個別記載'});
  const reviewId='jp-wei-retake-20270101';
  sources.push({id:reviewId,title:'日本版・魏★5固有戦法詳細（再収録）',kind:'private-game',url:null,checkedOn,scope:'説明下段とLv.1・10の効果量を再照合'});
  const seen=new Set();
  for(const row of rows){
    const {general,name,type,second,activationRate,activationConditions,target,description,endpoints,pending}=row;
    const g=generals.find(x=>x.name===general&&x.rarity===5&&x.faction==='魏');
    const t=tactics.find(x=>x.id===g?.inherentTacticId);
    if(!t||t.name!==name||t.type!==type||t.rank!=='S'||seen.has(t.id)||
      (t.activationRate!=null&&t.activationRate!==activationRate))throw Error('戦法要照合 '+general);
    seen.add(t.id);
    for(const [key,pair] of Object.entries(endpoints)){
      if(pair.length!==2||pair.some(n=>n===null?!pending:!Number.isFinite(n)))throw Error(name+key);
      const old=t.levelEffects?.endpoints[key];
      if(old&&old.some((n,i)=>n!=null&&n!==pair[i]))throw Error('数値差 '+name+key);
    }
    if(t.description)t.priorSummary=t.description;
    t.sources.push(id);
    const review=row.review;
    if(review){
      if(review.sourceId!==reviewId||!Number.isFinite(review.second)||review.second<0)throw Error('再収録の出典不正 '+general);
      t.sources.push(reviewId);
    }
    Object.assign(t,{checkedOn,activationRate,activationConditions,target,description,
      detailCapture:{sourceId:id,second,pending,review},verification:'魏★5 名鑑・戦法詳細 '+second+'秒（'+checkedOn+'）'+(review?'／再収録 '+review.second+'秒':'')+(pending?'／末尾未確認：'+pending:''),
      levelEffects:{intermediateLevels:null,...t.levelEffects,endpoints:{...t.levelEffects?.endpoints,...endpoints}}});
  }
}
