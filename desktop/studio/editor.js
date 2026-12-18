import {studioRig} from "./rigs.mjs";
import {rigKind,rigNames} from "./project.mjs";
import { createAutosave } from "./autosave.mjs";
import { studioCloud } from "./cloud.js";
import { itemWorkshop } from "./items.js";
import { walkways } from "../../public/world.js";
import * as T from "../../public/three.js";
import { renderer } from "../../public/software.js";
import { kit, character } from "../../public/rig.js";
import { OrbitControls } from "./OrbitControls.js";
import { TransformControls } from "./TransformControls.js";
import { repeatDeck, part, sizes, script, parse, legacy } from "./project.mjs";
const $ = (id) => document.getElementById(id),
  on = (id, fn) => ($(id).onclick = fn);
const V = T.Vector3,
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(52, 1, 0.05, 600),
  R = renderer(),
  canvas = R.domElement,
  k = kit();
$("view").append(canvas);
canvas.tabIndex = 0;
R.setPixelRatio(Math.min(devicePixelRatio, 1.5));
new ResizeObserver(() => {
  let w = $("view").clientWidth,
    h = $("view").clientHeight;
  if (w && h) {
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    R.setSize(w, h);
  }
}).observe($("view"));
scene.fog = new T.Fog("#70839a", 150, 480);
const sun = new T.DirectionalLight(0xfff6df, 2.3),
  ambient = new T.HemisphereLight(0xffffff, 0xabb9f5, 1.52);
sun.position.set(7, 14, 5);
scene.add(sun, ambient);
let night = false;
function sky() {
  canvas.style.background = night
    ? "linear-gradient(#10182b,#34405a)"
    : "linear-gradient(#54768e,#c6d6df 76%,#9fb0be)";
  ambient.intensity = night ? 0.44 : 1.52;
  sun.intensity = night ? 0.8 : 2.3;
  scene.fog.color.set(night ? "#34405a" : "#aebdca");
}
sky();
on("sky", () => {
  night = !night;
  sky();
});
const orbit = new OrbitControls(cam, canvas),
  tool = new TransformControls(cam, canvas);
orbit.mouseButtons = { LEFT: null, MIDDLE: T.MOUSE.PAN, RIGHT: T.MOUSE.ROTATE };
orbit.maxPolarAngle = Math.PI * 0.96;
orbit.maxDistance = 235;
orbit.minDistance = 1;
function home() {
  cam.position.set(13, 12, 17);
  orbit.target.set(0, 1, -2);
  orbit.update();
}
home();
on("reset", home);
scene.add(tool);
tool.setSize(0.88);
const grid = new T.GridHelper(120, 120, 0x52a4ff, 0x657689);
grid.position.y = 0.012;
scene.add(grid);
if (R.software) {
  const lines = k.group(scene);
  grid.add(lines);
  for (let i = -24; i <= 24; i++)
    for (const d of [0, 1])
      k.part(
        lines,
        d ? i : 0,
        0,
        d ? 0 : i,
        d ? 0.022 : 48,
        0.008,
        d ? 48 : 0.022,
        i ? "#667e92" : "#4296eb",
      );
}
let showGrid = true,
  snap = true;
function snapping() {
  $("snap").classList.toggle("active", snap);
  $("grid").classList.toggle("active", showGrid);
  grid.visible = showGrid && !playing;
  tool.setTranslationSnap(snap ? +$("unit").value : null);
  tool.setRotationSnap(snap ? Math.PI / 12 : null);
  tool.setScaleSnap(snap ? 0.25 : null);
}
on("grid", () => {
  showGrid = !showGrid;
  snapping();
});
on("snap", () => {
  snap = !snap;
  snapping();
});
$("unit").onchange = snapping;
let parts = [],
  nodes = [],
  index = 0,
  playing = false,
  mode = "translate",
  stack = [],
  cursor = -1,
  dragging = false,
  stamp = 0;
