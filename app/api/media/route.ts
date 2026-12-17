import { env } from "cloudflare:workers";
import { session, sql, same, fail, reply } from "../../../lib/session";
export async function POST(r: Request) {
  const u = await session(r);
  if (!u || !same(r)) return fail("로그인 필요", 403);
  let type = r.headers.get("content-type") || "",
    title = new URL(r.url).searchParams.get("title")?.trim().slice(0, 80);
  if (
    !title ||
    ![
      "video/mp4",
      "video/webm",
      "audio/mpeg",
      "audio/wav",
      "audio/ogg",
      "audio/mp4",
    ].includes(type)
  )
    return fail("지원하지 않는 형식입니다.");
  let size = Number(r.headers.get("content-length"));
  if (size < 1 || size > 25000000 || !r.body)
    return fail("파일당 최대 25 MB입니다.");
  const id = crypto.randomUUID();
  const payload = await r.arrayBuffer();
  if (payload.byteLength !== size) return fail("파일 크기 오류");
  await env.BUCKET!.put(id, payload, { httpMetadata: { contentType: type } });
  try {
    await sql(
      "INSERT INTO entries VALUES(?,?,?,?,?,?)",
      id,
      u.id,
      type.startsWith("audio") ? "music" : "video",
      "",
      title,
      Date.now(),
    ).run();
  } catch {
    await env.BUCKET!.delete(id);
    return fail("저장 실패");
  }
  return reply(true);
}
export async function GET(r: Request) {
  if (!(await session(r))) return fail("로그인 필요", 403);
  const id = new URL(r.url).searchParams.get("id") || "";
  if (
    !(await sql(
      "SELECT id FROM entries WHERE id=? AND kind IN ('music','video')",
      id,
    ).first())
  )
    return fail("없음", 404);
  const info = await env.BUCKET!.head(id);
  if (!info) return fail("없음", 404);
  const h = new Headers({
    "X-Content-Type-Options": "nosniff",
    "Accept-Ranges": "bytes",
    "Cache-Control": "private,no-store",
    "Content-Type":
      info.httpMetadata?.contentType || "application/octet-stream",
  });
  const m = r.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  const start = m
    ? m[1]
      ? Number(m[1])
      : Math.max(0, info.size - Number(m[2]))
    : 0;
  const end =
    m?.[1] && m[2] ? Math.min(info.size - 1, Number(m[2])) : info.size - 1;
  if (start > end)
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": "bytes */" + info.size },
    });
  const length = end - start + 1;
  const file = await env.BUCKET!.get(id, { range: { offset: start, length } });
  if (!file) return fail("없음", 404);
  if (m) h.set("Content-Range", "bytes " + start + "-" + end + "/" + info.size);
  h.set("Content-Length", String(length));
  return new Response(file.body, { headers: h, status: m ? 206 : 200 });
}
