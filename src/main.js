import * as THREE from 'three';
import './style.css';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb4a0);
scene.fog = new THREE.Fog(0x9bb4a0, 24, 95);

const camera = new THREE.PerspectiveCamera(76, innerWidth / innerHeight, 0.1, 180);
camera.position.set(0, 1.7, 8);
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 0.72));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.BasicShadowMap;
document.querySelector('#app').prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdcebdc, 0x536044, 1.8));
const sun = new THREE.DirectionalLight(0xffedc9, 2.2);
sun.position.set(-18, 30, 12); sun.castShadow = true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);

function heightAt(x,z){return Math.sin(x*.16)*.48+Math.cos(z*.19)*.38+Math.sin((x+z)*.11)*.25;}
const size=150, segments=58, verts=[], indices=[];
for(let iz=0;iz<=segments;iz++) for(let ix=0;ix<=segments;ix++){
 const x=(ix/segments-.5)*size,z=(iz/segments-.5)*size;
 verts.push(x,heightAt(x,z),z);
}
for(let iz=0;iz<segments;iz++) for(let ix=0;ix<segments;ix++){
 const a=iz*(segments+1)+ix,b=a+1,c=a+segments+1,d=c+1;
 indices.push(a,c,b,b,c,d);
}
const groundGeo=new THREE.BufferGeometry();groundGeo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));groundGeo.setIndex(indices);groundGeo.computeVertexNormals();
const ground=new THREE.Mesh(groundGeo,new THREE.MeshStandardMaterial({color:0x567b43,roughness:1,flatShading:true}));ground.receiveShadow=true;scene.add(ground);

// scattered grass tufts and stones give the field scale without heavy assets
const tuftGeo=new THREE.ConeGeometry(.07,.42,3);
const tuftMat=new THREE.MeshStandardMaterial({color:0x78934c,roughness:1,flatShading:true});
for(let i=0;i<850;i++){
 const x=(Math.random()-.5)*size*.9,z=(Math.random()-.5)*size*.9;
 const tuft=new THREE.Mesh(tuftGeo,tuftMat);tuft.position.set(x,heightAt(x,z)+.16,z);tuft.rotation.z=(Math.random()-.5)*.35;tuft.rotation.y=Math.random()*Math.PI;scene.add(tuft);
}
const stoneMat=new THREE.MeshStandardMaterial({color:0x77796a,roughness:1,flatShading:true});
for(let i=0;i<38;i++){
 const x=(Math.random()-.5)*size*.8,z=(Math.random()-.5)*size*.8;
 const stone=new THREE.Mesh(new THREE.DodecahedronGeometry(.25+Math.random()*.55,0),stoneMat);
 stone.position.set(x,heightAt(x,z)+.15,z);stone.scale.y=.55;stone.rotation.set(Math.random(),Math.random(),Math.random());stone.castShadow=true;scene.add(stone);
}

// A simple low-poly goblin: enough to test movement and enemy pursuit.
const goblins=[];
function makeGoblin(x,z){
 const g=new THREE.Group();
 const skin=new THREE.MeshStandardMaterial({color:0x78934c,roughness:1,flatShading:true});
 const dark=new THREE.MeshStandardMaterial({color:0x35452c,roughness:1,flatShading:true});
 const eye=new THREE.MeshStandardMaterial({color:0xe9d9a0,emissive:0x332200});
 const body=new THREE.Mesh(new THREE.ConeGeometry(.48,.95,6),dark);body.position.y=.75;body.rotation.x=Math.PI;g.add(body);
 const head=new THREE.Mesh(new THREE.DodecahedronGeometry(.39,0),skin);head.position.set(0,1.42,0);head.scale.set(1,.85,.85);g.add(head);
 for(const side of [-1,1]){
  const ear=new THREE.Mesh(new THREE.ConeGeometry(.13,.52,4),skin);ear.position.set(side*.42,1.48,0);ear.rotation.z=-side*1.05;g.add(ear);
  const e=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),eye);e.position.set(side*.14,1.48,.33);g.add(e);
  const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.11,.48,3,5),skin);arm.position.set(side*.43,.78,.05);arm.rotation.z=side*.45;g.add(arm);
 }
 g.position.set(x,heightAt(x,z),z);g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});scene.add(g);goblins.push({mesh:g,speed:1.05+Math.random()*.35,phase:Math.random()*6,hp:3});
}
for(let i=0;i<7;i++){const a=Math.random()*Math.PI*2,r=13+Math.random()*13;makeGoblin(Math.cos(a)*r,Math.sin(a)*r);}
document.querySelector('#goblin-count').textContent='ГОБЛИНОВ: '+goblins.length;

