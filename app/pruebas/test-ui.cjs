const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8'),ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
class El{constructor(){this.children=[];this.style={setProperty(){}};this.classList={toggle(){},add(){},remove(){}};this.value='';this.textContent='';this.disabled=false}
 set innerHTML(v){this.children=[]} get innerHTML(){return ''}
 append(x){this.children.push(x)}replaceChildren(){this.children=[]}setAttribute(){} }
let nodes=Object.fromEntries(ids.map(id=>[id,new El()]));
let context={console,Uint8Array,Map,Array,Date,Math,JSON,Error,btoa,atob,setTimeout,clearTimeout,document:{getElementById(id){if(!nodes[id])throw Error('Missing ID '+id);return nodes[id]},createElement(){return new El()},documentElement:{style:{setProperty(){}}}},window:{},performance:{now:()=>Date.now()}};
vm.createContext(context);vm.runInContext(html.split('<script>')[1].split('</script>')[0],context);
assert.equal(nodes.patterns.children.length,4);assert.ok(nodes.patterns.children.every(row=>row.children.length===17));assert.equal(nodes.lengths.children.length,7);assert.equal(nodes.divisions.children.length,4);assert.equal(nodes.grid.children.length,17+24*17);
nodes.lengths.children[0].onclick();assert.equal(nodes.length.value,1);
nodes.lengths.children[6].onclick();assert.equal(nodes.length.value,64);
nodes.divisions.children[2].onclick();assert.match(nodes.patternDuration.textContent,/8.00 s/);
nodes.triplet.onchange({target:{checked:true}});assert.match(nodes.patternDuration.textContent,/5.33 s/);
nodes.patterns.children[3].children[0].onclick();assert.equal(nodes.grid.children.length,17+16*17);
nodes.patterns.children[3].children[2].onclick();nodes.make.onclick();assert.equal(nodes.length.value,16);
let cell=nodes.grid.children[18];cell.onclick({shiftKey:false});cell=nodes.grid.children[18];assert.match(cell.className,/\bon\b/);cell.oncontextmenu({preventDefault(){}});assert.match(nodes.eventTitle.textContent,/D1/);nodes.evVel.value=80;nodes.evGate.value=60;nodes.applyEvent.onclick();assert.equal(nodes.evVel.value,80);assert.equal(nodes.evGate.value,60);
nodes.patterns.children[0].children[2].onclick();nodes.make.onclick();assert.match(nodes.patternHint.textContent,/Editando A02.*A01/);
nodes.activatePattern.onclick();assert.match(nodes.patternHint.textContent,/Editando A02.*activo previsto: A02.*cadena: A02/);
assert.match(nodes.patterns.children[0].children[2].className,/playing.*sel/);
console.log('OK: full page script and UI controls run against minimal simulated DOM; length buttons, time division, triplet, drum editing, event inspector.');
