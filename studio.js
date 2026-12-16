import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

const $ = (q) => document.querySelector(q);
const stage = $('#stage');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#0d111b');
scene.fog = new THREE.Fog('#0d111b', 35, 100);
const camera = new THREE.PerspectiveCamera(55, 1, .1, 200);
camera.position.set(12, 10, 14);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.appendChild(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
const transform = new TransformControls(camera, renderer.domElement);
scene.add(transform);
transform.addEventListener('dragging-changed', e => { controls.enabled = !e.value && !preview; if(!e.value)commitHistory(); });
transform.addEventListener('objectChange', () => { if (selected) { ['x','y','z'].forEach((k,i)=>{ $('#p'+k).value=selected.position.getComponent(i).toFixed(2); $('#s'+k).value=selected.scale.getComponent(i).toFixed(2); $('#r'+k).value=THREE.MathUtils.radToDeg(selected.rotation.getComponent(i)).toFixed(1); }); } });
controls.enableDamping = true;
controls.target.set(0, 1, 0);
scene.add(new THREE.HemisphereLight(0xcbd7ff, 0x252033, 2));
const sun = new THREE.DirectionalLight(0xffffff, 2.5);
sun.position.set(8, 16, 10); sun.castShadow = true; scene.add(sun);
const grid = new THREE.GridHelper(60, 60, 0x6753a8, 0x30394c); scene.add(grid);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(60,60), new THREE.MeshStandardMaterial({color:0x151b27,roughness:1}));
ground.rotation.x = -Math.PI/2; ground.position.y = -.03; ground.receiveShadow = true; scene.add(ground);
const objects = [];
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let selected = null, gridOn = true, preview = false, tool = 'select';
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),1900);}
function geometry(type){
 if(type==='sphere') return new THREE.SphereGeometry(.7,32,20);
 if(type==='cylinder') return new THREE.CylinderGeometry(.6,.6,1.4,24);
 if(type==='cone') return new THREE.ConeGeometry(.7,1.5,24);
 return new THREE.BoxGeometry(1.4,1.4,1.4);
}
function select(mesh){
 selected=mesh; if(mesh && tool!=='select') transform.attach(mesh); else transform.detach(); $('#noSelection').hidden=!!mesh; $('#properties').hidden=!mesh;
 if(mesh){
  $('#objectName').value=mesh.userData.name;
  $('#objectColor').value='#'+mesh.material.color.getHexString();
  ['x','y','z'].forEach((k,i)=>{$('#p'+k).value=mesh.position.getComponent(i).toFixed(1);$('#s'+k).value=mesh.scale.getComponent(i).toFixed(1);$('#r'+k).value=THREE.MathUtils.radToDeg(mesh.rotation.getComponent(i)).toFixed(1);});
 }
 renderList();
}
function renderList(){
 const root=$('#objects'); root.replaceChildren();
 if(!objects.length){root.innerHTML='<div class="empty">아직 오브젝트가 없습니다.<br>파트를 추가해 보세요.</div>';return;}
 objects.forEach(o=>{const b=document.createElement('button');b.className='object-row'+(o===selected?' active':'');b.textContent='◆ '+o.userData.name;b.onclick=()=>select(o);root.append(b);});
}
function add(type='box'){
 const mesh=new THREE.Mesh(geometry(type),new THREE.MeshStandardMaterial({color:'#8b72ff',roughness:.55,metalness:.08}));
 mesh.position.set((Math.random()-.5)*3,.8,(Math.random()-.5)*3);
 mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData={name:type[0].toUpperCase()+type.slice(1)+' '+(objects.length+1),type};
 scene.add(mesh);objects.push(mesh);select(mesh);commitHistory();toast('오브젝트를 추가했습니다.');
}
function projectData(){return {format:'cararenato-world',version:1,name:$('#projectName').value||'Untitled World',objects:objects.map(o=>({name:o.userData.name,type:o.userData.type,position:o.position.toArray(),rotation:o.rotation.toArray(),scale:o.scale.toArray(),color:'#'+o.material.color.getHexString()}))};}
let history=[],historyIndex=-1,restoring=false;
function updateHistoryButtons(){ $('#undo').disabled=historyIndex<=0; $('#redo').disabled=historyIndex<0||historyIndex>=history.length-1; }
function commitHistory(){
 if(restoring)return;
 const snapshot=JSON.stringify(projectData());
 if(history[historyIndex]===snapshot){updateHistoryButtons();return;}
 history=history.slice(0,historyIndex+1);history.push(snapshot);
 if(history.length>50)history.shift();
 historyIndex=history.length-1;
 localStorage.setItem('cararenato-world-draft',snapshot);
 const status=$('#projectStatus');if(status)status.textContent='자동 저장됨';
 updateHistoryButtons();
}
function restoreHistory(index){
 if(index<0||index>=history.length)return;
 restoring=true;
 loadProject(JSON.parse(history[index]));
 restoring=false;historyIndex=index;
 const status=$('#projectStatus');if(status)status.textContent='이전 편집 상태';
 updateHistoryButtons();
}
function duplicateSelected(){
 if(!selected)return toast('먼저 복제할 오브젝트를 선택하세요.');
 const copy=selected.clone();copy.material=selected.material.clone();
 copy.position.x+=1.5;copy.userData={...selected.userData,name:(selected.userData.name||'Part')+' Copy'};
 scene.add(copy);objects.push(copy);select(copy);commitHistory();toast('오브젝트를 복제했습니다.');
}
function loadProject(d){
 if(!d||d.format!=='cararenato-world'||!Array.isArray(d.objects)) throw new Error('invalid project');
 objects.splice(0).forEach(o=>scene.remove(o)); $('#projectName').value=d.name||'Imported World';
 d.objects.forEach(x=>{const type=['box','sphere','cylinder','cone'].includes(x.type)?x.type:'box';const m=new THREE.Mesh(geometry(type),new THREE.MeshStandardMaterial({color:x.color||'#8b72ff'}));m.userData={name:x.name||'Part',type};m.position.fromArray(x.position||[0,1,0]);m.rotation.fromArray(x.rotation||[0,0,0]);m.scale.fromArray(x.scale||[1,1,1]);m.castShadow=true;m.receiveShadow=true;scene.add(m);objects.push(m);});
 select(null);renderList();
}
function download(obj,name){const blob=new Blob([JSON.stringify(obj,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function safeSlug(s){return String(s).toLowerCase().replace(/[^a-z0-9가-힣]+/g,'-').replace(/^-|-$/g,'')||'world';}
async function publish(){
 const d=projectData();const title=$('#gameTitle').value.trim()||d.name;const id='world-'+Date.now().toString(36);
 d.id=id;d.game={title,description:$('#gameDescription').value.trim(),updatedAt:new Date().toISOString()};
 const projects=JSON.parse(localStorage.getItem('cara-published-worlds')||'[]');
 const games=JSON.parse(localStorage.getItem('cara-games')||'[]');
 const api=(localStorage.getItem('cararenato-api-url')||location.origin).replace(/\/$/,'');
 const token=localStorage.getItem('cararenato-session-token');
 let onlineId=null;
 if(api&&token){
  try{const response=await fetch(api+'/api/worlds',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({title,description:d.game.description,project:d,visibility:'public'})});const result=await response.json();if(!response.ok)throw new Error(result.error||'게시 실패');onlineId=result.id;}
  catch(error){toast('온라인 게시 실패: '+error.message);return;}
 }
 if(onlineId)d.onlineId=onlineId;projects.unshift(d);localStorage.setItem('cara-published-worlds',JSON.stringify(projects.slice(0,50)));
 games.unshift({id,name:title,description:d.game.description,updatedAt:d.game.updatedAt,onlineId});
 localStorage.setItem('cara-games',JSON.stringify(games.slice(0,50)));
 localStorage.setItem('cara-world-'+id,JSON.stringify(d));
 download(d,safeSlug(title)+'.cararenato.json');
 $('#publishModal').classList.remove('open');toast(onlineId?'온라인 게임 서버에 게시했습니다.':'로컬 게시 초안을 저장했습니다. 실제 공개는 계정/API 연결이 필요합니다.');
}
function resize(){const w=Math.max(stage.clientWidth,1),h=Math.max(stage.clientHeight,1);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}
new ResizeObserver(resize).observe(stage);resize();
$('#addPart').onclick=()=>add();
document.querySelectorAll('[data-shape]').forEach(b=>b.onclick=()=>add(b.dataset.shape));
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{tool=b.dataset.tool;document.querySelectorAll('[data-tool]').forEach(x=>x.classList.toggle('active',x===b));if(tool==='select')transform.detach();else if(selected){transform.attach(selected);transform.setMode(tool==='rotate'?'rotate':'translate');}toast(tool==='move'?'이동 기즈모를 활성화했습니다.':tool==='rotate'?'회전 기즈모를 활성화했습니다.':'선택 모드');});
renderer.domElement.addEventListener('pointerdown',e=>{if(transform.dragging)return;const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));raycaster.setFromCamera(pointer,camera);select(raycaster.intersectObjects(objects)[0]?.object||null);});
$('#objectName').onchange=e=>{if(selected){selected.userData.name=e.target.value||'Part';renderList();commitHistory();}};
$('#objectColor').onchange=e=>{if(selected){selected.material.color.set(e.target.value);commitHistory();}};
['x','y','z'].forEach((k,i)=>{$('#p'+k).onchange=e=>{if(selected){selected.position.setComponent(i,Number(e.target.value)||0);commitHistory();}};$('#s'+k).onchange=e=>{if(selected){selected.scale.setComponent(i,Math.max(.1,Number(e.target.value)||1));commitHistory();}};$('#r'+k).onchange=e=>{if(selected){selected.rotation.setComponent(i,THREE.MathUtils.degToRad(Number(e.target.value)||0));commitHistory();}};});
$('#delete').onclick=()=>{if(!selected)return;scene.remove(selected);objects.splice(objects.indexOf(selected),1);select(null);commitHistory();toast('오브젝트를 삭제했습니다.');};
$('#save').onclick=()=>{localStorage.setItem('cararenato-world-draft',JSON.stringify(projectData()));$('#projectStatus').textContent='저장 완료';toast('이 브라우저에 프로젝트를 저장했습니다.');};
$('#export').onclick=()=>download(projectData(),safeSlug($('#projectName').value)+'.cararenato.json');
$('#import').onclick=()=>$('#importFile').click();
$('#importFile').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{loadProject(JSON.parse(await file.text()));localStorage.setItem('cararenato-world-draft',JSON.stringify(projectData()));toast('프로젝트를 불러왔습니다.');}catch{toast('올바른 Cararenato 프로젝트 파일이 아닙니다.');}e.target.value='';};
$('#publish').onclick=()=>$('#publishModal').classList.add('open');
$('#closeModal').onclick=()=>$('#publishModal').classList.remove('open');
$('#publishExport').onclick=publish;
$('#duplicate').onclick=duplicateSelected;
$('#undo').onclick=()=>restoreHistory(historyIndex-1);
$('#redo').onclick=()=>restoreHistory(historyIndex+1);
$('#home').onclick=()=>{camera.position.set(12,10,14);controls.target.set(0,1,0);controls.update();};
$('#gridToggle').onclick=()=>{gridOn=!gridOn;grid.visible=gridOn;};
$('#play').onclick=()=>{preview=!preview;transform.detach();controls.enabled=!preview;$('#play').textContent=preview?'■ 편집으로 돌아가기':'▶ 미리보기';toast(preview?'장면 미리보기 모드':'편집 모드');};
window.addEventListener('keydown',e=>{const typing=['INPUT','TEXTAREA'].includes(e.target?.tagName);if(!typing&&e.ctrlKey&&e.key.toLowerCase()==='d'){e.preventDefault();duplicateSelected();}if(!typing&&e.ctrlKey&&e.key.toLowerCase()==='z'){e.preventDefault();restoreHistory(historyIndex-1);}if(!typing&&e.ctrlKey&&e.key.toLowerCase()==='y'){e.preventDefault();restoreHistory(historyIndex+1);}if(e.key==='Delete'&&selected&&!typing)$('#delete').click();if(e.key==='Escape'&&preview){preview=false;controls.enabled=true;$('#play').textContent='▶ 미리보기';if(selected&&tool!=='select'){transform.attach(selected);transform.setMode(tool==='rotate'?'rotate':'translate');}}});
try{const saved=localStorage.getItem('cararenato-world-draft');if(saved)loadProject(JSON.parse(saved));else{add('box');add('sphere');add('cylinder');}}catch{add('box');}
history=[];historyIndex=-1;commitHistory();
function animate(){requestAnimationFrame(animate);controls.update();renderer.render(scene,camera);}animate();
