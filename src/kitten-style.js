import * as THREE from 'three';

const smooth = (a,b,x) => {const t=THREE.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};

// Preserve the original skinned mesh and joint animation. Remodel only the bind-pose
// geometry, vertex colors and iris material, so all six authored clips still work.
export function styleKitten(root) {
 const eyeCanvas=document.createElement('canvas');eyeCanvas.width=eyeCanvas.height=256;
 const ctx=eyeCanvas.getContext('2d'), c=128;
 const gradient=ctx.createRadialGradient(c,c,20,c,c,125);
 gradient.addColorStop(0,'#8a6748');gradient.addColorStop(.55,'#ad9560');gradient.addColorStop(.72,'#c2af77');gradient.addColorStop(.91,'#998958');gradient.addColorStop(1,'#493e2d');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256);
 for(let k=0;k<160;k++){let a=k*Math.PI*2/160;ctx.strokeStyle=k%3===0?'rgba(100,70,37,.23)':'rgba(245,228,174,.22)';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(c+Math.cos(a)*75,c+Math.sin(a)*75);ctx.lineTo(c+Math.cos(a+.015)*119,c+Math.sin(a+.015)*119);ctx.stroke()}
 ctx.fillStyle='#191717';ctx.beginPath();ctx.ellipse(c,c,75,82,0,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='#40362a';ctx.lineWidth=12;ctx.beginPath();ctx.arc(c,c,121,0,Math.PI*2);ctx.stroke();
 const eyes=new THREE.CanvasTexture(eyeCanvas);eyes.colorSpace=THREE.SRGBColorSpace;eyes.flipY=false;
 root.traverse(o=>{
  if(!o.isMesh)return;
  const g=o.geometry, p=g.attributes.position; if(!p)return;
  const name=o.material.name;
  for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const face=smooth(.115,.18,z)*smooth(.15,.22,y);
   // Round cheeks, short muzzle, a wider forehead, compact softly rounded ears.
   const cheek=1-smooth(.257,.30,y);
   x*=1+face*(.37+.20*cheek);
   y+=face*(y-.248)*.12;
   z+=face*(z-.18)*.06;
   z-=face*Math.max(0,z-.222)*.38;
   if(y>.295 && z>.14){y-=smooth(.295,.329,y)*.015; x*=1-.12*smooth(.295,.33,y)}
   if(name==='Eye_Gold'){
      const sign=Math.sign(x)||1, cx=sign*.0365;
      x=cx+(x-cx)*1.15;
      y=.262+(y-.262)*1.25;
      z=.22+(z-.22)*1.06;
   }
   // Less skinny torso and legs.
   const body=(1-face)*smooth(-.16,-.09,z);
   x*=1+.17*body;
   p.setXYZ(i,x,y,z);
  }
  p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  if(name==='Fur'){
    const colors=g.attributes.color;
    if(colors){for(let i=0;i<colors.count;i++){
      const y=p.getY(i),z=p.getZ(i),x=Math.abs(p.getX(i));
      const chin=smooth(.14,.23,z)*(1-smooth(.238,.263,y));
      const bib=smooth(.07,.16,z)*(1-smooth(.19,.245,y))*(1-smooth(.035,.065,x));
      const socks=(1-smooth(.025,.085,y))*.65;
      const cream=Math.max(chin*.8,bib*.66,socks);
      const r=colors.getX(i),gr=colors.getY(i),b=colors.getZ(i);
      const base=new THREE.Color(r,gr,b).lerp(new THREE.Color('#d2a777'),.25).lerp(new THREE.Color('#e8dcc3'),cream);
      colors.setXYZ(i,base.r,base.g,base.b);
    }colors.needsUpdate=true}
    o.material.roughness=.92; if(o.material.normalScale)o.material.normalScale.set(.45,.45);
  } else if(name==='Eye_Gold'){o.material.map=eyes;o.material.roughness=.25;o.material.clearcoat=.65;o.material.needsUpdate=true;}
 });
}
