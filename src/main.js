import * as THREE from 'three';
import './style.css';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87c9f2);
scene.fog = new THREE.Fog(0x9bd5f4, 105, 190);

const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 180);
camera.position.set(0, 1.7, 8);
const isMobileDevice = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
const renderer = new THREE.WebGLRenderer({ antialias: !isMobileDevice, powerPreference: isMobileDevice ? 'default' : 'high-performance' });
// Mobile GPUs render fewer pixels to reduce heat and battery drain.
renderer.setPixelRatio(isMobileDevice ? Math.min(devicePixelRatio, 1.25) * 0.85 : Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.shadowMap.enabled = !isMobileDevice;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.querySelector('#app').prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe6f0d7, 0x55452f, 1.9));
const fillLight = new THREE.DirectionalLight(0xc3d8ff, 0.55); fillLight.position.set(20, 12, -18); scene.add(fillLight);
const sun = new THREE.DirectionalLight(0xffe0ad, 2.8);
sun.position.set(-18, 30, 12); sun.castShadow = !isMobileDevice; sun.shadow.mapSize.set(isMobileDevice ? 512 : 2048,isMobileDevice ? 512 : 2048); sun.shadow.camera.left=-55;sun.shadow.camera.right=55;sun.shadow.camera.top=55;sun.shadow.camera.bottom=-55;sun.shadow.bias=-0.00025;sun.shadow.normalBias=.025;scene.add(sun);

// Visible sun disc and a soft halo in the clear daytime sky.
const sunDisc = new THREE.Mesh(
 new THREE.SphereGeometry(3.2, 24, 16),
 new THREE.MeshBasicMaterial({ color: 0xfff1bd, fog: false })
);
sunDisc.position.set(-72, 58, -112);
scene.add(sunDisc);
const sunHalo = new THREE.Mesh(
 new THREE.SphereGeometry(5.8, 24, 16),
 new THREE.MeshBasicMaterial({ color: 0xffe6a3, transparent: true, opacity: .2, depthWrite: false, fog: false })
);
sunHalo.position.copy(sunDisc.position);
scene.add(sunHalo);

 
// Soft white cumulus clouds above the playable valley.
const cloudMaterial=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0,fog:false});
const cloudCoreGeometry=new THREE.SphereGeometry(1,16,12);
const cloudPositions=[
 [-48,38,-55,1.0],[-12,43,-72,.82],[31,39,-58,1.05],[62,46,-22,.78],
 [-65,42,8,.9],[-28,47,45,.75],[18,41,62,1.0],[68,39,48,.82],
 [5,49,-18,.68]
];
const clouds=[];
for(const [x,y,z,scale] of cloudPositions){
 const cloud=new THREE.Group();
 const puffs=[
  [0,0,0,1.35,.58,.72],[-1.05,-.08,.02,.88,.48,.62],
  [.95,-.06,.08,1.02,.52,.7],[-.42,.38,.02,.92,.72,.68],
  [.48,.42,.04,.82,.68,.66],[1.55,-.16,.06,.62,.4,.52]
 ];
 for(const [px,py,pz,sx,sy,sz] of puffs){
  const puff=new THREE.Mesh(cloudCoreGeometry,cloudMaterial);
  puff.position.set(px,py,pz);puff.scale.set(sx,sy,sz);
  puff.castShadow=false;puff.receiveShadow=false;cloud.add(puff);
 }
 cloud.position.set(x,y,z);cloud.scale.setScalar(scale);
 scene.add(cloud);clouds.push(cloud);
}

function riverCenterZ(x){return -8+5*Math.sin(x*.04)+2*Math.sin(x*.11);}
function riverDepth(x,z){
 const d=Math.abs(z-riverCenterZ(x));
 const t=THREE.MathUtils.clamp((5.2-d)/2.1,0,1);
 return .62*t*t*(3-2*t);
}
function baseHeightAt(x,z){return Math.sin(x*.16)*.48+Math.cos(z*.19)*.38+Math.sin((x+z)*.11)*.25;}
function hillHeightAt(x,z){
 const dx=(x+27)/20,dz=(z+43)/17;
 const mainPeak=8.2*Math.exp(-.5*(dx*dx+dz*dz));
 const broadShoulder=2.1*Math.exp(-.5*((x+27)/29)**2-.5*((z+43)/25)**2);
 return mainPeak+broadShoulder;
}
function heightAt(x,z){return baseHeightAt(x,z)+hillHeightAt(x,z)-riverDepth(x,z);}
const size=150, segments=210, verts=[], uvs=[], indices=[];
for(let iz=0;iz<=segments;iz++) for(let ix=0;ix<=segments;ix++){
 const x=(ix/segments-.5)*size,z=(iz/segments-.5)*size;
 verts.push(x,heightAt(x,z),z);
 uvs.push(ix/segments,iz/segments);
}
for(let iz=0;iz<segments;iz++) for(let ix=0;ix<segments;ix++){
 const a=iz*(segments+1)+ix,b=a+1,c=a+segments+1,d=c+1;
 indices.push(a,c,b,b,c,d);
}
const groundGeo=new THREE.BufferGeometry();
groundGeo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
groundGeo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
const groundColors=[];
for(let iz=0;iz<=segments;iz++)for(let ix=0;ix<=segments;ix++){
 const x=(ix/segments-.5)*size,z=(iz/segments-.5)*size;
 const patch=Math.sin(x*.24+Math.cos(z*.18))*Math.cos(z*.29+x*.07);
 const shade=.76+patch*.12+Math.sin((x-z)*.41)*.055;
 groundColors.push(1,1,1);
}
groundGeo.setAttribute('color',new THREE.Float32BufferAttribute(groundColors,3));groundGeo.setIndex(indices);groundGeo.computeVertexNormals();
const groundCanvas=document.createElement('canvas');
 // One continuous, non-repeating meadow texture across the whole terrain.
 const texSize=1024;
 groundCanvas.width=groundCanvas.height=texSize;
 const groundCtx=groundCanvas.getContext('2d');
 const imageData=groundCtx.createImageData(texSize,texSize),pixels=imageData.data;
 // Non-periodic value-noise grids avoid the obvious square repeat pattern.
 function makeNoiseGrid(cells){
  const values=new Float32Array((cells+1)*(cells+1));
  for(let i=0;i<values.length;i++)values[i]=Math.random();
  return {cells,values};
 }
 const grids=[makeNoiseGrid(18),makeNoiseGrid(42),makeNoiseGrid(96),makeNoiseGrid(210)];
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
 function noiseAt(nx,ny,g){
  const n=g.cells,x=nx*n,y=ny*n,ix=Math.floor(x),iy=Math.floor(y),fx=smooth(x-ix),fy=smooth(y-iy),w=n+1,v=g.values;
  const a=THREE.MathUtils.lerp(v[iy*w+ix],v[iy*w+ix+1],fx);
  const b=THREE.MathUtils.lerp(v[(iy+1)*w+ix],v[(iy+1)*w+ix+1],fx);
  return THREE.MathUtils.lerp(a,b,fy);
 }
 const base=[66,91,47],light=[82,105,54],olive=[99,99,53],earth=[104,88,54],shade=[49,75,41];
 for(let y=0;y<texSize;y++)for(let x=0;x<texSize;x++){
  const nx=x/(texSize-1),ny=y/(texSize-1);
  const broad=noiseAt(nx,ny,grids[0])*.48+noiseAt(nx,ny,grids[1])*.34+noiseAt(nx,ny,grids[2])*.18;
  const fine=noiseAt(nx,ny,grids[3]);
  // Mostly green field; subtle, narrow mottling rather than camouflage-like blobs.
  let c=base.map((v,k)=>THREE.MathUtils.lerp(v,light[k],smooth((broad-.38)*1.25)*.52));
  const olivePatch=smooth((broad-.57)*2.1)*.20;
  const dryPatch=smooth((noiseAt(nx,ny,grids[1])-.72)*5)*.11;
  const darkPatch=smooth((.31-broad)*2.4)*.24;
  c=c.map((v,k)=>THREE.MathUtils.lerp(v,olive[k],olivePatch));
  c=c.map((v,k)=>THREE.MathUtils.lerp(v,earth[k],dryPatch));
  c=c.map((v,k)=>THREE.MathUtils.lerp(v,shade[k],darkPatch));
  // Restrained fine color variation gives a painted old-game texture, not sensor noise.
  const variation=(fine-.5)*5;
  const p=(y*texSize+x)*4;
  pixels[p]=Math.max(0,Math.min(255,Math.round(c[0]+variation)));
  pixels[p+1]=Math.max(0,Math.min(255,Math.round(c[1]+variation)));
  pixels[p+2]=Math.max(0,Math.min(255,Math.round(c[2]+variation*.65)));
  pixels[p+3]=255;
 }
 groundCtx.putImageData(imageData,0,0);
 const groundTexture=new THREE.CanvasTexture(groundCanvas);
 groundTexture.colorSpace=THREE.SRGBColorSpace;
 groundTexture.wrapS=groundTexture.wrapT=THREE.RepeatWrapping;
 groundTexture.repeat.set(1,1);
 groundTexture.magFilter=THREE.NearestFilter;
 groundTexture.minFilter=THREE.NearestMipmapNearestFilter;
 groundTexture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),isMobileDevice?2:8);
 const ground=new THREE.Mesh(groundGeo,new THREE.MeshStandardMaterial({color:0xffffff,map:groundTexture,vertexColors:true,roughness:1,flatShading:false}));ground.receiveShadow=true;scene.add(ground);

// Dense but lightweight instanced grass: individual blades catch light and create a readable silhouette.
{
 const bladeGeo=new THREE.ConeGeometry(.012,.085,4);
 const bladeMats=[
  new THREE.MeshStandardMaterial({color:0x78964a,roughness:1}),
  new THREE.MeshStandardMaterial({color:0x9aa95a,roughness:1}),
  new THREE.MeshStandardMaterial({color:0x536f3b,roughness:1})
 ];
 const grassTufts=isMobileDevice?120:1850;
 const count=grassTufts*3, batches=bladeMats.map(mat=>{const mesh=new THREE.InstancedMesh(bladeGeo,mat,count);mesh.castShadow=false;mesh.receiveShadow=true;scene.add(mesh);return mesh;});
 const used=[0,0,0],dummy=new THREE.Object3D();
 for(let i=0;i<grassTufts;i++){
  const x=(Math.random()-.5)*size*.92,z=(Math.random()-.5)*size*.92;
  if(Math.abs(z-riverCenterZ(x))<5.35)continue;
  const y=heightAt(x,z);
  for(let b=0;b<3;b++){
   const type=Math.random()<.58?0:(Math.random()<.55?1:2),mesh=batches[type],idx=used[type]++;
   if(idx>=count)continue;
   const a=Math.random()*Math.PI*2,h=.04+Math.random()*.055;
   dummy.position.set(x+(Math.random()-.5)*.22,y+h*.45,z+(Math.random()-.5)*.22);
   dummy.scale.set(.7+Math.random()*.7,h,.7+Math.random()*.7);
   dummy.rotation.set((Math.random()-.5)*.22, a,(Math.random()-.5)*.32);
   dummy.updateMatrix();mesh.setMatrixAt(idx,dummy.matrix);
  }
 }
 batches.forEach((mesh,i)=>{mesh.count=used[i];mesh.instanceMatrix.needsUpdate=true;});
 // Tiny warm flowers appear only in scattered clumps, not as a uniform carpet.
 const flowerGeo=new THREE.SphereGeometry(.055,7,5);
 const flowerMat=new THREE.MeshStandardMaterial({color:0xe6c56f,roughness:.8,emissive:0x38220b});
 const flowerCount=isMobileDevice?28:115;
 const flowers=new THREE.InstancedMesh(flowerGeo,flowerMat,flowerCount);
 for(let i=0;i<flowerCount;i++){
  const x=(Math.random()-.5)*size*.88,z=(Math.random()-.5)*size*.88;
  const y=heightAt(x,z)+.22;dummy.position.set(x,y,z);dummy.scale.setScalar(.65+Math.random()*.65);dummy.rotation.set(0,Math.random()*6,0);dummy.updateMatrix();flowers.setMatrixAt(i,dummy.matrix);
 }
 scene.add(flowers);
}

 // A winding river cuts through the field. Its channel is lowered in heightAt().
 function makeRiverStrip(innerOffset,outerOffset,material,segments=190){
  const positions=[],indices=[];
  for(let i=0;i<=segments;i++){
   const x=-size/2+i/segments*size,center=riverCenterZ(x);
   const wobble=Math.sin(x*.31)*.12+Math.sin(x*.73)*.055;
   const left=center+innerOffset+wobble,right=center+outerOffset+wobble;
   const surfaceY=material===waterMat?baseHeightAt(x,left)-.22:heightAt(x,left)+.025;
   const surfaceY2=material===waterMat?baseHeightAt(x,right)-.22:heightAt(x,right)+.025;
   positions.push(x,surfaceY,left,x,surfaceY2,right);
   if(i<segments){const a=i*2,b=a+1,c=a+2,d=a+3;indices.push(a,c,b,b,c,d);}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,material);mesh.receiveShadow=true;scene.add(mesh);return mesh;
 }
 const bankMat=new THREE.MeshStandardMaterial({color:0x8c8054,roughness:1,flatShading:true});
 const waterMat=new THREE.MeshStandardMaterial({color:0x287f91,roughness:.22,metalness:.12,flatShading:true,side:THREE.DoubleSide});
 const waterHighlight=new THREE.MeshStandardMaterial({color:0x9bd8d0,roughness:.28,transparent:true,opacity:.72,side:THREE.DoubleSide});
 makeRiverStrip(-5.1,-3.0,bankMat);
 makeRiverStrip(3.0,5.1,bankMat);
 makeRiverStrip(-2.95,2.95,waterMat);
 // A few pale, broken surface streaks suggest moving water without distracting from play.
 for(let i=0;i<24;i++){
  const x=-size/2+8+i*5.7,center=riverCenterZ(x),z=center+(Math.random()-.5)*3.8;
  const streak=new THREE.Mesh(new THREE.BoxGeometry(1.1+Math.random()*1.8,.018,.055),waterHighlight);
  streak.position.set(x,baseHeightAt(x,z)-.16,z);streak.rotation.y=(Math.random()-.5)*.16;scene.add(streak);
 }

