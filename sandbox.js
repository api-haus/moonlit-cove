// Hands on the bowl: the tray of balls, the tools, and the card that opens on a
// ball. Everything goes through the toybox, so everything can be undone.
//
// water: {point(event), pick(x,y), within([x,y]), stir(x,y,down), grab(id,x,y), locate(id)}
// in bowl coordinates, except locate, which answers in screen pixels.
const swatches=['#ff3b3b','#ff8a1f','#ffd21f','#7dff3a','#19e0a0','#22c7ff','#3a62ff','#9a4dff','#ff4fc3','#fff4e0','#15131f'];
const drawnMarks=[
 [-1,'As it came','<path d="M12 3c1 6 3 8 9 9-6 1-8 3-9 9-1-6-3-8-9-9 6-1 8-3 9-9Z"/>'],
 [-2,'No mark','<circle cx="12" cy="12" r="9"/><path d="M6 18 18 6"/>'],
 [0,'Target','<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12h.01"/>'],
 [1,'Flower','<path d="M12 12C7 6 9 3 12 3s5 3 0 9c6-5 9-3 9 0s-3 5-9 0c5 6 3 9 0 9s-5-3 0-9c-6 5-9 3-9 0s3-5 9 0Z"/>'],
 [2,'Moon','<path d="M19 15A8 8 0 1 1 10 4a6.5 6.5 0 0 0 9 11Z"/>'],
 [3,'Spiral','<path d="M12 12c1-2 4 0 3 2.5-1.5 3-7 2-7-2.500C8 6 17 5 19 11c1 5-3 9-8 9"/>'],
 [4,'Zigzag','<path d="m3 9 4 5 4-5 4 5 4-5M5 15l4 5 4-5 4 5"/>'],
 [5,'Splash','<path d="M12 5c3-3 5 0 4 3 4-1 6 2 3 4 2 3 0 6-3 4 0 5-4 5-5 1-3 3-7 1-5-2-5 0-5-5-1-5-1-4 3-7 7-5Z"/>'],
 [6,'Socket','<path d="M7 3h10l5 9-5 9H7l-5-9Z"/>']
];
// The same ones cut into the ball, with light in the cut.
for(const [i,title,icon] of drawnMarks.slice(2))
 drawnMarks.push([i+10,'Carved '+title.toLowerCase(),`<g stroke-width="4.5" opacity=".38">${icon}</g>${icon}`]);
const dyes=[[-1,'Any dye','conic-gradient(#0f3,#fb4b07,#ff1694,#05d8ff,#dfff0a,#0f3)'],[.2,'Green','#10ff38'],[.4,'Orange','#ff5a08'],[.56,'Magenta','#ff1a90'],[.7,'Cyan','#08d8ff'],[.9,'Lemon','#e4ff0c']];
const drawnIces=[drawnMarks[0],[-2,'No ice','<circle cx="12" cy="12" r="9"/><path d="M6 18 18 6"/>'],
 [1,'In a block of ice','<path d="M4 7.500 12 3l8 4.500v9L12 21l-8-4.500ZM4 7.500l8 4.500 8-4.500M12 12v9"/>']];
const drawnHats=[drawnMarks[0],[-2,'Bare head','<circle cx="12" cy="12" r="9"/><path d="M6 18 18 6"/>'],
 [1,'Top hat','<path d="M4 18c5 2 11 2 16 0M7.500 18 7 6c3-1.500 7-1.500 10 0l-.5 12M7.400 14c3 1 6 1 9.200 0"/>'],
 [2,'Santa hat','<path d="M6 16c1-8 5-12 9-11 3 1 4 4 4 7"/><circle cx="19" cy="14" r="2"/><path d="M4.500 16.500h13v3.500h-13ZM17 16.500 14 9"/>'],
 [3,'Leprechaun hat','<path d="M3 18h18M7 18 8 6h8l1 12M7.300 14h9.400"/><rect x="10" y="12" width="4" height="4"/>'],
 [4,'Witch hat','<path d="M2 18c6 2.500 14 2.500 20 0M6.500 18 11 5l5 1-3 2 4.500 10M7.500 15c3 1 6 1 9 0"/>'],
 [5,'Straw hat','<ellipse cx="12" cy="16" rx="10" ry="3.500"/><path d="M6.500 15.500C6.500 9 8 7 12 7s5.500 2 5.500 8.500M6.700 13c3 1.500 7.600 1.500 10.600 0"/>']];
