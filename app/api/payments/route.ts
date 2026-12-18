import {env} from 'cloudflare:workers';
import {sql,db,session,same,reply,fail} from '../../../lib/session';
import {CASH_PACKS} from '../../../lib/payment-catalog';

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function config(){
 const e=env as any;
 const client=String(e.TOSS_CLIENT_KEY||""),secret=String(e.TOSS_SECRET_KEY||"");
 return e.CARA_PAYMENTS_ENABLED==="1" && client.startsWith("live_ck_") && secret.startsWith("live_sk_") ? {client,secret}:null;
}
function publicOrder(o:any){
 const b=JSON.parse(o.body);
 return {id:o.id,status:o.target,amount:b.amount,canato:b.canato,created:o.ts};
}
async function toss(secret:string,path:string,body?:any){
 const r=await fetch("https://api.tosspayments.com/v1/payments"+path,{
  method:body?"POST":"GET",
  headers:{Authorization:"Basic "+btoa(secret+":"),"Content-Type":"application/json",...(body?{"Idempotency-Key":body.orderId}:{})},
  ...(body?{body:JSON.stringify(body)}:{}),redirect:"error",signal:AbortSignal.timeout(12000)
 });
 if(!r.ok)return null;
 return await r.json() as any;
}
function matches(p:any,id:string,key:string,amount:number){
 return p&&p.orderId===id&&p.paymentKey===key&&p.totalAmount===amount&&p.currency==="KRW";
}
async function fulfill(o:any,p:any){
 const b=JSON.parse(o.body),receipt="cashreceipt-"+o.id;
 if(!matches(p,o.id,p.paymentKey,b.amount)||p.status!=="DONE"||p.balanceAmount!==b.amount)return false;
 await db().batch([
  sql("UPDATE members SET canato=canato+? WHERE id=? AND EXISTS(SELECT 1 FROM entries WHERE id=? AND uid=? AND kind='cashorder' AND target='pending') AND NOT EXISTS(SELECT 1 FROM entries WHERE id=?)",b.canato,o.uid,o.id,o.uid,receipt),
  sql("INSERT OR IGNORE INTO entries SELECT ?,?,'cashreceipt','confirmed',?,? WHERE EXISTS(SELECT 1 FROM entries WHERE id=? AND uid=? AND kind='cashorder' AND target='pending') AND EXISTS(SELECT 1 FROM members WHERE id=?)",receipt,o.uid,JSON.stringify({amount:b.amount,canato:b.canato,orderId:o.id,paymentKey:p.paymentKey,approvedAt:p.approvedAt}),Date.now(),o.id,o.uid,o.uid),
  sql("UPDATE entries SET target='paid' WHERE id=? AND uid=? AND kind='cashorder' AND target='pending' AND EXISTS(SELECT 1 FROM entries WHERE id=?)",o.id,o.uid,receipt)
 ]);
 return !!await sql("SELECT 1 FROM entries WHERE id=? AND uid=? AND kind='cashorder' AND target='paid'",o.id,o.uid).first();
}
async function reconcile(o:any,p:any){
 const b=JSON.parse(o.body);
 if(!matches(p,o.id,p.paymentKey,b.amount))return;
 if(p.status==="DONE"&&p.balanceAmount===b.amount){await fulfill(o,p);return;}
 if(["CANCELED","PARTIAL_CANCELED"].includes(p.status)){
  // Payment provider is authoritative. Refund balancing is operator-reviewed, not an automatic bank transfer.
  await db().batch([
   sql("UPDATE entries SET target='review' WHERE id=? AND kind='cashorder' AND target IN ('pending','paid','review')",o.id),
   sql("INSERT OR REPLACE INTO entries VALUES(?,?,'cashreview','refund',?,?)","cashreview-"+o.id,o.uid,JSON.stringify({orderId:o.id,status:p.status,balanceAmount:p.balanceAmount,amount:b.amount}),Date.now())
  ]);
 }
}
export async function GET(r:Request){
 const cfg=config(),u=await session(r);
 if(!u)return reply({enabled:!!cfg,packs:CASH_PACKS,orders:[]});
 const orders=(await sql("SELECT id,target,body,ts FROM entries WHERE uid=? AND kind='cashorder' ORDER BY ts DESC LIMIT 25",u.id).all()).results.map(publicOrder);
 let sales;
 if(u.id===(env as any).CARARENATO_OWNER_ID){
  const rows=(await sql("SELECT id,uid,target,body,ts FROM entries WHERE kind='cashorder' AND target IN ('paid','review') ORDER BY ts DESC LIMIT 100").all()).results;
  const totals=await sql("SELECT COALESCE(SUM(CASE WHEN target='paid' THEN json_extract(body,'$.amount') ELSE 0 END),0) gross,COUNT(CASE WHEN target='paid' THEN 1 END) paid,COUNT(CASE WHEN target='review' THEN 1 END) review FROM entries WHERE kind='cashorder'").first();
  sales={...totals,orders:rows.map(publicOrder)};
 }
 return reply({enabled:!!cfg,packs:CASH_PACKS,orders,sales});
}
export async function POST(r:Request){
 const cfg=config();
 if(!cfg)return fail("결제 서비스 가맹점 승인 및 운영 키 연결 전입니다. 아직 결제할 수 없습니다.",503);
 if(!r.headers.get("content-type")?.startsWith("application/json"))return fail("요청 형식 오류",400);
 let b:any;try{b=await r.json()}catch{return fail("요청 오류")}
 // Payment-status webhook: never trust the event's amount/status. Re-fetch from Toss.
 if(b?.eventType==="PAYMENT_STATUS_CHANGED"){
  const id=b.data?.orderId;
  if(typeof id!=="string"||!uuid.test(id))return reply(true);
  const o=await sql("SELECT * FROM entries WHERE id=? AND kind='cashorder'",id).first<any>();
  if(o)try{const p=await toss(cfg.secret,"/orders/"+encodeURIComponent(id));if(p)await reconcile(o,p);}catch{return fail("결제 조회 재시도",503)}
  return reply(true);
 }
 if(!same(r))return fail("요청 출처 오류",403);
 const u=await session(r);if(!u)return fail("로그인이 필요합니다.",401);
 if(b?.op==="create"){
  if(u.id===(env as any).CARARENATO_OWNER_ID)return fail("최고 관리자는 무제한 화폐를 보유합니다.");
  const pack=CASH_PACKS.find(p=>p.id===b.pack);
  if(!pack)return fail("상품을 확인하세요.");
  const recent=await sql("SELECT COUNT(*) n FROM entries WHERE uid=? AND kind='cashorder' AND ts>?",u.id,Date.now()-3600000).first<any>();
  if(recent.n>=12)return fail("잠시 후 다시 시도하세요.",429);
  const id=crypto.randomUUID();
  await sql("INSERT INTO entries VALUES(?,?,'cashorder','pending',?,?)",id,u.id,JSON.stringify(pack),Date.now()).run();
  return reply({id,amount:pack.amount,canato:pack.canato,clientKey:cfg.client,customerKey:u.id});
 }
 if(b?.op==="confirm"){
  if(typeof b.orderId!=="string"||!uuid.test(b.orderId)||typeof b.paymentKey!=="string"||!b.paymentKey||b.paymentKey.length>200||!Number.isInteger(b.amount))return fail("결제 정보 오류");
  const o=await sql("SELECT * FROM entries WHERE id=? AND uid=? AND kind='cashorder'",b.orderId,u.id).first<any>();
  if(!o||JSON.parse(o.body).amount!==b.amount)return fail("주문 금액 또는 주문 소유자가 다릅니다.",403);
  if(o.target==="review")return fail("환불 또는 취소 확인이 필요한 주문입니다.",409);
  if(o.target==="paid")return reply({status:"paid",canato:JSON.parse(o.body).canato});
  try{
   let p=await toss(cfg.secret,"/orders/"+encodeURIComponent(o.id));
   if(!p){
    try{p=await toss(cfg.secret,"/confirm",{paymentKey:b.paymentKey,orderId:o.id,amount:b.amount});}catch{}
    if(!p)p=await toss(cfg.secret,"/orders/"+encodeURIComponent(o.id));
   }
   if(!matches(p,o.id,b.paymentKey,b.amount)||p.status!=="DONE"||p.balanceAmount!==b.amount)return fail("승인된 결제를 확인하지 못했습니다. 결제 내역을 확인해 주세요.",409);
   if(!await fulfill(o,p))return fail("결제 지급 상태를 확인 중입니다.",409);
   return reply({status:"paid",canato:JSON.parse(o.body).canato});
  }catch{return fail("결제 서버와 연결되지 않았습니다. 같은 주문을 다시 확인해 주세요.",503)}
 }
 return fail("지원하지 않는 결제 요청입니다.");
}
