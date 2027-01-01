import test from 'node:test';
import assert from 'node:assert/strict';
import {snapshot,read} from '../scripts/baseline.mjs';
test('1.25.0 全ID・履歴込み原本・Lv1～50順位と全効果10段階',()=>{
  const [g,t,s,c]=['generals','tactics','sources','conflicts'].map(read);
  const baseline=read('../tests/baseline');
  const result=snapshot(g,t,s,c);
  assert.deepEqual(result.ids,baseline.ids);
  assert.equal(result.ranks,baseline.ranks);
  assert.equal(result.effects,baseline.effects);
  assert.equal(result.records[0],baseline.records[0]);
  for(const x of t.filter(t=>t.sources.includes('jp-use-20270102'))){
    assert.equal(x.playerUsable,true);
    x.playerUsable=null;x.sources.pop();x.checkedOn='2027-01-01';
  }
  assert.equal(snapshot(g,t,s,c).records[1],baseline.records[1]);
});
