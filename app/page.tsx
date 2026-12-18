"use client";
import { useEffect, useRef, useState } from "react";
import { useStudio } from "./studio";
import UserProfile from "./user-profile";
import GameChat from "./gamechat";
import { Hub, Downloads, Viewer } from "./hub";
import {
  Shuffle,
  Undo2,
  BookmarkPlus,
  Trash2,
  Glasses,
  Smile,
  Scissors,
  Layers,
  BadgeCheck,
  UserRoundPlus,
  Menu,
  Bell,
  Store,
  Users,
  MessageCircle,
  Flag,
  MessagesSquare,
  Video,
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
  ChevronRight,
  X,
  Clock3,
  Diamond,
  Monitor,
  Check,
  RotateCcw,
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
  "유적 탐험",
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
  "",
  "프로필",
  "",
  "내 지갑",
  "",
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
const defaults = {
  hair: 0,
  face: 0,
  accessory: 0,
  item: null as any,
  outfit: 0,
  hairColor: "#302533",
  skin: "#ffc28b",
  pants: "#283047",
};
const normalize = (v: any) => ({
  ...base,
  ...v,
  look: { ...defaults, ...v?.look },
});
function Wardrobe({
  uid,
  p,
  save,
  status,
  nick,
  play,
}: {
  uid?: string;
  p: typeof base;
  save: (v: Partial<typeof base>) => void;
  status: string;
  nick: string;
  play: () => void;
}) {
  const { items } = useStudio(uid);
  const history = useRef<{ look: typeof defaults; color: string }[]>([]);
  const [name, setName] = useState("");
  const [styleIndex, styleChange] = useState(0);
  const presets = ["#8163f6", "#1b9c84", "#c05a38", "#313744"];
  function change(patch: Partial<typeof base>) {
    history.current = [
      ...history.current.slice(-19),
      { color: p.color, look: p.look },
    ];
    save(patch);
  }
  function randomize() {
    const sample = (n: number) => Math.floor(Math.random() * n);
    change({
      look: {
        ...p.look,
        hair: sample(4),
        face: sample(3),
        accessory: sample(4),
        outfit: sample(3),
        item: null,
      },
      color: colors[sample(colors.length)],
    });
  }
  const [motion, setMotion] = useState("idle");
  const [tab, setTab] = useState(0);
  function choose(
    key: "outfit" | "hair" | "face" | "accessory",
    title: string,
    values: string[],
  ) {
    return (
      <section>
        <h3>{title}</h3>
        <div className="styleTiles">
          {values.map((label, i) => (
            <button
              key={label}
              aria-pressed={p.look[key] === i}
              onClick={() => change({ look: { ...p.look, [key]: i } })}
            >
              <span>
                {key === "face" ? (
                  ["◡", "ᗜ", "•_•"][i]
                ) : key === "accessory" ? (
                  <Glasses />
                ) : key === "hair" ? (
                  <Scissors />
                ) : (
                  <Shirt />
                )}
              </span>
              {label}
              {p.look[key] === i && <Check size={15} />}
            </button>
          ))}
        </div>
      </section>
    );
  }
  function palette(
    key: "color" | "hairColor" | "skin" | "pants",
    title: string,
    values: string[],
  ) {
    return (
      <section>
        <h3>{title}</h3>
        <div>
          {values.map((c, i) => (
            <button
              className="dye"
              aria-label={title + " " + (i + 1)}
              key={c}
              aria-pressed={(key === "color" ? p.color : p.look[key]) === c}
              style={{ background: c }}
              onClick={() =>
                change(
                  key === "color"
                    ? { color: c }
                    : { look: { ...p.look, [key]: c } },
                )
              }
            />
          ))}
        </div>
      </section>
    );
  }
  return (
    <div className="wardrobe">
      <div
        className="fitting"
        style={{ "--stage": presets[styleIndex] } as any}
      >
        <div className="stageActions">
          <button onClick={randomize}>
            <Shuffle size={16} />
            랜덤 코디
          </button>
          <button
            disabled={!history.current.length}
            onClick={() => {
              const old = history.current.pop();
              if (old) save(old);
            }}
          >
            <Undo2 size={16} />
            실행 취소
          </button>
        </div>
        <Viewer color={p.color} look={p.look} motion={motion} />
        <div>
          {["idle", "run", "wave", "jump"].map((m, i) => (
            <button
              key={m}
              aria-pressed={motion === m}
              onClick={() => setMotion(m)}
            >
              {["기본", "달리기", "인사", "점프"][i]}
            </button>
          ))}
        </div>
        <div className="stageDots">
          {presets.map((color, i) => (
            <button
              key={color}
              style={{ background: color }}
              aria-pressed={styleIndex === i}
              aria-label={"배경 " + (i + 1)}
              onClick={() => styleChange(i)}
            />
          ))}
        </div>
        <small>드래그로 360° 회전 · 휠로 확대</small>
      </div>
      <div className="options">
        <header>
          <strong>{nick}</strong>
          <small>{status}</small>
        </header>
        <div className="styles">
          {[Shirt, Scissors, Smile, Glasses, Layers].map((Icon, i) => (
            <button key={i} aria-pressed={tab === i} onClick={() => setTab(i)}>
              <Icon size={19} />
              {["의상", "헤어", "얼굴", "장신구", "코디"][i]}
            </button>
          ))}
        </div>
        {tab === 0 && (
          <>
            {choose("outfit", "상의", ["후드 재킷", "반팔 티셔츠", "탐험가"])}
            {palette("color", "상의 색상", colors)}
            {palette("pants", "하의 색상", [
              "#283047",
              "#111218",
              "#37609a",
              "#ece9da",
              "#ba945b",
              "#9351a4",
              "#48635b",
            ])}
          </>
        )}
        {tab === 1 && (
          <>
            {choose("hair", "스타일", ["스파이크", "롱 헤어", "숏컷", "없음"])}
            {palette("hairColor", "헤어 색상", [
              "#302533",
              "#924d32",
              "#ffbc54",
              "#dedfff",
              "#fc6487",
              "#696bfd",
              "#169f87",
            ])}
          </>
        )}
        {tab === 2 && (
          <>
            {choose("face", "표정", ["미소", "활짝", "집중"])}
            {palette("skin", "피부색", [
              "#ffdfc7",
              "#ffc28b",
              "#de975e",
              "#b97651",
              "#895039",
              "#54342b",
              "#a6ceef",
            ])}
          </>
        )}
        {tab === 3 &&
          choose("accessory", "머리 장신구", [
            "헤드폰",
            "비니",
            "선글라스",
            "없음",
          ])}
        {tab === 3 && (
          <section>
            <h3>Studio 아이템</h3>
            <a
              href="/#downloads"
              onClick={(e) => {
                e.preventDefault();
                location.hash = "downloads";
                location.reload();
              }}
            >
              장신구 제작 · Windows Studio
            </a>
            <p>
              {p.look.item?.name ||
                "Studio에서 내 옷장에 저장한 아이템을 착용하세요."}
            </p>
            {items.map((item) => (
              <button
                key={item.name}
                onClick={() =>
                  change({ look: { ...p.look, item, accessory: 3 } })
                }
              >
                {item.name} · 착용
              </button>
            ))}
            {p.look.item && (
              <button
                onClick={() => change({ look: { ...p.look, item: null } })}
              >
                착용 해제
              </button>
            )}
          </section>
        )}
        {tab === 4 && (
          <section className="looks">
            <h3>내 코디 · {p.outfits.length} / 6</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (p.outfits.length >= 6) return;
                save({
                  outfits: [
                    ...p.outfits,
                    {
                      name: name.trim() || "코디 " + (p.outfits.length + 1),
                      look: p.look,
                      color: p.color,
                    },
                  ],
                });
                setName("");
              }}
            >
              <input
                placeholder="코디 이름"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={20}
              />
              <button disabled={p.outfits.length >= 6}>
                <BookmarkPlus size={16} />
                저장
              </button>
            </form>
            {p.outfits.map((o, i) => (
              <div key={i}>
                <button
                  onClick={() => change({ look: o.look, color: o.color })}
                >
                  <Shirt size={24} color={o.color} />
                  {o.name} · 입기
                </button>
                <button
                  aria-label={o.name + " 삭제"}
                  onClick={() => {
                    if (confirm(o.name + " 코디를 삭제할까요?"))
                      save({ outfits: p.outfits.filter((_, j) => j !== i) });
                  }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </section>
        )}
        <button className="primary" onClick={play}>
          게임 찾기
        </button>
      </div>
    </div>
  );
}
const base = {
  look: defaults,
  outfits: [] as { name: string; color: string; look: typeof defaults }[],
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
  return {backgroundImage: "url(/world-"+i+".webp)", backgroundPosition:"center", backgroundSize:"cover"};
}
const icons = [
  House,
  Compass,
  Bookmark,
  Clock3,
  Diamond,
  Shirt,
  Boxes,
  Store,
  Users,
  MessageCircle,
  Flag,
  MessagesSquare,
  Video,
  Users,
  Video,
  Wallet,
  Crown,
  Settings,
  Bell,
];
const labels = [...menu, "알림", "관리자"];
const groups = [
  [0, 1, 4, 6, 5],
  [7, 8, 9, 10],
  [2, 3, 12],
  [14, 16],
];
function square(i: number) { return art(i); }
const descriptions = [
  "공중 광장에서 시작해 섬과 다리, 전망대를 자유롭게 탐험하세요.",
  "숲속 마을, 산책로와 고대 관문을 거닐어 보세요.",
  "끓어오르는 용암 위로 점프해 안전한 발판에 착지하세요.",
  "파스텔 마을과 구름 섬의 높은 전망대까지 자유롭게 이동하세요.",
  "네온으로 물든 밤하늘 아래 빌딩 사이를 질주하세요.",
  "황금빛 사막 마을과 계단을 올라 고대 유적을 탐험하세요.",
];
function Head() {
  return (
    <span className="face">
      <i />
    </span>
  );
}
export default function Page() {
  const [profileId, setProfileId] = useState("");
  function profile(id: string) {
    go(12);
    setProfileId(id);
    history.replaceState(null, "", "/#profile/" + id);
  }
  const [contact, setContact] = useState("");
  function openChat(id: string) {
    setContact(id);
    go(8);
  }
  const [tab, T] = useState(0),
    [q, Q] = useState(""),
    [compact, collapse] = useState(false),
    [p, P] = useState(base),
    [modal, M] = useState(false),
    [game, G] = useState(-1),
    [err, E] = useState(""),
    [filter, L] = useState("전체"),
    [status, A] = useState("연결 중"),
    [round, J] = useState(0);
  const [u, U] = useState<any>(null),
    [pick, K] = useState(-1);
  const [drawer, D] = useState(false),
    [finding, H] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const [app, setApp] = useState("");
  useEffect(() => {
    const android = navigator.userAgent.includes("CararenatoAndroid/");
    const desktop =
      new URLSearchParams(location.search).get("app") === "windows" ||
      sessionStorage.getItem("cararenato.windows") === "1";
    if (desktop) sessionStorage.setItem("cararenato.windows", "1");
    setApp(
      android
        ? "android"
        : desktop
          ? "windows"
          : matchMedia("(display-mode: standalone)").matches ||
              (navigator as any).standalone
            ? "standalone"
            : "",
    );
  }, []);
  useEffect(() => {
    if (app !== "android") return;
    (window as any).caraBack = () => {
      if (game >= 0) G(-1);
      else if (modal) M(false);
      else if (pick >= 0) K(-1);
      else if (drawer) D(false);
      else if (finding || q) {
        H(false);
        Q("");
        search.current?.blur();
      } else if (tab !== 0) go(0);
      else return false;
      return true;
    };
    return () => {
      delete (window as any).caraBack;
    };
  }, [app, tab, game, modal, pick, drawer, finding, q]);

  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        D(false);
        H(false);
        search.current?.blur();
      }
      if (
        e.key === "/" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(
          (e.target as HTMLElement)?.tagName,
        ) &&
        game < 0 &&
        !modal &&
        !drawer &&
        pick < 0
      ) {
        e.preventDefault();
        H(true);
        requestAnimationFrame(() => search.current?.focus());
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [drawer, modal, game, pick]);
  async function refresh() {
    try {
      let r = await fetch("/api/hub");
      if (r.ok) U(await r.json());
    } catch {}
  }
  useEffect(() => {
    refresh();
    const t = setInterval(
      () => {
        if (!document.hidden && [0, 7, 8, 9, 10, 17].includes(tab)) refresh();
      },
      tab === 0 ? 12000 : 6000,
    );
    return () => clearInterval(t);
  }, [tab]);
  const host = useRef<HTMLDivElement>(null),
    latest = useRef(base),
    cloud = useRef(false),
    queue = useRef(Promise.resolve()),
    changed = useRef(false);
  useEffect(() => {
    if (location.hash === "#games") T(1);
    if (location.hash === "#wallet" || location.hash === "#vip" || new URLSearchParams(location.search).has("checkout")) T(14);
    if (location.hash.startsWith("#profile")) {
      setProfileId(location.hash.split("/")[1] || "");
      T(12);
    }
    if (location.hash === "#community") T(10);
    if (location.hash === "#friends") T(7);
    if (location.hash === "#messages") T(8);
    if (location.hash === "#groups") T(9);
    if (location.hash === "#avatar") T(4);
    if (location.hash === "#settings") T(16);
    if (location.hash === "#login") T(16);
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
          P((latest.current = normalize(saved)));
          A("계정 연결됨");
        } else save({});
      })
      .catch(() => {
        if (!changed.current)
          P(
            (latest.current = normalize(
              JSON.parse(localStorage.cararenato || "null"),
            )),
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
    const hash = (
      {
        1: "games",
        4: "avatar",
        5: "downloads",
        7: "friends",
        8: "messages",
        9: "groups",
        10: "community",
        12: "profile",
        14: "wallet",
        16: "settings",

        18: "admin",
      } as Record<number, string>
    )[n];
    history.replaceState(null, "", hash ? "/#" + hash : "/");
    H(false);
    D(false);
    if (n === 12) setProfileId("");
    T(n);
    Q("");
    L("전체");
    window.scrollTo(0, 0);
  }
  function start(n: number) {
    if (n === 6) {
      J((r) => r + 1);
      return;
    }
    save({ recent: [n, ...p.recent.filter((x) => x !== n)] });
    UsersOnline(null);
    G(n);
    E("");
    J((r) => r + 1);
  }
  const [users, UsersOnline] = useState<string[] | null>(null);
  const controller = useRef<any>(null);
  const [reward, setReward] = useState(0),
    [credit, setCredit] = useState(false);
  const [world, W] = useState({ id: "", title: "", tiles: [] as number[][] });
  function playMap(entry: any) {
    let tiles: number[][] = [];
    Array.from(entry.target).forEach((c, i) => {
      if (c === "1" && i !== 3) tiles.push([(i % 7) - 3, -Math.floor(i / 7)]);
    });
    UsersOnline(null);
    W({ id: entry.id, title: entry.body, tiles: [[0, 0], ...tiles] });
    G(6);
    E("");
    J((r) => r + 1);
  }
  const room = game === 6 ? "world:" + world.id : game;
  useEffect(() => {
    let stop: any, notice: any;
    setReward(0);
    setCredit(false);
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
        stop = controller.current = (window as any).startGame(
          host.current,
          game,
          p.color,
          game === 6 ? world.tiles : null,
          null,
          u
            ? (names: string[] | null, ms: number, earned: boolean) => {
                UsersOnline(names);
                if (ms != null) setReward(ms);
                if (earned) {
                  setCredit(true);
                  refresh();
                  clearTimeout(notice);
                  notice = setTimeout(() => setCredit(false), 4500);
                }
              }
            : null,
          { ...p.look, room },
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
      clearTimeout(notice);
      stop?.();
      window.removeEventListener("game-ready", run);
      window.removeEventListener("keydown", esc);
    };
  }, [game, round, u?.id]);
  function fav(i: number) {
    return (
      <button
        className="fav"
        aria-pressed={p.fav.includes(i)}
        aria-label={p.fav.includes(i) ? "즐겨찾기 해제" : "즐겨찾기 추가"}
        onClick={() =>
          save({
            fav: p.fav.includes(i)
              ? p.fav.filter((n) => n !== i)
              : [i, ...p.fav],
          })
        }
      >
        <Bookmark fill={p.fav.includes(i) ? "currentColor" : "none"} />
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
              ? [0, 1, 2, 3, 4, 5]
              : [0, 1, 2, 3, 4, 5]
    ).filter(
      (i) =>
        (names[i] + types[i]).includes(q.trim()) &&
        (filter === "전체" || levels[i] === filter),
    );
  const friends = (u?.people || []).filter((m: any) => m.sent && m.received);
  const unread = (u?.people || []).filter(
    (m: any) => m.received && !m.sent,
  ).length;
  function cards(ids: number[], wide = false) {
    return (
      <div className={wide ? "cards history" : "cards"}>
        {ids.map((i) => (
          <article key={i} data-world={i}>
            <button className="tile" onClick={() => K(i)}>
              <div className="cover" style={wide ? art(i % 6) : square(i % 6)}>
                <span className="hover">
                  <Play fill="white" />
                </span>
              </div>
              <strong>{names[i]}</strong>
              <small>
                <span>{types[i]}</span>
                <i />
                {levels[i]}
              </small>
            </button>
            {fav(i)}
          </article>
        ))}
        {!ids.length && (
          <p className="empty">
            {q
              ? "일치하는 게임을 찾지 못했습니다."
              : tab === 2
                ? "게임의 북마크를 누르면 여기에 모입니다."
                : "플레이한 게임이 여기에 표시됩니다."}
          </p>
        )}
      </div>
    );
  }
  return (
    <div
      className={compact ? "shell compact" : "shell"}
      style={{ "--shirt": p.color } as any}
    >
      <header>
        <div className="bar">
          <button
            className="burger"
            aria-label="사이드바 전환"
            aria-expanded={!compact}
            onClick={() => collapse(!compact)}
          >
            <Menu />
          </button>
          <button className="brand" onClick={() => go(0)}>
            <img src="/mark.svg" alt="" />
            <span>Cararenato</span>
          </button>
          <button
            className="lens"
            aria-label="검색 열기"
            onClick={() => {
              H(true);
              requestAnimationFrame(() => search.current?.focus());
            }}
          >
            <Search />
          </button>
          <label className={finding ? "finding" : ""}>
            <Search />
            <input
              ref={search}
              aria-label="게임 검색"
              placeholder="게임 및 사용자 검색"
              value={q}
              onChange={(e) => {
                Q(e.target.value);
                L("전체");
              }}
            />
            {q || finding ? (
              <button
                aria-label="검색 닫기"
                onClick={() => {
                  Q("");
                  H(false);
                }}
              >
                <X />
              </button>
            ) : (
              <kbd>/</kbd>
            )}
          </label>
          <button
            className="get"
            title="앱 다운로드"
            aria-label="앱 다운로드"
            onClick={() => M(true)}
          >
            <Download />
            <span>앱 다운로드</span>
          </button>
          <button className="notify" aria-label="알림" onClick={() => go(17)}>
            <Bell />
            {u?.people.some((m: any) => m.received && !m.sent) && <i />}
          </button>
          {u ? (
            <>
              <button className="balance" onClick={() => go(14)}>
                <Diamond size={18} />
                {u.unlimited ? "∞" : u.canato}
              </button>
              <button aria-label="프로필" onClick={() => profile(u.id)}>
                <Head />
              </button>
            </>
          ) : (
            <button className="signin" onClick={() => go(16)}>
              로그인
            </button>
          )}
        </div>
      </header>
      <footer>
        {(app ? [0, 1, 7, 8, -1] : [0, 1, 4, 6, -1]).map((i) => {
          const Icon = i < 0 ? Menu : icons[i];
          return (
            <button
              key={i}
              onClick={() => (i < 0 ? D(true) : go(i))}
              className={tab === i && !q ? "current" : ""}
            >
              <Icon />
              {i < 0 ? "더보기" : i === 6 ? "마켓" : i === 1 ? "탐색" : menu[i]}
            </button>
          );
        })}
      </footer>
      {drawer && <div className="scrim" onClick={() => D(false)} />}
      <aside className={drawer ? "opened" : ""} aria-label="전체 메뉴">
        <button
          className="dismiss"
          aria-label="메뉴 닫기"
          onClick={() => D(false)}
        >
          <X />
        </button>
        <button
          className="account"
          onClick={() => (u ? profile(u.id) : go(16))}
          title={u?.nick || "게스트"}
        >
          <Head />
          <span>
            {u?.nick || "게스트"}
            {u?.verified && <BadgeCheck size={16} color="#52e0a6" />}
            <small>{u ? status : "로그인 또는 회원가입"}</small>
          </span>
        </button>
        <nav>
          {groups.map((group, index) => (
            <section key={index}>
              {group.map((i) => {
                const Icon = icons[i];
                return (
                  <button
                    key={i}
                    title={labels[i]}
                    aria-label={labels[i]}
                    className={tab === i && !q ? "current" : ""}
                    onClick={() => go(i)}
                  >
                    <Icon />
                    <span>{labels[i]}</span>
                    {i === 7 && unread > 0 && <b>{unread}</b>}
                  </button>
                );
              })}
            </section>
          ))}
        </nav>
        <button
          className="sideDownload"
          title="앱 다운로드"
          onClick={() => {
            D(false);
            M(true);
          }}
        >
          <Download />
          <span>앱 다운로드</span>
        </button>
      </aside>
      <main key={q ? "results" : tab} data-tab={tab} className={home ? "homeRevamp" : ""}>
        {q &&
          u &&
          u.people
            .filter((m: any) => (m.nick + m.username).includes(q))
            .map((m: any) => (
              <button key={m.id} onClick={() => profile(m.id)}>
                {m.nick} @{m.username}
              </button>
            ))}
        {home && (
          <>
            <div className="homeWelcome">
              <div><h1>{u ? u.nick+" 님, 환영합니다" : "Cararenato"}</h1><p>나만의 세계를 발견하고 친구들과 함께 플레이하세요.</p></div>
              <button onClick={()=>go(14)}><Diamond size={18}/> 내 지갑 {u && <strong>{u.unlimited ? "∞" : u.canato.toLocaleString("ko-KR")}</strong>}</button>
            </div>
            <div className="homeSpotlight">
              <section className="homeHero" style={{backgroundImage:"linear-gradient(90deg,#0b1821f2 0%,#10222dc0 35%,transparent 88%),url(/world-0.webp)"}}>
                <div className="heroCopy"><small>추천 월드</small><h2>스카이 아일랜드</h2><p>구름 위 광장부터 먼 섬의 전망대까지. 자유롭게 탐험해 보세요.</p><div><button className="heroPlay" onClick={()=>start(0)}><Play size={19} fill="currentColor"/> 플레이</button><button className="heroDetails" onClick={()=>K(0)}>자세히 보기</button></div></div>
              </section>
              <div className="spotlightSide">{[4,1].map(i=><button key={i} onClick={()=>K(i)} style={{backgroundImage:"linear-gradient(0deg,#0e1622f5,transparent 95%),url(/world-"+i+".webp)"}}><span><small>{types[i]}</small><strong>{names[i]}</strong></span><Play size={20}/></button>)}</div>
            </div>
            {app && (
              <div className="appShortcuts">
                <button onClick={() => go(4)}>
                  <Shirt size={17} /> 아바타
                </button>
                <button onClick={() => go(12)}>
                  <Users size={17} /> 프로필
                </button>
                <button onClick={() => go(9)}>
                  <Flag size={17} /> 그룹
                </button>
                {app === "android" && (
                  <a href="cararenato-offline://play">
                    <Play size={17} /> 오프라인 게임
                  </a>
                )}
              </div>
            )}
            <div className="title friendsTitle">
              <h2>친구{u && <span> ({friends.length})</span>}</h2>
              <button onClick={() => go(7)}>
                모두 보기
                <ChevronRight />
              </button>
            </div>
            <div className={"friends" + (friends.length ? "" : " invite")}>
              <button
                className="addFriend"
                onClick={() => go(7)}
                aria-label="친구 추가"
              >
                <i>
                  <UserRoundPlus />
                </i>
                {friends.length > 0 && <span>친구 추가</span>}
              </button>
              {friends.length === 0 ? (
                <>
                  <div className="hello">
                    <strong>친구와 함께 플레이하세요</strong>
                    <small>
                      {u
                        ? "사용자를 찾아 첫 친구 요청을 보내세요."
                        : "로그인하고 친구를 추가해 보세요."}
                    </small>
                  </div>
                  <button className="find" onClick={() => go(7)}>
                    친구 찾기
                  </button>
                  <div className="characters" aria-hidden="true" />
                </>
              ) : (
                friends.map((m: any) => (
                  <button
                    className="buddy"
                    key={m.id}
                    onClick={() => profile(m.id)}
                    title={m.nick}
                  >
                    <i>{m.nick.slice(0, 1)}{m.room!==null&&m.room!==undefined&&<b className="friendOnline"/>}</i>
                    <span>{m.nick}</span>
                  </button>
                ))
              )}
            </div>
          </>
        )}
        {(tab < 4 || q) && (
          <>
            <div className="title">
              <h2>{home ? <>추천 게임</> : q ? "검색 결과" : menu[tab]}</h2>
              {home && (
                <button onClick={() => go(1)}>
                  모두 보기
                  <ChevronRight />
                </button>
              )}
              {!home && !q && (
                <div className="filters">
                  {[1, 2, 3].map((i) => (
                    <button
                      key={i}
                      className={tab === i ? "active" : ""}
                      onClick={() => go(i)}
                    >
                      {menu[i]}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {tab === 1 && !q && (
              <div className="filters difficulty">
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
            {cards(list)}
            {home && p.recent.length > 0 && (
              <>
                <div className="title">
                  <h2>최근 플레이</h2>
                  <button onClick={() => go(3)}>
                    모두 보기
                    <ChevronRight />
                  </button>
                </div>
                {cards(p.recent.slice(0, 4), true)}
              </>
            )}
            {home && (
              <>
                <h2>바로가기</h2>
                <div className="shortcuts">
                  {["아바타 꾸미기", "게임 만들기", "앱 다운로드"].map(
                    (name, i) => (
                      <button
                        key={name}
                        onClick={() =>
                          i === 2 ? M(true) : go(i === 1 ? 5 : 4)
                        }
                      >
                        <span>
                          {name}
                          <small>
                            {
                              [
                                "나만의 캐릭터 스타일",
                                "Cararenato Studio",
                                "Windows · Android",
                              ][i]
                            }
                          </small>
                        </span>
                        <i />
                        <ChevronRight />
                      </button>
                    ),
                  )}
                </div>
              </>
            )}
          </>
        )}
        {tab === 4 && !q && (
          <>
            <h2>
              <Shirt />
              아바타
            </h2>
            <Wardrobe
              uid={u?.id}
              p={p}
              save={save}
              status={status}
              nick={u?.nick || "게스트"}
              play={() => go(1)}
            />
          </>
        )}
        {tab === 12 && !q && u && (
          <UserProfile
            uid={profileId}
            u={u}
            refresh={refresh}
            playMap={playMap}
            go={go}
          />
        )}
        {tab >= 5 && !q && (tab !== 12 || !u) && (
          <Hub
            look={p.look}
            key={tab}
            tab={tab}
            u={u}
            refresh={refresh}
            go={go}
            save={save}
            playMap={playMap}
            initial={contact}
            openChat={openChat}
            openProfile={profile}
            joinGame={(id: any) => {
              if (typeof id === "number") start(id);
              else {
                const w = u?.feed.find(
                  (e: any) => e.kind === "world" && "world:" + e.id === id,
                );
                if (w) playMap(w);
                else alert("게시한 게임을 찾을 수 없습니다.");
              }
            }}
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
        {home && p.fav.length > 0 && (
          <>
            <h2>
              <Bookmark />
              즐겨찾기
            </h2>
            {cards(p.fav)}
          </>
        )}
      </main>
      {pick >= 0 && (
        <div className="overlay" onClick={() => K(-1)}>
          <section
            className="dialog gamepick"
            role="dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="close" onClick={() => K(-1)} aria-label="닫기">
              <X />
            </button>
            <div className="preview" style={art(pick)} />
            <h2>{names[pick]}</h2>
            <small>
              {types[pick]} · {levels[pick]} · 자유 플레이
            </small>
            <p>{descriptions[pick]}</p>
            <button
              className="primary"
              onClick={() => {
                start(pick);
                K(-1);
              }}
            >
              <Play />
              플레이
            </button>
            {!app && (
              <button
                className="web"
                onClick={() => {
                  K(-1);
                  M(true);
                }}
              >
                앱 다운로드
              </button>
            )}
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

            <Downloads />
          </section>
        </div>
      )}
      {game >= 0 && (
        <div className="game">
          <div ref={host} className="host" />
          <div className="hud">
            {game === 6 ? world.title : names[game]}
          </div>
          <div className="room">
            {u
              ? users
                ? "접속 " +
                  (users.length + 1) +
                  "명 · " +
                  (credit
                    ? "+2 Canto 적립"
                    : reward >= 10800000
                      ? "오늘 적립 완료"
                      : Math.floor((reward % 180000) / 60000) +
                        "분 " +
                        String(Math.floor((reward % 60000) / 1000)).padStart(
                          2,
                          "0",
                        ) +
                        "초 / 3분 · 2 Canto")
                : "동기화 대기 중"
              : "게스트 · 로그인하면 채팅과 적립이 가능합니다."}
          </div>
          <div className="playActions">
            <button
              onClick={(e) => {
                controller.current?.reset();
                e.currentTarget.blur();
              }}
            >
              <RotateCcw size={16} />
              재설정
            </button>
            <button onClick={() => G(-1)}>
              <X size={16} />
              나가기
            </button>
          </div>
          {u ? (
            <GameChat key={String(room)} room={room} me={u.id} />
          ) : (
            <div className="gameChat">
              <button
                onClick={() => {
                  G(-1);
                  go(16);
                }}
              >
                채팅 · 로그인
              </button>
            </div>
          )}
          <div className="pad">
            <div className="stick" data-stick="" aria-label="이동 조이스틱">
              <i />
            </div>
            <button data-key="Space">점프</button>
          </div>
          {err && (
            <div className="overlay">
              <section className="dialog">
                <h2>{err}</h2>
                <button onClick={() => G(-1)}>나가기</button>
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
