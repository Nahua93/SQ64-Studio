# Windows VERSIONINFO resource with visible author credit in Explorer Details.
import struct
from pathlib import Path
def w(s):return (s+'\0').encode('utf-16le')
def pad(b):return b+bytes((-len(b))%4)
def block(key,value=b'',children=(),kind=0,units=None):
 b=pad(bytes(6)+w(key))+value
 if children:b=pad(b)+b''.join(pad(c) for c in children)
 return struct.pack('<HHH',len(b),len(value) if units is None else units,kind)+b[6:]
def string(key,value):return block(key,w(value),kind=1,units=len(value)+1)
strings={'CompanyName':'Oliver Velazquez','FileDescription':'SQ64 Studio - Editor de patrones','FileVersion':'0.2.9.0','InternalName':'SQ64 Studio','OriginalFilename':'SQ64_Studio.exe','ProductName':'SQ64 Studio','ProductVersion':'0.2.9','Comments':'Desarrollado por Oliver Velazquez | lic.velazquezr1@gmail.com'}
fixed=struct.pack('<13I',0xFEEF04BD,0x10000,2,9<<16,2,9<<16,0x3f,0,0x40004,1,0,0,0)
table=block('080A04B0',children=[string(k,v) for k,v in strings.items()],kind=1)
sfi=block('StringFileInfo',children=[table],kind=1)
vfi=block('VarFileInfo',children=[block('Translation',struct.pack('<HH',0x080A,1200))],kind=1)
vi=block('VS_VERSION_INFO',fixed,[sfi,vfi])
def directory(id,target,sub=True):return struct.pack('<IIHHHHII',0,0,0,0,0,1,id,target|(0x80000000 if sub else 0))
data=directory(16,24)+directory(1,48)+directory(0x080a,72,False)+struct.pack('<IIII',88,len(vi),1200,0)+vi
Path('version.bin').write_bytes(data)
