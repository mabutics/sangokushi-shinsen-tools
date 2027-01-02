import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../data/'+p+'.json',import.meta.url)));
const ts=read('tactics'),gs=read('generals');
test('魏★5 名鑑40人の版・固有戦法・効果量',()=>{
 const group=gs.filter(g=>g.rarity===5&&g.faction==='魏'&&g.dictionaryStatus==='detail');
 assert.equal(group.length,40);
 for(const g of group){
  const t=ts.find(x=>x.id===g.inherentTacticId);
  assert.ok(t.detailCapture&&t.description&&t.target&&t.activationConditions,g.name);
  assert.equal(t.levelEffects.intermediateLevels,null);
  assert.ok(t.sources.includes(t.detailCapture.sourceId));
 }
 assert.equal(ts.filter(t=>t.detailCapture?.pending&&group.some(g=>g.inherentTacticId===t.id)).length,0);
 assert.equal(ts.filter(t=>t.acquisition!=='event'&&t.description).length,ts.filter(t=>t.acquisition!=='event').length);
});
test('発動率とダメージ率を混同せず、画面外を補間しない',()=>{
 for(const [name,a,b] of [['金城湯池',35,45],['疾風二連',30,60],['暗渡陳倉',25,50]]){
  const t=ts.find(t=>t.name===name);
  assert.deepEqual(t.levelEffects.endpoints['発動率%'],[a,b]);
  assert.equal(t.activationRate,b/100);
 }
 assert.deepEqual(ts.find(t=>t.name==='先鋒共闘').levelEffects.endpoints['速度上昇%'],[10,20]);
 assert.deepEqual(ts.find(t=>t.name==='乱世の奸雄').levelEffects.endpoints.friendDamagePercent,[8,16]);
});

test('再収録の出典・主将分岐・通常攻撃・偶数ターン',()=>{
 const reviewed=ts.filter(t=>t.detailCapture?.review);
 assert.equal(reviewed.length,11);
 for(const t of reviewed){
  assert.ok(t.sources.includes(t.detailCapture.review.sourceId));
  assert.ok(Object.values(t.levelEffects.endpoints).flat().every(Number.isFinite));
 }
 const get=name=>reviewed.find(t=>t.name===name).levelEffects.endpoints;
 assert.deepEqual(get('遼来遼来')['追加の突撃発動率上昇%'],[1.5,3]);
 assert.deepEqual(get('経天緯地')['主将時心攻%'],[10,20]);
 assert.deepEqual(get('弱能制強')['計略率%'],[53,106]);
 assert.deepEqual(get('垂心万物')['回復率%'],[43,86]);
 assert.deepEqual(read('tactics-audit').partialDetails.map(t=>t.name).sort(),[]);
});
