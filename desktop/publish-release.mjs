import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const src=readFileSync('desktop/release.h','utf8'),rev=Number(src.match(/^#define CARA_RELEASE (\d+)$/m)?.[1]);
if(!Number.isInteger(rev)||rev<101)throw Error('Invalid desktop release');
const hash=b=>createHash('sha256').update(b).digest('hex');
for(const [id,file] of [['windows','Cararenato-Windows.exe'],['studio','Cararenato-Studio.exe']]){
 const b=readFileSync('public/'+file);
 if(b.length<4096||b.length>32*1024*1024)throw Error('Invalid app size');
 writeFileSync('public/'+id+'-release.txt',rev+' '+b.length+' '+hash(b)+'\n');
}
writeFileSync('public/SHA256SUMS.txt',readdirSync('public').filter(f=>/\.(exe|apk)$/.test(f)).sort().map(f=>hash(readFileSync('public/'+f))+'  '+f).join('\n')+'\n');