// Low-poly field stones: a handful of shared, hand-shaped meshes rendered as instances.
{
 const stoneMats=[
  new THREE.MeshStandardMaterial({color:0x77796f,roughness:1,flatShading:true}),
  new THREE.MeshStandardMaterial({color:0x918b79,roughness:1,flatShading:true}),
  new THREE.MeshStandardMaterial({color:0x626b66,roughness:1,flatShading:true}),
  new THREE.MeshStandardMaterial({color:0x827b69,roughness:1,flatShading:true})
 ];
 const rockGeometries=[];
 for(let variant=0;variant<6;variant++){
  const geo=new THREE.IcosahedronGeometry(1,1);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
   const wave=Math.sin(x*13.7+variant*4.1)*Math.cos(z*11.3-y*7.9+variant*2.7);
   const fine=Math.sin((x+y*1.7-z*.8)*23+variant*8.3);
   const radius=1+wave*.105+fine*.035;
   pos.setXYZ(i,x*radius,y*radius*(y<-.25?.78:1),z*radius);
  }
  pos.needsUpdate=true;geo.computeVertexNormals();rockGeometries.push(geo);
 }
 const maxInstances=isMobileDevice?90:150;
 const batches=rockGeometries.map(geo=>stoneMats.map(mat=>{
  const mesh=new THREE.InstancedMesh(geo,mat,maxInstances);
  mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;
 }));
 const used=Array(rockGeometries.length).fill(0).map(()=>Array(stoneMats.length).fill(0));
 const dummy=new THREE.Object3D();
 const addStone=(x,y,z,sx,sy,sz,rx,ry,rz,shape,material)=>{
  const batch=batches[shape][material],index=used[shape][material];
  if(index>=maxInstances)return;
  dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);
  dummy.updateMatrix();batch.setMatrixAt(index,dummy.matrix);used[shape][material]++;
 };
 const stoneCount=isMobileDevice?38:62;
 for(let i=0;i<stoneCount;i++){
  const x=(Math.random()-.5)*size*.82,z=(Math.random()-.5)*size*.82;
  const r=.34+Math.random()*.72,y=heightAt(x,z);
  const shape=Math.floor(Math.random()*rockGeometries.length);
  const material=Math.floor(Math.random()*stoneMats.length);
  const sx=r*(.88+Math.random()*.34),sy=r*(.48+Math.random()*.25),sz=r*(.78+Math.random()*.38);
  addStone(x,y+sy*.48,z,sx,sy,sz,(Math.random()-.5)*.16,Math.random()*Math.PI*2,(Math.random()-.5)*.14,shape,material);
  // A few broken shoulders make clusters look like rock, not stacked spheres.
  if(Math.random()>.48){
   const chipR=r*(.22+Math.random()*.16);
   const chipShape=Math.floor(Math.random()*rockGeometries.length);
   addStone(x+(Math.random()-.5)*r*.9,y+sy*.72,z+(Math.random()-.5)*r*.75,
    chipR,chipR*(.55+Math.random()*.25),chipR*.82,
    (Math.random()-.5)*.3,Math.random()*Math.PI*2,(Math.random()-.5)*.25,
    chipShape,Math.random()<.7?material:Math.floor(Math.random()*stoneMats.length));
  }
 }
 for(let s=0;s<batches.length;s++)for(let m=0;m<batches[s].length;m++){
  batches[s][m].count=used[s][m];batches[s][m].instanceMatrix.needsUpdate=true;
 }
}
 
// A small wooden military outpost built into the uneven terrain.
const campBarriers=[];
const campObstacles=[];
const campClimbables=[];
const campGates=[];
let gateOpen=false,gateTarget=0;
function buildMilitaryCamp(){
 const wood=new THREE.MeshStandardMaterial({color:0x68472b,roughness:1,flatShading:true});
 const woodLight=new THREE.MeshStandardMaterial({color:0x91663b,roughness:1,flatShading:true});
 const rope=new THREE.MeshStandardMaterial({color:0x493622,roughness:1});
 const canvasA=new THREE.MeshStandardMaterial({color:0x9b865d,roughness:1,side:THREE.DoubleSide,flatShading:true});
 const canvasB=new THREE.MeshStandardMaterial({color:0x77734e,roughness:1,side:THREE.DoubleSide,flatShading:true});
 const dark=new THREE.MeshStandardMaterial({color:0x30271d,roughness:1,side:THREE.DoubleSide});
 const campX=30,campZ=-30,halfW=13,halfD=11;
 const postRadius=.17,wallHeight=2.65,spacing=.72;
 function box(x,y,z,sx,sy,sz,mat){
  const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);
  m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;
 }
 function stake(x,z){
  const y=heightAt(x,z);
  const shaft=new THREE.Mesh(new THREE.CylinderGeometry(postRadius*.72,postRadius,wallHeight-.22,5),wood);
  shaft.position.set(x,y+(wallHeight-.22)/2,z);shaft.castShadow=true;scene.add(shaft);
  const point=new THREE.Mesh(new THREE.ConeGeometry(postRadius, .48,5),woodLight);
  point.position.set(x,y+wallHeight-.22+.12,z);point.castShadow=true;scene.add(point);
 }
 function palisade(x1,z1,x2,z2,gapCenter=null,gapWidth=0){
  const length=Math.hypot(x2-x1,z2-z1),steps=Math.ceil(length/spacing);
  const points=[];
  for(let i=0;i<=steps;i++){
   const t=i/steps,x=THREE.MathUtils.lerp(x1,x2,t),z=THREE.MathUtils.lerp(z1,z2,t);
   points.push({x,z,d:t*length});
   if(gapCenter!==null&&Math.abs(t*length-gapCenter)<gapWidth/2)continue;
   stake(x,z);
  }
  // Short rail sections follow the wall instead of creating long misplaced beams.
  for(let i=0;i<points.length-1;i++){
   const a=points[i],b=points[i+1],midD=(a.d+b.d)/2;
   if(gapCenter!==null&&Math.abs(midD-gapCenter)<gapWidth/2+.15)continue;
   const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
   const angle=Math.atan2(-dz,dx),mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,my=heightAt(mx,mz);
   for(const [h,mat] of [[1.05,woodLight],[1.95,wood]]){
    const beam=box(mx,my+h,mz,len+.08,.13,.14,mat);
    beam.rotation.y=angle;
   }
   campBarriers.push({x1:a.x,z1:a.z,x2:b.x,z2:b.z});
  }
 }
 // Four-sided palisade, with a broad entrance in the front wall.
 palisade(campX-halfW,campZ-halfD,campX+halfW,campZ-halfD);
 palisade(campX+halfW,campZ-halfD,campX+halfW,campZ+halfD);
 palisade(campX+halfW,campZ+halfD,campX-halfW,campZ+halfD);
 palisade(campX-halfW,campZ+halfD,campX-halfW,campZ-halfD,halfD,5.2);
 // Double gate mounted directly in the west-wall opening.
 const gateZ=campZ,gateX=campX-halfW,gateY=heightAt(gateX,gateZ);
 for(const side of [-1,1]){
  const pivot=new THREE.Group();
  pivot.position.set(gateX,gateY,gateZ+side*2.6);
  scene.add(pivot);
  const leaf=new THREE.Mesh(new THREE.BoxGeometry(.18,2.16,2.6),wood);
  leaf.position.set(0,1.08,-side*1.3);
  leaf.castShadow=true;leaf.receiveShadow=true;pivot.add(leaf);
  for(let k=0;k<4;k++){
   const brace=new THREE.Mesh(new THREE.BoxGeometry(.23,.12,.12),woodLight);
   brace.position.set(.03,.25+k*.5,-side*1.3);pivot.add(brace);
  }
  campGates.push({pivot,side});
 }

 // Watchtowers at the back corners, with raised decks, roofs and visible ladders.
 function tower(x,z){
  const base=heightAt(x,z),deckY=base+3.15;
  for(const dx of [-.85,.85])for(const dz of [-.85,.85]){
   const post=new THREE.Mesh(new THREE.CylinderGeometry(.13,.18,3.2,5),wood);
   post.position.set(x+dx,base+1.6,z+dz);post.castShadow=true;scene.add(post);
  }
  const deck=box(x,deckY,z,2.25,.24,2.25,woodLight);
  // Guard rails leave a clear doorway on the camp-facing side for the ladder.
  for(let i=0;i<5;i++){
   const px=x-1.03+i*.515;
   box(px,deckY+.62,z-1.03,.09,1.05,.09,wood);
   if(Math.abs(px-x)>.48)box(px,deckY+.62,z+1.03,.09,1.05,.09,wood);
  }
  for(let i=0;i<5;i++){
   const pz=z-1.03+i*.515;
   box(x-1.03,deckY+.62,pz,.09,1.05,.09,wood);
   box(x+1.03,deckY+.62,pz,.09,1.05,.09,wood);
  }
  box(x,deckY+.18,z-1.03,2.1,.12,.12,woodLight);
  box(x-.77,deckY+.18,z+1.03,.55,.12,.12,woodLight);
  box(x+.77,deckY+.18,z+1.03,.55,.12,.12,woodLight);
  campClimbables.push({x,z,base,deckY,halfWidth:.72,footZ:z+1.55,topZ:z-.75});
  const roof=new THREE.Mesh(new THREE.ConeGeometry(1.75,1.55,4),wood);
  roof.position.set(x,deckY+2.05,z);roof.rotation.y=Math.PI/4;roof.castShadow=true;scene.add(roof);
  // A leaning ladder with two rails and evenly spaced rungs.
  const ladder=new THREE.Group();ladder.position.set(x,base,z+1.35);ladder.rotation.x=-.28;scene.add(ladder);
  for(const side of [-1,1]){
   const rail=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,3.55,5),woodLight);
   rail.position.set(side*.48,1.65,0);ladder.add(rail);
  }
  for(let i=0;i<10;i++){
   const rung=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,.92,5),wood);
   rung.rotation.z=Math.PI/2;rung.position.set(0,.22+i*.34,0);ladder.add(rung);
  }
  ladder.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 }
 tower(campX-halfW+1.7,campZ-halfD+1.7);
 tower(campX+halfW-1.7,campZ-halfD+1.7);
 // Canvas tents: low-poly conical covers, dark entrances and ridge poles.
 function tent(x,z,radius,height,material,rotation=0){
  const y=heightAt(x,z);
  const body=new THREE.Mesh(new THREE.ConeGeometry(radius,height,5,1,true),material);
  body.position.set(x,y+height/2,z);body.rotation.y=rotation;body.castShadow=true;body.receiveShadow=true;scene.add(body);
  const opening=new THREE.Mesh(new THREE.ConeGeometry(radius*.3,height*.48,3,1,true),dark);
  opening.position.set(x,y+height*.24,z+radius*.78);opening.rotation.y=Math.PI;scene.add(opening);
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,height+.25,5),wood);
  pole.position.set(x,y+(height+.25)/2,z);pole.castShadow=true;scene.add(pole);
  const guylineMat=rope;
  for(const side of [-1,1]){
   const lineGeo=new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(x,y+height*.72,z),
    new THREE.Vector3(x+side*radius*1.35,y+.08,z+radius*.45)
   ]);
   const line=new THREE.Line(lineGeo,guylineMat);scene.add(line);
  }
 }
 tent(campX-5,campZ-2,2.15,3.1,canvasA,.2);
 tent(campX+4.5,campZ-2.8,2.0,2.85,canvasB,-.35);
 tent(campX+1,campZ+5.2,1.65,2.45,canvasA,.7);
 campObstacles.push({x:campX-5,z:campZ-2,r:2.05,height:3.1,baseY:heightAt(campX-5,campZ-2)},{x:campX+4.5,z:campZ-2.8,r:1.9,height:2.85,baseY:heightAt(campX+4.5,campZ-2.8)},{x:campX+1,z:campZ+5.2,r:1.55,height:2.45,baseY:heightAt(campX+1,campZ+5.2)});

 // Supply crates and a simple central fire ring make the outpost feel occupied.
 const crateMat=new THREE.MeshStandardMaterial({color:0x76502f,roughness:1,flatShading:true});
 for(const [x,z] of [[campX-7,campZ+5],[campX+7,campZ+5],[campX+7,campZ-5]]){
  const crate=box(x,heightAt(x,z)+.42,z,.9,.82,.9,crateMat);
  for(let i=-1;i<=1;i++)box(x+i*.25,heightAt(x,z)+.44,z+.46,.055,.76,.035,woodLight);
 }
 campObstacles.push({x:campX-7,z:campZ+5,r:.62,height:.82,baseY:heightAt(campX-7,campZ+5),halfX:.45,halfZ:.45,crate:true},{x:campX+7,z:campZ+5,r:.62,height:.82,baseY:heightAt(campX+7,campZ+5),halfX:.45,halfZ:.45,crate:true},{x:campX+7,z:campZ-5,r:.62,height:.82,baseY:heightAt(campX+7,campZ-5),halfX:.45,halfZ:.45,crate:true});
 const fireX=campX-1,fireZ=campZ+1,fireY=heightAt(fireX,fireZ);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.8,.16,5,9),stoneMat);
 ring.rotation.x=Math.PI/2;ring.position.set(fireX,fireY+.13,fireZ);scene.add(ring);
 const logs=box(fireX,fireY+.25,fireZ,.95,.12,.16,wood);logs.rotation.y=.7;
 const logs2=box(fireX,fireY+.27,fireZ,.95,.12,.16,wood);logs2.rotation.y=-.7;
 const flame=new THREE.Mesh(new THREE.ConeGeometry(.28,.85,5),new THREE.MeshBasicMaterial({color:0xff9a32}));
 flame.position.set(fireX,fireY+.72,fireZ);scene.add(flame);
 const fireLight=new THREE.PointLight(0xff9a48,1.5,9);fireLight.position.set(fireX,fireY+1,fireZ);scene.add(fireLight);
}
buildMilitaryCamp();

// Sparse, rounded trees scattered across the field.
{
 const bark=new THREE.MeshStandardMaterial({color:0x68472f,roughness:1,flatShading:false});
 const barkLight=new THREE.MeshStandardMaterial({color:0x876044,roughness:1,flatShading:false});
 const leafMats=[
  new THREE.MeshStandardMaterial({color:0x315d36,roughness:1,flatShading:true}),
  new THREE.MeshStandardMaterial({color:0x47783b,roughness:1,flatShading:true}),
  new THREE.MeshStandardMaterial({color:0x679448,roughness:1,flatShading:true}),
  new THREE.MeshStandardMaterial({color:0x91ad50,roughness:1,flatShading:true}),
  new THREE.MeshStandardMaterial({color:0xb1b85a,roughness:1,flatShading:true})
 ];
 const placed=[];
 for(let attempt=0;attempt<900&&placed.length<(isMobileDevice?10:16);attempt++){
  const x=(Math.random()-.5)*size*.86,z=(Math.random()-.5)*size*.86;
  if(Math.abs(z-riverCenterZ(x))<8)continue;
  if(Math.hypot(x,z-8)<13)continue; // keep the starting area open
  if(Math.hypot(x-5,z-1)<9)continue; // merchant area
  if(Math.hypot(x-30,z+30)<19)continue; // military camp
  if(placed.some(p=>Math.hypot(x-p.x,z-p.z)<10))continue;
  const y=heightAt(x,z),height=4.4+Math.random()*2.0,radius=1.35+Math.random()*.72;
  const tree=new THREE.Group();
  tree.position.set(x,y,z);
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.16,.48,height*.76,7),bark);
  trunk.position.y=height*.36;trunk.castShadow=true;trunk.receiveShadow=true;tree.add(trunk);
  const branchCount=2+Math.floor(Math.random()*2);
  for(let b=0;b<branchCount;b++){
   const angle=b*Math.PI*2/branchCount+Math.random()*.35;
   const limb=new THREE.Mesh(new THREE.CylinderGeometry(.07,.15,height*.3,7),barkLight);
   limb.position.set(Math.cos(angle)*.48,height*.57,Math.sin(angle)*.48);
   limb.rotation.z=Math.cos(angle)*-.72;limb.rotation.x=Math.sin(angle)*.72;limb.castShadow=true;tree.add(limb);
  }
  const crownY=height*.77;
  // Layered canopy clusters give each tree a soft, broad silhouette rather than a single polygon ball.
  for(let k=0;k<7;k++){
   const angle=k*Math.PI*2/7+Math.random()*.35,scale=.62+Math.random()*.42;
   const puff=new THREE.Mesh(new THREE.IcosahedronGeometry(radius*scale,1),leafMats[Math.floor(Math.random()*leafMats.length)]);
   puff.position.set(Math.cos(angle)*radius*.68,crownY+(Math.random()-.5)*1.05,Math.sin(angle)*radius*.68);
   puff.scale.set(.88+Math.random()*.34,.78+Math.random()*.48,.86+Math.random()*.32);
   puff.rotation.set((Math.random()-.5)*.28,angle,(Math.random()-.5)*.24);
   puff.castShadow=true;puff.receiveShadow=true;tree.add(puff);
  }
  const top=new THREE.Mesh(new THREE.IcosahedronGeometry(radius*.82,1),leafMats[Math.floor(Math.random()*leafMats.length)]);
  top.position.set(0,crownY+radius*.62,0);top.scale.set(.92,1.12,.96);top.castShadow=true;tree.add(top);
  scene.add(tree);
  placed.push({x,z});
  campObstacles.push({x,z,r:radius*.78,height:height*.72,baseY:y});
 }
}