let jointChoice="Head",previewMotion="idle";
function currentRig(){return parts.find(p=>p.type==="Spawn")?.rig||"R15"}
$("testRig").onchange=()=>{let s=parts.find(p=>p.type==="Spawn");if(!s){s=part("Spawn",0,0,0);parts.push(s)}s.rig=$("testRig").value;commit();log("테스트 리그 · "+s.rig)};
const shapes = {
  Baseplate: new T.BoxGeometry(1, 1, 1, 32, 1, 32),
  Ball: new T.SphereGeometry(0.5, 24, 16),
  Cylinder: new T.CylinderGeometry(0.5, 0.5, 1, 32),
  Gem: new T.OctahedronGeometry(0.5),
  Part: new T.BoxGeometry(),
};
const selected = new T.BoxHelper(new T.Object3D(), 0x008aff);
scene.add(selected);
const log = (t) => {
  $("output").textContent += t + "\n";
  $("output").scrollTop = $("output").scrollHeight;
};
function node(a, i) {
  let obj = k.group(scene);
  obj.userData.index = i;

  if (a.type === "Tree") {
    k.part(obj, 0, 1, 0, 0.6, 2, 0.6, "#79563b");
    for (let j = 0; j < 3; j++)
      k.part(obj, 0, 2 + j, 0, 4 - j, 3, 4 - j, a.color, "cone");
  } else if (rigKind(a.type)) {
    const model=studioRig(k,obj,rigKind(a.type),{color:a.color,joints:a.joints});
    model.root.rotation.y=Math.PI;
    obj.userData.rig=model;
    obj.userData.pose=model.pose;
  } else if (a.type === "NPC") {
    const puppet = character(k, obj, { color: a.color }, true);
    puppet.root.rotation.y = Math.PI;
    obj.userData.pose = puppet.pose;
  } else {
    const mat = ["Gem", "Lava", "Spawn"].includes(a.type)
      ? new T.MeshBasicMaterial({ color: a.color })
      : new T.MeshStandardMaterial({ color: a.color });
    obj.add(new T.Mesh(shapes[a.type] || shapes.Part, mat));
    obj.userData.mat = mat;
    if (a.type === "Spawn")
      for (let j of [-1, 1])
        k.part(
          obj,
          j * 0.085,
          0.54,
          0,
          0.06,
          0.09,
          0.37,
          "#ffffff",
          "box",
          true,
        ).rotation.y = j * 0.58;
  }
  obj.position.fromArray(a.p);
  obj.scale.fromArray(a.s);
  obj.rotation.set(...a.r.map(T.MathUtils.degToRad));
  obj.userData.ops = script(a.code);
  return obj;
}
function draw() {
  tool.detach();
  nodes.forEach((o) => {
    scene.remove(o);
    o.userData.mat?.dispose();
  });
  nodes = parts.map(node);
  select(index);
}
function select(i) {
  if(i!==index){nodes[index]?.userData.rig?.rest();previewMotion="idle"}
  index = Math.min(parts.length - 1, Math.max(0, i));
  tool.detach();
  if (!playing && mode !== "select") tool.attach(nodes[index]);
  selected.visible = !playing;
  let list = $("list"),
    top = list.parentElement.scrollTop;
  list.replaceChildren();
  const query = $("filter").value.trim().toLowerCase();
  const matches = parts.flatMap((a, j) =>
    (a.name + " " + a.type).toLowerCase().includes(query) ? [j] : [],
  );
  let page = Math.max(0, Math.floor(matches.indexOf(index) / 250));
  function renderPage() {
    list.replaceChildren();
    const pageCount = Math.max(1, Math.ceil(matches.length / 250));
    if (pageCount > 1) {
      const row = document.createElement("div");
      row.className = "row";
      for (const [label, delta] of [
        ["‹", -1],
        ["›", 1],
      ]) {
        const btn = document.createElement("button");
        btn.textContent = label;
        btn.disabled = page + delta < 0 || page + delta >= pageCount;
        btn.onclick = () => {
          page += delta;
          renderPage();
        };
        row.append(btn);
      }
      const label = document.createElement("span");
      label.textContent = page + 1 + "/" + pageCount;
      row.append(label);
      list.append(row);
    }
    for (const j of matches.slice(page * 250, (page + 1) * 250)) {
      const a = parts[j],
        b = document.createElement("button");
      b.style.setProperty("--tint", a.color);
      b.ondblclick = focusPart;
      b.textContent = a.name + (a.code ? "   ‹/›" : "");
      b.classList.toggle("active", j === index);
      b.onclick = () => select(j);
      list.append(b);
    }
  }
  renderPage();
  list.parentElement.scrollTop = top;
  $("count").textContent = parts.length + " objects";
  fields();
  $("tag").textContent = "Workspace / " + parts[index].name;
  $("testRig").value=currentRig();
  $("selectedName").textContent=parts[index].name;
}
function fields() {
  const a = parts[index],
    panel = $("fields");
  panel.innerHTML =
    "<label>이름 · " +
    a.type +
    '</label><input maxlength="50" id="name"><label>색상</label><input type="color" id="tint">';
  $("name").value = a.name;
  $("name").onchange = (e) => {
    a.name = e.target.value.trim() || a.type;
    commit();
  };
  $("tint").value = a.color;
  $("tint").onchange = (e) => {
    a.color = e.target.value;
    commit();
  };
  for (const [key, title] of [
    ["p", "위치 · stud"],
    ["s", "크기"],
    ["r", "회전 · °"],
  ]) {
    let label = document.createElement("label");
    label.textContent = title;
    panel.append(label);
    let row = document.createElement("div");
    row.className = "row";
    panel.append(row);
    a[key].forEach((v, n) => {
      let axis = document.createElement("span");
      axis.textContent = "XYZ"[n];
      let input = document.createElement("input");
      input.type = "number";
      input.value = +v.toFixed(3);
      input.step = key === "r" ? 15 : +$("unit").value;
      input.ariaLabel = title + " " + axis.textContent;
      input.onchange = () => {
        if (input.value !== "") a[key][n] = clamp(+input.value, key);
        commit();
      };
      row.append(axis, input);
    });
  }
  const label = document.createElement("label"),
    box = document.createElement("input");
  box.type = "checkbox";
  box.checked = a.solid;
  box.onchange = () => {
    a.solid = box.checked;
    commit();
  };
  label.append(box, " 착지 가능");
  panel.append(label);
  const kind=rigKind(a.type);
  if(kind){
    const h=document.createElement("h4");h.textContent=kind+" 관절";panel.append(h);
    const choice=document.createElement("select");choice.setAttribute("aria-label","편집할 관절");
    for(const name of rigNames[kind])choice.append(new Option(name,name));
    choice.value=rigNames[kind].includes(jointChoice)?jointChoice:rigNames[kind][0];
    panel.append(choice);
    const values=document.createElement("div");values.className="row";panel.append(values);
    function jointFields(){
      jointChoice=choice.value;
      const rot=a.joints?.[choice.value]||[0,0,0];
      values.replaceChildren();
      rot.forEach((n,i)=>{
        const tag=document.createElement("span");tag.textContent="XYZ"[i];
        const input=document.createElement("input");input.type="number";input.min=-360;input.max=360;input.step=5;input.value=n;input.ariaLabel=choice.value+" "+"XYZ"[i];
        input.onchange=()=>{if(!Number.isFinite(input.valueAsNumber))return;a.joints??={};a.joints[choice.value]=[...rot];a.joints[choice.value][i]=Math.max(-360,Math.min(360,input.valueAsNumber));commit()};
        values.append(tag,input)
      });
    }
    choice.onchange=jointFields;jointFields();
    const reset=document.createElement("button");reset.textContent="포즈 초기화";reset.onclick=()=>{a.joints={};commit()};
    panel.append(reset);
    const motion=document.createElement("select");motion.ariaLabel="리그 모션 미리보기";
    for(const [v,n] of [["idle","기본 자세"],["walk","걷기"],["jump","점프"],["wave","손 흔들기"]])motion.append(new Option(n,v));
    motion.value=previewMotion;motion.onchange=()=>{previewMotion=motion.value;nodes[index].userData.rig?.rest()};
    panel.append(motion);
  }
  if(a.type==="Spawn"){
    const p=document.createElement("p");p.textContent="테스트 캐릭터: "+currentRig();panel.append(p)
  }
}
function clamp(v, key) {
  return key === "s"
    ? Math.min(100000, Math.max(0.001, v))
    : Math.min(1000000, Math.max(-1000000, v));
}
const storage = "cararenato.studio.v1";
const autosave = createAutosave(storage);
let localRevision = 0;
function json() {
  return JSON.stringify({ version: 1, parts });
}
function saveLocal() {
  cloud.changed();
  const rev = ++localRevision;
  $("status").textContent = "로컬 저장 중…";
  autosave
    .write(json())
    .then(() => {
      if (rev === localRevision)
        $("status").textContent =
          "자동 저장됨 · " + new Date().toLocaleTimeString();
    })
    .catch(() => {
      if (rev === localRevision)
        $("status").textContent =
          "자동 저장 실패 · Ctrl+S로 파일을 저장하세요.";
    });
  $("undo").disabled = cursor <= 0;
  $("redo").disabled = cursor >= stack.length - 1;
}
function commit() {
  const state = json();
  if (state !== stack[cursor]) {
    stack.splice(cursor + 1);
    stack.push(state);
    while (
      stack.length > 2 &&
      (stack.length > 100 || stack.reduce((n, x) => n + x.length, 0) > 32000000)
    )
      stack.shift();
    cursor = stack.length - 1;
  }
  draw();
  saveLocal();
}
function undo(d) {
  if (stack[cursor + d]) {
    cursor += d;
    parts = JSON.parse(stack[cursor]).parts;
    draw();
    saveLocal();
  }
}
on("undo", () => undo(-1));
on("redo", () => undo(1));
function template(obby) {
  if (obby)
    return [
      part("Spawn", 0, -0.1, 0),
      ...Array.from({ length: 8 }, (_, i) =>
        part("Part", i % 4 < 2 ? 4 : 0, -0.5, -4 * (i + 1)),
      ),
    ];
  return [
    part("Baseplate", 0, -0.5, 0),
    part("Spawn", 0, 0.1, 4),
    part("Part", 0, 0.5, -4),
    part("Tree", -7, 0, -5),
    part("Tree", -10, 0, -2),
    part("NPC", 4, 0, 1),
    part("Gem", -1.2, 2.4, -2),
  ];
}
function replace(p) {
  if (
    !confirm("현재 작업을 바꾸시겠습니까? 필요하면 먼저 Ctrl+S로 백업하세요.")
  )
    return;
  cloud.flush();
  cloud.fresh();
  stack.length = 0;
  cursor = -1;
  parts = p;
  index = 0;
  commit();
  home();
}
on("new", () => replace(template(false).slice(0, 2)));
on("base", () => replace(template(false).slice(0, 2)));
on("obby", () => replace(template(true)));
function add(type) {
  if (type === "Spawn" && parts.some((a) => a.type === "Spawn")) {
    select(parts.findIndex((a) => a.type === "Spawn"));
    focusPart();
    return;
  }
  const a = part(
    type,
    Math.round(orbit.target.x),
    ["Tree", "NPC","Rig6","Rig15"].includes(type) ? 0 : sizes[type][1] / 2,
    Math.round(orbit.target.z),
  );
  while (
    parts.some(
      (b) => b.p[0] === a.p[0] && b.p[2] === a.p[2] && b.type !== "Baseplate",
    )
  )
    a.p[0] += 4;
  a.p = a.p.map((v) => clamp(v, "p"));
  if(rigKind(type))a.name=rigKind(type)+" Rig";
  a.name += " "+parts.length;
  parts.push(a);
  index = parts.length - 1;
  commit();
  if (rigKind(type)) focusPart();
  log("추가 · " + a.name);
}
document
  .querySelectorAll("[data-add]")
  .forEach((b) => (b.onclick = () => add(b.dataset.add)));
