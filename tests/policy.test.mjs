import test from 'node:test';
import assert from 'node:assert/strict';
import {preferred,decisions} from '../pipeline/policy.mjs';
import {applyChange} from '../pipeline/master.mjs';
import {read} from '../scripts/baseline.mjs';
const generals=read('generals'), tactics=read('tactics'),sources=read('sources'), conflicts=read('conflicts');
test('上位根拠・同順位の矛盾・国外情報',()=>{
 const obs=['source-reported','official-image','user-confirmed','game-screen'].map((status,value)=>({value,status}));
 for(let i=1;i<=4;i++)assert.equal(preferred(obs.slice(0,i),sources).value,i-1);
 assert.equal(preferred([...obs,{status:'game-screen',value:0}],sources),null);
 assert.equal(preferred([...obs,{region:'CN',status:'game-screen',value:0}],sources).value,3);
});
test('過去の差異を維持し未解決のみを集計',()=>{
 assert.equal(conflicts.length,63);
 assert.equal(new Set(conflicts.map(c=>c.generalId)).size,47);
 assert.deepEqual(conflicts.filter(c=>c.resolution==='pending').map(c=>c.name+c.field).sort(),
 ['40Y呂布aptitudes.cavalry','40Y呂布aptitudes.spear','無双朱然reportedLevels.50.charm'].sort());
 assert.equal(conflicts.filter(c=>c.resolution==='resolved'&&c.field.startsWith('level50.')).length,22);
 assert.deepEqual(decisions({generals,sources,conflicts:conflicts.map(c=>({...c,resolution:c.previousResolution}))}),conflicts);
 assert.equal(read('validation-report').conflictCount,3);
});
test('使用可と継承は独立。保護対象の変更を拒否',()=>{
 const [r]=read('../master/revisions');
 for(const c of r.changes){
   const t=tactics.find(x=>x.id===c.id);
   assert.equal(t.playerUsable,true);
   assert.ok(!generals.some(g=>g.inheritedTacticId===c.id));
   for(const change of [c,{...c,from:true,to:null},{...c,from:true,to:false},{...c,field:'id'}])
     assert.throws(()=>applyChange({tactics,sources},r,change));
 }
 assert.equal(read('history').history.length,3);
});
