import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inheritedFrom} from '../core.mjs';
const read=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url)));
const gs=read('generals'),ts=read('tactics'),video=read('bulk/tactics-video'),audit=read('tactics-audit');
const byId=new Map(ts.map(t=>[t.id,t.name]));
test('戦法動画と名鑑を版別IDで照合する',()=>{
  assert.equal(video.rows.length,250);
  assert.equal(new Set(video.rows.map(r=>r.generalId)).size,250);
  assert.equal(gs.filter(g=>g.dictionaryStatus==='detail').length,254);
  for(const r of video.rows){
    const g=gs.find(x=>x.id===r.generalId);
    assert.equal(g.name,r.name);
    assert.equal(g.tacticsCapture.second,r.second);
    assert.equal(byId.get(g.inherentTacticId),r.native);
    assert.equal(g.inheritedTacticId===null?null:byId.get(g.inheritedTacticId),r.inherited);
    assert.equal(g.inheritanceStatus,r.inherited===null?'none':'linked');
  }
  assert.deepEqual(audit.missing,[]);
});
test('継承なしと未確認を区別し、名鑑外と従来の関連を保持',()=>{
  assert.equal(audit.none.length,23);
  assert.equal(audit.unknown.length,0);
  for(const g of gs){
    assert.equal(g.inheritanceStatus,g.inheritedTacticId?'linked':audit.none.includes(g.name)?'none':'unknown');
    if(g.dictionaryStatus!=='detail') assert.ok(g.inherentTacticId&&!g.tacticsCapture);
  }
  assert.equal(gs.filter(g=>g.inheritedTacticId).length,gs.filter(g=>g.inheritanceStatus==='linked').length);
  assert.equal(gs.find(g=>g.name==='厳畯').inheritanceStatus,'none');
  assert.equal(audit.matched,254);
  assert.equal(audit.uniqueInherited,188);
  assert.equal(audit.uniqueNative,249);
  for(const g of gs.filter(g=>g.dictionaryStatus!=='detail'))assert.equal(g.inheritanceStatus,'none');
  const shared=gs.find(g=>g.name==='SP荀彧').inheritedTacticId;
  assert.equal(byId.get(shared),'竭力佐謀');
  assert.equal(shared,gs.find(g=>g.name==='張譲').inheritedTacticId);
  assert.notEqual(shared,gs.find(g=>g.name==='荀彧').inheritedTacticId);
});
test('名称とIDが一意で継承元を逆引きできる',()=>{
  assert.equal(byId.size,ts.length);
  assert.equal(new Set(byId.values()).size,ts.length);
  assert.deepEqual(inheritedFrom(gs,null),[]);
  const owners=n=>inheritedFrom(gs,ts.find(t=>t.name===n).id).map(g=>g.name).sort();
  assert.deepEqual(owners('千軍一掃'),['関羽','趙雲'].sort());
  assert.ok(owners('忠勇義烈').includes('SP関羽'));
  assert.ok(ts.filter(t=>t.description).length>=31);
  assert.ok(ts.filter(t=>t.levelEffects).length>=21);
});

