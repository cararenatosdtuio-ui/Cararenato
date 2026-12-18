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
import {studioRig} from '../desktop/studio/rigs.mjs'
import {rigNames,rigKind} from '../desktop/studio/project.mjs'
for (const kind of ['R6','R15']){
 const type=kind==='R6'?'Rig6':'Rig15',rigPart=part(type);
 assert.equal(rigKind(type),kind);assert(!rigPart.solid)
 rigPart.joints={Head:[15,0,0]};assert.deepEqual(parse({version:1,parts:[rigPart]}),[rigPart])
 assert.throws(()=>parse({version:1,parts:[{...rigPart,joints:{Fake:[0,0,0]}}]}))
 const k=kit(),s=new Scene(),rig=studioRig(k,s,kind,{joints:rigPart.joints,item:jewel})
 assert.deepEqual(Object.keys(rig.segments).sort(),[...rigNames[kind]].sort())
 assert.equal(Object.keys(rig.segments).length,kind==='R6'?6:15)
 assert(Math.abs(rig.joints.Head.rotation.x-Math.PI/12)<.000001)
 const arm=rig.joints[kind==='R6'?'RightArm':'RightUpperArm']
 rig.pose(1000,.05,true,false)
 assert(Math.abs(arm.rotation.x)>0.01)
 rig.pose(1100,.05,false,true)
 assert(Math.abs(arm.rotation.x)>0.01)
 rig.rest();assert.equal(arm.rotation.x,0)
 if(kind==='R15'){
 assert.equal(rig.joints.RightLowerArm.parent,rig.joints.RightUpperArm)
 assert.equal(rig.joints.RightHand.parent,rig.joints.RightLowerArm)
 assert.equal(rig.joints.RightUpperLeg.parent,rig.joints.LowerTorso)
 assert.equal(rig.joints.RightFoot.parent,rig.joints.RightLowerLeg)
 }
 let hasItem=false;rig.root.traverse(o=>{if(o.material?.color.getHex()===0xfed111)hasItem=true});assert(hasItem);k.dispose()
}
assert.deepEqual(parse({version:1,parts:[{...part('Spawn'),rig:'R6'}]})[0].rig,'R6')
assert.throws(()=>parse({version:1,parts:[{...part('Spawn'),rig:'R99'}]}))
console.log('PASS R6/R15 segment counts, joint chain, pose animation, item anchors and saved rig properties')
