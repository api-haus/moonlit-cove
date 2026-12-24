// What the feasts bring: carved things that stand upright on the water, what
// drifts down, the iron fence and the fireworks.

// Flat shapes, below zero inside: a leaf, a petal, a clover, a heart, a bat.
const cutouts=`
 float cutout(int shape,vec2 v,float own){
  float r=length(v);
  if(shape==1){
   if(own<.5)return min(max(length(v-vec2(.62,0.)),length(v+vec2(.62,0.)))-1.05,max(abs(v.x)-.035,abs(v.y+.8)-.2));
   float a=atan(v.x,v.y),lobe=abs(cos(2.5*a));
   return min(r-(.42+.5*pow(lobe,1.6)*(1.-.35*smoothstep(1.8,3.1,abs(a)))+.05*abs(sin(12.5*a))),max(abs(v.x)-.035,abs(v.y+.7)-.3));
  }
  if(shape==2)return max(length(v*vec2(1.45,1.))-.86,.2-length(v-vec2(0.,.9)));
  if(shape==3){
   float n=own<.8?3.:4.,part=6.2832/n,a=mod(atan(v.x,v.y)+.5*part,part)-.5*part;
   vec2 q=r*vec2(abs(sin(a)),cos(a));
   float lobe=min(length(q-vec2(.2,.62))-.26,max(q.x*.86-q.y*.42,q.y-.62));
   return min(lobe,max(abs(v.x+.12*v.y*v.y)-.04,abs(v.y+.5)-.45));
  }
  if(shape==4)return length(vec2(v.x,v.y-.62*sqrt(abs(v.x))+.12))-.76;
  float x=abs(v.x),flap=own,top=.12+flap*x*.55-.5*x*x*max(0.,flap),low=top-.42+.3*x+.12*abs(sin(x*8.));
  float wing=max(max(v.y-top,low-v.y),x-.98);
  float ears=max(abs(x-.09)-.05+.3*(v.y-.2),abs(v.y-.22)-.12);
  return min(min(wing,length(v*vec2(1.6,1.))-.22),ears);
 }
 vec3 dyed(int shape,vec2 uv,float h){
  float vein=smoothstep(.05,.0,abs(uv.x))+.6*smoothstep(.07,.0,abs(fract(uv.y*2.6-abs(uv.x)*1.4)-.5));
  vec3 c;
  if(shape==1)c=(h<.3?vec3(.62,.07,.02):h<.55?vec3(.85,.3,.03):h<.8?vec3(.9,.55,.06):vec3(.33,.15,.05))*(1.-.35*vein);
  else if(shape==2)c=mix(vec3(1.,.45,.62),vec3(1.,.86,.9),clamp(.5+.6*uv.y+.4*h-.2,0.,1.));
  else if(shape==3)c=mix(vec3(.02,.24,.04),vec3(.12,.6,.1),h)*(1.+.9*smoothstep(.1,.0,abs(length(uv)-.52)));
  else if(shape==4)c=mix(vec3(.75,.01,.06),vec3(1.,.28,.42),h)*(.8+.35*uv.y)+.5*smoothstep(.18,.0,length(uv-vec2(-.3,.32)));
  else c=vec3(.012,.008,.02);
  return c;
 }`;
