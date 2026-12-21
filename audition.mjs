// Exercise the same Wasm that ships in the page. No oscillator time compression.
import {readFileSync, writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const path=process.argv[2], rate=48000, seed=739451;
function make(kind,rate,seed,timer=0){
 const module=new WebAssembly.Module(readFileSync(path+'/'+kind+'.wasm'))
 const e=new WebAssembly.Instance(module).exports
 e.init(rate,seed,.64,timer)
 return e
}
function take(e,duration,name,sr=rate,gesture){
 const data=new Float32Array(e.memory.buffer,e.buffer(),4096)
 const wav=Buffer.alloc(6*sr*duration+44);
 wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16)
 wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22);wav.writeUInt32LE(sr,24)
 wav.writeUInt32LE(sr*6,28);wav.writeUInt16LE(6,32);wav.writeUInt16LE(24,34)
 wav.write('data',36);wav.writeUInt32LE(wav.length-44,40)
 let n=0,peak=0,energy=0,step=0,lowest=1,bucket=0
 const begin=performance.now()
 while(n<duration*sr){
   const frames=Math.min(128,duration*sr-n)
   gesture?.(e,n/sr,n)
   e.render(frames)
   for(let j=0;j<frames*2;j++){
    const x=data[j],i=n*2+j
    assert(Number.isFinite(x))
    peak=Math.max(peak,Math.abs(x))
    energy+=x*x;bucket+=x*x
    if((i+1)%(sr*2)===0){lowest=Math.min(lowest,Math.sqrt(bucket/(sr*2)));bucket=0}
    wav.writeIntLE(Math.round(x*8388607),44+3*i,3)
    if(i>1)step=Math.max(step,Math.abs(x-wav.readIntLE(44+3*i-6,3)/8388607))
   }
   n+=frames
 }
 console.log(name,'peak/rms/quietest second/max sample step',peak,Math.sqrt(energy/(sr*duration*2)),lowest,step,'real time factor',duration*1000/(performance.now()-begin))
 assert(peak<.62&&step<.12&&lowest>.001)
 writeFileSync(path+'/'+name+'.wav',wav)
}
const live=make('live',rate,seed)
if(['water-test','water-counts'].includes(process.argv[3])){
 // Count actual discrete air-pocket excitations, independent of the
 // continuous wash and wood. Use identical motion and seeds across builds.
 const totals={}
 for(const gesture of ['still','slow','fast','print']){
  totals[gesture]=[seed,517,114].map(key=>{
   const e=make('check',rate,key)
   e.bounds(1.6,1);e.bowl(1)
   const duration=gesture==='print'?30:12
   for(let n=0;n<duration*rate;n+=128){
    const t=n/rate
    if(n%768===0){
     const held=+(t>=2&&t<9)
     if(gesture==='slow')e.stir(.4*Math.sin(.7*t),.35*Math.cos(.7*t),held)
     if(gesture==='fast')e.stir(1.2*Math.sin(7*t),.63*Math.cos(7*t),held)
     if(gesture==='print')stirPreview(e,t)
    }
    e.render(128)
   }
   return e.pocketsEmitted()
  })
  console.log(gesture,totals[gesture])
 }
 if(process.argv[3]==='water-counts')process.exit(0)
 const sum=xs=>xs.reduce((a,b)=>a+b,0)
 assert(sum(totals.fast)>sum(totals.slow))
 assert(sum(totals.fast)>sum(totals.still))
 // Replay four identical two-second circles without resetting the water.
 // Compare timing in 40 ms windows and the envelope of the isolated layer.
 const wet=make('check',rate,seed),dry=make('check',rate,seed)
 wet.bounds(1.6,1);wet.bowl(1)
 const samples=e=>new Float32Array(e.memory.buffer,e.buffer(),256)
 const mix=samples(wet),base=samples(dry)
 const patterns=[]
 for(let turn=0;turn<8;turn++){
  const counts=[],energy=[]
  for(let tick=0;tick<50;tick++){
   const start=wet.pocketsEmitted()
   let sumSquares=0
   for(let j=0;j<15;j++){
    const phase=2*Math.PI*(tick*15+j)/750
    if(j%5===0)wet.stir(.87*Math.cos(phase),.62*Math.sin(phase),1)
    wet.render(128);dry.render(128)
    for(let k=0;k<256;k++)sumSquares+=(mix[k]-base[k])**2
   }
   counts.push(wet.pocketsEmitted()-start);energy.push(Math.sqrt(sumSquares))
  }
  if(turn>=4)patterns.push({counts,energy})
 }
 const unit=xs=>xs.map(x=>x/Math.hypot(...xs))
 for(const [i,a] of patterns.entries())for(const b of patterns.slice(i+1)){
  assert.notDeepEqual(a.counts,b.counts)
  const x=unit(a.energy),y=unit(b.energy)
  const distance=Math.hypot(...x.map((v,j)=>v-y[j]))
  console.log('Repeated circle, normalised envelope distance',distance)
  assert(distance>.1)
 }
 process.exit(0)
}
function stirPreview(e,t){
 const moving=t>=6&&t<12||t>=17&&t<24
 const radius=.52+.27*Math.cos(t*2)
 e.stir(1.6*radius*Math.sin(3*t),radius*Math.cos(3*t),+moving)
}
if(process.argv[3]==='stir-test'){
 // Compare against a synchronous untouched performance to isolate the layer.
 for(const sr of [44100,48000,96000]){
  const a=make('live',sr,517),b=make('live',sr,517)
  const out=e=>new Float32Array(e.memory.buffer,e.buffer(),256)
  const dry=out(a),mix=out(b)
  b.bounds(1,2)
  let peak=0,energy=0,tail=0,frames=0
  for(let n=0;n<sr*16;n+=128){
   const t=n/sr
   if(n%768===0){
    b.bowl(+(t>=2&&t<10))
    b.stir(.94*Math.sin(19*t),1.9*Math.cos(16*t),+(t>=3&&t<9))
   }
   a.render(128);b.render(128)
   for(let j=0;j<256;j++){
    const v=Math.abs(mix[j]-dry[j])
    assert(Number.isFinite(v))
    if(t<2)assert(v===0)
    if(t>=15)tail=Math.max(tail,v)
    if(t>=4&&t<9){energy+=v*v;frames++}
    peak=Math.max(peak,v)
   }
  }
  const rms=Math.sqrt(energy/frames)
  console.log(sr,'fast stir peak, RMS, off residual',peak,rms,tail)
  assert(peak<.16&&rms>.0001&&rms<.02&&tail===0)
 }
 process.exit(0)
}
if(process.argv[3]==='bowl'){
 live.bounds(1.6,1)
 live.bowl(1)
 take(live,36,'bowl',rate,(e,t,n)=>{
  if(n%768)return
  stirPreview(e,t)
  if(t===30)e.bowl(0)
  if(t===33.008)e.stop(2.95)
 })
 process.exit(0)
}
take(live,264,'entry')
const test=make('check',rate,seed),length=test.length()
for(const [name,at] of [['low',length*.44],['seam',length-12],['late',6*3600+83]]){
 const e=make('check',rate,seed)
 e.travel(at);take(e,24,name)
}
let old=0,cycles=0
for(let t=0;t<86400*3;t+=3){
 test.travel(t)
 if(test.position()<old)cycles++
 old=test.position()
 assert(test.length()>=4800&&test.length()<=6000&&old<test.length())
 assert(test.depth()>=0&&test.depth()<=1&&test.waveNow()>=0&&test.waveNow()<=1)
}
console.log('72h control simulation, cycles',cycles)
for(const sr of [44100,48000,96000]){
 let e=make('check',sr,737,1800)
 e.travel(1799);e.render(128);assert(!e.finished());e.travel(1801);assert(e.finished())
 e=make('live',sr,114)
 e.tint(1);e.render(127);e.stop(.25)
 while(!e.finished())e.render(128)
 e.render(128)
 assert(new Float32Array(e.memory.buffer,e.buffer(),256).every(x=>!x))
}
console.log('Timer, stop and rates passed')
