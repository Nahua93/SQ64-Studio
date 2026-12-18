const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const script=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8').split('<script>')[1].split('</script>')[0];
const context={console,Uint8Array,Map,Array,Date,Math,JSON,Error,btoa,atob,setTimeout,clearTimeout,document:{getElementById(){return {textContent:'',classList:{toggle(){}},style:{}}}}};
vm.createContext(context);
new Function(script);
vm.runInContext(script.split("$('discover').onclick=")[0],context);
const run=code=>vm.runInContext(code,context);
(async()=>{
 const result=run(`(()=>{for(const size of [1,7,8,512,3104,6176]){let raw=Uint8Array.from({length:size},(_,i)=>(i*151+129)%256);if(!raw.every((v,i)=>codec.unpack(codec.pack(raw),size)[i]===v))throw Error('codec');}
 let p=demo(),d=deserialize(serialize(p));if(!compare(p,d))throw Error('roundtrip');
 let a=p.patterns.get('0:0');for(let i=0;i<8;i++)setNote(a,1,60+i,90,50);if(getNote(a,1,67)!==1)throw Error('note');let threw=false;try{setNote(a,1,69)}catch{threw=true}if(!threw)throw Error('polyphony');setNote(a,1,67);if(getNote(a,1,67)!==0)throw Error('delete');
 let r=newPattern(3,0);setDrum(r,15,63,100,60);if(!(r[32+384*15+6*63+3]&128))throw Error('drum');
 return [codec.pack(new Uint8Array(512)).length,codec.pack(a).length,codec.pack(r).length]})()`);
 assert.equal(result.join(','),'586,3548,7059');
 const timings=run(`(()=>{const h=demo().header;tim.setBpm(h,122.5);if(tim.bpm(h)!==122.5)throw Error('tempo');tim.setBpm(h,120);for(let t of [0,3]){let a=newPattern(t,0);for(let len of [1,2,4,8,16,32,64]){tim.set(a,t,{length:len,speed:1,triplet:false,direction:2,poly:true});const f=tim.read(a,t);if(f.length!==len||f.speed!==1||f.direction!==2||!f.poly||f.triplet)throw Error('timing flags');if(tim.seconds(a,t,120).pattern!==len*.125)throw Error('duration');tim.set(a,t,{triplet:true});if(Math.abs(tim.seconds(a,t,120).pattern-len/12)>1e-9)throw Error('triplets');if(tim.read(a,t).direction!==2)throw Error('bits overwritten');}tim.setSwing(h,t,-25);if(tim.swing(h,t)!==-25)throw Error('signed swing');tim.setSwing(h,t,75);if(tim.swing(h,t)!==75)throw Error('signed swing');}return 'OK: lengths 1–64, BPM 0.1 resolution, note divisions, triplets, play modes, signed swing; flag preservation'} )()`);
 console.log(timings);
 await run(`(async()=>{channel=0;let device=demo(),mode=null,working=null,slot=null,saved=new Map(),calls=[],addressed=[];
 output={send(a){let f=a[6],idx=a[7],reply;calls.push(f);const ack=()=>codec.msg(0,0x23);
 if(f===0x11||f===0x1d){mode='read';working=f===0x11?device:(saved.get(idx)||device);reply=codec.msg(0,f===0x11?0x41:0x4d,...(f===0x11?[]:[idx]),...codec.pack(working.header))}
 else if(f===0x18||f===0x19){if(mode!=='read')throw Error('read state');let t=f===0x19?3:idx>>4,p=idx&15;reply=codec.msg(0,f===0x19?0x49:0x48,idx,...codec.pack(working.patterns.get(key(t,p))))}
 else if(f===0x41||f===0x4d){mode='write';slot=f===0x41?'current':idx;working={header:codec.unpack(a.slice(f===0x41?7:8,-1),512),patterns:new Map(),origin:'device'};reply=ack()}
 else if(f===0x48||f===0x49){addressed.push([f,idx]);if(mode!=='write')throw Error('write state');let t=f===0x49?3:idx>>4,p=idx&15;working.patterns.set(key(t,p),codec.unpack(a.slice(8,-1),t===3?6176:3104));reply=ack()}
 else if(f===0x70){if(mode==='write'){if(slot==='current')device=working;else saved.set(slot,working)}mode=null;reply=ack()}else throw Error('unexpected command '+f);
 setTimeout(()=>onReceive({data:reply}),0)}};
 let p=await readProject('current',()=>{});if(!compare(p,device)||p.patterns.size!==4)throw Error('read mismatch');
 setNote(p.patterns.get('0:0'),1,63);
 let previousCallCount=calls.length;
 for(const action of [()=>writeProject(p,'3'),()=>readProject('3',()=>{})]){
  let blocked=false;try{await action()}catch(e){blocked=e.message.includes('memorias deshabilitada')}if(!blocked)throw Error('Numbered memory operation allowed');
 }
 if(calls.length!==previousCallCount)throw Error('Rejected numbered memory operation sent MIDI');
 await writeProject(p,'current');let back=await readProject('current',()=>{});if(!compare(p,back))throw Error('write readback mismatch');
 if(calls.includes(0x4e))throw Error('delete command');
 if(getNote(device.patterns.get('0:0'),1,63)!==1||saved.size||calls.includes(0x4d)||calls.includes(0x1d))throw Error('Persistent memory addressed or buffer not updated');
 // Reproduce the user's A02 vs C08 scenario with distinct notes.
 const x=newProject();x.patterns.set('0:1',newPattern(0,1));x.patterns.set('2:7',newPattern(2,7));
 setNote(x.patterns.get('0:1'),0,60);setNote(x.patterns.get('2:7'),0,72);
 preparePlayback(x,2,7);const savedC=x.header.slice(224,240);preparePlayback(x,0,1);
 if(x.header[196]!==1||x.header[64]!==1||x.header[24]!==1||x.header[228]!==7||x.header[96]!==7||!exactBytes(savedC,x.header.slice(224,240)))throw Error('Wrong playback preparation');
 if(getNote(x.patterns.get('0:1'),0,60)!==1||getNote(x.patterns.get('2:7'),0,72)!==1)throw Error('Pattern data changed');
 syncMask(x);addressed.length=0;await writeProject(x,'current');
 if(!addressed.some(([f,id])=>f===0x48&&id===1)||!addressed.some(([f,id])=>f===0x48&&id===0x27))throw Error('Incorrect SQ-64 pattern address');
 const y=await readProject('current',()=>{});let report=patternReport(x,y);if(report.matching.length!==6||report.active.length)throw Error('Address report failed');
 y.header[196]=0;report=patternReport(x,y);if(report.matching.length!==6||report.active.join()!=='A02 → A01'||report.changed.length)throw Error('Selection discrepancy conflated with data');
 const z=clone(y);z.patterns.delete('0:1');z.patterns.set('1:7',newPattern(1,7));z.patterns.get('2:7')[32]^=1;report=patternReport(x,z);
 if(report.missing.join()!=='0:1'||report.extra.join()!=='1:7'||report.changed.join()!=='2:7')throw Error('Mismatch report');
 console.log('OK: A02 and C08 addressed independently; playback only updates chosen track and chain; report distinguishes content vs active selection.');
 console.log('OK: bytes 7-bit, exact payload lengths, 8-note chords, drums, export/import; simulated read-current, write-to-active-buffer, readback, numbered memory operations blocked.');
 })()`);
})().catch(e=>{console.error(e);process.exit(1)});