function festiveShaders(g,{common,lighting,surface,outline}){
 // An upright piece: its own space has y up and z towards the eye. candle
 // holds how it leans and turns, and where its flame is blown.
 const upright=`
 flat IO vec3 across,down,start,ahead,lampward;
 flat IO mat3 B;
 flat IO vec4 candle;
`;
 const seen=upright.replaceAll('IO','in');
 const stands=(tilt=.42)=>outline(upright.replaceAll('IO','out'),`
  candle=texelFetch(pieces,ivec2(bead,18),0);
  vec3 E=cross(U,V),rise=-cos(${tilt.toFixed(2)})*V+sin(${tilt.toFixed(2)})*E,front=cos(${tilt.toFixed(2)})*E+sin(${tilt.toFixed(2)})*V;
  vec3 X=cos(candle.x)*U-sin(candle.x)*rise,Y=sin(candle.x)*U+cos(candle.x)*rise;
  B=mat3(cos(candle.y)*X-sin(candle.y)*front,Y,sin(candle.y)*X+cos(candle.y)*front);
  across=U*B;down=V*B;start=E*B*1.3;ahead=-E*B;lampward=SUN*B;`);
 // Steps along the ray to body(p), which gives a distance and what is there.
 // Leaves the spot p, its normal, and how open to the air it is.
 const traced=(steps,reach=1.18)=>`
  vec3 o=at.x*across+at.y*down+start;
  float px=max(.002,fwidth(at.x)*1.2),m1=dot(o,ahead),room1=m1*m1-dot(o,o)+${(reach*reach).toFixed(3)};
  if(room1<0.){color=vec4(0);return;}
  room1=sqrt(room1);
  float s=-m1-room1,low=9.,near1=s;
  for(int i=0;i<${steps};i++){
   float d=body(o+ahead*s).x;
   if(d<low){low=d;near1=s;}
   s+=max(d*.92,.35*px);
   if(d<.2*px||s>room1-m1)break;
  }
  float cover=smoothstep(px,0.,low-.2*px);
  if(cover<=0.){color=vec4(0);return;}
  vec3 p=o+ahead*near1;
  const vec2 e=vec2(.006,-.006);
  vec3 n=normalize(e.xyy*body(p+e.xyy).x+e.yyx*body(p+e.yyx).x+e.yxy*body(p+e.yxy).x+e.xxx*body(p+e.xxx).x);
  float is=body(p).y,own=wish.x;
  vec3 N=B*n,E=cross(U,V),home=b.xyz+b.w*(B*p),room=mix(vec3(.3,.36,.4),vec3(.05,.045,.16),night)*skylight,c=vec3(0);
  float open=clamp(.15+.45*body(p+n*.09).x/.09+.4*body(p+n*.26).x/.26,0.,1.);`;
 // Light on something rough: the lamp, what glows round about from the side
 // it faces, what the water sends up from below, and the air.
 const rough1=cutouts+`
 vec3 fall1(vec3 n,vec3 N,vec3 home,vec3 room,float open){
  vec3 beside=diffuse(home.xy+N.xy*b.w*1.1),here=diffuse(b.xy);
  return key.rgb*max(0.,dot(n,lampward))*mix(.4,1.,open)+(beside*(.75+.35*max(0.,-N.z))+here*.3*max(0.,.4-N.z))*(.3+.7*open)*1.25+room*(.55+.45*N.z)*open;
 }
 // What metal shows: the sky, dark towards the shore, and the lamp drawn out.
 vec3 polished(vec3 way,float rough){
  float up=way.z;
  return sky(way,rough)*(.1+1.15*smoothstep(.25,.95,up)*smoothstep(-.9,.5,way.y*-1.+.4))+key.rgb*(1.1*pow(max(0.,dot(way,SUN)),28.)+.25*pow(max(0.,dot(way,SUN)),5.));
 }
 float smin(float a,float c,float k){float h=max(0.,k-abs(a-c))/k;return min(a,c)-h*h*k*.25;}
 float block(vec3 p,vec3 half1,float r){vec3 q=abs(p)-half1+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
 float rod(vec3 p,vec3 a,vec3 c,float ra,float rc){vec3 v=p-a,w=c-a;float h=clamp(dot(v,w)/dot(w,w),0.,1.);return length(v-w*h)-mix(ra,rc,h);}`;
 const ends=`
  float under=smoothstep(.02,-.03,home.z);
  c=mix(c,c*.45+diffuse(home.xy)*.4,under);
  color=vec4(stored(c),cover);
 }`;
 // Pumpkins, hollowed out and carved: holes cut right through, and rind
 // shaved thin so that the candle shines in the flesh.
 const pumpkins=g.pass(surface+seen+rough1+`
 float tall(){return mix(.98,1.28,fract(wish.x*.618));}
 vec2 body(vec3 p){
  float r=length(p.xz),a=atan(p.x,p.z),k=1.-.1*pow(1.-abs(sin(5.5*a+wish.x)),2.5)*smoothstep(.08,.5,r);
  float d=(length(vec2(r-.4*k,p.y*tall()))-.55*k)*.78;
  float side=fract(wish.x*.37)<.5?-1.:1.;
  float stem=rod(p,vec3(0.,.3,0.),vec3(.13*side,.78,.03),.1+.015*sin(a*6.),.065)*.8;
  return stem<d?vec2(stem,2.):vec2(d,1.);
 }
 // Where a ray from the middle leaves, unrolled round the front.
 vec2 facing2(vec3 p){return vec2(atan(p.x,p.z)*.95,p.y*tall()/max(.2,length(p*vec3(1.,tall(),1.)))*1.25);}
 float tri(vec2 v,float s){return max(abs(v.x)*.866+v.y*.5,-v.y)-s*.5;}
 float star(vec2 v,float s){float a=mod(atan(v.x,v.y)+.6283,1.2566)-.6283;return dot(length(v)*vec2(abs(sin(a)),cos(a))-vec2(0.,s),vec2(.81,.59));}
 // Cut through in x, shaved thin in y.
 vec2 carve(vec2 q){
  float k=mod(wish.x,7.),x=abs(q.x),thin=1.;
  vec2 v=vec2(x,q.y);
  if(k<1.){
   float bow1=q.y+.36-.42*x*x,hole=min(tri(v-vec2(.36,.2),.2),tri(q-vec2(0.,-.03),.1));
   float grin=max(abs(bow1)-.13*(1.-.6*x),x-.68);
   grin=max(grin,-max(abs(x-.2)-.06,-bow1-.0));grin=max(grin,-max(abs(q.x)-.05,bow1+.03));
   return vec2(min(hole,grin),max(abs(length(v-vec2(.36,.2))-.3)-.02,-.1-q.y));
  }
  if(k<2.){
   vec2 w=mat2(.88,-.47,.47,.88)*(v-vec2(.35,.2));
   float eyes=max(length(w)-.24,w.y-.03),bow1=q.y+.3-.5*x*x;
   float grin=max(abs(bow1+.06*(abs(fract(q.x*4.6)-.5)*4.-1.))-.055,x-.78);
   return vec2(min(min(eyes,grin),max(abs(q.y+.0)-.05,x-.04)),min(abs(w.y-.12)-.018+step(.26,abs(w.x)),abs(bow1-.2)-.014+step(.6,x)));
  }
  if(k<3.){
   float eyes=length(v-vec2(.33,.2))-.17,glint=length(v-vec2(.38,.25))-.06,mouth=length((q-vec2(0.,-.32))*vec2(1.,.8))-.17;
   mouth=max(mouth,-max(abs(q.x)-.05,-.26-q.y+.0));
   return vec2(min(max(eyes,-glint),mouth),min(abs(eyes-.09)-.02,abs(mouth-.09)-.02));
  }
  if(k<4.){
   // A gothic window: three lancets under a rose.
   float u=abs(q.x)<.18?q.x:x-.36,w=.13,hole=max(abs(u)-w,-.52-q.y);
   hole=max(hole,q.y>-.02?length(vec2(abs(u)+w,q.y+.02))-2.*w:-1.);
   vec2 z=q-vec2(0.,.42);float a=mod(atan(z.x,z.y)+.5236,1.0472)-.5236,l=length(z);
   float rose=length(l*vec2(sin(a),cos(a))-vec2(0.,.13))-.062;
   thin=min(abs(l-.24)-.02,abs(hole-.05)-.014);
   thin=min(thin,abs(abs(q.x)-.66+.03*sin(q.y*26.))-.025);
   return vec2(min(hole,min(rose,l-.035)),thin);
  }
  if(k<5.){
   // A night sky all round: a moon, stars and bats.
   float moon=max(length(q-vec2(-.2,.12))-.36,.3-length(q-vec2(-.05,.2)));
   vec2 g1=q*2.6+vec2(0.,.3),cell=floor(g1),h=fract(sin(vec2(dot(cell,vec2(12.9,78.2)),dot(cell,vec2(39.3,11.1)))+wish.x)*437.5);
   float stars1=star(fract(g1)-.3-.4*h,.13+.12*h.x)/2.6;
   stars1=max(stars1,.44-length(q-vec2(-.2,.12)));
   thin=cutout(5,(q-vec2(.42,-.28))*3.4,.7)/3.4;
   return vec2(min(moon,stars1),min(thin,abs(length(q-vec2(-.2,.12))-.44)-.02));
  }
  if(k<6.){
   // Scrolls, shaved, round eyes and a crooked smile.
   vec2 w=v-vec2(.36,.2);float r=length(w),a=atan(w.y,w.x);
   thin=(abs(fract((log(max(r,.02))*2.6+a)/6.2832*2.)-.5)-.17)*r*1.3;
   thin=max(thin,r-.36);
   float bow1=q.y+.36-.45*x*x;
   vec2 z=v-vec2(.6,-.12);
   thin=min(thin,abs(length(z)-.1)-.022);
   return vec2(min(r-.07,max(abs(bow1)-.05-.03*sin(q.x*19.),x-.55)),thin);
  }
  // A cat, its fur shaved round it.
  float head=length((q-vec2(0.,.0))*vec2(1.,1.15))-.3,ears=tri(v-vec2(.2,.3),.17),eyes=length((v-vec2(.12,.05))*vec2(1.,1.5))-.07;
  float cat=min(head,ears),whisk=max(abs(q.y+.08-.25*(x-.2))-.012,abs(x-.42)-.16);
  return vec2(min(max(-cat+.035,cat-.075),min(eyes,tri(vec2(q.x,-q.y-.06),.05))),min(abs(cat-.17)-.03,whisk));
 }
 void main(){`+traced(18)+`
  vec4 rub=texture(grain,vec2(atan(p.x,p.z)*.5,p.y*.4)+own*.13);
  float I=wish.w,wrap=max(0.,.2+.8*dot(n,lampward));
  vec3 near=diffuse(home.xy+N.xy*b.w*.5);
  if(is>1.5){
   c=mix(vec3(.12,.14,.04),vec3(.32,.26,.12),rub.r)*fall1(n,N,home,room,open);
  }else{
   vec2 q=facing2(p),v=carve(q);
   float behind=step(-.15,p.z),cut=behind>0.?v.x:1.,thin=mod(own,7.)<4.&&p.z<-.1?1.:v.y;
   vec3 d=ahead,F=vec3(.1*candle.z,-.16,.1*candle.w);
   float edge=max(px*1.2,.004);
   // How much flesh the light comes through on its way here.
   float flesh=mix(.38+.08*rub.g,.07,smoothstep(edge,-edge,thin));
   flesh=min(flesh,.05+1.1*max(0.,cut));
   vec3 through=exp(-vec3(5.5,17.,60.)*flesh)*I*2.6;
   float groove=pow(1.-abs(sin(5.5*atan(p.x,p.z)+wish.x)),3.);
   vec3 skin1=shade.rgb*(.82+.3*rub.r)*(1.-.45*groove);
   skin1=mix(skin1,vec3(.95,.66,.26),smoothstep(edge,-edge,thin)*.8);
   vec3 out1=reflect(-E,N);
   float fresnel=.035+.5*pow(1.-max(0.,dot(E,N)),5.);
   c=skin1*fall1(n,N,home,room,open)*mix(1.,.3,night)+through+sky(out1,.14)*fresnel+key.rgb*.25*pow(max(0.,dot(out1,SUN)),26.);
   if(cut<edge){
    // Through the hole: the cut side of the flesh, then the hollow with its
    // candle.
    vec3 inner=p+d*.14/max(.28,-dot(d,n)),wall;
    float past=carve(facing2(inner)).x;
    wall=I*vec3(2.1,.95,.13)*(.75+.5*rub.b)*(1.1+.8*smoothstep(.0,-.05,cut));
    vec3 z=vec3(.8,.5,.8),oo=inner/z,dd=d/z;
    float A=dot(dd,dd),H=dot(oo,dd),t2=(-H+sqrt(max(0.,H*H-A*(dot(oo,oo)-1.))))/A;
    vec3 w=inner+d*t2;
    float gone=dot(w-F,w-F);
    vec3 hollow=I*vec3(2.3,1.25,.2)*(.46/(.16+gone))*(.7+.6*texture(grain,w.xy*.6+own).r);
    // The flame stands at F, blown about by how the pumpkin moves.
    float tf=dot(F-inner,d);vec3 f=inner+d*tf-F;
    vec2 g1=vec2(f.x-candle.z*.35*max(0.,f.y),f.y-.05);
    float taper=.055*(1.-smoothstep(-.05,.2,g1.y)*.85);
    float flame=exp(-sq(g1.x/taper))*smoothstep(-.09,-.03,g1.y)*smoothstep(.2,.06,g1.y);
    hollow+=I*(vec3(5.,3.1,1.1)*flame+vec3(1.4,.55,.12)*exp(-9.*dot(g1,g1)));
    vec2 wax=abs(vec2(f.x,f.y+.2))-vec2(.07,.13);
    if(max(wax.x,wax.y)<0.)hollow=mix(hollow,vec3(1.2,.75,.32)*I*(.6+1.6*smoothstep(-.33,-.07,f.y)),.9);
    c=mix(c,mix(wall,hollow,smoothstep(.006,-.006,past))*mix(.42,1.,night),smoothstep(edge,-edge,cut));
   }
  }`+ends,stands(.3));
 // Eggs: dyed, painted, speckled, malachite, and gold.
 const eggs=g.pass(surface+seen+rough1+`
 vec2 body(vec3 p){
  float w=.72-.13*p.y;
  return vec2((length(vec3(p.x/w,p.y/.96,p.z/w))-1.)*.62,1.);
 }
 void main(){`+traced(12,1.02)+`
  float kind=mod(own,8.),a=atan(p.x,p.z),y=p.y,soft1=px*2.5,fine=fwidth(y*9.),gold=0.;
  vec4 rub=texture(grain,vec2(a*.4,y*.5)+own*.17);
  vec3 one=shade.rgb,two=vec3(.97,.95,.88),three=.5+.5*cos(6.2832*(own*.37+vec3(0.,.33,.67))),paint1=one;
  three=mix(vec3(1.),three,.6);
  float band1=floor(y*4.5+.5),part=fract(y*4.5+.5)-.5;
  if(kind<2.){
   float zig=abs(fract(a*1.9099)-.5)*2.;
   paint1=mix(one,two,smoothstep(soft1,-soft1,abs(abs(y)-.12-.1*zig)-.032));
   paint1=mix(paint1,three,smoothstep(soft1,-soft1,abs(abs(y)-.5)-.05));
   vec2 dots1=vec2(fract(a*1.9099)-.5,y*2.6);
   paint1=mix(paint1,vec3(.95,.62,.1),smoothstep(.13,.1,length(dots1)));
  }else if(kind<3.){
   paint1=mix(one,vec3(.12,.07,.045),smoothstep(.62,.7,texture(grain,vec2(a*.9,y*1.3)+own).r)+.7*smoothstep(.93,.97,texture(grain,vec2(a*.35,y*.4)).a));
  }else if(kind<4.){
   // Bands of malachite.
   float ring=sin(30.*(y+.3*rub.r+.12*sin(a*2.+own)));
   paint1=mix(vec3(.01,.16,.09),vec3(.12,.62,.36),.5+.5*ring);
  }else if(kind<6.){
   // Gold, engraved, with stones set round it.
   gold=1.;
   float cut=min(abs(abs(y)-.3),abs(y-.0-.12*sin(a*6.)))-.012,groove=smoothstep(.02,0.,cut);
   n=normalize(n+groove*.5*vec3(0.,sign(y),0.)+.05*(rub.rgb-.5));N=B*n;
   paint1=mix(vec3(1.,.52,.1),vec3(.4,.16,.02),groove);
   vec2 gem=vec2((fract(a*1.2732)-.5)/1.2732*.7,abs(y)-.42);
   float set1=length(gem)-.075;
   if(set1<0.){gold=.0;paint1=mod(floor(a*1.2732)+step(0.,y),2.)<1.?vec3(.6,.01,.05):vec3(.02,.1,.55);n=normalize(n+vec3(gem.x,gem.y,0.)*5.);N=B*n;}
  }else{
   // Dipped twice, with a soft edge between.
   paint1=mix(mix(one,three,smoothstep(-.1,.12,y+.25*(rub.r-.5))),two,smoothstep(.45,.6,y+.1*rub.g));
  }
  vec3 light=fall1(n,N,home,room,open),out1=reflect(-E,N),near=diffuse(home.xy+N.xy*b.w*.6);
  float turned=max(0.,dot(E,N)),fresnel=.04+.7*pow(1.-turned,5.);
  c=paint1*light*(1.+.15*pow(1.-turned,2.));
  // A shell lets a little through.
  c+=paint1*near*.25*(1.-gold);
  c=mix(c,paint1*(polished(out1,.07)+near*.5+diffuse(home.xy+out1.xy*b.w)*.8+light*.12),gold);
  c+=sky(out1,.1)*fresnel*(1.-gold)+key.rgb*.35*pow(max(0.,dot(out1,SUN)),mix(40.,14.,gold));`+ends,stands(.36));
 // Tombstones: a slab with a round or a pointed head, or a cross, weathered
 // and cut.
 const tombs=g.pass(surface+seen+rough1+`
 float outline1(vec2 v){
  float k=mod(wish.x,4.);
  float slab=max(abs(v.x)-.5,abs(v.y+.2)-.62);
  if(k<1.)return min(slab,length(v-vec2(0.,.4))-.5);
  if(k<2.)return min(slab,max(length(vec2(abs(v.x)+.3,v.y-.36))-.8,.36-v.y));
  if(k<3.)return min(min(max(abs(v.x)-.15,abs(v.y-.08)-.88),max(abs(v.x)-.48,abs(v.y-.42)-.14)),abs(length(v-vec2(0.,.42))-.33)-.055);
  return min(slab,min(length(v-vec2(0.,.42))-.34,max(abs(v.x)-.5,abs(v.y-.36)-.1)));
 }
 vec2 body(vec3 p){
  vec4 worn1=texture(grain,p.xy*.21+wish.x*.3);
  float d2=outline1(p.xy)+.05+.03*(worn1.r-.5);
  vec2 w=vec2(d2,abs(p.z)-.12+.02*(worn1.g-.5));
  float d=length(max(w,0.))+min(max(w.x,w.y),0.)-.05;
  return vec2(min(d,block(p+vec3(0.,.84,0.),vec3(.62,.13,.3),.05))*.86,1.);
 }
 float seg(vec2 p,vec2 a,vec2 c){vec2 v=p-a,w=c-a;return length(v-w*clamp(dot(v,w)/dot(w,w),0.,1.));}
 float letters(vec2 v){
  float k=mod(wish.x,4.),d=9.;
  if(k>=2.&&k<3.)return abs(length(v-vec2(0.,.42))-.07);
  v.y-=.16;
  // R I P
  vec2 r=v+vec2(.27,0.);
  d=min(seg(r,vec2(-.08,-.14),vec2(-.08,.14)),seg(r,vec2(-.01,0.),vec2(.08,-.14)));
  d=min(d,max(abs(length(r-vec2(-.0,.07))-.07),-r.x-.08));
  d=min(d,seg(v,vec2(0.,-.14),vec2(0.,.14)));
  vec2 q=v-vec2(.25,0.);
  d=min(d,min(seg(q,vec2(-.06,-.14),vec2(-.06,.14)),max(abs(length(q-vec2(.02,.07))-.07),-q.x-.06)));
  // A line below, and a skull or a cross above.
  d=min(d,min(seg(v,vec2(-.28,-.26),vec2(.28,-.26)),seg(v,vec2(-.2,-.36),vec2(.2,-.36))));
  vec2 z=v-vec2(0.,.38);
  if(mod(wish.x,8.)<4.)return min(d,min(seg(z,vec2(0.,-.1),vec2(0.,.12)),seg(z,vec2(-.07,.05),vec2(.07,.05))));
  z.x=abs(z.x);
  return min(d,min(abs(length(z-vec2(0.,.02))-.1),length(z-vec2(.04,.02))-.012));
 }
 void main(){`+traced(16,1.12)+`
  vec4 a1=texture(grain,p.xy*.55+p.z*.4+own*.2),b1=texture(grain,p.xy*1.9+p.zy*.7);
  float cut=p.z>.05&&p.y>-.7?letters(p.xy):9.,deep=smoothstep(.026,.012,cut);
  if(cut<.05){vec2 g1=vec2(letters(p.xy+vec2(.008,0.))-cut,letters(p.xy+vec2(0.,.008))-cut)/.008;n=normalize(n-vec3(g1,0.)*.8*smoothstep(.034,.02,cut)*smoothstep(.004,.014,cut));}
  float crack=smoothstep(.02,.0,abs(p.x*.7+p.y*.5-.22+.22*(a1.r-.5)+.09*(b1.r-.5)))*step(.1,p.y);
  n=normalize(n+.55*(b1.rgb-.5)+.3*(a1.rgb-.5));N=B*n;
  vec3 stone=shade.rgb*(1.+.6*night)*(.62+.55*a1.g)*(.8+.4*b1.r)*(1.-.6*deep)*(1.-.6*crack);
  float moss=smoothstep(.52,.68,a1.r+.22*n.y+.12*smoothstep(-.3,-.8,p.y)+.15*(b1.g-.5));
  stone=mix(stone,mix(vec3(.05,.1,.015),vec3(.2,.27,.05),b1.r),moss*.85);
  c=stone*fall1(n,N,home,room,open*(1.-.5*deep));
  c+=.1*pow(1.-max(0.,dot(E,N)),3.)*(diffuse(home.xy+N.xy*b.w)+room);
  c+=stone*vec3(.5,.62,1.)*night*(.35+.65*max(0.,dot(n,lampward)))*open*.55;`+ends,stands(.34));
 // Idols: the long heads of Easter Island in volcanic stone, and tikis of
 // carved, painted wood with an ember inside.
 const idols=g.pass(surface+seen+rough1+`
 vec2 stone1(vec3 p){
  float x=abs(p.x),d=block(p-vec3(0.,.02,-.08),vec3(.38-.05*p.y,.93,.36),.2);
  d=smin(d,block(p-vec3(0.,.36,.27),vec3(.38,.075,.14),.06),.1);
  d=max(d,-(length((vec3(x,p.yz)-vec3(.18,.2,.36))/vec3(.13,.085,.13))-1.)*.085);
  d=smin(d,rod(p,vec3(0.,.34,.32),vec3(0.,-.1,.44),.055,.115),.07);
  d=smin(d,length((vec3(x,p.yz)-vec3(.09,-.13,.38))/vec3(.075,.05,.07))*.05-.05,.04);
  d=smin(d,min(block(p-vec3(0.,-.36,.3),vec3(.2,.035,.1),.03),block(p-vec3(0.,-.46,.29),vec3(.18,.035,.1),.03)),.035);
  d=smin(d,block(p-vec3(0.,-.68,.2),vec3(.27,.12,.18),.1),.1);
  d=smin(d,block(vec3(x,p.yz)-vec3(.42,.02,-.02),vec3(.055,.4,.1),.045),.04);
  return vec2(d*.85,1.);
 }
 vec2 wood1(vec3 p){
  float r=length(p.xz),x=abs(p.x),z=p.z-sqrt(max(0.,.25-x*x))*.94;
  float d=max(r-.5-.03*sin(p.y*9.),abs(p.y)-.93)-.03;
  vec2 e1=vec2(x-.2,p.y-.24),lips=abs(p.xy-vec2(0.,-.38))-vec2(.3,.13);
  float lip=length(max(lips,0.))+min(max(lips.x,lips.y),0.)-.05,eye=length(e1);
  // Holes for the eyes and the mouth.
  d=max(d,-max(min(eye-.1,lip+.045),abs(z)-.17));
  vec2 found=vec2(d,1.);
  float ring=length(vec2(eye-.135,z))-.05,mouth=length(vec2(abs(lip)-.01,z))-.045;
  float brow=block(vec3(x-.2,p.y-.47+.55*(x-.2)*(x-.2)-.12*x,z),vec3(.24,.055,.09),.04);
  float nose=block(vec3(p.x,p.y+.02,z-.02),vec3(.1-.12*(p.y+.05),.15,.1),.05);
  float teeth=max(max(abs(fract(p.x*7.5)-.5)/7.5-.045,abs(abs(p.y+.38)-.085)-.05),max(abs(z+.05)-.05,x-.27));
  if(ring<found.x)found=vec2(ring,2.);
  if(mouth<found.x)found=vec2(mouth,3.);
  if(brow<found.x)found=vec2(brow,4.);
  if(nose<found.x)found=vec2(nose,5.);
  if(teeth<found.x)found=vec2(teeth,6.);
  // Feathers cut into the crown.
  float a=atan(p.x,p.z),crown=max(abs(r-.5)-.05,abs(p.y-.82-.07*abs(sin(5.*a)))-.12);
  if(crown<found.x)found=vec2(crown,mod(floor(a*1.5915+.5),2.)<1.?2.:3.);
  found.x*=.75;
  return found;
 }
 vec2 body(vec3 p){return style.x==20.?stone1(p):wood1(p);}
 void main(){`+traced(22,1.12)+`
  vec4 a1=texture(grain,p.xy*.5+p.z*vec2(.3,.21)+own*.23),b1=texture(grain,p.xy*1.7+p.zy*.9+own*.1);
  if(style.x==20.){
   // Tuff: full of holes, streaked by rain, grown with lichen.
   float pits=smoothstep(.6,.78,b1.r)*.8+smoothstep(.66,.8,a1.g)*.4;
   n=normalize(n+.75*(b1.rgb-.5)+.5*(a1.gbr-.5));N=B*n;
   float streak=texture(grain,vec2(p.x*1.4+p.z,p.y*.12)+own).r;
   vec3 stone=shade.rgb*(1.+.6*night)*(.55+.6*a1.r)*(.72+.5*streak)*(1.-.55*min(1.,pits));
   float moss=smoothstep(.56,.72,a1.b*.35+a1.r*.5+.28*n.y+.1*streak);
   stone=mix(stone,mix(vec3(.3,.27,.1),vec3(.42,.42,.3),b1.g),moss*.65);
   c=stone*1.25*fall1(n,N,home,room,open*open*(1.-.4*min(1.,pits)));
   // Some still have their eyes, of coral and red scoria.
   vec2 e1=vec2(abs(p.x)-.18,p.y-.2);
   if(mod(own,3.)<1.&&p.z>.12&&n.z>.1){
    float white=smoothstep(.02,-.02,length(e1/vec2(1.25,.8))-.075),red=smoothstep(.01,-.01,length(e1)-.03);
    c=mix(c,mix(vec3(.85,.82,.74),vec3(.4,.05,.02),red)*fall1(n,N,home,room,.8),white);
   }
   c+=stone*(.3*pow(1.-max(0.,dot(E,N)),3.)*diffuse(home.xy+N.xy*b.w*1.4)+vec3(.5,.62,1.)*night*(.3+.9*max(0.,dot(n,lampward)))*open*.6);
  }else{
   float line=.5+.5*sin(60.*(length(p.xz)*.3+p.x*.6)+14.*a1.r+7.*texture(grain,vec2(p.x*1.2,p.y*.1)+own).r);
   vec3 wood=shade.rgb*mix(.5,1.15,line)*(.8+.4*a1.g),ink=is==2.?vec3(.02,.42,.4):is==3.?vec3(.62,.04,.025):is==4.?vec3(.85,.5,.05):is==5.?vec3(.62,.04,.025):vec3(.86,.8,.62);
   if(is>1.5)wood=mix(ink,wood,smoothstep(.62,.72,b1.r)*.8);
   n=normalize(n+.25*(b1.rgb-.5));N=B*n;
   c=wood*fall1(n,N,home,room,open);
   vec3 out1=reflect(-E,N);
   c+=sky(out1,.2)*(.025+.25*pow(1.-max(0.,dot(E,N)),4.))+key.rgb*.12*pow(max(0.,dot(out1,SUN)),18.);
   // The ember lights the holes, and their rims from inside.
   float z=p.z-sqrt(max(0.,.25-p.x*p.x))*.94,eye=length(vec2(abs(p.x)-.2,p.y-.24)),I=wish.w;
   vec2 lips=abs(p.xy-vec2(0.,-.38))-vec2(.3,.13);
   float hole=min(eye-.1,max(lips.x,lips.y)),in1=smoothstep(.03,-.09,z)*smoothstep(.06,-.03,hole)*step(0.,p.z);
   c+=I*vec3(1.6,.5,.08)*(in1*2.4*(.7+.6*b1.r)+.35*exp(-18.*max(0.,hole))*step(0.,p.z));
  }`+ends,stands(.3));
 // Drinks: layered, minty and iced ones in glass, beer in wood, a mule in
 // copper, a coconut, and a goblet of silver.
 const drinks=g.pass(surface+seen+rough1+`
 float kind1(){return mod(wish.x,8.);}
 float wide(float y){
  float k=kind1();
  if(k<1.)return .36+.2*smoothstep(-.5,.1,y)-.12*smoothstep(.0,.5,y)+.1*smoothstep(.35,.66,y);
  if(k<2.)return .52-.1*smoothstep(.4,.52,y);
  if(k<3.)return .46+.08*y;
  if(k<4.)return .5+.07*cos(y*2.6);
  if(k<5.)return .5-.05*y*y*3.;
  if(k<6.)return .7*sqrt(max(.02,1.-sq((y+.02)/.72)));
  if(k<7.)return y<-.2?.1+.32*smoothstep(-.52,-.72,y):.16+.42*sqrt(max(0.,min(1.,(y+.24)/.55)));
  return .47+.05*smoothstep(.0,.6,y);
 }
 vec2 body(vec3 p){
  float k=kind1(),r=length(p.xz),top=k>=5.&&k<6.?.3:.62;
  vec2 q=vec2(r-wide(clamp(p.y,-.74,top)),abs(p.y-.5*(top-.74))-.5*(top+.74));
  vec2 found=vec2((length(max(q+.03,0.))+min(max(q.x+.03,q.y+.03),0.)-.03)*.8,1.);
  if((k>=1.&&k<2.)||(k>=3.&&k<5.)){
   float ear=(length(vec2(length((p.xy-vec2(.58,-.02))*vec2(1.,.8))-.25,p.z))-.06)*.85;
   ear=max(ear,wide(p.y)-r-.03);
   if(ear<found.x)found=vec2(ear,5.);
  }
  if(k<3.||k>=5.&&k<6.){
   float straw=rod(p,vec3(-.1,-.1,0.),vec3(-.36,1.02,-.05),.035,.035);
   if(straw<found.x)found=vec2(straw,2.);
  }
  if(k<1.||k>=2.&&k<3.||k>=4.&&k<5.){
   // A slice of fruit on the brim.
   vec3 v=p-vec3(.42,top+.05,.1);v.xz=mat2(.8,.6,-.6,.8)*v.xz;
   vec2 w=vec2(length(v.xy)-.24,abs(v.z)-.03);
   float slice=length(max(w,0.))+min(max(w.x,w.y),0.)-.01;
   if(slice<found.x)found=vec2(slice,3.);
  }
  if(k>=5.&&k<6.||k<1.){
   // A paper parasol.
   vec3 v=p-vec3(.22,.92,-.05);v.xy=mat2(.92,.39,-.39,.92)*v.xy;
   float a=atan(v.x,v.z),R=length(v.xz),shade1=max(abs(v.y+.42*R)-.012,R-.36-.015*cos(a*8.))*.8;
   float stick=rod(v,vec3(0.),vec3(0.,-.75,0.),.012,.012);
   if(shade1<found.x)found=vec2(shade1,4.);
   if(stick<found.x)found=vec2(stick,6.);
  }
  if(k>=3.&&k<4.){
   float head=length((p-vec3(0.,.62,0.))*vec3(1.,1.5,1.))-.47-.035*sin(p.x*13.)*sin(p.z*12.+1.);
   head=smin(head,length(p-vec3(-.3,.42,.4))-.1,.12);
   if(head*.6<found.x)found=vec2(head*.6,7.);
  }
  return found;
 }
 vec3 poured(float y,float swirl1){
  float k=kind1(),t=clamp((y+.7)/1.15+.08*(swirl1-.5),0.,1.);
  if(k<1.)return mix(mix(vec3(.85,.02,.03),vec3(1.,.28,.01),smoothstep(.05,.4,t)),vec3(1.,.66,.04),smoothstep(.4,.95,t));
  if(k<2.)return mix(vec3(.3,.62,.16),vec3(.72,.9,.48),t);
  if(k<3.)return mix(vec3(.0,.09,.62),vec3(.02,.72,.9),smoothstep(0.,.9,t));
  if(k>=7.)return mix(vec3(.85,.05,.35),vec3(1.,.55,.6),t);
  return vec3(.9,.45,.05);
 }
 void main(){`+traced(22,1.16)+`
  float k=kind1(),a=atan(p.x,p.z);
  vec4 a1=texture(grain,vec2(a*.4,p.y*.5)+own*.21),b1=texture(grain,vec2(a*1.3,p.y*1.6)+own*.11);
  vec3 light=fall1(n,N,home,room,open),out1=reflect(-E,N),near=diffuse(home.xy+N.xy*b.w*.5);
  float turned=max(0.,dot(E,N)),fresnel=.04+.8*pow(1.-turned,4.);
  bool glass=k<3.||k>=7.;
  if(is==1.&&glass){
   // Through the glass: from the top down onto the drink, or in at the side.
   float level=.4+.02*sin(clock*1.7+own)+.05*candle.x*p.x,R=wide(p.y);
   vec3 q=p;
   bool over=n.y>.6;
   if(over)q=p+ahead*max(0.,(p.y-level)/max(.15,-ahead.y));
   bool in1=over?length(q.xz)<wide(level)-.04:p.y<level;
   vec3 through=refract(ahead,n,.75),behind=B*through;
   vec3 clear=diffuse(home.xy+behind.xy*b.w*1.2)*.9+room*.5+sky(behind,.2)*.12;
   if(in1){
    float swirl1=texture(grain,q.xy*.35+vec2(0.,clock*.012)+own).r,far1=over?.5:2.*R*max(.15,-dot(through,vec3(n.x,0.,n.z)));
    vec3 hue=poured(q.y,swirl1),thick1=exp(-(1.-hue)*far1*3.2);
    c=thick1*clear+hue*(light*.55+near*.35+key.rgb*.3*pow(max(0.,dot(ahead,-lampward)*.5+.5),3.))*(1.-thick1*.6);
    // Ice, bubbles on their way up, and leaves of mint.
    vec2 g1=vec2(over?q.x:a*.55,over?q.z:q.y)*3.4+own,cell=floor(g1),f=fract(g1)-.5;
    float h=fract(sin(dot(cell,vec2(12.9,78.2))+own)*437.5),t=h*6.;f=mat2(cos(t),sin(t),-sin(t),cos(t))*f;
    float cube=max(abs(f.x),abs(f.y))-.33;
    if((k>=2.||k>=1.)&&(over||q.y>-.05)&&h>.3){
     float edge1=smoothstep(.05,0.,abs(cube)),in2=smoothstep(.02,-.02,cube);
     c=mix(c,c*1.15+.22*(clear+light),in2*.7)+edge1*(near*.35+key.rgb*.12+room*.2);
    }
    vec2 up=vec2(a*3.2,q.y*5.-clock*(.35+.2*h));vec2 u=fract(up)-.5;float w=fract(sin(dot(floor(up),vec2(39.3,11.1)))*437.5);
    if(!over)c+=smoothstep(.1,.04,abs(length(u-.3*(w-.5))-.1*w))*step(.45,w)*(near*.4+room*.25+key.rgb*.1);
    if(k>=1.&&k<2.){
     float leaf=cutout(1,(f+.1)*2.8,.2);
     c=mix(c,vec3(.03,.24,.04)*(light+near),smoothstep(.06,-.06,leaf)*step(.45,fract(h*7.)));
    }
    c+=smoothstep(.02,.0,abs(q.y-level))*(near*.4+room*.4)*float(!over);
   }else c=clear*vec3(.82,.92,.9);
   // The wall of the glass, its foot and its brim.
   float brim=smoothstep(.05,.0,abs(p.y-.6))+smoothstep(-.6,-.72,p.y);
   if(k>=1.&&k<2.)brim+=.5*smoothstep(.012,.0,abs(abs(fract(p.y*9.)-.5)-.25)/9.)*step(.4,p.y);
   c+=brim*.25*(near+room+key.rgb*.3);
   c=c*(1.-fresnel)+sky(out1,.05)*fresnel+window(out1,.03)*.12;
   c+=near*.5*pow(1.-turned,3.);
  }else if(is==1.||is==5.){
   vec3 metal=k>=4.&&k<5.?vec3(.98,.3,.1):vec3(.72,.75,.8);
   bool cup=n.y>.7&&p.y>.0&&length(p.xz)<wide(p.y)-.05&&is==1.;
   if(k>=3.&&k<4.){
    // Staves held by two iron hoops.
    float stave=abs(fract(a*2.2282)-.5),hoop=smoothstep(.008,-.008,abs(abs(p.y+.06)-.4)-.055)*step(is,1.5);
    vec3 wood=vec3(.33,.16,.06)*(.6+.7*texture(grain,vec2(a*2.,p.y*.18)+floor(a*2.2282)*.37).r)*(.35+.65*smoothstep(.5,.45,stave));
    c=wood*light+.03*sky(out1,.2);
    c=mix(c,vec3(.13,.13,.14)*light+.35*vec3(.5,.52,.56)*sky(out1,.18),hoop);
   }else if(k>=5.&&k<6.){
    // Half a coconut: fibre outside, white within, milk in it.
    float rind1=length(p.xz)/wide(p.y);
    c=vec3(.13,.065,.03)*(.5+1.1*texture(grain,vec2(a*3.,p.y*.5)).r)*light;
    if(n.y>.6)c=rind1>.84?vec3(.9,.88,.82)*light:mix(vec3(.92,.86,.74),vec3(1.,.62,.3),.5*a1.r)*(light+near*.3)+.05*sky(out1,.03);
   }else{
    // Beaten metal.
    vec2 g1=vec2(a*3.2,p.y*7.);g1.x+=.5*mod(floor(g1.y),2.);vec2 f=fract(g1)-.5;
    float dent=k<5.?.5:.12;
    n=normalize(n+dent*vec3(f.x*cos(a),f.y,-f.x*sin(a)));N=B*n;out1=reflect(-E,N);
    c=metal*(polished(out1,.09)+diffuse(home.xy+out1.xy*b.w*1.3)*.8+near*.3+light*.1);
    if(k>=6.)c*=1.-.5*smoothstep(.02,.0,abs(abs(p.y-.18)-.12));
   }
   if(cup&&!(k>=5.&&k<6.)){
    vec3 hue=k<5.?vec3(.85,.8,.45):vec3(.35,.01,.04);
    c=hue*(light*.8+near*.4)+sky(vec3(0.,.2,1.),.05)*.05;
    vec2 f=fract(p.xz*3.2+own)-.5;
    if(k<5.)c=mix(c,c*1.2+.25*(near+room+key.rgb*.3),smoothstep(.03,-.03,max(abs(f.x),abs(f.y))-.3));
   }
  }else if(is==2.){
   c=mix(vec3(.95),shade.rgb,step(.5,fract(p.y*5.+a*.16)))*light+.06*sky(out1,.1);
  }else if(is==3.){
   vec3 v=p-vec3(.42,.67,.1);v.xz=mat2(.8,.6,-.6,.8)*v.xz;
   float r=length(v.xy),t=abs(fract(atan(v.y,v.x)*1.2732)-.5);
   vec3 rind1=k<1.?vec3(1.,.36,.01):k<3.?vec3(1.,.74,.05):vec3(.2,.55,.04),meat=mix(rind1,vec3(1.,.9,.6),.3);
   vec3 fruit=r>.215?rind1:r>.185||t>.46||r<.03?vec3(.98,.95,.82):meat*(.8+.4*b1.r);
   c=fruit*(light+near*.35)+.05*sky(out1,.05);
  }else if(is==4.){
   vec3 v=p-vec3(.22,.92,-.05);v.xy=mat2(.92,.39,-.39,.92)*v.xy;
   float t=atan(v.x,v.z)*1.2732,R=length(v.xz);
   vec3 paper=mix(shade.rgb,vec3(.98,.93,.8),step(.5,fract(t*.5)));
   paper=mix(paper,vec3(.1,.35,.5),smoothstep(.02,.0,abs(R-.26)-.015));
   c=paper*(light+near*.4)*(.75+.25*smoothstep(.0,.06,abs(fract(t)-.5)));
  }else if(is==7.){
   c=vec3(.97,.92,.8)*(light*.95+near*.3)*(.8+.3*b1.r);
  }else c=vec3(.6,.42,.2)*light;`+ends,stands(.52));
 // Small living things: a starfish, an ammonite, a scarab, a goldfish, a
 // toadstool, a strawberry, a butterfly and a flower.
 const specimens=g.pass(surface+seen+rough1+`
 float kind1(){return mod(wish.x,8.);}
 float blob(vec3 p,vec3 c,vec3 r){return (length((p-c)/r)-1.)*min(r.x,min(r.y,r.z));}
 vec2 nearer(vec2 a,vec2 c){return a.x<c.x?a:c;}
 float five(float a){return mod(a+.6283,1.2566)-.6283;}
 // Where along the shell's spiral this is, and how far out that whorl lies.
 vec2 whorl(vec3 p){
  float r=length(p.xy),a=atan(p.x,p.y),n=min(0.,floor((log(max(r,.03)/.5)/.118-a)/6.2832+.5));
  return vec2(a+6.2832*n,.5*exp(.118*(a+6.2832*n)));
 }
 vec2 body(vec3 p){
  float k=kind1(),r=length(p.xy),a=atan(p.x,p.y),x=abs(p.x);
  if(k<1.){
   float t=five(a),bend=.1*sin(2.*a+wish.x);
   vec3 q=vec3(r*sin(t),r*cos(t),p.z-bend*r);
   return vec2((rod(q,vec3(0.),vec3(0.,.86,0.),.25,.07)-.012*sin(q.y*34.)*sin(q.x*40.))*.8,1.);
  }
  if(k<2.){
   vec2 w=whorl(p);
   return vec2((length(vec2(r-w.y,p.z*.95))-w.y*(.35+.018*sin(w.x*13.)))*.72,1.);
  }
  if(k<3.){
   vec3 q=vec3(x,p.yz);
   vec2 found=vec2(blob(p,vec3(0.,-.17,0.),vec3(.5,.62,.36))+.03*smoothstep(.04,0.,x),1.);
   found=nearer(found,vec2(min(blob(p,vec3(0.,.47,0.),vec3(.42,.2,.28)),blob(p,vec3(0.,.69,0.),vec3(.22,.15,.16))),2.));
   float legs=min(rod(q,vec3(.3,.4,-.05),vec3(.74,.66,-.1),.06,.03),min(rod(q,vec3(.4,.02,-.05),vec3(.88,-.02,-.12),.06,.03),rod(q,vec3(.38,-.35,-.05),vec3(.74,-.74,-.12),.06,.03)));
   legs=min(legs,rod(p,vec3(0.,.78,.05),vec3(0.,1.,.2),.06,.025));
   found=nearer(found,vec2(legs,3.));found.x*=.85;
   return found;
  }
  if(k<4.){
   p.z+=.1*sin(3.*p.x);
   vec2 v=p.xy+vec2(.36,0.);
   float way=atan(abs(v.y),-v.x),fan=max(length(v)-.62+.2*cos(way*3.6),(way-.95)*length(v));
   vec2 found=vec2(blob(p,vec3(.18,0.,0.),vec3(.58,.35,.25)),1.);
   found=nearer(found,vec2(max(fan,abs(p.z-.06*sin(v.y*12.))-.018)*.7,2.));
   found=nearer(found,vec2(min(blob(p,vec3(.08,.34,0.),vec3(.3,.2,.03)),blob(p,vec3(.15,-.33,.1),vec3(.14,.17,.03)))*.8,2.));
   return nearer(found,vec2(length(vec3(p.x-.54,p.y-.08,abs(p.z)-.15))-.075,3.));
  }
  if(k<5.){
   vec2 found=vec2(max(blob(p,vec3(0.,.22,0.),vec3(.76,.56,.76)),.16+.1*length(p.xz)-p.y),1.);
   found=nearer(found,vec2(rod(p,vec3(0.,-.7,0.),vec3(.03,.3,0.),.25,.15),2.));
   found=nearer(found,vec2(max(abs(length(p.xz)-.2-.35*max(0.,.02-p.y))-.03,abs(p.y+.09)-.1),2.));found.x*=.8;
   return found;
  }
  if(k<6.){
   float w=.55+.24*p.y,l=length(p.xz),t=atan(p.x,p.z);
   vec2 found=vec2((length(vec3(p.x/w,(p.y+.08)/.78,p.z/w))-1.)*.4,1.);
   found=nearer(found,vec2(max(abs(p.y-.7+.35*l*l)-.03,l-.22-.36*abs(cos(2.5*t)))*.6,2.));
   return nearer(found,vec2(rod(p,vec3(0.,.65,0.),vec3(.1,1.,0.),.05,.035),2.));
  }
  if(k<7.){
   vec2 u=mat2(.8,-.6,.6,.8)*(vec2(x,p.y)-vec2(.47,.34));
   float wing=min((length(u/vec2(.55,.32))-1.)*.32,(length((vec2(x,p.y)-vec2(.34,-.36))/vec2(.31,.37))-1.)*.31);
   vec2 found=vec2(max(wing,abs(p.z-.4*x)-.018)*.8,1.);
   vec3 q=vec3(x,p.yz);
   return nearer(found,vec2(min(rod(p,vec3(0.,-.4,.03),vec3(0.,.34,.05),.045,.075),rod(q,vec3(.02,.38,.05),vec3(.2,.78,.16),.014,.018)),2.));
  }
  float t=five(a);
  vec2 q=vec2(r*sin(t),r*cos(t));
  vec2 found=vec2(max((length((q-vec2(0.,.5))/vec2(.36,.47))-1.)*.33,abs(p.z-.4*r*r+.25*q.x)-.028)*.7,1.);
  return nearer(found,vec2(rod(p,vec3(0.),vec3(.04,.08,.5),.05,.06),2.));
 }
 void main(){`+traced(22,1.1)+`
  float k=kind1(),turned=max(0.,dot(E,N));
  vec4 a1=texture(grain,p.xy*.6+own*.23),b1=texture(grain,p.xy*1.9+p.zy*.6);
  vec3 out1=reflect(-E,N),near=diffuse(home.xy+N.xy*b.w*.5),paint1=shade.rgb,film1=.5+.5*cos(6.2832*(turned*.8+.13*own+vec3(0.,.33,.67)));
  float shine=.05,thin=0.;
  if(k<1.){
   float t=five(atan(p.x,p.y)),r=length(p.xy);
   vec2 g1=vec2(r*sin(t),r)*11.;vec2 f=fract(g1)-.5;
   paint1=mix(paint1*(.7+.6*a1.g),vec3(1.,.86,.6),smoothstep(.3,.18,length(f))*.8);
   n=normalize(n+vec3(f,0.)*.7);N=B*n;
  }else if(k<2.){
   vec2 w=whorl(p);
   float rib=.5+.5*sin(w.x*13.);
   paint1=mix(paint1*(.45+.8*rib),film1*vec3(1.,.85,.75),.38+.3*b1.g);shine=.25;
  }else if(k<3.){
   vec3 beetle=mix(paint1,film1*vec3(.2,1.,.7),.55);
   paint1=is>2.5?vec3(.03,.035,.04):beetle*(1.-.35*step(is,1.5)*smoothstep(.3,.5,abs(fract(abs(p.x)*9.)-.5)));shine=.8;
  }else if(k<4.){
   vec2 g1=vec2(p.x*9.,p.y*9.);g1.x+=.5*mod(floor(g1.y),2.);
   float scale1=length(fract(g1)-vec2(.2,.5));
   paint1=is>2.5?vec3(.01):is>1.5?mix(paint1,vec3(1.,.75,.45),.5+.5*sin(26.*atan(p.y,-p.x-.3))):mix(vec3(1.,.9,.75),paint1,smoothstep(-.3,.05,p.y+.2*(a1.r-.5)))*(.75+.4*smoothstep(.7,.3,scale1));
   shine=is>2.5?.6:.25;thin=is==2.?.8:.1;
  }else if(k<5.){
   vec2 g1=vec2(atan(p.x,p.z)*1.9099,p.y*4.6);g1.x+=.5*mod(floor(g1.y),2.);
   float h=fract(sin(dot(floor(g1),vec2(12.9,78.2))+own)*437.5);
   paint1=is<1.5?mix(paint1,vec3(.96,.93,.85),smoothstep(.05,-.02,length((fract(g1)-.5)*vec2(1.,.75))-.14-.16*h)*step(.2,p.y)):vec3(.9,.84,.7)*(.8+.3*b1.r);
   if(is<1.5&&n.y<-.3)paint1=vec3(.85,.76,.6)*(.7+.3*sin(60.*atan(p.x,p.z)));
   thin=.35;shine=.12;
  }else if(k<6.){
   vec2 g1=vec2(atan(p.x,p.z)*2.2282,p.y*6.);g1.x+=.5*mod(floor(g1.y),2.);
   vec2 f=(fract(g1)-.5)*vec2(1.,.6);
   float seed=smoothstep(.11,.07,length(f*vec2(1.5,1.)));
   if(is<1.5){n=normalize(n-vec3(f.x,f.y,0.)*1.1*smoothstep(.3,.1,length(f)));N=B*n;}
   paint1=is>1.5?vec3(.07,.3,.03)*(.7+.6*b1.g):mix(mix(paint1,vec3(1.,.5,.3),smoothstep(.45,.8,p.y)*.6),vec3(1.,.75,.25),seed);thin=.25;shine=.16;
  }else if(k<7.){
   vec2 v=vec2(abs(p.x),p.y);
   float rimmed=smoothstep(.5,.98,length(v*vec2(1.,.95))),vein=smoothstep(.045,.0,abs(fract(atan(v.y+.05,v.x)*3.2)-.5)*length(v));
   paint1=is>1.5?vec3(.03,.025,.03):mix(mix(paint1,film1*vec3(.15,.6,1.3),.45)*(.75+.5*length(v)),vec3(.012),clamp(max(rimmed,.8*vein),0.,1.));
   paint1=mix(paint1,vec3(.95),step(is,1.5)*smoothstep(.04,.02,length(v-vec2(.82,.56)))+0.);shine=.3;thin=.5;
  }else{
   float r=length(p.xy);
   paint1=is>1.5?vec3(1.,.72,.12):mix(vec3(1.,.72,.1),mix(paint1,vec3(1.,.92,.9),smoothstep(.45,.95,r)*.75),smoothstep(.1,.4,r))*(.88+.2*sin(30.*five(atan(p.x,p.y))));thin=.7;
  }
  vec3 light=fall1(n,N,home,room,open);
  c=paint1*light*(1.-.5*shine)+paint1*(near*.6+key.rgb*.35*max(0.,-dot(n,lampward)))*thin;
  c+=mix(vec3(1.),paint1*2.,shine)*polished(out1,.12)*shine*.9+sky(out1,.15)*.5*pow(1.-turned,4.);`+ends,stands(.42));
 // Ice stands with what it holds, or turns with it if that rolls.
 const encloses=blue=>outline(upright.replaceAll('IO','out')+`
 flat out float frozen;`,`
  frozen=iced(bead);
  if(frozen<=0.||(texelFetch(pieces,ivec2(bead,26),0).w<-2.)!=${blue}){gl_Position=vec4(2.);return;}
  candle=texelFetch(pieces,ivec2(bead,18),0);
  bool stood=style.x>16.5||style.x==15.;
  vec3 E=cross(U,V);
  float lean=stood?candle.x:0.,turn1=stood?candle.y+.5*sin(wish.x*2.4):0.;
  vec3 rise=-.9*V+.436*E,front=.9*E+.436*V,X=cos(lean)*U-sin(lean)*rise,Y=sin(lean)*U+cos(lean)*rise;
  B=mat3(cos(turn1)*X-sin(turn1)*front,Y,sin(turn1)*X+cos(turn1)*front);
  if(!stood){
   vec4 spun=texelFetch(pieces,ivec2(bead,3),0);
   B=mat3(turn(spun,vec3(1.,0.,0.)),turn(spun,vec3(0.,1.,0.)),turn(spun,vec3(0.,0.,1.)));
  }
  across=U*B;down=V*B;start=E*B*2.;ahead=-E*B;lampward=SUN*B;`,'1.72');
 // A block of clear ice round whatever stands there. It shows its far edges
 // bent, cracks that catch the light, a cloud of small bubbles in the middle
 // and frost, and rounds off as it melts.
 const clearIce=g.pass(surface+seen+`flat in float frozen;`+rough1+`
 vec2 body(vec3 p){
  float melt=1.-frozen;
  vec3 half1=iceHalf(bead)*vec3(1.,.94+.1*fract(wish.x*.37),1.);
  float dents=.02*sin(p.x*6.+wish.x)*sin(p.y*5.+2.*wish.x)*sin(p.z*7.)*(1.+2.*melt);
  return vec2((block(p,half1,.1+.34*melt)+dents)*.92,1.);
 }
 void main(){`+traced(16,1.75)+`
  float H=iceHalf(bead),turned=max(0.,dot(E,N));
  vec4 a1=texture(grain,p.xy*.5+p.z*vec2(.37,.21)+own*.29),b1=texture(grain,p.xy*1.7+p.zy*.8+own*.1);
  n=normalize(n+.16*(a1.rgb-.5)+.06*(b1.rgb-.5));N=B*n;
  vec3 out1=reflect(-E,N),d=refract(ahead,n,.763),near=diffuse(home.xy+N.xy*b.w*.6),through=diffuse(b.xy+(B*d).xy*b.w);
  // Where the ray leaves, and how close that is to an edge.
  vec3 far1=(sign(d)*H-p)/d;
  float t=max(0.,min(far1.x,min(far1.y,far1.z)));
  vec3 q=abs(p+d*t)/H,w=abs(p)/H;
  float mid1=q.x+q.y+q.z-max(q.x,max(q.y,q.z))-min(q.x,min(q.y,q.z)),mid2=w.x+w.y+w.z-max(w.x,max(w.y,w.z))-min(w.x,min(w.y,w.z));
  vec3 glow1=near*.8+through*.6+room*.8+key.rgb*.1;
  float a=.08+.06*t;
  c=vec3(.5,.8,.95)*glow1*a;
  float edge1=smoothstep(.86,.97,mid1)*.4;
  c+=glow1*edge1;a+=edge1*.6;
  // Fine bubbles, thickest in the heart.
  for(int i=0;i<3;i++){
   vec3 s1=p+d*t*(.3+.2*float(i));
   float cloud=smoothstep(.5,.8,texture(grain,s1.xy*.42+s1.z*.31+own*.13).r)*exp(-2.6*dot(s1,s1)/(H*H)),bead1=smoothstep(.93,.99,texture(grain,s1.xy*.9+s1.zx*.23+own*.31).a);
   c+=glow1*(cloud*.2+bead1*.35);a+=cloud*.12+bead1*.2;
  }
  // Cracks: sheets inside that shine where they are met at a slant.
  for(int i=0;i<2;i++){
   vec3 m=normalize(sin(own*vec3(1.3,2.1,3.7)+float(i)*vec3(2.,4.1,1.7)));
   float s2=(.28*sin(own*5.+3.*float(i))-dot(m,p))/dot(m,d);
   if(s2>0.&&s2<t){
    vec3 z=p+d*s2;float tear=texture(grain,z.xy*.33+z.z*.4+own*.17).g;
    float sheet=smoothstep(.5,.62,tear+.22*length(z)/H-.12)*(.25+.75*pow(1.-abs(dot(m,d)),2.));
    vec3 hue=.6+.4*cos(6.2832*(dot(m,d)*2.+tear*2.+vec3(0.,.33,.67)));
    c+=glow1*hue*sheet*.42;a+=sheet*.22;
   }
  }
  // Frost creeps in from the edges and goes first.
  float frost1=smoothstep(.62,1.05,mid2+.7*(b1.r-.5)+.35*(a1.g-.5))*smoothstep(.35,.95,frozen);
  c+=vec3(.9,.96,1.)*fall1(n,N,home,room,open)*frost1*.5;a+=frost1*.42;
  float f=.04+.75*pow(1.-turned,4.);
  c+=sky(out1,.05)*f+window(out1,.04)*.1+key.rgb*(.9*pow(max(0.,dot(out1,SUN)),90.)+.12*pow(max(0.,dot(out1,SUN)),9.));
  a=clamp(a+f*.8,0.,.92);
  float under=smoothstep(.03,-.05,home.z);
  a*=mix(1.,.55,under)*smoothstep(0.,.14,frozen);
  color=vec4(stored(c/max(.12,a+.1)),a*cover);
 }`,encloses(false));
 // A block of ice round whatever stands there: deep turquoise, chipped at the
 // corners, cleft down its sides, a crisp white line along every edge, and a
 // crust of white ice that hangs in drips. Faces are smooth and a little
 // hollow, rims are worn round. It melts by losing more of its corners.
 const ice=g.pass(surface+seen+`flat in float frozen;`+rough1+`
 float some(float k){return fract(sin(wish.x*12.9898+k*78.233)*43758.5453);}
 float tri(float x){return abs(fract(x)-.5)*2.;}
 float smax(float a,float c,float k){return -smin(-a,-c,k);}
 vec2 body(vec3 p){
  float melt=1.-frozen,H=iceHalf(bead),d=block(p,H*vec3(1.,.93+.1*some(1.),1.),.17)+.014*sin(p.x*3.1+wish.x)*sin(p.y*2.7+2.*wish.x)*sin(p.z*2.9+.5);
  // Chips off five corners, each at a slant of its own and scooped out, the
  // way ice breaks.
  for(int i=0;i<5;i++){
   float k=float(i);
   vec3 m=normalize(vec3(i==1||i==3?-1.:1.,i>1&&i<4?-1.:1.,i==4?-1.:1.)*(.45+vec3(some(k+2.),some(k+5.),some(k+8.))));
   float in1=H*(dot(abs(m),vec3(1.))-.2-.4*some(k+11.)-.5*melt),wide1=H*(1.3+some(k+80.));
   d=smax(d,wide1-length(p-m*(in1+wide1)),.13);
  }
  // A jagged cleft part of the way down, narrowing as it goes in.
  float jag=.05*sin(p.y*5.+wish.x)+.025*sin(p.y*11.+2.*wish.x),ends1=smoothstep(-.9,-.1,p.y/H*(some(6.)<.5?-1.:1.));
  d=smax(d,(.06*ends1-.34*max(0.,-d)-abs(p.x+.25*p.z-H*(1.1*some(14.)-.55)-jag))*.8,.07);
  // The crust: over one corner of the top, down in points, and at the foot
  // across from it.
  vec3 q=p/H;q.x*=some(16.)<.5?-1.:1.;
  float u=q.z-q.x,t1=tri(u*.83+some(17.)),t2=tri(u*1.9+some(18.)),point1=-smin(-smoothstep(.25,1.,t1),-.6*smoothstep(.35,1.,t2),.2);
  float top1=min(q.y-.86+1.05*point1,.8*(q.x+.45*q.z+.2*sin(q.z*4.+wish.x)-.42)),foot=.8*min(-.74-q.y+.12*sin(u*4.+wish.x),q.z-q.x-1.05);
  // Swells from its edge to a round back.
  float crust=smax(top1,foot,.1),swell=clamp(2.2*crust,0.,1.);
  float laid1=H*.15*swell*(2.-swell)*(.72+.28*sin(q.x*4.3+wish.x)*sin(q.z*3.7+q.y*2.))*smoothstep(.1,.6,frozen);
  return vec2((d-laid1)*.7,crust>0.&&laid1>.0?2.:1.);
 }
 void main(){`+traced(24,1.75)+`
  float H=iceHalf(bead),turned=max(0.,dot(E,N)),a;
  vec4 a1=texture(grain,p.xy*.5+p.z*vec2(.37,.21)+own*.29),b1=texture(grain,p.xy*1.7+p.zy*.8+own*.1);
  if(is>1.5){
   // White ice, blue where it thins out and in its shade.
   vec3 near1=diffuse(home.xy+N.xy*b.w*.5)+room*.5;
   float thin1=smoothstep(.0,.09,body(p-n*.12).x/.7+.12),side1=clamp(.5-.5*dot(N,V)-.3*dot(N,U)+.25*(a1.g-.5),0.,1.);
   c=mix(vec3(.3,.6,.92),vec3(.96,1.,1.),smoothstep(.05,.75,side1))*(1.-.35*thin1*(1.-side1));
   c=c*(fall1(n,N,home,room,open)+key.rgb*.12)*mix(.8,1.05,night)+vec3(.1,.45,.8)*near1*thin1*.35;
   c+=key.rgb*.5*pow(max(0.,dot(reflect(-E,N),SUN)),40.)+sky(reflect(-E,N),.08)*.4*pow(1.-turned,3.);
   a=1.;
  }else{
   // How far this stands out from what is round it: edges, chips and the lips
   // of the clefts, which all go white.
   float bent=body(p-n*.16).x/.7+.16,lip=.62*smoothstep(.015,.1,bent),cleft=smoothstep(.6,.25,open);
   // Where it has cracked through: a hair of white, and light that fades away
   // from it on one side.
   float hair=0.,shift1=.12*(a1.b-.5);
   for(int i=0;i<3;i++){
    float k=float(i);
    vec3 m=normalize(vec3(some(k+30.),some(k+34.),some(k+38.))-.5);
    float w=dot(m,p)-H*.9*(some(k+42.)-.5)+.05*sin(dot(p,m.yzx)*5.+k)+.05*tri(dot(p,m.zxy)*2.3),run=smoothstep(.25,.6,tri(dot(p,m.zxy)*.8+k*.37));
    hair=max(hair,smoothstep(px*3.+.02,0.,abs(w))*run);shift1+=step(0.,w)*exp(-w*9.)*.3*run;
   }
   n=normalize(n+.14*(a1.rgb-.5));N=B*n;
   vec3 out1=reflect(-E,N),d=refract(ahead,n,.763),near=diffuse(home.xy+N.xy*b.w*.6),through=diffuse(b.xy+(B*d).xy*b.w);
   vec3 far1=(sign(d)*H-p)/d;
   float t=max(0.,min(far1.x,min(far1.y,far1.z)));
   vec3 q=abs(p+d*t)/H;
   float mid1=q.x+q.y+q.z-max(q.x,max(q.y,q.z))-min(q.x,min(q.y,q.z));
   vec3 glow1=near*.8+through*.7+room*.9+key.rgb*.2;
   // Pale where it faces up, deep blue where it turns away and lower down.
   float up=clamp(.47-.5*dot(N,V)-.3*dot(N,U)+.14*dot(N,E)+shift1,0.,1.);
   vec3 deep1=mix(vec3(.0,.07,.4),mix(vec3(.0,.32,.86),vec3(.1,.8,1.),smoothstep(.55,1.,up)),smoothstep(.08,.6,up));
   // Clearest in the middle, where what it holds is.
   a=(mix(.42,.74,smoothstep(.3,1.05,length(at)))+.08*smoothstep(.6,1.,up)+.1*smoothstep(.3,.0,up)+.35*cleft)*mix(.5,1.,frozen);
   c=deep1*glow1*mix(.72,1.5,night)*(1.-.55*cleft)*a;
   float vein=.55*hair+smoothstep(.86,1.,mid1)*.35;
   vec3 pale=vec3(.62,.96,1.)*glow1;
   c+=pale*vein*.55;a+=vein*.3;
   // Fine bubbles low down.
   float bubbles1=smoothstep(.9,.98,texture(grain,p.xy*1.1+p.zx*.7+own*.31).a)*smoothstep(.2,-.8,p.y/H);
   c+=pale*bubbles1*.5;a+=bubbles1*.3;
   c=mix(c,vec3(.93,1.,1.)*(fall1(n,N,home,room,1.)*.85+near*.3+key.rgb*.12),min(1.,lip)*.9);a=mix(a,.97,min(1.,lip)*.9);
   float f=.04+.6*pow(1.-turned,4.);
   c+=sky(out1,.05)*f+window(out1,.04)*.12+key.rgb*(1.1*pow(max(0.,dot(out1,SUN)),90.)+.14*pow(max(0.,dot(out1,SUN)),9.));
   a=clamp(a+f*.6,0.,.96);
   c/=max(.12,a);
  }
  a*=mix(1.,.6,smoothstep(.03,-.05,home.z))*smoothstep(0.,.14,frozen);
  color=vec4(stored(c),a*cover);
 }`,encloses(true));
 // What drifts down over the water, or lies on it: leaves, petals, clover and
 // hearts. Bats cross instead.
 const drifting=g.pass(common+lighting+cutouts+`
 uniform int shape;
 flat in vec4 leaf;
 flat in vec3 place1;
 void main(){
  float own=leaf.x,d=cutout(shape,uv,shape==5?leaf.w:fract(own*7.3)),px=fwidth(uv.y);
  float cover=smoothstep(px,-px,d);
  if(cover<=0.){color=vec4(0);return;}
  vec3 c=dyed(shape,uv,fract(own*13.7));
  c*=(mix(vec3(.42,.48,.52),vec3(.07,.08,.2),night)*skylight+lamp()*.75*leaf.y+diffuse(place1.xy)*1.1);
  color=vec4(stored(c),cover*leaf.z);
 }`,common+`
 uniform int shape;
 uniform float afloat;
 uniform vec2 scope;
 out vec2 uv;
 flat out vec4 leaf;
 flat out vec3 place1;
 void main(){
  float i=float(gl_InstanceID)+37.*float(shape);
  vec4 h=fract((i+.5)*vec4(.7548777,.5698403,.6180340,.3247180)+vec4(0.,0.,floor(i/7.)*.13,.5));
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  float turn=6.2832*h.w+clock*(h.x-.5)*mix(1.4,.12,afloat),flip=mix(cos(clock*(.8+h.y)+i),1.,afloat),shown=1.,z=.006,size=.02+.012*h.z,flap=0.;
  vec2 p;
  if(shape==5){
   // A bat: across, up and down, wings beating.
   float t=fract(h.x+clock*(.035+.02*h.w)),way=h.y<.5?-1.:1.;
   p=scope*vec2(1.25*way*(2.*t-1.),.85*(2.*h.z-1.))+vec2(0.,.12*sin(clock*1.3+i)+.05*sin(clock*3.1+2.*i));
   z=.75+.1*sin(clock+i);turn=.25*sin(clock*1.3+i);flip=1.;size=.045+.03*h.w;flap=sin(clock*(13.+4.*h.w)+i);
  }else if(afloat>0.){
   p=scope*(2.*fract(h.xy+vec2(.0021,-.0013)*clock*(1.+h.z))-1.)+.02*vec2(sin(.3*clock+i),cos(.23*clock+i));
   shown=smoothstep(1.,.96,max(abs(p.x)/scope.x,abs(p.y)/scope.y));
   // Not on the rim.
   shown*=smoothstep(.0,.03,abs(wall(p)-.047)-.06);
  }else{
   float fall=fract(h.z+clock*(.03+.022*h.w)),swing=sin(clock*(.9+.5*h.w)+i);
   z=1.1*(1.-fall);
   p=scope*1.1*(2.*fract(h.xy+vec2(.013,.004)*clock)-1.)+.07*vec2(swing,cos(clock*(.7+h.z)+2.*i));
   turn+=.7*swing;shown=smoothstep(0.,.07,fall)*smoothstep(1.,.93,fall);
  }
  float near=1./(1.-dot(camera.yz,vec2(p.y,z))*camera.w);
  leaf=vec4(h.y,.35+.65*abs(flip),shown*(1.-grown(.8,3.5)),flap);place1=vec3(p,z);
  vec2 q=vec2(uv.x*(abs(flip)*.85+.15),uv.y);
  q=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*q*vec2(1.,-1.);
  gl_Position=vec4(project(vec3(p,z))+q*vec2(1.,-1.)*size*near*camera.x/bounds,afloat>0.?.9997:0.,1.);
 }`);
 // Wrought iron round the rim: bars with spear heads, lancet arches, rings
 // and scrolls between posts. It rises out of the ground with the feast.
 const iron=g.pass(common+lighting+`
 flat in float spans;
 in vec3 spot;
 uniform float raised;
 float ring(vec2 v,float r){return abs(length(v)-r);}
 void main(){
  float x=uv.x*spans,y=uv.y,W=.44,H=.27;
  vec2 v=vec2((fract(x)-.5)*W,y*H);
  // Bars, seven to a span; heads reach higher in the middle.
  float n1=7.,u=(fract(x*n1)-.5)*W/n1,k=floor(fract(x)*n1)-3.,top=.215-.0042*k*k,bar=max(abs(u)-.0032,v.y-top);
  vec2 h=vec2(abs(u),v.y-top);
  float spear=max(h.x*1.+abs(h.y-.012)*.38-.0085,-h.y-.004);
  float d=min(bar,spear);
  d=min(d,max(h.x-.009,abs(h.y+.004)-.0025));
  d=min(d,min(abs(v.y-.03),min(abs(v.y-.142),abs(v.y-.172)))-.0032);
  // Rings between the upper rails, scrolls at the foot.
  float m=(fract(x*n1+.5)-.5)*W/n1;
  d=min(d,ring(vec2(m,v.y-.157),.0115)-.0022);
  vec2 s1=vec2(abs(m)-.0,v.y-.052);
  d=min(d,max(ring(s1-vec2(.011,0.),.0105)-.002,-.002-s1.y+.0));
  d=min(d,max(ring(s1-vec2(.011,.018),.0085)-.002,s1.y-.021));
  // Lancet arches between the bars.
  float w=W/n1*.5;
  if(v.y>.095&&v.y<.142)d=min(d,abs(length(vec2(abs(m)+w*.9,v.y-.095))-1.9*w)-.0024);
  // Posts with a cross on a ball.
  float t=(fract(x+.5)-.5)*W;
  vec2 q=vec2(abs(t),v.y);
  float post=max(q.x-.0095,v.y-.222);
  post=min(post,length(q-vec2(0.,.231))-.0125);
  post=min(post,min(max(q.x-.0032,abs(v.y-.254)-.016),max(q.x-.0115,abs(v.y-.257)-.0032)));
  post=min(post,max(q.x-.014,abs(v.y-.012)-.012));
  d=min(d,post);
  float px=max(fwidth(v.x),fwidth(v.y))*.6,cover=smoothstep(px,-px,d-.25*px);
  if(cover<=0.){color=vec4(0);return;}
  // Round in section, beaten, black, and lit by whatever glows near it.
  float round1=clamp(-d/.0045,0.,1.);
  vec4 beat=texture(grain,vec2(uv.x*9.,v.y*6.));
  vec3 near=diffuse(spot.xy),room=mix(vec3(.3,.36,.42),vec3(.05,.06,.19),night)*skylight;
  vec3 c=vec3(.014,.014,.018)*(room*2.+near*2.+lamp()*.9)*(.7+.6*beat.r);
  c+=(near*.42+room*.22+lamp()*.16)*smoothstep(.35,.9,round1)*smoothstep(.45,.7,beat.g+.2*beat.r);
  c=mix(c,vec3(.2,.065,.02)*(room+near+lamp()*.4),.6*smoothstep(.62,.74,beat.b));
  color=vec4(stored(c),cover*(1.-grown(.3,1.6)));
 }`,common+`
 uniform float raised;
 out vec2 uv;
 out vec3 spot;
 flat out float spans;
 // Round the rim from the middle of one side.
 vec2 round1(float s,float R,vec2 side){
  float arc=1.5708*R;
  for(int k=0;k<4;k++){
   vec2 a=k%2==0?side:side.yx,p;
   float run=2.*a.y;
   if(s<run+arc||k==3){
    if(s<run)p=vec2(a.x+R,s-a.y);
    else{float t=min(1.5708,(s-run)/R);p=vec2(a.x+R*cos(t),a.y+R*sin(t));}
    return k==0?p:k==1?vec2(-p.y,p.x):k==2?-p:vec2(p.y,-p.x);
   }
   s-=run+arc;
  }
  return vec2(0.);
 }
 void main(){
  const int cuts=132;
  int k=gl_VertexID%6;
  float R=.125+.118,along1=float(gl_VertexID/6+(k==1||k==2||k==4?1:0))/float(cuts);
  vec2 side=bounds-.125;
  float whole=4.*(side.x+side.y)+6.2832*R,up=k==2||k==4||k==5?1.:0.;
  spans=floor(whole/.68+.5);
  uv=vec2(along1,up);
  spot=vec3(round1(along1*whole,R,side),.42*(up-1.+raised));
  gl_Position=vec4(project(spot),-.7*dot(spot.yz,camera.yz)/max(bounds.x,bounds.y),1.);
 }`);
 // Fireworks, high over the water: a peony, a ring, a willow, a palm, one that
 // crackles, and a heart. bursts: where, how far along, and a number of its own.
 const rockets=g.pass(common+`
 flat in vec4 spark;
 void main(){
  float r=length(vec2(max(0.,abs(uv.x)-(1.-spark.w)),uv.y)/vec2(spark.w,1.));
  color=vec4(spark.rgb*(exp(-7.*r*r)+.25*exp(-60.*r*r)*2.)*smoothstep(-1.,.8,uv.x)*smoothstep(1.,.7,r),0.);
 }`,common+`
 uniform vec4 bursts[5];
 uniform vec3 sparkHues[5];
 uniform float sparks;
 out vec2 uv;
 flat out vec4 spark;
 void main(){
  int shell=gl_InstanceID/64,i=gl_InstanceID%64;
  vec4 it=bursts[shell];
  float t=it.z,f=float(i),kind=floor(it.w*6.),own=fract(f*.618+it.w);
  float z1=1.-(2.*f+1.)/64.,a=f*2.39996+it.w*9.;
  vec3 dir=vec3(sqrt(1.-z1*z1)*vec2(cos(a),sin(a)),z1);
  float reach=.34+.1*fract(it.w*17.),pull=.16,life=.8+.25*own;
  vec3 hue=sparkHues[shell];
  if(kind==1.){float b1=f*.0981748;dir=vec3(cos(b1),sin(b1),.35*sin(b1+it.w*6.));}
  else if(kind==2.){pull=.42;reach*=1.1;hue=vec3(1.,.62,.2);life=1.1;}
  else if(kind==3.){float arm=floor(f/8.)*.7854+it.w*5.;dir=normalize(vec3(cos(arm),sin(arm),.5))*(.55+.45*fract(f/8.));pull=.3;hue=mix(hue,vec3(1.,.7,.3),.5);}
  else if(kind==5.){float b1=f*.0981748;dir=vec3(16.*pow(sin(b1),3.),-(13.*cos(b1)-5.*cos(2.*b1)-2.*cos(3.*b1)-cos(4.*b1)),0.)/17.;hue=vec3(1.,.08,.2);}
  else dir*=.85+.15*own;
  if(kind==0.&&i%3==0){dir*=.55;hue=hue.brg;}
  float open=1.-exp(-3.6*t),before=1.-exp(-3.6*max(0.,t-(kind==2.?.16:.07)));
  vec3 middle=vec3(it.xy,.72),fall=vec3(0.,.55,-1.)*pull;
  vec3 p=middle+dir*reach*open+fall*t*t,back=middle+dir*reach*before+fall*sq(max(0.,t-(kind==2.?.16:.07)));
  vec2 head=project(p),tail=project(back),on=(head-tail)*bounds;
  float len=length(on),wide=.0065*camera.x;
  on=len>1e-5?on/len:vec2(1.,0.);
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  vec2 q=.5*(head+tail)*bounds+on*uv.x*(.5*len+wide)+vec2(-on.y,on.x)*uv.y*wide;
  float gone=smoothstep(life,.45*life,t),glint=kind==4.?step(.45,fract(sin(floor(clock*24.)*7.1+f*3.7)*43.7))*2.:1.;
  spark=vec4(mix(hue,vec3(1.,.95,.85),exp(-7.*t))*(2.2+5.*exp(-6.*t))*gone*glint*sparks,wide/(.5*len+wide));
  gl_Position=vec4(q/bounds,0.,1.);
 }`);
 return {pumpkins,eggs,tombs,idols,drinks,specimens,ice,clearIce,drifting,iron,rockets}
}
