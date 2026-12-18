/* Execute the built PE x64 machine code in a Linux test process, replacing
   only its Windows system API imports with ABI-compatible test wrappers.
   This validates the actual linked image and server without claiming the
   Windows loader, browser, drivers, or physical hardware are tested. */
#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#include <unistd.h>
#include <sys/mman.h>
#include <sys/socket.h>
#include <sys/time.h>
#include <signal.h>
#define MS __attribute__((ms_abi))
static MS void winExitProcess(unsigned code){_exit(code);}
static MS void *winGetStdHandle(unsigned id){return (void*)(uintptr_t)(id==(unsigned)-10?0:1);}
static MS int winWriteFile(void* h,const void* b,unsigned n,unsigned* out,void*o){(void)o;ssize_t x=write((int)(uintptr_t)h,b,n);*out=x<0?0:(unsigned)x;return x>=0;}
static MS int winReadFile(void*h,void*b,unsigned n,unsigned*out,void*o){(void)o;ssize_t x=read((int)(uintptr_t)h,b,n);*out=x<0?0:(unsigned)x;return x>=0;}
static MS int winSetConsoleTitleW(const uint16_t* title){(void)title;return 1;}
static MS int winWSAStartup(unsigned short version,void*data){if(version!=0x202)abort();memset(data,0,408);return 0;}
static MS int winWSACleanup(void){return 0;}
static MS uintptr_t winSocket(int a,int b,int c){return (uintptr_t)socket(a,b,c);}
static MS int winBind(uintptr_t s,const void*a,int n){return bind((int)s,a,n);}
static MS int winListen(uintptr_t s,int n){return listen((int)s,n);}
static MS int winGetsockname(uintptr_t s,void*a,int*n){return getsockname((int)s,a,(socklen_t*)n);}
static MS uintptr_t winAccept(uintptr_t s,void*a,int*n){return (uintptr_t)accept((int)s,a,(socklen_t*)n);}
static MS int winRecv(uintptr_t s,char*b,int n,int flags){return recv((int)s,b,n,flags);}
static MS int winSend(uintptr_t s,const char*b,int n,int flags){return send((int)s,b,n,flags);}
static MS int winSetsockopt(uintptr_t s,int level,int opt,const char*b,int n){if(level!=0xffff||n!=4)abort();int ms=*(const int*)b;struct timeval tv={ms/1000,(ms%1000)*1000};return setsockopt((int)s,SOL_SOCKET,opt==0x1006?SO_RCVTIMEO:SO_SNDTIMEO,&tv,sizeof(tv));}
static MS int winClosesocket(uintptr_t s){return close((int)s);}
static MS uintptr_t winShellExecuteW(void*h,const uint16_t*verb,const uint16_t*url,const uint16_t*p,const uint16_t*d,int show){
 (void)h;(void)verb;(void)p;(void)d;(void)show;
 char u[80];int i=0;while(url[i]&&i<79){u[i]=(char)url[i];i++;}u[i]=0;
 if(strncmp(u,"http://127.0.0.1:",17)!=0)abort();
 fprintf(stderr,"Browser launch verified: %s\n",u);return 42;
}
static void* import(const char* name){
#define F(n,f) if(!strcmp(name,n))return(void*)f
 F("ExitProcess",winExitProcess);F("GetStdHandle",winGetStdHandle);F("WriteFile",winWriteFile);F("ReadFile",winReadFile);F("SetConsoleTitleW",winSetConsoleTitleW);F("WSAStartup",winWSAStartup);F("WSACleanup",winWSACleanup);F("socket",winSocket);F("bind",winBind);F("listen",winListen);F("getsockname",winGetsockname);F("accept",winAccept);F("recv",winRecv);F("send",winSend);F("setsockopt",winSetsockopt);F("closesocket",winClosesocket);F("ShellExecuteW",winShellExecuteW);
 fprintf(stderr,"Unknown import %s\n",name);abort();
}
static uint32_t u32(const unsigned char*p){uint32_t v;memcpy(&v,p,4);return v;}
static uint16_t u16(const unsigned char*p){uint16_t v;memcpy(&v,p,2);return v;}
static uint64_t u64(const unsigned char*p){uint64_t v;memcpy(&v,p,8);return v;}
int main(int argc,char**argv){
 if(argc!=2)return 2;
 signal(SIGPIPE,SIG_IGN);FILE*f=fopen(argv[1],"rb");if(!f)return 2;
 fseek(f,0,SEEK_END);long sz=ftell(f);rewind(f);unsigned char*b=malloc(sz);if(fread(b,1,sz,f)!=(size_t)sz)return 3;fclose(f);
 unsigned char*pe=b+u32(b+0x3c),*opt=pe+24;
 if(memcmp(pe,"PE\0\0",4)||u16(pe+4)!=0x8664||u16(opt)!=0x20b)return 4;
 uint32_t image_size=u32(opt+56);unsigned char*img=mmap(NULL,image_size,PROT_READ|PROT_WRITE|PROT_EXEC,MAP_PRIVATE|MAP_ANONYMOUS,-1,0);
 if(img==MAP_FAILED)return 5;
 unsigned char*sect=opt+u16(pe+20);
 for(int i=0;i<u16(pe+6);i++,sect+=40){
   uint32_t va=u32(sect+12),rawsz=u32(sect+16),raw=u32(sect+20);
   if(raw&&rawsz){if((uint64_t)raw+rawsz>(uint64_t)sz||(uint64_t)va+rawsz>image_size)return 6;memcpy(img+va,b+raw,rawsz);}
 }
 unsigned char*imp=img+u32(opt+120);for(;u32(imp)||u32(imp+12);imp+=20){
   unsigned char*th=img+u32(imp),*iat=img+u32(imp+16);
   for(;u64(th);th+=8,iat+=8){const char*name=(const char*)img+u64(th)+2;void*fn=import(name);memcpy(iat,&fn,8);}
 }
 uint32_t entry_rva=u32(opt+16);free(b);void (MS *entry)(void)=(void*)(img+entry_rva);entry();return 0;
}
