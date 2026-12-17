import * as T from "./three.js";
export function renderer() {
  let domElement = document.createElement("canvas");
  try {
    if (domElement.getContext("webgl2", { antialias: true }))
      return new T.WebGLRenderer({ canvas: domElement, antialias: true });
  } catch {}
  domElement = document.createElement("canvas");
  let ctx = domElement.getContext("2d");
  return {
    domElement,
    setPixelRatio() {},
    dispose() {},
    setSize(w, h) {
      domElement.width = w;
      domElement.height = h;
    },
    render(scene, cam) {
      let { width: w, height: h } = domElement;
      cam.updateMatrixWorld();
      scene.updateMatrixWorld();
      ctx.fillStyle = scene.background.getStyle();
      ctx.fillRect(0, 0, w, h);
      let faces = [];
      scene.traverseVisible((m) => {
        if (!m.isMesh) return;
        let pts = [],
          mv = new T.Matrix4().multiplyMatrices(
            cam.matrixWorldInverse,
            m.matrixWorld,
          );
        for (let i = 0; i < 8; i++) {
          let v = new T.Vector3(
              (i & 1) - 0.5,
              ((i >> 1) & 1) - 0.5,
              ((i >> 2) & 1) - 0.5,
            ).applyMatrix4(mv),
            z = -v.z;
          v.applyMatrix4(cam.projectionMatrix);
          pts.push([((v.x + 1) * w) / 2, ((1 - v.y) * h) / 2, z]);
        }
        for (let [k, face] of [
          [0.78, [0, 1, 3, 2]],
          [0.92, [4, 6, 7, 5]],
          [0.75, [0, 2, 6, 4]],
          [0.65, [1, 5, 7, 3]],
          [1.17, [2, 3, 7, 6]],
          [0.5, [0, 4, 5, 1]],
        ]) {
          let f = face.map((i) => pts[i]);
          if (f.some((p) => p[2] < 0.08) || f.every((p) => p[2] > 48)) continue;
          let [a, b, c] = f;
          if ((b[0] - a[0]) * (c[1] - a[1]) < (b[1] - a[1]) * (c[0] - a[0]))
            continue;
          faces.push([
            f.reduce((s, p) => s + p[2], 0),
            f,
            m.material.color.clone().multiplyScalar(k).getStyle(),
          ]);
        }
      });
      faces.sort((a, b) => b[0] - a[0]);
      for (let [, f, c] of faces) {
        ctx.beginPath();
        for (let [x, y] of f) ctx.lineTo(x, y);
        ctx.closePath();
        ctx.fillStyle = c;
        ctx.fill();
      }
    },
  };
}
