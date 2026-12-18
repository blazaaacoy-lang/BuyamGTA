// ================== BUYAM GTA — POTONGAN 1 ==================
let scene,camera,renderer,clock,canvas;
let player,playerState={hp:100,money:0,gun:"Pistol",ammo:Infinity,inCar:null,dead:false};
let keys={},joy={x:0,y:0},jd=0,isFiring=false,btnJump=false,btnUse=false;
let buyams=[],bullets=[],cars=[],buildings=[],bloodParticles=[];
let yaw=0,pitch=0.35,camDist=7,camDrag=null;
let lastShot=0,mission=null,missionIndex=0;
const GUNS={Pistol:{dmg:25,rate:350,price:0},Uzi:{dmg:15,rate:120,price:300},Shotgun:{dmg:60,rate:900,price:600},RPG:{dmg:200,rate:1500,price:1500}};
const GUN_KEYS=Object.keys(GUNS);

// ---------- INIT ----------
function startGame(){
 const nm=document.getElementById("username").value.trim()||"Ayam"+Math.floor(Math.random()*999);
 playerState.name=nm;
 document.getElementById("lobby").classList.add("hide");
 document.getElementById("hud").classList.remove("hide");
 init3D();
 initControls();
 buildCity();
 spawnPlayer();
 spawnBuyams(30);
 spawnCars(6);
 setupMission();
 clock=new THREE.Clock();
 animate();
}
function init3D(){
 canvas=document.getElementById("game");
 renderer=new THREE.WebGLRenderer({canvas,antialias:false});
 renderer.setPixelRatio(1); // grafik burik biar ringan
 renderer.setSize(innerWidth,innerHeight,false);
 scene=new THREE.Scene();
 scene.background=new THREE.Color(0x7ec8e3);
 scene.fog=new THREE.Fog(0x7ec8e3,40,140);
 camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,300);
 scene.add(new THREE.AmbientLight(0xffffff,.9));
 const sun=new THREE.DirectionalLight(0xffffff,1);sun.position.set(30,50,20);scene.add(sun);
 window.addEventListener("resize",()=>{
  renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
 });
}
function mat(c){return new THREE.MeshLambertMaterial({color:c})}
function box(w,h,d,c,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);return m}

// ---------- KOTA ----------
function buildCity(){
 const ground=box(400,.5,400,0x4a7a3a,0,-.25,0);scene.add(ground);
 // jalan aspal (grid)
 const roadMat=mat(0x333333);
 for(let i=-4;i<=4;i++){
  const h=new THREE.Mesh(new THREE.BoxGeometry(300,.1,8),roadMat);h.position.set(0,.05,i*32);scene.add(h);
  const v=new THREE.Mesh(new THREE.BoxGeometry(8,.1,300),roadMat);v.position.set(i*32,.06,0);scene.add(v);
 }
 // bangunan & hotel
 const colors=[0x9aa0a6,0xb0bec5,0xd7ccc8,0xcfd8dc,0xffcc80,0x80cbc4];
 for(let i=0;i<26;i++){
  const w=6+Math.random()*8,h=8+Math.random()*22,d=6+Math.random()*8;
  const x=(Math.random()-.5)*180,z=(Math.random()-.5)*180;
  if(Math.abs(x%32)<9||Math.abs(z%32)<9)continue;
  const b=box(w,h,d,colors[i%colors.length],x,h/2,z);
  b.userData={solid:true,w,h,d};
  scene.add(b);buildings.push(b);
 }
 // hotel besar
 const hotel=box(18,26,14,0xffd54f,32,13,-32);
 scene.add(hotel);buildings.push(hotel);
 const sign=box(10,3,.4,0xff3b30,32,27,-25);scene.add(sign);
 // pohon random
 for(let i=0;i<40;i++){
  const x=(Math.random()-.5)*190,z=(Math.random()-.5)*190;
  if(Math.abs(x%32)<7||Math.abs(z%32)<7)continue;
  const tr=box(.6,2.5,.6,0x6d4c41,x,1.25,z);
  const lv=new THREE.Mesh(new THREE.SphereGeometry(1.6,8,6),mat(0x2e7d32));lv.position.set(x,3.2,z);
  scene.add(tr,lv);
 }
}

