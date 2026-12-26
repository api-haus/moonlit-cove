// CHECK_OUT=.scratch/3d-current KERNEL_ONLY=1 bash build.sh && node test_loud.mjs
// Volume at 100 plays near -19 LUFS by ITU-R BS.1770, at rest, in the hand, far out
// and left alone, with no peak above -1 dB and nothing pressed to get there.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const bytes=readFileSync(process.argv[2]||'.scratch/3d-current/check.wasm'),rate=48000,part=960,db=p=>10*Math.log10(p+1e-20);
// The two filters of the standard at 48 kHz: how a head hears, and little bass.
const stages=[[1.53512485958697,-2.69169618940638,1.19839281085285,-1.69065929318241,.73248077421585],[1,-2,1,-1.99004745483398,.99007225036621]];
function meter(){
 const past=stages.map(()=>[[0,0],[0,0]]),tenths=[];let sum=0,n=0,peak=0;
 return {
  hear(v){for(let i=0;i<v.length;i++){
   let x=v[i];const k=i&1;peak=Math.max(peak,Math.abs(x));
   stages.forEach(([b0,b1,b2,a1,a2],s)=>{const z=past[s][k],y=b0*x+z[0];z[0]=b1*x-a1*y+z[1];z[1]=b2*x-a2*y;x=y});
   sum+=x*x;if(k&&++n===rate/10){tenths.push(sum/n);sum=n=0}
  }},
  read(){
   const mean=l=>l.reduce((a,b)=>a+b,0)/l.length,loud=p=>db(p)-.691;
   let blocks=tenths.slice(3).map((_,i)=>mean(tenths.slice(i,i+4))).filter(p=>loud(p)>-70);
   const gate=loud(mean(blocks))-10;blocks=blocks.filter(p=>loud(p)>gate);
   return {lufs:loud(mean(blocks)),peak:2*db(peak)}
  }
 }
}
function play({skip=40,secs=40,far=0,hand,peace}){
 const e=new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports,ears=meter();
 e.bowlPopulation(60,1,0,.1);e.init(rate,739451,.67,0);e.shore(.19+.3*far);e.drone(.38);e.purrDepth(.27);e.bounds(1.6,1);e.places(1,1,.6);e.bowl(1);
 e.bowlGiant(far);e.ambience(1,.23*(1-.75*far));e.bowlMix(1,.94);e.bowlView(.68,.026);
 let from,to,luck=7;const chance=()=>(luck=luck*16807%2147483647)/2147483647;
 for(let k=0;k<(skip+secs)*50;k++){
  const beat=k%150;
  if(hand&&k>50*skip-100){
   if(!beat){
    const all=new Float32Array(e.memory.buffer,e.floats(),e.poseLength()),i=Math.floor(chance()*all.length/5);
    from=[all[5*i],all[5*i+1]];to=[2.8*chance()-1.4,1.7*chance()-.85];e.stir(...from,1);e.grabBead(i,...from)
   }else if(from&&beat<75)e.stir(from[0]+(to[0]-from[0])*beat/75,from[1]+(to[1]-from[1])*beat/75,1);
   else if(beat===75)e.stir(0,0,0)
  }
  if(peace&&k===50*(skip-30))e.travel(peace);
  e.render(part);if(k===50*skip)e.masterHeld();if(k>=50*skip)ears.hear(new Float32Array(e.memory.buffer,e.buffer(),2*part))
 }
 return {...ears.read(),held:100*e.masterHeld()}
}
const heard={rest:play({}),hand:play({hand:1}),long:play({skip:180,secs:60,hand:1}),far:play({far:1}),alone:play({skip:70,peace:1500})};
console.table(heard);
for(const [name,{lufs,peak,held}] of Object.entries(heard)){
 assert(lufs>(name==='alone'?-29:-26)&&lufs<-15,`${name} is ${lufs.toFixed(1)} LUFS`);
 assert(peak<-1,`${name} peaks at ${peak.toFixed(1)} dB`);
 assert(held<.7,`${name} is pressed ${held.toFixed(1)}% of the time`)
}
// Keep the handover to the low drone and the flight out of the bowl even.
assert(Math.abs(heard.hand.lufs-heard.long.lufs)<3,'drift while playing');
assert(Math.abs(heard.rest.lufs-heard.far.lufs)<3,'drift with zoom');
console.log('PASS loud');
