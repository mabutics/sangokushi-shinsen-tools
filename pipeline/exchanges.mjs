import assert from 'node:assert/strict';
import {read} from '../scripts/baseline.mjs';

export function validateEvents(events,{generals,tactics,sources}){
  const rewards=tactics.filter(t=>t.acquisition==='event').map(t=>t.id);
  assert.deepEqual(events.map(e=>e.tacticId).sort(),rewards.sort(),'事件と戦法の対応');
  assert.equal(new Set(events.map(e=>e.id)).size,events.length);
  assert.equal(new Set(events.map(e=>JSON.stringify([e.name,e.year,e.month]))).size,events.length);
  const ids=new Set(generals.map(g=>g.id));
  for(const e of events){
    assert(/^jp-event-\d+$/.test(e.id)&&e.name.trim()&&Number.isInteger(e.year)&&e.year>0);
    assert(e.month===null||(Number.isInteger(e.month)&&e.month>=1&&e.month<=12));
    assert(typeof e.consumes==='boolean'&&e.status==='game-screen');
    assert(sources.some(s=>s.id===e.sourceId)&&Number.isFinite(e.second)&&e.second>=0);
    assert(/^\d{4}-\d\d-\d\d$/.test(e.checkedOn));
    assert(Array.isArray(e.allOf)&&e.allOf.length);
    const seen=new Set();
    for(const c of e.allOf){
      assert(Number.isSafeInteger(c.count)&&c.count>0);
      if(Object.hasOwn(c,'generalIds')){
        assert.deepEqual(Object.keys(c).sort(),['count','generalIds']);
        assert(Array.isArray(c.generalIds)&&c.generalIds.length);
        for(const id of c.generalIds){
          assert(ids.has(id)&&!seen.has(id),'武将ID不正・重複 '+id);
          seen.add(id);
        }
      }else{
        assert.deepEqual(Object.keys(c).sort(),['count','faction','rarity']);
        assert(generals.some(g=>g.faction===c.faction&&g.rarity===c.rarity));
        const key=c.faction+c.rarity;
        assert(!seen.has(key));
        seen.add(key);
      }
    }
  }
}
export function attachEvents(db){
  db.sources.push({id:'jp-event-map-20270102',title:'日本版・事件年表と交換欄（提供動画）',kind:'private-game',url:null,checkedOn:'2027-01-02'});
  db.events=read('../master/events');
  validateEvents(db.events,db);
}
