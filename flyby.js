// What flies by: a snowflake, a raindrop, a leaf, a bird, a plane, a saucer,
// a satellite.
// Each is there only while its own size suits the width of the picture, so one
// gives way to the next as it widens. They strike the pieces and are thrown
// off. A slime takes them in, and there they crumble away.
// from, to: the zoom where it is seen. size: half its length on the picture.
const flying=[
 {from:-1,to:2.4,size:.085,pace:.09},{from:.5,to:3.8,size:.07,pace:.4},{from:2.2,to:6.6,size:.125,pace:.15},
 {from:5,to:10.4,size:.155,pace:.22},{from:8.6,to:15.4,size:.165,pace:.2},{from:13.4,to:30,size:.17,pace:.15},{from:16.3,to:30,size:.16,pace:.16}];
const flySlots=8,flyCell=128;
function createFlights(){
 const at=new Float32Array(4*flySlots),bearing=new Float32Array(4*flySlots),quirk=new Float32Array(4*flySlots);
 const all=Array.from({length:flySlots},(_,i)=>({kind:-1,own:0}));
 let wait=5;
 const fits=(kind,zoom)=>{const {from,to}=flying[kind],ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};return ease((zoom-from)/.7)*ease((to-zoom)/.7)};
 function launch(f,zoom,[sx,sy],orbit){
  const shares=flying.map((_,k)=>fits(k,zoom)),sum=shares.reduce((a,b)=>a+b);
  let luck=Math.random()*sum;
  const kind=shares.findIndex(v=>(luck-=v)<0),way=Math.random()<.5?1:-1;
  if(kind<0)return;
  Object.assign(f,{kind,own:Math.random(),age:0,hit:0,gone:0,burst:0,lies:false,in:null,on:null,roll:0,spin:0,beat:6*Math.random()});
  if(kind<3){
   // These fall, on a slant.
   f.h=1+.5*Math.random();f.vh=[-.16,-1.15,-.2][kind];
   f.vx=way*flying[kind].pace*(.4+.6*Math.random());f.vy=.1*(Math.random()-.5);
   const time=-f.h/f.vh;
   f.x=sx*.92*(2*Math.random()-1)-f.vx*time;f.y=sy*.9*(2*Math.random()-1)-f.vy*time
  }else{
   const tilt=.5*(Math.random()-.5);
   f.h=.16+.3*Math.random();f.vh=0;f.x=-way*(sx+.35);f.y=sy*1.3*(Math.random()-.5);
   f.vx=way*flying[kind].pace*Math.cos(tilt);f.vy=flying[kind].pace*Math.sin(tilt);
   if(kind===6){f.beat=0;orbit?.(-way,2*(sx+.35)/Math.abs(f.vx)/slowness(zoom))}
  }
  f.turn=Math.atan2(f.vy,f.vx)
 }
 const free=f=>{f.kind=-1};
 // meals: two rows for the slimes, of what each holds. strike: tells the bowl.
 function step(zoom,often,{sphere,ids,pieces,course,meals,laid},scope,dt,strike,orbit){
  meals.fill(0);
  let held=0;
  // One at a time, now and then a second, with quiet between them.
  const aloft=all.filter(f=>f.kind>=0&&f.in===null).length;
  if(often&&dt&&(wait-=dt*often)<0){
   wait=9+13*Math.random();
   if(aloft<Math.max(1,Math.round(1.6*often))){const f=all.find(f=>f.kind<0);if(f)launch(f,zoom,scope,orbit)}
  }
  all.forEach((f,n)=>{
   if(f.kind<0){at[4*n+3]=0;return}
   const {size,pace}=flying[f.kind],shown=fits(f.kind,zoom),k=f.kind,own=6.28*f.own;
   f.age+=dt;f.beat+=k===6?dt/slowness(zoom):dt*(1+.2*f.own);f.hit-=dt;
   const host=f.in===null?-1:ids.indexOf(f.in);
   if(f.in!==null&&host<0||!shown){free(f);at[4*n+3]=0;return}
   const half=size*(.85+.3*f.own)*(.55+.45*shown);
   if(host>=0){
    // Inside: it sinks to the middle, turns slowly there and comes apart.
    const r=sphere[4*host+3],ease=1-Math.exp(-2.2*dt);
    f.dx+=(.06*Math.sin(.7*f.age+own)-f.dx)*ease;f.dy+=(.92+.05*Math.sin(.9*f.age)-f.dy)*ease;
    f.turn+=dt*.25*(f.own<.5?1:-1);
    f.gone=Math.max(0,(f.age-1.2)/(9+4*f.own));
    if(f.gone>=1){free(f);at[4*n+3]=0;return}
    meals.set([f.dx,f.dy,.34,Math.max(.4,Math.min(.62,1.5*half/r))],4*host);laid.set([n,f.gone,f.turn,f.own],4*host);
    held++;
    at.set([sphere[4*host],sphere[4*host+1],0,half],4*n)
   }else{
    if(f.on!==null){
     // A flake that lies on something rides on it while it melts.
     const i=ids.indexOf(f.on);
     if(i<0){free(f);at[4*n+3]=0;return}
     f.x=sphere[4*i]+f.dx;f.y=sphere[4*i+1]+f.dy;f.h=sphere[4*i+2]+f.dh
    }else if(!f.lies){
     if(k===0||k===2){f.vx+=dt*(k?.5:.16)*Math.cos(1.7*f.age+own);f.vy+=dt*(k?.3:.12)*Math.sin(1.3*f.age+own);f.vx*=1-.3*dt;f.vy*=1-.3*dt}
     if(k===2){f.vh+=dt*(-.2-.9*f.vh);f.roll=1.1*Math.sin(2.1*f.age+own)}
     if(k>=3){
      // Thrown off course, it steadies itself and flies on.
      const want=Math.atan2(f.vy,f.vx),v=Math.hypot(f.vx,f.vy)||1,go=v+(pace-v)*Math.min(1,.9*dt),bend=f.veer=k===3?.35*Math.sin(.5*f.age+own):k===5?1.1*Math.sin(.9*f.age+own):0;
      f.vx=go*Math.cos(want+bend*dt);f.vy=go*Math.sin(want+bend*dt);
      f.vh+=dt*(1.6*((k===5?.24:.3)+.05*Math.sin(1.1*f.age+own)-f.h)-1.4*f.vh)
     }
     f.x+=f.vx*dt;f.y+=f.vy*dt;f.h+=f.vh*dt;
     // Its nose follows its way, once it has stopped spinning.
     f.spin*=Math.exp(-1.5*dt);f.turn+=f.spin*dt;
     const lag=(k===0?0:Math.atan2(f.vy,f.vx))-f.turn;
     if(k===0||k===2)f.turn+=dt*(k?.9:.35)*(f.own-.5);
     else if(k===5)f.turn=0;
     else f.turn+=Math.atan2(Math.sin(lag),Math.cos(lag))*Math.min(1,dt*(k===1?30:3)/(1+Math.abs(f.spin)));
     for(let i=0;i<pieces.length&&f.hit<=0;i++){
      const [x,y,z,r]=sphere.subarray(4*i,4*i+4),dx=f.x-x,dy=f.y-y,d=Math.hypot(dx,dy)||1e-3,soft=pieces[i].kind===slimeKind;
      if(d>r+.45*half||f.h>z+r*(soft?1.5:1.05))continue;
      const nx=dx/d,ny=dy/d,into=-(f.vx*nx+f.vy*ny),push=[.02,.07,.05,.3,.45,.45,.45][k];
      f.hit=.35;
      strike?.(ids[i],push*(f.vx||0)/pace,push*(f.vy||0)/pace,soft&&!meals[4*i+3]&&!all.some(o=>o!==f&&o.kind>=0&&o.in===ids[i]));
      if(soft&&!all.some(o=>o!==f&&o.kind>=0&&o.in===ids[i])){f.in=ids[i];f.age=0;f.dx=dx/r;f.dy=Math.max(.2,Math.min(1.5,.8-dy/r));break}
      if(k===0){f.on=ids[i];f.dx=dx*.8;f.dy=dy*.8;f.dh=Math.max(.2*r,f.h-z);f.age=0;break}
      if(k===1){f.lies=true;f.burst=.01;break}
      // Off it goes again, spinning.
      f.vx+=1.7*Math.max(0,into)*nx+.1*nx+.5*course[4*i+2];f.vy+=1.7*Math.max(0,into)*ny+.1*ny+.5*course[4*i+3];
      f.vh=k===2?.22:.3;f.spin+=(f.own<.5?-1:1)*[0,0,5,9,7,0,2][k];f.x=x+nx*(r+.5*half)
     }
     if(f.in===null&&k<3&&f.h<.01&&f.on===null){f.lies=true;f.h=.01;f.age=0;if(k===1)f.burst=.01}
    }
    // What fell melts, splashes, or floats a while and sinks.
    if(f.burst){f.burst+=dt/.55;if(f.burst>=1){free(f);at[4*n+3]=0;return}}
    if(f.on!==null||f.lies&&k!==1)f.gone+=dt/(k===2?9:f.on===null?1.6:6);
    if(f.gone>=1||Math.abs(f.x)>scope[0]+.6||Math.abs(f.y)>scope[1]+.6||f.h>2){free(f);at[4*n+3]=0;return}
    at.set([f.x,f.y,Math.max(0,f.h),half],4*n)
   }
   // How it is tipped: along its way as it falls, and into its turns.
   const calm=f.lies||f.on!==null,tip=host>=0?.5*Math.sin(.8*f.age+own):k===0?(calm?.1:.5*Math.sin(.9*f.age+own)):k===1?Math.atan2(f.vh,Math.hypot(f.vx,f.vy))*.7:k===2?(calm?0:.6*Math.sin(1.4*f.age)):k===5?.14*Math.cos(1.7*f.age):Math.max(-.5,Math.min(.5,1.6*f.vh));
   f.bank=(f.bank||0)+(Math.max(-1,Math.min(1,(f.veer||0)*.9+f.spin*.22))-(f.bank||0))*(1-Math.exp(-4*dt));
   bearing.set([k+(host>=0?8:0),f.turn,f.gone,tip],4*n);
   quirk.set([f.own,f.beat,f.burst||0,host>=0?.6*Math.sin(.6*f.age+2*own):k===0?(calm?0:.5*Math.cos(1.1*f.age+own)):k===2?(calm?0:f.roll):k===5?.16*Math.sin(2*f.age):k===6?.25*Math.sin(.23*f.age+own)-.45*Math.cos(f.turn):k===1?0:f.bank],4*n)
  });
  return held
 }
 return {at,bearing,quirk,step,all}
}
// How much is left of a thing that crumbles, from 1 to 0. A dither whose grain
// moves with every frame, averaged over the last four, as temporal
// antialiasing would have it.
const crumbling=`
 float crumble(vec2 p,float own1,float gone){
  if(gone<=0.)return 1.;
  float coarse=texture(grain,p*.23+own1).r*.75+texture(grain,p*.9+own1*3.1).g*.35-.05,left=0.;
  for(int i=0;i<4;i++){
   vec2 q=floor(gl_FragCoord.xy)+5.588238*mod(floor(clock*60.)-float(i),64.);
   float mesh=fract(52.9829189*fract(dot(q,vec2(.06711056,.00583715))));
   left+=smoothstep(-.05,.05,mix(coarse,mesh,.3)-gone*1.12+.06);
  }
  return left*.25;
 }`;
