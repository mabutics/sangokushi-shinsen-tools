import test from 'node:test';
import assert from 'node:assert/strict';
import {applyChange} from '../pipeline/master.mjs';
const source={id:'s',kind:'official',checkedOn:'2027-01-02'};
const revision={source,status:'official-image',region:'JP',effectiveOn:'2027-01-02',reason:'日本版適用済み調整'};
const fixture=()=>({sources:[source],generals:[],tactics:[{id:'t-1',checkedOn:'2027-01-01',sources:[],activationRate:0.5}]});
test('適用済み公式更新は自動採用、予告・国外版・古い値・削除は拒否',()=>{
 const change={id:'t-1',collection:'tactics',field:'activationRate',from:0.5,to:0.6};
 const db=fixture();
 applyChange(db,revision,change);
 assert.equal(db.tactics[0].activationRate,0.6);
 assert.throws(()=>applyChange(db,revision,change));
 for(const update of [{effectiveOn:'2027-01-03'},{region:'CN'},{effectiveOn:null}]){
   assert.throws(()=>applyChange(fixture(),{...revision,...update},change));
 }
 assert.throws(()=>applyChange(fixture(),revision,{...change,operation:'delete'}));
});
test('追加入力の既存ID・名称再利用を拒否',()=>{
 const db=fixture(),to={name:'試験用',id:'t-2',sources:['s'],checkedOn:source.checkedOn};
 const change={collection:'tactics',operation:'add',id:to.id,to,from:null};
 applyChange(db,revision,change);
 assert.throws(()=>applyChange(db,revision,change));
 assert.throws(()=>applyChange(db,revision,{...change,id:'t-3',to:{...to,id:'t-3'}}));
});
