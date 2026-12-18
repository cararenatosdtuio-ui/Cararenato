"use client";
import { useEffect, useState } from "react";
export function useStudio(uid?: string) {
  const [data, set] = useState<{ projects: any[]; items: any[] }>({
    projects: [],
    items: [],
  });
  useEffect(() => {
    let active = true;
    set({ projects: [], items: [] });
    if (!uid) return;
    async function check() {
      try {
        const res = await fetch("/api/studio", { cache: "no-store" });
        const x: any = await res.json();
        if (active && res.ok) set(x);
      } catch {}
    }
    check();
    const t = setInterval(check, 8000);
    window.addEventListener("focus", check);
    return () => {
      active = false;
      clearInterval(t);
      window.removeEventListener("focus", check);
    };
  }, [uid]);
  return data;
}
export default function Studio({ uid }: { uid: string }) {
  const { projects } = useStudio(uid);
  const [pc, PC] = useState(false);
  useEffect(() => {
    PC(
      /Windows/i.test(navigator.userAgent) &&
        !/Android|iPhone|iPad/i.test(navigator.userAgent),
    );
  }, []);
  const [code, C] = useState(""),
    [msg, M] = useState("");
  async function act(op: string) {
    C("");
    M("연결 확인 중…");
    try {
      const res = await fetch("/api/studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ op }),
      });
      const x: any = await res.json();
      if (!res.ok) throw Error(x.error);
      if (op === "link") {
        C(x.code);
        M("앱이 열리지 않으면 Studio 설치 후 다시 실행하세요.");
        location.href = "cararenato-studio://link/" + x.code;
      } else M("모든 Studio 연결이 해제되었습니다.");
    } catch (e: any) {
      M(e.message);
    }
  }
  return (
    <div className="studioConnect">
      <h3>내 작업실</h3>
      <p>
        Windows에서 앱을 설치한 뒤 계정을 연결하세요. 편집 내용은 비공개로 자동
        저장됩니다.
      </p>
      {pc ? (
        <button className="primary" onClick={() => act("link")}>
          Studio 실행 및 연결
        </button>
      ) : (
        <p>Studio는 Windows PC에서만 실행할 수 있습니다.</p>
      )}{" "}
      <button onClick={() => act("revoke")}>모든 연결 해제</button>
      <p role="status">{msg}</p>
      {code && (
        <details>
          <summary>앱에서 직접 연결하기</summary>
          <p>
            Studio → 계정 연결에 붙여넣으세요. 3분간 한 번만 사용할 수 있습니다.
            코드를 공유하지 마세요.
          </p>
          <input
            readOnly
            aria-label="Studio 연결 코드"
            value={code}
            onFocus={(e) => e.target.select()}
          />
        </details>
      )}
      <h3>내 프로젝트 · {projects.length}</h3>
      {projects.map((x, i) => (
        <div key={i}>
          <b>{x.name}</b>
          <span>
            {x.published ? "공개 버전 있음" : "비공개"} ·{" "}
            {new Date(x.ts).toLocaleString("ko-KR")}
          </span>
        </div>
      ))}
    </div>
  );
}
