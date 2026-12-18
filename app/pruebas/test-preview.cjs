const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8');
class El{
 constructor(){this.children=[];this.style={setProperty(){}};this.classList={toggle(){},add(){},remove(){}};this.value='';this.textContent='';this.disabled=false}
 set innerHTML(v){this.children=[]} get innerHTML(){return ''}
 append(x){this.children.push(x)}replaceChildren(){this.children=[]}setAttribute(){}
}
const nodes=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new El()]));
const audio=[],timers=new Map();let timerId=0,delayedResume=null,requests=0;
class Param{
 constructor(){this.value=0;this.events=[]}
 setValueAtTime(v,t){this.events.push([v,t])}
 linearRampToValueAtTime(v,t){this.events.push([v,t])}
 exponentialRampToValueAtTime(v,t){this.events.push([v,t])}
}
class FakeAudio{
 constructor(){this.destination={};this.currentTime=5;this.oscillators=[];this.gains=[];this.closed=false;audio.push(this)}
 resume(){return delayedResume||Promise.resolve()}
 close(){this.closed=true;return Promise.resolve()}
 createGain(){const g={gain:new Param(),connect(){},disconnect(){this.disconnected=true}};this.gains.push(g);return g}
 createOscillator(){const o={frequency:new Param(),starts:[],stops:[],connect(){},start(t){this.starts.push(t)},stop(t){this.stops.push(t)}};this.oscillators.push(o);return o}
}
const context={console,Uint8Array,Map,Array,Date,Math,JSON,Error,btoa,atob,setTimeout(fn,ms){timers.set(++timerId,{fn,ms});return timerId},clearTimeout(id){timers.delete(id)},document:{getElementById(id){if(!nodes[id])throw Error('Missing ID '+id);return nodes[id]},createElement(){return new El()},documentElement:{style:{setProperty(){}}}},window:{AudioContext:FakeAudio},navigator:{requestMIDIAccess(){requests++;throw Error('Preview must not request MIDI')}},performance:{now:()=>Date.now()}};
vm.createContext(context);vm.runInContext(html.split('<script>')[1].split('</script>')[0],context);
const {newPattern,setNote,setDrum,tim,previewPlan}=context.window.SQ64;
(async()=>{
 const a=newPattern(0,0);tim.set(a,0,{length:4,speed:1});setNote(a,0,69,100,75);setNote(a,0,72,80,50);setNote(a,2,60,127,100);setNote(a,5,50,100,75);setNote(a,1,61,100,75);a[32+48+4]&=~4;
 const raw=a.slice();let plan=previewPlan(a,0,120);assert.equal(plan.step,.125);assert.equal(plan.duration,.5);
 assert.equal(plan.events.length,3);assert.deepEqual([...plan.events.map(e=>e.note)],[69,72,60]);assert.equal(plan.events[0].gate,.75);assert.equal(plan.events[0].velocity,200/254);assert.deepEqual(a,raw);
 tim.set(a,0,{triplet:true});assert.ok(Math.abs(previewPlan(a,0,120).step-1/12)<1e-12);
 const d=newPattern(3,0);setDrum(d,15,1,100,75);assert.equal(previewPlan(d,3,120).events[0].note,15);assert.equal(previewPlan(d,3,120).drum,true);
 assert.throws(()=>previewPlan(new Uint8Array(3104),0,120),/válido/);
 await nodes.preListen.onclick();assert.equal(audio.length,0);assert.match(nodes.status.textContent,/no tiene notas activas/);
 await nodes.demo.onclick();const snapshot=vm.runInContext('serialize(project)',context);
 await nodes.preListen.onclick();assert.match(nodes.preListen.textContent,/Detener/);assert.equal(audio.length,1);
 assert.equal(audio[0].oscillators.length,8);assert.equal(audio[0].oscillators[0].frequency.value,440*Math.pow(2,(48-69)/12));assert.equal(audio[0].oscillators[0].starts[0],5.05);
 assert.ok(audio[0].oscillators[1].starts[0]>5.05);assert.equal(timers.size,1);
 await nodes.preListen.onclick();assert.equal(audio[0].closed,true);assert.equal(timers.size,0);assert.match(nodes.preListen.textContent,/Preescuchar/);
 assert.equal(vm.runInContext('serialize(project)',context),snapshot);assert.equal(requests,0);
 await nodes.preListen.onclick();let timer=[...timers.values()][0];assert.ok(timer.ms>2000&&timer.ms<2200);timer.fn();assert.equal(audio[1].closed,true);assert.equal(timers.size,0);
 await nodes.preListen.onclick();nodes.patterns.children[3].children[1].onclick();assert.equal(audio[2].closed,true);await nodes.preListen.onclick();assert.ok(audio[3].oscillators.length>8);assert.equal(audio[3].oscillators[0].type,'sine');
 // An edit cancels active audio, even when only the grid is rerendered.
 nodes.grid.children[18].onclick({shiftKey:false});assert.equal(audio[3].closed,true);
 let release;delayedResume=new Promise(resolve=>{release=resolve});let pending=nodes.preListen.onclick();await nodes.preListen.onclick();release();await pending;
 assert.equal(audio[4].closed,true);assert.equal(audio[4].oscillators.length,0);assert.equal(timers.size,0);
 delayedResume=null;await nodes.preListen.onclick();await vm.runInContext('task(async()=>{})',context);assert.equal(audio[5].closed,true);
 assert.equal(requests,0);assert.equal(timers.size,0);
 console.log('OK: offline audition, melody/chord/drums, timing/gate/velocity, ghost and inactive steps, automatic stop, cancel pending start, navigation/edit/transaction stop, immutable project, no MIDI access.');
})().catch(e=>{console.error(e);process.exitCode=1});