// ---------- PLAYER (AYAM PEGANG PISTOL) ----------
function makeChickenGuy(){
 const g=new THREE.Group();
 // badan ayam
 const body=box(1.2,1.3,1.6,0xffffff,0,1.6,0);g.add(body);
 // kepala
 const head=box(.9,.9,.9,0xffffff,0,2.65,.2);g.add(head);
 // jengger merah
 const comb=box(.2,.4,.6,0xff2222,0,3.25,.2);g.add(comb);
 // paruh kuning
 const beak=new THREE.Mesh(new THREE.ConeGeometry(.18,.4,6),mat(0xffb300));beak.rotation.x=Math.PI/2;beak.position.set(0,2.6,.72);g.add(beak);
 // mata
 const eyeL=box(.12,.12,.05,0, -.22,2.75,.68),eyeR=box(.12,.12,.05,0,.22,2.75,.68);g.add(eyeL,eyeR);
 // kaki kuning
 const legL=box(.18,.9,.18,0xffb300,-.35,.45,0),legR=box(.18,.9,.18,0xffb300,.35,.45,0);g.add(legL,legR);
 // sayap
 const wingL=box(.15,.7,1,0xf5f5f5,-.72,1.7,0),wingR=box(.15,.7,1,0xf5f5f5,.72,1.7,0);g.add(wingL,wingR);
 // pistol di sayap kanan
 const gunGroup=new THREE.Group();
 const barrel=box(.15,.15,.7,0x222222,0,0,.35);
 const grip=box(.15,.4,.15,0x111111,0,-.25,-.05);
 gunGroup.add(barrel,grip);
 gunGroup.position.set(.85,1.65,.45);gunGroup.rotation.x=-.1;
 g.add(gunGroup);
 g.userData.gun=gunGroup;
 g.userData.nameTag=makeNameTag(playerState.name||"Ayam");
 g.add(g.userData.nameTag);
 return g;
}
function makeNameTag(txt){
 const c=document.createElement("canvas");c.width=256;c.height=64;
 const x=c.getContext("2d");x.fillStyle="rgba(0,0,0,.5)";x.fillRect(0,10,256,44);
 x.fillStyle="#fff";x.font="bold 26px Arial";x.textAlign="center";x.fillText(txt,128,42);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true}));
 s.scale.set(3,1,1);s.position.set(0,4,0);return s;
}
function spawnPlayer(){
 player=makeChickenGuy();
 player.position.set(0,0,0);
 scene.add(player);
   }
// ================== POTONGAN 2: KONTROL, TEMBAK, HUD, LOOP ==================

function initControls(){
 const jb=document.getElementById("joy"),kn=document.getElementById("knob"),c=document.getElementById("game");
 function jm(e){
  const r=jb.getBoundingClientRect(),max=48;
  let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
  const m=Math.hypot(dx,dy);
  if(m>max){dx*=max/m;dy*=max/m}
  joy.x=dx/max;joy.y=dy/max;
  kn.style.left=(38+dx)+"px";kn.style.top=(38+dy)+"px";
 }
 jb.onpointerdown=e=>{jd=1;jb.setPointerCapture(e.pointerId);jm(e)};
 jb.onpointermove=e=>{if(jd)jm(e)};
 jb.onpointerup=jb.onpointercancel=()=>{jd=0;joy.x=joy.y=0;kn.style.left="38px";kn.style.top="38px";};

 document.getElementById("btnFire").onpointerdown=()=>{isFiring=true};
 document.getElementById("btnFire").onpointerup=document.getElementById("btnFire").onpointerleave=()=>{isFiring=false};
 document.getElementById("btnJump").onpointerdown=()=>{btnJump=true};
 document.getElementById("btnJump").onpointerup=document.getElementById("btnJump").onpointerleave=()=>{btnJump=false};
 document.getElementById("btnUse").onpointerdown=()=>{btnUse=true;setTimeout(()=>btnUse=false,150)};

 c.onpointerdown=e=>{if(e.clientX>innerWidth*.35)camDrag={x:e.clientX,y:e.clientY}};
 c.onpointermove=e=>{
  if(!camDrag)return;
  yaw-=(e.clientX-camDrag.x)*.008;
  pitch=Math.max(.05,Math.min(1.1,pitch+(e.clientY-camDrag.y)*.005));
  camDrag={x:e.clientX,y:e.clientY};
 };
 c.onpointerup=c.onpointerleave=()=>camDrag=null;

 document.addEventListener("keydown",e=>keys[e.key.toLowerCase()]=true);
 document.addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
 document.addEventListener("click",e=>{if(e.target.tagName==="BUTTON")sfx(600,.05)});
}

