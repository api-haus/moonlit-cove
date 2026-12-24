// A shallow, one-way PIC/FLIP surface. Velocities are in bowl radii/s.
// The worklet never waits for the solver or receives forces from it. A new
// size or grid can take over the water of the old one, stretched to fit.
function createBowlFlow(bounds,longSide,old){
 const [bx,by]=bounds, scale=longSide/(2*Math.max(bx,by));
 const nx=Math.max(8,Math.round(2*bx*scale)),ny=Math.max(8,Math.round(2*by*scale));
 const w=nx+2,h=ny+2,size=w*h;
 const grid=()=>new Float32Array(size);
 const u=grid(),v=grid(),du=grid(),dv=grid(),massU=grid(),massV=grid();
 const height=grid(),rate=grid(),pressure=grid(),density=grid();
 let foam=grid(),drift=grid(),suds=grid(),spread=grid(),loose=grid(),tallest=old?.tallest()??0,time=old?.time()??0;
 const pixels=new Float32Array(size*4);
 const count=2*nx*ny, particles=()=>new Float32Array(count);
 const x=particles(),y=particles(),vx=particles(),vy=particles();
 for(let i=0;i<count;i++){
  x[i]=.75+(i>>1)%nx+.5*(i&1);
  y[i]=.75+Math.floor(i/(nx*2))+.5*(i&1);
  if(old){vx[i]=old.read('u',(x[i]-.5)/nx,(y[i]-.5)/ny);vy[i]=old.read('v',(x[i]-.5)/nx,(y[i]-.5)/ny)}
 }
 const show=()=>{for(let k=0;k<size;k++){pixels[4*k]=u[k];pixels[4*k+1]=v[k];pixels[4*k+2]=height[k];pixels[4*k+3]=foam[k]}};
 if(old){
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){
   const X=(i-.5)/nx,Y=(j-.5)/ny;
   u[k]=old.read('u',X,Y);v[k]=old.read('v',X,Y);height[k]=old.read('height',X,Y);rate[k]=old.read('rate',X,Y);foam[k]=old.read('foam',X,Y);suds[k]=old.read('suds',X,Y)
  }
  show()
 }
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
 function gather(a,change,value,damping,ox,oy){
  const flip=.91,rest=1-flip;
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
 function push(X,Y,r,dx,dy,wake,dt){
  const cx=(X+bx)*scale+.5,cy=(Y+by)*scale+.5,R=Math.max(2,r*scale);
  const a=limit(dx,2),b=limit(dy,2),churn=dt*3*Math.min(1,Math.max(0,Math.hypot(a,b)-.16)*1.6+.05*wake);
  for(let j=Math.max(1,Math.floor(cy-R));j<=Math.min(ny,cy+R);j++){
   for(let i=Math.max(1,Math.floor(cx-R));i<=Math.min(nx,cx+R);i++){
    const k=j*w+i,s=(i-cx)/R,t=(j-cy)/R,q=1-s*s-t*t;
    if(q<=0)continue;
    u[k]+=q*.36*(a-u[k]);v[k]+=q*.36*(b-v[k]);
    rate[k]+=q*(.076*(s*a+t*b)+.014*wake*(1-2*q));
    foam[k]+=churn*q*(1-q)*4
   }
  }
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
 // Suds: how high soap foam stands on the water. A bar gives it off, faster
 // when it moves. The heap rides the flow, stirring whips it up, and it slowly
 // bursts. It stands like whipped cream: only what is steeper than it can
 // hold slides down, so it piles into towers. The fence holds back a hand's
 // breadth, and the rest goes over it.
 function lather(poses,soaps,dt){
  for(const s of soaps){
   const X=(poses[5*s]+bx)*scale+.5,Y=(poses[5*s+1]+by)*scale+.5,R=Math.max(2,poses[5*s+2]*1.3*scale);
   const pace=Math.min(1,2.5*Math.hypot(sample(u,Math.min(nx,Math.max(1,X)),Math.min(ny,Math.max(1,Y))),sample(v,Math.min(nx,Math.max(1,X)),Math.min(ny,Math.max(1,Y))))+poses[5*s+4]);
   for(let j=Math.max(1,Math.ceil(Y-R));j<=Math.min(ny,Y+R);j++)for(let i=Math.max(1,Math.ceil(X-R));i<=Math.min(nx,X+R);i++){
    const q=1-((i-X)**2+(j-Y)**2)/(R*R);
    if(q>0)suds[j*w+i]+=dt*q*(.3+.6*pace)
   }
  }
  const keep=Math.exp(-dt/70),travel=.35*dt*scale;
  for(let j=1;j<=ny;j++)for(let i=1,k=j*w+1;i<=nx;i++,k++){
   const a=u[k]+u[k+1],b=v[k]+v[k+w],X=i-travel*a,Y=j-travel*b;
   const was=sample(suds,X<1?1:X>nx?nx:X,Y<1?1:Y>ny?ny:Y);
   const now=was*(keep+dt*.12*Math.min(1,Math.hypot(a,b)))-dt*.0015;
   spread[k]=now>0?Math.min(1.3,now):0
  }
  [suds,spread]=[spread,suds];
  for(let pass=0;pass<3;pass++){
   for(let j=1;j<=ny;j++){suds[j*w]=Math.min(.1,suds[j*w+1]);suds[j*w+nx+1]=Math.min(.1,suds[j*w+nx])}
   for(let i=0;i<w;i++){suds[i]=Math.min(.1,suds[i+w]);suds[(ny+1)*w+i]=Math.min(.1,suds[ny*w+i])}
   for(let j=1;j<=ny;j++)for(let i=1,k=j*w+1;i<=nx;i++,k++){
    const steep=.5*scale*Math.hypot(suds[k+1]-suds[k-1],suds[k+w]-suds[k-w]),hold=1.05+.4*Math.sin(i*.31+j*.12)*Math.sin(j*.27-i*.08);
    loose[k]=.004+.24*Math.max(0,1-hold/Math.max(steep,1e-6))
   }
   for(let j=1;j<=ny;j++){loose[j*w]=loose[j*w+1];loose[j*w+nx+1]=loose[j*w+nx]}
   loose.copyWithin(0,w,2*w);loose.copyWithin((ny+1)*w,ny*w,(ny+1)*w);
   for(let j=1;j<=ny;j++)for(let i=1,k=j*w+1;i<=nx;i++,k++){
    const h=suds[k],m=loose[k];
    spread[k]=h+.5*((m+loose[k-1])*(suds[k-1]-h)+(m+loose[k+1])*(suds[k+1]-h)+(m+loose[k-w])*(suds[k-w]-h)+(m+loose[k+w])*(suds[k+w]-h))
   }
   [suds,spread]=[spread,suds]
  }
  tallest=0;
  for(let j=1;j<=ny;j++)for(let k=j*w+1;k<=j*w+nx;k++)if(suds[k]>tallest)tallest=suds[k];
  if(tallest<.002){suds.fill(0);tallest=0}
 }
 // last holds the poses of the previous step, piece for piece. soaps lists
 // the pieces that are bars of soap.
 function step(poses,last,dt,viscosity,soaps=[]){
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
   push(poses[i],poses[i+1],poses[i+2]*1.55,(poses[i]-last[i])/dt,(poses[i+1]-last[i+1])/dt,poses[i+4],dt)
  }
  last.set(poses);
  if(stroke){
   push(stroke[0],stroke[1],.29,stroke[2]/dt,stroke[3]/dt,1,dt);stroke=null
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
    const div=u[k+1]-u[k]+v[k+w]-v[k]-.011*(density[k]-2);
    const p=-1.55*div/((i>1?1:0)+(i<nx?1:0)+(j>1?1:0)+(j<ny?1:0));
    if(i>1)u[k]-=p;if(i<nx)u[k+1]+=p;
    if(j>1)v[k]-=p;if(j<ny)v[k+w]+=p;
    pressure[k]+=p
   }
  }
  for(let k=0;k<size;k++){du[k]=u[k]-du[k];dv[k]=v[k]-dv[k]}
  const damping=Math.exp(-dt*viscosity*1.3),travel=dt*scale,across=nx-.002,down=ny-.002;
  gather(u,du,vx,damping,.5,0);
  gather(v,dv,vy,damping,0,.5);
  for(let i=0;i<count;i++){
   const X=x[i]+travel*vx[i],Y=y[i]+travel*vy[i];
   // What leaves with the tide comes back in with it.
   x[i]=X<.501?X+across:X>nx+.499?X-across:X;
   y[i]=Y<.501?Y+down:Y>ny+.499?Y-down:Y
  }
  // Damped surface waves. Limit propagation to half a cell per step. They
  // run out through the fence instead of coming back from it.
  const speed=Math.min(.5,scale*dt*.52);
  for(let j=1,k=w;j<=ny;j++,k+=w){height[k]+=speed*(height[k+1]-height[k]);height[k+nx+1]+=speed*(height[k+nx]-height[k+nx+1])}
  for(let i=0,k=(ny+1)*w;i<w;i++,k++){height[i]+=speed*(height[i+w]-height[i]);height[k]+=speed*(height[k-w]-height[k])}
  for(let j=1;j<=ny;j++)for(let i=1,k=j*w+1;i<=nx;i++,k++){
   const lap=height[k-1]+height[k+1]+height[k-w]+height[k+w]-4*height[k];
   rate[k]=limit((rate[k]+lap*speed*speed+pressure[k]*.003-height[k]*.026)*damping,.23)
  }
  // Foam rides the flow. Steep, fast water makes it and time takes it away.
  const fade=Math.exp(-dt/1.1);
  for(let j=1;j<=ny;j++)for(let i=1,k=j*w+1;i<=nx;i++,k++){
   const X=i-travel*.5*(u[k]+u[k+1]),Y=j-travel*.5*(v[k]+v[k+w]);
   const old=sample(foam,X<1?1:X>nx?nx:X,Y<1?1:Y>ny?ny:Y);
   drift[k]=Math.min(.6,old*fade+dt*7*Math.max(0,Math.abs(rate[k])-.02))
  }
  [foam,drift]=[drift,foam];
  if(tallest||soaps.length)lather(poses,soaps,dt);
  for(let k=w;k<size-w;k++){
   height[k]=limit(height[k]+rate[k],1)
  }
  show()
 }
 return {w,h,cells:longSide,time:()=>time,tallest:()=>tallest,suds:()=>suds,pixels,step,touch,
  // One of its fields, by the share of the way across and down.
  read(field,across,down){
   const a={u,v,height,rate,foam,suds}[field];
   return sample(a,Math.max(.5,Math.min(nx+.5,across*nx+.5+.5*(field==='u'))),Math.max(.5,Math.min(ny+.5,down*ny+.5+.5*(field==='v'))))
  },
  elevation:(X,Y)=>sample(height,Math.max(.5,Math.min(nx+.5,(X+bx)*nx/(2*bx)+.5)),Math.max(.5,Math.min(ny+.5,(Y+by)*ny/(2*by)+.5)))}
}
