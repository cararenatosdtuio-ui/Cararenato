import * as T from "./three.js";
export function kit() {
  const shapes = new Map(),
    paint = new Map();
  function shape(key) {
    if (shapes.has(key)) return shapes.get(key);
    let geo;
    if (key === "round") {
      geo = new T.BoxGeometry(1, 1, 1, 3, 3, 3);
      const p = geo.attributes.position,
        n = geo.attributes.normal,
        v = new T.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        for (const a of ["x", "y", "z"])
          if (Math.abs(v[a]) < 0.4) v[a] = 0.421 * Math.sign(v[a]);
        let core = v.clone().clampScalar(-0.42, 0.42);
        v.sub(core).normalize();
        n.setXYZ(i, v.x, v.y, v.z);
        v.multiplyScalar(0.08).add(core);
        p.setXYZ(i, v.x, v.y, v.z);
      }
    } else if (key === "disc") geo = new T.CylinderGeometry(0.5, 0.5, 1, 32);
    else if (key === "gem") geo = new T.OctahedronGeometry(0.5);
    else if (key === "cone") geo = new T.CylinderGeometry(0.02, 0.5, 1, 6);
    else geo = new T.BoxGeometry();
    shapes.set(key, geo);
    return geo;
  }
  function group(parent, x = 0, y = 0, z = 0) {
    let a = new T.Group();
    a.position.set(x, y, z);
    parent.add(a);
    return a;
  }
  function part(parent, x, y, z, w, h, d, color, type = "box", bright = false) {
    let key = String(color) + bright;
    if (!paint.has(key))
      paint.set(
        key,
        bright
          ? new T.MeshBasicMaterial({ color })
          : new T.MeshStandardMaterial({ color, roughness: 0.79 }),
      );
    const m = new T.Mesh(shape(type), paint.get(key));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    parent.add(m);
    return m;
  }
  return {
    group,
    part,
    dispose() {
      for (let m of [...paint.values(), ...shapes.values()]) m.dispose();
    },
  };
}
const hex = (value, def) =>
  typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : def;
