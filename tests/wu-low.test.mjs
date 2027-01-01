import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tacticValue} from '../core.mjs';
import {applyLowDetails} from '../pipeline/low-details.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../data/'+p+'.json',import.meta.url)));
const gs=read('generals').filter(g=>g.faction==='呉'&&g.rarity<5);
const ts=read('tactics'),rows=read('bulk/wu-low');
const find=name=>ts.find(t=>t.name===name);
test('呉星4以下の名鑑22人と固有22種の両端・出典',()=>{
 assert.deepEqual([4,3,2].map(r=>gs.filter(g=>g.rarity===r).length),[12,7,3]);
 assert.equal(new Set(gs.map(g=>g.inherentTacticId)).size,22);
 assert.equal(gs.filter(g=>g.inheritedTacticId===g.inherentTacticId).length,16);
 assert.equal(gs.filter(g=>g.inheritanceStatus==='none').length,3);
 for(const g of gs){
  const r=rows.find(x=>x.general===g.name),t=find(r.name);
  assert.equal(t.id,g.inherentTacticId);
  assert.ok(t.description&&t.sources.includes('jp-wu-low-20270101'));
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
 const t=find('壮胆');
 assert.ok(t.sources.includes('jp-wei-low-max-20270101'));
 assert.equal(t.detailCapture.sourceId,'jp-wei-low-20270101');
 const r=structuredClone(rows.find(x=>x.general==='程秉'));
 r.endpoints.activationRatePercent[1]=13;
 assert.throws(()=>applyLowDetails({generals:gs,tactics:[structuredClone(t)],sources:[]},[r],{faction:'呉'}),/壮胆 数値差 activationRatePercent/);
 for(const [g,n] of [['徐盛','百錬成鋼'],['呂範','百錬成鋼'],['歩練師','仁者無敵']])assert.equal(gs.find(x=>x.name===g).inheritedTacticId,find(n).id);
 assert.equal(tacticValue(find('左右開弓').levelEffects.endpoints['兵刃ダメージ率%'],5),130);
});
