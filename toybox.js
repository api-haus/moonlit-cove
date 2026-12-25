// The pieces as the page knows them. The sound kernel owns where they are and
// how they move. The page owns what each one is, and every change to that goes
// through here, so all of it can be taken back.
//
// A piece: {id, look, kind, stone, r, weight, bounce, charge, still, pitch, tint,
// mark, dye, glow, layers, name}. r is its natural size, which the bowl may stretch to fit.
//  stone, bounce, mark, dye, scheme and way below zero mean "as the material has
// it", and a null tint keeps the material's own colour. Null layers are the ones
// it was dealt, see stencils.js, and a null mix likewise, see mixing.js. loved is a mark of its own for each loved one,
// or 0. flown is how many merges the flag has been through, see since in
// merging.js. flownBy packs it.
// The largest a piece gets: more than fills any pond.
const spanR=1.6,plainPiece={kind:0,stone:-1,r:.14,weight:1,bounce:-1,charge:0,still:0,pitch:0,tint:null,mark:-1,dye:-1,scheme:-1,flown:0,way:-1,layers:null,name:'',mix:null,glow:1,hat:-1,hair:-1,day:0,ice:-1,char:null,loved:0,full:0,born:null};
const nameOf=p=>p.name||kindName(p);
const kindName=p=>titleOf(p)||materialName(p);
const materialName=p=>{const mix=mixOf(p),own=(skinsOf[p.kind]?.[stoneOf(p)]??beadKinds[p.kind]).name;return !mix?own:mix.kind===p.kind?own:p.kind===sweetBody&&mix.kind>=sweetFrom&&coated1(mix)?stuffOf(mix).name:stuffOf(mix).name+' '+own.toLowerCase()};
// What makes a piece itself, wherever it lies and whatever its number.
// One saved before there was all that there is now.
const whole=piece=>({...plainPiece,...piece,...(piece.hat>5?{hat:-1,hair:piece.hat}:{})});
const essence=({id,x,y,still,born,...own})=>JSON.stringify(own);
// How large a piece is as what a feast makes of it, against how it was dealt.
const festiveSize={'Bath bomb':look=>1.2+.4*((look*.4142+.3)%1),Bird:look=>2.5+.5*((look*.4142+.3)%1),Fluff:look=>1.45+.75*((look*.4142+.3)%1),Specimen:look=>1.25+.5*((look*.4142+.3)%1),Gift:look=>.7+.9*((look*.4142+.3)%1),Pumpkin:look=>1.15+.75*((look*.4142+.3)%1),Tombstone:look=>1.2+.4*((look*.4142+.3)%1),Moai:look=>1.25+.7*((look*.4142+.3)%1),'Leaf lantern':look=>1.15+.5*((look*.4142+.3)%1),Drink:look=>1.1+.35*((look*.4142+.3)%1),Egg:look=>.85+.4*((look*.4142+.3)%1),Ornament:()=>1};
const magnetKind=10,mostPieces=96;
// How many pieces a new bowl gets. Most cover half to two thirds of the water,
// and one in eight is as full as it goes without them pushing each other about.
const bowlful=()=>Math.round(Math.random()<.125?40+8*Math.random():28+10*Math.random());
function createToybox({send,changed,day=()=>today}){
 // Pieces sent and not yet heard back about, and pieces the kernel may still
 // report once after they were taken out.
 const known=new Map(),waiting=new Set(),leaving=new Map(),past=[];
 // How one of them would look, while somebody is still deciding.
 let trial=null;
 // How far birds have grown up, as they do on the way out. full is how large
 // one gets.
 let grown=0;
 const raised=p=>p.kind!==birdKind?p:p.full?{...p,r:p.full*birdSize(grown)}:{...p,full:p.r,r:p.r*birdSize(grown)};
 let ids=[],poses=new Float32Array(0),surface,naps,bounds,crowd=0,next=0,fizzed=0;
 const clip=(v,low,high)=>Math.max(low,Math.min(high,v));
 function where(id){
  const i=ids.indexOf(id);
  return i<0?[0,0]:[poses[5*i],poses[5*i+1]]
 }
 // One step back is one gesture. Changes under the same key within a moment
 // of each other belong together. Of those to the same thing, named by once,
 // only the first knows the old state.
 function record(key,back,once,stroke){
  const now=performance.now(),last=past.at(-1);
  if(key&&last?.key===key&&(stroke||now-last.at<1500)){last.at=now;if(!once||!last.seen.has(once))last.steps.push(back);last.seen.add(once)}
  else past.push({key,at:now,steps:[back],seen:new Set([once])});
  if(past.length>200)past.shift()
 }
 function put(list){
  const room=mostPieces-toys.size,fitting=list.slice(0,Math.max(0,room)).map(raised);
  for(const piece of fitting){known.set(piece.id,piece);waiting.add(piece.id)}
  if(fitting.length)send({add:fitting});
  return fitting
 }
 function take(gone){
  for(const id of gone){leaving.set(id,known.get(id));known.delete(id);waiting.delete(id)}
  send({drop:gone})
 }
 function reshape(list){
  for(const piece of list)known.set(piece.id,piece);
  send({shape:list})
 }
 // Bath bombs dissolve in a minute or two, large ones later. Nobody did that,
 // so it is not a step to take back.
 function fizz(){
  const now=performance.now(),dt=Math.min(1,(now-fizzed)/1000);
  if(dt<.1)return;
  fizzed=now;
  const young=[...known.values()].filter(p=>p.kind===birdKind&&!waiting.has(p.id)&&Math.abs(raised(p).r-p.r)>.003);
  if(young.length)reshape(young.map(raised));
  const bombs=[...known.values()].filter(p=>p.kind===bombKind&&!waiting.has(p.id)).map(p=>({...p,r:p.r-dt*(.0012+.005*p.r)}));
  const spent=bombs.filter(p=>p.r<=.055);
  if(bombs.length>spent.length)reshape(bombs.filter(p=>p.r>.055));
  if(spent.length){take(spent.map(p=>p.id));changed()}
 }
 const toys={
  get size(){return known.size},
  get canUndo(){return past.length>0},
  get next(){return next},
  get:id=>known.get(id),where,
  all:()=>[...known.keys()],
  try(id,patch){const p=known.get(id);trial=p?{...p,...patch(p)}:null},
  raise(zoom){grown=birdGrown(zoom)},
  // Everything the view needs for a frame, in the kernel's order.
  frame:()=>({ids,pieces:ids.map(id=>trial?.id===id?trial:known.get(id)??leaving.get(id)),poses,surface,naps,bounds}),
  // Snapshots from the kernel. A piece it no longer has is gone.
  follow(data){
   ({ids,poses,surface,naps,bounds,crowd}=data);
   fizz();
   for(const id of ids)waiting.delete(id);
   if(leaving.size)for(const id of leaving.keys())if(!ids.includes(id))leaving.delete(id);
   if(ids.length!==known.size-waiting.size){
    const here=new Set(ids);
    for(const id of known.keys())if(!here.has(id)&&!waiting.has(id))known.delete(id);
    changed()
   }
  },
  // One floated out of view. Undo puts it back in the pool.
  lose(id){
   const piece=known.get(id);
   if(!piece)return;
   leaving.set(id,piece);known.delete(id);
   record('away',()=>put([{...piece,x:bounds[0]*(Math.random()-.5),y:bounds[1]*(Math.random()-.5)}]));
   changed()
  },
  // One has gone for good, by its own wish: no step to take back.
  release(id){if(known.has(id)){take([id]);changed()}},
  // Pieces the kernel dealt by itself, as [kind, r, weight, bounce, charge].
  adopt({from,beads}){
   beads.forEach(([kind,r,,,charge],i)=>{
    const id=from+i;
    known.set(id,{...plainPiece,id,look:Math.random()*997|0,day:day(),kind,r,charge,born:{kind,r}})
   });
   next=Math.max(next,from+beads.length);
   // One bowl in fifteen has a bird in it.
   if(beads.length&&Math.random()<1/15){const id=from+Math.floor(Math.random()*beads.length);if(known.get(id).kind<magnetKind)reshape([raised({...known.get(id),kind:birdKind,r:.38+.08*Math.random(),born:null})])}
   changed()
  },
  add(wishes,key){
   const list=put(wishes.map(wish=>{const id=next++;return {...plainPiece,look:Math.random()*997|0,day:day(),...wish,id}}));
   if(list.length)record(key,()=>take(list.map(p=>p.id).filter(id=>known.has(id))));
   changed();
   return list.map(p=>p.id)
  },
  drop(gone,key){
   const list=gone.filter(id=>known.has(id)).map(id=>{const [x,y]=where(id);return {...known.get(id),x,y}});
   if(!list.length)return;
   take(list.map(p=>p.id));
   record(key,()=>put(list));
   changed()
  },
  // The same to look at, but simpler. No step to take back.
  tidy(id,patch){reshape([{...known.get(id),...patch}])},
  // patch is an object, or a function of the piece that returns one. stroke:
  // all that key does belongs together, whichever pieces it is done to.
  change(which,patch,key,stroke){
   const old=which.map(id=>known.get(id)).filter(Boolean);
   if(!old.length)return;
   reshape(old.map(p=>{
    const own=typeof patch==='function'?patch(p):patch,n={...p,...own};
    // Remade by hand, it is no longer the season's to change.
    if('kind' in own||'r' in own&&!('born' in own))n.born=null;
    n.r=clip(n.r,.02,spanR);
    if(n.kind===birdKind)n.full=clip(n.r/birdSize(grown),.04,spanR);
    return n
   }));
   const same=which.join();
   record(key&&(stroke?key:key+same),()=>reshape(old.filter(p=>known.has(p.id))),same,stroke);
   changed()
  },
  // Let the plain ones that were dealt become what the season makes of them,
  // or turn back. born keeps what they were. This is not a step to take back.
  dress(felt){
   const list=[];
   for(const p of known.values()){
    if(!p.born||p.born.kind>=magnetKind)continue;
    const name=guise(p.look,felt),kind=name?beadKinds.findIndex(k=>k.name===name):p.born.kind;
    if(kind!==p.kind)list.push({...p,kind,r:clip(p.born.r*(festiveSize[name]?.(p.look)??1),.02,.48)})
   }
   if(list.length){reshape(list);changed()}
  },
  // Tip the bowl out and let the kernel deal a new one.
  deal({count=bowlful(),spread=1,mix=0,magnets=.42}={}){
   const before=toys.snapshot(),from=next;
   next+=count;
   send({restock:{count,spread,mix,magnets,from,seed:crypto.getRandomValues(new Uint32Array(1))[0]||37}});
   record('',()=>{take(toys.all());send({crowd:before.crowd});put(before.pieces)})
  },
  // Bring the bowl to a number of pieces.
  fill(count,random){
   const extra=count-toys.size;
   if(extra>0)toys.add(Array.from({length:extra},random),'fill');
   else if(extra<0)toys.drop(toys.all().slice(extra),'fill')
  },
  // Spread magnetism over a share of the pieces, the same ones first.
  magnetise(share){
   const wants=p=>(p.look*.618034+.31)%1<share;
   const which=toys.all().filter(id=>{const p=known.get(id);return wants(p)!==p.charge>0});
   toys.change(which,p=>({charge:wants(p)?1:0}),'magnets')
  },
  // Nothing before this can be taken back.
  settle(){past.length=0},
  undo(){
   unions.clear();
   const step=past.pop();
   if(!step)return false;
   for(const back of step.steps.reverse())back();
   changed();
   return true
  },
  snapshot:()=>({crowd,pieces:toys.all().map(id=>{const [x,y]=where(id);return {...known.get(id),x:clip(x,-bounds[0],bounds[0]),y:clip(y,-bounds[1],bounds[1])}})}),
  // Start again from a saved bowl, or from nothing.
  restore(list=[]){
   unions.clear();known.clear();waiting.clear();leaving.clear();past.length=0;ids=[];next=0;
   for(const kept of list){
    const piece=whole(kept);
    known.set(piece.id,piece);waiting.add(piece.id);next=Math.max(next,piece.id+1)}
  }
 };
 return toys
}
