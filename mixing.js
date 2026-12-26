// Any kind on any other. A piece keeps its shape, its ways and its face, and
// takes on the surface of another kind, all over or in patches.
//
// A mix: {kind, stone, ink, much}, much from 0 to 1. A piece's own mix may be
// null for what it was dealt, or 0 for none.
const alive=p=>living.includes(p.kind);
// Who leads when two become one: the living before what once lived, that
// before things, and between equals the larger.
const lively=p=>alive(p)?2:+(p.kind===specimenKind);
const leading=(a,b)=>(lively(a)-lively(b)||a.r-b.r)>=0?[a,b]:[b,a];
const hexOf=n=>'#'+n.toString(16).padStart(6,'0');
const inkFor=p=>p.tint!=null?hexOf(p.tint):colourOf(p);
const coated1=mix=>mix?.much>.97;
// The stuff a mix is of, and what a piece shows most of.
const stuffOf=mix=>mix.kind>=sweetFrom?sweets[mix.kind-sweetFrom]:mix.kind===9&&mix.stone?gemstones[mix.stone]:beadKinds[mix.kind];
const mixFrom=(p,much)=>({kind:p.kind,stone:stoneOf(p),ink:inkFor(p),much});
const dealtMixes=new Map();
function mixOf(p){
 if(p.mix!==null)return p.mix||null;
 if(p.kind===tombKind)return null;
 const key=p.look+'/'+p.kind+'/'+p.day;
 if(dealtMixes.has(key))return dealtMixes.get(key);
 const roll=rolls(p.look,1409),is=roll()<rising('mixes',p.day,.05,.18),of=roll(),kind=Math.floor(of/.65*beadKinds.length);
 const much=roll()<.6?1:.3+.5*roll();
 const mix=!is?null:of>=.65?sweetMix(anySweet(null,(of-.65)/.35),much):[p.kind,tombKind].includes(kind)?null:mixFrom({kind,look:p.look,stone:-1,tint:null},much);
 if(dealtMixes.size>3000)dealtMixes.clear();
 dealtMixes.set(key,mix);
 return mix
}
// The colour one shows most of, and two of them mixed like paint that stays
// bright: the hue goes the short way round.
// The colour of all that shows on it, mixed.
const wholeInk=p=>levelsOf(mixOf(p)).filter(m=>!m.wither).reduceRight((ink,m)=>coated1(m)?m.ink:blended(ink,m.ink,m.much),inkFor(p));
const shownInk=p=>{const mix=mixOf(p);return coated1(mix)?mix.ink:inkFor(p)};
const blended=(a,b,t)=>{
 const [p,q]=[a,b].map(hex=>{
  const [r,g,b]=[1,3,5].map(i=>(parseInt(hex.slice(i,i+2),16)/255)**2.2),l=Math.cbrt(.4122*r+.5363*g+.0515*b),m=Math.cbrt(.2119*r+.6807*g+.1074*b),s=Math.cbrt(.0883*r+.2817*g+.63*b),x=1.978*l-2.4286*m+.4506*s,y=.0259*l+.7828*m-.8087*s;
  return [.2105*l+.7936*m-.0041*s,Math.hypot(x,y),Math.atan2(y,x)]
 });
 // Grey has no hue of its own.
 const [h,k]=p[1]<.03?[q[2],q[2]]:q[1]<.03?[p[2],p[2]]:[p[2],q[2]],L=p[0]+(q[0]-p[0])*t,C=p[1]+(q[1]-p[1])*t+1.2*t*(1-t)*Math.max(p[1],q[1])*Math.abs(Math.sin((k-h)/2)),H=h+Math.atan2(Math.sin(k-h),Math.cos(k-h))*t,x=C*Math.cos(H),y=C*Math.sin(H);
 const l=(L+.3963*x+.2158*y)**3,m=(L-.1056*x-.0639*y)**3,s=(L-.0895*x-1.2915*y)**3;
 return '#'+[4.0767*l-3.3077*m+.2310*s,-1.2685*l+2.6098*m-.3413*s,-.0042*l-.7034*m+1.7076*s].map(v=>Math.round(255*Math.max(0,Math.min(1,v))**(1/2.2)).toString(16).padStart(2,'0')).join('')
};
// Two pieces become one: as much stuff as both, and the shape of who leads. The
// other one flows into its surface, with all that it wore. way is how both lay
// when they met, see merging.js.
// It covers as much as it brings, and never less than it was across.
// how: 'split' for a clean patch. ink: a coat of that colour all over instead.
function married(who,other,{way,came,how,ink}={}){
 // What is worn has one more merge behind it, as one of who stayed or not.
 who={...who,...tidied(who)};
 const levels=levelsOf(baked(mixOf(who),who.look)),base=stacked(ink?levels:thinned(levels,who.flown)),[mine,its]=[who,other].map(p=>layersOf(p).map((l,i)=>({...l,own:l.own??i})));
 const layers=[...its.slice(-5).slice(0,Math.max(0,mostLayers-mine.length)).map(l=>({...l,past:1,borne:1})),...mine.slice(-mostLayers).map(l=>({...l,past:Math.min(mostMerges,(l.past??0)+1)}))];
 const from=[who,other].find(p=>schemeOf(p)>=0),scheme=from?schemeOf(from):-2,flown=from===who?flownBy(Math.min(mostMerges,timesFlown(who.flown)+1),who.flown&4):flownBy(1,true);
 const [one,two]=[who,other].map(p=>p.name||personOf(p)?.name||''),all=who.r**3+other.r**3,share=other.r**3/all;
 const worn=mixOf(other),mix=trimmed({...(coated1(worn)?worn:mixFrom(other)),...ink?{ink}:{},how,much:ink?1:Math.min(.95,Math.max(share,.25*other.r**2/all**(2/3))),way,came,
  seed:Math.random()*1e6|0,even:0,wither:0,under:base,within:ink||coated1(worn)?null:worn});
 impacts.set(mix,performance.now());
 return {r:Math.min(Math.max(who.r,.48),Math.cbrt(all)),weight:(who.weight*who.r**3+other.weight*other.r**3)/all,layers,scheme,flown,mix,
  hat:who.hat<1&&other.hat>=1?other.hat:who.hat,hair:who.hair<6&&other.hair>=6?other.hair:who.hair,name:one&&two?one.slice(0,Math.ceil(one.length/2))+two.slice(Math.floor(two.length/2)).toLowerCase():one||two}
}
// Any fur in a mix, for who is drawn with a coat.
const furShown=mix=>!mix?null:mix.kind===fluffKind&&mix.much>.2?mix:coated1(mix)?null:furShown(mix.within)??furShown(mix.under);
const furIn=mix=>!mix?null:mix.kind===fluffKind?mix:furIn(mix.within)??furIn(mix.under);
// How each kind takes the light: gloss, metal, its own light, softness.
const surfaces=[[.3,0,0,0],[.35,0,0,0],[.35,0,0,0],[.4,0,0,0],[.3,0,0,0],[.8,0,.05,.3],[.5,0,0,.3],[.9,0,0,.1],[1,.25,0,0],[1.2,0,.2,0],[1,1,0,0],[1.3,0,.1,.5],[.5,0,.03,.6],[.4,0,.9,.2],[.5,0,.8,.2],[.35,0,0,0],[1,.75,0,0],[.35,0,0,.1],[.35,0,0,.2],[.08,0,0,0],[.05,0,0,0],[.1,0,.12,.1],[1.1,0,.12,.4],[.9,.5,0,.1],[0,0,0,1],[.05,0,0,.4],
 [.3,0,0,.3],...sweets.map(({sort})=>[[.8,0,0,1],[1.05,0,0,.5],[.2,0,0,.8]][sort])];
