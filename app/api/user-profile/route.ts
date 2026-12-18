import {session,sql,reply,fail} from '../../../lib/session'
export async function GET(r:Request){
 const u=await session(r);if(!u)return fail('로그인해 주세요.',401)
 const id=new URL(r.url).searchParams.get('id')||u.id
 const p=await sql("SELECT id,username,nick,EXISTS(SELECT 1 FROM entries WHERE uid=m.id AND kind='verifiedEmail') verified FROM members m WHERE id=? AND blocked=0 AND NOT EXISTS(SELECT 1 FROM edges WHERE kind='block' AND ((uid=? AND other=m.id) OR (uid=m.id AND other=?)))",id,u.id,u.id).first<any>()
 if(!p)return fail('프로필을 찾을 수 없습니다.',404)
 const counts=await sql("SELECT (SELECT count(*) FROM edges a JOIN edges b ON b.uid=a.other AND b.other=a.uid AND b.kind='friend' JOIN members m ON m.id=a.other AND m.blocked=0 WHERE a.uid=?1 AND a.kind='friend') friends,(SELECT count(*) FROM edges a JOIN members m ON m.id=a.uid AND m.blocked=0 WHERE a.other=?1 AND a.kind='follow') followers,(SELECT count(*) FROM edges a JOIN members m ON m.id=a.other AND m.blocked=0 WHERE a.uid=?1 AND a.kind='follow') following,EXISTS(SELECT 1 FROM edges WHERE uid=?2 AND other=?1 AND kind='follow') followed",id,u.id).first<any>()
 const bio=await sql("SELECT body FROM entries WHERE id=? AND kind='bio'",'bio:'+id).first<any>()
 const profile=await sql("SELECT data FROM profiles WHERE uid=?",id).first<any>()
 let look:any={},color='#8460ff';try{const d=JSON.parse(profile?.data||'{}');look=d.look||{};color=d.color||color}catch{}
 const games=(await sql("SELECT id,uid,body,target,ts FROM entries WHERE uid=? AND kind='world' ORDER BY ts DESC LIMIT 100",id).all()).results
 return reply({...p,...counts,bio:bio?.body||'',look,color,games:games.map(g=>({...g,nick:p.nick}))})
}