// Skeletal archers keep their distance and fire physical arrows at the player.
function makeSkeletonArcher(x,z){
 const g=new THREE.Group();
 const bone=new THREE.MeshStandardMaterial({color:0xd8cfad,roughness:.92});
 const boneLight=new THREE.MeshStandardMaterial({color:0xf0e6c8,roughness:.85});
 const dark=new THREE.MeshStandardMaterial({color:0x28251f,roughness:1});
 const leather=new THREE.MeshStandardMaterial({color:0x55402b,roughness:1});
 const metal=new THREE.MeshStandardMaterial({color:0x77766b,metalness:.45,roughness:.65});
 const part=(geo,mat,parent,pos,scale)=>{const m=new THREE.Mesh(geo,mat);m.position.set(...pos);if(scale)m.scale.set(...scale);parent.add(m);return m;};
 part(new THREE.CapsuleGeometry(.22,.48,4,7),bone,g,[0,.91,0],[.9,1,.65]);
 // Rib cage and spine.
 for(let i=0;i<4;i++){
  const rib=new THREE.Mesh(new THREE.TorusGeometry(.23-i*.012,.035,5,12,Math.PI),boneLight);
  rib.position.set(0,1.15-i*.16,.08);rib.rotation.z=Math.PI;g.add(rib);
 }
 part(new THREE.CylinderGeometry(.045,.055,.62,6),bone,g,[0,.98,-.015]);
 const head=new THREE.Group();head.position.set(0,1.58,.015);g.add(head);
 part(new THREE.SphereGeometry(.29,12,10),boneLight,head,[0,0,0],[1,.94,.86]);
 part(new THREE.BoxGeometry(.31,.2,.3),bone,head,[0,-.19,.075]);
 part(new THREE.ConeGeometry(.075,.22,5),bone,head,[0,-.08,.27]);
 for(const side of [-1,1]){
  part(new THREE.SphereGeometry(.095,8,6),dark,head,[side*.115,.015,.235],[1,.85,.55]);
  part(new THREE.SphereGeometry(.035,7,5),new THREE.MeshBasicMaterial({color:0xff9a42}),head,[side*.115,.015,.27]);
  part(new THREE.ConeGeometry(.09,.28,4),bone,g,[side*.32,1.58,0],[1,.55,.55]).rotation.z=-side*.9;
 }
 const arms=[];
 for(const side of [-1,1]){
  const shoulder=new THREE.Group();shoulder.position.set(side*.28,1.32,0);g.add(shoulder);
  part(new THREE.CapsuleGeometry(.075,.31,3,5),bone,shoulder,[0,-.2,0]);
  const elbow=new THREE.Group();elbow.position.set(0,-.38,0);shoulder.add(elbow);
  part(new THREE.CapsuleGeometry(.065,.29,3,5),boneLight,elbow,[0,-.18,.015]);
  part(new THREE.SphereGeometry(.085,7,5),bone,elbow,[0,-.35,.04]);
  arms.push({shoulder,elbow,side});
 }
 const legs=[];
 for(const side of [-1,1]){
  const hip=new THREE.Group();hip.position.set(side*.14,.55,0);g.add(hip);
  part(new THREE.CapsuleGeometry(.085,.3,3,5),bone,hip,[0,-.18,0]);
  const knee=new THREE.Group();knee.position.set(0,-.36,0);hip.add(knee);
  part(new THREE.CapsuleGeometry(.07,.28,3,5),boneLight,knee,[0,-.17,.02]);
  part(new THREE.BoxGeometry(.17,.1,.28),leather,knee,[0,-.33,.1]);
  legs.push({hip,knee,side});
 }
 // Curved wooden bow held in the left hand.
 const bow=new THREE.Group();bow.position.set(-.49,1.08,.30);g.add(bow);
 const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,-.43,0),new THREE.Vector3(-.2,-.25,0),new THREE.Vector3(-.24,0,0),new THREE.Vector3(-.2,.25,0),new THREE.Vector3(0,.43,0)]);
 part(new THREE.TubeGeometry(curve,18,.035,5,false),leather,bow,[0,0,0]);
 const string=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,-.43,.01),new THREE.Vector3(.36,0,.01),new THREE.Vector3(0,.43,.01)]);
 bow.add(new THREE.Line(string,new THREE.LineBasicMaterial({color:0xe5d9bb})));
 // Replace the disconnected arm pose with clear bone links that physically meet the bow and string.
 arms.forEach(a=>{a.shoulder.visible=false;});
 const link=(a,b,radius,material)=>{
  const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),delta=B.clone().sub(A);
  const mesh=new THREE.Mesh(new THREE.CapsuleGeometry(radius,Math.max(.01,delta.length()-radius*2),4,6),material);
  mesh.position.copy(A).add(B).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
  g.add(mesh);mesh.castShadow=true;return mesh;
 };
 const joint=(p,r=.085)=>part(new THREE.SphereGeometry(r,8,6),boneLight,g,p);
 // Left arm: shoulder -> elbow -> hand wrapped around the bow grip.
 const leftShoulder=[-.28,1.32,.01],leftElbow=[-.49,1.27,.20],leftHand=[-.49,1.22,.34];
 link(leftShoulder,leftElbow,.075,bone);
 link(leftElbow,leftHand,.065,boneLight);
 joint(leftElbow);joint(leftHand,.075);
 // Bow is centered directly in the left palm, not floating beside the skeleton.
 bow.position.set(-.49,1.22,.35);
 bow.rotation.z=0;
 const grip=part(new THREE.CylinderGeometry(.055,.055,.18,7),leather,bow,[0,0,0]);
 // Right arm crosses the chest and draws the bowstring toward the sternum.
 const rightShoulder=[.28,1.32,.01],rightElbow=[.17,1.38,.22],rightHand=[-.10,1.25,.42];
 link(rightShoulder,rightElbow,.075,bone);
 link(rightElbow,rightHand,.065,boneLight);
 joint(rightElbow);joint(rightHand,.075);
 const drawFingers=part(new THREE.CapsuleGeometry(.025,.12,3,5),boneLight,g,[-.14,1.25,.47]);
 drawFingers.rotation.z=-.3;
 // Keep the string taut and visible from the bow tips to the drawing hand.
 const quiver=part(new THREE.CylinderGeometry(.095,.12,.55,7),leather,g,[.28,1.22,-.27]);quiver.rotation.z=-.22;
 for(let i=0;i<3;i++){const shaft=part(new THREE.CylinderGeometry(.012,.012,.7,5),boneLight,g,[.25+i*.045,1.53,-.27]);shaft.rotation.z=-.08;}
 g.position.set(x,heightAt(x,z),z);
 g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 scene.add(g);
 goblins.push({netId:nextEnemyNetId++,mesh:g,head,arms,legs,isBrute:false,isArcher:true,radius:.4,xp:45,gold:9,damage:12,attackRange:16,attackDuration:1.05,speed:2.05,phase:Math.random()*6,hp:4,attackCooldown:1.2+Math.random(),attackTime:0,attackHit:false,attackSide:-1,stepTimer:Math.random()*.5,growlTimer:99,path:[],pathTimer:0,pathTargetX:Infinity,pathTargetZ:Infinity});
}
const enemyArrowProjectiles=[];

// Fully articulated low-poly goblins with walking and attack animations.
let nextEnemyNetId=1;
const goblins=[];
function makeGoblin(x,z,isBrute=false){
 const g=new THREE.Group();
 const skin=new THREE.MeshStandardMaterial({color:isBrute?0x657d3d:0x78934c,roughness:1,flatShading:false});
 const bellyMat=new THREE.MeshStandardMaterial({color:0x899e59,roughness:1,flatShading:false});
 const dark=new THREE.MeshStandardMaterial({color:0x35452c,roughness:1,flatShading:false});
 const leather=new THREE.MeshStandardMaterial({color:0x59402b,roughness:1,flatShading:true});
 const cloth=new THREE.MeshStandardMaterial({color:0x766044,roughness:1,flatShading:true});
 const eye=new THREE.MeshStandardMaterial({color:0xe9d9a0,emissive:0x332200});
 const black=new THREE.MeshStandardMaterial({color:0x201c17,roughness:1});
 const mesh=(geo,mat,parent,pos,scale)=>{const m=new THREE.Mesh(geo,mat);m.position.set(...pos);if(scale)m.scale.set(...scale);parent.add(m);return m;};
 // Torso, shoulders, belly and a leather belt.
 mesh(new THREE.SphereGeometry(.48,18,14),dark,g,[0,.91,0],[.82,1.12,.62]);
 mesh(new THREE.SphereGeometry(.32,16,12),bellyMat,g,[0,.88,.285],[1,.9,.72]);
 mesh(new THREE.BoxGeometry(.7,.12,.58),leather,g,[0,.53,0]);
 mesh(new THREE.SphereGeometry(.12,8,6),dark,g,[0,.49,0],[1.5,.75,1.2]);
 // Expressive goblin face based on the hand-drawn concept: broad skull,
 // long swept ears, heavy angry brows, narrow eyes and a hooked nose.
 const head=new THREE.Group();head.position.set(0,1.48,.02);g.add(head);
 const faceShadow=new THREE.MeshStandardMaterial({color:0x435334,roughness:1,flatShading:false});
 const noseMat=new THREE.MeshStandardMaterial({color:0x91a85d,roughness:1,flatShading:false});
 const browMat=new THREE.MeshStandardMaterial({color:0x35402a,roughness:1,flatShading:true});
 const mouthMat=new THREE.MeshStandardMaterial({color:0x30251d,roughness:1});
 const eyeWhite=new THREE.MeshStandardMaterial({color:0xd9c99a,roughness:1});
 // Wide, slightly flattened cranium and strong square jaw.
 mesh(new THREE.SphereGeometry(.39,18,14),skin,head,[0,.015,0],[1.12,1.02,.88]);
 mesh(new THREE.BoxGeometry(.49,.25,.35),skin,head,[0,-.22,.105]);
 mesh(new THREE.SphereGeometry(.22,16,12),noseMat,head,[0,-.17,.26],[1.2,.55,.72]);
 // Swept pointed ears, with darker inner planes.
 for(const side of [-1,1]){
  const ear=mesh(new THREE.ConeGeometry(.16,.78,5),skin,head,[side*.57,.035,-.015],[1,.72,.55]);
  ear.rotation.z=-side*1.43;ear.rotation.x=-.12;
  const inner=mesh(new THREE.ConeGeometry(.075,.48,4),faceShadow,head,[side*.58,.035,.055],[1,.65,.35]);
  inner.rotation.z=-side*1.43;inner.rotation.x=-.12;
 }
 // Deep-set, narrow eyes; pupils look straight ahead.
 for(const side of [-1,1]){
  mesh(new THREE.SphereGeometry(.105,9,7),faceShadow,head,[side*.17,.055,.292],[1.35,.78,.42]);
  mesh(new THREE.SphereGeometry(.071,9,7),eyeWhite,head,[side*.17,.045,.326],[1.3,.72,.4]);
  mesh(new THREE.SphereGeometry(.038,8,6),eye,head,[side*.16,.04,.354],[.8,1,.5]);
  mesh(new THREE.SphereGeometry(.021,8,6),black,head,[side*.16,.04,.37],[.8,1,.5]);
  // Thick, sharply slanted eyebrows give the characteristic scowl.
  const brow=mesh(new THREE.CapsuleGeometry(.045,.19,3,5),browMat,head,[side*.17,.19,.33]);
  brow.rotation.z=side*.42;
  brow.rotation.y=side*.12;
 }
 // Long hooked nose, projecting from the middle of the face.
 const bridge=mesh(new THREE.ConeGeometry(.105,.43,6),noseMat,head,[0,-.025,.37]);
 bridge.rotation.x=Math.PI/2;
 const noseTip=mesh(new THREE.SphereGeometry(.105,8,6),noseMat,head,[0,-.205,.55],[.92,.72,1.05]);
 const nostrilMat=new THREE.MeshStandardMaterial({color:0x39452d,roughness:1});
 for(const side of [-1,1]){
  const nostril=mesh(new THREE.SphereGeometry(.026,6,4),nostrilMat,head,[side*.065,-.215,.622],[1,.55,.45]);
  nostril.rotation.z=side*.25;
 }
 // Thin crooked smirk and cheek folds.
 const smileCurve=new THREE.CatmullRomCurve3([
  new THREE.Vector3(-.19,-.285,.355),
  new THREE.Vector3(-.07,-.32,.39),
  new THREE.Vector3(.07,-.305,.39),
  new THREE.Vector3(.2,-.265,.34)
 ]);
 const smile=new THREE.Mesh(new THREE.TubeGeometry(smileCurve,12,.018,4,false),mouthMat);head.add(smile);
 for(const side of [-1,1]){
  const crease=mesh(new THREE.CapsuleGeometry(.012,.13,2,4),faceShadow,head,[side*.245,-.16,.29]);
  crease.rotation.z=-side*.72;
 }
 // Arms pivot at shoulders; forearms and fists follow the upper arms.
 const arms=[];
 for(const side of [-1,1]){
  const shoulder=new THREE.Group();shoulder.position.set(side*.39,1.16,0);g.add(shoulder);
  const upper=mesh(new THREE.CapsuleGeometry(.115,.34,3,5),skin,shoulder,[0,-.23,0]);
  upper.rotation.z=-side*.12;
  const elbow=new THREE.Group();elbow.position.set(0,-.42,.015);shoulder.add(elbow);
  mesh(new THREE.CapsuleGeometry(.095,.29,3,5),skin,elbow,[0,-.19,.015]);
  mesh(new THREE.SphereGeometry(.115,8,6),skin,elbow,[0,-.39,.075],[1,1,.9]);
  mesh(new THREE.BoxGeometry(.16,.12,.2),leather,shoulder,[0,-.06,0]);
  arms.push({shoulder,elbow,side});
 }
 // Short, jointed legs with broad feet.
 const legs=[];
 for(const side of [-1,1]){
  const hip=new THREE.Group();hip.position.set(side*.19,.48,0);g.add(hip);
  mesh(new THREE.CapsuleGeometry(.13,.31,3,5),cloth,hip,[0,-.2,0]);
  const knee=new THREE.Group();knee.position.set(0,-.39,0);hip.add(knee);
  mesh(new THREE.CapsuleGeometry(.105,.29,3,5),skin,knee,[0,-.18,0]);
  mesh(new THREE.BoxGeometry(.23,.13,.36),leather,knee,[0,-.34,.12]);
  legs.push({hip,knee,side});
 }
 g.position.set(x,heightAt(x,z),z);
 g.scale.setScalar(isBrute?1.28:.92);
 g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 scene.add(g);
 goblins.push({netId:nextEnemyNetId++,mesh:g,head,arms,legs,isBrute,radius:isBrute?.62:.44,xp:isBrute?75:25,gold:isBrute?15:5,damage:isBrute?18:7,attackRange:isBrute?2.05:1.55,attackDuration:isBrute?.78:.58,speed:isBrute?1.22:1.65+Math.random()*.35,phase:Math.random()*6,hp:isBrute?9:3,attackCooldown:isBrute?1.1+Math.random():.5+Math.random(),attackTime:0,attackHit:false,attackSide:Math.random()<.5?-1:1,stepTimer:Math.random()*.5,growlTimer:1.5+Math.random()*5,path:[],pathTimer:Math.random()*.8,pathTargetX:Infinity,pathTargetZ:Infinity});
}
let wave=1,xp=0,gold=0,nextWaveTimer=-1;

