'use strict';
// Audio lives on its own render thread. Closing the panel or hiding the canvas
// neither schedules notes nor advances the sound clock.
const id=x=>document.getElementById(x);
const code=id('processor').textContent;
const bytes=Uint8Array.from(atob(id('instrument').textContent.trim()),v=>v.charCodeAt(0));
let session=null,mode='idle',hush,hideControls,remember=0,wakeLock=null;
const action=id('action'),lagoon=id('lagoon'),calm=matchMedia('(prefers-reduced-motion: reduce)');
const seconds=()=>+world.length*60;
const gain=()=>Math.pow(world.level/100,1.28);
const surf=()=>Math.min(1,world.shore/100+.3*world.scale/210);
const droneGain=()=>world.drone/100;
// Map linear travel to an exponential depth with an exact zero endpoint.
const purrDepth=()=>Math.round(1100*Math.expm1(Math.LN2*world.purr/100))/1000;
const tint=()=>world.character/100;
// How loud the places are, whether it is night, and on which side the skate
// park lies in the picture.
const places=()=>{
 const [w,h]=waterSize(),luck=Math.fround((session?.seed??0)%997*Math.fround(5.7))%1;
 return [world.places/100,+(world.sky==='night'),w>h?(luck<.5?-.6:.6):0]
};
const send=message=>session?.node?.port.postMessage(message);
// What the kernel needs to know about the bowl as a whole.
const bowlTuning=()=>({viscosity:world.viscosity*(session?.palette.flow??1),
 ...Object.fromEntries(['scale','floorRelief','current','girth','room','water','waterTone','woodVolume','woodPitch','woodSpread','slimeVoices'].map(key=>[key,world[key]]))});
// What the calendar, or the dial, says of the season. Looked up once a minute.
let felt,feltAt='';
function season(){
 const now=new Date(),key=world.season+Math.floor(now/6e4);
 if(key!==feltAt){
  felt=almanac(now,world.season);feltAt=key;
  // Fireworks for the first minute of a feast.
  felt.burst=+(now.getHours()+now.getMinutes()===0&&feasts.some(f=>f.day!==undefined&&dayOf(f,now.getFullYear()).toDateString()===now.toDateString()))
 }
 return felt
}
const bowlLight=()=>({season:season(),night:world.sky==='night',hue:world.hue*Math.PI/180,relief:world.floorRelief/100,
 thickness:world.viscosity/100,brightness:world.brightness/100,ultra:world.ultra/100,mist:world.mist/100,snow:world.snow/100,fairy:world.fairy/100,flyers:world.flyers/100,sparkle:world.sparkle/100,pace:world.pace/100,zoom:world.scale/10,quality:world.quality});
let visualsOn=true,blackTimer,restorePicture=false;
function picture(on){
 clearTimeout(blackTimer);
 if(visualsOn===on)return;
 visualsOn=on;
 document.body.classList.toggle('blackout',!on);
 cancelAnimationFrame(frame);frame=0;
 if(!on){
  freeScreen();releaseLift();sandbox.release()
 }else keep();
 session?.node?.port.postMessage(on?{visuals:true,bounds:waterSize(),projection:projection()}:{visuals:false});
 window.dispatchEvent(new Event('cove-picture'))
}
function darken(immediate){
 clearTimeout(hush);clearTimeout(hideControls);
 document.body.classList.add('dark');
 if(immediate||calm.matches)picture(false);
 else blackTimer=setTimeout(()=>picture(false),4100)
}
// Asked for by hand, the dark holds until a press or a key, and that press does
// nothing else.
let lightsOut=false;
function sleep(){
 lightsOut=true;document.activeElement?.blur();sandbox.release();
 document.body.classList.add('asleep');darken()
}
function rouse(e){
 if(!lightsOut)return;
 e.preventDefault();e.stopPropagation();
 lightsOut=false;document.body.classList.remove('asleep');reveal()
}
for(const event of ['pointerdown','keydown'])window.addEventListener(event,rouse,true);
// Only the water, and the button that brings the tools back.
const peek=id('peek');
function bare(on){
 if(on){controls.show(null);while(sandbox.back());}
 document.body.classList.toggle('bare',on);
 peek.title=on?'Show controls':'Hide controls';peek.setAttribute('aria-label',peek.title);
 reveal()
}
peek.onclick=()=>bare(!document.body.classList.contains('bare'));
id('lights').onclick=sleep;
// Coffee is the two settings under Rest that keep it from going dark, in one.
const cup=id('coffee'),awake=()=>world.screen==='1';
cup.onclick=()=>{
 const on=!awake();
 controls.set('screen',on?'1':'20');controls.set('awake',on?'yes':'no');
 sandbox.tell(on?'Wide awake: it will not go dark.':'It goes dark again when left alone.')
};
id('sea').addEventListener('transitionend',e=>{
 if(e.target===id('sea')&&e.propertyName==='opacity'&&document.body.classList.contains('dark'))picture(false)
});

