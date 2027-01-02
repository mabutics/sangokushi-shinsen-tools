import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {STATS,ability,value,filterGenerals,ranking,validateData,coverageReport} from '../core.mjs';
const read=async name=>JSON.parse(await readFile(new URL(`../data/${name}.json`,import.meta.url),'utf8'));
const [gs,ts,ss,roster]=await Promise.all(['generals','tactics','sources','roster'].map(read));
test('確認済みLv.50表と計算の一致（独立した公開資料との照合）',()=>{
  const expected={'g-0001':[137.17,186.06,231.30,121.82],'g-0002':[58.09,247,213.64,63.95],'g-0003':[248.96,39.23,165.60,143.09],'g-0004':[224.38,124.04,196.94,124.39],'g-0005':[150.79,156.44,161.81,117.67],'g-0006':[143.64,159.83,178.02,92.45],'g-0007':[229.81,40.78,176.81,131.74],'g-0008':[96.85,156.24,165.93,76.44],'g-0009':[162.02,166.04,191.41,98.49]};
  // SP朱儁は記事のLv.50速度86.73と、更新後Lv.1 49+成長1.01の98.49に差異。
  for(const g of gs.filter(g=>expected[g.id]))Object.keys(STATS).slice(0,4).forEach((s,i)=>assert.equal(ability(g,s,50),expected[g.id][i],`${g.name}/${s}`));
});
test('Lv.1は初期値、境界外・小数レベルを拒否',()=>{assert.equal(ability(gs[0],'strength',1),72);for(const n of [0,51,1.5,NaN])assert.throws(()=>ability(gs[0],'strength',n),RangeError);});
test('欠損と0は異なり、Lv.1は成長未確認でも計算可能',()=>{const g=structuredClone(gs[0]);delete g.reportedLevels;g.base.strength=0;g.growth.strength=0;assert.equal(ability(g,'strength',50),0);g.growth.strength=null;assert.equal(ability(g,'strength',1),0);assert.equal(ability(g,'strength',50),null);assert.equal(value(g,'total',50),null);});
test('同値は1,1,3で採番し、入力順を変更しても順位は不変',()=>{const a=structuredClone(gs[0]),b=structuredClone(gs[1]),c=structuredClone(gs[2]);a.base.strength=10;b.base.strength=10;c.base.strength=5;assert.deepEqual(ranking([c,b,a],'strength',1).map(r=>r.rank),[1,1,3]);assert.deepEqual(ranking([a,b,c],'strength',1).map(r=>r.rank),[1,1,3]);});
test('NPCと欠損は項目別順位から除外',()=>{const a=structuredClone(gs[0]),b=structuredClone(gs[1]),c=structuredClone(gs[2]);b.playerUsable=false;delete c.reportedLevels;c.base.strength=null;assert.equal(ranking([a,b,c],'strength',50).length,1);assert.equal(ranking([a,b,c],'intelligence',50).length,2);});
test('名前・部分一致・カタカナ・全角SPの検索',()=>{assert.equal(filterGenerals(gs,{q:'ソウソウ'})[0].name,'曹操');assert.equal(filterGenerals(gs,{q:'葛'})[0].name,'諸葛亮');assert.equal(filterGenerals(gs,{q:'ＳＰ朱'})[0].name,'SP朱儁');assert.equal(filterGenerals(gs,{q:'不存在'}).length,0);});
test('陣営・レア・兵種適性はANDで絞り込み',()=>{assert.deepEqual(filterGenerals(gs,{faction:'漢',rarity:'4',troop:'archer',grade:'S'}).map(g=>g.name),['朱儁','張任','張允','鮑信']);assert.ok(filterGenerals(gs,{faction:'魏',rarity:'4'}).length>0);});
test('全データのID・参照・数値の整合性',()=>assert.deepEqual(validateData(gs,ts,ss),[]));
test('参照切れ・重複・誤型・欠落フィールドを検出',()=>{const rows=structuredClone(gs);rows[0].inherentTacticId='missing';rows[1].id=rows[0].id;rows[2].base.strength='100';delete rows[3].growth.charm;assert.ok(validateData(rows,ts,ss).length>=4);});
test('参考名簿と部分収録。世界全体の網羅と区別。完全収録フラグは常にfalse',()=>{const report=coverageReport(gs,ts,roster);assert.equal(report.candidateRoster,roster.length);assert.equal(report.missingCandidates.length,0);assert.equal(report.complete,false);assert.equal(new Set(roster.map(r=>r.name+':'+r.rarity)).size,roster.length);});
test('成長値ランキングと全6能力の合計',()=>{const rows=ranking(gs,'strength',50,'growth');assert.equal(rows[0].general.name,'呂布');assert.equal(rows[0].value,3.04);assert.equal(value(gs[0],'total',1),516);});
test('UIは安全なDOM構築、サブパス相対データ読み込み',async()=>{const app=await readFile(new URL('../app.mjs',import.meta.url),'utf8');assert.doesNotMatch(app,/innerHTML|outerHTML|eval\(/);const repository=await readFile(new URL('../repository.mjs',import.meta.url),'utf8');assert.match(repository,/new URL\('\.\/data\/dictionary/);assert.doesNotMatch(repository,/innerHTML|outerHTML|eval\(/);const html=await readFile(new URL('../index.html',import.meta.url),'utf8');assert.match(html,/lang="ja"/);assert.match(html,/name="viewport"/);assert.match(html,/noscript/);});

test('全名簿の本人読み、表記混在、修飾語単独と全角・半角の一致',()=>{
 const find=(q,faction='')=>filterGenerals(gs,{q,faction}).map(g=>g.name);
 for(const g of gs){
  assert.ok(find(g.kana).includes(g.name),g.name);
  assert.ok(find(g.name).includes(g.name),g.name);
 }
 for(const q of ['SP朱しゅん','ＳＰ シュシュン','えすぴー朱儁','ｓｐｼｭｼｭﾝ'])assert.deepEqual(find(q),['SP朱儁']);
 assert.deepEqual(find('しゅしゅん'),['朱儁','SP朱儁']);
 assert.equal(gs.find(g=>g.name==='SP朱儁').kana,'しゅしゅん');
 for(const q of ['無双リョ玲綺','むそう呂れいき','ムソウりょれいき'])assert.deepEqual(find(q),['無双呂玲綺']);
 assert.ok(find('無双').every(n=>n.startsWith('無双')));
 assert.deepEqual(find('りょふ','漢'),['40Y呂布']);
 assert.equal(find('りょふ','群').includes('40Y呂布'),false);
 for(const q of ['40Yりょふ','４０周年呂フ','周年呂布','40周年記念武将リョフ','よんじゅっしゅうねん呂布'])assert.deepEqual(find(q),['40Y呂布']);
 assert.deepEqual(gs.find(g=>g.name==='40Y呂布').factionHistory.map(x=>x.value),['群','漢']);
});
test('欠損・修飾語混入・別版の読み不一致を検出',()=>{
 const sp=gs.find(g=>g.name==='SP朱儁');
 for(const kana of [null,'えすぴーしゅしゅん','むそうしゅしゅん','40周年しゅしゅん','しゅじゅん']){
  const bad=gs.map(g=>g===sp?{...g,kana}:g);
  assert.ok(validateData(bad,ts,ss).some(e=>e.includes('読み')));
 }
});
