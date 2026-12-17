"use client";
import { useEffect, useRef, useState } from "react";
import { Hub, Downloads, Viewer } from "./hub";
import {
  Bell,
  Store,
  Users,
  MessageCircle,
  Flag,
  MessagesSquare,
  Video,
  Radio,
  Music,
  Wallet,
  Crown,
  Settings,
  House,
  Compass,
  Bookmark,
  Shirt,
  Boxes,
  Search,
  Download,
  Play,
  ChevronLeft,
  ChevronRight,
  X,
  Clock3,
  Diamond,
  Gamepad2,
  Plus,
  Monitor,
  Smartphone,
  Check,
  RotateCcw,
  Flame,
  Star,
} from "lucide-react";
const names = [
  "스카이 아일랜드",
  "마법사의 숲",
  "용암 탈출",
  "캔디 클라우드",
  "네온 시티",
  "황금 사막",
  "나의 오비",
];
const types = [
  "하늘 모험",
  "판타지",
  "화산 파쿠르",
  "캔디 오비",
  "도시 파쿠르",
  "보물 탐험",
  "직접 만든 맵",
];
const levels = ["쉬움", "보통", "보통", "쉬움", "어려움", "어려움"];
const menu = [
  "홈",
  "게임 탐색",
  "즐겨찾기",
  "최근 플레이",
  "아바타",
  "만들기",
  "마켓플레이스",
  "친구",
  "메시지",
  "그룹",
  "커뮤니티",
  "동영상",
  "라이브",
  "음악",
  "Canato 구매",
  "VIP",
  "설정",
];
const colors = [
  "#8460ff",
  "#248aff",
  "#ff515b",
  "#16bea2",
  "#ffae27",
  "#f7f7ff",
  "#292b34",
];
const base = {
  fav: [] as number[],
  recent: [] as number[],
  done: [] as number[],
  color: colors[0],
  map: [
    [0, 0],
    [0, -1],
    [1, -2],
    [1, -3],
  ],
};
function art(i: number) {
  return {
    backgroundImage: "url(/worlds.png)",
    backgroundPosition:
      (i % 2 ? "99.6%" : "0.4%") +
      " " +
      [0.5, 50, 99.5][Math.floor(i / 2)] +
      "%",
  };
}
function Head() {
  return (
    <span className="face">
      <i />
    </span>
  );
}
export default function Page() {
  const [tab, T] = useState(0),
    [q, Q] = useState(""),
    [sel, F] = useState(0),
    [p, P] = useState(base),
    [modal, M] = useState(false),
    [game, G] = useState(-1),
    [score, B] = useState(0),
    [err, E] = useState(""),
    [filter, L] = useState("전체"),
    [status, A] = useState("연결 중"),
    [round, J] = useState(0);
  const [u, U] = useState<any>(null),
    [pick, K] = useState(-1);
  async function refresh() {
    try {
      let r = await fetch("/api/hub");
      if (r.ok) U(await r.json());
    } catch {}
  }
  useEffect(() => {
    refresh();
    const t = setInterval(() => {
      if (!document.hidden && [7, 8, 10, 17].includes(tab)) refresh();
    }, 15000);
    return () => clearInterval(t);
  }, [tab]);
  const host = useRef<HTMLDivElement>(null),
    latest = useRef(base),
    cloud = useRef(false),
    queue = useRef(Promise.resolve()),
    changed = useRef(false);
  useEffect(() => {
    if (location.hash === "#admin") T(18);
    if (location.hash === "#downloads") T(5);
    let script = document.createElement("script");
    script.type = "module";
    script.src = "/game.js";
    document.head.appendChild(script);
    fetch("/api/profile")
      .then(async (r) => {
        if (!r.ok) throw Error();
        const saved = (await r.json()) as typeof base;
        cloud.current = true;
        if (!changed.current) {
          P((latest.current = saved || base));
          A("계정 연결됨");
        } else save({});
      })
      .catch(() => {
        if (!changed.current)
          P(
            (latest.current =
              JSON.parse(localStorage.cararenato || "null") || base),
          );
        A("기기 저장");
      });
  }, []);
  function save(change: Partial<typeof base>) {
    changed.current = true;
    let data = { ...latest.current, ...change };
    P((latest.current = data));
    if (!cloud.current) localStorage.cararenato = JSON.stringify(data);
    if (cloud.current) {
      A("저장 중");
      queue.current = queue.current.then(async () => {
        try {
          let r = await fetch("/api/profile", {
            method: "POST",
            body: JSON.stringify(data),
            headers: { "Content-Type": "application/json" },
            keepalive: true,
          });
          if (!r.ok) throw Error();
          if (data === latest.current) A("계정에 저장됨");
        } catch {
          A("저장 실패");
        }
      });
    }
  }
  function go(n: number) {
    T(n);
    Q("");
    L("전체");
    window.scrollTo(0, 0);
  }
  function start(n: number) {
    if (n === 6) {
      B(0);
      J((r) => r + 1);
      return;
    }
    save({ recent: [n, ...p.recent.filter((x) => x !== n)] });
    UsersOnline(null);
    G(n);
    B(0);
    E("");
    J((r) => r + 1);
  }
  const [users, UsersOnline] = useState<string[] | null>(null);
  const [world, W] = useState({ title: "", tiles: [] as number[][] });
  function playMap(entry: any) {
    let tiles: number[][] = [];
    Array.from(entry.target).forEach((c, i) => {
      if (c === "1" && i !== 3) tiles.push([(i % 7) - 3, -Math.floor(i / 7)]);
    });
    W({ title: entry.body, tiles: [[0, 0], ...tiles] });
    G(6);
    B(0);
    E("");
    J((r) => r + 1);
  }
  const total = game === 6 ? world.tiles.length - 1 : 9 + 2 * game;
  useEffect(() => {
    let stop: any;
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") {
        G(-1);
        M(false);
        K(-1);
      }
    }
    window.addEventListener("keydown", esc);
    function run() {
      if (game < 0 || !host.current) return;
      try {
        stop = (window as any).startGame(
          host.current,
          game,
          p.color,
          game === 6 ? world.tiles : null,
          (count: number, max: number) => {
            B(count);
            if (count === max && game !== 6 && !p.done.includes(game))
              save({ done: [...p.done, game] });
          },
          u && game < 6 ? UsersOnline : null,
        );
      } catch {
        E(
          "3D 그래픽을 시작할 수 없습니다. WebGL을 지원하는 브라우저에서 열어 주세요.",
        );
      }
    }
    if ((window as any).startGame) run();
    else window.addEventListener("game-ready", run);
    return () => {
      stop?.();
      window.removeEventListener("game-ready", run);
      window.removeEventListener("keydown", esc);
    };
  }, [game, round]);
  function fav(i: number) {
    return (
      <button
        className="fav"
        aria-label={p.fav.includes(i) ? "즐겨찾기 해제" : "즐겨찾기 추가"}
        onClick={() =>
          save({
            fav: p.fav.includes(i)
              ? p.fav.filter((n) => n !== i)
              : [i, ...p.fav],
          })
        }
      >
        <Bookmark fill={p.fav.includes(i) ? "white" : "none"} />
      </button>
    );
  }
  let home = !q && tab === 0,
    list = (
      q
        ? [0, 1, 2, 3, 4, 5]
        : tab === 2
          ? p.fav
          : tab === 3
            ? p.recent
            : home
              ? [2, 1, 3, 4, 5, 0]
              : [0, 1, 2, 3, 4, 5]
    ).filter(
      (i) =>
        (names[i] + types[i]).includes(q.trim()) &&
        (filter === "전체" || levels[i] === filter),
    );
  function cards(ids: number[]) {
    return (
      <div className="cards">
        {ids.map((i) => (
          <article key={i}>
            <button className="tile" onClick={() => K(i)}>
              <div className="cover" style={art(i % 6)}>
                <span className="hover">
                  <Play fill="white" />
                </span>
              </div>
              <strong>{names[i]}</strong>
              <small>
                {types[i]}{" · "}
                {p.done.includes(i) ? "완료" : levels[i] || "내 맵"}
              </small>
            </button>
            {fav(i)}
          </article>
        ))}
        {!ids.length && <p>표시할 게임이 없습니다.</p>}
      </div>
    );
  }
  return (
    <div style={{ "--shirt": p.color } as any}>
      <aside>
        <button className="brand" onClick={() => go(0)}>
          <img src="/icon.png" />
          Cararenato
        </button>
        <nav>
          {[
            House,
            Compass,
            Bookmark,
            Clock3,
            Shirt,
            Boxes,
            Store,
            Users,
            MessageCircle,
            Flag,
            MessagesSquare,
            Video,
            Radio,
            Music,
            Wallet,
            Crown,
            Settings,
          ].map((Icon, i) => (
            <button
              style={{
                order: [
                  0, 1, 15, 16, 2, 8, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14,
                ][i],
              }}
              key={i}
              className={tab === i && !q ? "active" : ""}
              onClick={() => go(i)}
            >
              <Icon />
              {menu[i]}
            </button>
          ))}
        </nav>
        <button className="account" onClick={() => go(16)}>
          <Head />
          <span>
            {u?.nick || "로그인"}
            <small>{status}</small>
          </span>
        </button>
      </aside>
      <header>
        <button className="mobileLogo" onClick={() => go(0)}>
          <img src="/icon.png" />
        </button>
        <label>
          <Search />
          <input
            aria-label="게임 검색"
            value={q}
            onChange={(e) => {
              Q(e.target.value);
              L("전체");
            }}
            placeholder="게임 검색"
          />
          {q && (
            <button onClick={() => Q("")}>
              <X />
            </button>
          )}
        </label>
        <button className="notify" aria-label="알림" onClick={() => go(17)}>
          <Bell />
          {u?.people.filter((m: any) => m.received && !m.sent).length || ""}
        </button>
        {u ? (
          <button className="balance" onClick={() => go(14)}>
            <Diamond size={18} />
            {u.canato}
          </button>
        ) : (
          <button className="signin" onClick={() => go(16)}>
            로그인
          </button>
        )}
        <button className="get" onClick={() => M(true)}>
          <Download />앱 다운로드
        </button>
        <button className="profile" aria-label="프로필" onClick={() => go(16)}>
          <Head />
        </button>
      </header>
      <main>
        {q &&
          u &&
          u.people
            .filter((m: any) => (m.nick + m.username).includes(q))
            .map((m: any) => (
              <button key={m.id} onClick={() => go(7)}>
                {m.nick} @{m.username}
              </button>
            ))}
        {home && (
          <section className="hero" style={art(sel)}>
            <div className="shade" />
            <div className="intro">
              <b>
                <Star size={16} fill="currentColor" /> 추천 게임
              </b>
              <h1>{names[sel]}</h1>
              <div className="meta">
                {types[sel]}{" · "}{levels[sel]}{" · 보석 "} {9 + sel * 2}개
              </div>
              <div className="actions">
                <button className="primary" onClick={() => K(sel)}>
                  <Play fill="white" size={20} />
                  플레이
                </button>
                {fav(sel)}
              </div>
            </div>
            <div className="dots">
              {names.slice(0, 6).map((n, i) => (
                <button
                  aria-label={n}
                  key={n}
                  className={sel === i ? "on" : ""}
                  onClick={() => F(i)}
                />
              ))}
            </div>
            <div className="cycle">
              <button aria-label="이전" onClick={() => F((sel + 5) % 6)}>
                <ChevronLeft />
              </button>
              <button aria-label="다음" onClick={() => F((sel + 1) % 6)}>
                <ChevronRight />
              </button>
            </div>
          </section>
        )}
        {(tab < 4 || q) && (
          <>
            <div className="title">
              <h2>
                {home ? (
                  <>
                    <Flame fill="#926aff" stroke="#926aff" />
                    추천 월드
                  </>
                ) : q ? (
                  "검색 결과"
                ) : (
                  menu[tab]
                )}
              </h2>
              {home && (
                <button onClick={() => go(1)}>
                  모두 보기 <ChevronRight size={17} />
                </button>
              )}
            </div>
            {tab === 1 && !q && (
              <div className="filters">
                {["전체", "쉬움", "보통", "어려움"].map((l) => (
                  <button
                    key={l}
                    className={filter === l ? "active" : ""}
                    onClick={() => L(l)}
                  >
                    {l}
                  </button>
                ))}
              </div>
            )}
            {cards(home ? list.slice(0, 4) : list)}
            {home && (
              <>
                <h2>
                  <Gamepad2 /> {p.recent.length ? "최근 플레이" : "더 둘러보기"}
                </h2>
                {cards(p.recent.length ? p.recent : [5, 0])}
              </>
            )}
          </>
        )}
        {tab === 4 && !q && (
          <>
            <h2>아바타</h2>
            <div className="panel">
              <Viewer color={p.color} />
              <section>
                <h2>{u?.nick || "게스트"}</h2>
                <small>드래그하여 360° 회전</small>
                <p>완료한 월드 {p.done.length} / 6</p>
                <h3>상의 색상</h3>
                <div className="filters">
                  {colors.map((c, i) => (
                    <button
                      key={c}
                      aria-label={
                        [
                          "보라",
                          "파랑",
                          "빨강",
                          "민트",
                          "주황",
                          "흰색",
                          "검정",
                        ][i]
                      }
                      style={{ background: c, width: 40, height: 40 }}
                      onClick={() => save({ color: c })}
                    >
                      {p.color === c && (
                        <Check color={i === 5 ? "black" : "white"} />
                      )}
                    </button>
                  ))}
                </div>
                <p>{status}</p>
                <button className="primary" onClick={() => go(1)}>
                  게임 찾기
                </button>
              </section>
            </div>
          </>
        )}
        {tab >= 5 && !q && (
          <Hub
            key={tab}
            tab={tab}
            u={u}
            refresh={refresh}
            go={go}
            save={save}
            playMap={playMap}
          />
        )}
        {(home || tab === 1) &&
          u?.feed.some((x: any) => x.kind === "world") && (
            <>
              <h2>신규 사용자 게임</h2>
              <div className="filters">
                {u.feed
                  .filter((x: any) => x.kind === "world" && x.body.includes(q))
                  .map((x: any) => (
                    <button key={x.id} onClick={() => playMap(x)}>
                      <Play size={16} />
                      {x.body} · {x.nick}
                    </button>
                  ))}
              </div>
            </>
          )}
        {home && u && (
          <>
            <h2>친구</h2>
            <div className="filters">
              {u.people
                .filter((m: any) => m.received && m.sent)
                .map((m: any) => (
                  <button key={m.id} onClick={() => go(8)}>
                    {m.nick}
                  </button>
                ))}
              <button onClick={() => go(7)}>친구 찾기</button>
            </div>
          </>
        )}
        {home && p.fav.length > 0 && (
          <>
            <h2>즐겨찾기</h2>
            {cards(p.fav)}
          </>
        )}
      </main>
      {pick >= 0 && (
        <div className="overlay" onClick={() => K(-1)}>
          <section className="dialog" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => K(-1)} aria-label="닫기">
              <X />
            </button>
            <h2>{names[pick]}</h2>
            <p>발판을 건너 보석 {9 + 2 * pick}개를 모두 모으세요.</p>
            <a className="primary" href={"cararenato://play/" + pick}>
              Windows 플레이어로 열기
            </a>
            <button
              className="web"
              onClick={() => {
                start(pick);
                K(-1);
              }}
            >
              브라우저에서 플레이
            </button>
            <button
              className="web"
              onClick={() => {
                K(-1);
                M(true);
              }}
            >
              앱 다운로드
            </button>
          </section>
        </div>
      )}
      {modal && (
        <div className="overlay" onClick={() => M(false)}>
          <section
            className="dialog"
            role="dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close"
              onClick={() => M(false)}
              aria-label="닫기"
            >
              <X />
            </button>
            <img src="/icon.png" />
            <Downloads />
          </section>
        </div>
      )}
      {game >= 0 && (
        <div className="game">
          <div ref={host} className="host" />
          <div className="hud">
            {game === 6 ? world.title : names[game]} <Diamond color="#ffc443" />
            {score} / {total}
          </div>
          {u && game < 6 && (
            <div className="room">
              {users
                ? "접속 " + (users.length + 1) + "명　" + users.join(", ")
                : "동기화 대기 중"}
            </div>
          )}
          <button
            className="close"
            aria-label="게임 종료"
            onClick={() => G(-1)}
          >
            <X />
          </button>
          <div className="tips">
            WASD 이동　·　Space 점프　·　우클릭 회전　·　휠 확대
          </div>
          <div className="pad">
            {["KeyW", "KeyA", "KeyS", "KeyD", "Space"].map((k, i) => (
              <button key={k} data-key={k}>
                {["▲", "◀", "▼", "▶", "점프"][i]}
              </button>
            ))}
          </div>
          {(err || score === total) && (
            <div className="overlay">
              <section className="dialog">
                <h2>{err || "보석을 모두 모았어요!"}</h2>
                <div className="actions">
                  {!err && (
                    <button className="primary" onClick={() => start(game)}>
                      <RotateCcw />
                      다시 시작
                    </button>
                  )}
                  <button onClick={() => G(-1)}>나가기</button>
                </div>
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
