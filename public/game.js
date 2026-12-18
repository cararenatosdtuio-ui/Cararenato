import { renderer } from "./software.js";
import * as T from "./three.js";
import { kit, character, readItem } from "./rig.js";
import { world, terrain } from "./world.js";
window.readCararenatoItem = readItem;
window.startGame = (host, id, color, map, win, online, options = {}) => {
  const avatar = id === -1,
    R = renderer(),
    S = new T.Scene(),
    C = new T.PerspectiveCamera(avatar ? 46 : 58, 1, 0.05, 180),
    canvas = R.domElement,
    k = kit();
  host.append(canvas);
  R.setPixelRatio(Math.min(1.5, devicePixelRatio));
  const size = id === 3 ? 3.55 : 3.25,
    { decks, solids, shadow } = world(k, S, R, id, map, size),
    collision = terrain(decks, solids);
  let me = character(k, S, { ...options, color }),
    a = me.root,
    mode = options.motion;
  let keys = {},
    yaw = avatar ? Math.PI - 0.34 : 0,
    pitch = avatar ? 0.115 : 0.36,
    dist = avatar ? 4.3 : 6.2,
    vy = 0,
    ground = true,
    prev = performance.now(),
    drag,
    active = true;
  function key(e) {
    if (
      avatar ||
      (e.type === "keydown" && e.target?.matches?.("input,textarea"))
    )
      return;
    keys[e.code] = e.type === "keydown";
    if (e.code === "Space") e.preventDefault();
  }
  const stick = avatar
    ? null
    : host.parentElement.querySelector("[data-stick]");
  const touches = new Map();
  let vx = 0,
    vz = 0,
    stickId = null,
    pinch = 0;
  function resetStick() {
    vx = vz = 0;
    stickId = null;
    if (stick) stick.firstElementChild.style.transform = "";
  }
  if (stick) {
    const update = (e) => {
      if (e.pointerId !== stickId) return;
      const r = stick.getBoundingClientRect(),
        dx = e.clientX - r.left - r.width / 2,
        dz = e.clientY - r.top - r.height / 2;
      const max = r.width * 0.35,
        l = Math.hypot(dx, dz),
        m = Math.max(l, max);
      vx = l < max * 0.13 ? 0 : dx / m;
      vz = l < max * 0.13 ? 0 : dz / m;
      stick.firstElementChild.style.transform =
        "translate(" + vx * max + "px," + vz * max + "px)";
    };
    stick.onpointerdown = (e) => {
      if (stickId !== null) return;
      stickId = e.pointerId;
      stick.setPointerCapture(stickId);
      update(e);
    };
    stick.onpointermove = update;
    stick.onlostpointercapture = (e) => {
      if (e.pointerId === stickId) resetStick();
    };
  }
  function clear() {
    resetStick();
    touches.clear();
    drag = null;
    pinch = 0;
    keys = {};
  }
  window.addEventListener("keydown", key);
  window.addEventListener("keyup", key);
  window.addEventListener("blur", clear);
  function focusTyping(e) {
    if (e.target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])')) clear();
  }
  window.addEventListener("focusin", focusTyping);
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
      if (e.pointerType === "touch") {
        touches.set(e.pointerId, [e.clientX, e.clientY]);
        if (touches.size === 2) {
          let [a, b] = touches.values();
          pinch = Math.hypot(a[0] - b[0], a[1] - b[1]);
        }
      }
      drag = [e.clientX, e.clientY];
      canvas.setPointerCapture(e.pointerId);
    }
  };
  canvas.onlostpointercapture = (e) => {
    touches.delete(e.pointerId);
    drag = touches.values().next().value || null;
    pinch = 0;
  };
  function zoom(delta) {
    dist = Math.max(avatar ? 3 : 0, Math.min(avatar ? 6 : 14, dist + delta));
  }
  canvas.onpointermove = (e) => {
    if (touches.has(e.pointerId)) {
      touches.set(e.pointerId, [e.clientX, e.clientY]);
      if (touches.size >= 2) {
        const [a, b] = touches.values(),
          next = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) zoom((pinch - next) * 0.025);
        pinch = next;
        return;
      }
    }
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
    e.preventDefault();
    zoom(e.deltaY * 0.006);
  };
  let p = a.position,
    observer = new ResizeObserver(() => {
      if (!host.clientWidth || !host.clientHeight) return;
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
          room: options.room ?? id,
          details: true,
          x: Math.round(p.x * 10),
          y: Math.round(p.y * 10),
          z: Math.round(p.z * 10),
        }),
      });
      if (!res.ok) throw Error();
      let result = await res.json();
      const list = result.players || result;
      if (!active) return;
      online(
        list.map((row) => row.nick),
        result.ms,
        result.earned,
      );
      for (let [key, other] of remotes)
        if (!list.some((r) => r.uid === key)) {
          S.remove(other);
          remotes.delete(key);
        }
      for (let row of list) {
        let other = remotes.get(row.uid);
        let signature = JSON.stringify([row.color, row.look]);
        if (other?.signature !== signature) {
          if (other) S.remove(other);
          const rig = character(k, S, { ...row.look, color: row.color }, true);
          other = rig.root;
          other.animate = rig.pose;
          other.signature = signature;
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
    if (avatar) {
      me.pose(t, dt, false, false, mode);
      let d =
        (dist + (mode === "jump" ? 0.68 : 0)) * Math.max(1, 0.75 / C.aspect);
      C.position.set(
        Math.sin(yaw) * d * Math.cos(pitch),
        1.34 + d * Math.sin(pitch),
        Math.cos(yaw) * d * Math.cos(pitch),
      );
      C.lookAt(0, 1.34, 0);
      R.render(S, C);
      requestAnimationFrame(frame);
      return;
    }
    for (let other of remotes.values()) {
      let dx = other.goal.x - other.position.x,
        dz = other.goal.z - other.position.z,
        moving = Math.hypot(dx, dz) > 0.05;
      if (moving) other.rotation.y = Math.atan2(-dx, -dz);
      other.animate(t, dt, moving, other.position.y > 0.1);
      other.position.lerp(other.goal, Math.min(1, dt * 5));
    }
    let x =
        vx +
        +!!(keys.KeyD || keys.ArrowRight) -
        !!(keys.KeyA || keys.ArrowLeft),
      z = vz + +!!(keys.KeyS || keys.ArrowDown) - !!(keys.KeyW || keys.ArrowUp),
      speed = Math.hypot(x, z);
    const typing = document.activeElement?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])');
    const pad = typing ? null : navigator.getGamepads?.()?.[0];
    if (pad && !avatar) {
      let axis = (i) => (Math.abs(pad.axes[i]) > 0.18 ? pad.axes[i] : 0);
      x += axis(0);
      z += axis(1);
      yaw -= axis(2) * dt * 3;
      pitch = Math.min(1.4, Math.max(0.04, pitch + axis(3) * dt * 2));
      speed = Math.hypot(x, z);
      if (pad.buttons[0]?.pressed) keys.Space = true;
    }
    if (speed) {
      let r = Math.atan2(x, z) + yaw;
      const dx=Math.sin(r)*dt*8*Math.min(1,speed*1.4), dz=Math.cos(r)*dt*8*Math.min(1,speed*1.4);
      if(!collision.blocked(p.x+dx,p.z,p.y))p.x+=dx;
      if(!collision.blocked(p.x,p.z+dz,p.y))p.z+=dz;
      a.rotation.y = r + Math.PI;
    }
    if (!avatar && keys.Space && ground) {
      vy = 9.6;
      keys.Space = false;
    }
    vy -= 21 * dt;
    let old = p.y;
    p.y += vy * dt;
    const walking = ground && vy <= 0;
    ground = false;
    const floor=vy<=0?collision.floor(p.x,p.z,old,p.y,walking):-Infinity;
    if(Number.isFinite(floor)){p.y=floor;vy=0;ground=true;}
    if(p.y < -6){p.set(0,0,0);ground=true;vy=0;}
    me.pose(t, dt, speed > 0, !ground);
    const below=collision.beneath(p.x,p.z,p.y);
    shadow.visible=Number.isFinite(below)&&p.y-below<4;
    if(shadow.visible)shadow.position.set(p.x,below+.018,p.z);
    const height=shadow.visible?Math.max(0,p.y-below):0;
    shadow.scale.set(Math.max(.3,1.1-height*.18),.01,Math.max(.3,.83-height*.13));
    a.visible = dist > 1.25;
    C.position.set(
      p.x + Math.sin(yaw) * dist * Math.cos(pitch),
      p.y + (dist <= 1.25 ? 2 : 1.46) + dist * Math.sin(pitch),
      p.z + Math.cos(yaw) * dist * Math.cos(pitch),
    );
    C.lookAt(
      p.x - Math.sin(yaw),
      p.y + (dist <= 1.25 ? 2 : 1.46) - Math.sin(pitch),
      p.z - Math.cos(yaw),
    );
    R.render(S, C);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  const stop = () => {
    active = false;
    if (stick)
      stick.onpointermove =
        stick.onpointerdown =
        stick.onlostpointercapture =
          null;
    clear();
    clearInterval(timer);
    observer.disconnect();
    window.removeEventListener("keydown", key);
    window.removeEventListener("keyup", key);
    window.removeEventListener("blur", clear);
    window.removeEventListener("focusin", focusTyping);
    S.traverse((m) => {
      if (m.isInstancedMesh) m.dispose();
    });
    k.dispose();
    R.dispose();
    canvas.remove();
  };
  stop.getPosition = () => [p.x,p.y,p.z];
  stop.reset = () => {
    clear();
    p.set(0, 0, 0);
    vy = 0;
    ground = true;
    yaw = 0;
    pitch = 0.36;
    dist = 6.2;
  };
  stop.update = (style) => {
    if (!avatar) return;
    mode = style.motion;
    S.remove(a);
    me = character(k, S, style);
    a = me.root;
    p = a.position;
  };
  return stop;
};
window.dispatchEvent(new Event("game-ready"));
