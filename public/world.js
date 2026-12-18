import * as T from "./three.js";
export function world(k, S, R, id, tiles, size) {
  const { part, group } = k,
    avatar = id < 0,
    n = avatar ? 0 : id % 6;
  const [sky, horizon, top, rock, line] = [
    ["#51affe", "#dbf7ff", "#8bdc51", "#996447", "#d6fa82"],
    ["#412684", "#f2acff", "#9775ec", "#463762", "#70ffff"],
    ["#721b37", "#ffab52", "#54404c", "#301f34", "#ff780f"],
    ["#ff95cf", "#fff7c5", "#fff0da", "#ee83aa", "#ff53aa"],
    ["#090936", "#7950ae", "#344579", "#1a2044", "#17fffb"],
    ["#ff9051", "#fff1bd", "#ffc35a", "#bf6137", "#ffefaf"],
  ][n];
  R.domElement.style.background = avatar
    ? "radial-gradient(ellipse at 50% 45%,#535a75,#292c3c 68%,#1b1e29)"
    : "linear-gradient(" + sky + "," + horizon + " 61%," + sky + ")";
  S.fog = new T.Fog(horizon, 16, 53);
  S.add(new T.HemisphereLight(0xfffcff, 0xcfccff, 1.66));
  function light(c, v, x, y, z) {
    let l = new T.DirectionalLight(c, v);
    l.position.set(x, y, z);
    S.add(l);
  }
  light(0xfff6e1, 1.95, 5, 8, -5);
  light(0xc2eaff, 1.12, -5, 3, 6);
  const staticSet = group(S),
    gems = [],
    b = (...args) => part(staticSet, ...args);
  const shadow = part(
    S,
    0,
    0.012,
    0,
    1.22,
    0.018,
    0.89,
    avatar ? "#282b40" : rock,
    "disc",
  );
  if (avatar) {
    b(0, -0.19, 0, 3, 0.27, 3, "#262b40", "disc");
    b(0, -0.078, 0, 3.015, 0.035, 3.015, "#b6b4ff", "disc", true);
    b(0, -0.032, 0, 3, 0.064, 3, "#747a98", "disc");
    return { shadow, gems };
  }
  tiles.forEach(([u, v], i) => {
    let x = u * 4,
      z = v * 4;
    b(x, -0.16, z, size, 0.32, size, top);
    b(x, -0.38, z, size - 0.09, 0.12, size - 0.09, line, "box", true);
    b(x, -1.04, z, size - 0.21, 1.2, size - 0.21, rock);
    b(x, -1.99, z, size - 0.81, 0.71, size - 0.81, rock);
    for (let d of [-1, 1])
      for (let h of [-1, 1])
        b(x + d * 1.29, 0.006, z + h * 1.29, 0.23, 0.012, 0.23, line);
    if (i) {
      let g = group(S, x, 1, z);
      part(g, 0, 0, 0, 0.81, 1.17, 0.81, "#ffb015", "gem");
      part(g, 0, 0, 0, 0.61, 0.07, 0.61, "#fff87e", "box", true).rotation.y =
        Math.PI / 4;
      part(g, 0.46, 0.34, 0, 0.14, 0.29, 0.14, "#ffffaa", "gem", true);
      gems.push(g);
    }
  });
  for (let i = 0; i < 56; i++) {
    let x = (i % 2 ? 1 : -1) * (11 + ((i * 17) % 19)),
      z = 14 - Math.floor(i / 2) * 4.5,
      y = ((i * 13) % 11) - 6;
    if (
      tiles.some(([u, v]) => Math.abs(4 * u - x) < 5 && Math.abs(4 * v - z) < 5)
    )
      continue;
    b(x, y - 8, z, 5, 16, 5, rock);
    b(x, y, z, 5.35, 0.54, 5.35, top);
    if (n === 0) {
      b(x, y + 1.4, z, 0.67, 2.6, 0.67, "#79412a");
      for (let j = 0; j < 3; j++)
        b(
          x,
          y + 2.6 + j * 1.22,
          z,
          4 - j,
          3.2,
          4 - j,
          ["#147664", "#1a9966", "#42be64"][j],
          "cone",
        );
      if (i % 3 === 0) b(x + 1.45, y - 6, z + 2.65, 1.36, 13, 0.38, "#44ddff");
      b(x, 10 + (i % 5), z, 8, 1.2, 4, "#fffaff");
      b(x + 1, 11 + (i % 5), z, 3, 1, 3, "#fffaff");
    } else if (n === 1) {
      for (let j = -1; j <= 1; j++)
        b(
          x + j,
          y + 2,
          z,
          1.9,
          j ? 5 : 9,
          2,
          j ? "#6febff" : "#ef70ff",
          "gem",
        ).rotation.z = -j * 0.43;
    } else if (n === 2) {
      b(x, y + 2, z, 3.7, 4, 3.7, rock);
      b(x, y + 4, z, 3.8, 0.25, 3.8, line, "box", true);
      b(x, y - 3, z + 2.6, 0.64, 7, 0.2, line, "box", true);
    } else if (n === 3) {
      b(x, y + 2, z, 0.39, 4, 0.39, "#fffcf6");
      b(
        x,
        y + 4,
        z,
        3,
        0.75,
        3,
        i % 2 ? "#65eddd" : "#ff6684",
        "disc",
      ).rotation.x = 1.57;
      b(x, y + 4, z + 0.41, 1.6, 0.12, 1.6, "#fffacc", "disc").rotation.x =
        1.57;
    } else if (n === 4) {
      b(x, y + 4, z, 4, 8, 4, rock);
      for (let j = 0; j < 8; j++)
        b(
          x,
          y + j + 0.72,
          z,
          4.1,
          0.13,
          4.1,
          i % 2 ? line : "#ff50cb",
          "box",
          true,
        );
    } else {
      for (let j = 0; j < 5; j++)
        b(x, y + j * 0.75 + 0.58, z, 5 - j, 0.75, 5 - j, top);
      b(x + 2, y + 1.3, z + 2, 0.56, 2.3, 0.56, "#278559");
    }
  }
  if (n === 2) b(0, -7, -38, 120, 0.3, 180, "#ff571a", "box", true);
  if (!R.software) {
    const batches = new Map();
    for (const m of staticSet.children) {
      const key = m.geometry.id + "-" + m.material.id;
      if (!batches.has(key)) batches.set(key, []);
      batches.get(key).push(m);
    }
    staticSet.clear();
    for (const list of batches.values()) {
      const m = new T.InstancedMesh(
        list[0].geometry,
        list[0].material,
        list.length,
      );
      list.forEach((item, i) => {
        item.updateMatrix();
        m.setMatrixAt(i, item.matrix);
      });
      staticSet.add(m);
    }
  }
  return { shadow, gems };
}

