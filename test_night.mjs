// Walk the score clock past ten hours, including a real render across each join.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const bytes=readFileSync(process.argv[2]||'.scratch/3d-current/check.wasm');
for(const seed of [82487,739451,5150]){
 const e=new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports,rate=48000;
 e.init(rate,seed,.67,0);e.shore(0);e.ambience(0,0);e.places(0,1,0);
 const out=new Float32Array(e.memory.buffer,e.buffer(),1920);
 let at=0;
 for(let i=0;i<7;i++){
  const span=e.length();
  assert(span>=75*60&&span<=100*60);
  e.travel(at+.4*span);assert.equal(e.depth(),1);
  at+=span;e.travel(at-.5);
  let peak=0,step=0,last=0;
  for(let k=0;k<50;k++){
   e.render(960);
   if(k<10){last=out[out.length-2];continue}
   for(let n=0;n<out.length;n+=2){
    peak=Math.max(peak,Math.abs(out[n]));
    step=Math.max(step,Math.abs(out[n]-last));last=out[n]
   }
  }
  assert(Math.abs(e.position()-.5)<.001&&e.depth()<.001);
  assert(peak>.01&&peak<.86&&step<.1,'drone at '+at);
 }
 assert.equal(at,36000);assert.equal(e.length(),78*60)
}
console.log('PASS night');
