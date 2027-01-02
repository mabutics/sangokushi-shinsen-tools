import {summaries} from '../summaries.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ordered,explain,endpoint,summaryParts} from '../presentation.mjs';
import {ability,ranking,STATS,tacticValue} from '../core.mjs';
import {unit} from '../effects.mjs';
import {FACTIONS,TYPES,GRADES} from '../factions.mjs';
const {generals:g,tactics:t}=JSON.parse(readFileSync(new URL('../data/dictionary.json',import.meta.url)));
test('五十音・完全一致・同音と版の順序',()=>{
 const a=ordered(g,'');
 assert.deepEqual(a,ordered([...g].reverse(),''));
 assert.equal(ordered(g,'ソウソウ')[0].name,'曹操');
 for(const x of g)assert.equal(ordered(g,x.name)[0].name,x.name);
});
test('全レベルの能力と同順位',()=>{
 for(const k of Object.keys(STATS))for(let lv=1;lv<=50;lv++){
  const rows=ranking(g,k,lv);
  let prev=Infinity,rank;
  for(const [i,{general:x,value:v,rank:r}] of rows.entries()){
   assert.equal(v,ability(x,k,lv));
   if(x.base[k]!=null&&x.growth[k]!=null)assert.ok(Math.abs(v-x.base[k]-x.growth[k]*(lv-1))<1e-8);
   assert.ok(v<=prev);
   if(prev!==v)rank=i+1;
   assert.equal(rank,r);prev=v;
  }
 }
});
test('全戦法の説明に変化量を表示し中間値を照合',()=>{
 for(const x of t){
  const {body,notes}=explain(x);
  for(const [key,p] of Object.entries(x.levelEffects.endpoints)){
   const s=unit(key)==='percent'?'%':'';
   if(p[0]!==p[1])assert.ok([body,...notes].join('').includes(p.join(s+'→')+s),x.name);
   for(let i=1;i<=10;i++)assert.ok(Math.abs(tacticValue(p,i)-(p[0]*(10-i)+p[1]*(i-1))/9)<1e-9);
  }
 }
 assert.match(explain(t.find(x=>x.name==='臨戦先駆')).body,/兵刃ダメージ（兵刃率 75%→150%）.*1ターン/);
});
test('共通色の網羅とコントラスト',()=>{
 const lum=c=>c.slice(1).match(/../g).reduce((n,z,i)=>{
  const v=parseInt(z,16)/255;
  return n+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 },.05);
 for(const x of g){assert.ok(FACTIONS[x.faction]);for(const k of Object.values(x.aptitudes))assert.ok(GRADES[k]);}
 for(const x of t)assert.ok(TYPES[x.type]);
 for(const p of [FACTIONS,GRADES,TYPES])for(const item of Object.values(p))for(const mode of ['light','dark']){
  const [a,b]=item[mode].map(lum);assert.ok(Math.max(a/b,b/a)>=4.5);
 }
});

test('辞典の両端要約・通常曹操のみの画像試験',()=>{
 for(const x of t)for(const lv of [1,10]){
  const {body}=endpoint(x,lv);
  assert.doesNotMatch(body,/undefined|NaN|[{}]|Lv\.2〜9/);
  for(const [key,p] of Object.entries(x.levelEffects.endpoints)){
   if(p[0]!==p[1]&&!['発動率%','activationRatePercent'].includes(key))
    assert.ok(body.includes(String(p[lv===1?0:1])),x.name+key);
  }
 }
 const cao=g.find(x=>x.name==='曹操');
 assert.equal(cao.portrait,'assets/portraits/'+cao.id+'.webp');
 assert.ok(!g.find(x=>x.name==='SP曹操').portrait);
 const bytes=readFileSync(new URL('../'+cao.portrait,import.meta.url));
 assert.equal(bytes.toString('ascii',8,16),'WEBPVP8L');
 const bits=bytes.readUInt32LE(21);
 assert.deepEqual([(bits&16383)+1,((bits>>>14)&16383)+1],[512,512]);
});

test('全戦法の両端でキー別に変動値のみ強調し、本文を維持する',()=>{
 for(const x of t)for(const lv of [1,10]){
  const {parts,rate}=summaryParts(x,lv);
  assert.equal(parts.map(p=>p.text).join(''),endpoint(x,lv).body);
  assert.ok(x.target&&x.activationConditions&&parts.some(p=>p.text.trim()),x.name);
  assert.doesNotMatch(parts.map(p=>p.text).join(''),/。。|、、|%%|%％|をを|がが|にに/);
  const refs=[...parts,rate].map(p=>p.key);
  for(const k of Object.keys({...x.levelEffects.endpoints,...x.levelEffects.fixedRanges}))
    assert.ok(refs.includes(k),x.name+'/'+k);
  const marked=[...parts,rate].filter(p=>p.changed);
  const expected=Object.entries(x.levelEffects.endpoints).filter(([k,[a,b]])=>a!==b);
  assert.deepEqual(marked.map(p=>p.key).sort(),expected.map(([k])=>k).sort(),x.name);
  for(const [key,pair] of expected){
   assert.equal(parseFloat(marked.find(p=>p.key===key).text),pair[lv===1?0:1]);
  }
  if(x.name==='乱世の奸雄')assert.deepEqual(marked.map(p=>p.text),lv===1?['8%','9%']:['16%','18%']);
 }
});

test('文中の参照は有効な端点と対応し、旧保留項目を取りこぼさない',()=>{
 for(const [id,pattern] of Object.entries(summaries)){
  const x=t.find(row=>row.id===id);
  assert.ok(x,id);
  const keys=[...pattern.matchAll(/\{([^}]+)\}/g)].map(m=>m[1]);
  assert.deepEqual(keys.sort(),Object.keys({...x.levelEffects.endpoints,...x.levelEffects.fixedRanges}).filter(k=>!['発動率%','activationRatePercent'].includes(k)).sort(),x.name);
  assert.doesNotMatch(pattern,/、、|[~@]|別値|加算分|回復前|次軽減/);
 }
 for(const x of t)for(const level of [1,10]){
  assert.deepEqual(endpoint(x,level).pending,[],x.name);
  for(const p of summaryParts(x,level).parts.filter(p=>p.key)){
   const pair=x.levelEffects.endpoints[p.key];
   const r=x.levelEffects.fixedRanges?.[p.key];
   if(r){
    assert.equal(p.changed,false);
    assert.equal(p.text,r.min+'～'+r.max);
   }else assert.equal(p.text,String(pair[level===1?0:1])+(unit(p.key)==='percent'?'%':''));
  }
 }
});
test('回数の範囲・発動条件・複数効果の順序を保持',()=>{
 const body=(name,lv)=>endpoint(t.find(x=>x.name===name),lv).body;
 for(const lv of [1,10]){
  assert.match(body('軍陣結集',lv),/3～6回/);
  assert.match(body('玄虚深蔵',lv),/1～3回/);
  assert.match(body('雁行陣',lv),/1～2個/);
 }
 assert.match(body('以逸待労',10),/初回は50%、2回目は37.5%、3回目は25%/);
 assert.match(body('天威嘯陣',10),/7回以上.*逃亡（ダメージ率178%）/);
 assert.match(body('受禅称帝',1),/24%.*8%.*6%.*3回.*104%/);
 assert.match(body('撃其惰帰',10),/計略被害を25%軽減/);
});
