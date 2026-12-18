import assert from 'node:assert/strict'
import {readRbxl,lz4,unZstd} from '../desktop/studio/rbxl.mjs'
const u=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n);return b}
const str=s=>Buffer.concat([u(Buffer.byteLength(s)),Buffer.from(s)])
const f=x=>{const b=Buffer.alloc(4);b.writeFloatBE(x);const n=b.readUInt32BE();b.writeUInt32BE(((n<<1)|(n>>>31))>>>0);return b}
const chunk=(n,b)=>Buffer.concat([Buffer.from(n),u(0),u(b.length),u(0),b])
const prop=(name,t,b)=>chunk('PROP',Buffer.concat([u(0),str(name),Buffer.from([t]),b]))
const header=Buffer.alloc(32);header.write('<roblox!');Buffer.from([137,255,13,10,26,10]).copy(header,8)
const place=Buffer.concat([header,chunk('INST',Buffer.concat([u(0),str('Part'),Buffer.from([0]),u(1),u(0)])),prop('Name',1,str('My block')),prop('size',14,Buffer.concat([f(4),f(1),f(8)])),prop('CFrame',16,Buffer.concat([Buffer.from([2]),f(1),f(2),f(-3)])),prop('Color3uint8',26,Buffer.from([12,34,56])),chunk('END\0',Buffer.alloc(0))])
const out=readRbxl(place).parts[0];assert.equal(out.name,'My block');assert.deepEqual(out.p,[1,2,-3]);assert.deepEqual(out.s,[4,1,8]);assert.equal(out.color,'#0c2238');assert.equal(out.code,'')
assert.deepEqual(Array.from(lz4(Uint8Array.of(48,1,2,3),3)),[1,2,3])
assert.throws(()=>readRbxl(place.subarray(0,place.length-2)))
console.log('PASS RBXL synthetic binary, positions, sizes, colors, bounds, LZ4')

import {zstdCompressSync} from 'node:zlib'
const raw=Buffer.from('A test of zstandard compressed RBXL data. '.repeat(500))
assert.deepEqual(Buffer.from(unZstd(zstdCompressSync(raw),raw.length)),raw)
assert.throws(()=>unZstd(zstdCompressSync(raw),raw.length-1))
console.log('PASS Zstandard decompression and bounds')
import {readRbxlFile} from '../desktop/studio/rbxl.mjs'
const large=new Blob([place.subarray(0,32),Buffer.concat([Buffer.from('SSTR'),u(0),u(40*1024*1024),u(0)]),new Uint8Array(40*1024*1024),place.subarray(32)])
assert(large.size>40*1024*1024)
assert.deepEqual(await readRbxlFile(large),readRbxl(place))
const n=4000
function manyFloat(x){const b=f(x);return Buffer.concat([...b].map(v=>Buffer.alloc(n,v)))}
const big=Buffer.concat([header,chunk('INST',Buffer.concat([u(0),str('Part'),Buffer.from([0]),u(n),Buffer.alloc(n*4)])),prop('size',14,Buffer.concat([manyFloat(4),manyFloat(1),manyFloat(8)])),prop('CFrame',16,Buffer.concat([Buffer.alloc(n,2),manyFloat(1),manyFloat(2),manyFloat(-3)])),chunk('END\0',Buffer.alloc(0))])
assert.equal((await readRbxlFile(new Blob([big]))).parts.length,n)
console.log('PASS 40 MB+ local RBXL, skip large unrelated chunks and 4000 parts')
const slab={...out,s:[2048,0.02,2048]}
const {parse}=await import('../desktop/studio/project.mjs')
assert.deepEqual(parse({version:1,parts:[slab]}),[slab])
