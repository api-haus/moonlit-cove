// Hear the places without the page, tuned as the page tunes them.
// WITHOUT=balls|slimes|water|places|drone|surf leaves one layer out, to find out which one it is.
//   node hear.mjs KERNEL.wasm OUT.wav SECONDS ZOOM[,ZOOM...] [night|day] [mix|alone] [seed]
// One stretch per zoom, one after the other. alone: only what the places add.
import {readFileSync,writeFileSync} from 'node:fs';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {pathToFileURL} from 'node:url';
export const rate=48000;
const without=process.env.WITHOUT;
export function instrument(file,seed=739451){
 const e=new WebAssembly.Instance(new WebAssembly.Module(readFileSync(file))).exports;
 e.bowlPopulation(33,1,0,.42);e.init(rate,seed,.67,0);e.drone(without==='drone'?0:.38);if(without==='slimes')e.slimeVoices(0);e.purrDepth(.247);e.bounds(1.7778,1);e.bowlView(.68,.026);e.bowl(1);
 const n=e.poseLength()/5,hz=Array.from({length:n},(_,i)=>e.woodCenter(i));
 // As retune() in page.html.in with every dial where it comes.
 return {e,zoom(z){
  const far=z/21,tone=.1-far;
  e.shore(without==='surf'?0:.19+.3*far);e.bowlGiant(far);e.ambience(1,.24*.94*(1-.75*far));e.bowlFluid(1+.5*far,.32);e.bowlCurrent(1-.35*far);
  e.bowlMix(without==='balls'?0:1,without==='water'?0:.94);e.waterBed(.94,2**tone,2**(.8*tone),1.1);hz.forEach((_,i)=>e.woodScale(i,2**(-1.6*far)))
 }}
}
export function wav(file,out,channels=2){
 const b=Buffer.alloc(44+3*out.length);
 b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(channels,22);
 b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*3*channels,28);b.writeUInt16LE(3*channels,32);b.writeUInt16LE(24,34);b.write('data',36);b.writeUInt32LE(b.length-44,40);
 out.forEach((x,i)=>b.writeIntLE(Math.round(Math.max(-1,Math.min(1,x))*8388607),44+3*i,3));
 writeFileSync(file,b)
}
function play(file,z,level,night,secs,seed){
 const {e,zoom}=instrument(file,seed),lead=14,part=960,out=new Float32Array(2*rate*secs);
 zoom(z);e.places(without==='places'?0:level,night,.6);
 for(let n=-lead*rate;n<secs*rate;n+=part){e.render(part);if(n>=0)out.set(new Float32Array(e.memory.buffer,e.buffer(),2*part),2*n)}
 return out
}
if(!isMainThread&&workerData?.hear){
 const {file,z,night,secs,alone,seed}=workerData.hear,all=play(file,z,1,night,secs,seed);
 if(alone){const bowl=play(file,z,0,night,secs,seed);all.forEach((v,i)=>all[i]=v-bowl[i])}
 parentPort.postMessage(all)
}else if(import.meta.url===pathToFileURL(process.argv[1]).href){
 const [file,to,secs,zooms,when='night',what='mix',seed]=process.argv.slice(2),list=zooms.split(',').map(Number),parts=[];
 let at=0;
 await Promise.all(Array.from({length:Math.min(4,list.length)},async()=>{
  while(at<list.length){const n=at++;parts[n]=await new Promise((done,fail)=>new Worker(new URL(import.meta.url),{workerData:{hear:{file,z:list[n],night:+(when==='night'),secs:+secs,alone:what==='alone',seed:seed?+seed:undefined}}}).on('message',done).on('error',fail))}
 }));
 const all=new Float32Array(parts.length*parts[0].length);
 parts.forEach((p,i)=>{
  const edge=.4*rate,n=p.length/2;
  for(let j=0;j<n;j++){const g=Math.min(1,j/edge,(n-1-j)/edge);p[2*j]*=g;p[2*j+1]*=g}
  all.set(p,i*p.length)
 });
 wav(to,all);console.log(to,all.length/2/rate,'s')
}
