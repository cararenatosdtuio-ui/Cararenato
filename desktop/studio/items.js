import {studioRig} from "./rigs.mjs";
import * as T from "../../public/three.js";
import { kit, readItem } from "../../public/rig.js";
import { renderer } from "../../public/software.js";
import { OrbitControls } from "./OrbitControls.js";

export function itemWorkshop(saveAs, saveItem) {
  const $ = (id) => document.getElementById(id),
    dialog = $("items"),
    select = $("layers");
  const layer = (anchor, shape, color, xyz, size, angle = 0) => ({
    anchor,
    shape,
    color,
    xyz,
    size,
    angle,
  });
  function preset(type) {
    const data = [
      [
        "별빛 왕관",
        [
          layer("head", "disc", "#ffb845", [0, 0, 0], [1.04, 0.17, 1]),
          ...[-1, 0, 1].map((i) =>
            layer(
              "head",
              "gem",
              i ? "#ffd570" : "#6df2ff",
              [i * 0.31, 0.15, -0.32],
              [0.29, 0.55, 0.29],
              -i * 15,
            ),
          ),
        ],
      ],
      [
        "네온 고글",
        [-1, 1].map((i) =>
          layer(
            "face",
            "round",
            "#31e5ed",
            [i * 0.18, 0, 0],
            [0.35, 0.19, 0.09],
          ),
        ),
      ],
      [
        "오로라 날개",
        [-1, 1].flatMap((i) => [
          layer(
            "back",
            "gem",
            "#9970fc",
            [i * 0.64, 0.18, 0],
            [0.48, 1.42, 0.21],
            -i * 40,
          ),
          layer(
            "back",
            "gem",
            "#54bff9",
            [i * 0.59, -0.16, 0],
            [0.35, 1.13, 0.17],
            -i * 63,
          ),
        ]),
      ],
      [
        "수정 배지",
        [layer("chest", "gem", "#57f2c9", [0, 0, 0], [0.32, 0.47, 0.18])],
      ],
    ][type];
    return { version: 1, name: data[0], layers: data[1] };
  }
  let item = preset(0),
    idx = 0,
    render,
    controls,
    scene,
    cam,
    parts,
    model;
  function redraw() {
    if (!dialog.open) return;
    if (model) {
      scene.remove(model.root);
      parts.dispose();
    }
    parts = kit();
    model = studioRig(parts, scene, $("itemRig").value, { color: "#6469df", item });
    model.root.rotation.y = Math.PI;
    render.render(scene, cam);
    try {
      localStorage.setItem("studioItem", JSON.stringify(item));
    } catch {}
  }
  function edit() {
    $("itemName").value = item.name;
    select.replaceChildren(
      ...item.layers.map(
        (a, i) =>
          new Option(
            i +
              1 +
              " · " +
              { head: "머리", face: "얼굴", back: "등", chest: "가슴" }[
                a.anchor
              ],
            i,
          ),
      ),
    );
    select.selectedIndex = idx;
    const l = item.layers[idx];
    for (const k of ["anchor", "shape", "color", "angle"]) {
      const input = $("item" + k);
      input.value = l[k];
      input.oninput = () => {
        l[k] = k === "angle" ? +input.value : input.value;
        redraw();
        if (k === "anchor") edit();
      };
    }
    for (const k of ["xyz", "size"]) {
      const box = $(k);
      box.replaceChildren();
      for (let i = 0; i < 3; i++) {
        const input = document.createElement("input");
        input.type = "number";
        input.min = k === "size" ? 0.02 : -1.5;
        input.max = k === "size" ? 2 : 1.5;
        input.step = 0.01;
        input.value = l[k][i];
        input.title = "XYZ"[i];
        input.oninput = () => {
          if (input.value !== "" && input.checkValidity()) {
            l[k][i] = +input.value;
            redraw();
          }
        };
        input.onchange = () => (input.value = l[k][i]);
        box.append(input);
      }
    }
    $("copyLayer").disabled = item.layers.length >= 12;
    $("dropLayer").disabled = item.layers.length === 1;
    redraw();
  }
  function face(back = false) {
    cam.position.set(0.3, 1.8, back ? -5.5 : 5.5);
    controls.target.set(0, 1.65, 0);
    controls.update();
  }
  $("workshop").onclick = () => {
    dialog.showModal();
    if (!render) {
      render = renderer();
      render.setSize(342, 380);
      $("dummy").append(render.domElement);
      scene = new T.Scene();
      scene.background = new T.Color("#23293b");
      scene.fog = new T.Fog("#23293b", 50, 60);
      cam = new T.PerspectiveCamera(42, 342 / 380, 0.05, 60);
      scene.add(new T.HemisphereLight(0xffffff, 0xc9beff, 2));
      const lamp = new T.DirectionalLight(0xffffff, 2);
      lamp.position.set(3, 6, 4);
      scene.add(lamp);
      controls = new OrbitControls(cam, render.domElement);
      controls.minDistance = 1;
      controls.maxDistance = 9;
      controls.addEventListener("change", () => render.render(scene, cam));
      try {
        item = readItem(JSON.parse(localStorage.studioItem));
      } catch {}
    }
    face(item.layers[idx].anchor === "back");
    edit();
  };
  $("itemRig").onchange=redraw;
  $("itemName").oninput = (e) => (item.name = e.target.value);
  $("itemClose").onclick = () => dialog.close();
  $("itemPreset").onchange = (e) => {
    if (e.target.value === "") return;
    const i = +e.target.value;
    e.target.value = "";
    if (!confirm("현재 아이템을 템플릿으로 교체할까요?")) return;
    item = preset(i);
    idx = 0;
    face(i === 2);
    edit();
  };
  select.onchange = () => {
    idx = select.selectedIndex;
    edit();
  };
  $("copyLayer").onclick = () => {
    item.layers.push(structuredClone(item.layers[idx]));
    idx = item.layers.length - 1;
    edit();
  };
  $("dropLayer").onclick = () => {
    item.layers.splice(idx, 1);
    idx = 0;
    edit();
  };
  $("itemCloud").onclick=async()=>{try{await saveItem(readItem(item))}catch(e){alert(e.message)}}
  $("itemSave").onclick = () => {
    try {
      saveAs("Cararenato.citem", JSON.stringify(readItem(item)));
    } catch (e) {
      alert(e.message);
    }
  };
  $("itemFile").onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      item = readItem(JSON.parse(await file.text()));
      idx = 0;
      face(item.layers[0].anchor === "back");
      edit();
    } catch {
      alert("올바른 .citem을 선택하세요.");
    }
  };
}
