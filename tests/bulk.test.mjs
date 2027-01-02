import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {mergeBulk,diffRecords} from '../pipeline/merge.mjs';
import {extract} from '../pipeline/extract.mjs';
import {robotsAllowed} from '../pipeline/robots.mjs';
import {ability,filterGenerals,ranking,coverageReport} from '../core.mjs';
const read=async path=>JSON.parse(await readFile(new URL('../'+path,import.meta.url),'utf8'));
const [gs,ts,ss,rs,snapshots,coverage,conflicts]=await Promise.all(['data/generals.json','data/tactics.json','data/sources.json','data/roster.json','data/bulk/snapshots.json','data/coverage.json','data/conflicts.json'].map(read));
test('5一覧と名鑑を名寄せし、収録分を照合する',()=>{
 assert.deepEqual(snapshots.map(s=>s.rows.length),[59,135,146,59,45]);assert.equal(new Set(gs.map(g=>g.id)).size,gs.length);assert.equal(rs.length,gs.length);assert.equal(coverage.knownRosterMissing,0);assert.equal(coverage.globalCoverage,null);assert.equal(coverage.fullyVerified,0);
 assert.equal(coverage.statsComplete,gs.length);assert.equal(coverage.metadataComplete,gs.length);assert.equal(coverage.conflicts,63);
 assert.ok(gs.some(g=>g.name==='死士'));assert.ok(gs.filter(g=>g.faction==='漢').length>=10);
});
test('Lv.50だけの情報から初期値・成長を逆算しない',()=>{
 const g=structuredClone(gs.find(g=>g.name==='死士'));g.base.strength=null;g.growth.strength=null;assert.equal(g.base.strength,null);assert.equal(g.growth.strength,null);assert.equal(ability(g,'strength',50),13.43);assert.equal(ability(g,'strength',1),null);assert.equal(ability(g,'strength',49),null);
 const a=gs.find(g=>g.name==='甘寧');assert.equal(a.base.politics,18);assert.equal(ability(a,'politics',50),39.56);assert.equal(ability(a,'politics',20),26.36);
});
test('不一致を保持し、朱儁の旧速度で上書きしない',()=>{
 const g=gs.find(g=>g.id==='g-0008');assert.equal(g.base.speed,49);const c=conflicts.find(c=>c.generalId===g.id&&c.field==='base.speed');assert.deepEqual(c.observations.map(o=>o.value),[49,29,49]);
 const sp=gs.find(g=>g.id==='g-0009');assert.equal(sp.faction,'漢');assert.equal(sp.growth.speed,1.01);assert.ok(conflicts.some(c=>c.generalId===sp.id&&c.field==='growth.speed'));
 const li=gs.find(g=>g.name==='李厳');assert.equal(li.faction,'蜀');assert.equal(li.fieldEvidence.faction.status,'conflict');
});
test('指定の星1武将は検索とランキングの対象',()=>{
 for(const name of ['死士','衛兵','遊騎兵','兵長']){
  const g=gs.find(g=>g.name===name);
  assert.equal(g.playerUsable,true);assert.equal(rs.find(r=>r.name===name).playerUsable,true);
  assert.ok(!g.notes.join('').includes('順位計算から除外'));
  assert.ok(ranking(gs,'strength',50).some(r=>r.general.id===g.id));
 }
 assert.equal(coverageReport(gs,ts,rs).unknownPlayerUsability,0);
 assert.equal(ranking(gs,'total',50).length,gs.filter(g=>g.playerUsable).length);
});
test('指定10件の確定読みを保持し検索できる',()=>{
 for(const [name,kana] of Object.entries({"関銀屏":"かんぎんぺい","馬雲騄":"ばうんりょく","木鹿大王":"ぼくろくだいおう","麹義":"きくぎ","朶思大王":"だしだいおう","無双甄姫":"しんき","鍾繇":"しょうよう","甄氏":"しんし","孔伷":"こうちゅう","魏攸":"ぎゆう"})){
  const g=gs.find(g=>g.name===name);
  assert.equal(g.kana,kana);assert.equal(g.kanaStatus,'ユーザー確認済み');
  assert.equal(g.fieldEvidence.kana.status,'user-confirmed');
  assert.ok(filterGenerals(gs,{q:kana}).includes(g));
 }
});
test('差分は追加・削除・項目変更を検出する',()=>{
 const before=[{id:'a',name:'甲',rarity:5,base:{strength:0}},{id:'b',name:'乙',rarity:4}];
 const after=[{id:'a',name:'甲',rarity:5,base:{strength:1}},{id:'c',name:'丙',rarity:4}];const d=diffRecords(before,after);assert.deepEqual(d.added,['c']);assert.deepEqual(d.removed,['b']);assert.ok(d.changed.some(x=>x.field==='base.strength'&&x.from===0&&x.to===1));
});
test('海外版、同一資料の重複、未対応形式を拒否する',()=>{
 const seed={generals:[],tactics:[],sources:[],roster:[]};const source={id:'sample',region:'JP',url:'https://example.org/list',checkedOn:'2026-12-31',format:'navi5',rows:[['甲',[1,2,3,4],[0,0,0,0]]]};
 assert.throws(()=>mergeBulk({...seed,snapshots:[{...source,region:'CN'}]}),/海外版/);
 assert.throws(()=>mergeBulk({...seed,snapshots:[{...source,rows:[...source.rows,...source.rows]}]}),/重複/);
 assert.throws(()=>mergeBulk({...seed,snapshots:[{...source,format:'unknown'}]}),/未知/);
});
test('HTML表の項目対応を検証し、構造変更や文字数値を拒否する',()=>{
 const header='<tr><th>武将名</th><th>勢力</th><th>コスト</th>'+['騎兵','盾兵','弓兵','槍兵','兵器','武力','知力','統率','速度','政治','魅力'].map(x=>'<th>'+x+'</th>').join('')+'</tr>';
 const row='<tr>'+['▌甲','魏','7','1S','2A','3B','4C','1S','10','20','30','40','50','60'].map(x=>'<td>'+x+'</td>').join('')+'</tr>';const html='<table>'+header+row+'</table>';
 assert.deepEqual(extract(html,{format:'wiki',minRows:1}),[['甲','魏',7,'SABCS',[10,20,30,40,50,60]]]);
 assert.throws(()=>extract(html.replace('60</td>','oops</td>'),{format:'wiki',minRows:1}),/数値/);
 assert.throws(()=>extract(html.replace('コスト','費用'),{format:'wiki',minRows:1}),/ヘッダー/);
 const nav=Array.from({length:4},(_,i)=>'<table><tr>'+['順位','名前',['武力','知力','統率','速度'][i],'伸び','Lv50時'].map(x=>'<th>'+x+'</th>').join('')+'</tr><tr><td>1</td><td>甲</td><td>0</td><td>0.01</td><td>0.49</td></tr></table>').join('');
 assert.deepEqual(extract(nav,{format:'navi5',minRows:1}),[['甲',[0,0,0,0],[.01,.01,.01,.01]]]);
});
test('robotsの最長一致、用途指定、クエリ制限を遵守する',()=>{
 const navi='User-agent: *\nDisallow: /wp-admin/\nAllow: /wp-admin/admin-ajax.php';
 assert.equal(robotsAllowed(navi,'https://example.org/ranking/').allowed,true);assert.equal(robotsAllowed(navi,'https://example.org/wp-admin/edit').allowed,false);assert.equal(robotsAllowed(navi,'https://example.org/wp-admin/admin-ajax.php').allowed,true);
 assert.equal(robotsAllowed('User-agent: *\nDisallow: /*?','https://example.org/page?cmd=edit').allowed,false);
 assert.equal(robotsAllowed('User-agent: *\nContent-Signal: search=yes,use=reference\nAllow: /','https://example.org/page').allowed,false);
});
test('ゲーム名鑑の星5は時刻と全能力・適性・固有戦法を保持する',()=>{
 const cards=gs.filter(g=>g.capture&&g.rarity===5);
 assert.equal(cards.length,139);
 for(const g of cards){
  assert.equal(g.rarity,5);
  assert.ok(g.capture.second>=0&&g.capture.second<262.22);
  assert.equal(g.completeness.base,6);assert.equal(g.completeness.growth,6);assert.equal(g.completeness.aptitudes,5);
  assert.ok(ts.some(t=>t.id===g.inherentTacticId));
  assert.equal(g.fieldEvidence['base.strength'].selectedSource,g.capture.sourceId);
 }
 for(const name of ['曹操','姜維'])assert.equal(cards.find(g=>g.name===name).base.speed,64);
 assert.equal(cards.find(g=>g.name==='徐庶').base.strength,64);
 assert.equal(cards.find(g=>g.name==='董卓').cost,7);
 assert.equal(cards.find(g=>g.name==='SP董卓').cost,6);
});

