import * as THREE from 'three';
import {styleKitten} from './kitten-style.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {load,save,refresh,status,level,action} from './state.js';
const $=id=>document.getElementById(id), host=$('world');
let state=load(), locked=false, runtime=null, bubbleTimer=0;
const display=(t)=>{$('bubble').textContent=t;clearTimeout(bubbleTimer);bubbleTimer=setTimeout(()=>{if(!locked)$('bubble').textContent=state.name+'가 편안하게 집에서 시간을 보내고 있어요.'},6500)};
function renderUI(){for(const [k,val] of [['h',state.h],['p',state.p],['b',state.b]]){$(k+'-val').textContent=Math.round(val);$(k+'-fill').style.width=val+'%'}$('catName').textContent=state.name;$('bondLabel').textContent='Lv. '+level(state)+' · '+status(state);$('day').textContent=(Math.floor(Math.max(0,Date.now()-state.started)/86400000)+1)+'일째';$('treats').textContent=state.treats+'회 남음';$('toys').textContent=state.toys+'회 남음';$('feed').disabled=locked||state.treats<=0;$('play').disabled=locked||state.toys<=0;$('call').disabled=locked;$('cuddle').disabled=locked;$('journal').replaceChildren(...state.journal.slice(0,3).map(n=>{const li=document.createElement('li'),span=document.createElement('span'),time=document.createElement('time');span.textContent=n.text;time.textContent=new Date(n.at).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'});li.append(span,time);return li}));save(state)}
function setLock(v){locked=v;renderUI()}
function interact(kind){if(locked||!runtime)return;state=refresh(state);const result=action(state,kind);state=result.s;display(result.text);renderUI();runtime.respond(result.motion)}
for(const k of ['call','feed','play','cuddle'])$(k).onclick=()=>interact(k);
$('settings').onclick=()=>{$('nameInput').value=state.name;$('nameDialog').showModal()};$('saveName').onclick=e=>{const n=$('nameInput').value.trim();if(!n){e.preventDefault();return}state.name=n;renderUI();display(n+'와 함께하는 집이에요.')};
$('camera').onclick=()=>runtime?.toggleView();
setInterval(()=>{state=refresh(state);renderUI()},60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){state=refresh(state);renderUI()}});
renderUI();display(state.name+'가 집을 둘러보고 있어요.');
function dayPhase(){const h=new Date().getHours();return h<6||h>=19?'밤':h<12?'오전':'오후'}
$('roomTime').textContent='거실 · '+dayPhase();
let graphics='photo';
try{graphics=localStorage.getItem('cat-home-graphics')||'photo'}catch{}
function graphicLabel(mode){
 $('graphics').textContent=mode==='photo'?'3D 모드':'실사풍 모드';
 $('viewHint').textContent=mode==='photo'?'고양이를 눌러 쓰다듬어 보세요.':'방을 드래그하고 고양이를 눌러 쓰다듬어 보세요.';
 $('graphics').onclick=()=>{if(locked)return;try{localStorage.setItem('cat-home-graphics',mode==='photo'?'3d':'photo')}catch{}location.reload()};
}
if(graphics==='3d'){graphicLabel('3d');createWorld().catch(e=>{console.warn('3D unavailable',e.message);graphicLabel('photo');createFallback(true);})}
else {graphicLabel('photo');createFallback();}
async function createWorld(){
 const scene=new THREE.Scene();scene.background=new THREE.Color('#dfc5a7');const cam=new THREE.PerspectiveCamera(42,host.clientWidth/host.clientHeight,.1,35);
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setSize(host.clientWidth,host.clientHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.14;host.append(renderer.domElement);
 const controls=new OrbitControls(cam,renderer.domElement);controls.enableDamping=true;controls.enablePan=false;controls.minDistance=1.5;controls.maxDistance=5.5;controls.minPolarAngle=.35;controls.maxPolarAngle=1.38;controls.minAzimuthAngle=-.72;controls.maxAzimuthAngle=.95;cam.position.set(1.35,1.05,2.45);controls.target.set(0,.35,.15);controls.update();
 scene.add(new THREE.HemisphereLight(0xfff2d4,0x9d826a,1.65));const sun=new THREE.DirectionalLight(0xffe5ba,2.4);sun.position.set(-2.8,4.1,2.2);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.1,far:12});sun.shadow.bias=-.001;sun.shadow.normalBias=.025;scene.add(sun);const fill=new THREE.DirectionalLight(0xcbd9ec,.45);fill.position.set(1,2,-2);scene.add(fill);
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
 const treat=cyl(.038,.038,.02,1.4,.1,.78,mat('#6a3d25'));treat.visible=false;
 // Small table and plant by the side wall
 box(.65,.07,.5,-1.95,.53,-.25,lightWood);for(let x of [-2.2,-1.7])for(let z of [-.43,-.07])box(.045,.5,.045,x,.26,z,wood);
 cyl(.14,.11,.2,-1.95,.665,-.25,mat('#bb7952'));for(let i=0;i<8;i++){const a=i*2.39;const l=oval(.07,.025,.19,-1.95+Math.cos(a)*.13,.87+(i%3)*.06,-.25+Math.sin(a)*.13,sage);l.rotation.set(.65,a,.3)}
 box(.44,.52,.04,.57,1.61,-1.76,wood);box(.36,.44,.05,.57,1.61,-1.73,white);oval(.095,.13,.016,.57,1.62,-1.69,green);
 // actual rigged cat, authored walk/run/idle/sit/meow clips
 const gltf=await new GLTFLoader().loadAsync(import.meta.env.BASE_URL+'assets/kitten.glb');
 const cat=new THREE.Group(),body=gltf.scene;styleKitten(body);body.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}});body.scale.set(1.75,1.57,1.61);cat.add(body);scene.add(cat);cat.position.set(-.25,.035,.45);cat.rotation.y=.15;
 const mixer=new THREE.AnimationMixer(body);const clips=Object.fromEntries(gltf.animations.map(a=>[a.name,mixer.clipAction(a)]));let cur='Idle';clips[cur].play();function anim(name,rate=1){if(!clips[name])name='Idle';if(name!==cur){const before=clips[cur],next=clips[name];next.reset().play();before.crossFadeTo(next,.25,false);cur=name}clips[cur].setEffectiveTimeScale(rate)}
 const ball=oval(.06,.06,.06,.6,.08,.2,pink);ball.visible=false;
 let dest=null,after=null,travelSpeed=.43,timer=0,mode='idle',idleUntil=2,close=false,worldTime=0,angle=.15,viewTarget=null;let playSteps=0;
 const points=[[-.95,-.68],[.57,-.55],[1.4,.32],[.25,.7],[-.65,1.02],[-1.12,.05],[-.2,-.92],[.85,.6]];
 function to(x,z,speed,fn){dest=new THREE.Vector3(x,.035,z);travelSpeed=speed;after=fn;anim(speed>.75?'Run':'Walk',speed>.75?1:1.15)}
 function wait(sec,clip='Idle'){dest=null;after=null;anim(clip);idleUntil=worldTime+sec;mode='idle'}
 function complete(){setLock(false);treat.visible=false;ball.visible=false;wait(3+Math.random()*3,'Sit')}
 function roam(){const [x,z]=points[Math.floor(Math.random()*points.length)];mode='roam';to(x,z,.42,()=>wait(2+Math.random()*4,Math.random()>.52?'Sit':'Idle'))}
 function respond(motion){
 if(motion==='idle')return;setLock(true);dest=null;after=null;mode=motion;
 if(motion==='approach'){to(.22,1.0,.58,()=>{anim('Meow');timer=worldTime+1.8;mode='finish'});}
 if(motion==='meow'){anim('Meow');timer=worldTime+1.3;mode='finish'}
 if(motion==='sit'){anim('Sit');timer=worldTime+1.5;mode='finish'}
 if(motion==='feed'){treat.visible=true;to(1.22,.8,.72,()=>{cat.rotation.y=angle=Math.PI/2;anim('Idle');timer=worldTime+2.4;mode='eating'})}
 if(motion==='cuddle'){to(.25,1.05,.55,()=>{anim('Sit');mode='finish';timer=worldTime+3.5;viewTarget={pos:new THREE.Vector3(1.1,.95,2.25),target:new THREE.Vector3(.25,.22,1.05)};close=true;});}
 if(motion==='play'){ball.visible=true;playSteps=0;function chase(){if(playSteps++>=4){complete();return}const [x,z]=points[Math.floor(Math.random()*points.length)];ball.position.set(x,.08,z);to(x,z,1.05,chase)}chase()}
 }
 runtime={respond,toggleView(){close=!close;viewTarget=close?{pos:new THREE.Vector3(cat.position.x+.82,.64,cat.position.z+1.1),target:cat.position.clone().add(new THREE.Vector3(0,.22,0))}:{pos:new THREE.Vector3(1.35,1.05,2.45),target:new THREE.Vector3(0,.35,.15)}}};
 const ray=new THREE.Raycaster(),pt=new THREE.Vector2();let down;renderer.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>10)return;const r=renderer.domElement.getBoundingClientRect();pt.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pt,cam);if(ray.intersectObject(cat,true).length)interact('pet')});
 const ro=new ResizeObserver(()=>{let w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;cam.aspect=w/h;cam.updateProjectionMatrix();renderer.setSize(w,h)});ro.observe(host);
 $('loading').hidden=true;$('loading').style.display='none';document.body.dataset.ready='true';
 const clock=new THREE.Clock();let last=0;
 renderer.setAnimationLoop(()=>{const dt=Math.min(.15,clock.getDelta());if(document.hidden)return;worldTime+=dt;mixer.update(dt);
 if(dest){const dx=dest.x-cat.position.x,dz=dest.z-cat.position.z,dist=Math.hypot(dx,dz);if(dist<.03){cat.position.copy(dest);dest=null;const cb=after;after=null;cb?.()}else{let moves=Math.min(dist,travelSpeed*dt);cat.position.x+=dx/dist*moves;cat.position.z+=dz/dist*moves;const wanted=Math.atan2(dx,dz), turn=Math.atan2(Math.sin(wanted-angle),Math.cos(wanted-angle));angle+=turn*Math.min(1,dt*8);cat.rotation.y=angle;}}
 if(mode==='eating'){body.rotation.x=Math.sin(worldTime*7)*.025+.035;if(worldTime>timer){body.rotation.x=0;complete()}}else if(mode==='finish'&&worldTime>timer){complete()}else if(mode==='idle'&&!locked&&worldTime>idleUntil)roam();
 if(viewTarget){cam.position.lerp(viewTarget.pos,.065);controls.target.lerp(viewTarget.target,.065);if(cam.position.distanceTo(viewTarget.pos)<.02)viewTarget=null}controls.update();renderer.render(scene,cam);
 if(worldTime-last>.8){last=worldTime;document.body.dataset.animation=cur;document.body.dataset.position=cat.position.x.toFixed(2)+','+cat.position.z.toFixed(2)}
 });
}