let merchantShopOpen=false;
const merchantPosition=new THREE.Vector3(5,0,1);
function buildMerchant(){
 const g=new THREE.Group(),skin=new THREE.MeshStandardMaterial({color:0x78934c,roughness:1,flatShading:true}),cloth=new THREE.MeshStandardMaterial({color:0x8a623b,roughness:1,flatShading:true}),dark=new THREE.MeshStandardMaterial({color:0x30271d});
 function part(geo,mat,x,y,z,sx=1,sy=1,sz=1){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;g.add(m);}
 part(new THREE.CylinderGeometry(.27,.34,.72,7),cloth,0,.62,0);
 part(new THREE.SphereGeometry(.31,8,6),skin,0,1.22,0,1,1.05,.9);
 part(new THREE.ConeGeometry(.38,.48,6),cloth,0,1.65,0);
 for(const side of [-1,1]){part(new THREE.ConeGeometry(.12,.34,4),skin,side*.37,1.25,0,1,1,.65);part(new THREE.SphereGeometry(.055,6,5),new THREE.MeshBasicMaterial({color:0xe9d9a0}),side*.12,1.25,.27);}
 part(new THREE.BoxGeometry(.18,.05,.04),dark,0,1.08,.29);
 part(new THREE.BoxGeometry(.42,.48,.22),cloth,0,.72,-.29);
 g.position.set(merchantPosition.x,heightAt(merchantPosition.x,merchantPosition.z),merchantPosition.z);scene.add(g);
 const sign=new THREE.Mesh(new THREE.BoxGeometry(.8,.42,.08),new THREE.MeshStandardMaterial({color:0x79502d,roughness:1}));sign.position.set(merchantPosition.x,heightAt(merchantPosition.x,merchantPosition.z)+2.05,merchantPosition.z);scene.add(sign);
}
buildMerchant();
const shopPanel=document.createElement('div');shopPanel.id='merchant-panel';
shopPanel.innerHTML='<div class="merchant-window"><div class="merchant-title">ТОРГОВЕЦ-ГОБЛИН</div><p>Испытай удачу. За золото я выбью тебе случайное оружие!</p><div class="merchant-weapons">БУЛАВА · НОЖ · ЛУК · БОЛЬШОЙ МЕЧ</div><div id="merchant-balance">ЗОЛОТО: 0</div><button id="merchant-buy">КУПИТЬ СЛУЧАЙНОЕ ОРУЖИЕ — 30 ЗОЛОТЫХ</button><button id="merchant-close">УЙТИ</button></div>';
document.querySelector('#app').append(shopPanel);
const merchantBuy=shopPanel.querySelector('#merchant-buy');
function closeMerchant(){merchantShopOpen=false;shopPanel.classList.remove('visible');if(started&&!touchMode)renderer.domElement.requestPointerLock?.();}
function openMerchant(){merchantShopOpen=true;shopPanel.classList.add('visible');shopPanel.querySelector('#merchant-balance').textContent='ЗОЛОТО: '+gold;merchantBuy.disabled=gold<30;document.exitPointerLock?.();}
shopPanel.querySelector('#merchant-close').addEventListener('click',closeMerchant);
merchantBuy.addEventListener('click',()=>{
 if(gold<30)return;
 if(networkActive&&!networkHost){networkSend({type:'purchase'});merchantBuy.disabled=true;shopPanel.querySelector('.merchant-weapons').textContent='ТОРГОВЕЦ СЧИТАЕТ ЗОЛОТО…';return;}
 gold-=30;
 const pool=['mace','knife','bow','greatsword'],choice=pool[Math.floor(Math.random()*pool.length)];
 setWeapon(choice);
 shopPanel.querySelector('#merchant-balance').textContent='ЗОЛОТО: '+gold;
 merchantBuy.disabled=gold<30;
 shopPanel.querySelector('.merchant-weapons').textContent='ТЕБЕ ДОСТАЛОСЬ: '+({mace:'БУЛАВА',knife:'НОЖ',bow:'ЛУК',greatsword:'БОЛЬШОЙ МЕЧ'}[choice]);
 updateProgressHud();sound(740,.24,'triangle',.05,260);
});

const waveEl=document.querySelector('#wave'),xpEl=document.querySelector('#xp'),messageEl=document.querySelector('#message');
function updateProgressHud(){
 document.querySelector('#goblin-count').textContent='ГОБЛИНОВ: '+goblins.length;
 waveEl.textContent='ВОЛНА: '+wave;
 xpEl.textContent='ОПЫТ: '+xp+' XP';
 document.querySelector('#gold').textContent='ЗОЛОТО: '+gold;
 if(merchantShopOpen){shopPanel.querySelector('#merchant-balance').textContent='ЗОЛОТО: '+gold;merchantBuy.disabled=gold<30;}
}
function spawnWave(){
 const count=10+(wave-1)*4;
 const bruteCount=Math.max(1,Math.floor(count/7));
 const archerCount=Math.max(1,Math.floor(count/9));
 const bruteStart=Math.floor(Math.random()*count);
 const archerStart=(bruteStart+bruteCount+Math.floor(Math.random()*Math.max(1,count-bruteCount)))%count;
 for(let i=0;i<count;i++){
  const a=(i/count)*Math.PI*2+(Math.random()-.5)*.35;
  const r=15+Math.random()*9;
  const x=THREE.MathUtils.clamp(camera.position.x+Math.cos(a)*r,-size/2+4,size/2-4);
  const z=THREE.MathUtils.clamp(camera.position.z+Math.sin(a)*r,-size/2+4,size/2-4);
  const isBrute=((i-bruteStart+count)%count)<bruteCount;
  const isArcher=!isBrute&&((i-archerStart+count)%count)<archerCount;
  if(isArcher)makeSkeletonArcher(x,z);else makeGoblin(x,z,isBrute);
 }
 updateProgressHud();
 messageEl.textContent='ВОЛНА '+wave+' · '+count+' ГОБЛИНОВ';
 messageEl.style.opacity='1';
 clearTimeout(spawnWave.messageTimer);
 spawnWave.messageTimer=setTimeout(()=>{messageEl.style.opacity='0';},2200);
 sound(220,.22,'triangle',.035,110);
}

const keys={};let started=false,health=100,last=performance.now(),lastMobileFrame=0,damageCooldown=0;
let playerDowned=false,hostDowned=false,remoteDowned=false;
function updateHealthHud(){const pct=Math.max(0,Math.min(100,health));document.querySelector('#health-fill').style.width=pct+'%';document.querySelector('#health-value').textContent=Math.ceil(pct);document.querySelector('#health-fill').style.filter=pct<25?'saturate(1.5) brightness(1.2)':'';}
updateHealthHud();
const touchMode=('ontouchstart' in window)||navigator.maxTouchPoints>0;
let mobileLookPointer=null,mobileLookLast=null,mobileMovePointer=null,mobileSprint=false;const mobileMove={x:0,y:0};
let yaw=0,pitch=0;const velocity=new THREE.Vector3();let jumpHeight=0,jumpVelocity=0,standingCrate=null;
const intro=document.querySelector('#intro'),cross=document.querySelector('#crosshair');
let slayUnlocked=false,skillPanelOpen=false;
const skillPanel=document.createElement('div');
skillPanel.id='skill-panel';
skillPanel.innerHTML=`<div class="skill-window"><div class="skill-heading"><span>ДРЕВО ТАЛАНТОВ</span><span class="skill-key">B</span></div><div class="skill-branch"><div class="skill-node unlocked" id="skill-root">БОЕЦ</div><div class="skill-connector"></div><button id="slay-node" class="skill-node">SLAY <span class="skill-cost">50 XP</span><small>Один взмах меча поражает всех врагов в зоне удара.</small></button></div><div class="skill-footer"><span id="skill-points">ОПЫТ: 0 XP</span><button id="skill-close">ЗАКРЫТЬ [B]</button></div></div>`;
document.querySelector('#app').append(skillPanel);
const slayButton=skillPanel.querySelector('#slay-node');
function updateSkillPanel(){
 skillPanel.querySelector('#skill-points').textContent='ОПЫТ: '+xp+' XP';
 slayButton.disabled=slayUnlocked||xp<50;
 slayButton.classList.toggle('purchased',slayUnlocked);
 slayButton.innerHTML=slayUnlocked?'SLAY <span class="skill-cost">ИЗУЧЕНО</span><small>Один взмах поражает всех врагов в зоне удара.</small>':'SLAY <span class="skill-cost">50 XP</span><small>Один взмах меча поражает всех врагов в зоне удара.</small>';
}
function toggleSkillPanel(force){
 skillPanelOpen=force??!skillPanelOpen;
 skillPanel.classList.toggle('visible',skillPanelOpen);
 if(skillPanelOpen){document.exitPointerLock?.();updateSkillPanel();}
 else if(started)renderer.domElement.requestPointerLock?.();
}
skillPanel.querySelector('#skill-close').addEventListener('click',()=>toggleSkillPanel(false));
slayButton.addEventListener('click',()=>{
 if(!slayUnlocked&&xp>=50){xp-=50;slayUnlocked=true;updateProgressHud();updateSkillPanel();sound(620,.22,'triangle',.04,180);}
});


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
  const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),axis=B.clone().sub(A);
  const length=axis.length();
  const geo=new THREE.CylinderGeometry(rB,rA,length,16,1,false);
  const mesh=new THREE.Mesh(geo,material);
  mesh.position.copy(A).add(B).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());
  parent.add(mesh);
  const capA=new THREE.Mesh(new THREE.SphereGeometry(rA,16,12),material);
  capA.position.copy(A);parent.add(capA);
  const capB=new THREE.Mesh(new THREE.SphereGeometry(rB,16,12),material);
  capB.position.copy(B);parent.add(capB);
 }
 function capsuleBetween(a,b,r,material,parent){
  const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),axis=B.clone().sub(A);
  const mesh=new THREE.Mesh(new THREE.CapsuleGeometry(r,Math.max(.01,axis.length()-r*2),6,12),material);
  mesh.position.copy(A).add(B).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());
  parent.add(mesh);return mesh;
 }
 function makeForearm(side,parent=arms){
  const elbow=[side*.60,-.82,-.63],wrist=[side*.46,-.39,-.98];
  taperedLimb(elbow,wrist,.155,.105,sleeveMat,parent);
  const cuff=new THREE.Mesh(new THREE.TorusGeometry(.105,.025,8,18),leatherMat);
  const cuffPos=new THREE.Vector3(...wrist).add(new THREE.Vector3(0,-.015,0));
  cuff.position.copy(cuffPos);
  const cuffAxis=new THREE.Vector3(...wrist).sub(new THREE.Vector3(...elbow)).normalize();
  cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),cuffAxis);
  parent.add(cuff);

  if(side===1){
   // A continuous palm sits behind the sword grip; four curled fingers close over it.
   const palm=new THREE.Mesh(new THREE.SphereGeometry(1,18,14),skinMat);
   palm.position.set(.475,-.405,-1.015);
   palm.scale.set(.115,.145,.105);
   palm.rotation.z=-.10;parent.add(palm);
   for(let i=0;i<4;i++){
    const y=-.315-i*.065;
    capsuleBetween([.405,y,-.985],[.505,y-.012,-.835],.029,skinMat,parent);
    const tip=new THREE.Mesh(new THREE.SphereGeometry(.029,12,10),skinMat);
    tip.position.set(.505,y-.012,-.835);parent.add(tip);
   }
   // Thumb crosses the grip from the inner side.
   capsuleBetween([.385,-.335,-.99],[.405,-.405,-.84],.035,skinMat,parent);
   const thumbTip=new THREE.Mesh(new THREE.SphereGeometry(.034,12,10),skinMat);
   thumbTip.position.set(.405,-.405,-.84);parent.add(thumbTip);
  }else{
   // The empty hand is a compact, relaxed fist rather than a block.
   const palm=new THREE.Mesh(new THREE.SphereGeometry(1,18,14),skinMat);
   palm.position.set(-.455,-.36,-1.055);
   palm.scale.set(.12,.145,.105);
   palm.rotation.z=-.12;parent.add(palm);
   for(let i=0;i<4;i++){
    const x=-.545+i*.06,y=-.405;
    capsuleBetween([x,y,-1.02],[x+.012,y-.015,-.91],.03,skinMat,parent);
    const knuckle=new THREE.Mesh(new THREE.SphereGeometry(.031,12,10),skinMat);
    knuckle.position.set(x+.012,y-.015,-.91);parent.add(knuckle);
   }
   capsuleBetween([-.36,-.335,-1.02],[-.34,-.405,-.91],.034,skinMat,parent);
  }
 }
// Only the weapon arm is shown in first person; hide the empty left arm.
 makeForearm(1,weaponArm);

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

const weapons={sword,mace:new THREE.Group(),knife:new THREE.Group(),bow:new THREE.Group(),greatsword:new THREE.Group()};
for(const [name,group] of Object.entries(weapons)){if(name!=='sword'){group.position.copy(sword.position);group.rotation.copy(sword.rotation);weaponArm.add(group);}}
function weaponPart(group,geo,mat,pos){const m=new THREE.Mesh(geo,mat);m.position.set(...pos);group.add(m);return m;}
weaponPart(weapons.mace,new THREE.CylinderGeometry(.045,.055,.72,7),leatherMat,[0,.28,0]);
weaponPart(weapons.mace,new THREE.SphereGeometry(.19,10,8),darkSteelMat,[0,.72,0]);
for(let i=0;i<6;i++){const a=i*Math.PI/3;weaponPart(weapons.mace,new THREE.ConeGeometry(.055,.15,4),steelMat,[Math.cos(a)*.17,.72,Math.sin(a)*.17]);}
weaponPart(weapons.knife,new THREE.CylinderGeometry(.035,.045,.22,7),leatherMat,[0,-.02,0]);
weaponPart(weapons.knife,new THREE.BoxGeometry(.045,.42,.025),steelMat,[0,.29,0]);
weaponPart(weapons.knife,new THREE.ConeGeometry(.035,.13,4),steelMat,[0,.56,0]);
const bowCurve=new THREE.CatmullRomCurve3([
 new THREE.Vector3(0,-.25,0),new THREE.Vector3(-.12,-.12,0),
 new THREE.Vector3(-.23,.12,0),new THREE.Vector3(-.27,.39,0),
 new THREE.Vector3(-.18,.64,0),new THREE.Vector3(0,.78,0)
]);
weaponPart(weapons.bow,new THREE.TubeGeometry(bowCurve,24,.038,5,false),new THREE.MeshStandardMaterial({color:0x79502d,roughness:1}),[0,0,0]);
const bowGrip=new THREE.Mesh(new THREE.CylinderGeometry(.052,.052,.22,7),leatherMat);
bowGrip.position.set(-.205,.39,.005);weapons.bow.add(bowGrip);
const bowStringGeometry=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,-.25,.01),new THREE.Vector3(0,.265,.01),new THREE.Vector3(0,.78,.01)]);
const bowString=new THREE.Line(bowStringGeometry,new THREE.LineBasicMaterial({color:0xd9c69a}));
weapons.bow.add(bowString);
const drawnArrow=new THREE.Group();
const arrowShaft=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.82,5),new THREE.MeshStandardMaterial({color:0xb89a63}));
arrowShaft.rotation.x=Math.PI/2;drawnArrow.add(arrowShaft);
const arrowTip=new THREE.Mesh(new THREE.ConeGeometry(.035,.13,5),steelMat);arrowTip.rotation.x=-Math.PI/2;arrowTip.position.z=-.46;drawnArrow.add(arrowTip);
for(const side of [-1,1]){const feather=new THREE.Mesh(new THREE.BoxGeometry(.012,.09,.13),new THREE.MeshStandardMaterial({color:0xd8d0b0}));feather.position.set(side*.025,0,.34);drawnArrow.add(feather);}
drawnArrow.position.set(0,.265,-.035);drawnArrow.visible=false;weapons.bow.add(drawnArrow);
const arrowProjectiles=[];
weaponPart(weapons.greatsword,new THREE.BoxGeometry(.16,1.05,.045),steelMat,[0,.68,0]);
weaponPart(weapons.greatsword,new THREE.ConeGeometry(.105,.22,4),steelMat,[0,1.31,0]);
weaponPart(weapons.greatsword,new THREE.BoxGeometry(.46,.075,.09),darkSteelMat,[0,.12,0]);
weaponPart(weapons.greatsword,new THREE.CylinderGeometry(.055,.06,.36,8),leatherMat,[0,-.1,0]);
let currentWeapon='sword';
let attackCooldown=0;
function setWeapon(name){currentWeapon=name;for(const [key,group] of Object.entries(weapons))group.visible=key===name;attackCooldown=0;}
setWeapon('sword');