const inkOf1=hex=>'vec3('+[1,3,5].map(c=>((parseInt(hex.slice(c,c+2),16)/255)**2.2*.95+.012).toFixed(4)).join()+')';
const mixing=`
 const vec4 ways[${surfaces.length}]=vec4[${surfaces.length}](${surfaces.map(v=>`vec4(${v.map(n=>n.toFixed(2)).join()})`).join()});
 float dots1(vec3 p,float rows,float size){vec4 c=celled(p,rows,0.);return smoothstep(.06,-.06,length(c.xy+.3*(vec2(iceChance(c.z+13.*c.w+wish.x,3.),iceChance(c.z+7.*c.w+wish.x,5.))-.5))-size*(.4+.8*iceChance(c.z+5.*c.w+wish.x,7.)));}
 vec3 room1(){return mix(vec3(.27,.36,.47),vec3(.05,.065,.19),night)*skylight;}

 // ---- Sweets: sort, chips, ripple, and the colours of those two.
 const vec3 treats[${sweets.length}]=vec3[${sweets.length}](${sweets.map(s=>`vec3(${s.sort}.,${s.chips.toFixed(2)},${s.ripple.toFixed(2)})`).join()});
 const vec3 chipInks[${sweets.length}]=vec3[${sweets.length}](${sweets.map(s=>inkOf1(s.chip)).join()});
 const vec3 rippleInks[${sweets.length}]=vec3[${sweets.length}](${sweets.map(s=>inkOf1(s.rippled)).join()});
${mingling.replaceAll('MINGLED',String(2*mostLayers+2))}
 // How far apart two pixels are on the piece, for patterns met after a branch.
 float apart1=.01;
 vec4 grained(vec2 q,float by){return textureLod(grain,q,max(0.,log2(apart1*by*float(textureSize(grain,0).x))));}
 float poured(vec3 p,int sort){
  if(mixed.w>0.)return brink1+dot(lean1,p-spot1);
  return mixed.y>.97?1.:pouring(p,sort,mixed.y);
 }
 // How high it stands: folds of what was poured, or the drag of a scoop.
 float piled(vec3 p,int sort){
  float up=.0;
  if(sort==1){
   // Swept once round with the back of a spoon.
   vec3 q=p+.3*(grained(p.xy*.07+p.z*vec2(.05,-.04)+wish.x*.3,.08).rgb-.5);
   up=.035*pow(max(0.,.5+.5*sin(5.5*q.y+2.2*q.x+atan(q.x,q.z)+wish.x)),1.6);
  }
  if(sort==2){
   vec3 q=p+.25*(grained(p.xy*.11+p.z*vec2(-.07,.1)+wish.x*.3,.13).rgb-.5);
   float drag=grained(vec2(q.x*.13+q.z*.1,q.y*.42+.14*q.x)+wish.x*.41,.4).r,fold=.5+.5*sin(7.*q.y+2.3*q.x+wish.x),crumb=grained(q.xy*.6+q.z*vec2(.4,-.5),.7).g;
   up=.07*smoothstep(.2,.8,drag)+.045*fold+.035*crumb;
  }
  float edge=.05+.03*float(sort==1);
  return up+.075*smoothstep(0.,edge,poured(p,sort));
 }
 // Bits set into it: how much of one is here, how near its edge, and which way that leans.
 vec4 bits1(vec3 p,float rows,float share){
  vec4 c=celled(p,rows,0.);
  float id=c.z+31.*c.w+wish.x,turn1=6.2832*iceChance(id,3.);
  vec2 q=c.xy-.34*(vec2(iceChance(id,5.),iceChance(id,7.))-.5),x=vec2(cos(turn1),sin(turn1));
  q=vec2(dot(q,x),dot(q,vec2(-x.y,x.x)));
  vec2 half1=mix(vec2(.1,.08),vec2(.3,.2),vec2(iceChance(id,9.),iceChance(id,11.)));
  // One end is cut narrower than the other.
  half1.y*=1.-1.7*q.x;
  vec2 w=abs(q)-half1+.07;
  float d=length(max(w,0.))+min(0.,max(w.x,w.y))-.07,px=max(.012,apart1*rows*.7);
  if(iceChance(id,13.)>share)return vec4(0.,1.,0.,0.);
  vec2 lean=(w.x>w.y?vec2(sign(q.x),0.):vec2(0.,sign(q.y)))*smoothstep(-.09,-.02,d);
  return vec4(smoothstep(px,-px,d),max(0.,d),lean.x*x+lean.y*vec2(-x.y,x.x));
 }
 // How much of a hair rooted this way there is: one where all of it is fur.
 float furry(vec3 l){
  if(mixed.w<=0.)return 1.;
  mingled(l,.02);
  return made==${fluffKind}?part1:0.;
 }
 // This spot as the other kind has it, lit anew.
 vec3 remade(vec3 c){
#ifdef PLAIN
  return c;
#else
  vec3 L=spotted,ring=vec3(0);
  int k=int(mixed.x);
  float age=0.;
  if(mixed.w>0.){
   // Rings run over all of it from where they met, for as long as it is new.
   int node=int(mixed.w)-1;
   age=texelFetch(layers,ivec2(node,${2*mostLayers+2}+3),0).w;
   if(age>0.){
    vec3 met=normalize(.45*texelFetch(layers,ivec2(node,${2*mostLayers+2}+1),0).xyz+texelFetch(layers,ivec2(node,${2*mostLayers+2}+2),0).xyz);
    float far1=acos(clamp(dot(normalize(L),met),-1.,1.))-2.5*age,h=.12*sin(10.*far1)*exp(-sq(far1/.5))*exp(-1.1*age);
    ring=-clamp(dFdx(h)/max(1e-5,abs(dFdx(at.x)))*sign(dFdx(at.x)),-1.5,1.5)*U-clamp(dFdy(h)/max(1e-5,abs(dFdy(at.y)))*sign(dFdy(at.y)),-1.5,1.5)*V;
    vec3 n0=at.x*U+at.y*V+sqrt(max(0.,1.-dot(at,at)))*cross(U,V);
    c=c*max(.35,1.+1.1*dot(ring,SUN))+key.rgb*.5*max(0.,pow(max(0.,dot(normalize(n0+ring),shiny)),30.)-pow(max(0.,dot(n0,shiny)),30.));
   }
  }
  if(mixed.w>0.){
   mingled(L,max(1e-4,fwidth(at.x)));
   c*=1.-.45*smoothstep(-.13,.01,lee1)*(1.-smoothstep(.55,.95,faced));
   if(made>=0){k=made;L=spot1;}
  }
  float wide=max(1e-5,fwidth(at.x)*.75);
  vec3 dx=dFdx(L),dy=dFdy(L),Lx=dx/max(1e-5,abs(dFdx(at.x)))*sign(dFdx(at.x)),Ly=dy/max(1e-5,abs(dFdy(at.y)))*sign(dFdy(at.y));
  vec2 lean2=vec2(dFdx(brink1)/max(1e-5,abs(dFdx(at.x)))*sign(dFdx(at.x)),dFdy(brink1)/max(1e-5,abs(dFdy(at.y)))*sign(dFdy(at.y)));
  apart1=max(length(dx),length(dy));
  // Two pixels on two sides of an edge are no measure of anything.
  if(apart1>7.*wide){apart1=wide;Lx=normalize(U-L*dot(U,L)+1e-4);Ly=normalize(V-L*dot(V,L)+1e-4);}
  if(dot(lean2,lean2)>25.)lean2=vec2(0);
  if(mixed.w>0.&&made<0)return c;
  int treat=k-${sweetFrom};
  bool sweet=treat>=0;
  if(sweet)k=treat+${beadKinds.length};
  vec3 E=cross(U,V),n=dot(outward1,outward1)>0.?normalize(outward1):at.x*U+at.y*V+sqrt(max(0.,1.-dot(at,at)))*E;
  vec4 cloud=grained(L.xy*.21+L.z*vec2(.13,-.17)+wish.x*.41,.23),fine=grained(L.xy*.83+L.z*vec2(.41,.57)+wish.x*.17,.9);
  float part=mixed.w>0.?part1:1.,run=1.;
  if(mixed.w>0.)lean1=Lx*clamp(lean2.x,-4.,4.)/max(.1,dot(Lx,Lx))+Ly*clamp(lean2.y,-4.,4.)/max(.1,dot(Ly,Ly));
  else if(sweet){run=poured(L,int(treats[treat].x));float thin=max(.006,min(.1,1.8*apart1));part=smoothstep(-thin,thin,run);}
  // Under a coat of hair lies its hide. See pelted.
  if(k==24&&mixed.w<=0.){if(style.x==11.)part*=smoothstep(.95,1.2,length(vec2((atan(spotted.x,spotted.z)-hood.x)/.76,(spotted.y-.01-hood.y)/.43))+step(spotted.z,0.)*9.);}
  part*=1.-smoothstep(.55,.95,faced);
  if(part<=0.)return c;
  vec4 way=ways[k];
  vec3 pig=mixed.w>0.?pig2:inkOf(mixed.z),bump=ring;
  pig=mix(pig,dressed.rgb,(mixed.w>0.?soak1:.55)*dressed.a);
  vec3 rub=vec3(fine.rg-.5,cloud.g-.5),shine=vec3(0),more=vec3(0);
  float sparkle=fract(sin(dot(floor(L*34.),vec3(12.99,78.23,37.72)))*43758.5);
  // Spots, for those that have them: rows of them, and their size.
  vec2 dots=k==15?vec2(9.,.3):k==18?vec2(13.,.22):k==19?vec2(17.,.3):k==20?vec2(12.,.3):k==22?vec2(11.,.16):vec2(0);
  float dot1=dots.x>0.?dots1(L+vec3(0.,k==22?.02*sin(clock*.5):0.,0.),dots.x,dots.y):0.;
  if(k<5){
   // Rings about an axis off its middle, and fibres along it.
   vec3 q=L+vec3(.35,0.,.2);
   float r=length(q.xz)+.16*(cloud.r-.5)+.05*L.y,ring=fract(r*(k==3?4.5:6.5)+wish.x),line=smoothstep(0.,.75,ring)*smoothstep(1.,.86,ring)*smoothstep(.09,.03,apart1);
   float fibre=grained(vec2(atan(q.x,q.z)*1.1,q.y*.09),1.2).r;
   pig*=mix(.45,1.3,1.-.8*line)*(.7+.6*fibre);bump+=.25*rub;
  }else if(k==5)pig*=.65+.7*cloud.r;
  else if(k==6)pig*=.86+.22*smoothstep(.3,.7,grained(vec2(L.y*1.3+.2*cloud.r,L.x*.1),1.2).r);
  else if(k==7){float vein=abs(sin(7.*(cloud.r+cloud.g)+3.*L.y));pig=mix(vec3(.85,.87,.9),pig,smoothstep(.0,.5,vein)*.75);pig*=.35+.65*smoothstep(0.,.09,vein);}
  else if(k==8){pig*=.6+.6*cloud.r;more=.06*spectrum(fract(2.*cloud.r+L.y))*(.4+.6*skylight);}
  else if(k==9){
   // Flat faces: each spot takes the nearest of a set of ways.
   vec3 turned1=normalize(n.x*vec3(.8,.36,-.48)+n.y*vec3(-.6,.48,-.64)+n.z*vec3(0.,.8,.6)),flat1=normalize(floor(turned1*2.3+.5)+.001);
   bump+=1.4*(flat1.x*vec3(.8,-.6,0.)+flat1.y*vec3(.36,.48,.8)+flat1.z*vec3(-.48,-.64,.6)-n);
   float face=fract(sin(dot(flat1,vec3(41.3,17.7,29.1)))*917.3);
   float twinkle=smoothstep(.55,1.,sin(6.283*face+9.*dot(flat1,E)+.25*clock));
   pig*=.22+1.65*face;more=pig*(.25+.6*face)+(.22*spectrum(fract(face*3.+dot(flat1,shiny)))+.35*key.rgb*twinkle)*face*(.35+.65*skylight);
  }
  else if(k==11){bump+=.35*rub;float thick1=max(0.,dot(n,E));pig=pow(pig,vec3(1.+.7*thick1))*mix(1.25,.72,thick1*thick1)*(.8+.4*cloud.r);more=key.rgb*.9*step(.985,sparkle)*smoothstep(.2,.9,fract(sparkle*91.+.15*clock)*(1.-fract(sparkle*91.+.15*clock))*4.);}
  else if(k==12){pig=mix(pig,vec3(.95),.25);more=.07*spectrum(fract(1.5*cloud.r+.8*dot(n,E)));}
  else if(k==15){pig=mix(pig,vec3(.95,.92,.85),dot1);}
  else if(k==16)pig=mix(pig,vec3(.95,.9,.75),smoothstep(.04,.0,abs(abs(L.y)-.3)));
  else if(k==17){float rib=atan(L.x,L.z)*5.,dip=pow(abs(cos(rib)),6.);pig*=1.-.55*dip;bump+=.5*sin(2.*rib)*dip*normalize(cross(vec3(0,1,0),n)+1e-4);}
  else if(k==18)pig=mix(pig,pig*.35+.04,dot1);
  else if(k==19||k==20){float pit=dot1;pig*=(.6+.8*fine.r)*(1.-.5*pit);bump+=.9*rub;}
  else if(k==21){vec2 w=vec2(atan(L.x,L.z)*5.,L.y*8.);float weave=sin(w.x*3.1416)*sin(w.y*3.1416);pig*=.55+.6*smoothstep(-.4,.5,weave);more=pig*.5*smoothstep(-.1,-.6,weave)*night;}
  else if(k==22){float bead1=dot1;pig*=1.25-.35*L.y;more=key.rgb*.18*bead1;}
  else if(k==23)pig=mix(pig,spectrum(fract(.55*dot(n,E)+.3*cloud.r+.2)),.45);
  else if(k==24){pig*=.5+.3*fine.r;bump+=.5*rub;}
  else if(k==25){pig=mix(pig,vec3(.92),.18*step(.6,fine.r))*(.75+.5*fine.g);bump+=.8*rub;more=key.rgb*.5*step(.992,sparkle);}
  else if(sweet){
   vec3 has=treats[treat],l=normalize(L);int sort=int(has.x);
   // Its slope, from how high it stands here and a step away each way.
   float e=max(.012,2.*wide),tall=0.;
   vec3 high1=vec3(0);
   for(int i=min(0,bead);i<3;i++){
    float up1=piled(i==0?L:i==1?L+Lx*e:L+Ly*e,sort);
    if(i==0)high1.x=up1;else if(i==1)high1.y=up1;else high1.z=up1;
   }
   tall=high1.x;bump+=-((high1.y-tall)*U+(high1.z-tall)*V)/e*(sort==2?1.5:1.1);
   if(has.z>0.){
    float swirl=cloud.r+.6*cloud.g+.5*l.y+.12*sin(3.*l.x+wish.x),band=abs(fract(2.2*swirl+wish.x*.3)-.5)*2.;
    pig=mix(pig,rippleInks[treat],smoothstep(has.z+.1,has.z-.1,band));
    if(treat==${sweets.findIndex(s=>s.name==='Rainbow sherbet')})pig=mix(pig,inkOf(8318146.),smoothstep(.45,.6,fract(1.1*swirl+.4))*smoothstep(1.,.85,fract(1.1*swirl+.4)));
   }
   if(sort==1){
    // Cocoa butter lets a warm light through where it is thin.
    float thin1=1.-max(0.,dot(n,E));
    pig*=mix(vec3(.86,.8,.78),vec3(1.06,1.,.96),smoothstep(.075,.115,tall));more=pig*pig*.5*thin1*(room1()+.6*key.rgb);
   }
   if(sort==2){
    pig=mix(pig*pig*(.6+.4*pig),pig,smoothstep(.0,.13,tall-.045));
    more=key.rgb*.35*step(.986,sparkle)+pig*.16*(room1()+.4*key.rgb);
   }
   if(has.y>0.){
    vec4 bit=vec4(-1);
    for(int i=min(0,bead);i<2;i++){vec4 one=bits1(i==0?L:L.yzx,i==0?5.:9.,(i==0?.8:.4)*has.y);if(one.x>bit.x)bit=one;}
    pig*=1.-.4*smoothstep(.1,0.,bit.y)*(1.-bit.x);
    vec3 round1=normalize(vec3(L.z,0.,-L.x)+1e-4),lean=bit.z*round1+bit.w*vec3(0.,1.,0.);
    pig=mix(pig,chipInks[treat]*(.8+.5*fine.r),bit.x);
    bump=mix(bump,.9*(dot(lean,Lx)*U+dot(lean,Ly)*V)+.15*rub,bit.x);way.x=mix(way.x,.95,bit.x);more*=1.-bit.x;
   }
  }
  // It lies there as a thick strand, round to its edge.
  if(mixed.w>0.){
   float in1=clamp(brink1/.17,0.,1.);
   bump-=.95*(1.-in1)*(1.-in1)*(lean2.x*U+lean2.y*V)/max(.6,length(lean2));
  }
  vec3 m=normalize(n+bump),room=room1(),near=diffuse(b.xy+b.w*.6*m.xy);
  float edge=pow(1.-max(0.,dot(m,E)),3.),sun1=max(0.,(dot(m,SUN)+way.w*.35)/(1.+way.w*.35)),high=max(0.,dot(m,shiny));
  vec3 lit=key.rgb*.72*sun1+near*.9+room;
  // Sweets look like themselves in any light: what comes off the water is warmed.
  if(sweet)lit=mix(lit,dot(lit,vec3(.3,.55,.15))*vec3(1.1,1.,.88),.62);
  // Metal shows the room: sky above, the pool below, the lamp between.
  vec3 out1=reflect(-E,m),seen1=mix(near*1.6+room*.5,room*3.6+key.rgb*.4,smoothstep(-.45,.5,out1.y*-.5+out1.z*.6))+key.rgb*.9*smoothstep(.72,.97,dot(out1,SUN));
  shine=way.x*(key.rgb*(.55*pow(high,70.)+.1*pow(high,12.))+edge*.35*(room+near))*mix(vec3(1),pig+.2,way.y);
  if(sweet)shine+=(1.-way.y)*smoothstep(.5,1.,way.x)*.5*key.rgb*smoothstep(.985,.994,high);
  if(sweet)shine*=mix(vec3(1.),vec3(1.08,.98,.86)*(.45+.55*sqrt(pig)),.8);
  pig=mix(pig,vec3(1.,.33,.42),.75*rosy);
  vec3 fresh=mix(pig*lit,(pig*1.25+.05)*seen1,way.y)+shine+more+way.z*pig*(k==13||k==14?mix(.12,1.7,night)*wish.w*(k==14?.5+.7*dot(m,E):1.):.8*(1.-.6*night)*skylight+.5*edge)+way.w*edge*pig*(room+near)*.8;
  // Through jelly and drink one sees what was there.
  if(k==11||k==22)fresh=mix(fresh,c*(.25+1.5*pig)+shine,.62*smoothstep(.15,.8,dot(n,E)));
  // Fur keeps its tufts.
  if(style.x==${fluffKind}.){vec3 old1=mix(shade.rgb,dressed.rgb,dressed.a)*lit;fresh*=clamp(dot(c,vec3(.4))/(dot(old1,vec3(.4))+.02),.3,1.7);}
  // A shade lies under the edge of what was poured.
  if(sweet&&mixed.w<=0.)c*=1.-.38*smoothstep(-.07,0.,run)*(1.-smoothstep(.55,.95,faced));
  float seam=sweet?0.:part*(1.-part)*(mixed.w>0.?2.:4.);
  return mix(c,fresh,part)*(1.-.35*seam);
#endif
 }
`;
