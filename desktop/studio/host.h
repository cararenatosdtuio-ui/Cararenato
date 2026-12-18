// Included by the existing per-user Windows installer.
#include <WebView2.h>
#include <shlwapi.h>
static HWND frame;
static ICoreWebView2Controller *controller;
static WCHAR documentPath[4096+1];
static void failure(void){
 MessageBoxW(frame,TITLE L" 실행 실패. Microsoft Edge WebView2 Runtime 및 저장 폴더를 확인하세요.",TITLE,MB_ICONERROR);
 PostQuitMessage(1);
}
static void resizeStudio(void){
 RECT r; GetClientRect(frame,&r);
 if(controller)controller->lpVtbl->put_Bounds(controller,r);
}
#ifdef ONLINE
#define HOMEURL L"https://cararenato-worlds.bracedpenny128.chatgpt.site/"
static const WCHAR *sections[]={L"home",L"games",L"avatar",L"friends",L"messages",L"groups",L"moments",L"downloads"};
static void navigateApp(int action){
 if(!controller)return;
 ICoreWebView2 *web=NULL;
 if(FAILED(controller->lpVtbl->get_CoreWebView2(controller,&web)))return;
 if(action==9)web->lpVtbl->Reload(web);
 else if(action>=1&&action<=8){
 WCHAR link[512];
 swprintf(link,512,HOMEURL L"?app=windows&view=%d&visit=%lu#%ls",action,GetTickCount(),sections[action-1]);
 web->lpVtbl->Navigate(web,link);
 }
 web->lpVtbl->Release(web);
}
#endif
static LRESULT CALLBACK studioProc(HWND win,UINT msg,WPARAM k,LPARAM l){
#ifdef ONLINE
 if(msg==WM_COMMAND){navigateApp(LOWORD(k));return 0;}
#endif
 if(msg==WM_SIZE)resizeStudio();
 if(msg==WM_SETFOCUS&&controller)controller->lpVtbl->MoveFocus(controller,COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC);
 if(msg==WM_DESTROY){if(controller)controller->lpVtbl->Close(controller);PostQuitMessage(0);return 0;}
 return DefWindowProcW(win,msg,k,l);
}
#define HANDLER(T,fn,iid) \
static HRESULT STDMETHODCALLTYPE fn##Query(T *p,REFIID id,void **out){ \
 if(!out)return E_POINTER;*out=NULL;static const IID match=iid; \
 if(!IsEqualIID(id,&IID_IUnknown)&&!IsEqualIID(id,&match))return E_NOINTERFACE;*out=p;return S_OK;} \
