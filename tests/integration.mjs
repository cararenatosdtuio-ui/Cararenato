import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import assert from 'node:assert/strict'
const db=new DatabaseSync(':memory:')
for(let f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort()) db.exec(readFileSync('drizzle/'+f,'utf8'))
const DB={prepare(q){const stmt=db.prepare(q);let a=[];return {bind(...values){a=values;return this},first(){return stmt.get(...a)},all(){return {results:stmt.all(...a)}},run(){return stmt.columns().length?{results:stmt.all(...a)}:{meta:stmt.run(...a)}}}},batch(list){db.exec('BEGIN');try{const r=list.map(s=>s.run());db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}}
const code=['lib/session.ts','app/api/hub/route.ts'].map(f=>readFileSync(f,'utf8').replace(/^import .*$/gm,'')).join('\n')
const runtime={DB}
const {GET,POST,derive}=Function('env',stripTypeScriptTypes(code).replaceAll('export ','')+';return {GET,POST,derive}')(runtime)
const origin='https://example.test'
async function call(cookie='',op='',fields={},status=200){
 const req=new Request(origin+'/api/hub',{method:op?'POST':'GET',headers:{cookie,origin,'Content-Type':'application/json'},body:op?JSON.stringify({...fields,op}):undefined})
 const res=await (op?POST:GET)(req),data=await res.json()
 assert.equal(res.status,status,JSON.stringify(data));return res.headers.get('Set-Cookie')?.split(';')[0]||data
}
const password=crypto.randomUUID(),user={username:'usera',nick:'Alpha',password}
let a=await call('','register',user),b=await call('','register',{...user,username:'userb',nick:'Beta'})
let A=await call(a),B=await call(b)
assert.equal(A.canto,10);assert.equal((await call(a)).canto,10)
await call('','login',{...user,password:'incorrect-password'},401)
let a2=await call('','login',user);assert.equal((await call(a2)).id,A.id)
await call('','register',{...user,username:'Cararenato'},400)
await call(a,'suspend',{target:B.id},403)
await call(a,'friend',{target:B.id});await call(a,'dm',{target:B.id,body:'hi'},400);await call(b,'friend',{target:A.id});await call(a,'dm',{target:B.id,body:'hi'})
assert.equal((await call(b)).feed[0].body,'hi')
await call(a,'exchange',{},400);await call(a,'buy',{body:'mint'});await call(a,'buy',{body:'mint'},400)
await call(a,'test',{target:'pc',body:'6'});assert.equal((await call(a)).canato,0)
db.prepare('UPDATE members SET canto=100 WHERE id=?').run(A.id)
await call(a,'exchange');await call(a,'exchange',{},400);assert.equal((await call(a)).canato,10)
await call(a,'group',{body:'group'});await call(a,'group',{body:'group2'},400);assert.equal((await call(a)).canato,0)
let world={body:'map',target:'00010000001'.padEnd(168,'0')}
await call(a,'world',world);let update=(await call(b)).feed.find(e=>e.kind==='world').id
await call(b,'world',{...world,update},403);await call(a,'world',{...world,update,body:'updated'})
assert.equal((await call(b)).feed.find(e=>e.id===update).body,'updated')
await call(a,'logout');assert.equal(await call(a),null);assert.equal((await call(a2)).id,A.id)
console.log('PASS auth, multi-session, daily reward, admin denial, friends, DM, shop, exchange, test order, group, UGC ownership')
const route=readFileSync('app/api/room/route.ts','utf8').replace(/^import .*$/gm,'')
const game=Function('env',stripTypeScriptTypes(readFileSync('lib/session.ts','utf8').replace(/^import .*$/gm,'')+route).replaceAll('export ','')+';return POST')({DB})
function presence(cookie,x){return game(new Request(origin+'/api/room',{method:'POST',headers:{cookie,origin,'Content-Type':'application/json'},body:JSON.stringify({room:0,x,y:0,z:0})}))}
assert.equal((await presence(a2,0)).status,200)
db.prepare("INSERT INTO profiles(uid,data) VALUES(?,?)").run(A.id,JSON.stringify({color:'#23ffad',recent:[4],look:{face:1,accessory:2,hair:35,skin:'invalid',private:'secret'}}))
const visible=(await (await presence(b,0)).json())[0]
assert.equal(visible.uid,A.id)
assert.equal(visible.color,'#23ffad')
assert.deepEqual(visible.look,{face:1,accessory:2,hair:0,outfit:0})
assert(!('profile' in visible||'recent' in visible))
assert.equal((await presence(a2,0)).status,429)
let tick=Date.now();const original=Date.now;Date.now=()=>tick
for(let i=0;i<310;i++){tick+=2000;await presence(a2,i%2?10:0)}
assert.equal((await call(a2)).canto,1)
Date.now=original
console.log('PASS room visibility, rate limit, simulated server clock 10-minute reward')
const temp=crypto.randomUUID().slice(0,6),username='Cararenato',login={username,password:temp}
const next=crypto.randomUUID(), setup={...login,newPassword:next,confirmPassword:next}
runtime.CARARENATO_OWNER_ID=crypto.randomUUID()
const verifier=await derive(temp,runtime.CARARENATO_OWNER_ID)
runtime.CARARENATO_SETUP=(Date.now()-1000)+'.'+verifier
await call('','login',login,401)
runtime.CARARENATO_SETUP=(Date.now()+86400000)+'.'+verifier
await call('','login',{...login,password:'wrong-temp'},401)
assert.deepEqual(await call('','login',login),{changeRequired:true})
await call('','login',{...setup,confirmPassword:'incorrect'},400)
assert.equal(db.prepare("select count(*) as n from members where username='cararenato'").get().n,0)
const ownerCookie=await call('','login',setup)
assert.equal((await call(ownerCookie)).admin,true)
assert.equal((await call(a2)).admin,false)
await call('','login',setup,401)
await call('','login',login,401)
assert.equal((await call(await call('','login',{username,password:next}))).admin,true)
console.log('PASS admin activation, expiration, confirmation, reuse rejection, permanent login, user isolation')
const g=(await call(a2)).groups[0]
assert(g.joined)
await call(b,'groupread',{target:g.id},403)
await call(b,'join',{target:g.id})
await call(b,'groupchat',{target:g.id,body:'group message'})
assert.equal((await call(a2,'groupread',{target:g.id}))[0].body,'group message')
await call(b,'leave',{target:g.id})
await call(b,'groupchat',{target:g.id,body:'no'},403)
assert.equal((await call(b,'thread',{target:A.id}))[0].body,'hi')
await call(ownerCookie,'thread',{target:A.id},400)
await call(b,'report',{target:A.id,body:'report test'})
assert((await call(ownerCookie)).feed.find(x=>x.kind==='report'))
assert(!(await call(a2)).feed.find(x=>x.kind==='report'))
await call(a2,'unfriend',{target:B.id})
await call(b,'friend',{target:A.id})
await call(a2,'decline',{target:B.id})
assert.equal((await call(b)).people.find(m=>m.id===A.id).sent,0)
console.log('PASS group joins, membership enforcement, private history, reports, decline')
const storage=new Map()
runtime.BUCKET={async put(k,v,meta){storage.set(k,{body:v,...meta})},async get(k){return storage.get(k)},async delete(k){for(const key of [k].flat())storage.delete(key)}}
const liveSource=['lib/session.ts','app/api/live/route.ts'].map(f=>readFileSync(f,'utf8').replace(/^import .*$/gm,'')).join('\n')
const live=Function('env',stripTypeScriptTypes(liveSource).replaceAll('export ','')+';return {GET,POST}')(runtime)
async function stream(cookie,op='',id='',body='',status=200,seq=0){
 const method=op?'POST':'GET'
 const r=await live[method](new Request(origin+'/api/live?op='+op+'&id='+id+(seq?'&seq='+seq:''),{method,headers:{cookie,origin,'content-type':op==='chunk'?'video/webm':'text/plain'},body:op?body:undefined}))
 assert.equal(r.status,status,op+' '+status)
 return r.ok&&seq?Buffer.from(await r.arrayBuffer()):r.json()
}
const chunk=process.env.TEST_WEBM?readFileSync(process.env.TEST_WEBM):Buffer.from('test')
await stream('','start','','no',401)
const {id:liveId}=await stream(a2,'start','','my stream')
await stream(a2,'start','','other',409)
await stream(b,'chunk',liveId,chunk,403)
await stream(b,'stop',liveId,'',403)
for(let i=0;i<7;i++)await stream(a2,'chunk',liveId,chunk)
assert.equal(storage.size,6)
await stream(b,'',liveId,'',404,1)
assert.deepEqual(await stream(b,'',liveId,'',200,7),chunk)
assert.equal((await stream(b))[0].id,liveId)
await stream(b,'watch',liveId)
await stream(b,'chat',liveId,'first')
await stream(b,'chat',liveId,'spam',429)
const state=await stream(a2,'',liveId)
assert.equal(state.viewers,1);assert.equal(state.messages[0].body,'first')
await call(a2,'block',{target:B.id})
assert.equal((await stream(b)).length,0)
await stream(b,'',liveId,'',404,7)
await call(b,'friend',{target:A.id},403)
await call(b,'dm',{target:A.id,body:'blocked'},403)
await call(a2,'unblock',{target:B.id})
await stream(a2,'stop',liveId)
assert.equal(storage.size,0)
assert.equal((await stream(b)).length,0)
console.log('PASS live access, segment transfer, viewer count, chat, rate limit, blocking, cleanup',chunk.length,'bytes')

const beforeOwner=await call(ownerCookie)
assert.equal(beforeOwner.unlimited,true)
assert.equal((await call(a2)).unlimited,false)
await call(a2,'buy',{body:'gold',admin:true,unlimited:true},400)
await call(ownerCookie,'buy',{body:'gold'})
await call(ownerCookie,'buy',{body:'gold'},400)
await call(ownerCookie,'group',{body:'owner group'})
await call(ownerCookie,'exchange')
const afterOwner=await call(ownerCookie)
assert.equal(afterOwner.canato,beforeOwner.canato)
assert.equal(afterOwner.canto,beforeOwner.canto)
assert(afterOwner.items.includes('gold'))
assert(afterOwner.groups.some(g=>g.body==='owner group'))
const paySource=['lib/session.ts','app/api/payments/route.ts'].map(f=>readFileSync(f,'utf8').replace(/^import .*$/gm,'')).join('\n')
let fakeResult,offline=false
const payments=Function('env','fetch',stripTypeScriptTypes(paySource).replaceAll('export ','')+';return {GET,POST}')(runtime,async(url,opts)=>{
 if(offline)throw Error('network')
 if(opts.method==='POST')assert.equal(opts.headers['Idempotency-Key'],fakeResult.orderId)
 else assert(url.endsWith('/orders/'+fakeResult.orderId))
 return Response.json(fakeResult)
})
async function pay(cookie,data,status=200,ua='PC'){
 const method=data?'POST':'GET'
 const resp=await payments[method](new Request(origin+'/api/payments',{method,headers:{cookie,origin,'content-type':'application/json','user-agent':ua},body:JSON.stringify(data)}))
 const result=await resp.json()
 assert.equal(resp.status,status,JSON.stringify(result))
 return result
}
await pay('',undefined,401)
assert.deepEqual((await pay(a2)).packs.map(p=>p.units),[12,60,132,920,1640,8900,61000])
assert.deepEqual((await pay(a2,undefined,200,'Android')).packs.map(p=>p.units),[10,50,110,600,1200,7000,50000])
const purchase={op:'create',amount:5000,units:920,mode:'sandbox'}
await pay(a2,{...purchase,units:999999},400)
await pay(a2,purchase,400,'Android')
const check={op:'confirm',orderId:(await pay(a2,purchase)).orderId,amount:5000}
await pay(b,check,404)
await pay(a2,{...check,amount:100},400)
await pay(a2,check);await pay(a2,check)
assert.equal((await pay(a2)).testUnits,920)
assert.equal((await call(a2)).canato,0)
const cancelled=(await pay(a2,purchase)).orderId
await pay(a2,{op:'cancel',orderId:cancelled})
await pay(a2,{...check,orderId:cancelled},409)
for(const mode of ['test','live']){
 Object.assign(runtime,{CARARENATO_PAYMENTS_MODE:mode,TOSS_CLIENT_KEY:mode+'_ck_mock',TOSS_SECRET_KEY:mode+'_sk_mock'})
 if(mode==='live')await pay(ownerCookie,{...purchase,mode},403)
 const {orderId}=await pay(a2,{...purchase,mode})
 const confirmation={...check,orderId,paymentKey:'fixture-'+mode}
 fakeResult={orderId,paymentKey:confirmation.paymentKey,currency:'KRW',totalAmount:1,balanceAmount:5000,status:'DONE'}
 await pay(a2,confirmation,409)
 assert.equal((await call(a2)).canato,0)
 fakeResult.totalAmount=5000
 offline=true;await pay(a2,{op:'recheck',orderId},503);offline=false
 await pay(a2,{op:'recheck',orderId});await pay(a2,confirmation)
 assert.equal((await call(a2)).canato,mode==='live'?920:0)
 assert.equal((await pay(a2)).testUnits,1840)
}
console.log('PASS owner privileges, purchase isolation, prices, replay, mock approval and recovery')
assert.equal((await call(a2)).settlement,undefined)
assert.equal((await call(ownerCookie)).settlement.gross,5000)
await call(b,'grantvip',{target:B.id,body:'VIP+'},403)
await call(ownerCookie,'grantvip',{target:B.id,body:'VIP'})
assert.equal((await call(b)).goldPrice,90)
await call(ownerCookie,'grantvip',{target:B.id,body:'VIP+'})
const plus=await call(b)
assert.equal(plus.goldPrice,81)
assert.equal(plus.canto,110)
assert.equal((await call(b)).canato,50)
await call(ownerCookie,'grantvip',{target:B.id,body:'none'})
assert.equal((await call(b)).vip,null)
runtime.CARARENATO_PAYMENTS_MODE='sandbox'
const plans=(await pay(a2)).plans
assert.deepEqual(plans.map(p=>p.amount),[10000,30000,30000,50000])
const membership={op:'create',mode:'sandbox',...plans[2]}
await pay(a2,{...membership,amount:100},400)
const trial=await pay(a2,membership)
await pay(a2,{op:'confirm',orderId:trial.orderId,amount:trial.amount})
assert.equal((await call(a2)).vip,null)
runtime.CARARENATO_PAYMENTS_MODE='live'
const vipOrder=await pay(a2,{...membership,mode:'live'})
await pay(a2,{...membership,mode:"live"},409)
fakeResult={orderId:vipOrder.orderId,paymentKey:'viptest',currency:'KRW',totalAmount:30000,balanceAmount:30000,status:'DONE'}
await pay(a2,{op:'confirm',orderId:vipOrder.orderId,amount:30000,paymentKey:'viptest'})
assert.equal((await call(a2)).vip.tier,'VIP+')
await call(a2,'buy',{body:'gold'})
assert.equal((await call(a2)).canato,920+50-81)
const ledger=(await call(ownerCookie)).settlement
assert.equal(ledger.gross,35000);assert.equal(ledger.mature,0)
const clock=Date.now()
Date.now=()=>clock+259200001
assert.equal((await call(ownerCookie)).settlement.mature,35000)
Date.now=original
db.prepare("UPDATE entries SET body=json_set(body,'$.until',1) WHERE id=?").run(vipOrder.orderId)
assert.equal((await call(a2)).vip,null)
console.log('PASS VIP grant/revoke, reward, expiry, simulated isolation, discounts, sale maturity')
