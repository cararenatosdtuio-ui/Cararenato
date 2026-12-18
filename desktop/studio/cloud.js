import { readRbxlFile } from "./rbxl.mjs";
const $ = (id) => document.getElementById(id);
const endpoint =
  "https://cararenato-worlds.bracedpenny128.chatgpt.site/api/studio";
function stored(k) {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
}
export function studioCloud(snapshot, load) {
  let account = stored("studioAccount"),
    doc = stored("studioDraft"),
    timer,
    queue = Promise.resolve(),
    ready = false;
  const status = (text) => ($("cloudStatus").textContent = text);
  function label() {
    $("connect").textContent = account ? "@" + account.username : "계정 연결";
    $("disconnect").hidden = !account;
    const importButton = $("rbxl");
    if (importButton) importButton.hidden = !account?.importRbxl;
    $("projectName").value = doc?.name || "나의 월드";
  }
  function persist() {
    localStorage.setItem("studioDraft", JSON.stringify(doc));
  }
  function fresh() {
    doc = {
      id: crypto.randomUUID(),
      rev: 0,
      name: "나의 월드",
      uid: account?.uid,
    };
    persist();
    label();
  }
  async function api(op, data = {}, key = account?.token) {
    if (!key) throw Error("먼저 계정을 연결하세요.");
    const r = await fetch(endpoint, {
      method: "POST",
      credentials: "omit",
      body: JSON.stringify({ ...data, op, key }),
      signal: AbortSignal.timeout(15000),
    });
    const v = await r.json();
    if (!r.ok) throw Error(v.error || "서버 연결 실패");
    return v;
  }
  function push(op) {
    clearTimeout(timer);
    timer = undefined;
    const target = doc,
      project = JSON.parse(snapshot()),
      name = doc.name,
      owner = account;
    if (!owner || owner.uid !== target.uid) return;
    status("동기화 중…");
    queue = queue
      .then(async () => {
        if (account !== owner) return;
        let x;
        const model = JSON.stringify(project);
        if (
          model.length <= 800000 &&
          new TextEncoder().encode(model).length <= 800000
        ) {
          x = await api(op, { id: target.id, project, name, rev: target.rev });
        } else {
          const upload = crypto.randomUUID();
          let seq = 0,
            chunk = [],
            size = 0;
          async function sendChunk() {
            if (!chunk.length) return;
            if (account !== owner) throw Error("계정 연결이 변경되었습니다.");
            status("대용량 프로젝트 동기화 중 · " + (seq + 1) + "번째 조각");
            await api("chunk", {
              id: target.id,
              upload,
              seq,
              project: { version: 1, parts: chunk },
            });
            seq++;
            chunk = [];
            size = 0;
          }
          for (const part of project.parts) {
            const len = JSON.stringify(part).length + 1;
            if (size + len > 100000 && chunk.length) await sendChunk();
            chunk.push(part);
            size += len;
          }
          await sendChunk();
          x = await api(op + "Chunks", {
            id: target.id,
            upload,
            count: seq,
            name,
            rev: target.rev,
          });
        }
        target.rev = x.ts;
        if (target === doc) {
          persist();
          status(op === "publish" ? "공개 완료" : "계정에 저장됨");
        }
      })
      .catch((e) => {
        status("동기화 실패 · " + e.message);
        if (op === "publish") alert(e.message);
      });
  }
  function changed() {
    if (!ready || !account || doc?.uid !== account.uid) return;
    clearTimeout(timer);
    status("저장 대기 중");
    timer = setTimeout(() => push("save"), 1800);
  }
  async function pair(key) {
    const a = await api("pair", {}, key.trim());
    if (
      !confirm(
        "@" +
          a.username +
          " 계정에 현재 프로젝트를 비공개로 저장하고 이후 편집을 동기화할까요? 본인 계정인지 확인하세요.",
      )
    ) {
      await api("disconnect", {}, a.token);
      return;
    }
    clearTimeout(timer);
    account = a;
    localStorage.setItem("studioAccount", JSON.stringify(a));
    if (!doc.uid) {
      doc.uid = a.uid;
      persist();
    } else if (doc.uid !== account.uid) fresh();
    label();
    $("cloud").close();
    push("save");
  }
  async function list() {
    $("projects").replaceChildren();
    if (!account) return;
    const rows = await api("list");
    for (const row of rows) {
      const b = document.createElement("button");
      b.textContent = row.name + " · " + new Date(row.ts).toLocaleString();
      b.onclick = async () => {
        try {
          if (!confirm("현재 작업을 닫고 이 프로젝트를 여시겠습니까?")) return;
          if (timer) push("save");
          await queue;
          const x = await api("open", { id: row.id });
          ready = false;
          let project = x.project;
          if (x.chunked) {
            project = { version: 1, parts: [] };
            for (let seq = 0; seq < x.chunked.count; seq++) {
              status(
                "계정에서 불러오는 중 · " + (seq + 1) + "/" + x.chunked.count,
              );
              const piece = await api("openChunk", {
                id: row.id,
                upload: x.chunked.upload,
                seq,
              });
              for (const part of piece.parts) project.parts.push(part);
            }
          }
          doc = { uid: account.uid, id: row.id, rev: x.ts, name: x.name };
          persist();
          label();
          load(project);
          $("cloud").close();
          status("계정에서 열림");
        } catch (e) {
          alert(e.message);
        } finally {
          ready = true;
        }
      };
      $("projects").append(b);
    }
  }
  $("connect").onclick = () => {
    $("cloud").showModal();
    list().catch((e) => status(e.message));
  };
  $("closeCloud").onclick = () => $("cloud").close();
  $("pair").onclick = () => {
    const key = $("linkCode").value;
    $("linkCode").value = "";
    pair(key).catch((e) => alert(e.message));
  };
  $("disconnect").onclick = async () => {
    try {
      await api("disconnect");
    } catch (e) {
      alert(
        "앱에서 연결을 지웁니다. 서버 연결은 사이트에서 해제할 수 있습니다.",
      );
    }
    clearTimeout(timer);
    account = null;
    localStorage.removeItem("studioAccount");
    label();
    $("cloud").close();
    status("로컬 모드");
  };
  $("projectName").onchange = () => {
    doc.name = $("projectName").value.trim() || "나의 월드";
    persist();
    label();
    changed();
  };
  $("publish").onclick = () => {
    if (!account) return $("connect").click();
    if (
      confirm(
        "현재 게임의 7×24 격자 발판을 공개할까요? 높이·회전·장식·스크립트는 비공개 원본에만 보관됩니다.",
      )
    )
      push("publish");
  };
  if (!doc) fresh();
  label();
  return {
    flush() {
      if (timer) push("save");
    },
    changed,
    fresh,
    importRbxl: async (file) => {
      const rights = await api("rights");
      if (!rights.importRbxl) throw Error("최고 관리자 전용 기능입니다.");
      status("RBXL 읽는 중…");
      try {
        return await readRbxlFile(file, (at, total) =>
          status("RBXL 읽는 중 · " + Math.floor((at * 100) / total) + "%"),
        );
      } finally {
        status("RBXL 읽기 종료");
      }
    },
    saveItem: async (item) => {
      await api("item", { item });
      alert("아바타 → 장신구에 저장했습니다.");
    },
    start() {
      ready = true;
      const key = location.hash.slice(1);
      if (key) {
        location.replace("#");
        pair(key).catch((e) => alert(e.message));
      } else if (account) {
        api("rights")
          .then((x) => {
            account.importRbxl = x.importRbxl;
            label();
            localStorage.setItem("studioAccount", JSON.stringify(account));
          })
          .catch(() => {});
        changed();
      }
    },
  };
}
