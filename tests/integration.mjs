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
await call(a,'test',{target:'pc',body:'6'},403);assert.equal((await call(a)).canato,0)
db.prepare('UPDATE members SET canto=100 WHERE id=?').run(A.id)
await call(a,'exchange');await call(a,'exchange',{},400);assert.equal((await call(a)).canato,50)
await call(a,'group',{body:'group'});assert.equal((await call(a)).canato,40)
let world={body:'map',target:'00010000001'.padEnd(168,'0')}
await call(a,'world',world);let update=(await call(b)).feed.find(e=>e.kind==='world').id
await call(b,'world',{...world,update},403);await call(a,'world',{...world,update,body:'updated'})
assert.equal((await call(b)).feed.find(e=>e.id===update).body,'updated')
await call(a,'logout');assert.equal(await call(a),null);assert.equal((await call(a2)).id,A.id)
console.log('PASS auth, multi-session, daily reward, admin denial, friends, DM, shop, exchange, retired test order, group, UGC ownership')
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
assert.equal((await call(a2)).canto,6)
Date.now=original
console.log('PASS room visibility, rate limit, simulated server clock 3-minute reward')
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
async function play(cookie,room,fields={},status=200){
 const resp=await game(new Request(origin+'/api/room',{method:'POST',headers:{cookie,origin,'Content-Type':'application/json'},body:JSON.stringify({room,...fields})}))
 const value=await resp.json()
 assert.equal(resp.status,status,JSON.stringify(value))
 return value
}
const server={op:'chat',scope:'server'},globalChat={op:'chat',scope:'global'}
const stamp=Date.now()
let time=stamp+720000
Date.now=()=>time
const custom="world:"+update
const point={x:0,y:0,z:0,details:true}
await play('',0,server,401)
await play(a2,custom,point)
await play(b,1,point)
await play(a2,custom,{...server,message:'hello game'})
await play(a2,custom,{...server,message:'spam'},429)
assert.equal((await play(b,1,server)).length,0)
await play(b,custom,server,403)
time+=1900
await play(a2,custom,{...globalChat,message:'hello all'})
assert.equal((await play(b,1,globalChat))[0].body,'hello all')
await play(b,custom,point)
assert.equal((await play(b,custom,server))[0].body,'hello game')
await play(b,custom,{...server,message:'https://example.com'},400)
await call(a2,'block',{target:B.id})
assert.equal((await play(b,custom,globalChat)).length,0)
await call(b,'friend',{target:A.id},403)
await call(b,'dm',{target:A.id,body:'blocked'},403)
await call(a2,'unblock',{target:B.id})
let countRewards=0
const prevCanto=(await call(a2)).canto
for(let i=0;i<302;i++){time+=2000;const r=await play(a2,custom,{...point,x:i%2?10:0});if(r.earned)countRewards++}
assert.equal(countRewards,3)
assert.equal((await call(a2)).canto,prevCanto+6)
time+=32000
const paused=await play(a2,custom,{...point,x:10})
time+=2000
assert.equal((await play(a2,custom,{...point,x:10})).ms,paused.ms)
Date.now=original
console.log('PASS game chat channels, spam, blocking, map isolation, idle pause, UGC 3-minute reward')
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
const paymentsCode=['lib/session.ts','lib/payment-catalog.ts','app/api/payments/route.ts'].map(f=>readFileSync(f,'utf8').replace(/^import .*$/gm,'')).join('\n')
const payments=Function('env',stripTypeScriptTypes(paymentsCode).replaceAll('export ','')+';return {GET,POST}')(runtime)
const paymentReq=(op,body={},cookie=b)=>new Request(origin+'/api/payments',{method:op?'POST':'GET',headers:{cookie,origin,'Content-Type':'application/json'},...(op?{body:JSON.stringify({op,...body})}:{})})
assert.equal((await (await payments.GET(paymentReq(''))).json()).enabled,false)
assert.equal((await payments.POST(paymentReq('create',{pack:'c1000'}))).status,503)
assert.equal((await call(ownerCookie)).settlement,undefined)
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

