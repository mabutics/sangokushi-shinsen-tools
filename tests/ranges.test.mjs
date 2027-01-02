import test from 'node:test';
import assert from 'node:assert/strict';
import {read} from '../scripts/baseline.mjs';
import {effectErrors,effectKind} from '../effects.mjs';
import {summaryParts} from '../presentation.mjs';

test('固定範囲は両DBで一致し、補間と強調から除外する',()=>{
 const published=read('dictionary').tactics;
 const expected={'雁行陣':['デバフ数',1,2],'軍陣結集':['回数',3,6],'玄虚深蔵':['回数',1,3]};
 for(const t of read('tactics')){
   const e=t.levelEffects, live=published.find(x=>x.id===t.id);
   assert.deepEqual(live.levelEffects.fixedRanges,e.fixedRanges);
   assert.deepEqual(live.levelEffects.endpoints,e.endpoints);
   assert.deepEqual(effectErrors(t),[]);
   for(const [key,[a,b]] of Object.entries(e.endpoints))
     assert.equal(effectKind(e,key),a===b?'fixed':'levelDependent');
   if(!Object.hasOwn(expected,t.name))continue;
   const [key,min,max]=expected[t.name];
   delete expected[t.name];
   assert.equal(effectKind(e,key),'fixedRange');
   assert.equal(e.endpoints[key],undefined);
   assert.deepEqual(e.fixedRanges[key],{min,max,selection:null});
   for(const lv of [1,10])assert.deepEqual(summaryParts(live,lv).parts.find(p=>p.key===key),{key,text:min+'～'+max,changed:false});
   e.endpoints[key]=[min,max];
   assert.ok(effectErrors(t).length);
   delete e.endpoints[key];
   e.fixedRanges[key].selection='uniform';
   assert.ok(effectErrors(t).length);
 }
 assert.deepEqual(expected,{});
});
