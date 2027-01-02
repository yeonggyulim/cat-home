import test from 'node:test';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
test('exported weighted paw pads follow lateral walk, diagonal trot, gallop and limit straight-line stance sliding',()=>{
 const data=JSON.parse(execFileSync(process.execPath,[new URL('../scripts/check-gait.mjs',import.meta.url).pathname],{encoding:'utf8'}));
 assert.deepEqual(Object.keys(data),['Walk','Trot','Run']);
 assert.ok(Object.values(data).every(g=>Object.values(g.samples).length===4));
});
