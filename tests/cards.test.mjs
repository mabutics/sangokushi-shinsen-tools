import test from 'node:test';
import assert from 'node:assert/strict';
import {read} from '../scripts/baseline.mjs';
const rows=read('tactics');
test('カードの形と左詰め・未確認の区別',()=>{
 const missing=[];
 for(const field of ['applicableTroops','effectCategory']){
   assert.deepEqual(rows.filter(t=>t[field]==null).map(t=>t.name).sort(),missing);
 }
 const all=['騎兵','盾兵','弓兵','槍兵','兵器'];
 for(const t of rows.filter(t=>t.applicableTroops)){
   assert.ok(t.applicableTroops.length);
   assert.deepEqual(t.applicableTroops,all.filter(k=>t.applicableTroops.includes(k)));
   assert.ok(['強化','制御','兵刃単体','兵刃複数','計略単体','計略複数','治療','内政','援護','デバフ'].includes(t.effectCategory));
 }
 for(const [name,v] of Object.entries({天下無双:all,大戟士:['槍兵'],万矢斉射:['弓兵'],上兵破謀:['騎兵','弓兵','兵器'],魚鱗陣:['盾兵','兵器']}))
   assert.deepEqual(rows.find(t=>t.name===name).applicableTroops,v);
 assert.equal(rows.find(t=>t.name==='天下無双').effectCategory,'兵刃単体');
});
test('カード補完の対象・元資料・再生位置',()=>{
 const changes=read('history').history.filter(h=>h.revision.startsWith('jp-card-'));
 assert.equal(changes.filter(h=>h.field==='applicableTroops').length,341);
 assert.equal(changes.filter(h=>h.field==='effectCategory').length,148);
 assert.equal(new Set(changes.map(h=>h.id+h.field)).size,489);
 for(const h of changes){
  const t=rows.find(t=>t.id===h.id);
  assert.equal(h.before,null);
  assert.equal(h.captureSource,t.detailCapture.sourceId);
  assert.equal(h.second,t.detailCapture.second??null);
  assert.ok(t.sources.includes(h.sourceId));
  assert.deepEqual(t[h.field],h.to);
 }
});

test('名鑑外7戦法はすべて5兵種、効果分類はカードの表記',()=>{
 const categories={軍神の子:'制御',天威嘯陣:'兵刃単体',鬼神の娘:'兵刃複数',玉肌花貌:'強化',伏盾反撃:'強化',儚くも強き花:'強化',無垢なる花:'強化'};
 for(const [name,category] of Object.entries(categories)){
  const t=rows.find(x=>x.name===name);
  assert.deepEqual(t.applicableTroops,['騎兵','盾兵','弓兵','槍兵','兵器']);
  assert.equal(t.effectCategory,category);
  assert.ok(t.sources.includes('jp-special-card-20270102'));
 }
});
