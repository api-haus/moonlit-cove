// The 67 bird: a duckling close by, which grows with the zoom into a stout bird
// with hands, a grin and 67 in its eyes. Its pose is worked out here once a
// frame, on springs, and read by its picture, its fire and the light.
// How far it has grown up at a zoom, and how large it is then.
const birdGrown=zoom=>{const t=Math.max(0,Math.min(1,(zoom-1.2)/8.8));return t*t*(3-2*t)};
const birdSize=grown=>.4+.6*grown;
// What it does with itself, by the second. Whatever it leaves out goes to rest.
// l and r are its hands, in radii from its middle.
const birdRest={hx:0,hy:0,tilt:0,body:0,squash:1,yaw:0,nod:0,lx:-.86,ly:-.42,rx:.86,ry:-.42,open:.12,tongue:0,grin:.7,earL:.34,earR:.34,brow:0,lids:.12,step:0,fan:0,beam:0,arc:0,aura:.35,spread:.35,la:-1.9,ra:-1.24,bolt:0};
const swell1=(t,long,edge=.7)=>Math.max(0,Math.min(1,t/edge,(long-t)/edge));
const birdActs=[
 // Six, seven: the palms weighed against each other.
 {name:'weigh',long:5.6,pose(t){const s=Math.sin(6.2832*t/1.05);return {lx:-.8,rx:.8,ly:-.04+.24*s,ry:-.04-.24*s,la:1.9,ra:1.24,hx:.05*s,tilt:-.1*s,body:-.03*s,open:.34+.2*s*s,grin:1,brow:.5,aura:.6}}},
 // A hand behind an ear that grows to hear better.
 {name:'listen',long:4.6,pose(t){const s=Math.sin(2.1*t);return {rx:.86,ry:.62,ra:1.45,lx:-1.02,ly:-.2+.05*s,la:-2.6,earR:1,hx:.1,yaw:-.45,tilt:-.2+.05*s,open:.8+.15*s,tongue:.8,grin:1,brow:-.4,aura:.55,spread:.6}}},
 {name:'loll',long:4.4,pose(t){const s=Math.sin(2.6*t);return {hx:.13*s,yaw:.55*Math.sin(2.6*t+.6),hy:-.03,tilt:.24*s,body:.05*s,open:.8,tongue:1,grin:.9,lids:.45,brow:-.3,lx:-.95,rx:.95,ly:-.3+.1*s,ry:-.3-.1*s}}},
 {name:'foot to foot',long:5,pose(t){const s=Math.sin(3.6*t);return {step:s,yaw:.5*s,body:.12*s,hx:.09*s,tilt:-.12*s,squash:1+.03*Math.abs(s),lx:-.98,rx:.98,ly:-.1-.16*s,ry:-.1+.16*s,la:-2.7,ra:-.45,open:.5,tongue:.6,grin:1,fan:.8,spread:.7}}},
 // Wings up, and the eyes burn.
 {name:'raised',long:5.2,pose(t){const s=Math.sin(5*t);return {lx:-.86,rx:.86,ly:.78+.04*s,ry:.78-.04*s,la:1.75,ra:1.39,spread:1,squash:1.05,open:.5+.35*s,grin:.5,brow:1,lids:.05,beam:swell1(t-.5,4,1),aura:1,bolt:.5}}},
 {name:'arc',long:5.4,pose(t){const s=Math.sin(1.9*t);return {arc:Math.min(1,t/2.6)*swell1(t,5.4,1.2),lx:-1.04,rx:1.04,ly:-.02+.12*s,ry:-.02-.12*s,la:-2.9,ra:-.24,fan:1,spread:.9,body:.07*s,hx:.1*s,open:.65,tongue:.75,grin:1,brow:.8,aura:.9,bolt:.8}}},
 {name:'ears',long:4.2,pose(t){const s=Math.sin(1.5*t);return {earL:1.25+.1*s,earR:1.25-.1*s,open:.42,grin:-.25,brow:-1,lids:0,hy:.03,squash:1.03,aura:.5}}},
 // Closer, and nothing else.
 {name:'stare',long:3.4,pose(t){return {hy:-.05,squash:.97,open:0,grin:1.1,brow:1.1,lids:.42,aura:.8,beam:.0}}},
 {name:'gathered',long:4.6,pose(t){const s=Math.sin(9*t)*.012;return {lx:-.13+s,rx:.13+s,ly:-.06,ry:-.06,la:1.2,ra:1.94,hy:.05,nod:.5,open:.95,tongue:.3,grin:.4,lids:.6,brow:-.6,aura:1,bolt:1,spread:1}}}
];
const birdKeys=Object.keys(birdRest);
// How stiff each is: the head leads, the belly follows, and what hangs swings.
const birdStiff={hx:62,hy:62,tilt:55,yaw:44,nod:50,body:22,squash:30,lx:46,ly:46,rx:46,ry:46,earL:20,earR:20,fan:26,beam:14,arc:40,aura:7,bolt:10,step:60,tongue:26,open:80,lids:90};
const flock=new Map();
// Writes eight rows of four for one bird. See posed.
function birdPose(piece,clock,dt,grown,still){
 let it=flock.get(piece.id);
 if(!it||it.look!==piece.look){
  if(flock.size>200)flock.clear();
  flock.set(piece.id,it={look:piece.look,at:birdKeys.map(k=>birdRest[k]),speed:birdKeys.map(()=>0),hang:[0,0,0,0,0,0,0,0],act:null,since:0,rest:.6+(piece.look*.37)%2,out:new Float32Array(32)})
 }
 const roll=n=>{const v=Math.sin(piece.look*12.9898+clock*7.1+n*78.233)*43758.5453;return v-Math.floor(v)};
 it.since+=dt;
 if(it.act?it.since>it.act.long:it.since>it.rest){
  // Between two acts it hardly rests.
  it.act=it.act?null:birdActs[piece.act??Math.floor(roll(1)*birdActs.length)];
  it.since=0;it.rest=.5+2.2*roll(2);it.flip=roll(3)<.5
 }
 const s=piece.look,t=clock,drift=(a,b,c)=>Math.sin(a*t+s)*Math.sin(b*t+c*s);
 const want={...birdRest,...it.act?.pose(it.since)};
 // It never holds quite still, and never hurries.
 want.hx+=.035*drift(.9,.37,2);want.yaw+=.22*drift(.53,.29,2.7)+.7*want.hx;want.nod+=.1*drift(.61,.27,1.1);want.tilt+=.06*drift(.71,.43,3);want.body+=.02*drift(.6,.31,1.3);want.squash+=.012*Math.sin(1.7*t+s);want.ly+=.03*drift(1.1,.5,2.2);want.ry+=.03*drift(1.2,.47,1.4);want.brow+=.2*drift(.8,.33,1.9);
 if(it.flip&&it.act?.name==='listen'){
  want.yaw*=-1;[want.lx,want.rx,want.ly,want.ry,want.la,want.ra,want.earL,want.earR]=[-want.rx,-want.lx,want.ry,want.ly,Math.PI-want.ra,-Math.PI-want.la,want.earR,want.earL];want.hx*=-1;want.tilt*=-1
 }
 for(let step=0,h=dt/4;step<4&&dt;step++){
  birdKeys.forEach((k,i)=>{
   const stiff=birdStiff[k]??40;
   it.speed[i]+=(stiff*(want[k]-it.at[i])-1.25*Math.sqrt(stiff)*it.speed[i])*h;it.at[i]+=it.speed[i]*h
  });
  // Crest, tongue and chain trail behind the head and the belly.
  const head=it.at[0]-.6*it.at[2],body=it.at[3];
  for(const [n,to,stiff,slow] of [[0,head,48,3.2],[2,head,26,2.4],[4,body+.5*it.at[0],38,2.6]]){it.hang[n+1]+=(stiff*(to-it.hang[n])-slow*it.hang[n+1])*h;it.hang[n]+=it.hang[n+1]*h}
 }
 const p=Object.fromEntries(birdKeys.map((k,i)=>[k,it.at[i]])),head=p.hx-.6*p.tilt,blink=(t*.21+s*.37)%1>.972?1:0;
 it.p=p;
 it.out.set([0,0,p.hx,p.hy, p.lx,p.ly,p.rx,p.ry, Math.max(0,p.open),Math.max(0,p.tongue),3*(it.hang[2]-head),p.grin, Math.max(0,p.earL),Math.max(0,p.earR),p.brow,Math.max(p.lids,blink),
  4*(it.hang[0]-head),p.body,p.tilt,p.squash, p.step,Math.max(0,p.fan),Math.max(0,p.beam),Math.max(0,p.arc), grown,Math.max(0,p.aura)*grown,p.spread,Math.max(0,p.bolt)*grown, p.la,p.ra,2*(it.hang[4]-p.body-.5*p.hx),Math.round(200*p.yaw)+.5+.2*Math.max(-1,Math.min(1,p.nod))]);
 return it.out
}
// Where everything on it is, from the rows of its pose. v has y up, in radii.
const posed=`
 vec4 hand2,face2,ears2,bent2,step2,mood2,palm2;vec2 head2;float big2,duck2;vec2 yaw2,nod2;
 void posed(int i){
  vec4 a=texelFetch(pieces,ivec2(i,18),0);
  hand2=texelFetch(pieces,ivec2(i,19),0);face2=texelFetch(pieces,ivec2(i,20),0);ears2=texelFetch(pieces,ivec2(i,21),0);
  bent2=texelFetch(pieces,ivec2(i,22),0);step2=texelFetch(pieces,ivec2(i,23),0);mood2=texelFetch(pieces,ivec2(i,24),0);palm2=texelFetch(pieces,ivec2(i,25),0);
  big2=mood2.x;duck2=1.-big2;
  float w=palm2.w,y=floor(w)/200.*mix(.5,1.,big2),n=(fract(w)-.5)*5.;yaw2=vec2(sin(y),cos(y));nod2=vec2(sin(n),cos(n));
  head2=mix(vec2(.4*a.z,.3+.5*a.w),vec2(a.z,.58+a.w),big2);
 }
 float limbAt(vec2 p,vec2 a,vec2 c,float ra,float rc,out float h){vec2 v=p-a,w=c-a;h=clamp(dot(v,w)/dot(w,w),0.,1.);return length(v-w*h)-mix(ra,rc,h);}
 float limb(vec2 p,vec2 a,vec2 c,float ra,float rc){float h;return limbAt(p,a,c,ra,rc,h);}
 vec2 spun(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x+s*p.y,c*p.y-s*p.x);}
 // A ball pressed to half axes r. Below zero inside; leaves how it bulges.
 float ball2(vec2 p,vec2 r,out vec2 lean){vec2 q=p/r;float l=length(q);lean=q;return (l-1.)*min(r.x,r.y)*mix(1.,l/max(.001,length(q/r)*min(r.x,r.y)),step(1.,l));}
 float melt(float a,float c,float k,out float h){h=clamp(.5+.5*(c-a)/k,0.,1.);return mix(c,a,h)-k*h*(1.-h);}
 // Belly, chest and head as one.
 float trunk(vec2 v,out vec2 lean){
  vec2 n0,n1,n2;float h;
  float squash=bent2.w,wide=1./sqrt(squash);
  float d0=ball2(v-mix(vec2(0.,-.4),vec2(.6*bent2.y,-.3),big2),mix(vec2(.58,.42),vec2(.7*wide,.6*squash),big2),n0);
  float d1=ball2(v-mix(vec2(0.,-.06),vec2(.8*bent2.y+.25*head2.x,.16),big2),mix(vec2(.36,.34),vec2(.47,.42),big2),n1);
  float d2=ball2(spun(v-head2,bent2.z),mix(vec2(.47,.43),vec2(.43,.39),big2),n2);
  float d=melt(d0,d1,.22,h);lean=mix(n1,n0,h);
  d=melt(d2,d,.14,h);lean=mix(lean,spun(n2,-bent2.z),h);
  return d;
 }
 vec2 onHead(vec2 v){return spun(v-head2,bent2.z);}
 // The head is a globe that turns under its face: from what is seen of it to
 // where on the face that is, and back for a spot that stands out so far.
 vec2 globe(){return mix(vec2(.47,.43),vec2(.43,.39),big2);}
 vec2 faceOf(vec2 q){
  vec3 u=vec3(q/globe(),0.);u.z=sqrt(max(0.,1.-dot(u.xy,u.xy)));
  u.yz=vec2(nod2.y*u.y-nod2.x*u.z,nod2.x*u.y+nod2.y*u.z);
  u.xz=vec2(yaw2.y*u.x-yaw2.x*u.z,yaw2.x*u.x+yaw2.y*u.z);
  return u.xy*globe();
 }
 vec2 seenAt(vec2 f,float out1){
  vec3 u=vec3(f/globe(),0.);u.z=sqrt(max(0.,1.-dot(u.xy,u.xy)));u*=out1;
  u.xz=vec2(yaw2.y*u.x+yaw2.x*u.z,yaw2.y*u.z-yaw2.x*u.x);
  u.yz=vec2(nod2.y*u.y+nod2.x*u.z,nod2.y*u.z-nod2.x*u.y);
  return u.xy*globe();
 }
 vec2 shoulder(float side){return mix(vec2(side*.5,-.3),vec2(side*.52+.7*bent2.y,.1),big2);}
 vec2 elbow(vec2 from,vec2 to,float side){vec2 w=to-from;float far=length(w);return .5*(from+to)+vec2(w.y,-w.x)/max(.01,far)*side*sqrt(max(.004,.2-.25*far*far))*(to.y>.3?1.:.75);}
 vec2 wrist(float side){vec2 to=side<0.?hand2.xy:hand2.zw;return mix(vec2(side*.68,-.42),to,big2);}
 float arm(vec2 v,float side){
  vec2 a=shoulder(side),c=wrist(side),e=elbow(a,c,side);
  return min(limb(v,a,e,mix(.16,.17,big2),.14),limb(v,e,c,.14,mix(.05,.095,big2)));
 }
 float earFar(vec2 q,float side,out vec2 lean){
  float s=side<0.?ears2.x:ears2.y;
  vec2 r=vec2(.2,.25)*(.2+s)*big2+.001;
  return ball2(q-vec2(side*(.39+.62*r.x)*yaw2.y-.16*yaw2.x,.06+.35*r.y),r*vec2(1.-.45*max(0.,yaw2.x*side),1.),lean);
 }
 float plume(vec2 q){
  float sway=bent2.x,d=9.,wee=mix(.55,1.,big2),top=mix(.4,.35,big2);
  for(int i=0;i<3;i++){float k=float(i)-1.;vec2 a=vec2(.05*k,top),m=a+wee*vec2(.1*k-.12*sway,.13),e=m+wee*vec2(.1*k-.34*sway+.04,.13-.03*abs(k));d=min(d,min(limb(q,a,m,.05*wee,.075*wee),limb(q,m,e,.075*wee,.03*wee)));}
  return d;
 }
 // Its whole outline, for what burns along it.
 float figure(vec2 v){
  vec2 n;vec2 q=onHead(v);
  float d=min(trunk(v,n),plume(q));
  for(int i=0;i<2;i++){float side=float(2*i-1);d=min(d,min(arm(v,side),earFar(q,side,n)));d=min(d,length(v-wrist(side))-.17*big2);}
  return d;
 }
 vec2 eyeSeat(float side){return mix(vec2(side*.235,.03),vec2(side*.172,.09),big2);}
 vec2 eyeAt(float side){return head2+spun(seenAt(eyeSeat(side),1.),-bent2.z);}
 vec3 wheel(float t){return pow(.5+.5*cos(6.2832*(t+vec3(0.,.33,.67))),vec3(1.4));}
 float stroke1(vec2 p,vec2 a,vec2 c){return limb(p,a,c,0.,0.);}
 // Six and seven, one unit high. Below zero inside.
 float digits(vec2 p){
  vec2 a=p+vec2(.33,0.),c=p-vec2(.33,0.);
  float six=min(abs(length(a+vec2(0.,.19))-.2),stroke1(a,vec2(-.19,-.13),vec2(.09,.41)));
  float seven=min(stroke1(c,vec2(-.2,.4),vec2(.2,.4)),stroke1(c,vec2(.2,.4),vec2(-.04,-.4)));
  return min(six,seven)-.088;
 }
`;
function birdShaders(g,{common,surface,seen,stands,rough1,traced}){
 const birds1=()=>g.pass(surface+seen+rough1+posed+`
 // What is on top so far: its colour, the way it faces, its gloss and own light.
 vec3 tone2=vec3(0),glow2=vec3(0);vec4 face1=vec4(0,0,1,0);float cover2=0.,shade2=1.,px,own2;
 void lay(float d,vec3 hue,vec3 n,float gloss,vec3 glow,float over){
  if(d>.24)return;
  shade2*=1.-over*exp(-max(0.,d)*16.);
  float a=smoothstep(.7*px,-.7*px,d);
  if(a<=0.)return;
  tone2=mix(tone2,hue,a);glow2=mix(glow2,glow,a);face1=mix(face1,vec4(n,gloss),a);shade2=mix(shade2,1.,a);cover2=max(cover2,a);
 }
 vec3 bulge(vec2 lean){float l=min(.98,length(lean));lean*=l/max(.001,length(lean));return vec3(lean,sqrt(1.-l*l));}
 // Feathers laid like tiles, each to a ragged point: how light, which way it
 // leans, and a number of its own.
 float tipOf(float u,float h){return 1.+.3*h+.62*(1.-pow(abs(2.*u),1.5));}
 vec4 feathered(vec2 q,float crisp){
  q+=.22*(texture(grain,q*.045+own2).rg-.5);
  float row=floor(q.y);vec4 best=vec4(.6,0.,0.,.5);
  for(int i=0;i<3;i++){
   float j=row-2.+float(i),x=q.x+.5*mod(j,2.),id=floor(x),u=fract(x)-.5,t=q.y-j,h=iceChance(id+17.*j+own2,3.);
   // Strands run down it and fray its tip.
   float hair=texture(grain,vec2(u*.55+h*7.3,t*.035+h)).r-.5,edge=tipOf(u,h)+1.1*hair*crisp-t;
   if(edge>0.||i==2){
    float lit=.5+.42*smoothstep(.2,1.5,t)+.7*hair*crisp+.16*(h-.5);
    lit*=1.-.2*smoothstep(.05,.0,abs(u))*crisp;
    // Those above throw their shade on it.
    if(i>0){float x1=q.x+.5*mod(j-1.,2.),h1=iceChance(floor(x1)+17.*(j-1.)+own2,3.);lit*=1.-.6*exp(-3.2*max(0.,t+1.-tipOf(fract(x1)-.5,h1)));}
    best=vec4(lit,1.1*u+.8*hair*crisp,-.3+.55*smoothstep(.6,0.,edge),h);break;
   }
  }
  return best;
 }
 void main(){
  posed(bead);own2=wish.x;
  float lean1=candle.x;
  vec2 v=spun(vec2(at.x,-at.y),lean1),q=onHead(v),fq=faceOf(q),n2,n3;
  px=max(.002,fwidth(at.x)*1.1);
  float crisp=smoothstep(.02,.006,px),d,own=wish.x;
  vec2 lamp2=vec2(dot(SUN,U),-dot(SUN,V));
  vec3 E=cross(U,V),room=mix(vec3(.3,.36,.4),vec3(.05,.045,.16),night)*skylight;
  float dBody=trunk(v,n2);
  vec3 round1=bulge(n2),L=normalize(vec3(round1.x,v.y+.1,round1.z+.15)),base=hued(L);
  vec3 dark=base*base*.55,pale=mix(base,vec3(.95,.72,.48),.58),skin=mix(pale,vec3(1.,.55,.4),.45),horn=vec3(1.,.55,.045);
  vec4 cloud=texture(grain,v*.6+own*.17),fine=texture(grain,v*2.3+own*.31);

  // ---- Behind it: a tail that opens, and the ears.
  if(step2.y>.02){
   vec2 t=v-vec2(-.42+.5*bent2.y,-.12);float r=length(t),a=atan(t.x,t.y)+.75,many=9.,k=a*many/2.6,u=fract(k)-.5,far=.72*step2.y*(.9+.12*cos(6.2832*u));
   d=max(r-far,(abs(a)-1.45)*r);
   vec3 c=mix(base,pale,smoothstep(.3,.75,r))*(.55+.6*sqrt(max(0.,1.-3.2*u*u)))*(.8+.3*sin(60.*r+20.*abs(u)));
   lay(d,c,normalize(vec3(1.4*u,.3,1.)),.15,vec3(0),.0);
  }
  for(int i=0;i<2;i++){
   float side=float(2*i-1);d=earFar(q,side,n3);
   vec3 n=bulge(n3);float in1=length(n3-vec2(-.12*side,-.02));
   // A rim, a hollow, and the fold inside it.
   float hollow=smoothstep(.72,.52,in1),fold=smoothstep(.1,.02,abs(length(n3-vec2(-.05*side,-.18))-.36))*step(-.5,n3.x*side+.6*n3.y);
   vec3 c=mix(base,mix(skin,vec3(.8,.2,.2),.35)*mix(.6,1.,fold),hollow);
   n=normalize(mix(n,vec3(-n3*.9,1.),hollow));
   if(big2>.05)lay(d,c,n,.25,vec3(0),.0);
  }
  // ---- Feet, one of which may be off the ground.
  for(int i=0;i<2;i++){
   float side=float(2*i-1),up=max(0.,side*step2.x)*.2*big2,h;
   vec2 at2=mix(vec2(.2*side,-.8),vec2(.34*side+.5*bent2.y,-.93+up),big2),w=v-at2;
   d=limb(w,vec2(0.,.2),vec2(0.),.05,.05);
   for(int k=0;k<3;k++){float s1=float(k-1);d=min(d,limb(w,vec2(0.),vec2(.15*s1+.04*side,-.07+.03*abs(s1)),.05,.035));}
   lay(d*1.,horn*(.8+.25*fine.r),normalize(vec3(w*5.,1.)),.4,vec3(0),.3);
  }
  // ---- The trunk in its feathers.
  {
   float turn1=asin(clamp(round1.x,-1.,1.)),rows=mix(12.,10.5,big2);
   vec4 f=feathered(vec2(turn1*5.6,(.95-v.y-.25*round1.x*round1.x)*rows),crisp);
   float down=mix(.9,.0,smoothstep(.1,.5,big2)),belly=smoothstep(1.05,.55,length((v-vec2(.6*bent2.y,-.34))/vec2(.56,.52)))*(livery.x<0.&&livery.w<1.?1.:0.);
   // A duckling still wears down.
   float fluff1=.82+.36*texture(grain,vec2(turn1*.9,v.y*.8)+cloud.rg*.12).r;
   vec3 c=mix(base,pale,belly*mix(.55,.9,big2));
   // The neck runs through green and violet as it turns.
   float neck=smoothstep(.0,.13,v.y-.02)*smoothstep(.46,.3,v.y)*big2*(shade.a==4.?1.:.42);
   vec3 sheen=wheel(.34+.5*(v.y-.2)+.22*round1.x+.12*f.z+.05*sin(clock*.4))*vec3(.35,1.,.9);
   c=mix(c,c*.35+sheen*.55,neck);
   c*=mix(mix(.62,1.18,f.x*1.1)*1.12,fluff1,down);
   vec3 n=normalize(round1+(1.-down)*.5*vec3(f.yz*vec2(1.,.8),0.)+down*.5*vec3(cloud.rg-.5,0.));
   lay(dBody+.03*(fine.r-.5)+.03*(f.x-.7)*big2,c,n,.12+.5*neck,vec3(0),.0);
   // The head and the wings throw their shade on it.
   vec2 to=.24*lamp2;float over1=ball2(v-head2+to,vec2(.43,.39),n3);
   if(v.y<head2.y-.1)for(int i=0;i<2;i++)over1=min(over1,arm(v+.7*to,float(2*i-1)));
   shade2*=mix(.42,1.,smoothstep(-.1,.09,over1+2.*max(0.,v.y-head2.y+.34)));
   // Under the chin.
   shade2*=1.-.35*smoothstep(.0,.16,(.42-length((v-head2)/vec2(1.05,1.)))+.1)*smoothstep(head2.y-.1,head2.y-.36,v.y)*big2;
  }
  // ---- Crest.
  d=plume(q);
  {float e2=.006;vec2 n4=vec2(plume(q+vec2(e2,0.))-d,plume(q+vec2(0.,e2))-d)/e2;float in2=clamp(1.+d/.07,0.,1.),strand=texture(grain,vec2(atan(q.x,q.y-.12)*1.9+own,length(q)*.16)).r;
  lay(d+.02*(strand-.5),mix(dark,base,.35+.65*strand)*mix(.75,1.15,smoothstep(.4,.7,q.y)),normalize(vec3(n4*in2+.5*(strand-.5),sqrt(1.02-in2*in2))),.3,vec3(0),.15);}
  // ---- Eyes, which never leave whoever looks.
  float ink=mix(1.,.0,smoothstep(.25,.6,big2));
  for(int i=0;i<2;i++){
   float side=float(2*i-1);vec2 e=fq-eyeSeat(side);
   vec2 r=mix(vec2(.078,.105),vec2(.15,.145),big2);
   d=ball2(e,r,n3);
   if(d>.2)continue;
   vec3 n=bulge(n3);
   float shine=smoothstep(.36,.26,length(n3-vec2(.32,.42)))+smoothstep(.2,.12,length(n3+vec2(.34,.4)));
   vec3 c=mix(mix(vec3(.02,.09,.5),vec3(.1,.7,1.),smoothstep(.2,.95,length(n3))),vec3(.03,.012,.025),ink);
   float mark=digits((e+vec2(.12*(head2.x),0.))/.165),py=px/.165;
   float glyph=smoothstep(py,-py,mark)*(1.-ink),halo=exp(-max(0.,mark)*9.)*(1.-ink);
   vec3 light=(vec3(.75,.95,1.)*2.6*glyph+vec3(.03,.35,1.)*1.1*halo+vec3(.05,.45,1.)*.5*smoothstep(.55,1.,length(n3))*(1.-ink))*(.65+.5*mood2.y+step2.z);
   light+=ink*shine*vec3(1.5,1.4,1.2)*(.35+.65*skylight);
   // A ring of dark round it, as if painted.
   lay(d-.028*big2,dark*.7,round1,.1,vec3(0),.2);
   lay(d,c,n,1.,light,.0);
   // Lids come down aslant when it means it.
   float lid=(e.y-r.y*(1.-1.9*ears2.w)-(e.x*-side)*.5*max(0.,ears2.z)*big2);
   lay(max(d,-lid),mix(base*.75,dark,.3*big2),normalize(vec3(n3.x,.5,1.)),.15,vec3(0),.25);
   faced=max(faced,smoothstep(px,-px,d));
  }
  // ---- Beak, teeth and tongue, laid over the head.
  {
   vec2 m=fq-vec2(0.,-.1);m.x-=yaw2.x*.12*smoothstep(-.1,-.4,m.y);
   float open=face2.x,grin=face2.w,wide=mix(.2,.27+.07*max(0.,grin),big2);
   float x=m.x/wide,x2=min(1.,x*x),upper=mix(.02,.17,big2)*grin*x*x-.035*big2,gape=mix(.05,.44,big2)*open*sqrt(1.-x2)*(1.-.18*x2)+.008,mouthY=m.y-upper;
   float inside=max(max(mouthY,-mouthY-gape),(abs(x)-1.)*wide);
   // Lips of horn round it.
   float lip=mix(.05,.04,big2);
   lay(inside-lip,horn*(.82+.3*smoothstep(-.02,.03,-abs(mouthY+gape*.5)+gape*.5+lip)),normalize(vec3(x*.6,mouthY>-gape*.5?.5:-.35,.8)),.55,vec3(0),.3);
   lay(inside,vec3(.055,.008,.02)+vec3(.25,.02,.05)*smoothstep(.0,-.3,mouthY)*open,vec3(0.,.3,1.),.1,vec3(0),.0);
   faced=max(faced,smoothstep(px,-px,inside-lip));
   if(big2>.3&&inside<.03){
    // A row of teeth above, small ones below.
    float cell=.062,k=floor(m.x/cell),u=(fract(m.x/cell)-.5)*cell,long1=.062-.010*abs(k+.5)*.5;
    vec2 w=abs(vec2(u,mouthY+.5*long1))-vec2(.5*cell-.004,.5*long1)+.014;
    d=max(length(max(w,0.))+min(0.,max(w.x,w.y))-.014,inside);
    lay(d,vec3(.96,.93,.84),normalize(vec3(u*16.,.25,1.)),.9,vec3(0),.25);
    u=(fract(m.x/.05)-.5)*.05;w=abs(vec2(u,mouthY+gape-.012))-vec2(.021,.022)+.012;
    d=max(length(max(w,0.))+min(0.,max(w.x,w.y))-.012,inside);
    if(gape>.12)lay(d,vec3(.92,.88,.78),normalize(vec3(u*16.,.2,1.)),.8,vec3(0),.2);
   }
   float long2=face2.y*big2*mix(.35,.75,open);
   if(long2>.03){
    // Out over the lower lip, tip last to follow.
    vec2 t=m-vec2(0.,upper-.55*gape);float s1=clamp(-t.y/long2,-.2,1.),swing=clamp(face2.z,-1.,1.);
    float mid=swing*.42*s1*s1,half1=.095*(1.+.22*sin(3.1416*min(1.,s1*1.05)));
    vec2 tipAt=vec2(swing*.42,-long2);
    d=t.y<-long2?length(t-tipAt)-half1:max(abs(t.x-mid)-half1,t.y-.02);
    float u=(t.x-mid)/half1;
    vec3 c=mix(vec3(.95,.3,.42),vec3(.72,.12,.27),smoothstep(.22,.0,abs(u))*.8)*(.92+.2*fine.b);
    lay(d,c,normalize(vec3(u*.85+.8*smoothstep(.25,.0,abs(u))*sign(-u),-.2,.9)),.95,vec3(0),.35);
   }
   // The upper half of the beak, hooked and with a ridge; flat on a duckling.
   vec2 bk=q-seenAt(vec2(0.,-.06),mix(1.05,1.12,big2))+vec2(0.,mix(.02,-.03,big2));bk.x-=yaw2.x*.5*max(0.,.05-bk.y)*big2;bk.y+=nod2.x*.2*big2;
   float down=-bk.y,half2=mix(.19*sqrt(max(0.,1.-sq((bk.y+.0)/.062))),.155*smoothstep(-.115,.03,down)*(1.-smoothstep(.02,.185,down)*.97),big2);
   d=mix(ball2(bk,vec2(.185,.062),n3),max(abs(bk.x)-half2,max(-down-.11,down-.18))*.8,smoothstep(.2,.5,big2));
   float u=clamp(bk.x/max(.02,half2),-1.,1.);
   vec3 c=horn*mix(1.12,.72,smoothstep(.0,.2,down)*big2)*(.9+.2*fine.r);
   // Two nostrils.
   c=mix(c,vec3(.12,.03,.0),smoothstep(.018,.008,length((vec2(abs(bk.x),bk.y)-vec2(.04,mix(.02,.03,big2)))*vec2(1.,1.5))));
   lay(d-.012,c,normalize(vec3(u*1.1,.45-1.6*down*big2,.8)),.75,vec3(0),.4);
   faced=max(faced,smoothstep(px,-px,d-.012));
   // Cheeks of a duckling.
   float blush=smoothstep(1.,.3,length((vec2(abs(q.x),q.y)-vec2(.33,-.07))/vec2(.085,.055)))*duck2;
   tone2=mix(tone2,vec3(1.,.36,.4),.6*blush*step(d-.012,0.)+.6*blush*(1.-step(d-.012,0.)));
  }
  // ---- Brows, which float before it.
  if(big2>.2)for(int i=0;i<2;i++){
   float side=float(2*i-1),h;vec2 e=vec2((q.x-yaw2.x*.4)*side,q.y-nod2.x*.38)-vec2(0.,.03+.02*sin(clock*1.3+own));
   vec2 a=vec2(.045,.235-.075*ears2.z),c=vec2(.32,.25+.03*ears2.z);
   d=limbAt(e,a,c,.05,.018,h)-.02*sin(3.1416*h);
   vec2 drop1=vec2(.0,.035);lay(limb(e+drop1,a,c,.05,.018)-.0,tone2*.45,face1.xyz,.1,glow2*.3,.0);
   lay(d,dark*mix(.35,.8,fine.g),normalize(vec3(side*(h-.5),.5,1.)),.3,vec3(0),.1);
   faced=max(faced,.8*smoothstep(px,-px,d));
  }
  // ---- Wings used as arms, with hands where the feathers end.
  for(int i=0;i<2;i++){
   float side=float(2*i-1),h0,h1;vec2 a=shoulder(side),c=wrist(side),e=elbow(a,c,side);
   vec2 w=c-e;float far=length(w);w/=max(.01,far);
   // Flight feathers hang from the forearm, on the side away from the head.
   vec2 out1=vec2(w.y,-w.x)*side;float s1=dot(v-e,w)/max(.05,far),t1=dot(v-e,out1),many=mix(3.,5.,big2);
   float k=clamp(s1,-.35,1.05)*many+.35*t1*many,u=fract(k)-.5,long1=(mix(.14,.17+.34*mood2.z,big2))*(.62+.38*sqrt(max(0.,1.-4.*u*u)))*smoothstep(1.25,.7,s1)*smoothstep(-.75,.1,s1);
   d=max(t1-long1,max(-t1-.02,max(s1-1.02,-s1-.5)*far));
   float inner=smoothstep(.0,.3,t1);
   vec3 c1=mix(base,mix(base,pale,.6),inner*.8)*mix(1.,.5+.6*sqrt(max(0.,1.-3.4*u*u)),smoothstep(.2,.8,t1/max(.02,long1)))*(.8+.5*texture(grain,vec2(t1*1.1+2.*abs(u),floor(k)*.37+own+t1*.1)).r)*mix(.55,1.05,inner);
   lay(d,c1,normalize(vec3(1.3*u,.25,1.)),.18,vec3(0),.3);
   float d0=limbAt(v,a,e,mix(.16,.17,big2),.14,h0),d1=limbAt(v,e,c,.14,mix(.05,.095,big2),h1),hm;
   d=melt(d0,d1,.05,hm);
   vec2 along=normalize(mix(w,normalize(e-a),hm)),across=vec2(-along.y,along.x),from=mix(e+w*far*h1,a+(e-a)*h0,hm);
   float u1=dot(v-from,across)/.15,l1=dot(v-a,along)+hm*.0;
   vec4 f=feathered(vec2(u1*2.1+.5,(hm>.5?h0*length(e-a):length(e-a)+h1*far)*11.),crisp);
   lay(d+.02*(f.x-.7),base*mix(.5,1.18,f.x*1.1),normalize(vec3(across*u1*1.05+f.yz*.4,sqrt(max(.03,1.-u1*u1)))),.15,vec3(0),.45);
   if(big2>.15&&length(v-c)<.42){
    // A palm, four fingers and a thumb.
    float turn2=side<0.?palm2.x:palm2.y,size=big2*.98;vec2 g1=spun(v-c,turn2-1.5708)/size;
    g1.x*=side;
    vec2 n4;float dh=ball2(g1-vec2(0.,.07),vec2(.1,.115),n4),dt=9.,best=9.;vec2 fl=vec2(0);
    for(int k1=0;k1<4;k1++){
     float s2=float(k1)-1.5,hh;vec2 r0=vec2(.052*s2,.14),r1=r0+vec2(.035*s2*(1.+.4*sin(clock*1.1+own)),.15-.022*s2*s2);
     float df=limbAt(g1,r0,r1,.031,.026,hh);if(df<best){best=df;fl=(g1-mix(r0,r1,hh))/.03;}
    }
    float thumb=limb(g1,vec2(-.07,.03),vec2(-.165,.115),.035,.028);if(thumb<best){best=thumb;fl=(g1-vec2(-.12,.075))/.06;}
    float hm2;dh=melt(dh,best,.03,hm2);
    vec3 n=bulge(mix(fl,n4*.7,hm2)*.9);n.x*=side;n.xy=spun(n.xy,-(turn2-1.5708));
    vec3 c2=skin*(.92+.12*fine.r)*(1.-.25*smoothstep(.012,.0,abs(length(g1-vec2(.05,.02))-.09))*step(dh,-.02));
    lay(dh*size,c2,n,.35,vec3(0),.35);
   }
  }
  if(cover2<=0.){color=vec4(0);return;}
  // ---- Lit once, whatever is on top.
  vec3 n=normalize(face1.xyz),N=n.x*U-n.y*V+n.z*E;
  {float s=sin(-lean1),c=cos(lean1);vec2 r=vec2(c*n.x+s*n.y,c*n.y-s*n.x);N=r.x*U-r.y*V+n.z*E;}
  vec3 home=b.xyz+b.w*(at.x*U+at.y*V+.45*n.z*E);
  float edge=1.-clamp(n.z,0.,1.),facing=dot(N,SUN),gloss=face1.w;edge*=edge;
  // The lamp wraps round soft things and reddens where it leaves them.
  float lit=smoothstep(-.35,1.,facing),bleed=smoothstep(-.45,.0,facing)*smoothstep(.45,.05,facing);
  vec3 c=tone2*(fall1(N*B,N,home,room,shade2)*mix(.42,.62,night)+key.rgb*(lit*lit*mix(.62,1.25,night)+bleed*vec3(.3,.07,.03))*shade2+room*(.25+.3*n.y)*shade2);
  // What shines: a tight spot and a broad one, and the room at a slant.
  float half3=max(0.,dot(N,normalize(SUN+E)));
  c+=gloss*shade2*(key.rgb*(gloss*1.1*pow(half3,90.)+.22*pow(half3,12.))+(.10+.9*edge)*(.35*diffuse(home.xy+N.xy*b.w*1.2)+.25*room));
  // Its eyes light what is before them.
  for(int k=0;k<2;k++){vec3 to=vec3(eyeAt(float(2*k-1))-v,.3);float far=dot(to,to);c+=tone2*vec3(.05,.35,1.3)*big2*(.3+mood2.y)*max(0.,.2+dot(n,to)/sqrt(far))*.2/(.05+3.2*far)*shade2;}
  // A cold light from behind draws its shape, in the colours of its fire.
  vec3 back1=mix(vec3(.22,.3,1.25),wheel(atan(v.x,v.y-.1)/6.2832+.045*clock)*1.1,.45*mood2.y);
  c+=back1*edge*edge*(.5+.5*abs(n.x)+.3*n.y)*(.35+1.5*mood2.y)*mix(.35,1.,night)*(.35+.65*shade2)*(tone2+.12)*3.2;
  c+=tone2*edge*(.55*diffuse(b.xy+N.xy*b.w*1.5)+.3*room)*shade2+glow2;
  float cover=cover2;
  c=immersed(c,home,B,mix(-.5,-.78,big2),cover);
  outward1=N;color=shown(c,cover);
 }`,stands(.3,'texelFetch(pieces,ivec2(i1,24),0).x>.12?1.78:1.2'.replace('i1','bead')));
 // ---- Its fire. A colour that the cloud carries where there is one, and the
 // water's flow where not: one grid, fed by outline, eyes and beams together,
 // and read by the picture, the clouds and the light solver alike.
 const nests=`
 uniform vec4 nests[4];
 uniform vec2 spread;
 uniform int nested;
 // Where the eye sees the water behind a bird, in the bird's own radii.
 vec2 about(vec4 nest,vec2 seen1){return (seen1-nest.xy)/nest.zw*vec2(1.,1.);}
 `;
 const kindle=()=>g.pass(common+posed+nests+`
 uniform sampler2D blaze,vapor;
 uniform float beat,misty;
 void main(){
  vec2 p=(uv*2.-1.)*spread,e=2.*spread/vec2(textureSize(blaze,0));
  float out1=smoothstep(-.02,.1,wall(p));
  vec2 run=mix(fluid(p).rg*(1.-out1),texture(vapor,uv).rg,misty);
  // Hot air climbs the picture, and curls.
  const vec2 h=vec2(.02,0.);
  vec2 s=p*1.1+clock*vec2(.0,.09);
  run+=vec2(0.,-.85)+.03*vec2(texture(grain,s+h.yx).r-texture(grain,s-h.yx).r,texture(grain,s-h).r-texture(grain,s+h).r)/h.x*1.6;
  vec4 fire=texture(blaze,uv-run*beat/(2.*spread));
  fire*=exp(-beat*1.9);
  vec2 seen1=project(vec3(p,0.));
  for(int i=0;i<nested;i++){
   vec2 v=about(nests[i],seen1);
   if(dot(v,v)>9.)continue;
   posed(int(texelFetch(pieces,ivec2(i,31),0).x));
   if(mood2.y<.01)continue;
   float cell=max(e.x,e.y)/texelFetch(pieces,ivec2(i,31),0).y,wide=max(.045,.9*cell),d=figure(v),lick=texture(grain,v*.16+clock*vec2(.02,.055)+.3*float(i)).r;
   // All colours, once round it, slowly turning.
   vec3 hue=wheel(atan(v.x,v.y-.1)/6.2832+.045*clock);
   float feed=exp(-sq((d-.01)/wide))*smoothstep(.36,.62,lick+.12)*mood2.y;
   vec3 add=hue*feed;
   for(int k=0;k<2;k++){
    float side=float(2*k-1);vec2 w=v-eyeAt(side);
    float eye1=exp(-dot(w,w)/sq(max(.12,cell)))*1.7*mood2.y,beam=step2.z*exp(-sq((w.y+.06*side*w.x)/max(.05+.03*abs(w.x),cell)))*smoothstep(-.02,.12,w.x*side)*exp(-.35*abs(w.x));
    vec3 own1=wheel((side<0.?.36:.66)+.35*sin(clock*.5)*lick+.12*w.y);
    add+=own1*(eye1+1.2*beam);feed+=eye1+beam;
   }
   float a=1.-exp(-beat*9.*min(2.,feed));
   fire=mix(fire,vec4(add/max(feed,.001)*min(1.3,feed),min(1.3,feed)),a);
  }
  vec2 rim1=abs(uv*2.-1.);
  color=min(fire*smoothstep(1.,.94,max(rim1.x,rim1.y)),vec4(4.));
 }`);
 // The fire as it is seen: the grid's own colour, torn into tongues finer than
 // the grid by a pattern that climbs with them; and over it what is too thin
 // for any grid: beams, bolts and the ring.
 const flames=()=>g.pass(common+posed+nests+`
 uniform sampler2D blaze;
 flat in int which;
 float crackle(float t,float own){return (texture(grain,vec2(t*.11+own,own*3.1+clock*.013)).r-.5)*.55+(texture(grain,vec2(t*.47-own,own*1.7-clock*.021)).g-.5)*.2;}
 // A bolt from a along way: how near it passes, and it thins to its end.
 float bolt(vec2 v,vec2 a,vec2 way,float long1,float own){
  vec2 w=v-a;float t=dot(w,way),x=dot(w,vec2(-way.y,way.x))-crackle(t+own,own)*min(1.,t*2.);
  float on=smoothstep(.0,.03,t)*smoothstep(long1,long1*.55,t),thin=.008+.006*(1.-t/long1);
  return on*(thin*thin/(x*x+thin*thin*.6)+.05*exp(-abs(x)*13.));
 }
 void main(){
  vec4 nest=nests[which],id=texelFetch(pieces,ivec2(which,31),0);
  vec2 v=uv*3.,s=nest.xy+v*nest.zw,p=plane(s);
  posed(int(id.x));
  float d=figure(v),fade=smoothstep(3.,2.2,length(v)),px=fwidth(v.x);
  vec2 climb=v*vec2(1.6,.75)-vec2(0.,clock*.62);
  float n=texture(grain,climb*.34+id.x*.17).r*.65+texture(grain,climb*.85+.3).g*.35;
  vec4 fire=texture(blaze,.5+.5*(p+vec2(.05,.03)*(n-.5))/spread);
  float heat=smoothstep(n*.95-.18,n*.95+.32,fire.a*1.15);
  // Where two are close, the nearer one shows what burns.
  float mine=1.;for(int j=0;j<nested;j++)if(j!=which){vec2 w=about(nests[j],s);if(dot(w,w)<dot(v,v))mine=0.;}
  vec3 c=mine*fire.rgb*heat*(1.6+2.2*heat*heat)+mine*vec3(1.,.95,.9)*sq(sq(heat))*.35*fire.a;
  // It burns round the bird. Before it, only what comes from the eyes.
  float eyes=0.;for(int k=0;k<2;k++){vec2 w=v-eyeAt(float(2*k-1));eyes+=exp(-dot(w*vec2(1.,.8),w*vec2(1.,.8))*22.);}
  c*=mix(1.,.05+.6*min(1.,eyes),smoothstep(.03,-.05,d));
  for(int k=0;k<2;k++)c*=mix(1.,smoothstep(.1,.2,length(v-eyeAt(float(2*k-1)))),.86);
  // A thread of light on the outline itself, brighter where the fire is.
  c+=wheel(atan(v.x,v.y-.1)/6.2832+.045*clock)*exp(-sq((d-.012)/max(.012,1.2*px)))*(.5+2.*fire.a)*mood2.y*.7;
  vec3 cool=vec3(.16,.5,1.6);
  if(step2.z>.01)for(int k=0;k<2;k++){
   float side=float(2*k-1);vec2 w=v-eyeAt(side);float x=w.x*side,y=w.y+.06*side*w.x+.02*crackle(x*2.-clock*1.2,side+3.);
   if(x<0.)continue;
   float wide=.02+.035*x,core=exp(-sq(y/(.35*wide))),halo=exp(-sq(y/(1.5*wide))),run1=.75+.5*texture(grain,vec2(x*.5-clock*.6,.3*side+y)).r;
   c+=step2.z*smoothstep(0.,.05,x)*fade*run1*(core*vec3(1.3,1.8,2.2)+halo*mix(cool,wheel(x*.4-clock*.12),.6));
  }
  if(mood2.w>.01){
   float lit=0.;
   for(int k=0;k<4;k++){
    // Each swells, wanders and fades on its own, in a second and a half.
    float f=float(k),beat1=clock*.62+f*.27,turn1=floor(beat1),own=fract(sin(turn1*12.99+f*78.2)*437.58),on=sq(sin(3.1416*fract(beat1)));
    vec2 way=k<2?normalize(vec2(own*1.5-.75,-1.)):normalize(vec2(own*2.6-1.3,1.));
    vec2 from=k<2?head2+vec2(0.,-.28):head2+vec2(.25*(own-.5),.36);
    lit+=on*bolt(v,from,way,k<2?1.5:1.25,own+f);
   }
   c+=lit*mood2.w*vec3(.55,.75,1.9)*.8*fade;
  }
  if(step2.w>.01){
   vec2 w=v-vec2(0.,.02);float a=fract(atan(w.x,w.y)/6.2832+.75),r=length(w)-1.62-.05*crackle(a*9.,5.),on=smoothstep(step2.w,step2.w-.04,a)*smoothstep(0.,.05,a)*min(1.,3.*step2.w);
   float thread=abs(r+.09*crackle(a*22.,2.)*smoothstep(0.,.2,abs(sin(a*20.+clock*.5))));
   c+=on*(exp(-sq(r/.018))*vec3(1.3,1.6,2.2)+exp(-abs(r)*11.)*mix(cool,wheel(a+clock*.05),.65)*.6+.5*exp(-sq(thread/.008))*vec3(.8,1.,2.));
  }
  color=vec4(c*mix(.75,1.15,night),0.);
 }`,common+nests+`
 out vec2 uv;
 flat out int which;
 void main(){
  which=gl_InstanceID;uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  gl_Position=vec4(nests[which].xy+uv*3.*nests[which].zw,0.,1.);
 }`);
 return {birds1,kindle,flames}
}