test('星4以下の名鑑詳細と対象外を区別し、同じ戦法のIDを共有する',()=>{
 const low=gs.filter(g=>g.rarity<5&&g.capture);
 assert.deepEqual([4,3,2,1].map(r=>low.filter(g=>g.rarity===r).length),[66,35,10,4]);
 for(const g of low){
  if(g.name==='楊脩')assert.equal(g.capture.second,null);else assert.ok(Number.isFinite(g.capture.second)&&g.capture.second>=0&&g.capture.second<230);
  assert.equal(g.completeness.base+g.completeness.growth,12);
  assert.equal(g.completeness.aptitudes,5);
  assert.ok(ts.find(t=>t.id===g.inherentTacticId)?.rank);
 }
 assert.equal(gs.filter(g=>g.dictionaryStatus==='excluded').length,9);
 assert.deepEqual(gs.filter(g=>g.dictionaryStatus==='list-only').map(g=>g.name),[]);
 assert.equal(gs.find(g=>g.name==='譙周').inherentTacticId,gs.find(g=>g.name==='胡質').inherentTacticId);
 assert.equal(gs.find(g=>g.name==='朱儁').faction,'漢');
});

test('名鑑254件と名鑑外の公式画像を分離し、初期値を別出典で確認',()=>{
 assert.equal(coverage.dictionaryDetails,254);
 const skill=g=>ts.find(t=>t.id===g.inherentTacticId);
 const y=gs.find(g=>g.name==='楊脩');
 assert.equal(y.dictionaryStatus,'detail');assert.equal(skill(y).name,'有智高才');
 for(const [name,t] of [['無双曹丕','受禅称帝'],['無双朱然','坐釣鯨鰲'],['無双甄姫','玉肌花貌'],['無双星彩','伏盾反撃'],['無双大喬','儚くも強き花'],['無双小喬','無垢なる花'],['無双関平','軍神の子'],['無双呂玲綺','鬼神の娘']]){
  const g=gs.find(g=>g.name===name);
  assert.equal(g.dictionaryStatus,'excluded');assert.equal(skill(g).name,t);
  assert.match(g.fieldEvidence['base.charm'].selectedSource,/wiki-detail/);
  for(const k of Object.keys(g.base))assert.equal(ability(g,k,50),g.reportedLevels['50'][k]);
 }
});

