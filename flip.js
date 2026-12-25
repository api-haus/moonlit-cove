// A shallow, one-way PIC/FLIP surface. Velocities are in bowl radii/s.
// The worklet never waits for the solver or receives forces from it. A new
// size or grid can take over the water of the old one, stretched to fit.
function createBowlFlow(bounds,longSide,old){
 const [bx,by]=bounds, scale=longSide/(2*Math.max(bx,by));
 const nx=Math.max(8,Math.round(2*bx*scale)),ny=Math.max(8,Math.round(2*by*scale));
 const w=nx+2,h=ny+2,size=w*h;
 const grid=()=>new Float32Array(size);
 const u=grid(),v=grid(),du=grid(),dv=grid(),massU=grid(),massV=grid();
 const height=grid(),rate=grid(),level=grid(),pressure=grid(),density=grid();
 let foam=grid(),drift=grid(),time=old?.time()??0;
 const pixels=new Float32Array(size*4);
 const count=2*nx*ny, particles=()=>new Float32Array(count);
 const x=particles(),y=particles(),vx=particles(),vy=particles();
 for(let i=0;i<count;i++){
  x[i]=.75+(i>>1)%nx+.5*(i&1);
  y[i]=.75+Math.floor(i/(nx*2))+.5*(i&1);
  if(old){vx[i]=old.read('u',(x[i]-.5)/nx,(y[i]-.5)/ny);vy[i]=old.read('v',(x[i]-.5)/nx,(y[i]-.5)/ny)}
 }
 const show=()=>{for(let k=0;k<size;k++){pixels[4*k]=u[k];pixels[4*k+1]=v[k];pixels[4*k+2]=level[k];pixels[4*k+3]=foam[k]}};
 if(old){
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){
   const X=(i-.5)/nx,Y=(j-.5)/ny;
   u[k]=old.read('u',X,Y);v[k]=old.read('v',X,Y);height[k]=old.read('height',X,Y);level[k]=height[k];rate[k]=old.read('rate',X,Y);foam[k]=old.read('foam',X,Y)
  }
  show()
 }
 const tick=.4/(scale*.52);
 let owed=0;
 const limit=(value,max)=>Math.max(-max,Math.min(max,value));
 // One component of every particle onto its faces, then back. The faces sit
 // half a cell along x for u and along y for v.
 function scatter(a,mass,value,ox,oy){
  for(let k=0;k<count;k++){
   const X=x[k]+ox,Y=y[k]+oy,I=X|0,J=Y|0,i=I+J*w,j=i+w,s=X-I,t=Y-J,q=value[k];
   const l=(1-s)*(1-t),r=s*(1-t),d=(1-s)*t,f=s*t;
   a[i]+=l*q;a[i+1]+=r*q;a[j]+=d*q;a[j+1]+=f*q;
   mass[i]+=l;mass[i+1]+=r;mass[j]+=d;mass[j+1]+=f
  }
 }
 function gather(a,change,value,damping,flip,ox,oy){
  const rest=1-flip;
  for(let k=0;k<count;k++){
   const X=x[k]+ox,Y=y[k]+oy,I=X|0,J=Y|0,i=I+J*w,j=i+w,s=X-I,t=Y-J,g=1-s,h=1-t;
   const gained=(change[i]*g+change[i+1]*s)*h+(change[j]*g+change[j+1]*s)*t;
   const carried=(a[i]*g+a[i+1]*s)*h+(a[j]*g+a[j+1]*s)*t;
   const q=damping*(flip*(value[k]+gained)+rest*carried);
   value[k]=q>2?2:q<-2?-2:q
  }
 }
 function sample(a,X,Y){
  const i=(X|0)+(Y|0)*w,s=X%1,t=Y%1;
  return (a[i]*(1-s)+a[i+1]*s)*(1-t)+(a[i+w]*(1-s)+a[i+w+1]*s)*t
 }
 // Both faces of a moving bead disturb the water in opposite directions.
 function stamp(X,Y,r,dx,dy,wake,dt,beat){
  const cx=(X+bx)*scale+.5,cy=(Y+by)*scale+.5,R=Math.max(2,r*scale);
  const a=limit(dx,2),b=limit(dy,2),grip=1-.64**beat,churn=dt*3*Math.min(1,Math.max(0,Math.hypot(a,b)-.16)*1.6+.05*wake);
  for(let j=Math.max(1,Math.floor(cy-R));j<=Math.min(ny,cy+R);j++){
   for(let i=Math.max(1,Math.floor(cx-R));i<=Math.min(nx,cx+R);i++){
    const k=j*w+i,s=(i-cx)/R,t=(j-cy)/R,q=1-s*s-t*t;
    if(q<=0)continue;
    u[k]+=q*grip*(a-u[k]);v[k]+=q*grip*(b-v[k]);
    rate[k]+=beat*q*(.076*(s*a+t*b)+.014*wake*(1-2*q));
    foam[k]+=churn*q*(1-q)*4
   }
  }
 }
 // All along the way it came, or a quick one would leave a row of dots.
 function push(X,Y,r,dx,dy,wake,dt,beat){
  const marks=Math.min(8,Math.ceil(dt*Math.hypot(dx,dy)/(.5*r))||1);
  for(let k=0;k<marks;k++)stamp(X-dx*dt*k/marks,Y-dy*dt*k/marks,r,dx,dy,wake,dt/marks,beat/marks)
 }
 let hand,stroke;
 function touch(X,Y){
  if(X===undefined){hand=null;return}
  if(hand){
   stroke??=[X,Y,0,0];
   stroke[0]=X;stroke[1]=Y;stroke[2]+=X-hand[0];stroke[3]+=Y-hand[1]
  }
  hand=[X,Y]
 }
 // last holds the poses of the previous step, piece for piece.
 // beat is the length of the step in thirtieths of a second, which every rate
 // below is per. The waves run the same at any step and in slowed time.
 function step(poses,last,dt,viscosity){
  const beat=dt*30;
  // Staggered grid. The first interior cell is centred at (1,1).
  u.fill(0);v.fill(0);massU.fill(0);massV.fill(0);density.fill(0);
  scatter(u,massU,vx,.5,0);
  scatter(v,massV,vy,0,.5);
  for(let i=0;i<count;i++)density[(x[i]+.5|0)+(y[i]+.5|0)*w]++;
  for(let i=0;i<size;i++){
   if(massU[i])u[i]/=massU[i];
   if(massV[i])v[i]/=massV[i]
  }
  du.set(u);dv.set(v);
  for(let i=0;i<poses.length;i+=5){
   push(poses[i],poses[i+1],poses[i+2]*1.55,(poses[i]-last[i])/dt,(poses[i+1]-last[i+1])/dt,poses[i+4],dt,beat)
  }
  last.set(poses);
  if(stroke){
   push(stroke[0],stroke[1],.29,stroke[2]/dt,stroke[3]/dt,1,dt,beat);stroke=null
  }
  // The fence is open. A slow tide comes in on one side and leaves on the
  // other, and turns.
  time+=dt;
  const tideX=.05*Math.sin(time*.21),tideY=.04*Math.sin(time*.29+1);
  for(let j=1;j<=ny;j++)u[j*w+1]=u[j*w+nx+1]=tideX;
  for(let i=1;i<=nx;i++)v[w+i]=v[(ny+1)*w+i]=tideY;
  // Project face velocities to a divergence-free field. A small density
  // correction counteracts particle clustering along the walls.
  pressure.fill(0);
  for(let pass=0;pass<7;pass++){
   for(let j=1;j<=ny;j++)for(let i=1,k=j*w+1;i<=nx;i++,k++){
    const div=u[k+1]-u[k]+v[k+w]-v[k]-.011*beat*(density[k]-2);
    const p=-1.55*div/((i>1?1:0)+(i<nx?1:0)+(j>1?1:0)+(j<ny?1:0));
    if(i>1)u[k]-=p;if(i<nx)u[k+1]+=p;
    if(j>1)v[k]-=p;if(j<ny)v[k+w]+=p;
    pressure[k]+=p
   }
  }
  for(let k=0;k<size;k++){du[k]=u[k]-du[k];dv[k]=v[k]-dv[k]}
  const damping=Math.exp(-dt*viscosity*1.3),travel=dt*scale,flip=.91**beat,across=nx-.002,down=ny-.002;
  gather(u,du,vx,damping,flip,.5,0);
  gather(v,dv,vy,damping,flip,0,.5);
  for(let i=0;i<count;i++){
   const X=x[i]+travel*vx[i],Y=y[i]+travel*vy[i];
   // What leaves with the tide comes back in with it.
   x[i]=X<.501?X+across:X>nx+.499?X-across:X;
   y[i]=Y<.501?Y+down:Y>ny+.499?Y-down:Y
  }
  // Damped surface waves, on a clock of their own: every tick is as long as the
  // last, under half a cell. Ticks that kept changing length with the picture
  // would feed waves one cell long until they covered the water.
  // They run out through the fence instead of coming back from it.
  owed+=dt;
  const goes=Math.floor(owed/tick),speed=.4,part=tick*30,calm=Math.exp(-tick*viscosity*1.3),shove=.003*tick/dt;
  owed-=goes*tick;
  for(let go=0;go<goes;go++){
   for(let j=1,k=w;j<=ny;j++,k+=w){height[k]+=speed*(height[k+1]-height[k]);height[k+nx+1]+=speed*(height[k+nx]-height[k+nx+1])}
   for(let i=0,k=(ny+1)*w;i<w;i++,k++){height[i]+=speed*(height[i+w]-height[i]);height[k]+=speed*(height[k-w]-height[k])}
   for(let j=1;j<=ny;j++)for(let i=1,k=j*w+1;i<=nx;i++,k++){
    const lap=height[k-1]+height[k+1]+height[k-w]+height[k+w]-4*height[k];
    rate[k]=limit((rate[k]+lap*speed*speed/part+pressure[k]*shove-height[k]*.026*part)*calm,.23)
   }
   for(let k=w;k<size-w;k++)height[k]=limit(height[k]+part*rate[k],1)
  }
  // What is seen glides from one tick to the next.
  const behind=(1-owed/tick)*part;
  for(let k=0;k<size;k++)level[k]=height[k]-behind*rate[k];
  // Foam rides the flow. Steep, fast water makes it and time takes it away.
  const fade=Math.exp(-dt/1.1);
  for(let j=1;j<=ny;j++)for(let i=1,k=j*w+1;i<=nx;i++,k++){
   const X=i-travel*.5*(u[k]+u[k+1]),Y=j-travel*.5*(v[k]+v[k+w]);
   const old=sample(foam,X<1?1:X>nx?nx:X,Y<1?1:Y>ny?ny:Y);
   drift[k]=Math.min(.6,old*fade+dt*7*Math.max(0,Math.abs(rate[k])-.02))
  }
  [foam,drift]=[drift,foam];
  show()
 }
 return {w,h,cells:longSide,time:()=>time,pixels,step,touch,
  // One of its fields, by the share of the way across and down.
  read(field,across,down){
   const a={u,v,height,rate,foam}[field];
   return sample(a,Math.max(.5,Math.min(nx+.5,across*nx+.5+.5*(field==='u'))),Math.max(.5,Math.min(ny+.5,down*ny+.5+.5*(field==='v'))))
  },
  velocity(X,Y){
   const i=Math.max(1,Math.min(nx,(X+bx)*scale+.5)),j=Math.max(1,Math.min(ny,(Y+by)*scale+.5));
   return [sample(u,i+.5,j),sample(v,i,j+.5)]
  },
  elevation:(X,Y)=>sample(level,Math.max(.5,Math.min(nx+.5,(X+bx)*nx/(2*bx)+.5)),Math.max(.5,Math.min(ny+.5,(Y+by)*ny/(2*by)+.5)))}
}
