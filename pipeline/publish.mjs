import {portraitReviews} from '../data/portrait-reviews.mjs';
import {approvedPortrait} from '../portraits.mjs';
import assert from 'node:assert/strict';
import {validateData} from '../core.mjs';
import {calculated} from '../scripts/baseline.mjs';

const pick=(row,fields)=>Object.fromEntries(fields.split(' ').filter(k=>Object.hasOwn(row,k)).map(k=>[k,row[k]]));
function general(g){
  const item=pick(g,'id name kana kanaStatus kanaParts kanaAliases variant rarity faction cost playerUsable base growth reportedLevels aptitudes inherentTacticId inheritedTacticId inheritanceStatus introducedSeason sources checkedOn');
  item.publicNotes=g.notes.filter(n=>n.includes('参考値')||n.includes('登場時は群')||n.includes('名鑑対象外'));
  item.inGallery=!!g.capture;
  item.evidence={};
  for(const [path,e] of Object.entries(g.fieldEvidence)){
    if(!e.selectedSource)continue;
    (item.evidence[e.selectedSource]??=[]).push(path);
  }
  return item;
}
function tactic(t){
  const item=pick(t,'id name kana kanaStatus type rank target activationRate activationConditions effectCategory description applicableTroops acquisition sources checkedOn playerUsable');
  if(!t.detailCapture)item.publicNote=t.verification;
  item.levelEffects=pick(t.levelEffects,'endpoints interpolation fixedRanges');
  return item;
}
export function project({generals,tactics,sources,meta,roster,events}){
  const data={
    events:events.map(e=>pick(e,'id name year month tacticId consumes allOf sourceId checkedOn')),
    generals:generals.map(g=>{
      const row=general(g),portrait=portraitReviews[g.id];
      if(approvedPortrait(portrait)&&portrait.generalId===g.id)row.portrait=portrait.path;
      return row;
    }),tactics:tactics.map(tactic),
    sources:sources.map(s=>pick(s,'id kind title url checkedOn publishedOrUpdatedOn')),
    roster:roster.map(r=>pick(r,'name rarity')),
    meta:pick(meta,'version checkedOn chartMaximum region status')
  };
  data.meta.formula=pick(meta.formula,'expression rounding status sources');
  data.meta.coverageMetrics=pick(meta.coverageMetrics,'pending resolved decisions');
  assert.deepEqual(validateData(data.generals,data.tactics,data.sources),[]);
  assert.deepEqual(calculated(data.generals,data.tactics),calculated(generals,tactics));
  assert.equal(new Set(data.sources.map(s=>s.id)).size,sources.length);
  const body=JSON.stringify(data);
  assert(!/libfile_|github_pat_|ghp_[a-zA-Z0-9]{20}|screen-\d{8}-|BEGIN PRIVATE KEY|[A-Z]:\\\\Users\\\\/.test(body));
  return body+'\n';
}
