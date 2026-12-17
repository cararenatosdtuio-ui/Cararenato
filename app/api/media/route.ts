import {env} from 'cloudflare:workers'
import {session,sql,same,fail,reply} from '../../../lib/session'
export async function POST(r:Request){
 const u=await session(r)
 if(!u||!same(r))return fail('로그인 필요',403)
 let type=r.headers.get('content-type')||'',title=new URL(r.url).searchParams.get('title')?.trim().slice(0,80)
 if(!title||!['video/mp4','video/webm','audio/mpeg','audio/wav','audio/ogg','audio/mp4'].includes(type))return fail('지원하지 않는 형식입니다.')
 let size=Number(r.headers.get('content-length'));if(size<1||size>25000000||!r.body)return fail('파일당 최대 25 MB입니다.')
 const id=crypto.randomUUID()
 await env.BUCKET!.put(id,r.body,{httpMetadata:{contentType:type}})
 try{await sql('INSERT INTO entries VALUES(?,?,?,?,?,?)',id,u.id,type.startsWith('audio')?'music':'video','',title,Date.now()).run()}catch{await env.BUCKET!.delete(id);return fail('저장 실패')}
 return reply(true)
}
export async function GET(r:Request){
 if(!await session(r))return fail('로그인 필요',403)
 const id=new URL(r.url).searchParams.get('id')||''
 if(!await sql("SELECT id FROM entries WHERE id=? AND kind IN ('music','video')",id).first())return fail('없음',404)
 let f=await env.BUCKET!.get(id,{range:r.headers})
 if(!f)return fail('없음',404)
 const h=new Headers({'X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes','Cache-Control':'private,no-store'})
 f.writeHttpMetadata(h);let range=f.range as any
 if(range&&range.offset!=null){h.set('Content-Range','bytes '+range.offset+'-'+(range.offset+range.length-1)+'/'+f.size);h.set('Content-Length',String(range.length));return new Response(f.body,{headers:h,status:206})}
 h.set('Content-Length',String(f.size));return new Response(f.body,{headers:h})
}
