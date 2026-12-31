// 日本版名鑑の戦法タブ。未撮影は行なし、画面の「なし」は明示的な null。
export function applyTacticsVideo({generals,tactics,sources,coverage},video){
  const {id:sourceId,region,checkedOn,rows}=video;
  const byId=new Map(generals.map(g=>[g.id,g]));
  const names=new Map(tactics.map(t=>[t.name,t]));
  const seen=new Set(), changes=[];
  if(region!=='JP'||names.size!==tactics.length) throw Error('地域または戦法名の重複を確認');
  sources.push({id:sourceId,title:'日本版ゲーム内名鑑「戦法」',kind:'private-game',url:null,checkedOn,scope:'武将別の固有・継承戦法名と継承なしの表示'});
  function cite(item){
    if(!item.sources.includes(sourceId)) item.sources.push(sourceId);
  }
  for(const row of rows){
    const {generalId,name,native,inherited,second}=row,g=byId.get(generalId);
    if(!g||g.name!==name||g.dictionaryStatus!=='detail'||seen.has(generalId)||
      !Number.isFinite(second)||second<0||!native?.trim()||
      (inherited!==null&&!inherited?.trim())) throw Error('戦法行不正 '+name);
    seen.add(generalId);
    const t=tactics.find(t=>t.id===g.inherentTacticId);
    if(!t) throw Error('固有ID未解決 '+name);
    if(t.name!==native){
      if(names.has(native)||generals.some(x=>x!==g&&x.inherentTacticId===t.id)) throw Error('要確認 '+name);
      changes.push({name,second,field:'native',id:t.id,before:t.name,after:native});
      names.delete(t.name); t.name=native; names.set(native,t);
    }
    cite(t);
  }
  for(const {generalId,name,inherited,second} of rows){
    const g=byId.get(generalId);
    if(inherited&&!names.has(inherited)){
      const id='t-jp-'+Array.from(inherited,c=>c.codePointAt(0).toString(16)).join('-');
      const t={id,name:inherited,rank:null,type:null,activationRate:null,activationConditions:null,
        target:null,description:null,levelEffects:null,playerUsable:true,sources:[],checkedOn,
        introducedSeason:null,verification:'名鑑で継承関係を確認。効果未確認'};
      tactics.push(t); names.set(inherited,t);
    }
    const skill=names.get(inherited), previous=g.inheritedTacticId;
    if(skill) cite(skill);
    g.inheritedTacticId=skill?.id??null;
    if(previous&&previous!==g.inheritedTacticId) changes.push({name,second,field:'inherited',id:previous,before:tactics.find(t=>t.id===previous).name,after:inherited});
    g.completeness.inherited=!!skill;
    g.notes=g.notes.filter(n=>n!=='読み・登場時期・未記載の継承関係は未確認。');
    cite(g);
    g.tacticsCapture={sourceId,second};
    for(const field of ['inherentTacticId','inheritedTacticId']){
      const observations=g.fieldEvidence[field]?.observations??[];
      const status='video-reviewed';
      observations.push({value:g[field],sourceId,checkedOn,region,status,sourceName:name,second});
      g.fieldEvidence[field]={selectedSource:sourceId,status,observations};
    }
  }
  const screen=[
    ['SP荀彧','機転先決','竭力佐謀'],['賈詡','神機莫測','偽書疑心'],
    ['司馬懿','鷹視狼顧','神算鬼謀'],['曹操','乱世の奸雄','夢中弑臣']
  ];
  const noInheritance=['40Y呂布','無双呂玲綺','無双関平','無双曹丕','無双小喬','無双星彩','無双朱然','無双大喬','無双甄姫'];
  const screenId='jp-tactics-screen-20270101',ownerId='jp-inheritance-review-20270101';
  sources.push({id:screenId,title:'日本版名鑑「戦法」先頭4人の画面',kind:'private-game',url:null,checkedOn:'2027-01-01',scope:'固有・継承戦法名'},
    {id:ownerId,title:'利用者確認（周年・無双）',kind:'private-game',url:null,checkedOn:'2027-01-01',scope:'指定9人は継承なし'});
  const videoCount=seen.size;
  for(const [name,native,inherited] of [...screen,...noInheritance.map(n=>[n,null,null])]){
    const g=generals.find(x=>x.name===name),src=native?screenId:ownerId;
    const skill=names.get(inherited);
    if(!g||seen.has(g.id)||!!native!==(g.dictionaryStatus==='detail')||
       (native&&(names.get(native)?.id!==g.inherentTacticId||!skill))||
       (g.inheritedTacticId&&g.inheritedTacticId!==skill?.id)) throw Error('補足資料の照合失敗 '+name);
    seen.add(g.id);
    g.inheritedTacticId=skill?.id??null;
    g.completeness.inherited=!!skill;
    for(const item of [g,names.get(native),skill]) if(item&&!item.sources.includes(src))item.sources.push(src);
    for(const field of native?['inherentTacticId','inheritedTacticId']:['inheritedTacticId']){
      const observations=g.fieldEvidence[field]?.observations??[];
      const status=native?'screenshot-reviewed':'user-confirmed';
      observations.push({value:g[field],sourceId:src,checkedOn:'2027-01-01',region:'JP',status,sourceName:name});
      g.fieldEvidence[field]={selectedSource:src,status,observations};
    }
  }
  for(const g of generals) g.inheritanceStatus=g.inheritedTacticId?'linked':seen.has(g.id)?'none':'unknown';
  const count=status=>generals.filter(g=>g.inheritanceStatus===status).length;
  Object.assign(coverage,{inheritedLinked:count('linked'),inheritanceNone:count('none'),inheritanceUnknown:count('unknown'),tacticsVideo:videoCount,tacticsScreen:screen.length});
  return {sourceId,checkedOn,matched:videoCount+screen.length,videoCount,screen,noInheritance,changes,
    missing:generals.filter(g=>g.dictionaryStatus==='detail'&&!seen.has(g.id)).map(g=>g.name),
    none:generals.filter(g=>g.inheritanceStatus==='none').map(g=>g.name),
    unknown:generals.filter(g=>g.inheritanceStatus==='unknown').map(g=>g.name),
    uniqueNative:new Set([...rows.map(r=>r.native),...screen.map(r=>r[1])]).size,uniqueInherited:new Set([...rows.map(r=>r.inherited).filter(Boolean),...screen.map(r=>r[2])]).size,
    total:tactics.length,described:tactics.filter(t=>t.description).length};
}
