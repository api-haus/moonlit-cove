'use strict';
// Audio lives on its own render thread. Closing the panel or hiding the canvas
// neither schedules notes nor advances the sound clock.
const id=x=>document.getElementById(x);
const code=id('processor').textContent;
const bytes=Uint8Array.from(atob(id('instrument').textContent.trim()),v=>v.charCodeAt(0));
let session=null,mode='idle',hush,hideControls,remember=0,wakeLock=null;
const action=id('action'),prefs=id('prefs');
const seconds=()=>+id('length').value*60;
const gain=()=>Math.pow(+id('level').value/100,1.28);
const surf=()=>+id('shore').value/100;
const droneGain=()=>+id('drone').value/100;
// Map linear travel to an exponential depth with an exact zero endpoint.
const purrDepth=()=>Math.round(1100*Math.expm1(Math.LN2*id('purr').value/100))/1000;
const tint=()=>+id('character').value/100;
const bowlInputs=[...document.querySelectorAll('#bowl-controls input')];
const bowlSettings=()=>{
 const settings=Object.fromEntries(bowlInputs.map(el=>[el.id,+el.value]));
 settings.materialMix=+id('materialMix').value;
 settings.viscosity*=session?.palette?.flow??1;
 return settings
};
let visualsOn=true,blackTimer,restorePicture=false;
function picture(on){
 clearTimeout(blackTimer);
 if(visualsOn===on)return;
 visualsOn=on;
 document.body.classList.toggle('blackout',!on);
 cancelAnimationFrame(frame);frame=0;view=null;
 if(!on){
  freeScreen();releaseLift();releaseHand()
 }else{
  if(mode==='live')paintDepth();
  keep()
 }
 session?.node?.port.postMessage(on?{visuals:true,bounds:waterSize(),projection:projection()}:{visuals:false});
 window.dispatchEvent(new Event('cove-picture'))
}
function darken(immediate){
 clearTimeout(hush);clearTimeout(hideControls);
 document.body.classList.add('dark');
 if(immediate||calm.matches)picture(false);
 else blackTimer=setTimeout(()=>picture(false),4100)
}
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
 if(next==='live')paintDepth();
 action.setAttribute('aria-label',({idle:'Play Moonlit Cove',blocked:'Tap anywhere to listen',loading:'Opening…',live:'Pause',paused:'Resume',stopping:'Fading…'})[mode]);
 action.disabled=mode==='loading'||mode==='stopping';
 document.body.classList.toggle('playing',mode==='live');
 window.dispatchEvent(new Event('cove-layer'));
 id('stop').hidden=!['paused','live'].includes(mode);
 if(mode!=='live'){freeScreen();if(stirring!==null)releaseHand()}
 else keep();
 if(visualsOn)reveal()
}
function reveal(){
 if(document.hidden)return;
 picture(true);
 clearTimeout(hush);clearTimeout(hideControls);document.body.classList.remove('dim','dark','quiet');
 if(mode==='live'&&prefs.hidden){
  const delay=+id('screen').value;
  if(delay!==1)hideControls=setTimeout(()=>{
   document.activeElement?.blur();
   document.body.classList.add('quiet')
  },3000);
  if(delay)hush=setTimeout(()=>{
   if(mode!=='live'||!prefs.hidden)return;
   document.activeElement?.blur();
   if(delay===1)document.body.classList.add('dim');else darken(false)
  },delay===1?7200:delay*1000)
 }
}
function togglePanel(show){
 prefs.hidden=!show;
 action.inert=show;
 switchView.inert=show;
 id('settings').setAttribute('aria-expanded',String(show));
 if(show)id('close').focus();else id('settings').focus({preventScroll:true});
 reveal()
}
function report(msg){id('error').textContent=msg}
function freeScreen(){const old=wakeLock;wakeLock=null;old?.release().catch(()=>{})}
async function keep(){
 if(!navigator.wakeLock||!id('awake').checked||mode!=='live'||!visualsOn||document.hidden||wakeLock)return;
 try{
  const w=await navigator.wakeLock.request('screen');
  if(!visualsOn||document.hidden||mode!=='live'||!id('awake').checked||wakeLock){await w.release();return}
  wakeLock=w;w.addEventListener('release',()=>{if(wakeLock===w)wakeLock=null})
 }catch{ id('awake').checked=false; report('The browser declined to keep the display awake. Playback can still continue.') }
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
  s=session={ctx,seed:crypto.getRandomValues(new Uint32Array(1))[0]||37};
  restyleBowl();
  const resume=unlock(s);
  const url='data:text/javascript;charset=utf-8,'+encodeURIComponent(code);
  await Promise.all([resume,ctx.audioWorklet.addModule(url)])
  if(s!==session)return;
  s.node=new AudioWorkletNode(ctx,'night-water',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2],
   processorOptions:{preview:wants3D(),visuals:visualsOn,bounds:waterSize(),projection:projection(),pool:id("pool").checked,bytes,seed:s.seed,color:tint(),shore:surf(),drone:droneGain(),purr:purrDepth(),timer:seconds(),bowlSettings:bowlSettings()}});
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
   if(data.ready){s.materials=data.materials;state('live');return}
   if(data.error){finish(s,'Could not load the instrument. Try a recent desktop browser.');return}
   if(!visualsOn)return;
   if(data.poses)paintBowl(data.poses,data.surface);
   s.played=data.t;remember=data.wave;window.nightShade=data.shade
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
const canStart=()=>prefs.hidden&&['idle','paused','blocked'].includes(mode);
function releaseLift(){
 gesture=null;document.body.classList.remove('dragging');action.style.removeProperty('--pull')
}
document.addEventListener('wheel',e=>{
 if(e.ctrlKey||!e.deltaY||!prefs.hidden||!['idle','paused'].includes(mode))return;
 e.preventDefault();play()
},{passive:false});
document.addEventListener('pointerdown',e=>{
 if(!e.isPrimary){releaseLift();return}
 consumed=false;
 if(!canStart()||e.button||e.target.closest('#settings,#prefs'))return;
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
id('stop').onclick=()=>{togglePanel(false);end()};
id('settings').onclick=()=>togglePanel(prefs.hidden);
id('close').onclick=()=>togglePanel(false);
id('screen').onchange=reveal;
id('awakeRow').hidden=!navigator.wakeLock;
id('awake').onchange=()=>id('awake').checked?keep():freeScreen();
id('length').onchange=()=>{
 session?.node?.port.postMessage({timer:seconds()})
};
for(const field of ['level','drone','character','shore','purr']){
 const el=id(field);
 el.oninput=()=>{
  el.style.setProperty('--fill',el.value+'%');
  if(field==='purr'){
   const depth=purrDepth().toFixed(3);
   id('purrValue').textContent=depth;
   el.setAttribute('aria-valuetext',depth);
   session?.node?.port.postMessage({purr:+depth});
   return
  }
  id(field+'Value').textContent=el.value+'%';
  if(field==='level'&&mode==='live'&&session?.output)session.output.gain.setTargetAtTime(gain(),session.ctx.currentTime,.09);
  if(field==='drone')session?.node?.port.postMessage({drone:droneGain()});
  if(field==='shore')session?.node?.port.postMessage({shore:surf()});
  if(field==='character')session?.node?.port.postMessage({color:tint()})
 };
 el.oninput()
}
for(const el of bowlInputs){
 el.oninput=()=>{
  const min=+el.min,max=+el.max,value=+el.value;
  el.style.setProperty('--fill',100*(value-min)/(max-min)+'%');
  const display=el.id==='beadCount'?String(value)
      :el.id==='floorRelief'?(value===0?'Flat':(value>0?'+':'')+value+'%')
      :min<0?(value>0?'+':'')+value+' st':value+'%';
  if(el.id==='floorRelief'&&session)lastGlow=-Infinity;
  id(el.id+'Value').textContent=display;
  el.setAttribute('aria-valuetext',display);
  session?.node?.port.postMessage({bowlSettings:bowlSettings()});
 };
 el.oninput()
}
for(const field of ['bowlMood','bowlHarmony'])id(field).onchange=()=>{
 if(!session)return;
 restyleBowl();
 session.node?.port.postMessage({bowlSettings:bowlSettings()})
};
document.addEventListener('keydown',e=>{
 if(e.repeat)return;
 if(['ArrowUp','ArrowDown'].includes(e.code)&&canStart()){e.preventDefault();play();return}
 if(e.key==='Escape'){if(!prefs.hidden)togglePanel(false);else end()}
 if(e.code==='Space'&&e.target===document.body){e.preventDefault();play()}
});
for(const event of ['pointermove','pointerdown','keydown','focusin'])document.addEventListener(event,reveal,{passive:true});
document.addEventListener('click',e=>{if(!prefs.hidden&&!e.target.closest('#prefs,#settings'))togglePanel(false)});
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
window.addEventListener('pagehide',()=>{if(session)finish(session)});

// A top-down view of the same floating bodies that excite the resonators.
const basin=id('basin'),caustic=id('caustic'),pool=id('pool');
let stirring=null,grabbedBead=-1;
const lagoon=id('lagoon'),chooser=id('bowlView');
const switchView=id('switchView'),wants3D=()=>chooser.value!=='flat';
let scene,preparing,deep=false,wetState,previousDraw,last3D='lagoon';
function projection(){
 const [scale,s,,inv]=bowlCamera(waterSize());
 return deep?[scale,s*inv]:[0,0]
}
// A selection is a request. Keep picking and stereo on the visible view
// until the replacement has drawn the current poses in the same frame.
function showBowl(use3D){
 if(deep===use3D)return;
 deep=use3D;
 document.body.classList.toggle('lagoon',deep);
 session?.node?.port.postMessage({projection:projection()})
}
function selectBowl(){
 const requested=wants3D();
 if(requested)last3D=chooser.value;
 id('qualityRow').hidden=!requested;
 const target=requested?'2D':'3D';
 switchView.firstElementChild.textContent=target;
 switchView.setAttribute('aria-label','Switch to '+target);
 session?.node?.port.postMessage({preview:requested});
 scene?.wake();
 if(mode==='live'&&pool.checked&&visualsOn&&goal&&!frame)frame=requestAnimationFrame(drawBowl)
}
function fallback(error){
 console.warn('3D bowl',error);
 preparing=scene=null;
 if(!wants3D()&&!deep)return;
 chooser.value='flat';selectBowl();
 report('3D is unavailable. The painted bowl will keep playing.')
}
function prepareScene(){
 if(scene||preparing)return;
 const request=preparing=createBowlView(lagoon);
 request.then(ready=>{
  if(preparing!==request)return;
  preparing=null;scene=ready;
  if(wants3D()&&mode==='live'&&pool.checked&&visualsOn&&goal&&!frame)frame=requestAnimationFrame(drawBowl)
 },error=>{if(preparing===request)fallback(error)})
}
lagoon.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback('context lost')});
chooser.onchange=selectBowl;
switchView.onclick=()=>{
 chooser.value=wants3D()?'flat':last3D;
 selectBowl()
};
id('quality').onchange=()=>scene?.wake();
window.addEventListener('cove-layer',()=>scene?.wake());
window.addEventListener('cove-picture',()=>scene?.wake());

