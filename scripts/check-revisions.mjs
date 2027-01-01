import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {read} from './baseline.mjs';

const previous=process.argv[2];
assert.match(previous??'',/^[a-f0-9]{40}$/);
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'});
const file='master/revisions.json';
const current=read('../master/revisions');
const old=git('ls-tree','--name-only',previous,'--',file).trim()
  ?JSON.parse(git('show',previous+':'+file)):[];
assert.deepEqual(current.slice(0,old.length),old,'改訂履歴は削除・改変せず追記してください');
for(const revision of current.slice(old.length)){
  for(const c of revision.changes)console.log(revision.id,c.collection,c.id,c.field??'add');
}
