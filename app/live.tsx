"use client";
import { useState, useEffect, useRef } from "react";
import { Radio, Mic, MicOff, Square, Play } from "lucide-react";
import { Messages, request } from "./social";
const url = (id: string) => "/api/live?id=" + encodeURIComponent(id);
const post = (op: string, id: string, body: BodyInit = "") =>
  request(url(id) + "&op=" + op, {
    method: "POST",
    body,
    keepalive: op === "stop",
  });
function Viewer({ id, seq }: { id: string; seq: number }) {
  const video = useRef<HTMLVideoElement>(null),
    last = useRef(0),
    latest = useRef(seq);
  const [hint, set] = useState("영상 연결 중…");
  function next() {
    const v = video.current;
    if (!v || latest.current <= last.current) return;
    last.current = Math.max(last.current + 1, latest.current - 1);
    v.src = url(id) + "&seq=" + last.current;
    v.play().catch(() =>
      set(
        "재생 버튼을 눌러 주세요. 브라우저가 방송 형식을 지원하지 않으면 다른 브라우저에서 시도하세요.",
      ),
    );
  }
  useEffect(() => {
    latest.current = seq;
    let v = video.current;
    if (v && (v.ended || !last.current || v.error)) next();
  }, [seq]);
  return (
    <div>
      <video
        ref={video}
        autoPlay
        muted
        controls
        playsInline
        onPlaying={() => set("")}
        onEnded={next}
        onError={() => set("영상 연결을 다시 시도합니다.")}
      />
      <small>{hint || "소리를 들으려면 영상에서 음소거를 해제하세요."}</small>
    </div>
  );
}
export default function Live({ u }: any) {
  const [mobile, setMobile] = useState(false);
  useEffect(
    () =>
      setMobile(
        /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
          (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1),
      ),
    [],
  );
  const [list, rooms] = useState<any[]>([]),
    [id, select] = useState(""),
    [data, info] = useState<any>(null),
    [title, name] = useState(""),
    [source, choose] = useState("screen"),
    [error, message] = useState(""),
    [busy, pending] = useState(false),
    [preview, show] = useState(false),
    [muted, mute] = useState(true);
  const video = useRef<HTMLVideoElement>(null),
    capture = useRef<MediaStream | null>(null),
    room = useRef(""),
    rec = useRef<MediaRecorder | null>(null),
    timer = useRef<any>(0),
    alive = useRef(true),
    generation = useRef(0);
  function release() {
    generation.current++;
    clearTimeout(timer.current);
    const old = room.current;
    room.current = "";
    if (rec.current && rec.current.state !== "inactive") rec.current.stop();
    rec.current = null;
    capture.current?.getTracks().forEach((t) => t.stop());
    capture.current = null;
    if (old) post("stop", old).catch(() => {});
    if (alive.current) {
      show(false);
      select("");
      info(null);
      pending(false);
      mute(true);
    }
  }
  useEffect(() => {
    alive.current = true;
    window.addEventListener("pagehide", release);
    return () => {
      alive.current = false;
      window.removeEventListener("pagehide", release);
      release();
    };
  }, []);
  useEffect(() => {
    if (preview && video.current) video.current.srcObject = capture.current;
  }, [preview, id]);
  useEffect(() => {
    let running = true,
      t: any,
      last = 0;
    async function poll() {
      try {
        const result = await request(url(id));
        if (!running) return;
        if (id) {
          info(result);
          if (
            result.uid !== u.id &&
            Date.now() - last > 4500 &&
            !document.hidden
          ) {
            last = Date.now();
            post("watch", id).catch(() => {});
          }
        } else rooms(result);
      } catch (e: any) {
        if (!running) return;
        message(e.message);
        if (id && e.message.includes("종료")) {
          release();
          return;
        }
      }
      if (running) t = setTimeout(poll, id ? 1400 : 4800);
    }
    poll();
    return () => {
      running = false;
      clearTimeout(t);
    };
  }, [id, u.id]);
  async function prepare() {
    message("");
    pending(true);
    const g = ++generation.current;
    try {
      if (!window.MediaRecorder || !navigator.mediaDevices)
        throw Error("이 브라우저는 송출을 지원하지 않습니다.");
      const video = {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 24, max: 30 },
      };
      const s =
        source === "screen"
          ? await navigator.mediaDevices.getDisplayMedia({
              video,
              audio: false,
            })
          : await navigator.mediaDevices.getUserMedia({ video, audio: false });
      if (!alive.current || g !== generation.current) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      capture.current = s;
      s.getVideoTracks()[0].onended = () => {
        release();
        message("화면 또는 카메라 공유가 종료됐습니다.");
      };
      show(true);
    } catch {
      message(
        "화면 또는 카메라 공유를 시작하지 못했습니다. PC 브라우저 권한을 확인하세요.",
      );
    } finally {
      pending(false);
    }
  }
  async function mic() {
    const stream = capture.current;
    if (!stream) return;
    try {
      let track = stream.getAudioTracks()[0];
      if (!track) {
        const audio = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        track = audio.getAudioTracks()[0];
        if (capture.current !== stream || room.current) {
          track.stop();
          return;
        }
        stream.addTrack(track);
      }
      track.enabled = muted;
      mute(!track.enabled);
    } catch {
      message("마이크 접근 권한을 확인하세요.");
    }
  }
  async function start() {
    const s = capture.current;
    if (!s || busy || room.current) return;
    const opts = ["video/webm;codecs=vp8,opus", "video/webm", "video/mp4"].find(
      (t) => MediaRecorder.isTypeSupported(t),
    );
    if (!opts) return message("지원되는 녹화 형식이 없습니다.");
    pending(true);
    message("");
    try {
      const result = await post("start", "", title);
      if (capture.current !== s) {
        await post("stop", result.id);
        return;
      }
      const live = result.id;
      room.current = live;
      select(live);
      let queue = Promise.resolve(),
        backlog = 0;
      const stopError = (e: any) => {
        if (room.current === live) {
          release();
          message(e.message || "송출이 중단되었습니다.");
        }
      };
      function record() {
        if (room.current !== live) return;
        try {
          const m = new MediaRecorder(s!, {
            mimeType: opts,
            videoBitsPerSecond: 1100000,
            audioBitsPerSecond: 64000,
          });
          rec.current = m;
          m.ondataavailable = (e) => {
            if (room.current !== live) return;
            if (!e.data.size || ++backlog > 4)
              return stopError(
                Error("송출이 지연되어 종료했습니다. 네트워크를 확인하세요."),
              );
            queue = queue
              .then(async () => {
                if (room.current === live) await post("chunk", live, e.data);
                backlog--;
              })
              .catch(stopError);
          };
          m.onerror = () => stopError(Error("영상 인코딩 오류"));
          m.onstop = () => {
            if (room.current === live) record();
          };
          m.start();
          timer.current = setTimeout(() => {
            if (m.state === "recording") m.stop();
          }, 3000);
        } catch (e) {
          stopError(e);
        }
      }
      record();
    } catch (e: any) {
      message(e.message);
    } finally {
      pending(false);
    }
  }
  return (
    <div className="broadcast">
      <h2>
        <Radio /> Cararenato Live
      </h2>
      {error && <p role="status">{error}</p>}
      {!id && !preview && (
        <>
          {mobile ? (
            <small>
              방송을 선택해 시청하고 채팅에 참여하세요. 방송 송출은 PC에서
              지원합니다.
            </small>
          ) : (
            <div className="liveBox">
              <strong>내 방송 준비</strong>
              <div className="bar">
                <input
                  placeholder="방송 제목"
                  maxLength={70}
                  value={title}
                  onChange={(e) => name(e.target.value)}
                />
                <select
                  aria-label="영상 소스"
                  value={source}
                  onChange={(e) => choose(e.target.value)}
                >
                  <option value="screen">화면 공유</option>
                  <option value="camera">카메라</option>
                </select>
                <button
                  className="air"
                  disabled={busy || !title.trim()}
                  onClick={prepare}
                >
                  미리보기
                </button>
              </div>
              <small>
                PC 브라우저에서 공유할 화면을 선택하세요. 방송 시작 전까지
                본인만 볼 수 있습니다. 마이크는 기본으로 꺼져 있습니다.
              </small>
            </div>
          )}
          <h3>방송 중 · {list.length}</h3>
          <div className="cardsLive">
            {list.map((a) => (
              <div className="liveBox" key={a.id}>
                <strong>{a.body}</strong>
                <small>
                  {a.nick} · 시청자 {a.viewers}명
                </small>
                <button
                  onClick={() => {
                    message("");
                    select(a.id);
                  }}
                >
                  <Play size={15} />
                  시청하기
                </button>
              </div>
            ))}
          </div>
          {!list.length && <p>현재 진행 중인 방송이 없습니다.</p>}
        </>
      )}
      {(id || preview) && (
        <>
          <div className="bar">
            <strong>{preview ? title : data?.body}</strong>
            {data && (
              <small>
                {data.nick} · 시청자 {data.viewers}명
              </small>
            )}
            {preview && (!id || !!capture.current?.getAudioTracks().length) && (
              <button disabled={busy} onClick={mic}>
                {muted ? <MicOff size={16} /> : <Mic size={16} />}
                {muted ? "마이크 켜기" : "마이크 끄기"}
              </button>
            )}
            {preview && !id && (
              <button disabled={busy} onClick={start} className="air">
                방송 시작
              </button>
            )}
            <button onClick={release}>
              <Square size={15} />
              {preview ? (id ? "방송 종료" : "취소") : "나가기"}
            </button>
          </div>
          {preview && (
            <small>
              {id
                ? "송출 중 · 이 메뉴를 벗어나면 방송이 종료됩니다."
                : "로그인한 모든 회원에게 공개됩니다. 개인정보가 보이지 않는지 확인하세요. 게임 소리는 공유되지 않습니다."}
            </small>
          )}
          <div className={id ? "stage" : ""}>
            {preview ? (
              <video ref={video} autoPlay muted playsInline />
            ) : (
              data && <Viewer key={id} id={id} seq={data.seq} />
            )}
            {id && data && (
              <Messages
                key={id}
                user={u.id}
                items={data.messages}
                title="실시간 채팅"
                send={(s) => post("chat", id, s)}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}
