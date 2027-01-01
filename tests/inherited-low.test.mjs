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
test('継承のLv.1だけでは最大値・中間値を生成しない',()=>{
 assert.equal(new Set(rows.map(r=>r.name)).size,10);
 for(const r of rows){
 const t=ts.find(t=>t.name===r.name);
 assert.equal(t.activationRate,null);
 assert.equal(t.id,gs.find(g=>g.name===r.general).inheritedTacticId);
 for(const [k,n] of Object.entries(r.level1)){
 const pair=t.levelEffects.endpoints[k];
 assert.deepEqual(pair,[n,null]);
 for(let i=2;i<=10;i++)assert.equal(tacticValue(pair,i),null);
 }
 }
});
