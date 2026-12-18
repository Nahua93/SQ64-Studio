import subprocess,re,http.client,socket,sys
from pathlib import Path
case=sys.argv[1:]
p=subprocess.Popen(case,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
try:
 for _ in range(12):
  line=p.stdout.readline()
  if not line: raise RuntimeError(f'Process died: {p.poll()} {p.stderr.read()}')
  m=re.search(r'http://127\.0\.0\.1:(\d+)/',line)
  if m: break
 else: raise RuntimeError('No URL')
 port=int(m.group(1));expected=(Path(__file__).resolve().parent.parent/'app/index.html').read_bytes()
 def req(path,host=None,method='GET'):
  c=http.client.HTTPConnection('127.0.0.1',port,timeout=5)
  c.request(method,path,headers={'Host':host} if host else {})
  r=c.getresponse();res=r.status,r.getheaders(),r.read();c.close();return res
 status,headers,data=req('/')
 assert status==200 and data==expected
 assert dict(headers)['Permissions-Policy']=='midi=(self)'
 assert req('/index.html')[2]==expected
 assert req('/favicon.ico')[0]==404
 assert req('/',host='misleading.example')[0]==403
 assert req('/',method='POST')[0]==404
 # Browser request split into separate packets; server waits for full header.
 with socket.create_connection(('127.0.0.1',port),timeout=5) as s:
  s.sendall(b'GET / HTTP/1.1\r\n')
  s.sendall(f'Host: 127.0.0.1:{port}\r\n\r\n'.encode())
  r=http.client.HTTPResponse(s);r.begin();assert r.status==200 and r.read()==expected
 print('OK: exact embedded HTML, host protection, MIDI permission policy, HTTP handling, fragmented request:',case)
finally:
 p.terminate();out,err=p.communicate(timeout=5)
 print(err)
