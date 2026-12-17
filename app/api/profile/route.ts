import {getDb} from '../../../db'
import {profiles} from '../../../db/schema'
import {session,same} from '../../../lib/session'
import {eq} from 'drizzle-orm'
export async function GET(r:Request){
 const u=await session(r)
 if(!u)return new Response(null,{status:401})
 const [row]=await getDb().select().from(profiles).where(eq(profiles.uid,u.id))
 return new Response(row?.data||'null',{headers:{'Content-Type':'application/json','Cache-Control':'private,no-store'}})
}
export async function POST(r:Request){
 const u=await session(r)
 if(!same(r)||!u||!r.headers.get('content-type')?.startsWith('application/json'))return new Response(null,{status:403})
 const data=JSON.stringify(await r.json())
 if(data.length>50000)return new Response(null,{status:413})
 await getDb().insert(profiles).values({uid:u.id,data}).onConflictDoUpdate({target:profiles.uid,set:{data}})
 return Response.json(true)
}
