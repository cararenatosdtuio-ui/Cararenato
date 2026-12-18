import * as T from "./three.js";
// Original open-world layouts. Coordinates are studs; each deck is [x,z,width,depth,topY].
const layouts=[
 {decks:[[0,0,22,20,0],[0,-17,10,9,0],[0,-29,20,13,0],[-20,-28,11,12,0],[20,-28,11,12,0],[-18,-1,9,10,0],[18,-1,9,10,0],[0,-41,7,5,1],[0,-47,7,5,2],[0,-55,16,11,3]],sky:"#6faee9",fog:"#d9efff",ground:"#83b96a",base:"#807661",accent:"#e6d9b0"},
 {decks:[[0,-9,50,50,0],[-13,-21,12,8,.7],[-13,-28,12,6,1.4],[8,-29,14,7,.7],[8,-37,12,7,1.4],[0,-42,11,7,0]],sky:"#737fbc",fog:"#c3d7cd",ground:"#507b63",base:"#5b6351",accent:"#bf94f0"},
 {decks:[[0,0,15,13,0],[0,-13,9,6,0],[0,-24,8,7,0],[-9,-29,8,7,.9],[-9,-38,8,6,1.6],[0,-42,8,7,1.6],[9,-48,8,7,2.3],[9,-58,16,10,3],[-9,-55,13,10,0],[-20,-55,8,8,0]],sky:"#72434b",fog:"#e4a577",ground:"#545763",base:"#32313c",accent:"#ffad54"},
 {decks:[[0,-7,40,36,0],[0,-29,10,7,0],[-10,-40,12,9,0],[10,-40,12,9,0],[0,-42,8,9,1],[0,-51,14,9,2],[0,-61,18,12,3]],sky:"#e7a9db",fog:"#ffe5e9",ground:"#ecced0",base:"#be84a5",accent:"#64bcb4"},
 {decks:[[0,-12,56,54,0],[-17,-31,9,8,1],[-17,-39,9,6,2],[0,-41,10,7,0],[0,-50,12,8,1],[14,-54,12,8,1],[14,-64,15,9,2]],sky:"#262c54",fog:"#666a91",ground:"#444c64",base:"#30374d",accent:"#68e0df"},
 {decks:[[0,-8,62,48,0],[0,-31,18,7,.7],[0,-37,15,6,1.4],[0,-43,12,6,2.1],[0,-51,24,10,2.8],[-19,-30,10,10,0],[19,-30,10,10,0]],sky:"#e6b47e",fog:"#ffdfa7",ground:"#d4a66d",base:"#a67953",accent:"#f3d2a3"}
];
export function levelLayout(id,map,size=3.25){
 if(id<0)return null;
 if(map)return {...layouts[id%6],decks:map.map(([x,z])=>[x*4,z*4,size,size,0]),custom:true};
 return {...layouts[id%6]};
}
export function world(k,S,R,id,map,size){
 const {part,group}=k,avatar=id<0,n=avatar?0:id%6,level=levelLayout(id,map,size),
 {sky,fog,ground,base,accent}=level||layouts[0];
 R.domElement.style.background=avatar?"radial-gradient(ellipse at 50% 45%,#535a75,#292c3c 68%,#1b1e29)":"linear-gradient("+sky+","+fog+" 68%,"+sky+")";
 S.fog=new T.Fog(fog,avatar?16:30,avatar?53:115);
 S.add(new T.HemisphereLight(0xffffff,0xb9bfd9,1.8));
 const sun=new T.DirectionalLight(0xfff2df,2);sun.position.set(12,24,8);S.add(sun);
 const back=new T.DirectionalLight(0xb4d6ff,.8);back.position.set(-12,8,-14);S.add(back);
 const staticSet=group(S), b=(...args)=>part(staticSet,...args), solids=[];
 const shadow=part(S,0,.018,0,1.22,.018,.89,avatar?"#282b40":base,"disc");
 if(avatar){
  b(0,-.19,0,3,.27,3,"#262b40","disc");b(0,-.078,0,3.015,.035,3.015,"#b6b4ff","disc",true);b(0,-.032,0,3,.064,3,"#747a98","disc");
  return {shadow,decks:[],solids};
 }
 const decks=level.decks;
 function block(x,z,w,d,bottom,height,color){b(x,bottom+height/2,z,w,height,d,color);solids.push([x,z,w,d,bottom,bottom+height]);}
 function slab(x,z,w,d,y,color=ground){
  b(x,y-.16,z,w,.32,d,color);
  b(x,y-.48,z,w-.12,.32,d-.12,base);
  b(x,y-1.3,z,w*.86,1.34,d*.86,base);
 }
 function tree(x,z,y=0,pine=false){
  block(x,z,.65,.65,y,2.7,"#76523d");
  if(pine)for(let i=0;i<3;i++)b(x,y+2.1+i*1.25,z,3.6-i*.8,2.4,3.6-i*.8,["#286650","#39855a","#58a86a"][i],"cone");
  else {b(x,y+3.8,z,3.7,3.3,3.4,"#437e56","round");b(x-.8,y+4.4,z,2.7,2.5,2.7,"#78a65d","round");}
 }
 function lamp(x,z,y=0,color=accent){block(x,z,.22,.22,y,2.4,"#344151");b(x,y+2.5,z,.58,.58,.58,color,"box",true);}
 function wallHouse(x,z,w,d,y,color,roof){
  block(x,z,w,d,y,3.1,color);
  b(x,y+3.3,z,w+.45,.55,d+.45,roof);
  b(x,y+1.18,z+d/2+.025,w*.22,2.15,.06,"#594a47");
  for(let s of [-1,1])b(x+s*w*.29,y+1.95,z+d/2+.035,.9,.85,.07,"#b3e4ea","box",true);
 }
 for(const [x,z,w,d,y] of decks)slab(x,z,w,d,y);
 // Spawn marker, non-collectible and always visible.
 b(0,.026,0,4,.05,4,accent);
 b(0,.063,0,2.8,.02,2.8,"#eaf4ed","disc");
 if(!level.custom){
  if(n===0){
   for(const [x,z,y] of [[-7,-5,0],[7,-5,0],[-18,-1,0],[18,-1,0],[-7,-30,0],[7,-30,0],[-20,-30,0],[20,-30,0],[-5,-55,3],[5,-55,3]])tree(x,z,y,true);
   for(const [x,z] of [[-4,-12],[4,-12],[-4,-20],[4,-20]])lamp(x,z,0,"#ffeabb");
   for(const x of [-6,6])block(x,-29,1.4,1.4,0,4,"#e4d0a8");
   b(0,4.2,-29,13,.45,1.4,"#e4d0a8");
   for(let i=0;i<18;i++){let x=(i%2?1:-1)*(24+i%4*6),z=10-i*5;b(x,-3+i%4,z,8,1.4,4,"#f1f5ff","round");}
  }else if(n===1){
   for(const [x,z] of [[-20,9],[20,9],[-21,-8],[21,-8],[-20,-20],[20,-20],[-15,-4],[15,-4],[-12,6],[12,6],[-17,-32],[17,-32]])tree(x,z,0,true);
   for(const x of [-8,8])wallHouse(x,-13,6,6,0,"#a9b0a0","#49596f");
   for(const x of [-4,4])lamp(x,-22,0,"#d5bbff");
   for(const x of [-4,4])block(x,-32,1.1,1.2,0,4,"#afadb2");
   b(0,4.1,-32,9,.55,1.5,"#afadb2");
   for(let i=0;i<9;i++)b(-22+i*5,.04,-4,3.2,.08,2,"#a1b198");
  }else if(n===2){
   b(0,-6,-31,140,.8,155,"#ec683e","box",true);
   for(let i=0;i<13;i++){let x=(i%2?1:-1)*(20+i%4*4),z=8-i*6;b(x,-3,z,11,15+i%3*3,11,"#433742","cone");b(x,-.7+i%3,z,1,6,1,"#f18a48","box",true);}
   for(const [x,z,w,d,y] of decks){for(const s of [-1,1])b(x+s*(w/2-.4),y+.07,z,.18,.13,Math.min(d-1,5),accent,"box",true);}
   for(const x of [3,15])block(x,-60,1.1,1.1,3,4,"#8a7773");
   b(9,7.15,-60,13,.3,1.1,"#8a7773");
  }else if(n===3){
   for(const x of [-12,12])for(const z of [-17,5]){wallHouse(x,z,7,6,0,x<0?"#f4e8d4":"#bce2d7",z<0?"#db7ea4":"#8a9eda");}
   for(const [x,z] of [[-8,-7],[8,-7],[-15,-24],[15,-24],[-10,-40],[10,-40]]){block(x,z,.35,.35,0,2.7,"#fff1eb");const l=b(x,3,z,2.1,.55,2.1,"#d96d9b","disc");l.rotation.x=Math.PI/2;b(x,3,z+.3,.95,.15,.95,"#fff7de","disc").rotation.x=Math.PI/2;}
   for(let i=0;i<14;i++)b((i%2?1:-1)*(25+i%3*3),-2+i%3,9-i*5,8,2,5,"#fff4ee","round");
  }else if(n===4){
   for(const x of [-18,18])for(let z of [3,-12,-27]){
    const h=z===-27?7:10+(z===-12?5:0);
    block(x,z,10,11,0,h,"#3b4c68");b(x,h+.22,z,10.4,.42,11.4,"#627c98");
    for(let y=1.5;y<h-1;y+=2)for(const s of [-1,1])b(x+s*2.5,y,z+5.53,1.65,.85,.05,s===1?"#64dce5":"#e2bc76","box",true);
   }
   for(let z=8;z>-37;z-=6){b(0,.02,z,.18,.02,2.2,"#d2d6d9");for(const x of [-7,7])lamp(x,z,0,"#83e1ff");}
   for(let x=-23;x<24;x+=3)b(x,.025,-5,1.35,.025,3.3,"#aec2cf");
   for(const [x,z] of [[-7,-37],[7,-37]])block(x,z,1.2,1.2,0,4,"#7e9cb1");
   b(0,4.25,-37,16,.5,1.2,"#34abbc");
  }else{
   for(const x of [-22,22])for(let z of [-22,7]){block(x,z,.6,.6,0,3,"#97704e");for(const s of [-1,1])b(x+s*.7,3.2,z,2,.35,.8,"#829e63").rotation.z=s*.25;}
   for(const x of [-9,9])for(const z of [-48,-54])block(x,z,1.6,1.6,2.8,5.3,"#e0c39b");
   b(0,8.35,-51,22,.7,9,"#d9b889");b(0,8.96,-51,17,.6,7,"#c5a577");
   for(const x of [-19,19]){for(let i=0;i<4;i++)b(x,1.1+i*.85,-30,8-i*1.6,1,8-i*1.6,"#c79c68");}
   for(let i=0;i<11;i++)b((i%2?1:-1)*(36+i%3*5),-3,-i*8,13,9,13,"#dfba82","cone");
  }
 }
 if(!R.software){
  const batches=new Map();for(const m of staticSet.children){const key=m.geometry.id+"-"+m.material.id;if(!batches.has(key))batches.set(key,[]);batches.get(key).push(m);}
  staticSet.clear();for(const list of batches.values()){const m=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);list.forEach((item,i)=>{item.updateMatrix();m.setMatrixAt(i,item.matrix);});staticSet.add(m);}
 }
 return {shadow,decks,solids};
}
// Heights and collision are shared by every built-in world and all published grid maps.
export function terrain(decks,solids=[]){
 const tops=[...decks,...solids.map(([x,z,w,d,b,t])=>[x,z,w,d,t])];
 const cross=walkways(decks);
 const inside=(x,z,d,pad=0)=>Math.abs(x-d[0])<=d[2]/2+pad&&Math.abs(z-d[1])<=d[3]/2+pad;
 return {
  blocked(x,z,y){return solids.some(s=>inside(x,z,s,.28)&&y<s[5]-.08&&y+2.3>s[4]+.1)||decks.some(d=>d[4]>y+.28&&d[4]-1.9<y+2.3&&inside(x,z,d,.22));},
  floor(x,z,old,next,walking){let h=-Infinity;for(const d of tops)if(d[4]<=old+.045&&d[4]>=next-.025&&inside(x,z,d,.12))h=Math.max(h,d[4]);if(walking&&cross(x,z,old))h=Math.max(h,old);return h;},
  beneath(x,z,y){let h=-Infinity;for(const d of tops)if(d[4]<=y+.05&&inside(x,z,d,-.05))h=Math.max(h,d[4]);return h;}
 };
}