function sfx(freq,dur){
 try{
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!window._ac)window._ac=new AC();
  const ac=window._ac,o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;
  o.connect(g);g.connect(ac.destination);
  o.frequency.setValueAtTime(freq,n);o.frequency.exponentialRampToValueAtTime(freq*.4,n+dur);
  g.gain.setValueAtTime(.08,n);g.gain.exponentialRampToValueAtTime(.001,n+dur);
  o.start(n);o.stop(n+dur+.02);
 }catch(e){}
}

function updateHUD(){
 document.getElementById("money").textContent=playerState.money;
 document.getElementById("hp").textContent=Math.max(0,Math.round(playerState.hp));
 document.getElementById("gun").textContent=playerState.gun;
 document.getElementById("ammo").textContent=playerState.ammo===Infinity?"∞":playerState.ammo;
}

// ---------- GERAK AYAM ----------
function movePlayer(dt){
 if(playerState.dead)return;
 let mx=0,mz=0;
 if(keys.w||keys.arrowup)mz-=1;
 if(keys.s||keys.arrowdown)mz+=1;
 if(keys.a||keys.arrowleft)mx-=1;
 if(keys.d||keys.arrowright)mx+=1;
 mx+=joy.x;mz+=joy.y;
 const mag=Math.hypot(mx,mz);
 const speed=(playerState.inCar?0:6.5)*dt;
 if(mag>.08&&!playerState.inCar){
  mx/=mag;mz/=mag;
  const sa=Math.sin(yaw),ca=Math.cos(yaw);
  const wx=mx*ca+mz*sa, wz=-mx*sa+mz*ca;
  player.position.x+=wx*speed;
  player.position.z+=wz*speed;
  player.rotation.y=Math.atan2(wx,wz);
  // animasi kaki
  const t=performance.now()/120;
  player.children[5].rotation.x=Math.sin(t)*.6;
  player.children[6].rotation.x=-Math.sin(t)*.6;
 }else{
  player.children[5].rotation.x=0;player.children[6].rotation.x=0;
 }
 // lompat
 if((btnJump||keys[" "])&&player.position.y<=0.01){
  player.userData.vy=.26;
  sfx(500,.06);
 }
 player.userData.vy=(player.userData.vy||0)-.018;
 player.position.y+=player.userData.vy;
 if(player.position.y<0){player.position.y=0;player.userData.vy=0;}

 // hadap kamera saat nembak
 if(isFiring||keys.f){
  player.rotation.y=yaw;
  tryFire();
 }
 // masuk/keluar kendaraan
 if(btnUse||keys.e)toggleVehicle();
}

// ---------- TEMBAK ----------
function tryFire(){
 const now=performance.now();
 const g=GUNS[playerState.gun]||GUNS.Pistol;
 if(now-lastShot<g.rate)return;
 lastShot=now;
 sfx(playerState.gun==="RPG"?180:800,.08);
 // muzzle flash
 const muzzle=new THREE.PointLight(0xffff66,2,6);muzzle.position.copy(player.position).add(new THREE.Vector3(0,2.4,0));
 scene.add(muzzle);setTimeout(()=>scene.remove(muzzle),50);
 // peluru raycast
 const dir=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)).normalize();
 const origin=player.position.clone().add(new THREE.Vector3(0,2.4,0));
 const ray=new THREE.Raycaster(origin,dir,0,120);
 const hits=ray.intersectObjects(buyams.map(b=>b.mesh),false);
 if(hits.length){
  const m=hits[0].object;
  const b=buyams.find(x=>x.mesh===m);
  if(b)hitBuyam(b,g.dmg);
 }
 // efek garis peluru
 const lineGeo=new THREE.BufferGeometry().setFromPoints([origin,origin.clone().add(dir.multiplyScalar(40))]);
 const lineMat=new THREE.LineBasicMaterial({color:0xffff00,transparent:true,opacity:.7});
 const line=new THREE.Line(lineGeo,lineMat);scene.add(line);
 setTimeout(()=>scene.remove(line),60);
}

