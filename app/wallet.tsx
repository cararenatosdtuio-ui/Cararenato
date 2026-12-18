"use client";
import { useState } from "react";
import { Diamond, Coins, ArrowRightLeft, Gamepad2 } from "lucide-react";
import { request } from "./social";
import CashPayments from "./cash-payments";

export default function Wallet({ u, refresh }: any) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function exchange() {
    if (busy || u.unlimited || u.canto < 100) return;
    setBusy(true);
    setMessage("");
    try {
      await request("/api/hub", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ op: "exchange" }),
      });
      setMessage("100 Canto를 50 Canato로 교환했습니다.");
    } catch (e: any) {
      setMessage(e.message || "잔액을 확인해 주세요.");
    } finally {
      await refresh();
      setBusy(false);
    }
  }
  return (
    <div className="wallet">
      <h2>내 지갑</h2>
      <div className="money">
        <div><small><Diamond size={18}/>Canato</small>
          <strong>{u.unlimited ? "∞" : u.canato.toLocaleString("ko-KR")}</strong>
        </div>
        <div><small><Coins size={18}/>Canto</small>
          <strong>{u.unlimited ? "∞" : u.canto.toLocaleString("ko-KR")}</strong>
        </div>
      </div>
      {u.unlimited ? (
        <p>최고 관리자 계정에서는 두 화폐를 차감 없이 사용할 수 있습니다.</p>
      ) : (
        <section className="walletNotice">
          <h3><ArrowRightLeft size={19}/>화폐 교환</h3>
          <div className="swapLine">
            <p><strong>100 Canto</strong> → 50 Canato</p>
            <button className="primary" disabled={busy || u.canto < 100} onClick={exchange}>
              {busy ? "교환 중" : "50 Canato 받기"}
            </button>
          </div>
          <progress aria-label="교환에 필요한 Canto" max={100} value={Math.min(100,u.canto)} />
          <small>{u.canto < 100 ? "교환까지 " + (100 - u.canto) + " Canto 남음" : "교환 가능 횟수 " + Math.floor(u.canto / 100) + "회"}</small>
          {message && <p role="status">{message}</p>}
        </section>
      )}
      <CashPayments u={u} refresh={refresh} />
      <section className="walletNotice">
        <h3><Gamepad2 size={20}/>플레이 보상</h3>
        <p>로그인 후 게임에서 활동하면 <strong>3분마다 2 Canto</strong>를 받습니다. 매일 첫 접속 시 10 Canto도 지급합니다.</p>
        <small>게임별 하루 최대 3시간 · 120 Canto<br/>한국 시간 자정에 적립 시간이 초기화됩니다. 30초 이상 움직임이 없으면 적립이 일시 중지됩니다.</small>
      </section>
    </div>
  );
}
