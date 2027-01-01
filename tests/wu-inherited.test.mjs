import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../data/'+p+'.json',import.meta.url)));
const ts=read('tactics'),gs=read('generals');
test('呉★5 継承25人・24戦法の両端と出典',()=>{
 const group=gs.filter(g=>g.rarity===5&&g.faction==='呉'&&g.inheritedTacticId);
 assert.equal(group.length,25);
 assert.equal(new Set(group.map(g=>g.inheritedTacticId)).size,24);
 for(const g of group){
  const t=ts.find(x=>x.id===g.inheritedTacticId);
  const log=[t.detailCapture,...t.additionalCaptures??[]].find(x=>x.sourceId==='jp-wu-inherited-20270101'&&x.generalId===g.id);
  assert.ok(log&&log.level===1&&log.maximum.level===10&&log.second<log.maximum.second&&log.maximum.second<74.782,g.name);
  assert.ok(t.description&&t.kana&&t.sources.includes(log.sourceId));
  assert.equal(t.levelEffects.interpolation,'linear');
 }
 const fire=ts.find(t=>t.name==='風助火勢');
 assert.deepEqual(gs.filter(g=>g.inheritedTacticId===fire.id&&g.faction==='呉').map(g=>g.name).sort(),['周瑜','黄蓋'].sort());
 assert.deepEqual(fire.levelEffects.endpoints['燃焼時追加%'],[114,228]);
 assert.deepEqual(ts.find(t=>t.name==='結盟').levelEffects.endpoints.activationRatePercent,[30,55]);
});
