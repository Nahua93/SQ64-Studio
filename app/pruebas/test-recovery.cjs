const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
class El{constructor(){this.children=[];this.style={setProperty(){}};const classes=new Set();this.classList={toggle(k,v){v?classes.add(k):classes.delete(k)},add(k){classes.add(k)},remove(k){classes.delete(k)},contains(k){return classes.has(k)}};this.value='';this.textContent='';this.disabled=false}
set innerHTML(v){this.children=[]}get innerHTML(){return ''}append(x){this.children.push(x)}replaceChildren(){this.children=[]}setAttribute(){}}
const nodes=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new El()]));
const ctx={console,Uint8Array,Map,Array,Date,Math,JSON,Error,btoa,atob,setTimeout,clearTimeout,document:{getElementById:id=>nodes[id],createElement(){return new El()},documentElement:{style:{setProperty(){}}}},window:{},performance:{now:()=>Date.now()},fixture:process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):null};
vm.createContext(ctx);vm.runInContext(html.split('<script>')[1].split('</script>')[0],ctx);
(async()=>{
 await vm.runInContext(`(async()=>{
 let original;
 if(fixture)original=deserialize(fixture);
 else{
   original=demo();original.origin='device';
   const bad=new Uint8Array(3104).fill(255);bad.set([0x4b,0,0x13,0]);bad.fill(0,4,20);bad.set(Array.from('Init Pattern',c=>c.charCodeAt(0)),4);
   const cycle=[0x13,0,0xff,0,0x4b,0];for(let i=20;i<480;i++)bad[i]=cycle[(i-20)%6];
   original.patterns.set('0:1',bad);syncMask(original);
 }
 const plan=recoveryPlan(original);
 if(plan.k!=='0:1'||plan.repaired.patterns.size!==4)throw Error('Wrong recovery target');
 if(plan.repaired.header[40]!==1||original.header[40]!==3)throw Error('Wrong mask');
 for(const [k,v] of plan.repaired.patterns)if(!exactBytes(v,original.patterns.get(k)))throw Error('Valid pattern modified');
 if(original.patterns.size!==5)throw Error('Original changed');
 for(const modify of [p=>p.header[196]=1,p=>p.header[64]=1,p=>p.patterns.get('0:1')[500]=0,p=>{p.patterns.set('1:1',p.patterns.get('0:1').slice());syncMask(p)}]){
   const p=clone(original);modify(p);let stopped=false;try{recoveryPlan(p)}catch{stopped=true}if(!stopped)throw Error('Unsafe plan accepted');
 }
 channel=0;let device=clone(original),mode=null,working=null,calls=[],backups=[];
 output={send(a){
   const f=a[6],id=a[7];calls.push(f);let reply;
   const ack=()=>codec.msg(0,0x23);
   if(f===0x11){mode='read';reply=codec.msg(0,0x41,...codec.pack(device.header))}
   else if(f===0x18||f===0x19){const k=key(f===0x19?3:id>>4,id&15);reply=codec.msg(0,f===0x19?0x49:0x48,id,...codec.pack(device.patterns.get(k)))}
   else if(f===0x41){mode='write';working={header:codec.unpack(a.slice(7,-1),512),patterns:new Map(),origin:'device'};reply=ack()}
   else if(f===0x48||f===0x49){if(mode!=='write')throw Error('unexpected write');const k=key(f===0x49?3:id>>4,id&15);if(k==='0:1')throw Error('corrupt block was sent');working.patterns.set(k,codec.unpack(a.slice(8,-1),f===0x49?6176:3104));reply=ack()}
   else if(f===0x70){if(mode==='write'){device=working;syncMask(device)}mode=null;reply=ack()}
   else throw Error('unexpected '+f);
   setTimeout(()=>onReceive({data:reply}),0)
 }};
 project=clone(original);track=0;pattern=1;render();
 download=p=>backups.push(clone(p));ask=async()=>false;
 await $('repair').onclick();
 if(calls.includes(0x41)||backups.length!==1||!sameProjectExact(backups[0],original))throw Error('Cancellation or backup failed');
 device.header[20]^=1;ask=async()=>true;
 await $('repair').onclick();
 if(calls.includes(0x41)||backups.length!==1)throw Error('Changed destination not detected');
 device=clone(original);
 await $('repair').onclick();
 if(!sameProjectExact(device,plan.repaired)||!sameProjectExact(project,plan.repaired)||backups.length!==2)throw Error('Repair not verified');
 if(!$('status').textContent.includes('Recuperación comprobada'))throw Error($('status').textContent);
 if(calls.filter(f=>f===0x41).length!==1||calls.some(f=>f===0x4d))throw Error('Unexpected memory write');
 })()`,ctx);
 assert.equal(nodes.repair.classList.contains('hidden'),true);
 assert.equal(nodes.write.disabled,false);
 console.log('OK: corruption fingerprint; exact snapshot; cancellation; active/chain safeguards; backup; omission of damaged A02; byte-exact other blocks, active buffer only. '+(ctx.fixture?'Actual user capture used.':'Synthetic fixture used.'));
})().catch(e=>{console.error(e);process.exit(1)});