$("filter").oninput = () => select(index);
function layout() {
  const values = ["copies", "gap", "rise"].map((id) => $(id).valueAsNumber);
  const batch = repeatDeck(
    parts[index],
    values[0],
    $("axis").value,
    ...values.slice(1),
  );
  return batch;
}
function measure() {
  try {
    const end = layout().at(-1);
    $("measure").textContent =
      "끝 좌표 " +
      end.p.map((n) => n.toFixed(2)).join(" / ") +
      " · " +
      (+$("gap").value <= 5 && +$("rise").value === 0
        ? "걸어서 통과 가능"
        : "점프 테스트 권장");
    $("generate").disabled = false;
  } catch (e) {
    $("measure").textContent = e.message;
    $("generate").disabled = true;
  }
}
on("array", () => {
  keys.clear();
  measure();
  $("builder").showModal();
});
$("builder").oninput = measure;
on("dismiss", () => $("builder").close());
on("generate", () => {
  const batch = layout();
  parts.push(...batch);
  index = parts.length - 1;
  $("filter").value = "";
  $("builder").close();
  commit();
  focusPart();
  log(batch.length + "개 추가 · Ctrl+Z로 일괄 취소");
});
on("duplicate", () => {
  if (parts[index].type === "Spawn") return log("복제할 수 없습니다.");
  let a = structuredClone(parts[index]);
  a.p[0] = clamp(a.p[0] + 4, "p");
  a.name = a.name.slice(0, 45) + " copy";
  parts.push(a);
  index = parts.length - 1;
  commit();
});
on("delete", () => {
  if (parts.length > 1) {
    parts.splice(index, 1);
    commit();
  } else log("오브젝트 한 개 이상 필요");
});
function focusPart() {
  const o = nodes[index];
  cam.position
    .copy(o.position)
    .add(new V(1, 0.9, 1.3).multiplyScalar(Math.max(5, ...o.scale.toArray())));
  orbit.target.copy(o.position);
  orbit.update();
}
on("focus", focusPart);
for (let m of ["select", "translate", "rotate", "scale"])
  on(m, () => {
    mode = m;
    for (const b of ["select", "translate", "rotate", "scale"])
      $(b).classList.toggle("active", b === m);
    if (m !== "select") tool.setMode(m);
    select(index);
  });
