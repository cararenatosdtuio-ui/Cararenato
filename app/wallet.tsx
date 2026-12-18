"use client";
import { useEffect, useState, useRef } from "react";
import {
  Diamond,
  Coins,
  ArrowRightLeft,
  CheckCircle2,
  ReceiptText,
} from "lucide-react";
import { request } from "./social";
const endpoint = "/api/payments";
const post = (data: any) =>
  request(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
const fmt = (n: number) => n.toLocaleString("ko-KR");
type Pack = { label?: string; sku?: string; amount: number; units: number };
const labels: Record<string, string> = {
  pending: "대기",
  verifying: "승인 확인 중",
  cancelled: "취소",
  paid: "지급 완료",
  simulated: "테스트 완료",
};
async function checkout(order: any) {
  if (!(window as any).TossPayments)
    await new Promise<void>((ok, no) => {
      const s = document.createElement("script");
      s.src = "https://js.tosspayments.com/v2/standard";
      s.onload = () => ok();
      s.onerror = () => no(Error("결제창을 불러오지 못했습니다."));
      document.head.appendChild(s);
    });
  const payment = (window as any)
    .TossPayments(order.client)
    .payment({ customerKey: order.customerKey });
  await payment.requestPayment({
    method: "CARD",
    amount: { currency: "KRW", value: order.amount },
    orderId: order.orderId,
    orderName: "Cararenato " + (order.label || fmt(order.units) + " Canato"),
    successUrl: location.origin + "/?checkout=success",
    failUrl: location.origin + "/?checkout=failed&ref=" + order.orderId,
  });
}
export default function Wallet({ u, refresh, old, vip }: any) {
  const [data, set] = useState<any>(null),
    [selected, select] = useState<Pack | null>(null),
    [busy, wait] = useState(false),
    [msg, status] = useState("");
  const handled = useRef(false);
  const live = data?.mode === "live",
    native =
      typeof window !== "undefined" &&
      (/CararenatoAndroid/.test(navigator.userAgent) ||
        !!(window as any).chrome?.webview);
  async function load() {
    set(await request(endpoint));
  }
  async function task(fn: () => Promise<string>) {
    if (busy) return;
    wait(true);
    status("");
    try {
      status(await fn());
    } catch (e: any) {
      status(e.message || "결제를 확인할 수 없습니다.");
    } finally {
      try {
        await Promise.all([load(), refresh()]);
      } catch {
        status("결과를 불러오지 못했습니다. 구매 내역을 다시 확인하세요.");
      }
      wait(false);
    }
  }
  function receipt(a: any) {
    if (a.label)
      return (
        a.label +
        (a.status === "paid"
          ? " 이용권이 활성화되었습니다."
          : " 테스트 완료 · 실제 청구와 혜택 지급은 없습니다.")
      );
    return a.status === "paid"
      ? fmt(a.units) + " Canato를 지급했습니다."
      : "테스트 완료 · " +
          fmt(a.units) +
          " 테스트 Canato를 적립했습니다. 실제 청구는 없습니다.";
  }
  useEffect(() => {
    if (handled.current) return;
    handled.current = true;
    const q = new URLSearchParams(location.search);
    if (q.has("checkout")) {
      history.replaceState(null, "", "/#wallet");
      task(async () => {
        if (q.get("checkout") !== "success") {
          if (q.get("ref")) await post({ op: "cancel", orderId: q.get("ref") });
          return "결제가 취소되었거나 인증에 실패했습니다.";
        }
        return receipt(
          await post({
            op: "confirm",
            orderId: q.get("orderId"),
            paymentKey: q.get("paymentKey"),
            amount: Number(q.get("amount")),
          }),
        );
      });
    } else load().catch((e) => status(e.message));
  }, []);
  function buy(pack: Pack) {
    select(null);
    task(async () => {
      const o = await post({ op: "create", ...pack, mode: data.mode });
      if (o.mode === "sandbox")
        return receipt(
          await post({ op: "confirm", orderId: o.orderId, amount: o.amount }),
        );
      await checkout(o);
      return "결제 승인 결과를 확인하고 있습니다.";
    });
  }
  return (
    <div className="wallet">
      {vip ? (
        <>
          <div className="clubHero">
            <small>CARARENATO　/　MEMBERSHIP</small>
            <h2>{u.vip?.tier || "VIP 멤버십"}</h2>
            <p>
              {u.vip
                ? u.vip.expiry
                  ? new Date(u.vip.expiry).toLocaleString("ko-KR") + "까지"
                  : "평생 이용 중"
                : "월간권은 1개월 동안 이용하며 자동으로 갱신되지 않습니다."}
            </p>
          </div>
        </>
      ) : (
        <>
          <h2>내 지갑</h2>
          <div className="money">
            <div>
              <small>
                <Diamond size={18} />
                Canato
              </small>
              <strong>{u.unlimited ? "∞" : fmt(u.canato)}</strong>
            </div>
            <div>
              <small>
                <Coins size={18} />
                Canto
              </small>
              <strong>{u.unlimited ? "∞" : fmt(u.canto)}</strong>
            </div>
          </div>
          {u.unlimited ? (
            <p className="walletNotice">
              <CheckCircle2 size={18} /> 최고 관리자 · Canato와 Canto를 차감
              없이 사용합니다.
            </p>
          ) : (
            <div className="swapLine">
              <small>매일 첫 접속 시 10 Canto</small>
              <button
                disabled={busy || u.canto < 100}
                onClick={() =>
                  task(async () => {
                    await request("/api/hub", {
                      method: "POST",
                      headers: { "content-type": "application/json" },
                      body: JSON.stringify({ op: "exchange" }),
                    });
                    return "100 Canto를 10 Canato로 교환했습니다.";
                  })
                }
              >
                <ArrowRightLeft size={16} />
                100 Canto → 10 Canato
              </button>
            </div>
          )}
        </>
      )}
      {msg && <p role="status">{msg}</p>}
      {!data && (
        <button
          disabled={busy}
          onClick={() => load().catch((e) => status(e.message))}
        >
          {busy ? "확인 중" : "구매 정보 다시 불러오기"}
        </button>
      )}
      {data && (
        <>
          {!vip && (
            <div className="swapLine">
              <h2>Canato 구매</h2>
              <small>
                {data.device === "pc"
                  ? "PC · 기본 20% 추가 및 구간별 보너스 포함"
                  : "모바일 기준"}
              </small>
            </div>
          )}
          {!live && (
            <div className="walletNotice">
              <strong>
                {data.mode === "test"
                  ? "토스페이먼츠 테스트"
                  : "테스트 구매 전용"}
              </strong>
              <p>
                현재 실결제는 비활성화되어 있습니다. 테스트 잔액은 상품 구매에
                사용할 수 없습니다.
              </p>
              <small>테스트 잔액　{fmt(data.testUnits)} Canato</small>
            </div>
          )}
          {native && data.mode !== "sandbox" && (
            <p>
              결제는 외부 브라우저에서 공식 사이트의 Canato 구매 메뉴를
              이용하세요.
            </p>
          )}
          {vip ? (
            <div className="clubPlans">
              {["VIP", "VIP+"].map((tier, i) => (
                <section key={tier}>
                  <h2>{tier}</h2>
                  <p>마켓 아이템 {i ? 15 : 5}% 할인</p>
                  <p>프로필 {tier} 배지</p>
                  {i === 1 && <p>매일 첫 접속 시 추가 100 Canto와 50 Canato</p>}
                  <div>
                    {data.plans
                      .filter((p: any) => p.tier === tier)
                      .map((p: any) => (
                        <button
                          key={p.sku}
                          disabled={
                            busy ||
                            (live && (u.unlimited || !!u.vip)) ||
                            (native && data.mode !== "sandbox")
                          }
                          onClick={() => select(p)}
                        >
                          <span>{p.label.split(" · ")[1]}</span>
                          <strong>{fmt(p.amount)}원</strong>
                        </button>
                      ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="packs">
              {data.packs.map((p: Pack) => (
                <button
                  key={p.amount}
                  disabled={
                    busy ||
                    (live && u.unlimited) ||
                    (native && data.mode !== "sandbox")
                  }
                  onClick={() => select(p)}
                >
                  <Diamond size={21} />
                  <strong>{fmt(p.units)}</strong>
                  <small>Canato</small>
                  <span>{fmt(p.amount)}원</span>
                </button>
              ))}
            </div>
          )}
          <div className="swapLine">
            <h3>
              <ReceiptText size={19} /> 구매 내역
            </h3>
            <button
              disabled={busy}
              onClick={() => load().catch((e) => status(e.message))}
            >
              새로고침
            </button>
          </div>
          {!data.orders.length && <small>구매 내역이 없습니다.</small>}
          {data.orders.map((a: any) => (
            <div key={a.id} className="receipt">
              <div>
                <strong>
                  {a.mode !== "live" ? "[테스트] " : ""}
                  {a.label || fmt(a.units) + " Canato"} · {fmt(a.amount)}원
                </strong>
                <small>
                  {new Date(a.ts).toLocaleString("ko-KR")} · {labels[a.target]}
                </small>
                <small>{a.id}</small>
              </div>
              {a.target === "verifying" && (
                <button
                  disabled={busy}
                  onClick={() =>
                    task(async () =>
                      receipt(await post({ op: "recheck", orderId: a.id })),
                    )
                  }
                >
                  승인 재확인
                </button>
              )}
              {a.target === "pending" && (
                <button
                  disabled={busy}
                  onClick={() =>
                    task(async () => {
                      await post({ op: "cancel", orderId: a.id });
                      return "대기 주문을 취소했습니다.";
                    })
                  }
                >
                  주문 취소
                </button>
              )}
            </div>
          ))}
        </>
      )}
      {old}
      {selected && (
        <div className="overlay" onClick={() => select(null)}>
          <section
            className="dialog"
            role="dialog"
            aria-label="구매 확인"
            onClick={(e) => e.stopPropagation()}
          >
            <h2>{live ? "카드 결제 확인" : "테스트 구매 확인"}</h2>
            <p>
              {selected.label || fmt(selected.units) + " Canato"} ·{" "}
              {fmt(selected.amount)}원
            </p>
            <p>
              {live
                ? "토스페이먼츠 결제창에서 카드 결제를 진행합니다."
                : selected.label
                  ? "실제 청구액 0원 · 테스트 주문이며 혜택은 지급되지 않습니다."
                  : "실제 청구액 0원 · 테스트 잔액에만 반영됩니다."}
            </p>
            <button className="primary" onClick={() => buy(selected)}>
              {live ? fmt(selected.amount) + "원 결제하기" : "테스트 구매하기"}
            </button>
            <button className="web" onClick={() => select(null)}>
              취소
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
