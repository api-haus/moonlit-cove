// What burns, and who runs from it. How it looks is in burning.js.
//
// A fire begins at a spot on a piece, creeps round it, eats its way in and jumps
// to what touches it. Water puts it out and leaves the piece as it then was. A
// piece keeps {char: [x, y, z, reached, eaten]}, the spot in its own axes.
//
// How well each kind burns, in the order of beadKinds. Below zero it only glows
// where it is heated. Nothing for what lives, or once did.
const burnsAs=[1,.85,1,1.1,1.15,-1,-1,-1,-1,-1,-1,0,.6,.9,.8,1.5,-1,.75,.7,-1,-1,1.5,-1,0,0,1,0];
const onStuff=kind=>kind>=sweetFrom?.8:kind===slimeKind?.45:kind===fluffKind?1.7:burnsAs[kind];
const tinder=p=>{
 if(alive(p)||p.kind===specimenKind)return 0;
 const mix=mixOf(p);
 return mix?.much>.5?onStuff(mix.kind):burnsAs[p.kind]
};
// Ice, stone and steel keep a living thing safe.
const fireproof=p=>{const mix=mixOf(p);return p.ice>0||!!mix&&coated1(mix)&&onStuff(mix.kind)<0};
const rimEnd=.094;
// held(): the piece in the hand. told(list): who is on the run, see beadDash.
function createFire({toys,water,held}){
 const lit=new Map(),warm=new Map(),running=new Map();
 let ray=null,timer=0,last=0,key='',quiet=0;
 const size=p=>p.r;
 function wake(){if(!timer){last=performance.now();timer=setInterval(step,33)}}
 function light(id,from){
  const p=toys.get(id),was=lit.get(id);
  if(was){was.out=false;return was}
  if(!lit.size)key='fire'+performance.now();
  const rate=tinder(p),old=p.char,own={from:old?old.slice(0,3):water.turned(id,from)??[0,0,1],front:rate<0?1:old?.[3]??0,eaten:rate<0?-1:old?.[4]??0,heat:0,rate,out:false,at:0};
  lit.set(id,own);warm.delete(id);wake();
  return own
 }
 // The ray rests on a piece: way points from the pointer to it.
 function heat(p,dt,[x,y],far){
  if(alive(p)||!tinder(p))return;
  const off=Math.min(.95,far/p.r),own=light(p.id,[-x*off,-y*off,Math.sqrt(1-off*off)]);
  own.at=performance.now();
  if(own.rate>0)own.front+=.22*dt*own.rate
 }
 function douse(id,dt){
  const own=lit.get(id);
  warm.delete(id);
  if(own&&(own.heat-=2.2*dt)<.45)own.out=true
 }
 function burn(dt,now){
  const gone=[];
  for(const [id,own] of lit){
   const p=toys.get(id);
   if(!p){lit.delete(id);continue}
   if(p.ice>0)own.out=true;
   if(own.rate<0){
    const on=now-own.at<120&&!own.out;
    own.heat+=((on?1:0)-own.heat)*(1-Math.exp(-dt/(on?1.8:3.2)));
    if(!on&&own.heat<.012)lit.delete(id);
    continue
   }
   if(own.out){
    own.heat*=Math.exp(-2.6*dt);
    if(own.heat>.01)continue;
    lit.delete(id);
    toys.change([id],{char:[...own.from,+own.front.toFixed(3),+own.eaten.toFixed(3)]},key,true);
    continue
   }
   own.heat+=(1-own.heat)*(1-Math.exp(-dt/.7));
   own.front=Math.min(1.2,own.front+dt*own.rate/6.5);
   if(own.front>.5)own.eaten+=dt*own.rate/(9+34*size(p));
   if(own.eaten>=1){gone.push(id);continue}
   if(own.front<.35||own.eaten>.85)continue;
   // On to whatever it touches, before long.
   const [x,y]=toys.where(id);
   for(const other of toys.all()){
    if(lit.has(other))continue;
    const q=toys.get(other),rate=tinder(q),[u,v]=toys.where(other);
    if(rate<=0||q.ice>0||q.char?.[4]>.7||Math.hypot(u-x,v-y)>p.r+q.r+.035)continue;
    const all=(warm.get(other)??0)+dt*rate*own.heat;
    if(all<2.6)warm.set(other,all);else{const d=Math.hypot(x-u,y-v)||1;light(other,[(x-u)/d*.8,(y-v)/d*.8,.6])}
   }
  }
  if(gone.length){gone.forEach(id=>lit.delete(id));toys.drop(gone,key)}
 }
 // The way out of the bowl from a spot, and how far past the edge it is.
 function edge(x,y,[bx,by]){
  const u=Math.abs(x)-bx,v=Math.abs(y)-by;
  return u>v?[Math.sign(x)||1,0,u]:[0,Math.sign(y)||1,v]
 }
 function flee(dt){
  const {bounds}=toys.frame(),dash=[],heats=[];
  if(!bounds)return;
  if(ray)heats.push([...ray,.17]);
  for(const [id,own] of lit)if(own.rate>0&&own.heat>.15)heats.push([...toys.where(id),toys.get(id).r+.03]);
  quiet=heats.length?0:quiet+dt;
  for(const id of running.keys())if(!toys.get(id))running.delete(id);
  for(const id of toys.all()){
   const p=toys.get(id);
   if(!alive(p))continue;
   if(id===held()){running.delete(id);continue}
   const [x,y]=toys.where(id);
   let its=running.get(id),px=0,py=0,near=0;
   if(!fireproof(p))for(const [u,v,r] of heats){
    const d=Math.hypot(x-u,y-v)||.001,close=1-(d-r-p.r)/.24;
    if(close<=0)continue;
    const w=close*close;px+=w*(x-u)/d;py+=w*(y-v)/d;near=Math.max(near,close)
   }
   if(!its){if(!near)continue;running.set(id,its={corner:0,out:false,side:id%2?1:-1,wait:2.5+2.5*((id*.618)%1),calm:0,last:[x,y]})}
   const [nx,ny,past]=edge(x,y,bounds),along=[-ny,nx],l=Math.hypot(px,py)||1;px/=l;py/=l;
   const speed=.3+1.15*Math.min(1.2,near);
   if(!its.out){
    if(!near){if(quiet>.6||(its.calm+=dt)>.5)running.delete(id);dash.push([id,0,0,0]);continue}
    its.calm=0;
    // Up against the rim it slips along it for a moment, then over it goes.
    const pinned=past>-p.r-.04&&px*nx+py*ny>-.2;
    its.corner=pinned?its.corner+dt*(near>.55?2:1):Math.max(0,its.corner-.4*dt);
    if(its.corner>.45){its.out=true;its.corner=0;its.last=[x,y];dash.push([id,.95*nx,.95*ny,1]);continue}
    let vx=px,vy=py;
    if(pinned){const go=Math.sign(px*along[0]+py*along[1])||its.side;vx=.9*go*along[0]+.1*nx;vy=.9*go*along[1]+.1*ny}
    dash.push([id,speed*vx,speed*vy,0]);continue
   }
   // Outside: over the rim, and near it, out of the reach of any flame.
   const rest=rimEnd+p.r+.02;
   if(past<rimEnd+.85*p.r&&!its.back){dash.push([id,.75*nx,.75*ny,1]);its.wait1=0;continue}
   // Pushed about, it takes longer to trust the place again.
   const moved=Math.hypot(x-its.last[0],y-its.last[1])/Math.max(dt,.01);its.last=[x,y];
   if(near||heats.length||moved>.6&&!its.back){its.wait1=0;if(near)its.back=false}else its.wait1=(its.wait1??0)+dt;
   if(its.wait1>its.wait)its.back=true;
   if(its.back){
    if(past<-p.r){running.delete(id);dash.push([id,0,0,0]);continue}
    const [bx,by]=bounds,room=p.r+.02,ax=Math.abs(x)>bx-room&&!nx?-Math.sign(x)*.4:0,ay=Math.abs(y)>by-room&&!ny?-Math.sign(y)*.4:0;
    dash.push([id,-.5*nx+ax,-.5*ny+ay,-1]);continue
   }
   const slip=near?Math.sign(px*along[0]+py*along[1])*.5*near:0,to=Math.max(-.5,Math.min(.5,2.2*(rest+.12*near-past)));
   dash.push([id,to*nx+slip*along[0],to*ny+slip*along[1],0])
  }
  water.dash(dash)
 }
 function step(){
  const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;
  burn(dt,now);flee(dt);
  if(!ray&&!lit.size&&!running.size){clearInterval(timer);timer=0;warm.clear()}
 }
 return {heat,douse,
  forget(id){lit.delete(id);warm.delete(id)},
  // Where the ray lands, or nothing.
  aim(at){ray=at;if(at)wake()},
  get out(){return [...running].filter(([,its])=>its.out).map(([id])=>id)},
  get running(){return [...running]},
  get burning(){return lit.size},
  // For the picture: what row 32 says of a piece. See burning.js.
  of(p){
   const own=lit.get(p.id);
   if(own){own.spot??=packed1(own.from);return [own.spot,own.front,own.eaten,Math.max(0,own.heat)]}
   return p.char?[packed1(p.char),p.char[3],p.char[4],0]:null
  }}
}
