// Actual game engine renders, not unrelated concept artwork.
import {world} from '../public/world.js';
import {renderer} from '../public/software.js';
import {kit,character} from '../public/rig.js';
import {Scene,PerspectiveCamera} from '../public/three.js';
import sharp from 'sharp';
const backgrounds=[['#6faee9','#d9efff'],['#737fbc','#c3d7cd'],['#72434b','#e4a577'],['#e7a9db','#ffe5e9'],['#262c54','#666a91'],['#e6b47e','#ffdfa7']];
let pixels;
globalThis.document={createElement(){return {style:{},getContext(type){return type==='2d'?{createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(img){pixels=img.data.slice()}}:null}}}};
const w=600,h=338;
for(let i=0;i<6;i++){
 const k=kit(),s=new Scene(),r=renderer();r.setSize(w,h);
 world(k,s,r,i,null,3.25);
 const hero=character(k,s,{color:['#4f75eb','#8545cc','#d55b4e','#38a6ad','#5c94de','#c58342'][i]});hero.root.position.set(0,0,2);hero.root.rotation.y=Math.PI;
 const c=new PerspectiveCamera(53,w/h,.05,180);
 c.position.set(i===4?13:11, i===2?11:13,20);c.lookAt(0,1,-20);
 r.render(s,c);
 const [a,b]=backgrounds[i].map(x=>Buffer.from(x.slice(1),'hex'));
 const rgb=Buffer.alloc(w*h*3);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let j=y*w+x,t=y/h,alpha=pixels[4*j+3]/255;for(let n=0;n<3;n++)rgb[j*3+n]=Math.round((a[n]*(1-t)+b[n]*t)*(1-alpha)+pixels[j*4+n]*alpha);}
 await sharp(rgb,{raw:{width:w,height:h,channels:3}}).webp({quality:90}).toFile('public/world-'+i+'.webp');
 k.dispose();r.dispose();
}