// Ask WebKit to treat this user-started graph as ongoing media playback.
// The system may also control the AudioContext directly during interruptions.
let previousType;
function playbackSession(active){
 try{
  const audio=navigator.audioSession;
  if(audio&&active){previousType=audio.type;audio.type='playback'}
  else if(audio&&previousType!==undefined&&audio.type==='playback')audio.type=previousType
 }catch{}
 const media=navigator.mediaSession;
 if(!media)return;
 try{media.metadata=active?new MediaMetadata({title:'Moonlit Cove'}):null}catch{}
 const handlers={play:()=>{if(mode==='paused'||mode==='blocked')play()},
  pause:()=>{if(mode==='live')play()},stop:end};
 for(const [key,fn] of Object.entries(handlers)){
  try{media.setActionHandler(key,active?fn:null)}catch{}
 }
}
function state(next){
 mode=next;
 if(navigator.mediaSession){
  try{navigator.mediaSession.playbackState=next==='live'?'playing':next==='paused'?'paused':'none'}catch{}
 }
 document.body.classList.toggle('blocked',next==='blocked');
 action.setAttribute('aria-label',({idle:'Play Moonlit Cove',blocked:'Tap anywhere to listen',loading:'Opening…',live:'Pause',paused:'Resume',stopping:'Fading…'})[mode]);
 action.disabled=mode==='loading'||mode==='stopping';
 document.body.classList.toggle('playing',mode==='live');
 document.body.classList.toggle('opening',mode==='loading'||mode==='live'&&!broken&&!document.body.classList.contains('lagoon'));
 window.dispatchEvent(new Event('cove-layer'));
 stop.disabled=!['paused','live'].includes(mode);
 if(mode!=='live'){freeScreen();sandbox.release()}
 else keep();
 if(visualsOn)reveal()
}
function reveal(){
 if(document.hidden||lightsOut)return;
 picture(true);
 clearTimeout(hush);clearTimeout(hideControls);document.body.classList.remove('dim','dark','quiet');
 if(mode==='live'&&!busy()){
  const delay=+world.screen;
  if(delay!==1)hideControls=setTimeout(()=>{
   document.activeElement?.blur();
   document.body.classList.add('quiet')
  },5000);
  if(delay)hush=setTimeout(()=>{
   if(mode!=='live'||busy())return;
   document.activeElement?.blur();
   if(delay===1)document.body.classList.add('dim');else darken(false)
  },delay===1?7200:delay*1000)
 }
}
function report(msg){id('error').textContent=msg}
function freeScreen(){const old=wakeLock;wakeLock=null;old?.release().catch(()=>{})}
async function keep(){
 if(!navigator.wakeLock||world.awake!=='yes'||mode!=='live'||!visualsOn||document.hidden||wakeLock)return;
 try{
  const w=await navigator.wakeLock.request('screen');
  if(!visualsOn||document.hidden||mode!=='live'||world.awake!=='yes'||wakeLock){await w.release();return}
  wakeLock=w;w.addEventListener('release',()=>{if(wakeLock===w)wakeLock=null})
 }catch{ controls.set('awake','no',true); sandbox.tell('This browser lets the screen sleep.') }
}
function finish(s,warning=''){
 if(s!==session)return;
 playbackSession(false);
 session=null;s.node?.disconnect();s.ctx.close().catch(()=>{});
 state('idle');report(warning);remember=0
}
// Wheel input can express intent without granting audio activation. Keep
// one context and retry synchronously on the next trusted release or key.
function unlock(s){
 const ctx=s.ctx;
 const check=()=>{
  if(session!==s||!s.unlocked)return;
  if(ctx.state==='running'){
   const ready=s.unlocked;s.unlocked=null;
   ctx.removeEventListener('statechange',check);
   state('loading');ready()
  }else if(ctx.state==='closed')finish(s,'Playback stopped. Tap to try again.');
  else state('blocked')
 };
 s.retry=()=>{
  try{ctx.resume().then(check,check)}catch{check()}
 };
 return new Promise(resolve=>{
  s.unlocked=resolve;
  ctx.addEventListener('statechange',check);
  s.retry();
  if(ctx.state!=='running')check()
 })
}
async function begin(){
 if(mode!=='idle')return;
 report('');state('loading');
 let s;
 try{
  playbackSession(true);
  const ctx=new AudioContext({latencyHint:'playback'});
  const saved=recall();
  s=session={ctx,seed:saved?.seed??(crypto.getRandomValues(new Uint32Array(1))[0]||37)};
  s.palette=makeBowlPalette(s.seed);
  toys.restore(saved?.pieces);
  const resume=unlock(s);
  const url='data:text/javascript;charset=utf-8,'+encodeURIComponent(code);
  await Promise.all([resume,ctx.audioWorklet.addModule(url)])
  if(s!==session)return;
  s.node=new AudioWorkletNode(ctx,'night-water',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2],
   processorOptions:{visuals:visualsOn,bounds:waterSize(),projection:projection(),bytes,seed:s.seed,color:tint(),shore:surf(),drone:droneGain(),purr:purrDepth(),timer:seconds(),places:places(),
    count:world.count,magnets:world.magnets/100,saved:saved??null,bowl:bowlTuning()}});
  s.output=ctx.createGain();s.output.gain.value=gain();
  s.node.onprocessorerror=()=>finish(s,'Playback was interrupted. Tap play to restart.');
  s.node.port.onmessage=({data})=>{
   if(s!==session)return;
   if(data==='end'){
    const asleep=mode==='live'&&(document.body.classList.contains('dark')||document.body.classList.contains('dim'));
    finish(s);
    if(asleep)darken(true);
    return
   }
   if(data.roster){toys.adopt(data.roster);toys.dress(season())}
   if(data.ready){toys.dress(season());state('live');return}
   if(data.error){finish(s,'Could not load the instrument. Try a recent desktop browser.');return}
   if('away' in data)toys.lose(data.away);
   if(!visualsOn||!data.poses)return;
   toys.follow(data);wakeBowl();
   s.played=data.t;remember=data.wave
  };
  s.node.connect(s.output).connect(ctx.destination);
  ctx.onstatechange=()=>{
   if(session!==s||action.disabled)return;
   if(mode==='live'&&['suspended','interrupted'].includes(ctx.state))state('paused');
   else if(mode==='paused'&&ctx.state==='running')state('live')
  }
 }catch{
  const msg='Open the complete file in a recent Chrome or Safari browser with Web Audio enabled.';
  if(s)finish(s,msg);else{playbackSession(false);state('idle');report(msg)}
 }
}
async function play(){
 const s=session;
 if(mode==='idle'){await begin();return}
 if(mode==='blocked'){s.retry();return}
 if(!s||action.disabled)return;
 if(mode==='live'){
  action.disabled=true;
  s.output.gain.setTargetAtTime(0,s.ctx.currentTime,.043);
  if(!document.hidden)await new Promise(resolve=>setTimeout(resolve,245));
  if(s!==session||mode!=='live')return;
  try{await s.ctx.suspend();if(s===session)state('paused')}catch{finish(s)}
 }else if(mode==='paused'){
  action.disabled=true;
  try{await unlock(s);if(s!==session)return;
   s.output.gain.setTargetAtTime(gain(),s.ctx.currentTime,.32);state('live')
  }catch{finish(s,'This browser stopped the audio. Begin again when ready.')}
 }
}
function end(){
 if(!session)return;
 if(mode==='paused'||mode==='loading'||mode==='blocked'){finish(session);return}
 if(mode==='live'){state('stopping');session.node.port.postMessage({stop:3})}
}
let gesture=null,consumed=false;
const canStart=()=>!busy()&&['idle','paused','blocked'].includes(mode);
function releaseLift(){
 gesture=null;document.body.classList.remove('dragging');action.style.removeProperty('--pull')
}
document.addEventListener('wheel',e=>{
 if(e.ctrlKey||!e.deltaY||busy()||e.target.closest('.ui')||!['idle','paused'].includes(mode))return;
 e.preventDefault();play()
},{passive:false});
document.addEventListener('pointerdown',e=>{
 if(!e.isPrimary){releaseLift();return}
 consumed=false;
 if(!canStart()||e.button||e.target.closest('.ui'))return;
 gesture={id:e.pointerId,y:e.clientY};
 document.body.classList.add('dragging')
});
document.addEventListener('pointermove',e=>{
 if(gesture?.id===e.pointerId)action.style.setProperty('--pull',Math.min(52,Math.max(0,gesture.y-e.clientY)*.5)+'px')
});
document.addEventListener('pointercancel',releaseLift);
window.addEventListener('blur',releaseLift);
document.addEventListener('pointerup',e=>{
 if(gesture?.id!==e.pointerId)return;
 releaseLift();
 if(!canStart())return;
 consumed=true;
 play()
});
// A subsequent physical press clears consumed. Keyboard and assistive clicks
// have detail zero and do not require a preceding pointer event.
action.onclick=e=>{if(!e.detail||!consumed)play()};
document.addEventListener('keydown',e=>{
 if(e.repeat)return;
 if(['ArrowUp','ArrowDown'].includes(e.code)&&canStart()){e.preventDefault();play();return}
 if(e.key==='Escape'){if(document.body.classList.contains('bare'))bare(false);else if(controls.open)controls.show(null);else if(!sandbox.back())end()}
 if(e.code==='Space'&&e.target===document.body){e.preventDefault();play()}
});
for(const event of ['pointermove','pointerdown','keydown','focusin','wheel'])document.addEventListener(event,reveal,{passive:true});
function visibility(){
 if(document.hidden){
  restorePicture=visualsOn;
  darken(true)
 }else if(restorePicture){
  restorePicture=false;
  reveal()
 }
}
document.addEventListener('visibilitychange',visibility);
window.addEventListener('pagehide',()=>{explored(controls.way.far);while(sandbox.back());if(bowlTimer)saveBowl();if(session)finish(session)});

