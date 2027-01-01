import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tacticValue} from '../core.mjs';
import {applyLowDetails} from '../pipeline/low-details.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../data/'+p+'.json',import.meta.url)));
const gs=read('generals').filter(g=>g.faction==='群'&&g.rarity<5);
const ts=read('tactics'),rows=read('bulk/qun-low');
const find=name=>ts.find(t=>t.name===name);
test('群星4以下の名鑑22人と固有21種の両端・出典',()=>{
 assert.deepEqual([4,3,1].map(r=>gs.filter(g=>g.rarity===r).length),[16,2,4]);
 assert.equal(new Set(gs.map(g=>g.inherentTacticId)).size,21);
 assert.equal(gs.filter(g=>g.inheritedTacticId===g.inherentTacticId).length,14);
 assert.equal(gs.filter(g=>g.inheritanceStatus==='none').length,4);
 for(const g of gs){
  const r=rows.find(x=>x.general===g.name),t=find(r.name);
  assert.equal(t.id,g.inherentTacticId);
  assert.ok(t.description&&t.sources.includes('jp-qun-low-20270101'));
  const log=[t.detailCapture,...t.additionalCaptures??[]].find(x=>x.generalId===g.id);
  assert.equal(log.second,r.second);
  assert.equal(log.maximum.second,r.level10Second);
  for(const [key,pair] of Object.entries(r.endpoints)){
   assert.deepEqual(t.levelEffects.endpoints[key],pair);
   for(let i=1;i<=10;i++)assert.ok(Number.isFinite(tacticValue(pair,i)));
  }
 }
});
test('共有戦法の既存出典と数値を保持し、不一致を拒否',()=>{
 const t=find('勇武');
 assert.equal(ts.filter(x=>x.name==='勇武').length,1);
 assert.equal(t.additionalCaptures.length,1);
 const r=structuredClone(rows.find(x=>x.general==='兵長'));
 r.endpoints['武力上昇'][1]=18;
 assert.throws(()=>applyLowDetails({generals:gs,tactics:[structuredClone(t)],sources:[]},[r],{faction:'群'}),/勇武 数値差/);
 for(const [g,n] of [['紀霊','強攻'],['馬鉄','駆散'],['逢紀','風声鶴唳'],['潘鳳','追傷']])assert.equal(gs.find(x=>x.name===g).inheritedTacticId,find(n).id);
 assert.equal(tacticValue(find('威武堂々').levelEffects.endpoints.activationRatePercent,4),35);
 assert.deepEqual(find('驍健神脚').levelEffects.endpoints['兵刃ダメージ率%'],[156,156]);
});
