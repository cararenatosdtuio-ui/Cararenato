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
