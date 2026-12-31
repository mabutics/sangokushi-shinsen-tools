// 許可した静的一覧だけを扱う小さなHTML表パーサー。本文/画像/スクリプトを取り込まない。
const entities={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
export function text(html){
 return html.replace(/<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>/gi,'').replace(/<[^>]*>/g,'').replace(/&#(x[0-9a-f]+|\d+);/gi,(_,n)=>String.fromCodePoint(n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):Number(n))).replace(/&([a-z]+);/gi,(m,n)=>entities[n]??m).replace(/\s+/g,' ').trim();
}
export function tables(html){
 return [...html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)].map(t=>[...t[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(r=>[...r[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(c=>text(c[1]))).filter(r=>r.length)).filter(t=>t.length);
}
function num(s){
 if(s===undefined||s===''||/^(?:—|－|-|未確認|不明)$/.test(s))return null;
 if(!/^\d+(?:\.\d+)?$/.test(s))throw new Error('数値セル不正: '+s);
 return Number(s);
}
const statLabels=['武力','知力','統率','速度','政治','魅力'];
export function extract(html,source){
 const ts=tables(html);
 if(source.format==='navi4'||source.format==='navi5'){
  const count=source.format==='navi4'?6:4,statColumn=source.format==='navi4'?3:2,offset=source.format==='navi4'?1:0;
  const mapped=new Map(),seen=new Set();
  for(const table of ts){
   const stat=statLabels.indexOf(table[0][statColumn]);if(stat<0||stat>=count||table[0][statColumn+1]!=='伸び')continue;
   if(seen.has(stat))throw new Error('同一能力の表が複数ある');seen.add(stat);
   const local=new Set();
   for(const row of table.slice(1)){if(row.length!==statColumn+3)throw new Error('能力表の列数変更');const name=row[1];if(!name||local.has(name))throw new Error('能力表の名前欠損/重複');local.add(name);let record=mapped.get(name);if(!record){record={kana:offset?row[2]:null,base:Array(count).fill(null),growth:Array(count).fill(null),seen:0};mapped.set(name,record);}record.base[stat]=num(row[statColumn]);record.growth[stat]=num(row[statColumn+1]);num(row[statColumn+2]);record.seen++;}
  }
  if(seen.size!==count)throw new Error('必要な能力表が見つからない');
  const result=[...mapped].map(([name,r])=>{if(r.seen!==count)throw new Error('能力表間の名簿不一致: '+name);return offset?[name,r.kana,r.base,r.growth]:[name,r.base,r.growth];});
  if(result.length<source.minRows)throw new Error('能力表の件数が基準未満');return result;
 }
 if(source.format==='wiki'){
  const matches=ts.filter(t=>t[0].join('')==='武将名勢力コスト騎兵盾兵弓兵槍兵兵器武力知力統率速度政治魅力');
  if(matches.length!==1)throw new Error('Wiki一覧のヘッダー/表構造変更');
  const rows=matches[0].slice(1).map(c=>{if(c.length!==14)throw new Error('Wiki一覧の列数変更');return[c[0].replace(/^▌/,''),c[1]||null,num(c[2]),c.slice(3,8).map(v=>v.match(/[SABC]/)?.[0]??'?').join(''),c.slice(8).map(num)];});
  if(rows.length<source.minRows)throw new Error('Wiki一覧の件数が基準未満');return rows;
 }
 throw new Error('未対応の取得形式。個別にレビューする: '+source.format);
}