console.log('PASS disabled live checkout and preserved admin grants')
// Fake provider responses only: no real card charge or external call.
runtime.CARA_PAYMENTS_ENABLED='1';runtime.TOSS_CLIENT_KEY='live_ck_mock';runtime.TOSS_SECRET_KEY='live_sk_mock';
const initialBalance=(await call(b)).canato;
const order=await (await payments.POST(paymentReq('create',{pack:'c1000'}))).json();
assert.equal(order.amount,1000);assert.equal(order.canato,110);
assert.equal((await payments.POST(paymentReq('confirm',{orderId:order.id,paymentKey:'mockkey',amount:1}))).status,403);
assert.equal((await payments.POST(paymentReq('confirm',{orderId:order.id,paymentKey:'mockkey',amount:1000},a2))).status,403);
const originalFetch=globalThis.fetch;
let providerConfirmed=false,approveCalls=0;
globalThis.fetch=async(url,options)=>{
 const data={orderId:order.id,paymentKey:'mockkey',totalAmount:1000,balanceAmount:1000,currency:'KRW',status:'DONE',approvedAt:new Date().toISOString()};
 if(String(url).endsWith('/confirm')){approveCalls++;providerConfirmed=true;return Response.json(data);}
 return providerConfirmed?Response.json(data):Response.json({}, {status:404});
};
try{
 const confirmBody={orderId:order.id,paymentKey:'mockkey',amount:1000};
 assert.equal((await payments.POST(paymentReq('confirm',confirmBody))).status,200);
 assert.equal((await payments.POST(paymentReq('confirm',confirmBody))).status,200);
 assert.equal(approveCalls,1);assert.equal((await call(b)).canato,initialBalance+110);
 const sales=await (await payments.GET(paymentReq('',{},ownerCookie))).json();
 assert.equal(sales.sales.gross,1000);
 assert.equal((await (await payments.GET(paymentReq(''))).json()).sales,undefined);
}finally{globalThis.fetch=originalFetch;delete runtime.CARA_PAYMENTS_ENABLED;delete runtime.TOSS_CLIENT_KEY;delete runtime.TOSS_SECRET_KEY;}
console.log('PASS mock payment price and ownership validation, provider approval, idempotent Canato credit and admin-only gross sales');

const dayNow=new Date(stamp+32400000).toISOString().slice(0,10)
const boundary=async(ms)=>{
 db.prepare("INSERT OR REPLACE INTO playtime VALUES(?,?,?,?)").run(A.id,2,dayNow,ms)
 db.prepare("INSERT OR REPLACE INTO presence VALUES(?,?,?,?,?,?)").run(A.id,2,0,0,0,stamp-2000)
 Date.now=()=>stamp
 const out=await play(a2,2,{...point,x:10})
 Date.now=original
 return out
}
const initial=(await call(a2)).canto
assert.equal((await boundary(177999)).earned,false)
assert.equal((await boundary(178000)).earned,true)
assert.equal((await call(a2)).canto,initial+2)
assert.equal((await boundary(10798000)).earned,true)
assert.equal((await boundary(10800000)).earned,false)
assert.equal((await call(a2)).canto,initial+4)
console.log('PASS exact 180-second boundary and final 3-hour reward')