// ---------- KAMERA ----------
function updateCamera(){
 const sa=Math.sin(yaw),ca=Math.cos(yaw);
 const tx=player.position.x+sa*camDist*Math.cos(pitch);
 const tz=player.position.z+ca*camDist*Math.cos(pitch);
 const ty=player.position.y+2+Math.sin(pitch)*camDist;
 camera.position.lerp(new THREE.Vector3(tx,ty,tz),.15);
 camera.lookAt(player.position.x,player.position.y+2,player.position.z);
}

// ---------- LOOP UTAMA ----------
let lastT=0;
function animate(){
 requestAnimationFrame(animate);
 const dt=Math.min(.05,clock.getDelta());
 if(!player)return;
 movePlayer(dt);
 updateCamera();
 updateBullets(dt);
 if(typeof updateBuyams==="function")updateBuyams(dt);
 if(typeof updateCars==="function")updateCars(dt);
 updateHUD();
 renderer.render(scene,camera);
}
function updateBullets(dt){
 // peluru visual (kalau nanti dipakai)
}
function toggleMenu(){
 document.getElementById("menu").classList.toggle("hide");
}
function quitGame(){
 location.reload();
}
function resetCity(){
 buyams.forEach(b=>scene.remove(b.mesh));
 buyams=[];spawnBuyams(30);
 say("Kota direset!");
}
function say(t){
 const el=document.getElementById("chatLog");
 el.textContent=t;setTimeout(()=>{if(el.textContent===t)el.textContent="";},2500);
}
// ================== POTONGAN 3: BUYAM NPC (RAGDOLL + DARAH) & KENDARAAN ==================

// ---------- NPC BUYAM ----------
function makeBuyamMesh(){
 const g=new THREE.Group();
 const body=box(1,1.2,1.3,0xffd54f,0,1.4,0);
 const head=box(.8,.8,.8,0xffd54f,0,2.4,.2);
 const comb=box(.18,.35,.5,0xff2222,0,2.95,.2);
 const beak=new THREE.Mesh(new THREE.ConeGeometry(.16,.35,6),mat(0xff9800));beak.rotation.x=Math.PI/2;beak.position.set(0,2.4,.68);
 const eyeL=box(.1,.1,.05,0,-.2,2.5,.62),eyeR=box(.1,.1,.05,0,.2,2.5,.62);
 const legL=box(.16,.8,.16,0xff9800,-.3,.4,0),legR=box(.16,.8,.16,0xff9800,.3,.4,0);
 const wingL=box(.14,.6,.9,0xf5f5f5,-.6,1.5,0),wingR=box(.14,.6,.9,0xf5f5f5,.6,1.5,0);
 g.add(body,head,comb,beak,eyeL,eyeR,legL,legR,wingL,wingR);
 g.userData.parts=[body,head,comb,beak,eyeL,eyeR,legL,legR,wingL,wingR];
 return g;
}

function spawnBuyams(n){
 for(let i=0;i<n;i++){
  const mesh=makeBuyamMesh();
  const x=(Math.random()-.5)*160,z=(Math.random()-.5)*160;
  mesh.position.set(x,0,z);
  scene.add(mesh);
  const type=Math.random()<.3?"attacker":Math.random()<.5?"scared":"wander";
  const b={
   mesh,
   type,
   hp:100,
   dead:false,
   vy:0,
   dir:Math.random()*Math.PI*2,
   timer:Math.random()*2,
   speed:type==="attacker"?3.5:type==="scared"?4.5:2,
   hitFlash:0,
   ragdoll:false,
   rotSpeed:0
  };
  buyams.push(b);
 }
}

function hitBuyam(b,dmg){
 if(b.dead)return;
 b.hp-=dmg;
 b.hitFlash=1;
 // darah merah partikel
 for(let i=0;i<6;i++){
  const p=new THREE.Mesh(new THREE.SphereGeometry(.12,6,6),new THREE.MeshBasicMaterial({color:0xaa0000}));
  p.position.copy(b.mesh.position).add(new THREE.Vector3((Math.random()-.5)*.6,1.5+Math.random()*.8,(Math.random()-.5)*.6));
  const v=new THREE.Vector3((Math.random()-.5)*4,2+Math.random()*3,(Math.random()-.5)*4);
  scene.add(p);
  bloodParticles.push({mesh:p,v,life:1});
 }
 sfx(400,.05);
 if(b.hp<=0){
  killBuyam(b);
 }
}

