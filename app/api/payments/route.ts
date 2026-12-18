import { env } from "cloudflare:workers";
import { session, sql, same, fail, reply, db } from "../../../lib/session";

const plans = [
  {
    sku: "vip-month",
    tier: "VIP",
    label: "VIP · 1개월",
    amount: 10000,
    units: 0,
  },
  {
    sku: "vip-life",
    tier: "VIP",
    label: "VIP · 평생",
    amount: 30000,
    units: 0,
  },
  {
    sku: "plus-month",
    tier: "VIP+",
    label: "VIP+ · 1개월",
    amount: 30000,
    units: 0,
  },
  {
    sku: "plus-life",
    tier: "VIP+",
    label: "VIP+ · 평생",
    amount: 50000,
    units: 0,
  },
];
function expiry(order: any, now: number) {
  if (!order.sku || order.sku.endsWith("-life")) return 0;
  const d = new Date(now + 32400000),
    date = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + 2);
  d.setUTCDate(0);
  d.setUTCDate(Math.min(date, d.getUTCDate()));
  return d.getTime() - 32400000;
}
const prices = [100, 500, 1000, 5000, 10000, 50000, 100000];
const mobile = [10, 50, 110, 600, 1200, 7000, 50000];
const bonus = [0, 0, 0, 200, 200, 500, 1000];
function config() {
  const e = env as any,
    client = String(e.TOSS_CLIENT_KEY || ""),
    secret = String(e.TOSS_SECRET_KEY || "");
  const mode = e.CARARENATO_PAYMENTS_MODE;
  if (
    (mode === "test" || mode === "live") &&
    client.startsWith(mode + "_ck_") &&
    secret.startsWith(mode + "_sk_")
  )
    return { mode, client, secret };
  return { mode: "sandbox", client: "", secret: "" };
}
function catalog(device: string) {
  return prices.map((amount, i) => ({
    amount,
    units: device === "pc" ? Math.round(mobile[i] * 1.2) + bonus[i] : mobile[i],
  }));
}
function channel(r: Request) {
  return /Android|iPad|iPhone|iPod|Mobile/i.test(
    r.headers.get("user-agent") || "",
  ) || r.headers.get("sec-ch-ua-mobile") === "?1"
    ? "mobile"
    : "pc";
}
async function findOrder(orderId: string) {
  return sql(
    "SELECT id,uid,body,target,ts FROM entries WHERE kind='order' AND id=?",
    orderId,
  ).first<any>();
}
async function provider(path: string, secret: string, body?: any) {
  const headers: Record<string, string> = {
    Authorization: "Basic " + btoa(secret + ":"),
  };
  if (body) {
    headers["Content-Type"] = "application/json";
    headers["Idempotency-Key"] = body.orderId;
  }
  const response = await fetch(
    "https://api.tosspayments.com/v1/payments/" + path,
    {
      method: body ? "POST" : "GET",
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(12000),
    },
  );
  if (!response.ok) return null;
  return (await response.json()) as any;
}
export async function GET(r: Request) {
  const u = await session(r);
  if (!u) return fail("로그인해 주세요.", 401);
  const { mode } = config(),
    device = channel(r);
  const orders = await sql(
    "SELECT id,ts,target,json_extract(body,'$.label') label,json_extract(body,'$.until') expiry,json_extract(body,'$.mode') mode,json_extract(body,'$.units') units,json_extract(body,'$.amount') amount FROM entries WHERE kind='order' AND uid=? ORDER BY ts DESC,rowid DESC LIMIT 30",
    u.id,
  ).all();
  const test = await sql(
    "SELECT COALESCE(SUM(json_extract(body,'$.units')),0) n FROM entries WHERE kind='order' AND target='simulated' AND uid=?",
    u.id,
  ).first<any>();
  return reply({
    mode,
    device,
    plans,
    packs: catalog(device),
    orders: orders.results,
    testUnits: test.n,
  });
}
export async function POST(r: Request) {
  if (
    !same(r) ||
    !r.headers.get("content-type")?.startsWith("application/json")
  )
    return fail("잘못된 요청입니다.", 403);
  const u = await session(r);
  if (!u) return fail("로그인해 주세요.", 401);
  if (config().mode === "live" && u.id === (env as any).CARARENATO_OWNER_ID)
    return fail("최고 관리자는 충전 없이 사용할 수 있습니다.", 403);
  const b: any = await r.json().catch(() => null);
  if (!b || typeof b !== "object") return fail("올바른 주문이 아닙니다.");
  const { mode, client, secret } = config(),
    now = Date.now(),
    device = channel(r);
  if (b.op === "create") {
    const pack = b.sku
      ? plans.find((p) => p.sku === b.sku && p.amount === b.amount)
      : catalog(device).find((p) => p.amount === b.amount);
    if (!pack || pack.units !== b.units || mode !== b.mode)
      return fail("상품 정보가 변경되었습니다. 다시 확인해 주세요.");
    const exclusive = !!b.sku && mode === "live";
    const guard = exclusive
      ? ` AND NOT EXISTS(SELECT 1 FROM entries WHERE uid=? AND kind='order' AND json_extract(body,'$.mode')='live' AND json_extract(body,'$.sku') IS NOT NULL AND ((target='paid' AND (json_extract(body,'$.until')=0 OR json_extract(body,'$.until')>?)) OR target IN ('pending','verifying'))) AND NOT EXISTS(SELECT 1 FROM entries WHERE id=? AND kind='vip' AND target IN ('VIP','VIP+'))`
      : "";
    const id = crypto.randomUUID(),
      data = { ...pack, mode, device };
    const created = await sql(
      "INSERT INTO entries SELECT ?,?,'order','pending',?,? WHERE (SELECT COUNT(*) FROM entries WHERE uid=? AND kind='order' AND ts>?)<10" +
        guard,
      id,
      u.id,
      JSON.stringify(data),
      now,
      u.id,
      now - 60000,
      ...(exclusive ? [u.id, now, "grant-" + u.id] : []),
    ).run();
    if (!created.meta.changes && exclusive)
      return fail(
        "이미 이용 중이거나 처리 중인 주문이 있습니다. 구매 내역을 확인해 주세요.",
        409,
      );
    if (!created.meta.changes) return fail("잠시 후 다시 주문해 주세요.", 429);
    return reply({ ...data, orderId: id, client, customerKey: u.id });
  }
  const id = String(b.orderId || "");
  const row = await findOrder(id);
  if (!row || row.uid !== u.id) return fail("주문 내역이 없습니다.", 404);
  const order = JSON.parse(row.body);
  if (b.op === "cancel" && row.target === "pending") {
    const cancelled = await sql(
      "UPDATE entries SET target='cancelled' WHERE id=? AND uid=? AND target='pending'",
      id,
      u.id,
    ).run();
    if (!cancelled.meta.changes)
      return fail("주문 상태가 변경되었습니다.", 409);
    return reply({ status: "cancelled" });
  }
  if (!["confirm", "recheck"].includes(b.op) || order.mode !== mode)
    return fail("결제 환경이 일치하지 않습니다.");
  if (["paid", "simulated"].includes(row.target))
    return reply({
      status: row.target,
      label: order.label,
      units: order.units,
    });
  if (!["pending", "verifying"].includes(row.target))
    return fail("취소된 주문입니다.", 409);
  if (b.op === "confirm" && b.amount !== order.amount)
    return fail("주문 금액이 일치하지 않습니다.");
  if (mode === "sandbox") {
    if (b.op !== "confirm" || now - row.ts > 600000)
      return fail("주문이 만료되었습니다.");
    const updated = await sql(
      "UPDATE entries SET target='simulated',body=json_set(body,'$.until',?) WHERE id=? AND uid=? AND target='pending'",
      expiry(order, now),
      id,
      u.id,
    ).run();
    if (!updated.meta.changes) return fail("처리된 주문입니다.", 409);
    return reply({
      status: "simulated",
      label: order.label,
      units: order.units,
    });
  }
  let payment;
  try {
    if (b.op === "confirm" && row.target === "pending") {
      if (
        typeof b.paymentKey !== "string" ||
        !b.paymentKey ||
        b.paymentKey.length > 200 ||
        now - row.ts > 1800000
      )
        return fail("결제 인증 정보가 올바르지 않거나 만료되었습니다.");
      const lock = await sql(
        "UPDATE entries SET target='verifying',body=json_set(body,'$.paymentKey',?) WHERE id=? AND uid=? AND target='pending'",
        b.paymentKey,
        id,
        u.id,
      ).run();
      if (!lock.meta.changes) return fail("확인 중인 주문입니다.", 409);
      order.paymentKey = b.paymentKey;
      payment = await provider("confirm", secret, {
        paymentKey: b.paymentKey,
        orderId: id,
        amount: order.amount,
      });
    }
    if (!payment && order.paymentKey)
      payment = await provider("orders/" + encodeURIComponent(id), secret);
  } catch {
    return fail("결제사 응답 대기 중입니다. 내역에서 다시 확인하세요.", 503);
  }
  if (
    !payment ||
    payment.orderId !== id ||
    payment.currency !== "KRW" ||
    payment.totalAmount !== order.amount ||
    payment.paymentKey !== order.paymentKey ||
    payment.status !== "DONE" ||
    payment.balanceAmount !== order.amount
  )
    return fail(
      "승인된 결제를 확인할 수 없습니다. 중복 결제하지 말고 주문 내역을 확인하세요.",
      409,
    );
  const status = mode === "live" ? "paid" : "simulated";
  const batch = [];
  if (mode === "live" && !order.sku)
    batch.push(
      sql(
        "UPDATE members SET canato=canato+? WHERE id=? AND EXISTS (SELECT 1 FROM entries WHERE id=? AND uid=? AND kind='order' AND target='verifying')",
        order.units,
        u.id,
        id,
        u.id,
      ),
    );
  batch.push(
    sql(
      "UPDATE entries SET target=?,body=json_set(body,'$.confirmedAt',?,'$.until',?) WHERE id=? AND uid=? AND target='verifying'",
      status,
      now,
      expiry(order, now),
      id,
      u.id,
    ),
  );
  await db().batch(batch);
  return reply({ status, label: order.label, units: order.units });
}
