import test from 'node:test';import assert from 'node:assert/strict';
import {walkable,segmentClear,route,SPOTS,TARGETS} from './navigation.js';
const all=[[-.12,.48],...SPOTS,...Object.values(TARGETS)];
test('every autonomous and interaction destination is inside safe floor',()=>all.forEach(p=>assert(walkable(p),String(p))));
test('all destination pairs have collision-free connected routes',()=>{for(const a of all)for(const b of all){const r=route(a,b);assert(r.length,`${a} -> ${b}`);assert.deepEqual(r.at(-1),b);let p=a;for(const step of r){assert(segmentClear(p,step),`${p} -> ${step}`);p=step}}});
test('detours around real measured furniture footprints',()=>{const a=[-1.6,.05],b=[-.6,1.2];assert(!walkable(a));assert.equal(route(a,b).length,0);const c=[1.6,.1],d=[.9,1.25];assert(!segmentClear(c,d));const path=route(c,d);assert(path.length>1);});