pool.onchange=()=>{
 document.body.classList.toggle('pool',pool.checked);
 if(!pool.checked&&stirring!==null)releaseHand();
 window.dispatchEvent(new Event('cove-layer'));
 session?.node?.port.postMessage({pool:pool.checked})
};
pool.onchange();
function waterSize(){
 const r=Math.max(1,Math.min(innerWidth,innerHeight));
 return [innerWidth/r,innerHeight/r]
}
window.addEventListener('resize',()=>{
 if(!visualsOn)return;
 if(stirring!==null)releaseHand();
 view=null;
 session?.node?.port.postMessage({bounds:waterSize(),projection:projection()})
});
function beadAt(x,y){
 if(deep)return scene?.pick(x,y)??-1;
 if(!view)return -1;
 for(let j=view.length-5;j>=0;j-=5){
  if((x-view[j])**2+(y-view[j+1])**2<(.96*view[j+2])**2)return j/5
 }
 return -1
}
function paddle(e){
 const down=e.type==='pointerdown';
 if(down){
  if(stirring!==null||!pool.checked||mode!=='live'||!prefs.hidden||e.button||!e.isPrimary||e.target.closest('button,#prefs'))return;
  stirring=e.pointerId;
  e.target.setPointerCapture(stirring)
 }else if(e.pointerId!==stirring)return;
 if(!down&&e.type!=='pointermove'){releaseHand();return}
 const [w,h]=waterSize();
 let x=w*Math.max(-1,Math.min(1,2*e.clientX/innerWidth-1));
 let y=h*Math.max(-1,Math.min(1,2*e.clientY/innerHeight-1));
 if(deep){
  [x,y]=bowlPointer(x,y,[w,h]);
  scene?.touch(x,y)
 }
 const command={stir:[x,y,1]};
 if(down){
  grabbedBead=beadAt(x,y);
  if(grabbedBead>=0){
   command.grab=[grabbedBead,x,y];
   document.body.classList.add('holding-bead')
  }
 }
 session?.node?.port.postMessage(command)
}
for(const event of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])document.addEventListener(event,paddle);
function releaseHand(){
 scene?.touch();
 stirring=null;grabbedBead=-1;
 document.body.classList.remove('holding-bead');
 session?.node?.port.postMessage({stir:[0,0,0]})
}
window.addEventListener('blur',releaseHand);

