import {compareStats} from './comparison.mjs?v=1.30.0';
import {loadDictionary,globalRank} from './repository.mjs?v=1.30.0';
import {tacticValue} from './core.mjs?v=1.30.0';
import {factionStyle,TYPES,GRADES} from './factions.mjs?v=1.30.0';
import {explain,ordered} from './presentation.mjs?v=1.30.0';
function tag(value,palette=TYPES){
 const n=el('span',value??'未確認','game-tag'),p=palette[value];
 if(p)for(const mode of ['light','dark']){
  n.style.setProperty('--'+mode+'-ink',p[mode][0]);
  n.style.setProperty('--'+mode+'-paper',p[mode][1]);
 }
 return n;
}
function audit(...items){
 const box=el('details',undefined,'audit');
 box.append(el('summary','出典・データ確認'),...items);
 return box;
}
import './theme.mjs';
import {STATS,TROOPS,searchTactics,ability,filterGenerals,ranking,coverageReport} from './core.mjs?v=1.30.0';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
import {displayLabel} from './effects.mjs?v=1.30.0';
const fmt=x=>x===null||x===undefined?'未確認':x.toFixed(2);
const sourceLink=s=>{if(['private-game','provided-reference'].includes(s.kind))return el('span',s.title);const a=el('a',s.title);const url=new URL(s.url);if(url.protocol!=='https:')throw new Error('出典URL不正');a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';return a;};
function badge(name){const n=el('span',name??'勢力未確認','faction-badge');n.setAttribute('style',factionStyle(name));return n;}
function portrait(g){const n=el('span','将','portrait');n.setAttribute('role','img');n.setAttribute('aria-label',g.name+'：画像未登録');return n;}
let data,level=50,selected=null,view='dictionary';
function filters(){return Object.fromEntries(['faction','rarity','troop','grade'].map(id=>[id,$(id).value]).concat([['q',$('query').value]]));}
function pool(){return filterGenerals(data.generals,filters(),data.tactics);}
function rankOf(g,key,at=level){return globalRank(data.generals,key,at,g.id);}
function sourceList(ids){const ul=el('ul',undefined,'source-list');for(const id of ids){const s=data.sourcesById.get(id);if(!s)continue;const li=el('li');li.append(sourceLink(s),el('span',` ／確認 ${s.checkedOn}${s.publishedOrUpdatedOn?` ／記事更新 ${s.publishedOrUpdatedOn}`:''}`));ul.append(li);}return ul;}
function radar(gs,levels){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 340 320');svg.setAttribute('role','img');svg.setAttribute('aria-label',`${gs.map(g=>g.name).join('と')}の6能力レーダーチャート。全軸0～${data.meta.chartMaximum}。数値は表を参照。`);svg.classList.add('radar');const title=document.createElementNS(ns,'title');title.textContent=svg.getAttribute('aria-label');svg.append(title);
  const pt=(i,r)=>[170+Math.cos(-Math.PI/2+i*Math.PI/3)*r,155+Math.sin(-Math.PI/2+i*Math.PI/3)*r];
  const poly=(points,fill,stroke,width,dashed=false)=>{const n=document.createElementNS(ns,'polygon');if(dashed)n.setAttribute('stroke-dasharray','7 4');n.setAttribute('points',points.map(p=>p.join(',')).join(' '));n.setAttribute('fill',fill);n.setAttribute('stroke',stroke);n.setAttribute('stroke-width',width);svg.append(n);};
  for(let step=1;step<=4;step++)poly(Object.keys(STATS).map((_,i)=>pt(i,110*step/4)),'none','#d7dfd7',1);
  Object.entries(STATS).forEach(([key,label],i)=>{const [x,y]=pt(i,138),[ax,ay]=pt(i,110);const line=document.createElementNS(ns,'line');for(const [k,v]of Object.entries({x1:170,y1:155,x2:ax,y2:ay,stroke:'#d7dfd7'}))line.setAttribute(k,v);svg.append(line);const t=document.createElementNS(ns,'text');t.setAttribute('x',x);t.setAttribute('y',y+4);t.setAttribute('text-anchor','middle');t.setAttribute('fill','#657474');t.setAttribute('font-size','12');t.textContent=label;svg.append(t);});
  gs.forEach((g,index)=>{const values=Object.keys(STATS).map(k=>ability(g,k,levels[index]));if(values.some(v=>v===null))return;poly(values.map((v,i)=>pt(i,Math.min(v,data.meta.chartMaximum)/data.meta.chartMaximum*110)),index?'#ba652e22':'#27766825',index?'var(--b)':'var(--a)',2.8,index===1);});return svg;
}
function charts(gs,levels=gs.map(()=>level)){const area=el('div');if(gs.length>1){const legend=el('div',undefined,'legend');gs.forEach((g,i)=>legend.append(el('span',(i?'B 破線 ':'A 実線 ')+g.name+' Lv.'+levels[i])));area.append(legend);}const layout=el('div',undefined,'chart-layout');const r=el('div');r.append(radar(gs,levels),el('p',`全武将・全レベル共通の尺度：0～${data.meta.chartMaximum}`, 'chart-note'));layout.append(r);const bars=el('div',undefined,'bars');for(const [key,label]of Object.entries(STATS)){const group=el('div');group.append(el('p',label,'muted'));gs.forEach((g,index)=>{const val=ability(g,key,levels[index]);const title=el('div',undefined,'bar-title');title.append(el('span',gs.length>1?'AB'[index]+' '+g.name:rankOf(g,key,levels[index])),el('strong',fmt(val)));const track=el('div',undefined,'track'),fill=el('div',undefined,index?'fill secondary':'fill');fill.style.width=`${val===null?0:Math.min(val/data.meta.chartMaximum*100,100)}%`;track.append(fill);group.append(title,track);if(val!==null&&val>data.meta.chartMaximum)group.append(el('p','尺度上限を超えています。数値を参照。','muted'));});bars.append(group);}layout.append(bars);area.append(layout);return area;}
function statTable(gs,level=sharedLevel()){const wrap=el('div',undefined,'table-wrap');const table=el('table');table.append(el('caption',`Lv.${level} / 順位は収録済み使用可能武将全体が母集団。能力合計は6項目すべてが確認済みの場合のみ。`));const head=el('thead'),tr=el('tr');tr.append(el('th','能力'));gs.forEach(g=>{for(const s of ['能力値','成長値','順位'])tr.append(el('th',`${gs.length>1?g.name+' ':''}${s}`));});head.append(tr);table.append(head);const tbody=el('tbody');for(const[key,label]of Object.entries(STATS)){const row=el('tr'),th=el('th',label);th.scope='row';row.append(th);gs.forEach(g=>row.append(el('td',fmt(ability(g,key,level))),el('td',g.growth[key]===null?'未確認':`+${fmt(g.growth[key])}`),el('td',rankOf(g,key,level))));tbody.append(row);}if(gs.length>1){const row=el('tr');row.append(el('th','コスト'));gs.forEach(g=>{row.append(el('td',g.cost??'未確認'),el('td','—'),el('td','—'));});tbody.append(row);}table.append(tbody);wrap.append(table);return wrap;}
function aptitudes(g){const wrap=el('div',undefined,'aptitudes');for(const[key,label]of Object.entries(TROOPS)){const item=el('div',undefined,'aptitude');item.append(el('span',label),tag(g.aptitudes[key],GRADES));wrap.append(item);}return wrap;}
function effectPanel(t){
  const panel=el('details'),select=el('select'),list=el('ul');
  panel.className='level-effects';panel.append(el('summary','レベル別の効果量（Lv.1～10）'));
  const label=el('label','戦法レベル ');
  select.setAttribute('aria-label',t.name+'の戦法レベル');
  for(let i=1;i<=10;i++){
    const option=el('option','Lv.'+i);
    option.value=String(i);
    select.append(option);
  }
  select.value=Object.values(t.levelEffects.endpoints).every(p=>p[1]==null)?'1':'10';
  label.append(select);
  list.setAttribute('aria-live','polite');
  const render=()=>{
    list.replaceChildren();
    const level=Number(select.value);
    for(const [key,pair] of Object.entries(t.levelEffects.endpoints)){
      const value=tacticValue(pair,level);
      const name=displayLabel(key);
      const result=value==null?'未確認':Number(value.toFixed(2))+(level>1&&level<10?'（計算値）':'');
      list.append(el('li',name+'：'+result+' ［'+pair.map(v=>v??'未確認').join(' → ')+'］'));
    }
  };
  select.addEventListener('change',render);
  render();
  panel.append(label,list);
  return panel;
}
function activationLabel(t){
  const e=t.levelEffects?.endpoints;
  const pair=e?.['発動率%']??e?.activationRatePercent;
  if(!pair)return t.activationRate===null?'未確認':Number((t.activationRate*100).toFixed(4))+'%';
  return pair.map((v,i)=>'Lv.'+(i?10:1)+' '+(v==null?'未確認':v+'%')).join(' → ');
}
import {catalog,selectTactics} from './catalog.mjs?v=1.30.0';
let book;
function action(label,fn){
  const b=el('button',label,'reference');
  b.type='button';
  b.addEventListener('click',fn);
  return b;
}
function person(g,at=level){
  return action(g.faction+'・'+g.name,()=>openEntry('general',g.id,false,at));
}
function references(dl,label,people){
  if(!people.length)return;
  const dd=el('dd',undefined,'ref-list');
  people.forEach(g=>dd.append(person(g)));
  dl.append(el('dt',label),dd);
}
function materialLinks(g,container){
  const links=book.materials.get(g.id);
  if(!links.length)return;
  const section=el('section',undefined,'panel');
  section.append(el('h2','交換素材になる事件戦法'));
  for(const {item,named,candidate} of links){
    const line=el('div',undefined,'ref-list');
    line.append(action(item.t.name,()=>openEntry('skill',item.t.id)),
      el('span',item.event.name+' · '+[named?'武将指定':'',candidate?'陣営・星の候補':''].filter(Boolean).join('／'),'muted'));
    section.append(line);
  }
  container.append(section);
}

const stack=[];
function openEntry(kind,id,restoring=false,at=level){
  if(!restoring)savePage();
  const dialog=$('entry-dialog'),body=$('entry-body');
  const current=stack.at(-1);
  if(current){
    current.top=dialog.scrollTop;
    current.focus=document.activeElement;
    current.node.hidden=true;
  }
  const node=el('div');
  const isSkill=kind==='skill';
  const record=isSkill?data.tacticsById.get(id):data.generalsById.get(id);
  if(isSkill){
    const row=book.entries.get(id);
    const card=tactic(id,row.methods.join(' · '),null,true);
    if(row.tags.length>row.categories.length)card.append(el('p','検索用分類　'+row.tags.slice(row.categories.length).join('・'),'muted'));
    const effects=card.querySelector('.level-effects');
    if(effects)effects.open=true;
    node.append(card);
  }else detail(record,node,at);
  stack.push({node,title:record.name,kind,id,at});
  if(!restoring)savePage(true);
  body.append(node);
  if(!dialog.open)dialog.showModal();
  updateDialog();
}
function updateDialog(){
  const dialog=$('entry-dialog'),entry=stack.at(-1);
  entry.node.hidden=false;
  $('entry-title').textContent=entry.title;
  $('entry-back').textContent=stack.length>1?'← 戻る':'← 元の画面';
  (entry.focus??$('entry-back')).focus({preventScroll:true});
  dialog.scrollTop=entry.top??0;
}
// Keep page state in the current tab's history only. No search data in the URL.
const fields=['query','faction','rarity','troop','grade','level','ranking-key','find-a','find-b','compare-a','compare-b','lv-a','lv-b','event-query','event-type'];
const views=['dictionary','skills','compare','ranking','events','quality'];
function savePage(push=false){
  if(!data||!globalThis.history)return;
  const state={dictionary:1,view,selected,level,individual:$('individual').checked,
    filters:Object.fromEntries(fields.map(id=>[id,$(id).value])),
    skills:Object.fromEntries(new FormData($('skill-filters'))),
    path:stack.map(({kind,id,at})=>({kind,id,at})),y:window.scrollY,list:$('general-list').scrollTop};
  try{history[push?'pushState':'replaceState'](state,'');}catch{/* Browser storage restrictions must not disable search. */}
}
function restorePage(state){
  if(!state?.dictionary||!views.includes(state.view))return;
  level=state.level;
  selected=state.selected;
  $('individual').checked=state.individual;
  for(const id of fields){
    const control=$(id),value=state.filters[id];
    if(id.startsWith('compare-')||value==null)continue;
    control.value=id==='level'?String(level):value;
    if(control.tagName==='SELECT'&&control.selectedIndex<0)control.selectedIndex=0;
  }
  for(const side of ['a','b'])candidateList(side,state.filters['compare-'+side]);
  for(const [name,value] of Object.entries(state.skills)){
    const field=$('skill-filters').elements.namedItem(name);
    if(field)field.value=value;
  }
  $('level-error').textContent='';
  $('level').removeAttribute('aria-invalid');
  showView(state.view,true);
  $('general-list').scrollTop=state.list;
  window.scrollTo(0,state.y);
}
function restoreHistory(state,initial=false){
  if(!data||!state?.dictionary)return;
  const path=state.path??[];
  const same=view===state.view&&!initial;
  let keep=0;
  while(same&&keep<stack.length&&keep<path.length&&stack[keep].id===path[keep].id&&stack[keep].kind===path[keep].kind)keep++;
  const wasOpen=stack.length>0;
  while(stack.length>keep)stack.pop().node.remove();
  if(!keep&&$('entry-dialog').open)$('entry-dialog').close();
  if(!same||(!wasOpen&&!path.length))restorePage(state);
  if(keep)updateDialog();
  for(const {kind,id,at} of path.slice(keep)){
    if(!(kind==='skill'?data.tacticsById:data.generalsById).has(id))break;
    openEntry(kind,id,true,at);
  }
}
if(globalThis.history){
  window.addEventListener('popstate',e=>restoreHistory(e.state));
  for(const type of ['input','change','reset'])document.addEventListener(type,()=>queueMicrotask(()=>savePage()));
  window.addEventListener('pagehide',()=>savePage());
}

function backEntry(){history.back();}
$('entry-back').onclick=backEntry;
$('entry-close').onclick=()=>history.go(-stack.length);
$('entry-dialog').oncancel=e=>{e.preventDefault();backEntry();};

function setupCatalog(){
  book=catalog(data);
  const form=$('skill-filters');
  for(const [key,values] of Object.entries({
    method:['固有','継承','事件'],rank:['S','A','B','C','D'],
    type:book.rows.map(r=>r.t.type),troop:Object.values(TROOPS),
    category:book.rows.flatMap(r=>r.tags)
  })){
    const select=form.elements.namedItem(key);
    select.length=1;
    for(const v of new Set(values))select.append(el('option',v));
  }
  form.oninput=renderSkills;
  form.onsubmit=e=>e.preventDefault();
  form.onreset=()=>queueMicrotask(()=>{renderSkills();savePage();});
}
function renderSkills(){
  const form=$('skill-filters'),list=$('skill-results');
  const f=Object.fromEntries(new FormData(form));
  list.replaceChildren();
  if(!form.checkValidity()||f.min&&f.max&&Number(f.min)>Number(f.max)){
    $('skill-count').textContent='発動率は0～100%で下限≦上限にしてください。';
    return;
  }
  const rows=selectTactics(book.rows,f);
  $('skill-count').textContent=rows.length+' / '+book.rows.length+'件'+(rows.length?'':'　条件を減らして再検索してください。');
  const more=action('',()=>append(true));
  let offset=0;
  function append(focus){
    more.remove();
    const batch=rows.slice(offset,offset+30);
    const buttons=batch.map(({t,methods,categories,rate})=>{
      const b=action('',()=>openEntry('skill',t.id));
      b.className='skill-row';
      const top=el('span',undefined,'skill-top');
      top.append(el('span',t.rank,'chip'),el('strong',t.name),el('span',t.kana,'muted'));
      const meta=el('span',methods.join('・')+' ｜ ');meta.append(tag(t.type),' ｜ '+(rate==null?'未確認':rate+'%'));
      b.append(top,meta,
        el('span',categories.join('・')+' ｜ '+t.applicableTroops.join('・'),'muted'),
        el('span',t.description,'excerpt'));
      return b;
    });
    offset+=batch.length;
    list.append(...buttons);
    if(offset<rows.length){
      more.textContent='さらに表示（残り'+(rows.length-offset)+'件）';
      list.append(more);
    }
    if(focus)buttons[0]?.focus();
  }
  append(false);
}

function exchange(box,e){
  if(!e){box.append(el('p','交換条件未確認'));return;}
  const total=e.allOf.reduce((sum,c)=>sum+c.count,0);
  box.append(el('h4',e.year+'年'+(e.month?e.month+'月':'')+'　'+e.name),
    el('p','交換素材　計'+total+'枚'+(e.consumes?'（消費）':'')));
  const list=el('ul');
  for(const c of e.allOf){
    const line=el('li');
    if(c.generalIds){
      c.generalIds.forEach((id,i)=>{
        if(i)line.append(' ／ ');
        line.append(person(data.generalsById.get(id)));
      });
      if(c.generalIds.length>1)line.append(' の中から');
    }else{
      line.append(c.faction+'・星'+c.rarity);
      const options=el('details');
      options.append(el('summary','該当武将の候補'));
      for(const g of data.generals.filter(g=>g.faction===c.faction&&g.rarity===c.rarity))options.append(person(g));
      line.append(' '+c.count+'枚',options);
      list.append(line);
      continue;
    }
    line.append(' '+c.count+'枚');
    list.append(line);
  }
  box.append(list,audit(sourceList([e.sourceId])));
}
function tactic(id,kind,status,full=false){const t=data.tacticsById.get(id);const box=el('section',undefined,'tactic');if(!t){box.append(el('h3',`${kind}：${status==='none'?'なし':'未確認'}`));return box;}box.append(el('p',kind,'eyebrow'),el('h3',t.name),el('span',t.rank,'chip'),tag(t.type));
const info=explain(t);
const description=el('p',info.body,'effect-text');
if(info.notes.length)description.append(el('span','Lv.1 → Lv.10　'+info.notes.join(' ／ '),'effect-ranges'));
box.append(description);if(!full)box.children[1].after(action(t.name+'の戦法詳細',()=>openEntry('skill',id)));const dl=el('dl');if(t.kana)dl.append(el('dt','読み'),el('dd',t.kana));if(full||t.acquisition!=='event')dl.append(el('dt','適用兵種'),el('dd',t.applicableTroops?.join('・')??'未確認'));dl.append(el('dt','効果分類'),el('dd',book.entries.get(id).categories.join('・')||'未確認'));for(const[k,v]of [['発動率',activationLabel(t)],['発動条件',t.activationConditions??'詳細未確認'],['効果対象',t.target??'詳細未確認']])dl.append(el('dt',k),el('dd',v));const row=book.entries.get(id);if(full)references(dl,'固有戦法の保有武将',row.owners);if(full)references(dl,'継承元',row.teachers);else if(row.teachers.length)dl.append(el('dt','継承元'),el('dd',row.teachers.map(g=>g.name).join('、')));box.append(dl);if(t.acquisition==='event')exchange(box,data.eventByTactic.get(id));if(t.levelEffects)box.append(effectPanel(t));const record=audit(sourceList(t.sources),el('p','確認 '+t.checkedOn,'muted'));if(t.publicNote)record.append(el('p',t.publicNote,'muted'));box.append(record);return box;}
function sharedLevel(){return level;}
function detail(g,container=$('detail'),level=sharedLevel()){container.replaceChildren();if(!g){container.append(el('div','条件に一致する武将がいません。絞り込みを変更してください。','panel empty'));return;}const panel=el('section',undefined,'panel');const head=el('div',undefined,'detail-head'),name=el('div');name.append(el('p',g.kana,'kana'),el('h2',g.name));const chips=el('div',undefined,'chips');for(const c of [g.faction,`星${g.rarity}`,g.introducedSeason??'登場期未確認',`Lv.${level}`])chips.append(c===g.faction?badge(c):el('span',c,'chip'));name.append(chips);const cost=el('div','コスト','cost');cost.append(el('strong',g.cost??'未確認'));head.append(portrait(g),name,cost);panel.append(head,el('p','能力値は初期値と成長値から計算しています。装備・進級・Pt配分は含みません。','muted'),charts([g],[level]),statTable([g],level));container.append(panel);const apt=el('section',undefined,'panel');apt.append(el('h2','兵種適性'),aptitudes(g));container.append(apt);const ts=el('section',undefined,'panel');ts.append(el('h2','戦法'),tactic(g.inherentTacticId,'固有戦法'),tactic(g.inheritedTacticId,'継承戦法',g.inheritanceStatus));container.append(ts);materialLinks(g,container);const provenance=audit();provenance.classList.add('panel');provenance.append(el('p',`日本版 / 最終確認 ${g.checkedOn} / 最新適用仕様の公式照合未完了`,'muted'));for(const n of g.publicNotes)provenance.append(el('p',n));provenance.append(evidencePanel(g),sourceList(g.sources));const compare=el('button','この武将を比較する');compare.type='button';compare.addEventListener('click',()=>{putGeneral('a',g);});if(container===$('detail'))head.after(compare);container.append(provenance);}
function renderDictionary(){const rows=ordered(pool(),$('query').value);
 const linked=new Set(rows.flatMap(g=>[g.inherentTacticId,g.inheritedTacticId]));
 const hits=searchTactics(data.tactics,$('query').value).filter(t=>linked.has(t.id));
 const byId=new Map(hits.map(t=>[t.id,t.name]));
 $('suggestions').replaceChildren(...[...hits,...rows].map(g=>{const o=el('option');o.value=g.name;o.label=(byId.has(g.id)?'戦法・':'')+g.kana;return o}));
 if(!rows.some(g=>g.id===selected))selected=rows[0]?.id??null;const list=$('general-list');list.replaceChildren();$('result-count').textContent=`${rows.length}人`;if(!rows.length)list.append(el('p','検索結果なし','empty'));for(const g of rows){const button=el('button',undefined,'general-card');button.type='button';button.setAttribute('aria-pressed',String(g.id===selected));const text=el('span');text.append(el('span',g.name,'name'),el('small',`星${g.rarity} · コスト ${g.cost??'未確認'}`));for(const [label,id] of [['固有',g.inherentTacticId],['継承',g.inheritedTacticId]]){
   if(byId.has(id))text.append(el('small',label+'・'+byId.get(id)));
  }
  const grades=el('span',undefined,'mini-grades');
  for(const [key,label] of Object.entries(TROOPS)){
    const n=tag(g.aptitudes[key],GRADES);
    n.prepend(label[0]);grades.append(n);
  }
  text.append(grades);
  button.append(badge(g.faction),text,el('span','›','arrow'));button.addEventListener('click',()=>{selected=g.id;for(const b of list.children)b.setAttribute('aria-pressed',String(b===button));detail(g);savePage();});list.append(button);}detail(rows.find(g=>g.id===selected));}
function candidateList(side,wanted){
  const picker=$('compare-'+side);
  const q=$('find-'+side).value.trim();
  const matches=ordered(filterGenerals(data.generals,{q}).filter(g=>g.playerUsable===true),q);
  const id=wanted??picker.value;
  picker.replaceChildren(...matches.map(g=>{
    const o=el('option',g.name+' / '+g.faction+' 星'+g.rarity);
    o.value=g.id;
    return o;
  }));
  picker.disabled=!matches.length;
  const exact=matches.find(g=>g.name===q);
  if(exact&&!wanted)picker.value=exact.id;
  else if(matches.some(g=>g.id===id))picker.value=id;
  $('matches-'+side).textContent=matches.length?matches.length+'人':'該当なし';
}
function pairLevels(){
  return $('individual').checked?['a','b'].map(s=>Number($('lv-'+s).value)):[level,level];
}
function putGeneral(side,g){
  $('find-'+side).value='';
  candidateList(side,g.id);
  if(view==='ranking'){
    updatePairLabel();
    savePage();
  }else showView('compare');
}
function updatePairLabel(){
  $('pair-label').textContent=['a','b'].map(s=>s.toUpperCase()+' '+(data.generalsById.get($('compare-'+s).value)?.name??'未選択')).join(' ／ ');
}
function compareRow(table,label,cells,delta){
  const tr=el('tr'),th=el('th',label);
  th.scope='row';
  tr.append(th);
  cells.forEach((content,i)=>{
    const cell=el('td');
    if(typeof content==='object'&&content!==null)cell.append(content);
    else cell.textContent=content??'未確認';
    if(delta!=null&&(i?delta<0:delta>0)){
      cell.classList.add('higher');
      cell.append(el('span',' ▲','advantage'));
    }
    tr.append(cell);
  });
  if(delta!==undefined)tr.append(el('td',delta==null?'—':delta===0?'同値':(delta>0?'+':'')+fmt(delta)));
  table.append(tr);
}
function pairTable(title,pair,levels,diff){
  const table=el('table',undefined,'pair-table');
  table.append(el('caption',title));
  const head=el('thead'),line=el('tr');
  for(const h of ['項目',...pair.map((g,i)=>'AB'[i]+' '+g.name+' Lv.'+levels[i]),...(diff?['A − B']:[])]){
    const th=el('th',h);th.scope='col';line.append(th);
  }
  head.append(line);
  table.append(head);
  return table;
}
function renderComparison(){
  const pair=['a','b'].map(s=>data.generalsById.get($('compare-'+s).value));
  const box=$('comparison'),levels=pairLevels();
  box.replaceChildren();
  $('personal-levels').hidden=!$('individual').checked;
  $('general-toolbar').hidden=!!$('individual').checked;
  if(pair.some(g=>!g))return box.append(el('p','候補が見つかりません。武将名の条件を変更してください。'));
  if(levels.some(x=>!Number.isInteger(x)||x<1||x>50))return box.append(el('p','A・Bともにレベルを1～50の整数で指定してください。'));
  const summary=el('section',undefined,'panel pair-panel');
  summary.append(el('h2',pair[0].name+' × '+pair[1].name));
  if(levels[0]!==levels[1])summary.append(el('p','異なるレベルで比較中。順位は各列のレベルで全員を計算します。','level-notice'));
  const table=pairTable('▲ は高い値。差は A − B。順位は各Lv.の使用可能武将全体。',pair,levels,true);
  for(const row of compareStats(data.generals,pair,levels)){
    const group=el('tbody');
    compareRow(group,row.label,row.values.map(fmt),row.delta);
    compareRow(group,'成長',row.growth.map(fmt),row.growthDelta);
    compareRow(group,'全体順位',row.ranks.map(r=>r.replace(' / ','/')),null);
    table.append(group);
  }
  
  const profile=pairTable('基本情報',pair,levels,false),body=el('tbody');
  compareRow(body,'詳細',pair.map((g,i)=>person(g,levels[i])));
  compareRow(body,'陣営',pair.map(g=>badge(g.faction)));
  compareRow(body,'品質',pair.map(g=>'星'+g.rarity));
  compareRow(body,'コスト',pair.map(g=>g.cost));
  profile.append(body);summary.append(profile);
  const extras=pairTable('兵種適性・戦法',pair,levels,false),more=el('tbody');
  for(const [key,label] of Object.entries(TROOPS))compareRow(more,label,pair.map(g=>tag(g.aptitudes[key],GRADES)));
  for(const [key,label] of [['inherentTacticId','固有'],['inheritedTacticId','継承']]){
    compareRow(more,label,pair.map(g=>{
      const t=data.tacticsById.get(g[key]);
      if(t){const wrap=el('div');wrap.append(action(t.name,()=>openEntry('skill',t.id)),tag(t.type));return wrap;}
      return g.inheritanceStatus==='none'?'なし':'未確認';
    }));
  }
  extras.append(more);
  const chart=el('section',undefined,'panel');
  chart.append(el('h2','6能力の比較'),charts(pair,levels));
  const stats=el('section',undefined,'panel pair-panel');stats.append(table,extras);
  box.append(summary,chart,stats);
}
for(const s of ['a','b']){
  $('find-'+s).addEventListener('input',()=>{candidateList(s);renderComparison();});
  $('lv-'+s).addEventListener('input',renderComparison);
}
$('individual').addEventListener('change',()=>{
  if($('individual').checked&&!$('lv-a').value&&!$('lv-b').value)$('lv-a').value=$('lv-b').value=String(level);
  renderComparison();
});
$('swap').onclick=()=>{
  const ids=['a','b'].map(s=>$('compare-'+s).value);
  for(const prefix of ['lv-','find-']){
    const a=$(prefix+'a'),b=$(prefix+'b');
    [a.value,b.value]=[b.value,a.value];
  }
  candidateList('a',ids[1]);candidateList('b',ids[0]);
  renderComparison();savePage();
};
$('compare-ranked').onclick=()=>showView('compare');

function renderRanking(){updatePairLabel();const [mode,key]=$('ranking-key').value.split(':');const filtered=pool(),rows=ranking(filtered,key,level,mode);$('ranking-count').textContent=`収録 ${data.generals.length}人 → 条件一致 ${filtered.length}人 → 集計対象 ${rows.length}人（使用可否未確認・該当項目の欠損 ${filtered.length-rows.length}人を除外）`;const label=key==='total'?'6能力合計':`${STATS[key]}${mode==='growth'?'成長値':''}`;$('ranking-caption').textContent=`${label} / Lv.${level} / 検索と絞り込みの条件内で再計算（詳細は全体順位）`;const tbody=$('ranking-body');tbody.replaceChildren();if(!rows.length){const row=el('tr'),cell=el('td','集計できる武将がいません。条件または集計項目を変更してください。');cell.colSpan=6;row.append(cell);tbody.append(row);}for(const r of rows){const row=el('tr'),name=el('td'),button=el('button',r.general.name,'text-button');button.type='button';button.addEventListener('click',()=>{openEntry('general',r.general.id);});name.append(button,el('small','星'+r.general.rarity,'mobile-star'));row.append(el('td',`${r.rank}位`),name,(()=>{const td=el('td');td.append(badge(r.general.faction));return td;})(),el('td',`星${r.general.rarity}`),el('td',fmt(r.value)));const choices=el('td');for(const side of ['a','b']){const b=action(side.toUpperCase(),()=>putGeneral(side,r.general));b.setAttribute('aria-label',r.general.name+'を比較'+side.toUpperCase()+'に設定');choices.append(b);}row.append(choices);tbody.append(row);}}
function evidencePanel(g){
 const details=el('details');details.append(el('summary','項目別の出典・検証状態'));
 const labels={name:'武将名',rarity:'レアリティ',kana:'読み',faction:'勢力',cost:'コスト',playerUsable:'プレイヤー使用可否',introducedSeason:'登場シーズン',inherentTacticId:'固有戦法の関連',inheritedTacticId:'継承戦法の関連'};
 const group={base:'初期',growth:'成長',aptitudes:'適性',reportedLevels:'資料掲載'};
 for(const [id,paths] of Object.entries(g.evidence)){
   const source=data.sourcesById.get(id);
   if(!source)continue;
   const titles=paths.map(path=>labels[path]??path.split('.').map(p=>STATS[p]??TROOPS[p]??group[p]??(p==='50'?'Lv.50':p)).join(' '));
   const item=el('div');item.append(el('strong',titles.join('、')),sourceList([id]));details.append(item);
 }
 for(const d of data.meta.coverageMetrics.decisions.filter(x=>x.generalId===g.id))details.append(el('p',d.field.split('.').map(p=>labels[p]??STATS[p]??TROOPS[p]??group[p]??(p==='level50'?'Lv.50':p)).join(' ')+' '+(d.resolution==='resolved'?'解決済み':'要確認')+'　'+d.reason));
 return details;
}
function renderQuality(){
 const box=$('quality-content'),report=coverageReport(data.generals,data.tactics,data.roster,data.meta.coverageMetrics);box.replaceChildren();
 const summary=el('section',undefined,'panel');
 summary.append(el('h2','網羅性と項目の充足状況'),el('p','ゲーム内名鑑の詳細画面を照合 '+data.generals.filter(g=>g.inGallery).length+'件。コラボ武将と周年呂布は名鑑対象外です。'),el('p','名簿収録 '+report.generals+'人 / 戦法 '+report.tactics+'件 / 最新確認日 '+data.meta.checkedOn),el('p','統合した参考名簿 '+report.candidateRoster+'候補中、未収録 '+report.missingCandidates.length+'人。参考名簿内の収録と、日本版全武将の網羅確認は別です。'),el('p','日本版の全武将数は未確定です。資料の全項目がそろう前でも、取得済み項目を公開しています。','muted'),el('p','初期6能力・成長6能力が全てある武将 '+report.statsComplete+'人 / Lv.50の6能力を表示できる武将 '+report.lv50Complete+'人 / コスト・勢力・5適性がある武将 '+report.metadataComplete+'人。'),el('p','全項目の最新公式照合完了 '+report.fullyVerified+'人 / 解決済み '+report.resolved+'件 / 要確認 '+report.conflictCount+'件 / 武将使用可否未確認 '+report.unknownPlayerUsability+'人。'));
 const details=el('details');details.append(el('summary','参考名簿の未収録（'+report.missingCandidates.length+'人）'));report.missingCandidates.forEach(g=>details.append(el('p','星'+g.rarity+' '+g.name)));summary.append(details);box.append(summary);
 const calculation=el('section',undefined,'panel');calculation.append(el('h2','レベル計算と順位'),el('p',data.meta.formula.expression),el('p',data.meta.formula.status),el('p',data.meta.formula.rounding),el('p','初期値・成長値がある能力は暫定式で計算します。不足する能力はLv.50に限り一覧の掲載値を表示し、他レベルには逆算・補間しません。資料間の差異は武将詳細の項目別出典に表示します。'),el('p','標準競技順位（1・1・3）。順位の母集団は収録済み使用可能武将。未確認のカード・該当能力欠損を除外します。'),audit(sourceList(data.meta.formula.sources)));box.append(calculation);
 const missing=el('section',undefined,'panel');missing.append(el('h2','未確認項目'),el('p','初期値または成長値の欠損 '+report.missingStats.length+'項目。戦法詳細の未確認 '+report.incompleteTactics.length+'件。'),el('p','戦法説明 '+report.described+'件 / 両端値 '+report.paired+'件 / 補間可能 '+report.interpolable+'件 / 中間実測登録 '+report.measuredIntermediate+'件。事件戦法 '+report.eventCount+'件。戦法使用可否未確認 '+report.unknownTacticUsability+'件。'),el('p','漢陣営は日本版実装済みとして対象に含めます。個別武将の所属・適用日・海外版との差異は項目ごとに確認中です。'));box.append(missing);
 const legal=el('section',undefined,'panel');legal.append(el('h2','一括取得と更新'),el('p','真戦ナビとWikiの公開一覧から名称・数値・分類等の事実を抽出し、項目別に統合しています。記事本文・画像・ランキング評価文は保存・配信しません。三略庫は参照用途の指定を確認し、一括取り込みを保留しています。'),el('p','取得 → 正規化 → 差分 → 統合 → 検証を再実行できるスクリプトと保守手順を用意しています。根拠・適用時期・整合性と画面を検証し、未解決の矛盾や削除は確認後に反映します。'),audit(sourceList(data.sources.map(s=>s.id))));box.append(legal);
}
function resetFilters(){for(const id of ['query','faction','rarity','troop','grade'])$(id).value='';}
function showView(next,restoring=false){const push=!restoring&&next!==view;if(push)savePage();view=next;for(const id of ['dictionary','skills','compare','ranking','events','quality'])$(id).hidden=id!==view;$('general-toolbar').hidden=['skills','events'].includes(view);$('filters').hidden=view==='skills'||view==='events'||view==='compare'||view==='quality';document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));if(data)render();if(push){$('workspace').scrollIntoView({block:'start'});savePage(true);}}
function renderEvents(){
  const events=data.tactics.filter(t=>t.acquisition==='event');
  const type=$('event-type'),query=$('event-query').value.trim(),list=$('event-results');
  if(type.options.length===1)for(const value of new Set(events.map(t=>t.type)))type.append(el('option',value));
  const rows=(query?searchTactics(events,query):events).filter(t=>!type.value||type.value===t.type);
  $('event-count').textContent=rows.length?rows.length+' / '+events.length+'件　戦法名を選ぶと詳細を表示します。':'条件に一致する事件戦法がありません。';
  list.replaceChildren();
  for(const t of rows){
    const card=el('details',undefined,'panel');
    const title=el('summary',t.name+'　'+t.kana+'　'+t.rank+' ');title.append(tag(t.type));card.append(title);
    card.addEventListener('toggle',()=>{
      if(card.open&&card.children.length===1)card.append(tactic(t.id,'適用兵種　'+t.applicableTroops.join('・')));
    });
    list.append(card);
  }
}
$('event-query')?.addEventListener('input',renderEvents);
$('event-type')?.addEventListener('change',renderEvents);
function render(){if(view==='skills')renderSkills();if(view==='events')renderEvents();if(view==='dictionary')renderDictionary();if(view==='compare')renderComparison();if(view==='ranking')renderRanking();}
async function load(){try{$('error').hidden=true;data=await loadDictionary();setupCatalog();$('overview').replaceChildren(...[[data.generals.length,'名簿収録'],[data.tactics.length,'収録戦法'],['JP','日本版']].map(([n,label])=>{const s=el('span');s.append(el('strong',String(n)),document.createTextNode(label));return s;}));for(const id of ['compare-a','compare-b']){$(id).replaceChildren(...data.generals.filter(g=>g.playerUsable!==false).map(g=>{const option=el('option',`${g.name} / ${g.faction??'勢力未確認'} / 星${g.rarity}`);option.value=g.id;return option;}));}$('compare-a').value=data.generals[0]?.id??'';$('compare-b').value=data.generals[1]?.id??'';$('suggestions').replaceChildren(...data.generals.map(g=>{const option=el('option');option.value=g.name;option.label=g.kana;return option;}));$('ranking-key').replaceChildren();for(const [key,label]of Object.entries({...STATS,total:'6能力合計'})){const option=el('option',label);option.value=`ability:${key}`;$('ranking-key').append(option);}for(const[key,label]of Object.entries(STATS)){const option=el('option',`${label}成長値`);option.value=`growth:${key}`;$('ranking-key').append(option);}$('workspace').hidden=false;renderQuality();render();if(globalThis.history){renderEvents();restoreHistory(history.state,true);savePage();}}catch(e){$('workspace').hidden=true;$('overview').textContent='データ取得失敗';$('error-text').textContent=`${e.message}。通信環境とJSONファイルを確認し、再読み込みしてください。`;$('error').hidden=false;}}
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));
for(const id of ['query','faction','rarity','troop','grade'])$(id).addEventListener(id==='query'?'input':'change',()=>{if(data)render();});
$('level').addEventListener('input',()=>{const n=Number($('level').value);if(!Number.isInteger(n)||n<1||n>50||!$('level').value){$('level-error').textContent='レベルは1～50の整数で入力してください。表示は直前の有効値を使用しています。';$('level').setAttribute('aria-invalid','true');return;}level=n;$('level-error').textContent='';$('level').removeAttribute('aria-invalid');if(data)render();});
for(const id of ['compare-a','compare-b'])$(id).addEventListener('change',()=>{if(data)renderComparison();});
$('ranking-key').addEventListener('change',()=>{if(data)renderRanking();});$('reset').addEventListener('click',()=>{resetFilters();if(data)render();});$('retry').addEventListener('click',load);load();

const themeButton=$('theme-toggle');if(themeButton)themeButton.addEventListener('click',()=>{const root=document.documentElement;if(!root)return;const current=root.dataset.theme??(globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'light');root.dataset.theme=current==='dark'?'light':'dark';themeButton.textContent=root.dataset.theme==='dark'?'ライト表示':'ダーク表示';try{globalThis.localStorage?.setItem('shinsen-theme',root.dataset.theme);}catch{}});