function killBuyam(b){
 b.dead=true;b.ragdoll=true;
 playerState.money+=50;
 sfx(200,.2);
 // misi cek
 if(mission&&mission.type==="kill"){
  mission.progress++;
  if(mission.progress>=mission.target){
   playerState.money+=mission.reward;
   say("✅ Misi selesai! +$"+mission.reward);
   missionIndex++;
   setupMission();
  }
  updateMissionUI();
 }
 updateHUD();
 // ragdoll: bikin badan jatuh miring
 b.rotSpeed=(Math.random()-.5)*10;
 b.fallVx=(Math.random()-.5)*3;
 b.fallVz=(Math.random()-.5)*3;
 say("+$50 (Bunuh Buyam)");
}

function updateBuyams(dt){
 const now=performance.now();
 buyams.forEach(b=>{
  if(b.dead){
   // ragdoll jatuh
   if(b.mesh.position.y>0.4){
    b.mesh.position.y-=2*dt;
    b.mesh.rotation.x+=b.rotSpeed*dt;
    b.mesh.rotation.z+=b.rotSpeed*.5*dt;
    b.mesh.position.x+=b.fallVx*dt;
    b.mesh.position.z+=b.fallVz*dt;
   }else{
    b.mesh.position.y=0.4;
    b.mesh.rotation.x=Math.PI/2;
   }
   return;
  }
  // hit flash
  if(b.hitFlash>0){
   b.hitFlash-=dt*4;
   b.mesh.userData.parts.forEach(p=>{
    if(!p._origColor)p._origColor=p.material.color.getHex();
    p.material.color.setHex(b.hitFlash>0?0xff0000:p._origColor);
   });
  }
  // AI
  const dx=player.position.x-b.mesh.position.x;
  const dz=player.position.z-b.mesh.position.z;
  const dist=Math.hypot(dx,dz);
  b.timer-=dt;
  if(b.type==="scared"&&dist<18){
   // lari menjauh
   const ang=Math.atan2(-dx,-dz);
   b.mesh.position.x+=Math.sin(ang)*b.speed*dt;
   b.mesh.position.z+=Math.cos(ang)*b.speed*dt;
   b.mesh.rotation.y=ang;
  }else if(b.type==="attacker"&&dist<25){
   // kejar player
   if(dist>2){
    const ang=Math.atan2(dx,dz);
    b.mesh.position.x+=Math.sin(ang)*b.speed*dt;
    b.mesh.position.z+=Math.cos(ang)*b.speed*dt;
    b.mesh.rotation.y=ang;
   }else{
    // serang player
    if(b.timer<=0){
     playerState.hp-=5;
     b.timer=1;
     updateHUD();
     if(playerState.hp<=0)playerDie();
    }
   }
  }else{
   // jalan random
   if(b.timer<=0){
    b.dir=Math.random()*Math.PI*2;b.timer=2+Math.random()*3;
   }
   b.mesh.position.x+=Math.sin(b.dir)*b.speed*.4*dt;
   b.mesh.position.z+=Math.cos(b.dir)*b.speed*.4*dt;
   b.mesh.rotation.y=b.dir;
   // batas dunia
   if(Math.abs(b.mesh.position.x)>120)b.mesh.position.x*=.95;
   if(Math.abs(b.mesh.position.z)>120)b.mesh.position.z*=.95;
  }
 });
 // update darah
 bloodParticles.forEach((p,i)=>{
  p.life-=dt*2;
  p.v.y-=8*dt;
  p.mesh.position.addScaledVector(p.v,dt);
  if(p.life<=0){scene.remove(p.mesh);bloodParticles.splice(i,1);}
 });
}

function playerDie(){
 playerState.dead=true;
 say("💀 Kamu mati! Respawning...");
 setTimeout(()=>{
  playerState.hp=100;playerState.dead=false;
  player.position.set(0,0,0);
  updateHUD();
 },1500);
}

// ---------- KENDARAAN ----------
function makeCar(color,type){
 const g=new THREE.Group();
 const bodyW=type==="motor"?1:2.4;
 const bodyH=type==="motor"?.8:1;
 const bodyL=type==="motor"?2.2:4.2;
 const body=box(bodyW,bodyH,bodyL,color,0,.8,0);
 g.add(body);
 const wl=box(.5,.5,type==="motor"?.8:1,0x111111,-bodyW/2-.1,.4,-bodyL/2+.7);
 const wr=box(.5,.5,type==="motor"?.8:1,0x111111,bodyW/2+.1,.4,-bodyL/2+.7);
 const wl2=box(.5,.5,type==="motor"?.8:1,0x111111,-bodyW/2-.1,.4,bodyL/2-.7);
 const wr2=box(.5,.5,type==="motor"?.8:1,0x111111,bodyW/2+.1,.4,bodyL/2-.7);
 g.add(wl,wr,wl2,wr2);
 if(type!=="motor"){
  const roof=box(bodyW-.2,.6,bodyL-1,color,0,1.6,0);
  g.add(roof);
 }
 return g;
}

