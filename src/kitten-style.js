import * as THREE from 'three';

const smooth = (a,b,x) => {const t=THREE.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const col = s => new THREE.Color(s);

/** The original rig is untouched. Geometry and materials are reshaped in its bind pose.
 * Hair is genuinely three-dimensional, bound to the same skeleton as the coat. */
export function styleKitten(root) {
  const canvas=document.createElement('canvas'); canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  const grad=ctx.createRadialGradient(128,128,62,128,128,126);
  grad.addColorStop(0,'#9d6a39');grad.addColorStop(.30,'#b58e4c');
  grad.addColorStop(.65,'#c2a76a');grad.addColorStop(.87,'#886632');grad.addColorStop(1,'#332e28');
  ctx.fillStyle='#332e28';ctx.fillRect(0,0,256,256);
  ctx.fillStyle=grad;ctx.beginPath();ctx.arc(128,128,124,0,Math.PI*2);ctx.fill();
  for(let k=0;k<190;k++){const a=k*Math.PI*2/190;ctx.strokeStyle=k%4===0?'#72502755':'#efcf8d55';ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(128+Math.cos(a)*69,128+Math.sin(a)*69);ctx.lineTo(128+Math.cos(a+.016)*119,128+Math.sin(a+.016)*119);ctx.stroke()}
  // Round, relaxed indoor pupils and a subtle softbox highlight.
  ctx.fillStyle='#161b1c';ctx.beginPath();ctx.ellipse(128,128,80,81,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#ffffffda';ctx.beginPath();ctx.ellipse(91,88,21,15,-.32,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#ffffff75';ctx.beginPath();ctx.ellipse(156,166,6,5,0,0,Math.PI*2);ctx.fill();
  const eyes=new THREE.CanvasTexture(canvas); eyes.colorSpace=THREE.SRGBColorSpace;eyes.flipY=false;
  const honey=col('#ce995d'),cream=col('#f4e8d2'),peach=col('#d9b08a');
  const furParts=[];
  root.traverse(o=>{
    if(!o.isSkinnedMesh)return;
    const g=o.geometry,p=g.attributes.position;
    if(!p)return;const name=o.material.name,c=g.attributes.color;
    for(let i=0;i<p.count;i++){
      const x0=p.getX(i),y0=p.getY(i),z0=p.getZ(i);
      let x=x0,y=y0,z=z0;
      // Consistent deformation across socket, nose, whisker and body vertices.
      const head=smooth(.127,.182,z0)*smooth(.16,.224,y0);
      const cheek=1-smooth(.265,.303,y0);
      x*=1+head*(.35+.16*cheek);
      y+=head*(y0-.250)*.16;
      // Shorter kitten muzzle, not a long wildcat snout.
      z-=head*Math.max(0,z0-.222)*.36;
      if(y0>.297&&z0>.139){y-=smooth(.297,.335,y0)*.013;x*=1-.09*smooth(.298,.333,y0)}
      const torso=(1-head)*smooth(-.19,-.09,z0);
      x*=1+.34*torso;
      // Slightly larger little paws and softer silhouette, retaining feet on floor.
      x+=(x0-Math.sign(x0)*.027)*.13*(1-smooth(.02,.065,y0))*(1-smooth(.065,.12,Math.abs(x0)));
      if(name==='Eye_Gold'){
        const cx=Math.sign(x0||1)*.0298,cy=.265;
        x=cx+(x-cx)*.91;
        y=cy+(y-cy)*1.38;
        z+=.0039;
      }
      p.setXYZ(i,x,y,z);
      if(name==='Fur'&&c){
        const chin=smooth(.185,.24,z0)*(1-smooth(.239,.263,y0));
        const blaze=smooth(.199,.23,z0)*(1-smooth(.009,.017,Math.abs(x0)))*smooth(.24,.259,y0)*(1-smooth(.28,.294,y0));
        const bib=smooth(.078,.142,z0)*(1-smooth(.178,.245,y0))*(1-smooth(.03,.06,Math.abs(x0)));
        const socks=1-smooth(.032,.057,y0);
        const belly=(1-smooth(.136,.19,y0))*smooth(-.13,-.08,z0)*(1-smooth(.04,.07,Math.abs(x0)));
        const whiten=Math.max(chin*.87,blaze*.65,bib*.93,socks*.96,belly*.58);
        const color=new THREE.Color(c.getX(i),c.getY(i),c.getZ(i));
        // Tone down the heavy dark tiger bands; keep the orange tabby pattern.
        const softened=color.lerp(honey,.61).lerp(peach,.09).lerp(cream,whiten);
        c.setXYZ(i,softened.r,softened.g,softened.b);
      }
    }
    p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
    if(name==='Fur'){
      if(c)c.needsUpdate=true;
      o.material.roughness=.92;
      if(o.material.normalScale)o.material.normalScale.set(.85,.85);
      furParts.push(o);
    } else if(name==='Eye_Gold') {o.material.map=eyes;o.material.roughness=.19;o.material.clearcoat=.48;o.material.needsUpdate=true;}
    else if(name==='Whisker'){o.material.color.set('#e8ddd0');o.material.roughness=.7}
  });
  for(const coat of furParts)addHair(coat);
}

function addHair(coat) {
  const g=coat.geometry,p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;
  if(!p||!n||!c||!si||!sw)return;
  const indices=g.index?.array;
  if(!indices)return;
  const count=Math.floor(indices.length/3),positions=[],colors=[],joints=[],weights=[];
  let seed=52139;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const q=new THREE.Vector3(),normal=new THREE.Vector3(),tangent=new THREE.Vector3(),along=new THREE.Vector3(),temp=new THREE.Vector3();
  const v=(i,a)=>new THREE.Vector3(a.getX(i),a.getY(i),a.getZ(i));
  const weightKeys=['getX','getY','getZ','getW'];
  const append=(point,co,idx)=>{positions.push(point.x,point.y,point.z);colors.push(co.r,co.g,co.b);for(const k of weightKeys){joints.push(si[k](idx));weights.push(sw[k](idx))}};
  // One fine tapered strand strip per sampled triangle. Weight to its nearest vertex,
  // which moves it with the original armature instead of billboarding it.
  for(let step=0;step<12500;step++){
    const tri=Math.floor(rand()*count)*3,ia=indices[tri],ib=indices[tri+1],ic=indices[tri+2];
    let a=rand(),b=rand();if(a+b>1){a=1-a;b=1-b}const d=1-a-b;
    q.copy(v(ia,p)).multiplyScalar(a).addScaledVector(v(ib,p),b).addScaledVector(v(ic,p),d);
    normal.copy(v(ia,n)).multiplyScalar(a).addScaledVector(v(ib,n),b).addScaledVector(v(ic,n),d).normalize();
    if(q.y<.020||!Number.isFinite(normal.x))continue;
    // No fur over the nose/eye openings. Longer at cheeks and the fluffy tail.
    if(q.z>.180&&q.y>.225&&q.y<.305&&normal.z>.14)continue;
    const head=smooth(.12,.18,q.z)*smooth(.195,.245,q.y);
    const length=(.0029+.0041*head+.0017*(1-smooth(-.2,-.1,q.z)))*(.65+.65*rand());
    tangent.set(rand()-.5,rand()-.5,rand()-.5).cross(normal).normalize();
    if(tangent.lengthSq()<.5)continue;
    along.copy(normal).multiplyScalar(.78).addScaledVector(tangent,.27).addScaledVector(temp.set(0,-.42,-.22),.5).normalize().multiplyScalar(length);
    const width=.00026+.00030*rand(),idx=a>b&&a>d?ia:b>d?ib:ic;
    const color=new THREE.Color(c.getX(ia)*a+c.getX(ib)*b+c.getX(ic)*d,c.getY(ia)*a+c.getY(ib)*b+c.getY(ic)*d,c.getZ(ia)*a+c.getZ(ib)*b+c.getZ(ic)*d);
    color.multiplyScalar(.92+.14*rand());
    const base=q.clone().addScaledVector(normal,-.00055);
    const tip=q.clone().add(along);
    append(base.clone().addScaledVector(tangent,-width),color,idx);
    append(base.clone().addScaledVector(tangent,width),color,idx);
    append(tip,color.clone().lerp(new THREE.Color('#eed5b0'),.035),idx);
  }
  const hairGeometry=new THREE.BufferGeometry();
  hairGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  hairGeometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  hairGeometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(joints,4));
  hairGeometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  hairGeometry.computeVertexNormals();hairGeometry.computeBoundingSphere();
  const hair=new THREE.SkinnedMesh(hairGeometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,side:THREE.DoubleSide}));
  hair.name='Kitten real 3D coat fibers';
  hair.position.copy(coat.position);hair.rotation.copy(coat.rotation);hair.scale.copy(coat.scale);
  hair.bind(coat.skeleton,coat.bindMatrix);hair.bindMode=coat.bindMode;hair.frustumCulled=false;
  coat.parent.add(hair);
}
