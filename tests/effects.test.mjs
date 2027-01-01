import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read} from '../scripts/baseline.mjs';
import {effectErrors,unit,canonicalKey} from '../effects.mjs';
import {tacticValue} from '../core.mjs';
test('全端点の単位と独立した加重平均式で全10段階を照合',()=>{
 for(const t of read('tactics')){
   assert.deepEqual(effectErrors(t),[]);
   for(const [key,p] of Object.entries(t.levelEffects.endpoints)){
     assert.notEqual(unit(key),'unknown',key);
     for(let i=1;i<=10;i++)assert.ok(Math.abs(tacticValue(p,i)-(p[0]*(10-i)+p[1]*(i-1))/9)<1e-8);
   }
 }
});
test('発動率は倍率と百分率を分離。同一キーの重複・範囲外・100倍誤差を検出',()=>{
 const x={activationRate:0.5,levelEffects:{interpolation:'linear',endpoints:{'発動率%':[0,50]}}};
 assert.deepEqual(effectErrors(x),[]);
 x.levelEffects.endpoints[canonicalKey('発動率%')]=[0,50];
 assert.ok(effectErrors(x).length);
 delete x.levelEffects.endpoints['発動率%'];
 for(const p of [[0,0.5],[101,50],[null,50]]){
   x.levelEffects.endpoints.activationRatePercent=p;
   assert.ok(effectErrors(x).length);
 }
});
