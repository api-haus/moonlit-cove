// Things to hold over the bowl: rays, a dryer, two hoses and a jar of sprinkles.
// Each works on what lies within its reach for as long as it is held, and one
// hold is one step to take back.
//
// touch(piece, dt, way, far, hold) runs
// about thirty times a second for every piece in reach: way points from the
// pointer to it, and far is how far out it is, from 0 to 1. sweep runs once.
const again=(hold,id,wait)=>{
 const now=performance.now();
 if(now<(hold.due.get(id)??0))return false;
 hold.due.set(id,now+wait);return true
};
// As large as a thing can be, it outgrows the world: the view widens and all
// the rest dwindles. Where the way out ends, it grows itself, and fills the pond.
const mostR=.479,outgrow=(r,by,widen)=>Math.min(Math.max(r,spanR),r*by*Math.exp(-widen(82*Math.log(by))/82));
const dwindle=(id,by,{toys,key})=>{
 const rest=toys.all().filter(other=>other!==id&&toys.get(other).r>.0201);
 if(rest.length)toys.change(rest,q=>({r:q.r/by,born:q.born&&{...q.born,r:q.born.r/by}}),key,true);
 for(const m of unions.values())if(m.gone!==id)m.left/=by**3
};
// Bodies run into each other, any number at once, and into one that is itself
// being taken in. Nothing is lost: what leaves one arrives in the other, past
// the largest size too. unions, in merging.js, holds one entry for each of them.
const entering=id=>unions.has(id),dyeing=new Map(),owes=new Map();let flowing=0,beats=0;
const painted1=(p,ink)=>{const own=mixOf(p);return coated1(own)?{mix:sameMix(own,{ink})}:{tint:parseInt(ink.slice(1),16)}};
// Who takes in a colour turns little by little to the one of both.
function dye(id,ink,share,beats,toys){
 const now=shownInk(toys.get(id));
 dyeing.set(id,{now,to:blended(dyeing.get(id)?.to??now,ink,share),beat:0,beats})
}
const wears=p=>p.hat>=1||hairOf(p)>0;
function unite(who,other,to,ink,hold){
 const size=other.r/who.r;
 // The larger, the longer it takes.
 unions.set(other.id,{who:who.id,gone:other.id,to,hold,since:performance.now(),soft:alive(who)?1:.6,dons:!wears(who)&&wears(hold.toys.get(who.id)),done:0,beat:0,beats:Math.round(24*Math.max(.7,Math.min(1.5,other.r/.17))),left:other.r**3});
 if(ink)dye(who.id,ink,size**3/(1+size**3),unions.get(other.id).beats,hold.toys);else if(coated1(mixOf(hold.toys.get(who.id))))dyeing.delete(who.id);
 flowing||=setInterval(flow,33)
}
function flow(){
 const rise=t=>t*t*(3-2*t),into=new Map(),sizes=new Map(),ended=[],spent=[];let hold;
 for(const m of unions.values()){
  const {toys}=hold=m.hold;
  // What is left is a speck. It goes once the picture has caught up.
  if(m.done===1){if(toys.get(m.gone)){if(++m.beat>m.beats+8)spent.push(m.gone)}continue}
  // Floated away, or taken by another tool.
  if(!toys.get(m.gone)||!toys.get(m.who)){unions.delete(m.gone);continue}
  const rest=1-m.done;m.done=++m.beat<m.beats?rise(m.beat/m.beats):1;
  const part=m.left*(1-(1-m.done)/rest);m.left-=part;
  const on=unions.get(m.who);
  if(on?.done<1)on.left+=part;else into.set(m.who,(into.get(m.who)??0)+part);
  if(m.done===1)ended.push(m)
 }
 if(!hold){clearInterval(flowing);flowing=0;dyeing.clear();owes.clear();return}
 const {toys,key,widen}=hold;beats++;
 for(const [id,part] of into){
  const p=toys.get(id),owed=owes.get(id)??1,k=Math.cbrt(1+part/owed**3/p.r**3),own=Math.min(k,Math.max(1,mostR/(p.full||p.r))),over=k/own;
  sizes.set(id,p.r*own);
  if(over>1){sizes.set(id,outgrow(p.r*own,over,widen));owes.set(id,owed*over)}
 }
 for(const m of unions.values())if(m.done<1||ended.includes(m))sizes.set(m.gone,Math.cbrt(m.left));
 for(const [id,d] of dyeing){
  if(d.beat>=d.beats||!toys.get(id)){dyeing.delete(id);continue}
  const rest=1-rise(d.beat/d.beats);
  d.now=blended(d.now,d.to,1-(1-rise(++d.beat/d.beats))/rest);if(!sizes.has(id))sizes.set(id,toys.get(id).r)
 }
 if(sizes.size)toys.change([...sizes.keys()].filter(id=>toys.get(id)),p=>({r:sizes.get(p.id),...dyeing.has(p.id)?painted1(p,dyeing.get(p.id).now):{}}),key,true);
 if(beats%4===0||ended.length)for(const [id,owed] of owes){owes.delete(id);if(toys.get(id))dwindle(id,owed,hold)}
 for(const {gone,who} of ended){
  // Who is on the way into it goes on into who took it.
  for(const m of unions.values())if(m.who===gone){m.who=who;if(m.done===1)m.soft=0}
  dyeing.delete(gone)
 }
 if(spent.length)toys.drop(spent,key);
 for(const id of new Set([...unions.values()].map(m=>m.who))){const p=toys.get(id),patch=p&&tidied(p);if(patch)toys.tidy(id,patch)}
}
// What comes of two: a patch of the one taken in, as large as its share. Two of
// about a size may also end in one colour mixed of both, either in the stuff of
// who stays or in that of the other. Now and then a swirl. Flags and stickers
// stay in sight. A colour alone would not show on a body with patches, so that
// one takes a coat.
function outcome(who,other,pose){
 const luck=Math.random(),share=other.r**3/(who.r**3+other.r**3),sort=p=>{const mix=mixOf(p);return coated1(mix)?mix.kind:p.kind},levels=levelsOf(mixOf(who)),patched=levels.some(m=>!coated1(m));
 if(Math.abs(share-.5)>.2||[who,other].some(p=>schemeOf(p)>=0)||other.layers?.length||luck<(levels.length&&!patched?.75:.5))return [married(who,other,{...pose,how:'split'})];
 if(luck>.93)return [married(who,other,pose)];
 const [a,b]=[who,other].map(wholeInk);
 if(patched||sort(who)!==sort(other)&&(sort(other)===fluffKind||Math.random()<.5))return [married(who,other,{...pose,ink:blended(a,b,share)})];
 const {mix,flown,scheme,layers,...rest}=married(who,other);
 return [rest,b]
}
const gadgets={
 freeze:{name:'Freeze ray',label:'Freeze',tip:'Hold it over anything to freeze it.',reach:.3,
  icon:'<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M12 7l-2.500-2M12 7l2.500-2M12 17l-2.500 2M12 17l2.500 2"/>',
  touch(p,dt,way,far,{toys,key,tell}){
   if(p.ice>0)return;
   if(p.kind!==slimeKind&&neverIced.includes(p.kind))tell(p.kind===fluffKind?'Too fluffy to freeze.':p.kind===birdKind?'It shakes the ice off.':'Too slippery to freeze.');
   else toys.change([p.id],{ice:1},key,true)
  }},
 grow:{name:'Grow ray',label:'Grow',tip:'Hold it over anything to make it grow, in the end as large as the pond.',reach:.26,
  icon:'<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>',
  sweep(near,{toys,key,dt,widen}){
   // It keeps to one thing for as long as it is held.
   const p=near.find(q=>q.id===this.one)??near[0];
   if(!p)return;
   this.one=p.id;
   if((p.full||p.r)<mostR)return toys.change([p.id],{r:p.r*Math.exp(.6*dt)},key,true);
   const r=outgrow(p.r,Math.exp(.17*dt),widen);if(r>p.r+1e-5)toys.change([p.id],{r},key,true);this.owed=(this.owed??0)+dt;
   if(!again(this,'rest',110))return;
   dwindle(p.id,Math.exp(.17*this.owed),{toys,key});this.owed=0
  }},
 shrink:{name:'Shrink ray',label:'Shrink',tip:'Hold it over anything to make it shrink.',reach:.26,
  icon:'<path d="M20 10h-6V4M14 10l7-7M4 14h6v6M10 14l-7 7"/>',
  touch(p,dt,way,far,{toys,key}){if(p.r>.05)toys.change([p.id],{r:p.r*Math.exp(-.6*dt)},key,true)}},
 mutate:{name:'Mutagen ray',label:'Mutate',tip:'Hold it over anything. Who knows?',reach:.24,
  icon:'<path d="M9 3h6M10 3v6l-5 9c-1 2 0 3 2 3h10c2 0 3-1 2-3l-5-9V3M7.500 15h9"/><path d="M11 18h.01M14 17.500h.01"/>',
  touch(p,dt,way,far,{toys,key,anyKind}){
   if(!again(this,p.id,650))return;
   // Who is alive stays alive.
   const kind=Math.random()<.4?alive(p)?living[Math.random()*living.length|0]:anyKind():p.kind,other=anyKind();
   toys.change([p.id],{kind,look:Math.random()*997|0,char:null,stone:-1,tint:null,mark:-1,dye:-1,scheme:-1,way:-1,layers:null,name:alive(p)?p.name:'',mix:Math.random()<.25?sweetMix(anySweet(),.35+.65*Math.random()):Math.random()<.4&&other!==kind?mixFrom({...plainPiece,kind:other,look:Math.random()*997|0},.35+.65*Math.random()):0,hat:-1,hair:-1,
    r:p.r*(.88+.26*Math.random())},key,true)
  }},
 merge:{name:'Merge ray',label:'Merge',tip:'Hold it between two things to make them one.',reach:.62,
  icon:'<circle cx="8" cy="12" r="5"/><circle cx="16" cy="12" r="5"/><path d="M12 9v6"/>',
  touch(p,dt,[x,y],far,{nudge}){nudge(p.id,-1.9*dt*x*(1-.5*far),-1.9*dt*y*(1-.5*far))},
  sweep(all,hold){
   const {toys,key,turned}=hold,near=all.filter(p=>!entering(p.id));
   if(near.length<2||!again(this,'pair',180))return;
   // The first two that touch, from the middle of the ray outward.
   const spots=near.map(p=>toys.where(p.id)),size=1.25*this.stretch(toys);let pair;
   for(let j=1;j<near.length&&!pair;j++)for(let i=0;i<j&&!pair;i++)if(Math.hypot(spots[i][0]-spots[j][0],spots[i][1]-spots[j][1])<=size*(near[i].r+near[j].r))pair=[near[i],near[j]];
   if(!pair)return;
   let [who,other]=leading(...pair);
   // Of two much alike the one in front leads, as the other slides in behind it.
   if(lively(who)===lively(other)&&other.r>.7*who.r&&toys.where(other.id)[1]>toys.where(who.id)[1])[who,other]=[other,who];
   // It waits for room, so that every one of them shows.
   if(levelsOf(mixOf(who)).length>=mostMerges)return;
   // And until it can be drawn.
   if(!hold.ready(who.kind,2,[who,other].some(p=>p.kind===fluffKind||furIn(mixOf(p)))))return;
   const side=[who,other].map(p=>toys.where(p.id)),far=Math.hypot(side[1][0]-side[0][0],side[1][1]-side[0][1])||1,to=[(side[1][0]-side[0][0])/far,(side[1][1]-side[0][1])/far,0];
   const [way,came]=[who,other].map(p=>[...turned(p.id,[0,0,1])??[0,0,1],...turned(p.id,to)??[1,0,0]]);
   const [both,ink]=outcome(who,other,{way,came});
   toys.change([who.id],{...both,r:who.r},key,true);
   unite(who,other,to,ink,hold)
  }},
 split:{name:'Split ray',label:'Split',tip:'Hold it over anything to make two of it.',reach:.2,
  icon:'<path d="M12 3l-2 4 4 4-4 4 2 6"/><path d="M8 6a6 6 0 0 0 0 12M16 6a6 6 0 0 1 0 12"/>',
  touch(p,dt,way,far,{toys,key,nudge,tell}){
   if(p.r<.075||!again(this,p.id,900))return;
   if(toys.size>=mostPieces)return tell('The bowl is full.');
   const {id,...own}=p,[x,y]=toys.where(id),r=p.r/Math.cbrt(2),a=Math.random()*6.283,out=[Math.cos(a),Math.sin(a)];
   toys.change([id],{r,layers:layersOf(p)},key,true);
   const [twin]=toys.add([{...own,r,layers:layersOf(p),x:x+out[0]*r,y:y+out[1]*r}],key);
   this.due.set(twin,performance.now()+900);
   nudge(id,-.5*out[0],-.5*out[1])
  }},
 dry:{name:'Hair dryer',label:'Dryer',tip:'Blows things about, dries paint and melts ice.',reach:.6,
  icon:'<path d="M9 4a5 5 0 1 0 0 10h3l7-2V6l-7-2ZM8 14l1 7h3l-1-7"/><path d="M9 9h.01M22 7v4"/>',
  touch(p,dt,[x,y],far,{toys,key,nudge}){
   nudge(p.id,1.7*dt*x*(1-far),1.7*dt*y*(1-far));
   if(p.ice!==-2)toys.change([p.id],{ice:-2},key,true)
  }},
 suck:{name:'Vacuum hose',label:'Vacuum',tip:'Pulls everything in, foam and colour too.',reach:.85,
  icon:'<path d="M3 5c6 0 5 9 10 9M3 9c3 0 2 9 9 9"/><path d="M12 12l9-3v12l-9-1Z"/>',
  touch(p,dt,[x,y],far,{toys,key,nudge,at}){
   nudge(p.id,-2.6*dt*(x+.5*y)*(1.1-far),-2.6*dt*(y-.5*x)*(1.1-far));
   const [u,v]=toys.where(p.id);
   if(Math.hypot(u-at[0],v-at[1])<.1)toys.drop([p.id],key)
  }},
 hose:{name:'Water hose',label:'Hose',tip:'Pushes things along, washes foam away and puts out fires.',reach:.5,stirs:true,
  icon:'<path d="M3 18c0-7 4-9 9-9h2V6h4v9h-4v-3h-2c-4 0-6 1-6 6Z"/><path d="M21 7h.01M21 10.500h.01M21 14h.01"/>',
  touch(p,dt,[x,y],far,{nudge,fire}){nudge(p.id,2.4*dt*x*(1-far),2.4*dt*y*(1-far));if(far<.6)fire.douse(p.id,dt)}},
 feed:{name:'Sprinkles',label:'Sprinkles',tip:'Slimes and fluffs love them.',reach:.4,
  icon:'<path d="M8 3h8v4H8ZM7 7h10l1 14H6Z"/><path d="M10 11l1.500 1M14 10.500l-1 1.500M10 16l1.500-1M14 15l1 1.500"/>',
  touch(p,dt,[x,y],far,{nudge}){
   if(!alive(p))return;
   nudge(p.id,-.5*dt*x,-.5*dt*y);
   if(!again(this,p.id,1500+900*Math.random()))return;
   nudge(p.id,.1*x,.1*y,1)
  }},
 burn:{name:'Burn ray',label:'Burn',tip:'Sets things on fire. The living run from it, water puts it out.',reach:.09,
  icon:'<path d="M12 21c-4 0-6.500-2.600-6.500-6 0-4 3.500-5.500 3.500-9.500 2.500 1 4 3 4 5 1-.500 1.500-1.500 1.500-2.500 2.500 1.500 4 4.200 4 7 0 3.400-2.500 6-6.500 6Z"/><path d="M12 21c-1.800 0-2.800-1.200-2.800-2.700 0-1.800 1.800-2.300 2.300-4.300 1.900 1.200 3.300 2.600 3.300 4.300 0 1.500-1 2.700-2.800 2.700Z"/>',
  touch(p,dt,way,far,{toys,key,fire}){
   if(p.ice>0){if(!alive(p))toys.change([p.id],{ice:-2},key,true);return}
   const [x,y]=toys.where(p.id);
   fire.heat(p,dt,way,Math.hypot(x-this.at[0],y-this.at[1]))
  },
  aims(at,{fire}){this.at=at;fire.aim(at)}
 },
 spark:{name:'Spark ray',label:'Spark',tip:'Leaps from thing to thing. Try it on ice, coal, steel and gems.',reach:.34,
  icon:'<path d="M13 2 5 13h6l-2 9 9-12h-6l3-8Z"/>',
  sweep(near,{toys,key,dt,at,upgrades,nudge}){
   // It keeps to its way for a moment, so that it does not jump about.
   if(again(this,'way',260)){
    this.chain=[];let from=at,reach=this.reach;
    while(this.chain.length<4){
     let best,least=reach;
     for(const id of toys.all()){
      const [x,y]=toys.where(id),d=Math.hypot(x-from[0],y-from[1])-toys.get(id).r;
      if(d<least&&!this.chain.includes(id)){least=d;best=id}
     }
     if(best===undefined)break;
     this.chain.push(best);from=toys.where(best);reach=.2+toys.get(best).r
    }
   }
   const hand=[.45*at[0]+.5*toys.frame().bounds[0],1.75*toys.frame().bounds[1],.6],chain=this.chain.filter(id=>toys.get(id));
   upgrades.bolts([{from:hand,to:[...at,.1],wide:.13,strength:.9},...chain.map((id,i)=>({from:i?chain[i-1]:[...at,.1],to:id,wide:.15-.012*i,strength:1-.12*i}))]);
   chain.forEach((id,i)=>{
    const p=toys.get(id);
    if(upgrades.work('spark',p,dt*(1-.15*i),key))return;
    if(alive(p)&&!this.due.has('alive'+id)){this.due.set('alive'+id,Infinity);upgrades.tickle(p,key)}
    else if(again(this,'hop'+id,700)){const a=Math.random()*6.283;nudge(id,.12*Math.cos(a),.12*Math.sin(a))}
   })
  },
  aims(at,{upgrades}){if(!at)upgrades.bolts([])}
 }
};
const gadgetNames=Object.keys(gadgets);
// The tools for the hand, by the contract of the others: see sandbox.js.
function createGadgets({toys,water,tell,anyKind,widen,fire,upgrades}){
 let hold;
 const stretch=()=>{
  // How much larger the bowl shows a piece than its natural size.
  // Some are growing or shrinking just now, so the middle one tells.
  const {ids,pieces,poses}=toys.frame(),by=ids.map((id,i)=>poses[5*i+2]/pieces[i].r).sort((a,b)=>a-b);
  return by[by.length>>1]??1
 };
 function work(){
  const now=performance.now(),dt=Math.min(.1,(now-hold.last)/1000),{gadget,at,name}=hold,near=[];
  hold.last=now;hold.dt=dt;
  const wide=gadget.reach;
  for(const id of toys.all()){
   const [x,y]=toys.where(id),dx=x-at[0],dy=y-at[1],p=toys.get(id),d=Math.hypot(dx,dy),gap=Math.max(0,d-.6*p.r);
   if(gap<wide)near.push([gap,p,[dx/Math.max(d,.02),dy/Math.max(d,.02)],d])
  }
  // Of several under the hand, the one it points at best comes first.
  near.sort((a,b)=>a[0]-b[0]||a[3]-b[3]);
  for(const [gap,p,way] of near)if(toys.get(p.id)===p&&!(gap<.3*wide&&name!=='spark'&&upgrades.work(name,p,dt,hold.key)))gadget.touch?.(p,dt,way,gap/wide,hold);
  gadget.sweep?.(near.map(([,p])=>toys.get(p.id)).filter(Boolean),hold);
  if(gadget.stirs){const a=now*.013;water.stir(at[0]+.05*Math.cos(a),at[1]+.05*Math.sin(a),1)}
 }
 const tool=name=>({
  down(at){
   const gadget={...gadgets[name],due:new Map(),stretch};
   hold={gadget,name,upgrades,at:[at.x,at.y],last:performance.now(),key:name+performance.now(),toys,tell,anyKind,widen,fire,ready:water.ready,nudge:water.nudge,turned:water.turned};
   gadget.aims?.(hold.at,hold);
   water.beam([at.x,at.y,gadgetNames.indexOf(name)]);
   hold.timer=setInterval(work,33)
  },
  move(at){hold.at=[at.x,at.y];hold.gadget.aims?.(hold.at,hold);water.beam([at.x,at.y,gadgetNames.indexOf(name)])},
  up(){this.stop()},
  stop(){clearInterval(hold?.timer);hold?.gadget.aims?.(null,hold);hold=null;water.beam();water.stir(0,0,0)}
 });
 return Object.fromEntries(gadgetNames.map(name=>[name,tool(name)]))
}
