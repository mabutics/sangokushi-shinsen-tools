import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {FACTIONS} from '../factions.mjs';
import {approvedPortrait} from '../portraits.mjs';
import {ability} from '../core.mjs';
const read=async n=>JSON.parse(await readFile(new URL('../data/'+n+'.json',import.meta.url),'utf8'));
const [gs,ts,portraits]=await Promise.all(['generals','tactics','portraits'].map(read));
test('追加8武将のLv.50を記事掲載表と照合',()=>{
 const expected={'g-0010':[228.32,130.45,196.96,137.70],'g-0011':[94.03,224.38,176.34,74.83],'g-0012':[89.58,222.40,186.12,74.28],'g-0013':[195.41,118.49,158.11,121.39],'g-0014':[206.64,109.16,152.72,140.17],'g-0015':[211.07,141.21,193.49,175.51],'g-0016':[83.58,228.83,198.94,79.18],'g-0017':[59.27,226.85,174.73,73.38]};
 for(const[id,values]of Object.entries(expected)){const g=gs.find(g=>g.id===id);assert.deepEqual(['strength','intelligence','leadership','speed'].map(k=>ability(g,k,50)),values,id);}
});
test('勢力文字色と背景色は両テーマで4.5:1以上',()=>{
 const luminance=hex=>{const c=hex.slice(1).match(/../g).map(n=>parseInt(n,16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);return c[0]*.2126+c[1]*.7152+c[2]*.0722;};
 for(const[name,colors]of Object.entries(FACTIONS))for(const mode of ['light','dark']){const [a,b]=colors[mode].map(luminance);assert.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,name+'/'+mode);}
});
test('画像は許諾・安全なローカルパスを必須とする',()=>{
 assert.equal(Object.keys(portraits).length,gs.length);for(const g of gs){assert.equal(portraits[g.id].generalId,g.id);if(portraits[g.id].path==null)assert.equal(approvedPortrait(portraits[g.id]),false);
 else {assert.ok(approvedPortrait(portraits[g.id]));assert.equal(portraits[g.id].path,'assets/portraits/'+g.id+'.webp');}}
 const valid={status:'approved',path:'assets/portraits/g-0001.webp',rights:{status:'approved',sourceUrl:'https://example.org/permission',permission:'明示的許諾記録',checkedOn:'2026-12-31'}};assert.equal(approvedPortrait(valid),true);
 for(const path of ['https://example.org/image.jpg','assets/portraits/../secret.png','javascript:alert(1)','assets/portraits/a.svg'])assert.equal(approvedPortrait({...valid,path}),false);
 assert.equal(approvedPortrait({...valid,rights:{...valid.rights,permission:null}}),false);
});
test('共有戦法は同じID。未確認の低レア武将情報を補完しない',()=>{
 assert.equal(gs.find(g=>g.name==='関羽').inheritedTacticId,gs.find(g=>g.name==='趙雲').inheritedTacticId);
 assert.equal(ts.filter(t=>t.name==='千軍一掃').length,1);
 for(const g of gs.filter(g=>g.rarity===2)){assert.match(g.kana,/^[ぁ-ん]+$/);assert.equal(g.introducedSeason,null);}
 assert.equal(gs.find(g=>g.name==='程秉').inheritedTacticId,null);
 assert.equal(ts.find(t=>t.name==='壮胆').activationRate,0.25);
});
test('画面用語はコストに統一',async()=>{const app=await readFile(new URL('../app.mjs',import.meta.url),'utf8');assert.doesNotMatch(app,/統御/);assert.match(app,/コスト/);});
