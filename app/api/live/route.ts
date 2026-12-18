import { env } from "cloudflare:workers";
import { session, sql, same, fail, reply, db } from "../../../lib/session";
const lifetime = 30000,
  slots = 6;
const key = (id: string, n: number) => "live/" + id + "/" + (n % slots);
const visible = ` FROM entries e JOIN members m ON m.id=e.uid WHERE e.kind='live' AND m.blocked=0 AND e.ts>?2 AND NOT EXISTS(SELECT 1 FROM edges WHERE kind='block' AND ((uid=?1 AND other=m.id) OR (uid=m.id AND other=?1)))`;
async function active(user: string, id: string) {
  return sql(
    "SELECT e.id,e.uid,e.target,e.body,m.nick" + visible + " AND e.id=?3",
    user,
    Date.now() - lifetime,
    id,
  ).first<any>();
}
async function clean(id: string) {
  await db().batch([
    sql("DELETE FROM entries WHERE kind='live' AND id=?", id),
    sql(
      "DELETE FROM entries WHERE kind IN ('watch','livechat') AND target=?",
      id,
    ),
  ]);
  await env.BUCKET!.delete(Array.from({ length: slots }, (_, n) => key(id, n)));
}
export async function GET(r: Request) {
  const u = await session(r);
  if (!u) return fail("로그인해 주세요.", 401);
  const q = new URL(r.url).searchParams,
    id = q.get("id") || "";
  if (!id) {
    const stale = await sql(
      "SELECT id FROM entries WHERE kind='live' AND ts<=? LIMIT 2",
      Date.now() - lifetime,
    ).all<any>();
    for (const a of stale.results) await clean(a.id);
    return reply(
      (
        await sql(
          `SELECT e.id,e.uid,e.body,m.nick,(SELECT count(*) FROM entries w WHERE w.kind='watch' AND w.target=e.id AND w.ts>?3) viewers` +
            visible +
            " AND CAST(e.target AS INTEGER)>0 ORDER BY e.ts DESC LIMIT 50",
          u.id,
          Date.now() - lifetime,
          Date.now() - 11000,
        ).all()
      ).results,
    );
  }
  const live = await active(u.id, id);
  if (!live) return fail("종료되었거나 볼 수 없는 방송입니다.", 404);
  const n = Number(q.get("seq"));
  if (q.has("seq")) {
    if (
      !Number.isSafeInteger(n) ||
      n < 1 ||
      n > Number(live.target) ||
      n <= Number(live.target) - slots
    )
      return fail("재생 구간 만료", 404);
    const chunk = await env.BUCKET!.get(key(id, n));
    if (!chunk || chunk.customMetadata?.seq !== String(n))
      return fail("재생 구간 만료", 404);
    return new Response(chunk.body, {
      headers: {
        "Content-Type": chunk.httpMetadata?.contentType || "video/webm",
        "Cache-Control": "private,no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
  const msgs = await sql(
    `SELECT e.id,e.uid,e.body,e.ts,m.nick FROM entries e JOIN members m ON e.uid=m.id WHERE e.kind='livechat' AND e.target=?2 AND m.blocked=0 AND NOT EXISTS(SELECT 1 FROM edges WHERE kind='block' AND ((uid=?1 AND other=m.id) OR (uid=m.id AND other=?1))) ORDER BY e.ts DESC,e.rowid DESC LIMIT 60`,
    u.id,
    id,
  ).all();
  const viewers = await sql(
    "SELECT COUNT(*) n FROM entries WHERE kind='watch' AND target=? AND ts>?",
    id,
    Date.now() - 11000,
  ).first<any>();
  return reply({
    ...live,
    seq: Number(live.target),
    messages: msgs.results.reverse(),
    viewers: viewers.n,
  });
}
export async function POST(r: Request) {
  if (!same(r)) return fail("잘못된 요청", 403);
  const u = await session(r);
  if (!u) return fail("로그인해 주세요.", 401);
  const q = new URL(r.url).searchParams,
    id = q.get("id") || "",
    op = q.get("op"),
    now = Date.now();
  if (op !== "chunk" && Number(r.headers.get("content-length")) > 4096)
    return fail("요청 크기 오류", 413);
  if (!env.BUCKET) return fail("방송 저장소에 연결되지 않았습니다.", 503);
  if (op === "start") {
    const title = (await r.text()).trim().slice(0, 70);
    if (!title) return fail("방송 제목이 필요합니다.");
    const room = crypto.randomUUID();
    const result = await sql(
      "INSERT INTO entries SELECT ?,?,'live','0',?,? WHERE NOT EXISTS(SELECT 1 FROM entries WHERE uid=? AND kind='live' AND ts>?)",
      room,
      u.id,
      title,
      now,
      u.id,
      now - lifetime,
    ).run();
    if (!result.meta.changes)
      return fail(
        "이미 방송 중입니다. 이전 방송 종료 후 다시 시도하세요.",
        409,
      );
    return reply({ id: room });
  }
  const live = await active(u.id, id);
  if (!live) return fail("종료되었거나 볼 수 없는 방송입니다.", 404);
  if (op === "watch" && live.uid !== u.id) {
    await sql(
      "INSERT INTO entries VALUES(?,?,'watch',?,'',?) ON CONFLICT(id) DO UPDATE SET ts=excluded.ts",
      "view:" + id + ":" + u.id,
      u.id,
      id,
      now,
    ).run();
    return reply(true);
  }
  if (op === "chat") {
    const text = (await r.text()).trim().slice(0, 200);
    if (!text) return fail("내용을 입력하세요.");
    const sent = await sql(
      "INSERT INTO entries SELECT ?,?,'livechat',?,?,? WHERE NOT EXISTS(SELECT 1 FROM entries WHERE uid=? AND kind='livechat' AND ts>?)",
      crypto.randomUUID(),
      u.id,
      id,
      text,
      now,
      u.id,
      now - 950,
    ).run();
    if (!sent.meta.changes) return fail("잠시 후 다시 보내세요.", 429);
    return reply(true);
  }
  if (live.uid !== u.id) return fail("방송자만 가능합니다.", 403);
  if (op === "stop") {
    await clean(id);
    return reply(true);
  }
  if (op !== "chunk") return fail("요청 오류");
  const type = r.headers.get("content-type")?.split(";")[0],
    size = Number(r.headers.get("content-length"));
  if (
    !type ||
    !["video/webm", "video/mp4"].includes(type) ||
    size > 3500000 ||
    !r.body
  )
    return fail("영상 형식이나 크기를 확인하세요.");
  const data = await r.arrayBuffer();
  if (!data.byteLength || data.byteLength > 3500000)
    return fail("영상 크기 오류");
  const seq = Number(live.target) + 1;
  await env.BUCKET.put(key(id, seq), data, {
    httpMetadata: { contentType: type },
    customMetadata: { seq: String(seq) },
  });
  const changed = await sql(
    "UPDATE entries SET ts=?,target=? WHERE id=? AND uid=? AND kind='live' AND target=?",
    now,
    String(seq),
    id,
    u.id,
    live.target,
  ).run();
  if (!changed.meta.changes) {
    await env.BUCKET.delete(key(id, seq));
    return fail("방송 상태가 바뀌었습니다.", 409);
  }
  return reply({ seq });
}
