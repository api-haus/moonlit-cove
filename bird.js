// The 67 bird: a duckling close by, which grows with the zoom into a stout bird
// with hands, a grin and 67 in its eyes. Its pose is worked out here once a
// frame, on springs, and read by its picture, its fire and the light.
// How far it has grown up at a zoom, and how large it is then.
const birdGrown=zoom=>{const t=Math.max(0,Math.min(1,(zoom-1.2)/8.8));return t*t*(3-2*t)};
const birdSize=grown=>.4+.6*grown;
// What it does with itself, by the second. Whatever it leaves out goes to rest.
// l and r are its hands, in radii from its middle.
const birdRest={hx:0,hy:0,tilt:0,body:0,squash:1,yaw:0,nod:0,lx:-.86,ly:-.42,rx:.86,ry:-.42,open:.12,tongue:0,grin:.7,earL:0,earR:0,grip:.16,brow:0,lids:.12,step:0,fan:0,beam:0,arc:0,aura:.6,spread:.08,la:-1.9,ra:-1.24,bolt:0};
const swell1=(t,long,edge=.7)=>Math.max(0,Math.min(1,t/edge,(long-t)/edge));
// What grows by gestures: how many have been made, and how far into the next.
const beckon=t=>{const n=t/.95,f=n%1,a=Math.min(1,f*2.4);return [Math.floor(n)+a*a*(3-2*a),Math.sin(Math.PI*Math.min(1,f*1.6))]};
const birdActs=[
 // Six, seven: the palms weighed against each other.
 {name:'weigh',long:5.6,pose(t){const s=Math.sin(6.2832*t/1.05);return {lx:-.8,rx:.8,ly:-.04+.24*s,ry:-.04-.24*s,la:1.9,ra:1.24,hx:.05*s,tilt:-.1*s,body:-.03*s,open:.34+.2*s*s,grin:1,brow:.5,aura:.6}}},
 // A hand behind an ear that grows to hear better.
 {name:'listen',long:6.2,pose(t){const s=Math.sin(2.1*t),[n,f]=beckon(t);return {rx:1.08-.07*f,ry:.66+.05*f,ra:1.5+.16*f,grip:.12+.3*f,lx:-1.02,ly:-.2+.05*s,la:-2.6,earR:.3*n,hx:.1+.02*f,yaw:-.45,tilt:-.2-.05*f,open:.75+.2*f,tongue:.8,grin:1,brow:-.4+.3*f,aura:.55,spread:.4}}},
 {name:'loll',long:4.4,pose(t){const s=Math.sin(2.6*t);return {hx:.13*s,yaw:.55*Math.sin(2.6*t+.6),hy:-.03,tilt:.24*s,body:.05*s,open:.8,tongue:1,grin:.9,lids:.45,brow:-.3,lx:-.95,rx:.95,ly:-.3+.1*s,ry:-.3-.1*s}}},
 {name:'foot to foot',long:5,pose(t){const s=Math.sin(3.6*t);return {step:s,yaw:.5*s,body:.12*s,hx:.09*s,tilt:-.12*s,squash:1+.03*Math.abs(s),lx:-.98,rx:.98,ly:-.1-.16*s,ry:-.1+.16*s,la:-2.7,ra:-.45,open:.5,tongue:.6,grin:1,fan:.8,spread:.7}}},
 // Wings up, and the eyes burn.
 {name:'raised',long:5.2,pose(t){const s=Math.sin(5*t);return {lx:-.86,rx:.86,ly:.78+.04*s,ry:.78-.04*s,la:1.75,ra:1.39,grip:1,spread:.8,squash:1.05,open:.5+.35*s,grin:.5,brow:1,lids:.05,beam:swell1(t-.5,4,1),aura:1,bolt:.5}}},
 {name:'arc',long:5.4,pose(t){const s=Math.sin(1.9*t);return {arc:Math.min(1,t/2.6)*swell1(t,5.4,1.2),lx:-1.04,rx:1.04,ly:-.02+.12*s,ry:-.02-.12*s,la:-2.9,ra:-.24,fan:1,spread:.9,body:.07*s,hx:.1*s,open:.65,tongue:.75,grin:1,brow:.8,aura:.9,bolt:.8}}},
 {name:'ears',long:5.2,pose(t){const s=Math.sin(1.5*t),[n,f]=beckon(t);return {earL:.36*n,earR:.36*n,open:.42,grin:-.25,brow:-1-.2*f,lids:0,hy:.03+.03*f,yaw:.2*s,squash:1.03+.04*f,aura:.5}}},
 // Closer, and nothing else.
 {name:'stare',long:3.4,pose(t){return {hy:-.05,squash:.97,open:0,grin:1.1,brow:1.1,lids:.42,aura:.8,beam:.0}}},
 {name:'gathered',long:4.6,pose(t){const s=Math.sin(9*t)*.012;return {lx:-.2+s,rx:.2+s,ly:-.34,ry:-.34,la:1.32,ra:1.82,hy:.05,nod:.8,open:.95,tongue:.3,grin:.4,lids:.6,brow:-.6,aura:1,bolt:1,spread:.3}}}
];
// Wings open, eyes to the sky, and a ring of light about it.
const birdAscent={name:'ascend',long:1e9,pose(all){
 if(all<ascendsAt)return {squash:.98,open:.12,grin:1.2,brow:1.15,lids:.16,beam:1,aura:1,bolt:.6,yaw:.1*Math.sin(2*all),lx:-.9,rx:.9,ly:-.1,ry:-.1,grip:1};
 const t=all-ascendsAt,on=Math.min(1,t/2.4),s=Math.sin(1.4*t),left=1-dustOf(all);return {lx:-1.08,rx:1.08,ly:-.3+.62*on+.03*s,ry:-.3+.62*on-.03*s,la:2.7,ra:.44,fan:1,spread:1,nod:-.5*on,open:.28*on,grin:1,brow:-.5,lids:.3+.5*on,arc:on*left,aura:left,beam:0,squash:1+.05*on}}};
