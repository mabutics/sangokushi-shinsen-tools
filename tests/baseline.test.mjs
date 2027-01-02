import test from 'node:test';
import assert from 'node:assert/strict';
import {snapshot,read} from '../scripts/baseline.mjs';
test('1.25.0 全ID・履歴込み原本・Lv1～50順位と全効果10段階',()=>{
  const [allG,allT,s,c]=['generals','tactics','sources','conflicts'].map(read);
  const baseline=read('../tests/baseline');
  const [g,t]=[allG,allT].map((rows,i)=>rows.filter(r=>baseline.ids[i].includes(r.id)));
  const result=snapshot(g,t,s,c);
  assert.deepEqual(result.ids,baseline.ids);
  assert.equal(result.ranks,baseline.ranks);
  assert.equal(result.effects,baseline.effects);
  assert.equal(result.records[0],baseline.records[0]);
  const journal=read('../master/revisions');
  for(const x of t){
    const id=x.sources.at(-1);
    if(!['jp-card-video-20270102','jp-card-image-20270102','jp-special-card-20270102'].includes(id))continue;
    x.sources.pop();
    x.checkedOn=x.sources.includes('jp-use-20270102')?'2027-01-02':'2027-01-01';
    for(const h of journal.find(r=>r.id===id).changes.filter(c=>c.id===x.id)){
      assert.equal(h.from,null);
      assert.deepEqual(x[h.field],h.to);
      delete x[h.field];
    }
  }
  for(const x of t.filter(t=>t.sources.includes('jp-use-20270102'))){
    assert.equal(x.playerUsable,true);
    x.playerUsable=null;x.sources.pop();x.checkedOn='2027-01-01';
  }
  assert.equal(snapshot(g,t,s,c).records[1],baseline.records[1]);
});
