// The pieces as the page knows them. The sound kernel owns where they are and
// how they move. The page owns what each one is, and every change to that goes
// through here, so all of it can be taken back.
//
// A piece: {id, look, kind, stone, r, weight, bounce, charge, still, pitch, tint,
// mark, dye, glow}. r is its natural size, which the bowl may stretch to fit.
//  stone, bounce, mark and dye below zero mean "as the material has
// it", and a null tint keeps the material's own colour.
const plainPiece={kind:0,stone:-1,r:.14,weight:1,bounce:-1,charge:0,still:0,pitch:0,tint:null,mark:-1,dye:-1,glow:1,hat:-1};
const magnetKind=10,mostPieces=96;
// How many pieces a new bowl gets. 58 crowd the water. Most bowls cover about 60
// to 80% as much of it, with 41 to 51, and one in five holds more, up to 58.
const bowlful=()=>Math.round(Math.random()<.2?51+7*Math.random():41+10*Math.random());
function createToybox({send,changed}){
 // Pieces sent and not yet heard back about, and pieces the kernel may still
 // report once after they were taken out.
 const known=new Map(),waiting=new Set(),leaving=new Map(),past=[];
 let ids=[],poses=new Float32Array(0),surface,bounds,crowd=0,next=0;
 const clip=(v,low,high)=>Math.max(low,Math.min(high,v));
 function where(id){
  const i=ids.indexOf(id);
  return i<0?[0,0]:[poses[5*i],poses[5*i+1]]
 }
 // One step back is one gesture. Changes under the same key within a moment
 // of each other belong together, and only the first knows the old state.
 function record(key,back,once){
  const now=performance.now(),last=past.at(-1);
  if(key&&last?.key===key&&now-last.at<1500){last.at=now;if(!once)last.steps.push(back)}
  else past.push({key,at:now,steps:[back]});
  if(past.length>200)past.shift()
 }
 function put(list){
  const room=mostPieces-toys.size,fitting=list.slice(0,Math.max(0,room));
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
 const toys={
  get size(){return known.size},
  get canUndo(){return past.length>0},
  get next(){return next},
  get:id=>known.get(id),where,
  all:()=>[...known.keys()],
  // Everything the view needs for a frame, in the kernel's order.
  frame:()=>({ids,pieces:ids.map(id=>known.get(id)??leaving.get(id)),poses,surface,bounds}),
  // Snapshots from the kernel. A piece it no longer has is gone.
  follow(data){
   ({ids,poses,surface,bounds,crowd}=data);
   for(const id of ids)waiting.delete(id);
   if(leaving.size)for(const id of leaving.keys())if(!ids.includes(id))leaving.delete(id);
   if(ids.length!==known.size-waiting.size){
    const here=new Set(ids);
    for(const id of known.keys())if(!here.has(id)&&!waiting.has(id))known.delete(id);
    changed()
   }
  },
  // Pieces the kernel dealt by itself, as [kind, r, weight, bounce, charge].
  adopt({from,beads}){
   beads.forEach(([kind,r,,,charge],i)=>{
    const id=from+i;
    known.set(id,{...plainPiece,id,look:id%997,kind,r,charge})
   });
   next=Math.max(next,from+beads.length);
   changed()
  },
  add(wishes,key){
   const list=put(wishes.map(wish=>{const id=next++;return {...plainPiece,...wish,id,look:id%997}}));
   if(list.length)record(key,()=>take(list.map(p=>p.id)));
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
  // patch is an object, or a function of the piece that returns one.
  change(which,patch,key){
   const old=which.map(id=>known.get(id)).filter(Boolean);
   if(!old.length)return;
   reshape(old.map(p=>{
    const n={...p,...typeof patch==='function'?patch(p):patch};
    n.r=clip(n.r,.05,.48);
    return n
   }));
   record(key&&key+which.join(),()=>reshape(old.filter(p=>known.has(p.id))),true);
   changed()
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
   const step=past.pop();
   if(!step)return false;
   for(const back of step.steps.reverse())back();
   changed();
   return true
  },
  snapshot:()=>({crowd,pieces:toys.all().map(id=>{const [x,y]=where(id);return {...known.get(id),x,y}})}),
  // Start again from a saved bowl, or from nothing.
  restore(list=[]){
   known.clear();waiting.clear();leaving.clear();past.length=0;ids=[];next=0;
   for(const piece of list){known.set(piece.id,piece);waiting.add(piece.id);next=Math.max(next,piece.id+1)}
  }
 };
 return toys
}
