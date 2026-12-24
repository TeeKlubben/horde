import * as THREE from 'three';
import './style.css';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb4a0);
scene.fog = new THREE.Fog(0x9bb4a0, 24, 95);

const camera = new THREE.PerspectiveCamera(76, innerWidth / innerHeight, 0.1, 180);
camera.position.set(0, 1.7, 8);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.querySelector('#app').prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdcebdc, 0x536044, 1.8));
const sun = new THREE.DirectionalLight(0xffedc9, 2.2);
sun.position.set(-18, 30, 12); sun.castShadow = true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);

function heightAt(x,z){return Math.sin(x*.16)*.48+Math.cos(z*.19)*.38+Math.sin((x+z)*.11)*.25;}
const size=150, segments=100, verts=[], indices=[];
for(let iz=0;iz<=segments;iz++) for(let ix=0;ix<=segments;ix++){
 const x=(ix/segments-.5)*size,z=(iz/segments-.5)*size;
 verts.push(x,heightAt(x,z),z);
}
for(let iz=0;iz<segments;iz++) for(let ix=0;ix<segments;ix++){
 const a=iz*(segments+1)+ix,b=a+1,c=a+segments+1,d=c+1;
 indices.push(a,c,b,b,c,d);
}
const groundGeo=new THREE.BufferGeometry();groundGeo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));groundGeo.setIndex(indices);groundGeo.computeVertexNormals();
const ground=new THREE.Mesh(groundGeo,new THREE.MeshStandardMaterial({color:0x567b43,roughness:1}));ground.receiveShadow=true;scene.add(ground);

// scattered grass tufts and stones give the field scale without heavy assets
const tuftGeo=new THREE.ConeGeometry(.07,.42,3);
const tuftMat=new THREE.MeshStandardMaterial({color:0x78934c,roughness:1});
for(let i=0;i<850;i++){
 const x=(Math.random()-.5)*size*.9,z=(Math.random()-.5)*size*.9;
 const tuft=new THREE.Mesh(tuftGeo,tuftMat);tuft.position.set(x,heightAt(x,z)+.16,z);tuft.rotation.z=(Math.random()-.5)*.35;tuft.rotation.y=Math.random()*Math.PI;scene.add(tuft);
}
const stoneMat=new THREE.MeshStandardMaterial({color:0x77796a,roughness:1});
for(let i=0;i<38;i++){
 const x=(Math.random()-.5)*size*.8,z=(Math.random()-.5)*size*.8;
 const stone=new THREE.Mesh(new THREE.DodecahedronGeometry(.25+Math.random()*.55,0),stoneMat);
 stone.position.set(x,heightAt(x,z)+.15,z);stone.scale.y=.55;stone.rotation.set(Math.random(),Math.random(),Math.random());stone.castShadow=true;scene.add(stone);
}

// A simple low-poly goblin: enough to test movement and enemy pursuit.
const goblins=[];
function makeGoblin(x,z){
 const g=new THREE.Group();
 const skin=new THREE.MeshStandardMaterial({color:0x78934c,roughness:1});
 const dark=new THREE.MeshStandardMaterial({color:0x35452c,roughness:1});
 const eye=new THREE.MeshStandardMaterial({color:0xe9d9a0,emissive:0x332200});
 const body=new THREE.Mesh(new THREE.ConeGeometry(.48,.95,6),dark);body.position.y=.75;body.rotation.x=Math.PI;g.add(body);
 const head=new THREE.Mesh(new THREE.DodecahedronGeometry(.39,0),skin);head.position.set(0,1.42,0);head.scale.set(1,.85,.85);g.add(head);
 for(const side of [-1,1]){
  const ear=new THREE.Mesh(new THREE.ConeGeometry(.13,.52,4),skin);ear.position.set(side*.42,1.48,0);ear.rotation.z=-side*1.05;g.add(ear);
  const e=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),eye);e.position.set(side*.14,1.48,.33);g.add(e);
  const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.11,.48,3,5),skin);arm.position.set(side*.43,.78,.05);arm.rotation.z=side*.45;g.add(arm);
 }
 g.position.set(x,heightAt(x,z),z);g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});scene.add(g);goblins.push({mesh:g,speed:1.05+Math.random()*.35,phase:Math.random()*6});
}
for(let i=0;i<7;i++){const a=Math.random()*Math.PI*2,r=13+Math.random()*13;makeGoblin(Math.cos(a)*r,Math.sin(a)*r);}
document.querySelector('#goblin-count').textContent='ГОБЛИНОВ: '+goblins.length;

const keys={};let started=false,health=100,last=performance.now(),damageCooldown=0;
let yaw=0,pitch=0;const velocity=new THREE.Vector3();
const intro=document.querySelector('#intro'),cross=document.querySelector('#crosshair');
const startBtn=document.querySelector('#start');
function lock(){renderer.domElement.requestPointerLock?.();}
startBtn.addEventListener('click',()=>{started=true;intro.style.display='none';lock();});
document.addEventListener('pointerlockchange',()=>{const locked=document.pointerLockElement===renderer.domElement;cross.style.display=locked?'block':'none';if(started&&!locked){intro.style.display='flex';startBtn.textContent='ПРОДОЛЖИТЬ';}});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement!==renderer.domElement)return;yaw-=e.movementX*.0022;pitch-=e.movementY*.0018;pitch=Math.max(-1.35,Math.min(1.35,pitch));});
document.addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();});
document.addEventListener('keyup',e=>keys[e.code]=false);
function animate(now){
 requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.04);last=now;
 if(started&&document.pointerLockElement===renderer.domElement){
  const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
  const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  const move=new THREE.Vector3();
  if(keys.KeyW)move.add(forward);if(keys.KeyS)move.sub(forward);if(keys.KeyD)move.add(right);if(keys.KeyA)move.sub(right);
  if(move.lengthSq())move.normalize();
  camera.position.addScaledVector(move,5.2*dt);
  camera.position.x=THREE.MathUtils.clamp(camera.position.x,-size/2+3,size/2-3);
  camera.position.z=THREE.MathUtils.clamp(camera.position.z,-size/2+3,size/2-3);
  camera.position.y=heightAt(camera.position.x,camera.position.z)+1.7;
  camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);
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
