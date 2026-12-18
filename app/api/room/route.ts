import {session,sql,same,fail,reply,db} from '../../../lib/session'
export async function POST(r:Request){
 if(!same(r)||!r.headers.get('content-type')?.startsWith('application/json'))return fail('요청 오류',403)
 const u=await session(r)
 if(!u)return fail('로그인이 필요합니다.',401)
 const {room,x,y,z}=await r.json() as any
 if(![room,x,y,z].every(Number.isInteger)||room<0||room>5||Math.abs(x)>130||y< -80||y>30||z>85||z< -850)return fail('위치 오류')
 const now=Date.now(),id=u.id,day=new Date(now+32400000).toISOString().slice(0,10)
 const prev=await sql('SELECT * FROM presence WHERE uid=?',id).first<any>()
 const dt=prev?now-prev.ts:0
 if(prev&&dt<600)return fail('전송 간격 오류',429)
 const d=prev?Math.hypot(x-prev.x,z-prev.z):0
 const valid=prev&&room===prev.room&&dt<5000&&d>2&&d<=dt*.074+4
 const batch=[sql('INSERT INTO presence VALUES(?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET room=excluded.room,x=excluded.x,y=excluded.y,z=excluded.z,ts=excluded.ts WHERE presence.ts<=?',id,room,x,y,z,now,now-600)]
 if(valid){
 const elapsed=Math.min(2400,dt)
 
 batch.unshift(sql(`INSERT INTO playtime SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM presence WHERE uid=? AND ts=?) ON CONFLICT(uid,room) DO UPDATE SET ms=CASE WHEN day<>excluded.day THEN excluded.ms ELSE min(10800000,ms+excluded.ms) END,day=excluded.day`,id,room,day,elapsed,id,prev.ts))
 batch.unshift(sql(`UPDATE members SET canto=canto+1 WHERE id=? AND EXISTS (SELECT 1 FROM presence WHERE uid=? AND ts=?) AND EXISTS (SELECT 1 FROM playtime WHERE uid=? AND room=? AND day=? AND ms<10800000 AND CAST((ms+?)/600000 AS INTEGER)>CAST(ms/600000 AS INTEGER))`,id,id,prev.ts,id,room,day,elapsed))
 }
 batch.push(sql('SELECT p.uid,m.nick,p.x,p.y,p.z,f.data AS profile FROM presence p JOIN members m ON p.uid=m.id LEFT JOIN profiles f ON f.uid=p.uid WHERE p.uid<>? AND p.room=? AND ts>? AND m.blocked=0 AND NOT EXISTS(SELECT 1 FROM edges WHERE kind=\'block\' AND ((uid=? AND other=p.uid) OR (uid=p.uid AND other=?))) ORDER BY ts DESC LIMIT 15',id,room,now-6000,id,id))
 const results=await db().batch(batch)
 return reply(results[results.length-1].results.map(({profile,...row}:any)=>{
  let data
  try{data=JSON.parse(profile)}catch{}
  const tint=(v:unknown)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:undefined
  const a=data?.look
  const index=(v:number,max:number)=>Number.isInteger(v)&&v>=0&&v<=max?v:0
  return {...row,color:tint(data?.color),look:{hairColor:tint(a?.hairColor),skin:tint(a?.skin),pants:tint(a?.pants),hair:index(a?.hair,3),accessory:index(a?.accessory,3),face:index(a?.face,2),outfit:index(a?.outfit,2)}}
 }))
}