const keys={};let started=false,health=100,last=performance.now(),damageCooldown=0;
let yaw=0,pitch=0;const velocity=new THREE.Vector3();let jumpHeight=0,jumpVelocity=0;
const intro=document.querySelector('#intro'),cross=document.querySelector('#crosshair');

// First-person arms and sword, attached to the camera so they follow the view.
const arms = new THREE.Group();
scene.add(camera);
camera.add(arms);
const skinMat = new THREE.MeshStandardMaterial({color:0xb98258,roughness:.9,flatShading:true});
const sleeveMat = new THREE.MeshStandardMaterial({color:0x66513b,roughness:1,flatShading:true});
const leatherMat = new THREE.MeshStandardMaterial({color:0x493326,roughness:1,flatShading:true});
const steelMat = new THREE.MeshStandardMaterial({color:0xb9c2c3,metalness:.72,roughness:.3});
const darkSteelMat = new THREE.MeshStandardMaterial({color:0x59666a,metalness:.65,roughness:.4});
const weaponArm = new THREE.Group();
arms.add(weaponArm);
function taperedLimb(a,b,rA,rB,material,parent=arms){
 const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),dir=end.clone().sub(start);
 const mesh=new THREE.Mesh(new THREE.CylinderGeometry(rB,rA,dir.length(),8,1),material);
 mesh.position.copy(start).add(end).multiplyScalar(.5);
 mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());parent.add(mesh);
}
function makeForearm(side,parent=arms){
 const elbow=[side*.57,-.62,-.72],wrist=[side*.43,-.34,-1.02];
 taperedLimb(elbow,wrist,.17,.125,sleeveMat,parent);
 const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.132,.17,.12,8),leatherMat);
 cuff.position.set(side*.44,-.37,-.99);cuff.rotation.z=side*.28;parent.add(cuff);
 const hand=new THREE.Mesh(new THREE.BoxGeometry(.19,.22,.19),skinMat);
 hand.position.set(side*.42,-.25,-1.07);hand.rotation.z=side*.12;parent.add(hand);
 for(let i=0;i<4;i++){const finger=new THREE.Mesh(new THREE.CapsuleGeometry(.035,.105,3,5),skinMat);finger.position.set(side*.42+(i-1.5)*.045,-.36,-1.13);finger.rotation.x=-.25;parent.add(finger);}
 const thumb=new THREE.Mesh(new THREE.CapsuleGeometry(.04,.11,3,5),skinMat);thumb.position.set(side*.29,-.27,-1.08);thumb.rotation.z=side*.9;parent.add(thumb);
}
makeForearm(-1);makeForearm(1,weaponArm);

