import {kit,character} from '../public/rig.js'
import {world} from '../public/world.js'
import {Scene,Box3} from '../public/three.js'
import assert from 'node:assert/strict'
for(const software of [true,false]){
 for(let id=0;id<6;id++){
  const k=kit(),s=new Scene()
  const tiles=Array.from({length:10+id*2},(_,j)=>[0,-j])
  const {decks,solids}=world(k,s,{software,domElement:{style:{}}},id,null,3.25)
  assert(decks.length>=6);assert(solids.length>=2)
  for(let hair=0;hair<4;hair++)for(let accessory=0;accessory<4;accessory++){
   const {root,pose}=character(k,s,{hair,accessory,face:id%3,outfit:id%3},id>=3)
   for(const mode of ['wave','idle','run','jump']){
    pose(400,.03,false,false,mode)
    const {max,min}=new Box3().setFromObject(root)
    assert(max.y>2.35&&max.y<3.4&&min.y>-.25)
   }
   s.remove(root)
  }
  s.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
  k.dispose()
 }
}
console.log("PASS six world layouts, instancing and fallback, 192 avatar variants x 4 poses")