test('朱然の公式訂正を原画像より優先し、魅力と出典を検証',()=>{
 const g=gs.find(g=>g.name==='無双朱然'),t=ts.find(t=>t.id===g.inherentTacticId);
 assert.equal(t.nameHistory.at(-1).name,'坐釣鯨鰲');assert.equal(g.reportedLevels['50'].charm,123.51);
 assert.ok(ss.some(s=>t.sources.includes(s.id)&&s.url?.endsWith('/1770410002240737679')));
 assert.equal(coverage.inherentLinked,gs.length);
});

test('周年呂布の公式適性と正式サーバー調整、無双の部分確認',()=>{
 const g=gs.find(g=>g.name==='40Y呂布'),t=ts.find(t=>t.id===g.inherentTacticId);
 assert.equal(g.aptitudes.cavalry,'A');assert.equal(g.aptitudes.spear,'S');
 assert.equal(t.activationRate,.55);assert.deepEqual(t.levelEffects.endpoints.desertion,[88,178]);
 for(const name of ['無双星彩','無双甄姫']){
  const f=gs.find(g=>g.name===name).fieldEvidence;
  assert.match(f['growth.speed'].selectedSource,/-detail$/);
  assert.match(f['growth.politics'].selectedSource,/wiki-detail/);
 }
});

test('周年呂布の初期値・成長値から全レベルを計算しLv.50を照合',()=>{
 const g=gs.find(g=>g.name==='40Y呂布');
 for(const [k,b,r,last] of [['politics',13,0.08,16.92],['charm',40,0.58,68.42]]){
  assert.equal(ability(g,k,1),b);
  assert.equal(g.growth[k],r);assert.equal(g.reportedLevels[50][k],last);
  for(let l=2;l<50;l++)assert.equal(ability(g,k,l),Math.round((b+r*(l-1))*100)/100);
  assert.equal(ability(g,k,50),last);
  assert.equal(g.fieldEvidence['base.'+k].selectedSource,'jp-40y-base-20270101');
 }
});

test('無双朱然の参考倍率と発動率を区別する',()=>{
 const t=ts.find(x=>x.name==='坐釣鯨鰲');
 assert.equal(t.activationRate,1);
 assert.deepEqual(t.levelEffects.endpoints['防御消費1回あたりの倍率（Lv.1参考値）%'],[25,52]);
 assert.match(t.description,/25%は参考値/);
 assert.ok(t.sources.includes('jp-musou-zhuran-20270101'));
});

test('無双曹丕の指揮戦法と禅譲の確率は別管理',()=>{
 const g=gs.find(x=>x.name==='無双曹丕');
 const t=ts.find(x=>x.id===g.inherentTacticId);
 assert.equal(t.name,'受禅称帝');
 assert.equal(t.activationRate,1);
 assert.deepEqual(t.levelEffects.endpoints,{abdication:[24,48],gain:[8,16],armyReduction:[6,12],strike:[104,208],activationRatePercent:[100,100]});
 assert.match(t.description,/称帝後は禅譲を受けない/);
 assert.ok(t.sources.includes('jp-musou-caopi-20270101'));
 assert.equal(t.displayTarget,'自身');
 assert.equal(t.applicableTroops.length,5);
});

test('無双8人と40Y呂布の固有だけに品質Sの確認記録を付与',()=>{
 const ids=gs.filter(g=>/^(無双|40Y呂布)/.test(g.name)).map(g=>g.inherentTacticId);
 const confirmed=ts.filter(t=>t.sources.includes('jp-special-rank-20270101'));
 assert.equal(ids.length,9);
 assert.deepEqual(confirmed.map(t=>t.id).sort(),ids.sort());
 assert.ok(confirmed.every(t=>t.rank==='S'));
 assert.ok(ts.every(t=>t.rank&&t.activationRate!=null));
});
