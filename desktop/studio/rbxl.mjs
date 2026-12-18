import { Decompress } from "../../vendor/fzstd.mjs";
// Independently implemented binary place reader. Static geometry only.
// Format reference: https://dom.rojo.space/binary.html
import { part, parse } from "./project.mjs";
const fail = () => {
  throw Error("지원하지 않거나 손상된 RBXL입니다.");
};
const dec = new TextDecoder();
function reader(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let p = 0;
  const take = (n) => {
    if (n < 0 || p + n > bytes.length) fail();
    const a = bytes.subarray(p, p + n);
    p += n;
    return a;
  };
  const u = () => {
    const at = p;
    take(4);
    return v.getUint32(at, true);
  };
  const f = () => {
    const at = p;
    take(4);
    return v.getFloat32(at, true);
  };
  return {
    take,
    u,
    f,
    b: () => take(1)[0],
    str: () => dec.decode(take(u())),
    get left() {
      return bytes.length - p;
    },
  };
}
export function lz4(data, size) {
  const out = new Uint8Array(size);
  let i = 0,
    o = 0;
  const read = () => {
    if (i >= data.length) fail();
    return data[i++];
  };
  const len = (n) => {
    if (n === 15) {
      let b;
      do {
        b = read();
        n += b;
      } while (b === 255);
    }
    return n;
  };
  while (i < data.length) {
    const t = read(),
      l = len(t >> 4);
    if (i + l > data.length || o + l > size) fail();
    out.set(data.subarray(i, i + l), o);
    i += l;
    o += l;
    if (i === data.length) break;
    const d = read() | (read() << 8),
      m = len(t & 15) + 4;
    if (!d || d > o || o + m > size) fail();
    for (let j = 0; j < m; j++) {
      out[o] = out[o - d];
      o++;
    }
  }
  if (o !== size) fail();
  return out;
}
// Restrict frame header/window, declared size and framing before decompression.
export function unZstd(raw, size, maxWindow = Infinity) {
  if (raw.length < 6) fail();
  const flag = raw[4],
    single = !!(flag & 32),
    check = !!(flag & 4),
    fs = flag >> 6,
    dict = flag & 3;
  if (dict || flag & 8) fail();
  let p = 5;
  if (!single) {
    const w = raw[p++],
      base = 2 ** (10 + (w >> 3));
    if (base + (base / 8) * (w & 7) > maxWindow) fail();
  }
  const n = fs === 0 ? (single ? 1 : 0) : 2 ** fs;
  if (p + n > raw.length) fail();
  let declared = 0;
  for (let i = 0; i < n; i++) declared += raw[p + i] * 2 ** (8 * i);
  if (fs === 1) declared += 256;
  if (n && declared !== size) fail();
  p += n;
  let last = false;
  while (!last) {
    if (p + 3 > raw.length) fail();
    const h = raw[p] | (raw[p + 1] << 8) | (raw[p + 2] << 16);
    p += 3;
    last = !!(h & 1);
    const t = (h >> 1) & 3,
      len = h >> 3;
    if (t === 3 || len > 131072) fail();
    p += t === 1 ? 1 : len;
    if (p > raw.length) fail();
  }
  if (p + (check ? 4 : 0) !== raw.length) fail();
  const out = new Uint8Array(size);
  let at = 0;
  const decoder = new Decompress((data) => {
    if (at + data.length > size) fail();
    out.set(data, at);
    at += data.length;
  });
  decoder.push(raw, true);
  if (at !== size) fail();
  return out;
}
const rot = {
  2: [0, 0, 0],
  3: [90, 0, 0],
  5: [0, 180, 180],
  6: [-90, 0, 0],
  7: [0, 180, 90],
  9: [0, 90, 90],
  10: [0, 0, 90],
  12: [0, -90, 90],
  13: [-90, -90, 0],
  14: [0, -90, 0],
  16: [90, -90, 0],
  17: [0, 90, 180],
  20: [0, 180, 0],
  21: [-90, -180, 0],
  23: [0, 0, 180],
  24: [90, 180, 0],
  25: [0, 0, -90],
  27: [0, -90, -90],
  28: [0, -180, -90],
  30: [0, 90, -90],
  31: [90, 90, 0],
  32: [0, 90, 0],
  34: [-90, 90, 0],
  35: [0, -90, 180],
};
const deg = 180 / Math.PI,
  rad = 1 / deg;
