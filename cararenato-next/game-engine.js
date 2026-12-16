import * as THREE from "https://esm.sh/three@0.170.0";
export async function startWorld(canvas,game){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
  renderer.shadowMap.enabled=true;
  renderer.setClearColor(0x10182a,1);
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x10182a);scene.fog=new THREE.Fog(0x10182a,28,95);
  const camera=new THREE.PerspectiveCamera(62,canvas.clientWidth/canvas.clientHeight,.1,180);
  camera.position.set(0,6,12);
  scene.add(new THREE.HemisphereLight(0xbfd8ff,0x344057,2.0));
  const sun=new THREE.DirectionalLight(0xffffff,2.2);sun.position.set(-8,15,8);sun.castShadow=true;scene.add(sun);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(180,180),new THREE.MeshStandardMaterial({color:0x263b4b,roughness:.92}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  const grid=new THREE.GridHelper(180,90,0x526d88,0x3a5268);grid.position.y=.015;scene.add(grid);
  const mat=(color)=>new THREE.MeshStandardMaterial({color,roughness:.7});
  const colors=[0x7657dc,0x5b9ee8,0x72cba3,0xe1ae64,0xc37fa9];
  for(let i=0;i<28;i++){const h=1+Math.random()*5;const box=new THREE.Mesh(new THREE.BoxGeometry(1.5,h,1.5),mat(colors[i%colors.length]));box.position.set((Math.random()-.5)*55,h/2,(Math.random()-.5)*55);box.castShadow=true;box.receiveShadow=true;scene.add(box)}
  const platform=new THREE.Mesh(new THREE.CylinderGeometry(5,5,.6,48),mat(0x7960cf));platform.position.y=.3;platform.receiveShadow=true;platform.castShadow=true;scene.add(platform);
  const avatar=new THREE.Group();scene.add(avatar);
  function block(w,h,d,color,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;avatar.add(m);return m}
  const body=block(1.1,1.45,.58,0x7657dc,0,1.55,0);block(.8,.8,.8,0xf0c5a0,0,2.72,0);block(.46,.9,.48,0x4b5266,-.38,.45,0);block(.46,.9,.48,0x4b5266,.38,.45,0);block(.35,1.05,.4,0x8b9be0,-.76,1.65,0);block(.35,1.05,.4,0x8b9be0,.76,1.65,0);
  const eyeMat=mat(0x25243b);for(const x of [-.17,.17]){const eye=new THREE.Mesh(new THREE.BoxGeometry(.07,.07,.035),eyeMat);eye.position.set(x,2.8,.414);avatar.add(eye)}
  const p1=new THREE.Mesh(new THREE.TorusGeometry(7,.08,8,80),mat(0x99a4ff));p1.rotation.x=Math.PI/2;p1.position.y=.12;scene.add(p1);
  const keys={};let yaw=0,pitch=.25,velocity=0,onGround=true,drag=false,lastX=0,lastY=0;
  window.addEventListener("keydown",e=>{keys[e.code]=true;if(["Space","ArrowUp","ArrowDown"].includes(e.code))e.preventDefault()});
  window.addEventListener("keyup",e=>keys[e.code]=false);
  canvas.addEventListener("pointerdown",e=>{drag=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener("pointerup",()=>drag=false);
  canvas.addEventListener("pointermove",e=>{if(!drag)return;yaw-=(e.clientX-lastX)*.006;pitch=Math.max(-.05,Math.min(.8,pitch+(e.clientY-lastY)*.004));lastX=e.clientX;lastY=e.clientY});
  const resize=()=>{const w=canvas.clientWidth||1,h=canvas.clientHeight||1;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};const observer=new ResizeObserver(resize);observer.observe(canvas);
  let alive=true;const loop=()=>{if(!alive)return;requestAnimationFrame(loop);const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);const side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);const direction=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));const right=new THREE.Vector3(direction.z,0,-direction.x);avatar.position.addScaledVector(direction,-forward*.12);avatar.position.addScaledVector(right,side*.12);if(keys.Space&&onGround){velocity=.24;onGround=false}velocity-=.012;avatar.position.y+=velocity;if(avatar.position.y<0){avatar.position.y=0;velocity=0;onGround=true}avatar.rotation.y=yaw;const offset=new THREE.Vector3(Math.sin(yaw)*10,4.5+pitch*3,Math.cos(yaw)*10);camera.position.lerp(avatar.position.clone().add(offset),.09);camera.lookAt(avatar.position.x,avatar.position.y+1.2,avatar.position.z);body.position.y=1.55+Math.sin(Date.now()*.004)*.025;renderer.render(scene,camera)};loop();
  return {stop(){alive=false;observer.disconnect();renderer.dispose()}};
}