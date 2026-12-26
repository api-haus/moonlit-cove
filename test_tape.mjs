// CHECK_OUT=.scratch/3d-current KERNEL_ONLY=1 bash build.sh && node test_tape.mjs
// Left in peace the tape sinks and rounds off what stands out, and keeps its fine
// treble. A hand on the bowl brings it back.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const bytes=readFileSync(process.argv[2]||'.scratch/3d-current/check.wasm'),rate=48000,part=960;
const db=p=>10*Math.log10(p+1e-20);
// Loudness, how far the peaks stand out, and the treble beside the rest.
function hear(e,secs){
 let all=0,high=0,low=0,n=0;const loud=[];
 for(let i=0;i<secs*rate;i+=part){
  e.render(part);const v=new Float32Array(e.memory.buffer,e.buffer(),2*part);let p=0;
  for(let j=0;j<v.length;j+=2){low+=.41*(v[j]-low);high+=(v[j]-low)**2;p+=v[j]**2}
  all+=p;n+=part;loud.push(p/part);assert(v.every(Number.isFinite))
 }
 loud.sort((a,b)=>a-b);
 return {level:db(all/n),stands:db(loud[Math.floor(.98*loud.length)])-db(all/n),fine:db(high/all)}
}
// The same 25 seconds after as long a peace, once left alone and once with a hand
// on the bowl shortly before.
function lie(hand){
 const e=new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
 e.bowlPopulation(33,1,0,.42);e.init(rate,82487,.21,0);e.shore(.19);e.drone(.38);e.bounds(1.6,1);e.bowlView(.68,.026);e.bowl(1);e.ambience(1,.23);e.bowlMix(1,.94);e.places(1,1,.5);
 const rest=secs=>{for(let i=0;i<secs*rate;i+=part)e.render(part)};
 rest(20);e.travel(1500);rest(30);if(hand)e.stir(.1,.1,1);rest(25);
 return hear(e,25)
}
const asleep=lie(false),roused=lie(true);
console.table({asleep,roused});
const back=roused.level-asleep.level;
assert(back>2&&back<6,`a hand brings back ${back.toFixed(1)} dB`);
assert(asleep.fine>roused.fine-6,'keeps its treble');
console.log('PASS tape');