// Static, level decks only. Project the space between the closest edges.
export function walkways(decks) {
  const paths = [];
  for (let i = 0; i < decks.length; i++)
    for (let j = 0; j < i; j++) {
      const [x, z, w, d, h] = decks[i],
        [u, v, a, b, y] = decks[j];
      if (Math.abs(y - h) > 0.001) continue;
      const l = Math.max(x - w / 2, u - a / 2),
        r = Math.min(x + w / 2, u + a / 2);
      const t = Math.max(z - d / 2, v - b / 2),
        s = Math.min(z + d / 2, v + b / 2);
      const dx = Math.max(0, l - r),
        dz = Math.max(0, t - s);
      if (!(dx || dz) || Math.hypot(dx, dz) > 5.000001) continue;
      if (dx && dz) {
        const sx = Math.sign(x - u),
          sz = Math.sign(z - v);
        paths.push([sx > 0 ? r : l, sz > 0 ? s : t, dx * sx, dz * sz, h, true]);
      } else
        paths.push([
          Math.min(l, r),
          Math.min(t, s),
          Math.max(l, r),
          Math.max(t, s),
          h,
          false,
        ]);
    }
  return (x, z, y) =>
    paths.some(([a, b, c, d, h, diag]) => {
      if (Math.abs(y - h) > 0.001) return false;
      if (!diag) return x >= a && x <= c && z >= b && z <= d;
      const k = Math.min(
        1,
        Math.max(0, ((x - a) * c + (z - b) * d) / (c * c + d * d)),
      );
      return Math.hypot(x - a - k * c, z - b - k * d) <= 0.45;
    });
}
