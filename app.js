(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const sidebar=$("#sidebar"),menu=$("#mobileMenu"),search=$("#globalSearch"),toast=$("#toast");let toastTimer;
function notify(msg){toast.textContent=msg;toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("show"),2600)}
menu?.addEventListener("click",()=>sidebar?.classList.toggle("open"));
document.addEventListener("click",e=>{if(innerWidth<=800&&sidebar?.classList.contains("open")&&!sidebar.contains(e.target)&&!menu?.contains(e.target))sidebar.classList.remove("open")});
search?.addEventListener("input",()=>{const q=search.value.trim().toLowerCase();$$(".game-card,.video-card,.live-card,.creator-profile").forEach(c=>c.hidden=q&&!c.textContent.toLowerCase().includes(q))});
search?.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();search.focus()}if(e.key==="Escape"){search.value="";search.dispatchEvent(new Event("input"))}});
$$(".side-link[href^='#']").forEach(a=>a.addEventListener("click",()=>{sidebar?.classList.remove("open");$$(".side-link").forEach(x=>x.classList.toggle("active",x===a))}));
$$("[data-follow]").forEach(btn=>btn.addEventListener("click",()=>{const on=btn.classList.toggle("following");btn.textContent=on?"팔로잉":"팔로우";notify(on?btn.dataset.follow+" 님을 팔로우했습니다. (미리보기)":"팔로우를 취소했습니다. (미리보기)")}));
const uploadModal=$("#uploadModal"),donateModal=$("#donateModal");
function showModal(m){m.hidden=false;document.body.style.overflow="hidden"}function closeModal(m){m.hidden=true;document.body.style.overflow=""}
$("#openUpload")?.addEventListener("click",()=>showModal(uploadModal));
$("#donateDemo")?.addEventListener("click",()=>showModal(donateModal));
$$("[data-close]").forEach(b=>b.addEventListener("click",()=>closeModal(b.closest(".modal-backdrop"))));
[uploadModal,donateModal].forEach(m=>m?.addEventListener("click",e=>{if(e.target===m)closeModal(m)}));
$("#startLive")?.addEventListener("click",()=>notify("라이브 송출 서버가 아직 연결되지 않았습니다. 실제 방송 기능은 스트리밍 서버 연동 후 제공됩니다."));
$("#videoFile")?.addEventListener("change",e=>{const file=e.target.files[0],video=$("#videoPreview");if(!file)return;if(!file.type.startsWith("video/")){notify("동영상 파일을 선택해 주세요.");return}video.src=URL.createObjectURL(file);video.hidden=false;notify("영상 미리보기를 준비했습니다.")});
$("#submitVideo")?.addEventListener("click",()=>{const file=$("#videoFile")?.files[0],title=$("#videoTitle")?.value.trim();if(!file){notify("먼저 영상 파일을 선택해 주세요.");return}if(!title){notify("영상 제목을 입력해 주세요.");return}notify("미리보기 완료. 실제 공개 업로드는 서버 저장소 연결이 필요합니다.")});
$("#sendDonate")?.addEventListener("click",()=>notify("후원 결제/잔액 서버가 아직 연결되지 않았습니다. Robux는 외부 사이트에서 직접 전송할 수 없습니다."));
$$(".asset-upload input").forEach(input=>input.addEventListener("change",()=>{const file=input.files[0];if(!file)return;const size=Number(input.dataset.size),img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{if(img.naturalWidth!==size||img.naturalHeight!==size){notify("이미지는 정확히 "+size+" × "+size+" px 이어야 합니다.");URL.revokeObjectURL(url);input.value="";return}const preview=$("#"+input.dataset.preview);preview.innerHTML="";const node=document.createElement("img");node.src=url;preview.append(node);notify("규격 확인 완료: "+size+" × "+size+" px")};img.onerror=()=>{notify("이미지를 읽을 수 없습니다.");URL.revokeObjectURL(url)};img.src=url}));
document.addEventListener("keydown",e=>{if(e.key==="Escape"){$$(".modal-backdrop:not([hidden])").forEach(closeModal)}});
})();