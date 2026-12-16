const $=s=>document.querySelector(s);
let mode="login";
const tokenKey="cararenato-session-token",apiKey="cararenato-api-url";
const saved=localStorage.getItem(apiKey)||"";
$("#apiUrl").value=saved;
function api(){return ($("#apiUrl").value.trim()||localStorage.getItem(apiKey)||"").replace(/\/$/,"")}
function message(t,error=false){$("#message").textContent=t;$("#message").className="message"+(error?" error":"")}
function update(){const signup=mode==="signup";$("#heading").textContent=signup?"회원가입":"로그인";$("#submit").textContent=signup?"계정 만들기":"로그인";$("#password").autocomplete=signup?"new-password":"current-password";$("#switch").textContent=signup?"이미 계정이 있으신가요? 로그인":"계정이 없으신가요? 회원가입"}
function bytesToHex(buffer){return Array.from(new Uint8Array(buffer),b=>b.toString(16).padStart(2,"0")).join("")}
async function hashPassword(password,saltHex){
 const salt=Uint8Array.from(saltHex.match(/.{2}/g),x=>parseInt(x,16));
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);
 const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt,iterations:180000,hash:"SHA-256"},key,256);
 return bytesToHex(bits);
}
function localAccounts(){try{return JSON.parse(localStorage.getItem("cararenato-local-accounts")||"{}")}catch{return {}}}
function saveLocalAccounts(accounts){localStorage.setItem("cararenato-local-accounts",JSON.stringify(accounts))}
function beginLocalSession(username){
 localStorage.setItem("cararenato-preview-user",username);
 localStorage.setItem("cara-user",JSON.stringify(username));
 localStorage.removeItem(tokenKey);
 localStorage.setItem("cararenato-account-mode","local");
}
async function localAuth(username,password){
 const accounts=localAccounts(),key=username.toLowerCase();
 if(mode==="signup"){
  if(accounts[key])throw new Error("이미 사용 중인 사용자 이름입니다.");
  const salt=bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
  accounts[key]={username,salt,hash:await hashPassword(password,salt),createdAt:new Date().toISOString()};
  saveLocalAccounts(accounts);
 }else{
  const record=accounts[key];
  if(!record)throw new Error("계정을 찾을 수 없습니다. 먼저 회원가입해 주세요.");
  const candidate=await hashPassword(password,record.salt);
  if(candidate!==record.hash)throw new Error("사용자 이름 또는 비밀번호가 올바르지 않습니다.");
  username=record.username;
 }
 beginLocalSession(username);
 return username;
}
$("#switch").onclick=()=>{mode=mode==="login"?"signup":"login";message("");update()};
$("#checkApi").onclick=async()=>{
 const out=$("#health"),base=api();
 if(!base){out.textContent="브라우저 단독 모드 · 계정은 이 브라우저에만 저장됩니다.";out.className="message";return}
 out.textContent="서버 확인 중…";
 try{const r=await fetch(base+"/api/health");const d=await r.json();if(!r.ok)throw new Error(d.error||"API 오류");out.textContent="API 연결됨 · D1 "+(d.databaseConfigured?"연결":"미연결")+" · JWT_SECRET "+(d.secretConfigured?"설정됨":"미설정");out.className="message"+(d.databaseConfigured&&d.secretConfigured?"":" error")}
 catch(e){out.textContent="연결 실패: "+e.message;out.className="message error"}
};
$("#saveApi").onclick=()=>{
 const value=$("#apiUrl").value.trim();
 if(!value){localStorage.removeItem(apiKey);$("#apiUrl").value="";$("#health").textContent="브라우저 단독 모드로 전환했습니다.";$("#health").className="message";message("이 브라우저에 저장되는 계정 모드입니다.");return}
 if(!/^https:\/\//.test(value))return message("https://로 시작하는 Worker API 주소를 입력해 주세요.",true);
 localStorage.setItem(apiKey,value);$("#apiUrl").value=value;message("API 주소를 저장했습니다.");
};
$("#accountForm").onsubmit=async e=>{
 e.preventDefault();
 let username=$("#username").value.trim(),password=$("#password").value;
 if(!/^[A-Za-z0-9_]{3,20}$/.test(username))return message("사용자 이름은 영문·숫자·밑줄 3~20자여야 합니다.",true);
 if(password.length<10||password.length>128)return message("비밀번호는 10~128자여야 합니다.",true);
 const btn=$("#submit");btn.disabled=true;btn.textContent="확인 중…";
 try{
  const base=api();
  if(base){
   const r=await fetch(base+"/api/auth/"+mode,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username,password})});
   const data=await r.json();if(!r.ok)throw new Error(data.error||"요청에 실패했습니다.");
   localStorage.setItem(tokenKey,data.token);localStorage.setItem("cararenato-preview-user",data.user.username);localStorage.setItem("cara-user",JSON.stringify(data.user.username));localStorage.removeItem("cararenato-account-mode");
   message((mode==="signup"?"계정 생성 완료: ":"로그인 완료: ")+data.user.username);
  }else{
   const name=await localAuth(username,password);
   message((mode==="signup"?"이 브라우저에 계정을 만들었습니다: ":"로그인 완료: ")+name+" · 브라우저 단독 모드");
  }
  $("#password").value="";
  setTimeout(()=>location.href="./portal.html",650);
 }catch(err){message(err.message==="Failed to fetch"?"서버에 연결할 수 없습니다. 서버 주소를 확인하거나 주소를 비워 브라우저 단독 모드를 사용하세요.":err.message,true)}
 finally{btn.disabled=false;update()}
};
update();
if(!saved)$("#health").textContent="브라우저 단독 모드 · 계정은 이 브라우저에만 저장됩니다.";
