import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../data/'+p+'.json',import.meta.url)));
const ts=read('tactics'),gs=read('generals');
const group=gs.filter(g=>g.rarity===5&&g.faction==='群'&&g.dictionaryStatus==='detail');
test('群★5 31人の固有・継承の出典と確認位置',()=>{
 assert.equal(group.length,31);
 const native=new Set(),inherited=new Set();
 for(const g of group){
  native.add(g.inherentTacticId);
  inherited.add(g.inheritedTacticId);
  for(const [id,kind,duration] of [[g.inherentTacticId,'native',104.545],[g.inheritedTacticId,'inherited',88.068]]){
   const t=ts.find(x=>x.id===id);
   const log=[t.detailCapture,...t.additionalCaptures??[]].find(x=>x.sourceId==='jp-qun-'+kind+'-20270101'&&x.generalId===g.id);
   assert.ok(log&&log.level===1&&log.maximum.level===10&&log.second<log.maximum.second&&log.maximum.second<duration,g.name);
   assert.ok(t.description&&t.sources.includes(log.sourceId));
   assert.equal(t.levelEffects.interpolation,'linear');
  }
 }
 assert.equal(native.size,31);
 assert.equal(inherited.size,27);
 assert.equal([...native].filter(id=>inherited.has(id)).length,6);
});
test('群の未確認箇所・旧資料・共有戦法',()=>{
 const find=name=>ts.find(t=>t.name===name);
 assert.equal(find('威武併昭').kana,'いぶへいしょう');
 assert.equal(find('雲聚影従').kana,'うんしゅうえいじゅう');
 assert.match(find('雲聚影従').description,/今回の通常攻撃をその友軍が引き受ける/);
 assert.ok(find('天下無双').previousDetail.description);
 assert.deepEqual(find('天下無双').levelEffects.endpoints.activationRatePercent,[25,35]);
 assert.deepEqual(group.filter(g=>g.inheritedTacticId===find('疾風豪雨').id).map(g=>g.name).sort(),['SP張宝','SP張梁'].sort());
});
