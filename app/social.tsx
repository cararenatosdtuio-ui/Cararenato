"use client";
import { useEffect, useState, useRef } from "react";
import { Send, UserRound, Users, Search, MessageCircle } from "lucide-react";

export async function request(url: string, options?: RequestInit) {
  const r = await fetch(url, { cache: "no-store", ...options });
  const value: any = await r.json().catch(() => null);
  if (!r.ok || value === null)
    throw Error(value?.error || "연결을 확인하세요.");
  return value;
}
const api = (op: string, target: string, body = "") =>
  request("/api/hub", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ op, target, body }),
  });
export function Messages({
  items,
  user,
  send,
  title,
}: {
  items: any[];
  user: string;
  send: (s: string) => Promise<any>;
  title: string;
}) {
  const list = useRef<HTMLDivElement>(null);
  const [text, set] = useState(""),
    [err, error] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    const l = list.current;
    if (l) l.scrollTop = l.scrollHeight;
  }, [items[items.length - 1]?.id]);
  return (
    <div className="thread">
      <strong>{title}</strong>
      <div className="bubbles" ref={list} role="log">
        {!items.length && <p>첫 메시지를 보내 보세요.</p>}
        {items.map((m: any) => (
          <div key={m.id} className={m.uid === user ? "mine" : ""}>
            <small>
              {m.nick} ·{" "}
              {new Date(m.ts).toLocaleTimeString("ko-KR", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </small>
            <p>{m.body}</p>
          </div>
        ))}
      </div>
      {err && <small role="alert">{err}</small>}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy || !text.trim()) return;
          wait(true);
          error("");
          try {
            await send(text.trim());
            set("");
          } catch (x: any) {
            error(x.message);
          } finally {
            wait(false);
          }
        }}
      >
        <input
          placeholder="메시지 입력"
          value={text}
          onChange={(e) => set(e.target.value)}
          required
          maxLength={200}
          disabled={busy}
        />
        <button disabled={busy || !text.trim()} aria-label="전송">
          <Send size={18} />
        </button>
      </form>
    </div>
  );
}
function Conversation({
  u,
  target,
  group,
}: {
  u: any;
  target: any;
  group: boolean;
}) {
  const [msgs, set] = useState<any[]>([]),
    [err, error] = useState(""),
    [rev, bump] = useState(0);
  useEffect(() => {
    let alive = true,
      t: any;
    async function pull() {
      try {
        const a = await api(group ? "groupread" : "thread", target.id);
        if (alive) {
          set(a);
          error("");
        }
      } catch (e: any) {
        if (alive) {
          set([]);
          error(e.message);
        }
      }
      if (alive) t = setTimeout(pull, document.hidden ? 10000 : 2300);
    }
    pull();
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [target.id, group, rev]);
  return err ? (
    <p>{err}</p>
  ) : (
    <Messages
      title={group ? target.body : target.nick + "  @" + target.username}
      items={msgs}
      user={u.id}
      send={async (s) => {
        await api(group ? "groupchat" : "dm", target.id, s);
        bump((n) => n + 1);
      }}
    />
  );
}
export function Social({
  tab,
  u,
  go,
  refresh,
  initial,
  openChat,
  openProfile,
  joinGame,
}: any) {
  function chatInit() {
    return tab === 8 ? initial : "";
  }
  const [q, search] = useState(""),
    [filter, choose] = useState(0),
    [id, pick] = useState(chatInit()),
    [err, error] = useState(""),
    [busy, wait] = useState(false);
  const group = tab === 9,
    chat = tab === 8,
    requests = tab === 17;
  const friend = (m: any) => m.sent && m.received;
  const all = group ? u.groups || [] : u.people;
  const views = [
    (m: any) => !m.muted,
    friend,
    (m: any) => m.received && !m.sent,
    (m: any) => m.sent && !m.received,
    (m: any) => m.following,
    (m: any) => m.muted,
  ];
  const rows = all.filter(
    (m: any) =>
      (group || views[chat ? 1 : requests ? 2 : filter](m)) &&
      [m.body, m.nick, m.username]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const current = id ? rows.find((m: any) => m.id === id) : rows[0];
  useEffect(() => {
    if (!id && current?.id && (chat || group)) pick(current.id);
  }, [id, current?.id, chat, group]);
  async function act(op: string, target: string, body = "") {
    if (busy) return;
    wait(true);
    error("");
    try {
      await api(op, target, body);
      await refresh();
      if (op === "join") pick(target);
      if (op === "report") error("신고를 접수했습니다.");
    } catch (e: any) {
      error(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="network">
      <h2>
        {group ? "그룹" : chat ? "메시지" : requests ? "친구 요청" : "친구"}
      </h2>
      {group && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = e.currentTarget;
            act("group", "", String(new FormData(f).get("name")));
          }}
        >
          <input
            name="name"
            required
            maxLength={30}
            placeholder="새 그룹 이름"
          />
          <button disabled={busy}>
            {u.unlimited ? "생성 · 관리자 무료" : "생성 · 10 Canato"}
          </button>
        </form>
      )}
      {!chat && !group && !requests && (
        <div className="filters">
          {[
            "사용자 찾기",
            "내 친구",
            "받은 요청",
            "보낸 요청",
            "팔로잉",
            "차단 목록",
          ].map((s, i) => (
            <button
              key={s}
              className={filter === i ? "active" : ""}
              onClick={() => choose(i)}
            >
              {s}
            </button>
          ))}
        </div>
      )}
      {err && <p role="status">{err}</p>}
      <div className={group || chat ? "splitChat" : ""}>
        <div>
          <div className="whoSearch">
            <Search size={18} />
            <input
              type="search"
              placeholder={group ? "그룹 검색" : "아이디 또는 닉네임 검색"}
              value={q}
              onChange={(e) => {
                search(e.target.value);
                pick("");
              }}
            />
          </div>
          {!rows.length && (
            <div className="nothing">
              <Users />
              <p>
                {q
                  ? "검색 결과가 없습니다."
                  : chat
                    ? "친구 요청을 수락하면 대화할 수 있습니다."
                    : requests
                      ? "새 친구 요청이 없습니다."
                      : group
                        ? "등록된 그룹이 없습니다."
                        : "이 목록에 표시할 회원이 없습니다."}
              </p>
              {(chat || requests) && (
                <button onClick={() => go(7)}>친구 찾기</button>
              )}
            </div>
          )}
          {rows.map((m: any) =>
            group || chat ? (
              <button
                key={m.id}
                className={"peer " + (current?.id === m.id ? "active" : "")}
                onClick={() => pick(m.id)}
              >
                {group ? <Users /> : <UserRound />}
                <span>
                  {group ? m.body : m.nick}
                  <small>
                    {group
                      ? m.joined
                        ? "가입됨"
                        : "그룹장 " + m.nick
                      : "@" + m.username}
                  </small>
                </span>
              </button>
            ) : (
              <article className="person" key={m.id}>
                <button
                  className="profileInitial"
                  onClick={() => openProfile(m.id)}
                  aria-label={m.nick + " 프로필"}
                >
                  {m.nick.slice(0, 1)}
                </button>
                <div>
                  <strong>
                    {m.nick}{" "}
                    {!!m.verified && (
                      <span title="이메일 인증 완료" className="verifiedTick">
                        ✓
                      </span>
                    )}
                  </strong>
                  <small>
                    @{m.username}
                    {friend(m) && m.room != null ? " · 플레이 중" : ""}
                  </small>
                </div>
                <div className="actions">
                  <button onClick={() => openProfile(m.id)}>
                    프로필 · 제작 게임
                  </button>
                  {m.muted ? (
                    <button onClick={() => act("unblock", m.id)}>
                      차단 해제
                    </button>
                  ) : (
                    <>
                      {friend(m) ? (
                        <>
                          <button onClick={() => openChat(m.id)}>
                            <MessageCircle size={16} /> 메시지
                          </button>
                          {m.room != null && (
                            <button onClick={() => joinGame(m.room)}>
                              따라가기
                            </button>
                          )}
                        </>
                      ) : null}
                      <button
                        onClick={() => {
                          if (
                            !friend(m) ||
                            confirm("친구 목록에서 삭제할까요?")
                          )
                            act(m.sent ? "unfriend" : "friend", m.id);
                        }}
                      >
                        {m.sent
                          ? m.received
                            ? "친구 삭제"
                            : "요청 취소"
                          : m.received
                            ? "수락"
                            : "친구 추가"}
                      </button>
                      {!!m.received && !m.sent && (
                        <button onClick={() => act("decline", m.id)}>
                          거절
                        </button>
                      )}
                      <button
                        onClick={() =>
                          act(m.following ? "unfollow" : "follow", m.id)
                        }
                      >
                        {m.following ? "팔로우 취소" : "팔로우"}
                      </button>
                      <button
                        onClick={() => {
                          const reason = prompt("신고 사유를 입력하세요.");
                          if (reason?.trim()) act("report", m.id, reason);
                        }}
                      >
                        신고
                      </button>
                      <button
                        onClick={() =>
                          confirm(
                            "친구 관계와 팔로우를 해제하고 차단할까요?",
                          ) && act("block", m.id)
                        }
                      >
                        차단
                      </button>
                    </>
                  )}
                </div>
              </article>
            ),
          )}
        </div>
        {(chat || group) && current && (
          <div>
            {group && (
              <div className="person">
                <strong>{current.body}</strong>
                {current.uid === u.id ? (
                  <small>그룹장</small>
                ) : (
                  <button
                    onClick={() =>
                      act(current.joined ? "leave" : "join", current.id)
                    }
                  >
                    {current.joined ? "탈퇴" : "가입"}
                  </button>
                )}
              </div>
            )}
            {chat || current.joined ? (
              <Conversation
                u={u}
                target={current}
                group={group}
                key={current.id}
              />
            ) : (
              <p>가입하면 그룹 채팅을 이용할 수 있습니다.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
