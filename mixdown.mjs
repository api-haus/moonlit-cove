// Every sound alone at every height of the zoom, to mix the scenes in scene.h by.
//   CHECK_OUT=.scratch/3d-current KERNEL_ONLY=1 bash build.sh && node mixdown.mjs [KERNEL.wasm] [rest|hand] [ZOOM,ZOOM...]
// Three numbers a cell: loudness, the loudest 0.4 s (both LUFS), and the loudness of what lies above 1.5 kHz, the hiss.
import {readFileSync} from 'node:fs';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {instrument,rate} from './hear.mjs';
const [file='.scratch/3d-current/check.wasm',how='rest',list='0,3.4,7,10,14,17.5,20']=process.argv.slice(2),zooms=list.split(',').map(Number),part=960;
const names=readFileSync(new URL('scene.h',import.meta.url),'utf8').match(/enum \{ (TOUCH[^}]*),SOUNDS/)[1].split(',');
const head=[[1.53512485958697,-2.69169618940638,1.19839281085285,-1.69065929318241,.73248077421585],[1,-2,1,-1.99004745483398,.99007225036621]];
const w=Math.tan(Math.PI*1500/rate),q=1/(1+Math.SQRT2*w+w*w),high=[q,-2*q,q,2*(w*w-1)*q,(1-Math.SQRT2*w+w*w)*q];
const loud=p=>10*Math.log10(p+1e-12)-.691;
function meter(stages){
 const past=stages.map(()=>[[0,0],[0,0]]),tenths=[];let sum=0,n=0;
 return {
  hear(v){for(let i=0;i<v.length;i++){
   let x=v[i];const k=i&1;
   stages.forEach(([b0,b1,b2,a1,a2],s)=>{const z=past[s][k],y=b0*x+z[0];z[0]=b1*x-a1*y+z[1];z[1]=b2*x-a2*y;x=y});
   sum+=x*x;if(k&&++n===rate/10){tenths.push(sum/n);sum=n=0}
  }},
  mean:()=>loud(tenths.reduce((a,b)=>a+b,0)/tenths.length),
  most:()=>loud(Math.max(...tenths.slice(3).map((_,i)=>(tenths[i]+tenths[i+1]+tenths[i+2]+tenths[i+3])/4)))
 }
}
function play({z,which,secs,night}){
 const {e,zoom}=instrument(file,82487),all=meter(head),hiss=meter([...head,high]),lead=30;
 let from,to,luck=7;const chance=()=>(luck=luck*16807%2147483647)/2147483647;
 zoom(z);e.places(1,night,.6);e.solo(which);
 for(let k=0;k<(lead+secs)*50;k++){
  const beat=k%150;
  if(how==='hand'&&k>50*(lead-3)){
   if(!beat){const p=new Float32Array(e.memory.buffer,e.floats(),e.poseLength()),i=Math.floor(chance()*p.length/5);from=[p[5*i],p[5*i+1]];to=[2.8*chance()-1.4,1.7*chance()-.85];e.stir(...from,1);e.grabBead(i,...from)}
   else if(from&&beat<75)e.stir(from[0]+(to[0]-from[0])*beat/75,from[1]+(to[1]-from[1])*beat/75,1);
   else if(beat===75)e.stir(0,0,0)
  }
  e.render(part);
  if(k>=50*lead){const v=new Float32Array(e.memory.buffer,e.buffer(),2*part);all.hear(v);hiss.hear(v)}
 }
 return [all.mean(),all.most(),hiss.mean()]
}
if(!isMainThread)parentPort.on('message',one=>parentPort.postMessage(play(one)));
else{
 const jobs=[],rows=new Map(['ALL',...names].map(name=>[name,[]]));
 for(let which=-1;which<names.length;which++)zooms.forEach((z,i)=>jobs.push({z,which,i,secs:+(process.env.SECS||45),night:+(process.env.NIGHT||0)}));
 await Promise.all(Array.from({length:8},()=>new Promise((done,fail)=>{
  const one=new Worker(new URL(import.meta.url),{argv:process.argv.slice(2)});let job;
  const next=()=>{job=jobs.shift();if(job)one.postMessage(job);else{one.terminate();done()}};
  one.on('message',v=>{rows.get(names[job.which]??'ALL')[job.i]=v;next()}).on('error',fail);next()
 })));
 const cell=v=>v.map(x=>x<-75?'  .':x.toFixed(0).padStart(3)).join(' ').padStart(14);
 console.log(''.padEnd(10)+zooms.map(z=>('zoom '+z).padStart(14)).join(''));
 for(const [name,row] of rows)console.log(name.padEnd(10)+row.map(cell).join(''))
}
