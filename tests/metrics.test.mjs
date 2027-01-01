import test from 'node:test';
import assert from 'node:assert/strict';
import {tacticMetrics} from '../core.mjs';
import {read} from '../scripts/baseline.mjs';
test('監査は最終統合後に実測と補間を別集計し0を保持',()=>{
 const ts=read('tactics'),m=tacticMetrics(ts);
 for(const report of [read('tactics-audit'),read('validation-report')]){
   for(const k of Object.keys(m))assert.deepEqual(report[k],m[k]);
   assert.equal(report.total,report.generalTactics+report.eventCount);
 }
 const x={...ts[0],activationRate:0,levelEffects:{interpolation:'linear',endpoints:{n:[0,0]}}};
 assert.deepEqual(tacticMetrics([x]).incompleteTactics,[]);
 x.levelEffects.endpoints.n[0]=null;
 assert.deepEqual(tacticMetrics([x]).incompleteTactics,[x.id]);
});