const drawnHair=[drawnHats[0],[-2,'Bald','<circle cx="12" cy="12" r="9"/><path d="M6 18 18 6"/>'],
 [6,'Great swoop','<path d="M6 19c-4 0-5-5-3-8C4 6 8 4 12 5c1-4 9-3 9 1 0 2-1 3-2 4 2 2 2 5 1 9-1-3-3-5-5-6 0 2 0 3-1 5-2-2-3-3-4-5-2 1-2 3-2 5 0 1-1 1-2 1Z"/>'],
 [7,'Quiff','<path d="M4 17C2 9 7 4 13 4s9 4 7 8c-3-2-6-2-8 0-2 0-3 2-3 5-2-1-3-2-3-4Z"/><circle cx="18" cy="5" r="2.500"/>'],
 [8,'Bob','<path d="M8 20c-2 1-5 0-5-2C2 9 6 4 12 4s10 5 9 14c0 2-3 3-5 2V12c-2 0-3-1-4-2-1 1-2 2-4 2Z"/>'],
 [9,'Shaggy mop','<path d="M3 17C1 9 6 5 12 5s11 4 9 12c-1 1-3 1-3-1l-1-4-2 3-3-4-3 4-2-3-1 4c-1 2-3 2-3 1ZM12 5c0-2 2-3 5-2"/>'],
 [10,'Spikes','<path d="M4 20 2 14l4 1-2-7 5 4 0-8 4 6 4-6 0 8 5-3-2 7 3 0-3 4"/>'],
 [11,'Two buns','<circle cx="6" cy="8" r="4"/><circle cx="18" cy="8" r="4"/><path d="M4 20c0-6 3-9 8-9s8 3 8 9M12 11c2 2 1 4-1 4"/>'],
 [12,'Orange peel','<path d="M3 17C2 9 6 4 12 4s10 5 9 13c-2 2-4 2-5 0-1-4-2-8-4-13M12 4C9 8 8 12 8 17c-1 2-3 2-5 0M8 13c3 2 5 2 8 0"/><circle cx="12" cy="4" r="1"/>']];
