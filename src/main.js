import * as THREE from 'three';
import {styleKitten} from './kitten-style.js';
import {route,walkable,SPOTS,TARGETS} from './navigation.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {load,save,refresh,status,level,action} from './state.js';
const $=id=>document.getElementById(id), host=$('world');
let state=load(), locked=false, runtime=null, bubbleTimer=0;
const display=(t)=>{$('bubble').textContent=t;clearTimeout(bubbleTimer);bubbleTimer=setTimeout(()=>{if(!locked)$('bubble').textContent=state.name+'가 편안하게 집에서 시간을 보내고 있어요.'},6500)};
function renderUI(){for(const [k,val] of [['h',state.h],['p',state.p],['b',state.b]]){$(k+'-val').textContent=Math.round(val);$(k+'-fill').style.width=val+'%'}$('catName').textContent=state.name;$('bondLabel').textContent='Lv. '+level(state)+' · '+status(state);$('day').textContent=(Math.floor(Math.max(0,Date.now()-state.started)/86400000)+1)+'일째';$('treats').textContent=state.treats+'회 남음';$('toys').textContent=state.toys+'회 남음';$('feed').disabled=!runtime||locked||state.treats<=0;$('play').disabled=!runtime||locked||state.toys<=0;$('call').disabled=!runtime||locked;$('cuddle').disabled=!runtime||locked;$('journal').replaceChildren(...state.journal.slice(0,3).map(n=>{const li=document.createElement('li'),span=document.createElement('span'),time=document.createElement('time');span.textContent=n.text;time.textContent=new Date(n.at).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'});li.append(span,time);return li}));save(state)}
function setLock(v){locked=v;renderUI()}
function interact(kind){if(locked||!runtime)return;state=refresh(state);const result=action(state,kind);state=result.s;display(result.text);renderUI();runtime.respond(result.motion)}
for(const k of ['call','feed','play','cuddle'])$(k).onclick=()=>interact(k);
$('settings').onclick=()=>{$('nameInput').value=state.name;$('nameDialog').showModal()};$('saveName').onclick=e=>{const n=$('nameInput').value.trim();if(!n){e.preventDefault();return}state.name=n;renderUI();display(n+'와 함께하는 집이에요.')};
$('camera').onclick=()=>runtime?.toggleView();
setInterval(()=>{state=refresh(state);renderUI()},60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){state=refresh(state);renderUI()}});
renderUI();display(state.name+'가 집을 둘러보고 있어요.');
function dayPhase(){const h=new Date().getHours();return h<6||h>=19?'밤':h<12?'오전':'오후'}
$('roomTime').textContent='거실 · '+dayPhase();
// The cat is always a fully rendered, skinned 3D mesh. Never replace it with a flat photo.
function unavailable(error){
 console.warn('3D rendering unavailable',error);
 runtime=null;host.replaceChildren();setLock(false);
 document.body.dataset.ready='unavailable';
 for(const id of ['feed','play','call','cuddle','camera'])$(id).disabled=true;
 $('roomTime').textContent='3D 연결 필요';$('loading').style.display='grid';$('loading').hidden=false;
 $('loading').replaceChildren();
 const note=document.createElement('div');note.className='webglNotice';
 const title=document.createElement('strong');title.textContent='3D 화면을 열 수 없어요';
 const message=document.createElement('p');message.textContent='고양이를 사진으로 대체하지 않아요. Safari 또는 Chrome에서 열고 다시 시도해 주세요.';
 const retry=document.createElement('button');retry.textContent='3D 다시 열기';retry.onclick=()=>location.reload();
 note.append(title,message,retry);$('loading').append(note);
}
$('viewHint').textContent='드래그하면 실제 3D 방을 둘러볼 수 있어요. 고양이를 눌러 쓰다듬어 보세요.';
$('roomTime').textContent='3D 거실 · '+dayPhase();
createWorld().catch(unavailable);
async function createWorld(){
 const scene=new THREE.Scene();scene.background=new THREE.Color('#dfc5a7');const cam=new THREE.PerspectiveCamera(42,host.clientWidth/host.clientHeight,.1,35);
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setSize(host.clientWidth,host.clientHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;host.append(renderer.domElement);renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();renderer.setAnimationLoop(null);unavailable(new Error('WebGL context lost'))},{once:true});
 const controls=new OrbitControls(cam,renderer.domElement);controls.enableDamping=true;controls.enablePan=false;controls.minDistance=.87;controls.maxDistance=5.5;controls.minPolarAngle=.35;controls.maxPolarAngle=1.38;controls.minAzimuthAngle=-.72;controls.maxAzimuthAngle=.95;cam.position.set(.74,.64,1.65);controls.target.set(0,.22,.34);controls.update();
 scene.add(new THREE.HemisphereLight(0xfff9f4,0xc4b9ae,2.15));const sun=new THREE.DirectionalLight(0xfff3e4,1.55);sun.position.set(-2.8,4.1,2.2);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.radius=4;Object.assign(sun.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.1,far:12});sun.shadow.bias=-.001;sun.shadow.normalBias=.025;scene.add(sun);const fill=new THREE.DirectionalLight(0xdfe8f5,.65);fill.position.set(1,2,-2);scene.add(fill);
 const mat=(col,roughness=.85)=>new THREE.MeshStandardMaterial({color:col,roughness});
 const wood=mat('#ab7954'), lightWood=mat('#cf9a68'), cream=mat('#eee0c8'), wall=mat('#f2e4ce'), white=mat('#fff4de'), green=mat('#85967b'), sage=mat('#739178'), pink=mat('#c78f7e'), dark=mat('#78583e');
 function box(w,h,d,x,y,z,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o}
 function cyl(rt,rb,h,x,y,z,m){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,32),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o}
 function oval(rx,ry,rz,x,y,z,m){const o=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),m);o.scale.set(rx,ry,rz);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o}
 box(4.6,.12,3.7,0,-.065,0,wood);
 for(let z=-1.76;z<=1.77;z+=.18){box(4.56,.009,.171,0,.002,z,mat(new THREE.Color('#c89162').lerp(new THREE.Color('#e1b582'),((Math.sin(z*13)+1)/2)*.6)));for(let x=-1.7;x<2.1;x+=1.16)box(.008,.009,.17,x+(Math.floor(z*6)%2)*.36,.008,z,dark)}
 box(4.6,2.4,.12,0,1.2,-1.85,wall);box(.12,2.4,3.7,-2.3,1.2,0,wall);box(4.6,.08,.05,0,.04,-1.77,white);box(.05,.08,3.7,-2.21,.04,0,white);
 // Cushioned sofa at the back, frame, seats and pillows
 box(1.6,.18,.62,.72,.23,-1.39,wood);box(1.62,.34,.19,.72,.48,-1.66,green);box(.14,.31,.65,-.12,.43,-1.38,green);box(.14,.31,.65,1.56,.43,-1.38,green);for(let x of [.32,1.1]){box(.72,.17,.52,x,.384,-1.36,green);box(.72,.32,.12,x,.58,-1.61,green)}const c=box(.34,.26,.16,1.08,.63,-1.49,cream);c.rotation.z=-.14;
 // Window with bright glass and a frame, daylight
 const glass=new THREE.MeshStandardMaterial({color:0xb8d5dc,roughness:.4,emissive:0x859daa,emissiveIntensity:.35});box(1.34,.86,.04,-1.22,1.56,-1.76,glass);for(const x of [-1.91,-1.22,-.53])box(.045,.92,.06,x,1.56,-1.72,white);for(const y of [1.11,1.56,2.01])box(1.41,.045,.06,-1.22,y,-1.72,white);
 // Rug, scratching tower and bed, food bowls
 oval(1.05,.016,.69,.3,.018,.05,mat('#d5bb8f'));oval(.94,.018,.60,.3,.021,.05,mat('#dfcaa6'));
 box(.66,.06,.55,-1.65,.06,-1.18,wood);cyl(.10,.1,.69,-1.65,.435,-1.18,mat('#b9a076'));box(.59,.09,.51,-1.65,.82,-1.18,cream);oval(.30,.065,.25,-1.65,.89,-1.18,pink);
 oval(.39,.10,.29,-1.58,.11,.75,pink);oval(.30,.062,.21,-1.58,.18,.75,cream);
 function bowl(x,z,col){cyl(.18,.135,.09,x,.057,z,mat(col,.5));cyl(.145,.145,.009,x,.107,z,dark)}
 bowl(1.62,.78,'#b7c6bb');bowl(1.62,1.21,'#d8b18a');oval(.13,.009,.13,1.62,.114,1.21,mat('#93b6c2',.28));
 const treats=new THREE.Group();scene.add(treats);const kibbleMat=mat('#75462b');
 for(let i=0;i<6;i++){const piece=new THREE.Mesh(new THREE.DodecahedronGeometry(.020,0),kibbleMat);piece.position.set(1.49+(i%3)*.038,.118,.75+Math.floor(i/3)*.054);piece.rotation.set(i*.87,i*.62,i*.31);piece.castShadow=true;treats.add(piece)}treats.visible=false;
 // Small table and plant by the side wall
 box(.65,.07,.5,-1.95,.53,-.25,lightWood);for(let x of [-2.2,-1.7])for(let z of [-.43,-.07])box(.045,.5,.045,x,.26,z,wood);
 cyl(.14,.11,.2,-1.95,.665,-.25,mat('#bb7952'));for(let i=0;i<8;i++){const a=i*2.39;const l=oval(.07,.025,.19,-1.95+Math.cos(a)*.13,.87+(i%3)*.06,-.25+Math.sin(a)*.13,sage);l.rotation.set(.65,a,.3)}
 box(.44,.52,.04,.57,1.61,-1.76,wood);box(.36,.44,.05,.57,1.61,-1.73,white);oval(.095,.13,.016,.57,1.62,-1.69,green);
 // actual rigged cat, authored walk/run/idle/sit/meow clips
 const gltf=await new GLTFLoader().loadAsync(import.meta.env.BASE_URL+'assets/kitten.glb');
 const headGltf=await new GLTFLoader().loadAsync(import.meta.env.BASE_URL+'assets/kitten-head.glb');
 const cat=new THREE.Group(),body=gltf.scene;styleKitten(body);headGltf.scene.position.set(0,-.009,-.016);body.add(headGltf.scene);body.updateMatrixWorld(true);body.getObjectByName('Head').attach(headGltf.scene);headGltf.scene.name='Sculpted kitten head';body.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}});body.scale.set(1.55,1.40,1.55);cat.add(body);scene.add(cat);cat.position.set(-.12,.035,.48);cat.rotation.y=.25;
 const mixer=new THREE.AnimationMixer(body);const clips=Object.fromEntries(gltf.animations.map(a=>[a.name,mixer.clipAction(a)]));let cur='Idle';clips[cur].play();
 function anim(name,rate=1){if(!clips[name])name='Idle';if(name!==cur){const before=clips[cur],next=clips[name];next.reset().play();before.crossFadeTo(next,.25,false);cur=name}clips[cur].setEffectiveTimeScale(rate)}
 const bones=Object.fromEntries(['Neck1','Neck2','Head','Jaw','Ear_L','Ear_R','Chest','Spine'].map(n=>[n,body.getObjectByName(n)]));
 const savedPose=new Map(),offsetQ=new THREE.Quaternion(),offsetEuler=new THREE.Euler();
 function clearOffsets(){for(const [bone,q] of savedPose)bone.quaternion.copy(q);savedPose.clear()}
 function offset(name,x=0,y=0,z=0){const bone=bones[name];if(!bone)return;if(!savedPose.has(bone))savedPose.set(bone,bone.quaternion.clone());bone.quaternion.multiply(offsetQ.setFromEuler(offsetEuler.set(x,y,z)))}
 const smooth=t=>{t=THREE.MathUtils.clamp(t,0,1);return t*t*(3-2*t)};
 const ease=(x,a,b)=>smooth((x-a)/(b-a));
 const ball=oval(.055,.055,.055,.6,.09,.2,pink);ball.visible=false;
 // A ring around the real ball makes its rolling direction readable.
 const stripe=new THREE.Mesh(new THREE.TorusGeometry(.054,.006,6,18),mat('#f6e1d2'));stripe.rotation.x=Math.PI/2;ball.add(stripe);stripe.scale.setScalar(1/.055);
 let dest=null,legs=[],after=null,travelSpeed=.43,velocity=0,timer=0,phaseStart=0,mode='idle',idleUntil=4,close=false,worldTime=0,angle=.25,viewTarget=null;
 let face=null,faceDone=null,ballPath=[],playSteps=0,groomSide=1,lastIdle=null,actionCamera=false;
 function pos(){return [cat.position.x,cat.position.z]}
 function notice(t){display(state.name+t)}
 function clearTravel(){dest=null;legs=[];after=null;face=null;faceDone=null;velocity=0;ballPath=[]}
 function phase(next,sec,clip){mode=next;phaseStart=worldTime;timer=worldTime+sec;anim(clip)}
 function orient(y,fn){face=y;faceDone=fn;velocity=0;anim('Idle')}
 function to(x,z,speed,fn){face=null;faceDone=null;const path=route(pos(),[x,z]);if(!path.length){complete();return false}legs=path;dest=new THREE.Vector3(...[legs[0][0],.035,legs[0][1]]);legs.shift();travelSpeed=speed;after=fn;anim(speed>.77?'Run':speed>.5?'Trot':'Walk',1);return true}
 function wait(sec,clip='Idle'){clearTravel();anim(clip);idleUntil=worldTime+sec;mode='idle'}
 function complete(){setLock(false);treats.visible=false;ball.visible=false;wait(3+Math.random()*3,'Sit');if(actionCamera&&!close)viewTarget={pos:new THREE.Vector3(.74,.64,1.65),target:new THREE.Vector3(0,.22,.34)};actionCamera=false;notice('가 편하게 앉아 쉬고 있어요.')}
 function roam(){
   const choices=SPOTS.filter(p=>Math.hypot(p[0]-cat.position.x,p[1]-cat.position.z)>.4);
   const actionType=Math.random();mode='roam';
   if(actionType<.24&&lastIdle!=='groom'){
     lastIdle='groom';groomSide=Math.random()>.5?1:-1;
     notice('가 고개를 돌려 털을 다듬고 있어요.');
     phase('groom',5.0,'Sit');return;
   }
   if(actionType<.46&&lastIdle!=='doze'){
     lastIdle='doze';to(...TARGETS.rest,.34,()=>orient(Math.PI*.42,()=>{notice('가 자기 자리 옆에서 졸고 있어요.');phase('doze',7,'Sit')}));return;
   }
   lastIdle='walk';const [x,z]=choices[Math.floor(Math.random()*choices.length)];
   notice('가 거실을 천천히 둘러보고 있어요.');to(x,z,.38,()=>{wait(2+Math.random()*3,Math.random()>.4?'Sit':'Idle')});
 }
 function lookAndThen(target,fn){orient(target,fn)}
 function respond(motion){
   if(motion==='idle')return;
   setLock(true);clearTravel();treats.visible=false;ball.visible=false;mode=motion;phaseStart=worldTime;
   if(motion==='approach'){
     to(...TARGETS.greet,.53,()=>lookAndThen(.05,()=>phase('finish',1.7,'Meow')));
   } else if(motion==='meow'){phase('finish',1.45,'Meow')}
   else if(motion==='sit'){lookAndThen(.05,()=>phase('petted',2.2,'Sit'))}
   else if(motion==='feed'){
     treats.visible=true;treats.children.forEach(p=>p.visible=true);
     to(...TARGETS.feed,.54,()=>lookAndThen(Math.PI/2,()=>{notice('가 그릇에 고개를 숙이고 간식을 먹어요.');actionCamera=true;viewTarget={pos:cat.position.clone().add(new THREE.Vector3(.66,.55,1.34)),target:cat.position.clone().add(new THREE.Vector3(.20,.20,0))};phase('eating',3.4,'Idle')}));
   } else if(motion==='cuddle'){
     to(...TARGETS.cuddle,.48,()=>lookAndThen(.05,()=>{phase('petted',3.2,'Sit');viewTarget={pos:new THREE.Vector3(.64,.64,2.10),target:new THREE.Vector3(.25,.23,1.05)};close=true}));
   } else if(motion==='play'){
     ball.visible=true;playSteps=0;
     function chase(){
       if(playSteps++>=3){complete();return}
       const choices=SPOTS.filter(p=>Math.hypot(p[0]-cat.position.x,p[1]-cat.position.z)>.72);
       const [x,z]=choices[Math.floor(Math.random()*choices.length)];
       const initial=pos(),target=[x,z];ball.position.set(initial[0],.08,initial[1]);ballPath=route(initial,target).map(p=>new THREE.Vector3(p[0],.08,p[1]));
       mode='playing';to(x,z,.76,chase);
     }
     chase()
   }
 }
 function updatePose(){
   const t=worldTime-phaseStart;
   if(mode==='eating'){
     const ramp=ease(t,0,.55)*(1-ease(t,2.8,3.4));
     // Tilt only the rigged neck/head, never the entire mesh. A subtle jaw
     // rotation and head bob emulate taking a succession of bites.
     offset('Chest',ramp*.10);offset('Neck1',ramp*.68);offset('Neck2',ramp*.26);offset('Head',ramp*(.27+Math.sin(t*11)*.065));offset('Jaw',ramp*(.035+Math.max(0,Math.sin(t*12))*.12));
     const gone=Math.min(6,Math.floor(Math.max(0,t-.55)/.37));treats.children.forEach((p,i)=>p.visible=i>=gone);
   }else if(mode==='groom'){
     const ramp=ease(t,0,.7)*(1-ease(t,4.1,5));offset('Neck1',.23*ramp,.28*ramp*groomSide,0);offset('Neck2',.31*ramp,.43*ramp*groomSide,-.14*ramp*groomSide);offset('Head',ramp*(.25+Math.sin(t*8)*.12),0,.11*ramp*groomSide);offset('Jaw',.05*ramp*Math.max(0,Math.sin(t*8)));
   }else if(mode==='doze'){const ramp=ease(t,0,1.4)*(1-ease(t,5.9,7));offset('Neck1',.12*ramp);offset('Head',ramp*(.30+.055*Math.sin(t*1.8)),0,.08*ramp*Math.sin(t*.9));offset('Chest',.012*Math.sin(t*2.2))}
   else if(mode==='petted'){const ramp=ease(t,0,.5)*(1-ease(t,Math.max(.7,timer-phaseStart-.6),timer-phaseStart));offset('Head',-.12*ramp,0,.11*ramp*Math.sin(t*2.3));offset('Ear_L',0,0,-.08*ramp);offset('Ear_R',0,0,.08*ramp)}
 }
 runtime={respond,toggleView(){actionCamera=false;close=!close;viewTarget=close?{pos:new THREE.Vector3(cat.position.x+.55,.48,cat.position.z+.85),target:cat.position.clone().add(new THREE.Vector3(0,.22,0))}:{pos:new THREE.Vector3(.74,.64,1.65),target:new THREE.Vector3(0,.22,.34)}}};
 const ray=new THREE.Raycaster(),pt=new THREE.Vector2();let down;renderer.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>10)return;const r=renderer.domElement.getBoundingClientRect();pt.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pt,cam);if(ray.intersectObject(cat,true).length)interact('pet')});
 const ro=new ResizeObserver(()=>{let w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;cam.aspect=w/h;cam.updateProjectionMatrix();renderer.setSize(w,h)});ro.observe(host);
 $('loading').hidden=true;$('loading').style.display='none';document.body.dataset.ready='true';document.body.dataset.renderMode='webgl-3d';document.body.dataset.clips=Object.keys(clips).join(',');document.body.dataset.headMesh=String(headGltf.scene.getObjectsByProperty('isMesh',true).length);document.body.dataset.skinCount=String(body.getObjectsByProperty('isSkinnedMesh',true).length);renderUI();
 const clock=new THREE.Clock();let last=0;
 renderer.setAnimationLoop(()=>{
 const dt=Math.min(.15,clock.getDelta());if(document.hidden)return;worldTime+=dt;clearOffsets();mixer.update(dt);
 if(dest){
   const dx=dest.x-cat.position.x,dz=dest.z-cat.position.z,dist=Math.hypot(dx,dz);
   if(dist<.018){
     cat.position.copy(dest);velocity=0;
     if(legs.length){const [x,z]=legs.shift();dest.set(x,.035,z)}
     else {dest=null;const cb=after;after=null;cb?.()}
   }else{
     const wanted=Math.atan2(dx,dz),turn=Math.atan2(Math.sin(wanted-angle),Math.cos(wanted-angle));
     angle+=turn*(1-Math.exp(-dt*7));cat.rotation.y=angle;
     const speed=travelSpeed*Math.max(0,Math.cos(turn))*Math.min(1,.32+dist*5);
     velocity+=(speed-velocity)*(1-Math.exp(-dt*5));
     const move=Math.min(dist,velocity*dt);
     cat.position.x+=dx/dist*move;cat.position.z+=dz/dist*move;
     anim(travelSpeed>.77?'Run':travelSpeed>.5?'Trot':'Walk',Math.max(.55,Math.min(1.5,velocity/(travelSpeed||.4)+.12)));
   }
 }else if(face!==null){
    const turn=Math.atan2(Math.sin(face-angle),Math.cos(face-angle));
    angle+=turn*(1-Math.exp(-dt*8));cat.rotation.y=angle;
    if(Math.abs(turn)<.045){cat.rotation.y=angle=face;face=null;const cb=faceDone;faceDone=null;cb?.()}
 }else if(mode==='eating'||mode==='groom'||mode==='doze'||mode==='petted'||mode==='finish'){
    if(worldTime>timer){if(locked)complete();else wait(2.7,'Idle')}
 }else if(mode==='idle'&&!locked&&worldTime>idleUntil)roam();
 if(ball.visible&&ballPath.length){
    const goal=ballPath[0],dx=goal.x-ball.position.x,dz=goal.z-ball.position.z,d=Math.hypot(dx,dz);
    if(d<.015){ball.position.x=goal.x;ball.position.z=goal.z;ballPath.shift()}
    else{const step=Math.min(d,dt*1.23);ball.position.x+=dx/d*step;ball.position.z+=dz/d*step;ball.rotation.x+=dz/d*step/.055;ball.rotation.z-=dx/d*step/.055}
    ball.position.y=.07+(ballPath.length?.028*Math.abs(Math.sin(worldTime*17)):0);
 }
 updatePose();
 if(viewTarget){const f=1-Math.exp(-dt*9);cam.position.lerp(viewTarget.pos,f);controls.target.lerp(viewTarget.target,f);if(cam.position.distanceTo(viewTarget.pos)<.025)viewTarget=null}
 else if(close&&!actionCamera){const delta=cat.position.clone().add(new THREE.Vector3(0,.22,0)).sub(controls.target).multiplyScalar(1-Math.exp(-dt*5));controls.target.add(delta);cam.position.add(delta)}
 controls.update();renderer.render(scene,cam);
 if(worldTime-last>.8){last=worldTime;document.body.dataset.animation=cur;document.body.dataset.position=cat.position.x.toFixed(4)+','+cat.position.z.toFixed(4);document.body.dataset.behavior=mode;document.body.dataset.safePosition=String(walkable(pos()));document.body.dataset.foodPieces=String(treats.visible?treats.children.filter(x=>x.visible).length:0);}
 });
}

