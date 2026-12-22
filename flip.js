// A shallow, one-way PIC/FLIP surface. Velocities are in bowl radii/s.
// The worklet never waits for the solver or receives forces from it.
function createBowlFlow(bounds, longSide){
 const [bx,by]=bounds, scale=longSide/(2*Math.max(bx,by));
 const nx=Math.max(8,Math.round(2*bx*scale)),ny=Math.max(8,Math.round(2*by*scale));
 const w=nx+2,h=ny+2,size=w*h;
 const grid=()=>new Float32Array(size);
 const u=grid(),v=grid(),du=grid(),dv=grid(),massU=grid(),massV=grid();
 const height=grid(),rate=grid(),pressure=grid(),density=grid();
 const pixels=new Uint8ClampedArray(size*4);
 const count=2*nx*ny, particles=()=>new Float32Array(count);
 const x=particles(),y=particles(),vx=particles(),vy=particles();
 for(let i=0;i<count;i++){
  x[i]=.75+(i>>1)%nx+.5*(i&1);
  y[i]=.75+Math.floor(i/(nx*2))+.5*(i&1)
 }
 const limit=(value,max)=>Math.max(-max,Math.min(max,value));
 function scatter(a,b,X,Y,value){
  const i=(X|0)+(Y|0)*w,s=X%1,t=Y%1;
  const l=(1-s)*(1-t),r=s*(1-t),d=(1-s)*t,f=s*t;
  a[i]+=l*value;a[i+1]+=r*value;a[i+w]+=d*value;a[i+w+1]+=f*value;
  b[i]+=l;b[i+1]+=r;b[i+w]+=d;b[i+w+1]+=f
 }
 function sample(a,X,Y){
  const i=(X|0)+(Y|0)*w,s=X%1,t=Y%1;
  return (a[i]*(1-s)+a[i+1]*s)*(1-t)+(a[i+w]*(1-s)+a[i+w+1]*s)*t
 }
 // Both faces of a moving bead disturb the water in opposite directions.
 function push(X,Y,r,dx,dy,wake){
  const cx=(X+bx)*scale+.5,cy=(Y+by)*scale+.5,R=Math.max(2,r*scale);
  const a=limit(dx,2),b=limit(dy,2);
  for(let j=Math.max(1,Math.floor(cy-R));j<=Math.min(ny,cy+R);j++){
   for(let i=Math.max(1,Math.floor(cx-R));i<=Math.min(nx,cx+R);i++){
    const k=j*w+i,s=(i-cx)/R,t=(j-cy)/R,q=1-s*s-t*t;
    if(q<=0)continue;
    u[k]+=q*.36*(a-u[k]);v[k]+=q*.36*(b-v[k]);
    rate[k]+=q*(.076*(s*a+t*b)+.014*wake*(1-2*q))
   }
  }
 }
 let last,hand,stroke;
 function touch(X,Y){
  if(X===undefined){hand=null;return}
  if(hand){
   stroke??=[X,Y,0,0];
   stroke[0]=X;stroke[1]=Y;stroke[2]+=X-hand[0];stroke[3]+=Y-hand[1]
  }
  hand=[X,Y]
 }
 function step(poses,dt,viscosity){
  // Staggered grid. The first interior cell is centred at (1,1).
  u.fill(0);v.fill(0);massU.fill(0);massV.fill(0);density.fill(0);
  for(let i=0;i<count;i++){
   scatter(u,massU,x[i]+.5,y[i],vx[i]);
   scatter(v,massV,x[i],y[i]+.5,vy[i]);
   density[Math.round(x[i])+Math.round(y[i])*w]++
  }
  for(let i=0;i<size;i++){
   if(massU[i])u[i]/=massU[i];
   if(massV[i])v[i]/=massV[i]
  }
  du.set(u);dv.set(v);
  last??=poses.slice();
  for(let i=0;i<poses.length;i+=5){
   push(poses[i],poses[i+1],poses[i+2]*1.55,(poses[i]-last[i])/dt,(poses[i+1]-last[i+1])/dt,poses[i+4])
  }
  last.set(poses);
  if(stroke){
   push(stroke[0],stroke[1],.29,stroke[2]/dt,stroke[3]/dt,1);stroke=null
  }
  for(let j=1;j<=ny;j++)u[j*w+1]=u[j*w+nx+1]=0;
  for(let i=1;i<=nx;i++)v[w+i]=v[(ny+1)*w+i]=0;
  // Project face velocities to a divergence-free field. A small density
  // correction counteracts particle clustering along the walls.
  pressure.fill(0);
  for(let pass=0;pass<7;pass++){
   for(let j=1;j<=ny;j++)for(let i=1,k=j*w+1;i<=nx;i++,k++){
    const div=u[k+1]-u[k]+v[k+w]-v[k]-.011*(density[k]-2);
    const p=-1.55*div/((i>1)+(i<nx)+(j>1)+(j<ny));
    if(i>1)u[k]-=p;if(i<nx)u[k+1]+=p;
    if(j>1)v[k]-=p;if(j<ny)v[k+w]+=p;
    pressure[k]+=p
   }
  }
  for(let k=0;k<size;k++){du[k]=u[k]-du[k];dv[k]=v[k]-dv[k]}
  const damping=Math.exp(-dt*viscosity*1.3),flip=.91;
  for(let i=0;i<count;i++){
   const X=x[i],Y=y[i];
   vx[i]=limit(damping*(flip*(vx[i]+sample(du,X+.5,Y))+(1-flip)*sample(u,X+.5,Y)),2);
   vy[i]=limit(damping*(flip*(vy[i]+sample(dv,X,Y+.5))+(1-flip)*sample(v,X,Y+.5)),2);
   x[i]=Math.min(nx+.499,Math.max(.501,X+dt*scale*vx[i]));
   y[i]=Math.min(ny+.499,Math.max(.501,Y+dt*scale*vy[i]))
  }
  // Damped surface waves. Limit propagation to half a cell per step.
  const speed=Math.min(.5,scale*dt*.52);
  for(let j=1;j<=ny;j++)for(let i=1,k=j*w+1;i<=nx;i++,k++){
   const lap=height[k-1]+height[k+1]+height[k-w]+height[k+w]-4*height[k];
   rate[k]=limit((rate[k]+lap*speed*speed+pressure[k]*.003-height[k]*.026)*damping,.23)
  }
  for(let k=w;k<size-w;k++){
   height[k]=limit(height[k]+rate[k],1);
   pixels[4*k]=128+100*u[k];pixels[4*k+1]=128+100*v[k];
   pixels[4*k+2]=128+127*height[k];pixels[4*k+3]=128+127*pressure[k]
  }
 }
 return {w,h,pixels:new Uint8Array(pixels.buffer),step,touch,
  elevation:(X,Y)=>sample(height,(X+bx)*nx/(2*bx)+.5,(Y+by)*ny/(2*by)+.5)}
}
