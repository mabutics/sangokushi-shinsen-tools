import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compareStats,difference} from '../comparison.mjs';
import {ranking} from '../core.mjs';
const {generals}=JSON.parse(readFileSync(new URL('../data/dictionary.json',import.meta.url)));
const pair=['曹操','諸葛亮'].map(name=>generals.find(g=>g.name===name));
test('百分の整数差・同値・欠損を区別',()=>{
 assert.equal(difference(1.33,.41),.92);
 assert.equal(difference(0,0),0);
 assert.equal(difference(null,0),null);
});
test('個別レベルと入れ替えで差分・成長・全体順位が対応する',()=>{
 const rows=compareStats(generals,pair,[1,50]);
 const swapped=compareStats(generals,[...pair].reverse(),[50,1]);
 assert.deepEqual(rows[0].values,[72,58.09]);
 assert.equal(rows[0].delta,13.91);
 for(const [i,r] of rows.entries()){
   assert.equal(r.delta+swapped[i].delta,0);
   assert.equal(r.growthDelta+swapped[i].growthDelta,0);
   assert.deepEqual(r.ranks,[...swapped[i].ranks].reverse());
   for(const [j,level] of [1,50].entries()){
     const all=ranking(generals,r.key,level);
     assert.equal(r.ranks[j],(1+all.filter(x=>x.value>r.values[j]).length)+'位 / '+all.length+'人');
   }
 }
});
test('共通レベルで同一武将はすべて同値',()=>{
 for(const level of [1,25,50])for(const r of compareStats(generals,[pair[0],pair[0]],[level,level])){
   assert.equal(r.delta,0);assert.equal(r.growthDelta,0);assert.equal(r.ranks[0],r.ranks[1]);
 }
});
