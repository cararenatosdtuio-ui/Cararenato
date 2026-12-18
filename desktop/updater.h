// Per-user installer and same-origin update transport. No elevation or shell scripts.
#include <winhttp.h>
#include <bcrypt.h>
#include <winver.h>
#include "release.h"
#define RELEASE_HOST L"cararenato-worlds.bracedpenny128.chatgpt.site"
#ifdef STUDIO
#define RELEASE_MANIFEST L"/studio-release.txt"
#define RELEASE_EXE L"/Cararenato-Studio.exe"
#define STAGE_NAME L"studio-update.exe"
#define LOCK_NAME L"Local\\CararenatoStudioBootstrap"
#else
#define RELEASE_MANIFEST L"/windows-release.txt"
#define RELEASE_EXE L"/Cararenato-Windows.exe"
#define STAGE_NAME L"windows-update.exe"
#define LOCK_NAME L"Local\\CararenatoAppBootstrap"
#endif
#define LIMIT (32*1024*1024)
static int fileRelease(const WCHAR *path){
 DWORD ignored=0,n=GetFileVersionInfoSizeW(path,&ignored);
 if(!n||n>65536)return 0;
 BYTE *data=malloc(n); VS_FIXEDFILEINFO *v=NULL;UINT len=0;int result=0;
 if(data&&GetFileVersionInfoW(path,0,n,data)&&VerQueryValueW(data,L"\\",(void**)&v,&len)&&len>=sizeof(*v)&&v->dwSignature==0xfeef04bd)
   result=HIWORD(v->dwFileVersionMS)*100+LOWORD(v->dwFileVersionMS);
 free(data);return result;
}
static int launchInstalled(const WCHAR *exe,const WCHAR *tail,int skip){
 WCHAR line[8192]; STARTUPINFOW si={sizeof(si)}; PROCESS_INFORMATION pi={0};
 if(swprintf(line,8192,L"\"%ls\" %ls %ls",exe,skip?L"--cara-skip-update":L"",tail?tail:L"")<0)return 0;
 if(!CreateProcessW(exe,line,NULL,NULL,FALSE,0,NULL,dir,&si,&pi))return 0;
 CloseHandle(pi.hThread);CloseHandle(pi.hProcess);return 1;
}
static const WCHAR *commandTail(void){
 const WCHAR *p=GetCommandLineW();if(*p==L'"'){p++;while(*p&&*p!=L'"')p++;if(*p)p++;}else while(*p&&*p!=L' '&&*p!=L'\t')p++;
 while(*p==L' '||*p==L'\t')p++;return p;
}
static void makeShortcut(int folder){
 WCHAR path[MAX_PATH];IShellLinkW *l=NULL;IPersistFile *f=NULL;
 if(FAILED(SHGetFolderPathW(NULL,folder,NULL,SHGFP_TYPE_CURRENT,path)))return;
 if(wcslen(path)+wcslen(TITLE)+6>=MAX_PATH)return;
 wcscat(path,L"\\" TITLE L".lnk");
 if(SUCCEEDED(CoCreateInstance(&CLSID_ShellLink,NULL,CLSCTX_INPROC_SERVER,&IID_IShellLinkW,(void**)&l))){
  l->lpVtbl->SetPath(l,dest);l->lpVtbl->SetWorkingDirectory(l,dir);l->lpVtbl->SetIconLocation(l,dest,0);l->lpVtbl->SetDescription(l,TITLE);
  if(SUCCEEDED(l->lpVtbl->QueryInterface(l,&IID_IPersistFile,(void**)&f))){f->lpVtbl->Save(f,path,TRUE);f->lpVtbl->Release(f);}
  l->lpVtbl->Release(l);
 }
}
static void registerInstalled(void){
 WCHAR args[1024];
 if(SUCCEEDED(CoInitializeEx(NULL,COINIT_APARTMENTTHREADED))){makeShortcut(CSIDL_PROGRAMS);makeShortcut(CSIDL_DESKTOPDIRECTORY);CoUninitialize();}
#ifdef STUDIO
 reg(L"Software\\Classes\\cararenato-studio",NULL,L"URL:Cararenato Studio");
 reg(L"Software\\Classes\\cararenato-studio",L"URL Protocol",L"");
 swprintf(args,1024,L"\"%ls\" \"%%1\"",dest);
 reg(L"Software\\Classes\\cararenato-studio\\shell\\open\\command",NULL,args);
#endif
 swprintf(args,1024,L"\"%ls\" /remove",dest);
 reg(L"Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\" TITLE,L"DisplayName",TITLE);
 reg(L"Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\" TITLE,L"DisplayVersion",CARA_VERSION);
 reg(L"Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\" TITLE,L"DisplayIcon",dest);
 reg(L"Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\" TITLE,L"UninstallString",args);
}
static HINTERNET request(HINTERNET connection,const WCHAR *path){
 HINTERNET req=WinHttpOpenRequest(connection,L"GET",path,NULL,WINHTTP_NO_REFERER,WINHTTP_DEFAULT_ACCEPT_TYPES,WINHTTP_FLAG_SECURE|WINHTTP_FLAG_REFRESH);
 DWORD policy=WINHTTP_OPTION_REDIRECT_POLICY_NEVER,status=0,len=sizeof(status);
 if(!req)return NULL;
 if(!WinHttpSetOption(req,WINHTTP_OPTION_REDIRECT_POLICY,&policy,sizeof(policy))||
    !WinHttpSendRequest(req,WINHTTP_NO_ADDITIONAL_HEADERS,0,WINHTTP_NO_REQUEST_DATA,0,0,0)||
    !WinHttpReceiveResponse(req,NULL)||
    !WinHttpQueryHeaders(req,WINHTTP_QUERY_STATUS_CODE|WINHTTP_QUERY_FLAG_NUMBER,NULL,&status,&len,NULL)||status!=200){
  WinHttpCloseHandle(req);return NULL;
 }
 return req;
}
static int downloadRelease(const WCHAR *stage){
 HINTERNET session=NULL,connection=NULL,req=NULL;
 HANDLE file=INVALID_HANDLE_VALUE;
 BCRYPT_ALG_HANDLE alg=NULL;BCRYPT_HASH_HANDLE sha=NULL;
 char manifest[160]={0},expected[65]={0};DWORD got=0,used=0,total=0,written=0,n=0;
 BYTE data[32768],digest[32];char hex[65];WCHAR path[160];unsigned rev=0,size=0;int ok=0;
 session=WinHttpOpen(L"Cararenato Updater/1.1",WINHTTP_ACCESS_TYPE_DEFAULT_PROXY,WINHTTP_NO_PROXY_NAME,WINHTTP_NO_PROXY_BYPASS,0);
 if(!session)goto done;
 WinHttpSetTimeouts(session,2000,2000,3000,3000);
 connection=WinHttpConnect(session,RELEASE_HOST,INTERNET_DEFAULT_HTTPS_PORT,0);
 if(!connection)goto done;
 req=request(connection,RELEASE_MANIFEST);if(!req)goto done;
 while(used<sizeof(manifest)-1){
  if(!WinHttpReadData(req,manifest+used,sizeof(manifest)-1-used,&got))goto done;
  if(!got)break;used+=got;
 }
 if(used==sizeof(manifest)-1||sscanf(manifest,"%u %u %64[0-9a-f]",&rev,&size,expected)!=3||strlen(expected)!=64||rev<=CARA_RELEASE||size<4096||size>LIMIT)goto done;
 WinHttpCloseHandle(req);req=NULL;
 swprintf(path,160,RELEASE_EXE L"?release=%u",rev);
 req=request(connection,path);if(!req)goto done;
 if(BCryptOpenAlgorithmProvider(&alg,BCRYPT_SHA256_ALGORITHM,NULL,0)<0||BCryptCreateHash(alg,&sha,NULL,0,NULL,0,0)<0)goto done;
 file=CreateFileW(stage,GENERIC_WRITE,0,NULL,CREATE_ALWAYS,FILE_ATTRIBUTE_NORMAL,NULL);
 if(file==INVALID_HANDLE_VALUE)goto done;
 ULONGLONG deadline=GetTickCount64()+20000;
 for(;;){
  if(GetTickCount64()>deadline||!WinHttpReadData(req,data,sizeof(data),&n))goto done;
  if(!n)break;
  if(n>size-total||!WriteFile(file,data,n,&written,NULL)||written!=n||BCryptHashData(sha,data,n,0)<0)goto done;
  total+=n;
 }
 if(total!=size||BCryptFinishHash(sha,digest,sizeof(digest),0)<0||!FlushFileBuffers(file))goto done;
 for(int i=0;i<32;i++)sprintf(hex+2*i,"%02x",digest[i]);
 CloseHandle(file);file=INVALID_HANDLE_VALUE;
 if(strcmp(hex,expected)||fileRelease(stage)!=(int)rev)goto done;
 ok=1;
done:
 if(file!=INVALID_HANDLE_VALUE)CloseHandle(file);
 if(sha)BCryptDestroyHash(sha);if(alg)BCryptCloseAlgorithmProvider(alg,0);
 if(req)WinHttpCloseHandle(req);if(connection)WinHttpCloseHandle(connection);if(session)WinHttpCloseHandle(session);
 if(!ok)DeleteFileW(stage);
 return ok;
}
static int replaceInstalled(const WCHAR *source){
 WCHAR tmp[MAX_PATH];if(!GetTempFileNameW(dir,L"ca",0,tmp))return 0;
 int ok=CopyFileW(source,tmp,FALSE)&&MoveFileExW(tmp,dest,MOVEFILE_REPLACE_EXISTING|MOVEFILE_WRITE_THROUGH);
 if(!ok)DeleteFileW(tmp);return ok;
}
// Return -1 to open the current app, or a process exit code.
static int bootstrap(const WCHAR *src){
 WCHAR stage[MAX_PATH];swprintf(stage,MAX_PATH,L"%ls\\" STAGE_NAME,dir);
 const WCHAR *tail=commandTail();
 int argc=0;LPWSTR *argv=CommandLineToArgvW(GetCommandLineW(),&argc);
 if(argv&&argc>=3&&!wcscmp(argv[1],L"--cara-apply")&&!_wcsicmp(src,stage)){
  DWORD pid=wcstoul(argv[2],NULL,10);
  HANDLE old=OpenProcess(SYNCHRONIZE,FALSE,pid);
  if(old){WaitForSingleObject(old,15000);CloseHandle(old);}
  // Consume the two internal arguments; keep the original launch/deep link.
  const WCHAR *rest=tail;
  for(int i=0;i<2;i++){while(*rest&&*rest!=L' ')rest++;while(*rest==L' ')rest++;}
  HANDLE lock=CreateMutexW(NULL,FALSE,LOCK_NAME);
  if(lock){DWORD state=WaitForSingleObject(lock,15000);if(state==WAIT_OBJECT_0||state==WAIT_ABANDONED){
    if(fileRelease(src)>fileRelease(dest))replaceInstalled(src);
    ReleaseMutex(lock);
  }CloseHandle(lock);}
  int launched=launchInstalled(dest,rest,1);LocalFree(argv);return launched?0:1;
 }
 int skip=argv&&argc>=2&&!wcscmp(argv[1],L"--cara-skip-update");
 if(argv)LocalFree(argv);
 HANDLE lock=CreateMutexW(NULL,FALSE,LOCK_NAME);
 if(!lock)return -1;
 DWORD state=WaitForSingleObject(lock,15000);
 if(state!=WAIT_OBJECT_0&&state!=WAIT_ABANDONED){CloseHandle(lock);return -1;}
 int installed=!_wcsicmp(src,dest),result=-1;
 if(!installed){
  if(fileRelease(dest)<CARA_RELEASE&&!replaceInstalled(src)){
   MessageBoxW(NULL,L"새 버전 설치에 실패했습니다. 기존 앱을 종료하고 다시 실행하세요.",TITLE,MB_ICONERROR);result=1;goto finish;
  }
  registerInstalled();result=launchInstalled(dest,tail,0)?0:1;goto finish;
 }
 registerInstalled();
 if(!skip&&downloadRelease(stage)){
  WCHAR args[8192];
  if(swprintf(args,8192,L"--cara-apply %lu %ls",(unsigned long)GetCurrentProcessId(),tail)>=0&&launchInstalled(stage,args,0))result=0;
 }
 if(result==-1)DeleteFileW(stage);
finish:
 ReleaseMutex(lock);CloseHandle(lock);return result;
}
