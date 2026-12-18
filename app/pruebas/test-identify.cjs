const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8');
const nodes=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],{children:[],style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},append(x){this.children.push(x);if(!this.value&&x.value)this.value=x.value},replaceChildren(){this.children=[]},setAttribute(){}}]));
let ctx={console,Uint8Array,Map,Array,Date,Math,JSON,Error,btoa,atob,setTimeout:(fn,ms)=>setTimeout(fn,Math.min(ms,12)),clearTimeout,document:{getElementById:id=>nodes[id],documentElement:{style:{setProperty(){}}},createElement(){return {classList:{toggle(){}},append(){},setAttribute(){}}}},window:{},performance:{now:()=>Date.now()}};
vm.createContext(ctx);vm.runInContext(html.split('<script>')[1].split("$('discover').onclick=")[0],ctx);
(async()=>{
 const universal=[0xf0,0x7e,0x02,6,2,0x42,0x60,1,0,0,3,0,2,0,0xf7];
 const korg=[0xf0,0x42,0x50,1,5,0x35,0x60,1,0,0,3,0,2,0,0xf7];
 ctx.universal=universal;ctx.korg=korg;
 assert.equal(vm.runInContext('identityChannel(universal)',ctx),2);assert.equal(vm.runInContext('identityChannel(korg)',ctx),5);assert.equal(vm.runInContext('identityChannel(korg.slice(0,12))',ctx),null);
 await vm.runInContext(`(async()=>{output={send(msg){if(msg[1]===0x42&&msg[2]===0x50)setTimeout(()=>onReceive({data:korg}),0)}};let ch=await identifyDevice();if(ch!==5)throw Error('fallback failed');buttons()})()`,ctx);
 assert.match(nodes.trace.value,/TX F0 7E 7F 06 01 F7/);assert.match(nodes.trace.value,/TX F0 42 50 00 35 F7/);assert.match(nodes.trace.value,/RX F0 42 50 01 05/);
 console.log('OK: strict universal ID, Korg SEARCH reply and fallback, diagnostic TX/RX trace.');
})().catch(e=>{console.error(e);process.exit(1)});
