import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tacticValue} from '../core.mjs';
import {applyLowDetails} from '../pipeline/low-details.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../data/'+p+'.json',import.meta.url)));
const gs=read('generals').filter(g=>g.faction==='蜀'&&g.rarity<5);
const ts=read('tactics'),rows=read('bulk/shu-low');
const find=name=>ts.find(t=>t.name===name);
test('蜀星4以下の名鑑26人と固有25種の両端・出典',()=>{
 assert.deepEqual([4,3,2].map(r=>gs.filter(g=>g.rarity===r).length),[13,10,3]);
 assert.equal(new Set(gs.map(g=>g.inherentTacticId)).size,25);
 assert.equal(gs.filter(g=>g.inheritedTacticId===g.inherentTacticId).length,19);
 assert.equal(gs.filter(g=>g.inheritanceStatus==='none').length,3);
 for(const g of gs){
  const r=rows.find(x=>x.general===g.name),t=find(r.name);
  assert.equal(t.id,g.inherentTacticId);
  assert.ok(t.description&&t.sources.includes('jp-shu-low-20270101'));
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
 const t=find('初級撹乱');
 assert.ok(t.sources.includes('jp-wei-low-max-20270101'));
 assert.equal(t.detailCapture.sourceId,'jp-wei-low-20270101');
 const r=structuredClone(rows.find(x=>x.general==='譙周'));
 r.endpoints.speedReduction[1]=13;
 assert.throws(()=>applyLowDetails({generals:gs,tactics:[structuredClone(t)],sources:[]},[r],{faction:'蜀'}),/初級撹乱 数値差 speedReduction/);
 assert.deepEqual(find('談心').levelEffects.endpoints.activationRatePercent,[23,45]);
 assert.deepEqual(find('騎虎之勢').levelEffects.endpoints['被弾時の発生確率%'],[20,35]);
});
