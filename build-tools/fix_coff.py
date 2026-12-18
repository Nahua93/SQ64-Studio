"""Convert GCC's ELF64 object to COFF, fixing the PC-relative x86_64 conversion.
Only position-relative relocations are accepted; no absolute address assumptions.
"""
import struct,sys,subprocess
from pathlib import Path
src,dst=map(Path,sys.argv[1:])
subprocess.run(['objcopy','-O','pe-x86-64',str(src),str(dst)],check=True)
e=src.read_bytes(); c=bytearray(dst.read_bytes())
assert e[:6]==b'\x7fELF\x02\x01'
shoff=struct.unpack_from('<Q',e,40)[0]
entsize,num,shstrings=struct.unpack_from('<HHH',e,58)
sh=[struct.unpack_from('<IIQQQQIIQQ',e,shoff+i*entsize) for i in range(num)]
string=sh[shstrings]; names=e[string[4]:string[4]+string[5]]
def z(buf,off):return buf[off:buf.index(b'\0',off)].decode()
def sname(i):return z(names,sh[i][0])
# Relocation data by section and offset, including ELF addends.
rel={}
for i,h in enumerate(sh):
 if h[1]!=4:continue
 for k in range(h[4],h[4]+h[5],h[9]):
  off,info,a=struct.unpack_from('<QQq',e,k); typ=info&0xffffffff
  assert typ in (2,4),(sname(i),off,typ,a)
  # Resolve the ELF target from its symbol table. Section symbols have no
  # name, so resolve against a COFF symbol in that same section instead.
  es=sh[h[6]]; st=sh[es[6]]; strings=e[st[4]:st[4]+st[5]]
  no,si,other,sec,val,sz=struct.unpack_from('<IBBHQQ',e,es[4]+(info>>32)*es[9])
  rel[sname(h[7]),off]=(a,z(strings,no),sec,val,si&15)
machine,n,_,symoff,syms,opts,_=struct.unpack_from('<HHIIIHH',c)
assert machine==0x8664
strtab=c[symoff+18*syms:]
fixed=set()
coff_sections={}
for i in range(n):
 h=20+opts+i*40
 name=c[h:h+8].split(b'\0')[0].decode()
 if name.startswith('/'):name=z(strtab,int(name[1:]))
 coff_sections[name]=i+1
coff_symbols=[]
idx=0
while idx<syms:
 p=symoff+18*idx; raw=c[p:p+8]
 name=z(strtab,struct.unpack_from('<I',raw,4)[0]) if raw[:4]==b'\0'*4 else raw.split(b'\0')[0].decode()
 val,sec,typ,cls,naux=struct.unpack_from('<IhHBB',c,p+8)
 coff_symbols.append((idx,name,val,sec,cls))
 idx+=1+naux
for i in range(n):
 h=20+opts+i*40
 name=c[h:h+8].split(b'\0')[0].decode()
 if name.startswith('/'):name=z(strtab,int(name[1:]))
 _,_,size,praw,prel,_,nr,_,_=struct.unpack_from('<IIIIIIHHI',c,h+8)
 for j in range(nr):
  p=prel+j*10;off,sym,typ=struct.unpack_from('<IIH',c,p)
  a,ename,esec,eval,etype=rel[name,off];assert off+4<=size
  csec=0 if esec==0 else coff_sections[sname(esec)]
  if etype==3:
   candidates=[x for x in coff_symbols if x[3]==csec and x[4] in (2,3)]
   target=min(candidates,key=lambda x:x[2])
  else:
   candidates=[x for x in coff_symbols if x[1]==ename and x[3]==csec and x[2]==eval]
   assert len(candidates)==1,(ename,csec,eval,candidates)
   target=candidates[0]
  struct.pack_into('<I',c,p+4,target[0])
  a+=eval-target[2]
  struct.pack_into('<H',c,p+8,4)
  struct.pack_into('<i',c,praw+off,a+4)
  fixed.add((name,off))
assert fixed==set(rel),(fixed,set(rel))
dst.write_bytes(c)
print('Verified and translated',len(fixed),'PC-relative relocations:',dst.name)
