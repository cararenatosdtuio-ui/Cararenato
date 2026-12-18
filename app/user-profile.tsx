"use client";
import { useEffect, useState } from "react";
import { request } from "./social";
import { Viewer } from "./hub";
export default function UserProfile({ uid, u, refresh, playMap, go }: any) {
  const [p, P] = useState<any>(null),
    [bio, B] = useState(""),
    [err, E] = useState("");
  async function load() {
    try {
      const x = await request(
        "/api/user-profile?id=" + encodeURIComponent(uid || u.id),
      );
      P(x);
      B(x.bio);
    } catch (e: any) {
      E(e.message);
    }
  }
  useEffect(() => {
    P(null);
    E("");
    load();
  }, [uid, u.id]);
  async function act(op: string) {
    try {
      await request("/api/hub", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ op, target: p.id, body: bio }),
      });
      await refresh();
      await load();
    } catch (e: any) {
      E(e.message);
    }
  }
  return (
    <section className="profilePanel">
      {err && <p role="status">{err}</p>}
      {p && (
        <>
          <div className="profileHero">
            <Viewer color={p.color} look={p.look} />
            <div>
              <h1>
                {p.nick} {p.verified && <span className="verifiedTick">✓</span>}
              </h1>
              <p>@{p.username}</p>
              <div className="profileCounts">
                <b>{p.friends} 친구</b>
                <b>{p.followers} 팔로워</b>
                <b>{p.following} 팔로잉</b>
              </div>
              {p.id === u.id ? (
                <button onClick={() => go(16)}>설정</button>
              ) : (
                <button
                  className="primary"
                  onClick={() => act(p.followed ? "unfollow" : "follow")}
                >
                  {p.followed ? "팔로우 취소" : "팔로우"}
                </button>
              )}
            </div>
          </div>
          <h3>소개</h3>
          {p.id === u.id ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                act("bio");
              }}
            >
              <textarea
                maxLength={240}
                value={bio}
                onChange={(e) => B(e.target.value)}
                placeholder="자신을 소개하세요"
              />
              <button className="primary">저장</button>
            </form>
          ) : (
            <p>{p.bio || "아직 소개가 없습니다."}</p>
          )}
          <h3>제작한 게임 · {p.games.length}</h3>
          <div className="profileGames">
            {p.games.map((g: any) => (
              <button key={g.id} onClick={() => playMap(g)}>
                <b>{g.body}</b>
                <small>▶ 플레이</small>
              </button>
            ))}
          </div>
          {!p.games.length && <p>공개된 게임이 없습니다.</p>}
        </>
      )}
    </section>
  );
}
