import { session, sql, same, fail, reply, db } from "../../../lib/session";
export async function POST(r: Request) {
  if (
    !same(r) ||
    !r.headers.get("content-type")?.startsWith("application/json")
  )
    return fail("요청 오류", 403);
  const u = await session(r);
  if (!u) return fail("로그인이 필요합니다.", 401);
  const { room, x, y, z, op, scope, message, details } =
    (await r.json()) as any;
  const custom = typeof room === "string" && /^world:[0-9a-f-]{36}$/.test(room);
  if (
    custom &&
    !(await sql(
      "SELECT 1 FROM entries e JOIN members m ON e.uid=m.id WHERE e.kind='world' AND e.id=? AND m.blocked=0",
      room.slice(6),
    ).first())
  )
    return fail("게시되지 않은 맵입니다.", 404);
  if (!custom && (!Number.isInteger(room) || room < 0 || room > 5))
    return fail("잘못된 게임입니다.");
  if (op === "chat") {
    const now = Date.now();
    if (!["global", "server"].includes(scope))
      return fail("잘못된 채팅 채널입니다.");
    if (
      !(await sql(
        "SELECT 1 FROM presence WHERE uid=? AND room=? AND ts>?",
        u.id,
        room,
        now - 6500,
      ).first())
    )
      return fail("게임 연결을 확인해 주세요.", 403);
    const channel = scope === "global" ? "global" : "room:" + room;
    if (message !== undefined) {
      const body =
        typeof message === "string"
          ? message
              .normalize("NFKC")
              .replace(/[\p{Cc}\p{Cf}]/gu, "")
              .trim()
          : "";
      if (
        !body ||
        body.length > 140 ||
        /(https?:|www\.|01[016789][ .-]*\d{3,4}[ .-]*\d{4}|씨발|시발|개새끼|fuck)/i.test(
          body,
        )
      )
        return fail("내용을 확인해 주세요. 링크와 연락처는 보낼 수 없습니다.");
      const sent = await sql(
        "INSERT INTO entries SELECT ?,?,'gamechat',?,?,? WHERE NOT EXISTS(SELECT 1 FROM entries WHERE uid=? AND kind='gamechat' AND (ts>? OR (body=? AND ts>?)))",
        crypto.randomUUID(),
        u.id,
        channel,
        body,
        now,
        u.id,
        now - 1500,
        body,
        now - 10000,
      ).run();
      if (!sent.meta.changes) return fail("잠시 후 다시 보내세요.", 429);
      await sql(
        "DELETE FROM entries WHERE kind='gamechat' AND ts<?",
        now - 86400000,
      ).run();
    }
    const rows = await sql(
      `SELECT e.id,e.uid,m.nick,e.body,e.ts FROM entries e JOIN members m ON m.id=e.uid WHERE e.kind='gamechat' AND e.target=? AND e.ts>? AND m.blocked=0 AND NOT EXISTS(SELECT 1 FROM edges WHERE kind='block' AND ((uid=? AND other=e.uid) OR (uid=e.uid AND other=?))) ORDER BY e.ts DESC,e.rowid DESC LIMIT 40`,
      channel,
      now - 86400000,
      u.id,
      u.id,
    ).all();
    return reply(rows.results.reverse());
  }

  if (
    ![x, y, z].every(Number.isInteger) ||
    Math.abs(x) > (custom ? 156 : 400) ||
    y < -80 ||
    y > (custom ? 30 : 180) ||
    z > (custom ? 85 : 220) ||
    z < -990
  )
    return fail("위치 오류");
  const now = Date.now(),
    id = u.id,
    day = new Date(now + 32400000).toISOString().slice(0, 10);
  const prev = await sql("SELECT * FROM presence WHERE uid=?", id).first<any>();
  const dt = prev ? now - prev.ts : 0;
  if (prev && dt < 600) return fail("전송 간격 오류", 429);
  const d = prev ? Math.hypot(x - prev.x, z - prev.z) : 0;
  const continuous =
    prev && room === prev.room && dt < 5000 && d <= dt * 0.084 + 4;
  const moved = continuous && (d > 2 || Math.abs(y - prev.y) > 2);
  const valid =
    continuous &&
    (moved ||
      (await sql(
        "SELECT 1 FROM entries WHERE id=? AND target=? AND ts>?",
        "activity-" + id,
        String(room),
        now - 30000,
      ).first()));

  const batch = [
    sql(
      "INSERT INTO presence VALUES(?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET room=excluded.room,x=excluded.x,y=excluded.y,z=excluded.z,ts=excluded.ts WHERE presence.ts<=?",
      id,
      room,
      x,
      y,
      z,
      now,
      now - 600,
    ),
  ];
  if (moved)
    batch.push(
      sql(
        "INSERT OR REPLACE INTO entries VALUES(?,?,'activity',?,'',?)",
        "activity-" + id,
        id,
        String(room),
        now,
      ),
    );
  if (valid) {
    const elapsed = Math.min(2400, dt);

    batch.unshift(
      sql(
        `INSERT INTO playtime SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM presence WHERE uid=? AND ts=?) ON CONFLICT(uid,room) DO UPDATE SET ms=CASE WHEN day<>excluded.day THEN excluded.ms ELSE min(10800000,ms+excluded.ms) END,day=excluded.day`,
        id,
        room,
        day,
        elapsed,
        id,
        prev.ts,
      ),
    );
    batch.unshift(
      sql(
        `UPDATE members SET canto=canto+2 WHERE id=? AND EXISTS (SELECT 1 FROM presence WHERE uid=? AND ts=?) AND EXISTS (SELECT 1 FROM playtime WHERE uid=? AND room=? AND day=? AND ms<10800000 AND CAST((ms+?)/180000 AS INTEGER)>CAST(ms/180000 AS INTEGER))`,
        id,
        id,
        prev.ts,
        id,
        room,
        day,
        elapsed,
      ),
    );
  }
  batch.push(
    sql(
      "SELECT p.uid,m.nick,p.x,p.y,p.z,f.data AS profile FROM presence p JOIN members m ON p.uid=m.id LEFT JOIN profiles f ON f.uid=p.uid WHERE p.uid<>? AND p.room=? AND ts>? AND m.blocked=0 AND NOT EXISTS(SELECT 1 FROM edges WHERE kind='block' AND ((uid=? AND other=p.uid) OR (uid=p.uid AND other=?))) ORDER BY ts DESC LIMIT 15",
      id,
      room,
      now - 6000,
      id,
      id,
    ),
  );
  const results = await db().batch(batch);
  const ms = details
    ? (
        await sql(
          "SELECT ms FROM playtime WHERE uid=? AND room=? AND day=?",
          id,
          room,
          day,
        ).first<any>()
      )?.ms || 0
    : 0;
  const players = results[results.length - 1].results.map(
    ({ profile, ...row }: any) => {
      let data;
      try {
        data = JSON.parse(profile);
      } catch {}
      const tint = (v: unknown) =>
        typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined;
      const a = data?.look;
      const index = (v: number, max: number) =>
        Number.isInteger(v) && v >= 0 && v <= max ? v : 0;
      let item;
      if (
        typeof a?.item?.name === "string" &&
        a.item.name.length <= 32 &&
        a.item.version === 1 &&
        Array.isArray(a.item.layers) &&
        a.item.layers.length <= 12 &&
        JSON.stringify(a.item).length < 4000
      ) {
        item = {
          name: a.item.name,
          version: 1,
          layers: a.item.layers.map((l: any) => ({
            anchor: l?.anchor,
            shape: l?.shape,
            color: l?.color,
            xyz: l?.xyz,
            size: l?.size,
            angle: l?.angle,
          })),
        };
      }
      return {
        ...row,
        color: tint(data?.color),
        look: {
          item,
          hairColor: tint(a?.hairColor),
          skin: tint(a?.skin),
          pants: tint(a?.pants),
          hair: index(a?.hair, 3),
          accessory: index(a?.accessory, 3),
          face: index(a?.face, 2),
          outfit: index(a?.outfit, 2),
        },
      };
    },
  );
  return reply(
    details
      ? { players, ms, earned: !!(valid && results[0].meta.changes) }
      : players,
  );
}
