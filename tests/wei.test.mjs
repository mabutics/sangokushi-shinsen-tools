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
 assert.equal(ts.filter(t=>t.detailCapture?.pending).length,10);
 assert.equal(ts.filter(t=>t.description).length,66);
});
test('発動率とダメージ率を混同せず、画面外を補間しない',()=>{
 for(const [name,a,b] of [['金城湯池',35,45],['疾風二連',30,60],['暗渡陳倉',25,50]]){
  const t=ts.find(t=>t.name===name);
  assert.deepEqual(t.levelEffects.endpoints['発動率%'],[a,b]);
  assert.equal(t.activationRate,b/100);
 }
 assert.deepEqual(ts.find(t=>t.name==='先鋒共闘').levelEffects.endpoints['速度上昇%'],[10,null]);
 assert.deepEqual(ts.find(t=>t.name==='乱世の奸雄').levelEffects.endpoints.friendDamagePercent,[8,16]);
});
