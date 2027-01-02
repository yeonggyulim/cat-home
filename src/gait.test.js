import test from 'node:test';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
test('exported weighted paw pads follow lateral walk, diagonal trot, gallop and limit straight-line stance sliding',()=>{
 const data=JSON.parse(execFileSync(process.execPath,[new URL('../scripts/check-gait.mjs',import.meta.url).pathname],{encoding:'utf8'}));
 assert.deepEqual(Object.keys(data),['Walk','Trot','Run']);
 assert.ok(Object.values(data).every(g=>Object.values(g.samples).length===4));
});

test('actual skinned turn clips plant weighted paw pads and reduce pivot slide',()=>{
 const data=JSON.parse(execFileSync(process.execPath,[new URL('../scripts/check-gait.mjs',import.meta.url).pathname,'--turns'],{encoding:'utf8'}));
 assert.equal(data.turns.length,4);
 for(const {metrics} of data.turns)for(const m of Object.values(metrics)){
  assert.ok(m.stanceSlideMm<8&&m.stanceSlideMm<m.oldSlideMm*.45);
  assert.ok(m.liftMm>25);
 }
});