const birdKeys=Object.keys(birdRest);
// How stiff each is: the head leads, the belly follows, and what hangs swings.
const birdStiff={hx:62,hy:62,tilt:55,yaw:44,nod:50,body:22,squash:30,lx:46,ly:46,rx:46,ry:46,earL:58,earR:58,fan:26,beam:14,arc:40,aura:7,bolt:10,step:60,tongue:26,open:80,lids:90};
// No joint goes past its end: it slows down as it comes near.
const birdLimits={hx:.3,hy:.14,tilt:.5,body:.22,yaw:.95,nod:.95,brow:1.3,grin:1.25},eased=(v,most)=>most*Math.tanh(v/most);
const flock=new Map();
// Writes eight rows of four for one bird. See posed.
function birdPose(piece,clock,dt,grown,rising){
 let it=flock.get(piece.id);
 if(!it||it.look!==piece.look){
  if(flock.size>200)flock.clear();
  flock.set(piece.id,it={look:piece.look,at:birdKeys.map(k=>birdRest[k]),speed:birdKeys.map(()=>0),hang:[0,0,0,0,0,0,0,0],act:null,heard:[],since:0,rest:.6+(piece.look*.37)%2,out:new Float32Array(32)})
 }
 const roll=n=>{const v=Math.sin(piece.look*12.9898+clock*7.1+n*78.233)*43758.5453;return v-Math.floor(v)};
 it.since+=dt;
 if(rising&&it.act!==birdAscent){it.act=birdAscent;it.since=0;it.flip=false}
 if(!rising&&it.act===birdAscent)it.act=null;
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
 // What it begins to do is heard once: flap, crackle, beam, wave, tongue.
 [want.fan,want.bolt*grown,want.beam,want.arc,want.tongue].forEach((v,what)=>{
  if(v>.5&&!it.heard[what])send({bird:[piece.id,what,.35+.65*grown,0]});
  if(v>.5||v<.1)it.heard[what]=v>.5
 });
 for(let step=0,h=dt/4;step<4&&dt;step++){
  birdKeys.forEach((k,i)=>{
   const stiff=birdStiff[k]??40;
   const off=k==='la'||k==='ra'?Math.atan2(Math.sin(want[k]-it.at[i]),Math.cos(want[k]-it.at[i])):want[k]-it.at[i];
   it.speed[i]+=(stiff*off-1.25*Math.sqrt(stiff)*it.speed[i])*h;it.at[i]+=it.speed[i]*h
  });
  // Crest, tongue and chain trail behind the head and the belly.
  const head=it.at[0]-.6*it.at[2],body=it.at[3];
  for(const [n,to,stiff,slow] of [[0,head,48,3.2],[2,head,26,2.4],[4,body+.5*it.at[0],38,2.6]]){it.hang[n+1]+=(stiff*(to-it.hang[n])-slow*it.hang[n+1])*h;it.hang[n]+=it.hang[n+1]*h}
 }
 const p=Object.fromEntries(birdKeys.map((k,i)=>[k,birdLimits[k]?eased(it.at[i],birdLimits[k]):it.at[i]])),head=p.hx-.6*p.tilt,blink=(t*.21+s*.37)%1>.972?1:0;
 it.p=p;
 it.out.set([0,0,p.hx,p.hy, p.lx,p.ly,p.rx,p.ry, Math.max(0,p.open),Math.max(0,p.tongue),3*(it.hang[2]-head),p.grin, Math.max(0,p.earL),Math.max(0,p.earR),p.brow,Math.max(p.lids,blink),
  4*(it.hang[0]-head),p.body,p.tilt,p.squash, p.step,Math.max(0,p.fan),Math.max(0,p.beam),Math.max(0,p.arc), grown,Math.max(0,p.aura)*grown,Math.floor(63*Math.max(0,Math.min(1,p.grip)))+.99*Math.max(0,Math.min(1,p.spread)),Math.max(0,p.bolt)*grown, p.la,p.ra,2*(it.hang[4]-p.body-.5*p.hx),Math.round(200*p.yaw)+.5+.2*Math.max(-1,Math.min(1,p.nod))]);
 return it.out
}
// Where everything on it is, from the rows of its pose. v has y up, in radii.
const posed=`
 vec4 hand2,face2,ears2,bent2,step2,mood2,palm2;vec2 head2;float dust2,big2,duck2,lean2,swell2,grip2,gape,tongue1,wide2;vec2 yaw2,nod2;vec3 long2;
 vec2 spun(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x+s*p.y,c*p.y-s*p.x);}
 void posed(int i){
  vec4 a=texelFetch(pieces,ivec2(i,18),0);
  hand2=texelFetch(pieces,ivec2(i,19),0);face2=texelFetch(pieces,ivec2(i,20),0);ears2=texelFetch(pieces,ivec2(i,21),0);
  bent2=texelFetch(pieces,ivec2(i,22),0);step2=texelFetch(pieces,ivec2(i,23),0);mood2=texelFetch(pieces,ivec2(i,24),0);palm2=texelFetch(pieces,ivec2(i,25),0);
  grip2=floor(mood2.z)/63.;mood2.z=fract(mood2.z)/.99;
  lean2=a.x;dust2=a.y;big2=mood2.x;swell2=mix(1.,1.14,smoothstep(.3,1.,big2));duck2=1.-big2;
  float w=palm2.w,y=floor(w)/200.*mix(.5,1.,big2),n=(fract(w)-.5)*5.;yaw2=vec2(sin(y),cos(y));nod2=vec2(sin(n),cos(n));
  head2=mix(vec2(.4*a.z,.3+.5*a.w),vec2(a.z,.63+a.w),big2);
  // The jaw drops, the mouth widens with the grin, and the head stretches along.
  gape=.5*tanh(1.15*face2.x);tongue1=.56*tanh(1.2*face2.y)*smoothstep(.04,.2,gape);
  wide2=.3+.055*max(0.,face2.w)-.045*max(0.,-face2.w)-.05*gape;long2=vec3(1.-.09*gape,1.+.2*gape,1.-.06*gape);
 }
 // From the space of its face to the bird's own.
 vec3 outOf(vec3 h){
  h*=swell2*long2;
  h.xz=vec2(yaw2.y*h.x+yaw2.x*h.z,yaw2.y*h.z-yaw2.x*h.x);
  h.yz=vec2(nod2.y*h.y+nod2.x*h.z,nod2.y*h.z-nod2.x*h.y);
  h.xy=spun(h.xy,-bent2.z);
  return h+vec3(head2,.2);
 }
 // How a spot of the solid is seen, that stands leaning back a little.
 vec2 seenOf(vec3 p){return vec2(p.x,p.y*.993-p.z*.12);}
 float limbAt(vec2 p,vec2 a,vec2 c,float ra,float rc,out float h){vec2 v=p-a,w=c-a;h=clamp(dot(v,w)/dot(w,w),0.,1.);return length(v-w*h)-mix(ra,rc,h);}
 float limb(vec2 p,vec2 a,vec2 c,float ra,float rc){float h;return limbAt(p,a,c,ra,rc,h);}
 // A ball pressed to half axes r. Below zero inside; leaves how it bulges.
 float ball2(vec2 p,vec2 r,out vec2 lean){vec2 q=p/r;float l=length(q);lean=q;return (l-1.)*min(r.x,r.y)*mix(1.,l/max(.001,length(q/r)*min(r.x,r.y)),step(1.,l));}
 float melt(float a,float c,float k,out float h){h=clamp(.5+.5*(c-a)/k,0.,1.);return mix(c,a,h)-k*h*(1.-h);}
 // Belly, chest and head as one.
 float trunk(vec2 v,out vec2 lean){
  vec2 n0,n1,n2;float h;
  float squash=bent2.w,wide=1./sqrt(squash);
  float d0=ball2(v-mix(vec2(0.,-.4),vec2(.6*bent2.y,-.3),big2),mix(vec2(.58,.42),vec2(.74*wide,.6*squash),big2),n0);
  float d1=ball2(v-mix(vec2(0.,-.06),vec2(.8*bent2.y+.25*head2.x,.16),big2),mix(vec2(.36,.34),vec2(.47,.42),big2),n1);
  float d2=ball2(spun(v-head2,bent2.z)/swell2,mix(vec2(.47,.43),vec2(.4,.4),big2),n2)*swell2;
  float d=melt(d0,d1,.22,h);lean=mix(n1,n0,h);
  d=melt(d2,d,.14,h);lean=mix(lean,spun(n2,-bent2.z),h);
  return d;
 }
 vec2 onHead(vec2 v){return spun(v-head2,bent2.z)/swell2;}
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
 vec3 shoulder(float side){return mix(vec3(side*.4,-.28,.1),vec3(side*.47+.7*bent2.y,.12,-.02),big2);}
 // From the shoulder over an elbow, that always points out and back, to a
 // wrist that slides over the belly and the head instead of into them.
 void armOf(float side,out vec3 a,out vec3 e,out vec3 w,out vec3 pole){
  a=shoulder(side);
  w=vec3(mix(vec2(side*.6,-.4),side<0.?hand2.xy:hand2.zw,big2),mix(.12,.22,big2));
  vec2 u=(w.xy-vec2(.6*bent2.y,-.3))/vec2(.74,.72),v=(w.xy-head2)/vec2(.56,.6);
  float on1=max(.8*sqrt(max(0.,1.-dot(u,u))),big2*(.2+.66*sqrt(max(0.,1.-dot(v,v))))*step(dot(v,v),1.));
  w.z+=.5*(on1-w.z+sqrt(sq(on1-w.z)+.012))*step(.2,big2);
  vec3 d=w-a;float far=length(d),bone=max(mix(.2,.5,big2),.52*far);d/=far;
  pole=vec3(side*.85,-.6,-.35);pole=normalize(pole-d*dot(pole,d)+vec3(0.,0.,-.03));
  e=a+.5*far*d+pole*sqrt(max(.0009,bone*bone-.25*far*far));
 }
 // Which way a hand points. A wrist bends so far and no further.
 // Ears hinge where they meet the head, and turn towards whoever looks.
 const vec3 hinge=vec3(.35,.05,.03);
 float earWay(float side){return clamp(.35-side*asin(clamp(yaw2.x,-1.,1.)),-.25,1.2);}
 float palmAt(float side,vec3 e,vec3 w){
  vec3 fore=w-e;float along2=atan(fore.y,fore.x),off=(side<0.?palm2.x:palm2.y)-along2,free=mix(2.8,1.15,smoothstep(.2,.8,length(fore.xy)/length(fore)));
  return along2+free*tanh(atan(sin(off),cos(off))/free);
 }
 // Flight feathers hang from the forearm, and fold where they would be seen
 // edge on. How long they are, and at s along the arm.
 float fanOf(vec3 e,vec3 w,vec3 pole,out vec3 along,out vec3 out1){
  along=normalize(w-e);out1=normalize(pole-along*dot(pole,along));
  return (.1+.38*mood2.z)*smoothstep(.25,.7,length(out1.xy))*smoothstep(.3,.75,length(along.xy));
 }
 float vaneAt(float s){return smoothstep(1.1,.45,s)*smoothstep(-.4,.15,s);}
 vec2 wrist(float side){vec3 a,e,w,o;armOf(side,a,e,w,o);return w.xy;}
 float arm(vec2 v,float side){
  vec3 a,e,w,o;armOf(side,a,e,w,o);
  return min(limb(v,a.xy,e.xy,mix(.16,.17,big2),.14),limb(v,e.xy,w.xy,.14,mix(.05,.095,big2)));
 }
 float earFar(vec2 q,float side,out vec2 lean){
  float s=side<0.?ears2.x:ears2.y;
  vec2 r=vec2(.2,.26)*(.2+s)*big2+.001;
  return ball2(q-vec2(side*(.36+.8*r.x)*yaw2.y-.04*yaw2.x,.06+.4*r.y),r,lean);
 }
 float plume(vec2 q){
  float sway=bent2.x,d=9.,wee=mix(.55,1.,big2),top=mix(.4,.35,big2);
  for(int i=0;i<3;i++){float k=float(i)-1.;vec2 a=vec2(.05*k,top),m=a+wee*mix(vec2(.1*k-.12*sway,.13),vec2(.08*k-.12*sway,.12),big2),e=m+wee*mix(vec2(.1*k-.34*sway+.04,.13-.03*abs(k)),vec2(.07*k-.24*sway+.05,.1-.04*abs(k)),big2);d=min(d,min(limb(q,a,m,.05*wee,.075*wee),limb(q,m,e,.075*wee,.03*wee)));}
  return d;
 }
 // Its whole outline, for what burns along it.
 float figure(vec2 v){
  vec2 n;
  if(big2>.27){
   float d=trunk(v,n),sway=bent2.x;
   d=min(d,ball2(spun(v-seenOf(outOf(vec3(0.,-.17-.62*gape,.1))),bent2.z)/swell2,vec2(.33,.15+.36*gape)*long2.xy,n)*swell2);
   for(int i=0;i<3;i++){float f1=float(i)-1.;vec2 a=seenOf(outOf(vec3(.045*f1,.38,-.02*f1))),m=seenOf(outOf(vec3(.095*f1-.1*sway+.01,.5-.035*abs(f1),-.03))),c=seenOf(outOf(vec3(.14*f1-.28*sway+.06,.575-.06*abs(f1),-.08)));d=min(d,min(limb(v,a,m,.055,.075),limb(v,m,c,.075,.034)));}
   for(int i=0;i<2;i++){
    float side=float(2*i-1),s=i==0?ears2.x:ears2.y,long1;vec3 a,e,w,pole,along,out1;armOf(side,a,e,w,pole);long1=fanOf(e,w,pole,along,out1);
    // An ear is a dish, seen narrower as the head turns it away.
    vec3 r=vec3(.22,.29,.05)*s+.001,at3=vec3(cos(earWay(side)),sin(earWay(side)),0.),mid=vec3(side*(hinge.x+.155*s*at3.x),hinge.y+.05*s,hinge.z-.155*s*at3.y);
    vec2 o=seenOf(outOf(mid)),x=seenOf(outOf(mid+vec3(at3.x*r.x,0.,-at3.y*side*r.x)))-o,z=seenOf(outOf(mid+vec3(at3.y*side*r.z,0.,at3.x*r.z)))-o;
    d=min(d,ball2(spun(v-o,bent2.z),vec2(length(vec2(length(x),length(z))),r.y*swell2*long2.y),n));
    d=min(d,min(limb(v,seenOf(a),seenOf(e),.2,.17),limb(v,seenOf(e),seenOf(w),.17,.11)));
    float turn1=palmAt(side,e,w);vec2 way=vec2(cos(turn1),sin(turn1));d=min(d,limb(v,seenOf(w)-vec2(0.,.03*grip2),seenOf(w)-vec2(0.,.03*grip2)+(.27-.17*grip2)*way,.1,.13));
    vec2 A=seenOf(w-e),O=seenOf(out1),q=v-seenOf(e);float det=A.x*O.y-A.y*O.x;
    if(long1>.17&&abs(det)>.02){float s1=(q.x*O.y-q.y*O.x)/det,t=(A.x*q.y-A.y*q.x)/det;d=min(d,max(max(t-long1*vaneAt(s1),-t)*length(O),max(s1-1.,-s1-.3)*length(A)));}
   }
   return d;
  }
  vec2 q=onHead(v);
  float d=min(trunk(v,n),plume(q)*swell2);
  for(int i=0;i<2;i++){float side=float(2*i-1);d=min(d,min(arm(v,side),earFar(q,side,n)*swell2));d=min(d,length(v-wrist(side))-.17*big2);}
  return d;
 }
 vec2 eyeSeat(float side){return mix(vec2(side*.235,.03),vec2(side*.172,.09),big2);}
 vec2 eyeAt(float side){return big2>.27?outOf(vec3(side*.165,.1,.42)).xy:head2-vec2(0.,.05*big2)+swell2*spun(seenAt(eyeSeat(side),1.),-bent2.z);}
 // On some graphics a cosine falls a hair below minus one, and no power of that is a number.
 vec3 wheel(float t){return pow(max(vec3(0.),.5+.5*cos(6.2832*(t+vec3(0.,.33,.67)))),vec3(1.4));}
 float stroke1(vec2 p,vec2 a,vec2 c){return limb(p,a,c,0.,0.);}
 // Six and seven, one unit high. Below zero inside.
 float digits(vec2 p){
  vec2 a=p+vec2(.33,0.),c=p-vec2(.33,0.);
  float six=min(abs(length(a+vec2(0.,.19))-.2),stroke1(a,vec2(-.19,-.13),vec2(.09,.41)));
  float seven=min(stroke1(c,vec2(-.2,.4),vec2(.2,.4)),stroke1(c,vec2(.2,.4),vec2(-.04,-.4)));
  return min(six,seven)-.088;
 }
`;
const tiles=`
 float own2;
 // Feathers laid like tiles, each to a ragged point: how light, which way it
 // leans, and a number of its own.
 float tipOf(float u,float h){return 1.+.3*h+.62*(1.-pow(abs(2.*u),1.5));}
 vec4 feathered(vec2 q,float crisp){
  q+=1.7*(texture(grain,q*.021+own2).rg-.5)+.5*(texture(grain,q*.11-own2).gb-.5);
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
`;
function birdShaders(g,{common,surface,seen,stands,rough1,traced}){
 const birds1=()=>g.pass(surface+seen+rough1+posed+tiles+`
 // What is on top so far: its colour, the way it faces, its gloss and own light.
 vec3 tone2=vec3(0),glow2=vec3(0);vec4 face1=vec4(0,0,1,0);float cover2=0.,shade2=1.,px;
 void lay(float d,vec3 hue,vec3 n,float gloss,vec3 glow,float over){
  if(d>.24)return;
  shade2*=1.-over*exp(-max(0.,d)*16.);
  float a=smoothstep(.7*px,-.7*px,d);
  if(a<=0.)return;
  tone2=mix(tone2,hue,a);glow2=mix(glow2,glow,a);face1=mix(face1,vec4(n,gloss),a);shade2=mix(shade2,1.,a);cover2=max(cover2,a);
 }
 vec3 bulge(vec2 lean){float l=min(.98,length(lean));lean*=l/max(.001,length(lean));return vec3(lean,sqrt(1.-l*l));}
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
   float long2=face2.y*big2*mix(.24,.4,open);
   if(long2>.03){
    // Out over the lower lip, tip last to follow.
    vec2 t=m-vec2(0.,upper-.55*gape);float s1=clamp(-t.y/long2,-.2,1.),swing=clamp(face2.z,-1.,1.);
    float mid=swing*.2*s1*s1,half1=min(.72*wide,.17),end1=long2-.6*half1;
    // One wide, round end.
    d=t.y<-end1?length((t-vec2(mid,-end1))*vec2(1.,1.4))-half1:max(abs(t.x-mid)-half1,t.y-.02);
    float u=(t.x-mid)/half1;
    vec3 c=mix(vec3(.86,.17,.32),vec3(1.,.42,.5),smoothstep(.35,1.,abs(u)))*(1.-.22*exp(-sq(u/.1))*smoothstep(.95,.5,s1))*(.94+.12*fine.b);
    lay(d,c,normalize(vec3(-.5*u,-.2,.9)),.5,vec3(0),.3);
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
   float side=float(2*i-1),h0,h1;vec3 a3,e3,w3,o3;armOf(side,a3,e3,w3,o3);vec2 a=a3.xy,c=w3.xy,e=e3.xy;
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
 }`,stands(.3,'texelFetch(pieces,ivec2(i1,24),0).x>.34?0.:1.3'.replace('i1','bead')));
 // Grown up, it is one solid that the eye's ray is stepped into: sockets, jaw,
 // teeth and tongue have depth, and throw shade on each other.
 const titans=()=>g.pass(surface+seen+rough1+posed+tiles+`
 vec3 legA[2],legE[2],legW[2],pole2[2];mat2 palmTurn[2];float cave2=9.,fuzz=0.;vec2 lick2=vec2(0);
 // Into the space of its face: roll, nod, turn.
 vec3 toFace(vec3 q){
  q-=vec3(head2,.2);
  q.xy=spun(q.xy,bent2.z);
  q.yz=vec2(nod2.y*q.y-nod2.x*q.z,nod2.x*q.y+nod2.y*q.z);
  q.xz=vec2(yaw2.y*q.x-yaw2.x*q.z,yaw2.x*q.x+yaw2.y*q.z);
  return q/(swell2*long2);
 }
 float egg(vec3 p,vec3 r){float k=length(p/r);return (k-1.)*k/length(p/(r*r));}
 float sminOf(float a,float c,float k,out float h){h=clamp(.5+.5*(c-a)/k,0.,1.);return mix(c,a,h)-k*h*(1.-h);}
 vec2 nearer(vec2 a,vec2 c){return a.x<c.x?a:c;}
 // How the mouth runs: up at its corners in a grin.
 float smiled(vec3 h){return h.y+.115-(1.25*face2.w)*h.x*h.x;}
 vec2 headOf(vec3 h){
  float x=abs(h.x),k;vec3 m=vec3(x,h.yz);
  // Skull, cheeks pushed up by the grin, and a jaw that drops.
  float d=egg(h-vec3(0.,.03,0.),vec3(.41-.09*max(0.,h.y),.4,.4));
  d=smin(d,egg(m-vec3(.29,-.05+.07*face2.w,.17),vec3(.15,.14,.16)),.08);
  d=smin(d,egg(h-vec3(0.,-.17-.62*gape,.1+.06*gape),vec3(.33,.15+.36*gape,.31)),.1);
  // Sockets under a heavy brow.
  d=smin(d,rod(m,vec3(.03,.215-.05*ears2.z,.36),vec3(.3,.22+.03*ears2.z,.22),.06,.05),.07);
  vec3 e=m-vec3(.165,.1,.3);
  e.xy=spun(e.xy,.1);
  d=-smin(-d,egg(e,vec3(.158,.128,.15)),.03);
  // The hollow of the mouth.
  // The mouth is a half moon hung from its two corners, which both blades of the
  // beak share, so it can open and bend as it likes and never comes apart.
  float y1=smiled(h),wide=wide2,deep1=gape+.03;vec2 u2=vec2(x/wide,y1/deep1);float far2=length(u2),rim=(far2-1.)*max(far2,.05)/max(.05,length(u2/vec2(wide,deep1)));
  float hole=max(rim,y1-.02);
  float cave=max(hole,-.15-h.z);cave2=max(cave,h.z-.56);
  vec2 found=vec2(max(d,-cave2),1.);
  if(d<.2){
   if(cave<.06){
    float arch=h.z-.36+1.15*h.x*h.x+.1*gape*smoothstep(0.,-.4,y1),cell=.062,u=(fract(h.x/cell+.5)-.5)*cell;
    float up=block(vec3(u,y1+.03,arch),vec3(.47*cell,.05-.2*h.x*h.x+.006*sin(17.*floor(h.x/cell+.5)),.024),.016);
    // Those below stand round the rim, each upright on it.
    float turn2=atan(h.x/wide,-y1/deep1),each=.235,arc=length(vec2(wide*cos(turn2),deep1*sin(turn2)))*each;
    float low=block(vec3((fract(turn2/each)-.5)*arc,rim+.024,arch+.03),vec3(min(.46*arc,.5*arc-.002),.034*smoothstep(1.45,.9,abs(turn2)),.02),.012);
    float t=min(max(up,max(x-wide*.84,hole+.004)),gape>.12&&abs(turn2)<1.4?low:9.);
    found=nearer(found,vec2(t*.8,6.));
    found=nearer(found,vec2(max(max(hole-.04,x-wide-.03),max(h.z+.06+.25*y1,-.16-.25*y1-h.z)),5.));
   }
  }
  float skin1=d;
  // Eyes, and lids over them.
  float eye=egg(e,vec3(.15,.12,.125));
  found=nearer(found,vec2(eye,3.));
  float cut=e.y-(.13-.27*ears2.w)-.45*max(0.,ears2.z)*(x-.165)+.0;
  found=nearer(found,vec2(max(eye-.013,-cut)*.9,1.3));
  found=nearer(found,vec2(max(max(eye-.011,e.y+.082)*.9,-.2),1.3));
  // The beak is the edge of the mouth itself: two blades of horn that bend
  // round it with the grin and meet in its corners. The upper one starts between
  // the eyes, runs out along a sharp ridge and hooks down over the teeth.
  float W=wide+.05,far=clamp(1.-x/W,0.,1.),curve1=-.115+1.25*face2.w*x*x;
  if(h.z>-.05&&x<W+.1){
   vec3 m1=vec3(sqrt(x*x+.0003),h.y-.7*(curve1+.115)+.55*sq(max(0.,h.z-.4)),h.z)-vec3(0.,-.085,.76);
   // Its flanks fall in a little beside the ridge.
   float flank=dot(m1,vec3(.63,.665,.4))+.022*sin(3.1416*min(1.,x/.22)),under=dot(m1,vec3(.08,-.995,-.02));
   float blade=-smin(-flank,-under,.022)*.85;
   blade=max(blade,.2-h.z);
   blade=smin(blade,max(length(vec2(h.y-curve1-.008,skin1))-.014-.01*far,max(x-W,.19-h.z))*.8,.02);
   // The lower one, thinner, rides on the jaw.
   float thick=.032+.026*pow(far,.7)+.03*clamp(1.-x/.12,0.,1.)*far,s2=clamp(rim/thick,0.,1.);
   vec2 on2=vec2(abs(rim-.5*thick)-.5*thick,abs(skin1-.004)-.012-.075*s2*(1.-s2)*(.6+far));
   float blade2=max(length(max(on2+.008,0.))+min(max(on2.x+.008,on2.y+.008),0.)-.008,max(y1-.012,.17-h.z))*.75;
   found=nearer(found,vec2(min(blade,blade2),2.));
  }
  // The tongue: a wide, thin blade that bends out over the lip, a little hollow
  // along its middle, and ends in one round edge.
  if(tongue1>.03){
   float swing=clamp(face2.z+.45*sin(wish.x*7.),-1.,1.),lip2=-.115-gape;
   vec2 a=vec2(lip2+.1+.25*gape,.12),f=vec2(lip2-.44*tongue1,.6+.05*gape),c=2.*vec2(lip2+.075,.5+.05*gape)-.5*(a+f),b1=c-a,b2=a-2.*c+f,q=h.yz;
   // The nearest place on its bend.
   float s3=clamp(dot(q-a,f-a)/dot(f-a,f-a),0.,1.);
   for(int i=0;i<3;i++){vec2 off=a+s3*(2.*b1+s3*b2)-q,way=2.*(b1+s3*b2);s3=clamp(s3-dot(off,way)/(dot(way,way)+max(0.,2.*dot(off,b2))),0.,1.);}
   vec2 way=normalize(b1+s3*b2),off=q-a-s3*(2.*b1+s3*b2);
   float u=h.x-.3*swing*tongue1*s3*s3,up=dot(off,vec2(-way.y,way.x)),wide3=min(.8*wide,.2)*(.8+.2*smoothstep(0.,.6,s3));
   // From the middle on, its edge is half an ellipse.
   float round3=length(b1+.75*b2),past3=2.*(s3-.5)*round3+dot(off,way),edge3=past3>0.?(length(vec2(u/wide3,past3/round3))-1.)*wide3:abs(u)-wide3;
   // Its root stays in the mouth.
   edge3=max(edge3,-past3-round3);
   lick2=vec2(u/wide3,s3);
   up=up-1.3*u*u+.012*exp(-sq(u/.016))*smoothstep(.85,.5,s3);
   float t=length(max(vec2(edge3+.026,abs(up)-.006),0.))-.026;
   found=nearer(found,vec2(t*.7,7.));
  }
  // Brows that float before it, and the crest.
  float lift=.02+.012*sin(clock*1.3+wish.x);
  float brow=smin(rod(m,vec3(.04,.225-.075*ears2.z+lift,.4),vec3(.19,.275-.02*ears2.z+lift,.36),.032,.05),rod(m,vec3(.19,.275-.02*ears2.z+lift,.36),vec3(.345,.215+.05*ears2.z+lift,.22),.05,.01),.03);
  found=nearer(found,vec2(brow,4.));
  if(h.y>.25){
   float sway=bent2.x,c1=9.;
   for(int i=0;i<3;i++){float f1=float(i)-1.;vec3 a=vec3(.045*f1,.38,-.02*f1),b1=vec3(.095*f1-.1*sway+.01,.5-.035*abs(f1),-.03),c2=vec3(.14*f1-.28*sway+.06,.575-.06*abs(f1),-.08);c1=min(c1,smin(rod(h,a,b1,.05,.066),rod(h,b1,c2,.066,.03),.04));}
   found=nearer(found,vec2(c1,10.));
  }
  // An ear, that comes out of the side of the head as it grows: a rolled rim, a
  // fold inside it, a hollow, the flap before the hollow and a lobe.
  float s=h.x<0.?ears2.x:ears2.y;
  if(s>.03){
   vec3 w=(vec3(x,h.yz)-hinge)/s;float turn3=earWay(h.x<0.?-1.:1.),c3=cos(turn3),s3=sin(turn3);
   w=vec3(c3*w.x-s3*w.z-.14,w.y-.06,s3*w.x+c3*w.z);
   float in1=-smin(length(w.xy-vec2(.02,.08))-.2,length(w.xy-vec2(-.05,-.2))-.085,.2);
   if(in1>-.2&&abs(w.z)<.3){
    float lobe=smoothstep(-.2,-.1,w.y),front3=smoothstep(-.06,-.13,w.x)*smoothstep(.1,.02,w.y);
    float roll=exp(-sq((in1-.03)/.022))*lobe*(1.-front3),fold2=exp(-sq((in1-.103+.03*w.y)/.021))*lobe*smoothstep(-.13,-.04,w.x+.3*w.y);
    float bowl1=smoothstep(1.,.45,length((w.xy-vec2(-.035,-.015))/vec2(.095,.115))),flap=exp(-dot((w.xy-vec2(-.13,-.03))/.036,(w.xy-vec2(-.13,-.03))/.036)),knob=exp(-dot((w.xy-vec2(.0,-.135))/.034,(w.xy-vec2(.0,-.135))/.034));
    float high=.055*roll+.036*fold2-.09*bowl1+.05*flap+.03*knob+.25*w.x*w.x;
    float ear1=-smin(-max(w.z-high-.012,-w.z-.06+.25*w.x*w.x-.11*bowl1),in1,.03);
    found=nearer(found,vec2(ear1*s*.6,8.));
   }else found.x=min(found.x,max(-in1,abs(w.z)-.17)*s*.6);
  }
  return found;
 }
 vec2 handOf(vec3 p,int i){
  float side=float(2*i-1);vec3 q=p-legW[i];
  q.xy=palmTurn[i]*q.xy;q.x*=side;
  q/=1.3;
  float d=egg(q-vec3(0.,.075,0.),vec3(.105,.12,.055)),t1=.12+1.35*grip2,t2=.3+3.*grip2,t3=.4+4.3*grip2;
  for(int k=0;k<4;k++){
   float s=float(k)-1.5,lag=.05*sin(clock*1.1+wish.x+s),long1=1.-.09*s*s+.03*s,out2=.22*s*(1.-.8*grip2);
   vec3 a=vec3(.056*s,.15-.008*s*s,.0),c=a+.085*long1*vec3(out2,cos(t1+lag),sin(t1+lag)),f=c+.06*long1*vec3(out2,cos(t2+lag),sin(t2+lag)),g=f+.04*long1*vec3(out2*.6,cos(t3+lag),sin(t3+lag));
   d=smin(d,min(rod(q,a,c,.036,.031),min(rod(q,c,f,.032,.029),rod(q,f,g,.029,.024))),.014);
  }
  vec3 th=mix(vec3(-.17,.12,.05),vec3(-.05,.13,.15),grip2);
  d=smin(d,min(rod(q,vec3(-.06,.03,.015),mix(vec3(-.125,.075,.04),vec3(-.12,.09,.09),grip2),.045,.036),rod(q,mix(vec3(-.125,.075,.04),vec3(-.12,.09,.09),grip2),th,.036,.028)),.025);
  d*=1.3;
  return vec2(d,8.);
 }
 vec2 body(vec3 p){
  float squash=bent2.w,wide=1./sqrt(squash),k;cave2=9.;
  float d=egg(p-vec3(.6*bent2.y,-.34,-.02),vec3(.74*wide,.6*squash,.63*wide));
  d=smin(d,egg(p-vec3(.8*bent2.y+.25*head2.x,.14,-.1),vec3(.47,.42,.38)),.3);
  vec2 found=vec2(d,1.);
  for(int i=0;i<2;i++){
   float h;vec3 a=legA[i],e=legE[i],w=legW[i];
   float far=length(p-.5*(a+w))-.95;
   if(far>found.x+.15)continue;
   float arm1=smin(rod(p,a,e,.2,.17),rod(p,e,w,.17,.11),.09);
   found.x=smin(found.x,arm1,.13);
   // Flight feathers, hung from the forearm.
   vec3 along,out1,q=p-e;float fan1=fanOf(e,w,pole2[i],along,out1);
   float len1=length(w-e),s=dot(q,along)/len1,t=dot(q,out1),deep=dot(q,cross(along,out1));
   float many=7.,k1=clamp(s,-.3,1.)*many+.5*t*many,u=fract(k1)-.5,long1=fan1*(.72+.28*sqrt(max(0.,1.-4.*u*u)))*vaneAt(s);
   float vane=max(max(abs(deep+.03+.5*(u*u)*.12+.05*t)-.03,t-long1),max((s-1.)*len1,(-s-.35)*len1));
   vane=max(vane,-t-.1);
   if(fan1>.12)found=nearer(found,vec2(vane*.55,9.));
   if(length(p-w)<.5)found=nearer(found,handOf(p,i));
  }
  if(p.y<-.62){
   for(int i=0;i<2;i++){
    float side=float(2*i-1),up=max(0.,side*step2.x)*.2;vec3 f=vec3(.33*side+.5*bent2.y,-.96+up,.16+.5*up);
    float leg=rod(p,f+vec3(-.05*side,.26,-.14),f,.085,.07),claw=9.;
    for(int k2=0;k2<3;k2++){float s=float(k2-1);vec3 tip=f+vec3(.17*s+.04*side,-.03,.25-.07*abs(s)),to=normalize(tip-f);leg=smin(leg,rod(p,f,tip,.068,.05),.04);claw=min(claw,rod(p,tip+.03*to+vec3(0.,.012,0.),tip+.105*to-vec3(0.,.03,0.),.032,.006));}
    found=nearer(found,vec2(claw,4.));
    found=nearer(found,vec2(leg,2.));
   }
  }
  if(step2.y>.02&&p.z<.1){
   vec3 q=p-vec3(-.34+.5*bent2.y,-.1,-.3);float r=length(q.xy),a=atan(q.x,q.y)+.75,k1=a*9./2.6,u=fract(k1)-.5,far=.8*step2.y*(.86+.14*sqrt(max(0.,1.-4.*u*u)));
   found=nearer(found,vec2(max(max(r-far,abs(q.z+.1*u*u)-.02),(abs(a)-1.45)*r)*.6,9.));
  }
  vec3 h=toFace(p);
  float near1=(length(h-vec3(0.,-.05,.05))-(.74+.35*max(ears2.x,ears2.y)+.35*tongue1+.3*gape))*swell2;
  if(near1<max(.0,found.x+.28)){vec2 f=headOf(h);f.x*=swell2*.95;
   // The mouth is hollow, whatever lies behind it.
   if(found.y==1.){
    if(f.y<1.4)found=vec2(smin(found.x,f.x,mix(.26,.05,smoothstep(-.05,.2,h.z))),f.x<found.x?f.y:1.);
    found.x=max(found.x,-cave2*swell2*.9);
   }
   if(f.y>1.||found.y!=1.)found=nearer(found,f);
  }
  if(found.x<.07&&(found.y<1.2||found.y==4.&&p.y>0.))found.x-=fuzz*(found.y==4.?.35:1.)*smoothstep(.0,.06,cave2)*(texture(grain,vec2(p.x*1.5+p.z*.9,p.y*.42-.25*abs(p.x))).r+.5*texture(grain,vec2(p.x*3.1-p.z*2.3,p.y*.9)).g-.5);
  return found;
 }
 void main(){
  posed(bead);own2=wish.x;fuzz=.05*smoothstep(.022,.007,fwidth(at.x)*1.2);
  for(int i=0;i<2;i++){
   float side=float(2*i-1);armOf(side,legA[i],legE[i],legW[i],pole2[i]);
   float turn1=palmAt(side,legE[i],legW[i])-1.5708;
   palmTurn[i]=mat2(cos(turn1),-sin(turn1),sin(turn1),cos(turn1));
  }
`+traced(26,1.78)+`
  float seen1=smoothstep(.2,.34,big2);
  vec3 h=toFace(p),L=normalize(vec3(p.x,p.y+.1,p.z+.12)),base=hued(L),view=-ahead;
  vec4 cloud=texture(grain,p.xy*.5+p.z*vec2(.31,.17)+own*.17),fine=texture(grain,p.xy*2.1+p.z*vec2(.7,1.1)+own*.31);
  vec3 dark=base*base*.4,pale=mix(base,vec3(1.,.66,.26),.62),skin=mix(base,vec3(.9,.46,.2),.6),horn=p.y<-.62&&h.y<-.9?vec3(.8,.33,.07):vec3(1.,.42,.025);
  vec3 tone2=base,shine2=vec3(.18,9.,0.),light=vec3(0);
  float soft1=1.,crisp=smoothstep(.014,.004,px),paper=livery.x<0.&&livery.w<1.?1.:0.;
  if(is<1.5&&cave2<.02)is=5.;
  if(is<1.5){
   // Feathers: fine on the face, larger down the back and the belly.
   bool top1=h.y>-.34&&length(h)<.62;vec3 q=top1?h:p-vec3(.6*bent2.y,0.,0.);
   float a=atan(q.x,q.z),size=top1?40.:30.;vec2 laid1=vec2(a*(top1?.44:.62)*size*.62,(1.-q.y)*size);
   int i1=p.x<.6*bent2.y?0:1;vec3 e1=legE[i1],a1=legA[i1],w1=legW[i1];
   bool lower1=rod(p,e1,w1,.0,.0)<rod(p,a1,e1,.0,.0);vec3 from1=lower1?e1:a1,to1=normalize(lower1?w1-e1:e1-a1),off1=p-from1;float s1=dot(off1,to1);off1-=s1*to1;
   if(!top1&&length(off1)<.19&&s1>(lower1?-1.:.12)&&(length(vec2(p.x-.6*bent2.y,p.z)/vec2(.7,.62))>.9||p.z>.2&&lower1)){vec3 side1=normalize(cross(to1,vec3(0.,0.,1.)));laid1=vec2(atan(dot(off1,side1),off1.z)*2.4,(s1+(lower1?length(e1-a1):0.))*20.);a=laid1.x*.3;q.y=s1;}
   float bare=!top1&&length(off1)<.19&&lower1?smoothstep(.35,.95,s1/length(w1-e1)):0.;
   vec4 f=feathered(laid1,crisp);
   vec3 east=normalize(vec3(q.z,0.,-q.x)+1e-4),down1=normalize(vec3(-n.x*n.y,1.-n.y*n.y,-n.z*n.y)+1e-4);
   float strand=texture(grain,vec2(a*2.6,q.y*.8)+cloud.rg*.5).r;
   n=normalize(n+east*(f.y*.16+.7*(strand-.5)*crisp)+down1*f.z*.2);
   float belly=smoothstep(1.1,.35,length((p.xy-vec2(.6*bent2.y,-.3))/vec2(.6,.56)))*smoothstep(-.05,.35,p.z)*paper;
   tone2=mix(base,pale,belly*.85);
   tone2=mix(tone2,skin,.8*bare);
   float neck=smoothstep(-.05,.1,p.y)*smoothstep(-.3,-.42,h.y)*(shade.a==4.?1.:.06);
   tone2=mix(tone2,tone2*.3+wheel(.34+.6*(p.y-.2)+.25*n.x+.1*f.w)*vec3(.3,.8,.75)*.55,neck);
   tone2*=mix(.8,1.1,f.x)*(.45+1.05*strand)*(.55+.9*cloud.r)*(.78+.44*f.w);
   // Darker about the eyes and the mouth.
   {float well=smoothstep(.1,.0,egg(vec3(abs(h.x),h.yz)-vec3(.165,.1,.3),vec3(.15,.12,.125)));tone2=mix(tone2,tone2*.25+vec3(.0,.012,.06),well*(is>1.2?.3:.85));}
   shine2=vec3(.16+.5*neck,11.,0.);soft1=.7;
  }else if(is<2.5){
   tone2=horn*(.75+.4*fine.r)*mix(1.08,.8,smoothstep(.0,-.12,h.y));
   tone2=mix(tone2,vec3(1.,.72,.16),.6*smoothstep(.02,.0,abs(h.x))*step(.42,h.z));
   tone2*=1.-.9*smoothstep(1.,.5,length(vec2(abs(h.x)-.046,h.y-.022)/vec2(.011,.017)))*step(.38,h.z);
   n=normalize(n+.16*(fine.rgb-.5));shine2=vec3(.55,38.,.35);
   if(h.y>-.8&&length(h)<.9)faced=1.;
  }else if(is<3.5){
   // A ball of glass with the number burning inside it.
   vec3 e=vec3(h.x-(h.x<0.?-.165:.165),h.y-.1,h.z-.3);float r=length(e.xy)/.13,py=px/.15,mark=digits(e.xy/.15);
   float glyph=smoothstep(py,-py,mark),halo=exp(-max(0.,mark)*11.);
   tone2=mix(vec3(.004,.02,.2),vec3(.01,.1,.5),smoothstep(.4,1.,r));
   light=(vec3(.55,.93,1.)*2.6*glyph+vec3(.01,.2,1.15)*.75*halo+vec3(.005,.05,.45)*.5)*(.7+.4*mood2.y+step2.z);
   shine2=vec3(1.1,190.,.35);faced=1.;
  }else if(is<4.5){
   float strand=texture(grain,vec2(h.x*.5+h.y*.4,h.y*1.8-abs(h.x)*1.2)*vec2(.6,1.6)).r;
   tone2=(dark*.35+vec3(.012,.006,.004))*mix(.1,1.7,strand);n=normalize(n+vec3(1.3*(strand-.5)));faced=.8;shine2=vec3(.12,12.,0.);
  }else if(is<5.5){tone2=vec3(.2,.015,.03);shine2=vec3(.5,24.,.1);faced=1.;}
  else if(is<6.5){tone2=vec3(.95,.85,.62)*(.8+.3*fine.g);shine2=vec3(.9,70.,.5);faced=1.;}
  else if(is<7.5){
   // Candy pink, paler to its rim, with small buds and a faint line.
   vec2 cell=vec2(h.x,h.y)*46.;cell.x+=.5*mod(floor(cell.y),2.);float bud=smoothstep(.36,.1,length(fract(cell)-.5));
   tone2=mix(vec3(.86,.17,.32),vec3(1.,.42,.5),smoothstep(.35,1.,abs(lick2.x)))*(1.-.22*exp(-sq(lick2.x/.09))*smoothstep(.9,.5,lick2.y))*(1.+.2*bud);
   shine2=vec3(.35,22.,.25);faced=1.;}
  else if(is<8.5){tone2=skin*(.72+.45*cloud.g);n=normalize(n+.22*(fine.rgb-.5));shine2=vec3(.35,20.,.1);}
  else if(is<9.5){tone2=mix(dark,base,.55)*(.35+1.1*texture(grain,vec2(p.x+p.y*.6,p.y*1.2-p.x)*.9).r);shine2=vec3(.2,12.,0.);}
  else{float strand=texture(grain,vec2(h.x*2.6-h.y*.5,h.y*.3)).r,high=smoothstep(.36,.6,h.y);tone2=mix(dark,base,clamp(.1+.6*high+1.1*(strand-.45),0.,1.3));n=normalize(n+vec3(1.1*(strand-.5),0.,0.));shine2=vec3(.12,9.,0.);}
  float within=is>4.5&&is<7.5?.15:1.;
  N=B*n;
  // Shade it throws on itself.
  float sun1=1.,go=.05;
  for(int i=0;i<7;i++){float d=body(p+n*.012+lampward*go).x;sun1=min(sun1,8.*d/go+.35);go+=clamp(d,.04,.16);if(sun1<.05)break;}
  sun1=smoothstep(0.,1.,sun1);
  float facing=dot(n,lampward),lit=max(0.,facing*.8+.2)*sun1,bleed=smoothstep(-.4,.05,facing)*smoothstep(.5,.05,facing)*mix(.4,1.,sun1),slant=1.-max(0.,dot(n,view)),edge=slant*slant;
  open=mix(open*open,open,.4);
  vec3 bounce=diffuse(b.xy+N.xy*b.w*1.15),day=vec3(mix(.62,1.,night));
  // A warm lamp of its own from the front, so that it never sinks in the dark.
  float front=max(0.,dot(n,normalize(vec3(-.35,.75,.75))));
  c=tone2*(key.rgb*(lit*1.15*day+bleed*vec3(.34,.08,.03))+bounce*(.35+.5*open)*open*day+room*(.45+.55*n.y)*open);
  // Its own colours hold in any light round about.
  c=mix(c,tone2*dot(c,vec3(.3,.5,.2))/max(.02,dot(tone2,vec3(.3,.5,.2))),.8);
  c+=tone2*vec3(1.,.8,.56)*front*front*front*1.35*mix(.3,1.,night)*open*mix(.4,1.,sun1);
  float half1=max(0.,dot(n,normalize(lampward+view))),half2=max(0.,dot(n,normalize(normalize(vec3(-.35,.75,.75))+view)));
  vec3 mirror=reflect(-view,n),sky2=sky(B*mirror,.2);
  c+=shine2.x*(key.rgb*pow(half1,shine2.y)*sun1+vec3(1.,.85,.7)*.55*pow(half2,shine2.y)*mix(.3,1.,night))*open;
  c+=shine2.z*(.05+.95*within*edge*edge*slant)*(sky2*.8+bounce)*open;
  // Its eyes light its beak, its cheeks and what it holds before them.
  for(int k=0;k<2;k++){vec3 to=vec3(float(2*k-1)*.165,.1,.55)-h;float far=dot(to,to);c+=tone2*vec3(.04,.32,1.3)*(.25+mood2.y+step2.z)*(is>2.5&&is<3.5?0.:is>5.5&&is<6.5?.35:1.)*.11/(.03+far)*open;}
  // Cold light from behind draws its shape, in the colours of its fire.
  vec3 back1=mix(vec3(.2,.26,1.3),wheel(atan(p.x,p.y-.1)/6.2832+.045*clock)*1.2,.5*mood2.y);
  float behind=within*smoothstep(.25,1.,slant)*smoothstep(-.7,.5,abs(n.x)+n.y*.6);
  c+=back1*behind*behind*(.9+1.8*mood2.y)*mix(.25,1.,night)*(tone2*1.6+.22)*(.4+.6*open);
  c+=tone2*edge*diffuse(b.xy+N.xy*b.w*1.7)*.55*soft1*within+light;
  cover*=seen1;
  // It comes apart from the feet up, and burns where it does.
  if(dust2>0.){
   float last1=.62*clamp(.5+.42*p.y,0.,1.)+.38*texture(grain,p.xy*.21+p.z*vec2(.13,-.09)).r+.16*(texture(grain,p.xy*.9+p.z*.4).g-.5)-dust2*1.08+.02;
   cover*=smoothstep(-.012,.012,last1);
   c+=vec3(2.6,1.7,.7)*exp(-max(0.,last1)*34.);
  }
  c=immersed(c,home,B,-.8,cover);
  outward1=N;color=shown(c,cover);
 }`,stands(.12,'texelFetch(pieces,ivec2(bead,24),0).x>.2?1.78:0.'));
 // ---- Its fire. A colour that the cloud carries where there is one, and the
 // water's flow where not: one grid, fed by outline, eyes and beams together,
 // and read by the picture, the clouds and the light solver alike.
 const nests=`
 uniform vec4 nests[4];
 uniform vec2 spread;
 uniform int nested;
 // Where the eye sees the water behind a bird, in the bird's own radii.
 float leaning(vec4 nest){return nest.x*bounds.x*camera.w/camera.x*(camera.y+nest.y*bounds.y*camera.w/(camera.x*camera.z));}
 vec2 about(vec4 nest,vec2 seen1){return (seen1-nest.xy)/nest.zw*vec2(1.,1.);}
 `;
 const kindle=()=>g.pass(common+posed+nests+`
 uniform sampler2D blaze,vapor;
 uniform float beat,misty;
 void main(){
  vec2 p=(uv*2.-1.)*spread,e=2.*spread/vec2(textureSize(blaze,0));
  float out1=smoothstep(-.02,.1,wall(p));
  vec2 run=mix(fluid(p).rg*(1.-out1),texture(vapor,uv).rg*.5,misty);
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
   posed(int(texelFetch(pieces,ivec2(i,31),0).x));v=spun(v,lean2+leaning(nests[i]));
   if(mood2.y<.01)continue;
   float cell=max(e.x,e.y)/texelFetch(pieces,ivec2(i,31),0).y,wide=max(.045,.9*cell),d=figure(v),lick=texture(grain,v*.16+clock*vec2(.02,.055)+.3*float(i)).r;
   // All colours, once round it, slowly turning.
   vec3 hue=wheel(atan(v.x,v.y-.1)/6.2832+.045*clock);
   float feed=exp(-sq((d-.01)/wide))*smoothstep(.3,.6,lick+.14)*mood2.y*1.35;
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
  float on=smoothstep(.0,.03,t)*smoothstep(long1,long1*.55,t),thin=.01+.008*(1.-t/long1);
  return on*(thin*thin/(x*x+thin*thin*.6)+.05*exp(-abs(x)*13.));
 }
 void main(){
  vec4 nest=nests[which],id=texelFetch(pieces,ivec2(which,31),0);
  vec2 v=uv*3.,s=nest.xy+v*nest.zw,p=plane(s);
  posed(int(id.x));v=spun(v,lean2+leaning(nest));
  float d=figure(v),fade=smoothstep(3.,2.2,length(v)),px=fwidth(v.x);
  vec2 climb=p*vec2(3.4,-1.6)-vec2(0.,clock*.62);
  float n=texture(grain,climb*.34).r*.65+texture(grain,climb*.85+.3).g*.35;
  vec4 fire=texture(blaze,.5+.5*(p+vec2(.05,.03)*(n-.5))/spread);
  float torn=clamp((n-.5)*3.2+.55,0.,1.2),heat=smoothstep(torn-.12,torn+.4,fire.a*.95);
  // Where two are close, the nearer one shows what burns.
  float mine=1.;for(int j=0;j<nested;j++)if(j!=which){vec2 w=about(nests[j],s);if(dot(w,w)<dot(v,v))mine=0.;}
  vec3 c=mine*fire.rgb*heat*(1.2+1.9*heat*heat)+mine*vec3(1.,.95,.9)*sq(sq(heat))*.35*fire.a;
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
   for(int k=0;k<7;k++){
    // Each swells, wanders and fades on its own, in a second and a half.
    float f=float(k),beat1=clock*.62+f*.27,turn1=floor(beat1),own=fract(sin(turn1*12.99+f*78.2)*437.58),on=sq(sin(3.1416*fract(beat1))),side=k%2==0?-1.:1.,long1=k<2?1.5:1.35;
    vec2 way=k<2?normalize(vec2(own*1.5-.75,-1.)):k<4?normalize(vec2(side,own*1.2-.5)):normalize(vec2(own*2.6-1.3,.9));
    vec2 from=k<2?head2+vec2(0.,-.28):k<4?eyeAt(side)+vec2(.1*side,0.):head2+vec2(.5*(own-.5),.36);
    // Half way it forks.
    float t=.42*long1;vec2 fork=from+way*t+vec2(-way.y,way.x)*crackle(t+own+f,own+f);
    lit+=on*(bolt(v,from,way,long1,own+f)+.7*bolt(v,fork,spun(way,own<.5?.75:-.75),.6*long1,own+f+9.));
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
 // The dust. A grain leaves from where the picture of the bird has it, is
 // blown about, and finds a place of its own somewhere in the sky. Of those
 // who went before a few grains each are left.
 const dust=()=>g.pass(`
 in vec4 tint;
 void main(){float d=dot(uv,uv);if(d>1.)discard;color=vec4(tint.rgb*(exp(-5.*d)+.25*max(0.,1.-d)),0.);}`,common+`
 uniform sampler2D portrait;
 // Where it left from in the picture, how large it was, and how long ago.
 uniform vec4 leaving;
 // Where the bird has got to since.
 uniform vec2 whither;
 uniform float fine;
 out vec2 uv;
 out vec4 tint;
 vec3 wheel(float t){return pow(max(vec3(0.),.5+.5*cos(6.2832*(t+vec3(0.,.33,.67)))),vec3(1.4));}
 float chance(float v,float n){return fract(sin(v*12.9898+n*78.233)*43758.5453);}
 void main(){
  float i=float(gl_InstanceID),h0=chance(i,1.),h1=chance(i,2.),h2=chance(i,3.),h3=chance(i,4.);
  vec2 at1=vec2(h0,h1),goal=vec2(chance(i,5.),chance(i,6.))*2.3-1.15,ratio=vec2(bounds.y/bounds.x,1.),p;
  vec3 hue=mix(vec3(1.,.72,.34),wheel(h2+.02*clock),.45);
  float age,on;
  if(leaving.w<0.){
   // Long gone.
   p=goal;age=1e3;on=.4;
  }else{
   vec4 was=textureLod(portrait,at1,0.);
   float high=clamp(at1.y*1.25-.12,0.,1.);
   const float whole=${(ascended-ascendsAt-1).toFixed(1)};
   float born=(.62*high+.38*h2)*whole;age=leaving.w-born;
   if(was.a<.5||age<0.){gl_Position=vec4(2.);return;}
   p=mix(leaving.xy,whither,min(1.,(1.-exp(-.35*born))/(1.-exp(-.35*clamp(leaving.w,.1,whole)))))+(at1*2.-1.)*1.9*leaving.z*ratio;
   vec2 way=normalize(at1-.5+.3*(vec2(h2,h3)-.5)+vec2(0.,.12));
   p+=way*ratio*leaving.z*(.5+4.*h3*h3)*(1.-exp(-.4*age));
   for(int k=0;k<3;k++){
    vec2 s=p*.23+.013*age+.11*float(k);const float e=.03;float n0=texture(grain,s).r;
    p+=vec2(texture(grain,s+vec2(0.,e)).r-n0,n0-texture(grain,s+vec2(e,0.)).r)*ratio*(1.5+2.2*h2)*(1.-exp(-.25*age));
   }
   p=mix(p,goal,1.-exp(-.055*age*(.4+h3)));
   hue=mix(was.rgb*1.4+.05,hue,smoothstep(0.,2.5,age));
   // One in thirty stays for good.
   on=(.9+1.3*exp(-.8*age))*(h3<.033?max(.4,exp(-.08*age)):exp(-age*(.045+.08*h2)));
  }
  p+=.02*vec2(sin(clock*.07+6.28*h2),cos(clock*.05+6.28*h3));
  float blink=.35+.65*sq(sin(clock*(.35+.9*h2)+6.28*h3)),size=(1.5+2.6*h3*h3+1.2*exp(-age))*fine;
  tint=vec4(hue*on*blink*smoothstep(10.,14.,zoom),1.);
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  gl_Position=vec4(p+uv*size*ratio,0.,1.);
 }`);
 // A band across the screen with its face from close by, edged in all colours.
 const cutin=()=>g.pass(`
 uniform sampler2D closeup;
 // Which share of that picture is in use, and seconds since it decided.
 uniform vec2 shown2;
 uniform float beat;
 vec3 wheel(float t){return pow(max(vec3(0.),.5+.5*cos(6.2832*(t+vec3(0.,.33,.67)))),vec3(1.4));}
 float chance(float v,float n){return fract(sin(v*12.9898+n*78.233)*43758.5453);}
 void main(){
  float y=2.*uv.y-1.,rim=1.-abs(y);
  // It shakes a little, and comes closer.
  vec2 q=vec2(uv.x-.5+.012*sin(beat*2.1)-.02*(beat-1.6),(uv.y-.5))*(1.-.045*beat)+.5+vec2(0.,.004*sin(beat*41.)*exp(-4.*max(0.,beat-.6)));
  vec4 it=textureLod(closeup,clamp(q,.002,.998)*shown2,0.);
  vec3 c=mix(vec3(.05,.02,.12),wheel(.62+.25*uv.x+.1*beat)*.55,smoothstep(.9,.1,abs(y))*.7);
  // Speed runs past behind it, and thinly before it.
  for(int k=0;k<2;k++){
   float rows=k==0?26.:60.,row=floor(uv.y*rows),run=fract(uv.x*(.6+.5*chance(row,3.))+beat*(2.2+2.*chance(row,5.))+chance(row,7.)),line=smoothstep(.55,1.,run)*step(.55,chance(row,9.+float(k)))*smoothstep(.5,.1,abs(fract(uv.y*rows)-.5));
   if(k==0)c=mix(c+line*vec3(.9,.8,1.),it.rgb/max(it.a,.01),smoothstep(.3,.7,it.a));
   else c+=.35*line;
  }
  vec3 edge=wheel(uv.x*.9-.35*beat)*2.2;
  c=mix(edge,c,smoothstep(.05,.062,rim));c+=edge*.25*exp(-rim*14.);
  color=vec4(pow(1.-exp(-1.7*c),vec3(1./2.2)),1.);
 }`,`
 uniform vec4 band;
 out vec2 uv;
 void main(){
  uv=vec2(gl_VertexID&1,gl_VertexID>>1);
  gl_Position=vec4(2.*(band.x+uv.x)-1.,1.-2.*(band.y+.5*band.z*(1.-2.*uv.y)+band.w*(1.-2.*uv.x)),0.,1.);
 }`);
 return {birds1,titans,kindle,flames,dust,cutin}
}
