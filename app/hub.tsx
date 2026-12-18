"use client";
import { useState, useEffect, useRef } from "react";
import { Download, Monitor, Smartphone } from "lucide-react";
export function Downloads() {
  return (
    <div className="downloads">
      <h2>
        <Download />앱 다운로드
      </h2>
      {["Player", "Studio", "Android-3D", "Android"].map((app, i) => (
        <a
          key={app}
          download
          href={"/Cararenato-" + app + (i >= 2 ? ".apk" : ".exe")}
        >
          <i>{i >= 2 ? <Smartphone /> : <Monitor />}</i>
          <span>
            Cararenato {app}
            <small>
              {i >= 2
                ? i === 2
                  ? "3D 테스트판 · Android 8 이상 · 별도 설치"
                  : "기존 버전 · Android 8 이상"
                : "Windows 10 및 11 · 64비트 EXE"}
            </small>
          </span>
          <Download />
        </a>
      ))}
      <details>
        <summary>설치와 조작 방법</summary>
        <p>
          Player 실행 후 Yes를 누르면 시작 메뉴와 게임 링크가 연결됩니다. 1~6
          키로 월드를 바꾸고 V로 상의 색상을 변경하세요. Ctrl+O로 프로젝트를
          엽니다.
        </p>
        <p>
          Studio 0.3은 Microsoft Edge WebView2 Runtime이 필요합니다. 파트를
          선택하고 축을 드래그하세요. F5 테스트 · Esc 종료 · Ctrl+S 프로젝트
          저장 · Ctrl+O 열기 · Ctrl+Z/Y 실행 취소 및 다시 실행
        </p>
        <p>iPhone과 iPad에서는 Safari의 홈 화면에 추가를 이용하세요.</p>
      </details>
      <small>Windows 미서명 · Android 테스트 서명 · 실기기 검증 전</small>
      <a href="/SHA256SUMS.txt" download>
        SHA-256 체크섬 받기
      </a>
    </div>
  );
}
export function Viewer({
  color,
  look,
  motion,
}: {
  color: string;
  look?: object;
  motion?: string;
}) {
  const control = useRef<any>(null);
  const current = useRef({ color, ...look, motion });
  useEffect(() => {
    current.current = { color, ...look, motion };
    control.current?.update(current.current);
  }, [color, look, motion]);
  let el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop: any;
    function run() {
      if (el.current)
        stop = control.current = (window as any).startGame(
          el.current,
          -1,
          current.current.color,
          [],
          () => {},
          null,
          current.current,
        );
    }
    if ((window as any).startGame) run();
    else window.addEventListener("game-ready", run);
    return () => {
      window.removeEventListener("game-ready", run);
      stop?.();
    };
  }, []);
  return (
    <div
      ref={el}
      className="viewer"
      style={{
        width: "min(390px,100%)",
        height: 360,
        overflow: "hidden",
        borderRadius: 15,
        touchAction: "none",
      }}
    />
  );
}
export function Hub({ tab, look, u, refresh, go, save, playMap }: any) {
  const [register, R] = useState(false),
    [changing, setChanging] = useState(false),
    [msg, M] = useState(""),
    [busy, B] = useState(false),
    [pc, C] = useState(true),
    [prog, P] = useState(0);
  async function send(op: string, fields: any = {}) {
    if (busy) return;
    M("");
    B(true);
    try {
      let r = await fetch("/api/hub", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, op }),
      });
      if (!r.ok) {
        M(((await r.json()) as any).error || "요청 실패");
        return;
      }
      if (["login", "register", "logout"].includes(op)) {
        const result = (await r.json()) as any;
        if (result.changeRequired) {
          setChanging(true);
          return;
        }
        if (result.admin) {
          location.hash = "admin";
          location.reload();
        } else {
          history.replaceState(null, "", "/");
          location.reload();
        }
        return;
      }
      await refresh();
      M("저장했습니다.");
    } catch {
      M("서버 연결을 확인하세요.");
    } finally {
      B(false);
    }
  }
  function form(op: string, placeholder: string, button: string, target = "") {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          let f = e.currentTarget;
          send(op, { body: new FormData(f).get("body"), target });
          f.reset();
        }}
      >
        <input name="body" required placeholder={placeholder} maxLength={400} />
        <button disabled={busy}>{button}</button>
      </form>
    );
  }
  function stream(kind: string) {
    return u.feed
      .filter((x: any) => x.kind === kind)
      .map((x: any) => (
        <div className="row" key={x.id}>
          <small>
            {x.nick} · {new Date(x.ts).toLocaleString("ko-KR")}
          </small>
          <p>{x.body}</p>
          {kind === "video" && (
            <video controls preload="metadata" src={"/api/media?id=" + x.id} />
          )}
          {kind === "music" && <audio controls src={"/api/media?id=" + x.id} />}
        </div>
      ));
  }
  function upload(e: any) {
    e.preventDefault();
    const f = e.target.file.files[0];
    if (!f || f.size > 25000000) {
      M("25 MB 이하의 파일을 선택하세요.");
      return;
    }
    const req = new XMLHttpRequest();
    req.open(
      "POST",
      "/api/media?title=" + encodeURIComponent(e.target.titleText.value),
    );
    req.upload.onprogress = (e) => P(Math.round((100 * e.loaded) / e.total));
    req.setRequestHeader("Content-Type", f.type);
    B(true);
    req.onloadend = () => {
      B(false);
      M(
        req.status === 200
          ? "업로드 완료"
          : "업로드 실패 · 파일 형식과 연결을 확인하세요.",
      );
      refresh();
    };
    req.send(f);
  }
  if (tab === 5)
    return (
      <section className="hub studio">
        <h2>Cararenato Studio</h2>
        <p>
          Studio에서 원본은 .cstudio로 저장하세요. 웹용 내보내기로 만든 .cworld
          파일을 올리면 7×24 격자의 발판 위치만 게시됩니다.
        </p>
        {u ? (
          <>
            <form
              className="login"
              onSubmit={async (e) => {
                e.preventDefault();
                let f = e.currentTarget as any;
                let file = f.project.files[0];
                if (file.size !== 168) return M("파일 형식이 잘못되었습니다.");
                let t = new Uint8Array(await file.arrayBuffer());
                if (t.some((v) => v > 1))
                  return M("올바른 프로젝트를 선택하세요.");
                send("world", {
                  body: f.worldName.value,
                  target: t.join(""),
                  update: f.update.value,
                });
              }}
            >
              <input
                name="worldName"
                required
                maxLength={50}
                placeholder="게임 이름"
              />
              <input type="file" accept=".cworld" name="project" required />
              <select name="update">
                <option value="">새 게임으로 게시</option>
                {u.feed
                  .filter((x: any) => x.kind === "world" && x.uid === u.id)
                  .map((x: any) => (
                    <option key={x.id} value={x.id}>
                      {x.body} 업데이트
                    </option>
                  ))}
              </select>
              <button className="primary" disabled={busy}>
                게시하기
              </button>
            </form>
            <p>{msg}</p>
            {u.feed
              .filter((x: any) => x.kind === "world")
              .map((x: any) => (
                <button key={x.id} onClick={() => playMap(x)}>
                  {x.body} · {x.nick} · 플레이
                </button>
              ))}
          </>
        ) : (
          <button onClick={() => go(16)}>로그인 후 게시</button>
        )}
        <Downloads />
      </section>
    );
  if (tab === 12)
    return (
      <section className="hub">
        <h2>라이브</h2>
        <p>
          현재 방송 송출 서버가 연결되지 않았습니다. OBS 스트림 키는 아직
          발급되지 않습니다.
        </p>
        <button onClick={() => go(11)}>동영상 보기</button>
      </section>
    );
  if (tab === 15)
    return (
      <section className="hub">
        <h2>VIP · 출시 예정</h2>
        <p>VIP 월 10,000원 · 평생 30,000원 · 아이템 5% 할인 예정</p>
        <p>VIP+ 월 30,000원 · 평생 50,000원 · 아이템 15% 할인 예정</p>
        <p>현재 결제와 혜택 적용은 지원하지 않습니다.</p>
      </section>
    );
  return (
    <section className={!u ? "hub auth" : tab === 6 ? "hub market" : "hub"}>
      {msg && <p role="status">{msg}</p>}
      {!u ? (
        <>
          <img className="authlogo" src="/mark.svg" alt="Cararenato" />
          <h2>
            {changing
              ? "Cararenato 관리자 비밀번호 설정"
              : register
                ? "Cararenato에 가입"
                : "Cararenato에 로그인"}
          </h2>
          <p>
            {changing
              ? "처음 로그인할 때 사용할 새 비밀번호를 설정해 주세요. 이후에는 임시 비밀번호가 만료됩니다."
              : register
                ? "계정을 만들고 게임 기록과 아바타를 저장하세요."
                : "아이디와 비밀번호를 입력해 주세요."}
          </p>
          <form
            className="login"
            onSubmit={(e) => {
              e.preventDefault();
              send(
                register ? "register" : "login",
                Object.fromEntries(new FormData(e.currentTarget)),
              );
            }}
          >
            <input
              name="username"
              placeholder="아이디 · 영문, 숫자, 밑줄 3~24자"
              autoComplete="username"
              readOnly={changing}
              required
            />
            {register && (
              <input name="nick" placeholder="닉네임" maxLength={20} required />
            )}
            <input
              type="password"
              autoComplete={register ? "new-password" : "current-password"}
              name="password"
              placeholder={
                register
                  ? "비밀번호 10자 이상"
                  : changing
                    ? "임시 비밀번호"
                    : "비밀번호"
              }
              readOnly={changing}
              minLength={register ? 10 : 1}
              maxLength={100}
              required
            />
            {changing && (
              <>
                <input
                  type="password"
                  name="newPassword"
                  autoComplete="new-password"
                  placeholder="새 비밀번호 10~100자"
                  minLength={10}
                  maxLength={100}
                  required
                />
                <input
                  type="password"
                  name="confirmPassword"
                  autoComplete="new-password"
                  placeholder="새 비밀번호 확인"
                  minLength={10}
                  maxLength={100}
                  required
                />
              </>
            )}
            <button className="primary" disabled={busy}>
              {busy
                ? "처리 중"
                : changing
                  ? "비밀번호 설정 후 로그인"
                  : register
                    ? "가입하기"
                    : "로그인"}
            </button>
          </form>
          <button
            onClick={() => {
              if (changing) setChanging(false);
              else R(!register);
              M("");
            }}
          >
            {register || changing ? "로그인으로 돌아가기" : "새 계정 만들기"}
          </button>
        </>
      ) : (
        <>
          {tab === 16 && (
            <>
              <h2>
                {u.nick} {u.admin ? "Ⓒ" : ""}
              </h2>
              <p>@{u.username}</p>
              <small>계정 ID {u.id}</small>
              {form("nick", "새 닉네임", "변경")}
              {u.admin && <button onClick={() => go(18)}>관리자 페이지</button>}
              <button onClick={() => send("logout")}>로그아웃</button>
            </>
          )}
          {tab === 6 && (
            <>
              <h2>마켓플레이스</h2>
              {[
                ["mint", "민트 재킷", "무료", "#1bd9aa"],
                ["gold", "골드 재킷", "95 Canato", "#fccc31"],
              ].map(([id, name, price, color]) => (
                <div className="row" key={id}>
                  <Viewer color={color} look={look} />
                  <h3>
                    {name} · {price}
                  </h3>
                  {JSON.parse(u.items).includes(id) ? (
                    <button
                      onClick={() => {
                        save({ color });
                        go(4);
                      }}
                    >
                      착용하기
                    </button>
                  ) : (
                    <button onClick={() => send("buy", { body: id })}>
                      구매하기
                    </button>
                  )}
                </div>
              ))}
            </>
          )}
          {(tab === 7 || tab === 8 || tab === 17) && (
            <>
              <h2>
                {tab === 7
                  ? "친구 찾기"
                  : tab === 8
                    ? "친구 메시지"
                    : "알림 · 친구 요청"}
              </h2>
              {!u.people.some((m: any) =>
                tab === 8
                  ? m.sent && m.received
                  : tab === 17
                    ? m.received && !m.sent
                    : true,
              ) && <p>아직 표시할 항목이 없습니다.</p>}
              {u.people
                .filter((m: any) =>
                  tab === 8
                    ? m.sent && m.received
                    : tab === 17
                      ? m.received && !m.sent
                      : true,
                )
                .map((m: any) => (
                  <div key={m.id} className="row">
                    <h3>
                      {m.nick} @{m.username}
                    </h3>
                    {tab === 8 ? (
                      <>
                        {u.feed
                          .filter(
                            (x: any) =>
                              x.kind === "dm" &&
                              (x.uid === m.id || x.target === m.id),
                          )
                          .reverse()
                          .map((x: any) => (
                            <p key={x.id}>
                              {x.nick} · {x.body}
                            </p>
                          ))}
                        {form("dm", "메시지", "전송", m.id)}
                      </>
                    ) : (
                      <div className="filters">
                        <button
                          onClick={() =>
                            send(m.sent ? "unfriend" : "friend", {
                              target: m.id,
                            })
                          }
                        >
                          {m.sent
                            ? m.received
                              ? "친구 삭제"
                              : "요청 취소"
                            : m.received
                              ? "수락"
                              : "친구 추가"}
                        </button>
                        <button
                          onClick={() =>
                            send(m.following ? "unfollow" : "follow", {
                              target: m.id,
                            })
                          }
                        >
                          {m.following ? "팔로우 취소" : "팔로우"}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
            </>
          )}
          {tab === 9 && (
            <>
              <h2>그룹</h2>
              {form("group", "그룹 이름", "생성 · 10 Canato")}
              {stream("group")}
            </>
          )}
          {tab === 10 && (
            <>
              <h2>커뮤니티</h2>
              {form("post", "커뮤니티에 글 남기기", "게시")}
              {stream("post")}
            </>
          )}
          {(tab === 11 || tab === 13) && (
            <>
              <h2>{tab === 11 ? "Cararenato TUBE" : "Cararenato Music"}</h2>
              <p>
                직접 제작하거나 이용 권한이 있는 파일만 업로드하세요. 최대 25 MB
              </p>
              <form className="login" onSubmit={upload}>
                <input name="titleText" placeholder="제목" required />
                <input
                  type="file"
                  name="file"
                  accept={
                    tab === 11
                      ? "video/mp4,video/webm"
                      : "audio/mpeg,audio/wav,audio/ogg,audio/mp4"
                  }
                  required
                />
                <button disabled={busy}>{busy ? prog + "%" : "업로드"}</button>
              </form>
              {stream(tab === 11 ? "video" : "music")}
            </>
          )}
          {tab === 14 && (
            <>
              <h2>
                {u.canato} Canato · {u.canto} Canto
              </h2>
              <p>한국 시간 기준 일일 접속 보상 10 Canto</p>
              <button onClick={() => send("exchange")}>
                100 Canto를 10 Canato로 교환
              </button>
              <h2>모의 구매</h2>
              <p>실제 결제와 화폐 지급은 이루어지지 않습니다.</p>
              <div className="filters">
                <button className={pc ? "active" : ""} onClick={() => C(true)}>
                  PC
                </button>
                <button
                  className={!pc ? "active" : ""}
                  onClick={() => C(false)}
                >
                  모바일
                </button>
              </div>
              {[100, 500, 1000, 5000, 10000, 50000, 100000].map((n, i) => (
                <button
                  key={n}
                  onClick={() =>
                    send("test", { body: i + "", target: pc ? "pc" : "mobile" })
                  }
                >
                  {n.toLocaleString()}원 ·{" "}
                  {
                    (pc
                      ? [12, 60, 132, 920, 1640, 8900, 61000]
                      : [10, 50, 110, 600, 1200, 7000, 50000])[i]
                  }{" "}
                  Canato
                </button>
              ))}
              {stream("test")}
            </>
          )}
          {tab === 18 &&
            (u.admin ? (
              <>
                <h2>관리자</h2>
                {u.people.map((m: any) => (
                  <button
                    key={m.id}
                    onClick={() =>
                      confirm(m.username + " 계정을 정지할까요?") &&
                      send("suspend", { target: m.id })
                    }
                  >
                    {m.username} 계정 정지
                  </button>
                ))}
                {stream("audit")}
              </>
            ) : (
              <p>관리자 계정만 접근할 수 있습니다.</p>
            ))}
        </>
      )}
    </section>
  );
}
