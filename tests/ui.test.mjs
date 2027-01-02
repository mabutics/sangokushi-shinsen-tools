// DOM操作の統合テスト。実ブラウザの表示・レイアウト検証を代替するものではない。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
class Node {
  constructor(tag){this.tagName=tag;this.children=[];this.attributes={};this.dataset={};this.style={setProperty(){}};this.events={};this.hidden=false;this.classList={add:()=>{}};this._text='';}
  set textContent(v){this._text=String(v);this.children=[];}
  get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
  set value(v){this._value=v;}
  get value(){return this._value??this.children[0]?.value??'';}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this._text='';this.children=[...nodes];if(this.tagName==='select')delete this._value;}
  setAttribute(k,v){this.attributes[k]=String(v);}
  getAttribute(k){return this.attributes[k]??null;}
  removeAttribute(k){delete this.attributes[k];}
  addEventListener(k,fn){this.events[k]=fn;}
  prepend(...nodes){this.children.unshift(...nodes)}
  after(){}
  scrollIntoView(){}
}
test('画面ロジック：読込、検索ゼロ、比較、レベル、ランキング遷移、再試行',async()=>{
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8'),nodes={};
  for(const m of html.matchAll(/<([a-z]+)[^>]*\bid="([^"]+)"[^>]*>/g)){nodes[m[2]]=new Node(m[1]);const value=m[0].match(/value="([^"]*)"/);if(value)nodes[m[2]].value=value[1];if(m[0].includes(' hidden'))nodes[m[2]].hidden=true;}
  nodes['skill-filters'].elements={namedItem:()=>new Node('select')};
  const buttons=['dictionary','compare','ranking','quality'].map(view=>{const n=new Node('button');n.dataset.view=view;return n;});
  const document={getElementById:id=>nodes[id],createElement:tag=>new Node(tag),createElementNS:(_,tag)=>new Node(tag),createTextNode:text=>{const n=new Node('text');n.textContent=text;return n;},querySelectorAll:()=>buttons};
  const people=JSON.parse(await readFile(new URL('../data/generals.json',import.meta.url),'utf8')).filter(g=>g.playerUsable).length;
  let fail=false;
  globalThis.document=document;
  globalThis.fetch=async url=>{if(fail)throw new Error('test network failure');return {ok:true,json:async()=>JSON.parse(await readFile(url,'utf8'))};};
  const settle=async()=>{for(let i=0;i<100;i++){await new Promise(r=>setTimeout(r,1));if(!nodes.workspace.hidden||!nodes.error.hidden)return;}throw new Error('load did not finish');};
  try{
    await import('../app.mjs');await settle();
    assert.equal(nodes.workspace.hidden,false);assert.ok(nodes.detail.textContent.includes(nodes['general-list'].children[0].children[1].children[0].textContent));assert.equal(nodes['general-list'].children.length,people);
    nodes.query.value='不存在';nodes.query.events.input();assert.match(nodes.detail.textContent,/一致する武将がいません/);
    nodes.reset.events.click();assert.equal(nodes['general-list'].children.length,people);
    buttons[1].events.click();assert.equal(nodes.compare.hidden,false);assert.match(nodes.comparison.textContent,/曹操 × 諸葛亮/);
    nodes.level.value='1';nodes.level.events.input();assert.match(nodes.comparison.textContent,/72.00/);
    nodes.level.value='51';nodes.level.events.input();assert.equal(nodes.level.attributes['aria-invalid'],'true');assert.match(nodes['level-error'].textContent,/1～50/);
    nodes.level.value='50';nodes.level.events.input();assert.equal(nodes.level.attributes['aria-invalid'],undefined);
    buttons[2].events.click();assert.equal(nodes['ranking-body'].children.length,people);assert.match(nodes['ranking-body'].children[0].textContent,/呂布/);
    nodes['ranking-key'].value='growth:intelligence';nodes['ranking-key'].events.change();assert.match(nodes['ranking-body'].children[0].textContent,/諸葛亮/);
    nodes.faction.value='魏';nodes.faction.events.change();assert.ok(nodes['ranking-body'].children.length>7);
    nodes['ranking-body'].children[0].children[5].children[0].events.click();assert.match(nodes['pair-label'].textContent,/司馬懿/);assert.equal(nodes.faction.value,'魏');
    buttons[3].events.click();assert.equal(nodes.quality.hidden,false);assert.match(nodes['quality-content'].textContent,/未収録 0人/);
    fail=true;await nodes.retry.events.click();assert.equal(nodes.error.hidden,false);assert.match(nodes['error-text'].textContent,/test network failure/);
    fail=false;await nodes.retry.events.click();assert.equal(nodes.error.hidden,true);assert.equal(nodes.workspace.hidden,false);
  }finally{delete globalThis.document;delete globalThis.fetch;}
});
