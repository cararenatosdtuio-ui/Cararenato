import assert from "node:assert/strict";
import {
  part,
  script,
  legacy,
  exportGrid,
  parse,
} from "../desktop/studio/project.mjs";
const a = part("Part", 4, 1, -8);
a.r[1] = 45;
a.s[0] = 6;
a.code = "spin 45\nfloat 1\nbounce 17";
assert.deepEqual(script(a.code), { spin: 45, float: 1, bounce: 17 });
for (const input of ["alert(1)", "spin Infinity", "bounce -1", "move 1 2 3"])
  assert.throws(() => script(input));
const source = [part("Spawn"), a, part("NPC")];
assert.deepEqual(
  parse(JSON.parse(JSON.stringify({ version: 1, parts: source }))),
  source,
);
assert.throws(() =>
  parse({ version: 1, parts: [{ ...a, p: [1, 2, Infinity] }] }),
);
assert.throws(() => parse({ version: 1, parts: [{ ...a, type: "<svg>" }] }));
const b = exportGrid(source);
assert.equal(b.length, 168);
assert.equal(b[18], 1);
assert.deepEqual(exportGrid(legacy(b)), b);
assert.throws(() => legacy(new Uint8Array(168)));
assert.throws(() => exportGrid([part("Baseplate")]));
console.log(
  "PASS Studio project round-trip, legacy grid, script and input validation",
);
import {repeatDeck} from '../desktop/studio/project.mjs'
import {walkways} from '../public/world.js'
const run=repeatDeck(part("Part"),4,"-Z",5,0)
assert.deepEqual(run[3].p,[0,0,-36])
assert.throws(()=>repeatDeck(a,49,"-Z",5,0))
assert.equal(repeatDeck(part("Spawn"),2,"+X",2,1)[1].p[1],1.6)
const cross=(distance,height=0)=>walkways([[0,0,4,4,0],[0,distance+4,4,4,height]])
assert(cross(5)(0,4,0))
assert(!cross(5.01)(0,4,0))
assert(!cross(5)(2.1,4,0))
assert(!cross(5,1)(0,4,0))
assert(walkways([[0,0,4,4,0],[7,8,4,4,0]])(3.5,4,0))
console.log('PASS course array, stud bounds, gap threshold, height and diagonal')
import {readItem,kit,character} from '../public/rig.js'
import {Scene} from '../public/three.js'
const jewel={version:1,name:"왕관",layers:[{shape:'gem',anchor:'head',color:'#fed111',xyz:[0,.15,0],size:[.25,.25,.25],angle:15}]}
assert.deepEqual(readItem(JSON.parse(JSON.stringify(jewel))),jewel)
assert.throws(()=>readItem({...jewel,layers:Array(13).fill(jewel.layers[0])}))
assert.throws(()=>readItem({...jewel,layers:[{...jewel.layers[0],shape:'script'}]}))
const craft=kit(),scene=new Scene()
const avatar=character(craft,scene,{item:jewel})
avatar.pose(300,0.03,true,false)
let mounted=false
avatar.root.traverse(o=>{if(o.material?.color.getHex()===0xfed111)mounted=true})
assert(mounted)
craft.dispose()
console.log('PASS .citem validation and rig attachment')
