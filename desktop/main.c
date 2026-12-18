#define UNICODE
#include <windows.h>
#include <windowsx.h>
#include <shlobj.h>
#include <commdlg.h>
#include <GL/gl.h>
#include <math.h>
#include <stdio.h>
#include <wchar.h>
#if defined(ONLINE)
#define TITLE L"Cararenato"
int edit=0;
#elif defined(STUDIO)
#define TITLE L"Cararenato Studio"
int edit=1;
#else
#define TITLE L"Cararenato Player"
int edit=0;
#endif
WCHAR dir[MAX_PATH],autosave[MAX_PATH],dest[MAX_PATH];
HDC dc;HGLRC rc;int w=1100,h=700,level=0,count=0,total,drag,ox,oy,history,top;
float x,y,z,vy,yaw,pitch=24,dist=8;int ground=1,style=0;float facing,phase;
typedef struct {unsigned char t[24][7];} Map;
Map map,states[128],taken;
void writefile(WCHAR *path){FILE *f=_wfopen(path,L"wb");if(f){fwrite(&map,sizeof map,1,f);fclose(f);}}
void load(WCHAR *path){FILE *f=_wfopen(path,L"rb");Map m;if(f){if(fread(&m,sizeof m,1,f))map=m;fclose(f);}map.t[0][3]=1;}
void save(){if(history<127)history++;else memmove(states,states+1,sizeof(Map)*127);states[history]=map;top=history;writefile(autosave);}
void reset(){facing=phase=0;ground=1;x=y=z=vy=yaw=count=total=0;pitch=24;dist=8;ZeroMemory(&taken,sizeof taken);for(int i=0;i<24;i++)for(int j=0;j<7;j++)total+=!!map.t[i][j];total--;}
void preset(int id){
 level=id;ZeroMemory(&map,sizeof map);
 for(int i=0;i<24;i++)for(int j=0;j<7;j++){
  int lane=j-3,enabled=0;
  if(id==0)enabled=(i<5&&abs(lane)<=2)||(i>=6&&i<11&&abs(lane)<=1)||(i>=12&&i<17&&abs(lane)<=2)||(i>=18&&i<22&&abs(lane)<=1);
  if(id==1)enabled=i<19&&(abs(lane)<=3)&&!(i>3&&i<17&&(j==1||j==5)&&i%4==1);
  if(id==2)enabled=(i<3&&abs(lane)<=1)||(i>3&&i<22&&(i%4!=3)&&abs(lane-(int)round(sin(i*.4)*2))<=1);
  if(id==3)enabled=(i<8&&abs(lane)<=2)||(i>=9&&i<14&&(abs(lane)==2||!lane))||(i>=15&&i<21&&abs(lane)<=2);
  if(id==4)enabled=i<22&&(abs(lane)<=1||i%6<2||j==0||j==6);
  if(id==5)enabled=(i<13&&abs(lane)<=3)||(i>=13&&i<17&&abs(lane)<=2)||(i>=17&&i<23&&abs(lane)<=1);
  map.t[i][j]=enabled;
 }
 map.t[0][3]=1;reset();
}
void file(int open){WCHAR path[MAX_PATH]=L"";OPENFILENAMEW o={sizeof o};o.hwndOwner=WindowFromDC(dc);o.lpstrFilter=L"Cararenato World\0*.cworld\0\0";o.lpstrFile=path;o.nMaxFile=MAX_PATH;o.lpstrDefExt=L"cworld";o.Flags=OFN_NOCHANGEDIR|(open?OFN_FILEMUSTEXIST:OFN_OVERWRITEPROMPT);if(open){if(GetOpenFileNameW(&o)){load(path);save();reset();}}else if(GetSaveFileNameW(&o))writefile(path);}
void cube(float X,float Y,float Z,float a,float b,float c,int rgb){
 static const int faces[][4]={{2,3,7,6},{0,4,5,1},{0,1,3,2},{4,6,7,5},{0,2,6,4},{1,5,7,3}};
 glBegin(GL_QUADS);for(int i=0;i<6;i++){float k=(i==0?1:i==1?.45:i<4?.85:.7)/255;glColor3f((rgb>>16)*k,((rgb>>8)&255)*k,(rgb&255)*k);for(int j=0;j<4;j++){int n=faces[i][j];glVertex3f(X+((n&1)-.5f)*a,Y+(((n>>1)&1)-.5f)*b,Z+(((n>>2)&1)-.5f)*c);}}glEnd();}
