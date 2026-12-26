// CHECK_OUT=.scratch/3d-current KERNEL_ONLY=1 bash build.sh && node test_places.mjs
// The places: heard at every width, never above the bowl one came from, nothing
// sudden, bright or held like a siren. Numbers do not say it is calm. Listen too,
// with hear.mjs.
import {readFileSync} from 'node:fs';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import assert from 'node:assert/strict';
const file=process.argv[2]||'.scratch/3d-current/check.wasm',rate=48000,part=960,secs=24;
// Share of the time that one pitch between 140 and 1500 Hz stands out for longer
// than half a second, and how much of the sound lies above 2 kHz, in dB.
function spectrum(v,from){
 const N=16384,hop=4800,bin=rate/N,re=new Float64Array(N),im=new Float64Array(N);
 let frames=0,held=0,high=0,all=0,run=0,last=0;
 for(let at=from/2;at+N<=v.length/2;at+=hop){
  for(let i=0;i<N;i++){let j=0;for(let b=1,k=N>>1;b<N;b<<=1,k>>=1)if(i&b)j|=k;re[j]=(v[2*(at+i)]+v[2*(at+i)+1])*(.5-.5*Math.cos(2*Math.PI*i/N));im[j]=0}
  for(let size=2;size<=N;size<<=1)for(let k=0;k<size/2;k++){
   const c=Math.cos(2*Math.PI*k/size),s=-Math.sin(2*Math.PI*k/size);
   for(let i=k;i<N;i+=size){const j=i+size/2,x=re[j]*c-im[j]*s,y=re[j]*s+im[j]*c;re[j]=re[i]-x;im[j]=im[i]-y;re[i]+=x;im[i]+=y}
  }
  const p=Array.from({length:N/2},(_,i)=>re[i]**2+im[i]**2),soft=p.map((_,i)=>(p[i-1]??0)+p[i]+(p[i+1]??0));
  for(let i=7;i<N/2;i++){all+=p[i];if(i*bin>2000)high+=p[i]}
  let best=0,where=0;
  for(let i=Math.ceil(140/bin);i*bin<1500;i++){
   const about=soft.slice(i-30,i+31).sort((a,b)=>a-b)[30],over=soft[i]/about;
   if(over>best){best=over;where=i*bin}
  }
  run=db(best)>14&&(!run||Math.abs(where/last-1)<.05)?run+1:0;last=where;
  held+=run>=5;frames++
 }
 return {held:held/frames,bright:db(high/all)}
}
const power=(v,from=0,to=v.length)=>{let sum=0;for(let i=from;i<to;i++)sum+=v[i]*v[i];return sum/(to-from)},db=p=>10*Math.log10(p+1e-20);
function measure({zoom,night,pass}){
 const kernel=new WebAssembly.Module(readFileSync(file));
 const listen=(level,act,at=zoom,drone=.38)=>{
  const e=new WebAssembly.Instance(kernel).exports,out=new Float32Array(2*rate*secs);
  e.bowlPopulation(33,1,0,.42);e.init(rate,82487,.21,0);e.shore(.19);e.drone(drone);e.bounds(1.6,1);e.bowlView(.68,.026);e.bowl(1);
  e.bowlGiant(at/21);e.ambience(1,.23);e.bowlMix(1,.94);e.places(level,night,.5);act?.(e);
  for(let i=0;i<out.length;i+=2*part){e.render(part);out.set(new Float32Array(e.memory.buffer,e.buffer(),2*part),i)}
  return out
 };
 const home=listen(0,null,0),bowl=listen(0),both=listen(1,pass&&(e=>e.satellite(-1,20))),added=both.map((v,i)=>v-bowl[i]),from=2*rate*8;
 // The step from one sample to the next leaves the deep noise out.
 const side=(from,to)=>{let l=0,r=0;for(let i=2*rate*from;i<2*rate*to;i+=2){l+=(added[i]-added[i-2])**2;r+=(added[i+1]-added[i-1])**2}return l/r};
 let steepest=0,before=null;
 for(let i=from;i<added.length;i+=2*part){const now=Math.max(-26,db(power(added,i,i+2*part)));if(before!==null)steepest=Math.max(steepest,now-before);before=now}
 return {zoom,night,finite:both.every(Number.isFinite),over:db(power(both,from))-db(power(home,from)),adds:db(power(added,from))-db(power(home,from)),...spectrum(both,from),held:spectrum(listen(1,null,zoom,0),from).held,steepest,left:side(4,8),right:side(13,17)}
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
 for(const {zoom,finite,over,adds,held,bright,steepest} of table){
  assert(finite);assert(adds>-16,`nothing to hear at ${zoom}`);
  assert(over<3,`louder than the bowl at ${zoom}: ${over} dB`);assert(steepest<8,`sudden at ${zoom}: ${steepest} dB`);
  // The drone is meant to be held. Nothing else is, but for the balls close by.
  if(zoom>3){assert(held<.12,`a held note at ${zoom}: ${held}`);assert(bright<(zoom>16?-24:-14),`bright at ${zoom}: ${bright} dB`)}
 }
 // A satellite from the left goes out on the right.
 const {left,right}=table.at(-1);
 assert(left>1.1&&right<.95,JSON.stringify([left,right]));
 console.log('PASS places')
}
