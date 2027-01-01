export function applyNative({generals,tactics,sources},rows,faction='蜀'){
  if(!['蜀','呉','群','漢'].includes(faction))throw Error('対象外');
  const sourceId='jp-'+({蜀:'shu',呉:'wu',群:'qun',漢:'han'})[faction]+'-native-20270101',checkedOn='2027-01-01';
  const group=generals.filter(g=>g.faction===faction&&g.rarity===5&&g.dictionaryStatus==='detail');
  const seen=new Set();
  sources.push({id:sourceId,title:'日本版名鑑・'+faction+'★5固有戦法詳細',kind:'private-game',url:null,scope:'Lv.1・10の発動率と効果量',checkedOn});
  for(const {general,second,level10Second,endpoints,pending,tailSource,...fields} of rows){
    const g=group.find(x=>x.name===general);
    const t=g&&tactics.find(x=>x.id===g.inherentTacticId);
    if(!t||seen.has(t.id)||['name','type','rank'].some(k=>fields[k]!==t[k]))throw Error('固有照合エラー '+general);
    seen.add(t.id);
    for(const [key,pair] of Object.entries(endpoints)){
      const prev=t.levelEffects?.endpoints[key];
      // 日本版名鑑の孫権 Lv.1（44.5秒）で旧資料の固定75%を訂正。
      const corrected=t.id==='t-0005-a'&&key==='normalAttackChancePercent'
        &&prev?.[0]===75&&prev[1]===75&&pair[0]===37.5&&pair[1]===75;
      if(pair.length!==2||pair.some((v,i)=>!Number.isFinite(v)||v<0||(prev?.[i]!=null&&prev[i]!==v&&!corrected)))throw Error(t.name+' 数値差 '+key);
    }
    const rate=endpoints.activationRatePercent;
    if(!rate||rate.some(x=>x>100)||!(second>=0&&level10Second>second&&level10Second<({呉:90.652,蜀:126.634,群:104.545,漢:111.653311}[faction])))throw Error(t.name+' 発動率・位置不正');
    if(t.description){
      const {description,verification,levelEffects,activationRate,activationConditions,target,checkedOn}=t;
      t.previousDetail={description,verification,levelEffects,activationRate,activationConditions,target,checkedOn};
    }
    Object.assign(t,fields,{checkedOn,activationRate:rate[1]/100});
    t.levelEffects={endpoints,intermediateLevels:null,interpolation:'linear'};
    t.detailCapture={sourceId,generalId:g.id,second,level:1,maximum:{sourceId,second:level10Second,level:10}};
    t.verification=faction+'★5固有（'+checkedOn+'）'+general+' Lv.1 '+second+'秒・Lv.10 '+level10Second+'秒';
    if(tailSource){
      sources.push(tailSource);
      t.sources.push(tailSource.id);
      t.detailCapture.tailSourceId=tailSource.id;
      t.verification+='／戦法強化画面で末尾確認';
    }
    if(pending){
      t.detailCapture.pending=pending;
      t.verification+='／末尾未確認：'+pending;
    }
    if(!t.kana)t.verification+='／読み未確認（画面に表示なし）';
    t.sources.push(sourceId);
  }
  if(seen.size!==group.length)throw Error(faction+'★5固有の照合漏れ');
}
