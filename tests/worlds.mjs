import assert from 'node:assert/strict';
import {levelLayout,terrain} from '../public/world.js';
const set=new Set();
for(let i=0;i<6;i++){
 const {decks}=levelLayout(i,null);
 assert(decks.some(d=>d[0]===0&&d[4]===0&&Math.abs(d[1])<d[3]/2));
 assert(decks.some(d=>d[4]>0));set.add(JSON.stringify(decks));
 const c=terrain(decks);assert.equal(c.floor(0,0,0,-.01,true),0);
}
assert.equal(set.size,6);
const c=terrain([[0,0,4,4,0],[8,0,4,4,0],[20,0,4,4,1]],[[0,-4,4,3,0,3]]);
assert.equal(c.floor(4,0,0,-.05,true),0);
assert.equal(c.floor(14,0,0,-.05,true),-Infinity);
assert.equal(c.floor(20,0,1.2,.8,false),1);
assert(c.blocked(0,-4,0));assert(!c.blocked(0,-4,3.05));
assert.deepEqual(levelLayout(6,[[0,0],[1,1]]).decks,[[0,0,3.25,3.25,0],[4,4,3.25,3.25,0]]);
console.log('PASS six distinct worlds, gap walking, fall, elevated landing, obstacle collision, UGC grid compatibility');
