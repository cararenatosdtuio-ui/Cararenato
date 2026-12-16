const $=s=>document.querySelector(s);
let filter="all",user=localStorage.getItem("cararenato-preview-user");
const data=[];
function badgeSuffix(account){const role=String(account?.role||account?.badge_role||'').toLowerCase();if(role==='owner')return '';if(role==='developer')return '🛠️';if(role==='verified'||account?.verified===true)return '✅';return ''}
function displayName(name,account){return String(name||'Cararenato Creator')+badgeSuffix(account)}
function toast(t){const e=$("#toast");e.textContent=t;e.classList.add("show");setTimeout(()=>e.classList.remove("show"),2300)}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function demoWorld(id,title,description,category,icon,objects){
 return {id,format:"cararenato-world",version:1,name:title,game:{title,description,updatedAt:"2026-12-16T00:00:00.000Z"},category,icon,creator:"Cararenato",objects};
}
function seedWorlds(){
 const demos=[
  demoWorld("starter-crystal-obby","Crystal Obby","수정 발판을 건너 결승 지점까지 도전하는 파쿠르 월드입니다.","obby","💎",[
   {name:"Start",type:"box",position:[0,.15,5],rotation:[0,0,0],scale:[4,.22,4],color:"#54c8d9"},
   {name:"Step 1",type:"box",position:[0,.4,0],rotation:[0,0,0],scale:[2,.35,2],color:"#8b72ff"},
   {name:"Step 2",type:"box",position:[2,.7,-4],rotation:[0,.2,0],scale:[1.7,.35,1.7],color:"#54c8d9"},
   {name:"Step 3",type:"box",position:[-1,1.05,-8],rotation:[0,-.2,0],scale:[1.7,.35,1.7],color:"#e8b65d"},
   {name:"Step 4",type:"box",position:[1.7,1.4,-12],rotation:[0,.25,0],scale:[1.6,.35,1.6],color:"#9a7cff"},
   {name:"Finish",type:"box",position:[0,1.75,-17],rotation:[0,0,0],scale:[4,.45,4],color:"#6fe0ac"}
  ]),
  demoWorld("starter-neon-arena","Neon Arena","엄폐물과 기둥이 있는 연습 전장입니다. 친구들과 대전할 맵을 구상해 보세요.","rpg","⚔️",[
   {name:"Arena Base",type:"box",position:[0,.1,0],rotation:[0,0,0],scale:[18,.2,18],color:"#28304d"},
   {name:"North Pillar",type:"cylinder",position:[0,1,-7],rotation:[0,0,0],scale:[1.5,2.8,1.5],color:"#9b72ff"},
   {name:"South Pillar",type:"cylinder",position:[0,1,7],rotation:[0,0,0],scale:[1.5,2.8,1.5],color:"#48c7d3"},
   {name:"West Cover",type:"box",position:[-5,.8,0],rotation:[0,.4,0],scale:[4,1.5,1],color:"#e6a65b"},
   {name:"East Cover",type:"box",position:[5,.8,0],rotation:[0,-.4,0],scale:[4,1.5,1],color:"#e16b9b"},
   {name:"Center",type:"cylinder",position:[0,.45,0],rotation:[0,0,0],scale:[2,.8,2],color:"#7fe0b2"}
  ]),
  demoWorld("starter-sky-islands","Sky Islands","하늘에 떠 있는 섬들을 탐험하는 샌드박스 월드입니다.","adventure","☁️",[
   {name:"Home Island",type:"box",position:[0,-.2,5],rotation:[0,0,0],scale:[8,.6,8],color:"#71b88a"},
   {name:"Floating Island 1",type:"box",position:[0,1,-4],rotation:[0,.2,0],scale:[4,.7,4],color:"#75c69b"},
   {name:"Floating Island 2",type:"box",position:[5,2.3,-10],rotation:[0,-.15,0],scale:[4,.7,4],color:"#79aee6"},
   {name:"Floating Island 3",type:"box",position:[-4,3.5,-15],rotation:[0,.2,0],scale:[4,.7,4],color:"#c49be8"},
   {name:"Tower",type:"cylinder",position:[0,2.3,-4],rotation:[0,0,0],scale:[.7,3,.7],color:"#e8d18b"},
   {name:"Tree Trunk",type:"cylinder",position:[1,1,-5],rotation:[0,0,0],scale:[.25,1.4,.25],color:"#79543b"},
   {name:"Tree Crown",type:"sphere",position:[1,2,-5],rotation:[0,0,0],scale:[1.1,1.1,1.1],color:"#54ba81"}
  ])
 ];
 let published=[];try{published=JSON.parse(localStorage.getItem("cara-published-worlds")||"[]")}catch{}
 const known=new Set(published.map(x=>x.id));
 for(const d of demos){if(!known.has(d.id)){published.push(d);localStorage.setItem("cara-world-"+d.id,JSON.stringify(d))}}
 localStorage.setItem("cara-published-worlds",JSON.stringify(published.slice(0,100)));
}
function refreshLocal(){
 let rows=[];try{rows=JSON.parse(localStorage.getItem("cara-published-worlds")||"[]")}catch{}
 return rows.map(g=>({id:g.onlineId||g.id,title:g.game?.title||g.name||"Untitled World",description:g.game?.description||g.description||"설명 없음",creator:g.creator||user||"Cararenato Creator",category:g.category||"all",icon:g.icon||"🌐",localId:g.id}));
}
function render(){
 const q=$("#search").value.toLowerCase();
 const rows=[...data,...refreshLocal().filter(x=>!data.some(y=>y.id===x.id))].filter(g=>(filter==="all"||g.category==="all"||g.category===filter)&&(g.title+" "+g.description+" "+g.creator).toLowerCase().includes(q));
 const tone={obby:"a",adventure:"b",simulator:"c",rpg:"d"};
 $("#grid").innerHTML=rows.length?rows.map(g=>'<article class="card"><div class="cover '+(tone[g.category]||'c')+'"><span>PLAYABLE WORLD</span>'+(g.icon||'🌐')+'</div><div class="info"><strong>'+escapeHtml(g.title)+'</strong><p>'+escapeHtml(g.description||'설명 없음')+'</p><div class="details"><span>'+escapeHtml(displayName(g.creator||'Cararenato Creator',{role:g.creator_role,verified:g.creator_verified}))+'</span><a href="./play.html?id='+encodeURIComponent(g.id)+'">플레이 →</a></div></div></article>').join(""):'<div class="empty-state">검색 결과가 없습니다.</div>';
}
async function loadWorlds(){
 const base=(localStorage.getItem("cararenato-api-url")||"").replace(/\/$/,"");
 if(!base){render();return}
 try{
  const r=await fetch(base+"/api/worlds");if(!r.ok)throw new Error("server");
  const d=await r.json();data.splice(0,data.length,...(d.worlds||[]).map(w=>({...w,creator:w.creator||"Creator",category:"all",icon:"🌐"})));
 }catch{toast("온라인 월드 서버에 연결되지 않았습니다. 이 브라우저의 월드를 표시합니다.")}
 render();
}
function auth(){location.href="./account.html"}
$("#auth").onclick=auth;
$("#close").onclick=()=>$("#modal").classList.remove("open");
$("#form").onsubmit=e=>{e.preventDefault();location.href="./account.html"};
$("#search").oninput=render;
document.querySelectorAll("[data-filter]").forEach(b=>b.onclick=()=>{filter=b.dataset.filter;document.querySelectorAll("[data-filter]").forEach(x=>x.classList.toggle("selected",x===b));render()});
$("#menu").onclick=()=>$("#sidebar").classList.toggle("open");
["studio","start","create","openstudio"].forEach(id=>$("#"+id).onclick=()=>location.href="./studio.html");
$("#mygames").onclick=()=>location.href="./portal.html";
$("#explore").onclick=()=>$("#games").scrollIntoView({behavior:"smooth"});
if(user)$("#auth").textContent=user+" ↗";
seedWorlds();render();loadWorlds();
if("serviceWorker" in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
let installPrompt=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;const b=document.createElement("button");b.className="login";b.textContent="앱 설치";b.id="installApp";document.querySelector(".actions").append(b);b.onclick=async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;b.remove()}});
