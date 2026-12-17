#define UNICODE
#include <windows.h>
#include <windowsx.h>
#include <shlobj.h>
#include <commdlg.h>
#include <GL/gl.h>
#include <math.h>
#include <stdio.h>
#include <wchar.h>
#ifdef STUDIO
#define TITLE L"Cararenato Studio"
int edit=1;
#else
#define TITLE L"Cararenato Player"
int edit=0;
#endif
WCHAR dir[MAX_PATH],autosave[MAX_PATH],dest[MAX_PATH];
HDC dc;HGLRC rc;int w=1100,h=700,level=0,count=0,total,drag,ox,oy,history,top;
float x,y,z,vy,yaw,pitch=24,dist=8;int ground=1;
typedef struct {unsigned char t[24][7];} Map;
Map map,states[128],taken;
void writefile(WCHAR *path){FILE *f=_wfopen(path,L"wb");if(f){fwrite(&map,sizeof map,1,f);fclose(f);}}
void load(WCHAR *path){FILE *f=_wfopen(path,L"rb");Map m;if(f){if(fread(&m,sizeof m,1,f))map=m;fclose(f);}map.t[0][3]=1;}
void save(){if(history<127)history++;else memmove(states,states+1,sizeof(Map)*127);states[history]=map;top=history;writefile(autosave);}
void reset(){ground=1;x=y=z=vy=yaw=count=total=0;pitch=24;dist=8;ZeroMemory(&taken,sizeof taken);for(int i=0;i<24;i++)for(int j=0;j<7;j++)total+=!!map.t[i][j];total--;}
void preset(int id){level=id;ZeroMemory(&map,sizeof map);for(int i=0;i<10+id*2;i++)map.t[i][3+(int)round(sin(i*(.65+id*.06))*1.1)]=1;reset();}
void file(int open){WCHAR path[MAX_PATH]=L"";OPENFILENAMEW o={sizeof o};o.hwndOwner=WindowFromDC(dc);o.lpstrFilter=L"Cararenato World\0*.cworld\0\0";o.lpstrFile=path;o.nMaxFile=MAX_PATH;o.lpstrDefExt=L"cworld";o.Flags=OFN_NOCHANGEDIR|(open?OFN_FILEMUSTEXIST:OFN_OVERWRITEPROMPT);if(open){if(GetOpenFileNameW(&o)){load(path);save();reset();}}else if(GetSaveFileNameW(&o))writefile(path);}
void cube(float X,float Y,float Z,float a,float b,float c,int rgb){
 static const int faces[][4]={{2,3,7,6},{0,4,5,1},{0,1,3,2},{4,6,7,5},{0,2,6,4},{1,5,7,3}};
 glBegin(GL_QUADS);for(int i=0;i<6;i++){float k=(i==0?1:i==1?.45:i<4?.85:.7)/255;glColor3f((rgb>>16)*k,((rgb>>8)&255)*k,(rgb&255)*k);for(int j=0;j<4;j++){int n=faces[i][j];glVertex3f(X+((n&1)-.5f)*a,Y+(((n>>1)&1)-.5f)*b,Z+(((n>>2)&1)-.5f)*c);}}glEnd();}