// Sword: leather grip, crossguard and a tapered steel blade.
const sword = new THREE.Group();
sword.position.set(.48,-.31,-.92);
sword.rotation.z=-.30;
weaponArm.add(sword);
const blade=new THREE.Mesh(new THREE.BoxGeometry(.085,.78,.032),steelMat);
blade.position.set(0,.55,0);sword.add(blade);
const tip=new THREE.Mesh(new THREE.ConeGeometry(.06,.16,4),steelMat);
tip.position.set(0,1.02,0);sword.add(tip);
const fuller=new THREE.Mesh(new THREE.BoxGeometry(.012,.60,.036),darkSteelMat);
fuller.position.set(0,.55,-.019);sword.add(fuller);
const guard=new THREE.Mesh(new THREE.BoxGeometry(.34,.06,.075),darkSteelMat);
guard.position.y=.10;sword.add(guard);
const grip=new THREE.Mesh(new THREE.CylinderGeometry(.045,.05,.28,8),leatherMat);
grip.position.y=-.07;sword.add(grip);
const pommel=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),darkSteelMat);
pommel.position.y=-.23;sword.add(pommel);
arms.visible=false;
let attackCooldown=0,attackTime=0,attackDirection=1,attackVariant=0;
const bloodParticles=[];
function spawnBlood(enemy){
 const origin=new THREE.Vector3(enemy.mesh.position.x,enemy.mesh.position.y+1.05,enemy.mesh.position.z);
 for(let i=0;i<9;i++){
  const particle=new THREE.Mesh(new THREE.DodecahedronGeometry(.045+Math.random()*.035,0),new THREE.MeshBasicMaterial({color:i%3===0?0x8d1010:0xc51f24}));
  particle.position.copy(origin);scene.add(particle);
  const velocity=new THREE.Vector3((Math.random()-.5)*3,1.1+Math.random()*2.5,(Math.random()-.5)*3);
  bloodParticles.push({mesh:particle,velocity,life:.42+Math.random()*.28});
 }
}

const startBtn=document.querySelector('#start');
let audioContext=null;
function sound(freq,duration,type='sine',volume=.045,slide=0){
 if(!audioContext)return;const t=audioContext.currentTime,osc=audioContext.createOscillator(),gain=audioContext.createGain();
 osc.type=type;osc.frequency.setValueAtTime(freq,t);if(slide)osc.frequency.exponentialRampToValueAtTime(Math.max(35,freq+slide),t+duration);
 gain.gain.setValueAtTime(volume,t);gain.gain.exponentialRampToValueAtTime(.001,t+duration);osc.connect(gain);gain.connect(audioContext.destination);osc.start(t);osc.stop(t+duration);
}
function lock(){renderer.domElement.requestPointerLock?.();}
startBtn.addEventListener('click',()=>{started=true;audioContext??=new (window.AudioContext||window.webkitAudioContext)();audioContext.resume();intro.style.display='none';lock();});
document.addEventListener('pointerlockchange',()=>{const locked=document.pointerLockElement===renderer.domElement;cross.style.display=locked?'block':'none';if(started&&!locked){intro.style.display='flex';startBtn.textContent='ПРОДОЛЖИТЬ';}});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement!==renderer.domElement)return;yaw-=e.movementX*.0022;pitch-=e.movementY*.0018;pitch=Math.max(-1.35,Math.min(1.35,pitch));});
document.addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();});
document.addEventListener('keyup',e=>keys[e.code]=false);
function attack(){
 if(!started||document.pointerLockElement!==renderer.domElement||attackCooldown>0)return;
 attackCooldown=.48;attackTime=.30;attackDirection=attackVariant++%2===0?1:-1;sound(190,.16,'sawtooth',.025,-115);
 const forward=new THREE.Vector3();camera.getWorldDirection(forward);
 let target=null,best=3.1;
 for(const enemy of goblins){
  const aim=new THREE.Vector3(enemy.mesh.position.x,camera.position.y-.45,enemy.mesh.position.z);
  const to=aim.sub(camera.position);const distance=to.length();
  if(distance>best)continue;
  to.normalize();
  if(forward.dot(to)>.78){target=enemy;best=distance;}
 }
 if(target){
  sound(115,.11,'square',.055,-45);
  target.hp-=1;
  spawnBlood(target);
  target.mesh.scale.setScalar(.88);
  const away=new THREE.Vector3(target.mesh.position.x-camera.position.x,0,target.mesh.position.z-camera.position.z).normalize();
  target.mesh.position.addScaledVector(away,.42);
  if(target.hp<=0){
   scene.remove(target.mesh);
   goblins.splice(goblins.indexOf(target),1);
   document.querySelector('#goblin-count').textContent='ГОБЛИНОВ: '+goblins.length;
  }
 }
}
document.addEventListener('mousedown',e=>{if(e.button===0)attack();});

