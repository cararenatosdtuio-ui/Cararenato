import { env } from "cloudflare:workers";
import { session, sql, same, fail, reply } from "../../../lib/session";
export async function POST(r: Request) { return fail("모먼트가 종료되었습니다.",410) }
export async function GET(r: Request) {
  const u=await session(r); if (!u) return fail("로그인 필요", 403);
  const id = new URL(r.url).searchParams.get("id") || "";
  if (
    !(await sql(
      "SELECT id FROM entries WHERE id=? AND uid=? AND kind IN ('moment','video')",
      id,u.id,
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
