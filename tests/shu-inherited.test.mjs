import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../data/'+p+'.json',import.meta.url)));
const ts=read('tactics'),gs=read('generals');
test('蜀★5 継承29人・25戦法の両端と出典',()=>{
 const group=gs.filter(g=>g.rarity===5&&g.faction==='蜀'&&g.inheritedTacticId);
 assert.equal(group.length,29);
 assert.equal(new Set(group.map(g=>g.inheritedTacticId)).size,25);
 for(const g of group){
  const t=ts.find(x=>x.id===g.inheritedTacticId);
  const log=[t.detailCapture,...t.additionalCaptures??[]].find(x=>x.sourceId==='jp-shu-inherited-20270101'&&x.generalId===g.id);
  assert.ok(log&&log.level===1&&log.maximum.level===10&&log.second<log.maximum.second&&log.maximum.second<112,g.name);
  assert.ok(t.description&&t.kana&&t.sources.includes(log.sourceId));
  assert.equal(t.levelEffects.interpolation,'linear');
 }
 assert.deepEqual(ts.find(t=>t.name==='移花接木').levelEffects.endpoints.activationRatePercent,[25,50]);
 assert.deepEqual(ts.find(t=>t.name==='魚鱗陣').levelEffects.endpoints.副将統率,[27.5,55]);
});
