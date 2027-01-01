import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {searchTactics,tacticValue} from '../core.mjs';
const db=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)));
const events=db('tactics').filter(t=>t.acquisition==='event');
test('事件戦法は武将と独立したIDと出典を持つ',()=>{
 const gs=db('generals');
 assert.equal(events.length,52);
 assert.equal(events.filter(t=>t.rank==='S').length,47);
 assert.equal(events.filter(t=>t.rank==='A').length,5);
 for(const t of events){
  assert.ok(!gs.some(g=>[g.inherentTacticId,g.inheritedTacticId].includes(t.id)));
  assert.ok(t.description&&t.applicableTroops.length&&t.detailCapture.second<t.detailCapture.maximum.second);
  assert.equal(t.exchangeRequirements,null);
  assert.equal(t.activationRate,t.levelEffects.endpoints.activationRatePercent[1]/100);
 }
});
test('事件戦法の読み・適用兵種・発動率補間',()=>{
 assert.deepEqual(events.filter(t=>t.kanaStatus==='editorial').map(t=>t.name),['桃園結義','志操堅固']);
 assert.deepEqual(searchTactics(events,'ヒユウグン')[0].applicableTroops,['騎兵']);
 for(const name of ['霊機一動','臨鋒決闘']){
  const pair=searchTactics(events,name)[0].levelEffects.endpoints.activationRatePercent;
  assert.deepEqual(pair,[30,55]);
  assert.equal(tacticValue(pair,5).toFixed(2),'41.11');
 }
});