// ---- The bowl
let scene,preparing,broken=false,frame=0;
const projection=()=>{const [scale,s,,inv]=bowlCamera(waterSize());return [scale,s*inv]};
function waterSize(){
 const r=Math.max(1,Math.min(innerWidth,innerHeight));
 return [innerWidth/r,innerHeight/r]
}
const water={
 size:waterSize,
 point(e){
  const [w,h]=waterSize(),flat=(v,size)=>Math.max(-1,Math.min(1,2*v/size-1));
  return bowlPointer(w*flat(e.clientX,innerWidth),h*flat(e.clientY,innerHeight),[w,h],scene?.camera)
 },
 pick:(x,y)=>scene?.pick(x,y)??null,
 // Which piece, which part of it, and where on it, is seen at a spot of the page.
 turned:(id,way)=>scene?.turned(id,way)??null,
 spot:async(x,y)=>scene?.spot(x/innerWidth,y/innerHeight)??null,
 // The nearest place in the pool.
 within:at=>waterSize().map((w,i)=>Math.max(-w,Math.min(w,at[i]))),
 stir(x,y,down){if(down)scene?.touch(...water.within([x,y]));else scene?.touch();send({stir:[x,y,down]})},
 grab(id,x,y){send({grab:[id,x,y]})},
 nudge(id,x,y,gulp=-1){send({nudge:[id,x,y,gulp]})},
 // Who is on the run, as [id, x, y, way]. See beadDash.
 dash(dash){if(dash.length)send({dash})},
 beam(spot){scene?.beam(spot)},
 // Whether a kind can be drawn as it is, see readies.
 ready:(...what)=>scene?.readies(...what)??true,
 shake(){scene?.wake();send({shake:1.3})},
 // What the canvas shows around a spot, right after it was drawn.
 picture([x,y,r]){
  if(r<12)return '';
  const by=lagoon.width/innerWidth,side=2.8*r*by,small=make('canvas',{width:120,height:120}),to=small.getContext('2d');
  to.imageSmoothingQuality='high';
  to.drawImage(lagoon,x*by-side/2,y*by-side/2,side,side,0,0,120,120);
  return small.toDataURL('image/webp',.82)
 },
 locate(id){
  const spot=scene?.locate(id);
  if(!spot)return null;
  const [x,y,r]=spot;
  return [x*innerWidth,y*innerHeight,r*Math.min(innerWidth,innerHeight)]
 }
};
const toys=createToybox({send,day(){const o=occasionBy.get(world.season);return o?nextDay(o,today)??today:today},changed(){
 if(!window.sandbox)return;
 if(toys.size!==world.count)controls.set('count',toys.size,true);
 sandbox.refresh();wakeBowl();keepBowl()
}});
const controls=createControls({rail:id('rail'),panel:id('panel'),side:document.querySelector('main'),toggled:reveal,explored,changed(key,value){
 if(key==='count'){if(session){toys.fill(value,sandbox.anywhere);toys.dress(season())}}
 else if(key==='magnets'){if(session)toys.magnetise(value/100)}
 else if(key==='level'){if(mode==='live')session.output.gain.setTargetAtTime(gain(),session.ctx.currentTime,.09)}
 else if(key==='drone')send({drone:droneGain()});
 else if(key==='shore')send({shore:surf()});
 else if(key==='purr')send({purr:purrDepth()});
 else if(key==='character')send({color:tint()});
 else if(key==='length')send({timer:seconds()});
 else if(key==='screen'){cup.setAttribute('aria-pressed',awake());reveal()}
 else if(key==='awake'){if(value==='yes')keep();else freeScreen()}
 else{
  if(key==='scale'){toys.raise(value/10);send({shore:surf()})}
  if(key==='season'&&session)toys.dress(season());
  send({bowl:bowlTuning(),places:places()});scene?.wake();wakeBowl()
 }
 keepWorld()
}});
const shelf={
 get(key){try{return JSON.parse(localStorage.getItem('cove-'+key))}catch{return null}},
 set(key,v){try{if(v==null)localStorage.removeItem('cove-'+key);else localStorage.setItem('cove-'+key,JSON.stringify(v))}catch{}}
};
const sandbox=window.sandbox=createSandbox({host:document.body,water,toys,controls,shelf,playing:()=>mode==='live'&&visualsOn,keep:(...one)=>album.keep(...one)});
setInterval(()=>{if(session&&mode==='live')toys.dress(season())},36e5);
const busy=()=>controls.open!==null||sandbox.busy||sandbox.held;
const stop=make('button',{class:'wide',onclick(){controls.show(null);end()}},'End playback');
controls.section('Rest').append(stop,make('button',{class:'wide',onclick(){forget();controls.reset();if(session){toys.deal();toys.settle()}sandbox.tell('Everything is back as it came.')}},'Put everything back'));

