import test from 'node:test';
import assert from 'node:assert/strict';
import {snapshot,read} from '../scripts/baseline.mjs';
test('1.25.0 全ID・履歴込み原本・Lv1～50順位と全効果10段階',()=>{
  assert.deepEqual(snapshot(...['generals','tactics','sources','conflicts'].map(read)),read('../tests/baseline'));
});
