const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
class El{constructor(){this.children=[];this.style={setProperty(){}};const classes=new Set();this.classList={toggle(k,v){v?classes.add(k):classes.delete(k)},add(k){classes.add(k)},remove(k){classes.delete(k)},contains(k){return classes.has(k)}};this.value='';this.textContent='';this.disabled=false}
set innerHTML(v){this.children=[]} get innerHTML(){return ''} append(x){this.children.push(x)}replaceChildren(){this.children=[]}setAttribute(){} }
const nodes=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new El()]));
let ctx={console,Uint8Array,Map,Array,Date,Math,JSON,Error,btoa,atob,setTimeout,clearTimeout,document:{getElementById(id){if(!nodes[id])throw Error('Missing ID '+id);return nodes[id]},createElement(){return new El()},documentElement:{style:{setProperty(){}}}},window:{},performance:{now:()=>Date.now()}};
vm.createContext(ctx);vm.runInContext(html.split('<script>')[1].split('</script>')[0],ctx);
const run=s=>vm.runInContext(s,ctx);
(async()=>{
 await run(`(async()=>{
   channel=0;
   const original=Uint8Array.from({length:3104},(_,i)=>(i*151+129)%256);
   original.set([0x4b,0,0x13,0]);codec.setName(original,'Init Pattern');
   // An undocumented block is not parsed using documented length/note offsets.
   original[20]=0xff;
   const device=demo();device.origin='device';device.patterns.set('0:1',original);syncMask(device);
   let commands=[],fault='';
   output={send(a){commands.push(a[6]);let f=a[6],id=a[7],reply;
     if(f===0x11)reply=codec.msg(0,0x41,...codec.pack(device.header));
     else if(f===0x18||f===0x19){
       const raw=device.patterns.get(key(f===0x19?3:id>>4,id&15)).slice();
       if(id===1&&fault==='tag')raw[0]=0x4c;
       if(id===1&&fault==='size')reply=codec.msg(0,0x48,id,...codec.pack(raw).slice(0,-1));
       else reply=codec.msg(0,f===0x19?0x49:0x48,id===1&&fault==='index'?2:id,...codec.pack(raw));
     }else if(f===0x70)reply=codec.msg(0,0x23);
     else throw Error('Unexpected write command');
     setTimeout(()=>onReceive({data:reply}),0);
   }};
   const read=await readProject('current',()=>{});
   if(read.patterns.size!==5||opaqueKeys(read).join()!=='0:1')throw Error('incomplete read');
   if(!compare(read,device)||commands.at(-1)!==0x70)throw Error('read integrity or close');
   const exported=serialize(read), imported=deserialize(exported);
   if(!compare(imported,device)||!original.every((b,i)=>imported.patterns.get('0:1')[i]===b))throw Error('opaque bytes changed');
   let count=commands.length;
   try{await writeProject(imported,'current');throw Error('unprotected write')}catch(e){if(!e.message.includes('Escritura bloqueada'))throw e}
   if(commands.length!==count)throw Error('write emitted MIDI');
   fault='tag';const unexpected=await readProject('current',()=>{});if(opaqueKeys(unexpected).join()!=='0:1'||unexpected.patterns.get('0:1')[0]!==0x4c)throw Error('unknown tag not preserved');
   for(const failure of ['size','index']){
     fault=failure;let caught=false;
     try{await readProject('current',()=>{})}catch(e){caught=true}
     if(!caught||commands.at(-1)!==0x70)throw Error('invalid transfer not stopped '+failure);
   }
   fault='';
   project=imported;track=0;pattern=1;page=0;render();
   const before=serialize(project);$('clearPattern').disabled||(()=>{throw Error('clear enabled')})();
   $('patternName').onchange({target:{value:'changed'}});
   $('newPattern').onclick();
   if(before!==serialize(project))throw Error('opaque edited');
   // A normal source must never overwrite an opaque destination.
   project=demo();project.origin='device';track=0;pattern=0;render();
   const originalAsk=ask,originalDownload=download;
   let backedUp=false;
   ask=async()=>true;download=p=>{backedUp=compare(p,device)};
   count=commands.length;$('backupBefore').checked=true;
   await $('write').onclick();
   ask=originalAsk;download=originalDownload;
   if(!backedUp||commands.slice(count).some(f=>![0x11,0x18,0x19,0x70].includes(f)))throw Error('unsafe destination');
   project=imported;track=0;pattern=1;render();
 })()`);
 assert.equal(nodes.write.disabled,true);
 assert.equal(nodes.clearPattern.disabled,true);
 assert.equal(nodes.newPattern.disabled,true);
 assert.equal(nodes.opaque.classList.contains('hidden'),false);
 assert.equal(nodes.editorBody.classList.contains('hidden'),true);
 assert.match(nodes.opaqueInfo.textContent,/4B 00 13 00.*3104/);
 assert.match(nodes.patterns.children[0].children[2].textContent,/02 !/);
 assert.match(nodes.writeGuard.textContent,/Pista A · patrón 2/);
 console.log('OK: alternative header read, exact backup/reopen, unknown tag preserved, invalid index/length rejected, session closed, opaque edit protected, source and destination writes blocked.');
})().catch(e=>{console.error(e);process.exit(1)});
