import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tacticValue} from '../core.mjs';
import {applyWeiInherited} from '../pipeline/wei-inherited.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../data/'+p+'.json',import.meta.url)));
const generals=read('generals'),tactics=read('tactics'),rows=read('bulk/wei-inherited');
const get=name=>tactics.find(t=>t.name===name);
test('魏★5の40人・36種・共有4組と継承なし2人',()=>{
 const group=generals.filter(g=>g.faction==='魏'&&g.rarity===5);
 assert.deepEqual(group.filter(g=>g.inheritanceStatus==='none').map(g=>g.name).sort(),['無双曹丕','無双甄姫'].sort());
 assert.equal(rows.length,36);
 assert.equal(rows.filter(r=>r.captures.length===2).length,4);
 assert.equal(new Set(rows.flatMap(r=>r.captures.map(c=>c.general))).size,40);
 for(const r of rows){
  const t=get(r.name);
  assert.ok(t.description&&t.sources.includes('jp-wei-inherited-20270101'));
  assert.equal(t.activationRate,r.endpoints.activationRatePercent[1]/100);
  for(const c of r.captures){
   const g=group.find(x=>x.name===c.general);
   assert.equal(g.inheritedTacticId,t.id);
   const log=[t.detailCapture,...t.additionalCaptures??[]].find(x=>x.generalId===g.id&&x.sourceId==='jp-wei-inherited-20270101');
   assert.equal(log.second,c.second);
   assert.equal(log.maximum.second,c.level10Second);
  }
  for(const [k,p] of Object.entries(r.endpoints)){
   assert.deepEqual(t.levelEffects.endpoints[k],p);
   for(let i=1;i<=10;i++)assert.ok(Number.isFinite(tacticValue(p,i)));
  }
 }
});
test('固有出典を保ち数値衝突を拒否',()=>{
 for(const name of ['虎豹騎','大戟士'])assert.equal(get(name).detailCapture.sourceId,'jp-wei-skills-20270101');
 const r=structuredClone(rows.find(x=>x.name==='大戟士'));
 r.endpoints.武力[1]=15;
 assert.throws(()=>applyWeiInherited({generals,tactics,sources:[]},[r]),/数値差/);
});
test('戦法発動率と追加判定を区別',()=>{
 const e=get('竭力佐謀').levelEffects.endpoints;
 assert.deepEqual(e.activationRatePercent,[30,55]);
 assert.deepEqual(e['上昇判定%'],[70,70]);
 assert.equal(tacticValue(get('神算鬼謀').levelEffects.endpoints['第8ターン%'],4),110);
});
