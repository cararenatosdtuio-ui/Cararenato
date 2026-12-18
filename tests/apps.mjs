import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
const origin='https://cararenato-worlds.bracedpenny128.chatgpt.site/'
const win=readFileSync('public/Cararenato-Windows.exe')
assert.equal(win.readUInt16LE(0),0x5a4d)
assert.equal(win.readUInt16LE(win.readUInt32LE(60)+4),0x8664)
assert(win.includes(Buffer.from(origin+'?app=windows','utf16le')))
const apk='public/Cararenato-Mobile.apk'
const extract=file=>execFileSync('unzip',['-p',apk,file])
assert(extract('classes.dex').includes(Buffer.from(origin)))
for(const [file,hash] of Object.entries(JSON.parse(readFileSync('android/offline-baseline.json'))))assert.equal(createHash('sha256').update(extract('assets/'+file)).digest('hex'),hash)
assert(extract('assets/index.html').includes('data-stick'))
for(const line of readFileSync('public/SHA256SUMS.txt','utf8').trim().split('\n')){
 const [sha,name]=line.split('  ')
 assert.equal(createHash('sha256').update(readFileSync('public/'+name)).digest('hex'),sha)
}
console.log('PASS Windows x64, APK assets, production URL, six download hashes')
let frame,canvas,pixels
globalThis.window=new EventTarget()
globalThis.requestAnimationFrame=f=>frame=f
globalThis.devicePixelRatio=1
globalThis.ResizeObserver=class{constructor(f){this.observe=f}disconnect(){}}
globalThis.document={createElement(){return {style:{},getContext(type){return type==='2d'?{createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(img){pixels=img.data.slice()}}:null},remove(){},setPointerCapture(){}}}}
const stick={getBoundingClientRect:()=>({width:100,height:100,top:0,left:0}),setPointerCapture(){},firstElementChild:{style:{}}}
const jump={dataset:{key:'Space'},setPointerCapture(){}}
const host={clientWidth:140,clientHeight:90,append(el){canvas=el},parentElement:{querySelector:()=>stick,querySelectorAll:()=>[jump]}}
await import('../public/game.js')
let gems=0
const stop=window.startGame(host,0,'#8460ff',[[0,0],[0,-1]],n=>gems=n)
let t=performance.now()
frame(t+=16)
assert(pixels.some(n=>n))
const point=(pointerId,clientX,clientY)=>({pointerId,clientX,clientY,pointerType:'touch'})
stick.onpointerdown(point(1,50,10))
for(let i=0;i<5;i++)frame(t+=35)
jump.onpointerdown(point(2,0,0))
for(let i=0;i<12;i++)frame(t+=35)
stick.onlostpointercapture(point(1,0,0))
for(let i=0;i<20;i++)frame(t+=35)
assert.equal(gems,0)
stop.reset();frame(t+=16);assert.equal(gems,0)
canvas.onpointerdown(point(3,50,50));canvas.onpointerdown(point(4,70,50));canvas.onpointermove(point(4,110,50));frame(t+=16)
assert(pixels.some(n=>n))
stop()
assert.equal(stick.onpointerdown,null)
console.log('PASS simulated multitouch joystick, jump, no collection, pinch and cleanup')
for(const spacing of [2,3]){
 let collected=0
 const finish=window.startGame(host,0,'#8460ff',[[0,0],[0,-spacing]],n=>collected=n)
 t=performance.now()
 frame(t+=16)
 stick.onpointerdown(point(5,50,10))
 for(let i=0;i<32;i++)frame(t+=35)
 assert.equal(collected,0)
 assert(spacing===2?finish.getPosition()[2]<-7:finish.getPosition()[2]>-6)
 finish()
}
console.log('PASS game loop walks 4.75 studs but not 8.75 without jump')
{
 const studio=readFileSync('public/Cararenato-Studio.exe')
 assert.equal(studio.readUInt16LE(studio.readUInt32LE(60)+4),0x8664)
 assert(studio.includes(Buffer.from('cararenato-studio://link/','utf16le')))
 assert(studio.includes(Buffer.from(origin+'api/studio')))
 assert(!readFileSync('app/page.tsx','utf8').includes('className="tips"'))
 const {studioCloud}=await import('../desktop/studio/cloud.js')
 const nodes={},calls=[],store=new Map()
 globalThis.document={getElementById:id=>nodes[id]??={close(){}}}
 globalThis.localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)}
 globalThis.location={hash:'#'+crypto.randomUUID(),replace(){}}
 globalThis.confirm=()=>true
 const prev=globalThis.fetch
 globalThis.fetch=async(url,opts)=>{
 assert.equal(url,origin+'api/studio')
 const b=JSON.parse(opts.body);calls.push(b)
 return Response.json(b.op==='pair'?{uid:'u1',username:'a',token:crypto.randomUUID()}:{ts:calls.length})
 }
 const cloud=studioCloud(()=>JSON.stringify({version:1,parts:[]}),()=>{})
 const tick=()=>new Promise(resolve=>setImmediate(resolve))
 cloud.start();await tick()
 cloud.changed();cloud.flush();cloud.fresh();cloud.changed();nodes.publish.onclick();await tick()
 assert.deepEqual(calls.map(c=>c.op),['pair','save','save','publish'])
 assert.equal(calls[2].rev,2);assert.equal(calls[1].id,calls[2].id);assert.notEqual(calls[2].id,calls[3].id)
 globalThis.fetch=prev
 console.log('PASS Studio x64 protocol, account pairing, queued edits and separate projects')
}
