import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
const params=new URLSearchParams(location.search),id=params.get('id');
const projects=JSON.parse(localStorage.getItem('cara-published-worlds')||'[]');
const project=projects.find(p=>p.id===id)||JSON.parse(localStorage.getItem('cara-world-'+id)||'null');
const stage=document.querySelector('#stage'),scene=new THREE.Scene();scene.background=new THREE.Color('#9bb8d4');scene.fog=new THREE.Fog('#9bb8d4',35,100);
const camera=new THREE.PerspectiveCamera(70,1,.1,200);camera.position.set(0,2,7);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;stage.append(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0x596070,2));const sun=new THREE.DirectionalLight(0xffffff,2);sun.position.set(8,16,8);sun.castShadow=true;scene.add(sun);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:'#5c7865'}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const controls=new PointerLockControls(camera,renderer.domElement);renderer.domElement.addEventListener('click',()=>controls.lock());
const keys={};window.addEventListener('keydown',e=>keys[e.code]=true);window.addEventListener('keyup',e=>keys[e.code]=false);
if(project){document.querySelector('#title').textContent=project.game?.title||project.name||'월드 플레이';for(const x of project.objects||[]){const type=x.type;let geo=type==='sphere'?new THREE.SphereGeometry(.7,24,16):type==='cylinder'?new THREE.CylinderGeometry(.6,.6,1.4,20):type==='cone'?new THREE.ConeGeometry(.7,1.5,20):new THREE.BoxGeometry(1.4,1.4,1.4);const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:x.color||'#8b72ff'}));mesh.position.fromArray(x.position||[0,1,0]);mesh.rotation.fromArray(x.rotation||[0,0,0]);mesh.scale.fromArray(x.scale||[1,1,1]);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);}}else{document.querySelector('#title').textContent='월드를 찾을 수 없음';document.querySelector('#message').textContent='게시한 월드가 이 브라우저에 없습니다. Studio에서 다시 게시해 주세요.';}
document.querySelector('#message').textContent='화면 클릭 후 WASD로 이동 · 마우스로 시점 조작 · ESC로 마우스 해제';
function resize(){const w=stage.clientWidth,h=stage.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}new ResizeObserver(resize).observe(stage);resize();
const clock=new THREE.Clock();function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);if(controls.isLocked){const speed=7*dt;if(keys.KeyW)controls.moveForward(speed);if(keys.KeyS)controls.moveForward(-speed);if(keys.KeyA)controls.moveRight(-speed);if(keys.KeyD)controls.moveRight(speed);if(keys.Space)camera.position.y+=speed;if(keys.ShiftLeft)camera.position.y-=speed;camera.position.y=Math.max(1.2,camera.position.y);}renderer.render(scene,camera);}animate();