const accountSrc=['lib/session.ts','app/api/account/route.ts'].map(f=>readFileSync(f,'utf8').replace(/^import [^;]*? from [^\n]+/gm,'')).join('\n')
let sentCode='',sentTo=''
const account=Function('env','fetch',stripTypeScriptTypes(accountSrc).replaceAll('export ','')+';return {GET,POST}')(runtime,async(url,o)=>{
 assert.equal(url,'https://api.resend.com/emails')
 const message=JSON.parse(o.body)
 sentCode=message.text.match(/\d{6}/)[0]
 sentTo=message.to[0]
 return Response.json({id:'mock'})
})
async function acct(cookie,body,status=200){
 const method=body?'POST':'GET'
 const res=await account[method](new Request(origin+'/api/account',{method,headers:{cookie,origin,'content-type':'application/json'},body:JSON.stringify(body)}))
 const data=await res.json();assert.equal(res.status,status,JSON.stringify(data));return data
}
const email='tester@example.test',sendMail={op:'send',email,password},verify=code=>({op:'verify',code})
await acct('',undefined,401)
assert.equal((await acct(a2)).available,false)
await acct(a2,sendMail,503)
runtime.RESEND_API_KEY=crypto.randomUUID()
runtime.CARARENATO_MAIL_FROM='sender@example.test'
await acct(a2,{...sendMail,password:'invalid'},403)
await acct(a2,sendMail)
assert.equal(sentTo,email)
assert(!JSON.stringify(await acct(a2)).includes(sentCode))
await acct(a2,sendMail,429)
await acct(b,verify(sentCode),409)
const badCode=sentCode==='100000'?'200000':'100000'
for(let i=0;i<5;i++)await acct(a2,verify(badCode),400)
await acct(a2,verify(sentCode),409)
const startTime=Date.now()
Date.now=()=>startTime+65000
await acct(a2,sendMail)
Date.now=()=>startTime+670000
await acct(a2,verify(sentCode),409)
await acct(a2,sendMail)
await acct(a2,verify(sentCode))
await acct(a2,verify(sentCode),409)
assert.equal((await acct(a2)).email,email)
assert((await call(a2)).verified)
assert(!JSON.stringify(await call(b)).includes(email))
assert((await call(b)).people.find(x=>x.id===A.id).verified)
await acct(b,sendMail)
await acct(b,verify(sentCode),409)
assert(!(await call(b)).verified)
Date.now=original
const extra=await call('','login',user)
await acct(a2,{op:'signoutOthers'})
assert.equal(await call(extra),null)
const extra2=await call('','login',user)
const newPW=crypto.randomUUID()
await acct(a2,{op:'password',password,next:newPW})
assert.equal(await call(extra2),null)
assert((await call(a2)).verified)
await call('','login',user,401)
assert(await call('','login',{...user,password:newPW}))
console.log('PASS mock email delivery, verification expiry, replay, privacy, ownership, password update and session revocation')
{
 const {readRbxl}=await import('../desktop/studio/rbxl.mjs')
 const {part,parse,exportGrid}=await import('../desktop/studio/project.mjs')
 const source=['lib/session.ts','app/api/studio/route.ts'].map(f=>readFileSync(f,'utf8').replace(/^import .*$/gm,'')).join('\n')
 const readItem=Function(stripTypeScriptTypes(readFileSync('lib/studio-item.ts','utf8')).replaceAll('export ','')+';return readItem')()
 const api=Function('env','parse','exportGrid','readItem','readRbxl',stripTypeScriptTypes(source).replaceAll('export ','')+';return {GET,POST}')(runtime,parse,exportGrid,readItem,readRbxl)
 async function studio(cookie,body,status=200){
 const method=body?'POST':'GET',r=await api[method](new Request(origin+'/api/studio',{method,headers:{cookie,origin:cookie?origin:'null'},body:body?JSON.stringify(body):undefined}))
 const value=await r.json();assert.equal(r.status,status,JSON.stringify(value));if(!cookie&&body?.key)assert.equal(r.headers.get('Access-Control-Allow-Origin'),'*');return value
 }
 const ownLink=await studio(ownerCookie,{op:'link'});const ownPair=await studio('',{op:'pair',key:ownLink.code});assert(ownPair.importRbxl);assert((await studio('',{op:'rights',key:ownPair.token})).importRbxl);await studio('',{op:'importRbxl',key:ownPair.token,file:''},400);
 const link=await studio(a2,{op:'link'})
 const pair={op:'pair',key:link.code}
 const {token:key}=await studio('',pair);await studio('',{op:'importRbxl',key,file:''},403);await studio('',pair,401)
 const id=crypto.randomUUID(),draft={op:'save',id,name:'Sky',project:{version:1,parts:[part('Spawn'),part('Part',0,0,-4)]},key}
 const {ts}=await studio('',draft)
 assert.equal((await studio(a2)).projects[0].published,0)
 assert.equal((await studio(b)).projects.length,0)
 assert.deepEqual((await studio('',{op:'open',id,key})).project,draft.project)
 await studio('',draft,409)
 const pub=await studio('',{...draft,op:'publish',rev:ts})
 await studio('',{...draft,op:'publish',rev:pub.ts,name:'Sky II'})
 assert.equal((await studio(a2)).projects[0].published,1)
 assert.equal((await call(a2)).feed.find(x=>x.id===id).body,'Sky II')
 const item={name:'Star',version:1,layers:[{anchor:'head',shape:'gem',color:'#ffffff',xyz:[0,0,0],size:[1,1,1],angle:0}]}
 await studio('',{op:'item',key,item});assert.deepEqual((await studio(a2)).items,[item]);assert.equal((await studio(b)).items.length,0)
 const chunkId=crypto.randomUUID(),upload=crypto.randomUUID(),parts=Array.from({length:9500},(_,i)=>({...part('Part',0,0,-4),name:"Big part "+i}))
 assert(JSON.stringify({version:1,parts}).length>1000000)
 let count=0
 for(let i=0;i<parts.length;i+=500){await studio('',{op:'chunk',id:chunkId,upload,seq:count++,key,project:{version:1,parts:parts.slice(i,i+500)}})}
 await studio('',{op:'saveChunks',id:chunkId,upload,count:count+1,key,name:'Large world'},400)
 const large=await studio('',{op:'publishChunks',id:chunkId,upload,count,key,name:'Large world'})
 const opened=await studio('',{op:'open',id:chunkId,key});assert.equal(opened.chunked.count,count)
 const restored=[];for(let i=0;i<count;i++){const row=await studio('',{op:'openChunk',id:chunkId,upload,seq:i,key});restored.push(...row.parts)}
 assert.deepEqual(restored,parts)
 await studio('',{op:'openChunk',id:chunkId,upload,seq:0,key:ownPair.token},404)
 assert.equal((await call(a2)).feed.find(x=>x.id===chunkId).body,'Large world')
 await studio('',{...draft,id:chunkId,rev:large.ts,name:'Large world edited'})
 assert.deepEqual((await studio('',{op:'open',id:chunkId,key})).project,draft.project)
 console.log('PASS large 9500-part chunked cloud save, reload, publication, ownership and legacy conversion')
 await studio(a2,{op:'revoke'});await studio('',{op:'open',id,key},401)
 console.log('PASS Studio pairing, private drafts, conflicts, game publication + update, wardrobe and revocation')
}

{
 const source=['lib/session.ts','app/api/user-profile/route.ts'].map(f=>readFileSync(f,'utf8').replace(/^import .*$/gm,'')).join('\n')
 const api=Function('env',stripTypeScriptTypes(source).replaceAll('export ','')+';return GET')(runtime)
 await call(a2,'bio',{body:'Map creator'});await call(b,'follow',{target:A.id})
 const r=await api(new Request(origin+'?id='+A.id,{headers:{cookie:b}}));assert.equal(r.status,200)
 const p=await r.json();assert.equal(p.bio,'Map creator');assert(p.followed);assert(p.followers>=1);assert(p.games.some(g=>g.body==='Sky II'));assert(!('email' in p))
 console.log('PASS profile, following, counts and published games')
}
