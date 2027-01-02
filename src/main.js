import {planTurn,turnEase,wrapAngle} from './turn.js';
import * as THREE from 'three';
import gaitProfile from './gait-profile.json';
import {route,walkable,SPOTS,TARGETS} from './navigation.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {load,save,refresh,status,level,action,mood,dateKey} from './state.js';
const $=id=>document.getElementById(id), host=$('world');
let state=load(), locked=false, runtime=null, bubbleTimer=0,showHistory=false;
const display=(t)=>{$('bubble').textContent=t;clearTimeout(bubbleTimer);bubbleTimer=setTimeout(()=>{if(!locked)$('bubble').textContent=state.name+'가 편안하게 집에서 시간을 보내고 있어요.'},6500)};
function renderUI(){
 for(const [k,val] of [['h',state.h],['p',state.p],['b',state.b]]){$(k+'-val').textContent=Math.round(val);$(k+'-fill').style.width=val+'%'}
 $('catName').textContent=state.name;$('bondLabel').textContent='Lv. '+level(state)+' · '+status(state);$('mood').textContent=mood(state);
 $('day').textContent=(Math.floor(Math.max(0,Date.now()-state.started)/86400000)+1)+'일째';
 $('treats').textContent=state.treats+'회 남음';$('toys').textContent=state.toys+'회 남음';
 for(const [k,label,max] of [['fed','간식',3],['played','놀이',3],['petted','교감',0]]){let val=state.care[k];$('care-'+k).textContent=label+' '+val+(max?'/'+max:'회');$('care-'+k).classList.toggle('done',max?val>=max:val>0)}
 $('feed').disabled=!runtime||locked||state.treats<=0;$('play').disabled=!runtime||locked||state.toys<=0;$('call').disabled=!runtime||locked;$('cuddle').disabled=!runtime||locked;
 const today=state.journal.filter(n=>dateKey(n.at)===state.date);
 const rows=showHistory?state.journal:today.slice(0,3);
 $('journal').replaceChildren(...rows.map(n=>{const li=document.createElement('li'),span=document.createElement('span'),time=document.createElement('time');span.textContent=n.text;const stamp=new Date(n.at);time.textContent=(dateKey(n.at)!==state.date?stamp.toLocaleDateString('ko-KR',{month:'numeric',day:'numeric'})+' ':'')+stamp.toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'});li.append(span,time);return li}));
 if(!rows.length){const li=document.createElement('li');li.textContent='오늘 첫 추억을 만들어 보세요.';$('journal').append(li)}
 $('journalToggle').hidden=state.journal.length<=Math.min(today.length,3);$('journalToggle').textContent=showHistory?'오늘 기록 접기':'이전 기록 보기';save(state)
}
$('journalToggle').onclick=()=>{showHistory=!showHistory;renderUI()};
function setLock(v){locked=v;renderUI()}
function interact(kind){if(locked||!runtime)return;state=refresh(state);const result=action(state,kind);state=result.s;display(result.text);renderUI();runtime.respond(result.motion);return result.motion}
for(const k of ['call','feed','play','cuddle'])$(k).onclick=()=>interact(k);
$('settings').onclick=()=>{$('nameInput').value=state.name;$('nameDialog').showModal()};$('saveName').onclick=e=>{const n=$('nameInput').value.trim();if(!n){e.preventDefault();return}state.name=n;renderUI();display(n+'와 함께하는 집이에요.')};
$('camera').onclick=()=>runtime?.toggleView();
const install=$('install');let installPrompt=null;
if('serviceWorker' in navigator && window.isSecureContext){
 install.hidden=false;
 navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{$('offlineStatus').textContent='이 기기에 3D 고양이와 방을 저장했어요. 저장된 버전은 인터넷 없이도 열 수 있어요.'}).catch(()=>{$('offlineStatus').textContent='오프라인 저장을 준비하지 못했어요. 인터넷 연결이 필요할 수 있어요.'});
}
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;install.hidden=false});
install.onclick=async()=>{if(installPrompt){await installPrompt.prompt();installPrompt=null}else $('installDialog').showModal()};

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
$('viewHint').textContent='빈 공간을 드래그해 방을 돌리고, 고양이를 톡톡 누르거나 살살 쓰다듬어 보세요.';
$('roomTime').textContent='3D 거실 · '+dayPhase();
createWorld().catch(unavailable);
async function createWorld(){
 const scene=new THREE.Scene();scene.background=new THREE.Color('#dfc5a7');const cam=new THREE.PerspectiveCamera(42,host.clientWidth/host.clientHeight,.1,35);
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setSize(host.clientWidth,host.clientHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;host.append(renderer.domElement);renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();renderer.setAnimationLoop(null);unavailable(new Error('WebGL context lost'))},{once:true});
 const controls=new OrbitControls(cam,renderer.domElement);controls.enableDamping=true;controls.enablePan=false;controls.minDistance=.87;controls.maxDistance=5.5;controls.minPolarAngle=.35;controls.maxPolarAngle=1.38;controls.minAzimuthAngle=-.72;controls.maxAzimuthAngle=.95;cam.position.set(.57,.53,1.50);controls.target.set(0,.22,.38);controls.update();
 const night=dayPhase()==='밤';scene.add(new THREE.HemisphereLight(night?0xffefdc:0xfff9f4,0xb6aa98,night?2.1:2.0));const sun=new THREE.DirectionalLight(night?0xffd6aa:0xfff5e7,night?1.2:1.65);sun.position.set(-2.8,4.1,2.2);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.radius=4;Object.assign(sun.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.1,far:12});sun.shadow.bias=-.001;sun.shadow.normalBias=.009;scene.add(sun);const fill=new THREE.DirectionalLight(0xdfe8f5,.65);fill.position.set(1,2,-2);scene.add(fill);
 const mat=(col,roughness=.85)=>new THREE.MeshStandardMaterial({color:col,roughness});
 const wood=mat('#b09a80'), lightWood=mat('#c4aa87'), cream=mat('#eee0c8'), wall=mat('#f1e5d4'), white=mat('#fff4e1'), green=mat('#8d9d89'), sage=mat('#759279'), pink=mat('#bf998c'), dark=mat('#a98c71');
 // Deterministic subtle grain and fabric maps, applied to true surfaces.
 const surface=(kind)=>{
   const cv=document.createElement('canvas');cv.width=512;cv.height=256;const cx=cv.getContext('2d');
   cx.fillStyle='#f1e8d8';cx.fillRect(0,0,512,256);let seed=48237;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
   if(kind==='wood'){for(let i=0;i<260;i++){let y=rand()*256;cx.strokeStyle=rand()<.55?'rgba(122,87,57,.055)':'rgba(255,255,255,.12)';cx.lineWidth=.4+rand();cx.beginPath();cx.moveTo(-8,y);cx.bezierCurveTo(130,y+(rand()-.5)*15,320,y+(rand()-.5)*13,520,y+(rand()-.5)*5);cx.stroke()}}
   else {cx.fillStyle='#eeeae3';cx.fillRect(0,0,512,256);for(let i=0;i<256;i+=4){cx.fillStyle='rgba(115,105,88,.058)';cx.fillRect(0,i,512,1);cx.fillStyle='rgba(255,255,255,.20)';cx.fillRect(0,i+1,512,1)}for(let i=0;i<512;i+=4){cx.fillStyle='rgba(105,95,78,.05)';cx.fillRect(i,0,1,256)}}
   const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return tex;
 };
 const grain=surface('wood'),fabric=surface('fabric');green.map=fabric;green.needsUpdate=true;cream.map=fabric;cream.needsUpdate=true;pink.map=fabric;pink.needsUpdate=true;
 function planks(color){const m=mat(color);m.map=grain;return m}
 function contactShadow(){const cv=document.createElement('canvas');cv.width=cv.height=128;const cx=cv.getContext('2d');const rg=cx.createRadialGradient(64,64,4,64,64,62);rg.addColorStop(0,'rgba(36,27,19,.28)');rg.addColorStop(.47,'rgba(36,27,19,.18)');rg.addColorStop(1,'rgba(36,27,19,0)');cx.fillStyle=rg;cx.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(cv);return new THREE.Mesh(new THREE.PlaneGeometry(.40,.63),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,color:0xffffff}));}
 function groundY(x,z){const q=((x-.3)/1.05)**2+((z-.05)/.69)**2;const a=THREE.MathUtils.smoothstep(q,.76,1.06);const floor=THREE.MathUtils.lerp(.039,.009,a);
  const padEdge=Math.max(Math.abs(x-TARGETS.rest[0])/.41,Math.abs(z-TARGETS.rest[1])/.35);
  return Math.max(floor,THREE.MathUtils.lerp(.041,.009,THREE.MathUtils.smoothstep(padEdge,.84,1.05)));
 }
 const shadow=contactShadow();shadow.rotation.x=-Math.PI/2;scene.add(shadow);
 function box(w,h,d,x,y,z,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o}
 function softBox(w,h,d,x,y,z,m,r=.045){const o=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/3,h/3,d/3)),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o}
 function cyl(rt,rb,h,x,y,z,m){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,32),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o}
 function oval(rx,ry,rz,x,y,z,m){const o=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),m);o.scale.set(rx,ry,rz);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o}
 box(4.6,.12,3.7,0,-.065,0,wood);
 for(let z=-1.76;z<=1.77;z+=.18){box(4.56,.009,.171,0,.002,z,planks(new THREE.Color('#c7a780').lerp(new THREE.Color('#e6cba6'),((Math.sin(z*13)+1)/2)*.56)));for(let x=-1.7;x<2.1;x+=1.16)box(.008,.009,.17,x+(Math.floor(z*6)%2)*.36,.008,z,dark)}
 box(4.6,2.4,.12,0,1.2,-1.85,wall);box(.12,2.4,3.7,-2.3,1.2,0,wall);box(4.6,.08,.05,0,.04,-1.77,white);box(.05,.08,3.7,-2.21,.04,0,white);
 // Cushioned sofa at the back, frame, seats and pillows
 softBox(1.6,.18,.62,.72,.23,-1.39,wood);softBox(1.62,.34,.19,.72,.48,-1.66,green);softBox(.16,.31,.65,-.12,.43,-1.38,green);softBox(.16,.31,.65,1.56,.43,-1.38,green);for(let x of [.32,1.1]){softBox(.72,.17,.52,x,.384,-1.36,green,.06);softBox(.72,.32,.14,x,.58,-1.61,green,.05)}const c=softBox(.34,.26,.16,1.08,.63,-1.49,cream,.055);c.rotation.z=-.14;
 // Window with bright glass and a frame, daylight
 const glass=new THREE.MeshStandardMaterial({color:night?0x51637a:0xb8d5dc,roughness:.4,emissive:night?0x2d4563:0x859daa,emissiveIntensity:night?.16:.35});box(1.34,.86,.04,-1.22,1.56,-1.76,glass);for(const x of [-1.91,-1.22,-.53])box(.045,.92,.06,x,1.56,-1.72,white);for(const y of [1.11,1.56,2.01])box(1.41,.045,.06,-1.22,y,-1.72,white);
 // Rug, scratching tower and bed, food bowls
 const rugBorder=mat('#d3c3a5'),rugCenter=mat('#e6dcc8');rugBorder.map=fabric;rugCenter.map=fabric;oval(1.05,.016,.69,.3,.018,.05,rugBorder);oval(.94,.018,.60,.3,.021,.05,rugCenter);
 box(.66,.06,.55,-1.65,.06,-1.18,wood);cyl(.10,.1,.69,-1.65,.435,-1.18,mat('#b9a076'));box(.59,.09,.51,-1.65,.82,-1.18,cream);oval(.30,.065,.25,-1.65,.89,-1.18,pink);
 oval(.39,.10,.29,-1.58,.11,.75,pink);oval(.30,.062,.21,-1.58,.18,.75,cream);
 // Low, accessible quilted rest pad at the safe walkable rest destination.
 // Keep the raised bed out of the floor route until jumping is implemented.
 const padBase=mat('#c2a08a'),padTop=mat('#e9d8bf');padBase.map=fabric;padTop.map=fabric;
 const [restX,restZ]=TARGETS.rest;
 softBox(.82,.026,.70,restX,.016,restZ,padBase,.012);
 softBox(.77,.020,.65,restX,.031,restZ,padTop,.009);
 const seam=mat('#cbbb9f');
 for(let x=-.26;x<=.27;x+=.13)box(.004,.001,.57,restX+x,.0415,restZ,seam);
 for(let z=-.21;z<=.22;z+=.14)box(.70,.001,.004,restX,.0415,restZ+z,seam);
 function bowl(x,z,col){cyl(.18,.135,.09,x,.057,z,mat(col,.5));cyl(.145,.145,.009,x,.107,z,dark)}
 bowl(1.53,.78,'#b7c6bb');bowl(1.62,1.21,'#d8b18a');oval(.13,.009,.13,1.62,.114,1.21,mat('#93b6c2',.28));
 const treats=new THREE.Group();scene.add(treats);const kibbleMat=mat('#75462b');
 for(let i=0;i<6;i++){const piece=new THREE.Mesh(new THREE.DodecahedronGeometry(.020,0),kibbleMat);piece.position.set(1.40+(i%3)*.038,.118,.75+Math.floor(i/3)*.054);piece.rotation.set(i*.87,i*.62,i*.31);piece.castShadow=true;treats.add(piece)}treats.visible=false;
 // Small table and plant by the side wall
 box(.65,.07,.5,-1.95,.53,-.25,lightWood);for(let x of [-2.2,-1.7])for(let z of [-.43,-.07])box(.045,.5,.045,x,.26,z,wood);
 cyl(.14,.11,.2,-1.95,.665,-.25,mat('#bb7952'));for(let i=0;i<8;i++){const a=i*2.39;const l=oval(.07,.025,.19,-1.95+Math.cos(a)*.13,.87+(i%3)*.06,-.25+Math.sin(a)*.13,sage);l.rotation.set(.65,a,.3)}
 box(.44,.52,.04,.57,1.61,-1.76,wood);box(.36,.44,.05,.57,1.61,-1.73,white);oval(.095,.13,.016,.57,1.62,-1.69,green);
 // One coherent kitten mesh with a custom full-body skeleton; no grafted head or photo fallback.
 const gltf=await new GLTFLoader().loadAsync(import.meta.env.BASE_URL+'assets/kitten-full.glb?v=turn-12');
 const cat=new THREE.Group(),body=gltf.scene;
 body.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}});
 const blinkMeshes=[];body.traverse(o=>{if(o.morphTargetDictionary?.Blink!==undefined)blinkMeshes.push(o)});
 body.scale.setScalar(gaitProfile.modelScale);cat.add(body);scene.add(cat);cat.position.set(-.12,.035,.48);cat.rotation.y=.25;
 const mixer=new THREE.AnimationMixer(body);const clips=Object.fromEntries(gltf.animations.map(a=>[a.name,mixer.clipAction(a)]));let cur='Idle';for(const n of ['LieDown','WakeUp','TurnLeft15','TurnRight15','TurnLeft30','TurnRight30']){clips[n].setLoop(THREE.LoopOnce,1);clips[n].clampWhenFinished=true}clips[cur].play();
 function anim(name,rate=1){if(!clips[name])name='Idle';if(name!==cur){const before=clips[cur],next=clips[name];next.reset();if(gaitProfile.gaits[cur]&&gaitProfile.gaits[name])next.time=(before.time/before.getClip().duration)%1*next.getClip().duration;next.play();before.crossFadeTo(next,.18,false);cur=name}clips[cur].setEffectiveTimeScale(rate)}
 const ball=oval(.055,.055,.055,.6,.09,.2,pink);ball.visible=false;
 // A ring around the real ball makes its rolling direction readable.
 const stripe=new THREE.Mesh(new THREE.TorusGeometry(.054,.006,6,18),mat('#f6e1d2'));stripe.rotation.x=Math.PI/2;ball.add(stripe);stripe.scale.setScalar(1/.055);
 let dest=null,legs=[],after=null,travelSpeed=.23,velocity=0,timer=0,phaseStart=0,mode='idle',idleUntil=4,close=false,worldTime=0,angle=.25,viewTarget=null;
 let turnStep=null,turnCount=0;
 let face=null,faceDone=null,ballPath=[],playSteps=0,lastIdle=null,actionCamera=false,pendingWake=null;
 let nextBlink=1.6,blinkStart=-10,blinkCount=0,blinkValue=0,touching=false,touchValue=0,touchSide=0;const head=body.getObjectByName('Head');
 const ease01=x=>{x=THREE.MathUtils.clamp(x,0,1);return x*x*(3-2*x)};
 function expression(){
  if(worldTime>=nextBlink){blinkStart=worldTime;nextBlink=worldTime+3.5+Math.random()*3.8;blinkCount++}
  const t=worldTime-blinkStart,phaseTime=worldTime-phaseStart;
  let v=t<.28?(t<.105?ease01(t/.105):1-ease01((t-.105)/.175)):0;
  if(mode==='settling')v=Math.max(v,.99*ease01((phaseTime-.40)/.9));
  if(mode==='doze')v=Math.max(v,.99);
  if(mode==='waking')v=Math.max(v,.99*(1-ease01(phaseTime/.72)));
  if(mode==='petted'){const p=(phaseTime-.34)/1.28;if(p>0&&p<1)v=Math.max(v,p<.47?ease01(p/.47):1-ease01((p-.47)/.53))}
  if(touchValue>0)v=Math.max(v,.89*touchValue);blinkValue=v;for(const o of blinkMeshes)o.morphTargetInfluences[o.morphTargetDictionary.Blink]=v;
  document.body.dataset.blink=String(Math.round(v*100)/100);document.body.dataset.blinkCount=String(blinkCount);
 }
 function pos(){return [cat.position.x,cat.position.z]}
 function notice(t){display(state.name+t)}
 function clearTravel(){turnStep=null;dest=null;legs=[];after=null;face=null;faceDone=null;velocity=0;ballPath=[]}
 function phase(next,sec,clip){mode=next;phaseStart=worldTime;timer=worldTime+sec;anim(clip)}
 const restModes=new Set(['settling','doze','waking']);
 function settle(){notice('가 폭신한 매트에서 앞발을 접고 쉬어요.');phase('settling',clips.LieDown.getClip().duration,'LieDown')}
 function wake(){notice('가 눈을 뜨고 천천히 일어나요.');phase('waking',clips.WakeUp.getClip().duration,'WakeUp')}
 function orient(y,fn){face=y;faceDone=fn;velocity=0;turnStep=null;}
 // First ease the body out of the previous gait without rotating the root.
 // The real turn clip then advances together with its world-space yaw curve.
 function startTurn(wanted){
  const plan=planTurn(wanted-angle);
  if(!plan)return false;
  const next=clips[plan.name];const wasSame=cur===plan.name;
  anim(plan.name,0);
  if(wasSame)next.reset().play().setEffectiveTimeScale(0);
  // Start after the blend from the previous movement has settled. Adjacent
  // same-name steps share the standing start/end posture.
  turnStep={...plan,from:angle,elapsed:0,lead:wasSame?0:.18,duration:next.getClip().duration};
  velocity=0;turnCount++;return true;
 }
 function advanceTurn(dt){
  const step=turnStep;if(!step)return;
  step.elapsed+=dt;
  const u=Math.max(0,Math.min(1,(step.elapsed-step.lead)/step.duration));
  const action=clips[step.name];action.time=u*step.duration;
  angle=step.from+step.delta*turnEase(u);cat.rotation.y=angle;
  if(u>=1)turnStep=null;
 }

 const gait=speed=>speed>.50?'Run':speed>.30?'Trot':'Walk';
 // A planted paw moves backwards exactly as far as the moving body
 // advances. Use actual exported clip duration and the same rig parameters.
 const gaitSpeed=Object.fromEntries(Object.entries(gaitProfile.gaits).map(([name,g])=>[name,g.stride*gaitProfile.sourceUnit*gaitProfile.modelScale/(g.stance*clips[name].getClip().duration)]));
 function animateTravel(speed,moved,dt){const name=gait(speed);anim(name,dt>0?moved/dt/gaitSpeed[name]:0)}
 function to(x,z,speed,fn){turnStep=null;face=null;faceDone=null;const path=route(pos(),[x,z]);if(!path.length){complete();return false}legs=path;dest=new THREE.Vector3(...[legs[0][0],.035,legs[0][1]]);legs.shift();travelSpeed=speed;after=fn;return true}
 function wait(sec,clip='Idle'){clearTravel();anim(clip);idleUntil=worldTime+sec;mode='idle'}
 function complete(){setLock(false);treats.visible=false;ball.visible=false;wait(3+Math.random()*3,'Sit');if(actionCamera&&!close)viewTarget={pos:new THREE.Vector3(.57,.53,1.50),target:new THREE.Vector3(0,.22,.38)};actionCamera=false;notice('가 편하게 앉아 쉬고 있어요.')}
 function roam(){
   const choices=SPOTS.filter(p=>Math.hypot(p[0]-cat.position.x,p[1]-cat.position.z)>.4);
   const actionType=Math.random();mode='roam';
   if(actionType<.24&&lastIdle!=='groom'){
     lastIdle='groom';
     notice('가 고개를 돌려 털을 다듬고 있어요.');
     phase('groom',5.0,'Groom');return;
   }
   if(actionType<.46&&lastIdle!=='doze'){
     lastIdle='doze';to(...TARGETS.rest,.24,()=>orient(Math.PI*.42,settle));return;
   }
   lastIdle='walk';const [x,z]=choices[Math.floor(Math.random()*choices.length)];
   notice('가 거실을 천천히 둘러보고 있어요.');to(x,z,.23,()=>{wait(2+Math.random()*3,Math.random()>.4?'Sit':'Idle')});
 }
 function lookAndThen(target,fn){orient(target,fn)}
 function respond(motion){
   if(motion==='idle')return;
   if(restModes.has(mode)){
     // Finish the short settling/wake movement before the selected care
     // action; its journal and free allowance were already recorded once.
     pendingWake=motion;setLock(true);
     if(mode==='doze')wake();
     return;
   }
   setLock(true);clearTravel();treats.visible=false;ball.visible=false;mode=motion;phaseStart=worldTime;
   if(motion==='approach'){
     to(...TARGETS.greet,.35,()=>lookAndThen(.05,()=>phase('finish',1.7,'Meow')));
   } else if(motion==='meow'){phase('finish',1.45,'Meow')}
   else if(motion==='sit'){lookAndThen(.05,()=>phase('petted',2.2,'Pet'))}
   else if(motion==='feed'){
     treats.visible=true;treats.children.forEach(p=>p.visible=true);
     to(...TARGETS.feed,.36,()=>lookAndThen(Math.PI/2,()=>{notice('가 그릇에 고개를 숙이고 간식을 먹어요.');actionCamera=true;viewTarget={pos:cat.position.clone().add(new THREE.Vector3(.66,.55,1.34)),target:cat.position.clone().add(new THREE.Vector3(.20,.20,0))};phase('eating',3.4,'Eat')}));
   } else if(motion==='cuddle'){
     to(...TARGETS.cuddle,.32,()=>lookAndThen(.05,()=>{phase('petted',3.2,'Pet');viewTarget={pos:new THREE.Vector3(.64,.64,2.10),target:new THREE.Vector3(.25,.23,1.05)};close=true}));
   } else if(motion==='play'){
     ball.visible=true;playSteps=0;
     function chase(){
       if(playSteps++>=3){complete();return}
       const choices=SPOTS.filter(p=>Math.hypot(p[0]-cat.position.x,p[1]-cat.position.z)>.72);
       const [x,z]=choices[Math.floor(Math.random()*choices.length)];
       const initial=pos(),target=[x,z];ball.position.set(initial[0],.08,initial[1]);ballPath=route(initial,target).map(p=>new THREE.Vector3(p[0],.08,p[1]));
       mode='playing';to(x,z,.57,chase);
     }
     chase()
   }
 }
 function updatePose(){
   if(touchValue>0.001&&head){head.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.10*touchValue,0,-.13*touchSide*touchValue)));}
   if(mode==='eating'){
     const t=worldTime-phaseStart,gone=Math.min(6,Math.floor(Math.max(0,t-.55)/.37));treats.children.forEach((p,i)=>p.visible=i>=gone);
   }
 }
 runtime={respond,toggleView(){actionCamera=false;close=!close;viewTarget=close?{pos:new THREE.Vector3(cat.position.x+.55,.48,cat.position.z+.85),target:cat.position.clone().add(new THREE.Vector3(0,.22,0))}:{pos:new THREE.Vector3(.57,.53,1.50),target:new THREE.Vector3(0,.22,.38)}}};
 // Start on the 3D cat to stroke; start on the room to orbit. The same
 // pointer gesture only earns one care action, and multi-touch cancels petting.
 const ray=new THREE.Raycaster(),pt=new THREE.Vector2(),canvas=renderer.domElement;
 let gesture=null;
 function hit(e){const r=canvas.getBoundingClientRect();pt.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pt,cam);return ray.intersectObject(cat,true).length>0}
 function finishStroke(e,cancel=false){
  if(!gesture||e.pointerId!==gesture.id)return;
  const g=gesture;gesture=null;touching=false;controls.enabled=true;
  $('touchHeart').classList.remove('active');document.body.dataset.stroking='false';
  if(!cancel&&!locked){interact('pet');}
 }
 canvas.addEventListener('pointerdown',e=>{
   if(gesture){finishStroke({pointerId:gesture.id},true);return}
   if(locked||!hit(e))return;
   e.preventDefault();e.stopImmediatePropagation();
   controls.enabled=false;canvas.setPointerCapture(e.pointerId);
   gesture={id:e.pointerId,x:e.clientX,y:e.clientY};
   touching=true;touchSide=0;
   if(state.b>=30){if(!restModes.has(mode))wait(15,'Pet');$('touchHeart').classList.add('active');document.body.dataset.stroking='true'}
 },true);
 canvas.addEventListener('pointermove',e=>{
   if(!gesture||e.pointerId!==gesture.id)return;
   e.preventDefault();e.stopImmediatePropagation();touchSide=THREE.MathUtils.clamp((e.clientX-gesture.x)/24,-1,1);gesture.x=e.clientX;gesture.y=e.clientY;
 },true);
 canvas.addEventListener('pointerup',e=>{if(gesture?.id===e.pointerId){e.stopImmediatePropagation();finishStroke(e)}},true);
 canvas.addEventListener('pointercancel',e=>finishStroke(e,true),true);
 canvas.addEventListener('lostpointercapture',e=>finishStroke(e,true),true);
 const ro=new ResizeObserver(()=>{let w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;cam.aspect=w/h;cam.updateProjectionMatrix();renderer.setSize(w,h)});ro.observe(host);
 $('loading').hidden=true;$('loading').style.display='none';document.body.dataset.ready='true';document.body.dataset.renderMode='webgl-3d';document.body.dataset.clips=Object.keys(clips).join(',');document.body.dataset.coherentKitten=String(Boolean(body.getObjectByName('Kitten_continuous_coat')||body.getObjectByName('Kitten continuous coat')));document.body.dataset.skinCount=String(body.getObjectsByProperty('isSkinnedMesh',true).length);document.body.dataset.blinkTargets=String(blinkMeshes.length);document.body.dataset.earBones=String(['Ear_L','Ear_R'].filter(n=>body.getObjectByName(n)).length);renderUI();
 const clock=new THREE.Clock();let last=0;
 renderer.setAnimationLoop(()=>{
 const dt=Math.min(.15,clock.getDelta());if(document.hidden)return;worldTime+=dt;
 if(turnStep){advanceTurn(dt)}
 else if(dest){
   const dx=dest.x-cat.position.x,dz=dest.z-cat.position.z,dist=Math.hypot(dx,dz);
   if(dist<.018){
     cat.position.copy(dest);velocity=0;
     if(legs.length){const [x,z]=legs.shift();dest.set(x,.035,z)}
     else {dest=null;const cb=after;after=null;cb?.()}
   }else{
     const wanted=Math.atan2(dx,dz),turn=wrapAngle(wanted-angle);
     if(Math.abs(turn)>.27&&startTurn(wanted)){advanceTurn(dt)}else{
     angle+=turn*(1-Math.exp(-dt*7));cat.rotation.y=angle;
     // Turn before advancing. The old root slid sideways while the
     // model was still facing the previous waypoint.
     const alignment=Math.max(0,Math.cos(turn)),headingGate=ease01((alignment-.42)/.58);
     const speed=travelSpeed*headingGate*Math.min(1,.32+dist*5);
     velocity+=(speed-velocity)*(1-Math.exp(-dt*5));
     const move=Math.min(dist,velocity*headingGate*dt);
     cat.position.x+=dx/dist*move;cat.position.z+=dz/dist*move;
     animateTravel(travelSpeed,move,dt);
     }
   }
 }else if(face!==null){
    const turn=wrapAngle(face-angle);
    if(startTurn(face)){advanceTurn(dt)}
    else{
     anim('Idle');angle+=turn*(1-Math.exp(-dt*8));cat.rotation.y=angle;
     if(Math.abs(turn)<.045){cat.rotation.y=angle=face;face=null;const cb=faceDone;faceDone=null;cb?.()}
    }
 }else if(mode==='settling'&&worldTime>timer){
    if(pendingWake)wake();else {notice('가 매트에서 포근하게 낮잠 자고 있어요.');phase('doze',14+Math.random()*8,'Doze')}
 }else if(mode==='doze'&&worldTime>timer){wake()}
 else if(mode==='waking'&&worldTime>timer){
    const next=pendingWake;pendingWake=null;wait(2.7,'Idle');if(next)respond(next);
 }else if(mode==='eating'||mode==='groom'||mode==='petted'||mode==='finish'){
    if(worldTime>timer){if(locked)complete();else wait(2.7,'Idle')}
 }else if(mode==='idle'&&!locked&&!touching&&worldTime>idleUntil)roam();
 if(ball.visible&&ballPath.length){
    const goal=ballPath[0],dx=goal.x-ball.position.x,dz=goal.z-ball.position.z,d=Math.hypot(dx,dz);
    if(d<.015){ball.position.x=goal.x;ball.position.z=goal.z;ballPath.shift()}
    else{const step=Math.min(d,dt*1.23);ball.position.x+=dx/d*step;ball.position.z+=dz/d*step;ball.rotation.x+=dz/d*step/.055;ball.rotation.z-=dx/d*step/.055}
    ball.position.y=.07+(ballPath.length?.028*Math.abs(Math.sin(worldTime*17)):0);
 }
 mixer.update(dt);
 touchValue=THREE.MathUtils.lerp(touchValue,touching&&state.b>=30?1:0,1-Math.exp(-dt*5));updatePose();expression();
 const g=groundY(cat.position.x,cat.position.z);cat.position.y=g;shadow.position.set(cat.position.x,g+.0015,cat.position.z);shadow.rotation.z=-cat.rotation.y;
 if(viewTarget){const f=1-Math.exp(-dt*9);cam.position.lerp(viewTarget.pos,f);controls.target.lerp(viewTarget.target,f);if(cam.position.distanceTo(viewTarget.pos)<.025)viewTarget=null}
 else if(!actionCamera){const delta=cat.position.clone().add(new THREE.Vector3(0,restModes.has(mode)?.14:.22,0)).sub(controls.target).multiplyScalar(1-Math.exp(-dt*(close?5:1.8)));controls.target.add(delta);cam.position.add(delta)}
 controls.update();renderer.render(scene,cam);
 if(worldTime-last>.4){last=worldTime;document.body.dataset.animation=cur;document.body.dataset.turnCount=String(turnCount);document.body.dataset.heading=angle.toFixed(4);document.body.dataset.position=cat.position.x.toFixed(4)+','+cat.position.z.toFixed(4);document.body.dataset.behavior=mode;document.body.dataset.safePosition=String(walkable(pos()));document.body.dataset.foodPieces=String(treats.visible?treats.children.filter(x=>x.visible).length:0);}
 });
}

