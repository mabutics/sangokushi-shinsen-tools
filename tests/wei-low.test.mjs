import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tacticValue} from '../core.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../data/'+p+'.json',import.meta.url)));
const gs=read('generals').filter(g=>g.faction==='魏'&&g.rarity<5);
const ts=read('tactics');
test('魏星4以下の全21人のLv.1、発動率、出典と未確認値',()=>{
 const rows=read('bulk/wei-low');
 assert.deepEqual([4,3,2].map(n=>gs.filter(g=>g.rarity===n).length),[11,8,2]);
 assert.equal(new Set(rows.map(r=>r.general)).size,21);
 for(const g of gs){
  const r=rows.find(x=>x.general===g.name),t=ts.find(x=>x.id===g.inherentTacticId);
  assert.equal(t.name,r.name);
  assert.ok(t.description&&t.sources.includes(t.detailCapture.sourceId));
  assert.equal(t.detailCapture.second,r.second);
  assert.equal(t.detailCapture.maximum.second,r.level10Second);
  assert.ok(t.sources.includes(t.detailCapture.maximum.sourceId));
  assert.equal(t.activationRate,r.level10.activationRatePercent/100);
  assert.ok(r.level1.activationRatePercent>0&&r.level1.activationRatePercent<=100);
  for(const [key,value] of Object.entries(r.level1)){
   const pair=t.levelEffects.endpoints[key];
   assert.equal(tacticValue(pair,1),value);
   assert.equal(tacticValue(pair,10),r.level10[key]);
   for(let lv=2;lv<=9;lv++)assert.ok(Number.isFinite(tacticValue(pair,lv)));
  }
 }
 assert.deepEqual(ts.find(t=>t.name==='壮胆').levelEffects.endpoints.activationRatePercent,[13,25]);
 assert.deepEqual(ts.find(t=>t.name==='初級撹乱').levelEffects.endpoints.speedReduction,[6,12]);
});
test('固有と継承は18人が共通。鍾繇と継承なし2人を区別',()=>{
 assert.equal(gs.filter(g=>g.inherentTacticId===g.inheritedTacticId).length,18);
 const z=gs.find(g=>g.name==='鍾繇');
 assert.deepEqual([z.inherentTacticId,z.inheritedTacticId].map(id=>ts.find(t=>t.id===id).name),['頑鉄生輝','風声鶴唳']);
 assert.deepEqual(gs.filter(g=>g.inheritanceStatus==='none').map(g=>g.name).sort(),['胡質','曹昂'].sort());
});

test('魏の発動率変化と固定ダメージ率を独立に扱う',()=>{
 const endpoints=name=>ts.find(t=>t.name===name).levelEffects.endpoints;
 assert.deepEqual(endpoints('挫志怒襲').activationRatePercent,[25,35]);
 assert.equal(tacticValue(endpoints('挫志怒襲')['猛撃率%'],5),188);
 assert.deepEqual(endpoints('挑発').activationRatePercent,[30,60]);
 assert.deepEqual(endpoints('伐採')['増産率%'],[0.7,1.4]);
});
