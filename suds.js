// Soap foam over the pool, its rim and the open water, and the large bubbles
// in it and above it. Depths are kept on a floor that is flat but for the rim,
// so foam that rises past the rim goes over it, drifts out and dissolves.
// A new size or grid can take over the foam of the old one.
function createSuds(bounds,cells,old){
 const [bx,by]=bounds,reach=[1.34*bx,1.38*by],scale=cells/(2*Math.max(bx,by));
 const nx=Math.round(2*reach[0]*scale),ny=Math.round(2*reach[1]*scale),w=nx+2,h=ny+2,size=w*h;
 const grid=()=>new Float32Array(size);
 const floor=grid(),out=grid(),brink=grid(),top=grid(),loose=grid(),moved=grid(),holds=grid().fill(1.05),pixels=new Float32Array(4*size);
 let depth=grid(),was=grid(),tallest=0,time=old?.time()??0,box;
 const bubbles=old?.bubbles??[],mostBubbles=14;
 const ease=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
 const X=i=>((i-.5)/nx*2-1)*reach[0],Y=j=>((j-.5)/ny*2-1)*reach[1];
 const I=x=>Math.max(1,Math.min(nx-.001,(x/reach[0]+1)*.5*nx+.5)),J=y=>Math.max(1,Math.min(ny-.001,(y/reach[1]+1)*.5*ny+.5));
 for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){
  const x=X(i),y=Y(j),a=Math.abs(x)-bx+.125,b=Math.abs(y)-by+.125;
  const wall=Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0)-.125;
  // The same rim as the shaders see: see ledge.
  floor[k]=.085*ease(-.015,.03,wall)*ease(.11,.065,wall);
  out[k]=ease(-.01,.09,wall);
  brink[k]=ease(.8,1,Math.max(Math.abs(x)/reach[0],Math.abs(y)/reach[1]));
  if(old&&i&&j&&i<=nx&&j<=ny)depth[k]=old.depth(x*old.bounds[0]/bx,y*old.bounds[1]/by)
 }
 function sample(a,i,j){
  const k=(i|0)+(j|0)*w,s=i%1,t=j%1;
  return (a[k]*(1-s)+a[k+1]*s)*(1-t)+(a[k+w]*(1-s)+a[k+w+1]*s)*t
 }
 const deep=(x,y)=>sample(depth,I(x),J(y));
 // A bar gives foam off, faster when it moves, and stirring whips it up. Each
 // is a place in poses, how much it gives, and how much steeper the foam about
 // it can stand.
 function feed(poses,soaps,flow,dt){
  holds.fill(1.05);
  for(const [s,much,stiff=0] of soaps){
   const x=poses[5*s],y=poses[5*s+1],ci=I(x),cj=J(y),R=Math.max(2,poses[5*s+2]*1.3*scale);
   const pace=Math.min(1,2.5*Math.hypot(...flow.velocity(x,y))+poses[5*s+4]);
   for(let j=Math.max(1,Math.ceil(cj-R));j<=Math.min(ny,cj+R);j++)for(let i=Math.max(1,Math.ceil(ci-R));i<=Math.min(nx,ci+R);i++){
    const q=1-((i-ci)**2+(j-cj)**2)/(R*R);
    if(q>0)depth[j*w+i]+=dt*q*much*(.3+.6*pace)
   }
   if(stiff)for(let j=1,k=w+1;j<=ny;j++,k+=2)for(let i=1;i<=nx;i++,k++)holds[k]+=stiff*Math.exp(-((i-ci)**2+(j-cj)**2)/(6*R*R))
  }
 }
 // What a hose, a dryer or a vacuum takes away round a place in a moment.
 function thin(x,y,r,much){
  const ci=I(x),cj=J(y),R=r*scale;
  for(let j=Math.max(1,Math.ceil(cj-R));j<=Math.min(ny,cj+R);j++)for(let i=Math.max(1,Math.ceil(ci-R));i<=Math.min(nx,ci+R);i++)
   depth[j*w+i]*=1-much*Math.max(0,1-((i-ci)**2+(j-cj)**2)/(R*R))
 }
 // The flow of the pool carries it, thick foam less than thin. Outside, a slow
 // current takes it to sea, where it thins out.
 function carry(flow,dt){
  const seaX=.05+.02*Math.sin(time*.13),seaY=.045+.02*Math.sin(time*.17+1);
  for(let j=1;j<=ny;j++)for(let i=1,k=j*w+1;i<=nx;i++,k++){
   const x=X(i),y=Y(j),o=out[k],[a,b]=o<1?flow.velocity(x,y):[0,0],here=depth[k],free=1/(1+6*here),lie=floor[k]>.01?0:o;
   const u=.7*a*(1-o)*free+lie*(seaX+.03*Math.sin(2.3*y+.31*time)),v=.7*b*(1-o)*free+lie*(seaY+.03*Math.sin(2.1*x-.27*time));
   const from=sample(depth,Math.max(1,Math.min(nx-.001,i-u*dt*scale)),Math.max(1,Math.min(ny-.001,j-v*dt*scale)));
   const last=(1-o)/70+o/15+2*brink[k],now=from*(1-dt*last+dt*.24*Math.min(1,Math.hypot(a,b))*(1-o))-dt*(.0015+.0015*o);
   was[k]=now>0?Math.min(1.3,now):0;
   pixels[4*k+2]=u;pixels[4*k+3]=v
  }
  [depth,was]=[was,depth]
 }
 // It stands like whipped cream: what is steeper than it can hold slides down,
 // and the rest only sags. Open water
 // spreads it thin. Each cell trades with all eight round it, so a heap
 // is round and not a pyramid, and gives no more than it has.
 function slump(){
  for(let k=0;k<size;k++)top[k]=floor[k]+depth[k];
  for(let j=1;j<=ny;j++)for(let i=1,k=j*w+1;i<=nx;i++,k++){
   const steep=.5*scale*Math.hypot(top[k+1]-top[k-1],top[k+w]-top[k-w]);
   loose[k]=.016+(floor[k]>.01?0:.09*out[k])+.24*Math.max(0,1-holds[k]/Math.max(steep,1e-6))
  }
  moved.fill(0);
  const trade=(k,n,share)=>{
   const lean=top[n]-top[k],from=lean>0?n:k;
   if(!depth[from])return;
   const q=Math.min(share*(loose[k]+loose[n])*Math.abs(lean),share*.28*depth[from])*(lean>0?1:-1);
   moved[k]+=q;moved[n]-=q
  };
  for(let j=1;j<=ny;j++)for(let i=1,k=j*w+1;i<=nx;i++,k++){
   if(i<nx)trade(k,k+1,.667);
   if(j<ny){trade(k,k+w,.667);if(i<nx)trade(k,k+w+1,.167);if(i>1)trade(k,k+w-1,.167)}
  }
  for(let k=0;k<size;k++)depth[k]=Math.max(0,depth[k]+moved[k])
 }
 function step(poses,soaps,flow,dt){
  time+=dt;
  if(!tallest&&!soaps.length)return;
  feed(poses,soaps,flow,dt);carry(flow,dt);
  for(let pass=0;pass<3;pass++)slump();
  survey()
 }
 function survey(){
  let high=0,left=nx,right=0,low=ny,up=0;
  for(let j=1;j<=ny;j++)for(let i=1,k=j*w+1;i<=nx;i++,k++){
   const d=depth[k];
   pixels[4*k]=floor[k]+d;pixels[4*k+1]=d;
   if(d<.0015)continue;
   high=Math.max(high,floor[k]+d);
   left=Math.min(left,i);right=Math.max(right,i);low=Math.min(low,j);up=Math.max(up,j)
  }
  tallest=high<.002?0:high;
  if(!tallest)depth.fill(0);
  // Where there is any, with room for the relief drawn on it.
  box=[X(left-3),Y(low-3),X(right+3),Y(up+3)]
 }
 // Bubbles swell in the foam and ride on it. Some burst there and some let go
 // and wander off through the air. burst runs from 0 to 1.
 function wander(flow,dt){
  const settled=bubbles.filter(b=>!b.aloft).length;
  if(tallest>.05&&bubbles.length<mostBubbles&&settled<7&&Math.random()<.9*dt){
   for(let tries=0;tries<8;tries++){
    const x=(2*Math.random()-1)*.92*bx,y=(2*Math.random()-1)*.9*by,here=deep(x,y),r=.05+.11*Math.random()**1.6;
    if(here<.04||here>.32||bubbles.some(b=>Math.hypot(b.x-x,b.y-y)<1.1*(b.full+r)))continue;
    bubbles.push({x,y,z:0,r:0,full:r,age:0,life:7+12*Math.random(),burst:0,aloft:false,own:Math.random(),shake:0});break
   }
  }
  for(const b of bubbles){
   b.age+=dt;b.shake*=Math.exp(-dt/1.4);
   b.r=b.full*(1-Math.exp(-1.3*b.age));
   if(b.aloft){
    const t=time+20*b.own;
    b.rise+=(.1+.05*Math.sin(t*.7)-b.rise)*Math.min(1,dt);b.z+=dt*b.rise;
    b.x+=dt*(.05+.06*Math.sin(t*.43));b.y+=dt*(.03+.05*Math.sin(t*.37+2));
    if(b.age>b.life||b.z>1.7)b.burst+=3.5*dt
   }else{
    const [u,v]=flow.velocity(b.x,b.y),here=deep(b.x,b.y),free=.7*dt/(1+6*here);
    b.x+=u*free;b.y+=v*free;b.z=Math.max(.35*b.r,here*.9);
    if(b.burst||here<.012)b.burst+=5*dt;
    else if(b.age>b.life){
     if(b.own<.62){b.aloft=true;b.rise=.02;b.shake=1;b.life=b.age+7+8*Math.random()}else b.burst=.01
    }
   }
  }
  for(let i=bubbles.length;i--;)if(bubbles[i].burst>=1)bubbles.splice(i,1)
 }
 survey();
 return {w,h,reach,bounds,pixels,bubbles,mostBubbles,step,thin,wander,depth:deep,time:()=>time,tallest:()=>tallest,box:()=>box}
}
