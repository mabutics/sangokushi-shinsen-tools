import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tacticValue} from '../core.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../data/'+p+'.json',import.meta.url)));
const gs=read('generals').filter(g=>g.rarity<5&&g.inheritedTacticId);
const ts=read('tactics'),rows=read('bulk/inherited-low');
test('星4以下の継承96種に説明があり、10種を15人が参照する',()=>{
 assert.equal(gs.length,101);
 assert.equal(new Set(gs.map(g=>g.inheritedTacticId)).size,96);
 const refs=gs.map(g=>ts.find(t=>t.id===g.inheritedTacticId));
 assert.ok(refs.every(t=>t.description));
 assert.equal(refs.filter(t=>rows.some(r=>r.name===t.name)).length,15);
});
test('継承10種の両端値と中間レベルを照合',()=>{
 assert.equal(new Set(rows.map(r=>r.name)).size,10);
 for(const r of rows){
  const t=ts.find(t=>t.name===r.name);
  assert.equal(t.activationRate,r.level10.activationRatePercent/100);
  assert.ok(t.sources.includes(t.detailCapture.maximum.sourceId));
  assert.equal(t.id,gs.find(g=>g.name===r.general).inheritedTacticId);
  for(const [k,n] of Object.entries(r.level1)){
   const pair=t.levelEffects.endpoints[k];
   assert.deepEqual(pair,[n,r.level10[k]]);
   for(let i=2;i<10;i++)assert.ok(Math.abs(tacticValue(pair,i)-(n*(10-i)+r.level10[k]*(i-1))/9)<1e-8);
  }
 }
});
test('星4以下の固有・継承の両端に欠損なし、発動率と効果の確率を区別',()=>{
 for(const g of read('generals').filter(g=>g.rarity<5)){
  for(const id of [g.inherentTacticId,g.inheritedTacticId].filter(Boolean)){
   const e=ts.find(t=>t.id===id).levelEffects.endpoints;
   assert.ok(Object.keys(e).length&&Object.values(e).every(p=>p.length===2&&p.every(Number.isFinite)),g.name);
  }
 }
 const e=ts.find(t=>t.name==='仁者無敵').levelEffects.endpoints;
 assert.deepEqual(e.activationRatePercent,[20,35]);
 assert.deepEqual(e['2ターン持続する確率%'],[30,30]);
});
