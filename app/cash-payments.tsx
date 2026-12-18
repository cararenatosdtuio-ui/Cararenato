"use client";
import {useEffect,useRef,useState} from "react";
import {CreditCard,Diamond,ExternalLink,ShieldCheck} from "lucide-react";
import {CASH_PACKS} from "../lib/payment-catalog";
import {request} from "./social";
const number=(n:number)=>n.toLocaleString("ko-KR");
const send=(body:any)=>request("/api/payments",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
let sdk:Promise<any>|undefined;
function tossSdk(){
 return sdk??=new Promise((resolve,reject)=>{
  if((window as any).TossPayments){resolve((window as any).TossPayments);return;}
  const script=document.createElement("script");script.src="https://js.tosspayments.com/v2/standard";
  script.onload=()=>resolve((window as any).TossPayments);
  script.onerror=()=>{sdk=undefined;script.remove();reject(Error("결제창을 불러오지 못했습니다."));};document.head.appendChild(script);
 });
}
export default function CashPayments({u,refresh,admin=false}:any){
 const [data,D]=useState<any>(null),[busy,B]=useState(""),[message,M]=useState(""),[native,N]=useState(false);
 const confirming=useRef(false);
 const load=()=>request("/api/payments").then(D).catch(()=>M("결제 정보를 불러오지 못했습니다."));
 const clean=()=>history.replaceState(null,"",location.pathname+"#wallet");
 const confirmOrder=async()=>{
  if(confirming.current)return;
  const p=new URLSearchParams(location.search);
  if(p.get("checkout")!=="success")return;
  confirming.current=true;B("confirm");M("");
  try{
   const r=await send({op:"confirm",orderId:p.get("orderId"),paymentKey:p.get("paymentKey"),amount:Number(p.get("amount"))});
   M(number(r.canato)+" Canato 결제 확인 및 지급 완료");clean();await refresh();await load();
  }catch(e:any){M(e.message||"결제 확인을 다시 시도하세요.");}
  finally{B("");confirming.current=false;}
 };
 useEffect(()=>{
  const params=new URLSearchParams(location.search);
  N(navigator.userAgent.includes("CararenatoAndroid/")||params.get("app")==="windows"||sessionStorage.getItem("cararenato.windows")==="1");
  load();
  if(!admin&&params.get("checkout")==="success")confirmOrder();
  else if(!admin&&params.get("checkout")==="fail"){M("결제를 완료하지 않았습니다.");clean();}
 },[]);
 async function buy(pack:string){
  if(!data?.enabled||busy||native)return;
  B(pack);M("");
  try{
   const order=await send({op:"create",pack});
   const Toss=await tossSdk();
   await Toss(order.clientKey).payment({customerKey:order.customerKey}).requestPayment({
    method:"CARD",amount:{currency:"KRW",value:order.amount},orderId:order.id,
    orderName:number(order.canato)+" Canato",successUrl:location.origin+"/?checkout=success",
    failUrl:location.origin+"/?checkout=fail",card:{flowMode:"DEFAULT"}
   });
  }catch(e:any){M(e.message||"결제창이 닫혔습니다.");}finally{B("");}
 }
 if(admin)return <section className="walletNotice paymentSection"><h3><CreditCard size={20}/> 현금 판매 내역</h3><p>{data?.enabled?"운영 결제 연결됨":"가맹점 승인·운영 키 연결 대기"}</p><div className="paymentSummary"><div><small>승인된 판매액 (수수료 차감 전)</small><strong>{number(data?.sales?.gross||0)}원</strong></div><div><small>승인 건수</small><strong>{data?.sales?.paid||0}건</strong></div><div><small>취소 확인 필요</small><strong>{data?.sales?.review||0}건</strong></div></div><p>실제 정산 및 입금 확인은 토스페이먼츠 상점관리자에서 진행합니다.</p><a href="https://app.tosspayments.com/" target="_blank" rel="noreferrer">정산 계좌·입금 내역 확인 <ExternalLink size={14}/></a>{data?.sales?.orders?.map((o:any)=><div className="receipt" key={o.id}><span>{number(o.amount)}원 · {number(o.canato)} Canato</span><small>{o.status==="paid"?"결제 승인":"환불 확인 필요"} · {new Date(o.created).toLocaleDateString("ko-KR")}</small></div>)}</section>;
 if(u.unlimited)return null;
 return <section className="walletNotice paymentSection">
 <h3><CreditCard size={20}/> Canato 충전</h3>
 <p className="payState"><ShieldCheck size={16}/>{data?.enabled?"토스페이먼츠 · 원화 결제":"가맹점 승인 및 결제 연결 준비 중 · 현재 결제 불가"}</p>
 {native&&<p>현금 결제는 일반 웹 브라우저에서 이용할 수 있습니다. <a href="https://cararenato-worlds.bracedpenny128.chatgpt.site/#wallet">웹사이트 지갑</a></p>}
 <div className="cashPacks">{(data?.packs||CASH_PACKS).map((p:any)=><button key={p.id} disabled={!data?.enabled||!!busy||native} onClick={()=>buy(p.id)}><Diamond size={25}/><strong>{number(p.canato)} Canato</strong><span>{number(p.amount)}원</span></button>)}</div>
 {message&&<p role="status">{message}</p>}
 <button disabled={!!busy} onClick={confirmOrder} hidden={typeof window==="undefined"||!message||!new URLSearchParams(window.location.search).has("paymentKey")}>결제 확인 다시 시도</button>
 {!!data?.orders?.length&&<><h3>충전 내역</h3>{data.orders.map((o:any)=><div className="receipt" key={o.id}><span>{number(o.amount)}원 · {number(o.canato)} Canato</span><small>{o.status==="paid"?"지급 완료":o.status==="review"?"취소 검토":"승인 대기"}</small></div>)}</>}
 </section>;
}
