import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../data/'+p+'.json',import.meta.url)));
const ts=read('tactics'),gs=read('generals');
test('蜀★5 名鑑29人の固有・旧資料・両端値',()=>{
 const group=gs.filter(g=>g.rarity===5&&g.faction==='蜀'&&g.dictionaryStatus==='detail');
 assert.equal(group.length,29);
 const tactics=group.map(g=>ts.find(t=>t.id===g.inherentTacticId));
 assert.equal(tactics.filter(t=>t.previousDetail).length,5);
 for(const [i,t] of tactics.entries()){
  assert.equal(t.detailCapture.generalId,group[i].id);
  assert.ok(t.sources.includes(t.detailCapture.sourceId)&&t.description&&t.kana);
  assert.equal(t.levelEffects.interpolation,'linear');
  assert.equal(t.levelEffects.endpoints.activationRatePercent[1]/100,t.activationRate);
 }
 assert.deepEqual(ts.find(t=>t.name==='神機妙算').levelEffects.endpoints.leaderDamagePercent,[128,128]);
 assert.deepEqual(ts.find(t=>t.name==='誓守無降').levelEffects.endpoints.activationRatePercent,[25,35]);
});
test('指定読みと名鑑外9人の継承なし',()=>{
 for(const [name,kana] of Object.entries({万軍奪帥:'まんぐんだっすい',上兵破謀:'じょうへいはぼう',至善極地:'しぜんきょくち'}))assert.equal(ts.find(t=>t.name===name).kana,kana);
 const special=gs.filter(g=>/^(無双|40Y呂布)/.test(g.name));
 assert.equal(special.length,9);
 for(const g of special){
  assert.equal(g.inheritanceStatus,'none');
  assert.equal(g.inheritedTacticId,null);
 }
});
