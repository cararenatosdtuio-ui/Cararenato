import { readItem } from "../../public/rig.js";
import { rigNames } from "./project.mjs";
const deg=Math.PI/180;
export function studioRig(k,scene,kind="R15",style={}){
 const root=k.group(scene), body=k.group(root), joints={},segments={};
 const skin=style.skin||"#edba95",shirt=style.color||"#487bd9",pants="#33445c",boots="#171f2b";
 const is6=kind==="R6";
 function segment(name,parent,p,offset,size,color){
   const joint=k.group(parent,...p);joint.name=name;joints[name]=joint;
   const mesh=k.part(joint,...offset,...size,color,"box");mesh.name=name;segments[name]=mesh;
   return joint;
 }
 let chest,head,pelvis;
 if(is6){
   chest=segment("Torso",body,[0,1.0,0],[0,.5,0],[.98,.98,.53],shirt);
   head=segment("Head",chest,[0,1.02,0],[0,.38,0],[.73,.75,.72],skin);
 }else{
   const hips=pelvis=segment("LowerTorso",body,[0,1.0,0],[0,.14,0],[.83,.29,.51],pants);
   chest=segment("UpperTorso",hips,[0,.30,0],[0,.34,0],[.98,.66,.54],shirt);
   head=segment("Head",chest,[0,.69,0],[0,.35,0],[.73,.70,.70],skin);
 }
 const faceY=is6?.38:.35;
 for(const s of [-1,1])k.part(head,s*.15,faceY+.07,-.366,.07,.11,.025,"#151d2b");
 k.part(head,0,faceY-.13,-.366,.14,.026,.025,"#151d2b");
 for(const [side,s] of [["Left",-1],["Right",1]]){
   if(is6){
     segment(side+"Arm",chest,[s*.73,.95,0],[0,-.47,0],[.43,.96,.46],skin);
     segment(side+"Leg",body,[s*.255,1,0],[0,-.50,0],[.47,1,.51],pants);
   }else{
     const arm=segment(side+"UpperArm",chest,[s*.67,.62,0],[0,-.215,0],[.31,.40,.40],shirt);
     const elbow=segment(side+"LowerArm",arm,[0,-.43,0],[0,-.19,0],[.29,.36,.35],skin);
     segment(side+"Hand",elbow,[0,-.39,0],[0,-.11,0],[.28,.21,.32],skin);
     const leg=segment(side+"UpperLeg",pelvis,[s*.22,0,0],[0,-.24,0],[.40,.46,.43],pants);
     const knee=segment(side+"LowerLeg",leg,[0,-.49,0],[0,-.175,0],[.35,.34,.39],pants);
     segment(side+"Foot",knee,[0,-.37,0],[0,-.07,-.07],[.40,.14,.53],boots);
   }
 }
 if(style.item)try{
  const anchors={head:[head,0,is6?.84:.76,0],face:[head,0,faceY,-.4],back:[chest,0,is6?.53:.34,.29],chest:[chest,0,is6?.53:.34,-.29]};
  for(const l of readItem(style.item).layers){
    const [parent,x,y,z]=anchors[l.anchor];
    k.part(parent,x+l.xyz[0],y+l.xyz[1],z+l.xyz[2],...l.size,l.color,l.shape).rotation.z=l.angle*deg;
  }
 }catch{}
 function rest(){
   body.position.y=0;
   for(const name of rigNames[kind])joints[name].rotation.set(...(style.joints?.[name]||[0,0,0]).map(n=>n*deg))
 }
 let phase=0;
 function pose(t,dt,moving,jump,motion="idle"){
   rest();const walk=moving||motion==="walk",inAir=jump||motion==="jump";
   if(!walk&&!inAir&&motion!=="wave")return;
   phase+=Math.max(0,dt)*(walk?9:3);const wave=Math.sin(phase);
   body.position.y=walk&&!inAir?.043*Math.abs(wave):motion==="jump"?.16*Math.max(0,Math.sin(phase)):0;
   for(const [side,s] of [["Left",-1],["Right",1]]){
      const arm=joints[side+(is6?"Arm":"UpperArm")],leg=joints[side+(is6?"Leg":"UpperLeg")];
      arm.rotation.x+=inAir?-0.75:walk?-.65*s*wave:0;leg.rotation.x+=inAir?.36*s:walk?.65*s*wave:0;
      if(!is6){joints[side+"LowerArm"].rotation.x+=walk?.28:0;joints[side+"LowerLeg"].rotation.x+=inAir?-.6:walk?-.65*Math.max(0,s*Math.cos(phase)):0;}
      if(motion==="wave"&&side==="Right"){arm.rotation.z+=2.4;if(is6)arm.rotation.x+=Math.sin(t*.008)*.2;else joints.RightLowerArm.rotation.z+=Math.sin(t*.008)*.5;}
   }
 }
 rest();
 return {root,body,joints,segments,pose,rest};
}
