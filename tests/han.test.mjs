import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../data/'+p+'.json',import.meta.url)));
const ts=read('tactics'),gs=read('generals');
const group=gs.filter(g=>g.rarity===5&&g.faction==='漢'&&g.dictionaryStatus==='detail');
test('漢★5 14人の固有・継承の出典と確認位置',()=>{
 assert.equal(group.length,14);
 const native=new Set(),inherited=new Set();
 for(const g of group){
  native.add(g.inherentTacticId);
  inherited.add(g.inheritedTacticId);
  for(const [id,kind,duration] of [[g.inherentTacticId,'native',111.653311],[g.inheritedTacticId,'inherited',111.653311]]){
   const t=ts.find(x=>x.id===id);
   const log=[t.detailCapture,...t.additionalCaptures??[]].find(x=>x.sourceId==='jp-han-'+kind+'-20270101'&&x.generalId===g.id);
   assert.ok(log&&log.level===1&&log.maximum.level===10&&log.second<log.maximum.second&&log.maximum.second<duration,g.name);
   assert.ok(t.description&&t.sources.includes(log.sourceId));
   assert.equal(t.levelEffects.interpolation,'linear');
  }
 }
 assert.equal(native.size,14);
 assert.equal(inherited.size,14);
});
