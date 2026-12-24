// Exercise the same Wasm that ships in the page. No oscillator time compression.
import {readFileSync, writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const path=process.argv[2], rate=48000, seed=739451;
function make(kind,rate,seed,timer=0,population){
 const module=new WebAssembly.Module(readFileSync(path+'/'+kind+'.wasm'))
 const e=new WebAssembly.Instance(module).exports
 if(population)e.bowlPopulation(...population)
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
 assert(peak<.62&&step<.12&&(name==='room'?lowest>.00001:lowest>.001))
 writeFileSync(path+'/'+name+'.wav',wav)
}
if(process.argv[3]==='materials-test'){
 // Check the whole distribution for each seed, including the low end.
 let octaves=0,bright=0,magnets=0,deep=0
 for(let k=0;k<128;k++){
  const e=make('check',rate,seed+k*7919,0,[16,1,0,.42])
  const hz=Array.from({length:16},(_,i)=>e.woodCenter(i)).sort((a,b)=>a-b)
  for(let j=0;j<16;j++)magnets+=Math.abs(e.beadPolarity(j))
  if(hz[0]<150)deep++
  assert(hz[0]>105&&hz[0]<250&&hz[1]<350)
  octaves+=Math.log2(hz.at(-1)/hz[0])/128
  if(hz.at(-1)>1000)bright++
 }
 console.log('Mean magnets per bowl, bowls below 150 Hz',magnets/128,deep)
 assert(magnets/128>6&&magnets/128<8&&deep>60)
 assert(octaves>2.5&&bright>=120)
 console.log('128 default bowls, mean octaves and count above 1 kHz',octaves,bright)
 // The large wooden bead in this draw should have a deep, sustained body.
 const bowl=make('check',rate,seed,0,[16,1,0,.42])
 const low=Array.from({length:16},(_,i)=>bowl.woodCenter(i))
 const i=low.indexOf(Math.min(...low))
 assert(low[i]<145)
 bowl.probeBody(i)
 const impulse=new Float32Array(bowl.memory.buffer,bowl.buffer(),4096)
 const power=offset=>impulse.subarray(offset,offset+960).reduce((sum,x)=>sum+x*x,0)
 const decay=10*Math.log10(power(1920)/power(0))
 console.log('Low bead Hz and decay after 40 ms in dB',low[i],decay)
 assert(decay> -23&&decay< -5)
 for(const chance of [0,1]){
  const all=make('check',rate,seed,0,[22,1,0,chance])
  for(let j=0;j<22;j++)assert.equal(Math.abs(all.beadPolarity(j)),chance)
 }
 // However bowls are dealt or changed, a slime is twice the middle of the rest.
 const slimes=e=>{
  const all=Array.from({length:e.poseLength()/5},(_,i)=>{const at=e.beadSpec(i);return [...new Float32Array(e.memory.buffer,at,2)]})
  const others=all.filter(([kind])=>kind!==11).map(([,r])=>r).sort((a,b)=>a-b),middle=others[others.length>>1]
  for(const [kind,r] of all)if(kind===11)assert(r>=2*middle-1e-6)
  return all.filter(([kind])=>kind===11).length
 }
 {
  let dealt=0
  for(let k=0;k<20;k++)dealt+=slimes(make('check',rate,seed+k*104729,0,[58,1,0,.2]))
  assert(dealt>20)
  const e=make('check',rate,seed,0,[22,1,0,.2])
  e.beadAdd(0,0,11,.05,1,-1,0,0);assert(slimes(e)>0)
  for(let i=0;i<10;i++){e.beadShape(i,0,.3,1,-1,0,0);slimes(e)}
  e.beadShape(3,11,.05,1,-1,0,0);slimes(e)
  console.log('Slimes in 20 bowls of 58',dealt)
 }
 const seen=new Set(),palettes=new Set()
 for(let k=0;k<30;k++){
  const count=6+k%17, e=make('check',rate,seed+k*7919,0,[count,k%3===0?0:1,k%3,.20])
  assert.equal(e.poseLength(),count*5)
  const types=Array.from({length:count},(_,i)=>e.beadMaterial(i))
  types.forEach(x=>seen.add(x));palettes.add(types.join(','))
  const poses=new Float32Array(e.memory.buffer,e.floats(),e.poseLength())
  const radii=types.map((_,i)=>poses[5*i+2]),others=radii.filter((_,i)=>types[i]!==11).sort((a,b)=>a-b)
  if(k%3===0)assert(others.every(r=>r===others[0]))
  slimes(e)
 }
 assert.equal(seen.size,12)
 assert(palettes.size>25)
 for(const sr of [44100,48000,96000]){
  const e=make('check',sr,739451,0,[22,1.4,2,.45])
  const data=new Float32Array(e.memory.buffer,e.buffer(),256)
  const poses=new Float32Array(e.memory.buffer,e.floats(),e.poseLength())
  const poles=Array.from({length:22},(_,i)=>e.beadPolarity(i))
  const left=poles.indexOf(1),right=poles.indexOf(-1)
  assert(left>=0&&right>=0)
  e.bounds(1.6,1);e.bowl(1);e.bowlFluid(.55,-1)
  // A close, opposite pair should accelerate into contact before either flips.
  poses[5*left]=-.06-poses[5*left+2];poses[5*left+1]=.65
  poses[5*right]=.06+poses[5*right+2];poses[5*right+1]=.65
  let flipped=false
  for(let n=0;n<sr*15;n+=128){
   const t=n/sr
   if(n%768===0){
    if(t>=1)e.stir(1.12*Math.sin(8*t),.68*Math.cos(8*t),+(t<13))
    if(t>=7)e.bowlFluid(2.6,1)
   }
   e.render(128)
   assert(data.every(x=>Number.isFinite(x)&&Math.abs(x)<.8))
   flipped ||= poles.some((pole,i)=>pole!==e.beadPolarity(i))
  }
  assert(flipped&&e.magnetContacts()>0)
  console.log(sr,'Hz: polarity changed; magnetic contacts',e.magnetContacts())
 }
 process.exit(0)
}
if(process.argv[3]==='room-test'){
 // Compare the shipped stereo mix with and without the shared return.
 for(const layer of ['drone','surf','foley','bowl']){
  const pair=[0,1].map(room=>{
   const e=make('live',rate,seed)
   e.drone(+(layer==='drone'));e.shore(+(layer==='surf'))
   e.bowl(+(layer==='foley'||layer==='bowl'))
   if(layer==='foley')e.bowlMix(0,0)
   e.ambience(room,layer==='foley'?.24:0)
   return {e,data:new Float32Array(e.memory.buffer,e.buffer(),256)}
  })
  let direct=0,reflection=0
  for(let n=0;n<2*rate;n+=128){
   for(const {e} of pair)e.render(128)
   for(let i=0;i<256;i++){
    direct+=pair[0].data[i]**2
    reflection+=(pair[0].data[i]-pair[1].data[i])**2
   }
  }
  assert(direct>0&&reflection>0)
  console.log(layer,'return relative to direct (dB)',10*Math.log10(reflection/direct))
  for(const {e,data} of pair){
   e.stop(.15)
   while(!e.finished())e.render(128)
   e.render(128)
   assert(data.every(x=>x===0))
  }
 }

 for(const sr of [44100,48000,96000,192000]){
  const hit=(speed,slip)=>make('check',sr,seed).probeKnock(speed,slip)
  const soft=hit(.08,0),firm=hit(.8,0),glance=hit(.8,2)
  assert(soft>0&&soft*5<firm&&glance<firm*.75)
  assert.equal(hit(.8,0),firm)
  const e=make('check',sr,seed)
  const out=new Float32Array(e.memory.buffer,e.buffer(),256)
  let first=-1,early=0,late=0,side=0,residue=0
  for(let n=0;n<sr*1.5;n+=128){
   e.roomProbe(128,+(n===0))
   for(let j=0;j<128;j++){
    const l=out[j*2],r=out[j*2+1],power=l*l+r*r
    assert(Number.isFinite(power))
    const t=(n+j)/sr
    if(first<0&&power>0)first=t
    if(t<.014)early+=power
    if(t>.06&&t<.3){late+=power;side+=(l-r)**2}
    if(t>1.2)residue+=power
   }
  }
  assert(first>.003&&first<.005&&early>0)
  assert(late>.001*early&&side>.1*late&&residue<late*1e-5)
  console.log(sr,{first,early,late,side,residue,soft,firm,glance})
 }
 process.exit(0)
}
if(process.argv[3]==='room'){
 const e=make('live',rate,seed,0,[16,1,0,.42])
 e.bounds(1.6,1);e.bowl(1);e.bowlFluid(1,.32)
 e.drone(0);e.shore(0)
 take(e,36,'room',rate,(e,t,n)=>{
  if(n%768)return
  stirPreview(e,t)
  if(t===33.008)e.stop(2.95)
 })
 process.exit(0)
}
if(process.argv[3]==='materials'){
 const e=make('live',rate,seed,0,[20,1.2,0,.24])
 e.bounds(1.6,1);e.bowl(1);e.bowlFluid(.92,.35)
 take(e,36,'materials',rate,(e,t,n)=>{
  if(n%768)return
  stirPreview(e,t)
  if(t===33.008)e.stop(2.95)
 })
 process.exit(0)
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
  // Two independent feedback histories can differ at float roundoff
  // after the bowl has faded. Require less than one 24-bit PCM step.
  assert(peak<.17&&rms>.0001&&rms<.02&&tail<2**-23)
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
