import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {output} from '../scripts/audit.mjs';
test('武将監査の全件明細と集計が最新のマスターと一致',async()=>{
 const saved=await readFile(new URL('../DB_AUDIT.md',import.meta.url),'utf8');
 assert.equal(saved.replaceAll('\r\n','\n'),output,'node scripts/audit.mjs --write で再監査してください');
});
