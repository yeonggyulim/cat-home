import * as THREE from 'three';

const smooth = (a,b,x) => {const t=THREE.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const col = s => new THREE.Color(s);

/** The original rig is untouched. Geometry and materials are reshaped in its bind pose.
 * The head is a separately sculpted 3D mesh bound to the head joint. Hair is genuinely three-dimensional, bound to the same skeleton as the coat. */
export function styleKitten(root) {
  const honey=col('#858589'),cream=col('#f5eadc'),peach=col('#bd9b7f');
  const furParts=[];
  root.traverse(o=>{
    if(!o.isSkinnedMesh)return;
    const g=o.geometry,p=g.attributes.position;
    if(!p)return;const name=o.material.name,c=g.attributes.color;
    // The CC0 sculpt replaces the old adult-tabby face entirely.
    if(['Eye_Gold','Nose_Pink','Whisker'].includes(name)){o.visible=false;return;}

    for(let i=0;i<p.count;i++){
      const x0=p.getX(i),y0=p.getY(i),z0=p.getZ(i);
      let x=x0,y=y0,z=z0;
      // A compact, round-cheeked kitten instead of the elongated adult tabby.
      // Scale in the binding pose, preserving the original skeletal animations.
      const head=smooth(.110,.176,z0)*smooth(.168,.228,y0);
      const cheek=(1-smooth(.260,.300,y0))*smooth(.203,.237,y0);
      const forehead=smooth(.263,.300,y0)*(1-smooth(.30,.33,y0));
      x*=1+head*(.23+.26*cheek+.13*forehead);
      y+=head*(y0-.246)*.31;
      // A slightly forward forehead and recessed muzzle make a rounded profile.
      z+=head*.012*forehead;
      z-=head*Math.max(0,z0-.218)*.49;
      const ear=smooth(.297,.328,y0)*smooth(.125,.169,z0);
      y-=.007*ear;x*=1-.09*ear;
      const torso=(1-head)*smooth(-.21,-.09,z0);
      x*=1+.48*torso;
      // Round little feet with a less lanky silhouette.
      const paw=(1-smooth(.023,.065,y0))*(1-smooth(.065,.12,Math.abs(x0)));
      x+=(x0-Math.sign(x0)*.027)*.25*paw;
      if(name==='Fur'){
        const core=smooth(.12,.17,z0)*smooth(.19,.23,y0);
        // Preserve a closed neck, collapsing the old head into the new head's interior.
        x*=1-.44*core;y=THREE.MathUtils.lerp(y,.237,.66*core);z=THREE.MathUtils.lerp(z,.181,.61*core);
      }
      p.setXYZ(i,x,y,z);
      if(name==='Fur'&&c){
        const chin=smooth(.185,.24,z0)*(1-smooth(.239,.263,y0));
        const blaze=smooth(.199,.23,z0)*(1-smooth(.009,.017,Math.abs(x0)))*smooth(.24,.259,y0)*(1-smooth(.28,.294,y0));
        const bib=smooth(.078,.142,z0)*(1-smooth(.178,.245,y0))*(1-smooth(.03,.06,Math.abs(x0)));
        const socks=1-smooth(.032,.057,y0);
        const belly=(1-smooth(.136,.19,y0))*smooth(-.13,-.08,z0)*(1-smooth(.04,.07,Math.abs(x0)));
        const muzzle=smooth(.203,.236,z0)*(1-smooth(.246,.267,y0));
        const whiten=Math.max(chin*.92,muzzle*.87,blaze*.74,bib*.98,socks*.99,belly*.76);
        const color=new THREE.Color(c.getX(i),c.getY(i),c.getZ(i));
        // Tone down the heavy dark tiger bands; keep the orange tabby pattern.
        const calico=.5+.5*Math.sin(x0*27+z0*35-y0*24+Math.sin(z0*52)*1.8);
        const softened=color.lerp(honey,.92).lerp(peach,smooth(.68,.95,calico)*.65).lerp(cream,whiten);
        c.setXYZ(i,softened.r,softened.g,softened.b);
      }
    }
    p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
    if(name==='Fur'){
      if(c)c.needsUpdate=true;
      o.material.roughness=.93;
      // Keep the artist's directional coat detail but soften dark adult-tabby stripes.
      const original=o.material.map;
      if(original?.image){
        const image=original.image,cv=document.createElement('canvas');cv.width=Math.min(image.width,1024);cv.height=Math.min(image.height,1024);
        const cx=cv.getContext('2d');cx.drawImage(image,0,0,cv.width,cv.height);
        cx.fillStyle='rgba(228,223,214,.82)';cx.fillRect(0,0,cv.width,cv.height);
        const map=new THREE.CanvasTexture(cv);map.colorSpace=THREE.SRGBColorSpace;map.flipY=original.flipY;map.wrapS=original.wrapS;map.wrapT=original.wrapT;o.material.map=map;
      }
      if(o.material.normalScale)o.material.normalScale.set(.70,.70);
      furParts.push(o);
    }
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
  for(let step=0;step<18000;step++){
    const tri=Math.floor(rand()*count)*3,ia=indices[tri],ib=indices[tri+1],ic=indices[tri+2];
    let a=rand(),b=rand();if(a+b>1){a=1-a;b=1-b}const d=1-a-b;
    q.copy(v(ia,p)).multiplyScalar(a).addScaledVector(v(ib,p),b).addScaledVector(v(ic,p),d);
    normal.copy(v(ia,n)).multiplyScalar(a).addScaledVector(v(ib,n),b).addScaledVector(v(ic,n),d).normalize();
    if(q.y<.020||!Number.isFinite(normal.x))continue;
    // No fur over the nose/eye openings. Longer at cheeks and the fluffy tail.
    if(q.z>.180&&q.y>.225&&q.y<.305&&normal.z>.14)continue;
    const head=smooth(.12,.18,q.z)*smooth(.195,.245,q.y);
    const length=(.0029+.0021*head+.0015*(1-smooth(-.2,-.1,q.z)))*(.68+.50*rand());
    tangent.set(rand()-.5,rand()-.5,rand()-.5).cross(normal).normalize();
    if(tangent.lengthSq()<.5)continue;
    along.copy(normal).multiplyScalar(.78).addScaledVector(tangent,.27).addScaledVector(temp.set(0,-.42,-.22),.5).normalize().multiplyScalar(length);
    const width=.00012+.00016*rand(),idx=a>b&&a>d?ia:b>d?ib:ic;
    const color=new THREE.Color(c.getX(ia)*a+c.getX(ib)*b+c.getX(ic)*d,c.getY(ia)*a+c.getY(ib)*b+c.getY(ic)*d,c.getZ(ia)*a+c.getZ(ib)*b+c.getZ(ic)*d);
    color.multiplyScalar(.98+.03*rand()).multiplyScalar(.80);
    const base=q.clone().addScaledVector(normal,-.00055);
    const tip=q.clone().add(along);
    append(base.clone().addScaledVector(tangent,-width),color,idx);
    append(base.clone().addScaledVector(tangent,width),color,idx);
    append(tip,color.clone().lerp(new THREE.Color('#d8c6b3'),.025),idx);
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
