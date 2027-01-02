// Sample the actual exported glTF hierarchy and weighted paw-pad vertices.
// Coordinates are in the same scale and forward direction as Three.js.
import fs from 'node:fs';
import {Matrix4,Quaternion,Vector3} from 'three';
import assert from 'node:assert/strict';
const profile=JSON.parse(fs.readFileSync(new URL('../src/gait-profile.json',import.meta.url)));
const old=process.argv.includes('--old');
const path=process.argv.find(x=>x.endsWith('.glb'))||new URL('../public/assets/kitten-full.glb',import.meta.url);
const file=fs.readFileSync(path),len=file.readUInt32LE(12),gltf=JSON.parse(file.subarray(20,20+len)),bin=file.subarray(20+len+8);
const components={5120:[1,'readInt8'],5121:[1,'readUInt8'],5122:[2,'readInt16LE'],5123:[2,'readUInt16LE'],5125:[4,'readUInt32LE'],5126:[4,'readFloatLE']};
function values(i,size){
 const a=gltf.accessors[i], [bytes,method]=components[a.componentType], v=gltf.bufferViews[a.bufferView],base=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||size*bytes;
 return Array.from({length:a.count},(_,n)=>Array.from({length:size},(_,k)=>bin[method](base+n*stride+k*bytes)));
}
const parent=[];gltf.nodes.forEach((n,i)=>n.children?.forEach(c=>parent[c]=i));
const nodes=gltf.nodes, ids=Object.fromEntries(nodes.map((n,i)=>[n.name,i]));
const skin=gltf.skins[0],inv=values(skin.inverseBindMatrices,16).map(x=>new Matrix4().fromArray(x));
const coat=gltf.meshes[nodes[ids['Kitten continuous coat']].mesh].primitives[0]; 
const positions=values(coat.attributes.POSITION,3),weights=values(coat.attributes.WEIGHTS_0,4),joints=values(coat.attributes.JOINTS_0,4);
const paws=Object.keys(profile.gaits.Walk.contacts);
// Pick lowest vertices strongly bound to the respective paw in the source mesh, not synthetic contact points.
const pads=Object.fromEntries(paws.map(n=>{
 const j=skin.joints.indexOf(ids[n]);
 const samples=positions.map((p,i)=>({p,i,w:weights[i].reduce((a,w,k)=>a+(joints[i][k]===j?w:0),0)})).filter(o=>o.w>.55).sort((a,b)=>a.p[1]-b.p[1]).slice(0,12);
 assert.ok(samples.length>=3,n+' pad vertex count');
 return [n,samples];
}));
const oldConfigs={Walk:{stance:.65,stride:2.10},Trot:{stance:.55,stride:2.75},Run:{stance:.55,stride:3.4}};
const oldContacts={Front_Paw_L:0,Front_Paw_R:.5,Hind_Paw_R:.75,Hind_Paw_L:.25};
const v3=(x,d=[0,0,0])=>new Vector3(...(x||d));
function motion(a){
 const lookup=new Map();
 for(const c of a.channels){
  if(c.target.path==='weights')continue;
  const s=a.samplers[c.sampler],t=values(s.input,1).map(x=>x[0]),v=values(s.output,c.target.path==='rotation'?4:3);
  lookup.set(c.target.node+':'+c.target.path,{t,v});
 }
 const start=Math.min(...Array.from(lookup.values()).map(o=>o.t[0])),end=Math.max(...Array.from(lookup.values()).map(o=>o.t.at(-1)));
 function val(i,key,time){
  const s=lookup.get(i+':'+key);if(!s)return nodes[i][key];
  const t=s.t,v=s.v;let j=t.findIndex(x=>x>time);
  if(j<0)return v.at(-1);if(j===0)return v[0];const f=(time-t[j-1])/(t[j]-t[j-1]);
  if(key==='rotation')return new Quaternion(...v[j-1]).slerp(new Quaternion(...v[j]),f).toArray();
  return v[j-1].map((x,k)=>x+(v[j][k]-x)*f);
 }
 function frame(phase){
  const time=start+(end-start)*phase,mats=[];
  function world(i){if(mats[i])return mats[i];const m=new Matrix4().compose(v3(val(i,'translation',time)),new Quaternion(...(val(i,'rotation',time)||[0,0,0,1])),v3(val(i,'scale',time),[1,1,1]));return mats[i]=parent[i]===undefined?m:world(parent[i]).clone().multiply(m);}
  const transforms=skin.joints.map((i,k)=>world(i).clone().multiply(inv[k]));
  const out={};
  for(const n of paws){
   const bone=new Vector3().setFromMatrixPosition(world(ids[n])).multiplyScalar(profile.modelScale);
   const pad=new Vector3();
   for(const s of pads[n]){
    const p=new Vector3(...s.p),q=new Vector3();
    for(let k=0;k<4;k++)if(weights[s.i][k]>0)q.addScaledVector(p.clone().applyMatrix4(transforms[joints[s.i][k]]),weights[s.i][k]);
    pad.add(q);
   }
   pad.multiplyScalar(profile.modelScale/pads[n].length);
   out[n]={bone,pad};
  }
  return out;
 }
 return {frame,start,end};
}
const result={};
for(const [name,cfg] of Object.entries(profile.gaits)){
 const c=old?{...oldConfigs[name],contacts:oldContacts}:cfg;
 const a=gltf.animations.find(x=>x.name===name),{frame,start,end}=motion(a),duration=end-start;
 const speed=old?({Walk:.13,Trot:.28,Run:.44}[name]):c.stride*profile.sourceUnit*profile.modelScale/(c.stance*end);
 const samples={};
 for(const n of paws){
  // Sample the entire mid-stance interval over a real cycle, with the root moved forwards.
  const pts=[], ys=[], zs=[];
  for(let i=0;i<=20;i++){
   const t=c.contacts[n]+c.stance*(.06+.88*i/20),f=frame(t%1)[n];
   const root=speed*duration*t;
   pts.push([f.pad.x,f.pad.y,f.pad.z+root]);zs.push(f.bone.z+root);ys.push(f.pad.y);
  }
  const span=arr=>Math.max(...arr)-Math.min(...arr);
  let low=Infinity,high=-Infinity;for(let i=0;i<=80;i++){const p=frame(i/80)[n].pad.y; low=Math.min(low,p);high=Math.max(high,p);}
  const midStance=frame((c.contacts[n]+c.stance*.5)%1)[n].pad.y;
  const midSwing=frame((c.contacts[n]+c.stance+(1-c.stance)*.5)%1)[n].pad.y;
  samples[n]={swingClearanceMm:Math.round((midSwing-midStance)*1000*10)/10,driftMm:Math.round(span(pts.map(p=>p[2]))*1000*10)/10,boneDriftMm:Math.round(span(zs)*1000*10)/10,verticalMm:Math.round(span(ys)*1000*10)/10,liftMm:Math.round((high-low)*1000*10)/10};
 }
 result[name]={duration:+duration.toFixed(4),start:+start.toFixed(4),nativeSpeed:+speed.toFixed(4),samples};
 if(!old&&!process.argv.includes('--measure')){
  assert.ok(Math.abs(duration-cfg.frames/profile.fps)<.002&&Math.abs(start)<.001,name+' animation duration');
  const times=Object.values(cfg.contacts);
  // Confirm configured phases with the actual sampled clearance below.
  if(name==='Walk')assert.equal(new Set(times).size,4);
  if(name==='Trot'){assert.equal(cfg.contacts.Front_Paw_L,cfg.contacts.Hind_Paw_R);assert.equal(cfg.contacts.Front_Paw_R,cfg.contacts.Hind_Paw_L);}
  if(name==='Run'){assert.equal(times.filter(t=>t<.2).length,2);assert.equal(times.filter(t=>t>.5).length,2);assert.ok(cfg.stance<.5);}
  for(const [n,m] of Object.entries(samples)){
   assert.ok(m.boneDriftMm<7,name+' '+n+' bone sliding '+JSON.stringify(m));
   assert.ok(m.driftMm<12,name+' '+n+' pad sliding '+JSON.stringify(m));
   assert.ok(m.verticalMm<12,name+' '+n+' pad height '+JSON.stringify(m));
   assert.ok(m.liftMm>15&&m.swingClearanceMm>15,name+' '+n+' swing lift '+JSON.stringify(m));
  }
 }
}
if(!process.argv.includes('--turns'))console.log(JSON.stringify(result,null,2));
if(process.argv.includes('--turns')){
 const turns=[];
 const rad=Math.PI/180, yaw=t=>t*t*(3-2*t);
 const liftOrder={Left:['Front_Paw_L','Hind_Paw_R','Front_Paw_R','Hind_Paw_L'],Right:['Front_Paw_R','Hind_Paw_L','Front_Paw_L','Hind_Paw_R']};
 const idle=motion(gltf.animations.find(a=>a.name==='Idle'));
 for(const dir of ['Left','Right'])for(const degrees of [15,30]){
   const name='Turn'+dir+degrees,a=gltf.animations.find(x=>x.name===name);
   const {frame}=motion(a),theta=(dir==='Left'?1:-1)*degrees*rad;
   const metrics={};
   for(const [i,paw] of liftOrder[dir].entries()){
     const start=i*.235,end=start+.295;
     const ranges=[ [0,Math.max(0,start-.035)], [Math.min(1,end+.035),1] ];
     let worst=0,base=0,height=0,low=Infinity,high=-Infinity;
     for(const [a,b] of ranges){
       if(b-a<.03)continue;
       const pts=[],old=[],ys=[];
       for(let j=0;j<=18;j++){
         const t=a+(b-a)*j/18;
         const world=frame(t)[paw].pad.clone().applyAxisAngle(new Vector3(0,1,0),theta*yaw(t));
         const before=idle.frame(0)[paw].pad.clone().applyAxisAngle(new Vector3(0,1,0),theta*yaw(t));
         pts.push(world);old.push(before);ys.push(world.y);
       }
       for(let j=0;j<pts.length;j++)for(let k=0;k<j;k++){
         worst=Math.max(worst,Math.hypot(pts[j].x-pts[k].x,pts[j].z-pts[k].z));
         base=Math.max(base,Math.hypot(old[j].x-old[k].x,old[j].z-old[k].z));
       }
       height=Math.max(height,Math.max(...ys)-Math.min(...ys));
     }
     for(let j=0;j<=60;j++){let p=frame(j/60)[paw].pad;low=Math.min(low,p.y);high=Math.max(high,p.y);}
     if(!process.argv.includes('--measure')){
       assert.ok(worst<.008,name+' '+paw+' weighted pad stationary drift');
       assert.ok(worst<base*.45,name+' '+paw+' improvement over idle rotation');
       assert.ok(height<.008,name+' '+paw+' stance height');
       assert.ok(high-low>.025,name+' '+paw+' lifted step');
     }
     metrics[paw]={stanceSlideMm:+(worst*1000).toFixed(1),oldSlideMm:+(base*1000).toFixed(1),stanceHeightVariationMm:+(height*1000).toFixed(1),liftMm:+((high-low)*1000).toFixed(1)};
   }
   turns.push({name,metrics});
 }
 console.log(JSON.stringify({turns},null,2));
}