function spawnCars(n){
 const colors=[0xff3b30,0x007aff,0x34c759,0xffcc00,0xffffff,0x222222];
 for(let i=0;i<n;i++){
  const type=Math.random()<.4?"motor":"car";
  const mesh=makeCar(colors[i%colors.length],type);
  // spawn di jalan (grid 32)
  const idx=Math.floor(Math.random()*9)-4;
  const along=(Math.random()-.5)*200;
  if(Math.random()<.5)mesh.position.set(along,0,idx*32);
  else mesh.position.set(idx*32,0,along);
  mesh.rotation.y=Math.random()<.5?0:Math.PI/2;
  scene.add(mesh);
  cars.push({mesh,type,speed:0,occupied:false,vy:0});
 }
}

function toggleVehicle(){
 if(playerState.inCar){
  // keluar
  const car=playerState.inCar;
  player.position.set(car.mesh.position.x+2.5,0,car.mesh.position.z);
  car.occupied=false;playerState.inCar=null;
  player.visible=true;
  say("Keluar "+car.type);
  return;
 }
 // cari kendaraan terdekat
 let nearest=null,minD=4;
 cars.forEach(c=>{
  const d=Math.hypot(c.mesh.position.x-player.position.x,c.mesh.position.z-player.position.z);
  if(d<minD){minD=d;nearest=c;}
 });
 if(nearest){
  playerState.inCar=nearest;
  nearest.occupied=true;
  player.visible=false;
  say("Naik "+nearest.type+"! Tekan 🚀 gas");
 }
}

function updateCars(dt){
 cars.forEach(c=>{
  if(c.occupied){
   // kontrol kendaraan
   let accel=0;
   if(keys.w||keys.arrowup||joy.y<-.2)accel=1;
   if(keys.s||keys.arrowdown||joy.y>.2)accel=-.5;
   const maxSpeed=c.type==="motor"?18:14;
   const turbo=(keys.shift||false)?1.7:1;
   c.speed+=(accel*10*turbo)*dt;
   c.speed*=.96;
   if(c.speed>maxSpeed*turbo)c.speed=maxSpeed*turbo;
   if(c.speed<-6)c.speed=-6;
   // rotasi
   const turn=(keys.a||keys.arrowleft||joy.x<-.2?-1:keys.d||keys.arrowright||joy.x>.2?1:0);
   c.mesh.rotation.y+=turn*2*dt*(c.speed>.1?1:0);
   // gerak
   c.mesh.position.x-=Math.sin(c.mesh.rotation.y)*c.speed*dt;
   c.mesh.position.z-=Math.cos(c.mesh.rotation.y)*c.speed*dt;
   // lompat
   if((btnJump||keys[" "])&&c.mesh.position.y<=.01){
    c.vy=.32;sfx(500,.08);
   }
   c.vy=(c.vy||0)-.022;
   c.mesh.position.y+=c.vy;
   if(c.mesh.position.y<0){c.mesh.position.y=0;c.vy=0;}
   // sinkron player ke kendaraan (buat kamera)
   player.position.copy(c.mesh.position);
   yaw=c.mesh.rotation.y;
  }else{
   // kendaraan liar jalan lurus pelan (NPC motor)
   if(Math.random()<.02)c.speed=3+Math.random()*3;
   c.mesh.position.x-=Math.sin(c.mesh.rotation.y)*c.speed*dt;
   c.mesh.position.z-=Math.cos(c.mesh.rotation.y)*c.speed*dt;
   if(Math.abs(c.mesh.position.x)>140||Math.abs(c.mesh.position.z)>140){
    c.mesh.rotation.y+=Math.PI;
   }
  }
 });
                }
// ================== POTONGAN 4: MISI, TOKO SENJATA, MINIGAME ==================