function flightShaders(g,common,lighting){
 // Each is a solid, stepped through in its own space: x ahead, y to its right,
 // z up, half its length long. It leans back like the pieces, so that its side
 // shows. part: 0 its shadow, 1 what trails from it, 2 the thing itself.
 // mode: 0 in the air, 1 into the larder for the slimes, 2 how high it stands,
 // for the clouds.
 const flights=()=>g.pass(common+lighting+crumbling+`
 uniform int mode;
 flat in vec4 what,odd;
 flat in vec3 over,eye1;
 flat in mat3 B;
 flat in int part;
 float line1(vec3 p,vec3 a,vec3 c,float ra,float rc){vec3 v=p-a,w=c-a;float h=clamp(dot(v,w)/dot(w,w),0.,1.);return length(v-w*h)-mix(ra,rc,h);}
 float line2(vec2 p,vec2 a,vec2 c,float ra,float rc){vec2 v=p-a,w=c-a;float h=clamp(dot(v,w)/dot(w,w),0.,1.);return length(v-w*h)-mix(ra,rc,h);}
 float melt1(float a,float c,float k){float h=max(0.,k-abs(a-c))/k;return min(a,c)-h*h*k*.25;}
 float slab(float d,float z,float thick,float soft1){vec2 q=vec2(d,abs(z)-thick)+soft1;return min(max(q.x,q.y),0.)+length(max(q,0.))-soft1;}
 float egg(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/length(p/(r*r));}
 vec2 near2(vec2 a,vec2 c){return a.x<c.x?a:c;}
 // How far away, and which part.
 vec2 form(vec3 p){
  float kind=what.x,y=abs(p.y);
  if(kind<.5){
   // Six arms, each with a ridge along it, on a plate of ice.
   float a=atan(p.y,p.x),r=length(p.xy);a=abs(mod(a+.5236,1.0472)-.5236);
   vec2 q=r*vec2(cos(a),sin(a));
   float plume=.2+.14*odd.x,d=line2(q,vec2(0.),vec2(.94,0.),.055,.03);
   d=min(d,line2(q,vec2(.3,0.),vec2(.3,0.)+plume*vec2(.5,.866),.045,.022));
   d=min(d,line2(q,vec2(.53,0.),vec2(.53,0.)+(.42-plume)*1.2*vec2(.5,.866),.045,.022));
   d=min(d,line2(q,vec2(.76,0.),vec2(.76,0.)+.13*vec2(.5,.866),.035,.02));
   d=min(d,q.x-.17-.07*odd.x);
   return vec2(slab(d,p.z,.075-.05*smoothstep(-.05,.02,d)-.03*step(q.x,.12),.02),0.);
  }
  if(kind<1.5){
   float quake=.035*sin(odd.y*9.+5.*p.x);
   return vec2(melt1(egg(p-vec3(.3,0.,0.),vec3(.5+quake,.47-quake,.47-quake)),line1(p,vec3(.1,0.,0.),vec3(-.9,0.,0.),.3,.02),.25),0.);
  }
  if(kind<2.5){
   // A blade that curls along and across, with raised veins, and a stem.
   float bow=.1*sin(2.6*p.x+odd.x*6.);p.y-=bow;y=abs(p.y);
   float far1=clamp((p.x+.95)/1.75,0.,1.),wide=.5*pow(max(0.,sin(3.1416*far1)),.75)*(1.18-.55*far1);
   wide+=.018*sin(46.*p.x);
   float lift=.3*p.x*p.x+.9*y*y-.12+.05*sin(6.*p.x+3.*p.y+odd.x*9.),d=max(y-wide,abs(p.x+.075)-.875);
   float side1=abs(fract((p.x+.6*y)*5.)-.5)/5.,vein=max(smoothstep(.035,.0,y),.7*smoothstep(.02,.0,side1));
   vec2 blade=vec2(slab(d,p.z-lift,.02+.018*vein,.012)*.62,vein>.35?1.:0.);
   return near2(blade,vec2(line1(p,vec3(.7,0.,.03),vec3(1.12,.05,.3),.04,.028),1.));
  }
  if(kind<3.5){
   // Body, head and a fan of a tail. Each wing has an arm and a hand that
   // follows it, and between beats it glides.
   float beat=smoothstep(-.35,.35,sin(odd.y*.9)),arm=.18+.75*beat*sin(odd.y*8.),hand1=-.25+.6*beat*sin(odd.y*8.-1.1);
   float trunk=melt1(egg(p-vec3(.0,0.,0.),vec3(.52,.17,.155)),egg(p-vec3(.5,0.,.07),vec3(.17,.125,.125)),.14);
   float fan=clamp((-.3-p.x)/.5,0.,1.);
   float tail=slab(max(abs(p.x+.6)-.24,y-.05-.2*fan),p.z-.01-.25*y*y,.022,.015);
   vec2 all1=vec2(melt1(trunk,tail,.07),1.);
   all1=near2(all1,vec2(line1(p,vec3(.63,0.,.06),vec3(.84,0.,.02),.045,.012),3.));
   all1=near2(all1,vec2(length(vec3(p.x-.56,y-.095,p.z-.105))-.027,4.));
   vec2 q=vec2(y-.09,p.z-.07);
   q=mat2(cos(arm),-sin(arm),sin(arm),cos(arm))*q;
   float s=q.x,z=q.y;
   if(s>.42){vec2 k=mat2(cos(hand1),-sin(hand1),sin(hand1),cos(hand1))*vec2(s-.42,z);s=.42+k.x;z=k.y;}
   float t=clamp(s/1.02,0.,1.),mid=.08+.34*sin(2.7*t)*(1.-.4*t)-.5*t*t,chord=.215*sqrt(max(0.,1.-t*t))*(1.-.25*t)+.012;
   // Feathers part along the trailing edge.
   float feather=abs(fract(s*13.)-.5),x=p.x-mid,cut=.035*feather*smoothstep(.0,-.2,x)*step(.12,s);
   float wing=slab(max(abs(x)-chord+cut,abs(s-.5)-.52),z-.05*(1.-x*x*16.)*.5,.034*(1.-.65*t)+.012-.007*smoothstep(.36,.5,feather),.014)*.75;
   return near2(vec2(melt1(all1.x,wing,.05),all1.y),vec2(wing,t>.8?2.:0.));
  }
  if(kind<4.5){
   // Hull with a nose and a rising tail; swept wings bent up, engines under
   // them with open mouths, a fin and tailplanes.
   float up=.09*smoothstep(-.3,-1.,p.x)-.02*smoothstep(.7,1.,p.x),nose=clamp((p.x-.5)/.5,0.,1.),slim=.128*sqrt(max(0.,1.-nose*nose*nose))*(1.-smoothstep(-.25,-1.,p.x)*.78);
   vec3 h=vec3(p.x,p.y,p.z-up);
   float hull=max((length(h.yz)-slim)*.72,abs(p.x)-1.);
   float s=clamp(y/.98,0.,1.),dihed=p.z+.035-.13*s*s-.02*s;
   float wing=slab(max(abs(p.x-.17+.52*y)-.17*(1.-.68*s),y-.98),dihed-.012*(1.-sq((p.x-.17+.52*y)/.17)),.026*(1.-.6*s),.012)*.85;
   float tip=slab(max(abs(p.x+.36)-.05,abs(p.z-.17)-.07),y-.975-.12*(p.z-.1),.008,.005);
   float tail=slab(max(abs(p.x+.8+.42*y)-.095*(1.-.9*y),y-.38),p.z-.1-.1*y,.012,.008);
   float fin=slab(max(abs(p.x+.78+.55*(p.z-.1))-.13*(1.-1.5*(p.z-.1)),abs(p.z-.23)-.2),p.y,.014,.01);
   vec2 all1=vec2(melt1(hull,min(wing,tip),.045),hull<min(wing,tip)?1.:0.);
   all1=near2(all1,near2(vec2(melt1(tail,hull,.03),hull<tail?1.:0.),vec2(fin,3.)));
   for(int i=0;i<2;i++){
    float k=float(i);vec3 e=vec3(p.x-.2+.21*k,y-.33-.27*k,p.z+.085-.05*k);
    float r=length(e.yz),bore=slab(abs(r-.05)-.011,e.x,.11,.008);
    all1=near2(all1,vec2(min(bore,max(r-.018,abs(e.x+.03)-.1)),r<.036?5.:2.));
    all1=near2(all1,vec2(slab(max(abs(e.x+.05)-.08,abs(e.z-.05)-.04),e.y,.008,.004),0.));
   }
   return all1;
  }
  if(kind>5.5){
   // A round drum in foil, two wings of three panes each, a bowl that listens
   // on one side, and a mast with a lamp that lights as it beeps.
   float r=length(p.yz),drum=slab(r-.2,p.x,.25,.07)-.004*sin(p.x*70.+3.*sin(p.y*23.+p.z*17.));
   vec2 all1=vec2(drum,0.);
   all1=near2(all1,vec2(length(vec2(r-.2,abs(p.x)-.15))-.018,2.));
   all1=near2(all1,vec2(line2(vec2(p.x,p.z),vec2(-.01,0.),vec2(.01,0.),.022,.022)+max(0.,y-.95),2.));
   float cell=clamp(floor((y-.3)/.235),0.,2.),v=y-.4175-.235*cell;
   float pane=slab(length(max(abs(vec2(p.x,v))-vec2(.2,.06),0.))-.045,p.z-.025,.014,.008);
   all1=near2(all1,vec2(pane,max(abs(p.x)-.222,abs(v)-.083)>0.?2.:1.));
   vec3 e=p-vec3(.36,0.,.03);
   float bowl1=max(abs(length(e-vec3(.2,0.,0.))-.27)-.012,e.x-.1);
   all1=near2(all1,vec2(bowl1,5.));
   all1=near2(all1,vec2(line1(p,vec3(.3,0.,.03),vec3(.54,0.,.03),.02,.02),2.));
   all1=near2(all1,vec2(line1(p,vec3(-.12,0.,.15),vec3(-.2,0.,.46),.02,.012),2.));
   return near2(all1,vec2(length(p-vec3(-.2,0.,.49))-.05,7.));
  }
  // A dish of two shells with a rolled rim, ribs and rivets, lamps in sockets,
  // a drive below, and a cabin under glass.
  float r=length(p.xy),a=atan(p.y,p.x)+.3*odd.y,rib=smoothstep(.06,.0,abs(fract(a*1.9099)-.5));
  float top1=egg(p-vec3(0.,0.,-.02),vec3(.96,.96,.26)),low1=egg(p-vec3(0.,0.,-.02),vec3(.9,.9,.2));
  float dish=(p.z>-.02?top1:low1)-.012*rib*smoothstep(.9,.6,r)*smoothstep(.36,.5,r);
  dish+=.012*smoothstep(.02,.0,abs(r-.56));
  vec2 all1=vec2(dish,0.);
  all1=near2(all1,vec2(length(vec2(r-.93,p.z+.02))-.052,6.));
  float turn1=(fract(a*1.9099)-.5)/1.9099*.74;
  float bulb=length(vec3(turn1,r-.74,p.z-.155))-.062,ring1=length(vec2(length(vec2(turn1,r-.74))-.072,p.z-.15))-.02;
  all1=near2(all1,near2(vec2(ring1,6.),vec2(bulb,7.)));
  all1=near2(all1,vec2(length(vec2(r-.42,p.z-.21))-.045,6.));
  all1=near2(all1,vec2(slab(r-.34+.25*(p.z+.3),p.z+.24,.05,.02),8.));
  // Someone is in: head, eyes, shoulders and a hand that waves.
  vec3 q=p-vec3(0.,.04,.36);
  float head=melt1(egg(q-vec3(0.,0.,.1),vec3(.13,.13,.14)),egg(q-vec3(0.,0.,-.06),vec3(.14,.09,.1)),.05);
  float wave1=.05*sin(odd.y*7.);
  head=min(head,line1(q,vec3(.12,0.,-.06),vec3(.23,.05,.08+wave1),.028,.035));
  all1=near2(all1,vec2(head,1.));
  vec3 e=vec3(abs(q.x)-.055,q.y-.105,q.z-.1);
  return near2(all1,vec2(egg(e,vec3(.036,.03,.05)),4.));
 }
 float lantern(float d2){return 1.6*exp(-1500.*d2)+.28*exp(-130.*d2);}
 vec3 normal1(vec3 p){
  const vec2 e=vec2(.006,-.006);
  return normalize(e.xyy*form(p+e.xyy).x+e.yyx*form(p+e.yyx).x+e.yxy*form(p+e.yxy).x+e.xxx*form(p+e.xxx).x);
 }
 // The lamp of a satellite, in step with its beeps, and its colour.
 float beeping(){float slot1=floor(odd.y/.72),t=odd.y-.72*slot1;return step(mod(slot1,6.),2.5)*smoothstep(0.,.06,t)*exp(-11.*max(0.,t-.1));}
 vec3 warm(){return mix(vec3(1.,.78,.35),vec3(.4,1.,.85),step(.5,fract(odd.x*7.)));}
 vec3 livery(){return odd.x<.33?vec3(.02,.24,.55):odd.x<.66?vec3(.75,.1,.06):vec3(.03,.42,.34);}
 vec3 hue1(){return mix(vec3(.15,1.,.65),vec3(.55,.35,1.),smoothstep(.35,.65,odd.x));}
 // What it trails: a plane's breath freezes in two lines, a saucer's beam
 // looks for something below.
 void trail(){
  vec3 key=lamp()*mix(1.7,.75,night),near=diffuse(over.xy),air=mix(vec3(.5,.62,.75),vec3(.07,.09,.26),night)*(.4+.6*skylight)+near;
  if(what.x<4.5){
   float back=-uv.x-.2;
   float wide=.05+.035*back,line=exp(-sq((abs(uv.y)-.3*exp(-.12*back))/wide))*smoothstep(0.,.6,back)*smoothstep(7.2,3.,back);
   line*=.42*(.5+texture(grain,over.xy*.5+vec2(uv.x*.06,uv.y*.12)).r);
   color=vec4((key*.55+air*.7)*line,line);
   return;
  }
  float wide=.26+.32*uv.y,beam1=smoothstep(wide,wide*.4,abs(uv.x))*smoothstep(2.1,.4,uv.y)*smoothstep(0.,.3,uv.y);
  float dusty=.6+.8*texture(grain,vec2(uv.x*.3,uv.y*.2-odd.y*.05)).r;
  color=vec4(hue1()*beam1*(.12+.3*night)*dusty*(.85+.15*sin(uv.y*16.-odd.y*9.)),0.);
 }
 void main(){
  float kind=what.x,own=odd.x,left=mode==1?1.:crumble(uv,own,what.z);
  if(part==1){trail();color*=left;return;}
  if(part==0){
   // The solid seen from the lamp: its nearest slice, softer the higher it is.
   float d=9.;
   for(int i=-2;i<3;i++)d=min(d,form(vec3(uv,.1*float(i))).x);
   float blur1=.05+.45*over.z;
   color=vec4(0.,0.,0.,.42*smoothstep(blur1,-.4*blur1,d)*smoothstep(1.5,1.1,length(uv))*left/(1.+1.5*over.z)*step(odd.z,0.));
   return;
  }
  vec3 key=lamp()*mix(1.75,.85,night),near=diffuse(over.xy),L=normalize(SUN);
  if(kind>.5&&kind<1.5&&odd.z>0.){
   // A crown of droplets round, each a bead of water, and a ring.
   float burst=odd.z,turn=atan(uv.y,uv.x),id=floor(turn*1.4324+.5),out1=(.25+.85*sqrt(burst))*(.8+.3*fract(sin(id*7.3+own*40.)*43.7));
   vec2 q=(uv-out1*vec2(cos(id/1.4324),sin(id/1.4324))-vec2(0.,-1.6*burst*(1.-burst)))/(.13*(1.-burst)+.01);
   float round1=dot(q,q),a=smoothstep(1.,.75,round1);
   vec3 n=vec3(q,sqrt(max(0.,1.-round1)))/max(1.,sqrt(round1));
   vec3 c=near*1.3+sky(reflect(vec3(0.,0.,-1.),n),.05)*(.15+pow(1.-n.z,2.))+key*pow(max(0.,dot(n,normalize(L+vec3(0.,0.,1.)))),60.)*2.;
   float ring=.35*(1.-burst)*smoothstep(.07,0.,abs(length(uv)-1.1*sqrt(burst)));
   color=vec4(c*a+(key*.4+near)*ring,max(a*.8,ring));
   return;
  }
  // The eye looks through the picture plane at this spot, into its own space.
  vec3 ahead=mode==1?vec3(0.,0.,-1.):normalize(vec3(uv,0.)-eye1),d=ahead*B,o=vec3(uv,0.)*B;
  float along=dot(o,d),inside=along*along-dot(o,o)+1.7,px=1.5*fwidth(uv.x);
  if(inside<0.){color=vec4(mode==2?-1.:0.);return;}
  float s=-along-sqrt(inside),end=-along+sqrt(inside),low=9.,best=s;
  vec2 hit=vec2(9.,0.);
  for(int i=0;i<34;i++){
   hit=form(o+d*s);
   if(hit.x<low){low=hit.x;best=s;}
   if(hit.x<.002||s>end)break;
   s+=hit.x*.9;
  }
  float cover=smoothstep(px,0.,low),glass=0.,on=0.,inner=.6-.375*low/px;
  vec3 dome=vec3(0.,0.,.2),v=o-dome;
  if(kind>4.5&&kind<5.5){
   // The glass of the cabin stands before what is in it.
   float h=dot(v,d),q=h*h-dot(v,v)+.17;
   glass=smoothstep(0.,.03,q);on=-h-sqrt(max(q,0.));
   if((o+d*on).z<.2)glass=0.;else{inner=max(inner,.5+.45*q/px);if(cover>.5&&best<on)glass=0.;}
  }
  if(mode==2){color=vec4(max(cover,glass)>.4?over.z+.35:-1.,-1.,inner,1.);return;}
  if(max(cover,glass)<=0.){color=vec4(0);return;}
  vec3 p=o+d*best,n=normal1(p),N=B*n,E=-ahead,out1=reflect(ahead,N);
  float is=form(p).y,facing=max(0.,dot(N,E)),fresnel=.04+.96*pow(1.-facing,5.);
  float open=clamp(.35+.65*form(p+n*.12).x/.12,0.,1.)*clamp(.5+.5*form(p+n*.3).x/.3,0.,1.);
  // A part of it can stand in the light of another.
  vec3 l=L*B;float shade1=1.,t=.05;
  for(int i=0;i<6;i++){float k=form(p+n*.02+l*t).x;shade1=min(shade1,.5+7.*k/t*.5);t+=max(.05,k);}
  shade1=clamp(shade1,0.,1.);
  float lit=max(0.,dot(N,L))*shade1;
  vec3 room=mix(vec3(.42,.55,.68),vec3(.06,.07,.2),night)*(.35+.65*skylight),under1=diffuse(over.xy+N.xy*.12);
  vec3 fall=key*lit+(room*(.55+.45*N.z)+under1*(.9-.4*N.z))*open;
  vec3 mirror=sky(out1,.06)*(.4+.6*open),c,glow1=vec3(0);
  vec4 worn=texture(grain,p.xy*.7+p.z*.4+own);
  float shine=pow(max(0.,dot(out1,L)),60.)*shade1;
  if(kind<.5){
   // Clear ice: the water shows through, bent, and its edges take the light.
   vec3 way=refract(ahead,N,.76);
   c=diffuse(over.xy+way.xy*.3)*.7+vec3(.5,.75,.95)*fall*(.34+.3*worn.r)+mirror*(fresnel+.12)+key*shine*2.5;
   c+=key*vec3(.7,.9,1.)*.35*pow(1.-facing,1.5);
   c+=vec3(1.5)*key*smoothstep(.8,.9,worn.g)*pow(max(0.,sin(odd.y*3.+40.*worn.b)),8.);
   cover*=.93;
  }else if(kind<1.5){
   // Water: dark where it bends the room away, with the lamp gathered in a
   // crescent on the far side.
   vec3 way=refract(ahead,N,.75);
   c=diffuse(over.xy+way.xy*.45)*1.1+room*(.25+.35*N.y);
   c+=(key+.25*night)*vec3(.75,1.,1.1)*1.2*smoothstep(.25,.9,-dot(N.xy,normalize(L.xy+1e-4)))*smoothstep(.0,.5,facing);
   c+=mirror*(fresnel+.1)+key*(shine*3.+pow(max(0.,dot(out1,L)),700.)*9.);
   cover*=.62+.38*max(shine,1.-facing);
  }else if(kind<2.5){
   vec3 hue=own<.3?vec3(.75,.22,.035):own<.55?vec3(.85,.47,.05):own<.8?vec3(.17,.44,.06):vec3(.55,.07,.045);
   hue=mix(hue,hue.grb*vec3(1.3,.6,1.),.35*smoothstep(.5,.75,worn.g))*(.75+.5*worn.r);
   if(is>.5)hue=mix(hue,vec3(.75,.62,.3),.45);
   // Light from behind soaks through the blade.
   float back=max(0.,-dot(N,L))*(is>.5?.4:1.);
   c=hue*fall+hue*hue*key*1.5*back+mirror*(fresnel*.6+.02)+key*shine*.3;
  }else if(kind<3.5){
   vec3 hue=is>3.5?vec3(.012):is>2.5?vec3(.95,.42,.04):is>1.5?vec3(.06,.065,.08):is>.5?vec3(.93,.93,.9):mix(vec3(.86,.88,.9),vec3(.5,.55,.62),smoothstep(.0,.5,N.z));
   if(is<2.5)hue*=.82+.3*texture(grain,vec2(p.x*.5,p.y*2.4)).r+.1*smoothstep(-.4,.4,p.x);
   // Thin feathers glow against the lamp.
   c=hue*fall+hue*key*.4*max(0.,-dot(N,L))*(is<.5||is==2.?1.:.2)+mirror*fresnel*.4;
   if(is>3.5)c+=vec3(2.)*smoothstep(.75,.95,dot(n,normalize(l-d)));
  }else if(kind>5.5){
   // Foil on the drum, a flag or cells of deep blue on the wings, and a lamp
   // in step with the beeps.
   float net=abs(fract(p.x*7.5)-.5);
   vec3 cells=fract(own*5.)<.6?banner(floor(fract(own*3.)*${schemes.length}.),vec2(.5+.5*p.y/.95,.5+p.x*2.),1.5):vec3(.03,.09,.36);
   vec3 hue=is==0.?vec3(.95,.62,.22)*(.8+.5*worn.g):is==1.?cells*(1.-.5*smoothstep(.38,.5,net)):is==5.?vec3(.9,.9,.93):vec3(.62,.66,.74);
   c=hue*fall*(is==0.?.7:1.)+mirror*(is==0.?hue*1.1:is==1.?vec3(.16+fresnel):vec3(.25+fresnel*.5))+key*shine*(is==1.?1.6:.8);
   if(is==7.){c=warm()*(.35+.3*facing);glow1+=warm()*2.6*beeping();}
   glow1+=warm()*beeping()*.5*exp(-14.*length(p-vec3(-.2,0.,.49)));
  }else if(kind<4.5){
   vec3 paint1=livery(),hue=vec3(.86,.88,.92);
   float seam=smoothstep(.012,.0,abs(fract(p.x*4.)-.5)/4.);
   if(is==1.){
    if(p.x<-.45+.35*p.z)hue=paint1;
    else if(abs(p.z+.002)<.013||p.z<-.075)hue=paint1;
    float pane=smoothstep(.022,.014,abs(p.z-.045))*step(abs(p.x-.12),.62)*smoothstep(.34,.24,abs(fract(p.x*15.)-.5));
    float front=step(.82,p.x)*step(p.x,.91)*step(.018,p.z)*step(.007,abs(p.y));
    hue=mix(hue,vec3(.02,.03,.05),max(pane,front));
    glow1+=vec3(1.,.72,.35)*pane*night*1.3;
   }
   if(is==3.)hue=mix(paint1,vec3(.9),smoothstep(.04,.03,length(p.xz-vec2(-.83,.27))));
   if(is==2.)hue=mix(vec3(.7,.72,.76),paint1,step(p.x,-.02));
   if(is==5.)hue=vec3(.05,.055,.07);
   if(is==0.)hue*=1.-.35*seam;
   c=hue*(1.-.18*smoothstep(.5,.8,worn.r))*fall+mirror*(fresnel+.07)+key*shine*1.6;
  }else{
   vec3 tone1=hue1();
   if(is==1.)c=tone1*vec3(.55,.62,.55)*fall+tone1*(.1+.5*pow(1.-facing,2.));
   else if(is==4.)c=vec3(.01)+mirror*.25+vec3(2.)*smoothstep(.8,.95,dot(n,normalize(l-d)));
   else if(is==7.){
    float n1=floor((atan(p.y,p.x)+.3*odd.y)*1.9099),beat=pow(max(0.,sin(n1*.5236+odd.y*4.)),4.);
    glow1=mix(tone1,vec3(1.),.25+.4*beat)*(.35+2.6*beat);c=tone1*fall*.6+mirror*.3;
   }else if(is==8.)c=vec3(.12)*fall+tone1*(.8+.5*sin(odd.y*6.))*smoothstep(-.2,-.29,p.z);
   else{
    // Brushed metal, stained by heat towards the rim.
    float brushed=texture(grain,vec2(length(p.xy)*1.6,atan(p.y,p.x)*.05)).r;
    float r1=length(p.xy),groove=smoothstep(.012,0.,abs(r1-.86))+smoothstep(.012,0.,abs(r1-.62));
    vec3 metal=mix(vec3(.5,.55,.64),vec3(.6,.44,.72),smoothstep(.4,.95,r1))*(is==6.?1.25:(.62+.5*brushed)*(r1<.62?.72:1.)*(1.-.6*groove));
    c=metal*(fall*.42+mirror*(.8+.6*fresnel)+key*pow(max(0.,dot(out1,L)),14.)*.6*shade1);
    // The lamps shine on the hull beside them.
    glow1=tone1*.28*exp(-9.*abs(length(p.xy)-.74))*(.35+night);
   }
  }
  c=c*cover+glow1*cover;float a=cover;
  if(glass>0.){
   vec3 m=normalize(o+d*on-dome),M=B*m,back=reflect(ahead,M);
   float side=max(0.,dot(M,E)),edge1=.05+.95*pow(1.-side,2.),pane=smoothstep(.07,.03,abs(side-.62))*smoothstep(.35,.75,dot(normalize(M.xy+1e-4),normalize(vec2(-.8,.6))));
   c=c*(1.-.25*edge1*glass)+glass*(sky(back,.03)*(edge1*1.1+.04)+hue1()*.1*edge1+(near+key*.35+.12)*(1.1*smoothstep(.5,.12,side)+.8*pane)+key*pow(max(0.,dot(back,L)),240.)*4.);
   a=max(a,glass*min(1.,.12+.7*edge1+.5*pane));
  }
  // The lights of a plane: red to port, green to starboard, white behind.
  if(kind>3.5&&kind<4.5){
   #define LAMP(q) lantern(dot(o+d*dot(q-o,d)-q,o+d*dot(q-o,d)-q))
   vec3 port=vec3(-.34,-.99,.12),star=vec3(-.34,.99,.12),stern=vec3(-1.,0.,.1);
   c+=(vec3(1.,.05,.03)*LAMP(port)+vec3(.04,1.,.2)*LAMP(star))*(.8+1.4*night)+vec3(1.6)*LAMP(stern)*pow(max(0.,sin(odd.y*5.)),24.)*(1.+2.*night);
  }
  if(kind>5.5){
   vec3 tip1=vec3(-.2,0.,.49)-o;
   c+=warm()*beeping()*.5*lantern(dot(tip1-d*dot(tip1,d),tip1-d*dot(tip1,d)));
  }
  color=vec4(c,a)*left;
 }`,common+`
 uniform vec4 flight[8],bearing[8],quirk[8];
 uniform int mode;
 out vec2 uv;
 flat out vec4 what,odd;
 flat out vec3 over,eye1;
 flat out mat3 B;
 flat out int part;
 // Its top leans up the picture. Flat things face the eye.
 vec3 lean(vec3 v){return what.x<.5||what.x>1.5&&what.x<2.5?vec3(v.x,.98*v.y-.2*v.z,.2*v.y+.98*v.z):vec3(v.x,.8*v.y-.6*v.z,.6*v.y+.8*v.z);}
 void main(){
  int i=gl_InstanceID&7;part=mode==0?gl_InstanceID>>3:2;
  vec4 b=flight[i];what=bearing[i];odd=quirk[i];over=b.xyz;
  bool held=what.x>7.5;what.x=mod(what.x,8.);
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);
  if(b.w<=0.||held!=(mode==1)||part==1&&(what.x<3.5||what.x>5.5)){gl_Position=vec4(2.);return;}
  float c=cos(what.y),s=sin(what.y),cp=cos(what.w),sp=sin(what.w),cr=cos(odd.w),sr=sin(odd.w);
  vec3 X=vec3(c,s,0.),Y=vec3(-s,c,0.),Z=vec3(0.,0.,1.),X1=X*cp+Z*sp,Z1=Z*cp-X*sp;
  B=mat3(lean(X1),lean(Y*cr+Z1*sr),lean(Z1*cr-Y*sr));
  if(mode==1){
   uv=(q*2.-1.)*1.3;
   gl_Position=vec4((float(i)+q.x)/4.-1.,q.y*2.-1.,0.,1.);
   return;
  }
  vec2 way=vec2(c,s);float high=b.z;
  uv=mix(vec2(-1.35),vec2(1.35),q);
  if(part==2)way=vec2(1.,0.);
  if(part==1){
   if(what.x>4.5){way=vec2(1.,0.);uv=mix(vec2(-1.,0.),vec2(1.,2.1),q);}
   else uv=mix(vec2(-7.6,-1.),vec2(-.2,1.),q);
  }
  vec2 p=b.xy+b.w*(uv.x*way+uv.y*vec2(-way.y,way.x));
  if(part==0){p+=-SUN.xy/max(.35,SUN.z)*min(b.z,.5)*.5;high=0.;}
  eye1=(vec3(0.,camera.yz)/camera.w-b.xyz)/b.w;
  gl_Position=vec4(project(vec3(p,high)),0.,1.);
 }`);
 return {flights}
}