// Static, level decks only. Project the space between the closest edges.
export function walkways(decks) {
  const paths = [];
  for (let i = 0; i < decks.length; i++)
    for (let j = 0; j < i; j++) {
      const [x, z, w, d, h] = decks[i],
        [u, v, a, b, y] = decks[j];
      if (Math.abs(y - h) > 0.001) continue;
      const l = Math.max(x - w / 2, u - a / 2),
        r = Math.min(x + w / 2, u + a / 2);
      const t = Math.max(z - d / 2, v - b / 2),
        s = Math.min(z + d / 2, v + b / 2);
      const dx = Math.max(0, l - r),
        dz = Math.max(0, t - s);
      if (!(dx || dz) || Math.hypot(dx, dz) > 5.000001) continue;
      if (dx && dz) {
        const sx = Math.sign(x - u),
          sz = Math.sign(z - v);
        paths.push([sx > 0 ? r : l, sz > 0 ? s : t, dx * sx, dz * sz, h, true]);
      } else
        paths.push([
          Math.min(l, r),
          Math.min(t, s),
          Math.max(l, r),
          Math.max(t, s),
          h,
          false,
        ]);
    }
  return (x, z, y) =>
    paths.some(([a, b, c, d, h, diag]) => {
      if (Math.abs(y - h) > 0.001) return false;
      if (!diag) return x >= a && x <= c && z >= b && z <= d;
      const k = Math.min(
        1,
        Math.max(0, ((x - a) * c + (z - b) * d) / (c * c + d * d)),
      );
      return Math.hypot(x - a - k * c, z - b - k * d) <= 0.45;
    });
}
