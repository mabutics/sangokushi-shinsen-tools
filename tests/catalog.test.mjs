import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalog,selectTactics} from '../catalog.mjs';
const db=JSON.parse(readFileSync(new URL('../data/dictionary.json',import.meta.url)));
const {rows,materials}=catalog(db);
test('全戦法の取得経路と逆参照',()=>{
 assert.equal(new Set(rows.map(r=>r.t.id)).size,db.tactics.length);
 for(const r of rows){
   assert.ok(r.methods.length);
   assert.deepEqual(r.owners,db.generals.filter(g=>g.inherentTacticId===r.t.id));
   assert.deepEqual(r.teachers,db.generals.filter(g=>g.inheritedTacticId===r.t.id));
   assert.equal(selectTactics(rows,{q:r.t.name})[0].t.name,r.t.name);
 }
 for(const g of db.generals){
   const links=materials.get(g.id);
   assert.equal(new Set(links.map(l=>l.item.t.id)).size,links.length);
   for(const e of db.events){
     const link=links.find(l=>l.item.t.id===e.tacticId);
     assert.equal(!!link?.named,e.allOf.some(c=>c.generalIds?.includes(g.id)));
     assert.equal(!!link?.candidate,e.allOf.some(c=>!c.generalIds&&c.faction===g.faction&&c.rarity===g.rarity));
   }
 }
});
test('兼用と複数分類を保持し、未確認の分類を追加しない',()=>{
 const x=rows.find(r=>r.methods.length>1);
 for(const method of x.methods)assert.ok(selectTactics(rows,{method}).includes(x));
 const y=catalog({generals:[],events:[],tactics:[{...x.t,effectCategory:['強化','制御']},{...x.t,id:'fixture',effectCategory:null}]});
 for(const category of ['強化','制御'])assert.equal(selectTactics(y.rows,{category}).length,1);
});
test('名称完全一致・かな・説明・複合条件・発動率順',()=>{
 const f={q:'ﾘﾝﾎｳｹｯﾄｳ',method:'事件',rank:'S',type:'アクティブ',min:'55',max:'55'};
 const [r]=selectTactics(rows,f);
 assert.equal(r.t.name,'臨鋒決闘');
 assert.equal(selectTactics(rows,{...f,max:'54'}).length,0);
 assert.deepEqual(selectTactics(rows,{...f,body:r.t.description.slice(0,4),category:r.categories[0],troop:r.t.applicableTroops[0]}),[r]);
 assert.equal(selectTactics(rows,{...f,body:'不存在'}).length,0);
 const rates=selectTactics(rows,{sort:'rate'}).map(r=>r.rate);
 assert.deepEqual(rates,[...rates].sort((a,b)=>b-a));
 assert.equal(selectTactics([{...r,names:['臨鋒決闘外伝']},r],{q:'臨鋒決闘'})[0],r);
});
test('ゲーム表示を保持して検索だけに分類を展開',()=>{
 const r=rows.find(x=>x.t.effectCategory==='兵刃単体');
 assert.deepEqual(r.categories,['兵刃単体']);
 for(const category of ['兵刃','単体'])assert.ok(selectTactics(rows,{category}).includes(r));
 assert.ok(!selectTactics(rows,{category:'複数'}).includes(r));
});
