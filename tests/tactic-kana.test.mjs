import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateData,searchTactics,filterGenerals} from '../core.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p+'.json',import.meta.url)));
const readIDs=new Set(read('./baseline').ids[1]);
const ts=read('../data/tactics').filter(t=>readIDs.has(t.id)),gs=read('../data/generals'),sources=read('../data/sources');
test('既登録193件の読み維持と補完157件の区別',()=>{
 const old=read('./original-kana');
 assert.equal(Object.keys(old).length,193);
 for(const [id,kana] of Object.entries(old))assert.equal(ts.find(t=>t.id===id)?.kana,kana);
 assert.equal(ts.filter(t=>t.acquisition!=='event'&&['editorial','review','user-confirmed'].includes(t.kanaStatus)).length,157);
 for(const kana of [undefined,null,'','カナ','漢字']){
  const bad=[{...ts[0],kana},...ts.slice(1)];
  assert.ok(validateData(gs,bad,sources).some(e=>e.startsWith('戦法読み不正')));
 }
});
test('全戦法の漢字・ひらがな・カタカナ検索と固有・継承の逆引き',()=>{
 for(const t of ts){
  const katakana=t.kana.replace(/[ぁ-ん]/g,c=>String.fromCharCode(c.charCodeAt(0)+96));
  for(const q of [t.name,t.kana,katakana])assert.ok(searchTactics(ts,q).includes(t),q);
  const rows=filterGenerals(gs,{q:katakana},ts);
  for(const g of gs.filter(g=>[g.inherentTacticId,g.inheritedTacticId].includes(t.id)))assert.ok(rows.includes(g),g.name);
 }
 assert.equal(searchTactics(ts,' ﾗﾝｾｲﾉ ')[0].name,'乱世の奸雄');
 assert.equal(filterGenerals(gs,{q:'らんせいのかんゆう',faction:'蜀'},ts).length,0);
 assert.deepEqual(searchTactics(ts,'存在しない戦法'),[]);
});

test('2027-01-02 読み修正5件と確認済みの検索',()=>{
 const corrections={"玉肌花貌":"ぎょくきかぼう","鎮扼防拒":"ちんあくぼうきょ","十勝十敗":"じゅっしょうじゅっぱい","大斧上将":"だいふじょうしょう","乱世の奸雄":"らんせいのかんゆう"};
 for(const [name,kana] of Object.entries(corrections)){
  const t=ts.find(t=>t.name===name);
  assert.equal(t.kana,kana);
  assert.equal(t.kanaStatus,'user-confirmed');
  assert.ok(searchTactics(ts,kana).includes(t));
 }
 assert.equal(ts.filter(t=>t.kanaStatus==='user-confirmed').length,29);
 assert.equal(ts.filter(t=>t.acquisition!=='event'&&t.kanaStatus==='editorial').length,128);
 assert.deepEqual(read('../data/tactics-audit').kanaReview,[]);
});
