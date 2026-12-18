export const sizes = {
  Baseplate: [48, 1, 48],
  Part: [4, 1, 4],
  Cylinder: [3, 3, 3],
  Ball: [3, 3, 3],
  Spawn: [4, 0.2, 4],
  Lava: [4, 0.5, 4],
  Tree: [1, 1, 1],
  Gem: [1, 1.6, 1],
  NPC: [1, 1, 1],
};
const colors = {
  Baseplate: "#8095aa",
  Part: "#589aff",
  Spawn: "#4ef5b4",
  Tree: "#209a72",
  Cylinder: "#a58cff",
  Ball: "#ff9f52",
  Lava: "#ff4524",
  Gem: "#ffce38",
  NPC: "#7657ee",
};
export function part(type, x = 0, y = 0, z = 0) {
  return {
    type,
    name: type,
    p: [x, y, z],
    s: [...sizes[type]],
    r: [0, 0, 0],
    color: colors[type],
    solid: !["Tree", "NPC", "Gem", "Lava"].includes(type),
    code: "",
  };
}
export function script(text) {
  const ops = {};
  for (const row of text.trim().split("\n")) {
    if (!row.trim()) continue;
    const [k, v, ...extra] = row.trim().split(/\s+/);
    if (
      !["spin", "float", "bounce"].includes(k) ||
      extra.length ||
      !Number.isFinite(+v) ||
      Math.abs(+v) > { spin: 360, float: 12, bounce: 35 }[k] ||
      (k !== "spin" && +v < 0)
    )
      throw Error(
        "명령 범위를 확인하세요 · spin ±360 / float 0~12 / bounce 0~35",
      );
    ops[k] = +v;
  }
  return ops;
}
export function parse(data) {
  const bad = () => {
    throw Error("유효한 Studio 프로젝트를 선택하세요.");
  };
  if (
    data?.version !== 1 ||
    !Array.isArray(data.parts) ||
    data.parts.length > 300 ||
    !data.parts.length
  )
    bad();
  for (const a of data.parts) {
    if (
      !a ||
      !Object.hasOwn(sizes, a.type) ||
      typeof a.name !== "string" ||
      a.name.length > 50 ||
      typeof a.solid !== "boolean" ||
      typeof a.code !== "string" ||
      a.code.length > 1000 ||
      !/^#[0-9a-f]{6}$/i.test(a.color)
    )
      bad();
    for (const k of ["p", "s", "r"])
      if (
        !Array.isArray(a[k]) ||
        a[k].length !== 3 ||
        a[k].some(
          (v) =>
            !Number.isFinite(v) ||
            Math.abs(v) > 5000 ||
            (k === "s" && (v < 0.05 || v > 500)),
        )
      )
        bad();
    script(a.code);
  }
  return data.parts;
}
export function legacy(bytes) {
  if (bytes.length !== 168 || bytes.some((x) => x > 1) || !bytes[3])
    throw Error("잘못된 .cworld 파일입니다.");
  return Array.from(bytes, (v, i) =>
    v
      ? part(
          i === 3 ? "Spawn" : "Part",
          4 * ((i % 7) - 3),
          i === 3 ? -0.1 : -0.5,
          -4 * Math.floor(i / 7),
        )
      : null,
  ).filter(Boolean);
}
export function exportGrid(parts) {
  const bytes = new Uint8Array(168);
  bytes[3] = 1;
  for (const a of parts) {
    if (!["Part", "Spawn", "Cylinder", "Ball"].includes(a.type)) continue;
    const x = Math.round(a.p[0] / 4) + 3,
      z = Math.round(-a.p[2] / 4);
    if (x >= 0 && x < 7 && z >= 0 && z < 24) bytes[z * 7 + x] = 1;
  }
  if (bytes.reduce((a, b) => a + b) < 2)
    throw Error("원점에서 -Z 방향 4 stud 지점에 파트를 추가하세요.");
  return bytes;
}

export function repeatDeck(source, count, axis, gap, rise) {
  if (
    !Number.isInteger(count) ||
    count < 1 ||
    count > 48 ||
    !["-Z", "+Z", "+X", "-X"].includes(axis) ||
    !Number.isFinite(gap) ||
    gap < 0 ||
    gap > 50 ||
    !Number.isFinite(rise) ||
    Math.abs(rise) > 20 ||
    !["Part", "Spawn", "Baseplate"].includes(source.type) ||
    source.r.some(Boolean)
  )
    throw Error("회전하지 않은 파트를 선택하고 개수와 간격을 확인하세요.");
  const dim = axis[1] === "X" ? 0 : 2,
    sign = axis[0] === "+" ? 1 : -1;
  const parts = Array.from({ length: count }, (_, i) => {
    const a = source.type === "Part" ? structuredClone(source) : part("Part");
    a.p = [...source.p];
    a.p[dim] +=
      sign * ((source.s[dim] - a.s[dim]) / 2 + (a.s[dim] + gap) * (i + 1));
    a.p[1] += (source.s[1] - a.s[1]) / 2 + rise * (i + 1);
    a.name = "Deck " + (i + 1);
    return a;
  });
  return parse({ version: 1, parts });
}
