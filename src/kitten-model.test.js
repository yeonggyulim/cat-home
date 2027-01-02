import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const file=fs.readFileSync(new URL('../public/assets/kitten-full.glb',import.meta.url));
const jsonLength=file.readUInt32LE(12);
const gltf=JSON.parse(file.subarray(20,20+jsonLength));
const bin=file.subarray(20+jsonLength+8);
const component={5120:[1,'readInt8'],5121:[1,'readUInt8'],5122:[2,'readInt16LE'],5123:[2,'readUInt16LE'],5125:[4,'readUInt32LE'],5126:[4,'readFloatLE']};
function values(i,size){
 const a=gltf.accessors[i],[bytes,method]=component[a.componentType];
 const out=Array.from({length:a.count},()=>Array(size).fill(0));
 if(a.bufferView!==undefined){
  const v=gltf.bufferViews[a.bufferView],base=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||size*bytes;
  for(let n=0;n<a.count;n++)for(let k=0;k<size;k++)out[n][k]=bin[method](base+n*stride+k*bytes);
 }
 if(a.sparse){
  const si=a.sparse.indices,sv=a.sparse.values,[ib,im]=component[si.componentType];
  const io=(gltf.bufferViews[si.bufferView].byteOffset||0)+(si.byteOffset||0),vo=(gltf.bufferViews[sv.bufferView].byteOffset||0)+(sv.byteOffset||0);
  for(let n=0;n<a.sparse.count;n++){const idx=bin[im](io+n*ib);for(let k=0;k<size;k++)out[idx][k]=bin[method](vo+(n*size+k)*bytes)}
 }
 return out;
}
test('one continuous kitten body, eyes and whisker strands share the same complete skeleton',()=>{
 assert.equal(gltf.skins.length,1);
 const skinned=gltf.nodes.filter(n=>n.skin!==undefined);
 assert.equal(skinned.length,3);
 assert.ok(skinned.every(n=>n.skin===0));
 assert.ok(skinned.some(n=>n.name==='Kitten continuous coat'));
 assert.ok(skinned.some(n=>n.name==='Kitten eyes'));
 assert.equal(gltf.skins[0].joints.length,28);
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
   row.forEach((v,l)=>{if(v>0)assert.ok(j[k][l]>=0&&j[k][l]<28)});
  });
 }
});
test('sixteen actual skeletal clips include articulated locomotion and body care',()=>{
 assert.deepEqual(new Set(gltf.animations.map(a=>a.name)),new Set(['Idle','Walk','Trot','Run','Sit','Meow','Eat','Groom','Doze','Pet','LieDown','WakeUp','TurnLeft15','TurnRight15','TurnLeft30','TurnRight30']));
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

test('actual eyelid and eye deformation morphs plus articulated ears',()=>{
 const morphs=gltf.meshes.filter(m=>m.extras?.targetNames?.includes('Blink'));
 assert.equal(morphs.length,2);
 for(const m of morphs)for(const p of m.primitives){
  const target=p.targets[m.extras.targetNames.indexOf('Blink')];
  const delta=values(target.POSITION,3);
  assert.equal(delta.length,gltf.accessors[p.attributes.POSITION].count);
  assert.ok(delta.some(d=>d.some(v=>Math.abs(v)>.001)));
  assert.ok(delta.every(d=>d.every(Number.isFinite)));
 }
 const idle=gltf.animations.find(a=>a.name==='Idle');
 for(const n of ['Ear_L','Ear_R']){
  const index=gltf.nodes.findIndex(b=>b.name===n);
  const chan=idle.channels.find(c=>c.target.node===index&&c.target.path==='rotation');
  assert.ok(chan);
  const q=values(idle.samplers[chan.sampler].output,4);
  assert.ok(q.some(r=>Math.abs(r.reduce((sum,v,i)=>sum+v*q[0][i],0))<.99999));
 }
});
