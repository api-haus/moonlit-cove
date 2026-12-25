// Hair for slimes, of their own slime: one skin found by stepping, in the space
// of the slime below, that flows into its head. Milky within, so that light
// hangs in it, and clear at its edges.
function hairShaders(g,surface,placed,gelled,heaped1){
 const held=`
 const vec3 HELD=vec3(0.,1.62,0.);
 const float REACH=1.52;
`;
 const combed=surface+gelled.replaceAll('IO','in')+held+`
 // brim is where a hat sits on it, or zero.
 flat in float which,brim;
 float strand(vec3 p,vec3 a,vec3 c,float ra,float rc){
  vec3 v=p-a,w=c-a;float h=clamp(dot(v,w)/dot(w,w),0.,1.);
  return length(v-w*h)-mix(ra,rc,h);
 }
 float melt(float a,float c,float k){float h=max(0.,k-abs(a-c))/k;return min(a,c)-h*h*k*.25;}
 // The slime itself, near enough. See body.
 float head(vec3 p){
  float t=clamp(.5*p.y,.02,1.),q=t*(5.4+t*(-8.6+t*3.2)),slope=.25*(5.4+t*(-17.2+9.6*t));
  float d=(dot(p.xz,p.xz)-q)/(2.*sqrt(dot(p.xz,p.xz)+slope*slope+.02));
  return p.y>1.9?max(d,length(p-vec3(0.,1.72,0.))-.29):d;
 }
 float curls(vec3 p){
  float side=fract(own*.37)<.5?-1.:1.,up=max(0.,p.y-1.5);
  // Its tips trail when it moves, and never hang quite still.
  p.x+=(.55*jelly.x+.035*sin(clock*1.1+own))*up*(1.+up);
  p.x*=side;
  if(which<6.5){
   // A towering swoop: it leans out over one ear in a fat curl, heaps up in a
   // second dome behind, and ends in points on the brow. Combed all along.
   vec3 v=p-vec3(-.02,2.12,.2);v.xy=mat2(.966,-.259,.259,.966)*v.xy;
   float d=(length(v/vec3(.92,.42,.6))-1.)*.42;
   d=melt(d,strand(p,vec3(-.62,2.06,.22),vec3(-.98,1.62,.2),.33,.2),.14);
   d=melt(d,(length((p-vec3(.34,2.5,-.06))/vec3(1.2,.95,1.))-.4)*.9,.1);
   d=melt(d,strand(p,vec3(.02,2.02,.5),vec3(.3,1.44,.8),.26,.015),.07);
   d=melt(d,strand(p,vec3(.5,2.1,.42),vec3(.84,1.42,.5),.27,.02),.08);
   d=melt(d,strand(p,vec3(-.4,1.98,.5),vec3(-.34,1.6,.82),.18,.015),.06);
   return d*.85+.013*sin(30.*length(p.xy-vec2(.42,1.35))+5.*p.z);
  }
  if(which<7.5){
   // A great quiff swept to one side, a forelock, and a bun behind.
   float comb=.02*sin(15.*(p.y-.55*p.x)+3.*p.z);
   vec3 v=p-vec3(-.1,1.98,.2);v.xy=mat2(.95,.31,-.31,.95)*v.xy;
   float d=(length(v/vec3(.74,.36,.52))-1.)*.38;
   d=melt(d,strand(p,vec3(.36,2.02,.38),vec3(.72,1.66,.4),.25,.05),.16);
   d=melt(d,strand(p,vec3(-.52,1.86,.4),vec3(-.3,1.44,.76),.2,.03),.1);
   d=melt(d,strand(p,vec3(-.7,1.78,.1),vec3(-.88,1.3,.22),.2,.07),.12);
   return min(d,length((p-vec3(.24,2.34,-.12))/vec3(1.15,1.,1.))-.3)+comb*.6;
  }
  if(which<8.5){
   // A soft bob: round bangs down to just above the eyes, and a long lock before
   // each cheek that curls in.
   float turn=atan(p.x,p.z),far1=length(p.xz),side1=abs(turn),part=smoothstep(.1,.7,far1);
   float cell=(turn-.08-.2*(1.8-p.y))/.38,lobe=part*cos(3.1416*(cell-round(cell))),lock=part*cos(clamp((side1-1.02)/.34,-1.,1.)*1.5708);
   float tip1=lobe;lobe*=lobe;lock*=lock;
   float dome=length((p-vec3(0.,.98,0.))*vec3(1.,.97,1.))-1.02;
   vec2 fringe1=vec2(dome-.03-.07*lobe,max((1.48-.2*tip1-p.y)*.7,(side1-.86)*far1*.8));
   vec2 long1=vec2(dome-.05-.1*lock+.35*sq(max(0.,.85-p.y)),max((.62-.12*lock+.015*sin(clock*.8+own)-p.y)*.8,(.76-side1)*far1*.8));
   float d=length(max(fringe1+.09,0.))+min(max(fringe1.x,fringe1.y)+.09,0.)-.09;
   d=melt(d,length(max(long1+.1,0.))+min(max(long1.x,long1.y)+.1,0.)-.1,.05);
   return d*.7;
  }
  if(which<9.5){
   // A shaggy mop: two layers of thick locks, all swept one way, each lying
   // over its neighbour and coming to a soft point. Clear of the eyes.
   float turn=atan(p.x,p.z),far1=length(p.xz),part=smoothstep(.12,.6,far1),front=smoothstep(1.2,.5,abs(turn)),d=9.;
   float dome=length((p-vec3(0.,.98,0.))*vec3(1.,.97,1.))-1.02;
   for(int i=0;i<2;i++){
    float k=float(i),many=10.+2.*k,wide=6.2832/many,cell=(turn+.34*(1.9-p.y))/wide+.5*k,id=round(cell),u=2.*(cell-id);
    float some=fract(sin(mod(id,many)*12.9+k*4.1+floor(own*7.))*43.7);
    // Fuller on the side it is swept from.
    float ridge=part*(1.-u*u)*(.8-.35*u),hem=mix(1.22-.4*k,1.68-.24*k,front)-.14*some*(1.-.6*front)+.24*u*u+.012*sin(clock*(.6+.4*some)+6.*some);
    vec2 q=vec2(dome-.105+.07*k-.1*ridge,(hem-p.y)*.72)+.07;
    d=melt(d,length(max(q,0.))+min(max(q.x,q.y),0.)-.07,.035);
   }
   // One lock on the crown will not lie down.
   float bob=.04*sin(clock*1.1+own);
   d=melt(d,strand(p,vec3(-.02,1.98,.05),vec3(.08+bob,2.24,.06),.17,.13),.14);
   return melt(d,strand(p,vec3(.08+bob,2.24,.06),vec3(.4+1.6*bob,2.33,.12),.13,.03),.06)*.68;
  }
  if(which<10.5){
   // Spikes all over, in four rings about one on the crown, no two of a length.
   vec3 v=p-vec3(0.,1.32,0.);
   float turn=atan(v.x,v.z),flat1=length(v.xz),sway=.03*sin(clock*1.3+own);
   float d=strand(v,vec3(0.,.4,0.),vec3(sway,1.28,-.04),.24,.03);
   for(int i=0;i<4;i++){
    float k=float(i),many=5.+3.*k,wide=6.2832/many,id=round(turn/wide+.5*mod(k,2.)),mid=(id-.5*mod(k,2.))*wide;
    float some=fract(sin(mod(id,many)*7.3+k*17.1+floor(own*5.))*43.7),lean1=.42+.3*k,front=smoothstep(.9,.2,abs(mid));
    float reach=mix(1.02+.26*some,.88+.1*some,front*step(1.5,k))+.02*sin(clock*1.3+own+5.*some);
    vec2 q=vec2(sin(turn-mid),cos(turn-mid))*flat1,out1=vec2(sin(lean1),cos(lean1));
    d=melt(d,strand(vec3(q.x,v.y,q.y),vec3(0.,.4*out1.y,.4*out1.x),vec3(0.,reach*out1.y,reach*out1.x),.2-.012*k,.024),.05);
   }
   return d*.8;
  }
  if(which>11.5){
   // Orange peel: three rows of scallops, open at the face, that meet at a navel.
   float turn=atan(p.x,p.z),far1=length(p.xz),d=length(p-vec3(0.,1.02,0.))-1.,low=9.,part=smoothstep(.04,.34,far1);
   for(int i=0;i<3;i++){
    float k=float(i),wide=.62-.05*k,cell=turn+.31*mod(k,2.),near1=part*sin((cell-wide*round(cell/wide))/wide*3.1416);
    float hem=1.62-.33*k+.13*near1*near1+.02*sin(clock*.8+own+2.*k),open1=k<.5?.2:.86;
    float shell=abs(d-.07-.05*k)-.05-.03*(1.-near1*near1),cut=max(hem-p.y,(open1-abs(turn))*min(.8,far1));
    low=melt(low,length(max(vec2(shell,cut),0.))+min(max(shell,cut),0.)-.025,.03);
   }
   low=melt(low,(length((p-vec3(0.,1.74,-.04))/vec3(1.06,.62,1.06))-.6)*.7,.08);
   return melt(low,(length((p-vec3(0.,2.15,.02))/vec3(1.,.6,1.))-.15)*.7,.1)*.7;
  }
  // Two great coiled buns, one full fringe swept across the brow to points of
  // its own, and a tapering tendril before each ear.
  vec3 m=vec3(abs(p.x),p.yz),v=m-vec3(.66,2.2,-.02);
  float rho=length(v.xy),d=length(v)-.43+.034*cos(19.*rho-atan(v.y,v.x))*smoothstep(.0,.12,rho);
  d=melt(d,length((p-vec3(0.,1.72,-.04))/vec3(1.3,.72,1.2))*.8-.42,.07);
  float bob=.03*sin(clock*1.1+own);
  float turn=atan(p.x,p.z),wave1=turn*2.6+.9*(1.9-p.y),part=smoothstep(.12,.62,length(p.xz)),tip=cos(3.1416*wave1)*part;
  float hem=1.36+.3*tip*tip-.1*turn*turn+.16*turn,sheet1=abs(length(p-vec3(0.,1.02,0.))-1.03)-.075+.03*tip*tip;
  sheet1=max(max(sheet1,(hem-p.y)*.7),(abs(turn)-1.05-2.2*(1.-part))*.6);
  d=melt(d,sheet1*.8-.03,.09);
  d=melt(d,strand(m,vec3(.8,1.8,.24),vec3(1.02,1.34,.34),.15,.12),.09);
  return melt(d,strand(m,vec3(1.02,1.34,.34),vec3(.94,.92+bob,.44),.12,.02),.05)*.7;
 }
 // Whatever would stand inside a hat is tucked under it.
 float hair(vec3 p){
  float d=curls(p);
  return brim>0.?max(d,-max(brim-p.y,length(p.xz)-.42)):d;
 }
 float all1(vec3 p){return melt(hair(p),head(p),.1);}
 void main(){
  vec3 o=at.x*across+at.y*down+foot-ahead*1.4,v=o-HELD;
  float along=dot(v,ahead),inside=along*along-dot(v,v)+REACH*REACH,px=fwidth(at.x)*1.3;
  if(inside<0.){color=vec4(0);return;}
  inside=sqrt(inside);
  float s=-along-inside,low=9.,near1=s;
  for(int i=0;i<40;i++){
   float d=hair(o+ahead*s);
   if(d<low){low=d;near1=s;}
   // What the head hides is not looked for.
   if(d<.25*px||s>inside-along||head(o+ahead*s)<-.12)break;
   s+=max(d*.9,.4*px);
  }
  // Beside it, where exactly it comes closest, or its outline is speckled.
  if(low>.25*px&&low<1.2*px)for(float h=.06;h>.002;h*=.5){
   float before1=hair(o+ahead*(near1-h)),after1=hair(o+ahead*(near1+h));
   if(before1<low){low=before1;near1-=h;}else if(after1<low){low=after1;near1+=h;}
  }
  vec3 p=o+ahead*near1;
  float cover=smoothstep(px,0.,low-.2*px)*smoothstep(-.1,-.02,head(p));
  if(cover<=0.){color=vec4(0);return;}
`;
 const rooted=placed+gelled.replaceAll('IO','out')+held+heaped1+`
 flat out float which,brim;
 uniform int first;
 uniform float soft;
 void main(){
  place(int(texelFetch(pieces,ivec2(first+gl_InstanceID,16),0).x));
  float worn3=max(0.,texelFetch(pieces,ivec2(bead,26),0).w);
  which=floor(worn3/16.);brim=mod(worn3,16.)<.5?0.:1.76+perched(which);
  if(which<5.5){gl_Position=vec4(2.);return;}
  jelly=texelFetch(pieces,ivec2(bead,18),0);
  own=wish.x*2.399;
  float roll=.75*jelly.x;
  vec3 E=cross(U,V),rise=sin(roll)*U-cos(roll)*V,fit=vec3(sqrt(jelly.z),1./jelly.z,sqrt(jelly.z));
  B=mat3(cos(roll)*U+sin(roll)*V,.94*rise+.342*E,.94*E-.342*rise);
  across=U*B*fit;down=V*B*fit;foot=vec3(0.,.86,0.)*fit;ahead=normalize(-E*B*fit);
  lampward=normalize(SUN*B);
  hot=pow(shade.rgb,vec3(.7));rind=-log(clamp(shade.rgb,.015,.93))*.55;
  int k=gl_VertexID%6;
  vec2 q=vec2(k==1||k==2||k==4?1.:-1.,k==2||k==4||k==5?1.:-1.);
  vec3 p=b.xyz+b.w*(B*((HELD-foot)/fit)+1.6*(q.x*U+q.y*V));
  gl_Position=vec4(project(twitched(p)),-.7*dot(b.yz+E.yz*b.w*1.2,camera.yz)/max(bounds.x,bounds.y)-.004,1.);
  vec3 eye=vec3(0.,camera.yz)/camera.w,o=(eye-b.xyz)/b.w,way=normalize(p-eye);
  o-=dot(o,way)*way;
  at=vec2(dot(o,U),dot(o,V));
 }`;
 const locks=g.pass(combed+`
  const vec2 e=vec2(.008,-.008);
  vec3 n=normalize(e.xyy*all1(p+e.xyy)+e.yyx*all1(p+e.yyx)+e.yxy*all1(p+e.yxy)+e.xxx*all1(p+e.xxx));
  // How much slime the light and the eye pass through.
  vec3 way=refract(ahead,n,.74);
  float deep=0.,lit1=0.;
  for(int i=1;i<5;i++){
   float t=.11*float(i);
   deep+=.11*smoothstep(.03,-.03,hair(p+way*t));
   lit1+=.11*smoothstep(.03,-.03,hair(p+way*.1+lampward*t));
  }
  zone=2;
  vec3 col=hued(vec3(p.x,min(p.y-.95,1.2),p.z)),hot=pow(col,vec3(.7)),E=cross(U,V),N=B*n,home=b.xyz+b.w*(at.x*U+at.y*V),near=diffuse(home.xy);
  vec3 room=mix(vec3(.3,.36,.4),vec3(.06,.055,.17),night)*skylight,pale=mix(col,vec3(1.),.34);
  float facing=max(0.,-dot(n,ahead)),wrap=max(0.,.35+.65*dot(n,lampward)),milk=1.-exp(-6.*max(0.,deep-.06));
  vec3 c=exp(-rind*2.2*deep)*(min(diffuse(home.xy+(B*way).xy*.3),1.2)*.55+room*.5);
  // The lamp soaks in and hangs in the milk; the slime's own light wells up from the roots.
  vec3 soaked=pale*(key.rgb*wish.w*(.18+.6*wrap)*exp(-(rind+.25)*1.6*lit1)+near*.55+room*.55)
    +hot*wish.w*(.16+.5*exp(-1.9*max(0.,p.y-1.5)));
  // Its middle is paler and dimmer than its skin, so that it looks filled.
  soaked*=mix(1.25,.55,smoothstep(.12,.42,deep)*facing);
  c=mix(c+hot*.10*wish.w,soaked,.68*milk);
  // Thin edges are clear and gather light.
  c+=hot*pow(1.-facing,1.8)*(.5*wish.w+.6*near+.4*key.rgb*wrap);
  float away=-dot(n.xy,normalize(lampward.xy));
  c+=hot*key.rgb*.4*smoothstep(.25,.75,away)*smoothstep(1.02,.8,away)*exp(-lit1);
  // Specks, as in the body.
  vec4 fleck=texture(grain,p.xy*3.1+own+p.z);
  c+=mix(hot,vec3(1.),.5)*smoothstep(.72,.86,fleck.g)*(.2+.5*pow(max(0.,sin(clock*(.5+fleck.r)+40.*fleck.b)),12.))*milk;
  // Dimmer where locks lie against each other.
  c*=.35+.65*clamp(hair(p+n*.16)/.14,0.,1.);
  // It freezes over with its slime, from the tips.
  float rime=smoothstep(0.,.34,1.5*jelly.y-.8+.4*max(0.,p.y-1.5)+.9*(texture(grain,p.xy*.55+own).r-.5)+.7*(fleck.b-.5))*step(.001,jelly.y);
  c=mix(c,(key.rgb*(.25+.5*wrap)+near*.6+room*.5)*vec3(.8,.93,1.)*(.6+.7*fleck.r),rime*(.5+.35*fleck.b));
  vec3 mirror1=reflect(-E,N);
  float fresnel=.04+.96*pow(1.-max(facing,.16),5.);
  c=c*(1.-.7*fresnel)+room*fresnel*.8+window(mirror1,.05)*(fresnel+.05);
  c+=key.rgb*.7*pow(max(0.,dot(n,normalize(lampward-ahead))),70.);
  // It runs into the head without a seam.
  color=shown(c,cover*smoothstep(-.01,.07,head(p)));
 }`,rooted);
 // Hair stands clear of the clouds and the foam. See stand.
 const tresses=g.pass(combed+`
  color=vec4(b.z+b.w*2.-3.*(1.-cover),-1.,.6-.325*max(0.,low/px-.2),1.);
 }`,rooted);
 return {locks,tresses}
}
