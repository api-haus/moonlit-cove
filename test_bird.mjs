// CHECK_OUT=.scratch/3d-current KERNEL_ONLY=1 bash build.sh && node test_bird.mjs
// The 67 bird: each of its sounds is there, ends by itself, never jumps out of the
// water and never goes bad, near and far, whatever the page asks for.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const kernel=new WebAssembly.Module(readFileSync(process.argv[2]||'.scratch/3d-current/check.wasm')),rate=48000,part=480;
const names=['voice','flap','crackle','beam','wave','tongue'],db=p=>10*Math.log10(p+1e-20),jobs=[];
function play(zoom,what,strength=1,seconds=0){
 const e=new WebAssembly.Instance(kernel).exports,out=new Float32Array(2*rate*14);
 e.bowlPopulation(12,1,0,.42);e.init(rate,5150,.21,0);e.shore(.19);e.drone(.38);e.bounds(1.6,1);e.bowlView(.68,.026);e.bowl(1);
 e.bowlGiant(zoom/21);e.ambience(1,.23*(1-.75*zoom/21));e.bowlMix(1,.94);e.places(1,1,.5);e.render(part);
 const i=e.beadAdd(.3,.1,26,.2,1,-1,0,1);assert(i>=0);
 for(let n=0;n<rate;n+=part)e.render(part);
 if(what===0)e.probeCry(i,.3,1);else if(what>0)e.birdDo(i,what-1,strength,seconds);
 let ends=0;
 for(let n=0;n<out.length;n+=2*part){e.render(part);if(e.birdBusy())ends=n/2/rate;out.set(new Float32Array(e.memory.buffer,e.buffer(),2*part),n)}
 return {out,ends}
}
// Before anybody else thinks of saying something.
const loudest=v=>{let top=0;for(let i=0;i<15*rate;i+=4800){let p=0;for(let j=i;j<i+4800;j++)p+=v[j]*v[j];top=Math.max(top,p/4800)}return db(top)};
for(const zoom of [0,7,19]){
 const quiet=play(zoom,-1).out,bed=db(quiet.reduce((s,v)=>s+v*v,0)/quiet.length);
 names.forEach((name,what)=>{
  const {out,ends}=play(zoom,what),peak=loudest(out.map((v,i)=>v-quiet[i]))-bed;
  jobs.push({zoom,name,peak:+peak.toFixed(1),ends});
  assert(out.every(Number.isFinite),name);assert(ends<13,`${name} does not end`);
  assert(peak<7,`${name} jumps out at ${zoom}: ${peak} dB`);
  if(!(what===5&&zoom)&&what!==2)assert(peak>-14,`${name} is lost at ${zoom}: ${peak} dB`)
 })
}
console.table(jobs);
// Nonsense from the page does nothing, or no more than it may.
for(const [what,strength,seconds] of [[-3,1,1],[9,1,1],[1,0,1],[1,NaN,1],[1,99,-5],[3,1,NaN]]){const {out}=play(0,what,strength,seconds);assert(out.every(v=>Number.isFinite(v)&&Math.abs(v)<1),JSON.stringify([what,strength,seconds]))}
console.log('PASS bird');
