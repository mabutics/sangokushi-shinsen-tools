import test from 'node:test';
import assert from 'node:assert/strict';
import {read,calculated} from '../scripts/baseline.mjs';
import {filterGenerals,searchTactics,validateData} from '../core.mjs';
import {globalRank} from '../repository.mjs';
const g=read('generals'),t=read('tactics'),d=read('dictionary');
const ids=rows=>rows.map(x=>x.id);
test('配信の全ID・順位・効果・検索・参照が正本と一致',()=>{
 assert.deepEqual(validateData(d.generals,d.tactics,d.sources),[]);
 assert.deepEqual(ids(d.generals),ids(g));
 assert.deepEqual(ids(d.tactics),ids(t));
 assert.deepEqual(calculated(d.generals,d.tactics),calculated(g,t));
 for(const {name,kana} of [...g,...t])for(const q of [name,kana]){
   assert.deepEqual(ids(filterGenerals(g,{q},t)),ids(filterGenerals(d.generals,{q},d.tactics)));
   assert.deepEqual(ids(searchTactics(t,q)),ids(searchTactics(d.tactics,q)));
 }
 for(const level of [1,50,1])assert.ok(globalRank(d.generals,'strength',level,g[0].id).endsWith('位 / '+g.filter(x=>x.playerUsable).length+'人'));
});
test('公開項目に監査用フィールドを含めない',()=>{
 assert.doesNotMatch(JSON.stringify(d),/"(fieldEvidence|observations|previousDetail|detailCapture|revisionId|imageReference|capture|additionalCaptures|verification|priorSummary|sourceImages)":/);
 for(const x of d.generals)for(const id of Object.keys(x.evidence))assert.ok(d.sources.some(s=>s.id===id));
});