// ---- What stays for next time. Settings once touched, and a bowl once
// changed by hand. An untouched bowl is a new one every time.
let worldTimer,bowlTimer;
function keepWorld(){
 clearTimeout(worldTimer);
 worldTimer=setTimeout(()=>{const {count,magnets,...rest}=controls.touched();shelf.set('world',rest)},400)
}
function saveBowl(){
 clearTimeout(bowlTimer);bowlTimer=0;
 if(session&&toys.canUndo)shelf.set('bowl',{seed:session.seed,...toys.snapshot()})
}
function keepBowl(){if(session&&toys.canUndo&&!bowlTimer)bowlTimer=setTimeout(saveBowl,1500)}
const recall=()=>shelf.get('bowl');
function forget(){clearTimeout(bowlTimer);bowlTimer=0;clearTimeout(worldTimer);shelf.set('bowl',null);shelf.set('world',null)}
function welcome(){
 if(shelf.get('met'))return;
 shelf.set('met',1);
 sandbox.tell('Tap a ball to change it. Pull new ones up from the tray.');
 return true
}
// How far out one has been is kept twice, and outlives putting all else back.
function explored(far){
 shelf.set('way',Math.max(far,shelf.get('way')??0));
 keepsake.set('way',shelf.get('way')??far);
 // Chromium decides by itself. Firefox would ask.
 if(navigator.userAgentData)navigator.storage?.persist?.().catch(()=>{})
}
const outmost=shelf.get('way')??0;
controls.way.know(outmost);
keepsake.get('way').then(far=>{if(far>outmost){controls.way.know(far);explored(far)}});
for(const [key,value] of Object.entries(shelf.get('world')??{}))controls.set(key,key==='scale'?Math.min(value,outmost):value);
const album=createAlbum({controls,shelf,tell:sandbox.tell,put:piece=>toys.add([{...whole(piece),x:.6*Math.random()-.3,y:.6*Math.random()-.3}]).length>0});
const calendar=createCalendar({host:document.querySelector('main'),controls,shelf,tell:sandbox.tell,deal:()=>toys.deal()});

