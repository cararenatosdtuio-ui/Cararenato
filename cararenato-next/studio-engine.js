import * as THREE from "https://esm.sh/three@0.170.0";
export async function createStudio(canvas, callbacks={}){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8));
  renderer.setSize(canvas.clientWidth||800,canvas.clientHeight||500,false);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x8b9bad);scene.fog=new THREE.Fog(0x8b9bad,70,160);
  const camera=new THREE.PerspectiveCamera(48,1,.1,500);let orbit={theta:Math.PI/4,phi:1.05,radius:27,target:new THREE.Vector3(0,1,0)};
  scene.add(new THREE.HemisphereLight(0xe6f2ff,0x536071,2.1));
  const sun=new THREE.DirectionalLight(0xffffff,2.4);sun.position.set(-25,45,28);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-50;sun.shadow.camera.right=50;sun.shadow.camera.top=50;sun.shadow.camera.bottom=-50;scene.add(sun);
  const base=new THREE.Mesh(new THREE.BoxGeometry(42,.5,42),new THREE.MeshStandardMaterial({color:0x477c58,roughness:.95}));base.position.y=-.25;base.receiveShadow=true;scene.add(base);
  const grid=new THREE.GridHelper(42,42,0x566b7a,0x718291);grid.position.y=.012;scene.add(grid);
  const axis=new THREE.AxesHelper(3);axis.position.set(-19.5,.04,-19.5);scene.add(axis);
  const root=new THREE.Group();scene.add(root);
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
  let objects=[],selectedId=null,mode="select",dragging=false,moved=false,last={x:0,y:0},alive=true,history=[],future=[],suppressHistory=false;
  const material=color=>new THREE.MeshStandardMaterial({color:new THREE.Color(color),roughness:.72});
  const emitStatus=t=>callbacks.onStatus?.(t);
  function makeGeometry(type){if(type==="sphere")return new THREE.SphereGeometry(.8,24,16);if(type==="cylinder")return new THREE.CylinderGeometry(.65,.65,1.4,24);if(type==="wedge")return new THREE.ConeGeometry(1,1.6,4);if(type==="spawn")return new THREE.CylinderGeometry(1.7,1.7,.12,32);if(type==="light")return new THREE.SphereGeometry(.23,12,8);return new THREE.BoxGeometry(1.6,1.2,1.6)}
  function makeEntry(type,data={}){const id=data.id||("part-"+Math.random().toString(36).slice(2,9));const color=data.color|| (type==="spawn"?"#68b8ff":type==="light"?"#fff0aa":"#a1a8b5");const mesh=new THREE.Mesh(makeGeometry(type),material(color));mesh.castShadow=true;mesh.receiveShadow=true;mesh.position.set(data.position?.x??0,data.position?.y??(type==="spawn"?.08:.65),data.position?.z??0);mesh.rotation.set(data.rotation?.x??0,data.rotation?.y??0,data.rotation?.z??0);mesh.scale.set(data.scale?.x??1,data.scale?.y??1,data.scale?.z??1);mesh.userData.entryId=id;if(type==="light"){const lamp=new THREE.PointLight(color,2,8);mesh.add(lamp)}root.add(mesh);const entry={id,type,name:data.name||({block:"Part",sphere:"Sphere",cylinder:"Cylinder",wedge:"Wedge",spawn:"SpawnLocation",light:"PointLight"}[type]||"Part"),color,mesh};objects.push(entry);return entry}
  function snap(){if(suppressHistory)return;history.push(serialize());if(history.length>40)history.shift();future=[]}
  function serialize(){return {schema:"cararenato-world-v1",name:"My First World",objects:objects.map(o=>({id:o.id,type:o.type,name:o.name,color:o.color,position:{x:+o.mesh.position.x.toFixed(2),y:+o.mesh.position.y.toFixed(2),z:+o.mesh.position.z.toFixed(2)},rotation:{x:+o.mesh.rotation.x.toFixed(2),y:+o.mesh.rotation.y.toFixed(2),z:+o.mesh.rotation.z.toFixed(2)},scale:{x:+o.mesh.scale.x.toFixed(2),y:+o.mesh.scale.y.toFixed(2),z:+o.mesh.scale.z.toFixed(2)}}))}}
  function find(id){return objects.find(o=>o.id===id)}
  function selection(){const o=find(selectedId);if(!o)return null;return {id:o.id,type:o.type,name:o.name,color:o.color,position:{x:+o.mesh.position.x.toFixed(2),y:+o.mesh.position.y.toFixed(2),z:+o.mesh.position.z.toFixed(2)},scale:{x:+o.mesh.scale.x.toFixed(2),y:+o.mesh.scale.y.toFixed(2),z:+o.mesh.scale.z.toFixed(2)}}}
  function refresh(){callbacks.onTree?.(objects.map(o=>({id:o.id,name:o.name,selected:o.id===selectedId})));callbacks.onSelection?.(selection());$("#studioDummy");}
  function selectObject(id){selectedId=find(id)?id:null;refresh()}
  function addObject(type){snap();const entry=makeEntry(type);selectObject(entry.id);emitStatus(entry.name+" 추가됨")}
  function deleteSelected(){if(!selectedId)return;snap();const o=find(selectedId);root.remove(o.mesh);o.mesh.geometry.dispose();if(Array.isArray(o.mesh.material))o.mesh.material.forEach(m=>m.dispose());else o.mesh.material.dispose();objects=objects.filter(x=>x.id!==selectedId);selectedId=null;refresh();emitStatus("오브젝트 삭제됨")}
  function updateSelected(patch){const o=find(selectedId);if(!o)return;snap();if(patch.name)o.name=patch.name;if(patch.color){o.color=patch.color;o.mesh.material.color.set(patch.color)}if(patch.position)for(const k of ["x","y","z"])if(patch.position[k]!==undefined)o.mesh.position[k]=patch.position[k];if(patch.scale)for(const k of ["x","y","z"])if(patch.scale[k]!==undefined)o.mesh.scale[k]=patch.scale[k];refresh()}
  function restore(data){suppressHistory=true;for(const o of objects){root.remove(o.mesh);o.mesh.geometry.dispose();o.mesh.material.dispose()}objects=[];for(const x of data.objects||[])makeEntry(x.type,x);selectedId=null;suppressHistory=false;refresh()}
  function undo(){if(!history.length)return;future.push(serialize());const state=history.pop();restore(state);emitStatus("실행 취소")}
  function redo(){if(!future.length)return;history.push(serialize());const state=future.pop();restore(state);emitStatus("다시 실행")}
  function setMode(m){mode=m;emitStatus("도구: "+({select:"선택",move:"이동",rotate:"회전",scale:"크기"}[m]||m))}
  const toPointer=e=>{const rect=canvas.getBoundingClientRect();pointer.x=((e.clientX-rect.left)/rect.width)*2-1;pointer.y=-((e.clientY-rect.top)/rect.height)*2+1};
  canvas.addEventListener("pointerdown",e=>{dragging=true;moved=false;last={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener("pointermove",e=>{if(!dragging)return;const dx=e.clientX-last.x,dy=e.clientY-last.y;if(Math.abs(dx)+Math.abs(dy)>2)moved=true;if(moved){orbit.theta-=dx*.006;orbit.phi=Math.max(.16,Math.min(1.48,orbit.phi+dy*.005))}last={x:e.clientX,y:e.clientY}});
  canvas.addEventListener("pointerup",e=>{dragging=false;if(moved)return;toPointer(e);raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(root.children,false);selectObject(hits.length?hits[0].object.userData.entryId:null)});
  canvas.addEventListener("wheel",e=>{e.preventDefault();orbit.radius=Math.max(6,Math.min(85,orbit.radius+e.deltaY*.025))},{passive:false});
  window.addEventListener("keydown",e=>{if(["INPUT","TEXTAREA"].includes(document.activeElement?.tagName))return;if(e.key==="Delete"||e.key==="Backspace")deleteSelected();if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){e.preventDefault();undo()}});
  const resize=()=>{const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};const observer=new ResizeObserver(resize);observer.observe(canvas);
  const saved=JSON.parse(localStorage.getItem("cararenato_studio_draft")||"null");if(saved?.objects?.length)restore(saved);else{makeEntry("block",{name:"Welcome Block",color:"#b4bbc7",position:{x:0,y:.65,z:0}});makeEntry("spawn",{name:"SpawnLocation",color:"#62b8ff",position:{x:0,y:.1,z:5}});refresh()}
  let raf=0;function loop(){if(!alive)return;raf=requestAnimationFrame(loop);const {theta,phi,radius,target}=orbit;camera.position.set(target.x+radius*Math.sin(phi)*Math.sin(theta),target.y+radius*Math.cos(phi),target.z+radius*Math.sin(phi)*Math.cos(theta));camera.lookAt(target);renderer.render(scene,camera)}loop();
  return {addObject,selectObject,setMode,updateSelected,deleteSelected,undo,redo,serialize,dispose(){alive=false;cancelAnimationFrame(raf);observer.disconnect();renderer.dispose();window.removeEventListener("keydown",()=>{})}};
}