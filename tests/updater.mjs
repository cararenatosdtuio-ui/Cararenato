import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
// Read PE resource directory directly so tests do not depend on Windows or Wine.
function resources(b){
 const pe=b.readUInt32LE(0x3c),opt=pe+24,sections=b.readUInt16LE(pe+6),base=opt+b.readUInt16LE(pe+20);
 assert.equal(b.readUInt16LE(opt),0x20b);
 const offset=rva=>{
  for(let i=0;i<sections;i++){let p=base+i*40,va=b.readUInt32LE(p+12),len=Math.max(b.readUInt32LE(p+8),b.readUInt32LE(p+16));if(rva>=va&&rva<va+len)return b.readUInt32LE(p+20)+rva-va;}
  throw Error('RVA not in section');
 };
 let root=offset(b.readUInt32LE(opt+112+16));
 function entries(rel){const p=root+rel,n=b.readUInt16LE(p+12)+b.readUInt16LE(p+14);return Array.from({length:n},(_,i)=>({id:b.readUInt32LE(p+16+8*i),value:b.readUInt32LE(p+20+8*i)}));}
 function leaf(value){if(value>>>31)return entries(value&0x7fffffff).flatMap(e=>leaf(e.value));let off=root+value,data=offset(b.readUInt32LE(off)),size=b.readUInt32LE(off+4);return [b.subarray(data,data+size)];}
 return id=>{let e=entries(0).find(x=>x.id===id);assert(e,'missing resource '+id);return leaf(e.value);};
}
const icons=[];
for(const [id,name,marker] of [['windows','Cararenato-Windows.exe','App'],['studio','Cararenato-Studio.exe','Studio']]){
 const b=readFileSync('public/'+name),res=resources(b),version=res(16)[0];
 const fixed=version.indexOf(Buffer.from([0xbd,0x04,0xef,0xfe]));assert(fixed>=0);
 const ms=version.readUInt32LE(fixed+8),rev=(ms>>>16)*100+(ms&0xffff);
 const [r,size,sha]=readFileSync('public/'+id+'-release.txt','utf8').trim().split(' ');
 assert.equal(Number(r),rev);assert.equal(Number(size),b.length);
 assert.equal(sha,createHash('sha256').update(b).digest('hex'));
 assert(b.includes(Buffer.from('/'+id+'-release.txt','utf16le')));
 assert(b.includes(Buffer.from('--cara-apply','utf16le')));
 assert(b.includes(Buffer.from('--cara-skip-update','utf16le')));
 assert(b.includes(Buffer.from('WinHttpReadData')));assert(b.includes(Buffer.from('BCryptFinishHash')));
 assert(b.includes(Buffer.from('Cararenato '+marker,'utf16le')));
 icons.push(createHash('sha256').update(Buffer.concat(res(3))).digest('hex'));
}
assert.notEqual(...icons);
console.log('PASS release manifests, SHA-256, PE version resources, distinct embedded icons and native update imports');