const poles=[['0','None','Not magnetic'],['1','Flips','Magnetic, flips by itself'],['2','<i class="pole red"></i>','Red pole'],['3','<i class="pole blue"></i>','Blue pole']];
// Whole bowls to start from.
const bowls=[
 {name:'Mixed',kinds:[0,6,7],deal:{}},
 {name:'Woods',kinds:[2,0,1],deal:{mix:1,magnets:0}},
 {name:'Stones',kinds:[5,9,8],deal:{mix:2,magnets:0}},
 {name:'Magnets',kinds:[10,10,10],deal:{count:40,magnets:1}},
 {name:'Pebbles',kinds:[4,3,6],deal:{count:96,spread:.35,magnets:.1}},
 {name:'A handful',kinds:[3,9,5],deal:{count:12,spread:1.4,magnets:.2}}
];
// keep(piece, picture) hears of every piece somebody has changed, once done.
function createSandbox({host,water,toys,controls,shelf,playing,keep}){
 let tool='hand',press=null,picked=null,scope='one',quiet;
 const anyKind=(rare=Math.random())=>rare<.065?slimeKind:rare<.155?glowKind:rare<.205?lampKind:rare<.235?bombKind:rare<.241?birdKind:Math.random()*10|0;
 const tray=host.querySelector('#tray'),card=host.querySelector('#card'),ring=host.querySelector('#ring'),say=host.querySelector('#say');
 function tell(text){
  say.textContent=text;say.classList.add('on');
  clearTimeout(quiet);quiet=setTimeout(()=>say.classList.remove('on'),2800)
 }
 // One in three stands out, half of those light and half heavy.
 const heft=(kind=Math.random(),much=Math.random())=>kind<.16?.32+.25*much:kind>.84?1.9+1.3*much:.86+.3*much;
 const newcomer=(kind,x,y)=>({...sweetBall(kind),x,y,r:(kind===slimeKind?2.6:kind===birdKind?2.6:kind===giftKind?.7+.9*Math.random():1)*(.095+.075*Math.random()),weight:heft(),charge:+(kind===magnetKind)});
 function anywhere(){
  const [w,h]=water.size();
  const p=newcomer(Math.random()<.08?sweetTool+(3*Math.random()|0):anyKind(),w*(1.7*Math.random()-.85),h*(1.7*Math.random()-.85));
  return {...p,born:{kind:p.kind,r:p.r}}
 }
 function place(kind,x,y,key){
  const [id]=toys.add([newcomer(kind,...water.within([x,y]))],key);
  if(id===undefined)tell('The bowl is full. Scoop a few out first.');
  else if(kind===soapKind)tell('Soap foams by itself. Stir it to whip up more.');
  else if(kind===bombKind)tell('It fizzes away and colours the water.');
  return id
 }
 // Tools share one contract. down, move and up get {x, y, event, hit}, where
 // hit is the id of the piece under the pointer, or null.
 const tools={
  // Drag a ball, stir the water, tap a ball to open it.
  hand:{
   down(at){
    water.stir(at.x,at.y,1);
    if(at.hit!==null)water.grab(at.hit,at.x,at.y)
   },
   move(at){water.stir(at.x,at.y,1)},
   up(at){
    water.stir(0,0,0);
    if(press.still&&performance.now()-press.since<400)pick(press.held)
   }
  },
  // Every ball the pointer crosses leaves the bowl.
  scoop:{
   down(at){press.key='scoop'+performance.now();this.move(at)},
   move(at){
    // Fast strokes skip pixels, so look along the way too.
    const [x,y]=press.last??[at.x,at.y],steps=Math.ceil(Math.hypot(at.x-x,at.y-y)/.05)||1,gone=new Set();
    for(let i=1;i<=steps;i++){
     const hit=water.pick(x+(at.x-x)*i/steps,y+(at.y-y)*i/steps);
     if(hit!==null)gone.add(hit)
    }
    toys.drop([...gone],press.key);
    press.last=[at.x,at.y]
   },
   up(){}
  },
  // Tap to drop one, hold to blow it up, drag to pour.
  add:{
   down(at){
    press.key='pour'+performance.now();press.last=[at.x,at.y];
    press.id=place(press.kind??tool,at.x,at.y,press.key);
    if(press.id===undefined)return;
    water.stir(at.x,at.y,1);water.grab(press.id,at.x,at.y);
    let size=toys.get(press.id).r;const id=press.id,mine=press;
    mine.swell=setInterval(()=>{
     if(performance.now()-mine.since<280||size>=.46)return;
     size+=.012;toys.change([id],{r:size})
    },40)
   },
   move(at){
    if(press.still)return;
    clearInterval(press.swell);
    if(press.carry){water.stir(at.x,at.y,1);return}
    water.stir(0,0,0);
    const [x,y]=press.last;
    if(Math.hypot(at.x-x,at.y-y)<.2)return;
    press.last=[at.x,at.y];
    if(toys.size<mostPieces)place(tool,at.x,at.y,press.key)
   },
   up(){clearInterval(press.swell);water.stir(0,0,0)}
  }
 };
 const fire=createFire({toys,water,held:()=>inHand()});
 const upgrades=createUpgrades({toys,water,tell,shelf,fire});
 Object.assign(tools,createGadgets({toys,water,tell,anyKind,widen:controls.way.roll,fire,upgrades}));
 const stickers=createStickers({host,shelf,toys,water,tell,
  start(event){pick(null);start(event,{with:'stick'})},
  hold(s){choose(s?'stick':'hand');stickers.held(s)}});
 tools.stick=stickers.tool;
 const inHand=()=>press?.id??(press&&current()===tools.hand?press.held:null);
 const current=()=>tools[press?.with??(typeof tool==='number'?'add':tool)];
 function choose(next){
  tool=next;
  host.dataset.tool=typeof next==='number'?'add':next in gadgets?'gadget':next;
  for(const b of tray.querySelectorAll('[data-tool]'))b.setAttribute('aria-pressed',String(b.dataset.tool===String(next)));
  if(next!=='hand')pick(null);
  if(next!=='stick'&&stickers.at)stickers.held(null)
 }
 function read(event){
  const [x,y]=water.point(event);
  return {x,y,event,hit:press&&event.type!=='pointerdown'&&event.type!=='pointerup'?null:water.pick(x,y)}
 }
 function start(event,extra={}){
  press={pointer:event.pointerId,from:[event.clientX,event.clientY],since:performance.now(),still:true,...extra};
  host.classList.add('handling');
  const at=read(event);
  press.held=at.hit;
  current().down(at)
 }
 function release(event){
  if(!press)return;
  if(event)current().up(read(event));else{clearInterval(press.swell);current().stop?.();water.stir(0,0,0)}
  press=null;
  host.classList.remove('handling')
 }
 function pointer(event){
  if(event.type==='pointerdown'){
   if(press||!playing()||event.button||!event.isPrimary||event.target.closest('.ui,#action'))return;
   controls.show(null);
   event.target.setPointerCapture(event.pointerId);
   start(event);
   return
  }
  if(event.pointerId!==press?.pointer)return;
  if(event.type==='pointermove'){
   if(Math.hypot(event.clientX-press.from[0],event.clientY-press.from[1])>8)press.still=false;
   current().move(read(event))
  }else release(event.type==='pointerup'?event:null)
 }
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,pointer);
 window.addEventListener('blur',()=>release());
 // The picture takes in more or less of the world. The balls stay as they are.
 const widen=controls.way.roll;
 // Two fingers pinch it.
 let apart=0;
 const spread=({touches:[a,b]})=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
 document.addEventListener('touchstart',event=>{
  apart=playing()&&event.touches.length===2&&!event.target.closest('.ui')?spread(event):0;
  if(apart)release()
 });
 document.addEventListener('touchmove',event=>{
  if(!apart||event.touches.length!==2)return;
  const now=spread(event);
  widen(60*Math.log2(apart/now));apart=now
 },{passive:true});
 document.addEventListener('keydown',event=>{
  if(!playing()||event.ctrlKey||event.metaKey||event.altKey||event.target.closest('input'))return;
  const by={'-':5,'_':5,'=':-5,'+':-5}[event.key];
  if(by)widen(by)
 });
 // A wheel zooms. Over the picked ball it blows it up or lets it down.
 document.addEventListener('wheel',event=>{
  if(!playing()||event.ctrlKey||event.target.closest('.ui:not(#way),#action'))return;
  event.preventDefault();
  const [x,y]=water.point(event),id=picked;
  if(id===null||water.pick(x,y)!==id){widen(event.deltaY*(event.deltaMode?.8:.04));return}
  toys.change([id],p=>({r:Math.max(.05,p.r*Math.exp(-event.deltaY*.0012))}),'wheel');
  refresh()
 },{passive:false});

 // ---- The tray
 document.documentElement.style.setProperty('--faces',facesDrawn);
 const face=kind=>make('i',{class:'face',style:'--kind:'+faceAt(kind)});
 const button=(name,icon,onclick,more={})=>make('button',{title:name,'aria-label':name,innerHTML:drawn(icon)+`<span>${more.label??name}</span>`,onclick,...more.set});
 const hand=button('Hand','<path d="M8 12V5.500a1.5 1.5 0 0 1 3 0V11m0-6.500a1.5 1.5 0 0 1 3 0V11m0-4.500a1.5 1.5 0 0 1 3 0V14c0 4-2 7-6 7s-5-2-7-5l-1.5-3a1.5 1.5 0 0 1 2.7-1.300L8 13"/>',()=>choose('hand'),{set:{'data-tool':'hand'}});
 const scoop=button('Scoop out','<path d="m14 10 7-7M4 11l9 9c-3 2-6 1-8-1s-3-5-1-8Z"/><path d="m7 9 8 8"/>',()=>choose(tool==='scoop'?'hand':'scoop'),{label:'Scoop',set:{'data-tool':'scoop'}});
 const strip=make('div',{class:'toys'});
 const dropped=[...beadKinds.map(({name},kind)=>[name,kind,kind]),...sweetSorts.map((name,sort)=>[name,sweetTool+sort,sweetFrom+[0,3,13][sort]])];
 dropped.forEach(([name,kind,shown])=>{
  const b=make('button',{title:name,'aria-label':'Add '+name,'data-tool':kind},face(shown),make('span',{},name));
  // Tap to keep dropping this kind, or pull one straight into the water.
  let drag=null,pulled=false;
  b.onpointerdown=e=>{if(!e.button&&e.isPrimary&&playing()){drag={y:e.clientY,id:e.pointerId};pulled=false;b.setPointerCapture(e.pointerId)}};
  b.onpointermove=e=>{
   if(drag?.id!==e.pointerId||press||drag.y-e.clientY<34||e.clientY>tray.getBoundingClientRect().top)return;
   drag=null;pulled=true;pick(null);
   start(e,{with:'add',kind,carry:true})
  };
  b.onpointerup=b.onpointercancel=()=>{drag=null};
  b.onclick=()=>{if(pulled){pulled=false;return}choose(tool===kind?'hand':kind)};
  strip.append(b)
 });
 // Rays, hoses and the rest lie on a shelf of their own above it.
 const kit=make('div',{class:'kit',role:'group','aria-label':'Tools'},...gadgetNames.map(key=>{
  const {name,label,icon,tip}=gadgets[key];
  return button(name,icon,()=>{choose(tool===key?'hand':key);if(tool===key)tell(tip)},{label,set:{'data-tool':key}})
 }));
 // They live in a drawer that slides out of the tray, and pushing it in puts the tool back.
 const pull=button('Tools','<path d="m13 11-8.500 8.500a1.8 1.8 0 0 1-2.500-2.500L10.500 8.500"/><path d="M10.500 8.500a5 5 0 0 1 6.500-6l-3 3 .5 3.500 3.500.5 3-3a5 5 0 0 1-6.500 6"/>',()=>open(opened()==='tools'?null:'tools'),{set:{class:'pull','aria-expanded':false}});
 const peel=button('Stickers','<path d="M20 12V7a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h5ZM12 20c0-5 3-8 8-8M8.500 9.500h.01M14.500 9.500h.01"/>',()=>open(opened()==='stickers'?null:'stickers'),{set:{class:'pull','aria-expanded':false}});
 // One drawer is out at a time.
 const drawers={tools:[kit,pull],stickers:[stickers.drawer,peel]},opened=()=>host.dataset.drawer;
 const open=which=>{
  if(which)host.dataset.drawer=which;else delete host.dataset.drawer;
  for(const [name,[drawer,knob]] of Object.entries(drawers)){drawer.inert=name!==which;knob.setAttribute('aria-expanded',name===which)}
  if(which!=='tools'&&tool in gadgets||which!=='stickers'&&tool==='stick')choose('hand')
 };
 // A plain wheel turns these rows too, for a mouse that only rolls one way.
 for(const row of [strip,kit,...stickers.drawer.querySelectorAll('.sheet,.labels')])row.addEventListener('wheel',event=>{
  if(event.ctrlKey||Math.abs(event.deltaX)>Math.abs(event.deltaY)||row.scrollWidth<=row.clientWidth)return;
  event.preventDefault();
  row.scrollLeft+=event.deltaY*(event.deltaMode?30:1)
 },{passive:false});
 const undo=button('Undo','<path d="M9 7 4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 0 12" transform="translate(0 -3)"/>',()=>{if(toys.undo()){say.classList.remove('on');refresh()}});
 tray.append(make('div',{class:'drawer'},kit,stickers.drawer),
  make('div',{class:'group'},hand,scoop,pull,peel),strip,
  make('div',{class:'group'},
   button('Shake','<path d="M7 5 4 8l3 3-3 3 3 3M17 5l3 3-3 3 3 3-3 3"/><circle cx="12" cy="11" r="2.5"/>',()=>water.shake()),
   button('New bowl','<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01"/>',()=>deal(bowls[0]),{label:'New'}),
   undo));
 function deal(bowl){
  pick(null);toys.deal(bowl.deal);tell(bowl.name);
  controls.set('magnets',100*(bowl.deal.magnets??.42),true)
 }
 // Whole bowls sit on top of the Bowl panel.
 const starts=make('div',{class:'shelf'});
 for(const bowl of bowls)starts.append(make('button',{'aria-label':'New bowl: '+bowl.name,onclick:()=>deal(bowl)},make('i',{},...bowl.kinds.map(face)),make('span',{},bowl.name)));
 const empty=make('button',{class:'wide',onclick(){pick(null);toys.drop(toys.all());tell('Empty. Pick a ball below and pour.')}},'Empty the bowl');
 controls.section('Bowl').prepend(starts);
 controls.section('Bowl').append(empty);

 // ---- The card on one ball
 const parts={};
 const reach=()=>{
  const p=toys.get(picked);
  return scope==='one'?[picked]:scope==='kind'?toys.all().filter(id=>toys.get(id).kind===p.kind):toys.all()
 };
 // Sizes keep their proportions when several balls change together.
 const edit=(patch,key)=>{if(picked!==null){toys.change(reach(),patch,key);refresh()}};
 const scaled=(field,value,key)=>{const ratio=value/toys.get(picked)[field];edit(p=>({[field]:p.id===picked?value:p[field]*ratio}),key)};
 const tile=(face,title,pressed,onclick,style)=>{
  const b=make('button',{title,'aria-label':title,style,innerHTML:face,onclick});
  b.pressed=pressed;return b
 };
 const heading=make('input',{type:'text',class:'called',maxlength:48,'aria-label':'Name',spellcheck:'false',oninput(){toys.change([picked],{name:heading.value.trim()},'name')}}),worn=make('small'),name=make('div',{class:'name'},heading,worn);
 const dresser=createDresser({edit:(layers,key)=>edit({layers},key),collect:stickers.add});
 const bin=button('Take out','<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',()=>{const gone=reach();pick(null);toys.drop(gone)});
 // Only this very piece, whatever else is being changed along with it.
 const heart=button('Love','<path d="M12 20.500C5 15.500 3 12 3 8.500a4.700 4.700 0 0 1 9-2 4.700 4.700 0 0 1 9 2c0 3.500-2 7-9 12Z"/>',()=>{
  toys.change([picked],{loved:toys.get(picked).loved?0:Date.now()});refresh()
 },{set:{class:'heart'}});
 const pin=button('Hold still','<path d="M9 4h6l-1 6 3 3H7l3-3ZM12 13v7"/>',()=>edit({still:+!toys.get(picked).still},'still'));
 const twin=button('Copy','<rect x="4" y="4" width="11" height="11" rx="3"/><path d="M9 19h7a4 4 0 0 0 4-4V8"/>',()=>{
  const p=toys.get(picked),[x,y]=toys.where(picked);
  const [id]=toys.add([{...p,loved:0,x:x+(x>0?-1:1)*p.r*1.5,y}]);
  if(id===undefined)tell('The bowl is full. Scoop a few out first.')
 });
 parts.scope=createChips({id:'scope',name:'What to change',value:scope,options:[['one','This ball'],['kind','All like it'],['all','Every ball']],change:v=>{scope=v}});
 const kinds=make('div',{class:'tiles kinds'},...beadKinds.map((k,kind)=>{
  const b=tile('',k.name,p=>p.kind===kind,()=>edit(p=>({kind,r:kind===slimeKind&&p.kind!==slimeKind?Math.max(p.r,.26):p.r,charge:kind===magnetKind?p.charge||1:p.kind===magnetKind?0:p.charge}),'kind'));
  b.append(face(kind));return b
 }));
 const skins=Object.entries(skinsOf).map(([kind,list])=>[+kind,make('div',{class:'tiles dots'},tile('','Any of them',p=>p.stone<0,()=>edit({stone:-1},'stone'),'--dot:conic-gradient('+[...list,list[0]].map(s=>s.colour??s.colours[0])+')'),
  ...list.map(({name,colour,colours},stone)=>tile('',name,p=>p.stone===stone,()=>edit({stone},'stone'),'--dot:'+(colour??colours[0]))))]);
 const colours=make('div',{class:'tiles dots'},
  tile('','Its own colour',p=>p.tint==null,()=>edit({tint:null},'tint'),'--dot:conic-gradient(#ab6b42,#99413d,#21705d,#557795,#ab6b42)'),
  ...swatches.map(c=>tile('',c,p=>p.tint===parseInt(c.slice(1),16),()=>edit({tint:parseInt(c.slice(1),16),scheme:-2},'tint'),'--dot:'+c)));
 // Flags and other colours to wear, and how.
 const stripesOf=({stripes,chevrons=[],ring,wedge})=>'linear-gradient('+[...(chevrons.length||wedge||ring?[...chevrons,wedge,ring].filter(Boolean):[]),...stripes].flatMap((c,i,all)=>[c+' '+100*i/all.length+'%',c+' '+100*(i+1)/all.length+'%'])+')';
 // What else it is made of.
 const mixes=make('div',{class:'tiles kinds mixes'},tile(drawn('<path d="M6 6l12 12M18 6L6 18"/>'),'Nothing else',p=>!mixOf(p),()=>edit({mix:0},'mix')),...beadKinds.map((k,kind)=>{
  const b=tile('',k.name,p=>mixOf(p)?.kind===kind,()=>edit(p=>({mix:p.kind===kind?0:mixFrom({...plainPiece,kind,look:p.look},mixOf(p)?.much??1)}),'mix'));
  b.append(face(kind));return b
 }));
 const treats1=make('div',{class:'tiles kinds sweets'},...sweets.map(({name},n)=>{
  const b=tile('',name,p=>mixOf(p)?.kind===sweetFrom+n,()=>edit(p=>({mix:sweetMix(n,mixOf(p)?.much??1)}),'mix'));
  b.append(face(sweetFrom+n));return b
 }));
 const liveries=make('div',{class:'tiles dots'},
  tile('','As it comes',p=>p.scheme===-1,()=>edit({scheme:-1,flown:0,way:-1},'scheme'),'--dot:conic-gradient(#e40303,#ffed00,#008026,#004dff,#750787,#e40303)'),
  tile('','Plain',p=>p.scheme===-2,()=>edit({scheme:-2,flown:0,layers:[]},'scheme'),'--dot:#8b929c'),
  ...schemes.map((s,scheme)=>tile('',s.name,p=>schemeOf(p)===scheme,()=>edit(p=>({scheme,way:wayOf(p)}),'scheme'),'--dot:'+stripesOf(s))));
 const ways=make('div',{class:'tiles words'},...schemeWays.map((name,way)=>tile(name,name,p=>wayOf(p)===way,()=>edit(p=>({way,scheme:schemeOf(p)}),'way'))));
 const marks=make('div',{class:'tiles marks'},...drawnMarks.map(([v,title,icon])=>tile(drawn(icon),title,p=>p.mark===v,()=>edit({mark:v},'mark'))));
 const hats=make('div',{class:'tiles marks'},...drawnHats.map(([v,title,icon])=>tile(drawn(icon),title,p=>p.hat===v,()=>edit({hat:v},'hat')))),hatted=make('h3',{},'Hat'),
  cuts=make('div',{class:'tiles marks'},...drawnHair.map(([v,title,icon])=>tile(drawn(icon),title,p=>p.hair===v,()=>edit({hair:v},'hair')))),haired=make('h3',{},'Hair');
 const ices=make('div',{class:'tiles marks'},...drawnIces.map(([v,title,icon])=>tile(drawn(icon),title,p=>p.ice===v,()=>edit({ice:v},'ice')))),iced=make('h3',{},'Ice');
 const inks=make('div',{class:'tiles dots'},...dyes.map(([v,title,dot])=>tile('',title,p=>p.dye===v,()=>edit(p=>({dye:v,mark:p.mark===-2?-1:p.mark}),'dye'),'--dot:'+dot)));
 const bar=(field,options)=>(parts[field]=createBar({id:'ball-'+field,home:null,value:options.min,...options})).row;
 parts.charge=createChips({id:'ball-charge',name:'Magnet',value:'0',options:poles,change:v=>edit({charge:+v},'charge')});
 card.append(
  make('header',{},name,heart,twin,pin,bin,make('button',{class:'shut','aria-label':'Done',innerHTML:drawn('<path d="m5 13 4 4L19 7"/>'),onclick:()=>pick(null)})),
  make('div',{class:'body'},
   parts.scope.row,
   bar('size',{name:'Size',min:5,max:48,step:.5,show:v=>Math.round(v/.14)+'%',change:v=>scaled('r',v/100,'size')}),
   kinds,...skins.map(([,tiles])=>tiles),colours,make('h3',{},'Mixed with'),mixes,make('h3',{},'Made of sweets'),treats1,
   bar('much',{name:'How much of it',min:5,max:100,show:share,change:v=>edit(p=>{const mix=mixOf(p);return mix?{mix:{...mix,much:v/100}}:{}},'much')}),
   make('h3',{},'Layers'),...dresser.row,make('h3',{},'Flags and colours'),liveries,ways,
   hatted,hats,haired,cuts,iced,ices,make('h3',{},'Glowing mark'),marks,inks,
   bar('glow',{name:'Glow',min:0,max:300,show:share,home:100,change:v=>edit({glow:v/100},'glow')}),
   make('h3',{},'Feel and sound'),
   bar('weight',{name:'Weight',min:-3,max:3,step:.1,show:v=>v?'×'+(2**v).toFixed(v<0?2:1):'Natural',home:0,change:v=>edit({weight:2**v},'weight')}),
   bar('bounce',{name:'Bounce',min:0,max:100,show:share,change:v=>edit({bounce:v/100},'bounce')}),
   bar('pitch',{name:'Pitch',min:-24,max:24,step:1,show:signed(' st'),home:0,change:v=>edit({pitch:v},'pitch')}),
   make('h3',{},'Magnet'),parts.charge.row));
 function refresh(){
  undo.disabled=!toys.canUndo;
  if(picked===null)return;
  const p=toys.get(picked);
  if(!p){pick(null);return}
  sitting.piece=p;
  if(essence(p)!==sitting.was)sitting.due=performance.now()+150;
  heading.placeholder=kindName(p);if(document.activeElement!==heading)heading.value=p.name;
  const flag=schemeOf(p);worn.textContent=[(p.name||titleOf(p))&&materialName(p),flag>=0&&schemes[flag].name,personOf(p)?.loves].filter(Boolean).join(' · ');ways.hidden=flag<0;
  dresser.show(p,sitting.fresh);sitting.fresh=false;
  for(const [kind,tiles] of skins)tiles.hidden=p.kind!==kind;hatted.hidden=hats.hidden=haired.hidden=cuts.hidden=p.kind!==slimeKind;iced.hidden=ices.hidden=neverIced.includes(p.kind);
  parts.size.set(100*p.r);parts.glow.set(100*p.glow);parts.weight.set(+Math.log2(p.weight).toFixed(1));
  parts.bounce.set(p.bounce<0?46:100*p.bounce);parts.pitch.set(p.pitch);parts.much.row.hidden=!mixOf(p);parts.much.set(100*(mixOf(p)?.much??1));parts.charge.set(p.charge);
  pin.setAttribute('aria-pressed',String(!!p.still));heart.setAttribute('aria-pressed',String(!!p.loved));
  for(const group of [kinds,mixes,treats1,...skins.map(([,tiles])=>tiles),colours,liveries,ways,hats,cuts,ices,marks,inks])for(const b of group.children)b.setAttribute('aria-pressed',String(b.pressed(p)))
 }
 function pick(id){
  if(id===picked)return;
  const was=picked;
  picked=id;
  if(sitting&&essence(sitting.piece)!==sitting.was){
   const done={...sitting.piece,still:0,born:null};
   keep(done,sitting.picture);
   // Closed before its picture was taken: the next frame shows it still.
   if(sitting.due<Infinity)parting={id:was,done}
  }
  sitting=id===null?null:{fresh:true,was:essence(toys.get(id)),picture:''};
  ring.hidden=card.hidden=id===null;
  if(id!==null)open(null);
  host.classList.toggle('editing',id!==null);
  if(id===null){if(was!==null)controls.toggled?.();return}
  controls.show(null);
  if(scope!=='one'){scope='one';parts.scope.set('one')}
  refresh();
  card.lastChild.scrollTop=0;
  seat=null;
  follow()
 }
 // The card sits beside the ball, on the roomier side, and moves over only
 // when the ball grows or drifts under it. Narrow screens dock it below.
 let seat=null;
 // The piece as it was when the card opened, as it is, and its picture.
 let sitting=null,parting=null;
 function makeRoom([x,y,r]){
  if(innerWidth<=640){card.style.left=card.style.top='';return}
  if(seat&&(x+r+20<seat.left||x-r-20>seat.left+seat.width))return;
  const {width,height}=card.getBoundingClientRect();
  const left=Math.max(12,Math.min(innerWidth-width-12,x>innerWidth/2?x-r-34-width:x+r+34));
  if(left===seat?.left)return;
  card.style.left=left+'px';
  if(!seat)card.style.top=Math.max(12,Math.min(innerHeight-height-12,y-height/2))+'px';
  seat={left,width}
 }
 // The ring stays on the ball, and its knob pulls the size.
 function follow(){
  if(parting){
   const spot=water.locate(parting.id);
   if(spot)keep(parting.done,water.picture(spot));
   parting=null
  }
  if(picked===null)return;
  const spot=water.locate(picked);
  if(!spot)return;
  if(sitting.due<performance.now()){sitting.due=Infinity;sitting.picture=water.picture(spot)}
  const [x,y,r]=spot;
  if(!knob.pull)makeRoom(spot);
  ring.style.transform=`translate(${x}px,${y}px)`;
  ring.style.setProperty('--r',Math.max(18,r)+'px')
 }
 const knob=ring.querySelector('button');
 knob.onpointerdown=e=>{knob.setPointerCapture(e.pointerId);knob.pull=[...water.locate(picked),toys.get(picked).r]};
 knob.onpointermove=e=>{
  if(!knob.pull)return;
  const [,,shown,r]=knob.pull,[x,y]=water.locate(picked);
  scaled('r',Math.max(.05,Math.min(Math.max(r,.48),r*Math.max(12,Math.hypot(e.clientX-x,e.clientY-y)-8)/shown)),'size')
 };
 knob.onpointerup=knob.onpointercancel=()=>{knob.pull=null};
 knob.onkeydown=e=>{
  const way={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1}[e.key];
  if(way){e.preventDefault();scaled('r',toys.get(picked).r*1.08**way,'size')}
 };
 document.addEventListener('keydown',e=>{
  if(!playing()||e.target.matches('[type=text]'))return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();if(toys.undo()){say.classList.remove('on');refresh()}}
  else if((e.key==='Delete'||e.key==='Backspace')&&picked!==null){const gone=[picked];pick(null);toys.drop(gone)}
 });
 open(null);choose('hand');refresh();
 return {anywhere,refresh,follow,release,tell,
  get grabbed(){return inHand()},fire,upgrades,
  get held(){return press!==null},
  get busy(){return picked!==null},
  // Step back once: close the card, then put the tool away.
  back(){
   if(picked!==null){pick(null);return true}
   if(tool!=='hand'){choose('hand');return true}
   if(opened()){open(null);return true}
   return false
  }}
}
