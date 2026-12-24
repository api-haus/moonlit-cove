// What flies by: a snowflake, a raindrop, a leaf, a bird, a plane, a saucer.
// Each is there only while its own size suits the width of the picture, so one
// gives way to the next as it widens. They strike the pieces and are thrown
// off. A slime takes them in, and there they crumble away.
// from, to: the zoom where it is seen. size: half its length on the picture.
const flying=[
 {from:-1,to:2.4,size:.062,pace:.1},{from:.5,to:3.8,size:.06,pace:.5},{from:2.2,to:6.6,size:.1,pace:.17},
 {from:5,to:10.4,size:.12,pace:.27},{from:8.6,to:15.4,size:.125,pace:.3},{from:13.4,to:30,size:.13,pace:.2}];
const flySlots=8,flyCell=96;
function createFlights(){
 const at=new Float32Array(4*flySlots),bearing=new Float32Array(4*flySlots),quirk=new Float32Array(4*flySlots);
 const all=Array.from({length:flySlots},(_,i)=>({kind:-1,wait:1.5+2.6*i,own:0}));
 const fits=(kind,zoom)=>{const {from,to}=flying[kind],ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};return ease((zoom-from)/.7)*ease((to-zoom)/.7)};
 function launch(f,zoom,[sx,sy]){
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
   f.vx=way*flying[kind].pace*Math.cos(tilt);f.vy=flying[kind].pace*Math.sin(tilt)
  }
  f.turn=Math.atan2(f.vy,f.vx)
 }
 const free=f=>{f.kind=-1;f.wait=2+9*Math.random()};
 // meals: two rows for the slimes, of what each holds. strike: tells the bowl.
 function step(zoom,often,{sphere,ids,pieces,course,meals,laid},scope,dt,strike){
  meals.fill(0);laid.fill(0);
  let held=0;
  all.forEach((f,n)=>{
   if(f.kind<0){if(often&&dt&&(f.wait-=dt*often)<0)launch(f,zoom,scope);if(f.kind<0){at[4*n+3]=0;return}}
   const {size,pace}=flying[f.kind],shown=fits(f.kind,zoom),k=f.kind,own=6.28*f.own;
   f.age+=dt;f.beat+=dt*(1+.2*f.own);f.hit-=dt;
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
      const want=Math.atan2(f.vy,f.vx),v=Math.hypot(f.vx,f.vy)||1,go=v+(pace-v)*Math.min(1,.9*dt),bend=k===3?.35*Math.sin(.5*f.age+own):k===5?1.1*Math.sin(.9*f.age+own):0;
      f.vx=go*Math.cos(want+bend*dt);f.vy=go*Math.sin(want+bend*dt);
      f.vh+=dt*(1.6*((k===5?.24:.3)+.05*Math.sin(1.1*f.age+own)-f.h)-1.4*f.vh)
     }
     f.x+=f.vx*dt;f.y+=f.vy*dt;f.h+=f.vh*dt;
     // Its nose follows its way, once it has stopped spinning.
     f.spin*=Math.exp(-1.5*dt);f.turn+=f.spin*dt;
     const lag=(k===0?0:Math.atan2(f.vy,f.vx))-f.turn;
     if(k===0||k===2)f.turn+=dt*(k?.9:.35)*(f.own-.5);
     else if(k!==5)f.turn+=Math.atan2(Math.sin(lag),Math.cos(lag))*Math.min(1,dt*(k===1?30:3)/(1+Math.abs(f.spin)));
     for(let i=0;i<pieces.length&&f.hit<=0;i++){
      const [x,y,z,r]=sphere.subarray(4*i,4*i+4),dx=f.x-x,dy=f.y-y,d=Math.hypot(dx,dy)||1e-3,soft=pieces[i].kind===slimeKind;
      if(d>r+.45*half||f.h>z+r*(soft?1.5:1.05))continue;
      const nx=dx/d,ny=dy/d,into=-(f.vx*nx+f.vy*ny),push=[.02,.07,.05,.3,.45,.45][k];
      f.hit=.35;
      strike?.(ids[i],push*(f.vx||0)/pace,push*(f.vy||0)/pace,soft&&!meals[4*i+3]&&!all.some(o=>o!==f&&o.kind>=0&&o.in===ids[i]));
      if(soft&&!all.some(o=>o!==f&&o.kind>=0&&o.in===ids[i])){f.in=ids[i];f.age=0;f.dx=dx/r;f.dy=Math.max(.2,Math.min(1.5,.8-dy/r));break}
      if(k===0){f.on=ids[i];f.dx=dx*.8;f.dy=dy*.8;f.dh=Math.max(.2*r,f.h-z);f.age=0;break}
      if(k===1){f.lies=true;f.burst=.01;break}
      // Off it goes again, spinning.
      f.vx+=1.7*Math.max(0,into)*nx+.1*nx+.5*course[4*i+2];f.vy+=1.7*Math.max(0,into)*ny+.1*ny+.5*course[4*i+3];
      f.vh=k===2?.22:.3;f.spin+=(f.own<.5?-1:1)*[0,0,5,9,7,0][k];f.x=x+nx*(r+.5*half)
     }
     if(f.in===null&&k<3&&f.h<.01&&f.on===null){f.lies=true;f.h=.01;f.age=0;if(k===1)f.burst=.01}
    }
    // What fell melts, splashes, or floats a while and sinks.
    if(f.burst){f.burst+=dt/.55;if(f.burst>=1){free(f);at[4*n+3]=0;return}}
    if(f.on!==null||f.lies&&k!==1)f.gone+=dt/(k===2?9:f.on===null?1.6:6);
    if(f.gone>=1||Math.abs(f.x)>scope[0]+.6||Math.abs(f.y)>scope[1]+.6||f.h>2){free(f);at[4*n+3]=0;return}
    at.set([f.x,f.y,Math.max(0,f.h),half],4*n)
   }
   bearing.set([k,f.turn,f.gone,host>=0?1:0],4*n);
   quirk.set([f.own,f.beat,f.burst||0,k===2?f.roll:k===5?.12*Math.sin(2*f.age):Math.max(-1,Math.min(1,f.spin*.1))],4*n)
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
 // mode: 0 in the air with its shadow, 1 into the larder for the slimes, 2 how
 // high it stands, for the clouds.
 const flights=()=>g.pass(common+lighting+crumbling+`
 uniform int mode;
 flat in vec4 what,odd;
 flat in vec3 over;
 flat in float shaded;
 float line1(vec2 p,vec2 a,vec2 c,float ra,float rc){vec2 v=p-a,w=c-a;float h=clamp(dot(v,w)/dot(w,w),0.,1.);return length(v-w*h)-mix(ra,rc,h);}
 // How far outside, how high its skin, and which part. x points ahead.
 vec3 form(vec2 p){
  float kind=what.x,y=abs(p.y);
  if(kind<.5){
   float a=atan(p.y,p.x),r=length(p);a=abs(mod(a+.5236,1.0472)-.5236);
   vec2 q=r*vec2(cos(a),sin(a));
   float d=line1(q,vec2(0.),vec2(.92,0.),.05,.03),plume=.2+.14*odd.x;
   d=min(d,line1(q,vec2(.3,0.),vec2(.3,0.)+plume*vec2(.5,.866),.035,.022));
   d=min(d,line1(q,vec2(.52,0.),vec2(.52,0.)+(.42-plume)*1.2*vec2(.5,.866),.035,.022));
   d=min(d,line1(q,vec2(.74,0.),vec2(.74,0.)+.13*vec2(.5,.866),.03,.02));
   d=min(d,abs(q.x-.17-.06*odd.x)-.03);
   return vec3(d,.12*sqrt(clamp(-d*22.,0.,1.)),0.);
  }
  if(kind<1.5){
   float d=line1(p,vec2(.32,0.),vec2(-.85,0.),.4,.03);
   return vec3(d,sqrt(max(0.,.16-pow(.4+min(d,0.),2.))),0.);
  }
  if(kind<2.5){
   float far=(p.x+.95)/1.75,bow=.09*sin(3.*p.x+odd.x*6.);p.y-=bow;y=abs(p.y)/max(.3,abs(cos(odd.w)));
   float wide=.46*pow(max(0.,sin(3.1416*clamp(far,0.,1.))),.8)*(1.15-.5*far),d=max(y-wide,abs(p.x+.075)-.875);
   float vein=abs(fract((p.x+.55*y)*5.)-.5)/5.;
   float stem=line1(p,vec2(.7,0.),vec2(1.1,.07),.03,.022);
   return vec3(min(d*.7,stem),.1+.12*(wide-y)*sign(p.y*odd.w)+.05*smoothstep(.0,.05,y)+.03*smoothstep(0.,.03,vein),stem<d*.7?2.:y<.022||vein<.008?1.:0.);
  }
  if(kind<3.5){
   // Wings beat, so they grow short and long again.
   float flap=sin(odd.y*8.)*smoothstep(-.3,.4,sin(odd.y*1.1)),reach=.98-.3*abs(flap);
   float s=y/reach,mid=.2+.2*sin(2.6*s)-.52*s*s,chord=.2*sqrt(max(0.,1.-s*s*.96))*(1.-.35*s);
   float wing=max(abs(p.x-mid)-chord,y-reach);
   float body1=(length(p/vec2(.56,.15))-1.)*.15,head=length(p-vec2(.56,0.))-.125,tail=max(abs(p.x+.6)-.2,y-.05-.3*(-.42-p.x));
   float beak=line1(p,vec2(.64,0.),vec2(.8,0.),.045,.012),trunk=min(min(body1,head),tail);
   if(beak<min(trunk,wing))return vec3(beak,.2,3.);
   float h=trunk<0.?.16+.14*sqrt(clamp(-trunk*9.,0.,1.)):.1+.1*sqrt(clamp(-wing*8.,0.,1.))+.22*flap*s;
   return vec3(min(trunk,wing),h,trunk<wing||trunk<0.?1.:s>.74?2.:0.);
  }
  if(kind<4.5){
   float hull=line1(p,vec2(-.82,0.),vec2(.8,0.),.05,.105),s=y/.96;
   float wing=max(abs(p.x-.2+.56*y)-.17*(1.-.66*s),y-.96),tail=max(abs(p.x+.7+.42*y)-.1*(1.-.8*y),y-.36);
   float jet=min(line1(vec2(p.x,y),vec2(-.02,.33),vec2(.2,.33),.045,.06),line1(vec2(p.x,y),vec2(-.18,.6),vec2(.02,.6),.035,.048));
   float fin=line1(p,vec2(-.9,0.),vec2(-.62,0.),.022,.014);
   if(fin<0.)return vec3(fin,.34,3.);
   if(hull<0.)return vec3(hull,.2+sqrt(max(0.,.011-pow(p.y,2.)))*1.6,1.);
   if(jet<0.)return vec3(jet,.1+.5*sqrt(max(0.,-jet*.09)),2.);
   return vec3(min(min(hull,jet),min(wing,tail)),.12+.03*sqrt(clamp(-min(wing,tail)*12.,0.,1.)),0.);
  }
  // Seen from a little to one side: a dish, its lit rim, and a dome.
  vec2 q=vec2(p.x,(p.y+.04)*1.5);float r=length(q),dome=length(vec2(p.x,(p.y+.2)*1.12))-.4;
  if(dome<0.)return vec3(dome,.42+sqrt(max(0.,.16-pow(dome+.4,2.))),1.);
  return vec3(min((r-.98)*.8,dome),.36*sqrt(max(0.,1.-r*r))+.06*smoothstep(.05,0.,abs(r-.6)),r>.68&&r<.88?2.:0.);
 }
 void main(){
  float kind=what.x,own=odd.x,far=length(uv);
  vec3 it=form(uv);
  float px=fwidth(uv.x)*1.2,cover=smoothstep(px,-px,it.x);
  if(shaded>.5){
   // A soft shadow, wider the higher it flies.
   float d=max(it.x,0.);
   color=vec4(0.,0.,0.,.38*exp(-d*d*(kind<.5?60.:26.))*smoothstep(1.5,1.,far)*crumble(uv,own,what.z)/(1.+2.5*over.z)*step(odd.z,0.));
   return;
  }
  if(mode==2){color=vec4(cover>.4?over.z+.3:-1.);return;}
  const vec2 e=vec2(.018,0.);
  vec3 n=normalize(vec3(it.y-form(uv+e).y,it.y-form(uv+e.yx).y,.022));
  float c1=cos(what.y),s1=sin(what.y);
  if(kind>4.5)c1=cos(odd.w),s1=sin(odd.w);
  // Turned the way it flies.
  n=normalize(vec3(c1*n.x-s1*n.y,s1*n.x+c1*n.y,n.z));
  vec3 key=lamp()*mix(1.7,.75,night),near=diffuse(over.xy),air=mix(vec3(.55,.68,.8),vec3(.07,.09,.26),night)*(.4+.6*skylight)+near*1.1;
  float lit=max(0.,.2+.8*dot(n,normalize(SUN))),shine=pow(max(0.,dot(reflect(vec3(0.,0.,-1.),n),normalize(SUN))),40.),edge1=pow(1.-n.z,2.);
  vec3 c,glow1=vec3(0);float a=cover;
  if(kind<.5){c=vec3(.75,.9,1.)*(lit*key*.8+air*.9)+shine*key*2.+edge1*air*.8;a*=.88;}
  else if(kind<1.5){
   float burst=odd.z;
   if(burst>0.){
    // A crown of droplets and a ring.
    float turn=atan(uv.y,uv.x),id=floor(turn*1.4324+.5),out1=(.25+.85*sqrt(burst))*(.8+.3*fract(sin(id*7.3+own*40.)*43.7));
    vec2 q=uv-out1*vec2(cos(id/1.4324),sin(id/1.4324));
    a=smoothstep(px,-px,length(q)-.11*(1.-burst))+.45*(1.-burst)*smoothstep(.07,0.,abs(far-1.1*sqrt(burst)));
    c=(vec3(.7,.95,1.)*(key*.7+air))*1.1;
   }else{
    c=diffuse(over.xy-n.xy*.12)*1.2+air*(.25+.9*edge1)*vec3(.7,.95,1.1)+shine*key*3.+key*.35*smoothstep(.4,.9,-dot(n.xy,normalize(SUN.xy)))*edge1*2.;
    a*=.45+.5*edge1+.4*shine;
   }
  }else if(kind<2.5){
   vec3 hue=own<.3?vec3(.75,.24,.04):own<.55?vec3(.85,.5,.05):own<.8?vec3(.2,.46,.08):vec3(.55,.08,.05);
   float mottled=texture(grain,uv*.4+own).g;
   c=hue*(.7+.7*mottled)*(it.z>.5?.62:1.)*(lit*key+air*.75)+hue*hue*key*.55*(1.-lit)+shine*key*.25;
  }else if(kind<3.5){
   vec3 hue=it.z>2.5?vec3(.95,.45,.05):it.z>1.5?vec3(.07,.075,.09):it.z>.5?vec3(.95):mix(vec3(.62,.66,.72),vec3(.9),smoothstep(.3,-.2,uv.x));
   if(length(vec2(uv.x-.6,abs(uv.y)-.085))<.022)hue=vec3(.01);
   c=hue*(lit*key+air*.8);
  }else if(kind<4.5){
   vec3 livery=own<.33?vec3(.02,.24,.55):own<.66?vec3(.75,.1,.06):vec3(.03,.42,.34),hue=vec3(.88,.9,.93);
   if(it.z>2.5||it.z>.5&&it.z<1.5&&uv.x<-.5)hue=livery;
   if(it.z>1.5&&it.z<2.5)hue=uv.x>.14||uv.x<.21&&abs(uv.y)>.5&&uv.x>-.03?vec3(.12):vec3(.6,.62,.66);
   if(it.z>.5&&it.z<1.5&&uv.x>.72&&uv.x<.8)hue=vec3(.02,.03,.05);
   c=hue*(lit*key+air*.85)+shine*key*.8;
   // Red to port, green to starboard, and a white one that flashes.
   vec2 tip=vec2(-.34,.94);
   glow1=(vec3(1.,.05,.03)*exp(-90.*dot(uv-tip*vec2(1.,-1.),uv-tip*vec2(1.,-1.)))+vec3(.04,1.,.2)*exp(-90.*dot(uv-tip,uv-tip)))*(1.+2.*night);
   glow1+=vec3(1.6)*exp(-60.*dot(uv+vec2(.9,0.),uv+vec2(.9,0.)))*pow(max(0.,sin(odd.y*5.)),24.)*(1.+2.*night);
   // Its breath freezes behind it in two lines, and spreads.
   float back=-uv.x-.25;
   if(back>0.&&mode==0){
    float wide=.045+.035*back,trail=exp(-pow((abs(uv.y)-.36*exp(-.12*back))/wide,2.))*smoothstep(0.,.5,back)*smoothstep(7.4,3.,back);
    trail*=.5*(.55+.9*texture(grain,over.xy*.5+vec2(uv.x*.06,uv.y*.12)).r);
    vec3 white1=(key*.55+air*.7);
    c=mix(white1,c,a);a=max(a,trail);
   }
  }else{
   float r=length(vec2(uv.x,(uv.y+.04)*1.5)),turn=atan((uv.y+.04)*1.5,uv.x);
   vec3 tone1=mix(vec3(.15,1.,.65),vec3(.55,.35,1.),smoothstep(.35,.65,own));
   c=vec3(.5,.54,.62)*(lit*key+air)*(.8+.2*smoothstep(.0,.03,abs(fract(turn*1.9099)-.5)))+shine*key*1.4+edge1*air*.5;
   if(it.z>.5&&it.z<1.5){
    // Someone is in.
    float who1=min(length((uv-vec2(0.,-.24))/vec2(1.,.8))-.13,length((uv-vec2(0.,-.06))/vec2(1.3,1.))-.1);
    vec2 eye=vec2(abs(uv.x)-.055,uv.y+.24);
    c=mix(tone1*.25+air*.25,tone1*.8*(.5+.5*lit)+.1,smoothstep(px,-px,who1));
    c=mix(c,vec3(.01),smoothstep(px,-px,length(eye*vec2(1.,.75)+eye.yx*vec2(.35,.0))-.036));
    c+=edge1*air*.7+shine*key*2.+tone1*.2*edge1;
   }
   if(it.z>1.5){
    float n1=turn*1.9099,lamp1=smoothstep(.34,.12,length(vec2(fract(n1)-.5,(r-.78)*5.)));
    glow1+=tone1*lamp1*(.5+2.2*pow(max(0.,sin(floor(n1)*.5236+odd.y*4.)),4.));
   }
   // A beam looks for something below.
   if(mode==0&&uv.y>0.){
    float wide=.28+.3*uv.y,beam1=smoothstep(wide,wide*.55,abs(uv.x))*smoothstep(2.1,.5,uv.y)*smoothstep(.1,.45,uv.y)*(1.-a);
    glow1+=tone1*beam1*(.12+.25*night)*(.8+.2*sin(uv.y*16.-odd.y*9.));
   }
   glow1+=tone1*.18*exp(-5.*max(0.,it.x))*(1.-a)*(.3+night);
  }
  float left=mode==1?1.:crumble(uv,own,what.z);
  color=vec4(c*a+glow1,a)*left;
 }`,common+`
 uniform vec4 flight[8],bearing[8],quirk[8];
 uniform int mode;
 out vec2 uv;
 flat out vec4 what,odd;
 flat out vec3 over;
 flat out float shaded;
 void main(){
  int i=gl_InstanceID;shaded=0.;
  if(mode==0){shaded=i<8?1.:0.;i&=7;}
  vec4 b=flight[i];what=bearing[i];odd=quirk[i];over=b.xyz;
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);
  bool held=what.w>.5;
  if(b.w<=0.||held!=(mode==1)){gl_Position=vec4(2.);return;}
  if(mode==1){
   uv=(q*2.-1.)*1.3;
   gl_Position=vec4((float(i)+q.x)/4.-1.,q.y*2.-1.,0.,1.);
   return;
  }
  uv=mix(vec2(what.x==4.&&shaded<.5?-7.6:-1.5,-1.5),vec2(1.5,what.x>4.5&&shaded<.5?2.1:1.5),q);
  // A saucer never turns, it only tips.
  float turn=what.x>4.5?odd.w:what.y;
  vec2 way=vec2(cos(turn),sin(turn)),p=b.xy+b.w*(uv.x*way+uv.y*vec2(-way.y,way.x));
  float high=b.z;
  if(shaded>.5){p+=-SUN.xy/max(.35,SUN.z)*min(b.z,.5)*.5;high=0.;}
  gl_Position=vec4(project(vec3(p,high)),0.,1.);
 }`);
 return {flights}
}
