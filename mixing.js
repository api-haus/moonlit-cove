// Any kind on any other. A piece keeps its shape, its ways and its face, and
// takes on the surface of another kind, all over or in patches.
//
// A mix: {kind, stone, ink, much}, much from 0 to 1. A piece's own mix may be
// null for what it was dealt, or 0 for none.
const living=[slimeKind,fluffKind],alive=p=>living.includes(p.kind);
// Who leads when two become one: the living before what once lived, that
// before things, and between equals the larger.
const lively=p=>alive(p)?2:+(p.kind===specimenKind);
const leading=(a,b)=>(lively(a)-lively(b)||a.r-b.r)>=0?[a,b]:[b,a];
const hexOf=n=>'#'+n.toString(16).padStart(6,'0');
const inkFor=p=>{const own=coloursOf(p);return p.tint!=null?hexOf(p.tint):p.kind===9?gemstones[stoneOf(p)].colour:own?own[Math.floor(p.look*.618034%1*own.length)]:beadKinds[p.kind].colour};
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
// Two pieces become one: as much stuff as both, the shape of who leads, the
// surface of the other for as much of it as there was, and what each wore.
function married(who,other){
 const layers=[...layersOf(other).slice(-mostLayers/2),...layersOf(who).slice(-mostLayers/2)],scheme=[who,other].map(schemeOf).find(s=>s>=0)??-2;
 const [one,two]=[who,other].map(p=>p.name||personOf(p)?.name||''),all=who.r**3+other.r**3,share=other.r**3/all,before=mixOf(who);
 // Of its own kind there is nothing new to take on, but what that was mixed with.
 const worn=mixOf(other),much=Math.max(.12,share**.6);
 const next=coated1(worn)?{...worn,much}:other.kind===who.kind?worn:mixFrom(other,much);
 return {r:Math.min(.48,Math.cbrt(all)),weight:(who.weight*who.r**3+other.weight*other.r**3)/all,layers,scheme,
  mix:(next&&(!before||next.much>=before.much)?next:before)||0,
  hat:who.hat>=1?who.hat:other.hat,hair:who.hair>=6?who.hair:other.hair,name:one&&two?one.slice(0,Math.ceil(one.length/2))+two.slice(Math.floor(two.length/2)).toLowerCase():one||two}
}
// How each kind takes the light: gloss, metal, its own light, softness.
const surfaces=[[.3,0,0,0],[.35,0,0,0],[.35,0,0,0],[.4,0,0,0],[.3,0,0,0],[.8,0,.05,.3],[.5,0,0,.3],[.9,0,0,.1],[1,.25,0,0],[1.2,0,.2,0],[1,1,0,0],[1.3,0,.1,.5],[.5,0,.03,.6],[.4,0,.9,.2],[.5,0,.8,.2],[.35,0,0,0],[1,.75,0,0],[.35,0,0,.1],[.35,0,0,.2],[.08,0,0,0],[.05,0,0,0],[.1,0,.12,.1],[1.1,0,.12,.4],[.9,.5,0,.1],[0,0,0,1],[.05,0,0,.4],
 ...sweets.map(({sort})=>[[.8,0,0,1],[1.05,0,0,.5],[.2,0,0,.8]][sort])];
