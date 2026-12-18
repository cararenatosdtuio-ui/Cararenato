import {env} from "cloudflare:workers";
import {readRbxl} from "../../../desktop/studio/rbxl.mjs";
import { sql, session, same, digest, reply, fail } from "../../../lib/session";
import { parse, exportGrid } from "../../../desktop/studio/project.mjs";
import { readItem } from "../../../lib/studio-item";

export async function GET(r: Request) {
  const u = await session(r);
  if (!u) return fail("로그인이 필요합니다.", 401);
  return reply({
    projects: (
      await sql(
        "SELECT target name, ts, EXISTS(SELECT 1 FROM entries w WHERE w.id=substr(d.id,7) AND w.kind='world' AND w.uid=d.uid) published FROM entries d WHERE uid=? AND kind='draft' ORDER BY ts DESC LIMIT 60",
        u.id,
      ).all()
    ).results,
    items: (
      await sql(
        "SELECT body FROM entries WHERE uid=? AND kind='studioItem' ORDER BY ts DESC LIMIT 60",
        u.id,
      ).all()
    ).results.map((x: any) => JSON.parse(x.body)),
  });
}
export async function POST(r: Request) {
  const b = (await r.json().catch(() => null)) as any;
  if (!b) return fail("요청을 확인하세요.");
  const now = Date.now();
  if (b.op === "link" || b.op === "revoke") {
    if (!same(r)) return fail("사이트에서 연결하세요.", 403);
    const u = await session(r);
    if (!u) return fail("로그인이 필요합니다.", 401);
    await sql(
      "DELETE FROM entries WHERE uid=? AND kind IN ('studioLink','studioToken') AND (kind='studioLink' OR ts<? OR ?=1)",
      u.id,
      now,
      Number(b.op === "revoke"),
    ).run();
    if (b.op === "revoke") return reply(true);
    const code = crypto.randomUUID();
    await sql(
      "INSERT INTO entries VALUES(?,?,'studioLink',?,'',?)",
      "link:" + (await digest(code)),
      u.id,
      u.hash,
      now + 180000,
    ).run();
    return reply({ code });
  }
  // Local WebView2 uses file:// and no cookies. Only accept scoped credentials here.
  const send = (body: any, status = 200) =>
    Response.json(body, {
      status,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-store",
      },
    });
  const error = (error: string, status = 400) => send({ error }, status);
  if (typeof b.key !== "string" || b.key.length !== 36)
    return error("사이트에서 Studio를 다시 연결하세요.", 401);
  const pair = b.op === "pair",
    id = (pair ? "link:" : "studio:") + (await digest(b.key));
  const u = await sql(
    "SELECT m.id,m.username,s.hash,s.expires FROM entries e JOIN sessions s ON s.hash=e.target AND s.uid=e.uid JOIN members m ON m.id=e.uid WHERE e.id=? AND e.kind=? AND e.ts>? AND s.expires>? AND m.blocked=0",
    id,
    pair ? "studioLink" : "studioToken",
    now,
    now,
  ).first<any>();
  if (!u)
    return error("연결이 만료되었습니다. 사이트에서 다시 연결하세요.", 401);
  const owner=!!(env as any).CARARENATO_OWNER_ID&&u.id===(env as any).CARARENATO_OWNER_ID
  if(b.op==="rights")return send({importRbxl:owner})
  if(b.op==="importRbxl"){
    if(!owner)return error("최고 관리자 전용 기능입니다.",403)
    if(typeof b.file!=="string"||b.file.length>11200000)return error("RBXL 파일은 최대 8 MB입니다.")
    try{return send(readRbxl(Uint8Array.from(atob(b.file),c=>c.charCodeAt(0))))}catch(e:any){return error(e.message||"RBXL을 읽을 수 없습니다.")}
  }
  if (pair) {
    const token = crypto.randomUUID();
    const used = await sql(
      "UPDATE entries SET id=?,kind='studioToken',ts=? WHERE id=? AND kind='studioLink'",
      "studio:" + (await digest(token)),
      u.expires,
      id,
    ).run();
    if (!used.meta.changes) return error("이미 사용한 코드입니다.", 401);
    return send({ token, username: u.username, uid: u.id,importRbxl:owner });
  }
  if (b.op === "disconnect") {
    await sql("DELETE FROM entries WHERE id=?", id).run();
    return send(true);
  }
  if (b.op === "list")
    return send(
      (
        await sql(
          "SELECT substr(id,7) id,target name,ts FROM entries WHERE uid=? AND kind='draft' ORDER BY ts DESC LIMIT 60",
          u.id,
        ).all()
      ).results,
    );
  if (b.op === "item") {
    try {
      const item = readItem(b.item);
      if (JSON.stringify(item).length > 10000) throw Error();
      await sql(
        "INSERT INTO entries VALUES(?,?,'studioItem',?,?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body,ts=excluded.ts WHERE entries.uid=excluded.uid",
        "item:" + (await digest(u.id + ":" + item.name)),
        u.id,
        item.name,
        JSON.stringify(item),
        now,
      ).run();
      return send(true);
    } catch {
      return error("아이템을 저장할 수 없습니다.");
    }
  }
  if (typeof b.id !== "string" || !sane(b.id))
    return error("프로젝트 번호 오류");
  const draft = "draft:" + b.id;
  if (b.op === "open") {
    const row = await sql(
      "SELECT body,target name,ts FROM entries WHERE id=? AND uid=? AND kind='draft'",
      draft,
      u.id,
    ).first<any>();
    return row
      ? send({ project: JSON.parse(row.body), name: row.name, ts: row.ts })
      : error("프로젝트를 찾을 수 없습니다.", 404);
  }
  if (b.op !== "save" && b.op !== "publish") return error("작업 오류");
  const name = String(b.name || "")
      .trim()
      .slice(0, 50),
    data = JSON.stringify(b.project);
  if (!name || !data || new TextEncoder().encode(data).length > 1000000)
    return error("이름 또는 프로젝트 크기를 확인하세요.");
  let grid = "";
  try {
    const parts = parse(b.project);
    if (b.op === "publish") grid = exportGrid(parts).join("");
  } catch {
    return error(
      "프로젝트를 확인하세요. 게시하려면 원점에서 -Z 방향 4스터드에 발판을 추가하세요.",
    );
  }
  const ts = Math.max(now, Number(b.rev || 0) + 1);
  if (!Number.isSafeInteger(ts) || ts > now + 60000) return error("버전 오류");
  const result = b.rev
    ? await sql(
        "UPDATE entries SET body=?,target=?,ts=? WHERE id=? AND uid=? AND kind='draft' AND ts=?",
        data,
        name,
        ts,
        draft,
        u.id,
        b.rev,
      ).run()
    : await sql(
        "INSERT OR IGNORE INTO entries VALUES(?,?,'draft',?,?,?)",
        draft,
        u.id,
        name,
        data,
        ts,
      ).run();
  if (!result.meta.changes)
    return error(
      "다른 창에서 수정되었습니다. 로컬 저장 후 프로젝트를 다시 여세요.",
      409,
    );
  if (grid) {
    const result = await sql(
      "INSERT INTO entries SELECT ?,?,'world',?,?,? WHERE EXISTS(SELECT 1 FROM entries WHERE id=? AND uid=? AND ts=?) ON CONFLICT(id) DO UPDATE SET body=excluded.body,target=excluded.target,ts=excluded.ts WHERE entries.uid=excluded.uid AND entries.kind='world'",
      b.id,
      u.id,
      grid,
      name,
      ts,
      draft,
      u.id,
      ts,
    ).run();
    if (!result.meta.changes) return error("공개 버전 충돌", 409);
  }
  return send({ ts });
}
function sane(s: string) {
  return /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(s);
}