function animate(now){
 requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.04);last=now;
 if(started&&document.pointerLockElement===renderer.domElement){
  arms.visible=true;
  attackCooldown=Math.max(0,attackCooldown-dt);
  if(attackTime>0){attackTime=Math.max(0,attackTime-dt);const t=1-attackTime/.30,arc=Math.sin(t*Math.PI);weaponArm.rotation.x=-arc*.82;weaponArm.rotation.z=attackDirection*arc*.62;weaponArm.rotation.y=attackDirection*arc*.34;}
  else{weaponArm.rotation.x=THREE.MathUtils.lerp(weaponArm.rotation.x,0,Math.min(1,dt*13));weaponArm.rotation.z=THREE.MathUtils.lerp(weaponArm.rotation.z,0,Math.min(1,dt*13));weaponArm.rotation.y=THREE.MathUtils.lerp(weaponArm.rotation.y,0,Math.min(1,dt*13));}
  const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
  const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  const move=new THREE.Vector3();
  if(keys.KeyW)move.add(forward);if(keys.KeyS)move.sub(forward);if(keys.KeyD)move.add(right);if(keys.KeyA)move.sub(right);
  if(move.lengthSq())move.normalize();
  camera.position.addScaledVector(move,5.2*dt);
  if(keys.Space&&jumpHeight<=0.001){jumpVelocity=6.4;sound(155,.12,'triangle',.035,95);}
  const wasAirborne=jumpHeight>0;
  if(jumpHeight>0||jumpVelocity>0){jumpVelocity-=18*dt;jumpHeight=Math.max(0,jumpHeight+jumpVelocity*dt);if(jumpHeight===0){jumpVelocity=0;if(wasAirborne)sound(85,.10,'triangle',.045,-35);}}
  camera.position.x=THREE.MathUtils.clamp(camera.position.x,-size/2+3,size/2-3);
  camera.position.z=THREE.MathUtils.clamp(camera.position.z,-size/2+3,size/2-3);
  camera.position.y=heightAt(camera.position.x,camera.position.z)+1.7+jumpHeight;
  camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);
  for(let i=bloodParticles.length-1;i>=0;i--){const p=bloodParticles[i];p.life-=dt;p.velocity.y-=7*dt;p.mesh.position.addScaledVector(p.velocity,dt);p.mesh.scale.multiplyScalar(Math.max(0,1-dt*1.5));if(p.life<=0){scene.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();bloodParticles.splice(i,1);}}
  damageCooldown-=dt;
  for(const enemy of goblins){
   const p=enemy.mesh.position;const dx=camera.position.x-p.x,dz=camera.position.z-p.z;const dist=Math.hypot(dx,dz);
   if(dist>1.25){p.x+=dx/dist*enemy.speed*dt;p.z+=dz/dist*enemy.speed*dt;}
   p.y=heightAt(p.x,p.z);enemy.mesh.rotation.y=Math.atan2(dx,dz);
   enemy.mesh.position.y+=Math.sin(now*.006+enemy.phase)*.025;
   if(dist<1.45&&damageCooldown<=0){health=Math.max(0,health-7);damageCooldown=.65;document.querySelector('#hurt').style.opacity='.22';setTimeout(()=>document.querySelector('#hurt').style.opacity='0',110);document.querySelector('#health').textContent='ЗДОРОВЬЕ: '+health;}
  }
  if(health===0){started=false;document.exitPointerLock?.();intro.style.display='flex';intro.querySelector('h1').textContent='ТЫ ПАЛ';intro.querySelectorAll('p')[0].textContent='Гоблины оказались сильнее.';startBtn.textContent='ЗАНОВО';startBtn.onclick=()=>location.reload();}
 }
 renderer.render(scene,camera);
}
requestAnimationFrame(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
