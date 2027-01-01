import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tacticValue} from '../core.mjs';
import {applyLowDetails} from '../pipeline/low-details.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../data/'+p+'.json',import.meta.url)));
const gs=read('generals').filter(g=>g.faction==='漢'&&g.rarity<5);
const ts=read('tactics'),rows=read('bulk/han-low');
const find=name=>ts.find(t=>t.name===name);
test('漢星4以下の名鑑24人と固有24種の両端・出典',()=>{
 assert.deepEqual([4,3,2].map(r=>gs.filter(g=>g.rarity===r).length),[14,8,2]);
 assert.equal(new Set(gs.map(g=>g.inherentTacticId)).size,24);
 assert.equal(gs.filter(g=>g.inheritedTacticId===g.inherentTacticId).length,19);
 assert.equal(gs.filter(g=>g.inheritanceStatus==='none').length,2);
 for(const g of gs){
  const r=rows.find(x=>x.general===g.name),t=find(r.name);
  assert.equal(t.id,g.inherentTacticId);
  assert.ok(t.description&&t.sources.includes('jp-han-low-20270101'));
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
 const t=find('初級制圧');
 assert.equal(t.detailCapture.sourceId,'jp-shu-low-20270101');
 const r=structuredClone(rows.find(x=>x.general==='魏攸'));
 r.endpoints['統率低下'][1]=18;
 assert.throws(()=>applyLowDetails({generals:gs,tactics:[structuredClone(t)],sources:[]},[r],{faction:'漢'}),/初級制圧 数値差/);
 for(const [g,n] of [['朱儁','声東撃西'],['陳琳','名文雷震'],['劉表','偃旗息鼓']])assert.equal(gs.find(x=>x.name===g).inheritedTacticId,find(n).id);
 assert.deepEqual(find('黄巾平定').levelEffects.endpoints.damagePercent,[44,88]);
});
test('全勢力の星4以下の固有戦法に説明と両端値がある',()=>{
 for(const g of read('generals').filter(x=>x.rarity<5)){
 const t=ts.find(x=>x.id===g.inherentTacticId);
 assert.ok(t.description&&t.levelEffects?.endpoints&&Object.values(t.levelEffects.endpoints).every(p=>p.length===2&&p.every(Number.isFinite)),g.name);
 }
});
