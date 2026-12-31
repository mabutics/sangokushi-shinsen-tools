import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tacticValue} from '../core.mjs';
test('戦法レベルを9等分し、片端の欠損とゼロを区別する',()=>{
  assert.equal(tacticValue([0,90],2),10);
  assert.equal(tacticValue([90,0],9),10);
  assert.equal(tacticValue([null,128],10),128);
  assert.equal(tacticValue([null,128],5),null);
  assert.equal(tacticValue([0,null],1),0);
  for(const n of [0,11,1.5])assert.throws(()=>tacticValue([1,2],n),RangeError);
});
test('全戦法の端点と中間レベルを検証する',()=>{
  const ts=JSON.parse(readFileSync(new URL('../data/tactics.json',import.meta.url)));
  for(const t of ts.filter(t=>t.levelEffects)){
    assert.equal(t.levelEffects.interpolation,'linear');
    for(const pair of Object.values(t.levelEffects.endpoints)){
      assert.equal(tacticValue(pair,1),pair[0]);
      assert.equal(tacticValue(pair,10),pair[1]);
      for(let i=2;i<=9;i++){
        const actual=tacticValue(pair,i);
        if(pair.includes(null))assert.equal(actual,null);
        else assert.ok(Math.abs(actual-(pair[0]*(10-i)+pair[1]*(i-1))/9)<1e-9);
      }
    }
  }
});
