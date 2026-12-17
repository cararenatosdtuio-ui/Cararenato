import {env} from 'cloudflare:workers'
export const db=()=>env.DB!
export const sql=(query:string,...values:any[])=>values.length?db().prepare(query).bind(...values):db().prepare(query)
const enc=new TextEncoder()
const hex=(a:ArrayBuffer)=>Array.from(new Uint8Array(a),n=>n.toString(16).padStart(2,'0')).join('')
export async function digest(s:string){return hex(await crypto.subtle.digest('SHA-256',enc.encode(s)))}
export async function derive(password:string,salt:string){
 let output=password
 for(let i=0;i<6;i++){
 const key=await crypto.subtle.importKey('raw',enc.encode(output),'PBKDF2',false,['deriveBits'])
 output=hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt+'-'+i),iterations:100000,hash:'SHA-256'},key,256))}
 return output
}
export async function session(r:Request){
 const token=r.headers.get('cookie')?.match(/(?:^|;\s*)cara_session=([a-f0-9-]{72})/)?.[1]
 if(!token)return null
 return sql('SELECT m.id,m.username,m.nick,m.canato,m.canto,m.items,s.hash FROM members m JOIN sessions s ON s.uid=m.id WHERE s.hash=? AND s.expires>? AND m.blocked=0',await digest(token),Date.now()).first<any>()
}
export function same(r:Request){let o=r.headers.get('origin');return !!o&&new URL(o).host===new URL(r.url).host}
export function reply(data:any,status=200,cookie?:string){return Response.json(data,{status,headers:{'Cache-Control':'private,no-store',...(cookie?{'Set-Cookie':cookie}:{})}})}
export function fail(error:string,status=400){return reply({error},status)}
