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

// Zoomed out, the shores answer later and louder and the field rings longer.
// Space has no shores, and a little less level.
{
 const rate=48000,heard=[0,8,16,21].map(zoom=>{
  const e=new WebAssembly.Instance(kernel).exports;
  e.init(rate,82487,.6,0);e.bounds(1,2);e.bowlView(.91,.021);e.ambience(1,0);e.bowlGiant(zoom/21);
  const samples=new Float32Array(e.memory.buffer,e.buffer(),256),power=new Float64Array(rate*9);
  for(let i=0;i<1200;i++)e.locationProbe(128,0,0,0);
  for(let n=0;n<power.length;n+=128){
   e.locationProbe(128,0,0,+(n===0));
   for(let i=0;i<128;i++)power[n+i]=samples[2*i]**2+samples[2*i+1]**2
  }
  const over=(a,b)=>power.subarray(a*rate,b*rate).reduce((x,y)=>x+y,0);
  let echo=.05*rate;
  for(let i=echo;i<2*rate;i++)if(power[i]>power[echo])echo=i;
  assert(power.every(Number.isFinite));
  return {echo:echo/rate,wet:over(.02,9),late:over(5,9)}
 }),[pool,bay,land,space]=heard;
 assert(bay.wet>4*pool.wet&&land.wet>bay.wet&&space.wet<land.wet&&space.wet>bay.wet*.2);
 assert(land.echo>.7&&bay.echo<.4);
 assert(pool.late<land.late*1e-6&&bay.late<land.late*.01&&space.late>land.late*.3);
 console.log('Pool, bay, land, space',heard)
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
 const state=new Float32Array(switched.memory.buffer,switched.surfaceState(),88);
 for(let j=0;j<22;j++){
  assert.equal(flat.beadPolarity(j),state[4*j+2]);
  if(tick&&previous[j]!==state[4*j+2])flips++;
  previous[j]=state[4*j+2];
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
// A slime flung over the rim sighs, a gently pushed one coos, and one that swallows hums.
// They lull to sleep: no sound is sudden, bright, or louder for a harder throw.
{
 const said=act=>{
  const e=new WebAssembly.Instance(kernel).exports;
  e.bowlPopulation(1,1,0,0);e.init(48000,82487,.6,0);e.bounds(1,1);e.bowl(1);e.beadShape(0,11,.2,1,-1,0,0);
  act(e);
  const words=new Set;
  for(let n=0;n<48000*3;n+=128){e.render(128);if(e.saying())words.add(e.saidWord())}
  return [...words]
 };
 const [PURR,COO,SIGH,NUM,DOZE]=[0,1,2,3,4];
 assert.deepEqual(said(e=>e.probeCry(0,4,-1)),[SIGH]);
 assert.deepEqual(said(e=>e.probeCry(0,.5,-1)),[COO]);
 assert.deepEqual(said(e=>e.beadNudge(0,.1,0,1)),[NUM]);
 assert.deepEqual(said(e=>e.beadNudge(0,.1,0,0)),[]);
 const calm=(speed,word)=>{
  const e=new WebAssembly.Instance(kernel).exports,rate=48000,part=480,loud=[];
  e.bowlPopulation(1,1,0,0);e.init(rate,82487,.6,0);e.bounds(1,1);e.bowl(1);e.beadShape(0,11,.3,1,-1,0,0);e.render(part);e.probeCry(0,speed,word);
  let peak=0,low=0,mid=0,bright=0,all=0;const heard=[];
  while(e.saying()&&loud.length<800){
   e.utterProbe(part);
   let power=0;
   for(const v of new Float32Array(e.memory.buffer,e.buffer(),part)){peak=Math.max(peak,Math.abs(v));low+=.23*(v-low);const over=v-low;mid+=.23*(over-mid);bright+=(over-mid)**2;all+=v*v;power+=v*v;heard.push(v)}
   loud.push(power)
  }
  // Four parts hold one beat of the purr.
  const swell=loud.slice(4).map((_,i)=>Math.sqrt(loud[i]+loud[i+1]+loud[i+2]+loud[i+3])),top=Math.max(...swell);
  const rise=(swell.findIndex(v=>v>.9*top)-swell.findIndex(v=>v>.1*top))*part/rate;
  assert(rise>.25,`word ${word} swells in ${rise} s`);assert(bright/all<.03,`word ${word} is bright: ${bright/all}`);
  // A held note that glides is a siren.
  const notes=[];
  for(let at=0;at+5000<heard.length;at+=4800){
   if(loud[at/part]<.05*Math.max(...loud))continue;
   let best=0,lag=0;
   for(let L=word<DOZE?120:30;L<(word<DOZE?350:112);L++){
    let both=0,here=0,there=0;
    for(let i=0;i<4000;i+=4){both+=heard[at+i]*heard[at+i+L];here+=heard[at+i]**2;there+=heard[at+i+L]**2}
    both/=Math.sqrt(here*there);if(both>best+.02){best=both;lag=L}
   }
   if(best>.8)notes.push(rate/lag)
  }
  if(notes.length>1){
   assert(Math.max(...notes)/Math.min(...notes)<1.09,`word ${word} glides: ${notes.map(Math.round)}`);
   assert(notes.every((hz,i)=>hz<1.04*notes[0]),`word ${word} climbs: ${notes.map(Math.round)}`)
  }
  if(word>=DOZE){
   let run=0,longest=0;
   for(const v of swell){run=v>.3*top?run+1:0;longest=Math.max(longest,run)}
   assert(longest*part/rate<.7,`word ${word} holds a note for ${longest*part/rate} s`)
  }
  return peak
 };
 for(const word of [PURR,COO,SIGH,NUM,DOZE,DOZE+1,DOZE+2])calm(0,word);
 assert(calm(9,-1)<=1.1*calm(1.3,-1));assert(calm(9,-1)<=1.1*calm(.3,-1));
 // Two in five sleep and hum as they breathe. The great ones are slower, most of all in space.
 const night=(r,far)=>{
  const e=new WebAssembly.Instance(kernel).exports,hums=[];
  e.bowlPopulation(1,1,0,0);e.init(48000,82487,.6,0);e.bounds(1.6,1);e.bowl(1);e.bowlGiant(far);
  while(e.poseLength()>0)e.beadDrop(0);
  for(let i=0;i<10;i++)e.beadAdd(-1.2+.6*(i%5),i<5?-.5:.5,11,r,1,-1,0,1);
  let asleep=0,breaths=0,low=false;
  for(let n=0;n<48000*60;n+=480){
   e.render(480);
   const naps=new Float32Array(e.memory.buffer,e.napState(),20),i=naps.findIndex((v,k)=>k%2===0&&v>.9);
   asleep=Math.max(asleep,naps.filter((v,k)=>k%2===0&&v>.9).length);
   if(i>=0){if(low&&naps[i+1]>.5)breaths++;low=naps[i+1]<.5}
   if(e.saying()&&e.saidWord()>=DOZE)hums.push(n)
  }
  return {asleep,breaths,hums:hums.length}
 };
 const small=night(.2,0),big=night(.4,0),whale=night(.4,1);
 assert(small.asleep>0&&small.asleep<10&&small.hums>0&&whale.hums>0);
 assert(small.breaths>big.breaths&&big.breaths>whale.breaths,JSON.stringify([small,big,whale]));
 console.log('Asleep, breaths and hums in a minute',JSON.stringify([small,big,whale]));
 console.log('PASS slime voices')
}
