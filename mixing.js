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
const mixFrom=(p,much)=>({kind:p.kind,stone:stoneOf(p),ink:inkFor(p),much});
const dealtMixes=new Map();
function mixOf(p){
 if(p.mix!==null)return p.mix||null;
 if(p.kind===tombKind)return null;
 const key=p.look+'/'+p.kind+'/'+p.day;
 if(dealtMixes.has(key))return dealtMixes.get(key);
 const roll=rolls(p.look,1409),is=roll()<rising('mixes',p.day,.05,.18),kind=Math.floor(roll()*beadKinds.length);
 const mix=is&&![p.kind,tombKind].includes(kind)?mixFrom({kind,look:p.look,stone:-1,tint:null},roll()<.6?1:.3+.5*roll()):null;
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
 const next=other.kind===who.kind?mixOf(other):mixFrom(other,Math.max(.12,share**.6));
 return {r:Math.min(.48,Math.cbrt(all)),weight:(who.weight*who.r**3+other.weight*other.r**3)/all,layers,scheme,
  mix:(next&&(!before||next.much>=before.much)?next:before)||0,
  hat:who.hat>=1?who.hat:other.hat,hair:who.hair>=6?who.hair:other.hair,name:one&&two?one.slice(0,Math.ceil(one.length/2))+two.slice(Math.floor(two.length/2)).toLowerCase():one||two}
}
// How each kind takes the light: gloss, metal, its own light, softness.
const surfaces=[[.3,0,0,0],[.35,0,0,0],[.35,0,0,0],[.4,0,0,0],[.3,0,0,0],[.8,0,.05,.3],[.5,0,0,.3],[.9,0,0,.1],[1,.25,0,0],[1.2,0,.2,0],[1,1,0,0],[1.3,0,.1,.5],[.5,0,.03,.6],[.4,0,.9,.2],[.5,0,.8,.2],[.35,0,0,0],[1,.75,0,0],[.35,0,0,.1],[.35,0,0,.2],[.08,0,0,0],[.05,0,0,0],[.1,0,.12,.1],[1.1,0,.12,.4],[.9,.5,0,.1],[0,0,0,1],[.05,0,0,.4]];
const mixing=`
 const vec4 ways[${surfaces.length}]=vec4[${surfaces.length}](${surfaces.map(v=>`vec4(${v.map(n=>n.toFixed(2)).join()})`).join()});
 float dots1(vec3 p,float rows,float size){vec4 c=celled(p,rows,0.);return smoothstep(.06,-.06,length(c.xy+.3*(vec2(iceChance(c.z+13.*c.w+wish.x,3.),iceChance(c.z+7.*c.w+wish.x,5.))-.5))-size*(.4+.8*iceChance(c.z+5.*c.w+wish.x,7.)));}
 vec3 room1(){return mix(vec3(.27,.36,.47),vec3(.05,.065,.19),night)*skylight;}
 // This spot as the other kind has it, lit anew.
 vec3 remade(vec3 c){
  int k=int(mixed.x);
  vec3 L=spotted,E=cross(U,V),n=dot(outward1,outward1)>0.?normalize(outward1):at.x*U+at.y*V+sqrt(max(0.,1.-dot(at,at)))*E;
  vec4 cloud=texture(grain,L.xy*.21+L.z*vec2(.13,-.17)+wish.x*.41),fine=texture(grain,L.xy*.83+L.z*vec2(.41,.57)+wish.x*.17);
  // In splashes when there is less of it: how far round a pole of its own.
  vec3 pole=normalize(sin(wish.x*vec3(1.3,2.1,3.7)+vec3(0.,2.,4.))+vec3(0.,.35,.2));
  float patch2=.5+.42*dot(normalize(L),pole)+1.1*(texture(grain,L.xy*.15+L.z*vec2(.08,-.13)+wish.x*.29).r-.5)+.18*(cloud.g-.5),wide=max(.02,min(.2,2.2*fwidth(at.x))),part=mixed.y>.97?1.:smoothstep(-wide,wide,mixed.y-patch2);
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
  else if(k==24){
   // Fur: strands that fall away from a crown and lean into tufts, dark at the
   // root and pale at the tip.
   vec3 l=normalize(L);float a=atan(l.x,l.z),down=acos(clamp(l.y,-1.,1.)),lean1=texture(grain,vec2(a*.55,down*.5)+wish.x*.3).r-.5;
   vec2 q=vec2(a*max(.35,sin(down)),down);q.x+=.5*lean1*q.y;
   float tuft=texture(grain,q*vec2(1.5,.8)+wish.x*.7).g,strand=texture(grain,q*vec2(5.6,.85)).r,thin=texture(grain,q*vec2(13.,1.9)+.4).b;
   float tip=smoothstep(.3,.7,.4*tuft+.35*strand+.25*thin);
   pig=mix(pig*pig*.55,mix(pig,vec3(1.),.2),.25+.75*tip);bump=1.3*(strand-.5)*U+1.1*(tuft-.5)*V+.5*(thin-.5)*(U-V);
   more=pig*.35*pow(1.-max(0.,dot(n,E)),1.6)*(room1()+.5*key.rgb);
  }
  else if(k==25){pig=mix(pig,vec3(.92),.18*step(.6,fine.r))*(.75+.5*fine.g);bump=.8*rub;more=key.rgb*.5*step(.992,sparkle);}
  vec3 m=normalize(n+bump),room=room1(),near=diffuse(b.xy+b.w*.6*m.xy);
  float edge=pow(1.-max(0.,dot(m,E)),3.),sun1=max(0.,(dot(m,SUN)+way.w*.35)/(1.+way.w*.35)),high=max(0.,dot(m,shiny));
  vec3 lit=key.rgb*.72*sun1+near*.9+room;
  // Metal shows the room: sky above, the pool below, the lamp between.
  vec3 out1=reflect(-E,m),seen1=mix(near*1.6+room*.5,room*3.6+key.rgb*.4,smoothstep(-.45,.5,out1.y*-.5+out1.z*.6))+key.rgb*.9*smoothstep(.72,.97,dot(out1,SUN));
  shine=way.x*(key.rgb*(.55*pow(high,70.)+.1*pow(high,12.))+edge*.35*(room+near))*mix(vec3(1),pig+.2,way.y);
  pig=mix(pig,vec3(1.,.33,.42),.75*rosy);
  vec3 fresh=mix(pig*lit,(pig*1.25+.05)*seen1,way.y)+shine+more+way.z*pig*(k==13||k==14?mix(.12,1.7,night)*wish.w*(k==14?.5+.7*dot(m,E):1.):.8*(1.-.6*night)*skylight+.5*edge)+way.w*edge*pig*(room+near)*.8;
  // Through jelly and drink one sees what was there.
  if(k==11||k==22)fresh=mix(fresh,c*(.25+1.5*pig)+shine,.62*smoothstep(.15,.8,dot(n,E)));
  // Fur keeps its tufts.
  if(style.x==${fluffKind}.){vec3 old1=mix(shade.rgb,dressed.rgb,dressed.a)*lit;fresh*=clamp(dot(c,vec3(.4))/(dot(old1,vec3(.4))+.02),.3,1.7);}
  float seam=part*(1.-part)*4.;
  return mix(c,fresh,part)*(1.-.35*seam);
 }
`;