function euler(m) {
  const y = Math.asin(Math.max(-1, Math.min(1, m[2])));
  return (
    Math.abs(m[2]) < 0.9999999
      ? [Math.atan2(-m[5], m[8]), y, Math.atan2(-m[1], m[0])]
      : [Math.atan2(m[7], m[4]), y, 0]
  ).map((x) => x * deg);
}
function axis([x, y, z]) {
  x *= rad;
  y *= rad;
  z *= rad;
  const a = Math.cos(x),
    b = Math.sin(x),
    c = Math.cos(y),
    d = Math.sin(y),
    e = Math.cos(z),
    f = Math.sin(z);
  return euler([
    c * e + d * b * f,
    -c * f + d * b * e,
    d * a,
    a * f,
    a * e,
    -b,
    -d * e + c * b * f,
    d * f + c * b * e,
    c * a,
  ]);
}
const bits = new DataView(new ArrayBuffer(4));
function floats(r, n) {
  const b = r.take(n * 4);
  return Array.from({ length: n }, (_, i) => {
    const q =
      ((b[i] << 24) | (b[i + n] << 16) | (b[i + 2 * n] << 8) | b[i + 3 * n]) >>>
      0;
    bits.setUint32(0, ((q >>> 1) | (q << 31)) >>> 0);
    return bits.getFloat32(0);
  });
}
function vectors(r, n) {
  const [x, y, z] = [floats(r, n), floats(r, n), floats(r, n)];
  return x.map((a, i) => [a, y[i], z[i]]);
}
function hex(c) {
  return (
    "#" +
    c
      .map((x) =>
        Math.round(Math.max(0, Math.min(255, x)))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
function validateHeader(bytes) {
  if (
    bytes.length !== 32 ||
    dec.decode(bytes.subarray(0, 8)) !== "<roblox!" ||
    bytes[8] !== 137 ||
    bytes[9] !== 255 ||
    bytes[14] ||
    bytes[15]
  )
    fail();
}
function chunkHeader(bytes) {
  const r = reader(bytes);
  const tag = dec.decode(r.take(4)),
    compressed = r.u(),
    size = r.u();
  r.u();
  return { tag, compressed, size, length: compressed || size };
}
function consume(classes, tag, compressed, size, raw, maxWindow = Infinity) {
  const zstd =
    compressed &&
    raw[0] === 0x28 &&
    raw[1] === 0xb5 &&
    raw[2] === 0x2f &&
    raw[3] === 0xfd;
  const c = reader(
    compressed
      ? zstd
        ? unZstd(
            raw,
            size,
            Math.min(maxWindow, Math.max(16 * 1024 * 1024, size)),
          )
        : lz4(raw, size)
      : raw,
  );
  const id = c.u(),
    name = c.str();
  if (tag === "INST") {
    c.b();
    const n = c.u();
    if (n > c.left / 4) fail();
    if (["Part", "SpawnLocation"].includes(name))
      classes.set(id, { name, n, props: {} });
    return;
  }
  const cl = classes.get(id);
  if (!cl) return;
  const n = cl.n,
    t = c.b();
  if (
    ![
      "Name",
      "size",
      "Size",
      "CFrame",
      "CanCollide",
      "Color",
      "Color3uint8",
      "shape",
      "Shape",
    ].includes(name)
  )
    return;
  let values;
  if (name === "Name" && t === 1)
    values = Array.from({ length: n }, () => c.str());
  else if (name === "CanCollide" && t === 2)
    values = Array.from(c.take(n), Boolean);
  else if ((name === "size" || name === "Size") && t === 14)
    values = vectors(c, n);
  else if (name === "CFrame" && t === 16) {
    const rr = Array.from({ length: n }, () => {
      const k = c.b();
      if (!k) return euler(Array.from({ length: 9 }, () => c.f()));
      if (!rot[k]) fail();
      return axis(rot[k]);
    });
    values = vectors(c, n).map((p, i) => ({ p, r: rr[i] }));
  } else if ((name === "Color" || name === "Color3uint8") && t === 26) {
    const a = c.take(n * 3);
    values = Array.from({ length: n }, (_, i) =>
      hex([a[i], a[n + i], a[2 * n + i]]),
    );
  } else if (name === "Color" && t === 12)
    values = vectors(c, n).map((v) => hex(v.map((x) => x * 255)));
  else if ((name === "shape" || name === "Shape") && t === 18) {
    const a = c.take(n * 4);
    values = Array.from(
      { length: n },
      (_, i) =>
        ((a[i] << 24) |
          (a[i + n] << 16) |
          (a[i + 2 * n] << 8) |
          a[i + 3 * n]) >>>
        0,
    );
  }
  if (values) cl.props[name] = values;
}

// Legacy HTTP importer is bounded; the desktop file reader below has no app-set file cap.
export function readRbxl(bytes) {
  if (bytes.length > 8 * 1024 * 1024)
    throw Error("이전 Studio 서버 가져오기는 최대 8 MB입니다.");
  validateHeader(bytes.subarray(0, 32));
  const r = reader(bytes.subarray(32)),
    classes = new Map();
  let total = 0;
  while (r.left >= 16) {
    const { tag, compressed, size, length } = chunkHeader(r.take(16));
    total += size;
    if (total > 32 * 1024 * 1024 || size > 16 * 1024 * 1024)
      throw Error("이전 Studio 서버 압축 해제 범위를 초과했습니다.");
    const raw = r.take(length);
    if (tag.startsWith("END")) return finish(classes, 300);
    if (tag === "INST" || tag === "PROP")
      consume(classes, tag, compressed, size, raw, 16 * 1024 * 1024);
  }
  fail();
}
export async function readRbxlFile(file, progress = () => {}) {
  const bytes = async (a, b) =>
    new Uint8Array(await file.slice(a, b).arrayBuffer());
  validateHeader(await bytes(0, 32));
  const classes = new Map();
  for (let pos = 32; pos + 16 <= file.size; ) {
    const { tag, compressed, size, length } = chunkHeader(
      await bytes(pos, pos + 16),
    );
    pos += 16;
    if (length > file.size - pos) fail();
    if (tag.startsWith("END")) return finish(classes);
    if (tag === "INST" || tag === "PROP")
      consume(classes, tag, compressed, size, await bytes(pos, pos + length));
    pos += length;
    progress(pos, file.size);
  }
  fail();
}
function finish(classes, maxParts = Infinity) {
  const parts = [];
  for (const { name, n, props: p } of classes.values()) {
    if (!p.CFrame || !(p.size || p.Size)) continue;
    for (let i = 0; i < n; i++) {
      if (parts.length >= maxParts)
        throw Error("이전 Studio의 서버 가져오기 범위를 초과했습니다.");
      const shape = (p.shape || p.Shape)?.[i],
        type =
          name === "SpawnLocation"
            ? "Spawn"
            : shape === 0
              ? "Ball"
              : shape === 2
                ? "Cylinder"
                : "Part";
      const a = part(type);
      a.name = (p.Name?.[i] || name).slice(0, 50);
      a.p = p.CFrame[i].p;
      a.r = p.CFrame[i].r;
      a.s = (p.size || p.Size)[i];
      a.solid = p.CanCollide?.[i] ?? true;
      a.color = (p.Color3uint8 || p.Color)?.[i] || a.color;
      parts.push(a);
    }
  }
  return { version: 1, parts: parse({ version: 1, parts }) };
}
