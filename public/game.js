import { renderer } from "./software.js";
import * as T from "./three.js";
window.startGame = (host, id, color, map, win, online) => {
  const avatar = id === -1,
    R = renderer(),
    S = new T.Scene(),
    C = new T.PerspectiveCamera(58, 1, 0.05, 180),
    canvas = R.domElement;
  host.append(canvas);
  R.setPixelRatio(Math.min(1.5, devicePixelRatio));
  const [sky, grass, dirt] = [
    ["#76c5fe", "#82d848", "#945839"],
    ["#241552", "#a877fc", "#524683"],
    ["#f86b32", "#543a40", "#aa2921"],
    ["#ffaedf", "#fff1ec", "#d659a4"],
    ["#0c1639", "#25cbea", "#443399"],
    ["#ffcd82", "#ffd770", "#b46435"],
  ][avatar ? 0 : id % 6];
  S.background = new T.Color(sky);
  S.fog = new T.Fog(sky, 18, 66);
  S.add(new T.HemisphereLight(0xffffff, 0xd7c4f4, 1.9));
  let sun = new T.DirectionalLight(0xfff6ef, 2.1);
  sun.position.set(7, 14, 6);
  S.add(sun);
  let geo = new T.BoxGeometry(),
    materials = {};
  function box(x, y, z, w, h, d, c, parent = S) {
    let m = new T.Mesh(
      geo,
      (materials[c] ??= new T.MeshStandardMaterial({ color: c })),
    );
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  if (avatar) S.background = new T.Color(0x29293b);
  let tiles =
    map ||
    Array.from({ length: 10 + id * 2 }, (_, i) => [
      Math.round(Math.sin(i * (0.65 + id * 0.06)) * 1.1),
      -i,
    ]);
  let gems = [],
    size = id === 3 ? 3.55 : 3.25;
  tiles.forEach(([u, v], i) => {
    let x = u * 4,
      z = v * 4;
    box(x, -1.22, z, size - 0.12, 1.95, size - 0.12, dirt);
    box(x, -0.15, z, size, 0.32, size, grass);
    if (i) {
      let g = box(x, 1, z, 0.54, 0.54, 0.54, 0xffb500);
      g.rotation.z = 0.785;
      g.material.emissive.setHex(0x995500);
      gems.push(g);
    }
  });
  for (let i = 0; i < (avatar ? 0 : 100); i++) {
    let x = (i % 2 ? 1 : -1) * (10 + Math.random() * 25),
      z = 10 - Math.random() * 100,
      y = Math.random() * 16 - 12;
    box(x, y - 6, z, 4, 12, 4, dirt);
    box(x, y, z, 4.3, 0.5, 4.3, grass);
    if (id === 0 || id === 5) {
      box(x, y + 1, z, 0.5, 2, 0.5, 0x75482f);
      box(x, y + 2.6, z, 2, 2, 2, 0x279466);
    } else box(x, y + 1, z, 1, 2, 1, id === 2 ? 0xffb000 : 0xfa79ff);
  }
  let a = new T.Group();
  S.add(a);
  let legs = [],
    arms = [];
  for (let s of [-1, 1]) {
    legs.push(box(0.186 * s, 0.34, 0, 0.34, 0.66, 0.36, 0x212642, a));
    arms.push(box(0.505 * s, 1.04, 0, 0.27, 0.76, 0.39, color, a));
    box(s * 0.51, 0.62, 0, 0.26, 0.2, 0.36, 0xffcd94, a);
  }
  box(0, 1.05, 0, 0.72, 0.77, 0.42, color, a);
  box(0, 1.82, 0, 0.71, 0.69, 0.67, 0xffcd94, a);
  box(0, 2.12, 0, 0.8, 0.27, 0.76, 0x24202a, a);
  box(0, 1.92, 0.31, 0.76, 0.4, 0.19, 0x24202a, a);
  box(0, 1.41, 0, 0.83, 0.15, 0.5, 0xff4934, a);
  for (let s of [-1, 1])
    box(0.15 * s, 1.8, -0.34, 0.07, 0.12, 0.04, 0x191720, a);
  let keys = {},
    yaw = avatar ? Math.PI : 0,
    pitch = avatar ? 0.18 : 0.52,
    dist = avatar ? 4 : 7,
    vy = 0,
    ground = true,
    prev = performance.now(),
    drag,
    active = true,
    count = 0;
  function key(e) {
    keys[e.code] = e.type === "keydown";
    if (e.code === "Space") e.preventDefault();
  }
  function clear() {
    keys = {};
  }
  window.addEventListener("keydown", key);
  window.addEventListener("keyup", key);
  window.addEventListener("blur", clear);
  host.parentElement.querySelectorAll("[data-key]").forEach((b) => {
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      keys[b.dataset.key] = true;
    };
    b.onlostpointercapture = () => (keys[b.dataset.key] = false);
  });
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    if (avatar || e.button === 2 || e.pointerType !== "mouse") {
      drag = [e.clientX, e.clientY];
      canvas.setPointerCapture(e.pointerId);
    }
  };
  canvas.onlostpointercapture = () => (drag = null);
  canvas.onpointermove = (e) => {
    if (drag) {
      yaw -= (e.clientX - drag[0]) * 0.006;
      pitch = Math.max(
        0.04,
        Math.min(1.43, pitch + (e.clientY - drag[1]) * 0.005),
      );
      drag = [e.clientX, e.clientY];
    }
  };
  canvas.onwheel = (e) => {
    dist = Math.max(0, Math.min(14, dist + e.deltaY * 0.006));
  };
  let p = a.position,
    observer = new ResizeObserver(() => {
      R.setSize(host.clientWidth, host.clientHeight);
      C.aspect = host.clientWidth / host.clientHeight;
      C.updateProjectionMatrix();
    });
  observer.observe(host);
  let remotes = new Map(),
    busy = false;
  async function sync() {
    if (!active || busy || document.hidden) return;
    busy = true;
    try {
      let res = await fetch("/api/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          room: id,
          x: Math.round(p.x * 10),
          y: Math.round(p.y * 10),
          z: Math.round(p.z * 10),
        }),
      });
      if (!res.ok) throw Error();
      let list = await res.json();
      if (!active) return;
      online(list.map((row) => row.nick));
      for (let [key, other] of remotes)
        if (!list.some((r) => r.uid === key)) {
          S.remove(other);
          remotes.delete(key);
        }
      for (let row of list) {
        let other = remotes.get(row.uid);
        if (!other) {
          other = a.clone();
          other.visible = true;
          other.children[4].material = materials[0xff4934];
          S.add(other);
          remotes.set(row.uid, other);
          other.position.set(row.x / 10, row.y / 10, row.z / 10);
        }
        other.goal = new T.Vector3(row.x / 10, row.y / 10, row.z / 10);
      }
    } catch {
      if (active) online(null);
    } finally {
      busy = false;
    }
  }
  let timer;
  if (online) {
    sync();
    timer = setInterval(sync, 1800);
  }
  function frame(t) {
    if (!active) return;
    let dt = Math.min(0.04, (t - prev) / 1000);
    prev = t;
    for (let other of remotes.values())
      other.position.lerp(other.goal, Math.min(1, dt * 5));
    let x = +!!(keys.KeyD || keys.ArrowRight) - !!(keys.KeyA || keys.ArrowLeft),
      z = +!!(keys.KeyS || keys.ArrowDown) - !!(keys.KeyW || keys.ArrowUp),
      speed = Math.hypot(x, z);
    const pad = navigator.getGamepads?.()?.[0];
    if (pad && !avatar) {
      let axis = (i) => (Math.abs(pad.axes[i]) > 0.18 ? pad.axes[i] : 0);
      x += axis(0);
      z += axis(1);
      yaw -= axis(2) * dt * 3;
      pitch = Math.min(1.4, Math.max(0.04, pitch + axis(3) * dt * 2));
      speed = Math.hypot(x, z);
      if (pad.buttons[0]?.pressed) keys.Space = true;
    }
    if (avatar) {
      speed = 0;
      p.y = 0;
      vy = 0;
    }
    if (speed) {
      let r = Math.atan2(x, z) + yaw;
      p.x += Math.sin(r) * dt * 7;
      p.z += Math.cos(r) * dt * 7;
      a.rotation.y = r + Math.PI;
    }
    legs.forEach((l, i) => {
      l.rotation.x = -(arms[i].rotation.x =
        (i ? 1 : -1) * (speed ? Math.sin(t * 0.015) * 0.72 : 0));
    });
    if (!avatar && keys.Space && ground) {
      vy = 9.6;
      keys.Space = false;
    }
    vy -= 21 * dt;
    let old = p.y;
    p.y += vy * dt;
    ground = false;
    if (
      old >= 0 &&
      p.y <= 0 &&
      tiles.some(
        ([u, v]) =>
          Math.max(Math.abs(u * 4 - p.x), Math.abs(v * 4 - p.z)) <
          size / 2 + 0.13,
      )
    ) {
      p.y = vy = 0;
      ground = true;
    }
    if (p.y < -7) {
      p.set(0, 0, 0);
      vy = 0;
    }
    for (let g of gems) {
      g.rotation.y = t * 0.003;
      g.position.y = 1 + 0.13 * Math.sin(t * 0.004);
      if (
        g.visible &&
        ground &&
        Math.hypot(p.x - g.position.x, p.z - g.position.z) < 1.2
      ) {
        g.visible = false;
        win(++count, gems.length);
      }
    }
    if (avatar) p.y = 0;
    a.visible = dist > 1.25;
    C.position.set(
      p.x + Math.sin(yaw) * dist * Math.cos(pitch),
      p.y + (avatar ? 1.12 : 1.62) + dist * Math.sin(pitch),
      p.z + Math.cos(yaw) * dist * Math.cos(pitch),
    );
    C.lookAt(
      p.x - Math.sin(yaw),
      p.y + (avatar ? 1.12 : 1.62) - Math.sin(pitch),
      p.z - Math.cos(yaw),
    );
    R.render(S, C);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return () => {
    active = false;
    clearInterval(timer);
    observer.disconnect();
    window.removeEventListener("keydown", key);
    window.removeEventListener("keyup", key);
    window.removeEventListener("blur", clear);
    geo.dispose();
    Object.values(materials).forEach((m) => m.dispose());
    R.dispose();
    canvas.remove();
  };
};
window.dispatchEvent(new Event("game-ready"));