function arc(c,x,y,r,color,line=0,a=0,b=2*Math.PI){
 c.beginPath();c.arc(x,y,r,a,b);
 if(line){c.strokeStyle=color;c.lineWidth=line;c.stroke()}
 else{c.fillStyle=color;c.fill()}
}
function glaze(c,x,y,r,...colors){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
 return g
}
function tile(n,draw){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=n;
 const c=canvas.getContext('2d');c.translate(n/2,n/2);draw(c);return canvas
}
// Project light through a field of overlapping waves once. A folded
// projection concentrates many samples in the same bright, curved line.
function caustics(n,offset){
 const field=new Float32Array(n*n),wave=new Float32Array(1024);
 for(let i=0;i<1024;i++)wave[i]=Math.sin(i*Math.PI/512);
 const put=(i,w)=>{field[i]+=w};
 for(let j=0;j<2*n;j++)for(let i=0;i<2*n;i++){
  const a=wave[(i*11+j*5+offset)&1023],b=wave[(i*3-j*15-offset)&1023];
  const d=wave[(i*19-j*11+322+offset*2)&1023],e=wave[(i*7+j*24+56-offset)&1023];
  const x=i*.5+7*a+1.45*b+3.8*d+e,y=j*.5+3*a-7*b-2*d+3.6*e;
  if(x<0||y<0||x>=n-1||y>=n-1)continue;
  const k=(y|0)*n+(x|0),u=x%1,v=y%1;
  put(k,(1-u)*(1-v));put(k+1,u*(1-v));put(k+n,(1-u)*v);put(k+n+1,u*v)
 }
 return field
}
// Blur the scalar light field once. Separating the two five-tap passes
// keeps both the cached texture and the per-frame composite small.
function softened(field,n){
 const across=new Float32Array(field.length),out=new Float32Array(field.length);
 const weight=[1,4,6,4,1];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  let total=0;
  for(let d=-2;d<=2;d++)total+=weight[d+2]*field[y*n+Math.max(0,Math.min(n-1,x+d))];
  across[y*n+x]=total/16;
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  let total=0;
  for(let d=-2;d<=2;d++)total+=weight[d+2]*across[Math.max(0,Math.min(n-1,y+d))*n+x];
  out[y*n+x]=total/16;
 }
 return out
}
function lampTexture(field,n,rgb){
 const [red,green,blue]=rgb;
 return tile(n,c=>{
  const image=c.createImageData(n,n),p=image.data;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const k=j*n+i,u=i*2/n-1,v=j*2/n-1,q=u*u+v*v;
   if(q>=1)continue;
   const focus=Math.min(2.6,.042*field[k]+.01*((field[k-1]||0)+(field[k+1]||0)+(field[k-n]||0)+(field[k+n]||0)));
   const scatter=(1-q)**3/(1+6*q);
   const strength=scatter*(.98+focus*.48);
   p[4*k]=red+55*strength*strength;
   p[4*k+1]=green+68*strength*strength;
   p[4*k+2]=blue;
   p[4*k+3]=Math.min(255,240*strength)
  }
  c.putImageData(image,0,0)
 })
}
function lamp(field,n,x,y,r,rgb,phase){
 const pool=lampTexture(field,n,rgb),soft=lampTexture(softened(field,n),n,rgb);
 const ink='rgb('+rgb.join(',')+')';
 // A broad bounce on the wet wood, a narrower refracted edge and a
 // broken meniscus just outside the silhouette. +x faces the lamp.
 const rim=tile(256,c=>{
  c.save();arc(c,0,0,122,'transparent');c.clip();
  arc(c,0,0,123,glaze(c,133,0,147,ink,'rgba('+rgb.join(',')+',.33)','transparent'));
  c.restore();
  c.lineCap='round';
  const edge=c.createLinearGradient(58,0,121,0);
  edge.addColorStop(0,'transparent');edge.addColorStop(1,ink);
  arc(c,0,0,120,edge,5,-1.1,1.1);
  arc(c,0,0,121,'#d9faff9e',1.8,-.36,.19);
  arc(c,0,0,127,edge,1,-.6,.72);
  c.translate(99,-17);c.scale(.68,1.42);
  arc(c,0,0,18,glaze(c,0,0,18,'#e6fbffa8',ink,'transparent'))
 });
 return {pool,soft,rim,x,y,r,phase}
}
const calm=matchMedia('(prefers-reduced-motion: reduce)');
function* lights(palette,seed){
 const n=256,offset=(seed>>>12)&1023;
 yield lamp(caustics(n,8+offset),n,-.19,.05,620,palette.lampColors[0],0);
 yield lamp(caustics(n,197+offset),n,.24,-.22,495,palette.lampColors[1],2.3);
 yield lamp(caustics(n,441+offset),n,.32,.28,402,palette.lampColors[2],4)
}
function illuminate(c,t,w,h,displayScale){
 c.globalCompositeOperation='lighter';
 for(const l of cache.lamps){
  const a=t*.076+l.phase;
  l.cx=l.x*w+47*Math.cos(a);l.cy=l.y*h+41*Math.sin(a*1.39);
  c.save();c.translate(l.cx,l.cy);c.rotate(l.phase+.16*Math.sin(a));
  c.scale(1.18,.85);c.globalAlpha=.87+.09*Math.sin(a*1.31);
  const texture=2*l.r*1.18*displayScale>2*l.pool.width?l.soft:l.pool;
  c.drawImage(texture,-l.r,-l.r,2*l.r,2*l.r);c.restore()
 }
 c.globalCompositeOperation='source-over'
}
let view,goal,frame,cache,painting,lastGlow=-Infinity,nextBowlFrame=0;
function restyleBowl(){
 session.palette=makeBowlPalette(session.seed,id('bowlHarmony').value,id('bowlMood').value);
 const rgb=session.palette.colors[0].map(x=>Math.round(x*.087));
 caustic.style.setProperty('--bowl-water','rgba('+rgb.join(',')+',.80)');
 cancelAnimationFrame(frame);frame=0;
 cache=painting=view=goal=wetState=null;lastGlow=-Infinity;
 id('bowlMood').options[0].textContent='Surprise me · '+session.palette.name
}
const bowlInterval=1000/30,glowInterval=1000/12;
let previousBowlFrame=0,slowBowlFrames=0,steadyBowlFrames=0,bowlScale=1;
function fitBowlBudget(now){
 const elapsed=now-previousBowlFrame;
 previousBowlFrame=now;
 // Treat inactive gaps as a restart. Require sustained misses before
 // reducing the backing store, and recover more slowly than we drop.
 slowBowlFrames=elapsed>48&&elapsed<180?slowBowlFrames+1:0;
 steadyBowlFrames=elapsed<37?steadyBowlFrames+1:0;
 if(slowBowlFrames===6)bowlScale=Math.max(.64,bowlScale*.8);
 if(steadyBowlFrames===90){
  bowlScale=Math.min(1,bowlScale/.8);
  steadyBowlFrames=0
 }
}
function resizeLayer(canvas,ratio){
 const width=Math.max(1,Math.round(innerWidth*ratio));
 const height=Math.max(1,Math.round(innerHeight*ratio));
 if(canvas.width===width&&canvas.height===height)return false;
 canvas.width=width;canvas.height=height;
 return true
}
function drawGlow(now){
 const ratio=Math.min(devicePixelRatio,840/Math.max(innerWidth,innerHeight));
 const resized=resizeLayer(caustic,ratio);
 if(!resized&&(calm.matches?lastGlow!==-Infinity:now-lastGlow<glowInterval))return;
 lastGlow=now;
 const c=caustic.getContext('2d'),{width,height}=caustic;
 const scale=Math.min(width,height)/900;
 c.resetTransform();c.clearRect(0,0,width,height);
 const relief=+id('floorRelief').value/100;
 if(resized)cache.floor=null;
 if(relief){
  const side=+(relief>0);
  cache.floor??=[];
  const tile=cache.floor[side]??=reliefTile(width,height,Math.sign(relief),session.palette.colors[0]);
  c.globalAlpha=Math.abs(relief)**.4;
  c.drawImage(tile,0,0,width,height);
  c.globalAlpha=1
 }
 c.setTransform(scale,0,0,scale,width/2,height/2);
 const displayScale=Math.min(innerWidth,innerHeight)*devicePixelRatio/900;
 illuminate(c,calm.matches?0:now*.001,width/scale,height/scale,displayScale)
}
calm.addEventListener('change',()=>{lastGlow=-Infinity});
// Slice a cold return to 2D across frames. The preceding 3D view keeps
// running. Retain both caches on subsequent switches in this session.
function* paintedBowl(data){
 const {palette,materials,seed}=session;
 const sprites=[];
 for(let i=0;i<data.length/5;i++){
  const type=materials?.[i]??0;
  const accent=i%5===0?(i+type+1)%palette.colors.length:i%3===0?1:0;
  sprites.push(beadSprite(i+(seed&127),data[5*i+2],type,palette.colors[accent]));
  yield
 }
 sprites.lamps=[];
 for(const light of lights(palette,seed)){sprites.lamps.push(light);yield}
 sprites.shadow=tile(128,c=>arc(c,0,0,64,glaze(c,0,0,64,'#00021af0','#00021abc','#00021a00')));
 sprites.light=tile(256,c=>{
  arc(c,0,0,123,glaze(c,-28,-41,170,'#49325660','#120c347b','#0b072a9a','#05041bea','#040719'));
  arc(c,0,0,118,'#ffc78455',3,3.5,5.3);

  arc(c,-45,-80,28,glaze(c,-45,-80,28,'#fff2d88c','#fff2d800'));
  arc(c,-56,-82,6,'#ffdcb994')
 })
 return sprites
}
function paintBowl(data,surface){
 goal=data;
 wetState=surface;
 if(!frame)frame=requestAnimationFrame(drawBowl)
}
function drawBowl(now){
 frame=0;
 if(mode!=='live'||!pool.checked||document.hidden||document.body.classList.contains('dark')){view=null;return}
 if(wants3D())prepareScene();
 if(!wants3D()&&!cache){
  painting??=paintedBowl(goal);
  const start=performance.now();
  do{
   const batch=painting.next();
   if(batch.done){cache=batch.value;painting=null;break}
  }while(!deep||!scene||performance.now()-start<3)
 }
 // Finish a drag in the coordinate system where it began.
 const stay=stirring!==null&&view;
 const use3D=stay?deep:wants3D()||(deep&&!cache);
 if(use3D&&scene&&wetState){
  try{
   if(!deep)scene.wake();
   if(!view||view.length!==goal.length||!previousDraw||now-previousDraw>250)view=goal.slice();
   const dt=Math.min(80,now-(previousDraw||now));
   previousDraw=now;
   const smooth=1-Math.exp(-dt/29),grab=1-Math.exp(-dt/12);
   for(let j=0;j<goal.length;j++)view[j]+=(goal[j]-view[j])*((j/5|0)===grabbedBead?grab:smooth);
   scene.render(now,view,wetState,session,calm.matches,stirring!==null,id('quality').value);
   showBowl(true);
   if(!calm.matches)frame=requestAnimationFrame(drawBowl)
  }catch(error){fallback(error)}
  return
 }
 if(!cache)return;
 if(deep){nextBowlFrame=0;lastGlow=-Infinity}
 if(now+1<nextBowlFrame){frame=requestAnimationFrame(drawBowl);return}
 nextBowlFrame=now+bowlInterval;
 fitBowlBudget(now);
 drawGlow(now);
 const c=basin.getContext('2d');
 if(!view)view=goal.slice();
 const ratio=Math.min(devicePixelRatio,2,1680/Math.max(innerWidth,innerHeight),Math.sqrt(1250000/(innerWidth*innerHeight)));
 resizeLayer(basin,ratio*bowlScale);
 const {width,height}=basin,scale=Math.min(width,height)/900;
 c.resetTransform();c.clearRect(0,0,width,height);
 c.setTransform(scale,0,0,scale,width/2,height/2);
 let moving=false;
 for(let j=0;j<view.length;j+=5){
  const speed=Math.abs(goal[j]-view[j])+Math.abs(goal[j+1]-view[j+1]);
  if(speed>.012)moving=true;
  const follow=j/5===grabbedBead ? .88 : .58;
  for(let k=j;k<j+5;k++)view[k]+=follow*(goal[k]-view[k]);
  const x=view[j]*450,y=view[j+1]*450,r=view[j+2]*450,w=view[j+4];
  c.drawImage(cache.shadow,x-1.47*r,y-1.36*r,3*r,3*r);
  if(w>.015&&!calm.matches){
   const wave=r+18-45*Math.log(w);
   c.globalAlpha=w*.56;
   arc(c,x,y,wave,'#a8dcff',1.6);
   c.globalAlpha=1
  }
 }
 for(let j=0;j<view.length;j+=5){
  const r=view[j+2]*450;
  c.save();c.translate(view[j]*450,view[j+1]*450);
  c.save();c.rotate(view[j+3]);c.drawImage(cache[j/5],-r,-r,2*r,2*r);c.restore();
  c.drawImage(cache.light,-r,-r,2*r,2*r);
  c.globalCompositeOperation='lighter';
  for(const l of cache.lamps){
   const dx=l.cx-view[j]*450,dy=l.cy-view[j+1]*450;
   const distance=Math.hypot(dx,dy);
   const fade=Math.max(0,1-distance/(l.r*1.52));
   if(fade<.06)continue;
   c.save();c.globalAlpha=Math.min(1,fade*fade*1.65+view[j+4]*fade*.32);
   c.rotate(Math.atan2(dy,dx));c.drawImage(l.rim,-r,-r,2*r,2*r);c.restore()
  }
  c.restore()
 }
 showBowl(false);
 // Pose updates wake the renderer. Keep interpolating between updates only
 // while stirring or while the current is carrying the pieces quickly.
 if(!calm.matches && (stirring!==null||moving))frame=requestAnimationFrame(drawBowl)
}

chooser.value=location.hash==='#2d'?'flat':'lagoon';
selectBowl();
state('idle');
if(document.hidden)visibility();
