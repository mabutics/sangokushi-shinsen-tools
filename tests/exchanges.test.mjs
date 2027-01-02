import {read} from '../scripts/baseline.mjs';
import {validateEvents} from '../pipeline/exchanges.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const rows=read('../master/events'),db=read('dictionary');
test('事件の素材・交換先・公開項目が一致する',()=>{
 validateEvents(rows,db);
 assert.deepEqual(db.events,rows.map(({second,status,...show})=>show));
 const r=rows.find(e=>e.name==='反董卓軍');
 assert.equal(r.allOf[0].count,4);
 assert.equal(r.allOf[0].generalIds.length,6);
 assert.deepEqual(rows.find(e=>e.name==='漢帝廃立').allOf,[{faction:'群',rarity:4,count:10}]);
 const h=rows.find(e=>e.name==='黄巾平定');
 assert.equal(db.generals.find(g=>g.id===h.allOf[0].generalIds[0]).name,'皇甫嵩');
 assert.equal(h.allOf.length,2);
});
test('交換条件の欠落・重複・参照切れ・異常枚数を拒否',()=>{
 for(const mutate of [
  a=>a.pop(),a=>a[0]={...a[1],id:a[0].id,tacticId:a[0].tacticId},a=>a[0].tacticId=a[1].tacticId,a=>a[0].id=a[1].id,
  a=>a[0].allOf=[],a=>a[0].allOf[0].count=0,a=>a[0].allOf[0].count=1.5,
  a=>a[0].allOf[0].generalIds=['invalid'],a=>a[0].allOf[1].rarity=9,
  a=>a[0].allOf.push(a[0].allOf[0]),a=>a[0].month=13
 ]){
  const copy=structuredClone(rows);mutate(copy);
  assert.throws(()=>validateEvents(copy,db));
 }
});