const ascended1=()=>shelf.get('ascended')??[];
const ascent=createAscent({host:document.body,toys,water,ready:()=>world.scale>=209.5,left(piece){
 shelf.set('ascended',[...ascended1(),piece.name||titleOf(piece)||'Pip'].slice(-40));toys.release(piece.id)
}});

// ---- Drawing
function lost(error){
 console.warn('Bowl',error);
 preparing=scene=null;
 document.body.classList.remove('opening');
 // On the title page nobody has asked for it yet, and a press tries again.
 if(mode==='idle')return;
 broken=true;
 document.body.classList.remove('lagoon');
 window.dispatchEvent(new Event('cove-layer'));
 report('The bowl cannot be drawn right now. The sound keeps playing.')
}
// The kinds the next bowl is made of: those of the one that was left, or else
// wood, beads and what the season is likely to bring.
function likely(){
 const left=recall()?.pieces;
 if(left)return left.map(p=>({kind:p.kind,wears:wearsOf(p)}));
 const felt=season(),many=new Map();
 for(let look=0;look<997;look++){const name=guise(look,felt);if(name)many.set(name,(many.get(name)??0)+1)}
 const kindOf=name=>beadKinds.findIndex(k=>k.name===name);
 return ['Maple','Jade','Glow','Slime','Marble',...[...many].filter(([,n])=>n>30).sort((a,b)=>b[1]-a[1]).map(([name])=>name)].map(name=>({kind:kindOf(name),wears:1}))
}
const waiting=document.getElementById('wait');
function prepareScene(){
 if(scene||preparing)return;
 const request=preparing=createBowlView(lagoon,{likely:likely(),pace:()=>document.hidden||document.body.classList.contains('dark')?'still':mode==='idle'?'gentle':document.body.classList.contains('opening')?'full':'seen'});
 request.then(ready=>{
  if(preparing!==request)return;
  preparing=null;report('');
  scene=ready;wakeBowl()
 },error=>{if(preparing===request)lost(error)})
}
lagoon.addEventListener('webglcontextlost',e=>{e.preventDefault();lost('context lost')});
lagoon.addEventListener('webglcontextrestored',()=>{broken=false;report('');wakeBowl()});
for(const event of ['cove-layer','cove-picture'])window.addEventListener(event,()=>scene?.wake());
window.addEventListener('resize',()=>{
 if(!visualsOn)return;
 sandbox.release();
 send({bounds:waterSize(),projection:projection(),places:places()})
});
function wakeBowl(){if(!frame)frame=requestAnimationFrame(drawBowl)}
// What the living took in of the sprinkles, by id.
const grownBy=eaten=>eaten.forEach((many,id)=>toys.change([id],p=>({r:Math.min(Math.max(p.r,.48),p.r*1.0015**many)}),'sprinkles',true));
function drawBowl(now){
 frame=0;
 if(mode!=='live'||document.hidden||!visualsOn||document.body.classList.contains('dark'))return;
 if(!scene){if(!broken)prepareScene();return}
 const bowl=toys.frame();
 if(!bowl.surface)return;
 try{
  const unseen=document.body.classList.contains('opening');
  if(unseen){
   const free=scene.opening.free(now,bowl.pieces);
   waiting.style.setProperty('--full',scene.opening.full);
   if(!free){wakeBowl();return}
  }
  const lacks=scene.render(now,bowl,session,bowlLight(),{still:calm.matches,grabbed:sandbox.grabbed,strike:(...hit)=>send({nudge:hit}),orbit:(...way)=>send({satellite:way}),ascent:ascent.state,fire:sandbox.fire,upgrades:sandbox.upgrades,fed:grownBy,gone:ascended1().length});
  if(!calm.matches)ascent.follow();
  // It is shown once it is whole and runs smoothly.
  if(unseen&&lacks){scene.wake();wakeBowl();return}
  if(unseen&&!scene.opening.steady(now)){wakeBowl();return}
  sandbox.follow();
  document.body.classList.remove('opening');
  if(!document.body.classList.contains('lagoon')){
   document.body.classList.add('lagoon');
   window.dispatchEvent(new Event('cove-layer'));
   if(!welcome())calendar.announce()
  }
  if(!calm.matches)wakeBowl()
 }catch(error){lost(error)}
}

state('idle');
if(document.hidden)visibility();
// The bowl is made ready behind the title page.
if(!document.hidden)requestAnimationFrame(()=>setTimeout(prepareScene));