arms.visible=false;
let attackTime=0,attackDirection=1,attackVariant=0,attackStyle=0,attackDuration=.34,bowDrawTime=0;
const bloodParticles=[];
function spawnBlood(enemy,headshot=false){
 const origin=new THREE.Vector3(enemy.mesh.position.x,enemy.mesh.position.y+(headshot?1.52:1.05),enemy.mesh.position.z);
 const count=headshot?25:9;
 for(let i=0;i<count;i++){
  const brainSplash=headshot&&i>=9;
  const color=brainSplash?(i%2?0xb94f62:0xe58a91):(i%3===0?0x8d1010:0xc51f24);
  const particle=new THREE.Mesh(new THREE.DodecahedronGeometry(headshot?.045+Math.random()*.065:.045+Math.random()*.035,0),new THREE.MeshBasicMaterial({color}));
  particle.position.copy(origin);scene.add(particle);
  const spread=headshot?4.8:3;
  const velocity=new THREE.Vector3((Math.random()-.5)*spread,(headshot?1.8:1.1)+Math.random()*(headshot?3.8:2.5),(Math.random()-.5)*spread);
  bloodParticles.push({mesh:particle,velocity,life:headshot?.5+Math.random()*.38:.42+Math.random()*.28});
 }
}

const startBtn=document.querySelector('#start');
let audioContext=null;
spawnWave();
function sound(freq,duration,type='sine',volume=.045,slide=0){
 if(!audioContext)return;const t=audioContext.currentTime,osc=audioContext.createOscillator(),gain=audioContext.createGain();
 osc.type=type;osc.frequency.setValueAtTime(freq,t);if(slide)osc.frequency.exponentialRampToValueAtTime(Math.max(35,freq+slide),t+duration);
 gain.gain.setValueAtTime(volume,t);gain.gain.exponentialRampToValueAtTime(.001,t+duration);osc.connect(gain);gain.connect(audioContext.destination);osc.start(t);osc.stop(t+duration);
}
function boneCrack(){
 if(!audioContext)return;
 const t=audioContext.currentTime;
 // Short filtered noise burst gives the mace impact a dry, crunchy bone-break texture.
 const length=.16,buffer=audioContext.createBuffer(1,Math.floor(audioContext.sampleRate*length),audioContext.sampleRate);
 const data=buffer.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length);
 const noise=audioContext.createBufferSource(),filter=audioContext.createBiquadFilter(),gain=audioContext.createGain();
 noise.buffer=buffer;filter.type='lowpass';filter.frequency.setValueAtTime(1050,t);filter.frequency.exponentialRampToValueAtTime(180,t+length);
 gain.gain.setValueAtTime(.22,t);gain.gain.exponentialRampToValueAtTime(.001,t+length);
 noise.connect(filter);filter.connect(gain);gain.connect(audioContext.destination);noise.start(t);noise.stop(t+length);
 sound(92,.16,'square',.075,-58);
 sound(360,.07,'sawtooth',.028,-245);
}
function goblinGrowl(angry=false){
 if(!audioContext)return;
 // Breath-heavy, throat-like grunt: filtered noise, shifting vocal resonances and a soft low chest rumble.
 const t=audioContext.currentTime,length=angry?.31:.46;
 const frames=Math.floor(audioContext.sampleRate*length),buffer=audioContext.createBuffer(1,frames,audioContext.sampleRate),data=buffer.getChannelData(0);
 let last=0;
 for(let i=0;i<frames;i++){
  const white=Math.random()*2-1;
  last=last*.34+white*.66;
  const edge=i/frames,env=Math.pow(Math.sin(Math.PI*edge),angry?.7:.85);
  data[i]=(last*.78+white*.22)*env;
 }
 const source=audioContext.createBufferSource();source.buffer=buffer;
 const throat=audioContext.createBiquadFilter();throat.type='lowpass';throat.frequency.setValueAtTime(angry?780:620,t);throat.frequency.exponentialRampToValueAtTime(angry?390:310,t+length);
 const formant=audioContext.createBiquadFilter();formant.type='bandpass';formant.frequency.setValueAtTime(angry?940:760,t);formant.frequency.exponentialRampToValueAtTime(angry?560:490,t+length);formant.Q.value=1.15;
 const body=audioContext.createBiquadFilter();body.type='peaking';body.frequency.value=155;body.Q.value=.8;body.gain.value=5;
 const gain=audioContext.createGain();gain.gain.setValueAtTime(angry?.12:.075,t);gain.gain.exponentialRampToValueAtTime(.001,t+length);
 source.connect(throat);throat.connect(formant);formant.connect(body);body.connect(gain);gain.connect(audioContext.destination);
 source.start(t);source.stop(t+length);
 const rumble=audioContext.createOscillator(),rumbleGain=audioContext.createGain();
 rumble.type='triangle';rumble.frequency.setValueAtTime(angry?82:68,t);rumble.frequency.exponentialRampToValueAtTime(angry?54:47,t+length);
 rumbleGain.gain.setValueAtTime(angry?.022:.012,t);rumbleGain.gain.exponentialRampToValueAtTime(.001,t+length);
 rumble.connect(rumbleGain);rumbleGain.connect(audioContext.destination);rumble.start(t);rumble.stop(t+length);
}
function goblinFootstep(){
 if(!audioContext)return;
 const t=audioContext.currentTime,length=.095,frames=Math.floor(audioContext.sampleRate*length);
 const buffer=audioContext.createBuffer(1,frames,audioContext.sampleRate),data=buffer.getChannelData(0);
 for(let i=0;i<frames;i++)data[i]=(Math.random()*2-1)*(1-i/frames);
 const source=audioContext.createBufferSource(),filter=audioContext.createBiquadFilter(),gain=audioContext.createGain();
 source.buffer=buffer;filter.type='lowpass';filter.frequency.value=190;
 gain.gain.setValueAtTime(.045,t);gain.gain.exponentialRampToValueAtTime(.001,t+length);
 source.connect(filter);filter.connect(gain);gain.connect(audioContext.destination);source.start(t);source.stop(t+length);
}
function lock(){if(!touchMode)renderer.domElement.requestPointerLock?.();}
function beginGame(){started=true;audioContext??=new (window.AudioContext||window.webkitAudioContext)();audioContext.resume();intro.style.display='none';lock();if(touchMode)mobileControls.style.display='block';}
startBtn.addEventListener('click',beginGame);
document.addEventListener('pointerlockchange',()=>{const locked=document.pointerLockElement===renderer.domElement;cross.style.display=(locked||touchMode&&started)?'block':'none';if(touchMode)return;if(started&&locked){intro.style.display='none';}else if(started&&!merchantShopOpen&&!skillPanelOpen){intro.style.display='flex';startBtn.textContent='ПРОДОЛЖИТЬ';}});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement!==renderer.domElement)return;yaw-=e.movementX*.0022;pitch-=e.movementY*.0018;pitch=Math.max(-1.35,Math.min(1.35,pitch));});
document.addEventListener('keydown',e=>{
 keys[e.code]=true;
 if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();
 if(e.code==='KeyB'&&!e.repeat&&started){e.preventDefault();toggleSkillPanel();return;}
 if(e.code==='KeyE'&&started&&(touchMode||document.pointerLockElement===renderer.domElement)){if(networkActive&&((networkHost&&remoteDowned)||(!networkHost&&hostDowned))&&remotePlayerTarget&&Math.hypot(camera.position.x-remotePlayerTarget.position.x,camera.position.z-remotePlayerTarget.position.z)<3.6){tryRevive();return;}if(Math.hypot(camera.position.x-merchantPosition.x,camera.position.z-merchantPosition.z)<4){openMerchant();return;}if(Math.hypot(camera.position.x-35,camera.position.z+30)<5){gateOpen=!gateOpen;gateTarget=gateOpen?Math.PI/2:0;}}
});
document.addEventListener('keyup',e=>keys[e.code]=false);
function fireArrow(){
 const direction=new THREE.Vector3();camera.getWorldDirection(direction);
 const start=camera.position.clone().addScaledVector(direction,.72).add(new THREE.Vector3(0,-.16,0));
 const arrow=new THREE.Group();
 const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.95,5),new THREE.MeshStandardMaterial({color:0xb89a63}));
 shaft.rotation.x=Math.PI/2;arrow.add(shaft);
 const tip=new THREE.Mesh(new THREE.ConeGeometry(.045,.17,5),steelMat);tip.rotation.x=-Math.PI/2;tip.position.z=-.55;arrow.add(tip);
 for(const side of [-1,1]){const feather=new THREE.Mesh(new THREE.BoxGeometry(.018,.12,.16),new THREE.MeshStandardMaterial({color:0xd8d0b0}));feather.position.set(side*.025,0,.38);arrow.add(feather);}
 arrow.position.copy(start);arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,-1),direction);scene.add(arrow);
 arrowProjectiles.push({mesh:arrow,velocity:direction.multiplyScalar(27),life:1.2,damage:2});
 sound(720,.055,'triangle',.018,-420);
}
function attack(){
 if(!started||playerDowned||(!touchMode&&document.pointerLockElement!==renderer.domElement)||merchantShopOpen||skillPanelOpen||attackCooldown>0)return;
 if(currentWeapon==='bow'){
  attackCooldown=.72;bowDrawTime=.38;attackTime=.38;
  drawnArrow.visible=true;
  sound(260,.12,'triangle',.018,-70);
  return;
 }
 const weaponStats={sword:{cooldown:.48,damage:1,range:3.1,cone:.78},mace:{cooldown:.78,damage:3,range:3.2,cone:.72},knife:{cooldown:.25,damage:1,range:2.45,cone:.86},bow:{cooldown:.72,damage:2,range:18,cone:.97},greatsword:{cooldown:.72,damage:2,range:3.8,cone:.66}}[currentWeapon];
 attackCooldown=weaponStats.cooldown;
 attackDuration=currentWeapon==='knife'?.30:currentWeapon==='mace'?.62:currentWeapon==='greatsword'?.68:.48;
 attackTime=attackDuration;attackStyle=attackVariant++%3;attackDirection=1;
 sound(190,.16,'sawtooth',.025,-115);
 const forward=new THREE.Vector3();camera.getWorldDirection(forward);
 const targets=[];
 for(const enemy of goblins){
  const aim=new THREE.Vector3(enemy.mesh.position.x,camera.position.y-.45,enemy.mesh.position.z);
  const to=aim.sub(camera.position),distance=to.length();
  if(distance>weaponStats.range)continue;
  to.normalize();
  if(forward.dot(to)>weaponStats.cone){
   let headshot=false;
   if(currentWeapon==='mace'){
    const head=new THREE.Vector3(enemy.mesh.position.x,enemy.mesh.position.y+1.52,enemy.mesh.position.z);
    const headRay=head.clone().sub(camera.position),along=headRay.dot(forward);
    const miss=headRay.addScaledVector(forward,-along).length();
    headshot=along>0&&along<weaponStats.range&&miss<.43;
   }
   targets.push({enemy,distance,headshot});
  }
 }
 targets.sort((a,b)=>a.distance-b.distance);
 if(networkActive&&!networkHost){
  networkSend({type:'attack',origin:camera.position.toArray(),direction:forward.toArray(),weapon:currentWeapon,slay:slayUnlocked});
  return;
 }
 const hitTargets=(slayUnlocked||currentWeapon==='greatsword'||currentWeapon==='mace')?targets:targets.slice(0,1);
 for(const {enemy,headshot} of hitTargets){
  if(headshot)boneCrack();else sound(115,.11,'square',.055,-45);
  enemy.hp-=weaponStats.damage+(headshot?1:0);
  spawnBlood(enemy,headshot);
  const away=new THREE.Vector3(enemy.mesh.position.x-camera.position.x,0,enemy.mesh.position.z-camera.position.z).normalize();
  enemy.mesh.position.addScaledVector(away,.42);
  if(enemy.hp<=0){
   scene.remove(enemy.mesh);
   goblins.splice(goblins.indexOf(enemy),1);
   xp+=enemy.xp;
   gold+=enemy.gold;
   updateProgressHud();
   sound(520,.10,'triangle',.025,180);
  }
 }
}

