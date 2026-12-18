/* SQ64 Studio portable launcher.
   The Windows build embeds the original HTML and serves it over loopback only.
   No external dependencies, PowerShell, registry edits, driver installation,
   or MIDI operations in this process. MIDI is still handled by the browser. */
#include <stddef.h>
#include <stdint.h>
#ifdef _WIN32
typedef uintptr_t Sock;
typedef void *Handle;
#define BADSOCK ((Sock)-1)
#define INVALID_CALL (-1)
#define SOCKADDR struct SockAddr
struct SockAddr { unsigned short family,port; unsigned int addr; char zero[8]; };
extern int WSAStartup(unsigned short,void*);
extern int WSACleanup(void);
extern Sock socket(int,int,int);
extern int bind(Sock,const void*,int);
extern int listen(Sock,int);
extern int getsockname(Sock,void*,int*);
extern Sock accept(Sock,void*,int*);
extern int recv(Sock,char*,int,int);
extern int send(Sock,const char*,int,int);
extern int setsockopt(Sock,int,int,const char*,int);
extern int closesocket(Sock);
extern uintptr_t ShellExecuteW(void*,const uint16_t*,const uint16_t*,const uint16_t*,const uint16_t*,int);
extern Handle GetStdHandle(unsigned int);
extern int WriteFile(Handle,const void*,unsigned int,unsigned int*,void*);
extern int ReadFile(Handle,void*,unsigned int,unsigned int*,void*);
extern int SetConsoleTitleW(const uint16_t*);
extern void ExitProcess(unsigned int) __attribute__((noreturn));
static uint64_t wsa_data[64];
static int platform_init(void){return WSAStartup(0x0202,wsa_data)==0;}
static void platform_cleanup(void){WSACleanup();}
static void socket_timeout(Sock s){int timeout=3000;setsockopt(s,0xffff,0x1006,(const char*)&timeout,4);setsockopt(s,0xffff,0x1005,(const char*)&timeout,4);}
static void print(const char *s){unsigned int n=0,out=0;while(s[n])n++;WriteFile(GetStdHandle((unsigned)-11),s,n,&out,0);}
static void wide(uint16_t *dest,const char *s){while(*s)*dest++=(unsigned char)*s++;*dest=0;}
static void title(void){uint16_t buf[80];wide(buf,"SQ64 Studio 0.2.9 - Oliver Velazquez");SetConsoleTitleW(buf);}
static void launch_browser(const char *url){uint16_t w[80];wide(w,url);if(ShellExecuteW(0,0,w,0,0,1)<=32)print("No se abrio el navegador automaticamente. Copia la URL en Edge o Chrome.\r\n");}
static void pause_on_error(void){char b[2];unsigned int n;print("Presiona Enter para cerrar.\r\n");ReadFile(GetStdHandle((unsigned)-10),b,sizeof(b),&n,0);}
#else
/* POSIX build uses the same HTTP request/response logic for automated tests. */
#include <stdio.h>
#include <unistd.h>
#include <sys/socket.h>
#include <sys/time.h>
#include <netinet/in.h>
#include <signal.h>
typedef int Sock;
#define BADSOCK (-1)
#define SOCKADDR struct sockaddr_in
#define closesocket close
static int platform_init(void){signal(SIGPIPE,SIG_IGN);return 1;}
static void platform_cleanup(void){}
static void socket_timeout(Sock s){struct timeval t={3,0};setsockopt(s,SOL_SOCKET,SO_RCVTIMEO,&t,sizeof(t));setsockopt(s,SOL_SOCKET,SO_SNDTIMEO,&t,sizeof(t));}
static void print(const char *s){fputs(s,stdout);fflush(stdout);}
static void title(void){}
static void launch_browser(const char *url){(void)url;}
static void pause_on_error(void){}
#endif
#include "embedded_html.h"
static char request[16384],header[512],url[80],host[48],number[16];
static size_t length(const char *s){size_t n=0;while(s[n])n++;return n;}
static char *append(char *dst,const char *src){while(*src)*dst++=*src++;*dst=0;return dst;}
static char *decimal(char *dst,unsigned int n){char digits[11];int i=0;do{digits[i++]=(char)('0'+n%10);n/=10;}while(n);while(i)*dst++=digits[--i];*dst=0;return dst;}
static int match(const char *a,size_t len,const char *b){size_t i=0;while(i<len&&b[i]&&a[i]==b[i])i++;return i==len&&!b[i];}
static char lower(char c){return c>='A'&&c<='Z'?(char)(c+32):c;}
static int host_line(const char *a,size_t len){return len>=5&&lower(a[0])=='h'&&lower(a[1])=='o'&&lower(a[2])=='s'&&lower(a[3])=='t'&&a[4]==':';}
static int valid_host(const char *a,size_t len){while(len&&(*a==' '||*a=='\t')){a++;len--;}while(len&&(a[len-1]==' '||a[len-1]=='\t'))len--;return match(a,len,host);}
static int send_all(Sock s,const char *p,size_t n){while(n){int wrote=(int)send(s,p,(int)(n>16384?16384:n),0);if(wrote<=0)return 0;p+=wrote;n-=(size_t)wrote;}return 1;}
static void respond(Sock s,const char *status,const char *type,const char*body,size_t size){
 char *p=append(header,"HTTP/1.1 ");p=append(p,status);p=append(p,"\r\nContent-Type: ");p=append(p,type);p=append(p,"\r\nContent-Length: ");p=decimal(p,(unsigned int)size);
 append(p,"\r\nCache-Control: no-store\r\nPermissions-Policy: midi=(self)\r\nX-Content-Type-Options: nosniff\r\nReferrer-Policy: no-referrer\r\nConnection: close\r\n\r\n");
 if(send_all(s,header,length(header)))send_all(s,body,size);
}
static void answer(Sock s){
 size_t used=0,end=0;
 while(used<sizeof(request)){
  int n=(int)recv(s,request+used,(int)(sizeof(request)-used),0);if(n<=0)return;
  size_t start=used>=3?used-3:0;used+=(size_t)n;
  for(size_t i=start;i+3<used;i++)if(request[i]=='\r'&&request[i+1]=='\n'&&request[i+2]=='\r'&&request[i+3]=='\n'){end=i+4;break;}
  if(end)break;
 }
 if(!end){respond(s,"431 Request Header Fields Too Large","text/plain","Request too large",17);return;}
 size_t first=0;while(first+1<end&&(request[first]!='\r'||request[first+1]!='\n'))first++;
 int get=match(request,first,"GET / HTTP/1.1")||match(request,first,"GET /index.html HTTP/1.1")||match(request,first,"GET / HTTP/1.0")||match(request,first,"GET /index.html HTTP/1.0");
 int hosts=0,allowed=0;
 for(size_t pos=first+2;pos+2<end;){
  size_t i=pos;while(i+1<end&&(request[i]!='\r'||request[i+1]!='\n'))i++;
  if(host_line(request+pos,i-pos)){hosts++;allowed=valid_host(request+pos+5,i-pos-5);}
  pos=i+2;
 }
 if(hosts!=1||!allowed){respond(s,"403 Forbidden","text/plain","Forbidden",9);return;}
 if(!get){respond(s,"404 Not Found","text/plain","Not found",9);return;}
 respond(s,"200 OK","text/html; charset=utf-8",(const char*)embedded_html,embedded_html_size);
}
static int run(void){
 title();
 print("SQ64 Studio 0.2.9\r\nDesarrollado por Oliver Velazquez\r\nlic.velazquezr1@gmail.com\r\n\r\n");
 if(!platform_init()){print("Error al iniciar la conexion local.\r\n");return 1;}
 Sock listener=socket(2,1,6);if(listener==BADSOCK){platform_cleanup();print("No se pudo crear el servidor local.\r\n");return 1;}
 SOCKADDR addr;
 for(size_t i=0;i<sizeof(addr);i++)((char*)&addr)[i]=0;
#ifdef _WIN32
 addr.family=2;addr.addr=0x0100007f;addr.port=0;
 int size=sizeof(addr);
#else
 addr.sin_family=AF_INET;addr.sin_addr.s_addr=htonl(INADDR_LOOPBACK);addr.sin_port=0;
 socklen_t size=sizeof(addr);
#endif
 if(bind(listener,(void*)&addr,sizeof(addr))!=0||listen(listener,8)!=0||getsockname(listener,(void*)&addr,&size)!=0){
  closesocket(listener);platform_cleanup();print("No se pudo abrir el puerto local.\r\n");return 1;
 }
#ifdef _WIN32
 unsigned port=((addr.port&255u)<<8)|(addr.port>>8);
#else
 unsigned port=ntohs(addr.sin_port);
#endif
 decimal(number,port);append(append(host,"127.0.0.1:"),number);append(append(append(url,"http://"),host),"/");
 print("Abriendo ");print(url);print("\r\nMantener esta ventana abierta mientras usas el editor.\r\nSi no abre, copia la URL en Edge o Chrome.\r\nPara salir: guarda tu proyecto, cierra el editor y luego esta ventana.\r\n\r\n");
 launch_browser(url);
 for(;;){Sock client=accept(listener,0,0);if(client==BADSOCK)break;socket_timeout(client);answer(client);closesocket(client);}
 closesocket(listener);platform_cleanup();return 0;
}
#ifdef _WIN32
void entry(void){int result=run();if(result)pause_on_error();ExitProcess((unsigned)result);}
#else
int main(void){int result=run();if(result)pause_on_error();return result;}
#endif