// ---------- MISI ----------
const MISSIONS=[
 {type:"kill",title:"Bunuh 3 Buyam",target:3,progress:0,reward:150},
 {type:"kill",title:"Bunuh 5 Buyam",target:5,progress:0,reward:300},
 {type:"kill",title:"Bunuh 8 Buyam",target:8,progress:0,reward:500}
];

function setupMission(){
 if(missionIndex>=MISSIONS.length){
  mission=null;
  document.getElementById("missionTitle").textContent="Semua Misi Selesai!";
  document.getElementById("missionText").textContent="Terus bunuh Buyam buat uang.";
  return;
 }
 mission={...MISSIONS[missionIndex],progress:0};
 updateMissionUI();
}
function updateMissionUI(){
 if(!mission){return;}
 document.getElementById("missionTitle").textContent="🎯 "+mission.title;
 document.getElementById("missionText").textContent="Progress: "+mission.progress+"/"+mission.target+" · Hadiah: $"+mission.reward;
}

// ---------- TOKO SENJATA ----------
function openShop(){
 document.getElementById("shop").classList.remove("hide");
 document.getElementById("menu").classList.add("hide");
 const el=document.getElementById("shopList");
 el.innerHTML=GUN_KEYS.map(k=>{
  const g=GUNS[k];
  const owned=(playerState.gun===k);
  return `<div>
   <span><b>${k}</b> · DMG ${g.dmg}</span>
   <span>
    ${owned?'<span style="color:#4caf50">Dipakai</span>':`<button class="btn sm" onclick="buyGun('${k}')">$${g.price}</button>`}
   </span>
  </div>`;
 }).join("");
}
function buyGun(k){
 const g=GUNS[k];
 if(playerState.gun===k)return;
 if(playerState.money<g.price){say("Uang kurang!");return;}
 playerState.money-=g.price;
 playerState.gun=k;
 playerState.ammo=Infinity;
 updateHUD();
 openShop();
 say("Beli "+k+"!");
 sfx(800,.1);
}
function closeShop(){
 document.getElementById("shop").classList.add("hide");
}

// ---------- MINIGAME TEMBAK TARGET ----------
let miniActive=false,miniScore=0,miniTargets=[],miniTimer=null;
function openMinigame(){
 document.getElementById("mini").classList.remove("hide");
 document.getElementById("menu").classList.add("hide");
 document.getElementById("miniScore").textContent="Skor: 0";
 miniScore=0;miniActive=false;
 drawMini();
}
function closeMini(){
 document.getElementById("mini").classList.add("hide");
 miniActive=false;
 if(miniTimer)clearInterval(miniTimer);
}
function startMini(){
 miniScore=0;miniActive=true;
 miniTargets=[];
 const c=document.getElementById("minic"),x=c.getContext("2d");
 c.onpointerdown=e=>{
  if(!miniActive)return;
  const r=c.getBoundingClientRect();
  const mx=(e.clientX-r.left)*(c.width/r.width),my=(e.clientY-r.top)*(c.height/r.height);
  miniTargets.forEach((t,i)=>{
   if(Math.hypot(mx-t.x,my-t.y)<t.r){
    miniScore+=10;miniTargets.splice(i,1);sfx(900,.05);
   }
  });
 };
 if(miniTimer)clearInterval(miniTimer);
 miniTimer=setInterval(()=>{
  if(!miniActive)return;
  if(miniTargets.length<5)miniTargets.push({x:30+Math.random()*240,y:30+Math.random()*140,r:16+Math.random()*8});
  drawMini();
 },700);
 say("Tembak target sebanyak mungkin!");
}
function drawMini(){
 const c=document.getElementById("minic"),x=c.getContext("2d");
 x.fillStyle="#0b0d12";x.fillRect(0,0,c.width,c.height);
 miniTargets.forEach(t=>{
  x.beginPath();x.arc(t.x,t.y,t.r,0,7);
  x.fillStyle="#ff3b30";x.fill();
  x.beginPath();x.arc(t.x,t.y,t.r*.6,0,7);
  x.fillStyle="#fff";x.fill();
 });
 document.getElementById("miniScore").textContent="Skor: "+miniScore+" · Uang: $"+playerState.money;
}
// reward minigame tiap 100 skor
setInterval(()=>{
 if(miniActive&&miniScore>=100){
  miniScore-=100;playerState.money+=50;updateHUD();sfx(1200,.1);
  say("Minigame reward +$50!");
 }
},1000);

// ---------- INISIALISASI MISI ----------
// setupMission() dipanggil di startGame()
