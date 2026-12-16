const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const experiences=[
{id:"skybound",name:"Skybound Odyssey",creator:"NovaWorks",category:"adventure",categoryName:"어드벤처",rating:"98%",visits:"1.2M",word:"SKYBOUND",symbol:"☁",cover:"g-sky",description:"하늘 위에 떠 있는 섬을 탐험하고 숨겨진 유적을 찾아보세요. 친구들과 팀을 이루어 새로운 지역을 발견할 수 있습니다.",genre:"모험 · 탐험",tag:"추천"},
{id:"cozy",name:"Cozy Town RP",creator:"cotton studio",category:"roleplay",categoryName:"롤플레이",rating:"99%",visits:"840K",word:"COZY TOWN",symbol:"⌂",cover:"g-cozy",description:"집을 꾸미고 이웃을 만나며 나만의 일상을 만들어 보세요.",genre:"생활 · 롤플레이",tag:"인기"},
{id:"green",name:"Green Life Simulator",creator:"littleleaf",category:"simulator",categoryName:"시뮬레이터",rating:"96%",visits:"620K",word:"GREEN LIFE",symbol:"✿",cover:"g-green",description:"씨앗을 심고 농장을 키워 나만의 정원을 만들어 보세요.",genre:"농장 · 시뮬레이터",tag:"추천"},
{id:"tower",name:"Tower Rush Obby",creator:"DashLab",category:"obby",categoryName:"오비",rating:"95%",visits:"510K",word:"TOWER RUSH",symbol:"▥",cover:"g-tower",description:"점프와 타이밍으로 장애물을 통과하고 타워의 정상을 향해 도전하세요.",genre:"장애물 · 오비",tag:"인기"},
{id:"arcane",name:"Arcane Realms",creator:"Moonforge",category:"rpg",categoryName:"RPG",rating:"97%",visits:"470K",word:"ARCANE",symbol:"✧",cover:"g-arcane",description:"마법의 세계를 탐험하고 장비를 모아 강력한 적에게 도전하세요.",genre:"판타지 · RPG",tag:"추천"},
{id:"neon",name:"Neon City Life",creator:"AFTERHOURS",category:"social",categoryName:"소셜",rating:"94%",visits:"390K",word:"NEON CITY",symbol:"⌁",cover:"g-neon",description:"대도시에서 친구들과 만나고 나만의 이야기를 만들어 보세요.",genre:"도시 · 소셜",tag:"신규"},
{id:"deep",name:"Deep Space Crew",creator:"OrbitWorks",category:"adventure",categoryName:"어드벤처",rating:"96%",visits:"310K",word:"DEEP SPACE",symbol:"✦",cover:"g-space",description:"우주선을 타고 미지의 행성을 탐험하는 협동 게임입니다.",genre:"우주 · 협동",tag:"신규"},
{id:"haunted",name:"The Haunted Hotel",creator:"NightShift",category:"horror",categoryName:"공포",rating:"93%",visits:"280K",word:"HAUNTED",symbol:"♜",cover:"g-haunt",description:"오래된 호텔의 비밀을 찾아보세요. 친구와 함께 퍼즐을 풀며 탈출하세요.",genre:"공포 · 퍼즐",tag:"인기"}
];
const items=[
{id:"cap",name:"Classic Street Cap",icon:"🧢",price:45,type:"모자"},
{id:"crown",name:"Royal Crown",icon:"👑",price:120,type:"액세서리"},
{id:"glasses",name:"Retro Shades",icon:"🕶️",price:35,type:"얼굴"},
{id:"wings",name:"Sky Wings",icon:"🪽",price:180,type:"액세서리"},
{id:"hood",name:"Midnight Hoodie",icon:"🧥",price:90,type:"의상"},
{id:"star",name:"Star Backpack",icon:"🎒",price:75,type:"액세서리"},
{id:"headphones",name:"Neon Headphones",icon:"🎧",price:60,type:"액세서리"},
{id:"halo",name:"Golden Halo",icon:"😇",price:250,type:"액세서리"}
];
let currentRoute="home",activeCategory="all",toastTimer,studio=null,activeGame=null,activeGameEngine=null;
let skin="#f2c8a5",shirt="#536dfe",pants="#27395b";
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)??JSON.stringify(fallback))}catch{return fallback}};
const write=(key,value)=>localStorage.setItem(key,JSON.stringify(value));
const currentUser=()=>read("cararenato_user",null);
const safe=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function notify(message){const t=$("#toast");t.textContent=message;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),2500)}
function updateAccountUI(){
 const u=currentUser(),name=u?.username||"로그인",balance=Number(u?.canato||0);
 $("#topUsername").textContent=name;$("#userInitial").textContent=u?u.username[0].toUpperCase():"?";
 $("#welcomeName").textContent=u?u.username+" 님":"Cararenato";
 $("#welcomeAvatar").textContent=u?u.username[0].toUpperCase():"?";
 $("#profileAvatar").textContent=u?u.username[0].toUpperCase():"?";
 $("#profileName").textContent=u?.username||"Guest";$("#profileHandle").textContent=(u?.username||"guest").toLowerCase();
 $("#avatarPreviewName").textContent=u?.username||"Guest";$("#coinBalance").textContent=balance.toLocaleString();
 if($("#bigBalance"))$("#bigBalance").textContent=balance.toLocaleString()+" Canato";
}
function cardMarkup(g){return '<article class="experience-card" data-game="'+g.id+'"><div class="experience-thumb '+g.cover+'"><span class="game-logo">'+safe(g.word)+'</span><span class="cover-deco">'+g.symbol+'</span></div><div class="experience-meta"><div><strong>'+safe(g.name)+'</strong><small>by '+safe(g.creator)+'</small></div><span class="experience-rating">★ '+g.rating+'</span></div><span class="playing-now">'+g.categoryName+' · 무료 플레이</span></article>'}
function bindGameCards(selector){$$(selector+" .experience-card").forEach(el=>el.addEventListener("click",()=>openExperience(el.dataset.game)))}
function renderExperienceGrid(selector,list){$(selector).innerHTML=list.map(cardMarkup).join("");bindGameCards(selector)}
function renderContinue(){
 const history=read("cararenato_recent",[]),ids=history.length?history:["skybound","cozy","tower","green"];
 const list=ids.map(id=>experiences.find(g=>g.id===id)).filter(Boolean).slice(0,4);
 $("#continueGrid").innerHTML=list.map(g=>'<article class="continue-card" data-game="'+g.id+'"><div class="continue-cover experience-thumb '+g.cover+'"><span class="game-logo">'+safe(g.word)+'</span><span class="cover-deco">'+g.symbol+'</span></div><b>'+safe(g.name)+'</b><small>by '+safe(g.creator)+'</small></article>').join("");
 $$("#continueGrid [data-game]").forEach(el=>el.onclick=()=>openExperience(el.dataset.game));
}
function renderFriends(){
 const local=read("cararenato_friends",[]).map(name=>({name,initial:name[0]?.toUpperCase()||"?"}));const list=[...local,...[{name:"PixelFox",initial:"P"},{name:"MoriMori",initial:"M"},{name:"LumiDev",initial:"L"}]].slice(0,6);
 const html=list.map(f=>'<div class="friend-row"><div class="friend-avatar">'+safe(f.initial)+'</div><div class="friend-data"><b>'+safe(f.name)+'</b><small>Cararenato 플레이어</small></div></div>').join("");
 $("#friendPreview").innerHTML=html||'<p class="muted-text">친구가 없습니다.</p>';$("#friendsPageList").innerHTML=html||'<p class="muted-text">친구가 없습니다.</p>';$("#friendTotal").textContent=local.length+"명";
}
function renderItems(){
 const owned=read("cararenato_items",[]);
 $("#itemGrid").innerHTML=items.map(i=>'<article class="shop-item"><div class="shop-item-art">'+i.icon+'</div><div class="shop-item-info"><b>'+safe(i.name)+'</b><small><span class="canato-coin">C</span> '+i.price+' Canato</small><button class="'+(owned.includes(i.id)?"owned":"")+'" data-buy="'+i.id+'">'+(owned.includes(i.id)?"소유 중":"구매하기")+'</button></div></article>').join("");
 $$("[data-buy]").forEach(b=>b.onclick=()=>buyItem(b.dataset.buy));
}
function buyItem(id){
 const item=items.find(i=>i.id===id),u=currentUser();if(!u){notify("먼저 로그인해 주세요.");accountModal();return}
 const owned=read("cararenato_items",[]);if(owned.includes(id)){notify("이미 보유한 아이템입니다.");return}
 if((u.canato||0)<item.price){notify("Canato가 부족합니다.");return}
 u.canato-=item.price;owned.push(id);write("cararenato_user",u);write("cararenato_items",owned);updateAccountUI();renderItems();renderInventory();notify(item.name+" 구매 완료!");
}
function renderInventory(){
 const owned=read("cararenato_items",[]),list=items.filter(i=>owned.includes(i.id));$("#inventoryGrid").innerHTML=list.map(i=>'<article class="shop-item"><div class="shop-item-art">'+i.icon+'</div><div class="shop-item-info"><b>'+safe(i.name)+'</b><small>'+i.type+'</small></div></article>').join("");
 $("#inventoryEmpty").style.display=list.length?"none":"flex";
}
function goto(route){
 if(!$("#page-"+route)){notify("준비 중인 페이지입니다.");return}
 currentRoute=route;$$(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+route));
 $$(".side-link").forEach(b=>b.classList.toggle("active",b.dataset.route===route));
 $("#sidebar").classList.remove("open");
 if(route==="studio")startStudio();else if(studio){studio.dispose();studio=null}
 if(route==="avatar")applyAvatarColors();if(route==="currency")updateAccountUI();if(route==="inventory")renderInventory();
 window.scrollTo({top:0,behavior:"smooth"});
}
function showModal(html){$("#modalContent").innerHTML=html;$("#modalBackdrop").classList.add("open");$("#modalBackdrop").setAttribute("aria-hidden","false")}
function closeModal(){
 $("#modalBackdrop").classList.remove("open");$("#modalBackdrop").setAttribute("aria-hidden","true");
 if(activeGameEngine){activeGameEngine.stop?.();activeGameEngine=null}
}
async function digest(value){
 if(!globalThis.crypto?.subtle)throw new Error("보안 연결이 필요합니다.");
 const data=new TextEncoder().encode(value),hash=await crypto.subtle.digest("SHA-256",data);
 return [...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
function accountModal(){
 const u=currentUser();
 if(u){
  showModal('<div class="modal-logo">C</div><h2>'+safe(u.username)+'</h2><p>Cararenato 계정</p><div class="detail-stats"><span>플레이어</span><span>◈ '+Number(u.canato||0)+' Canato</span></div><div class="form-actions"><button class="primary-button" id="logoutButton">로그아웃</button><button class="button-subtle" id="closeAccount">닫기</button></div><p class="modal-note">현재 계정은 이 브라우저에 저장되는 미리보기 계정입니다. 실제 서버 인증과 다른 기기 동기화는 아직 연결되지 않았습니다.</p>');
  $("#logoutButton").onclick=()=>{localStorage.removeItem("cararenato_user");updateAccountUI();closeModal();notify("로그아웃했습니다.")};$("#closeAccount").onclick=closeModal;return;
 }
 let mode="login";
 const render=()=>{showModal('<div class="modal-logo">C</div><h2>'+(mode==="login"?"Cararenato 로그인":"Cararenato 가입")+'</h2><p>사용자 이름으로 로그인하거나 새 계정을 만드세요.</p><form class="form-stack" id="accountForm"><label>사용자 이름<input id="accountName" minlength="3" maxlength="20" required autocomplete="username" placeholder="사용자 이름"></label><label>비밀번호<input id="accountPassword" type="password" minlength="8" required autocomplete="'+(mode==="login"?"current-password":"new-password")+'" placeholder="8자 이상"></label><div class="form-actions"><button class="primary-button" type="submit">'+(mode==="login"?"로그인":"회원가입")+'</button><button class="button-subtle" type="button" id="swapMode">'+(mode==="login"?"계정 만들기":"로그인으로")+'</button></div></form><p class="modal-note">Early Access 미리보기 계정입니다. 정보는 현재 브라우저에만 저장되므로 실제 비밀번호를 사용하지 마세요.</p>');$("#swapMode").onclick=()=>{mode=mode==="login"?"signup":"login";render()};$("#accountForm").onsubmit=async e=>{e.preventDefault();const name=$("#accountName").value.trim(),pass=$("#accountPassword").value,key=name.toLowerCase();if(pass.length<8)return notify("비밀번호는 8자 이상이어야 합니다.");let hash;try{hash=await digest(pass)}catch(err){notify(err.message);return}const accounts=read("cararenato_demo_accounts",{});if(mode==="signup"){if(accounts[key])return notify("이미 사용 중인 이름입니다.");const account={username:name,passwordHash:hash,canato:100};accounts[key]=account;write("cararenato_demo_accounts",accounts);write("cararenato_user",account);notify("계정 생성 완료 · 시작 보너스 100 Canato")}else{const found=accounts[key];if(!found||found.passwordHash!==hash)return notify("사용자 이름 또는 비밀번호를 확인하세요.");write("cararenato_user",found);notify("로그인했습니다.")}updateAccountUI();closeModal()}};render();
}
function openExperience(id){
 const g=experiences.find(x=>x.id===id);if(!g)return;activeGame=g;
 const fav=read("cararenato_favorites",[]).includes(id),liked=read("cararenato_likes",{})[id];
 showModal('<div class="game-detail-head"><div class="detail-thumb '+g.cover+'"><span>'+g.symbol+'</span></div><div><div class="eyebrow">'+g.categoryName+' · CARARENATO EXPERIENCE</div><h2>'+safe(g.name)+'</h2><p>by '+safe(g.creator)+'</p><div class="detail-stats"><span>★ '+g.rating+'</span><span>◉ '+g.visits+' visits</span><span>◈ 무료</span></div></div></div><p>'+safe(g.description)+'</p><div class="detail-actions"><button class="primary-button" id="playExperience">▶ 플레이</button><button class="button-subtle" id="favoriteExperience">'+(fav?"★ 즐겨찾기 해제":"☆ 즐겨찾기")+'</button><button class="button-subtle" id="likeExperience">'+(liked===true?"👍 좋아요 취소":"👍 좋아요")+'</button><button class="button-subtle" id="shareExperience">공유</button></div><div class="server-panel"><b>서버</b><p>현재는 로컬 1인 플레이 데모입니다. 공개 서버와 실시간 멀티플레이는 아직 연결되지 않았습니다.</p><div class="server-row"><span>기본 서버</span><small>테스트 월드</small><button id="joinServer">입장</button></div></div><div class="launch-wrap" id="launchWrap" hidden><canvas id="gameCanvas"></canvas><div class="launch-help">WASD 이동 · SPACE 점프 · 마우스 드래그 회전</div><div class="launch-status" id="launchStatus">월드 로딩 중...</div></div><p class="modal-note">경험 썸네일과 통계는 디자인 미리보기용 샘플입니다. 실제 사용자 생성 경험 및 실시간 방문자 수가 아닙니다.</p>');
 $("#playExperience").onclick=()=>launch(g);$("#joinServer").onclick=()=>launch(g);
 $("#favoriteExperience").onclick=()=>{const a=read("cararenato_favorites",[]),at=a.indexOf(id);if(at>=0)a.splice(at,1);else a.push(id);write("cararenato_favorites",a);$("#favoriteExperience").textContent=at>=0?"☆ 즐겨찾기":"★ 즐겨찾기 해제";notify(at>=0?"즐겨찾기를 해제했습니다.":"즐겨찾기에 추가했습니다.")};
 $("#likeExperience").onclick=()=>{const a=read("cararenato_likes",{});a[id]=a[id]===true?false:true;write("cararenato_likes",a);$("#likeExperience").textContent=a[id]?"👍 좋아요 취소":"👍 좋아요";notify(a[id]?"좋아요를 표시했습니다.":"좋아요를 취소했습니다.")};
 $("#shareExperience").onclick=async()=>{try{await navigator.clipboard.writeText(location.href.split("#")[0]+"#game="+id);notify("경험 링크를 복사했습니다.")}catch{notify("주소 복사를 사용할 수 없습니다.")}};
}
async function launch(g){
 const wrap=$("#launchWrap");wrap.hidden=false;$("#launchStatus").textContent="월드 로딩 중...";
 const recent=read("cararenato_recent",[]).filter(x=>x!==g.id);recent.unshift(g.id);write("cararenato_recent",recent.slice(0,4));renderContinue();
 try{const module=await import("./game-engine.js");activeGameEngine=await module.startWorld($("#gameCanvas"),g);$("#launchStatus").textContent="플레이 중 · 로컬 테스트"}catch(e){console.error(e);$("#launchStatus").textContent="3D 월드 로딩 실패";notify("3D 월드를 불러오지 못했습니다.")};
}
function search(term){
 const q=term.trim().toLowerCase();if(!q){goto("home");return}
 goto("discover");const found=experiences.filter(g=>(g.name+" "+g.creator+" "+g.categoryName).toLowerCase().includes(q));renderExperienceGrid("#discoverGrid",found);
 if(!found.length)$("#discoverGrid").innerHTML='<div class="empty-state"><h3>검색 결과가 없습니다.</h3><p>다른 검색어를 입력해 보세요.</p></div>';
}
function sortDiscover(){
 let list=[...experiences];if($("#discoverSort").value==="rating")list.sort((a,b)=>parseInt(b.rating)-parseInt(a.rating));if($("#discoverSort").value==="new")list.reverse();
 if(activeCategory!=="all")list=list.filter(g=>g.category===activeCategory);renderExperienceGrid("#discoverGrid",list);
}
function bindCategories(selector){$(selector).addEventListener("click",e=>{const b=e.target.closest("[data-category]");if(!b)return;activeCategory=b.dataset.category;$(selector).querySelectorAll("button").forEach(x=>x.classList.toggle("chosen",x===b));if(selector==="#homeCategories"){const list=activeCategory==="all"?experiences:experiences.filter(g=>g.category===activeCategory);renderExperienceGrid("#recommendedGrid",list)}else sortDiscover()})}
function applyAvatarColors(){
 const v=read("cararenato_avatar",{skin,shirt,pants});skin=v.skin;shirt=v.shirt;pants=v.pants;
 $(".avatar-head").style.background=skin;$$(".avatar-arm").forEach(x=>x.style.background=skin);$(".avatar-torso").style.background=shirt;$$(".avatar-leg").forEach(x=>x.style.background=pants);
}
function setupAvatar(){
 const bind=(selector,field)=>$(selector).addEventListener("click",e=>{const b=e.target.closest("[data-color]");if(!b)return;const color=b.dataset.color;if(field==="skin")skin=color;if(field==="shirt")shirt=color;if(field==="pants")pants=color;$(selector).querySelectorAll("button").forEach(x=>x.classList.toggle("selected",x===b));applyAvatarColors()});
 bind("#skinSwatches","skin");bind("#shirtSwatches","shirt");bind("#pantsSwatches","pants");
 $("#saveAvatar").onclick=()=>{if(!currentUser()){accountModal();notify("로그인 후 아바타를 저장해 주세요.");return}write("cararenato_avatar",{skin,shirt,pants});notify("아바타 프리셋을 저장했습니다.")};
}
function setupFriends(){
 $("#addFriend").onclick=()=>{if(!currentUser()){accountModal();return}showModal('<h2>친구 추가</h2><p>친구의 Cararenato 사용자 이름을 입력하세요.</p><form class="form-stack" id="friendForm"><label>사용자 이름<input id="friendName" required minlength="3" maxlength="20"></label><button class="primary-button">추가</button></form><p class="modal-note">현재는 이 브라우저의 로컬 친구 목록만 변경됩니다.</p>');$("#friendForm").onsubmit=e=>{e.preventDefault();const name=$("#friendName").value.trim();if(name.toLowerCase()===currentUser().username.toLowerCase())return notify("자기 자신은 추가할 수 없습니다.");const list=read("cararenato_friends",[]);if(list.some(n=>n.toLowerCase()===name.toLowerCase()))return notify("이미 친구 목록에 있습니다.");list.push(name);write("cararenato_friends",list);closeModal();renderFriends();notify(name+" 님을 친구 목록에 추가했습니다.")}};
 $("#createGroup").onclick=()=>notify("그룹 생성은 서버 기능을 연결한 뒤 활성화됩니다.");$("#editProfile").onclick=accountModal;
}
function downloadJSON(data,name){const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function renderProjects(){
 const p=read("cararenato_projects",[]);$("#publishedCount").textContent=p.length;
 $("#projectList").innerHTML=p.length?p.slice(0,6).map(x=>'<p>▣ '+safe(x.name)+' · '+x.objects+'개 오브젝트 · '+new Date(x.savedAt).toLocaleDateString("ko-KR")+'</p>').join(""):"<p>저장된 프로젝트가 없습니다. Studio에서 새 월드를 만들어 보세요.</p>";
}
function renderObjectTree(items){
 $("#objectCount").textContent=items.length+"개 오브젝트";
 $("#objectTree").innerHTML=items.map(x=>'<button class="tree-item '+(x.selected?"selected":"")+'" data-select-object="'+x.id+'">▰ '+safe(x.name)+'</button>').join("");
 $$("[data-select-object]").forEach(b=>b.onclick=()=>studio?.selectObject(b.dataset.selectObject));
}
function renderProperties(item){
 const root=$("#selectedProperties");if(!item){root.innerHTML="<p>오브젝트를 선택하면 속성이 표시됩니다.</p>";return}
 root.innerHTML='<div class="property-section">기본</div><label class="property-field">이름<input id="propName" value="'+safe(item.name)+'"></label><label class="property-field">색상<input id="propColor" type="color" value="'+item.color+'"></label><div class="property-section">위치</div>'+["x","y","z"].map(k=>'<label class="property-field">'+k.toUpperCase()+'<input type="number" step=".5" id="pos'+k+'" value="'+item.position[k]+'"></label>').join("")+'<div class="property-section">크기</div>'+["x","y","z"].map(k=>'<label class="property-field">'+k.toUpperCase()+'<input type="number" min=".1" step=".5" id="scale'+k+'" value="'+item.scale[k]+'"></label>').join("")+'<button class="property-delete" id="deleteObject">오브젝트 삭제</button>';
 $("#propName").onchange=e=>studio.updateSelected({name:e.target.value});$("#propColor").onchange=e=>studio.updateSelected({color:e.target.value});
 ["x","y","z"].forEach(k=>{$("#pos"+k).onchange=e=>studio.updateSelected({position:{[k]:Number(e.target.value)}});$("#scale"+k).onchange=e=>studio.updateSelected({scale:{[k]:Math.max(.1,Number(e.target.value))}})});
 $("#deleteObject").onclick=()=>studio.deleteSelected();
}
async function startStudio(){
 if(studio)return;
 try{const module=await import("./studio-engine.js");studio=await module.createStudio($("#studioCanvas"),{onSelection:renderProperties,onTree:renderObjectTree,onStatus:text=>$("#studioStatus").textContent=text})}
 catch(e){console.error(e);notify("Studio 3D 편집기를 불러오지 못했습니다.")}
}
function setupStudio(){
 $("#page-studio").querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>studio?.addObject(b.dataset.add));
 $$("[data-transform]").forEach(b=>b.onclick=()=>{if(!studio)return;$$("[data-transform]").forEach(x=>x.classList.toggle("active",x===b));studio.setMode(b.dataset.transform)});
 $("#studioSave").onclick=()=>{if(!studio)return;const data=studio.serialize();write("cararenato_studio_draft",data);$("#studioStatus").textContent="저장 완료";notify("월드를 이 브라우저에 저장했습니다.")};
 $("#studioExport").onclick=()=>{if(studio)downloadJSON(studio.serialize(),"cararenato-world.json")};
 $("#studioPublish").onclick=()=>{if(!studio)return;const data=studio.serialize(),projects=read("cararenato_projects",[]);write("cararenato_studio_draft",data);projects.unshift({name:data.name||"My First World",savedAt:new Date().toISOString(),objects:data.objects.length});write("cararenato_projects",projects);renderProjects();notify("초안을 저장했습니다. 공개 게시에는 서버 연결이 필요합니다.")};
 $("#studioUndo").onclick=()=>studio?.undo();$("#studioRedo").onclick=()=>studio?.redo();
}
function setupNavigation(){
 $$("[data-route]").forEach(b=>b.addEventListener("click",()=>goto(b.dataset.route)));
 $("#mobileMenu").onclick=()=>$("#sidebar").classList.toggle("open");$("#accountButton").onclick=accountModal;$("#walletButton").onclick=()=>goto("currency");
 $("#modalClose").onclick=closeModal;$("#modalBackdrop").addEventListener("click",e=>{if(e.target===$("#modalBackdrop"))closeModal()});
 $("#searchInput").addEventListener("input",e=>{if(e.target.value.trim().length>=2)search(e.target.value)});
 $("#searchInput").addEventListener("keydown",e=>{if(e.key==="Enter")search(e.target.value)});
 $("#discoverSort").onchange=sortDiscover;
 document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();$("#searchInput").focus()}if(e.key==="Escape")closeModal()});
}
function boot(){
 renderContinue();renderExperienceGrid("#recommendedGrid",experiences.slice(0,8));renderExperienceGrid("#trendingGrid",[...experiences].reverse().slice(0,4));renderExperienceGrid("#discoverGrid",experiences);renderExperienceGrid("#chartsGrid",experiences);
 renderItems();renderInventory();renderFriends();renderProjects();updateAccountUI();setupNavigation();bindCategories("#homeCategories");bindCategories("#discoverCategories");setupAvatar();setupFriends();setupStudio();
 window.addEventListener("beforeunload",()=>studio?.dispose());
 const target=location.hash.match(/game=([a-z0-9-]+)/i);if(target){const g=experiences.find(x=>x.id===target[1]);if(g)openExperience(g.id)}
}
boot();