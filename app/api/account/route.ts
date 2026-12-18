import { env } from "cloudflare:workers";
import {
  session,
  sql,
  same,
  fail,
  reply,
  db,
  derive,
  digest,
} from "../../../lib/session";

function mailConfig() {
  const { RESEND_API_KEY, CARARENATO_MAIL_FROM } = env as any;
  return RESEND_API_KEY && CARARENATO_MAIL_FROM
    ? { key: RESEND_API_KEY, from: CARARENATO_MAIL_FROM }
    : null;
}
export async function GET(r: Request) {
  const u = await session(r);
  if (!u) return fail("로그인해 주세요.", 401);
  const contact = await sql(
    "SELECT body FROM entries WHERE uid=? AND kind='verifiedEmail'",
    u.id,
  ).first<any>();
  const pending = await sql(
    "SELECT target FROM entries WHERE id=? AND kind='emailChallenge' AND ts>?",
    "email-code:" + u.id,
    Date.now() - 600000,
  ).first<any>();
  const sessions = await sql(
    "SELECT count(*) n FROM sessions WHERE uid=? AND expires>?",
    u.id,
    Date.now(),
  ).first<any>();
  return reply({
    email: contact?.body,
    pending: pending?.target,
    sessions: sessions.n,
    available: !!mailConfig(),
  });
}
export async function POST(r: Request) {
  if (
    !same(r) ||
    !r.headers.get("content-type")?.startsWith("application/json")
  )
    return fail("요청 오류", 403);
  const u = await session(r);
  if (!u) return fail("로그인해 주세요.", 401);
  const data: any = await r.json().catch(() => null);
  if (!data) return fail("요청 오류");
  const id = u.id,
    now = Date.now(),
    challenge = "email-code:" + id;
  if (data.op === "signoutOthers") {
    await sql("DELETE FROM sessions WHERE uid=? AND hash<>?", id, u.hash).run();
    return reply(true);
  }
  if (data.op === "password" || data.op === "send") {
    if (typeof data.password !== "string" || data.password.length > 100)
      return fail("현재 비밀번호를 확인하세요.");
    const key = "authcheck:" + id + ":" + Math.floor(now / 600000);
    const rate = await sql(
      "INSERT INTO limits(id) VALUES(?) ON CONFLICT(id) DO UPDATE SET hits=hits+1 RETURNING hits",
      key,
    ).first<any>();
    if (rate.hits > 10) return fail("잠시 후 다시 시도하세요.", 429);
    const current = await derive(data.password, id);
    if (
      !(await sql(
        "SELECT 1 FROM members WHERE id=? AND password=?",
        id,
        current,
      ).first())
    )
      return fail("현재 비밀번호가 일치하지 않습니다.", 403);
    if (data.op === "password") {
      if (
        typeof data.next !== "string" ||
        data.next === data.password ||
        data.next.trim().length < 10 ||
        data.next.length > 100
      )
        return fail("기존과 다른 10~100자 비밀번호를 입력하세요.");
      const [changed] = await db().batch([
        sql(
          "UPDATE members SET password=? WHERE id=? AND password=?",
          await derive(data.next, id),
          id,
          current,
        ),
        sql("DELETE FROM sessions WHERE uid=? AND hash<>?", id, u.hash),
        sql("DELETE FROM entries WHERE id=?", challenge),
      ]);
      if (!changed.meta.changes) return fail("다시 로그인해 주세요.", 409);
      return reply(true);
    }
    const mail = mailConfig();
    if (!mail) return fail("발송 서비스 연결 전입니다.", 503);
    const email = String(data.email || "")
      .trim()
      .toLowerCase();
    if (
      email.length > 254 ||
      !/^[-a-z0-9._+]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(email)
    )
      return fail("이메일 주소를 확인하세요.");
    const throttle =
      "mail:" + (await digest(email)) + ":" + Math.floor(now / 3600000);
    const count = await sql(
      "INSERT INTO limits(id) VALUES(?) ON CONFLICT(id) DO UPDATE SET hits=hits+1 RETURNING hits",
      throttle,
    ).first<any>();
    if (count.hits > 5)
      return fail("해당 주소의 발송 한도에 도달했습니다.", 429);
    const code = String(
      crypto.getRandomValues(new Uint32Array(1))[0] % 1000000,
    ).padStart(6, "0");
    const nonce = crypto.randomUUID();
    const hash = await digest(
      JSON.stringify([mail.key, id, email, nonce, code]),
    );
    const created = await sql(
      "INSERT INTO entries VALUES(?,?,'emailChallenge',?,?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body,ts=excluded.ts,target=excluded.target WHERE entries.ts<=?",
      challenge,
      id,
      email,
      JSON.stringify({ nonce, hash, attempts: 0 }),
      now,
      now - 60000,
    ).run();
    if (!created.meta.changes) return fail("1분 후에 다시 요청해 주세요.", 429);
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + mail.key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: mail.from,
          to: [email],
          subject: "Cararenato 이메일 인증",
          text:
            "인증 코드 " +
            code +
            " 를 설정에 입력하세요. 유효 시간은 10분입니다. 본인이 요청하지 않았다면 코드를 공유하지 마세요.",
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok || !((await res.json()) as any)?.id) throw Error();
      return reply(true);
    } catch {
      await sql(
        "DELETE FROM entries WHERE id=? AND json_extract(body,'$.nonce')=?",
        challenge,
        nonce,
      ).run();
      return fail(
        "인증 메일을 보내지 못했습니다. 잠시 후 다시 시도하세요.",
        502,
      );
    }
  }
  if (data.op !== "verify") return fail("잘못된 요청입니다.");
  const mail = mailConfig();
  if (!mail) return fail("발송 서비스 연결 전입니다.", 503);
  if (typeof data.code !== "string" || !/^\d{6}$/.test(data.code))
    return fail("숫자 여섯 자리를 입력하세요.");
  const row = await sql(
    "UPDATE entries SET body=json_set(body,'$.attempts',json_extract(body,'$.attempts')+1) WHERE id=? AND uid=? AND kind='emailChallenge' AND ts>? AND json_extract(body,'$.attempts')<5 RETURNING target,body",
    challenge,
    id,
    now - 600000,
  ).first<any>();
  if (!row)
    return fail(
      "인증이 만료됐거나 시도 횟수를 초과했습니다. 새 코드를 요청하세요.",
      409,
    );
  const { hash, nonce } = JSON.parse(row.body);
  if (
    hash !==
    (await digest(JSON.stringify([mail.key, id, row.target, nonce, data.code])))
  )
    return fail("코드가 일치하지 않습니다.");
  const emailId = "email:" + (await digest(row.target));
  const [result] = await db().batch([
    sql(
      "INSERT OR IGNORE INTO entries SELECT ?,?,'verifiedEmail','',target,? FROM entries WHERE id=? AND uid=? AND json_extract(body,'$.nonce')=?",
      emailId,
      id,
      now,
      challenge,
      id,
      nonce,
    ),
    sql(
      "DELETE FROM entries WHERE uid=? AND kind='verifiedEmail' AND id<>? AND EXISTS(SELECT 1 FROM entries WHERE id=? AND uid=?)",
      id,
      emailId,
      emailId,
      id,
    ),
    sql(
      "DELETE FROM entries WHERE id=? AND json_extract(body,'$.nonce')=?",
      challenge,
      nonce,
    ),
  ]);
  if (!result.meta.changes)
    return fail("이미 등록됐거나 만료된 인증 요청입니다.", 409);
  return reply(true);
}
