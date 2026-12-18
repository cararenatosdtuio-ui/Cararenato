"use client";
import { useState, useEffect } from "react";
import {
  UserRound,
  ShieldCheck,
  Mail,
  LogOut,
  BadgeCheck,
  ArrowUpRight,
  MonitorSmartphone,
  KeyRound,
} from "lucide-react";
import { request } from "./social";
const tabs = ["프로필", "이메일 인증", "보안"];
const url = "/api/account";
export default function Account({ u, refresh, go, logout }: any) {
  const [tab, T] = useState(0),
    [data, D] = useState<any>(null),
    [busy, B] = useState(false),
    [msg, M] = useState("");
  async function load() {
    D(await request(url));
  }
  useEffect(() => {
    load().catch(() => M("계정 정보를 가져오지 못했습니다."));
  }, []);
  async function action(
    op: string,
    fields: any,
    success: string,
    form?: HTMLFormElement,
  ) {
    if (busy) return;
    B(true);
    M("");
    try {
      await request(op === "nick" ? "/api/hub" : url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ op, ...fields }),
      });
      form?.reset();
      M(success);
      await Promise.all([refresh(), load()]);
    } catch (e: any) {
      M(e.message);
    } finally {
      B(false);
    }
  }
  return (
    <div className="accountShell">
      <div className="accountMenu">
        <div className="identity">
          <b>{u.nick.slice(0, 1)}</b>
          <div>
            <strong>
              {u.nick} {u.verified && <BadgeCheck size={17} color="#52e0a6" />}
            </strong>
            <small>@{u.username}</small>
          </div>
        </div>
        <div className="accountTabs">
          {[UserRound, Mail, ShieldCheck].map((Icon, i) => (
            <button
              key={i}
              disabled={busy}
              aria-pressed={tab === i}
              onClick={() => {
                T(i);
                M("");
              }}
            >
              <Icon size={18} />
              {tabs[i]}
            </button>
          ))}
        </div>
        <button className="exitAccount" onClick={logout}>
          <LogOut size={16} />
          로그아웃
        </button>
      </div>
      <div className="accountSheet" key={tab}>
        <h2>{tabs[tab]}</h2>
        {tab === 0 && (
          <>
            <label>아이디</label>
            <p>
              @{u.username} {u.admin ? "Ⓒ" : u.vip?.tier}
            </p>
            <label htmlFor="display">닉네임</label>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const body = String(
                  new FormData(e.currentTarget).get("nick"),
                ).trim();
                if (!body) return M("닉네임을 입력하세요.");
                action("nick", { body }, "닉네임을 저장했습니다.");
              }}
            >
              <input
                name="nick"
                id="display"
                maxLength={20}
                required
                defaultValue={u.nick}
              />
              <button disabled={busy} className="primary">
                저장
              </button>
            </form>
            <label>계정 ID</label>
            <code>{u.id}</code>
            <div className="accountLine">
              <span>{u.verified ? "이메일 인증 완료" : "이메일 미인증"}</span>
              <button
                onClick={() => {
                  T(1);
                  M("");
                }}
              >
                이메일 관리 <ArrowUpRight size={15} />
              </button>
            </div>
            <div className="accountLine">
              <button onClick={() => go(4)}>아바타 꾸미기</button>
              {u.admin && <button onClick={() => go(18)}>관리자 페이지</button>}
            </div>
          </>
        )}
        {tab === 1 && (
          <>
            <p className="statusBar">
              {data?.email ? (
                <>
                  <BadgeCheck size={19} color="#58d894" />
                  {data.email} · 인증 완료
                </>
              ) : (
                "인증을 마치면 닉네임 옆에 초록색 체크가 표시됩니다."
              )}
            </p>
            {data && !data.available ? (
              <p>
                현재 인증 메일 발송 서비스가 연결되지 않았습니다. 이메일 인증
                없이도 기존 계정을 이용할 수 있습니다.
              </p>
            ) : (
              data && (
                <>
                  <form
                    className="login"
                    onSubmit={(e) => {
                      e.preventDefault();
                      action(
                        "send",
                        Object.fromEntries(new FormData(e.currentTarget)),
                        "인증 코드를 발송했습니다.",
                        e.currentTarget,
                      );
                    }}
                  >
                    <input
                      required
                      name="email"
                      type="email"
                      autoComplete="email"
                      aria-label="이메일 주소"
                      placeholder="이메일 주소"
                      maxLength={254}
                    />
                    <input
                      required
                      name="password"
                      type="password"
                      autoComplete="current-password"
                      aria-label="현재 비밀번호"
                      placeholder="현재 비밀번호"
                    />
                    <button className="primary" disabled={busy}>
                      인증 코드 받기
                    </button>
                  </form>
                  {data.pending && (
                    <>
                      <label>{data.pending} · 10분 이내 입력</label>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          action(
                            "verify",
                            Object.fromEntries(new FormData(e.currentTarget)),
                            "이메일 인증이 완료되었습니다.",
                          );
                        }}
                      >
                        <input
                          name="code"
                          aria-label="인증 코드"
                          placeholder="인증 코드 6자리"
                          autoComplete="one-time-code"
                          required
                          inputMode="numeric"
                          maxLength={6}
                          pattern="[0-9]{6}"
                        />
                        <button disabled={busy}>인증하기</button>
                      </form>
                    </>
                  )}
                </>
              )
            )}
          </>
        )}
        {tab === 2 && (
          <>
            <h3>
              <KeyRound size={18} />
              비밀번호 변경
            </h3>
            <form
              className="login"
              onSubmit={(e) => {
                e.preventDefault();
                let { password, next, confirm } = Object.fromEntries(
                  new FormData(e.currentTarget),
                );
                if (next !== confirm) return M("새 비밀번호가 서로 다릅니다.");
                action(
                  "password",
                  { password, next },
                  "비밀번호를 변경하고 다른 기기에서 로그아웃했습니다.",
                  e.currentTarget,
                );
              }}
            >
              {[
                "현재 비밀번호",
                "새 비밀번호 · 10자 이상",
                "새 비밀번호 확인",
              ].map((label, i) => (
                <input
                  type="password"
                  key={label}
                  required
                  aria-label={label}
                  placeholder={label}
                  autoComplete={i ? "new-password" : "current-password"}
                  minLength={i ? 10 : 1}
                  maxLength={100}
                  name={["password", "next", "confirm"][i]}
                />
              ))}
              <button className="primary" disabled={busy}>
                변경하고 다른 기기 로그아웃
              </button>
            </form>
            <div className="accountLine">
              <h3>
                <MonitorSmartphone size={19} />
                로그인 세션 {data?.sessions ?? "–"}개
              </h3>
              <button
                disabled={busy || !(data?.sessions > 1)}
                onClick={() =>
                  action("signoutOthers", {}, "다른 기기에서 로그아웃했습니다.")
                }
              >
                다른 기기 로그아웃
              </button>
            </div>
          </>
        )}
        {!data && msg && (
          <button
            onClick={() =>
              load()
                .then(() => M(""))
                .catch((e) => M(e.message))
            }
          >
            다시 연결
          </button>
        )}
        {msg && <p role="status">{msg}</p>}
      </div>
    </div>
  );
}