int key(int k){return GetFocus()==WindowFromDC(dc)&&(GetAsyncKeyState(k)&0x8000);}
void step(float dt){
float a=yaw*.0174533f,u=key('D')-key('A'),v=key('S')-key('W'),s=7*dt/fmax(1,hypot(u,v));x+=(u*cos(a)+v*sin(a))*s;z+=(v*cos(a)-u*sin(a))*s;
if(ground&&key(VK_SPACE))vy=9.6;float last=y;vy-=21*dt;y+=vy*dt;ground=0;
int i=round(-z/4),j=round(x/4)+3;
if(i>=0&&i<24&&j>=0&&j<7&&map.t[i][j]&&fabs(x-(j-3)*4)<1.75&&fabs(z+i*4)<1.75&&last>=0&&y<=0){ground=1;y=vy=0;if((i||j!=3)&&!taken.t[i][j]&&hypot(x-(j-3)*4,z+i*4)<1.2){count++;taken.t[i][j]=1;}}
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
if((i||j!=3)&&!taken.t[i][j]){glPushMatrix();glTranslatef(X,1,Z);glRotatef(GetTickCount()%3600/10.f,0,1,0);glRotatef(45,0,0,1);cube(0,0,0,.6,.6,.6,0xffbc16);glPopMatrix();}}
if(!edit&&dist>1){glPushMatrix();glTranslatef(x,y,z);glRotatef(yaw,0,1,0);cube(0,1,0,.73,.8,.43,0x7751fa);cube(0,1.78,0,.72,.72,.68,0xffc987);cube(0,2.1,0,.78,.21,.75,0x292236);cube(0,1.41,0,.82,.15,.5,0xff463c);for(int i=-1;i<=1;i+=2){cube(.19*i,.33,0,.34,.66,.4,0x242439);cube(.52*i,1,0,.27,.76,.41,0x7954ff);}glPopMatrix();}
SwapBuffers(dc);
WCHAR text[300];if(edit)wcscpy(text,TITLE L"  |  Click: Part   Ctrl+Z/Y: Undo/Redo   Ctrl+S/O: Save/Open   F5: Test   Green: Spawn");else swprintf(text,300,TITLE L"  |  %d/6   Gems %d/%d %ls  |  WASD + Space   RMB + Wheel   R: Reset   Esc: Exit",level+1,count,total,count==total?L"Complete!":L"");SetWindowText(wnd,text);}
LRESULT CALLBACK proc(HWND wnd,UINT msg,WPARAM k,LPARAM l){
int X=GET_X_LPARAM(l),Y=GET_Y_LPARAM(l);
switch(msg){case WM_SIZE:w=max(100,LOWORD(l));h=max(100,HIWORD(l));break;
case WM_RBUTTONDOWN:drag=1;ox=X;oy=Y;SetCapture(wnd);break;
case WM_RBUTTONUP:drag=0;ReleaseCapture();break;
case WM_MOUSEMOVE:if(drag){yaw-=(X-ox)*.35;pitch=fmin(80,fmax(-60,pitch+(Y-oy)*.3));ox=X;oy=Y;}break;
case WM_MOUSEWHEEL:dist=fmin(18,fmax(0,dist-GET_WHEEL_DELTA_WPARAM(k)/120.));break;
case WM_LBUTTONDOWN:if(edit){int j=round((X-w*.5)/cell())+3,i=4-round((Y-h*.5)/cell());if(i>=0&&i<9&&j>=0&&j<7&&(i||j!=3)){map.t[i][j]^=1;save();reset();}}break;
case WM_KEYDOWN:
#ifdef STUDIO
if(k==VK_F5||(!edit&&k==VK_ESCAPE)){edit=!edit;reset();}
else if(edit&&key(VK_CONTROL)){if(k=='S'||k=='O')file(k=='O');if(k=='Z'&&history>0)history--;if(k=='Y'&&history<top)history++;map=states[history];writefile(autosave);reset();}
#else
if(k>='1'&&k<='6')preset(k-'1');if(k==VK_ESCAPE)DestroyWindow(wnd);if(k=='O'&&key(VK_CONTROL))file(1);
#endif
if(k=='R')reset();break;
case WM_DESTROY:PostQuitMessage(0);return 0;}return DefWindowProc(wnd,msg,k,l);}
void reg(LPCWSTR path,LPCWSTR name,LPCWSTR value){HKEY key;if(!RegCreateKeyW(HKEY_CURRENT_USER,path,&key)){RegSetValueExW(key,name,0,REG_SZ,(BYTE*)value,(wcslen(value)+1)*2);RegCloseKey(key);}}
int WINAPI WinMain(HINSTANCE inst,HINSTANCE prev,LPSTR cmd,int show){
 WCHAR src[MAX_PATH],shortcut[MAX_PATH],args[1024];GetModuleFileNameW(NULL,src,MAX_PATH);SHGetFolderPathW(NULL,CSIDL_LOCAL_APPDATA,NULL,0,dir);wcscat(dir,L"\\Cararenato");CreateDirectoryW(dir,NULL);swprintf(dest,MAX_PATH,L"%ls\\%ls.exe",dir,TITLE);swprintf(autosave,MAX_PATH,L"%ls\\autosave.cworld",dir);
SHGetFolderPathW(NULL,CSIDL_PROGRAMS,NULL,0,shortcut);wcscat(shortcut,L"\\" TITLE L".lnk");
if(!strcmp(cmd,"/remove")){
#ifndef STUDIO
RegDeleteTreeW(HKEY_CURRENT_USER,L"Software\\Classes\\cararenato");
#endif
DeleteFileW(shortcut);RegDeleteTreeW(HKEY_CURRENT_USER,L"Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\" TITLE);MessageBoxW(NULL,dir,L"Remove remaining app files manually. Projects kept.",MB_OK);return 0;}
int choice=_wcsicmp(src,dest)?MessageBoxW(NULL,L"Install for this user and create a Start menu shortcut? No runs portable.",TITLE,MB_YESNOCANCEL|MB_ICONQUESTION):IDNO;if(choice==IDCANCEL)return 0;if(choice==IDYES){
if(!CopyFileW(src,dest,FALSE)){MessageBoxW(NULL,L"Close the installed copy and retry.",TITLE,MB_OK);return 1;}
#ifndef STUDIO
reg(L"Software\\Classes\\cararenato",NULL,L"URL:Cararenato");reg(L"Software\\Classes\\cararenato",L"URL Protocol",L"");swprintf(args,1024,L"\"%ls\" \"%%1\"",dest);reg(L"Software\\Classes\\cararenato\\shell\\open\\command",NULL,args);
#endif
CoInitialize(NULL);IShellLinkW *link;IPersistFile *f;if(SUCCEEDED(CoCreateInstance(&CLSID_ShellLink,NULL,CLSCTX_INPROC_SERVER,&IID_IShellLinkW,(void**)&link))){link->lpVtbl->SetPath(link,dest);if(SUCCEEDED(link->lpVtbl->QueryInterface(link,&IID_IPersistFile,(void**)&f))){f->lpVtbl->Save(f,shortcut,TRUE);f->lpVtbl->Release(f);}link->lpVtbl->Release(link);}CoUninitialize();
swprintf(args,1024,L"\"%ls\" /remove",dest);reg(L"Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\" TITLE,L"DisplayName",TITLE);reg(L"Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\" TITLE,L"UninstallString",args);ShellExecuteW(NULL,L"open",dest,NULL,NULL,SW_SHOW);return 0;}
preset(0);
#ifdef STUDIO
ZeroMemory(&map,sizeof map);map.t[0][3]=map.t[1][3]=map.t[2][4]=1;load(autosave);states[0]=map;reset();
#else
char *id=strstr(cmd,"cararenato://play/");if(id&&id[18]>='0'&&id[18]<='5')preset(id[18]-'0');
#endif
WNDCLASSW wc={0};wc.style=CS_OWNDC;wc.lpfnWndProc=proc;wc.hInstance=inst;wc.hIcon=LoadIcon(inst,MAKEINTRESOURCE(1));wc.hCursor=LoadCursor(NULL,IDC_ARROW);wc.lpszClassName=TITLE;RegisterClassW(&wc);HWND wnd=CreateWindowW(TITLE,TITLE,WS_OVERLAPPEDWINDOW|WS_VISIBLE,CW_USEDEFAULT,CW_USEDEFAULT,w,h,NULL,NULL,inst,NULL);dc=GetDC(wnd);PIXELFORMATDESCRIPTOR pf={sizeof pf,1,PFD_DRAW_TO_WINDOW|PFD_SUPPORT_OPENGL|PFD_DOUBLEBUFFER,PFD_TYPE_RGBA,32};pf.cDepthBits=24;SetPixelFormat(dc,ChoosePixelFormat(dc,&pf),&pf);rc=wglCreateContext(dc);if(!wglMakeCurrent(dc,rc))return 2;glEnable(GL_DEPTH_TEST);MSG m;DWORD last=GetTickCount();while(1){while(PeekMessageW(&m,NULL,0,0,PM_REMOVE)){if(m.message==WM_QUIT)return 0;TranslateMessage(&m);DispatchMessage(&m);}DWORD now=GetTickCount();if(!edit)step(fmin(.04,(now-last)*.001));last=now;render(wnd);Sleep(15);}}
