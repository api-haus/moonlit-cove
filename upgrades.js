// What matter turns into when it is worked on. A path has the tool that walks it,
// which pieces it is open to, how many seconds it takes, and what comes of it.
// A ring closes round the piece meanwhile, and comes off slowly when it is left.
//
// of(p, scar): scar is what fire.of tells, [spot, how far round, eaten, heat],
// with eaten below zero for what only glows where it is heated.
const charredThrough=scar=>!!scar&&scar[2]>=0&&scar[1]>.85,redHot=scar=>!!scar&&scar[2]<0&&scar[3]>.5;
const becomes=(kind,more)=>({kind,stone:-1,tint:null,char:null,mix:0,ice:-2,...more});
const upgradePaths=[
 {name:'Obsidian',how:'charred, then frozen',by:['freeze'],takes:1.3,hue:[.62,.42,1.3],of:(p,scar)=>charredThrough(scar),into:()=>becomes(8)},
 {name:'Diamond',how:'coal under a spark',by:['spark'],takes:2.2,hue:[.7,1,1.35],of:(p,scar)=>charredThrough(scar),into:()=>becomes(9,{stone:0})},
 {name:'Geode',how:'ice under a spark',by:['spark'],takes:1.7,hue:[.4,1.05,1.3],of:p=>p.ice>0&&p.kind!==9,into:()=>becomes(9,{stone:1+Math.floor(7*Math.random())})},
 {name:'Fire opal',how:'red-hot stone, cooled at once',by:['freeze','hose'],takes:.7,hue:[1.3,.55,.3],of:(p,scar)=>redHot(scar)&&![9,tombKind,moaiKind].includes(p.kind),into:()=>becomes(9,{stone:4})},
 {name:'Rainbow gem',how:'a gem under a spark',by:['spark'],takes:2.4,hue:[1.2,.5,1.1],of:p=>p.kind===9&&schemeOf(p)<0,into:()=>({stone:0,scheme:Math.floor(schemes.length*Math.random())})},
 {name:'Nightlight',how:'steel under a spark',by:['spark'],takes:1.8,hue:[1.3,.85,.35],of:p=>p.kind===10,into:()=>becomes(14)},
 {name:'Leaf lantern',how:'wood, watered well',by:['hose'],takes:3.2,hue:[.35,1.2,.4],of:(p,scar)=>p.kind<5&&!scar,into:()=>becomes(lanternKind)},
 {name:'Ice cream',how:'a drink, frozen',by:['freeze'],takes:1.5,hue:[1.25,.75,1],of:p=>p.kind===drinkKind,into:()=>becomes(sweetBody,{mix:sweetMix(anySweet(2))})},
 {name:'Chick',how:'an egg, kept warm',by:['dry'],takes:2.8,hue:[1.3,1,.35],of:p=>p.kind===eggKind,into:()=>becomes(fluffKind,{tint:0xffd768,hair:-1,hat:-1})}
];
// The living only play along, once in a hold, and stay who they are.
const sparkedAlive=p=>p.kind===slimeKind&&hairOf(p)!==10?{hair:10}:p.kind===fluffKind&&p.r<.4?{r:p.r*1.12}:null;
// spot(id): where a piece is and how large it shows. ready(kind): whether that
// kind can be drawn without a pause.
function createUpgrades({toys,water,tell,shelf,fire}){
 const under=new Map(),shows=[],taken=new Map();let last=performance.now(),bolts=[];
 const found=()=>shelf.get('found')??[];
 const pathOf=(tool,p)=>alive(p)||p.kind===specimenKind?null:upgradePaths.find(path=>path.by.includes(tool)&&path.of(p,fire.of(p)));
 function show(p,hue,how){
  const [x,y]=toys.where(p.id);
  shows.push({id:p.id,x,y,r:p.r,hue,how,at:performance.now(),turn:Math.random()*6.283});
  if(shows.length>6)shows.shift();
  // All about it is pushed off a little.
  for(const id of toys.all()){
   const [u,v]=toys.where(id),d=Math.hypot(u-x,v-y);
   if(id!==p.id&&d<p.r+.4){const by=.5*(1-d/(p.r+.4))/Math.max(d,.05);water.nudge(id,by*(u-x),by*(v-y))}
  }
 }
 // One step of a tool on a piece. Tells whether a path took it.
 function work(tool,p,dt,key){
  // One step up in one hold.
  if(taken.get(p.id)===key)return true;
  const path=pathOf(tool,p);
  if(!path)return false;
  let its=under.get(p.id);
  if(its?.path!==path)under.set(p.id,its={path,done:0});
  its.at=performance.now();its.tool=tool;
  its.done=Math.min(1,its.done+dt/path.takes);
  const next=path.into(p);
  if(!water.ready(next.kind??p.kind)||its.done<1)return true;
  under.delete(p.id);fire.forget(p.id);taken.set(p.id,key);
  toys.change([p.id],next,key,true);show(p,path.hue,tool);
  const have=found(),fresh=!have.includes(path.name);
  if(fresh)shelf.set('found',[...have,path.name]);
  tell(fresh?`${path.name}: ${path.how}. ${have.length+1} of ${upgradePaths.length} found.`:`${path.name}.`);
  return true
 }
 return {work,
  tickle(p,key){const next=sparkedAlive(p);if(next){toys.change([p.id],next,key,true);show(p,[.6,.8,1.3],'tickle')}},
  // From the hand to where it points, and on from one to the next.
  bolts(list){bolts=list},
  // For the picture: what is under way, what has just happened, and the sparks.
  scene(now){
   const dt=Math.min(.1,(now-last)/1000);last=now;
   for(const [id,its] of under){
    if(now-its.at>150)its.done-=.5*dt;
    if(its.done<=0||!toys.get(id))under.delete(id)
   }
   while(shows.length&&now-shows[0].at>1700)shows.shift();
   return under.size||shows.length||bolts.length?{under,shows,bolts}:null
  }}
}
