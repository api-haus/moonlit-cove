// CHECK_OUT=.scratch/3d-current KERNEL_ONLY=1 bash build.sh && node test_tape.mjs
// Left in peace the tape sinks and rounds off what stands out, and keeps its fine
// treble. A hand on the bowl brings it back.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const e=new WebAssembly.Instance(new WebAssembly.Module(readFileSync(process.argv[2]||'.scratch/3d-current/check.wasm'))).exports,rate=48000,part=960;
const db=p=>10*Math.log10(p+1e-20);
e.bowlPopulation(33,1,0,.42);e.init(rate,82487,.21,0);e.shore(.19);e.drone(.38);e.bounds(1.6,1);e.bowlView(.68,.026);e.bowl(1);e.ambience(1,.23);e.bowlMix(1,.94);e.places(1,1,.5);
// Loudness, how far the peaks stand out, and the treble beside the rest.
function hear(secs){
 let all=0,high=0,low=0,n=0;const loud=[];
 for(let i=0;i<secs*rate;i+=part){
  e.render(part);const v=new Float32Array(e.memory.buffer,e.buffer(),2*part);let p=0;
  for(let j=0;j<v.length;j+=2){low+=.41*(v[j]-low);high+=(v[j]-low)**2;p+=v[j]**2}
  all+=p;n+=part;loud.push(p/part);assert(v.every(Number.isFinite))
 }
 loud.sort((a,b)=>a-b);
 return {level:db(all/n),stands:db(loud[Math.floor(.98*loud.length)])-db(all/n),fine:db(high/all)}
}
const rest=(secs,listen)=>{for(let i=0;i<secs*rate;i+=part)e.render(part);return hear(listen)};
const awake=rest(20,25);e.travel(1500);const asleep=rest(50,25);
e.stir(.1,.1,1);const roused=rest(25,15);e.stir(0,0,0);
console.table({awake,asleep,roused});
assert(awake.level-asleep.level>2&&awake.level-asleep.level<9,'sinks, and not away');
assert(asleep.fine>awake.fine-6,'keeps its treble');
assert(roused.level-asleep.level>2,'a hand brings it back');
console.log('PASS tape');
