"use client";
import { useState, useRef, useEffect } from "react";
import { MessageCircle, Send, X } from "lucide-react";
import { request } from "./social";
import { isGameChatShortcut } from "../lib/chat-shortcut.mjs";
export default function GameChat({
  room,
  me,
}: {
  room: string | number;
  me: string;
}) {
  const [open, toggle] = useState(false),
    [scope, channel] = useState("server"),
    [rows, setRows] = useState<any[]>([]),
    [err, error] = useState(""),
    [busy, wait] = useState(false);
  const list = useRef<HTMLDivElement>(null),
    field = useRef<HTMLInputElement>(null);
  const load = (message?: string) =>
    request("/api/room", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ room, scope, op: "chat", message }),
    });
  const seq = useRef(0);
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (!isGameChatShortcut(e)) return;
      e.preventDefault();
      toggle(true);
      field.current?.focus();
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  useEffect(() => {
    if (open) field.current?.focus();
  }, [open]);
  useEffect(() => {
    if (!open) return;
    let timer: any,
      alive = true;
    async function poll() {
      const step = ++seq.current;
      try {
        if (!document.hidden) {
          const r = await load();
          if (alive && step === seq.current) {
            setRows(r);
            error((v) => (v.startsWith("연결 중") ? "" : v));
          }
        }
      } catch {
        if (alive) error("연결 중 · 게임 서버 확인 중");
      }
      if (alive) timer = setTimeout(poll, 2200);
    }
    poll();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [scope, open, room]);
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [rows.at(-1)?.id, open]);
  return (
    <div className="gameChat">
      {!open ? (
        <button
          onClick={() => toggle(true)}
          title="채팅 열기 (/)"
          aria-keyshortcuts="/"
        >
          <MessageCircle size={17} /> 채팅 <span className="chatShortcut">/</span>
        </button>
      ) : (
        <section>
          <header>
            {["server", "global"].map((k, i) => (
              <button
                key={k}
                disabled={busy}
                aria-pressed={scope === k}
                onClick={() => {
                  if (scope !== k) {
                    channel(k);
                    setRows([]);
                    error("");
                    if (field.current) field.current.value = "";
                  }
                }}
              >
                {i ? "글로벌" : "서버"}
              </button>
            ))}
            <button aria-label="채팅 닫기" onClick={() => toggle(false)}>
              <X size={16} />
            </button>
          </header>
          <div role="log" ref={list}>
            <small>
              {scope === "server"
                ? "현재 게임의 플레이어에게 공개됩니다."
                : "모든 게임의 플레이어에게 공개됩니다."}
            </small>
            {rows.map((m) => (
              <p key={m.id}>
                <strong style={{ color: m.uid === me ? "#84eecb" : "#a7c5ff" }}>
                  {m.nick}
                </strong>{" "}
                {m.body}
              </p>
            ))}
          </div>
          {err && <small role="status">{err}</small>}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const text = field.current?.value.trim();
              if (!text || busy) return;
              wait(true);
              error("");
              try {
                let r = await load(text);
                seq.current++;
                setRows(r);
                if (field.current) field.current.value = "";
              } catch (e: any) {
                error(e.message);
              } finally {
                wait(false);
                field.current?.focus();
              }
            }}
          >
            <input
              ref={field}
              maxLength={140}
              readOnly={busy}
              placeholder={
                scope === "server"
                  ? "서버에 메시지 보내기"
                  : "전체 게임에 메시지 보내기"
              }
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Escape") toggle(false);
              }}
            />
            <button aria-label="보내기" disabled={busy}>
              <Send size={17} />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