// --- Two-player online co-op (PeerJS / WebRTC) ---
let networkPeer=null,networkConnection=null,networkActive=false,networkHost=false;
let networkSendTimer=0,remoteAvatar=null,remotePlayerTarget=null;
const networkStatus=document.querySelector('#network-status');
const networkInfo=document.querySelector('#network-info');
const roomCodeInput=document.querySelector('#room-code');
const revivePrompt=document.createElement('button');revivePrompt.id='revive-prompt';revivePrompt.textContent='ВОЗРОДИТЬ СОЮЗНИКА';document.body.append(revivePrompt);
const downedNotice=document.createElement('div');downedNotice.id='downed-notice';downedNotice.textContent='ТЫ ПОВЕРЖЕН — ЖДИ ПОМОЩИ';document.body.append(downedNotice);
function tryRevive(){
 if(!networkActive||!remotePlayerTarget)return;
 const distance=Math.hypot(camera.position.x-remotePlayerTarget.position.x,camera.position.z-remotePlayerTarget.position.z);
 if(distance>3.6)return;
 if(networkHost&&remoteDowned){remoteHealth=45;remoteDowned=false;networkSend({type:'revived',target:'guest',health:45});setNetworkStatus('Союзник поднят!');}
 else if(!networkHost&&hostDowned){networkSend({type:'revive'});setNetworkStatus('Пытаюсь поднять товарища…');}
}
revivePrompt.addEventListener('click',tryRevive);
function setNetworkStatus(message){if(networkStatus)networkStatus.textContent=message;}
function networkSend(packet){if(networkConnection?.open){try{networkConnection.send(packet);}catch(error){setNetworkStatus('Ошибка отправки: '+error.message);}}}
function makeRemoteAvatar(){
 const root=new THREE.Group();
 const tunic=new THREE.MeshStandardMaterial({color:0x426b91,roughness:.95,flatShading:true});
 const leather=new THREE.MeshStandardMaterial({color:0x493326,roughness:1,flatShading:true});
 const skin=new THREE.MeshStandardMaterial({color:0xb98258,roughness:.9,flatShading:true});
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.29,.55,4,8),tunic);torso.position.y=1.03;root.add(torso);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.22,12,10),skin);head.position.y=1.63;root.add(head);
 const legs=new THREE.Mesh(new THREE.BoxGeometry(.38,.48,.25),leather);legs.position.y=.43;root.add(legs);
 const armMat=tunic;
 for(const side of [-1,1]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.48,4,7),armMat);arm.position.set(side*.37,1.08,0);arm.rotation.z=side*.12;root.add(arm);}
 root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 scene.add(root);return root;
}
function attachNetworkConnection(conn,hostSide){
 networkConnection=conn;
 conn.on('open',()=>{
  networkActive=true;networkHost=hostSide;
  remoteAvatar=makeRemoteAvatar();
  remotePlayerTarget={position:new THREE.Vector3(camera.position.x,heightAt(camera.position.x,camera.position.z),camera.position.z),yaw:0};
  setNetworkStatus(hostSide?'Друг подключился · совместная игра':'Подключено к комнате · совместная игра');
  if(networkInfo)networkInfo.textContent=hostSide?'СОЮЗНИК ПОДКЛЮЧЕН':'СОЕДИНЕНИЕ УСТАНОВЛЕНО';
  if(!started)beginGame();
 });
 conn.on('data',packet=>{
  if(!packet||typeof packet!=='object')return;
  if(hostSide&&packet.type==='player'){
   remotePlayerTarget={position:new THREE.Vector3(packet.x,heightAt(packet.x,packet.z),packet.z),yaw:packet.yaw||0};
   remoteHealth=Number.isFinite(packet.health)?packet.health:100;remoteDowned=remoteHealth<=0;
  }
  if(hostSide&&packet.type==='revive'){
   const close=remotePlayerTarget&&Math.hypot(camera.position.x-remotePlayerTarget.position.x,camera.position.z-remotePlayerTarget.position.z)<=3.6;
   if(playerDowned&&close){health=45;playerDowned=false;updateHealthHud();networkSend({type:'revived',target:'host',health:45});setNetworkStatus('Товарищ поднял тебя!');}
  }
  if(!hostSide&&packet.type==='revived'){
   if(packet.target==='guest'){health=packet.health||45;playerDowned=false;updateHealthHud();setNetworkStatus('Товарищ поднял тебя!');}
   if(packet.target==='host'){hostDowned=false;setNetworkStatus('Товарищ снова в строю!');}
  }
  if(hostSide&&packet.type==='attack')applyRemoteAttack(packet);
  if(hostSide&&packet.type==='purchase'){
   if(gold>=30){gold-=30;const pool=['mace','knife','bow','greatsword'],choice=pool[Math.floor(Math.random()*pool.length)];networkSend({type:'weapon',weapon:choice,gold});updateProgressHud();}
   else networkSend({type:'purchase-denied'});
  }
  if(!hostSide&&packet.type==='weapon'){
   setWeapon(packet.weapon);gold=packet.gold??gold;shopPanel.querySelector('.merchant-weapons').textContent='ТЕБЕ ДОСТАЛОСЬ: '+({mace:'БУЛАВА',knife:'НОЖ',bow:'ЛУК',greatsword:'БОЛЬШОЙ МЕЧ'}[packet.weapon]);
   shopPanel.querySelector('#merchant-balance').textContent='ЗОЛОТО: '+gold;merchantBuy.disabled=gold<30;updateProgressHud();sound(740,.24,'triangle',.05,260);
  }
  if(!hostSide&&packet.type==='purchase-denied'){merchantBuy.disabled=gold<30;shopPanel.querySelector('.merchant-weapons').textContent='НЕ ХВАТАЕТ ЗОЛОТА';}
  if(!hostSide&&packet.type==='gameover'){health=0;playerDowned=true;started=false;updateHealthHud();setNetworkStatus('СЕССИЯ ЗАВЕРШЕНА');if(networkInfo)networkInfo.textContent='СЕССИЯ ЗАВЕРШЕНА';document.exitPointerLock?.();intro.style.display='flex';intro.querySelector('h1').textContent='ОТРЯД УНИЧТОЖЕН';intro.querySelectorAll('p')[0].textContent='Оба игрока пали.';startBtn.textContent='ЗАНОВО';startBtn.onclick=()=>location.reload();}
  if(!hostSide&&packet.type==='damage'&&!playerDowned){
   health=Math.max(0,health-(Number(packet.amount)||0));updateHealthHud();sound(115,.12,'square',.035,-50);
   document.querySelector('#hurt').style.opacity='.22';setTimeout(()=>document.querySelector('#hurt').style.opacity='0',110);
  }
  if(!hostSide&&packet.type==='snapshot'){
   if(packet.player){remotePlayerTarget={position:new THREE.Vector3(packet.player.x,heightAt(packet.player.x,packet.player.z),packet.player.z),yaw:packet.player.yaw||0};hostDowned=packet.player.health<=0;}
   remoteDowned=packet.ally?.health<=0;
   wave=packet.wave??wave;xp=packet.xp??xp;gold=packet.gold??gold;updateProgressHud();
   syncNetworkEnemies(Array.isArray(packet.enemies)?packet.enemies:[]);
  }
 });
 conn.on('close',()=>{networkActive=false;setNetworkStatus('Друг отключился. Можно продолжить в одиночку.');if(remoteAvatar){scene.remove(remoteAvatar);remoteAvatar=null;}});
 conn.on('error',error=>setNetworkStatus('Ошибка игрового соединения ('+(error.type||'network')+'): '+(error.message||error)));
 conn.on('close',()=>{networkActive=false;setNetworkStatus('Соединение закрыто. Создайте новую комнату.');if(remoteAvatar){scene.remove(remoteAvatar);remoteAvatar=null;}});
}
let remoteHealth=100,remoteDamageCooldown=0;
function syncNetworkEnemies(states){
 const keep=new Set();
 for(const state of states){
  keep.add(state.id);
  let enemy=goblins.find(e=>e.netId===state.id);
  if(!enemy){
   if(state.archer)makeSkeletonArcher(state.x,state.z);else makeGoblin(state.x,state.z,!!state.brute);
   enemy=goblins[goblins.length-1];enemy.netId=state.id;nextEnemyNetId=Math.max(nextEnemyNetId,state.id+1);
   enemy.mesh.position.set(state.x,state.y,state.z);
  }
  enemy.hp=state.hp;enemy.netTarget=new THREE.Vector3(state.x,state.y,state.z);enemy.netYaw=state.yaw||0;
 }
 for(let i=goblins.length-1;i>=0;i--){
  if(!keep.has(goblins[i].netId)){scene.remove(goblins[i].mesh);goblins.splice(i,1);}
 }
 document.querySelector('#goblin-count').textContent='ГОБЛИНОВ: '+goblins.length;
}
function applyRemoteAttack(packet){
 if(!networkHost||!Array.isArray(packet.origin)||!Array.isArray(packet.direction))return;
 const origin=new THREE.Vector3(...packet.origin),direction=new THREE.Vector3(...packet.direction).normalize();
 const stats={sword:{damage:1,range:3.1,cone:.78},mace:{damage:3,range:3.2,cone:.72},knife:{damage:1,range:2.45,cone:.86},bow:{damage:2,range:18,cone:.97},greatsword:{damage:2,range:3.8,cone:.66}}[packet.weapon];
 if(!stats)return;
 const targets=[];
 for(const enemy of goblins){
  const aim=new THREE.Vector3(enemy.mesh.position.x,enemy.mesh.position.y+1,enemy.mesh.position.z);
  const to=aim.sub(origin),distance=to.length();
  if(distance<=stats.range){to.normalize();if(direction.dot(to)>stats.cone)targets.push({enemy,distance});}
 }
 targets.sort((a,b)=>a.distance-b.distance);
 const hits=(packet.slay||packet.weapon==='mace'||packet.weapon==='greatsword')?targets:targets.slice(0,1);
 for(const {enemy} of hits){
  enemy.hp-=stats.damage;spawnBlood(enemy);
  if(enemy.hp<=0){
   scene.remove(enemy.mesh);goblins.splice(goblins.indexOf(enemy),1);
   xp+=enemy.xp;gold+=enemy.gold;sound(520,.10,'triangle',.025,180);
  }
 }
 updateProgressHud();
}
function createOnlineRoom(){
 if(!window.Peer){setNetworkStatus('Не загрузилась библиотека онлайн-режима. Обнови страницу.');return;}
 if(networkPeer)networkPeer.destroy();
 const code='HORDE-'+Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v%32]).join('');
 networkHost=true;networkActive=false;setNetworkStatus('Создаю комнату…');
 networkPeer=new window.Peer(code,{host:'0.peerjs.com',port:443,secure:true,debug:2,config:{iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'},{urls:'turn:freestun.net:3478',username:'free',credential:'free'},{urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}]}});
 networkPeer.on('open',id=>{roomCodeInput.value=id;setNetworkStatus('Комната готова. Отправь другу код: '+id);if(networkInfo){networkInfo.innerHTML='КОМНАТА: <strong>'+id+'</strong> <button id="copy-room-code">КОПИРОВАТЬ</button>';networkInfo.querySelector('#copy-room-code').addEventListener('click',()=>{if(navigator.clipboard?.writeText)navigator.clipboard.writeText(id).then(()=>setNetworkStatus('Код комнаты скопирован.')).catch(()=>setNetworkStatus('Скопируй код вручную: '+id));else setNetworkStatus('Скопируй код вручную: '+id);});}beginGame();});
 networkPeer.on('connection',conn=>{
  if(networkConnection?.open){conn.close();return;}
  setNetworkStatus('Друг найден. Устанавливаю игровой канал…');
  attachNetworkConnection(conn,true);
 });
 networkPeer.on('disconnected',()=>setNetworkStatus('Потеряна связь с сервером комнат.'));
 networkPeer.on('error',error=>setNetworkStatus('Ошибка сервера комнат ('+(error.type||'network')+'): '+(error.message||error)));
}
function joinOnlineRoom(){
 if(!window.Peer){setNetworkStatus('Не загрузилась библиотека онлайн-режима. Обнови страницу.');return;}
 const code=roomCodeInput.value.trim().toUpperCase();
 if(!/^HORDE-[A-Z0-9]{8}$/.test(code)){setNetworkStatus('Введи код комнаты целиком.');return;}
 if(networkPeer)networkPeer.destroy();
 networkHost=false;networkActive=false;setNetworkStatus('Подключаюсь к '+code+'…');
 networkPeer=new window.Peer(undefined,{host:'0.peerjs.com',port:443,secure:true,debug:2,config:{iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'},{urls:'turn:freestun.net:3478',username:'free',credential:'free'},{urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}]}});
 let joinFinished=false,peerReady=false;
 const joinTimer=setTimeout(()=>{if(!joinFinished)setNetworkStatus(peerReady?'Сервер комнат доступен, но игровой канал не открылся за 20 секунд. Возможно, сеть телефона блокирует WebRTC. Попробуйте другую сеть или отключите VPN.':'Не удалось подключиться к серверу комнат за 20 секунд. Проверьте интернет или VPN.');},20000);
 networkPeer.on('open',()=>{peerReady=true;setNetworkStatus('Сервер доступен. Ищу комнату '+code+'…');const conn=networkPeer.connect(code,{reliable:true,serialization:'json'});conn.on('open',()=>{joinFinished=true;clearTimeout(joinTimer);});conn.on('error',error=>{joinFinished=true;clearTimeout(joinTimer);setNetworkStatus('Ошибка игрового соединения: '+(error.message||error));});attachNetworkConnection(conn,false);});
 networkPeer.on('disconnected',()=>setNetworkStatus('Потеряна связь с сервером комнат. Перезагрузи страницу.'));
 networkPeer.on('error',error=>{joinFinished=true;clearTimeout(joinTimer);setNetworkStatus('Ошибка сервера комнат ('+(error.type||'network')+'): '+(error.message||error));});
}
document.querySelector('#create-room').addEventListener('click',createOnlineRoom);
document.querySelector('#join-room').addEventListener('click',joinOnlineRoom);

document.addEventListener('mousedown',e=>{if(e.button===0)attack();});

// Touch controls: left virtual stick, right-side drag camera, and large action buttons.
const mobileControls=document.createElement('div');mobileControls.id='mobile-controls';
mobileControls.innerHTML='<div id="mobile-stick"><div id="mobile-knob"></div></div><div id="mobile-actions"><button data-action="attack">УДАР</button><button data-action="jump">ПРЫЖОК</button><button data-action="sprint">БЕГ</button><button data-action="interact">E</button><button data-action="skills">ТАЛАНТЫ</button></div>';
document.querySelector('#app').append(mobileControls);
if(touchMode){mobileControls.style.display='none';document.querySelector('#intro small').textContent='Левый стик — движение · Правая часть экрана — обзор · Кнопки — действия';}
const stick=mobileControls.querySelector('#mobile-stick'),knob=mobileControls.querySelector('#mobile-knob');
function updateStick(e){const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,max=r.width*.34,len=Math.hypot(dx,dy),scale=len>max?max/len:1;mobileMove.x=dx*scale/max;mobileMove.y=dy*scale/max;knob.style.transform='translate('+mobileMove.x*max+'px,'+mobileMove.y*max+'px)';}
stick.addEventListener('pointerdown',e=>{e.preventDefault();mobileMovePointer=e.pointerId;stick.setPointerCapture(e.pointerId);updateStick(e);});
stick.addEventListener('pointermove',e=>{if(e.pointerId===mobileMovePointer)updateStick(e);});
function resetStick(e){if(e.pointerId!==mobileMovePointer)return;mobileMovePointer=null;mobileMove.x=mobileMove.y=0;knob.style.transform='translate(0,0)';}
stick.addEventListener('pointerup',resetStick);stick.addEventListener('pointercancel',resetStick);
renderer.domElement.addEventListener('pointerdown',e=>{if(!touchMode||!started||e.pointerType!=='touch'||e.clientX<innerWidth*.42)return;mobileLookPointer=e.pointerId;mobileLookLast={x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener('pointermove',e=>{if(!touchMode||e.pointerId!==mobileLookPointer||!mobileLookLast)return;const dx=e.clientX-mobileLookLast.x,dy=e.clientY-mobileLookLast.y;mobileLookLast={x:e.clientX,y:e.clientY};yaw-=dx*.004;pitch-=dy*.003;pitch=Math.max(-1.35,Math.min(1.35,pitch));});
function stopLook(e){if(e.pointerId===mobileLookPointer){mobileLookPointer=null;mobileLookLast=null;}}
renderer.domElement.addEventListener('pointerup',stopLook);renderer.domElement.addEventListener('pointercancel',stopLook);
mobileControls.querySelectorAll('button').forEach(btn=>{btn.addEventListener('pointerdown',e=>{e.preventDefault();if(btn.dataset.action==='jump'&&started)keys.Space=true;});btn.addEventListener('pointerup',()=>{if(btn.dataset.action==='jump')keys.Space=false;});btn.addEventListener('pointercancel',()=>{if(btn.dataset.action==='jump')keys.Space=false;});btn.addEventListener('click',()=>{if(!started)return;const action=btn.dataset.action;if(action==='attack')attack();if(action==='sprint'){mobileSprint=!mobileSprint;btn.classList.toggle('active',mobileSprint);}if(action==='interact'){if(networkActive&&((networkHost&&remoteDowned)||(!networkHost&&hostDowned))&&remotePlayerTarget&&Math.hypot(camera.position.x-remotePlayerTarget.position.x,camera.position.z-remotePlayerTarget.position.z)<3.6){tryRevive();}else if(Math.hypot(camera.position.x-merchantPosition.x,camera.position.z-merchantPosition.z)<4)openMerchant();else if(Math.hypot(camera.position.x-35,camera.position.z+30)<5){gateOpen=!gateOpen;gateTarget=gateOpen?Math.PI/2:0;}}if(action==='skills')toggleSkillPanel();});});

// Fast grid A* navigation. Static camp geometry is rasterized once, not checked per search node.
const NAV_CELL=1.5,NAV_COUNT=Math.ceil(size/NAV_CELL),NAV_BLOCKED=new Uint8Array(NAV_COUNT*NAV_COUNT);
function worldToNav(v){return THREE.MathUtils.clamp(Math.floor((v+size/2)/NAV_CELL),0,NAV_COUNT-1);}
function navWorld(i){return (i+.5)*NAV_CELL-size/2;}
function pointNearSegment(x,z,w,r){
 const vx=w.x2-w.x1,vz=w.z2-w.z1;
 const t=THREE.MathUtils.clamp(((x-w.x1)*vx+(z-w.z1)*vz)/(vx*vx+vz*vz),0,1);
 return Math.hypot(x-w.x1-vx*t,z-w.z1-vz*t)<r;
}
for(let iz=0;iz<NAV_COUNT;iz++)for(let ix=0;ix<NAV_COUNT;ix++){
 const x=navWorld(ix),z=navWorld(iz),id=iz*NAV_COUNT+ix;
 let blocked=Math.abs(x)>size/2-2||Math.abs(z)>size/2-2;
 if(!blocked)for(const wall of campBarriers)if(pointNearSegment(x,z,wall,.9)){blocked=true;break;}
 if(!blocked)for(const o of campObstacles)if(Math.hypot(x-o.x,z-o.z)<o.r+.85){blocked=true;break;}
 NAV_BLOCKED[id]=blocked?1:0;
}
function navBlocked(ix,iz){return NAV_BLOCKED[iz*NAV_COUNT+ix]!==0;}
function nearestOpenCell(ix,iz){
 if(!navBlocked(ix,iz))return {x:ix,z:iz};
 for(let radius=1;radius<12;radius++){
  for(let dz=-radius;dz<=radius;dz++)for(let dx=-radius;dx<=radius;dx++){
   if(Math.max(Math.abs(dx),Math.abs(dz))!==radius)continue;
   const x=ix+dx,z=iz+dz;
   if(x>=0&&z>=0&&x<NAV_COUNT&&z<NAV_COUNT&&!navBlocked(x,z))return {x,z};
  }
 }
 return null;
}
function findGoblinPath(sx,sz,tx,tz,radius){
 const si=worldToNav(sx),sj=worldToNav(sz),start=sj*NAV_COUNT+si;
 const goalCell=nearestOpenCell(worldToNav(tx),worldToNav(tz));
 if(!goalCell)return [];
 const goal=goalCell.z*NAV_COUNT+goalCell.x;
 if(start===goal)return [];
 // Allow an enemy already pressed against a wall to escape its current blocked cell.
 const total=NAV_COUNT*NAV_COUNT,g=new Float32Array(total),came=new Int32Array(total),closed=new Uint8Array(total),heap=[];
 g.fill(Infinity);came.fill(-1);g[start]=0;
 const h=id=>Math.hypot(id%NAV_COUNT-goalCell.x,((id/NAV_COUNT)|0)-goalCell.z);
 function push(id,f){let i=heap.length;heap.push({id,f});while(i){const p=(i-1)>>1;if(heap[p].f<=f)break;heap[i]=heap[p];i=p;}heap[i]={id,f};}
 function pop(){const out=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let c=i*2+1;if(c+1<heap.length&&heap[c+1].f<heap[c].f)c++;if(heap[c].f>=last.f)break;heap[i]=heap[c];i=c;}heap[i]=last;}return out;}
 push(start,h(start));let loops=0,reached=false;
 while(heap.length&&loops++<NAV_COUNT*NAV_COUNT){
  const id=pop().id;if(closed[id])continue;if(id===goal){reached=true;break;}closed[id]=1;
  const x=id%NAV_COUNT,z=(id/NAV_COUNT)|0;
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
   if(!dx&&!dz)continue;const nx=x+dx,nz=z+dz;
   if(nx<0||nz<0||nx>=NAV_COUNT||nz>=NAV_COUNT)continue;
   const next=nz*NAV_COUNT+nx;
   if(closed[next]||(next!==start&&navBlocked(nx,nz)))continue;
   if(dx&&dz&&(navBlocked(x+dx,z)||navBlocked(x,z+dz)))continue;
   const cost=g[id]+(dx&&dz?1.414:1);
   if(cost<g[next]){g[next]=cost;came[next]=id;push(next,cost+h(next));}
  }
 }
 if(!reached)return [];
 const path=[];let id=goal;
 while(id!==start&&id!==-1){path.push({x:navWorld(id%NAV_COUNT),z:navWorld((id/NAV_COUNT)|0)});id=came[id];}
 return path.reverse();
}
function animate(now){
 requestAnimationFrame(animate);
 // Cap the whole mobile game loop at 30 FPS, not just the final draw call.
 if(isMobileDevice&&now-lastMobileFrame<1000/30)return;
 lastMobileFrame=now;
 const dt=Math.min((now-last)/1000,.05);last=now;
 if(started&&(touchMode||document.pointerLockElement===renderer.domElement)&&!merchantShopOpen&&!skillPanelOpen){
  arms.visible=true;
  attackCooldown=Math.max(0,attackCooldown-dt);
  for(const gate of campGates)gate.pivot.rotation.y=THREE.MathUtils.lerp(gate.pivot.rotation.y,gate.side*gateTarget,Math.min(1,dt*4));
  if(currentWeapon==='bow'&&bowDrawTime>0){
   const wasDrawing=bowDrawTime;
   bowDrawTime=Math.max(0,bowDrawTime-dt);
   const pull=1-bowDrawTime/.38;
   bowString.geometry.setFromPoints([new THREE.Vector3(0,-.25,.01),new THREE.Vector3(0,.265,.01+pull*.42),new THREE.Vector3(0,.78,.01)]);
   drawnArrow.position.z=-.035+pull*.42;
   if(wasDrawing>0&&bowDrawTime===0){drawnArrow.visible=false;bowString.geometry.setFromPoints([new THREE.Vector3(0,-.25,.01),new THREE.Vector3(0,.265,.01),new THREE.Vector3(0,.78,.01)]);fireArrow();}
   weaponArm.rotation.x=THREE.MathUtils.lerp(weaponArm.rotation.x,-.08,Math.min(1,dt*12));
   weaponArm.rotation.z=THREE.MathUtils.lerp(weaponArm.rotation.z,.10,Math.min(1,dt*12));
  }else if(attackTime>0&&currentWeapon!=='bow'){
   attackTime=Math.max(0,attackTime-dt);
   const p=1-attackTime/attackDuration;
   // Three clearly different motions: overhead chop, diagonal cut, wide horizontal sweep.
   const poses=[
    {wind:[-.95,.02,-.02],strike:[.78,-.08,.04],follow:[-.22,.02,0]},
    {wind:[-.48,-.78,.34],strike:[.42,.92,-.42],follow:[-.18,-.12,.08]},
    {wind:[-.28,.82,-.38],strike:[.30,-1.02,.52],follow:[-.12,.18,-.08]}
   ];
   const pose=poses[attackStyle];
   const weight=currentWeapon==='greatsword'?1.22:currentWeapon==='knife'?.82:currentWeapon==='mace'?1.12:1;
   let from,to,t;
   if(p<.28){from=[0,0,0];to=pose.wind;t=THREE.MathUtils.smoothstep(p,0,.28);}
   else if(p<.62){from=pose.wind;to=pose.strike;t=THREE.MathUtils.smoothstep(p,.28,.62);}
   else{from=pose.strike;to=pose.follow;t=THREE.MathUtils.smoothstep(p,.62,1);}
   weaponArm.rotation.x=THREE.MathUtils.lerp(from[0],to[0],t)*weight;
   weaponArm.rotation.z=THREE.MathUtils.lerp(from[1],to[1],t)*weight;
   weaponArm.rotation.y=THREE.MathUtils.lerp(from[2],to[2],t)*weight;
   const snap=Math.sin(Math.PI*THREE.MathUtils.clamp((p-.28)/.34,0,1));
   weaponArm.position.x=.0+snap*(attackStyle===2?-.12:attackStyle===1?.08:0);
   weaponArm.position.y=snap*(attackStyle===0?-.10:.025);
  }
  else{weaponArm.rotation.x=THREE.MathUtils.lerp(weaponArm.rotation.x,0,Math.min(1,dt*13));weaponArm.rotation.z=THREE.MathUtils.lerp(weaponArm.rotation.z,0,Math.min(1,dt*13));weaponArm.rotation.y=THREE.MathUtils.lerp(weaponArm.rotation.y,0,Math.min(1,dt*13));}
  for(let i=arrowProjectiles.length-1;i>=0;i--){
   const shot=arrowProjectiles[i];shot.mesh.position.addScaledVector(shot.velocity,dt);shot.life-=dt;
   let hitIndex=-1;
   if(!networkActive||networkHost){for(let j=0;j<goblins.length;j++){
    const enemy=goblins[j],target=new THREE.Vector3(enemy.mesh.position.x,enemy.mesh.position.y+1.0,enemy.mesh.position.z);
    if(target.distanceTo(shot.mesh.position)<enemy.radius+.28){hitIndex=j;break;}
   }}
   if(hitIndex>=0){
    const enemy=goblins[hitIndex];enemy.hp-=shot.damage;sound(115,.11,'square',.055,-45);spawnBlood(enemy);
    const away=shot.velocity.clone().setY(0).normalize();enemy.mesh.position.addScaledVector(away,.3);
    if(enemy.hp<=0){scene.remove(enemy.mesh);goblins.splice(hitIndex,1);xp+=enemy.xp;gold+=enemy.gold;updateProgressHud();sound(520,.10,'triangle',.025,180);}
    shot.life=0;
   }
   if(shot.life<=0){scene.remove(shot.mesh);shot.mesh.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});arrowProjectiles.splice(i,1);}
  }
  for(let i=enemyArrowProjectiles.length-1;i>=0;i--){
   const shot=enemyArrowProjectiles[i];shot.mesh.position.addScaledVector(shot.velocity,dt);shot.life-=dt;
   const impactTarget=shot.targetRemote&&remotePlayerTarget?remotePlayerTarget.position.clone().add(new THREE.Vector3(0,1.25,0)):new THREE.Vector3(camera.position.x,camera.position.y-.45,camera.position.z);
   if(shot.mesh.position.distanceTo(impactTarget)<.72){
    if(shot.targetRemote){networkSend({type:'damage',amount:shot.damage});}
    else if(damageCooldown<=0){health=Math.max(0,health-shot.damage);damageCooldown=.65;sound(115,.12,'square',.035,-50);document.querySelector('#hurt').style.opacity='.22';setTimeout(()=>document.querySelector('#hurt').style.opacity='0',110);updateHealthHud();}
    shot.life=0;
   }
   if(shot.life<=0){scene.remove(shot.mesh);shot.mesh.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});enemyArrowProjectiles.splice(i,1);}
  }
  const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
  const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  const move=new THREE.Vector3();
  if(keys.KeyW)move.add(forward);if(keys.KeyS)move.sub(forward);if(keys.KeyD)move.add(right);if(keys.KeyA)move.sub(right);
   if(touchMode){move.addScaledVector(forward,-mobileMove.y);move.addScaledVector(right,mobileMove.x);}
  if(move.lengthSq())move.normalize();
  const crouching=!!keys.ControlLeft||!!keys.ControlRight;
  const sprinting=!!keys.ShiftLeft||!!keys.ShiftRight||mobileSprint;
  const moveSpeed=crouching?2.45:(sprinting?8.2:5.2);
  const oldX=camera.position.x,oldZ=camera.position.z;
  if(!playerDowned)camera.position.addScaledVector(move,moveSpeed*dt);
  // Keep the player outside camp walls, towers, tents and supply crates.
  const playerRadius=.42;
  for(const wall of campBarriers){
   const vx=wall.x2-wall.x1,vz=wall.z2-wall.z1;
   const t=THREE.MathUtils.clamp(((camera.position.x-wall.x1)*vx+(camera.position.z-wall.z1)*vz)/(vx*vx+vz*vz),0,1);
   const px=wall.x1+vx*t,pz=wall.z1+vz*t,dx=camera.position.x-px,dz=camera.position.z-pz,d=Math.hypot(dx,dz);
   if(d<playerRadius){const nx=d>.001?dx/d:1,nz=d>.001?dz/d:0;camera.position.x=px+nx*playerRadius;camera.position.z=pz+nz*playerRadius;}
  }
  if(!gateOpen&&Math.abs(camera.position.z+18)<2.65&&Math.abs(camera.position.x+35)<playerRadius){
   camera.position.x=-35+(camera.position.x<-35?-playerRadius:playerRadius);
  }
  // Climb a tower ladder by walking forward along its rails.
  let activeLadder=null,climbProgress=0;
  for(const ladder of campClimbables){
   const withinX=Math.abs(camera.position.x-ladder.x)<ladder.halfWidth;
   const t=(ladder.footZ-camera.position.z)/(ladder.footZ-ladder.topZ);
   if(withinX&&t>=-.08&&t<=1.08){activeLadder=ladder;climbProgress=THREE.MathUtils.clamp(t,0,1);break;}
  }
  for(const obstacle of campObstacles){
   const dx=camera.position.x-obstacle.x,dz=camera.position.z-obstacle.z,d=Math.hypot(dx,dz),min=obstacle.r+playerRadius;
   const feetY=heightAt(camera.position.x,camera.position.z)+jumpHeight;
   const canStepOver=obstacle.height&&feetY>=obstacle.baseY+obstacle.height-.06;
   if(d<min&&!canStepOver&&!activeLadder){const nx=d>.001?dx/d:1,nz=d>.001?dz/d:0;camera.position.x=obstacle.x+nx*min;camera.position.z=obstacle.z+nz*min;}
  }
  camera.position.x=THREE.MathUtils.clamp(camera.position.x,-size/2+3,size/2-3);
  camera.position.z=THREE.MathUtils.clamp(camera.position.z,-size/2+3,size/2-3);
  if(keys.Space&&jumpHeight<=0.001){jumpVelocity=6.4;sound(155,.12,'triangle',.035,95);}
  const wasAirborne=jumpHeight>0;
  const supported=standingCrate&&Math.abs(camera.position.x-standingCrate.x)<.47&&Math.abs(camera.position.z-standingCrate.z)<.47;
  if(supported&&jumpVelocity<=0){
   jumpHeight=Math.max(0,standingCrate.baseY+standingCrate.height-heightAt(camera.position.x,camera.position.z));
  }else{
   standingCrate=null;
   const previousJump=jumpHeight;
   if(jumpHeight>0||jumpVelocity>0){
    jumpVelocity-=18*dt;jumpHeight=Math.max(0,jumpHeight+jumpVelocity*dt);
    if(jumpVelocity<0){
     const landing=campObstacles.find(o=>o.crate&&Math.abs(camera.position.x-o.x)<.47&&Math.abs(camera.position.z-o.z)<.47&&heightAt(camera.position.x,camera.position.z)+previousJump>=o.baseY+o.height&&heightAt(camera.position.x,camera.position.z)+jumpHeight<=o.baseY+o.height);
     if(landing){jumpHeight=Math.max(0,landing.baseY+landing.height-heightAt(camera.position.x,camera.position.z));jumpVelocity=0;standingCrate=landing;}
    }
    if(jumpHeight===0){jumpVelocity=0;if(wasAirborne&&!standingCrate)sound(85,.10,'triangle',.045,-35);}
   }
  }
  const ladderSurface=activeLadder?THREE.MathUtils.lerp(activeLadder.base,activeLadder.deckY,climbProgress):heightAt(camera.position.x,camera.position.z);
  camera.position.y=ladderSurface+(playerDowned?.62:(crouching?1.05:1.7))+jumpHeight;
  camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);
  for(let i=bloodParticles.length-1;i>=0;i--){const p=bloodParticles[i];p.life-=dt;p.velocity.y-=7*dt;p.mesh.position.addScaledVector(p.velocity,dt);p.mesh.scale.multiplyScalar(Math.max(0,1-dt*1.5));if(p.life<=0){scene.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();bloodParticles.splice(i,1);}}
  damageCooldown-=dt;remoteDamageCooldown=Math.max(0,remoteDamageCooldown-dt);
  if(!networkActive||networkHost){
  for(const enemy of goblins){
   const p=enemy.mesh.position;
   const targetIsRemote=networkActive&&remotePlayerTarget&&remoteHealth>0&&(playerDowned||Math.hypot(remotePlayerTarget.position.x-p.x,remotePlayerTarget.position.z-p.z)<Math.hypot(camera.position.x-p.x,camera.position.z-p.z));
   const enemyTarget=targetIsRemote?remotePlayerTarget.position:camera.position;
   const dx=enemyTarget.x-p.x,dz=enemyTarget.z-p.z,dist=Math.hypot(dx,dz);
   enemy.pathTimer-=dt;
   if(enemy.pathTimer<=0||Math.hypot(enemyTarget.x-enemy.pathTargetX,enemyTarget.z-enemy.pathTargetZ)>3.5||(!enemy.path.length&&dist>(enemy.isArcher?11:enemy.attackRange+1))){
    enemy.path=findGoblinPath(p.x,p.z,enemyTarget.x,enemyTarget.z,enemy.radius+.25);
    enemy.pathTimer=1.15+Math.random()*.45;enemy.pathTargetX=enemyTarget.x;enemy.pathTargetZ=enemyTarget.z;
   }
   let target=enemy.path.length?enemy.path[0]:{x:enemyTarget.x,z:enemyTarget.z};
   let mdx=target.x-p.x,mdz=target.z-p.z,md=Math.hypot(mdx,mdz);
   if(md<.75&&enemy.path.length){enemy.path.shift();target=enemy.path[0]||{x:enemyTarget.x,z:enemyTarget.z};mdx=target.x-p.x;mdz=target.z-p.z;md=Math.hypot(mdx,mdz);}
   const gateDistance=Math.hypot(p.x+35,p.z+18);
   if(gateDistance<4.2&&!gateOpen){gateOpen=true;gateTarget=1.35;}
   const moving=enemy.isArcher?(dist>11||dist<7):dist>1.3;
   if(moving&&enemy.isArcher&&dist<7){
    const step=Math.min(enemy.speed*dt,7-dist);
    p.x-=dx/dist*step;p.z-=dz/dist*step;
   }else if(moving&&md>.001){
    const step=Math.min(enemy.speed*dt,md);
    p.x+=mdx/md*step;p.z+=mdz/md*step;
    // Final physical separation prevents tunnelling through camp walls.
    for(const wall of campBarriers){
     const vx=wall.x2-wall.x1,vz=wall.z2-wall.z1;
     const t=THREE.MathUtils.clamp(((p.x-wall.x1)*vx+(p.z-wall.z1)*vz)/(vx*vx+vz*vz),0,1);
     const wx=wall.x1+vx*t,wz=wall.z1+vz*t,ox=p.x-wx,oz=p.z-wz,d=Math.hypot(ox,oz),min=enemy.radius+.24;
     if(d<min){const nx=d>.001?ox/d:1,nz=d>.001?oz/d:0;p.x=wx+nx*min;p.z=wz+nz*min;}
    }
    
    for(const obstacle of campObstacles){
     const ox=p.x-obstacle.x,oz=p.z-obstacle.z,d=Math.hypot(ox,oz),min=enemy.radius+obstacle.r;
     if(d<min){const nx=d>.001?ox/d:1,nz=d>.001?oz/d:0;p.x=obstacle.x+nx*min;p.z=obstacle.z+nz*min;}
    }
    p.y=heightAt(p.x,p.z);
   }
   p.y=heightAt(p.x,p.z);if(moving&&md>.001)enemy.mesh.rotation.y=Math.atan2(mdx,mdz);
   const walk=Math.sin(now*.011+enemy.phase);
   enemy.mesh.position.y+=Math.sin(now*.006+enemy.phase)*.0008;
   enemy.attackCooldown-=dt;
   if(dist<enemy.attackRange&&enemy.attackCooldown<=0&&enemy.attackTime<=0){
    enemy.attackTime=enemy.attackDuration;enemy.attackHit=false;enemy.attackSide=Math.random()<.5?-1:1;enemy.attackCooldown=1.15+Math.random()*.35;
    if(dist<9&&!enemy.isArcher)goblinGrowl(true);
   }
   enemy.stepTimer-=dt;
   if(moving&&dist<8&&enemy.stepTimer<=0){
    if(!enemy.isArcher)goblinFootstep();
    enemy.stepTimer=.42+Math.random()*.18;
   }
   enemy.growlTimer-=dt;
   if(!enemy.isArcher&&dist<11&&enemy.growlTimer<=0){
    goblinGrowl(false);
    enemy.growlTimer=3.2+Math.random()*5.5;
   }
   if(enemy.attackTime>0){
    enemy.attackTime=Math.max(0,enemy.attackTime-dt);
    const t=1-enemy.attackTime/enemy.attackDuration;
    if(enemy.isArcher){
     const draw=Math.sin(Math.min(1,t/.72)*Math.PI*.5);
     enemy.head.rotation.x=-.08*draw;
     if(t>.72&&!enemy.attackHit){
      enemy.attackHit=true;
      const origin=new THREE.Vector3(p.x,p.y+1.18,p.z);
      const target=new THREE.Vector3(enemyTarget.x,targetIsRemote?enemyTarget.y+1.25:camera.position.y-.45,enemyTarget.z);
      const direction=target.sub(origin).normalize();
      const arrow=new THREE.Group();
      const shaftMat=new THREE.MeshStandardMaterial({color:0xe0bd78,roughness:.72,emissive:0x39240a});
      const tipMat=new THREE.MeshStandardMaterial({color:0xd9e0e5,metalness:.72,roughness:.28,emissive:0x343b42});
      const featherMat=new THREE.MeshStandardMaterial({color:0xb94a32,roughness:.8,emissive:0x351008});
      const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.027,.027,1.02,7),shaftMat);
      shaft.rotation.x=Math.PI/2;arrow.add(shaft);
      const tip=new THREE.Mesh(new THREE.ConeGeometry(.065,.22,6),tipMat);tip.rotation.x=-Math.PI/2;tip.position.z=-.61;arrow.add(tip);
      const collar=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.07,7),tipMat);collar.rotation.x=Math.PI/2;collar.position.z=-.47;arrow.add(collar);
      for(const side of [-1,1]){
       const feather=new THREE.Mesh(new THREE.BoxGeometry(.025,.15,.22),featherMat);
       feather.position.set(side*.035,0,.43);feather.rotation.z=side*.16;arrow.add(feather);
      }
      arrow.position.copy(origin);arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,-1),direction);
      scene.add(arrow);enemyArrowProjectiles.push({mesh:arrow,velocity:direction.multiplyScalar(17),life:2.2,damage:enemy.damage,targetRemote:targetIsRemote});
      sound(420,.07,'triangle',.018,-180);
     }
    }else{
    const wind=Math.sin(Math.min(1,t/.42)*Math.PI*.5);
    const strike=Math.sin(Math.max(0,Math.min(1,(t-.42)/.38))*Math.PI*.5);
    const arm=enemy.arms.find(a=>a.side===enemy.attackSide);
    arm.shoulder.rotation.x=-.95*wind+1.55*strike;
    arm.shoulder.rotation.z=-enemy.attackSide*(.5*wind+.12*strike);
    arm.elbow.rotation.x=-.35*wind-.65*strike;
    enemy.head.rotation.x=.12+strike*.18;
    enemy.mesh.rotation.x=-.10*strike;
    if(t>.72&&!enemy.attackHit&&dist<enemy.attackRange+.25){
     enemy.attackHit=true;
     if(targetIsRemote){
      if(remoteDamageCooldown<=0){networkSend({type:'damage',amount:enemy.damage});remoteDamageCooldown=.65;}
     }else if(!playerDowned&&damageCooldown<=0){
      health=Math.max(0,health-enemy.damage);damageCooldown=.65;updateHealthHud();
      sound(88,.2,'square',.025,-48);sound(165,.12,'sawtooth',.012,-90);
      document.querySelector('#hurt').style.opacity='.22';
      setTimeout(()=>document.querySelector('#hurt').style.opacity='0',110);
     }
    }
    }
   }else{
    enemy.mesh.rotation.x=THREE.MathUtils.lerp(enemy.mesh.rotation.x,0,Math.min(1,dt*10));
    enemy.head.rotation.x=THREE.MathUtils.lerp(enemy.head.rotation.x,0,Math.min(1,dt*10));
    for(const arm of enemy.arms){
     // Arms swing opposite to the leg on the same side, like a natural walk.
     const armPhase=now*.011+enemy.phase+(arm.side===-1?Math.PI:0);
     const swing=moving?Math.sin(armPhase)*.48:0;
     arm.shoulder.rotation.x=THREE.MathUtils.lerp(arm.shoulder.rotation.x,swing,Math.min(1,dt*12));
     arm.shoulder.rotation.z=THREE.MathUtils.lerp(arm.shoulder.rotation.z,-arm.side*.12,Math.min(1,dt*12));
     arm.elbow.rotation.x=THREE.MathUtils.lerp(arm.elbow.rotation.x,Math.max(0,-swing)*-.28,Math.min(1,dt*12));
    }
   }
   for(const leg of enemy.legs){
    const swing=moving?Math.sin(now*.011+enemy.phase+(leg.side===1?Math.PI:0))*.62:0;
    leg.hip.rotation.x=THREE.MathUtils.lerp(leg.hip.rotation.x,swing,Math.min(1,dt*14));
    leg.knee.rotation.x=THREE.MathUtils.lerp(leg.knee.rotation.x,Math.max(0,-swing)*.75,Math.min(1,dt*14));
   }
  }
  if(goblins.length===0){
   if(nextWaveTimer<0){
    nextWaveTimer=3;
    messageEl.textContent='ВОЛНА '+wave+' ЗАВЕРШЕНА';
    messageEl.style.opacity='1';
   }else{
    nextWaveTimer-=dt;
    if(nextWaveTimer<=0){
     wave++;
     nextWaveTimer=-1;
     spawnWave();
    }
   }
  }else nextWaveTimer=-1;
  // Separate goblins horizontally so their bodies cannot overlap or pass through.
  for(let i=0;i<goblins.length;i++){
   for(let j=i+1;j<goblins.length;j++){
    const a=goblins[i].mesh.position,b=goblins[j].mesh.position;
    let dx=b.x-a.x,dz=b.z-a.z,dist=Math.hypot(dx,dz);
    const minDist=goblins[i].radius+goblins[j].radius;
    if(dist<minDist){
     if(dist<.0001){const angle=Math.random()*Math.PI*2;dx=Math.cos(angle);dz=Math.sin(angle);dist=1;}
     const push=(minDist-dist)*.5, nx=dx/dist,nz=dz/dist;
     a.x-=nx*push;a.z-=nz*push;b.x+=nx*push;b.z+=nz*push;
     a.y=heightAt(a.x,a.z);b.y=heightAt(b.x,b.z);
    }
   }
  }
  }
  if(health<=0&&!playerDowned){
  if(networkActive){playerDowned=true;setNetworkStatus('ТЫ ПОВЕРЖЕН — ЖДИ, ПОКА ТЕБЯ ПОДНИМУТ');}
  else{started=false;document.exitPointerLock?.();intro.style.display='flex';intro.querySelector('h1').textContent='ТЫ ПАЛ';intro.querySelectorAll('p')[0].textContent='Гоблины оказались сильнее.';startBtn.textContent='ЗАНОВО';startBtn.onclick=()=>location.reload();}
 }
 if(networkActive&&networkHost&&playerDowned&&remoteDowned){networkSend({type:'gameover'});started=false;document.exitPointerLock?.();intro.style.display='flex';intro.querySelector('h1').textContent='ОТРЯД УНИЧТОЖЕН';intro.querySelectorAll('p')[0].textContent='Оба игрока пали.';startBtn.textContent='ЗАНОВО';startBtn.onclick=()=>location.reload();}
 }
 if(networkActive){
  networkSendTimer-=dt;
  if(networkSendTimer<=0){
   networkSendTimer=networkHost?.09:.045;
   if(networkHost){
    if(networkConnection?.open)networkSend({type:'snapshot',player:{x:camera.position.x,y:camera.position.y,z:camera.position.z,yaw,health},ally:{health:remoteHealth},wave,xp,gold,enemies:goblins.map(e=>({id:e.netId,x:e.mesh.position.x,y:e.mesh.position.y,z:e.mesh.position.z,yaw:e.mesh.rotation.y,hp:e.hp,brute:!!e.isBrute,archer:!!e.isArcher}))});
   }else networkSend({type:'player',x:camera.position.x,y:camera.position.y,z:camera.position.z,yaw,health});
  }
 }
 if(remoteAvatar&&remotePlayerTarget){
  remoteAvatar.position.lerp(remotePlayerTarget.position,Math.min(1,dt*11));
  remoteAvatar.rotation.y=THREE.MathUtils.lerp(remoteAvatar.rotation.y,remotePlayerTarget.yaw,Math.min(1,dt*10));
  const allyIsDown=networkHost?remoteDowned:hostDowned;
  remoteAvatar.rotation.z=THREE.MathUtils.lerp(remoteAvatar.rotation.z,allyIsDown?1.15:0,Math.min(1,dt*5));
 }
 if(networkActive&&remotePlayerTarget){
  const allyDown=networkHost?remoteDowned:hostDowned;
  const near=Math.hypot(camera.position.x-remotePlayerTarget.position.x,camera.position.z-remotePlayerTarget.position.z)<3.6;
  revivePrompt.style.display=allyDown&&near&&!playerDowned?'block':'none';
 }else revivePrompt.style.display='none';
 downedNotice.style.display=started&&playerDowned?'block':'none';
 if(networkActive&&!networkHost){
  for(const enemy of goblins){if(enemy.netTarget){enemy.mesh.position.lerp(enemy.netTarget,Math.min(1,dt*14));enemy.mesh.rotation.y=THREE.MathUtils.lerp(enemy.mesh.rotation.y,enemy.netYaw||0,Math.min(1,dt*12));}}
 }
 renderer.render(scene,camera);
}
requestAnimationFrame(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