function createFallback(reduced=false){
 host.replaceChildren();host.classList.add('fallbackRoom');
 const kitty=document.createElement('img');kitty.className='fallbackCat';kitty.alt='모카, 우리 집 아기 고양이';host.append(kitty);kitty.onclick=()=>interact('pet');
 const names=['stand','walk1','walk2','sit','eat','sleep'];
 const assets=Object.fromEntries(names.map(n=>[n,import.meta.env.BASE_URL+'assets/kitten-'+n+'.webp']));
 for(const src of Object.values(assets)){const i=new Image();i.src=src}
 let x=48,y=70,flip=false,close=false,walkFrame=0,walkTimer,roamTimer,transitionTimer;
 function pose(name){kitty.src=assets[name];kitty.dataset.pose=name}
 function transform(){kitty.style.left=x+'%';kitty.style.top=y+'%';kitty.style.transform='translate(-50%,-100%) scaleX('+(flip?-1:1)+') scale('+(close?1.75:.94+(y-60)*.017)+')'}
 function stopWalk(){clearInterval(walkTimer);clearTimeout(transitionTimer);kitty.classList.remove('walking')}
 function move(nx,ny,done=()=>pose('stand'),duration=1400){
   stopWalk();flip=nx>x;kitty.style.transitionDuration=duration+'ms';x=nx;y=ny;transform();
   pose('walk1');kitty.classList.add('walking');walkFrame=0;walkTimer=setInterval(()=>pose(++walkFrame%2?'walk2':'walk1'),230);
   transitionTimer=setTimeout(()=>{stopWalk();pose('stand');done()},duration);
 }
 function schedule(delay=4200){clearTimeout(roamTimer);roamTimer=setTimeout(roam,delay)}
 function roam(){if(locked||close){schedule();return}
   if(Math.random()<.35){flip=false;transform();pose(Math.random()<.4?'sleep':'sit');schedule(6000)}
   else move(24+Math.random()*51,62+Math.random()*12,()=>schedule(3500));
 }
 function finish(p='sit'){stopWalk();flip=false;transform();pose(p);setLock(false);schedule()}
 pose('stand');transform();schedule();
 runtime={toggleView(){close=!close;if(close){stopWalk();x=50;y=75;flip=false;transform();pose('sit')}else{transform();schedule()}},
 respond(m){if(m==='idle')return;setLock(true);clearTimeout(roamTimer);close=false;transform();
 if(m==='feed'){move(78,73,()=>{pose('eat');setTimeout(()=>finish(),2000)},1100)}
 else if(m==='play'){move(27,64,()=>move(72,70,()=>move(48,72,()=>finish(),750),750),750)}
 else if(m==='approach'||m==='cuddle'){move(50,76,()=>{flip=false;close=m==='cuddle';transform();pose('sit');setTimeout(()=>finish(),1400)},1100)}
 else {pose('sit');setTimeout(()=>finish(),1100)}
 }};
 $('loading').style.display='none';$('roomTime').textContent=reduced?'거실 · 실사풍 (3D 미지원)':'거실 · 실사풍';document.body.dataset.ready='photo';
 display(state.name+'가 편안하게 집에서 시간을 보내고 있어요.');
}