static ULONG STDMETHODCALLTYPE fn##Ref(T *p){return 1;} \
static T##Vtbl fn##Table={fn##Query,fn##Ref,fn##Ref,fn};static T fn##Handler={&fn##Table}
#ifdef ONLINE
static HRESULT STDMETHODCALLTYPE navigating(ICoreWebView2NavigationStartingEventHandler *self,ICoreWebView2 *web,ICoreWebView2NavigationStartingEventArgs *args){
 LPWSTR uri=NULL;
 if(FAILED(args->lpVtbl->get_Uri(args,&uri))||!uri||_wcsnicmp(uri,HOMEURL,wcslen(HOMEURL))!=0)args->lpVtbl->put_Cancel(args,TRUE);
 CoTaskMemFree(uri);return S_OK;
}
#define NAVID {0x9adbe429,0xf36d,0x432b,{0x9d,0xdc,0xf8,0x88,0x1f,0xbd,0x76,0xe3}}
HANDLER(ICoreWebView2NavigationStartingEventHandler,navigating,NAVID);
#endif
static HRESULT STDMETHODCALLTYPE opened(ICoreWebView2CreateCoreWebView2ControllerCompletedHandler *self,HRESULT hr,ICoreWebView2Controller *c){
 if(FAILED(hr)||!c){failure();return S_OK;}
 controller=c;c->lpVtbl->AddRef(c);resizeStudio();
 ICoreWebView2 *web=NULL;
 if(FAILED(c->lpVtbl->get_CoreWebView2(c,&web))){failure();return S_OK;}
#ifdef ONLINE
 EventRegistrationToken token;
 if(FAILED(web->lpVtbl->add_NavigationStarting(web,&navigatingHandler,&token))){web->lpVtbl->Release(web);failure();return S_OK;}
#endif
 c->lpVtbl->put_IsVisible(c,TRUE);
 if(FAILED(web->lpVtbl->Navigate(web,documentPath)))failure();
 web->lpVtbl->Release(web);return S_OK;
}
#define CTLID {0x6c4819f3,0xc9b7,0x4260,{0x81,0x27,0xc9,0xf5,0xbd,0xe7,0xf6,0x8c}}
HANDLER(ICoreWebView2CreateCoreWebView2ControllerCompletedHandler,opened,CTLID);
static HRESULT STDMETHODCALLTYPE ready(ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler *self,HRESULT hr,ICoreWebView2Environment *envp){
 if(FAILED(hr)||!envp||FAILED(envp->lpVtbl->CreateCoreWebView2Controller(envp,frame,&openedHandler)))failure();
 return S_OK;
}
#define ENVID {0x4e8a3389,0xc9d8,0x4bd2,{0xb6,0xb5,0x12,0x4f,0xee,0x6c,0xc1,0x4d}}
HANDLER(ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler,ready,ENVID);
static int extract(HINSTANCE inst,int id,LPCWSTR path){
 HRSRC resource=FindResourceW(inst,MAKEINTRESOURCEW(id),RT_RCDATA);
 if(!resource)return 0;
 DWORD size=SizeofResource(inst,resource),written=0;
 void *bytes=LockResource(LoadResource(inst,resource));
 if(!bytes)return 0;
 WCHAR temp[MAX_PATH];if(!GetTempFileNameW(dir,L"cs",0,temp))return 0;
 HANDLE file=CreateFileW(temp,GENERIC_WRITE,0,NULL,CREATE_ALWAYS,FILE_ATTRIBUTE_NORMAL,NULL);
 if(file==INVALID_HANDLE_VALUE)return 0;
 BOOL ok=WriteFile(file,bytes,size,&written,NULL);CloseHandle(file);
 if(ok&&written==size&&MoveFileExW(temp,path,MOVEFILE_REPLACE_EXISTING))return 1;
 DeleteFileW(temp);return 0;
}
static int studioMain(HINSTANCE inst){
 if(FAILED(CoInitializeEx(NULL,COINIT_APARTMENTTHREADED)))return 1;
 SetProcessDPIAware();
 WCHAR dll[MAX_PATH],html[MAX_PATH],profile[MAX_PATH];
 if(wcslen(dir)>MAX_PATH-48)return 1;
#ifdef ONLINE
 swprintf(dll,MAX_PATH,L"%ls\\App-WebView2Loader-2903.dll",dir);
 swprintf(profile,MAX_PATH,L"%ls\\OnlineData",dir);
 WCHAR license[MAX_PATH];swprintf(license,MAX_PATH,L"%ls\\App-Licenses.txt",dir);
 if(!extract(inst,103,license)||!extract(inst,102,dll)){failure();return 1;}
 wcscpy(documentPath,HOMEURL L"?app=windows");
#else
 swprintf(dll,MAX_PATH,L"%ls\\WebView2Loader-2903.dll",dir);
 swprintf(html,MAX_PATH,L"%ls\\Studio.html",dir);
 swprintf(profile,MAX_PATH,L"%ls\\StudioData",dir);
 WCHAR license[MAX_PATH];swprintf(license,MAX_PATH,L"%ls\\Studio-Licenses.txt",dir);extract(inst,103,license);
 DWORD len=sizeof(documentPath)/sizeof(WCHAR);
 if(!extract(inst,101,html)||!extract(inst,102,dll)||FAILED(UrlCreateFromPathW(html,documentPath,&len,0))){failure();return 1;}
#endif
#ifdef STUDIO
 int argc=0; LPWSTR *argv=CommandLineToArgvW(GetCommandLineW(),&argc);
 const WCHAR *prefix=L"cararenato-studio://link/";
 if(argv&&argc==2&&!wcsncmp(argv[1],prefix,wcslen(prefix))){
 LPCWSTR code=argv[1]+wcslen(prefix);
 if(wcslen(code)==36&&wcsspn(code,L"0123456789abcdef-")==36&&wcslen(documentPath)<4050){
 wcscat(documentPath,L"#");wcscat(documentPath,code);
 }}
 if(argv)LocalFree(argv);
#endif
 HMODULE mod=LoadLibraryExW(dll,NULL,LOAD_LIBRARY_SEARCH_SYSTEM32|LOAD_LIBRARY_SEARCH_DLL_LOAD_DIR);
 typedef HRESULT (STDAPICALLTYPE *Start)(PCWSTR,PCWSTR,ICoreWebView2EnvironmentOptions*,ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler*);
 Start start=mod?(Start)GetProcAddress(mod,"CreateCoreWebView2EnvironmentWithOptions"):NULL;
 WNDCLASSW wc={0};wc.lpfnWndProc=studioProc;wc.hInstance=inst;wc.hIcon=LoadIcon(inst,MAKEINTRESOURCE(1));wc.hCursor=LoadCursor(NULL,IDC_ARROW);wc.lpszClassName=TITLE;
 RegisterClassW(&wc);frame=CreateWindowW(TITLE,TITLE,WS_OVERLAPPEDWINDOW,CW_USEDEFAULT,CW_USEDEFAULT,1300,830,NULL,NULL,inst,NULL);
 if(!frame||!start){failure();return 1;}
#ifdef ONLINE
 HMENU bar=CreateMenu();const WCHAR *labels[]={L"홈",L"게임",L"아바타",L"친구",L"메시지",L"그룹",L"모먼트",L"다운로드",L"새로고침"};
 for(int i=0;i<9;i++)AppendMenuW(bar,MF_STRING,i+1,labels[i]);
 SetMenu(frame,bar);
#endif
 ShowWindow(frame,SW_MAXIMIZE);
 if(FAILED(start(NULL,profile,NULL,&readyHandler)))failure();
 MSG msg;while(GetMessageW(&msg,NULL,0,0)>0){TranslateMessage(&msg);DispatchMessageW(&msg);}
 if(controller)controller->lpVtbl->Release(controller);
 CoUninitialize();return (int)msg.wParam;
}
