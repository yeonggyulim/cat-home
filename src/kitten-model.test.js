import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const file=fs.readFileSync(new URL('../public/assets/kitten-full.glb',import.meta.url));
const jsonLength=file.readUInt32LE(12);
const gltf=JSON.parse(file.subarray(20,20+jsonLength));
const bin=file.subarray(20+jsonLength+8);
const component={5120:[1,'readInt8'],5121:[1,'readUInt8'],5122:[2,'readInt16LE'],5123:[2,'readUInt16LE'],5125:[4,'readUInt32LE'],5126:[4,'readFloatLE']};
function values(i,size){const a=gltf.accessors[i],v=gltf.bufferViews[a.bufferView],[bytes,method]=component[a.componentType];const base=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||size*bytes;return Array.from({length:a.count},(_,n)=>Array.from({length:size},(_,k)=>bin[method](base+n*stride+k*bytes)))}
test('one continuous kitten body and eye mesh share the same complete skeleton',()=>{
 assert.equal(gltf.skins.length,1);
 const skinned=gltf.nodes.filter(n=>n.skin!==undefined);
 assert.equal(skinned.length,2);
 assert.ok(skinned.every(n=>n.skin===0));
 assert.ok(skinned.some(n=>n.name==='Kitten continuous coat'));
 assert.ok(skinned.some(n=>n.name==='Kitten eyes'));
 assert.equal(gltf.skins[0].joints.length,26);
 assert.ok(gltf.nodes.some(n=>n.name==='Head'));
 assert.ok(!gltf.nodes.some(n=>n.name?.includes('Sculpted kitten head')));
});
test('all skin weights and joint references are valid, normalized and finite',()=>{
 for(const m of gltf.meshes)for(const p of m.primitives){
  const w=values(p.attributes.WEIGHTS_0,4),j=values(p.attributes.JOINTS_0,4);
  assert.equal(w.length,j.length);
  w.forEach((row,k)=>{
   assert.ok(row.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
   assert.ok(Math.abs(row.reduce((a,b)=>a+b,0)-1)<.001);
   row.forEach((v,l)=>{if(v>0)assert.ok(j[k][l]>=0&&j[k][l]<26)});
  });
 }
});
test('ten actual skeletal clips include articulated locomotion and body care',()=>{
 assert.deepEqual(new Set(gltf.animations.map(a=>a.name)),new Set(['Idle','Walk','Trot','Run','Sit','Meow','Eat','Groom','Doze','Pet']));
 for(const name of ['Walk','Trot','Run']){
  const a=gltf.animations.find(a=>a.name===name);
  for(const limb of ['Front_Upper_L','Front_Upper_R','Hind_Upper_L','Hind_Upper_R']){
   const index=gltf.nodes.findIndex(n=>n.name===limb);
   const chan=a.channels.find(c=>c.target.node===index&&c.target.path==='rotation');
   assert.ok(chan,`${name} ${limb}`);
   const q=values(a.samplers[chan.sampler].output,4);
   assert.ok(q.some(r=>Math.abs(r.reduce((sum,v,i)=>sum+v*q[0][i],0))<.9999));
  }
 }
});
