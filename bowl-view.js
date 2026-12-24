function bowlCamera(bounds){
 const s=Math.sin(.29),c=Math.cos(.29),inv=1/(6.8*Math.max(...bounds));
 return [.948*(1-s*inv*bounds[1]),s,c,inv]
}
function bowlPointer(x,y,bounds){
 const [scale,s,c,inv]=bowlCamera(bounds);
 y+=s*inv*bounds[1]*bounds[1]*.9;
 const Y=y/(scale*c+y*s*inv);
 return [x*(1-Y*s*inv)/scale,Y].map((v,i)=>Math.max(-bounds[i],Math.min(bounds[i],v)))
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
// closest to its rays first. Then everyone in order, the furthest first.
function sortPieces(sphere,near,over,order,count,[,s,c]){
 const [X,Y,Z]=[-.407,-.488,.772],line=[...Array(count).keys()];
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
 const height=i=>sphere[4*i+1]*s+sphere[4*i+2]*c;
 line.sort((a,b)=>height(a)-height(b)).forEach((i,k)=>order[4*k]=i)
}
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
function bowlTumble(memory,spin){
 const rate=memory.hold(3),last=memory.hold(3),phase=memory.hold(1);
 return (poses,dt,water,pieces)=>{
  const count=poses.length/5;
  for(let i=0;i<count;i++){
   const j=i*5,k=i*4,m=i*3,x=poses[j],y=poses[j+1],r=poses[j+2],a=poses[j+3];
   if(memory.fresh[i]){
    // Start every piece on a different side.
    const n=pieces[i].look,u=2.4*n+.7,z=1-2*((n*.618+.3)%1),s=Math.sqrt(1-z*z),h=1.1+.9*Math.sin(n*5.1);
    spin.set([s*Math.cos(u)*Math.sin(h),s*Math.sin(u)*Math.sin(h),z*Math.sin(h),Math.cos(h)],k);
    rate.fill(0,m,m+3);phase[i]=0
   }else if(dt>0){
    const vx=(x-last[m])/dt,vy=(y-last[m+1])/dt,e=r*.8,keep=Math.exp(-dt/.22);
    const sx=(water.elevation(x+e,y)-water.elevation(x-e,y))/e,sy=(water.elevation(x,y+e)-water.elevation(x,y-e))/e;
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
async function createBowlView(canvas){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'low-power'});
 if(!gl||gl.isContextLost())throw Error('WebGL2 unavailable');
 const g=bowlGL(gl),shader=bowlShaders(g),programs=radiancePrograms(g),frame=createFrame(g,framePrograms(g));
 const [{n,grain}]=await Promise.all([prepareBowlMaps(),g.ready()]);
 if(gl.isContextLost())throw Error('WebGL context lost');
 // Texture rows: sphere, finish, pigment, spin, then two each of neighbours,
 // waterline, wet film and foam, then look, paint, the colour they make, who
 // leans over it, the order of drawing, and the place of its card.
 const rows=18,table=new Float32Array(crowd*4*rows),row=(i,rows=1)=>table.subarray(crowd*4*i,crowd*4*(i+rows));
 const params={grain:g.texture(n,n,grain,true),pieces:g.texture(crowd,rows,null,false,'RGBA32F'),
  sphere:row(0),finish:row(1),pigment:row(2),spin:row(3),clock:0};
 const look=row(12),paint=row(13),shade=row(14);
 // Drawn once. The marks of a piece are drawn again when it takes new ones.
 params.cells=g.target(512,512,'RGBA8',false,true);
 g.draw(shader.cells,params.cells,params);
 gl.bindTexture(gl.TEXTURE_2D,params.cells.tex);gl.generateMipmap(gl.TEXTURE_2D);
 params.foam=g.target(1024,1024,'RGBA8',false,true);
 g.draw(shader.foam,params.foam,params);
 gl.bindTexture(gl.TEXTURE_2D,params.foam.tex);gl.generateMipmap(gl.TEXTURE_2D);
 params.gels=g.target(12*gelSide,8*gelSide);params.dyes=g.target(12*dyeSide,8*dyeSide,'RGBA8');
 params.ground=g.target(384,240);
 params.rims=g.target(64,crowd);
 gl.bindTexture(gl.TEXTURE_2D,params.rims.tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
 params.atlas=[1024,512];
 [params.glaze,params.shine]=g.pair(...params.atlas);
 const worn=[],dealt={key:''};let laid='',turn=0,part1=1,lastSolve=0;
 const linear=v=>Math.pow(v,2.2),mix=(a,b,t)=>a+(b-a)*t;
 const profiles=[
  // canvas pixels, light side, light Hz, fluid side, fluid Hz
  [420000,64,30,48,15],[700000,128,30,64,24],
  [1100000,128,60,96,30],[1800000,256,60,128,30]
 ];
 let tier=2,previous,hrc,fluid,config='',lastLight,lastWater,lastDraw;
 let late=0,stable=0,nextDraw=0,scene,before,between,waterStep=1;
 const memory=bowlMemory();
 for(let i=0;i<rows;i++)memory.hold(4,row(i));
 const tumble=bowlTumble(memory,params.spin),lap=bowlRims(memory,row(6,2),row(8,2),row(10,2));
 const rise=memory.hold(1),shown=memory.hold(5),swept=memory.hold(5);
 function allocate(bounds,ratio,profile){
  const [budget,n,,cells]=profile;
  const scale=Math.min(ratio,2,Math.sqrt(budget/(innerWidth*innerHeight)),2048/Math.max(innerWidth,innerHeight));
  canvas.width=Math.round(innerWidth*scale);canvas.height=Math.round(innerHeight*scale);
  scene=frame.resize(canvas.width,canvas.height);
  params.resolution=[scene.w,scene.h];
  params.bounds=bounds;params.camera=bowlCamera(bounds);
  params.extent=2.12*Math.max(...bounds);params.lightSize=n;
  g.release(params.flow);g.release(params.contacts);g.release(params.volume);g.release(params.skin);g.release(params.under);g.release(params.irradiance);g.release(params.glow);g.release(params.swirl);hrc?.dispose();
  hrc=createRadiance(g,n,programs);fluid=createBowlFlow(bounds,cells);
  before=fluid.pixels.slice();between=fluid.pixels.slice();
  params.irradiance=g.target(n,n);params.glow=g.target(1.5*n,1.5*n);
  params.swirl=g.target(3*fluid.w,3*fluid.h);
  params.flow=g.texture(fluid.w,fluid.h,null,false,'RGBA16F');
  params.contacts=g.target(Math.ceil(scene.w/3),Math.ceil(scene.h/3));
  params.volume=g.target(Math.ceil(scene.w*.25),Math.ceil(scene.h*.25));
  params.skin=g.target(Math.ceil(scene.w/3),Math.ceil(scene.h/3));
  params.under=g.target(Math.ceil(scene.w*.4),Math.ceil(scene.h*.4),'RGBA16F',true);
  worn.length=0;laid='';
  lastLight=lastWater=undefined;
  canvas.dataset.quality=String(tier)
 }
 // bowl: {ids, pieces, poses, surface}, one entry each per piece.
 // light: how the page wants it lit, see controls.js.
 function render(now,{ids,pieces,poses:goal,surface},session,light,{still,grabbed}={}){
  const quality=light.quality,slow=quality==='battery',maxTier=slow?1:quality==='high'?3:2;
  const interval=1000/(still?15:slow||tier===0?30:60);
  if(now<nextDraw-1&&lastDraw!==undefined)return;
  const elapsed=now-lastDraw;
  nextDraw=now+interval-Math.max(0,Math.min(interval*.5,now-nextDraw));
  lastDraw=now;
  // Hysteresis keeps the cost of reallocating targets off the hot path.
  if(elapsed>0&&elapsed<500&&!still){
   late=Math.max(0,late+(elapsed>interval*1.48?3:-1));
   stable=elapsed<interval*1.22?stable+1:0;
   if(late>22&&tier>0){tier--;late=stable=0}
   if(stable>300&&tier<maxTier){tier++;late=stable=0}
  }
  if(quality!==previous){tier=maxTier;previous=quality;stable=late=0}
  const profile=profiles[tier],bounds=waterSize();
  const key=[innerWidth,innerHeight,devicePixelRatio,tier,session.seed].join('/');
  if(key!==config){allocate(bounds,devicePixelRatio,profile);config=key}
  if(!still&&elapsed>0&&elapsed<250)params.clock+=elapsed*.001;
  const {sphere,finish,pigment}=params;
  params.count=pieces.length;params.seed=session.seed%997;
  params.night=+light.night;params.relief=light.relief;params.ultra=light.ultra;
  params.dial=[Math.cos(light.hue),Math.sin(light.hue)];
  memory.follow(ids);
  // Poses arrive at half the display rate. Glide, and stay close to a hand.
  const poses=shown.subarray(0,5*params.count),pace=Math.min(80,elapsed||0),jump=!(elapsed<250);
  const smooth=1-Math.exp(-pace/29),tight=1-Math.exp(-pace/12);
  for(let j=0;j<poses.length;j++){
   const i=j/5|0;
   if(memory.fresh[i])swept[j]=goal[j];
   poses[j]+=(goal[j]-poses[j])*(jump||memory.fresh[i]?1:ids[i]===grabbed?tight:smooth)
  }
  params.accent=session.palette.lampColors[1].map(v=>v/255);
  const waterHz=still?6:profile[4];
  if(!lastWater||now-lastWater>=1000/waterHz-1){
   const dt=lastWater?Math.min(.09,(now-lastWater)*.001):1/waterHz;
   before.set(fluid.pixels);
   fluid.step(poses,swept,dt,light.thickness*session.palette.flow);
   lastWater=now;waterStep=dt*1000
  }
  // The solver runs slower than the display. Glide from one step to the next.
  const part=Math.min(1,(now-lastWater+(still?waterStep:0))/waterStep),next=fluid.pixels;
  for(let i=0;i<next.length;i++)between[i]=before[i]+(next[i]-before[i])*part;
  gl.bindTexture(gl.TEXTURE_2D,params.flow.tex);
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,fluid.w,fluid.h,gl.RGBA,gl.FLOAT,between);
  // Heights arrive with the audio snapshots. Glide between them.
  const settle=still||!(elapsed<250)?1:1-Math.exp(-elapsed/55);
  for(let i=0;i<params.count;i++)rise[i]+=(surface[4*i+3]-rise[i])*(memory.fresh[i]?1:settle);
  lap(poses,rise,!still&&elapsed>0&&elapsed<250?elapsed*.001:0,params.clock,fluid);
  const rolled=tumble(poses,elapsed>0&&elapsed<250?elapsed*.001:0,fluid,pieces);
  for(let i=0;i<params.count;i++){
   const k=i*4,j=i*5,m=i*4,x=poses[j],y=poses[j+1],r=poses[j+2];
   const piece=pieces[i],{kind,tint}=piece,base=parseInt(beadKinds[kind].colour.slice(1),16);
   const heave=still?0:.011*fluid.elevation(x,y)+.014*Math.tanh(6*surface[m]);
   sphere[k]=x;sphere[k+1]=y;sphere[k+2]=r*(kind<5?.15:.025)+heave+rise[i];sphere[k+3]=r;
   finish[k]=kind;finish[k+1]=poses[j+3]+rolled[i];finish[k+2]=Math.min(1,poses[j+4]+surface[m+1]*.45);
   finish[k+3]=surface[m+2];
   pigment[k]=(base>>16)/255;pigment[k+1]=((base>>8)&255)/255;pigment[k+2]=(base&255)/255;
   pigment[k+3]=kind<5?.23:kind===6?.46:.94;
   look[k]=piece.look;look[k+1]=piece.mark;look[k+2]=piece.dye;look[k+3]=piece.glow;
   paint[k]=(tint>>16)/255;paint[k+1]=((tint>>8)&255)/255;paint[k+2]=(tint&255)/255;paint[k+3]=+(tint!=null);
   const night=params.night;
   for(let c=0;c<3;c++)shade[k+c]=mix(linear(pigment[k+c])*mix(1,[.8,.34,1.3][c],night),linear(paint[k+c])*mix(1,[.85,1.9,.7][c],night),paint[k+3]);
   shade[k+3]=pigment[k+3]
  }
  memory.fresh.fill(0,0,params.count);
  nearestPieces(sphere,row(4,2),params.count);
  sortPieces(sphere,row(4,2),row(15),row(16),params.count,params.camera);
  const across=canvas.width*params.camera[0]/bounds[0],sizes=[];
  for(let i=0;i<params.count;i++)sizes.push(Math.min(240,8*Math.ceil((.3*across*sphere[4*i+3]+4)/8)));
  // Half of the cards each frame, or all of them when they have moved.
  params.half1=dealCards(row(17),sizes,ids,dealt,params.atlas)||!(elapsed<100)?-1:turn^=1;
  gl.bindTexture(gl.TEXTURE_2D,params.pieces.tex);
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,crowd,rows,gl.RGBA,gl.FLOAT,table);
  const land=params.relief+'/'+bounds;
  if(land!==laid){g.draw(shader.ground,params.ground,params);laid=land}
  for(let i=0;i<params.count;i++){
   const key=look.subarray(4*i,4*i+3).join();
   if(worn[i]===key)continue;
   worn[i]=key;
   for(const [sheet,side,dyed] of [[params.gels,gelSide,0],[params.dyes,dyeSide,1]])
    g.draw(shader.gel,{fb:sheet.fb,x:i%12*side,y:(i/12|0)*side,w:side,h:side},{...params,bead:i,side,dyed})
  }
  g.draw(shader.swirl,params.swirl,params);
  g.draw(shader.rim,params.rims,params);
  const hz=still?4:profile[2];
  if(!lastLight||now-lastLight>=1000/hz-1){
   const cold=!lastLight||now-lastLight>=350,half=hz<60||cold?undefined:part1^=1;
   if(half!==1){params.feedbackAge=cold?0:(now-lastSolve)*.001;lastSolve=now}
   params.radiance=hrc.update(shader.medium,params,half);
   if(half!==0)g.draw(shader.integrate,params.irradiance,params);
   // A solve takes two frames. Blend towards each one, so light never steps.
   if(!cold){gl.enable(gl.BLEND);gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);gl.blendColor(0,0,0,half===undefined?1:.6)}
   g.draw(shader.glow,params.glow,params);
   gl.disable(gl.BLEND);
   lastLight=now
  }
  // Shadows on the water one frame, the light inside it the next.
  gl.blendFunc(gl.ONE,gl.ONE);
  if(params.half1!==0){
   gl.bindFramebuffer(gl.FRAMEBUFFER,params.contacts.fb);
   gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
   gl.enable(gl.BLEND);
   g.draw(shader.contact,params.contacts,params,params.count);
   gl.disable(gl.BLEND)
  }
  if(params.half1!==1){
   g.draw(shader.volume,params.volume,params);
   gl.enable(gl.BLEND);
   g.draw(shader.rainbow,params.volume,{...params,resolution:[params.volume.w,params.volume.h]},params.count);
   gl.disable(gl.BLEND)
  }
  // Nothing under a piece is shaded: first where they stand, then the water.
  const dot=2*bounds[0]/scene.w,solid=(dest,shrink)=>{
   gl.bindFramebuffer(gl.FRAMEBUFFER,dest.fb);
   gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);gl.colorMask(false,false,false,false);
   g.draw(shader.core,dest,{...params,shrink:shrink*dot},params.count,102);
   gl.colorMask(true,true,true,true);gl.depthMask(false)
  };
  g.draw(shader.skin,params.skin,params);
  g.draw(shader.cards,params.glaze,params,params.count);
  gl.enable(gl.DEPTH_TEST);
  solid(params.under,7);
  g.draw(shader.under,params.under,params);
  solid(scene,2);
  g.draw(shader.water,scene,params);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  params.soft=2*dot;
  g.draw(shader.beads,scene,params,params.count,102);
  gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
  frame.present(1.1*light.brightness,light.sparkle,params.half1!==0)
 }
 // Where a piece stands on screen, in shares of the canvas, and its radius
 // in shares of the shorter side.
 function locate(i){
  const [scale,s,c,inv]=params.camera,[bx,by]=params.bounds,k=4*i;
  const [x,y,z,r]=params.sphere.subarray(k,k+4),w=1-(s*y+c*z)*inv;
  return [.5+.5*x*scale/(bx*w),.5-.5*((z*s-y*c)*scale/(by*w)+s*inv*by*.9),.5*r*scale/w]
 }
 // One picture of each kind, drawn by the same shaders under the same light.
 // They sit in the bowl for a few frames, until the light has settled.
 function portraits(count,light){
  const [bx,by]=waterSize(),cols=Math.ceil(Math.sqrt(count*bx/by)),rows=Math.ceil(count/cols);
  const r=.4*Math.min(2*bx/cols,2*by/rows)*.9,ids=[...Array(count).keys()].map(i=>-1-i);
  const pieces=ids.map((id,kind)=>({look:3*kind+7,kind,tint:null,mark:kind===1?1:-1,dye:-1,glow:1}));
  const poses=new Float32Array(ids.flatMap((id,i)=>[bx*.92*((2*(i%cols)+1)/cols-1),by*.92*((2*(i/cols|0)+1)/rows-1),r,0,0]));
  const bowl={ids,pieces,poses,surface:new Float32Array(4*count).fill(0)};
  for(let k=0;k<6;k++){nextDraw=0;render(1000+17*k,bowl,{seed:37,palette:makeBowlPalette(37)},light)}
  const all=ids.map((id,i)=>{
   const face=document.createElement('canvas'),c=face.getContext('2d'),[x,y,size]=locate(i);
   const R=size*Math.min(canvas.width,canvas.height);
   face.width=face.height=128;
   c.beginPath();c.arc(64,64,62,0,2*Math.PI);c.clip();
   c.drawImage(canvas,x*canvas.width-R,y*canvas.height-R,2*R,2*R,0,0,128,128);
   return face
  });
  memory.follow([]);config='';lastDraw=lastLight=lastWater=undefined;nextDraw=0;params.clock=0;
  return all
 }
 return {render,locate,portraits,
  touch(...args){fluid?.touch(...args)},
  wake(){lastDraw=lastLight=undefined;nextDraw=0},
  pick(x,y){
   const eye=params.camera;
   if(!eye)return -1;
   const dx=x,dy=y-eye[1]/eye[3],dz=-eye[2]/eye[3],length=Math.hypot(dx,dy,dz);
   let index=-1,closest=Infinity;
   for(let i=0;i<params.count;i++){
    const k=4*i,b=params.sphere,X=b[k]-x,Y=b[k+1]-y,Z=b[k+2];
    const d=(X*dx+Y*dy+Z*dz)/length,r=b[k+3];
    const q=r*r-X*X-Y*Y-Z*Z+d*d;
    if(q>=0&&d-Math.sqrt(q)<closest){closest=d-Math.sqrt(q);index=i}
   }
   return index
  }}
}