export function character(k, scene, style = {}, simple = false) {
  const { group, part } = k;
  const root = group(scene),
    body = group(root),
    upper = group(body, 0, 0.84, 0),
    head = group(upper, 0, 0.84, 0);
  const shirt = hex(style.color, "#8460ff"),
    hair = hex(style.hairColor, "#302533"),
    skin = hex(style.skin, "#ffc28b"),
    pants = hex(style.pants, "#283047");
  const dark = "#191e2b",
    white = "#fcf8ed",
    accent = "#ffd25c",
    tone = "#101425";
  const box = (p, x, y, z, w, h, d, c, rounded = true) =>
    part(p, x, y, z, w, h, d, c, rounded && !simple ? "round" : "box");
  const jacket = style.outfit !== 1,
    hood = style.outfit === 2;
  box(upper, 0, 0.4, 0, 0.83, 0.82, 0.51, shirt);
  box(upper, 0, 0.03, 0, 0.84, 0.115, 0.53, dark);
  if (jacket) {
    box(upper, 0, 0.4, -0.255, 0.29, 0.72, 0.034, hood ? dark : white);
    for (let s of [-1, 1])
      box(
        upper,
        s * 0.154,
        0.395,
        -0.28,
        0.027,
        0.71,
        0.035,
        hood ? accent : tone,
      );
    box(upper, 0, 0.8, 0.05, 0.92, 0.18, 0.71, hood ? "#f24038" : shirt);
    box(upper, 0, 0.66, 0.285, 0.67, 0.31, 0.22, hood ? "#c82828" : shirt);
    if (hood) {
      box(upper, 0.26, 0.66, 0.47, 0.17, 0.76, 0.07, "#ea3226").rotation.z =
        0.46;
    }
  } else {
    box(upper, 0, 0.7, -0.24, 0.28, 0.17, 0.08, white);
    box(upper, 0, 0.74, -0.26, 0.2, 0.13, 0.07, skin);
  }
  // Chest emblem and utility belt
  box(upper, -0.286, 0.54, -0.266, 0.142, 0.147, 0.038, white).rotation.z =
    0.785;
  box(upper, -0.286, 0.54, -0.289, 0.074, 0.075, 0.02, shirt).rotation.z =
    0.785;
  box(upper, 0, 0.036, -0.28, 0.17, 0.096, 0.04, accent);
  box(head, 0, 0.35, 0, 0.785, 0.72, 0.709, skin);
  const eyes = [];
  for (let s of [-1, 1]) {
    box(head, 0.39 * s, 0.29, 0, 0.1, 0.16, 0.17, skin);
    const eye = group(head, s * 0.165, 0.338, -0.359);
    eyes.push(eye);
    if (style.face === 1) {
      box(eye, 0, 0, 0, 0.113, 0.032, 0.024, dark).rotation.z = s * 0.25;
    } else {
      box(eye, 0, 0, 0, 0.065, 0.117, 0.029, tone);
      if (!simple) box(eye, 0.012, 0.029, -0.016, 0.02, 0.026, 0.008, white);
    }
    if (style.face === 2)
      box(head, s * 0.16, 0.445, -0.372, 0.15, 0.035, 0.033, tone).rotation.z =
        s * 0.25;
    if (style.face === 1)
      box(head, s * 0.24, 0.242, -0.358, 0.088, 0.036, 0.016, "#ee886d");
  }
  box(head, 0, 0.165, -0.36, 0.122, 0.025, 0.024, dark);
  if (style.face !== 2)
    for (let s of [-1, 1])
      box(head, s * 0.073, 0.186, -0.36, 0.068, 0.027, 0.028, dark).rotation.z =
        s * 0.67;
  if (style.hair !== 3) {
    box(head, 0, 0.707, 0.012, 0.892, 0.256, 0.84, hair);
    box(head, 0, 0.401, 0.327, 0.838, 0.57, 0.195, hair);
    for (let s of [-1, 1])
      box(head, s * 0.395, 0.52, 0.02, 0.122, 0.372, 0.66, hair);
    if (style.hair === 1) {
      for (let s of [-1, 1])
        box(head, s * 0.422, 0.268, 0.175, 0.171, 0.705, 0.45, hair);
      box(head, 0, 0.13, 0.371, 0.85, 0.62, 0.219, hair);
    }
    for (let j = 0; j < 5; j++) {
      let m = box(
        head,
        (j - 2) * 0.169,
        0.632 + [0, 0.022, 0.05, 0.073, 0.048][j],
        -0.379,
        0.188,
        0.237,
        0.146,
        hair,
      );
      m.rotation.z = j === 4 ? -0.42 : 0.41;
    }
    if (!style.hair)
      for (let j = 0; j < 5; j++) {
        const m = box(
          head,
          (j - 2) * 0.172,
          0.79 + (j % 2) * 0.042,
          -0.036,
          0.215,
          0.218,
          0.606,
          hair,
        );
        m.rotation.z = 0.18 + 0.135 * (j % 3);
        m.rotation.x = 0.18 + 0.1 * (j % 2);
      }
    if (style.hair === 2) box(head, 0, 0.82, 0, 0.69, 0.129, 0.665, hair);
  }
  if (!style.accessory) {
    box(head, 0, 0.938, 0.02, 0.88, 0.077, 0.205, dark);
    for (let s of [-1, 1]) {
      box(head, s * 0.46, 0.694, 0.02, 0.084, 0.53, 0.15, dark);
      box(head, s * 0.476, 0.386, 0.026, 0.198, 0.37, 0.335, dark);
      box(head, s * 0.568, 0.386, 0.026, 0.076, 0.284, 0.247, shirt);
      box(head, s * 0.604, 0.386, 0.026, 0.028, 0.12, 0.12, white).rotation.x =
        0.785;
    }
  } else if (style.accessory === 1) {
    box(head, 0, 0.87, 0, 1.02, 0.18, 0.938, shirt);
    box(head, 0, 1.006, 0, 0.838, 0.153, 0.805, shirt);
    box(head, 0, 1.129, 0, 0.217, 0.162, 0.209, white);
    box(head, 0, 0.865, -0.475, 0.2, 0.134, 0.036, white);
  } else if (style.accessory === 2) {
    for (let s of [-1, 1]) {
      box(head, s * 0.183, 0.344, -0.397, 0.313, 0.172, 0.068, tone);
      box(head, s * 0.19, 0.38, -0.435, 0.157, 0.022, 0.015, "#81cffa");
      box(head, s * 0.372, 0.38, -0.226, 0.04, 0.05, 0.36, dark);
    }
    box(head, 0, 0.37, -0.387, 0.12, 0.05, 0.052, dark);
  }
  if (style.item)
    try {
      const anchors = {
        head: [head, 0, 0.95, 0],
        face: [head, 0, 0.345, -0.4],
        back: [upper, 0, 0.48, 0.34],
        chest: [upper, 0, 0.5, -0.345],
      };
      for (const l of readItem(style.item).layers) {
        const [parent, x, y, z] = anchors[l.anchor];
        part(
          parent,
          x + l.xyz[0],
          y + l.xyz[1],
          z + l.xyz[2],
          ...l.size,
          l.color,
          l.shape,
        ).rotation.z = (l.angle * Math.PI) / 180;
      }
    } catch {}
  const limbs = [];
  for (let s of [-1, 1]) {
    const shoulder = group(upper, s * 0.595, 0.718, 0),
      elbow = group(shoulder, 0, -0.373, 0);
    box(shoulder, 0, -0.139, 0, 0.334, 0.471, 0.463, shirt);
    box(shoulder, 0, -0.233, 0, 0.341, 0.069, 0.47, white);
    box(elbow, 0, -0.12, 0, 0.31, 0.302, 0.401, jacket ? shirt : skin);
    box(elbow, 0, -0.269, 0, 0.323, 0.086, 0.411, dark);
    box(elbow, 0, -0.393, -0.017, 0.292, 0.21, 0.354, skin);
    const hip = group(body, s * 0.213, 0.84, 0),
      knee = group(hip, 0, -0.389, 0);
    box(hip, 0, -0.185, 0, 0.395, 0.409, 0.45, pants);
    box(knee, 0, -0.145, 0, 0.369, 0.342, 0.414, pants);
    box(knee, 0, -0.33, -0.057, 0.402, 0.192, 0.553, dark);
    box(knee, 0, -0.406, -0.069, 0.42, 0.09, 0.58, white);
    box(knee, 0, -0.333, -0.33, 0.37, 0.067, 0.033, shirt);
    box(knee, 0, -0.237, -0.222, 0.245, 0.045, 0.11, white);
    limbs.push({ s, shoulder, elbow, hip, knee });
  }
  let phase = 0;
  function pose(t, dt, move, jump, mode = "idle") {
    const wave = mode === "wave",
      run = mode === "run" || move;
    phase += dt * (run ? 12 : 2);
    let w = Math.sin(phase),
      breath = Math.sin(t * 0.0024);
    const hop = mode === "jump" ? Math.max(0, Math.sin(t * 0.0036)) * 0.35 : 0;
    jump = jump || hop > 0.01;
    body.position.y = hop + (run && !jump ? 0.067 * Math.abs(w) : 0);
    upper.position.y = 0.84 + breath * 0.011;
    upper.rotation.set(run ? -0.115 : 0, run ? 0.105 * w : 0, 0);
    head.rotation.y = run ? -0.09 * w : 0.085 * Math.sin(t * 0.0012);
    head.rotation.x = 0.027 * breath;
    for (let eye of eyes) eye.scale.y = t % 3970 < 115 ? 0.12 : 1;
    for (let { s, shoulder, elbow, hip, knee } of limbs) {
      const swing = s * w;
      hip.rotation.x = jump ? (s === 1 ? 0.94 : -0.28) : run ? swing * 0.73 : 0;
      knee.rotation.x = jump
        ? -0.64
        : run
          ? -Math.max(0, -Math.cos(phase) * s) * 0.87
          : 0;
      shoulder.rotation.z = s * (jump ? 1.78 : 0.09 + 0.018 * breath);
      shoulder.rotation.x = run ? -0.78 * swing : 0.035 * breath;
      elbow.rotation.z = 0;
      elbow.rotation.x = run ? 0.55 : 0.085;
      if (wave && s === 1) {
        shoulder.rotation.z = 2.22;
        elbow.rotation.z = 0.84 + Math.sin(t * 0.008) * 0.49;
      }
    }
  }
  return { root, pose };
}

export function readItem(item) {
  if (
    item?.version !== 1 ||
    typeof item.name !== "string" ||
    !item.name.trim() ||
    item.name.length > 32 ||
    !Array.isArray(item.layers) ||
    !item.layers.length ||
    item.layers.length > 12
  )
    throw Error("잘못된 아이템 파일입니다.");
  const layers = item.layers.map(
    ({ anchor, shape, color, xyz, size, angle }) => {
      const vec = (v, min, max) =>
        Array.isArray(v) &&
        v.length === 3 &&
        v.every((n) => Number.isFinite(n) && n >= min && n <= max);
      if (
        !["head", "face", "back", "chest"].includes(anchor) ||
        !["box", "disc", "gem", "cone", "round"].includes(shape) ||
        !hex(color, null) ||
        !vec(xyz, -1.5, 1.5) ||
        !vec(size, 0.02, 2) ||
        !Number.isFinite(angle) ||
        Math.abs(angle) > 180
      )
        throw Error("아이템 부품의 크기와 위치를 확인하세요.");
      return { anchor, shape, color, xyz, size, angle };
    },
  );
  return { version: 1, name: item.name.trim(), layers };
}
