import {env} from 'cloudflare:workers'
import {db,sql,session,digest,derive,reply,fail,same} from '../../../lib/session'
const day=()=>new Date(Date.now()+32400000).toISOString().slice(0,10)
const admin=(u:any)=>!!u&&u.id===(env as any).CARARENATO_OWNER_ID
const uid=()=>crypto.randomUUID()
const cookie=(v:string)=>'cara_session='+v+'; Path=/; Max-Age='+(v?2592000:0)+'; HttpOnly; Secure; SameSite=Lax'
async function daily(id:string){await sql('UPDATE members SET day=?,canto=canto+10 WHERE id=? AND day<>?',day(),id,day()).run()}
export async function GET(r:Request){
 let u=await session(r)
 if(!u)return reply(null)
 if(u){await daily(u.id);u=await session(r)}
 const people=await sql("SELECT m.id,m.username,m.nick,EXISTS(SELECT 1 FROM edges WHERE uid=? AND other=m.id AND kind='friend') sent, EXISTS(SELECT 1 FROM edges WHERE other=? AND uid=m.id AND kind='friend') received,EXISTS(SELECT 1 FROM edges WHERE uid=? AND other=m.id AND kind='follow') following FROM members m WHERE m.id<>? AND blocked=0 ORDER BY username LIMIT 100",u.id,u.id,u.id,u.id).all()
 const feed=await sql("SELECT e.id,e.uid,e.kind,e.body,e.ts,e.target,m.nick FROM entries e JOIN members m ON e.uid=m.id WHERE m.blocked=0 AND (kind IN ('post','video','music','group','world') OR (kind='dm' AND (uid=? OR target=?)) OR (kind='test' AND uid=?) OR (kind='audit' AND ?=1)) ORDER BY ts DESC LIMIT 100",u.id,u.id,u.id,admin(u)?1:0).all()
 delete u.hash;return reply({...u,admin:admin(u),people:people.results,feed:feed.results})
}
export async function POST(r:Request){
 if(!same(r)||!r.headers.get('content-type')?.startsWith('application/json'))return fail('요청 출처 오류',403)
 let b:any=await r.json(),op=b.op,now=Date.now()
 if(op==='register'||op==='login'){
 let name=String(b.username||'').trim().toLowerCase(),pass=String(b.password||''),nick=String(b.nick||name).trim().slice(0,20)
 if(!/^[a-z0-9_]{3,24}$/.test(name)||pass.length<(op==="login"&&name==="cararenato"?6:10)||pass.length>100||!nick)return fail('아이디는 영문·숫자·밑줄 3~24자, 비밀번호는 10~100자로 입력하세요.')
 if(op==='register'&&(name==='cararenato'||nick.toLowerCase()==='cararenato'))return fail('관리자 전용 이름입니다.')
 const limit=await sql('INSERT INTO limits(id) VALUES(?) ON CONFLICT(id) DO UPDATE SET hits=hits+1 RETURNING hits',await digest((r.headers.get('cf-connecting-ip')||'local')+Math.floor(now/600000))).first<any>()
 if(limit.hits>20)return fail('잠시 후 다시 시도하세요.',429)
 const m=await sql('SELECT * FROM members WHERE username=?',name).first<any>()
 const ownerId=(env as any).CARARENATO_OWNER_ID
 const first=op==='login'&&name==='cararenato'&&!m&&!!ownerId
 const id=m?.id||(first?ownerId:uid()),pw=await derive(pass,id)
 if(first){
   const setup=(env as any).CARARENATO_SETUP
   const [expires,hash]=String(setup||'').split('.')
   if(!(Number(expires)>now)||!hash||pw!==hash)return fail('임시 비밀번호가 일치하지 않거나 만료되었습니다.',401)
   if(b.newPassword===undefined)return reply({changeRequired:true})
   const next=b.newPassword
   if(typeof next!=='string'||next.trim().length<10||next.length>100||next!==b.confirmPassword)return fail('새 비밀번호를 10~100자로 입력하고 두 칸에 똑같이 입력해 주세요.')
   const permanent=await derive(next,id)
   const created=await sql('INSERT OR IGNORE INTO members(id,username,nick,password) VALUES(?,?,?,?)',id,name,'Cararenato',permanent).run()
   if(!created.meta.changes)return fail('이미 설정된 계정입니다. 새 비밀번호로 로그인해 주세요.',409)
   await sql('INSERT INTO entries VALUES(?,?,?,?,?,?)',uid(),id,'audit',id,'관리자 초기 설정 완료',now).run()
 }else if(op==='register'){
 if(m)return fail('이미 사용 중인 아이디입니다.')
 await sql('INSERT INTO members(id,username,nick,password) VALUES(?,?,?,?)',id,name,nick,pw).run()
 }else if(!m||pw!==m.password||m.blocked)return fail('로그인 정보를 확인하세요.',401)
 const token=uid()+uid()
 await sql('INSERT INTO sessions VALUES(?,?,?)',await digest(token),id,now+2592000000).run();await daily(id)
 return reply({ok:true,admin:id===ownerId},200,cookie(token))
 }
 let u=await session(r)
 if(!u)return fail('로그인이 필요합니다.',401)
 const id=u.id,body=String(b.body||'').trim().slice(0,400),target=String(b.target||'')
 const record=(kind:string,text:string)=>sql('INSERT INTO entries VALUES(?,?,?,?,?,?)',uid(),id,kind,target,text,now)
 if(op==='logout'){await sql('DELETE FROM sessions WHERE hash=?',u.hash).run();return reply(true,200,cookie(''))}
 if(op==='world'){
 if(!body||!/^([01]){168}$/.test(target)||target[3]!=='1'||target.split('1').length<3)return fail('유효한 Studio 프로젝트를 선택하세요.')
 if(b.update){let a=await sql("UPDATE entries SET target=?,body=?,ts=? WHERE uid=? AND kind='world' AND id=?",target,body.slice(0,50),now,id,String(b.update)).run();if(!a.meta.changes)return fail('수정 권한이 없습니다.',403)}
 else await record('world',body.slice(0,50)).run()
 }else if(op==='exchange'){
 const res=await sql('UPDATE members SET canto=canto-100,canato=canato+10 WHERE id=? AND canto>=100',id).run();if(!res.meta.changes)return fail('100 Canto가 필요합니다.')
 }else if(op==='buy'){
 const price=body==='mint'?0:body==='gold'?95:-1;if(price<0)return fail('상품 오류')
 let a=await sql("UPDATE members SET items=json_insert(items,'$[#]',?),canato=canato-? WHERE id=? AND canato>=? AND NOT EXISTS(SELECT 1 FROM json_each(items) WHERE value=?)",body,price,id,price,body).run()
 if(!a.meta.changes)return fail('잔액이 부족하거나 이미 보유하고 있습니다.')
 }else if(op==='test'){
 let i=Number(body),amount=[10,50,110,600,1200,7000,50000][i];if(!amount)return fail('금액 오류')
 await record('test',(target==='pc'?Math.round(amount*1.2)+[0,0,0,200,200,500,1000][i]:amount)+' Canato · 모의 구매 (잔액 미반영)').run()
 }else if(op==='group'&&body){
 const group=uid()
 const [a]=await db().batch([sql("INSERT INTO entries SELECT ?,?,'group','',?,? WHERE EXISTS(SELECT 1 FROM members WHERE id=? AND canato>=10)",group,id,body.slice(0,30),now,id),sql("UPDATE members SET canato=canato-10 WHERE id=? AND EXISTS(SELECT 1 FROM entries WHERE id=?)",id,group)])
 if(!a.meta.changes)return fail('10 Canato가 필요합니다.')
 }else if(op==='post'&&body)await record(op,body).run()
 else if(op==='nick'&&body&&body.toLowerCase()!=='cararenato')await sql('UPDATE members SET nick=? WHERE id=?',body.slice(0,20),id).run()
 else if(['friend','follow','dm','unfriend','unfollow'].includes(op)&&target!==id&&await sql('SELECT id FROM members WHERE id=? AND blocked=0',target).first()){
 if(op==='dm'){
 const a=await sql("SELECT count(*) n FROM edges WHERE kind='friend' AND ((uid=? AND other=?) OR (uid=? AND other=?))",id,target,target,id).first<any>()
 if(a.n!==2||!body)return fail('친구에게만 메시지를 보낼 수 있습니다.')
 await record(op,body).run()
 }else if(op==='unfriend')await sql("DELETE FROM edges WHERE kind='friend' AND ((uid=? AND other=?) OR (uid=? AND other=?))",id,target,target,id).run()
 else if(op==='unfollow')await sql("DELETE FROM edges WHERE kind='follow' AND uid=? AND other=?",id,target).run()
 else await sql('INSERT OR IGNORE INTO edges VALUES(?,?,?)',id,target,op).run()
 }else if(op==='suspend'&&admin(u)&&target!==id){
 await db().batch([sql('UPDATE members SET blocked=1 WHERE id=?',target),sql('DELETE FROM sessions WHERE uid=?',target),record('audit','정지 '+target)])
 }else return fail('허용되지 않은 요청입니다.',403)
 return reply(true)
}
