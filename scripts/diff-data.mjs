import {readFile,writeFile} from 'node:fs/promises';
import {diffRecords} from '../pipeline/merge.mjs';
const [before,after,output]=process.argv.slice(2);
if(!before||!after)throw new Error('node scripts/diff-data.mjs BEFORE.json AFTER.json [REPORT.json]');
const parse=async path=>JSON.parse(await readFile(path,'utf8'));
const report=diffRecords(await parse(before),await parse(after));
const json=JSON.stringify(report,null,2)+'\n';if(output)await writeFile(output,json);else console.log(json);
if(report.removed.length)console.warn('武将の削除を検出。自動削除・自動公開せず確認する。');
