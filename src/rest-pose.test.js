import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Matrix4,Quaternion,Vector3} from 'three';
const file=fs.readFileSync(new URL('../public/assets/kitten-full.glb',import.meta.url)),len=file.readUInt32LE(12),gltf=JSON.parse(file.subarray(20,20+len)),bin=file.subarray(20+len+8);
const comps={5121:[1,'readUInt8'],5123:[2,'readUInt16LE'],5126:[4,'readFloatLE']};
function values(i,size){
 const a=gltf.accessors[i],[bytes,method]=comps[a.componentType],v=gltf.bufferViews[a.bufferView],off=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||size*bytes;
 return Array.from({length:a.count},(_,n)=>Array.from({length:size},(_,k)=>bin[method](off+n*stride+k*bytes)));
}
const nodes=gltf.nodes,parent=[],skin=gltf.skins[0],inv=values(skin.inverseBindMatrices,16).map(x=>new Matrix4().fromArray(x));
nodes.forEach((n,i)=>n.children?.forEach(c=>parent[c]=i));
const coat=gltf.meshes[nodes.find(n=>n.name==='Kitten continuous coat').mesh].primitives[0],positions=values(coat.attributes.POSITION,3),weights=values(coat.attributes.WEIGHTS_0,4),joints=values(coat.attributes.JOINTS_0,4);
const v3=(x,d=[0,0,0])=>new Vector3(...(x||d));
const ids=Object.fromEntries(nodes.map((n,i)=>[n.name,i]));
function animation(name){
 const a=gltf.animations.find(x=>x.name===name),tracks=new Map();
 for(const c of a.channels){if(c.target.path==='weights')continue;const s=a.samplers[c.sampler];tracks.set(c.target.node+':'+c.target.path,{t:values(s.input,1).map(x=>x[0]),v:values(s.output,c.target.path==='rotation'?4:3)})}
 const end=Math.max(...Array.from(tracks.values()).map(x=>x.t.at(-1)));
 function pose(phase){
  function val(i,key){const s=tracks.get(i+':'+key);if(!s)return nodes[i][key];const time=phase*end,j=s.t.findIndex(x=>x>time);if(j<0)return s.v.at(-1);if(j===0)return s.v[0];const f=(time-s.t[j-1])/(s.t[j]-s.t[j-1]);return key==='rotation'?new Quaternion(...s.v[j-1]).slerp(new Quaternion(...s.v[j]),f).toArray():s.v[j-1].map((x,k)=>x+(s.v[j][k]-x)*f);}
  const mats=[];
  function world(i){if(mats[i])return mats[i];const m=new Matrix4().compose(v3(val(i,'translation')),new Quaternion(...(val(i,'rotation')||[0,0,0,1])),v3(val(i,'scale'),[1,1,1]));return mats[i]=parent[i]===undefined?m:world(parent[i]).clone().multiply(m);}
  const transforms=skin.joints.map((i,k)=>world(i).clone().multiply(inv[k]));
  let low=Infinity,high=-Infinity;
  for(let i=0;i<positions.length;i++){const p=new Vector3(...positions[i]),q=new Vector3();for(let k=0;k<4;k++)if(weights[i][k]>0)q.addScaledVector(p.clone().applyMatrix4(transforms[joints[i][k]]),weights[i][k]);low=Math.min(low,q.y);high=Math.max(high,q.y)}
  const bone=n=>new Vector3().setFromMatrixPosition(world(ids[n]));
  return {low,high,head:bone('Head'),hip:bone('Hips'),chest:bone('Chest')};
 }
 return {pose,end};
}
test('settle and wake use continuous same-body poses, touching the floor throughout',()=>{
 const down=animation('LieDown'),up=animation('WakeUp'),doze=animation('Doze');
 const stand=down.pose(0),rest=down.pose(1);
 assert.ok(stand.head.y-rest.head.y>.07,'head lowers meaningfully');
 for(const n of ['head','chest','hip']){
  assert.ok(rest[n].distanceTo(doze.pose(0)[n])<.003,'settle→doze continuous '+n);
  assert.ok(doze.pose(0)[n].distanceTo(up.pose(0)[n])<.003,'doze→wake continuous '+n);
  assert.ok(up.pose(1)[n].distanceTo(stand[n])<.003,'wake→stand continuous '+n);
 }
 for(const a of [down,up,doze]){
  for(let i=0;i<=12;i++){const p=a.pose(i/12);assert.ok(p.low>-.004&&p.low<.012,'actual full skin ground gap '+p.low);assert.ok(Number.isFinite(p.high));}
 }
 console.log('Rest head drop mm',Math.round((stand.head.y-rest.head.y)*1.38*1000));
});
