const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
class El{constructor(){this.children=[];this.style={setProperty(){}};const classes=new Set();this.classList={toggle(k,v){v?classes.add(k):classes.delete(k)},add(k){classes.add(k)},remove(k){classes.delete(k)},contains(k){return classes.has(k)}};this.value='';this.textContent='';this.disabled=false;this.checked=false}
set innerHTML(v){this.children=[]}get innerHTML(){return ''}append(x){this.children.push(x)}replaceChildren(){this.children=[]}setAttribute(){}}
const nodes=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new El()]));
const ctx={console,Uint8Array,Map,Array,Date,Math,JSON,Error,btoa,atob,setTimeout,clearTimeout,document:{getElementById:id=>nodes[id],createElement(){return new El()},documentElement:{style:{setProperty(){}}}},window:{},performance:{now:()=>Date.now()},fixture:process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):null};
vm.createContext(ctx);vm.runInContext(html.split('<script>')[1].split('</script>')[0],ctx);
(async()=>{
 await vm.runInContext(`(async()=>{
 channel=0;
 let device=demo(),slots=new Map(),calls=[],mode=null,working=null,target=null,fault=false,backups=[];
 device.origin='device';const sourceBefore=clone(device);
 output={send(a){
   calls.push(a.slice());const f=a[6],id=a[7],ack=()=>codec.msg(0,0x23);
   let reply;
   if(f===0x11||f===0x1d){
     mode='read';working=f===0x11?device:slots.get(id)||device;
     reply=fault?codec.msg(0,0x30):codec.msg(0,f===0x11?0x41:0x4d,...(f===0x11?[]:[id]),...codec.pack(working.header));
   }else if(f===0x18||f===0x19){
     const k=key(f===0x19?3:id>>4,id&15);
     reply=codec.msg(0,f===0x19?0x49:0x48,id,...codec.pack(working.patterns.get(k)));
   }else if(f===0x41||f===0x4d){
     mode='write';target=f===0x41?'current':id;working={header:codec.unpack(a.slice(f===0x41?7:8,-1),512),patterns:new Map(),origin:'device'};reply=ack();
   }else if(f===0x48||f===0x49){
     if(mode!=='write')throw Error('unexpected write');working.patterns.set(key(f===0x49?3:id>>4,id&15),codec.unpack(a.slice(8,-1),f===0x49?6176:3104));reply=ack();
   }else if(f===0x70){if(mode==='write'){syncMask(working);if(target==='current')device=working;else slots.set(target,working)}mode=null;reply=ack()}
   else throw Error('unexpected '+f);
   setTimeout(()=>onReceive({data:reply}),0)
 }};
 ask=async()=>true;download=p=>backups.push(clone(p));
 project=newProject();setNote(project.patterns.get('0:0'),0,60);render();
 if($('write').disabled)throw Error('Local project cannot be sent');
 const originalLocal=clone(project);
 $('backupBefore').checked=false;fault=true;
 await $('write').onclick();
 if(calls[0][6]!==0x41||calls.some(a=>[0x11,0x1d,0x18,0x19,0x4d].includes(a[6])))throw Error('Buffer write depended on read or addressed memory');
 if(!sameProjectExact(device,originalLocal)||slots.size||backups.length)throw Error('Wrong write destination');
 if(!$('lastWrite').textContent.includes('ACK recibido')||!$('lastWrite').textContent.includes('guardado manual')||$('verify').disabled)throw Error('No ACK recorded');
 await $('verify').onclick();
 if(!$('status').textContent.includes('solo falló la lectura')||!sameProjectExact(project,originalLocal))throw Error('Verify failure changed source or invalidated write');
 fault=false;
 await $('verify').onclick();
 if(!$('lastWrite').textContent.includes('comprobado')||!sameProjectExact(project,originalLocal))throw Error('Verification failed or replaced source');
 $('backupBefore').checked=true;fault=true;const before=calls.length;
 await $('write').onclick();
 if(calls.slice(before).some(a=>[0x41,0x4d,0x48,0x49].includes(a[6]))||!$('status').textContent.includes('Falló el respaldo'))throw Error('Optional backup failure did not stop backed-up write');
 fault=false;const start=calls.length;
 await $('write').onclick();
 if(!backups.length||calls[start][6]!==0x11||!calls.slice(start).some(a=>a[6]===0x41)||!sameProjectExact(device,originalLocal)||slots.size)throw Error('Optional backup and write failed');
 let captured=fixture?deserialize(fixture):newProject();
 const raw=new Uint8Array(3104).fill(255);codec.setName(raw,'Init Pattern');
 captured.patterns.set('0:1',raw);syncMask(captured);captured.origin='device';
 const imported=deserialize(serialize(captured));
 if(!isOpaque(0,imported.patterns.get('0:1'))||!exactBytes(raw,imported.patterns.get('0:1')))throw Error('FF block was lost');
 project=imported;track=0;pattern=1;render();
 if(!$('write').disabled||$('resolveOpaque').disabled)throw Error('Protected source policy');
 const prior=clone(project),count=calls.length;
 await $('resolveOpaque').onclick();
 if(calls.length!==count||!sameProjectExact(backups.at(-1),prior)||project.patterns.has('0:1')||project.patterns.size!==4||$('write').disabled)throw Error('Local removal did not preserve/enable');
 for(const [k,v] of project.patterns)if(!exactBytes(v,prior.patterns.get(k)))throw Error('A valid pattern changed');
 $('undo').onclick();
 if(!sameProjectExact(project,prior)||!$('write').disabled)throw Error('Undo did not restore original');
 const linked=clone(prior);linked.header[196]=1;
 const res=resolveLocalBlock(linked,0,1);
 if(!res.replaced||isOpaque(0,res.result.patterns.get('0:1'))||res.result.header[196]!==1)throw Error('Referenced block replacement');
 })()`,ctx);
 assert.equal(nodes.slot,undefined);assert.equal(nodes.writeSlot,undefined);
 console.log('OK: offline project direct write with unreadable device, active buffer only with explicit manual-save warning, separate check, optional backup failure, FF block preserved, local discard and undo, referenced replacement.');
})().catch(e=>{console.error(e);process.exit(1)});