const inkOf1=hex=>'vec3('+[1,3,5].map(c=>((parseInt(hex.slice(c,c+2),16)/255)**2.2*.95+.012).toFixed(4)).join()+')';
const mixing=`
 const vec4 ways[${surfaces.length}]=vec4[${surfaces.length}](${surfaces.map(v=>`vec4(${v.map(n=>n.toFixed(2)).join()})`).join()});
 float dots1(vec3 p,float rows,float size){vec4 c=celled(p,rows,0.);return smoothstep(.06,-.06,length(c.xy+.3*(vec2(iceChance(c.z+13.*c.w+wish.x,3.),iceChance(c.z+7.*c.w+wish.x,5.))-.5))-size*(.4+.8*iceChance(c.z+5.*c.w+wish.x,7.)));}
 vec3 room1(){return mix(vec3(.27,.36,.47),vec3(.05,.065,.19),night)*skylight;}

 // ---- Sweets: sort, chips, ripple, and the colours of those two.
 const vec3 treats[${sweets.length}]=vec3[${sweets.length}](${sweets.map(s=>`vec3(${s.sort}.,${s.chips.toFixed(2)},${s.ripple.toFixed(2)})`).join()});
 const vec3 chipInks[${sweets.length}]=vec3[${sweets.length}](${sweets.map(s=>inkOf1(s.chip)).join()});
 const vec3 rippleInks[${sweets.length}]=vec3[${sweets.length}](${sweets.map(s=>inkOf1(s.rippled)).join()});
 // Poured over from the top, it runs down in fingers with round ends. Above
 // nothing is where it has got to.
 float poured(vec3 p,int sort){
  vec3 l=normalize(p);
  float many=sort==0?11.:sort==1?9.:6.,f=(atan(l.x,l.z)/6.2832+.5)*many,id=mod(floor(f),many),u=fract(f)-.5;
  float far1=(sort==2?.3:.62)*((.25+.75*iceChance(id+wish.x,17.))*smoothstep(.46,.14,abs(u))-1.8*u*u);
  return mixed.y>.97?1.:(2.15*mixed.y-1.2+far1+l.y)*.5;
 }
 // How high it stands: folds of what was poured, or the drag of a scoop.
 float piled(vec3 p,int sort){
  float up=.0;
  if(sort==1){
   // Swept once round with the back of a spoon.
   vec3 q=p+.3*(texture(grain,p.xy*.07+p.z*vec2(.05,-.04)+wish.x*.3).rgb-.5);
   up=.035*pow(.5+.5*sin(5.5*q.y+2.2*q.x+atan(q.x,q.z)+wish.x),1.6);
  }
  if(sort==2){
   vec3 q=p+.25*(texture(grain,p.xy*.11+p.z*vec2(-.07,.1)+wish.x*.3).rgb-.5);
   float drag=texture(grain,vec2(q.x*.13+q.z*.1,q.y*.42+.14*q.x)+wish.x*.41).r,fold=.5+.5*sin(7.*q.y+2.3*q.x+wish.x),crumb=texture(grain,q.xy*.6+q.z*vec2(.4,-.5)).g;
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
  float d=length(max(w,0.))+min(0.,max(w.x,w.y))-.07,px=max(.012,fwidth(p.x)*rows*.7);
  if(iceChance(id,13.)>share)return vec4(0.,1.,0.,0.);
  vec2 lean=(w.x>w.y?vec2(sign(q.x),0.):vec2(0.,sign(q.y)))*smoothstep(-.09,-.02,d);
  return vec4(smoothstep(px,-px,d),max(0.,d),lean.x*x+lean.y*vec2(-x.y,x.x));
 }
 // How much of a hair rooted this way there is: one where all of it is fur.
 float furry(vec3 l){
  if(mixed.y>.97)return 1.;
  vec3 pole=normalize(sin(wish.x*vec3(1.3,2.1,3.7)+vec3(0.,2.,4.))+vec3(0.,.35,.2));
  return smoothstep(-.06,.06,mixed.y-(.5+.42*dot(l,pole)+.9*(texture(grain,l.xy*.15+l.z*vec2(.08,-.13)+wish.x*.29).r-.5)));
 }
 // Where a slime's face looks out of its hood.
 vec2 hood=vec2(0);
 // This spot as the other kind has it, lit anew.
 vec3 remade(vec3 c){
  int k=int(mixed.x),treat=k-${sweetFrom};
  bool sweet=treat>=0;
  if(sweet)k=treat+${beadKinds.length};
  vec3 L=spotted,Lx=dFdx(L)/max(1e-5,abs(dFdx(at.x)))*sign(dFdx(at.x)),Ly=dFdy(L)/max(1e-5,abs(dFdy(at.y)))*sign(dFdy(at.y)),E=cross(U,V),n=dot(outward1,outward1)>0.?normalize(outward1):at.x*U+at.y*V+sqrt(max(0.,1.-dot(at,at)))*E;
  vec4 cloud=texture(grain,L.xy*.21+L.z*vec2(.13,-.17)+wish.x*.41),fine=texture(grain,L.xy*.83+L.z*vec2(.41,.57)+wish.x*.17);
  // In splashes when there is less of it: how far round a pole of its own.
  vec3 pole=normalize(sin(wish.x*vec3(1.3,2.1,3.7)+vec3(0.,2.,4.))+vec3(0.,.35,.2));
  float patch2=.5+.42*dot(normalize(L),pole)+1.1*(texture(grain,L.xy*.15+L.z*vec2(.08,-.13)+wish.x*.29).r-.5)+.18*(cloud.g-.5),wide=max(.02,min(.2,2.2*fwidth(at.x))),part=mixed.y>.97?1.:smoothstep(-wide,wide,mixed.y-patch2);
  if(sweet){float run=poured(L,int(treats[treat].x)),thin=max(.006,min(.1,1.2*fwidth(run)));part=smoothstep(-thin,thin,run);}
  // Under a coat of hair lies its hide. See pelted.
  if(k==24){part=smoothstep(.35,.65,furry(style.x==11.?normalize(L-vec3(0.,-.05,0.)):L));if(style.x==11.)part*=smoothstep(.95,1.2,length(vec2((atan(L.x,L.z)-hood.x)/.76,(L.y-.01-hood.y)/.43))+step(L.z,0.)*9.);}
  part*=1.-smoothstep(.55,.95,faced);
  if(part<=0.)return c;
  vec4 way=ways[k];
  vec3 pig=inkOf(mixed.z),bump=vec3(0);
  pig=mix(pig,dressed.rgb,.55*dressed.a);
  vec3 rub=vec3(fine.rg-.5,cloud.g-.5),shine=vec3(0),more=vec3(0);
  float sparkle=fract(sin(dot(floor(L*34.),vec3(12.99,78.23,37.72)))*43758.5);
  if(k<5){
   // Rings about an axis off its middle, and fibres along it.
   vec3 q=L+vec3(.35,0.,.2);
   float r=length(q.xz)+.16*(cloud.r-.5)+.05*L.y,ring=fract(r*(k==3?4.5:6.5)+wish.x),line=smoothstep(0.,.75,ring)*smoothstep(1.,.86,ring);
   float fibre=texture(grain,vec2(atan(q.x,q.z)*1.1,q.y*.09)).r;
   pig*=mix(.45,1.3,1.-.8*line)*(.7+.6*fibre);bump=.25*rub;
  }else if(k==5)pig*=.65+.7*cloud.r;
  else if(k==6)pig*=.86+.22*smoothstep(.3,.7,texture(grain,vec2(L.y*1.3+.2*cloud.r,L.x*.1)).r);
  else if(k==7){float vein=abs(sin(7.*(cloud.r+cloud.g)+3.*L.y));pig=mix(vec3(.85,.87,.9),pig,smoothstep(.0,.5,vein)*.75);pig*=.35+.65*smoothstep(0.,.09,vein);}
  else if(k==8){pig*=.6+.6*cloud.r;more=.06*spectrum(fract(2.*cloud.r+L.y))*(.4+.6*skylight);}
  else if(k==9){
   // Flat faces: each spot takes the nearest of a set of ways.
   vec3 turned1=normalize(n.x*vec3(.8,.36,-.48)+n.y*vec3(-.6,.48,-.64)+n.z*vec3(0.,.8,.6)),flat1=normalize(floor(turned1*2.3+.5)+.001);
   bump=1.4*(flat1.x*vec3(.8,-.6,0.)+flat1.y*vec3(.36,.48,.8)+flat1.z*vec3(-.48,-.64,.6)-n);
   float face=fract(sin(dot(flat1,vec3(41.3,17.7,29.1)))*917.3);
   float twinkle=smoothstep(.55,1.,sin(6.283*face+9.*dot(flat1,E)+.25*clock));
   pig*=.22+1.65*face;more=pig*(.25+.6*face)+(.22*spectrum(fract(face*3.+dot(flat1,shiny)))+.35*key.rgb*twinkle)*face*(.35+.65*skylight);
  }
  else if(k==11){bump=.35*rub;float thick1=max(0.,dot(n,E));pig=pow(pig,vec3(1.+.7*thick1))*mix(1.25,.72,thick1*thick1)*(.8+.4*cloud.r);more=key.rgb*.9*step(.985,sparkle)*smoothstep(.2,.9,fract(sparkle*91.+.15*clock)*(1.-fract(sparkle*91.+.15*clock))*4.);}
  else if(k==12){pig=mix(pig,vec3(.95),.25);more=.07*spectrum(fract(1.5*cloud.r+.8*dot(n,E)));}
  else if(k==15){pig=mix(pig,vec3(.95,.92,.85),dots1(L,9.,.3));}
  else if(k==16)pig=mix(pig,vec3(.95,.9,.75),smoothstep(.04,.0,abs(abs(L.y)-.3)));
  else if(k==17){float rib=atan(L.x,L.z)*5.,dip=pow(abs(cos(rib)),6.);pig*=1.-.55*dip;bump=.5*sin(2.*rib)*dip*normalize(cross(vec3(0,1,0),n)+1e-4);}
  else if(k==18)pig=mix(pig,pig*.35+.04,dots1(L,13.,.22));
  else if(k==19||k==20){float pit=dots1(L,k==20?12.:17.,.3);pig*=(.6+.8*fine.r)*(1.-.5*pit);bump=.9*rub;}
  else if(k==21){vec2 w=vec2(atan(L.x,L.z)*5.,L.y*8.);float weave=sin(w.x*3.1416)*sin(w.y*3.1416);pig*=.55+.6*smoothstep(-.4,.5,weave);more=pig*.5*smoothstep(-.1,-.6,weave)*night;}
  else if(k==22){float bead1=dots1(L+vec3(0.,.02*sin(clock*.5),0.),11.,.16);pig*=1.25-.35*L.y;more=key.rgb*.18*bead1;}
  else if(k==23)pig=mix(pig,spectrum(fract(.55*dot(n,E)+.3*cloud.r+.2)),.45);
  else if(k==24){pig*=.5+.3*fine.r;bump=.5*rub;}
  else if(k==25){pig=mix(pig,vec3(.92),.18*step(.6,fine.r))*(.75+.5*fine.g);bump=.8*rub;more=key.rgb*.5*step(.992,sparkle);}
  else if(sweet){
   vec3 has=treats[treat],l=normalize(L);int sort=int(has.x);
   float tall=piled(L,sort),e=max(.012,1.5*fwidth(at.x));
   bump=-(vec3(piled(L+Lx*e,sort)-tall)*U+vec3(piled(L+Ly*e,sort)-tall)*V)/e*(sort==2?1.5:1.1);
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
    vec4 bit=bits1(L,5.,.8*has.y),two=bits1(L.yzx,9.,.4*has.y);if(two.x>bit.x)bit=vec4(two.x,two.y,two.zw);
    pig*=1.-.4*smoothstep(.1,0.,bit.y)*(1.-bit.x);
    vec3 round1=normalize(vec3(L.z,0.,-L.x)+1e-4),lean=bit.z*round1+bit.w*vec3(0.,1.,0.);
    pig=mix(pig,chipInks[treat]*(.8+.5*fine.r),bit.x);
    bump=mix(bump,.9*(dot(lean,Lx)*U+dot(lean,Ly)*V)+.15*rub,bit.x);way.x=mix(way.x,.95,bit.x);more*=1.-bit.x;
   }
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
  if(sweet)c*=1.-.38*smoothstep(-.07,0.,poured(L,int(treats[treat].x)))*(1.-smoothstep(.55,.95,faced));
  float seam=sweet?0.:part*(1.-part)*4.;
  return mix(c,fresh,part)*(1.-.35*seam);
 }
`;
