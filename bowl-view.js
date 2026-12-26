// pull: how much smaller the pool looks than it does up close.
function bowlCamera(bounds,pull=0){
 const s=Math.sin(.29),c=Math.cos(.29),inv=1/(6.8*Math.max(...bounds));
 return [.835*(1-pull)*(1-s*inv*bounds[1]),s,c,inv]
}
// How far from the middle of the pool the water is in view, along each side.
function bowlScope([bx,by],pull=0){
 const [scale,s,c,inv]=bowlCamera([bx,by],pull),at=[-1,1].map(up=>{
  const v=(up-s*inv*by*.9)*by/scale,y=-v/(c-s*inv*v);
  return [bx/scale*(1-s*inv*y),Math.abs(y)]
 });
 return [0,1].map(i=>.04+Math.max(at[0][i],at[1][i]))
}
// Where the camera rests: a little further off once the picture widens.
const restingPull=zoom=>{const t=Math.max(0,Math.min(1,zoom-1));return .16*t*t*(3-2*t)};
// How fast time goes in the picture. The bowl's own keeps step: see bowlGiant.
const slowness=zoom=>1-.45*Math.min(1,zoom/21);
// The part of a picture that a box on the water covers, up to a height over it.
function boxRect([x0,y0,x1,y1],high,bounds,[scale,s,c,inv],{w,h}){
 const X=[],Y=[];
 for(const x of [x0,x1])for(const y of [y0,y1])for(const z of [0,high]){
  const far=1-(s*y+c*z)*inv;
  X.push(.5*w*(1+x*scale/(bounds[0]*far)));Y.push(.5*h*(1+(z*s-y*c)*scale/(bounds[1]*far)+s*inv*bounds[1]*.9))
 }
 const at=(a,most)=>Math.max(0,Math.min(most,a)),l=at(Math.floor(Math.min(...X)),w),b=at(Math.floor(Math.min(...Y)),h);
 return [l,b,at(Math.ceil(Math.max(...X)),w)-l,at(Math.ceil(Math.max(...Y)),h)-b]
}
// The part of a picture that the pool covers, as x, y, width and height.
function poolRect([bx,by],[scale,s,c,inv],{w,h}){
 const X=bx+.06,Y=by+.06;
 const side=.5*w*Math.min(1,X*scale/(bx*(1-s*Y*inv)));
 const [low,high]=[Y,-Y].map(y=>.5*h*(1+Math.max(-1,Math.min(1,s*inv*by*.9-y*c*scale/(by*(1-s*y*inv))))));
 return [Math.floor(.5*w-side),Math.floor(low),Math.ceil(2*side)+1,Math.ceil(high-low)+1]
}
function bowlPointer(x,y,bounds,[scale,s,c,inv]=bowlCamera(bounds)){
 y+=s*inv*bounds[1]*bounds[1]*.9;
 const Y=y/(scale*c+y*s*inv);
 return [x*(1-Y*s*inv)/scale,Y]
}
// What the view remembers about each piece. Pieces come, go and trade places,
// so every array is held here and follows them by id.
function bowlMemory(){
 const held=[],fresh=new Uint8Array(crowd).fill(1);
 let order=[];
 return {fresh,
  hold(stride,array=new Float32Array(crowd*stride)){held.push([array,stride]);return array},
  follow(ids){
   if(ids.length===order.length&&ids.every((id,i)=>id===order[i]))return;
   const from=ids.map(id=>order.indexOf(id)),was=fresh.slice();
   for(const [array,stride] of held){
    const old=array.slice();
    from.forEach((j,i)=>{if(j>=0)array.set(old.subarray(j*stride,(j+1)*stride),i*stride)})
   }
   from.forEach((j,i)=>fresh[i]=j<0?1:was[j]);
   order=[...ids]
  }}
}
// The eight pieces with the smallest gap to each one, or -1. Shadows and
// mirror images look no further.
function nearestPieces(sphere,near,count){
 const gaps=new Float32Array(8);
 for(let i=0;i<count;i++){
  const at=i*4;
  gaps.fill(Infinity);
  const ids=[-1,-1,-1,-1,-1,-1,-1,-1];
  for(let j=0;j<count;j++){
   if(j===i)continue;
   const b=j*4,gap=Math.hypot(sphere[b]-sphere[at],sphere[b+1]-sphere[at+1])-sphere[b+3];
   if(gap>=gaps[7])continue;
   let k=7;
   for(;k>0&&gaps[k-1]>gap;k--){gaps[k]=gaps[k-1];ids[k]=ids[k-1]}
   gaps[k]=gap;ids[k]=j
  }
  for(let k=0;k<8;k++)near[4*(i+(k>>2)*crowd)+(k&3)]=ids[k]
 }
}
// The waterline round each piece, at eight points, in radii above its centre.
// Water climbs the side that leads, sinks behind it, and sloshes round the rim
// for a while. It leaves a wet film that drains, and foam where it broke.
function bowlRims(memory,level,wet,froth){
 const speed=memory.hold(8),last=memory.hold(2);
 const turn=[...Array(8).keys()].map(k=>[Math.cos(k*Math.PI/4),Math.sin(k*Math.PI/4)]);
 // Values 0 to 3 sit in one texture row and 4 to 7 in the next.
 const at=(i,k)=>4*(i+(k>>2)*crowd)+(k&3);
 return (poses,rise,dt,clock,water)=>{
  const count=poses.length/5;
  for(let i=0;i<count;i++){
   const j=i*5,x=poses[j],y=poses[j+1],r=poses[j+2];
   if(memory.fresh[i]){
    for(let k=0;k<8;k++){level[at(i,k)]=.3;wet[at(i,k)]=.6;froth[at(i,k)]=speed[8*i+k]=0}
   }else if(dt>0){
    const vx=(x-last[2*i])/dt,vy=(y-last[2*i+1])/dt,rest=water.elevation(x,y);
    for(let left=dt;left>1e-4;left-=.02){
     const h=Math.min(left,.02);
     for(let k=0;k<8;k++){
      const [c,s]=turn[k],o=at(i,k),m=8*i+k,here=level[o];
      const swell=water.elevation(x+1.15*r*c,y+1.15*r*s);
      const aim=.34-rise[i]/r+3*swell+1.6*(swell-rest)+.5*Math.tanh(5*(vx*c+vy*s))
       +.11*Math.sin(1.7*clock+k*Math.PI/4+i*2.1)+.06*Math.sin(2.9*clock-k*Math.PI/2+i);
      const beside=level[at(i,k+1&7)]+level[at(i,k+7&7)]-2*here;
      speed[m]+=h*(78*(aim-here)+46*beside-4.6*speed[m])
     }
     for(let k=0;k<8;k++){
      const o=at(i,k),m=8*i+k,next=level[o]+h*speed[m];
      level[o]=Math.max(-1,Math.min(.8,next));
      if(level[o]!==next)speed[m]*=-.2;
      wet[o]=Math.max(level[o],wet[o]-.085*h);
      froth[o]=Math.min(1,froth[o]*Math.exp(-h/1.3)+h*5*Math.max(0,Math.abs(speed[m])-.16))
     }
    }
   }
   last[2*i]=x;last[2*i+1]=y
  }
 }
}
// The pieces that can lean into the lamp of each one, four at the most and the
// closest to its rays first. Then everyone in order, the furthest first, and
// before them who is being taken in.
function sortPieces(sphere,near,over,order,count,[,s,c],[X,Y,Z],behind){
 const line=[...Array(count).keys()];
 for(let i=0;i<count;i++){
  const a=4*i,found=[];
  for(let k=0;k<8;k++){
   const n=near[4*(i+(k>>2)*crowd)+(k&3)],b=4*n;
   if(n<0)break;
   const x=sphere[b]-sphere[a],y=sphere[b+1]-sphere[a+1],z=sphere[b+2]-sphere[a+2],t=x*X+y*Y+z*Z;
   const gap=Math.hypot(x-t*X,y-t*Y,z-t*Z)-1.3*sphere[b+3]-sphere[a+3];
   if(t+sphere[a+3]>0&&gap<0)found.push([gap,n])
  }
  found.sort((a,b)=>a[0]-b[0]);
  for(let k=0;k<4;k++)over[a+k]=found[k]?.[1]??-1
 }
 // Who is taken in lies right under who takes it.
 const height=i=>{const [on,deep]=behind.get(i)??[];return on===undefined?sphere[4*i+1]*s+sphere[4*i+2]*c:height(on)-1e-5*deep};
 line.sort((a,b)=>height(a)-height(b)).forEach((i,k)=>order[4*k]=i)
}
// Where the sun or the moon stands at an hour from 0 to 1, what it sheds, and
// how much of the open sky's own light is left. The moon is down for a third of
// its round. The sun comes back behind a cloud.
function heavens(night,hour,clock){
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),ease=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
 const t=night?Math.min(1,hour/.66):hour,lift=Math.sin(Math.PI*t),turn=(170*t-215)*Math.PI/180;
 const z=night?.42+.42*lift:.36+.54*lift,flat=Math.sqrt(1-z*z),x=flat*Math.cos(turn),y=flat*Math.sin(turn);
 let beam=ease(0,night?.45:.2,lift),lampHue,skylight;
 if(night){
  skylight=.03+.11*beam*lift;
  lampHue=mix([1.2,.4,.42],[.62,.4,1.3],ease(.25,.95,lift)).map((v,i)=>v*.32*beam+[.01,.018,.04][i])
 }else{
  // Clouds go over, some thick and some thin.
  const cloud=ease(.15,.9,.5+.5*Math.sin(clock*.13)*Math.sin(clock*.047+1.3));
  skylight=(.34+.66*ease(0,.8,lift))*(1-.22*cloud);
  lampHue=mix([1.75,.66,.24],[1.42,1.24,1.],ease(.12,.8,lift)).map((v,i)=>v*beam*(1.12-.72*cloud)+[.1,.13,.18][i]);
 }
 return {SUN:[x,y,z],SLANT:[-.66*x/z,-.66*y/z],RIGHT:[y/flat,-x/flat,0],UP:[-x/flat*z,-y/flat*z,flat],lampHue,skylight,beam:beam+.03}
}
// Wood, polished balls, marbles, cut stones, slimes, soap and what glows are drawn by
// programs of their own. Deal the order out in layers, each in turn, so that whatever
// overlaps still goes from the back to the front. Returns how many each layer holds.
const sorts=[0,0,0,0,0,1,1,2,1,3,1,4,5,6,6,7,8,9,10,11,12,12,13,14,15,16,17],kindsApart=18;
const outlined=new Set([7,9,10,11,12,13,14,15,17]);
function layPieces(sphere,finish,order,count,[,s,c]){
 const layers=[],placed=[];
 for(let k=0;k<count;k++){
  const i=order[4*k],a=4*i,sort=sorts[finish[a]],x=sphere[a],y=sphere[a+2]*s-sphere[a+1]*c,r=sphere[a+3]*(sort===17?1.6:sort===4||sort===15?1.35:1);
  let level=0;
  for(const p of placed)if(p.level>=level&&Math.hypot(p.x-x,p.y-y)<1.2*(p.r+r))level=p.level;
  while(level%kindsApart!==sort)level++;
  placed.push({x,y,r,level});
  (layers[level]||=[]).push(i)
 }
 const all=Array.from(layers,l=>l||[]);
 all.flat().forEach((i,k)=>order[4*k]=i);
 return all.map(l=>l.length)
}
// How much of the shading a piece needs: 2 all of it, for what is merged or
// burnt, 1 without that, for patterns and flags, 0 neither.
const wearsOf=p=>mixOf(p)||p.char?2:layersOf(p)?.length||schemeOf(p)>=0?1:0;
// A card for the soft light of each piece, sized by how large it looks, laid out
// in rows. Returns whether anything moved, as then every card is out of date.
function dealCards(table,sizes,ids,last,[w,h]){
 const count=sizes.length,key=sizes.join()+'/'+ids.join();
 if(key===last.key)return false;
 last.key=key;
 const line=[...Array(count).keys()].sort((a,b)=>sizes[b]-sizes[a]);
 for(let scale=1;;scale*=.9){
  let x=0,y=0,tall=0,fits=true;
  for(const i of line){
   const side=Math.max(16,Math.round(sizes[i]*scale));
   if(x+side>w){x=0;y+=tall;tall=0}
   tall=Math.max(tall,side);fits&&=y+side<=h;
   table[4*i]=x;table[4*i+1]=y;table[4*i+2]=side;x+=side
  }
  if(fits)return true
 }
}
// The simulation moves discs and turns them about the vertical. Give each a
// full orientation for the eye: it rolls the way it travels, rocks with the
// slope of the water, and keeps turning for a moment after it stops.
function bowlTumble(memory,spin,lean){
 const rate=memory.hold(3),last=memory.hold(3),phase=memory.hold(1);
 return (poses,dt,water,pieces)=>{
  const count=poses.length/5;
  for(let i=0;i<count;i++){
   const j=i*5,k=i*4,m=i*3,x=poses[j],y=poses[j+1],r=poses[j+2],a=poses[j+3];
   if(memory.fresh[i]){
    // Start every piece on a different side.
    const n=pieces[i].look,u=2.4*n+.7,z=1-2*((n*.618+.3)%1),s=Math.sqrt(1-z*z),h=1.1+.9*Math.sin(n*5.1);
    spin.set([s*Math.cos(u)*Math.sin(h),s*Math.sin(u)*Math.sin(h),z*Math.sin(h),Math.cos(h)],k);
    rate.fill(0,m,m+3);lean.fill(0,2*i,2*i+2);phase[i]=0
   }else if(dt>0){
    const vx=(x-last[m])/dt,vy=(y-last[m+1])/dt,e=r*.8,keep=Math.exp(-dt/.22);
    // It is far heavier than a ripple, so only a long swell tips it, and slowly.
    const settle=1-Math.exp(-dt/1.6);
    lean[2*i]+=(.12*Math.tanh((water.elevation(x+e,y)-water.elevation(x-e,y))/e)-lean[2*i])*settle;
    lean[2*i+1]+=(.12*Math.tanh((water.elevation(x,y+e)-water.elevation(x,y-e))/e)-lean[2*i+1])*settle;
    const sx=lean[2*i],sy=lean[2*i+1];
    // Rolling on the surface: axis is up crossed with travel.
    const wx=-.85*vy/r+1.6*sy,wy=.85*vx/r-1.6*sx;
    rate[m]=wx+(rate[m]-wx)*keep;rate[m+1]=wy+(rate[m+1]-wy)*keep;
    let twist=a-last[m+2];
    twist-=2*Math.PI*Math.round(twist/(2*Math.PI));
    const ax=rate[m]*dt*.5,ay=rate[m+1]*dt*.5,az=twist*.5;
    phase[i]+=Math.hypot(ax,ay);
    const X=spin[k],Y=spin[k+1],Z=spin[k+2],W=spin[k+3];
    const qx=X+ax*W+ay*Z-az*Y,qy=Y+ay*W+az*X-ax*Z,qz=Z+az*W+ax*Y-ay*X,qw=W-ax*X-ay*Y-az*Z;
    const n=1/Math.hypot(qx,qy,qz,qw);
    spin[k]=qx*n;spin[k+1]=qy*n;spin[k+2]=qz*n;spin[k+3]=qw*n
   }
   last[m]=x;last[m+1]=y;last[m+2]=a
  }
  return phase
 }
}
const dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mix3=(a,m,b,n)=>[0,1,2].map(i=>a[i]*m+b[i]*n),unit3=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
// How far back each kind that stands leans, as it tells stands.
const tilts={[pumpkinKind]:.3,[eggKind]:.36,[tombKind]:.34,[moaiKind]:.3,[lanternKind]:.3,[drinkKind]:.52,[specimenKind]:.42,[fluffKind]:.36,[birdKind]:.3};
// A way in the room, as a turned piece has it in its own block.
function turnBack(q,k,x,y,z){
 const X=-q[k],Y=-q[k+1],Z=-q[k+2],W=q[k+3],a=Y*z-Z*y+W*x,b=Z*x-X*z+W*y,c=X*y-Y*x+W*z;
 return [x+2*(Y*c-Z*b),y+2*(Z*a-X*c),z+2*(X*b-Y*a)]
}
// Boats that find their way between the pieces: rowing boats, sails and two
// sizes of ship. Each keeps its true length, so it comes and goes with the
// width of the picture.
const lengths=[7,22,100,420],portraitSide=256;
function createFleet(count){
 const boats=Array.from({length:count},(_,i)=>({kind:i%4,x:0,y:0,way:2.4*i,own:(i*.618)%1}));
 const at=new Float32Array(4*count),crews=new Float32Array(4*count);
 let placed;
 return {at,crews,
  sail(zoom,sphere,pieces,[bx,by],dt){
   if(!placed)boats.forEach((b,i)=>{b.x=bx*.9*(((i*.7549)%1)*2-1);b.y=by*.9*(((i*.5698)%1)*2-1)});
   placed=true;
   boats.forEach((b,i)=>{
    const size=lengths[b.kind]/(3*2**zoom),shown=Math.min(1,Math.max(0,Math.min((size-.004)/.003,(.05-size)/.015)));
    crews.set([b.kind===3?2:b.kind,b.own,shown,0],4*i);
    if(!shown){at[4*i+3]=0;return}
    // Away from what is near, and on ahead.
    let x=Math.cos(b.way),y=Math.sin(b.way);
    const inside=[bx-Math.abs(b.x),by-Math.abs(b.y)],room=.06+size;
    if(inside[0]<room)x-=Math.sign(b.x)*3*(room-inside[0])/room;
    if(inside[1]<room)y-=Math.sign(b.y)*3*(room-inside[1])/room;
    for(let k=0;k<4*pieces;k+=4){
     const dx=b.x-sphere[k],dy=b.y-sphere[k+1],d=Math.hypot(dx,dy)||1,gap=d-sphere[k+3]-size;
     if(gap>.07)continue;
     const push=(.07-gap)/.07*1.6;
     x+=dx/d*push;y+=dy/d*push;
     // One it is under has moved over it: out again at once.
     if(gap<0){b.x-=dx/d*gap*Math.min(1,4*dt);b.y-=dy/d*gap*Math.min(1,4*dt)}
    }
    const turn=Math.atan2(y,x)-b.way,pace=[.012,.02,.012,.009][b.kind];
    b.way+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,1.1*dt);
    b.x+=Math.cos(b.way)*pace*dt;b.y+=Math.sin(b.way)*pace*dt;
    at.set([b.x,b.y,b.way,size],4*i)
   })
  }
 }
}
// Shards of ice: two in three out in the lagoon, the rest in the bowl, where
// the pieces push them about.
function createFloes(count){
 const at=new Float32Array(4*count),floes=Array.from({length:count},(_,i)=>({inside:i%3===2,own:(i*.7549)%1,turn:2.4*i,size:.045+.05*((i*.618)%1),x:0,y:0,vx:0,vy:0,spin:0}));
 let placed;
 return {at,drift(sphere,pieces,[bx,by],[sx,sy],clock,dt){
  floes.forEach((f,i)=>{
   if(!placed){
    const a=2.4*i+.7;
    if(f.inside){f.x=.75*bx*Math.sin(3.1*a);f.y=.75*by*Math.cos(1.7*a)}
    else if(i%2){f.x=(2*f.own-1)*sx;f.y=Math.sign(Math.sin(5*a))*(by+.3)}
    else{f.x=Math.sign(Math.sin(5*a))*(bx+.3);f.y=(2*f.own-1)*sy}
   }
   let x=.012*Math.sin(.11*clock+3*f.own)-.4*f.vx,y=.012*Math.cos(.09*clock+7*f.own)-.4*f.vy;
   const [ex,ey]=f.inside?[bx-f.size,by-f.size]:[sx,sy];
   if(Math.abs(f.x)>ex)x-=.5*(f.x-Math.sign(f.x)*ex);
   if(Math.abs(f.y)>ey)y-=.5*(f.y-Math.sign(f.y)*ey);
   if(!f.inside){
    // Round the outside of the rim.
    const qx=Math.abs(f.x)-bx-.12-f.size,qy=Math.abs(f.y)-by-.12-f.size;
    if(qx<0&&qy<0)if(qx>qy)f.x-=Math.sign(f.x)*qx;else f.y-=Math.sign(f.y)*qy
   }else for(let k=0;k<4*pieces;k+=4){
    const dx=f.x-sphere[k],dy=f.y-sphere[k+1],d=Math.hypot(dx,dy)||1,gap=d-sphere[k+3]-.75*f.size;
    if(gap<0){const push=-gap*Math.min(1,5*dt);f.x+=dx/d*push;f.y+=dy/d*push;f.spin+=.6*push*(dx*f.vy-dy*f.vx+.3*(f.own-.5))/d}
   }
   f.vx+=x*dt;f.vy+=y*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;
   f.spin+=(.05*(f.own-.5)-f.spin)*Math.min(1,.5*dt);f.turn+=f.spin*dt;
   at.set([f.x,f.y,f.turn,f.size],4*i)
  });
  placed=true
 }}
}
// pace: how to get its programs ready. 'full' while one waits for it, 'gentle'
// out of sight, 'seen' while it shows and 'still' for nothing but what is asked
// for. likely: which kinds it may hold, and how much each wears, see wearsOf.
async function createBowlView(canvas,{pace=()=>'full',likely=[]}={}){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'low-power'});
 if(!gl||gl.isContextLost())throw Error('WebGL2 unavailable');
 const g=bowlGL(gl,()=>pace()==='gentle'),shader=bowlShaders(g),programs=radiancePrograms(g),after=framePrograms(g),frame=createFrame(g,after),meter=createMeter(gl,1100000);
 // What is far, rare or a bird is built along with the rest.
 const distant=Object.fromEntries(['boats','terrain','nation','clouds','clouded','brew','vapors','gloom','flights','birds1','titans','kindle','flames','dust','cutin','stoke','fuel','fires','jets','spatter','puff','plumes','crumbs1','leach','burst1'].map(name=>[name,(shader[name]||after[name])()]));
 // One for each of sorts, by how much a piece wears: see wearsOf.
 const dressing=one=>[g.cut(one,'PLAIN','BARE'),g.cut(one,'PLAIN'),one];
 const kinds=[shader.wood,shader.beads,shader.marbles,shader.gems,shader.slimes,shader.soaps,shader.glows,shader.gifts,shader.ornaments,shader.pumpkins,shader.eggs,shader.tombs,shader.idols,shader.drinks,shader.specimens,shader.fluffs,shader.bombs,distant.birds1].map(dressing),[titans,locks,hats]=[distant.titans,shader.locks,shader.hats].map(dressing);
 const thin=new Map([...kinds,titans,locks,hats].map(set=>[set,g.cut(set[2],'FELT','PLAIN','BARE')]));
 thin.set(shader.pelted,g.cut(shader.pelted,'FELT','BARE'));thin.set(shader.ice,g.cut(shader.ice,'FELT','PLAIN','BARE'));
 const [{n,grain}]=await Promise.all([prepareBowlMaps(),
  // What is drawn once and kept, and the last step of every frame.
  g.ready([...['knead','cells','foam','flakes','pelt','froth','lace','wear','ground','gel','land','strand','timbered','carry'].map(name=>shader[name]),...Object.values(programs),after.finish,after.smooth,after.enlarge])]);
 if(gl.isContextLost())throw Error('WebGL context lost');
 // Texture rows: sphere, finish, pigment, spin, then two each of neighbours,
 // waterline, wet film and foam, then look, paint, the colour they make, who
 // leans over it, the order of drawing, the place of its card, eight for cut
 // stones, how far it moves before its light is seen, and two for what a slime
 // has swallowed, the colours it wears, and how
 // fast it stains the water. Last the birds: which they are, and how large.
 const rows=35,table=new Float32Array(crowd*4*rows),row=(i,rows=1)=>table.subarray(crowd*4*i,crowd*4*(i+rows));
 let far;
 const [flagsW,flagsH,flagData]=flagSheet(),badge=row(29);
 const coats=new Float32Array(4*crowd*layerRows),coated=[],mixed=[],noded=[];
 const params={zoom:0,asked:0,pull:0,laid1:1,layers:g.texture(crowd,layerRows,null,false,'RGBA32F'),stencils:g.texture(...stencilSheet(),true),flags:g.texture(flagsW,flagsH,flagData,true),grain:g.texture(n,n,grain,true),pieces:g.texture(crowd,rows,null,false,'RGBA32F'),
  sphere:row(0),finish:row(1),pigment:row(2),spin:row(3),clock:0};
 const look=row(12),paint=row(13),shade=row(14);
 // Drawn once. The marks of a piece are drawn again when it takes new ones.
 function tile(name,side,from=params){
  const made=g.target(side,side,'RGBA8',false,true);
  g.draw(shader[name],made,from);
  gl.bindTexture(gl.TEXTURE_2D,made.tex);gl.generateMipmap(gl.TEXTURE_2D);
  g.release(params[name]);params[name]=made
 }
 function scuff(side,...picture){
  const scan=g.sheet(...picture);
  tile('wear',side,{scan});g.release(scan)
 }
 tile('cells',512);tile('foam',1024);tile('flakes',512);tile('pelt',512);
 {
  const fine=gl.getExtension('EXT_texture_filter_anisotropic');
  if(fine){gl.bindTexture(gl.TEXTURE_2D,params.pelt.tex);gl.texParameteri(gl.TEXTURE_2D,fine.TEXTURE_MAX_ANISOTROPY_EXT,8)}
 }
 tile('froth',1024);tile('lace',1024);scuff(1,new Uint8Array(1),1,1);
 params.gels=g.target(12*gelSide,8*gelSide);params.dyes=g.target(12*dyeSide,8*dyeSide,'RGBA8');
 const mingler=createMingler(gl,g,shader.knead,coats,crowd,2*mostLayers+2);params.mingle=mingler.mingle;
 params.ground=g.target(384,240);
 params.rims=g.target(128,crowd);
 gl.bindTexture(gl.TEXTURE_2D,params.rims.tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
 params.atlas=[1024,512];
 [params.glaze,params.shine,params.image]=g.layers(3,...params.atlas);
 let recoat=true;
 const worn=[],dealt={key:''};let laid='',turn=0,slice=0,phase=3,lastSolve=0;
 const linear=v=>Math.pow(v,2.2),mix=(a,b,t)=>a+(b-a)*t;
 const profiles=[
  // canvas pixels, light side, light Hz, fluid side, fluid Hz
  [420000,64,30,48,15],[700000,128,30,64,24],
  [1100000,128,60,96,30],[1800000,256,60,128,30]
 ];
 let tier=2,previous,hrc,fluid,config='',seeded,coast,wide,laying,sunlit,lastLight,lastWater,lastDraw,foam,away=0,laidFrom,planned,shore1;
 let late=0,stable=0,nextDraw=0,drawn=[],scene,before,between,waterStep=1;
 const stains=[0,1].map(()=>g.target(384,240)),inks=new Map(),seeping=row(30);let bathed=-1e3,flows=0;
 params.stain=stains[0];params.bath=0;
 const worked=new Map(),stones=row(18,8),memory=bowlMemory();
 for(let i=0;i<rows;i++)memory.hold(4,row(i));
 const lean=memory.hold(2),tumble=bowlTumble(memory,params.spin,lean),lap=bowlRims(memory,row(6,2),row(8,2),row(10,2));
 const rise=memory.hold(1),shown=memory.hold(5),swept=memory.hold(5),sway=memory.hold(38),charge=memory.hold(1),course=memory.hold(4),lead=row(26);
 // The last of them is what a tool in the hand throws on the water.
 const wisps=5,flashes=3;params.wisps=new Float32Array(4*(wisps+1+flashes));params.wispHues=new Float32Array(3*(wisps+1+flashes));
 for(const name of ['burstAt','burstTo','burstHue'])params[name]=new Float32Array(4*mostBursts);
 params.bursts=g.sheet(new Uint8Array(1),1,1);let bursting=0;
 params.ray=[0,0,0,0];params.rayHue=[0,0,0];let aimed=null;
 const fleet=createFleet(20);params.fleet=fleet.at;params.crews=fleet.crews;
 const flights=createFlights(),meals=row(27),laid2=row(28);Object.assign(params,{flight:flights.at,bearing:flights.bearing,quirk:flights.quirk,larder:g.target(flySlots*flyCell,flyCell)});
 const ice=createFloes(18),laden=memory.hold(1),crowns=memory.hold(3),thaw=memory.hold(1),chill=memory.hold(1),rest=memory.hold(2);params.floes=ice.at;
 let mood={},felt,lies=0,decked=scenery({});params.litter=[0,0,0,0];params.lampHues=decked.lamps;
 params.bursts=new Float32Array(20);params.sparkHues=new Float32Array(15);
 params.nests=new Float32Array(16);params.nested=0;params.spread=[1,1];params.blaze=g.target(4,4);const birdRow=row(31);
 params.hearth=g.target(4,4,'RGBA16F');params.mist=g.target(4,4,'RGBA16F');params.blazing=params.burning=0;const burns=row(burnRow);let ashes=-1e9,misty=-1e9,strewn=0;const sprinkles=createSprinkles();params.crumbs=g.texture(mostSprinkles,3,null,false,'RGBA32F');
 const morning={true:.15,false:.3};let hour,sweep=0,seen,beat=0;
 // Targets are kept while their size stays the same.
 function room(name,...size){
  const old=params[name];
  if(old&&old.w===size[0]&&old.h===size[1])return;
  g.release(old);params[name]=g.target(...size)
 }
 // Light and water of the old window carry over to the new one, stretched to
 // the same places in the bowl. The solvers go on from there.
 function soften({tex}){gl.bindTexture(gl.TEXTURE_2D,tex);gl.generateMipmap(gl.TEXTURE_2D)}
 function carry(name,size,stretch){
  const old=params[name];
  const made=params[name]=g.target(size,size);
  if(old){g.draw(shader.carry,made,{source:old,stretch});g.release(old)}
  // The mist reads softer sizes of the light.
  if(name==='glow'){soften(made);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}
 }
 // So do fire, smoke and clouds, each a grid over the pool.
 function keep(name,...size){
  const old=params[name];
  if(old?.w===size[0]&&old.h===size[1])return;
  const made=params[name]=g.target(...size);
  if(old){g.draw(shader.carry,made,{source:old,stretch:[1,1]});g.release(old)}
 }
 function pour(){
  gl.bindTexture(gl.TEXTURE_2D,params.lather.tex);
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,foam.w,foam.h,gl.RGBA,gl.FLOAT,foam.pixels)
 }
 function allocate(bounds,ratio,[budget,n,,cells]){
  // The canvas has the pixels of the screen, up to four for each of the scene.
  const most=Math.min(ratio,4096/Math.max(innerWidth,innerHeight)),within=dots=>Math.min(most,Math.sqrt(dots/(innerWidth*innerHeight)));
  const [w,h,W,H]=[within(budget),within(4*budget)].flatMap(k=>[Math.round(innerWidth*k),Math.round(innerHeight*k)]);
  if(!scene||scene.w!==w||scene.h!==h||canvas.width!==W||canvas.height!==H){
   canvas.width=W;canvas.height=H;
   scene=frame.resize(w,h,w===W&&h===H);params.resolution=[w,h];
   room('contacts',Math.ceil(w/3),Math.ceil(h/3));
   room('mirror',Math.ceil(w/6),Math.ceil(h/6));
   room('volume',Math.ceil(w/4),Math.ceil(h/4));
   room('veil',Math.ceil(w/6),Math.ceil(h/6));
   room('stand',Math.ceil(w/3),Math.ceil(h/3));
   if(params.suds1?.w!==Math.ceil(w/3)||params.suds1.h!==Math.ceil(h/3)){
    g.release(params.suds1);g.release(params.lie);g.release(params.place);[params.suds1,params.lie,params.place]=g.layers(3,Math.ceil(w/3),Math.ceil(h/3))
   }
   room('skin',Math.ceil(w/3),Math.ceil(h/3));
   room('under',Math.ceil(w*.27),Math.ceil(h*.27),'RGBA16F',true)
  }
  const old=params.bounds||bounds,scope=bowlScope(bounds),extent=2*Math.max(...scope);
  const reshaped=old.join()!==bounds.join();
  if(n!==params.lightSize||reshaped){
   const stretch=old.map((v,i)=>extent*v/(bounds[i]*(params.extent||extent)));
   carry('irradiance',n,stretch);carry('glow',1.5*n,stretch);
   if(n!==params.lightSize){hrc?.dispose();hrc=createRadiance(g,n,programs)}
   phase=3
  }
  if(!fluid||cells!==fluid.cells||reshaped){
   fluid=createBowlFlow(bounds,cells,fluid);
   before=fluid.pixels.slice();between=fluid.pixels.slice();
   foam=createSuds(bounds,cells,foam);params.reach=foam.reach;
   params.bubbles=new Float32Array(4*foam.mostBubbles);params.moods=new Float32Array(4*foam.mostBubbles);
   room('swirl',3*fluid.w,3*fluid.h);room('heap',2*foam.w,2*foam.h);
   if(params.flow?.w!==fluid.w||params.flow.h!==fluid.h){
    g.release(params.flow);params.flow=g.texture(fluid.w,fluid.h,null,false,'RGBA16F');
    g.release(params.lather);params.lather=g.texture(foam.w,foam.h,null,false,'RGBA16F')
   }
   pour()
  }
  coast=false;
  follow(shown,old,bounds);follow(swept,old,bounds);
  params.bounds=bounds;params.camera=bowlCamera(bounds,params.pull);params.pool=poolRect(bounds,params.camera,scene);params.extent=extent;params.scope=bowlScope(bounds,params.pull);params.lightSize=n;
  canvas.dataset.quality=String(tier)
 }
 // Lay out the shore round the pool, once for a window.
 function survey(){
  const {w,h}=scene;
  if(params.sea?.w!==w||params.sea.h!==h){
   for(const of of shore1||[])for(const t of [of.plan,of.beach,of.coast,of.lay])g.release(t);
   // The ground is kept twice: sharp, and at half the size for while it moves.
   shore1=[1,.5].map(k=>{
    const size=[Math.ceil(w*k),Math.ceil(h*k)],[coast,lay]=g.layers(2,...size);
    return {coast,lay,plan:g.target(...size),beach:g.target(...size)}
   });
   g.release(params.wood);g.release(params.warm);g.release(params.sea);params.sea=g.target(w,h,'R11F_G11F_B10F');
   [params.wood,params.warm]=g.layers(2,w,h,'RGBA8')
  }
  for(const of of shore1)of.sanded=undefined;
  plot(shore1[0])
 }
 // Lay out the ground for where the camera is.
 function plot(of){
  if(far&&params.zoom)g.draw(far.terrain,of.plan,params);
  if(params.zoom<1.2&&params.pull!==of.sanded){g.draw(shader.land,of.beach,params);of.sanded=params.pull}
  of.from=params.camera;planned=of;
  return {...params,plan:of.plan,beach:of.beach}
 }
 // What is seen from further off comes over the lagoon in the first doubling
 // and a bit, and then stands alone.
 function shine(from){
  const part=far?Math.min(1,from.zoom/1.2):0;
  if(part<1)g.draw(shader.strand,planned.coast,{...from,plan:planned.beach});
  if(part){
   gl.enable(gl.BLEND);gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);gl.blendColor(0,0,0,part);
   g.draw(far.nation,planned.coast,{...from,plan:planned.plan});gl.disable(gl.BLEND)
  }
  g.draw(shader.timbered,params.wood,from);
  Object.assign(params,{coast:planned.coast,lay:planned.lay});laidFrom=from.camera
 }
 // Move pieces to the same places in a bowl of another shape.
 function follow(poses,from,to){
  const x=to[0]/from[0],y=to[1]/from[1],r=Math.sqrt(x*y);
  if(x===1&&y===1)return;
  for(let i=0;i<poses.length;i+=5){poses[i]*=x;poses[i+1]*=y;poses[i+2]*=r}
 }
 // bowl: {ids, pieces, poses, surface}, one entry each per piece, and the
 // bounds they were in when the poses were taken.
 // light: how the page wants it lit, see controls.js.
 // Tells whether something was not ready yet, which then comes next.
 function render(now,{ids,pieces,poses:taken,surface,naps,bounds:within},session,light,{still,grabbed,strike,orbit,ascent,fire,upgrades,fed,gone=0}={}){
  const quality=light.quality,slow=quality==='battery',maxTier=slow?1:quality==='high'?3:2;
  const interval=1000/(still?15:slow||tier===0?30:60);
  if(now<nextDraw-1&&lastDraw!==undefined)return;
  const elapsed=now-lastDraw;
  nextDraw=now+interval-Math.max(0,Math.min(interval*.5,now-nextDraw));
  lastDraw=now;
  // Hysteresis keeps the cost of reallocating targets off the hot path.
  if(elapsed>0&&elapsed<500&&!still&&!g.building()){
   late=Math.max(0,late+(elapsed>interval*1.48?3:-1));
   stable=elapsed<interval*1.22?stable+1:0;
   if(late>22&&tier>0){tier--;late=stable=0}
   if(stable>300&&tier<maxTier){tier++;late=stable=0}
  }
  if(quality!==previous){tier=maxTier;previous=quality;stable=late=0}
  const bounds=waterSize(),full=innerWidth*innerHeight*devicePixelRatio**2;
  const profile=profiles[tier].slice(),dots=meter.dots(full,quality==='high'?5:2.2,tier>1);
  if(tier>1)profile[0]=Math.max(profile[0],dots);
  const key=[innerWidth,innerHeight,devicePixelRatio,tier,Math.round(profile[0])].join('/'),resized=key!==config;
  if(resized){allocate(bounds,devicePixelRatio,profile);config=key;late=stable=0}
  meter.begin();
  if(session.seed!==seeded){worn.length=0;laid='';coast=false;seeded=session.seed}
  const goal=taken.slice(),dt1=!resized&&elapsed>0&&elapsed<250?elapsed*.001:0;
  // The further off, the greater things are, and the slower they move.
  const tempo=slowness(params.zoom),moving=dt1*tempo;
  follow(goal,within||bounds,bounds);
  if(!still&&elapsed>0&&elapsed<250)params.clock+=elapsed*.001*tempo;
  const {sphere,finish,pigment}=params;
  params.count=pieces.length;params.seed=session.seed%997;
  params.night=+light.night;params.relief=light.relief;params.ultra=light.ultra;params.haze=light.mist*(1+.7*decked.gloom);
  if(hour===undefined||params.wasNight!==light.night){hour=morning[!!light.night];params.wasNight=light.night}
  if(!still&&elapsed>0&&elapsed<250)hour=(hour+elapsed*.001*(light.pace??1)/420)%1;
  const sky=heavens(light.night,light.hour??hour,params.clock);
  Object.assign(params,sky);
  // Small lights drift over the pool. They come out as it gets dark.
  // What the season brings comes and goes over a second or two. What is laid
  // out with the ground changes at once.
  for(const id in {...mood,...light.season})if(id!=='burst'){
   const to=light.season[id]??0;
   mood[id]=still||!dt1||mood[id]===undefined?to:mood[id]+(to-mood[id])*(1-Math.exp(-dt1/.8))
  }
  if(Object.values(mood).some(v=>v>0&&v<.004))for(const id in mood)if(mood[id]<.004&&!light.season[id])mood[id]=0;
  decked=scenery(mood);params.lampHues=decked.lamps;
  if(felt!==light.season){
   felt=light.season;
   const to=scenery(felt),litter=[to.leaves,to.petals,to.clovers,to.hearts];
   if(litter.join()!==params.litter.join()){params.litter=litter;coast=false}
   lies=to.snow
  }
  if(params.snow!==(light.snow||0)*lies){params.snow=(light.snow||0)*lies;coast=false}
  const dusk=light.night?1-Math.min(1,.5*sky.skylight/.14):Math.max(0,.5-sky.skylight);
  for(let i=0;i<wisps;i++){
   const s=1.7*i+.4,t=params.clock*(.055+.011*i),hue=[[1,.5,.13],[.42,1,.2],[1,.36,.2],[.2,.75,1],[.9,.8,.25]][i];
   params.wisps.set([bounds[0]*.86*Math.sin(t*1.3+2.1*s),bounds[1]*.8*Math.sin(t+3.7*s),.34+.1*Math.sin(t*4.1+s),.026+.006*(i%3)],4*i);
   const lit=dusk*(.8+.2*Math.sin(params.clock*(.7+.13*i)+s));
   for(let c=0;c<3;c++)params.wispHues[3*i+c]=hue[c]*lit
  }
  // What a tool does to what is under it: 6 dries, 7 takes, 8 wets.
  const {ray}=params;
  ray[2]+=(+!!aimed-ray[2])*(1-Math.exp(-dt1/.12));
  if(aimed){[ray[0],ray[1],ray[3]]=aimed;params.rayHue=gadgetHues[ray[3]]}
  // The air is stirred only while it is held.
  const wind=rayWinds[ray[3]].map(v=>aimed?v:0);
  params.gust=[wind[0],wind[1],0,wind[2]];params.apart=wind[3];params.breath=rayWinds[ray[3]][4];params.plume=rayPlumes[ray[3]];
  params.wisps.set([ray[0],ray[1],.2,.05],4*wisps);
  for(let c=0;c<3;c++)params.wispHues[3*wisps+c]=1.3*ray[2]*params.rayHue[c];
  // What a tool turns into something else, and the light of that.
  const works=far&&upgrades?.scene(now),laid3=works?layBursts(works,now,{params,still,spot(id){const i=ids.indexOf(id);return i<0?null:[taken[5*i],taken[5*i+1],sphere[4*i+2],taken[5*i+2]]}}):null;
  bursting=laid3?.count??0;
  const brightest=(laid3?.lights??[]).sort((a,b)=>b[3]-a[3]);
  for(let i=0;i<flashes;i++){
   const [x,y,hue,much]=brightest[i]??[0,0,[0,0,0],0],k=wisps+1+i;
   params.wisps.set([x,y,.2,.05],4*k);
   for(let c=0;c<3;c++)params.wispHues[3*k+c]=1.2*much*hue[c]
  }
  const under1=(x,y,mode,wide)=>ray[3]===mode&&ray[2]>.3&&Math.hypot(x-ray[0],y-ray[1])<wide;
  if(aimed&&ray[3]>5&&ray[3]<9)foam?.thin(ray[0],ray[1],.42,Math.min(1,(ray[3]===7?5:2.5)*dt1));
  // Lamps on the rim burn low by day. Snow lies deeper as the hours pass.
  params.fairy=(light.fairy??0)*decked.lit*(.4+.6*Math.min(1,dusk))*Math.max(0,1-params.zoom/1.6);
  params.lying=Math.min(1.1,.7+params.clock/600);
  // Shells go up one after another. Each lights the water like a drifting lamp.
  params.sparks=decked.sparks;params.raised=decked.iron*decked.iron*(3-2*decked.iron);
  if(decked.sparks)for(let i=0;i<wisps;i++){
   const long=2.3+.35*i,u=params.clock/long+.37*i,n=Math.floor(u),t=u-n,roll=q=>Math.abs(Math.sin(n*12.9898+i*78.233+q)*43758.5453)%1;
   const hue=[[1,.16,.1],[1,.62,.14],[.18,1,.32],[.22,.42,1],[.95,.22,1],[1,.95,.75]][roll(3)*6|0],x=bounds[0]*(1.5*roll(1)-.75),y=bounds[1]*(1.3*roll(2)-.55);
   params.bursts.set([x,y,t*1.25,roll(4)],4*i);params.sparkHues.set(hue,3*i);
   const flash=decked.sparks*3.2*Math.min(1,t*30)*Math.exp(-5*t);
   params.wisps.set([x,y,.7,.05],4*i);
   for(let c=0;c<3;c++)params.wispHues[3*i+c]=params.wispHues[3*i+c]*(1-decked.sparks)+hue[c]*flash
  }
  params.dial=[Math.cos(light.hue),Math.sin(light.hue)];
  memory.follow(ids);drawn=ids;
  // Poses arrive at half the display rate. Glide, and stay close to a hand.
  const poses=shown.subarray(0,5*params.count),pace=Math.min(80,elapsed||0),jump=!(elapsed<250);
  const smooth=1-Math.exp(-pace/29),tight=1-Math.exp(-pace/12);
  for(let j=0;j<poses.length;j++){
   const i=j/5|0;
   if(memory.fresh[i])swept[j]=goal[j];
   poses[j]+=(goal[j]-poses[j])*(jump||memory.fresh[i]?1:ids[i]===grabbed?tight:smooth)
  }
  params.accent=session.palette.lampColors[1].map(v=>v/255);
  // What is taken in slides into who takes it, on the side where they met.
  // Any number at once, and those on the way into one that is on its way too.
  const behind=new Map(),pulls=new Float32Array(4*params.count),drawnOut=row(33),deep=m=>{let n=0;for(;m&&n<9;m=unions.get(m.who))n++;return n};
  for(const m of [...unions.values()].sort((a,b)=>deep(a)-deep(b))){
   const i=ids.indexOf(m.who),j=ids.indexOf(m.gone),t=(now-m.since)/1000,{to}=m;
   if(j<0&&m.done===1&&(i<0||t>2.4)){unions.delete(m.gone);continue}
   if(i<0||t<0)continue;
   if(!still&&t<2.4)[to[0]*to[0],to[0]*to[1],to[1]*to[1]].forEach((v,c)=>pulls[4*i+c]+=v*m.soft*twitched(t));
   if(j<0)continue;
   behind.set(j,[i,deep(m)]);pulls[4*j+3]=Math.min(1,2.5*m.done);if(m.dons)pulls[4*i+3]=1-m.done;
   if(m.on!==m.who){m.on=m.who;m.off=[0,1].map(c=>(m.at?.[c]??poses[5*j+c])-poses[5*i+c])}
   // It only ever comes nearer, by as much as has gone over.
   const far=Math.hypot(...m.off)||1e-4,most=(poses[5*i+2]+poses[5*j+2])*(1-.95*m.done),by=1-Math.min(Math.max(0,far-most)*(1-Math.exp(-pace/45)),.0018*pace)/far;
   m.at=m.off.map((v,c)=>poses[5*j+c]=poses[5*i+c]+(m.off[c]=v*by))
  }
  for(let i=0;i<params.count;i++){
   const k=4*i,most=.3/Math.max(.3,Math.abs(pulls[k]+pulls[k+2]));
   // Too large for the short way across the pond, it spreads along the other.
   const over=Math.max(1,poses[5*i+2]/.98),[a,b]=params.bounds.map(v=>v>1?over-1:1/over-1);
   pulls[k]=pulls[k]*most+(a+.45*b)/.7975;pulls[k+1]*=most;pulls[k+2]=pulls[k+2]*most+(b+.45*a)/.7975;
   for(let c=0;c<4;c++)drawnOut[k+c]+=(pulls[k+c]-drawnOut[k+c])*(memory.fresh[i]||c>2?1:1-Math.exp(-pace/35))
  }
  const waterHz=still?6:profile[4];
  if(!lastWater||now-lastWater>=1000/waterHz-1){
   const dt=lastWater?Math.min(.09,(now-lastWater)*.001):1/waterHz;
   before.set(fluid.pixels);
   fluid.step(poses,swept,dt*tempo,light.thickness*session.palette.flow);
   foam.step(poses,pieces.flatMap((p,i)=>p.kind===soapKind?[[i,1]]:p.kind===bombKind?[[i,1.3,1.8]]:[]),fluid,dt*tempo);
   if(foam.tallest())pour();
   lastWater=now;waterStep=dt*1000;flows=dt*tempo
  }
  // The solver runs slower than the display. Glide from one step to the next.
  const part=Math.min(1,(now-lastWater+(still?waterStep:0))/waterStep),next=fluid.pixels;
  for(let i=0;i<next.length;i++)between[i]=before[i]+(next[i]-before[i])*part;
  gl.bindTexture(gl.TEXTURE_2D,params.flow.tex);
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,fluid.w,fluid.h,gl.RGBA,gl.FLOAT,between);
  // Heights arrive with the audio snapshots. Glide between them.
  const settle=still||!(elapsed<250)?1:1-Math.exp(-elapsed/55);
  for(let i=0;i<params.count;i++)rise[i]+=(surface[4*i+3]-rise[i])*(memory.fresh[i]?1:settle);
  lap(poses,rise,still?0:moving,params.clock,fluid);
  foam.wander(fluid,still?0:moving);
  // Those in the foam first, as they press into it.
  const blown=foam.bubbles.slice().sort((a,b)=>a.aloft-b.aloft);
  blown.forEach((b,i)=>{params.bubbles.set([b.x,b.y,b.z,b.r*(1+.12*b.burst)],4*i);params.moods.set([+b.aloft,b.shake,b.burst,b.own],4*i)});
  params.settled=blown.filter(b=>!b.aloft&&!b.burst).length;
  const rolled=tumble(poses,moving,fluid,pieces);
  // The age of the light on screen, on average: its solve, its stay and its blend.
  const late1=(profile[2]<60?1:6.3)*interval*.001;
  let nested=0,hot=0;params.burning=0;
  mingler.begin();
  for(let i=0;i<params.count;i++){
   const k=i*4,j=i*5,m=i*4,x=poses[j],y=poses[j+1],r=poses[j+2];
   const piece=pieces[i],{kind,tint}=piece,base=parseInt(colourOf(piece).slice(1),16);
   // course: where it was last, and its velocity.
   if(memory.fresh[i]||!moving)course.set([x,y,0,0],k);
   else for(const [c,at] of [x,y].entries()){
    course[k+2+c]+=((at-course[k+c])/moving-course[k+2+c])*(1-Math.exp(-moving/.04));course[k+c]=at;
    lead[k+c]=Math.max(-.3,Math.min(.3,course[k+2+c]*late1))
   }
   // Ice round it melts in minutes, slower in the cold, where it also grows
   // back after a while. thaw runs from 0 to 1 as it melts, and up to 0 as it grows.
   const frozen=iceOf(piece,felt,decked.cold),life=720*(1+3*decked.cold)/(1+1.4*decked.heat);
   if(memory.fresh[i])thaw[i]=frozen?.6*((piece.look*.3247+.2)%1):2;
   // Made by hand, it forms and goes in seconds.
   thaw[i]=Math.min(2,thaw[i]+dt1*(thaw[i]<0?7:1)/(frozen?life:piece.ice===-2?6:40));
   if(frozen===2&&thaw[i]>=1||frozen&&thaw[i]>1.3&&decked.cold>.3)thaw[i]=-.02;
   if(frozen===2)thaw[i]=Math.min(.12,thaw[i]);
   const ice1=thaw[i]<0?1+thaw[i]/.02:Math.max(0,1-thaw[i]);
   const heave=still?0:.011*fluid.elevation(x,y)+.014*Math.tanh(6*surface[m]);
   sphere[k]=x;sphere[k+1]=y;sphere[k+2]=r*(kind<5?.15:.025)+heave+rise[i];
   // Pieces ride up in the suds, light ones on top and heavy ones deep.
   sphere[k+2]+=foam.depth(x,y)*(kind===soapKind||kind===bombKind?1.02:Math.max(.45,Math.min(.92,1.08-.24*(piece.weight??1))));sphere[k+3]=r*(1-.24*ice1);
   const flame=fire?.of(piece);
   burns.set(flame??[0,0,0,0],k);
   if(flame){params.burning++;sphere[k+3]*=1-.45*Math.max(0,flame[2]-.25)/.75;hot+=flame[3]>.02&&flame[2]>=0}
   const rises=!!ascent&&ascent.id===piece.id;
   if(rises){const up=1-Math.exp(-.35*Math.max(0,ascent.since-ascendsAt));sphere[k+1]-=.3*up;sphere[k+2]+=.5*up}
   finish[k]=kind;finish[k+1]=poses[j+3]+rolled[i];finish[k+2]=Math.min(1,poses[j+4]+surface[m+1]*.45);
   finish[k+3]=surface[m+2];
   pigment[k]=(base>>16)/255;pigment[k+1]=((base>>8)&255)/255;pigment[k+2]=(base&255)/255;
   pigment[k+3]=kind<5?.23:kind===6?.46:.94;
   look[k]=piece.look;look[k+1]=piece.mark;look[k+2]=piece.dye;look[k+3]=piece.glow;
   paint[k]=(tint>>16)/255;paint[k+1]=((tint>>8)&255)/255;paint[k+2]=(tint&255)/255;paint[k+3]=+(tint!=null);
   // Fluff keeps its own colour by night.
   const night=params.night*(kind===fluffKind?.3:1);
   for(let c=0;c<3;c++)shade[k+c]=mix(linear(pigment[k+c])*mix(1,[.8,.34,1.3][c],night),linear(paint[k+c])*mix(1,[.85,1.9,.7][c],night),paint[k+3]);
   shade[k+3]=skinsOf[kind]?stoneOf(piece):marksOf(piece);
   if(kind===slimeKind){
    // It shines, so no lamp colours it. Its top hangs on a spring behind its
    // foot, and it ducks when it is hit.
    const own=38*i,hang=sway.subarray(own,own+38),glows=parseInt((tint==null?colourOf(piece):'#'+tint.toString(16).padStart(6,'0')).slice(1),16);
    for(let c=0;c<3;c++)shade[k+c]=linear((glows>>16-8*c&255)/255);
    const first=memory.fresh[i]||!hang[37];
    if(memory.fresh[i]||!moving)hang.set([x,y,0,0,1,0]);
    // Beads hang in the jelly on soft springs, each round a slow orbit. They
    // stay behind when it is moved and slosh before they settle.
    const gone=first?[0,0]:[(x-hang[36])/r,(y-hang[37])/r];
    hang[36]=x;hang[37]=y;
    for(let n=0;n<5;n++){
     const at=6+6*n,seed=(n*.381966+piece.look*.7549)%1,turn=piece.look+2.4*n+params.clock*(.13+.04*n),far=.26+.36*seed;
     const home=[far*Math.cos(turn),.42+.22*n+.08*Math.sin(params.clock*(.5+.09*n)+1.9*n),far*Math.sin(turn)];
     if(first)hang.set([...home,0,0,0],at);
     hang[at]-=.8*gone[0];hang[at+2]-=.8*gone[1];
     for(let step=0,dt=moving/4;step<4&&moving;step++)for(let c=0;c<3;c++){
      hang[at+3+c]+=(34*(home[c]-hang[at+c])-3.4*hang[at+3+c])*dt;
      hang[at+c]+=hang[at+3+c]*dt
     }
     const out=Math.min(1,.66/Math.hypot(hang[at],hang[at+2]));
     hang[at]*=out;hang[at+2]*=out;hang[at+1]=Math.max(.25,Math.min(1.45,hang[at+1]));
     stones.set([hang[at],hang[at+1],hang[at+2],.06+.075*((seed*7.3)%1)],crowd*4*(1+n)+k)
    }
    // Some sleep, and their breath is heard: see nap in the kernel.
    for(let c=0;c<2;c++)rest[2*i+c]+=((naps?.[2*i+c]??0)-rest[2*i+c])*(memory.fresh[i]?1:settle);
    const doze=rest[2*i],breath=rest[2*i+1];
    for(let step=0,dt=moving/4;step<4&&moving;step++){
     hang[2]+=(190*(x-hang[0])-9*hang[2])*dt;hang[3]+=(190*(y-hang[1])-9*hang[3])*dt;
     hang[5]+=(260*(1+.03*(1-doze)*Math.sin(2.1*params.clock+piece.look)+.07*doze*(.5-breath)-.22*Math.min(1,poses[j+4])-hang[4])-8*hang[5])*dt;
     hang[0]+=hang[2]*dt;hang[1]+=hang[3]*dt;hang[4]+=hang[5]*dt
    }
    // Out in space it freezes over in some two minutes. Nearer, it thaws in ten seconds.
    chill[i]=memory.fresh[i]?0:Math.max(0,Math.min(1,chill[i]+dt1*(piece.ice>0?1/2:params.zoom>17?1/130:-1/(piece.ice===-2?3:10))));
    const reach=v=>Math.tanh(v/r)*.55,blink=(params.clock*.23+piece.look*.37)%1;
    stones.set([reach(hang[0]-x),chill[i],Math.max(.85,Math.min(1.25,hang[4]-.4*reach(hang[1]-y))),doze>.5?-.001-(.09+.29*breath)*(2*doze-1):blink>.965?.08:1],k);
   }
   if(kind===glowKind||kind===lampKind){
    // Plastic fills up in the light and runs down in the dark, and a knock
    // wakes it. A lamp comes on by itself at dusk and breathes.
    const glows=parseInt((tint==null?colourOf(piece):'#'+tint.toString(16).padStart(6,'0')).slice(1),16);
    for(let c=0;c<3;c++)shade[k+c]=linear((glows>>16-8*c&255)/255);
    if(memory.fresh[i])charge[i]=1;
    const full=night?.62+.38*sky.beam:1;
    charge[i]+=(full-charge[i])*(1-Math.exp(-moving/(charge[i]<full?6:charge[i]>1?1.2:70)))+moving*2.2*Math.max(0,poses[j+4]-.3);
    charge[i]=Math.min(1.6,charge[i]);
    look[k+3]=piece.glow*(kind===lampKind?Math.min(1,.12+1.3*dusk+(night?.35:0))*(.9+.1*Math.sin(1.3*params.clock+2*piece.look)):charge[i]*(night?1:.1+.5*dusk));
   }
   if(kind===lampKind)finish[k+1]=poses[j+3];
   if(kind===soapKind){
    // It lies flat and tips with the swell.
    finish[k+1]=poses[j+3];
    stones.set([2*lean[2*i]+.03*Math.sin(.6*params.clock+piece.look),2*lean[2*i+1]+.03*Math.cos(.5*params.clock+2*piece.look),0,0],k)
   }
   lead[k+3]=(behind.get(i)&&pulls[k+3]===1?0:hatOf(piece,felt)+16*hairOf(piece))-ice1;
   // Snow gathers on some of them while they are calm, and is shaken off.
   const holds=params.snow&&kind!==slimeKind&&kind!==soapKind&&kind!==lampKind&&kind<=ornamentKind&&!ice1?Math.min(1,params.snow)*Math.max(0,1.5*((piece.look*.7549+.2)%1)-.62):0;
   // It turns with the piece, and dissolves once it dips into the water. New snow
   // settles on what is then on top, which leans up the picture to be seen.
   const shaken=Math.max(0,Math.hypot(course[k+2],course[k+3])/r-1.2),up=turnBack(params.spin,k,0,-.482,.876),high1=turnBack(params.spin,k,0,0,1);
   if(memory.fresh[i]||laden[i]<.01)crowns.set(up,3*i);
   const slid=2.5*Math.max(0,.5-crowns[3*i]*high1[0]-crowns[3*i+1]*high1[1]-crowns[3*i+2]*high1[2]);
   laden[i]=memory.fresh[i]?.6*holds:Math.max(0,laden[i]+Math.max(-.6*dt1,Math.min(holds-laden[i],slid?0:.03*params.snow*dt1))-(.5*shaken+slid+3*under1(x,y,6,.6))*dt1);
   if(kind!==slimeKind)laid2.set(crowns.subarray(3*i,3*i+3),k);
   lead[k+2]=kind===giftKind?-1.3*laden[i]:laden[i];
   if(upright(kind)){
    // Carved things stand up, lean back from a push and right themselves once. A
    // draught leans the flame in them, dims it, and lets it recover.
    const own=38*i,hang=sway.subarray(own,own+38),t=params.clock,s=piece.look;
    if(memory.fresh[i]||!moving)hang.set([x,y,0,0,1]);
    for(let step=0,dt=moving/4;step<4&&moving;step++){
     hang[2]+=(90*(x-hang[0])-19*hang[2])*dt;hang[3]+=(90*(y-hang[1])-19*hang[3])*dt;
     hang[0]+=hang[2]*dt;hang[1]+=hang[3]*dt
    }
    // By its smooth speed: where it is comes in steps, and would shiver.
    const behind=[-.21*hang[2],-.21*hang[3]],reach=v=>Math.tanh(1.6*v/r),wind=Math.hypot(course[k+2],course[k+3])/r;
    const flicker=.07*Math.sin(11.3*t+s)*Math.sin(1.7*t+2*s)+.05*Math.sin(17.9*t+3*s+Math.sin(3.1*t))+.16*Math.min(0,Math.sin(.83*t+s)*Math.sin(2.3*t+1.7*s)+.45)+.03*Math.sin(29*t+s);
    const goal=Math.max(.18,1+flicker-Math.min(.7,.16*wind));
    hang[4]+=(goal-hang[4])*(1-Math.exp(-moving/(goal<hang[4]?.05:.16)));
    const free=kind===eggKind||kind===drinkKind;
    stones.set([.3*reach(behind[0])+.02*Math.sin(.45*t+s)+lean[2*i],(free?poses[j+3]:.5*Math.sin(poses[j+3]))+.06*Math.sin(.21*t+2*s),
     reach(behind[0])+.35*Math.sin(2.7*t+s)*Math.sin(.9*t),reach(behind[1])],k);
    if(kind===fluffKind){
     // Its hair hangs on two springs, the tips behind the middle, in radii:
     // they trail, whip over and settle, also when it turns. Without weight
     // they are slacker and hardly slowed.
     const loose=Math.min(1,Math.max(0,(params.zoom-15.5)/4)),seat=[hang[0]/r,hang[1]/r,sphere[k+2]/r,stones[k+1]];
     if(memory.fresh[i]||!moving||!hang[37])for(const at of [6,14])hang.set([...seat,0,0,0,0],at);
     hang[37]=1;
     for(let step=0,dt=moving/4;step<4&&moving;step++)for(let c=0;c<4;c++)
      for(const [at,to,stiff,slow] of [[6,seat[c],mix(130,20,loose),mix(16,6.5,loose)],[14,hang[6+c],mix(75,11,loose),mix(11,4.5,loose)]]){
       let off=to-hang[at+c];
       if(c===3)off=Math.atan2(Math.sin(off),Math.cos(off));
       hang[at+4+c]+=(stiff*off-slow*hang[at+4+c])*dt;hang[at+c]+=hang[at+4+c]*dt
      }
     const lag=(at,c)=>{const off=hang[at+c]-seat[c];return 1.7*Math.tanh(1.3*(c===3?Math.atan2(Math.sin(off),Math.cos(off)):off))};
     stones.set([0,1,2,3].map(c=>lag(6,c)),crowd*4+k);stones.set([0,1,2,3].map(c=>lag(14,c)),crowd*8+k);
     stones[crowd*12+k]=loose
    }
    if(kind===pumpkinKind||kind===lanternKind)look[k+3]=piece.glow*hang[4]*(kind===lanternKind?.55:.95)*(night?1:.45+.4*dusk)
   }
   if(kind===birdKind){
    const own=[...stones.subarray(k,k+2)],pose=birdPose(piece,params.clock,moving,birdGrown(params.zoom),rises);
    for(let n=0;n<8;n++)stones.set(pose.subarray(4*n,4*n+4),crowd*4*n+k);
    stones.set([.6*own[0],rises?dustOf(ascent.since):0],k);
    if(nested<4)birdRow.set([i,r],4*nested++)
   }
   if(kind===giftKind){
    // It tips with the swell, and its bow swings behind on a spring.
    const own=38*i,hang=sway.subarray(own,own+38);
    finish[k+1]=poses[j+3];
    if(memory.fresh[i]||!moving)hang.set([x,y,0,0]);
    for(let step=0,dt=moving/4;step<4&&moving;step++){
     hang[2]+=(150*(x-hang[0])-15*hang[2])*dt;hang[3]+=(150*(y-hang[1])-15*hang[3])*dt;
     hang[0]+=hang[2]*dt;hang[1]+=hang[3]*dt
    }
    const swing=(v,k)=>.5*Math.tanh(2.4*v/r)+.03*Math.sin(.7*params.clock+k*piece.look);
    stones.set([2*lean[2*i]+.03*Math.sin(.5*params.clock+piece.look),2*lean[2*i+1]+.03*Math.cos(.4*params.clock+2*piece.look),swing(hang[0]-x,1),swing(hang[1]-y,2.3)],k)
   }
   // What it wears lights the water about it too.
   const scheme=schemeOf(piece),way=wayOf(piece),stood=+(kind===slimeKind||upright(kind));
   const over=layersOf(piece),other=mixOf(piece),node=mingler.node(other,piece.look);
   // Its ears come out with the fur, and go in under a coat.
   const pricked=+!!furShown(other);row(34)[k]+=(pricked-row(34)[k])*(memory.fresh[i]?1:1-Math.exp(-dt1/.16));
   badge.set([scheme,way,stood,over.length+(other?piece.flown&4?.75:.5:0)],k);
   if(coated[i]!==over||mixed[i]!==other||noded[i]!==node+128*piece.flown){coated[i]=over;mixed[i]=other;noded[i]=node+128*piece.flown;packLayers(over,other,node,piece.flown,coats,i,crowd);recoat=true}
   if(scheme>=0&&way<3&&!(piece.flown&4))for(let c=0;c<3;c++)shade[k+c]=schemeLight[scheme][c];
   // Fresh paint runs for a few seconds, and so does some of what has just
   // come in. A bath bomb never stops. From far off none of it can be seen.
   const dyed1=scheme>=0||over.length||piece.tint!=null;let ink=inks.get(piece.id);
   if(ink?.piece!==piece){
    const key=[piece.tint,scheme,way,JSON.stringify(over)].join();
    const left=!ink?dyed1&&Math.random()<.18?6+10*Math.random():0:key!==ink.key&&kind===ink.piece.kind?14:ink.left;
    inks.set(piece.id,ink={piece,key,left})
   }
   ink.left=under1(x,y,8,.5)&&dyed1?Math.max(6,ink.left):under1(x,y,6,.6)?0:Math.max(0,ink.left-moving);
   seeping[k]=params.zoom>5||ice1?0:kind===bombKind?14:.7*Math.min(1,ink.left/5);
   if(seeping[k])bathed=params.clock;
   if(kind===9){
    const which=gemstones.length*piece.look+shade[k+3];
    if(!worked.has(which))worked.set(which,stoneRows(piece));
    worked.get(which).forEach((v,j)=>stones[crowd*4*(j>>2)+k+(j&3)]=v)
   }
  }
  for(const id of inks.keys())if(!ids.includes(id))inks.delete(id);
  params.bath=+(params.clock-bathed<150);params.nested=nested;
  memory.fresh.fill(0,0,params.count);
  const eaten=flights.step(params.zoom,far?light.flyers??1:0,{sphere,ids,pieces,course,meals,laid:laid2},params.scope,moving,strike,orbit);
  nearestPieces(sphere,row(4,2),params.count);
  const jar=far&&aimed&&ray[3]===9&&ray[2]>.3?ray:null;
  if(jar||strewn){
   const axes=new Map(),of=i=>axes.has(i)?axes.get(i):axes.set(i,standing(i)).get(i),spin=params.spin,[,s0,c0,inv0]=params.camera;
   let wet;
   [strewn,wet]=sprinkles.step(moving,now,{jar,ids,pieces,sphere,flow:fluid,bounds,
    at:(i,way)=>of(i)?.map(c=>dot3(c,way))??turnBack(spin,4*i,...way),
    back:(i,way)=>{const B=of(i);return B?[0,1,2].map(j=>way[0]*B[0][j]+way[1]*B[1][j]+way[2]*B[2][j]):turnBack([-spin[4*i],-spin[4*i+1],-spin[4*i+2],spin[4*i+3]],0,...way)},
    eye:i=>unit3([-sphere[4*i],s0/inv0-sphere[4*i+1],c0/inv0-sphere[4*i+2]])},fed);
   if(wet&&params.zoom<=5)bathed=params.clock;
   gl.bindTexture(gl.TEXTURE_2D,params.crumbs.tex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,mostSprinkles,3,gl.RGBA,gl.FLOAT,sprinkles.rows)
  }
  sortPieces(sphere,row(4,2),row(15),row(16),params.count,params.camera,params.SUN,behind);
  const runs=layPieces(sphere,finish,row(16),params.count,params.camera);
  const across=scene.w*params.camera[0]/bounds[0],sizes=[];
  for(let i=0;i<params.count;i++)sizes.push(Math.min(240,8*Math.ceil((.275*across*sphere[4*i+3]+4)/8)));
  // A third of the cards and of the lagoon each frame, or all of them when
  // the cards have moved.
  params.half1=dealCards(row(17),sizes,ids,dealt,params.atlas)||resized||!(elapsed<100)?-1:turn^=1;
  params.third=params.half1<0?-1:slice=(slice+1)%3;
  if(recoat||mingler.fresh){
   gl.bindTexture(gl.TEXTURE_2D,params.layers.tex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,crowd,layerRows,gl.RGBA,gl.FLOAT,coats);recoat=false
  }
  gl.bindTexture(gl.TEXTURE_2D,params.pieces.tex);
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,crowd,rows,gl.RGBA,gl.FLOAT,table);
  const goal1=far?light.zoom||0:0,step1=goal1-params.zoom;
  // A control that was moved asks for a picture at once, so there may be no
  // time since the last one. Only the first ever goes straight to its place.
  const lapse=dt1||1/60;
  if(step1){params.zoom=Math.abs(step1)<.004||still||laidFrom===undefined?goal1:params.zoom+step1*(1-Math.exp(-lapse/.07));wide=false}
  // Zooming draws the camera back; let go, it settles round the pool.
  const rush=far&&!still?Math.min(1,Math.abs(step1)*4):0;
  away+=(rush-away)*(1-Math.exp(-lapse/(rush>away?.12:.18)));if(still||!rush&&away<.01)away=0;
  const pull=restingPull(params.zoom)+.12*away;
  // Going out, the ground is laid anew. Coming back it is all there already, so
  // it is only laid once more, sharp, when the camera stands still.
  const swift=!still&&(Math.abs(step1)>.04||pull>params.pull+1e-3);
  if(pull>params.pull+1e-5||planned&&!swift&&(planned!==shore1[0]||pull===params.pull&&planned.from!==params.camera))wide=false;
  if(pull!==params.pull){
   params.pull=pull;params.third=params.half1=-1;
   params.camera=bowlCamera(bounds,pull);params.pool=poolRect(bounds,params.camera,scene);params.scope=bowlScope(bounds,pull)
  }
  const land=params.relief+'/'+bounds;
  if(land!==laid){g.draw(shader.ground,params.ground,params);laid=land}
  if(!coast){survey();coast=true;wide=false;laying=null;sunlit=-1}
  // While it widens, the ground is laid in one frame and lit in the next.
  if(laying){shine(laying);laying=seen=null}
  else if(!wide){
   const next=plot(shore1[+swift]);wide=true;if(sunlit===params.night)laying=next}
  // The shore keeps its shadows. They are cast again a strip at a time, so
  // the whole of it follows the lamp once every few seconds.
  if(sunlit!==params.night){
   shine({...params,camera:planned.from});
   sunlit=params.night;sweep=0;seen=null
  }else if(!still&&light.pace!==0&&laidFrom===planned.from&&!(beat=(beat+1)%4)){
   const line=Math.ceil(scene.h/100);
   if(sweep>=scene.h||!seen){sweep=0;seen={...sky,lying:params.lying}}
   gl.enable(gl.SCISSOR_TEST);gl.scissor(0,sweep,scene.w,line);
   const then={...params,...seen,camera:planned.from};
   shine(then);
   gl.disable(gl.SCISSOR_TEST);sweep+=line
  }
  params.laid1=params.camera[0]/laidFrom[0];
  for(let i=0;i<params.count;i++){
   const key=look.subarray(4*i,4*i+3).join();
   if(worn[i]===key)continue;
   worn[i]=key;
   for(const [sheet,side,dyed] of [[params.gels,gelSide,0],[params.dyes,dyeSide,1]])
    g.draw(shader.gel,{fb:sheet.fb,x:i%12*side,y:(i/12|0)*side,w:side,h:side},{...params,bead:i,side,dyed})
  }
  mingler.knead(params,still);
  g.draw(shader.swirl,params.swirl,params);
  if(params.bath&&flows){
   const spare=stains.find(s=>s!==params.stain),step={...params,beat:flows};
   g.draw(shader.seep,spare,step);
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
   g.draw(shader.bleed,spare,step,params.count);
   if(strewn)g.draw(far.leach,spare,step,strewn);
   gl.disable(gl.BLEND);
   params.stain=spare;flows=0
  }
  g.draw(shader.rim,params.rims,params);
  const hz=still?4:profile[2];
  if(!lastLight||now-lastLight>=1000/hz-1){
   const cold=!lastLight||now-lastLight>=350,stage=hz<60||cold?undefined:phase=(phase+1)%4;
   if(!stage){params.feedbackAge=cold?0:(now-lastSolve)*.001;lastSolve=now}
   params.radiance=hrc.update(shader.medium,params,stage);
   if(stage===undefined||stage===3)g.draw(shader.integrate,params.irradiance,params);
   // A solve takes four frames. Blend towards each one, so light never steps.
   if(!cold){gl.enable(gl.BLEND);gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);gl.blendColor(0,0,0,stage===undefined?1:.36)}
   g.draw(shader.glow,params.glow,params);soften(params.glow);
   gl.disable(gl.BLEND);
   lastLight=now
  }
  const high=params.zoom>5;
  // Flames burn on for a few seconds after what fed them.
  const airy=ray[2]>.02&&ray[3]!==9;
  if(airy&&rayPlumes[ray[3]][3])misty=now;
  if(hot||airy)ashes=now;
  params.blazing=+(!!far&&now-ashes<6000);const plumed=params.blazing&&now-misty<6000;
  if(params.blazing){
   const [bx,by]=bounds,cells1=300/Math.max(1.42*bx,1.46*by),wide=Math.round(1.42*bx*cells1),tall=Math.round(1.46*by*cells1);
   params.spread=[1.42*bx,1.46*by];
   for(const name of ['hearth','hearth1','mist','mist1'])keep(name,wide,tall);
   if(moving){
    params.beat=Math.min(.05,moving);
    gl.disable(gl.BLEND);g.draw(far.stoke,params.hearth1,params);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    if(hot)g.draw(far.fuel,params.hearth1,params,params.count);
    gl.disable(gl.BLEND);
    [params.hearth,params.hearth1]=[params.hearth1,params.hearth];
    if(plumed){g.draw(far.puff,params.mist1,params);[params.mist,params.mist1]=[params.mist1,params.mist]}
   }
  }
  if(params.nested){
   // A colour on the grid of the clouds. See kindle.
   const [bx,by]=bounds,cells1=300/Math.max(1.42*bx,1.46*by),[scale,s,c,inv]=params.camera;
   params.spread=[1.42*bx,1.46*by];
   for(const name of ['blaze','blaze1'])keep(name,...params.spread.map(v=>Math.round(v*cells1)));
   for(let n=0;n<params.nested;n++){
    const [x,y,z,r]=sphere.subarray(4*birdRow[4*n]),w=1-(s*y+c*z)*inv;
    params.nests.set([x*scale/(bx*w),(z*s-y*c)*scale/(by*w)+s*inv*by*.9,r*scale/(bx*w),r*scale/(by*w)],4*n)
   }
   if(moving&&far){g.draw(far.kindle,params.blaze1,{...params,vapor:params.vapor||params.blaze,misty:+(params.zoom>13.5&&!!params.vapor),beat:Math.min(.05,moving)});[params.blaze,params.blaze1]=[params.blaze1,params.blaze]}
  }
  // Shadows on the water one frame, the light inside it the next.
  gl.blendFunc(gl.ONE,gl.ONE);
  if(params.half1!==0){
   gl.bindFramebuffer(gl.FRAMEBUFFER,params.contacts.fb);
   gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
   gl.enable(gl.BLEND);
   g.draw(shader.contact,params.contacts,params,params.count);
   gl.bindFramebuffer(gl.FRAMEBUFFER,params.mirror.fb);gl.clear(gl.COLOR_BUFFER_BIT);
   gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
   g.draw(shader.mirror,params.mirror,params,params.count);
   gl.blendFunc(gl.ONE,gl.ONE);
   gl.disable(gl.BLEND)
  }
  if(eaten&&far){
   gl.bindFramebuffer(gl.FRAMEBUFFER,params.larder.fb);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
   g.draw(far.flights,params.larder,{...params,mode:1},flySlots)
  }
  // The pieces from the back to the front. asked: 0 as they look, 1 which spot
  // of which piece lies where, 2 the outlines of those that are no balls.
  const laid1=row(16);
  const wears=[],hatted=v=>Math.ceil(lead[4*v+3])%16>0,haired=v=>Math.ceil(lead[4*v+3])>15;
  for(let i=0;i<params.count;i++){const sort=sorts[pieces[i].kind];wears[sort]=Math.max(wears[sort]??0,mixed[i]||burns[4*i+1]>0?2:coated[i]?.length||badge[4*i]>=0?1:0)}
  const lay=(to,asked)=>{
   const as=(set,sort)=>asked?thin.get(set):fitting(set,wears[sort]);
   params.first=0;params.asked=asked;
   runs.forEach((n,i)=>{
    if(!n)return;
    const sort=i%kindsApart,here=Array.from({length:n},(_,k)=>laid1[4*(params.first+k)]);
    const sets=sort!==17?[kinds[sort]]:[...here.some(v=>row(24)[4*v]<=.34)?[kinds[17]]:[],...here.some(v=>row(24)[4*v]>.2)?[titans]:[]];
    if(asked<2||outlined.has(sort))for(const set of sets){
     const one=as(set,sort);
     if(one)g.draw(one,to,params,n,30);
     if(asked)continue;
     // Until then, and as it melts away, a pearl.
     if(!one)melting.set(set,now);
     const pale=1-(now-(melting.get(set)??-1e4))/600;
     if(pale>0)g.draw(shader.pearl,to,{...params,pale:one?pale*pale*(3-2*pale):1},n,30)
    }
    // Whatever has fur on it that is no fluff.
    if(asked!==1&&sort<5&&here.some(v=>furIn(mixed[v])))g.draw(asked?thin.get(shader.pelted):shader.pelted,to,params,n,30);
    if(asked<2&&sort===4)for(const [set,on] of [[locks,haired],[hats,hatted]]){const one=here.some(on)&&as(set,sort);if(one)g.draw(one,to,params,n,6)}
    if(asked!==1&&here.some(v=>lead[4*v+3]<0))g.draw(asked?thin.get(shader.ice):shader.ice,to,params,n,30);
    params.first+=n
   });
   params.asked=0
  };
  // How high things stand comes first: the mist, the clouds and the suds read it.
  if(params.half1!==0){
   gl.bindFramebuffer(gl.FRAMEBUFFER,params.stand.fb);gl.clearColor(-1,-1,-1,-1);gl.clear(gl.COLOR_BUFFER_BIT);
   gl.enable(gl.BLEND);
   gl.colorMask(true,true,false,false);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
   lay(params.stand,2);
   gl.colorMask(true,true,true,true);gl.blendEquation(gl.MAX);
   g.draw(shader.stand,params.stand,params,params.count);
   params.first=0;
   runs.forEach((n,i)=>{
    if(n&&i%kindsApart===4){
     const here=Array.from({length:n},(_,k)=>laid1[4*(params.first+k)]);
     gl.colorMask(true,true,high,high);g.draw(shader.girths,params.stand,params,n,30);gl.colorMask(true,true,true,true);
     for(const [one,on] of [[shader.crests,hatted],[shader.tresses,haired]])if(here.some(on))g.draw(one,params.stand,params,n,6)
    }
    params.first+=n
   });
   if(far&&high)g.draw(far.flights,params.stand,{...params,mode:2},flySlots);
   gl.blendEquation(gl.FUNC_ADD);gl.disable(gl.BLEND);
  }
  if(params.half1!==1){
   g.draw(shader.mist,params.veil,params);
   // From further off nothing in the water can be made out.
   if(params.zoom<5){
    g.draw(shader.volume,params.volume,params);
    gl.enable(gl.BLEND);
    g.draw(shader.rainbow,params.volume,{...params,resolution:[params.volume.w,params.volume.h]},params.count);
    gl.disable(gl.BLEND)
   }
  }
  if(far?.brew&&params.zoom>13.5){
   const [bx,by]=bounds,cells1=176/Math.max(1.42*bx,1.46*by);
   params.spread=[1.42*bx,1.46*by];
   for(const name of ['vapor','vapor1'])keep(name,...params.spread.map(v=>Math.round(v*cells1)));
   // So great a thing moves slowly. Two short steps are steadier than a long one.
   for(let i=0;i<2;i++){
    g.draw(far.brew,params.vapor1,{...params,beat:Math.min(.034,moving)*.255});
    [params.vapor,params.vapor1]=[params.vapor1,params.vapor]
   }
  }
  // Suds are traced every other frame, against the pieces that stand in them.
  params.tall=1.35*foam.tallest();
  if(high&&params.half1!==0){
   room('deck',params.stand.w,params.stand.h);
   room('gloom',params.stand.w>>1,params.stand.h>>1);
   gl.bindFramebuffer(gl.FRAMEBUFFER,params.gloom.fb);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT);
   // The lamp can be hidden but once. The sky closes in with every piece.
   gl.enable(gl.BLEND);gl.blendEquationSeparate(gl.MIN,gl.FUNC_ADD);gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ZERO,gl.SRC_ALPHA);
   g.draw(far.gloom,params.gloom,{...params,resolution:[params.gloom.w,params.gloom.h]},params.count);
   gl.blendEquation(gl.FUNC_ADD);gl.disable(gl.BLEND);
   g.draw(far.clouds,params.deck,params);
   if(far.brew&&params.zoom>14){
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    g.draw(far.vapors,params.deck,params);
    gl.disable(gl.BLEND)
   }
  }
  if(params.tall&&params.half1!==0){
   g.draw(shader.heap,params.heap,params);
   gl.bindFramebuffer(gl.FRAMEBUFFER,params.suds1.fb);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
   gl.enable(gl.SCISSOR_TEST);gl.scissor(...boxRect(foam.box(),params.tall,bounds,params.camera,params.suds1));
   g.draw(shader.trace,params.suds1,params);
   gl.disable(gl.SCISSOR_TEST)
  }
  // Nothing under a piece is shaded: first where they stand, then the water.
  // Nothing of the last frame stays: what blends over a broken pixel keeps it.
  const dot=2*bounds[0]/scene.w,solid=(dest,shrink)=>{
   gl.bindFramebuffer(gl.FRAMEBUFFER,dest.fb);
   gl.depthMask(true);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.colorMask(false,false,false,false);
   g.draw(shader.core,dest,{...params,shrink:shrink*dot},params.count,102);
   gl.colorMask(true,true,true,true);gl.depthMask(false)
  };
  g.draw(shader.skin,params.skin,params);
  g.draw(shader.cards,params.glaze,params,params.count);
  gl.enable(gl.DEPTH_TEST);
  solid(params.under,7);
  g.draw(shader.under,params.under,params);
  gl.disable(gl.DEPTH_TEST);
  if(params.third>=0){gl.enable(gl.SCISSOR_TEST);gl.scissor(0,Math.floor(params.third*params.sea.h/3),params.sea.w,Math.ceil(params.sea.h/3)+1)}
  g.draw(shader.lagoon,params.sea,params,1,24);
  if(params.snow){
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   g.draw(shader.frost,params.sea,params,1,24);
   gl.disable(gl.BLEND)
  }
  gl.disable(gl.SCISSOR_TEST);gl.enable(gl.DEPTH_TEST);
  solid(scene,2);
  gl.enable(gl.SCISSOR_TEST);gl.scissor(...params.pool);
  g.draw(shader.water,scene,params);
  gl.disable(gl.SCISSOR_TEST);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  g.draw(shader.shore,scene,params,1,24);
  if(pieces.some((_,i)=>Math.abs(sphere[4*i])>bounds[0]||Math.abs(sphere[4*i+1])>bounds[1])){
   gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
   g.draw(shader.stray,scene,params,params.count);
   gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
  }
  if(params.snow&&params.zoom<1.4){
   ice.drift(sphere,params.count,bounds,params.scope,params.clock,moving);
   g.draw(shader.shards,scene,params,Math.min(18,Math.ceil(12*params.snow)))
  }
  // How many of each shape there are, falling and afloat.
  const flown=params.zoom>3.5?[]:[[1,decked.leaves,44,18],[2,decked.petals,90,30],[3,decked.clovers,40,18],[4,decked.hearts,34,12],[5,decked.bats,9,0]]
   .map(([shape,share,falling,afloat])=>[shape,Math.round(share*falling),Math.round(share*afloat)]);
  const drift=(afloat,at)=>{for(const f of flown)if(f[at])g.draw(shader.drifting,scene,{...params,shape:f[0],afloat},f[at])};
  drift(1,2);
  if(far&&params.zoom>1.5&&params.zoom<16){
   fleet.sail(params.zoom,sphere,params.count,bounds,moving);
   gl.disable(gl.DEPTH_TEST);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
   g.draw(far.boats,scene,params,20);
   gl.enable(gl.DEPTH_TEST);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
  }
  params.soft=2*dot;
  lay(scene,0);
  answer(lay,pieces);
  if(params.raised&&params.zoom<1.6)g.draw(shader.iron,scene,params,1,792);
  gl.disable(gl.DEPTH_TEST);
  if(params.tall){
   gl.enable(gl.SCISSOR_TEST);gl.scissor(...boxRect(foam.box(),params.tall,bounds,params.camera,scene));
   g.draw(shader.suds,scene,params);
   gl.disable(gl.SCISSOR_TEST)
  }
  if(blown.length){gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);g.draw(shader.bubble,scene,params,blown.length)}
  if(far){gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);g.draw(far.flights,scene,{...params,mode:0},3*flySlots)}
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  drift(0,1);
  if(params.snow){
   if(params.zoom<5)g.draw(shader.snowfall,scene,params,Math.round(300*params.snow))
  }
  gl.blendFunc(gl.ONE,gl.ONE);
  if(far&&params.nested)g.draw(far.flames,scene,params,params.nested);
  if(params.blazing){gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);g.draw(far.fires,scene,params);if(plumed)g.draw(far.plumes,scene,params);gl.blendFunc(gl.ONE,gl.ONE)}
  if(dusk||decked.sparks)g.draw(shader.wisp,scene,params,wisps);
  if(strewn){gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);g.draw(far.crumbs1,scene,params,strewn);gl.blendFunc(gl.ONE,gl.ONE)}
  if(ray[2]>.01){gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);g.draw(shader.rays,scene,params,1);if(far&&rayBits[ray[3]]){g.draw(far.spatter,scene,params,rayBits[ray[3]]);g.draw(far.jets,scene,params,1,216)}gl.blendFunc(gl.ONE,gl.ONE)}
  if(bursting){gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);g.draw(far.burst1,scene,params,bursting);gl.blendFunc(gl.ONE,gl.ONE)}
  if(decked.sparks&&params.zoom<5)g.draw(shader.rockets,scene,params,320);
  gl.disable(gl.BLEND);
  // Over everything, clouds too: the cut-in, and the dust.
  const going=ascent?drawn.indexOf(ascent.id):-1,over1=!far||params.zoom<10?null:to=>{
   if(going>=0){
    const [x,y,r]=locate(ascent.id),since=ascent.since-ascendsAt-1,short=Math.min(scene.w,scene.h);
    if(ascent.since<cutIn){
     const {from,mid,tall,lean}=bandAt(ascent.since);
     params.closeup??=g.target(768,3*768>>3);
     params.shown2=portray(going,params.closeup,x,y-.6*r*short/scene.h,2.3*r,wearsOf(pieces[going]));
     params.band=[from,mid,tall,lean];params.beat=ascent.since;
     g.draw(far.cutin,to,params,1)
    }
    // Its picture is taken once, as it begins to go.
    if(since>0&&params.leaving?.id!==ascent.id){
     params.portrait??=g.target(portraitSide,portraitSide);portray(going,params.portrait,x,y,3.8*r,wearsOf(pieces[going]));
     params.leaving=Object.assign([2*x-1,1-2*y,2*r*short/scene.h,since],{id:ascent.id,from:now-1000*since})
    }
    if(params.leaving?.id===ascent.id)params.whither=[2*x-1,1-2*y]
   }
   params.fine=2/scene.h*Math.max(1,scene.h/900);
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
   if(params.leaving){
    params.leaving[3]=(now-params.leaving.from)/1000;
    if(params.leaving[3]<90)g.draw(far.dust,to,params,20000)
   }
   if(gone)g.draw(far.dust,to,{...params,portrait:params.grain,whither:[0,0],leaving:[0,0,0,-1]},Math.min(4800,120*gone));
   gl.disable(gl.BLEND)
  };
  // The eye opens a little in the dark.
  frame.present((1.1+.2*(light.night?1-sky.skylight:0))*light.brightness,light.sparkle,params.half1!==0,params.veil,over1,...high&&params.deck?[far.clouded,params.deck,params.stand]:[]);
  meter.end();
  return g.lacked().filter(one=>!one.lost).map(ask).length>0
 }
 // What lies under a spot of the canvas, for whoever asks: the pieces are drawn
 // once more, a few pixels of them, and each says where on it that is. The
 // answer is fetched a frame or two later, when it is ready.
 const asks=[],wide1=9;let peep,due=null;
 function answer(lay,pieces){
  if(due){
   if(gl.clientWaitSync(due.sync,0,0)===gl.TIMEOUT_EXPIRED)return;
   gl.bindBuffer(gl.PIXEL_PACK_BUFFER,peep.buffer);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,peep.data);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.deleteSync(due.sync);
   const mid=wide1>>1,cell=(x,y)=>peep.data.subarray(4*(y*wide1+x)),[across,up,code]=cell(mid,mid),of=Math.floor(code),same=[mid+3,mid-3].map(y=>cell(mid,y)).map(c=>seatOf(...Math.floor(c[2])===of?c:[across,up]));
   const part=Math.round(4*(code-of)),id=due.ids[of-1],kind=due.kinds[of-1];
   due.done(of>0&&id!==undefined?{id,across,up,part:kind in partsOf?part:0,turn:uprightTurn(seatOf(across,up),...same)}:null);due=null
  }
  if(!asks.length||!tells(pieces))return;
  const ask=asks.shift();
  if(!peep){
   peep={...g.target(wide1,wide1,'RGBA16F'),buffer:gl.createBuffer(),data:new Float32Array(4*wide1*wide1)}
  }
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.bindFramebuffer(gl.FRAMEBUFFER,peep.fb);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  lay({fb:peep.fb,x:(wide1>>1)-Math.floor(ask.x*scene.w),y:(wide1>>1)-Math.floor((1-ask.y)*scene.h),w:scene.w,h:scene.h},1);
  gl.bindFramebuffer(gl.FRAMEBUFFER,peep.fb);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,peep.buffer);gl.bufferData(gl.PIXEL_PACK_BUFFER,peep.data.byteLength,gl.STREAM_READ);
  gl.readPixels(0,0,wide1,wide1,gl.RGBA,gl.FLOAT,0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
  due={done:ask.done,ids:[...drawn],kinds:pieces.map(p=>p.kind),sync:gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)};gl.flush()
 }
 // A way in the world, in the axes of a piece.
 function turned(id,way){
  const i=drawn.indexOf(id);
  if(i<0)return null;
  const B=standing(i);
  return (B?B.map(c=>dot3(c,way)):turnBack(params.spin,4*i,...way)).map(v=>+v.toFixed(3))
 }
 // The axes of what does not roll, as its shader builds them, in the world: see
 // stands, gelled, barred and parcel. Nothing for a ball.
 function standing(i){
  const k=4*i,kind=params.finish[k],tilt=tilts[kind];
  if(kind!==slimeKind&&kind!==soapKind&&kind!==giftKind&&tilt===undefined)return null;
  const [,s,c,inv]=params.camera,b=params.sphere,E=unit3([-b[k],s/inv-b[k+1],c/inv-b[k+2]]),U=unit3(cross3([0,1,0],E)),V=cross3(E,U),[lean1,turn1]=stones.subarray(k,k+2);
  if(kind===slimeKind){
   const roll=.75*lean1,rise=mix3(U,Math.sin(roll),V,-Math.cos(roll));
   return [mix3(U,Math.cos(roll),V,Math.sin(roll)),mix3(rise,.94,E,.342),mix3(E,.94,rise,-.342)]
  }
  if(tilt===undefined){
   const a=params.finish[k+1],Z=unit3(mix3([-lean1,-turn1,1],1,V,kind===giftKind?-.5:0)),X=unit3(cross3([-Math.sin(a),Math.cos(a),0],Z));
   return [X,cross3(Z,X),Z]
  }
  const rise=mix3(V,-Math.cos(tilt),E,Math.sin(tilt)),front=mix3(E,Math.cos(tilt),V,Math.sin(tilt)),X=mix3(U,Math.cos(lean1),rise,-Math.sin(lean1));
  return [mix3(X,Math.cos(turn1),front,-Math.sin(turn1)),mix3(U,Math.sin(lean1),rise,Math.cos(lean1)),mix3(X,Math.sin(turn1),front,Math.cos(turn1))]
 }
 // One bird by itself, so wide a share of the shorter side about a spot. Leaves
 // which part of the target that took.
 function portray(seat,to,x,y,share,wears){
  let first=0;while(row(16)[4*first]!==seat)first++;
  const side=share*Math.min(scene.w,scene.h),most=gl.getParameter(gl.MAX_VIEWPORT_DIMS)[0],by=Math.min(to.w/side,.9*most/scene.w,.9*most/scene.h),w=side*by,h=w*to.h/to.w;
  gl.bindFramebuffer(gl.FRAMEBUFFER,to.fb);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.disable(gl.BLEND);
  const one=fitting(titans,wears);
  if(one)g.draw(one,{fb:to.fb,x:Math.round(w/2-x*scene.w*by),y:Math.round(h/2-(1-y)*scene.h*by),w:Math.round(scene.w*by),h:Math.round(scene.h*by)},{...params,first},1,30);
  return [w/to.w,h/to.h]
 }
 // Where a piece stands on screen, in shares of the canvas, and its radius
 // in shares of the shorter side.
 function locate(id){
  const i=drawn.indexOf(id);
  if(i<0)return null;
  const [scale,s,c,inv]=params.camera,[bx,by]=params.bounds,k=4*i;
  const [x,y,z,r]=params.sphere.subarray(k,k+4),w=1-(s*y+c*z)*inv;
  return [.5+.5*x*scale/(bx*w),.5-.5*((z*s-y*c)*scale/(by*w)+s*inv*by*.9),.5*r*scale/w]
 }
 // Every program that is asked for draws once in each of the ways it will: onto
 // what, and laid over what is there how. Until then g.draw leaves it out.
 let left=[],later=[],needed,whole=false;const asked1=new Set(),melting=new Map();
 function ask(one){if(!asked1.has(one)){asked1.add(one);g.ready([one]).catch(()=>{})}return g.fit(one)}
 // The one of a set that shows all a piece wears. While that is not ready, one
 // that shows less, or nothing.
 function fitting(set,wears){
  const more=set.slice(wears).find(g.fit);
  if(!more)ask(set[wears]);
  return more??set.slice(0,wears).reverse().find(g.fit)
 }
 // Whether all these pieces can say what lies under a spot.
 function tells(pieces){
  const sets=new Set(pieces.map(p=>kinds[sorts[p.kind]]));
  if(sets.has(kinds[17]))sets.add(titans);
  if(sets.has(kinds[4]))sets.add(locks).add(hats);
  if(pieces.some(p=>furIn(mixOf(p))))sets.add(shader.pelted);
  if(pieces.some((_,i)=>lead[4*i+3]<0))sets.add(shader.ice);
  return [...sets].map(set=>thin.get(set)).filter(one=>!one.lost).map(ask).every(Boolean)
 }
 function rehearsal(){
  const {ONE,SRC_ALPHA,ONE_MINUS_SRC_ALPHA,CONSTANT_ALPHA,ONE_MINUS_CONSTANT_ALPHA}=gl;
  const clear=[SRC_ALPHA,ONE_MINUS_SRC_ALPHA],over=[ONE,ONE_MINUS_SRC_ALPHA],light=[ONE,ONE],part=[CONSTANT_ALPHA,ONE_MINUS_CONSTANT_ALPHA],two=[true,true,false,false];
  const view=g.target(4,4,'R11F_G11F_B10F',true),grid=g.target(4,4),plain=g.target(4,4,'RGBA8'),pair=g.layers(2,4,4),trio=g.layers(3,4,4),timber=g.layers(2,4,4,'RGBA8'),deep=g.target(4,4,'RGBA16F',true),pool=g.target(4,4,'R11F_G11F_B10F');
  // Nothing may read what it draws on.
  gl.bindTexture(gl.TEXTURE_2D,null);
  const {snowfall,shards,drifting,iron,suds,bubble,stray,rays,wisp,rockets,rainbow,contact,crests,girths,stand,tresses,heap,trace,mist,volume,carry}=shader,{boats,terrain,nation,clouds,clouded,brew,vapors,gloom,flights,kindle,flames,dust,cutin,stoke,fuel,fires,jets,spatter,puff,plumes,crumbs1,leach,burst1}=distant;
  const {cards,strand,timbered,lagoon,frost,water,shore,core,under,land,seep,ground,swirl,rim,glow,skin,medium,bleed,mirror}=shader;
  left=[
   [trio[0],null,[cards]],[pair[0],null,[strand]],[timber[0],null,[timbered]],[pool,null,[lagoon]],[pool,clear,[frost]],[deep,null,[core,under]],
   [view,null,[water,core]],[view,clear,[shore,shader.pearl]],[plain,null,[after.finish]],
   [grid,null,[shader.integrate,...Object.values(programs),after.glisten,after.star,land,seep,ground,swirl,rim,glow,skin,medium]],[grid,light,[bleed]],[grid,over,[mirror]],[grid,part,[glow]],
   [grid,over,[stand,flights],,gl.MAX],
   [view,over,[bubble,stray,rays,boats,flights,fires,jets,spatter,plumes,crumbs1,burst1]],
   [view,light,[wisp,rockets,flames]],[view,clear,[snowfall,shards,drifting,iron,suds]],
   [grid,light,[rainbow,contact,fuel,leach]],[grid,clear,[gloom]],
   [grid,null,[heap,trace,mist,volume,carry,terrain,clouds,brew,vapors,kindle,stoke,puff]],
   [pair[0],part,[nation]],
   [plain,null,[clouded,cutin]],[plain,light,[dust]],[null,null,[after.enlarge,after.smooth]]
  ].flatMap(([to,blend,list,...how])=>list.filter(Boolean).map(one=>[one,to,blend,...how]));
  needed=new Set(left.map(([one])=>one));
  const own=(set,...how)=>set.forEach(one=>left.push([one,...how]));
  for(const set of [...kinds,titans,locks,hats,[shader.pelted],[shader.ice]])own(set,view,clear);
  own(titans,grid);
  for(const one of [crests,tresses])own([one],grid,over,null,gl.MAX);
  own([girths],grid,over,two,gl.MAX);
  // For its outline, or else for telling what lies under a spot.
  for(const [set,one] of thin)if(set===titans||outlined.has(kinds.indexOf(set)))own([one],grid,over,two);else own([one],grid);
  for(const [one] of left)one.due++;
  // What a bowl may do without at first, in the order it follows.
  later=[clouds,clouded,gloom,vapors,brew,boats,shards,snowfall,drifting,rays,jets,spatter,burst1,crumbs1,leach,puff,plumes,stoke,fuel,fires,heap,trace,suds,bubble,frost,iron,rockets,kindle,flames,cutin,dust,after.enlarge];
  return [...needed].filter(one=>!later.includes(one))
 }
 // Each step holds up the whole browser for a moment, not only this page.
 async function rehearse(){
  while(left.length&&!gl.isContextLost()){
   const how=pace();let rest=30;
   if(!g.idle())rest=4;
   else{
    // What belongs to no piece is light: several go together while one waits.
    const able=left.filter(([one])=>asked1.has(one)&&one.uniforms),next=able.slice(0,how==='full'&&able.slice(0,4).every(([one])=>needed.has(one))?4:1),began=performance.now();
    if(next.length){
     for(const step of next){g.warm(...step);step[0].due--}
     left=left.filter(step=>!next.includes(step));g.mark();rest=4;
     if(how==='gentle'){while(!g.idle())await new Promise(resolve=>setTimeout(resolve,4));rest=Math.min(400,performance.now()-began)}
    }else if((how==='gentle'||how==='seen')&&whole&&!left.some(([one])=>asked1.has(one)&&!one.lost)){
     const one=later.find(one=>!asked1.has(one));
     if(one){ask(one);rest=how==='seen'?300:4}
    }
   }
   await new Promise(resolve=>setTimeout(resolve,rest))
  }
 }
 // Whether a kind can be drawn as it is, with as much on it. If not yet, that
 // comes next.
 const readies=(kind,wears=1,furred=false)=>[kinds[sorts[kind]][wears],...furred?[shader.pelted]:[]].map(one=>one.lost||ask(one)).every(Boolean);
 // What pieces need, as far as they tell before they are drawn.
 const dealt1=list=>new Set(list.flatMap(({kind,wears})=>{const sort=sorts[kind];return [kinds[sort][wears],...outlined.has(sort)?[thin.get(kinds[sort])]:[],...sort===4?[shader.girths]:[]]}));
 let guessed=null;
 async function reach(){
  const first=rehearsal();far=distant;
  first.forEach(one=>asked1.add(one));
  guessed=dealt1(likely);guessed.forEach(ask);
  rehearse();
  await g.ready(first);nextDraw=0
 }
 // Pictures follow once the bowl stands. Until then, and where they cannot be
 // had, nothing is worn.
 const picture=name=>fetch(name).then(answer=>answer.ok?answer.blob().then(blob=>createImageBitmap(blob)):null).catch(()=>null);
 async function dress(){
  const all=[picture('./textures/wear.avif'),picture('./textures/bursts.avif')],lights=await all[1];
  if(lights&&!gl.isContextLost()){g.release(params.bursts);params.bursts=g.sheet(lights);lights.close()}
  const image=await all[0];
  if(!image||gl.isContextLost())return;
  scuff(image.width,image);image.close();
  sunlit=-1;lastDraw=undefined;nextDraw=0
 }

 const [reached,pictured]=[reach(),dress()].map(p=>p.catch(e=>console.warn('Far or worn',e.message))),dressed=Promise.all([reached,pictured]);
 // It opens out of sight. full: how much of it is ready, from 0 to 1. free:
 // whether all that these pieces need is rehearsed and the frame before is
 // drawn. steady, after each frame: whether several in a row were in time, or
 // it has tried for long. It waits a while for pictures, but not for ever.
 let since,sent,shownBy,inTime=0,most=0;
 Promise.all([reached,Promise.race([pictured,new Promise(done=>setTimeout(done,3000))])]).then(()=>whole=true);
 const opening={full:0,
  free(now,pieces){
   if(guessed){
    // Now it is known. What was guessed wrong is dropped, unless it is built.
    const most1=new Map();for(const p of pieces)most1.set(sorts[p.kind],{kind:p.kind,wears:Math.max(wearsOf(p),most1.get(sorts[p.kind])?.wears??0)});
    const needed=dealt1([...most1.values()]);
    for(const one of guessed)if(!needed.has(one)&&g.drop(one))asked1.delete(one);
    needed.forEach(ask);guessed=null
   }
   const rest=left.filter(([one])=>asked1.has(one)&&!one.lost).length;
   most=Math.max(most,rest,1);opening.full=Math.max(opening.full,1-rest/most);
   if(rest||!whole||shownBy&&!shownBy())return false;
   if(shownBy)inTime=now-sent<40?inTime+1:0;
   return true
  },
  steady(now){since??=now;sent=now;shownBy=g.mark();return inTime>=4||now-since>2500}
 };
 // Once all that was asked for so far can be drawn.
 async function settle(){while(left.some(([one])=>asked1.has(one)&&!one.lost))await new Promise(resolve=>setTimeout(resolve,8))}
 return {render,locate,turned,dressed,opening,readies,settle,
  // Whether a kind can be drawn already.
  fit:kind=>g.fit(kinds[sorts[kind]][0]),
  spot:(x,y)=>new Promise(done=>asks.push({x,y,done})),
  touch(...args){fluid?.touch(...args)},
  get camera(){return params.camera},
  // Where a tool points, and which: see gadgets.js. Nothing for none.
  beam(spot){aimed=spot??null},
  wake(){lastDraw=lastLight=undefined;nextDraw=0},
  // The piece seen at a spot, by id: the kernel's order may have changed since.
  pick(x,y){
   const eye=params.camera;
   if(!eye)return null;
   const dx=x,dy=y-eye[1]/eye[3],dz=-eye[2]/eye[3],length=Math.hypot(dx,dy,dz);
   let id=null,closest=Infinity;
   for(let i=0;i<params.count;i++){
    const k=4*i,b=params.sphere,X=b[k]-x,Y=b[k+1]-y,Z=b[k+2];
    const d=(X*dx+Y*dy+Z*dz)/length,r=b[k+3];
    const q=r*r-X*X-Y*Y-Z*Z+d*d;
    if(q>=0&&d-Math.sqrt(q)<closest){closest=d-Math.sqrt(q);id=drawn[i]}
   }
   return id
  }}
}