int key(int k){return GetFocus()==WindowFromDC(dc)&&(GetAsyncKeyState(k)&0x8000);}
int bridge(float X,float Z){
 for(int i=0;i<24;i++)for(int j=0;j<7;j++)if(map.t[i][j]){
 float a=X-(j-3)*4,b=-Z-i*4;
 if(fabs(a)>8||fabs(b)>8)continue;
 for(int m=0;m<=2&&i+m<24;m++)for(int n=-2;n<=2;n++){
 if(j+n<0||j+n>=7||(!m&&n<=0)||!map.t[i+m][j+n])continue;
 float dx=abs(n)*4-3.25f,dz=m*4-3.25f,u=n<0?-a:a;
 if(!m){if(fabs(b)<=1.625&&u>=1.625&&u<=1.625+dx)return 1;}
 else if(!n){if(fabs(a)<=1.625&&b>=1.625&&b<=1.625+dz)return 1;}
 else if(hypot(dx,dz)<=5){
 float U=u-1.625f,B=b-1.625f,t=fmax(0,fmin(1,(U*dx+B*dz)/(dx*dx+dz*dz)));
 if(hypot(U-t*dx,B-t*dz)<=.45)return 1;
 }
 }}
 return 0;
}
void step(float dt){
float a=yaw*.0174533f,u=key('D')-key('A'),v=key('S')-key('W'),s=7*dt/fmax(1,hypot(u,v));x+=(u*cos(a)+v*sin(a))*s;z+=(v*cos(a)-u*sin(a))*s;
if(u||v){phase+=dt*12;facing=yaw+atan2(-u,-v)*57.29578;}else phase=0;
if(ground&&key(VK_SPACE))vy=9.6;int walking=ground&&vy<=0;float last=y;vy-=21*dt;y+=vy*dt;ground=0;
int i=round(-z/4),j=round(x/4)+3;
if(i>=0&&i<24&&j>=0&&j<7&&map.t[i][j]&&fabs(x-(j-3)*4)<1.75&&fabs(z+i*4)<1.75&&last>=0&&y<=0){ground=1;y=vy=0;}
if(walking&&!ground&&bridge(x,z)){ground=1;y=vy=0;}
if(y< -8)x=y=z=vy=0;
}
int cell(){return min(w/9,h/11);}
void render(HWND wnd){
int colors[]={0x64cc58,0xb685fc,0xed4821,0xff93d6,0x47dcec,0xeab845};int bg[]={0x86c9ff,0x382653,0xf57a41,0xffceeb,0x162850,0xffce77};int sky=edit?0x252534:bg[level];glClearColor((sky>>16)/255.f,((sky>>8)&255)/255.f,(sky&255)/255.f,1);glClear(GL_COLOR_BUFFER_BIT|GL_DEPTH_BUFFER_BIT);glViewport(0,0,w,h);glMatrixMode(GL_PROJECTION);glLoadIdentity();
if(edit){double c=cell()/4.;glOrtho(-w/2/c,w/2/c,-h/2/c,h/2/c,-200,200);}
else{double f=.055*w/h;glFrustum(-f,f,-.055,.055,.1,180);}
glMatrixMode(GL_MODELVIEW);glLoadIdentity();
if(edit){glRotatef(90,1,0,0);glTranslatef(0,0,16);}
else{glTranslatef(0,0,-dist);glRotatef(pitch,1,0,0);glRotatef(-yaw,0,1,0);glTranslatef(-x,-1.6-y,-z);}
for(int i=0;i<24;i++)for(int j=0;j<7;j++){float X=(j-3)*4,Z=-i*4;
if(!map.t[i][j]){if(edit&&i<9)cube(X,-.5,Z,3.8,.1,3.8,0x404354);continue;}
cube(X,-1,Z,3.23,1.6,3.23,0x754643);cube(X,-.12,Z,3.25,.24,3.25,i==0&&j==3?0x36e8ad:colors[level]);
}
if(!edit){
 for(int j=0;j<42;j++){
  float X=(j%2?1:-1)*(18+j*7%13),Z=12-5*(j/2),Y=j*7%11-6;
  cube(X,Y-7,Z,5,14,5,0x473649);cube(X,Y,Z,5.3,.35,5.3,colors[level]);
  if(!level){cube(X,Y+1,Z,.6,2,.6,0x8a563a);for(int q=0;q<3;q++)cube(X,Y+2+q,Z,3-q,1.25,3-q,0x26985b);}
  else if(level==5){for(int q=0;q<5;q++)cube(X,Y+.5+q,Z,5-q,1,5-q,0xffbc57);}
  else {cube(X,Y+2,Z,2,4,2,0x322945);for(int q=0;q<4;q++)cube(X,Y+1+q,Z,2.1,.27,2.1,colors[level]);}
 }
}
if(!edit&&dist>1){
 int jackets[]={0x8460ff,0x16bea2,0xff515b,0x248aff},shirt=jackets[style],ink=0x191e2b,skin=0xffc28b;
 float run=sin(phase);
 glPushMatrix();glTranslatef(x,y+.05*fabs(run),z);glRotatef(facing,0,1,0);
 cube(0,1.25,0,.83,.82,.51,shirt);cube(0,1.24,-.26,.28,.73,.04,0xffffff);
 cube(0,.86,0,.86,.11,.54,ink);cube(0,1.64,0,.91,.16,.67,shirt);
 cube(0,1.52,.29,.65,.33,.22,shirt);cube(0,2.03,0,.79,.72,.71,skin);
 cube(0,2.4,0,.9,.26,.85,0x302533);cube(0,2.08,.31,.84,.57,.22,0x302533);
 cube(0,1.85,-.36,.16,.032,.03,ink);cube(0,2.58,0,.94,.08,.2,ink);
 for(int i=-1;i<=1;i+=2){
  cube(i*.17,2.02,-.36,.07,.12,.03,ink);cube(i*.46,2.36,0,.08,.47,.16,ink);
  cube(i*.49,2.06,0,.21,.37,.33,ink);cube(i*.59,2.06,0,.066,.25,.23,shirt);
  glPushMatrix();glTranslatef(i*.58,1.56,0);glRotatef(ground?i*6:i*102,0,0,1);glRotatef(-i*run*42,1,0,0);
  cube(0,-.16,0,.32,.42,.42,shirt);cube(0,-.29,0,.33,.06,.43,0xffffff);
  glTranslatef(0,-.36,0);glRotatef(phase?31:5,1,0,0);
  cube(0,-.14,0,.31,.31,.4,shirt);cube(0,-.29,0,.32,.08,.41,ink);cube(0,-.42,0,.28,.21,.35,skin);glPopMatrix();
  glPushMatrix();glTranslatef(i*.213,.84,0);glRotatef(ground?run*i*42:i*34,1,0,0);
  cube(0,-.187,0,.395,.41,.45,0x283047);glTranslatef(0,-.39,0);
  glRotatef(ground?(phase?-47*fmax(0,-cos(phase)*i):0):-38,1,0,0);
  cube(0,-.15,0,.37,.34,.42,0x283047);cube(0,-.33,-.06,.4,.19,.55,ink);cube(0,-.406,-.07,.42,.09,.58,0xffffff);glPopMatrix();
 }
 glPopMatrix();
}
SwapBuffers(dc);
WCHAR text[300];if(edit)wcscpy(text,TITLE L"  |  Click: Part   Ctrl+Z/Y: Undo/Redo   Ctrl+S/O: Save/Open   F5: Test   Green: Spawn");else swprintf(text,300,TITLE L"  |  World %d/6   |   WASD + Space   RMB + Wheel   V: Outfit   R: Reset   Esc: Exit",level+1);SetWindowText(wnd,text);}
LRESULT CALLBACK proc(HWND wnd,UINT msg,WPARAM k,LPARAM l){
int X=GET_X_LPARAM(l),Y=GET_Y_LPARAM(l);
switch(msg){case WM_SIZE:w=max(100,LOWORD(l));h=max(100,HIWORD(l));break;
case WM_RBUTTONDOWN:drag=1;ox=X;oy=Y;SetCapture(wnd);break;
case WM_RBUTTONUP:drag=0;ReleaseCapture();break;
case WM_MOUSEMOVE:if(drag){yaw-=(X-ox)*.35;pitch=fmin(80,fmax(-60,pitch+(Y-oy)*.3));ox=X;oy=Y;}break;
case WM_MOUSEWHEEL:dist=fmin(18,fmax(0,dist-GET_WHEEL_DELTA_WPARAM(k)/120.));break;
case WM_LBUTTONDOWN:if(edit){int j=round((X-w*.5)/cell())+3,i=4-round((Y-h*.5)/cell());if(i>=0&&i<9&&j>=0&&j<7&&(i||j!=3)){map.t[i][j]^=1;save();reset();}}break;
case WM_KEYDOWN:
if(k=='V'&&!edit&&!(l&(1<<30)))style=(style+1)%4;
#ifdef STUDIO
if(k==VK_F5||(!edit&&k==VK_ESCAPE)){edit=!edit;reset();}
else if(edit&&key(VK_CONTROL)){if(k=='S'||k=='O')file(k=='O');if(k=='Z'&&history>0)history--;if(k=='Y'&&history<top)history++;map=states[history];writefile(autosave);reset();}
#else
if(k>='1'&&k<='6')preset(k-'1');if(k==VK_ESCAPE)DestroyWindow(wnd);if(k=='O'&&key(VK_CONTROL))file(1);
#endif
if(k=='R')reset();break;
case WM_DESTROY:PostQuitMessage(0);return 0;}return DefWindowProc(wnd,msg,k,l);}
void reg(LPCWSTR path,LPCWSTR name,LPCWSTR value){HKEY key;if(!RegCreateKeyW(HKEY_CURRENT_USER,path,&key)){RegSetValueExW(key,name,0,REG_SZ,(BYTE*)value,(wcslen(value)+1)*2);RegCloseKey(key);}}
#if defined(STUDIO) || defined(ONLINE)
#include "updater.h"
#include "studio/host.h"
#endif
int WINAPI WinMain(HINSTANCE inst,HINSTANCE prev,LPSTR cmd,int show){
 WCHAR src[MAX_PATH],shortcut[MAX_PATH],args[1024];GetModuleFileNameW(NULL,src,MAX_PATH);SHGetFolderPathW(NULL,CSIDL_LOCAL_APPDATA,NULL,0,dir);wcscat(dir,L"\\Cararenato");CreateDirectoryW(dir,NULL);swprintf(dest,MAX_PATH,L"%ls\\%ls.exe",dir,TITLE);swprintf(autosave,MAX_PATH,L"%ls\\autosave.cworld",dir);
SHGetFolderPathW(NULL,CSIDL_PROGRAMS,NULL,0,shortcut);wcscat(shortcut,L"\\" TITLE L".lnk");
if(!strcmp(cmd,"/remove")){
#ifdef STUDIO
RegDeleteTreeW(HKEY_CURRENT_USER,L"Software\\Classes\\cararenato-studio");
#endif
#if !defined(STUDIO) && !defined(ONLINE)
RegDeleteTreeW(HKEY_CURRENT_USER,L"Software\\Classes\\cararenato");
#endif
DeleteFileW(shortcut);
#if defined(ONLINE) || defined(STUDIO)
SHGetFolderPathW(NULL,CSIDL_DESKTOPDIRECTORY,NULL,0,shortcut);wcscat(shortcut,L"\\" TITLE L".lnk");DeleteFileW(shortcut);
#endif
RegDeleteTreeW(HKEY_CURRENT_USER,L"Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\" TITLE);MessageBoxW(NULL,dir,L"Remove remaining app files manually. Projects kept.",MB_OK);return 0;}
#if defined(ONLINE) || defined(STUDIO)
int boot=bootstrap(src);if(boot>=0)return boot;
#else
int choice=_wcsicmp(src,dest)?MessageBoxW(NULL,L"시작 메뉴에 설치하시겠습니까? 아니요를 선택하면 설치 없이 실행됩니다.",TITLE,MB_YESNOCANCEL|MB_ICONQUESTION):IDNO;if(choice==IDCANCEL)return 0;if(choice==IDYES){
if(!CopyFileW(src,dest,FALSE)){MessageBoxW(NULL,L"Close the installed copy and retry.",TITLE,MB_OK);return 1;}
#if !defined(STUDIO) && !defined(ONLINE)
reg(L"Software\\Classes\\cararenato",NULL,L"URL:Cararenato");reg(L"Software\\Classes\\cararenato",L"URL Protocol",L"");swprintf(args,1024,L"\"%ls\" \"%%1\"",dest);reg(L"Software\\Classes\\cararenato\\shell\\open\\command",NULL,args);
#elif defined(STUDIO)
reg(L"Software\\Classes\\cararenato-studio",NULL,L"URL:Cararenato Studio");reg(L"Software\\Classes\\cararenato-studio",L"URL Protocol",L"");swprintf(args,1024,L"\"%ls\" \"%%1\"",dest);reg(L"Software\\Classes\\cararenato-studio\\shell\\open\\command",NULL,args);
#endif
CoInitialize(NULL);IShellLinkW *link;IPersistFile *f;if(SUCCEEDED(CoCreateInstance(&CLSID_ShellLink,NULL,CLSCTX_INPROC_SERVER,&IID_IShellLinkW,(void**)&link))){link->lpVtbl->SetPath(link,dest);if(SUCCEEDED(link->lpVtbl->QueryInterface(link,&IID_IPersistFile,(void**)&f))){f->lpVtbl->Save(f,shortcut,TRUE);f->lpVtbl->Release(f);}link->lpVtbl->Release(link);}CoUninitialize();
swprintf(args,1024,L"\"%ls\" /remove",dest);reg(L"Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\" TITLE,L"DisplayName",TITLE);reg(L"Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\" TITLE,L"UninstallString",args);ShellExecuteW(NULL,L"open",dest,NULL,NULL,SW_SHOW);return 0;}
#endif
#if defined(STUDIO) || defined(ONLINE)
return studioMain(inst);
#endif
preset(0);
#ifdef STUDIO
ZeroMemory(&map,sizeof map);map.t[0][3]=map.t[1][3]=map.t[2][4]=1;load(autosave);states[0]=map;reset();
#else
char *id=strstr(cmd,"cararenato://play/");if(id&&id[18]>='0'&&id[18]<='5')preset(id[18]-'0');
#endif
WNDCLASSW wc={0};wc.style=CS_OWNDC;wc.lpfnWndProc=proc;wc.hInstance=inst;wc.hIcon=LoadIcon(inst,MAKEINTRESOURCE(1));wc.hCursor=LoadCursor(NULL,IDC_ARROW);wc.lpszClassName=TITLE;RegisterClassW(&wc);HWND wnd=CreateWindowW(TITLE,TITLE,WS_OVERLAPPEDWINDOW|WS_VISIBLE,CW_USEDEFAULT,CW_USEDEFAULT,w,h,NULL,NULL,inst,NULL);dc=GetDC(wnd);PIXELFORMATDESCRIPTOR pf={sizeof pf,1,PFD_DRAW_TO_WINDOW|PFD_SUPPORT_OPENGL|PFD_DOUBLEBUFFER,PFD_TYPE_RGBA,32};pf.cDepthBits=24;SetPixelFormat(dc,ChoosePixelFormat(dc,&pf),&pf);rc=wglCreateContext(dc);if(!wglMakeCurrent(dc,rc))return 2;glEnable(GL_DEPTH_TEST);MSG m;DWORD last=GetTickCount();while(1){while(PeekMessageW(&m,NULL,0,0,PM_REMOVE)){if(m.message==WM_QUIT)return 0;TranslateMessage(&m);DispatchMessage(&m);}DWORD now=GetTickCount();if(!edit)step(fmin(.04,(now-last)*.001));last=now;render(wnd);Sleep(15);}}
