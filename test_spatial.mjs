// CHECK_OUT=.scratch/3d-current KERNEL_ONLY=1 bash build.sh && node test_spatial.mjs
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const kernel=new WebAssembly.Module(readFileSync(process.argv[2]||'.scratch/3d-current/check.wasm'));
for(const rate of [44100,48000,96000]){
 function measure(x,y,level=1){
  const e=new WebAssembly.Instance(kernel).exports;
  e.init(rate,82487,.6,0);e.bounds(1,2);e.bowlView(.91,.021);
  e.ambience(level,0);
  const samples=new Float32Array(e.memory.buffer,e.buffer(),256);
  const direct=[0,0],early=[0,0],tail=[0,0],end=[0,0];
  for(let n=0;n<rate*1.5;n+=128){
   e.locationProbe(128,x,y,+(n===0));
   for(let i=0;i<128;i++){
    const time=(n+i)/rate;
    const out=time<.003?direct:time<.014?early:time<1?tail:end;
    for(let k=0;k<2;k++)out[k]+=samples[2*i+k]**2
   }
  }
  return {direct,early,tail,end}
 }
 const left=measure(-.85,0),right=measure(.85,0),centre=measure(0,0);
 const far=measure(0,-1.8),near=measure(0,1.8),dry=measure(.6,.8,0);
 const sum=a=>a[0]+a[1];
 assert(left.direct[0]>3*left.direct[1]&&right.direct[1]>3*right.direct[0]);
 assert(centre.direct[0]===centre.direct[1]);
 assert(left.early[0]>left.early[1]&&right.early[1]>right.early[0]);
 assert(sum(far.early)>sum(near.early)&&sum(far.direct)<sum(near.direct));
 assert(sum(centre.tail)>0&&sum(centre.end)<sum(centre.tail)*.001);
 assert(sum(dry.early)+sum(dry.tail)===0);
 console.log(rate,'Hz',left,right,centre);
}

// Alternating views must never perturb the magnet cadence or motion.
function make(){
 const e=new WebAssembly.Instance(kernel).exports;
 e.bowlPopulation(22,1,0,1);e.init(48000,82487,.6,0);e.bounds(1,2.16);e.bowl(1);
 return e
}
const flat=make(),switched=make(),previous=[];
let flips=0,different=false;
for(let tick=0;tick<3600;tick++){
 if(tick%600===0)switched.bowlView(tick%1200===0?.91:0,.019);
 for(const e of [flat,switched]){
  if(tick%1200<240)e.stir(.7*Math.cos(.04*tick),1.4*Math.sin(.04*tick),1);
  else if(tick%1200===240)e.stir(0,0,0);
  e.render(400)
 }
 const state=new Float32Array(switched.memory.buffer,switched.surfaceState(),66);
 for(let j=0;j<22;j++){
  assert.equal(flat.beadPolarity(j),state[3*j+2]);
  if(tick&&previous[j]!==state[3*j+2])flips++;
  previous[j]=state[3*j+2];
 }
 const pose=e=>new Float32Array(e.memory.buffer,e.floats(),e.poseLength());
 assert.deepEqual(pose(flat),pose(switched));
 const output=e=>new Float32Array(e.memory.buffer,e.buffer(),800);
 const audio=output(switched);
 assert(audio.every(Number.isFinite));
 if(!different){
  const original=output(flat);
  different=audio.some((v,i)=>v!==original[i])
 }
}
assert(different&&flips>0&&flat.magnetContacts()===switched.magnetContacts());
console.log('Identical positions and magnet timing across view switches',flips,'flips');
