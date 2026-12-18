import * as T from "./three.js";
// Depth-buffered fallback for devices where WebGL is unavailable.
export function renderer() {
  let surface = document.createElement("canvas");
  try {
    if (surface.getContext("webgl2", { antialias: true, alpha: true })) {
      const r = new T.WebGLRenderer({
        canvas: surface,
        alpha: true,
        antialias: true,
      });
      r.setClearColor(0, 0);
      return r;
    }
  } catch {}
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d");
  let img,
    zbuf,
    ratio = 1;
  const clip = new T.Matrix4(),
    mv = new T.Matrix4(),
    frustum = new T.Frustum(),
    normal = new T.Matrix3();
  const light = new T.Vector3(0.42, 0.82, -0.4).normalize(),
    c = new T.Color(),
    n = new T.Vector3();
  let screen = new Float32Array(4096);
  function tri(a, b, d, w, h, r, g, bl) {
    const x = screen[a],
      y = screen[a + 1],
      z = screen[a + 2],
      x1 = screen[b],
      y1 = screen[b + 1],
      z1 = screen[b + 2],
      x2 = screen[d],
      y2 = screen[d + 1],
      z2 = screen[d + 2];
    if (z <= 0 || z1 <= 0 || z2 <= 0) return;
    const dx = x1 - x,
      dy = y1 - y,
      ex = x2 - x,
      ey = y2 - y,
      area = dx * ey - dy * ex;
    if (area >= -0.001) return;
    const l = Math.max(0, Math.ceil(Math.min(x, x1, x2))),
      t = Math.max(0, Math.ceil(Math.min(y, y1, y2))),
      right = Math.min(w - 1, Math.floor(Math.max(x, x1, x2))),
      bottom = Math.min(h - 1, Math.floor(Math.max(y, y1, y2)));
    if (l > right || t > bottom) return;
    const ux = ey / area,
      uy = -ex / area,
      vx = -dy / area,
      vy = dx / area,
      k = screen[a + 3],
      dk = screen[b + 3] - k,
      ek = screen[d + 3] - k;
    const pixels = img.data;
    for (let py = t; py <= bottom; py++) {
      let u = (l - x) * ux + (py - y) * uy,
        v = (l - x) * vx + (py - y) * vy,
        off = py * w + l;
      for (let px = l; px <= right; px++, off++, u += ux, v += vx) {
        if (u < -0.00001 || v < -0.00001 || u + v > 1.00001) continue;
        const iz = z + (z1 - z) * u + (z2 - z) * v;
        if (iz <= zbuf[off]) continue;
        zbuf[off] = iz;
        let i = off * 4,
          shade = k + dk * u + ek * v;
        pixels[i] = r * shade;
        pixels[i + 1] = g * shade;
        pixels[i + 2] = bl * shade;
        pixels[i + 3] = 255;
      }
    }
  }
  return {
    domElement: canvas,
    software: true,
    dispose() {
      img = zbuf = null;
    },
    setPixelRatio(v) {
      ratio = v;
    },
    setSize(width, height) {
      const scale = Math.min(
        ratio,
        Math.sqrt(570000 / Math.max(1, width * height)),
      );
      const w = (canvas.width = Math.max(1, Math.round(width * scale))),
        h = (canvas.height = Math.max(1, Math.round(height * scale)));
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      img = ctx.createImageData(w, h);
      zbuf = new Float32Array(w * h);
    },
    render(scene, cam) {
      if (!img) return;
      const { width: w, height: h } = canvas;
      zbuf.fill(0);
      img.data.fill(0);
      cam.updateMatrixWorld();
      scene.updateMatrixWorld();
      frustum.setFromProjectionMatrix(
        clip.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
      );
      scene.traverseVisible((m) => {
        if (
          !m.isMesh ||
          !m.material.visible ||
          m.material.opacity === 0 ||
          !frustum.intersectsObject(m)
        )
          return;
        mv.multiplyMatrices(cam.matrixWorldInverse, m.matrixWorld);
        let distance = -mv.elements[14];
        if (distance > scene.fog.far + 4) return;
        normal.getNormalMatrix(m.matrixWorld);
        const e = clip.multiplyMatrices(cam.projectionMatrix, mv).elements;
        const attr = m.geometry.attributes,
          pos = attr.position.array,
          norm = attr.normal.array,
          idx = m.geometry.index?.array;
        if (screen.length < attr.position.count * 4)
          screen = new Float32Array(attr.position.count * 4);
        for (let i = 0, j = 0; i < pos.length; i += 3, j += 4) {
          const x = pos[i],
            y = pos[i + 1],
            z = pos[i + 2],
            depth = e[3] * x + e[7] * y + e[11] * z + e[15],
            iz = depth < 0.05 ? 0 : 1 / depth;
          screen[j] =
            ((1 + (e[0] * x + e[4] * y + e[8] * z + e[12]) * iz) * w) / 2;
          screen[j + 1] =
            ((1 - (e[1] * x + e[5] * y + e[9] * z + e[13]) * iz) * h) / 2;
          screen[j + 2] = iz;
          n.fromArray(norm, i).applyNormalMatrix(normal);
          screen[j + 3] = m.material.isMeshBasicMaterial
            ? 1
            : 0.75 + 0.11 * n.y + 0.31 * Math.max(0, n.dot(light));
        }
        c.copy(m.material.color)
          .lerp(
            scene.fog.color,
            T.MathUtils.smoothstep(distance, scene.fog.near, scene.fog.far),
          )
          .convertLinearToSRGB();
        let r = c.r * 255,
          g = c.g * 255,
          b = c.b * 255;
        if (idx) {
          for (let k = 0; k < idx.length; k += 3)
            tri(idx[k] * 4, idx[k + 1] * 4, idx[k + 2] * 4, w, h, r, g, b);
        } else
          for (let k = 0; k < attr.position.count * 4; k += 12)
            tri(k, k + 4, k + 8, w, h, r, g, b);
      });
      ctx.putImageData(img, 0, 0);
    },
  };
}