tool.addEventListener("dragging-changed", (e) => {
  dragging = e.value;
  orbit.enabled = !dragging && !playing;
});
tool.addEventListener("mouseUp", () => {
  let o = nodes[index],
    a = parts[index];
  a.p = o.position.toArray().map((v) => clamp(v, "p"));
  a.s = o.scale.toArray().map((v) => clamp(Math.abs(v), "s"));
  a.r = o.rotation.toArray().slice(0, 3).map(T.MathUtils.radToDeg);
  queueMicrotask(commit);
});
const ray = new T.Raycaster();
canvas.addEventListener("pointerdown", (e) => {
  canvas.focus();
  if (playing || e.button !== 0 || dragging) return;
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera(
    {
      x: (2 * (e.clientX - r.left)) / r.width - 1,
      y: 1 - (2 * (e.clientY - r.top)) / r.height,
    },
    cam,
  );
  let o = ray.intersectObjects(nodes, true)[0]?.object;
  while (o && o.parent !== scene) o = o.parent;
  if (o) select(o.userData.index);
});
canvas.oncontextmenu = (e) => e.preventDefault();
function saveAs(name, data) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([data], { type: "application/octet-stream" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  log("저장 요청 · " + name);
}
const cloud = studioCloud(json, (data) => {
  parts = parse(data);
  index = 0;
  stack.length = 0;
  cursor = -1;
  commit();
  home();
});
itemWorkshop(saveAs, cloud.saveItem);
on("itemShortcut",()=>$("workshop").click());
on("clearOutput",()=>$("output").textContent="");
on("save", () => saveAs("Cararenato.cstudio", json()));
on("rbxl", () => $("rbxlFile").click());
$("rbxlFile").onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  try {
    const result = await cloud.importRbxl(f);
    replace(parse(result));
    log("RBXL 정적 파트 가져오기 완료 · " + result.parts.length + "개");
  } catch (err) {
    log(err.message);
    alert(err.message);
  }
};
on("open", () => $("file").click());
$("file").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  e.target.value = "";
  try {
    const loaded = f.name.toLowerCase().endsWith(".cworld")
      ? legacy(new Uint8Array(await f.arrayBuffer()))
      : parse(JSON.parse(await f.text()));
    replace(loaded);
  } catch (err) {
    log(err.message);
  }
};
on("script", () => {
  $("error").textContent = "";
  $("code").value = parts[index].code;
  $("dialog").showModal();
});
on("cancel", () => $("dialog").close());
$("code").maxLength = 1000;
on("apply", () => {
  try {
    script($("code").value);
    parts[index].code = $("code").value;
    $("dialog").close();
    commit();
  } catch (e) {
    $("error").textContent = e.message;
  }
});
$("cmd").onkeydown = (e) => {
  if (e.key !== "Enter") return;
  const [c, ...args] = e.target.value.trim().split(/\s+/),
    a = parts[index];
  e.target.value = "";
  if (c === "add" && Object.hasOwn(sizes, args[0])) return add(args[0]);
  if (c === "color" && /^#[a-f0-9]{6}$/i.test(args[0])) a.color = args[0];
  else if (
    ["move", "rotate", "scale"].includes(c) &&
    args.length === 3 &&
    args.every((x) => Number.isFinite(+x))
  ) {
    let key = { move: "p", rotate: "r", scale: "s" }[c];
    a[key] = args.map((v) => clamp(+v, key));
  } else
    return log(
      "add Part · move X Y Z · rotate X Y Z · scale X Y Z · color #ffcc00",
    );
  commit();
  log(a.name + " · " + c);
};
let hero = studioRig(k,scene,"R15"),
  pos=hero.root.position;
const keys = new Set(),
  down = new V(0, -1, 0);
let yaw = 0,
  pitch = 0.38,
  dist = 8,
  vy = 0,
  ground = false,
  start = 0,
  points = 0,
  look = null,
  solid = [],
  crossing = () => false;
hero.root.visible = false;
function spawn() {
  const s = parts.find((p) => p.type === "Spawn");
  pos.set(...(s ? s.p : [0, 2, 0]));
  pos.y += (s ? s.s[1] / 2 : 0) + 0.2;
  vy = 0;
  ground = false;
}
const playLabel = $("play").innerHTML;
function play() {
  playing = !playing;
  document.body.classList.toggle("playing", playing);
  $("play").classList.toggle("stop", playing);
  if(playing){scene.remove(hero.root);hero=studioRig(k,scene,currentRig());pos=hero.root.position;}
  hero.root.visible = playing;
  tool.enabled = orbit.enabled = !playing;
  keys.clear();
  look = null;
  snapping();
  if (playing) {
    orbit.saveState();
    tool.detach();
    selected.visible = false;
    spawn();
    points = 0;
    start = performance.now();
    crossing = walkways(
      parts
        .filter(
          (a) =>
            a.solid &&
            ["Part", "Baseplate", "Spawn"].includes(a.type) &&
            !a.r.some(Boolean) &&
            !a.code.trim(),
        )
        .map((a) => [a.p[0], a.p[2], a.s[0], a.s[2], a.p[1] + a.s[1] / 2]),
    );
    solid = nodes.filter((o, i) => parts[i].solid);
    $("play").textContent = "■ 테스트 종료　Esc";
    $("hint").textContent =
      "5 stud 이내 자동 횡단 · Space 점프 · 우클릭 회전 · R 재시작 · Esc 종료";
    canvas.focus();
  } else {
    orbit.reset();
    draw();
    $("play").innerHTML = playLabel;
    log("테스트 종료 · 보석 " + points + "개 획득");
  }
}
on("play", play);
canvas.addEventListener("pointerdown", (e) => {
  if (playing && e.button === 2) {
    look = [e.clientX, e.clientY];
    canvas.setPointerCapture(e.pointerId);
  }
});
canvas.addEventListener("pointermove", (e) => {
  if (look) {
    yaw -= (e.clientX - look[0]) * 0.006;
    pitch = T.MathUtils.clamp(pitch + (e.clientY - look[1]) * 0.006, -0.4, 1.4);
    look = [e.clientX, e.clientY];
  }
});
canvas.onlostpointercapture = () => (look = null);
canvas.addEventListener("wheel", (e) => {
  if (playing) dist = T.MathUtils.clamp(dist + e.deltaY * 0.01, 0, 24);
});
window.onblur = () => keys.clear();
window.onkeyup = (e) => keys.delete(e.code);
window.onkeydown = (e) => {
  if (
    $("cloud").open ||
    $("items").open ||
    $("dialog").open ||
    $("builder").open
  )
    return;
  if (e.code === "F5" || (playing && e.code === "Escape")) {
    e.preventDefault();
    if (!e.repeat) play();
    return;
  }
  if (playing) {
    keys.add(e.code);
    if (e.code === "KeyR") spawn();
    return;
  }
  if (
    e.target.matches("input,select,textarea") &&
    !(e.ctrlKey && ["KeyO", "KeyS"].includes(e.code))
  )
    return;
  if (
    !e.ctrlKey &&
    ["KeyW", "KeyS", "KeyA", "KeyD", "KeyQ", "KeyE"].includes(e.code)
  ) {
    keys.add(e.code);
    return;
  }
  const id = e.ctrlKey
    ? {
        KeyD: "duplicate",
        KeyS: "save",
        KeyZ: "undo",
        KeyY: "redo",
        KeyO: "open",
      }[e.code]
    : {
        Delete: "delete",
        KeyF: "focus",
        Digit1: "select",
        Digit2: "translate",
        Digit3: "scale",
        Digit4: "rotate",
      }[e.code];
  if (id) {
    e.preventDefault();
    if (!e.repeat) $(id).click();
  }
};
function simulate(t, dt) {
  const time = (t - start) / 1000;
  nodes.forEach((o, i) => {
    const ops = o.userData.ops;
    if (ops.spin || parts[i].type === "Gem")
      o.rotation.y = T.MathUtils.degToRad(
        parts[i].r[1] + time * (ops.spin ?? 90),
      );
    if (ops.float)
      o.position.y = parts[i].p[1] + Math.sin(time * 2) * ops.float;
    o.userData.pose?.(t, dt, false, false);
  });
  scene.updateMatrixWorld();
  let x = +keys.has("KeyD") - keys.has("KeyA"),
    z = +keys.has("KeyS") - keys.has("KeyW");
  if (x || z) {
    let a = yaw + Math.atan2(x, z);
    pos.x += Math.sin(a) * dt * 7;
    pos.z += Math.cos(a) * dt * 7;
    hero.root.rotation.y = a + Math.PI;
  }
  if (ground && keys.has("Space")) vy = 10;
  const walking = ground && vy <= 0;
  vy -= 22 * dt;
  ground = false;
  const prev = pos.y;
  pos.y += vy * dt;
  if (vy <= 0) {
    ray.set(new V(pos.x, prev + 0.48, pos.z), down);
    const hit = ray.intersectObjects(solid, true)[0];
    if (
      walking &&
      (!hit || hit.point.y < prev - 0.001) &&
      crossing(pos.x, pos.z, prev)
    ) {
      pos.y = prev;
      vy = 0;
      ground = true;
    } else if (hit && hit.point.y >= pos.y - 0.035) {
      pos.y = hit.point.y;
      let parent = hit.object;
      while (parent.parent !== scene) parent = parent.parent;
      vy = parent.userData.ops.bounce || 0;
      ground = !vy;
    }
  }
  nodes.forEach((o, i) => {
    if (!o.visible) return;
    if (
      parts[i].type === "Gem" &&
      o.position.distanceTo(pos.clone().add(new V(0, 1, 0))) < 1.7
    ) {
      o.visible = false;
      points++;
    }
    if (parts[i].type === "Lava") {
      let local = o.worldToLocal(pos.clone());
      if (
        Math.abs(local.x) < 0.52 &&
        Math.abs(local.z) < 0.52 &&
        local.y < 0.65 &&
        local.y > -2
      )
        spawn();
    }
  });
  if (pos.y < -60) spawn();
  hero.pose(t, dt, !!(x || z), !ground);
  hero.root.visible = dist > 1;
  const target = pos.clone();
  target.y += dist <= 1 ? 2 : 1.5;
  const dir = new V(
    Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    Math.cos(yaw) * Math.cos(pitch),
  );
  cam.position.copy(target).addScaledVector(dir, dist);
  cam.lookAt(target.sub(dir));
  $("tag").textContent =
    "테스트 중 · "+currentRig()+"　◆ " +
    points +
    " / " +
    parts.filter((a) => a.type === "Gem").length;
}
const panes = ["tools", "tree", "props", "out"];
function panelState(hidden) {
  for (const name of panes) {
    document.body.classList.toggle("hide-" + name, hidden.includes(name));
    document
      .querySelector('[data-pane="' + name + '"]')
      .classList.toggle("active", !hidden.includes(name));
  }
  try {
    localStorage.studioPanes = JSON.stringify(hidden);
  } catch {}
}
function hiddenPanes() {
  return panes.filter((n) => document.body.classList.contains("hide-" + n));
}
function ribbon(tab) {
  for (const b of document.querySelectorAll("[data-tab]"))
    b.classList.toggle("active", b.dataset.tab === tab);
  for (const group of document.querySelectorAll("[data-when]"))
    group.hidden = !group.dataset.when.split(" ").includes(tab);
}
for (const b of document.querySelectorAll("[data-tab]"))
  b.onclick = () => ribbon(b.dataset.tab);
for (const b of document.querySelectorAll("[data-pane]"))
  b.onclick = () => {
    const hidden = hiddenPanes(),
      key = b.dataset.pane;
    panelState(
      hidden.includes(key) ? hidden.filter((k) => k !== key) : [...hidden, key],
    );
  };
try {
  panelState(JSON.parse(localStorage.studioPanes));
} catch {
  panelState([]);
}
ribbon("home");
on("restore", () => panelState([]));
let previous = [];
on("clean", () => {
  const hidden = hiddenPanes();
  if (hidden.length === 4) panelState(previous);
  else {
    previous = hidden;
    panelState(panes);
  }
});
on("command", () => {
  panelState(hiddenPanes().filter((k) => k !== "out"));
  $("cmd").focus();
});
on("local", () => {
  const active = $("local").classList.toggle("active");
  tool.setSpace(active ? "local" : "world");
});
on("align", () => {
  const box = new T.Box3().setFromObject(nodes[index]);
  parts[index].p[1] = clamp(parts[index].p[1] - box.min.y, "p");
  commit();
});
on("turn", () => {
  const a = parts[index];
  a.r[1] = (a.r[1] + 90) % 360;
  commit();
});
on("flat", () => {
  parts[index].r = [0, 0, 0];
  commit();
});
for (const [id, dir] of [
  ["front", [0, 0, 1]],
  ["above", [0, 1, 0.0001]],
  ["side", [1, 0, 0]],
])
  on(id, () => {
    const o = nodes[index];
    orbit.target.copy(o.position);
    cam.position
      .copy(o.position)
      .add(
        new V(...dir).multiplyScalar(Math.max(5, ...o.scale.toArray()) * 1.65),
      );
    orbit.update();
  });
for (const [id, v] of [
  ["spin", 45],
  ["float", 1],
  ["bounce", 15],
])
  on(id, () => {
    $("script").click();
    const lines = $("code")
      .value.split("\n")
      .filter((line) => line.trim() && line.trim().split(/\s+/)[0] !== id);
    $("code").value = [...lines, id + " " + v].join("\n");
  });

function loop(t) {
  let dt = Math.min(0.04, (t - stamp) / 1000);
  stamp = t;
  if (playing) simulate(t, dt);
  else {
    if (
      keys.size &&
      !dragging &&
      !$("dialog").open &&
      !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)
    ) {
      const front = cam.getWorldDirection(new V()),
        side = front.clone().cross(cam.up).normalize();
      const step = front
        .multiplyScalar(+keys.has("KeyW") - keys.has("KeyS"))
        .addScaledVector(side, +keys.has("KeyD") - keys.has("KeyA"));
      step.y += +keys.has("KeyE") - keys.has("KeyQ");
      step.multiplyScalar(dt * 12);
      cam.position.add(step);
      orbit.target.add(step);
      orbit.update();
    }
    nodes[index].userData.rig?.pose(t,dt,false,false,previewMotion);
    selected.setFromObject(nodes[index]);
    const p = nodes[index].position;
    $("hint").textContent =
      "X " +
      p.x.toFixed(2) +
      "     Y " +
      p.y.toFixed(2) +
      "     Z " +
      p.z.toFixed(2) +
      "   ·   " +
      (snap ? $("unit").value + " stud" : "자유 이동");
  }
  R.render(scene, cam);
  requestAnimationFrame(loop);
}
async function boot() {
  document.body.inert = true;
  try {
    parts = parse(JSON.parse(await autosave.read()));
    log("자동 저장 프로젝트 복구");
  } catch {
    parts = template(false);
    index = 2;
    log("Studio 준비 완료");
  }
  commit();
  cloud.start();
  snapping();
  $("translate").click();
  document.body.inert = false;
  requestAnimationFrame(loop);
}
boot().catch((err) => {
  document.body.inert = false;
  alert(err.message);
});
