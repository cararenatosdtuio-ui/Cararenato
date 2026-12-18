"use client";

import Studio from "./studio";
import Account from "./account";
import Wallet from "./wallet";
import CashPayments from "./cash-payments";
import { Social } from "./social";
import { useState, useEffect, useRef } from "react";
import { Download, Monitor, Smartphone } from "lucide-react";
export function Downloads() {
  const [pc, PC] = useState(false);
  useEffect(() => {
    PC(
      /Windows/i.test(navigator.userAgent) &&
        !/Android|iPhone|iPad/i.test(navigator.userAgent),
    );
  }, []);
  return (
    <div className="downloads">
      <h2>
        <Download />앱 다운로드
      </h2>
      <a className="onlineDownload" href="/Cararenato-Windows.exe" download>
        <i>
          <img src="/cararenato-app-icon.png" alt="" style={{width:40,height:40,objectFit:"contain"}} />
        </i>
        <span>
          Cararenato · Windows<small>1.2 · 자동 업데이트 · Windows 10/11 64비트</small>
        </span>
        <Download />
      </a>
      <a className="onlineDownload" href="/Cararenato-Mobile.apk" download>
        <i>
          <Smartphone />
        </i>
        <span>
          Cararenato · Android
          <small>온라인 앱 · Android 8 이상 (오프라인 구버전 포함)</small>
        </span>
        <Download />
      </a>
      <small>
        Windows 앱과 Studio는 첫 실행 시 자동 설치되며, 바탕화면에 각각의 바로가기가 생성됩니다. 이후 바로가기로 실행하면 최신 버전을 자동 확인합니다. Microsoft Edge WebView2 Runtime이 필요합니다.
      </small>
      <strong>제작 도구와 오프라인 플레이어</strong>
      {["Studio", "Player", "Android-3D", "Android"].map(
        (app, i) =>
          (i !== 0 || pc) && (
            <a
              key={app}
              download
              href={"/Cararenato-" + app + (i >= 2 ? ".apk" : ".exe")}
            >
              <i>{i === 0 ? <img src="/cararenato-studio-icon.png" alt="" style={{width:40,height:40,objectFit:"contain"}} /> : i >= 2 ? <Smartphone /> : <Monitor />}</i>
              <span>
                Cararenato {app}
                <small>
                  {i >= 2
                    ? i === 2
                      ? "이전 오프라인 3D 테스트판 · Android 8 이상"
                      : "기존 버전 · Android 8 이상"
                    : i === 0
                      ? "1.2 · R6/R15 · 자동 업데이트 · Windows 64비트"
                      : "오프라인 6개 월드 · Windows 64비트"}
                </small>
              </span>
              <Download />
            </a>
          ),
      )}
      <details>
        <summary>설치와 조작 방법</summary>
        <p>
          연결된 Studio의 아이템 제작 창에서 내 옷장에 저장을 누르세요. 사이트
          아바타 메뉴의 장신구 탭에서 착용할 수 있습니다.
        </p>
        <p>
          Player 실행 후 Yes를 누르면 시작 메뉴와 게임 링크가 연결됩니다. 1~6
          키로 월드를 바꾸고 V로 상의 색상을 변경하세요. Ctrl+O로 프로젝트를
          엽니다.
        </p>
        <p>
          Studio 1.2은 Microsoft Edge WebView2 Runtime이 필요합니다. 파트를
          선택하고 연속 배치에서 발판 간격과 높이를 설정하세요. 같은 높이에서
          5스터드까지 걸어서 건널 수 있습니다. F5 테스트 · Esc 종료 · Ctrl+S
          프로젝트 저장 · Ctrl+O 열기 · Ctrl+Z/Y 실행 취소 및 다시 실행
        </p>
        <p>
          Android 앱 아이콘을 길게 누르면 친구·메시지 바로가기를 사용할 수
          있습니다. 기기에 따라 표시 항목이 다릅니다.
        </p>
        <p>
          iPhone과 iPad에서는 Safari에서 이 사이트를 열고 공유 → 홈 화면에
          추가를 선택하세요.
        </p>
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
export function Hub({
  tab,
  look,
  u,
  refresh,
  go,
  save,
  playMap,
  initial,
  openChat,
  openProfile,
  joinGame,
}: any) {
  const [register, R] = useState(false),
    [changing, setChanging] = useState(false),
    [msg, M] = useState(""),
    [busy, B] = useState(false),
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
        const destination = (
          {
            7: "friends",
            8: "messages",
            9: "groups",
            10: "community",
            12: "profile",
            14: "wallet",
            16: "settings",
          } as Record<number, string>
        )[tab];
        if (op !== "logout" && destination) {
          history.replaceState(null, "", "/#" + destination);
          location.reload();
        } else if (result.admin) {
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
          {kind === "moment" && (
            <video controls preload="metadata" src={"/api/media?id=" + x.id} />
          )}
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
      "/api/media?kind=moment&title=" +
        encodeURIComponent(e.target.titleText.value),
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
          Studio에서 게시하면 웹 게임에 바로 반영됩니다. 웹 플레이어는 7×24 격자
          발판을 지원하며, 전체 3D 원본은 Studio에서 열 수 있습니다.
        </p>
        {u ? (
          <>
            <Studio uid={u.id} />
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
            <Account
              u={u}
              refresh={refresh}
              go={go}
              logout={() => send("logout")}
            />
          )}
          {tab === 6 && (
            <>
              <h2>마켓플레이스</h2>
              {[
                ["mint", "민트 재킷", "무료", "#1bd9aa"],
                ["gold", "골드 재킷", u.goldPrice + " Canato", "#fccc31"],
              ].map(([id, name, price, color]) => (
                <div className="row" key={id}>
                  <Viewer color={color} look={look} />
                  <h3>
                    {name} · {u.unlimited ? "관리자 무료" : price}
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
          {[7, 8, 9, 17].includes(tab) && (
            <Social
              u={u}
              go={go}
              refresh={refresh}
              tab={tab}
              initial={initial}
              openChat={openChat}
              openProfile={openProfile}
              joinGame={joinGame}
            />
          )}

          {tab === 10 && (
            <>
              <h2>커뮤니티</h2>
              {form("post", "커뮤니티에 글 남기기", "게시")}
              {stream("post")}
            </>
          )}
          {tab === 14 && <Wallet u={u} refresh={refresh} />}
          {tab === 18 &&
            (u.admin ? (
              <>
                <h2>관리자</h2>
                <CashPayments u={u} refresh={refresh} admin />
                <h3>무료 멤버십 관리</h3>
                {u.people.map((m: any) => (
                  <div className="receipt" key={m.id}>
                    <strong>@{m.username}</strong>
                    <div>
                      {["VIP", "VIP+", "none"].map((body) => (
                        <button
                          key={body}
                          disabled={busy}
                          onClick={() =>
                            confirm(
                              m.username +
                                " 계정의 " +
                                (body === "none"
                                  ? "관리자 지급분을 회수할까요?"
                                  : body + " 등급을 무료로 부여할까요?"),
                            ) && send("grantvip", { target: m.id, body })
                          }
                        >
                          {body === "none" ? "지급 회수" : body}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                <h3>계정 관리</h3>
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
                {u.feed
                  .filter((x: any) => x.kind === "report")
                  .map((x: any) => (
                    <p key={x.id}>
                      신고 · {x.nick} →{" "}
                      {u.people.find((m: any) => m.id === x.target)?.username ||
                        x.target}{" "}
                      · {x.body}
                    </p>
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
