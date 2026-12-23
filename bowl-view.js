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
const crowd=64;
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
function bowlRims(level,wet,froth){
 const speed=new Float32Array(crowd*8),last=new Float32Array(crowd*2);
 const turn=[...Array(8).keys()].map(k=>[Math.cos(k*Math.PI/4),Math.sin(k*Math.PI/4)]);
 let known=0;
 // Values 0 to 3 sit in one texture row and 4 to 7 in the next.
 const at=(i,k)=>4*(i+(k>>2)*crowd)+(k&3);
 return (poses,rise,dt,clock,water)=>{
  const count=poses.length/5;
  for(let i=0;i<count;i++){
   const j=i*5,x=poses[j],y=poses[j+1],r=poses[j+2];
   if(i>=known){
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
  known=count
 }
}
// The simulation moves discs and turns them about the vertical. Give each a
// full orientation for the eye: it rolls the way it travels, rocks with the
// slope of the water, and keeps turning for a moment after it stops.
function bowlTumble(spin){
 const rate=new Float32Array(3*crowd),last=new Float32Array(3*crowd),phase=new Float32Array(crowd);
 let known=0;
 return (poses,dt,water)=>{
  const count=poses.length/5;
  for(let i=0;i<count;i++){
   const j=i*5,k=i*4,m=i*3,x=poses[j],y=poses[j+1],r=poses[j+2],a=poses[j+3];
   if(i>=known){
    // Start every piece on a different side.
    const u=2.4*i+.7,z=1-2*((i*.618+.3)%1),s=Math.sqrt(1-z*z),h=1.1+.9*Math.sin(i*5.1);
    spin.set([s*Math.cos(u)*Math.sin(h),s*Math.sin(u)*Math.sin(h),z*Math.sin(h),Math.cos(h)],k);
    rate.fill(0,m,m+3)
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
  known=count;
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
 // waterline, wet film and foam.
 const table=new Float32Array(crowd*4*12),row=(i,rows=1)=>table.subarray(crowd*4*i,crowd*4*(i+rows));
 const params={grain:g.texture(n,n,grain,true),pieces:g.texture(crowd,12,null,false,'RGBA32F'),
  sphere:row(0),finish:row(1),pigment:row(2),spin:row(3),exposure:1.1,clock:0};
 const profiles=[
  // canvas pixels, light side, light Hz, fluid side, fluid Hz
  [420000,64,30,48,15],[700000,128,30,64,24],
  [1100000,128,60,96,30],[1800000,256,60,128,30]
 ];
 let tier=2,previous,hrc,fluid,config='',lastLight,lastWater,lastDraw,lastInput=performance.now();
 let late=0,stable=0,nextDraw=0,scene,before,between,waterStep=1;
 const tumble=bowlTumble(params.spin),lap=bowlRims(row(6,2),row(8,2),row(10,2)),rise=new Float32Array(crowd);
 function allocate(bounds,ratio,profile){
  const [budget,n,,cells]=profile;
  const scale=Math.min(ratio,2,Math.sqrt(budget/(innerWidth*innerHeight)),2048/Math.max(innerWidth,innerHeight));
  canvas.width=Math.round(innerWidth*scale);canvas.height=Math.round(innerHeight*scale);
  scene=frame.resize(canvas.width,canvas.height);
  params.resolution=[scene.w,scene.h];
  params.bounds=bounds;params.camera=bowlCamera(bounds);
  params.extent=2.12*Math.max(...bounds);params.lightSize=n;
  g.release(params.flow);g.release(params.contacts);g.release(params.volume);g.release(params.skin);g.release(params.irradiance);hrc?.dispose();
  hrc=createRadiance(g,n,programs);fluid=createBowlFlow(bounds,cells);
  before=fluid.pixels.slice();between=fluid.pixels.slice();
  params.irradiance=g.target(n,n);
  params.flow=g.texture(fluid.w,fluid.h,null,false,'RGBA16F');
  params.contacts=g.target(Math.ceil(scene.w*.5),Math.ceil(scene.h*.5));
  params.volume=g.target(Math.ceil(scene.w*.5),Math.ceil(scene.h*.5));
  params.skin=g.target(Math.ceil(scene.w*.5),Math.ceil(scene.h*.5));
  lastLight=lastWater=undefined;
  canvas.dataset.quality=String(tier)
 }
 function render(now,poses,surface,session,still,held,quality){
  const slow=quality==='battery',maxTier=slow?1:quality==='high'?3:2;
  const idle=!held&&now-lastInput>5200;
  const interval=1000/(still?15:idle?24:slow||tier===0?30:60);
  if(now<nextDraw-1&&lastDraw!==undefined)return;
  const elapsed=now-lastDraw;
  nextDraw=now+interval-Math.max(0,Math.min(interval*.5,now-nextDraw));
  lastDraw=now;
  // Hysteresis keeps the cost of reallocating targets off the hot path.
  if(elapsed>0&&elapsed<500&&!still){
   late=Math.max(0,late+(elapsed>interval*1.48?3:-1));
   stable=!idle&&elapsed<interval*1.22?stable+1:0;
   if(late>22&&tier>0){tier--;late=stable=0}
   if(stable>300&&tier<maxTier){tier++;late=stable=0}
  }
  if(quality!==previous){tier=maxTier;previous=quality;stable=late=0}
  const profile=profiles[tier],bounds=waterSize();
  const key=[innerWidth,innerHeight,devicePixelRatio,tier,session.seed].join('/');
  if(key!==config){allocate(bounds,devicePixelRatio,profile);config=key}
  if(!still&&elapsed>0&&elapsed<250)params.clock+=elapsed*.001;
  const {sphere,finish,pigment}=params;
  params.count=poses.length/5;params.seed=session.seed%997;
  params.night=chooser.value==='lagoon'?1:0;
  params.relief=+id('floorRelief').value/100;
  params.accent=session.palette.lampColors[1].map(v=>v/255);
  const waterHz=still?6:idle?12:profile[4];
  if(!lastWater||now-lastWater>=1000/waterHz-1){
   const dt=lastWater?Math.min(.09,(now-lastWater)*.001):1/waterHz;
   before.set(fluid.pixels);
   fluid.step(poses,dt,+id('viscosity').value*.01*session.palette.flow);
   lastWater=now;waterStep=dt*1000
  }
  // The solver runs slower than the display. Glide from one step to the next.
  const part=Math.min(1,(now-lastWater+(still?waterStep:0))/waterStep),next=fluid.pixels;
  for(let i=0;i<next.length;i++)between[i]=before[i]+(next[i]-before[i])*part;
  gl.bindTexture(gl.TEXTURE_2D,params.flow.tex);
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,fluid.w,fluid.h,gl.RGBA,gl.FLOAT,between);
  // Heights arrive with the audio snapshots. Glide between them.
  const settle=still||!(elapsed<250)?1:1-Math.exp(-elapsed/55);
  for(let i=0;i<params.count;i++)rise[i]+=(surface[4*i+3]-rise[i])*settle;
  lap(poses,rise,!still&&elapsed>0&&elapsed<250?elapsed*.001:0,params.clock,fluid);
  const rolled=tumble(poses,elapsed>0&&elapsed<250?elapsed*.001:0,fluid);
  for(let i=0;i<params.count;i++){
   const k=i*4,j=i*5,m=i*4,x=poses[j],y=poses[j+1],r=poses[j+2];
   const kind=session.materials[i],base=parseInt(beadFinishes[kind][1].slice(1),16);
   const heave=still?0:.011*fluid.elevation(x,y)+.014*Math.tanh(6*surface[m]);
   sphere[k]=x;sphere[k+1]=y;sphere[k+2]=r*(kind<5?.15:.025)+heave+rise[i];sphere[k+3]=r;
   finish[k]=kind;finish[k+1]=poses[j+3]+rolled[i];finish[k+2]=Math.min(1,poses[j+4]+surface[m+1]*.45);
   finish[k+3]=surface[m+2];
   pigment[k]=(base>>16)/255;pigment[k+1]=((base>>8)&255)/255;pigment[k+2]=(base&255)/255;
   pigment[k+3]=kind<5?.23:kind===6?.46:.94
  }
  nearestPieces(sphere,row(4,2),params.count);
  gl.bindTexture(gl.TEXTURE_2D,params.pieces.tex);
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,crowd,12,gl.RGBA,gl.FLOAT,table);
  const hz=still?4:idle?12:profile[2];
  if(!lastLight||now-lastLight>=1000/hz-1){
   const dt=lastLight&&now-lastLight<350?(now-lastLight)*.001:0;
   params.feedbackAge=dt;
   params.radiance=hrc.update(shader.medium,params);
   g.draw(shader.integrate,params.irradiance,params);
   lastLight=now
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,params.contacts.fb);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  g.draw(shader.contact,params.contacts,params,params.count);
  gl.disable(gl.BLEND);
  g.draw(shader.skin,params.skin,params);
  g.draw(shader.volume,params.volume,params);
  gl.bindFramebuffer(gl.FRAMEBUFFER,scene.fb);
  gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.colorMask(false,false,false,false);
  g.draw(shader.core,scene,params,params.count);
  gl.colorMask(true,true,true,true);
  g.draw(shader.water,scene,params);
  gl.enable(gl.BLEND);
  g.draw(shader.rainbow,scene,params,params.count);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  g.draw(shader.beads,scene,params,params.count);
  gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
  frame.present(params.exposure)
 }
 return {render,
  touch(...args){lastInput=performance.now();fluid?.touch(...args)},
  wake(){lastInput=performance.now();lastDraw=lastLight=undefined;nextDraw=0},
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
