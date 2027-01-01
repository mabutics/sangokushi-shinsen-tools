import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../data/'+p+'.json',import.meta.url)));
const ts=read('tactics'),gs=read('generals');
test('呉★5 名鑑25人の固有・旧資料・両端値',()=>{
 const group=gs.filter(g=>g.rarity===5&&g.faction==='呉'&&g.dictionaryStatus==='detail');
 assert.equal(group.length,25);
 const tactics=group.map(g=>ts.find(t=>t.id===g.inherentTacticId));
 assert.equal(tactics.filter(t=>t.previousDetail).length,4);
 for(const [i,t] of tactics.entries()){
  assert.equal(t.detailCapture.generalId,group[i].id);
  assert.ok(t.sources.includes(t.detailCapture.sourceId)&&t.description&&t.kana);
  assert.equal(t.levelEffects.interpolation,'linear');
  assert.equal(t.levelEffects.endpoints.activationRatePercent[1]/100,t.activationRate);
 }
 const sun=ts.find(t=>t.name==='坐断東南');
 assert.deepEqual(sun.previousDetail.levelEffects.endpoints.normalAttackChancePercent,[75,75]);
 assert.deepEqual(sun.levelEffects.endpoints.normalAttackChancePercent,[37.5,75]);
 assert.equal(sun.activationRate,1);
 assert.deepEqual(ts.find(t=>t.name==='神射').levelEffects.endpoints.統率と武力低下,[5,25]);
});
