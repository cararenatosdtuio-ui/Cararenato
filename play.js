import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
const $=s=>document.querySelector(s),params=new URLSearchParams(location.search),id=params.get('id');
const stage=$('#stage'),scene=new THREE.Scene();scene.background=new THREE.Color('#9bb8d4');scene.fog=new THREE.Fog('#9bb8d4',45,140);
const camera=new THREE.PerspectiveCamera(70,1,.1,300);camera.rotation.order='YXZ';camera.position.set(0,2,7);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;stage.append(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0x596070,2));const sun=new THREE.DirectionalLight(0xffffff,2);sun.position.set(8,16,8);sun.castShadow=true;scene.add(sun);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(300,300),new THREE.MeshStandardMaterial({color:'#5c7865'}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const controls=new PointerLockControls(camera,renderer.domElement);renderer.domElement.addEventListener('click',()=>{if(!matchMedia('(pointer: coarse)').matches&&!document.querySelector('#error').textContent)controls.lock()});let lookPointer=null,lastLookX=0,lastLookY=0;renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;lookPointer=e.pointerId;lastLookX=e.clientX;lastLookY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId)});renderer.domElement.addEventListener('pointermove',e=>{if(e.pointerId!==lookPointer)return;const dx=e.clientX-lastLookX,dy=e.clientY-lastLookY;lastLookX=e.clientX;lastLookY=e.clientY;camera.rotation.y-=dx*.006;camera.rotation.x=Math.max(-1.35,Math.min(1.35,camera.rotation.x-dy*.006))});const endLook=e=>{if(e.pointerId===lookPointer)lookPointer=null};renderer.domElement.addEventListener('pointerup',endLook);renderer.domElement.addEventListener('pointercancel',endLook);
const keys={},colliders=[];document.querySelectorAll('#mobileControls [data-key]').forEach(b=>{const key=b.dataset.key;const down=e=>{e.preventDefault();keys[key]=true};const up=e=>{e.preventDefault();keys[key]=false};b.addEventListener('pointerdown',down);['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,up))});window.addEventListener('keydown',e=>keys[e.code]=true);window.addEventListener('keyup',e=>keys[e.code]=false);
function geometry(type){return type==='sphere'?new THREE.SphereGeometry(.7,24,16):type==='cylinder'?new THREE.CylinderGeometry(.6,.6,1.4,20):type==='cone'?new THREE.ConeGeometry(.7,1.5,20):new THREE.BoxGeometry(1.4,1.4,1.4)}
function draw(project){$('#title').textContent=project.game?.title||project.title||project.name||'월드 플레이';for(const x of project.objects||[]){const mesh=new THREE.Mesh(geometry(x.type),new THREE.MeshStandardMaterial({color:x.color||'#8b72ff'}));mesh.position.fromArray(x.position||[0,1,0]);mesh.rotation.fromArray(x.rotation||[0,0,0]);mesh.scale.fromArray(x.scale||[1,1,1]);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);colliders.push(mesh)}}
async function load(){let project=JSON.parse(localStorage.getItem('cara-published-worlds')||'[]').find(p=>p.id===id)||JSON.parse(localStorage.getItem('cara-world-'+id)||'null');if(!project&&id){const api=(localStorage.getItem('cararenato-api-url')||location.origin).replace(/\/$/,'');if(api){try{const token=localStorage.getItem('cararenato-session-token');const response=await fetch(api+'/api/worlds/'+encodeURIComponent(id),{headers:token?{Authorization:'Bearer '+token}:{}});const data=await response.json();if(response.ok)project=data.world?.project||data.world;else throw new Error(data.error||'월드를 찾을 수 없습니다.')}catch(e){$('#error').textContent=e.message}}}if(project)draw(project);else{$('#title').textContent='월드를 찾을 수 없음';if(!$('#error').textContent)$('#error').textContent='이 브라우저에 저장된 월드가 없거나 서버에서 공개되지 않았습니다.'}}
load();
let multiplayerActive=false;const remotePlayers=new Map();const token=localStorage.getItem('cararenato-session-token');const apiBase=(localStorage.getItem('cararenato-api-url')||location.origin).replace(/\/$/,'');function badgeSuffix(role){role=String(role||'').toLowerCase();return role==='owner'?'':role==='developer'?'🛠️':role==='verified'?'✅':''}function makeRemotePlayer(name,role){const group=new THREE.Group();const mat=new THREE.MeshStandardMaterial({color:'#a78bfa'});const body=new THREE.Mesh(new THREE.BoxGeometry(.65,1,.35),mat);body.position.y=.95;const head=new THREE.Mesh(new THREE.BoxGeometry(.55,.55,.55),new THREE.MeshStandardMaterial({color:'#e7bd9e'}));head.position.y=1.72;group.add(body,head);const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle='rgba(8,10,18,.8)';ctx.fillRect(0,0,512,128);ctx.fillStyle='#ffffff';ctx.font='bold 48px sans-serif';ctx.textAlign='center';ctx.fillText((name+badgeSuffix(role)).slice(0,24),256,82);const texture=new THREE.CanvasTexture(canvas);const label=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true}));label.position.y=2.45;label.scale.set(2.4,.6,1);group.add(label);scene.add(group);return group}let currentPlayer=null;
function renderPlayerList(players){
 const box=document.querySelector('#playerList'),count=document.querySelector('#playerCount');if(!box)return;
 const rows=[...(currentPlayer?[{username:currentPlayer.username,role:currentPlayer.role,isSelf:true}]:[]),...(players||[])];
 if(count)count.textContent=String(rows.length);
 box.replaceChildren();
 for(const p of rows){
  const row=document.createElement('div');row.className='playerRow';
  const name=document.createElement('span');name.textContent=(p.username||'Player')+badgeSuffix(p.role);
  const label=document.createElement('small');label.textContent=p.isSelf?'나':'';
  row.append(name,label);box.append(row);
 }
 if(!rows.length){const empty=document.createElement('small');empty.textContent='현재 접속한 플레이어가 없습니다.';box.append(empty)}
}
function renderChatMessages(messages){
 const box=document.querySelector('#chatMessages');if(!box)return;
 const nearBottom=box.scrollHeight-box.scrollTop-box.clientHeight<48;
 const fragment=document.createDocumentFragment();
 for(const m of messages||[]){
  const line=document.createElement('div');line.className='chatLine';
  const name=document.createElement('strong');name.textContent=(m.username||'Player')+badgeSuffix(m.role)+':';
  const body=document.createElement('span');body.className='chatBody';body.textContent=' '+String(m.message||'');
  line.append(name,body);fragment.append(line);
 }
 box.replaceChildren(fragment);
 if(nearBottom)box.scrollTop=box.scrollHeight;
}
async function refreshChat(){
 if(!token||!id)return;
 try{const r=await fetch(apiBase+'/api/worlds/'+encodeURIComponent(id)+'/chat',{headers:{Authorization:'Bearer '+token}});if(!r.ok)return;const d=await r.json();renderChatMessages(d.messages||[])}catch{}
}
async function multiplayerTick(){
 if(!multiplayerActive||!token||!id)return;
 try{
  await fetch(apiBase+'/api/worlds/'+encodeURIComponent(id)+'/players',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({x:camera.position.x,y:camera.position.y,z:camera.position.z,yaw:camera.rotation.y})});
  const r=await fetch(apiBase+'/api/worlds/'+encodeURIComponent(id)+'/players',{headers:{Authorization:'Bearer '+token}});
  if(!r.ok)return;
  const d=await r.json(),seen=new Set(),online=d.players||[];
  for(const p of online){
   seen.add(p.user_id);let mesh=remotePlayers.get(p.user_id);
   if(!mesh){mesh=makeRemotePlayer(p.username,p.role);remotePlayers.set(p.user_id,mesh)}
   mesh.position.set(p.x,p.y-1.7,p.z);mesh.rotation.y=p.yaw;
  }
  for(const [uid,mesh] of remotePlayers){
   if(!seen.has(uid)){scene.remove(mesh);mesh.traverse(o=>{o.geometry?.dispose();if(o.material){o.material.map?.dispose();o.material.dispose()}});remotePlayers.delete(uid)}
  }
  renderPlayerList(online);
  await refreshChat();
 }catch{}
}
const chatForm=document.querySelector('#chatForm'),chatInput=document.querySelector('#chatInput');
if(chatForm)chatForm.addEventListener('submit',async e=>{
 e.preventDefault();const message=String(chatInput?.value||'').trim();if(!message)return;
 if(!token||!id){$('#chatMessages').textContent='로그인 후 채팅을 이용할 수 있습니다.';return}
 const submit=chatForm.querySelector('button');if(submit)submit.disabled=true;
 try{
  const r=await fetch(apiBase+'/api/worlds/'+encodeURIComponent(id)+'/chat',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({message})});
  const d=await r.json();if(!r.ok)throw new Error(d.error||'메시지를 보내지 못했습니다.');
  chatInput.value='';await refreshChat();
 }catch(err){$('#message').textContent=err.message}
 finally{if(submit)submit.disabled=false;chatInput?.focus()}
});
async function startMultiplayer(){
 if(!token||!id){
  renderPlayerList([]);
  const box=document.querySelector('#chatMessages');if(box)box.textContent='로그인하면 게임 채팅을 이용할 수 있습니다.';
  if(chatInput)chatInput.disabled=true;
  const submit=chatForm?.querySelector('button');if(submit)submit.disabled=true;
  return;
 }
 try{
  const meResponse=await fetch(apiBase+'/api/me',{headers:{Authorization:'Bearer '+token}});
  if(meResponse.ok){const meData=await meResponse.json();currentPlayer=meData.user||null}
  const r=await fetch(apiBase+'/api/worlds/'+encodeURIComponent(id),{headers:{Authorization:'Bearer '+token}});
  if(!r.ok)return;
  multiplayerActive=true;multiplayerTick();const heartbeat=setInterval(multiplayerTick,1200);
  window.addEventListener('beforeunload',()=>{clearInterval(heartbeat);fetch(apiBase+'/api/worlds/'+encodeURIComponent(id)+'/players',{method:'DELETE',headers:{Authorization:'Bearer '+token},keepalive:true}).catch(()=>{})},{once:true});
  $('#message').textContent='온라인 멀티플레이 연결됨 · WASD 이동 · 마우스 시점 · Space 점프';
 }catch{}
}
startMultiplayer();
$('#message').textContent='화면 클릭 후 WASD 이동 · 마우스 시점 조작 · Space 점프 · ESC 마우스 해제';
function resize(){const w=Math.max(stage.clientWidth,1),h=Math.max(stage.clientHeight,1);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h)}new ResizeObserver(resize).observe(stage);resize();
let velocityY=0,onGround=true;const clock=new THREE.Clock();function blocked(){const px=camera.position.x,pz=camera.position.z,feet=camera.position.y-1.7,head=camera.position.y;for(const mesh of colliders){const b=new THREE.Box3().setFromObject(mesh);if(px+.34>b.min.x&&px-.34<b.max.x&&pz+.34>b.min.z&&pz-.34<b.max.z&&head>b.min.y&&feet<b.max.y)return true}return false}function safeMove(fn,amount){const before=camera.position.clone();fn(amount);if(blocked()){camera.position.x=before.x;camera.position.z=before.z}}function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);if(controls.isLocked||matchMedia('(pointer: coarse)').matches){const speed=8*dt;if(keys.KeyW)safeMove(v=>controls.moveForward(v),speed);if(keys.KeyS)safeMove(v=>controls.moveForward(v),-speed);if(keys.KeyA)safeMove(v=>controls.moveRight(v),-speed);if(keys.KeyD)safeMove(v=>controls.moveRight(v),speed);if(keys.Space&&onGround){velocityY=8;onGround=false}velocityY-=20*dt;camera.position.y+=velocityY*dt;if(camera.position.y<1.7){camera.position.y=1.7;velocityY=0;onGround=true}if(blocked()&&velocityY>0){camera.position.y-=velocityY*dt;velocityY=0}}renderer.render(scene,camera)}animate();