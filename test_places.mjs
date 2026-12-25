// CHECK_OUT=.scratch/3d-current KERNEL_ONLY=1 bash build.sh && node test_places.mjs
// The places: heard at every width, never above the water, nothing sudden.
import {readFileSync} from 'node:fs';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import assert from 'node:assert/strict';
const file=process.argv[2]||'.scratch/3d-current/check.wasm',rate=48000,part=960,secs=24;
const power=(v,from=0,to=v.length)=>{let sum=0;for(let i=from;i<to;i++)sum+=v[i]*v[i];return sum/(to-from)},db=p=>10*Math.log10(p+1e-20);
function measure({zoom,night,pass}){
 const kernel=new WebAssembly.Module(readFileSync(file));
 const listen=(level,act)=>{
  const e=new WebAssembly.Instance(kernel).exports,out=new Float32Array(2*rate*secs);
  e.bowlPopulation(33,1,0,.42);e.init(rate,82487,.21,0);e.shore(.19);e.drone(.38);e.bounds(1.6,1);e.bowlView(.68,.026);e.bowl(1);
  e.bowlGiant(zoom/21);e.ambience(1,.23*(1-.75*zoom/21));e.bowlMix(1,.94);e.places(level,night,.5);act?.(e);
  for(let i=0;i<out.length;i+=2*part){e.render(part);out.set(new Float32Array(e.memory.buffer,e.buffer(),2*part),i)}
  return out
 };
 const bowl=listen(0),both=listen(1,pass&&(e=>e.satellite(-1,20))),added=both.map((v,i)=>v-bowl[i]),from=2*rate*8;
 // The step from one sample to the next leaves the deep noise out.
 const side=(from,to)=>{let l=0,r=0;for(let i=2*rate*from;i<2*rate*to;i+=2){l+=(added[i]-added[i-2])**2;r+=(added[i+1]-added[i-1])**2}return l/r};
 let steepest=0,before=null;
 for(let i=from;i<added.length;i+=2*part){const now=Math.max(-44,db(power(added,i,i+2*part)));if(before!==null)steepest=Math.max(steepest,now-before);before=now}
 return {zoom,night,finite:both.every(Number.isFinite),over:db(power(added,from))-db(power(bowl,from)),steepest,left:side(4,8),right:side(13,17)}
}
if(!isMainThread)parentPort.postMessage(measure(workerData));
else{
 const cases=[[0,0],[0,1],[3.3,0],[5,1],[7,0],[8.5,1],[10,1],[12.5,0],[15.5,0],[18,0],[21,0]].map(([zoom,night])=>({zoom,night})),table=[];
 cases.push({zoom:20,night:0,pass:true});
 let at=0;
 await Promise.all(Array.from({length:4},async()=>{
  while(at<cases.length){
   const n=at++;
   table[n]=await new Promise((done,fail)=>new Worker(new URL(import.meta.url),{workerData:cases[n],argv:process.argv.slice(2)}).on('message',done).on('error',fail))
  }
 }));
 console.table(table);
 for(const {zoom,finite,over,steepest} of table){
  assert(finite);assert(over>-16,`nothing to hear at ${zoom}`);
  assert(over<2,`louder than the water at ${zoom}: ${over} dB`);assert(steepest<14,`sudden at ${zoom}: ${steepest} dB`)
 }
 // A satellite from the left goes out on the right.
 const {left,right}=table.at(-1);
 assert(left>1.1&&right<.95,JSON.stringify([left,right]));
 console.log('PASS places')
}
