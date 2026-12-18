const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
class El{constructor(){this.children=[];this.style={setProperty(){}};const classes=new Set();this.classList={toggle(k,v){v?classes.add(k):classes.delete(k)},add(k){classes.add(k)},remove(k){classes.delete(k)},contains(k){return classes.has(k)}};this.value='';this.textContent='';this.disabled=false;this.checked=false}
set innerHTML(v){this.children=[]}get innerHTML(){return ''}append(x){this.children.push(x)}replaceChildren(){this.children=[]}setAttribute(){}showModal(){this.open=true}close(){this.open=false}}
const nodes=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new El()]));
const ctx={console,Uint8Array,Map,Array,Date,Math,JSON,Error,btoa,atob,setTimeout,clearTimeout,document:{getElementById:id=>nodes[id],createElement(){return new El()},documentElement:{style:{setProperty(){}}}},window:{},performance:{now:()=>Date.now()}};
vm.createContext(ctx);vm.runInContext(html.split('<script>')[1].split('</script>')[0],ctx);
const run=s=>vm.runInContext(s,ctx);
function vlq(n){let out=[n&127];while(n>>=7)out.unshift(128|(n&127));return out}
const ev=(delta,...bytes)=>[...vlq(delta),...bytes];
function chunk(tag,values){const head=Buffer.alloc(8);head.write(tag);head.writeUInt32BE(values.length,4);return Buffer.concat([head,Buffer.from(values)])}
function smf(format,tracks,division=480){const header=Buffer.alloc(6);header.writeUInt16BE(format);header.writeUInt16BE(tracks.length,2);header.writeUInt16BE(division,4);return Uint8Array.from(Buffer.concat([chunk('MThd',header),...tracks.map(t=>chunk('MTrk',t))]))}
const name=n=>ev(0,255,3,n.length,...Buffer.from(n)),eot=d=>ev(d,255,47,0);
const melody=[...name('Lead'),...ev(0,255,81,3,7,161,32),...ev(0,0x90,60,100),...ev(0,64,90),...ev(120,0x80,60,0),...ev(0,64,0),...ev(8040,0x90,67,110),...ev(240,0x90,67,0),...eot(0)];
ctx.midi0=smf(0,[melody]);
ctx.midi1=smf(1,[[...ev(0,255,81,3,6,26,128),...ev(480,255,81,3,7,161,32),...eot(0)],[...name('Drums'),...ev(0,0x99,36,100),...ev(0,42,100),...ev(60,0x89,36,0),...ev(0,42,0),...eot(420)]]);
ctx.bad=ctx.midi0.slice(0,-1);ctx.smpte=smf(0,[melody],0xe728);
(async()=>{
 run(`(()=>{
  const m=parseMidiFile(midi0);if(m.format!==0||m.ppq!==480||m.tempo!==120||m.sources.length!==1||m.sources[0].notes.length!==3)throw Error('format 0/running status parse');
  const base=newProject(),before=clone(base),cfg={sourceIndex:0,target:0,start:1,division:16,chunkSize:64,trim:false,useTempo:true,makeChain:true};
  const plan=midiImportPlan(base,m,cfg);
  if(!sameProjectExact(base,before)||plan.used.join()!=='0:1,0:2'||plan.total!==70||plan.placed!==3||plan.clipped!==1)throw Error('split or gate');
  const a=plan.result.patterns.get('0:1'),b=plan.result.patterns.get('0:2');
  if(a[20]!==64||b[20]!==6||getNote(a,0,60)!==1||getNote(a,0,64)!==1||getNote(b,4,67)!==1||plan.result.header[196]!==1||plan.result.header[24]!==2||plan.result.header[65]!==2)throw Error('address/note/chain');
  if(!exactBytes(base.patterns.get('1:0'),plan.result.patterns.get('1:0')))throw Error('another track changed');
  const m1=parseMidiFile(midi1);if(m1.format!==1||m1.tempo!==150||m1.tempoChanges!==1||m1.sources[0].channel!==9)throw Error('format 1/tempo');
  const d=midiImportPlan(base,m1,{...cfg,target:3,start:0});if(d.drumMap.get(36)!==0||d.drumMap.get(42)!==1||!(d.result.patterns.get('3:0')[35]&128)||!(d.result.patterns.get('3:0')[419]&128))throw Error('drum map');
  let stopped=false;try{midiImportPlan(base,m,{...cfg,start:15,chunkSize:16})}catch(e){stopped=e.message.includes('caben')}if(!stopped)throw Error('overflow not detected');
  const trim=midiImportPlan(base,m,{...cfg,start:15,chunkSize:16,trim:true});if(trim.lost!==1||trim.total!==16||trim.used.join()!=='0:15')throw Error('trim');
  const dense={...m,sources:[{...m.sources[0],end:120,notes:Array.from({length:10},(_,i)=>({note:48+i,velocity:100+i,start:0,end:120,channel:0}))}]};
  const densePlan=midiImportPlan(base,dense,{...cfg,start:0});if(densePlan.placed!==8||densePlan.polyDropped!==2)throw Error('polyphony limit');
  const protectedProject=clone(base),opaque=new Uint8Array(3104).fill(255);protectedProject.patterns.set('0:1',opaque);syncMask(protectedProject);
  stopped=false;try{midiImportPlan(protectedProject,m,cfg)}catch(e){stopped=e.message.includes('protegido')}if(!stopped)throw Error('opaque overwritten');
  for(const raw of [bad,smpte,new Uint8Array(14)]){let failed=false;try{parseMidiFile(raw)}catch{failed=true}if(!failed)throw Error('bad MIDI accepted')}
 })()`);
 const b=ctx.midi0;
 nodes.midiFile.files=[{name:'Original-Test.mid',size:b.length,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}];
 await nodes.midiFile.onchange();assert.equal(nodes.midiImportDialog.open,true);assert.match(nodes.midiPreview.textContent,/70 pasos/);assert.equal(nodes.midiApply.disabled,false);
 nodes.midiTarget.value='2';nodes.midiStart.value='7';nodes.midiTarget.onchange();assert.match(nodes.midiPreview.textContent,/C08, C09/);nodes.midiApply.onclick();assert.equal(nodes.midiImportDialog.open,false);assert.match(nodes.patternHint.textContent,/Editando C08.*C08/);assert.match(nodes.patternCount.textContent,/6 \/ 64/);
 nodes.undo.onclick();assert.match(nodes.patternCount.textContent,/4 \/ 64/);
 console.log('OK: SMF format 0/1, running status, tempo, channels, quantization, split, transpose-free pitches/velocity/gates, percussion map, capacity, protected blocks, 8-note limit, malformed files, local UI import and undo.');
})().catch(e=>{console.error(e);process.exit(1)});
