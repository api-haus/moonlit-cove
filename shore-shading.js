// The way round the rim, and the lamps strung along it.
const roundRim=`
 uniform float fairy;
 uniform vec3 lampHues[5];
 const float MIDDLE=.047,HIGH=.092;
 vec4 along(vec2 p){
  vec2 q=abs(p)-bounds+.125,side=bounds-.125;
  const float r=.125+MIDDLE;
  float s=q.x>0.&&q.y>0.?side.y+r*atan(q.y,q.x):q.x>q.y?abs(p.y):side.y+r*1.5708+side.x-abs(p.x);
  float whole=side.x+side.y+r*1.5708,count=floor(whole/.23+.5);
  return vec4(s*count/whole,wall(p)-MIDDLE,whole/count,count);
 }
 // One lamp stands over each stretch between two openings.
 vec2 fromLamp(vec4 f){return vec2((fract(f.x)-.5)*f.z,f.y+.013);}
 vec3 lampColour(vec2 p,vec4 f){
  float k=floor(f.x)+(p.x>0.?2.:0.)+(p.y>0.?1.:0.);
  return lampHues[int(mod(k,5.))]*fairy*(.72+.28*sin(clock*(.7+fract(k*.618))+k*2.4));
 }`;
// The lagoon the fence stands in: sand, stones and weed, laid out once for a
// window, and the water, light and glitter that move over them every frame.
function shoreShaders(g,common,lighting){
 // The rim is one thick wall of wood with a worn, unbroken top. Low openings
 // run through its sides at the waterline and let the lagoon in. How far
 // round it a spot is, in openings, and how far from its middle line. Every
 // quarter mirrors the next.
 const carved=roundRim+`
 float slot(vec2 v,float half1,float wide){return length(vec2(max(0.,abs(v.x)-half1),v.y))-wide;}
 // Smooth cuts, so every edge is worn round.
 float cut(float a,float b){float h=max(0.,.022-abs(a+b))/.022;return max(a,-b)+h*h*.0055;}
 // v: along the slot, across the rim, up.
 float timber(vec3 v,float span){
  vec2 q=vec2(abs(v.y)-.012,abs(v.z-HIGH*.5+.06)-HIGH*.5-.026);
  float body=length(max(q,0.))+min(max(q.x,q.y),0.)-.034;
  return cut(body,slot(vec2(v.x,v.z-.012),span*.24,.03));
 }
 // How much of the light the rim stops here.
 float barred(vec2 p){
  vec4 f=along(p);
  // Some light comes through the openings.
  return smoothstep(.056,.03,abs(f.y))*(1.-.45*smoothstep(.36,.2,abs(f.x-floor(f.x+.5))));
 }`;
 // Noise worked out in place, fine enough to stand on at any size.
 const rough=`
 vec2 roll(vec2 cell,uint salt){
  uvec2 v=uvec2(ivec2(cell)+4096)+uvec2(salt*37u,salt*101u);
  v=v*1664525u+1013904223u;v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;
  v.x+=v.y*1664525u;v.y+=v.x*1664525u;v^=v>>16u;
  return vec2(v>>8u)/16777216.;
 }
 float lean(vec2 c,vec2 f,uint k){float a=6.2832*roll(c,k).x;return dot(vec2(cos(a),sin(a)),f);}
 float noise(vec2 p,uint k){
  vec2 c=floor(p),f=p-c,u=f*f*f*(f*(f*6.-15.)+10.);const vec2 e=vec2(0,1);
  return 1.4*mix(mix(lean(c,f,k),lean(c+e.yx,f-e.yx,k),u.x),mix(lean(c+e.xy,f-e.xy,k),lean(c+e.yy,f-1.,k),u.x),u.y);
 }
 float cloud(vec2 p,uint k){
  float sum=0.,size=1.;
  for(int i=0;i<5;i++){sum+=size*noise(p,k+uint(i));p=mat2(.8,.6,-.6,.8)*p*2.03;size*=.5;}
  return sum;
 }`;
 // Height of the ground over still water, then what it is made of: rock and
 // pebble in g, weed in b, and a number of its own in a.
 const land=g.pass(common+rough+`
 uniform float snow;
 float slope(vec2 p){
  float d=max(0.,wall(p)-.1),way=dot(p/bounds,vec2(-.82,.57))+.42*noise(p*1.3+seed,3u);
  float rise=mix(-.55,1.35,smoothstep(-.35,.85,way));
  return -.105+rise*d/(1.+1.6*d)+.024*cloud(p*2.6,11u)*smoothstep(0.,.12,d);
 }
 void main(){
  vec2 p=plane(uv*2.-1.);
  float h=slope(p),kind=0.,weed=0.,own=.5,bed=h;
  // Ripples combed by the tide, finer where the wind dries them.
  float comb=dot(p,vec2(31.,58.))+5.*cloud(p*3.1,21u);
  h+=(.0021*sin(comb)+.0008*sin(comb*2.+1.))*(.5+.5*noise(p*4.,8u))+.0016*cloud(p*34.,31u);
  // Weed: blades that fan out of a holdfast and curl with the current.
  for(int layer=0;layer<3;layer++){
   vec2 q=p/.15+float(layer)*vec2(.37,.71),c=floor(q);
   for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 at=c+vec2(x,y),a=roll(at,40u+uint(layer)),b=roll(at,50u+uint(layer));
    vec2 root=(at+.2+.6*a-float(layer)*vec2(.37,.71))*.15;
    if(b.x>.2+.55*noise(root*2.3,60u)||wall(root)<.13||slope(root)>-.035)continue;
    vec2 v=(p-root)/(.055+.055*b.y);
    float r=length(v);
    if(r>1.)continue;
    float turn=atan(v.y,v.x)+.9*r*(a.x-.5)+.16*sin(9.*r+6.*a.y);
    float n=7.+floor(4.*a.y),blade=turn/6.2832*n,id=floor(blade+.5);
    vec2 its=roll(vec2(mod(id,n),at.x+17.*at.y),70u);
    float reach=.5+.5*its.x,wide=.52*(1.-r/reach)*(.55+.45*r)*(1.+.3*sin(26.*r+6.*its.y));
    float cover=smoothstep(0.,.12,wide-abs(blade-id))*step(r,reach);
    if(cover>.4){weed=max(weed,cover*(.35+.65*r));own=.5*its.y+.5*step(.7,b.y);h=max(h,bed+.012+.03*(1.-r)+.006*(1.-abs(blade-id)/max(wide,.01)));}
   }
  }
  // Pebbles gather in drifts.
  for(int layer=0;layer<2;layer++){
   float cell=layer==0?.052:.027;
   vec2 q=p/cell,c=floor(q);
   for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 at=c+vec2(x,y),a=roll(at,80u+uint(layer)),b=roll(at,90u+uint(layer)),m=(at+.15+.7*a)*cell;
    if(b.x>.16+.6*noise(m*3.1,95u)||wall(m)<.12)continue;
    float r=cell*(.16+.3*b.y*b.y),spin=6.28*a.x;
    vec2 v=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*(p-m)/r*vec2(1.,1.25+.5*a.y);
    float f=1.-dot(v,v);
    if(f<=0.)continue;
    float top=slope(m)+r*.75*sqrt(f)-.1*r;
    if(top>h){h=top;kind=.45;own=a.y;weed=0.;}
   }
  }
  // Rocks: a dome with its corners split off, weathered.
  vec2 q=p/.27,c=floor(q);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
   vec2 at=c+vec2(x,y),a=roll(at,100u),b=roll(at,101u),m=(at+.1+.8*a)*.27;
   float r=min(.05+.12*b.y*b.y,wall(m)-.105);
   if(b.x>.7||r<.03)continue;
   vec2 v=(p-m)/r;
   v+=.16*vec2(noise(v*1.7+at*9.,102u),noise(v*1.7+at*9.,103u));
   float R=dot(v,v);
   if(R>1.5)continue;
   float top=.95*sqrt(max(0.,1.-.8*R))-.32;
   for(int k=0;k<6;k++){
    vec2 w=roll(at*7.+float(k),104u);
    float t=6.2832*(w.x+float(k))/6.;
    top=min(top,(.62+.3*w.y-dot(v,vec2(cos(t),sin(t))))*(.7+1.3*w.x)+.05);
   }
   top+=.09*cloud(v*2.6+at*5.,110u)-.05*smoothstep(.12,0.,abs(noise(v*2.1+at*3.,120u)));
   top=slope(m)+r*top;
   if(top>h){h=top;kind=1.;own=a.x;weed=0.;}
  }
  // Ice reaches in from the edges of the picture and breaks into plates.
  if(snow>0.&&h<.03&&wall(p)>.12){
   vec2 q=p*7.5+.35*vec2(noise(p*6.,130u),noise(p*6.,131u)),c=floor(q),nearest=vec2(0);
   float first=9.,second=9.;
   for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 at=c+vec2(x,y)+.15+.7*roll(c+vec2(x,y),132u);
    float r=length(q-at);
    if(r<first){second=first;first=r;nearest=at;}else second=min(second,r);
   }
   vec2 brink=(1.-abs(project(vec3(nearest/7.5,0.))))*bounds,its=roll(floor(nearest),133u);
   float reach=(.055+.12*noise(nearest*.35+seed,134u))*sqrt(snow),out1=min(brink.x,brink.y);
   float gap=.05+.35*smoothstep(-.06,.05,out1-reach);
   if(out1<reach+.05*its.x&&second-first>gap){
    h=.036+.01*its.y+.004*cloud(p*22.,135u)-.012*smoothstep(gap+.1,gap,second-first);
    kind=-1.;own=its.x;weed=0.;
   }
  }
  color=vec4(h,kind,weed,own);
 }`);
 // Its colour with its height, then its slope, the sun or moon it gets and
 // how open it lies. Both lamps stand in one place, so shadows are kept.
 const strand=g.pass(common+rough+carved+cutouts+`
 uniform float snow,lying;
 uniform vec4 litter;
 uniform sampler2D plan;
 layout(location=1) out vec4 lay;
 float high(vec2 p){return textureLod(plan,.5+.5*project(vec3(p,0.)),0.).r;}
 void main(){
  vec2 p=plane(uv*2.-1.),e=1./vec2(textureSize(plan,0));
  vec4 it=textureLod(plan,uv,0.);
  float h=it.r,X=plane((uv+vec2(e.x,0.))*2.-1.).x-p.x,Y=plane((uv+vec2(0.,e.y))*2.-1.).y-p.y;
  vec2 fall=vec2((textureLod(plan,uv+vec2(e.x,0.),0.).r-textureLod(plan,uv-vec2(e.x,0.),0.).r)/X,
                 (textureLod(plan,uv+vec2(0.,e.y),0.).r-textureLod(plan,uv-vec2(0.,e.y),0.).r)/Y)*.5;
  vec3 n=normalize(vec3(-fall,1.));
  float sun=1.,open=0.;
  for(int i=1;i<=24;i++){
   float t=.0025*float(i)+.0002*float(i*i);
   sun=min(sun,.5+(h+t*SUN.z/length(SUN.xy)-high(p+t*normalize(SUN.xy)))/(.14*t+.0015));
  }
  for(int i=0;i<14;i++){
   float a=float(i)*2.4,r=.004+.05*sqrt(float(i)/14.);
   open+=max(0.,high(p+r*vec2(cos(a),sin(a)))-h)/r;
  }
  // Coral sand: pale grains, some rose, some dark, tinted in drifts.
  vec2 fine=roll(floor(p*330.),200u),coarse=roll(floor(p*150.),201u);
  float drift=cloud(p*2.2,210u);
  vec3 c=mix(vec3(.86,.68,.45),vec3(.98,.87,.68),clamp(.5+.6*drift,0.,1.))*(.86+.28*fine.x);
  c=mix(c,vec3(.8,.36,.25),step(.965,coarse.x)*.6);
  c=mix(c,vec3(.13,.09,.07),step(.985,fine.y)*.55);
  c=mix(c,vec3(1.,.95,.86),step(.975,coarse.y)*.7);
  float gloss=0.;
  if(it.g>.8){
   float grainy=cloud(p*46.,220u),band=.5+.5*sin(120.*h+4.*cloud(p*9.,221u));
   c=mix(vec3(.17,.15,.135),vec3(.46,.38,.3),clamp(.35+.5*it.a+.4*grainy-.25*band,0.,1.));
   // Barnacles above the waterline, turf below and over it.
   float tide=exp(-sq((h-.012)*48.));
   c=mix(c,vec3(.72,.68,.58),step(.8,roll(floor(p*120.),222u).x)*tide*.8);
   float moss=smoothstep(.05,.45,cloud(p*8.,223u)+.75*n.z-.42)*smoothstep(.06,.0,h);
   c=mix(c,mix(vec3(.045,.13,.02),vec3(.19,.3,.04),clamp(.5+grainy,0.,1.)),moss*.92);
   gloss=.5;
  }else if(it.g>.2){
   c=mix(mix(vec3(.2,.19,.2),vec3(.62,.54,.45),fract(it.a*7.)),vec3(.5,.26,.18),step(.82,it.a))*(.85+.3*fine.x);
   gloss=.35;
  }
  if(it.b>0.){
   float tip=it.b;
   vec3 leaf=it.a>.5?mix(vec3(.11,.012,.035),vec3(.5,.09,.14),tip):mix(vec3(.015,.075,.02),vec3(.22,.4,.05),tip);
   c=leaf*(.75+.5*fract(it.a*13.));
   gloss=-tip;
  }
  float drifts=cloud(p*7.,230u)+.35*noise(p*60.,231u);
  if(it.g<0.){
   // Ice: clear blue with white veins and air frozen into it.
   float vein=smoothstep(.09,0.,abs(cloud(p*13.+it.a*9.,232u)));
   c=mix(vec3(.2,.5,.62),vec3(.62,.85,.92),clamp(.45+drifts,0.,1.))+.35*vein;gloss=.3;drifts-=.25;
  }
  // Snow lies on what is level and dry.
  float white=smoothstep(.02,.16,.62*min(1.4,snow*lying)-.34+drifts+.3*step(.8,it.g))*smoothstep(.45,.8,n.z)*smoothstep(.018,.034,h)*step(.001,snow);
  c=mix(c,vec3(.84,.9,.98)*(.93+.1*fine.x),white);gloss=mix(gloss,0.,white);
  // Leaves, petals, clover and hearts that have come down here.
  float fallen=dot(litter,vec4(1.));
  if(fallen>0.)for(int layer=0;layer<3;layer++){
   vec2 q=p/.07+float(layer)*vec2(.31,.67),cell=floor(q);
   for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 at=cell+vec2(x,y),a=roll(at,240u+uint(layer)),b=roll(at,250u+uint(layer));
    if(b.x>.5*min(1.5,fallen))continue;
    float pick=b.x/(.5*min(1.5,fallen))*fallen,turn=6.2832*a.x;
    int shape=pick<litter.x?1:pick<litter.x+litter.y?2:pick<litter.x+litter.y+litter.z?3:4;
    vec2 v=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*(q-at-.15-.7*a)/(.25+.16*b.y);
    float in1=smoothstep(.06,-.06,cutout(shape,v,a.y));
    if(in1>0.){c=mix(c,dyed(shape,v,fract(a.y*13.7))*(.8+.4*b.y),in1);n=normalize(n+vec3(v*.35,0.)*in1);gloss*=1.-in1;}
   }
  }
  color=vec4(c,h);
  lay=vec4(n.xy,(.2+.8*clamp(sun,0.,1.)*(1.-.62*barred(p+.067*SUN.xy/SUN.z)))/(1.+1.1*open),gloss);
 }`);
 // The same ground from further off. zoom counts how often the width of the
 // picture has doubled since the lagoon. What lies where is fixed in the world,
 // and made at the scale of how far out it lies: as the picture widens the land
 // draws together, keeps its shape, and goes under the rim.
 const realm=rough+`
 // How far out, 1 at the rim, and the zoom at which the rim gets there.
 float afar(vec2 p){return max(.3,length(p/bounds));}
 float reach(vec2 p){return zoom+log2(afar(p));}
 float octaves(vec2 p,float at,uint k,int n){
  float whole=floor(at),part=at-whole,sum=0.;
  p*=.8*exp2(zoom-whole);
  for(int m=0;m<n;m++){
   float level=whole-float(m);
   sum+=(m==0?part:m==n-1?1.-part:1.)*exp2(-part-float(m))*noise(p*exp2(float(m))+vec2(.31,.17)*level+seed,k+uint(64+int(level))*7u);
  }
  return sum;
 }
 // Grows from nothing to one and goes again on the way out.
 float while1(float at,float a,float b,float c,float d){return smoothstep(a,b,at)*smoothstep(d,c,at);}
 // Which way the land lies: one beach, then two banks of a river, one
 // long coast, the far coasts of a sea, then islands in an ocean.
 float lie(vec2 p,float at){
  vec2 q=p/bounds/afar(p);
  float far1=exp2(at-9.2),beach=dot(q,vec2(-.82,.57)),banks=abs(q.x*.93+q.y*.37)-.72/far1,coast=dot(q,vec2(.86,-.5))-.35,coasts=abs(q.x*.6-q.y*.8)-1./exp2(at-17.3);
  return beach*while1(at,-1.,0.,6.,8.5)+max(-1.2,banks)*while1(at,6.,8.5,10.,12.)+max(-1.2,coast)*while1(at,10.,12.,14.,16.)+max(-1.2,coasts)*while1(at,14.,16.,18.,20.)+.02*smoothstep(18.,20.,at)
   -.25*while1(at,2.,4.,12.,13.)-2.4*while1(at,13.4,14.2,16.8,17.9);
 }
 // Walls of rock along some sides of the pool, as far off as they are large:
 // they come in from the edges of the picture and go under the rim. One
 // number for each doubling, few of them: how tall, for its size.
 const float walls[22]=float[22](0.,0.,0.,0.,0.,0.,0.,0.,0.,1.2,0.,0.,1.3,0.,0.,0.,0.,0.,0.,0.,0.,0.);
 float crag(vec2 p,int n){
  float d=wall(p)-.1,sum=0.;int whole=int(floor(zoom));
  if(d<0.)return 0.;
  for(int k=max(0,whole-1);k<=min(21,whole+3);k++){
   float tall=walls[k],size=exp2(float(k)-zoom);
   if(tall==0.||afar(p)<size*1.12)continue;
   vec2 q=p/size+float(k)*vec2(3.7,1.9)+seed;uint own=uint(1000+k*9);
   float way1=-1.57+1.2*sin(seed*3.1+float(k)*2.3);
   float ring=afar(p)/size-1.,edge=ring-.5+.3*noise(q*.9,own)-1.6*smoothstep(.8,.25,dot(normalize(p/bounds),vec2(cos(way1),sin(way1))));
   if(edge<-.12)continue;
   // Buttresses and gullies down its face.
   edge+=.075*(1.-2.*abs(noise(q*4.3,own+1u)))+(n>4?.02*noise(q*13.,own+2u):0.);
   float up=.72*smoothstep(.0,.15,edge)+.28*smoothstep(.2,.4,edge),ridge=1.-1.5*abs(noise(q*1.5,own+4u));
   sum+=tall*size*.62*up*mix(1.,.45+.8*ridge*smoothstep(0.,.5,edge),smoothstep(8.,10.,float(k)))*smoothstep(1.75,.95,ring+.25*noise(q*.7,own+6u));
  }
  sum*=smoothstep(0.,.25,d);
  return sum>.6?.6+.35*(1.-exp((.6-sum)/.35)):sum;
 }
 // What people have built. All of it is ground, in metres: x out from the rim,
 // y along it, on the side where the window has room.
 float metres(){return 1.5*exp2(zoom);}
 vec2 beside(vec2 p,float hand1){
  hand1*=fract(seed*5.7)<.5?-1.:1.;
  return (bounds.x>bounds.y?vec2(p.x*hand1-bounds.x,p.y):vec2(-p.y*hand1-bounds.y,p.x))*metres();
 }
 float slab(vec2 p,vec2 b,float r){vec2 e=abs(p)-b+r;return length(max(e,0.))+min(max(e.x,e.y),0.)-r;}
 bool skating(){return zoom>2.4&&zoom<4.4;}
 bool urban(){return zoom>4.3&&zoom<10.5;}
 bool lofty(){return zoom>3.6&&zoom<8.5;}
 vec2 parkAt(vec2 p){return beside(p,1.)-vec2(2.5,-2.);}
 // The city lies far below the roof, so it looks smaller than what stands up
 // here, and the less so the higher the eye goes.
 float fallen1(){return metres()+330.;}
 vec2 cityAt(vec2 p){return mat2(.985,.174,-.174,.985)*(p*fallen1()+vec2(40.,25.));}
 // Past the parapet when over nothing. The deck grows out from under the rim,
 // and once it is wider than the picture it stays as large as it is.
 float ledgeOf(vec2 p){return wall(p)*metres()-46.*smoothstep(3.65,4.25,zoom);}
 float parkEdge(vec2 w){return slab(w-vec2(11.,0.),vec2(11.,18.),2.5);}
 float cityEdge(vec2 w){float a=seed*2.7;return length(w-420.*vec2(cos(a),sin(a)))-1500.+260.*noise(w/520.,1200u);}
 // A road on pillars, round the tower.
 float ringRoad(vec2 p){return (wall(p)*fallen1()-215.-45.*noise(p*1.1+seed,1201u))/3.3;}
 // How much of a place they have taken.
 float claimed(vec2 p){
  float c=0.;
  if(skating())c=smoothstep(7.,1.,parkEdge(parkAt(p)));
  if(urban())c=max(c,smoothstep(120.,10.,cityEdge(cityAt(p))));
  if(urban())c=max(c,smoothstep(7.,4.2,abs(ringRoad(p))));
  if(lofty())c=max(c,smoothstep(3.,0.,ledgeOf(p)));
  return c;
 }
 float country(vec2 p,int n){
  float d=max(0.,wall(p)-.1),at=reach(p),way=lie(p,at)+.55*octaves(p*1.6,at,3u,min(n,4))+.12;
  float rise=mix(-.55,1.35,smoothstep(-.35,.85,way)),relief1=octaves(p*2.3,at,900u,n);
  float hills=smoothstep(3.,10.,at)*smoothstep(.1,.5,rise);
  float h=(rise-.32)*mix(.12,.15,smoothstep(3.,8.,at))+(.03+.1*hills)*(relief1+hills*(.25-abs(relief1)));
  // The shelf falls away.
  h=h<0.?h*(1.+5.*smoothstep(1.,8.,at)):h;
  // The pool always has a little water round it.
  h=mix(-.105,h*afar(p),smoothstep(0.,.55,d));
  float rock1=crag(p,n);
  h=mix(h,max(h,.04),smoothstep(0.,.03,rock1))+rock1;
  return mix(h,.035,claimed(p));
 }`;
 // Plan: height, what stands there (rock 1, crown .7, roof .45), light in the
 // windows, and a number of its own.
 const built=`
 // A kidney of a pool let into the deck: how far it is to its lip.
 float kidney(vec2 w){float a=length(w-vec2(7.,-10.))-5.,b=length(w-vec2(12.5,-4.6))-4.3,k=clamp(.5+.5*(b-a)/2.4,0.,1.);return mix(b,a,k)-2.4*k*(1.-k);}
 float curved(float d,float r){return d<0.?0.:d>r?r:sqrt(r*r-sq(r-d));}
 // Concrete, in metres over the ground about it.
 float concrete(vec2 w){
  float h=2.5-curved(-kidney(w),2.3);
  // A quarter pipe along the back, a bank at the end.
  if(w.y>1.&&w.y<16.5){float f=w.x-17.2;h+=f<0.?0.:f>1.8?1.8:1.8-sqrt(max(0.,3.24-f*f));}
  h+=1.2*clamp((w.y-14.5)/2.,0.,1.)*step(w.x,16.)*step(5.,w.x);
  // A pyramid with a ledge along its top, blocks, a rail.
  vec2 f=abs(w-vec2(10.5,7.5));
  h+=1.*clamp((3.6-max(f.x,f.y))/1.8,0.,1.);
  if(f.x<.25&&f.y<2.6)h=max(h,3.85);
  if(slab(w-vec2(4.3,9.),vec2(.45,2.6),.05)<0.)h+=.55;
  if(slab(w-vec2(15.2,1.6),vec2(1.4,.45),.05)<0.)h+=.45;
  if(slab(w-vec2(6.2,1.2),vec2(.11,2.6),.05)<0.)h+=.65;
  // Steps down to the water, with a ledge beside them.
  if(w.y>3.&&w.y<14.&&w.x<2.6)h-=.4*floor(clamp((2.6-w.x)/.5,0.,5.));
  if(abs(w.y-8.5)<.3&&w.x<2.9)h=max(h,2.9-.8*max(0.,2.6-w.x));
  return h;
 }
 vec2 lampOf(vec2 w){return vec2(w.x<11.?.9:21.2,w.y<-6.?-16.6:w.y<6.?0.:16.6);}
 const vec2 BLOCK=vec2(118.,86.);
 // To the kerb of the nearest street, both ways: under nothing it is roadway.
 vec2 kerb(vec2 w){vec2 c=floor(w/BLOCK),l=w-(c+.5)*BLOCK;return .5*BLOCK-abs(l)-vec2(mod(c.x,3.)==0.?12.:8.,8.);}
 vec3 rainbow(float i){
  if(fract(seed*3.3)<.4){i=abs(i-2.);return i<.5?vec3(.95):i<1.5?vec3(.96,.55,.68):vec3(.3,.7,.95);}
  return i<.5?vec3(.86,.06,.08):i<1.5?vec3(.96,.4,.03):i<2.5?vec3(.98,.82,.08):i<3.5?vec3(.03,.45,.14):i<4.5?vec3(.02,.2,.75):vec3(.35,.04,.5);
 }`;
 const terrain=()=>g.pass(common+realm+built+`
 void main(){
  vec2 p=plane(uv*2.-1.);
  // The pool hides what is under it.
  if(wall(p)<0.){color=vec4(-.5,0.,0.,.5);return;}
  bool taken=claimed(p)>.999;
  float h=taken?.035:country(p,9),kind=0.,lit=0.,own=.5,M=metres();
  if(skating()){
   vec2 w=parkAt(p);float e=parkEdge(w);
   if(e<0.){
    vec2 post=w-lampOf(w);
    kind=2.;h=.035+(concrete(w)*1.35-1.)/M;lit=.2*exp(-.12*dot(post,post));
    if(length(post)<.3){h=.035+8.5/M;kind=5.;lit=1.;}
   }
  }
  if(urban()){
   vec2 w=cityAt(p);
   if(cityEdge(w)<0.){
    vec2 k=kerb(w),block1=floor(w/BLOCK);
    kind=3.;
    float tall=0.;
    if(min(k.x,k.y)>0.){
     kind=3.5;
     vec2 l=w-block1*BLOCK,lot=floor(l/BLOCK*vec2(3.,2.)),at=block1*vec2(3.,2.)+lot,a=roll(at,1210u),b=roll(at,1211u);
     vec2 size=BLOCK/vec2(3.,2.),m=abs(l-(lot+.5)*size),half1=.5*size-vec2(3.5)-6.*b;
     float core=exp(-sq(length(w)/650.));
     if(roll(block1,1212u).x>.9){
      // A square with trees.
      float tree=.8-length(fract(w/13.)-.5)*2.;
      if(tree>0.){kind=.7;tall=9.*sqrt(tree);own=a.x;}else kind=0.;
     }else if(min(k.x,k.y)>3.&&m.x<half1.x&&m.y<half1.y){
      kind=4.;own=a.x;
      tall=mix(9.,24.,a.y)+core*(12.+300.*b.x*b.x*b.x*b.x);
      // Towers step in as they rise, and carry their machines on the roof.
      vec2 in1=m/half1;float inner=max(in1.x,in1.y);
      if(tall>80.)tall*=inner>.82?.42:inner>.6?.8:1.;
      if(inner<.3)tall+=5.;
     }
    }else{
     vec2 lane=abs(mod(w,26.)-13.);
     lit=.16*exp(-.07*sq(k.x<0.?lane.y:lane.x))+step(.93,roll(floor(w/5.),1213u).x)*.5;
    }
    // Seen from so high, all of it is flatter.
    h=.035+min(.85,tall*4.*M/sq(fallen1()));
   }
  }
  float loop1=abs(ringRoad(p));
  if(urban()&&loop1<4.2){kind=3.;h=.045;own=.2;lit=.5*step(abs(loop1-3.8),.4)*step(.7,fract(dot(p,vec2(.8,.6))*fallen1()/40.));}
  if(lofty()){
   float e=ledgeOf(p),out1=wall(p)*M;
   if(e<0.){
    vec2 w=p*M,at=floor(w/9.),l=w-(at+.5)*9.,a=roll(at,1250u);
    vec2 pad=beside(p,1.)-vec2(25.,0.);
    float R=length(pad),up=0.;
    kind=6.;own=0.;lit=0.;
    if(e>-1.6){up=1.6;own=.1;lit=.75*exp(-1.4*dot(vec2(mod(w.x+w.y,6.)-3.,e+.8),vec2(mod(w.x+w.y,6.)-3.,e+.8)));}
    else if(R<13.){up=.5;own=.2;lit=step(abs(R-12.2),.35)*step(.6,fract(atan(pad.y,pad.x)*3.82));}
    else if(out1>8.&&e<-7.&&R>19.){
     float box1=slab(l,vec2(3.2,1.5),.3);
     if(a.x<.13){if(box1<0.){up=1.;own=.3;if(box1<-.4){kind=.7;own=a.y;up=1.6+1.6*max(0.,.7+noise(w*.9,1251u));}}}
     else if(a.x<.17){if(slab(l,vec2(2.6,2.6),.2)<0.){up=2.6;own=.4;if(length(l)<1.9)up=2.1;}}
     else if(a.x<.29){
      // Loungers in pairs, with a parasol between them.
      vec2 m=vec2(abs(l.x)-1.9,l.y);
      if(slab(m,vec2(.55,1.3),.15)<0.){up=m.y>.6?1.:.5;own=.5;}
      if(length(l)<1.25){up=2.8-.5*length(l);own=.6+.09*floor(a.y*4.);}
     }else if(a.x<.32&&slab(l,vec2(3.4,2.2),.1)<0.){up=.7+.3*abs(l.x);own=.98;lit=.3;}
    }
    h=.05+up*1.4/M;
   }
  }
  // Boulders, palms and trees, huts, each at its own true size in metres.
  for(int layer=taken?6:0;layer<6;layer++){
   float size=layer==0?2.:layer==1?7.:layer==2?9.:layer==3?26.:layer==4?60.:3.4,cell=size/(1.5*exp2(zoom));
   if(cell<.012||cell>.2)continue;
   float shown=smoothstep(.012,.02,cell)*smoothstep(.2,.12,cell);
   vec2 q=p/cell,c=floor(q);
   for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 at=c+vec2(x,y),a=roll(at,300u+uint(layer)),b=roll(at,310u+uint(layer)),m=(at+.2+.6*a)*cell;
    bool hut=layer==2||layer==4,shade=layer==5;
    float r=cell*(layer==0?.1+.36*b.y*b.y:.26+.2*b.y)*shown;
    if(b.x>(hut||shade?.55:layer==0?.6:.87)||length(p-m)>1.35*r)continue;
    float foot=country(m,3);
    if(wall(m)<.1+.45*cell||foot<(layer==0?-.02:.012)||shade&&foot>.05||b.x>(hut||shade?.3:layer==0?.35:.62)+.5*noise(m*3.,320u))continue;
    if(claimed(m)>.05)continue;
    // Nothing grows on a wall.
    if(foot>.06&&abs(country(m+normalize(m)*max(.03,.5*cell),3)-foot)>.05)continue;
    float turn=6.2832*a.x,top=-1.;
    vec2 v=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*(p-m)/r;
    float as=0.;
    if(hut){
     vec2 e=abs(v)-vec2(.95,.6);
     if(max(e.x,e.y)<0.){top=.55-.55*abs(v.y);as=.45;}
    }else if(layer==0){
     v+=.3*vec2(noise(v*1.6+at,330u),noise(v*1.6+at,331u));
     float f=1.-dot(v,v)*(1.+.25*sin(3.*atan(v.y,v.x)+9.*a.y));
     if(f>0.){top=.5*sqrt(f)-.08;as=1.;}
    }else if(shade){
     // A parasol and a towel by it.
     float R=length(v);
     if(R<.62){top=.75-.4*R;as=.2+.04*step(.5,fract(atan(v.y,v.x)/6.2832*4.));}
     else if(abs(v.x-.95)<.24&&abs(v.y)<.5){top=.03;as=.24;}
    }else{
     // Fronds from close by, a round crown from further off.
     float R=length(v),t=atan(v.y,v.x),frond=abs(fract(t/6.2832*9.)-.5)*2.;
     float leaf=mix(1.-.5*frond-.25*sq(R),sqrt(max(0.,1.-R*R)),smoothstep(6.,7.5,zoom));
     if(R<1.&&leaf>.25+.45*R*smoothstep(7.5,6.,zoom)){top=.55+.7*leaf;as=.7;}
    }
    if(as>0.&&foot+r*top>h){h=foot+r*top;kind=as;own=shade?a.y:b.y;lit=as==.45?.3*step(.35,a.y):0.;}
   }
  }
  // Towns too small for their houses to show: lights that gather by the sea.
  if(zoom>8.&&h>.0){
   float near=octaves(p*3.,reach(p),700u,6),town=smoothstep(.1,.5,near)*smoothstep(.12,.01,h/afar(p))*smoothstep(8.,10.,zoom);
   for(int m=0;m<2;m++){
    float whole=floor(zoom)+float(m),part=fract(zoom);
    vec2 q=p*170.*exp2(zoom-whole+1.),spot=roll(floor(q),710u+uint(whole));
    lit=max(lit,(m==0?1.-part:part)*town*step(.62,spot.x)*exp(-6.*dot(fract(q)-.5,fract(q)-.5)));
   }
  }
  color=vec4(h,kind,lit,own);
 }`);
 const nation=()=>g.pass(common+realm+built+carved+`
 uniform sampler2D plan;
 uniform float snow,lying;
 layout(location=1) out vec4 lay;
 vec2 spotOf(vec2 p){return .5+.5*project(vec3(p,0.));}
 float high(vec2 p){return textureLod(plan,spotOf(p),0.).r;}
 // Walls hang over at the top: below it the rock is hollowed out, and its beds
 // stand out in ledges.
 vec2 hang(vec2 p,float z){
  float bed=z*30.+.8*sin(p.x*2.3+p.y*1.7),up=smoothstep(.05,.25,z)*(while1(zoom,8.2,9.,10.6,11.2)+while1(zoom,11.2,11.8,13.6,14.4));
  return p*(1.-up*(.075*smoothstep(.5,.3,z)+.012*smoothstep(-.5,.5,sin(bed)+.7*sin(bed*2.3+1.))));
 }
 void main(){
  vec2 p=plane(uv*2.-1.),e=1./vec2(textureSize(plan,0)),rise1=steep(p);
  if(wall(p)<0.){color=lay=vec4(0);return;}
  // Down along the eye until it meets the ground.
  float TOP=zoom>8.&&zoom<14.5?.96:skating()?.6:.24;
  const float step1=.024;
  float z=TOP,low=0.;
  for(int i=0;i<40&&z>.012;i++){if(high(hang(p-rise1*z,z))>z)break;z-=step1;}
  if(z>.5*step1){low=z;z+=step1;for(int i=0;i<6;i++){float mid=.5*(z+low);if(high(hang(p-rise1*mid,mid))>mid)low=mid;else z=mid;}}
  else low=clamp(high(p-rise1*max(0.,high(p))),0.,step1);
  vec2 flat1=p;p=hang(p-rise1*low,low);
  vec2 at1=spotOf(p);
  vec4 it=textureLod(plan,at1,0.);it.gba=texelFetch(plan,ivec2(at1*vec2(textureSize(plan,0))),0).gba;
  float h=low>0.?low:it.r,X=plane((at1+vec2(e.x,0.))*2.-1.).x-p.x,Y=plane((at1+vec2(0.,e.y))*2.-1.).y-p.y,face=smoothstep(.02,.06,it.r-h)*smoothstep(.05,.12,h);
  vec2 fall=vec2((textureLod(plan,at1+vec2(e.x,0.),0.).r-textureLod(plan,at1-vec2(e.x,0.),0.).r)/X,
                 (textureLod(plan,at1+vec2(0.,e.y),0.).r-textureLod(plan,at1-vec2(0.,e.y),0.).r)/Y)*.5;
  // Beds of rock, some proud of the rest.
  float bed=h*30.+.8*sin(p.x*2.3+p.y*1.7),ledge=1.4*noise(vec2(bed*.8,1.7+.3*dot(p,vec2(1.,1.3))),981u)+.4*noise(vec2(bed*3.,dot(p,vec2(5.,7.))),982u);
  vec3 n=normalize(vec3(-fall*(1.+.5*face*ledge),1.+face*(1.1*ledge+.25*cos(bed))));
  float sun=1.;
  for(int i=1;i<=24;i++){
   float t=.0025*float(i)+.0003*float(i*i)+.00005*float(i*i*i);
   sun=min(sun,.5+(h+t*SUN.z/length(SUN.xy)-high(p+t*normalize(SUN.xy)))/(.14*t+.0015));
  }
  vec2 cloth=p+vec2(.6,1.1)*h;
  float at2=reach(p),tall1=h/afar(p),patch1=octaves(cloth*4.,at2,500u,7),fine=octaves(cloth*22.,at2,520u,5);
  float green=smoothstep(3.,7.,at2),snow=smoothstep(9.,13.,at2);
  vec3 sand1=mix(vec3(.86,.68,.45),vec3(.98,.87,.68),clamp(.5+patch1,0.,1.));
  vec3 grass=mix(vec3(.06,.2,.035),vec3(.3,.42,.08),clamp(.5+1.2*patch1+fine,0.,1.));
  grass=mix(grass,vec3(.62,.44,.2),smoothstep(.15,.6,patch1)*smoothstep(11.,16.,at2));
  vec3 stone=mix(vec3(.16,.14,.13),vec3(.5,.42,.34),clamp(.5+fine+.5*patch1,0.,1.));
  float beach=mix(.05,.004,smoothstep(3.,11.,at2));
  vec3 c=mix(sand1,grass,green*smoothstep(beach,beach*2.+.004,tall1+.02*fine));
  c=mix(c,stone,green*smoothstep(.86,.62,n.z+.2*fine));
  vec3 cliff=mix(vec3(.72,.56,.4),mix(vec3(.62,.36,.25),vec3(.42,.38,.38),smoothstep(-.1,.3,ledge)),smoothstep(-.35,.1,ledge))*(.8+.5*fine);
  cliff=mix(cliff,vec3(.5,.48,.55)*(.8+.6*fine),snow);
  cliff=mix(cliff,vec3(.12,.2,.07),smoothstep(.1,.45,patch1+fine)*.6*(1.-snow));
  c=mix(c,cliff,max(face*smoothstep(.06,.14,h),smoothstep(.75,.5,n.z)*smoothstep(.08,.16,h)));
  // Dark under what hangs over.
  float shade1=0.;
  for(int i=1;i<=5;i++){float t=.02*float(i*i)+.01;shade1=max(shade1,smoothstep(.0,.9,(high(p+normalize(p)*t)-h)/t-.6)/(1.+.3*float(i)));}
  c=mix(c,vec3(.6,.66,.75)*(.85+.3*fine),snow*smoothstep(.1,.15,h+.16*patch1+.05*fine)*smoothstep(.45,.75,n.z));
  // Fields: each its own crop, sown its own way.
  float farm=while1(at2,9.,9.8,11.,11.8)*smoothstep(.012,.02,tall1)*smoothstep(.13,.08,tall1)*step(it.g,.1);
  if(farm>0.){
   vec2 w=mat2(.9,.43,-.43,.9)*(p*metres()+80.*vec2(noise(p*metres()/760.,1220u),noise(p*metres()/760.,1221u)))/vec2(420.,260.),a1=roll(floor(w),1222u),q=min(fract(w),1.-fract(w));
   vec3 crop=a1.x<.3?vec3(.72,.58,.2):a1.x<.5?vec3(.34,.46,.1):a1.x<.7?vec3(.16,.32,.06):a1.x<.82?vec3(.5,.34,.18):a1.x<.92?vec3(.62,.66,.22):vec3(.5,.36,.66);
   crop*=.88+.2*sin((a1.y<.5?w.x:w.y)*110.)*smoothstep(11.,9.6,zoom)+.4*fine;
   c=mix(c,mix(vec3(.05,.13,.03),crop,smoothstep(.015,.035,min(q.x,q.y))),farm*step(.22,a1.y));
  }
  float gloss=0.;
  if(it.g>1.5){
   float M=metres();
   if(it.g<2.5){
    // Poured in squares, stained and skated smooth; the pool is painted.
    vec2 w=parkAt(p),j=abs(fract(w/3.)-.5)*3.;
    float k=kidney(w),ink1=.5+.5*fine;
    c=mix(vec3(.25,.24,.225),vec3(.42,.405,.38),clamp(.5+.9*patch1+.7*fine,0.,1.));
    c*=1.-.35*smoothstep(1.44,1.48,max(j.x,j.y))*step(0.,k);
    if(k<0.){vec3 pool1=k>-3.?rainbow(min(5.,floor(-k*2.))):vec3(.3,.66,.8);c=mix(c,pool1*(.75+.35*ink1),.62+.3*ink1);}
    c=mix(c,vec3(.9,.88,.8),smoothstep(.2,.1,abs(k-.05)));
    vec2 f=abs(w-vec2(10.5,7.5));float top1=max(f.x,f.y);
    if(top1<3.6)c=mix(c,(f.x>f.y?vec3(.96,.45,.55):vec3(.98,.72,.25))*(.8+.3*ink1),.7);
    if(w.x>17.2&&w.y>1.&&w.y<16.5)c=mix(c,vec3(.2,.55,.6)*(.8+.3*ink1),.65*smoothstep(-.1,.25,noise(w*.35,1230u)));
    float hoop=length(w-vec2(4.4,-16.))-1.1;
    c=mix(c,vec3(.95),smoothstep(.12,.05,abs(hoop))*.8);
    gloss=.12;
   }else if(it.g<3.2){
    c=vec3(.085,.085,.095)*(1.+.7*fine);
    float px1=M*1.4/270.,mark1;
    if(abs(ringRoad(p))<4.3){float r1=ringRoad(p);px1=fallen1()/900.;mark1=max(smoothstep(px1,0.,abs(r1)-.12)*step(.45,fract(dot(p,vec2(.8,.6))*fallen1()/34.)),smoothstep(px1,0.,abs(abs(r1)-3.5)-.1));c=mix(c,vec3(.8,.76,.6),mark1*.8);}
    else{
     vec2 w=cityAt(p),k=kerb(w),m1=abs(fract(w/BLOCK+.5)-.5)*BLOCK;
     bool crossing=k.x<0.&&k.y<0.;
     float along1=k.x<0.?w.y:w.x,to1=k.x<0.?k.y:k.x;
     mark1=crossing?0.:max(step(k.x<0.?m1.x:m1.y,1.1)*step(.4,fract(along1/16.)),step(to1,8.)*step(2.,to1)*step(.5,fract((k.x<0.?w.x:w.y)/4.5)));
     c=mix(c,vec3(.75,.73,.62),mark1*.6*smoothstep(9.8,8.6,zoom));
    }
   }else if(it.g<3.8)c=vec3(.6,.57,.52)*(1.+.4*fine);
   else if(it.g<4.5){
    vec2 w=cityAt(p);
    float storey=(h-.035)*sq(fallen1())/(4.*M),o1=it.a;
    vec3 wall1=o1<.2?vec3(.82,.72,.56):o1<.4?vec3(.66,.36,.26):o1<.55?vec3(.86,.84,.8):o1<.72?vec3(.2,.38,.46):o1<.86?vec3(.72,.5,.52):vec3(.26,.28,.34);
    vec3 roof1=fract(o1*7.3)<.4?vec3(.6,.27,.16):fract(o1*7.3)<.75?vec3(.6,.58,.54):fract(o1*7.3)<.88?vec3(.2,.42,.16):vec3(.3,.5,.58);
    c=roof1*(.85+.4*fine);
    if(face>.3){
     vec2 q=vec2(abs(n.x)>abs(n.y)==(bounds.x>bounds.y)?w.y:w.x,storey)/vec2(8.,9.),pane=abs(fract(q)-.5);
     float glass=smoothstep(.4,.3,pane.x)*smoothstep(.38,.28,pane.y)*smoothstep(10.4,9.2,zoom),on1=step(.5,roll(floor(q)+floor(o1*97.),1240u).x);
     c=mix(wall1*(.85+.3*fine),vec3(.07,.12,.17),glass*.85);
     it.b=glass*on1*.55;gloss=.3*glass;
    }
   }else c=mix(vec3(.3,.32,.36),vec3(1.,.9,.7),smoothstep(7.,8.,(h-.035)*M));
   if(it.g>5.5){
    // Boards about the pool, pavers further out.
    vec2 w=p*M;float o1=it.a,board=fract(w.x/.9),paver=max(abs(fract(w.x/3.)-.5),abs(fract(w.y/3.)-.5));
    vec3 deck1=mix(vec3(.42,.25,.13),vec3(.62,.41,.23),roll(vec2(floor(w.x/.9),floor(w.y/7.+7.*fract(floor(w.x/.9)*.618))),1260u).x)*(1.-.5*smoothstep(.42,.5,abs(board-.5))*smoothstep(6.6,5.4,zoom));
    c=mix(deck1,mix(vec3(.2,.2,.195),vec3(.34,.33,.31),clamp(.5+patch1+.5*fine,0.,1.))*(1.-.3*smoothstep(.47,.49,paver)*smoothstep(7.2,6.,zoom)),smoothstep(8.,8.3,wall(p)*M))*(.9+.25*fine);
    if(o1>.05&&o1<.15)c=vec3(.75,.74,.7);
    else if(o1<.25&&o1>.15){
     vec2 pad=beside(p,1.)-vec2(25.,0.);float R=length(pad);
     c=vec3(.13,.2,.2)*(1.+.4*fine);
     float H1=min(slab(vec2(abs(pad.x)-2.6,pad.y),vec2(.7,4.2),.05),slab(pad,vec2(2.6,.7),.05));
     c=mix(c,vec3(.92),max(step(H1,0.),step(abs(R-9.),.5)));c=mix(c,vec3(.95,.72,.1),step(abs(R-12.2),.5));
    }else if(o1<.35&&o1>.25)c=vec3(.3,.27,.24);
    else if(o1<.45&&o1>.35){vec2 l=fract(w/9.)*9.-4.5;c=mix(vec3(.58,.6,.6),vec3(.1),step(length(l),1.9)*step(.45,fract(length(l)*2.)));}
    else if(o1<.55&&o1>.45)c=vec3(.93,.92,.88);
    else if(o1>.95)c=vec3(.35,.6,.7);
    else if(o1>.55){vec2 l=fract(w/9.)*9.-4.5;float t=floor(fract(atan(l.y,l.x)/6.2832)*10.);c=mod(t,2.)<.5?vec3(.96):rainbow(mod(floor((o1-.6)/.09+.5)*2.+floor(t*.5),6.));}
   }
   gloss=it.b>.02?-it.b:gloss;
  }else if(it.g>.8)c=stone*(.8+.5*it.a);
  else if(it.g>.6)c=mix(vec3(.03,.13,.02),vec3(.24,.42,.05),clamp(it.a+fine,0.,1.));
  else if(it.g>.3)c=mix(vec3(.62,.2,.1),vec3(.7,.6,.46),step(.5,it.a));
  else if(it.g>.15)c=it.g>.22?vec3(.9,.86,.8):.5+.5*cos(6.2832*(it.a+vec3(0.,.33,.67)));
  if(it.g>.15&&it.g<1.5)gloss=.05;
  c=mix(c,vec3(.8,.87,.95),.9*smoothstep(.0,.3,.7*min(1.4,snow*lying)-.55+patch1+.6*fine)*smoothstep(.5,.8,n.z)*smoothstep(.004,.02,h)*step(.001,snow));
  if(it.g<1.5){if(face>.5)gloss=.12;else gloss-=it.b*smoothstep(.3,.1,h);}
  // Streets are lit by the walls about them as well.
  bool town1=it.g>2.8;
  if(town1&&it.g<4.8&&lofty()){
   // Down there it is hazy, and the tower throws its shade over it.
   float e=ledgeOf(p),over1=ledgeOf(p+normalize(SUN.xy)*.3);
   c*=(.35+.65*smoothstep(0.,.2*metres(),e))*mix(.4,1.,smoothstep(-6.,6.,over1));
   c=mix(c,vec3(.42,.52,.62),.42*330./fallen1());
   it.b*=smoothstep(.0,.05*metres(),e);
  }
  if(town1){shade1*=.35;sun=.45+.55*clamp(sun,0.,1.);}
  color=vec4(c*(1.-.45*shade1),h);
  lay=vec4(n.xy,(1.-.4*shade1)*(.2+.8*clamp(sun,0.,1.)*(1.-.62*barred(p+.067*SUN.xy/SUN.z))),gloss);
 }`);
 // A frame about the pool, from a line near the wall to the window's edge:
 // eight corners, inner and outer, joined into eight triangles.
 const framed=inner=>common+`
 out vec2 uv;
 void main(){
  int side=gl_VertexID/6,k=gl_VertexID%6,turn=(side+(k==1||k==2||k==4?1:0))&3;
  bool inner=k==2||k==4||k==5;
  vec2 at=vec2(turn==0||turn==3?-1.:1.,turn<2?-1.:1.);
  vec2 q=inner?project(vec3(vec2(at.x,-at.y)*(bounds+(${inner})),0.)):at;
  uv=q*.5+.5;
  gl_Position=vec4(q,.9999,1.);
 }`;
 const day=`
 vec3 moon(){return mix(lamp()*2.3,vec3(.36,.52,1.)*.72*beam,night);}`;
 // The rim stands still, so it is drawn once for each light: what the lamp
 // and the sky give it, and how it answers the glow of the pool. Last in warm:
 // above a half what its openings let out over the lagoon, below it its shade
 // on the pool.
 const timbered=g.pass(common+lighting+carved+day+`
 uniform sampler2D wear;
 uniform float snow,lying;
 layout(location=1) out vec4 warm;
 void main(){
  vec2 p=plane(uv*2.-1.);
  if(zoom>0.){vec4 s=strata(p*5.),t=strata(p*17.);p+=grown(.6,4.)*(.05*(s.gb-.5)+.035*(t.rg-.5));}
  float d=wall(p);
  // The rim. What stands higher is seen further up the picture, so follow the
  // eye down through it, in its own straight measure.
  vec2 rise1=vec2(p.x,p.y-camera.y/camera.w)*camera.w/camera.z;
  vec3 warm1=vec3(0),wood=vec3(0);
  vec4 low=along(p),top=along(p-rise1*HIGH);
  float cover=0.;
  if(min(abs(low.y),abs(top.y))<.056){
   float span=low.z,mid=floor(.5*(low.x+top.x)+.5),pixel=fwidth(p.x);
   vec3 v=vec3((top.x-mid)*span,top.y,HIGH),go=(vec3((low.x-mid)*span,low.y,0.)-v)/HIGH;
   float pace=1./length(go),near1=1.,d1=1.;
   for(int i=0;i<12;i++){
    d1=timber(v,span);near1=min(near1,d1);
    if(d1<.0004||v.z<0.)break;
    v+=go*d1*pace;
   }
   cover=smoothstep(pixel*.75,0.,near1)*smoothstep(0.,.003,v.z);
   if(cover>0.){
    const vec2 e=vec2(.0016,-.0016);
    vec3 m=normalize(e.xyy*timber(v+e.xyy,span)+e.yyx*timber(v+e.yyx,span)+e.yxy*timber(v+e.yxy,span)+e.xxx*timber(v+e.xxx,span));
    vec2 q=abs(p)-bounds+.125,out1=(q.x>0.&&q.y>0.?normalize(q):q.x>q.y?vec2(1,0):vec2(0,1))*sign(p);
    // Counting runs from the middle of the long sides to the short ones.
    vec2 on=vec2(-out1.y,out1.x)*sign(p.x*p.y);
    vec3 n=vec3(on*m.x+out1*m.y,m.z),dir=normalize(vec3(-rise1,-1.)),r=reflect(dir,n);
    vec3 sun1=vec3(dot(SUN.xy,on),dot(SUN.xy,out1),SUN.z);
    // Years of hands and ropes: scratches in the oil, dull where it is gone.
    vec2 rubbed=vec2(low.x*span*.9,v.y*2.4+v.z*2.);
    vec3 it1=texture(wear,rubbed).rgb;
    float mar=it1.r;
    vec2 fall=1.33*(on*(it1.g-.50196)+out1*(it1.b-.50196));
    n=normalize(n-vec3(.3*fall,0.));
    r=reflect(dir,n);
    float open=clamp(timber(v+m*.016,span)/.016,0.,1.),clear=1.;
    for(int i=1;i<5;i++){float t=.008*float(i);clear=min(clear,.5+timber(v+m*.002+sun1*t,span)/(.5*t));}
    clear=clamp(clear,0.,1.);
    // Long grain that swells round a knot now and then, under clear oil.
    // Ten tiles of it go round, so that it closes on itself.
    float half2=2.*low.w,run=((p.x>0.?p.y>0.?low.x:half2-low.x:p.y<0.?half2+low.x:2.*half2-low.x)/half2)*5.;
    float swell1=.5*texture(grain,vec2(run*.4,v.y*.9+.3*v.z)).g+.5*texture(grain,vec2(run*.8+.4,v.y*2.3)).r;
    float line=.5+.5*sin(330.*(v.y+.6*v.z)+42.*swell1);
    float pore=texture(grain,vec2(run*.7,v.y*5.+v.z*3.)).r;
    vec3 w=mix(vec3(.026,.0085,.004),vec3(.21,.075,.026),clamp(.1+.75*line*pore+1.5*(swell1-.4),0.,1.));
    // Cut across the grain inside the openings, it is paler.
    w=mix(w,vec3(.27,.13,.055),.4*smoothstep(.4,1.,abs(m.x)));
    // Further off the wall is a reef, then hills, then a range with snow on it.
    if(zoom>0.){
     vec2 at=p*3.+.7*v.z,e1=vec2(.006,0.);
     vec4 s=strata(at),t=strata(p*13.+v.z);
     // Crowns of trees, kept by their size like everything else.
     float crowns=0.;vec2 lean=vec2(0);
     for(int m=0;m<3;m++){
      float part=fract(zoom),k=exp2(part+float(m))*26.,w=(m==0?part:m==2?1.-part:1.)*exp2(-float(m)-part);
      vec2 q=p*k+(floor(zoom)-float(m))*7.3;float o=bubble(q);
      crowns+=w*o;lean+=w*vec2(bubble(q+vec2(.3,0.))-o,bubble(q+vec2(0.,.3))-o);
     }
     float fine=s.g+t.r-1.,up=n.z-3.*abs(s.r-.5)+.2,wooded=grown(3.,7.)*smoothstep(.35,.75,up);
     vec3 rock=mix(vec3(.09,.075,.06),vec3(.42,.34,.26),clamp(.5+2.2*fine+.3*sin(260.*v.z+9.*s.r),0.,1.));
     vec3 grass=mix(vec3(.03,.11,.015),vec3(.24,.36,.05),clamp(.5+2.6*fine,0.,1.));
     vec3 far1=mix(rock,grass,smoothstep(.35,.75,up+1.2*fine)*grown(2.,6.));
     far1=mix(far1,vec3(.55,.61,.7),smoothstep(.62,.8,up+1.5*fine)*grown(9.,13.));
     float rough1=grown(.6,3.5);
     far1*=mix(1.,.45+1.1*crowns,wooded);
     w=mix(w,far1,rough1);mar=mix(mar,1.,rough1);
     n=normalize(n+rough1*vec3(3.2*(s.gb-.5)+2.6*(t.rg-.5)-2.2*wooded*lean,0.));
     clear*=mix(1.,smoothstep(.3,.55,s.a),.6*rough1);
     r=reflect(dir,n);
    }
    vec3 above=mix(vec3(.36,.45,.52),vec3(.045,.05,.17),night)*skylight,key=moon();
    float facing=max(0.,-dot(n,dir)),fresnel=(.04+.22*pow(1.-facing,4.))*(.3+.7*max(0.,n.z));
    float inward1=.35+.65*max(0.,-m.y);
    w+=mar*vec3(.05,.03,.018);
    wood=w*(key*max(0.,dot(n,SUN))*clear+above*(.35+.65*n.z)*open);
    wood+=fresnel*open*sky(r,.14)*mix(.8,1.3,night);
    warm1=(w*(.4+.6*open)+fresnel*open)*inward1*mix(.4,1.15,night);
    wood+=key*clear*(.9*(1.-.7*mar)*pow(max(0.,dot(r,SUN)),mix(90.,30.,mar))+.09*pow(max(0.,dot(r,SUN)),9.));
    // Snow along the top, in drifts with a soft edge.
    vec4 lump=texture(grain,p*.62),crumb=texture(grain,p*4.3);
    float bank=.6*min(1.4,snow*lying)-.2+1.1*(lump.r-.5)+.7*(lump.g-.5)+.25*(crumb.r-.5)-5.2*abs(v.y+.004);
    float white=smoothstep(0.,.05,bank)*smoothstep(.4,.7,m.z)*step(.001,snow);
    if(white>0.){
     vec3 soft1=normalize(vec3(.5*(lump.gr-.5)+.35*(crumb.rg-.5)-out1*sign(v.y)*.9*smoothstep(.12,0.,bank),1.));
     wood=mix(wood,vec3(.84,.9,.98)*(key*.7*max(0.,dot(soft1,SUN))*clear+above*(.45+.5*soft1.z)*(.7+.3*smoothstep(0.,.12,bank))),white);
     warm1=mix(warm1,vec3(.75)*mix(.4,1.,night)*(.55+.45*soft1.z),white);
    }
    // Wet to a hand above the water.
    float dry=mix(.6,1.,smoothstep(.0,.03,v.z));wood*=dry;warm1*=dry;
   }
  }
  float gap=.5+.5*cos(6.2832*along(p).x);
  warm=vec4(warm1,d<.047?.5-.5*(1.-smoothstep(0.,.092,d))*.42*barred(p+.067*SUN.xy/SUN.z)*smoothstep(-.09,-.05,d)
                        :.5+.5*min(1.,exp(-6.5*max(0.,d-.05))*mix(1.,.45+1.1*gap,exp(-9.*d))/1.55));
  color=vec4(wood,cover);
 }`);
 // What moves over the ground. It moves slowly, so a third of the window is
 // drawn in each frame and kept.
 const lagoon=g.pass(common+lighting+day+`
 uniform sampler2D coast,lay,skin,foam,wood,warm,under;
 // Grains that mirror the lamp for a moment, each in a colour of its own.
 vec3 glitter(vec2 p,float size,vec2 stir){
  vec2 q=p*size,cell=floor(q);
  float a=textureLod(grain,(cell+.5)/256.,0.).a,b=fract(dot(cell,vec2(.7549,.5698)));
  vec2 v=q-cell-.5;
  float turn=sin(b*627.+clock*(.35+b)+dot(stir,vec2(70.,50.))+7.*dot(p,vec2(1.3,.7)));
  float flash=smoothstep(.9,.985,a)*smoothstep(.55,1.,turn)*exp(-dot(v,v)*9.);
  return flash*mix(vec3(1.),spectrum(fract(a*713.))*2.2,.45);
 }
 vec3 stars(vec2 p){
  vec3 sum=vec3(0);
  for(int i=0;i<2;i++){
   vec2 q=p*(i==0?38.:90.)+float(i)*9.1,cell=floor(q);
   vec4 own=textureLod(grain,(cell+.5)/256.,0.);
   float b=fract(dot(cell,vec2(.7549,.5698))+own.a*7.);
   vec2 v=q-cell-.2-.6*vec2(b,fract(b*37.));
   sum+=step(.55,fract(b*91.))*exp(-dot(v,v)*(i==0?190.:60.))*(i==0?5.:.7)*sq(fract(b*13.))*(.8+.2*sin(clock*2.+b*90.))*mix(vec3(1.,.72,.5),vec3(.6,.78,1.),fract(b*53.));
  }
  // A faint band of far ones.
  float band=exp(-sq(2.2*dot(p,vec2(.5,.86))-.9));
  return sum+band*vec3(.012,.01,.028)*smoothstep(.35,.75,texture(grain,p*.8).r);
 }
 // Rolling water, kept by its true size as the ground is: how high it stands,
 // then which way it falls. Crests are narrow and troughs are wide.
 vec3 rolling(vec2 p){
  float whole=floor(zoom),part=zoom-whole;vec3 sum=vec3(0);
  for(int m=0;m<3;m++){
   float k=whole-float(m),size=exp2(k-zoom)*2.4,much=size*(m==0?part:m==1?1.-.6*part:.4*(1.-part));
   for(int i=0;i<2;i++){
    float a=2.4*k+1.1*float(i)+.6,f=(i==0?6.2832:9.7)/size;vec2 d=vec2(cos(a),sin(a));
    float x=dot(p,d)*f-clock*(i==0?.8:1.1)+1.4*sin(dot(p,d.yx*vec2(1.,-1.))*f*.31+k),e=exp(1.7*(sin(x)-1.))*much*(i==0?.5:.16);
    sum+=vec3(e,e*1.7*cos(x)*f*d);
   }
  }
  return sum;
 }
 void main(){
  ivec2 here=ivec2(gl_FragCoord.xy);
  color=vec4(0);
  if(textureLod(wood,ashore(uv),0.).a>.996)return;
  vec2 p=plane(uv*2.-1.);
  vec4 film=texture(skin,uv);
  float d=wall(p),fine1=log2(1740.*fwidth(p.x));
  vec3 key=moon(),c,pool=diffuse(p);
  // Bent by the surface, more where it is deeper.
  vec2 tilt=film.xy;
  vec4 beneath=texture(under,uv);
  vec2 there=ashore(uv-tilt*.3*clamp(beneath.a,0.,.3)*vec2(.5,-.5)*camera.x/bounds),was=ashore(uv);
  vec4 ground1=texture(coast,there),it=texture(lay,there);
  float depth=tide(p,film.z)*(1.-.85*grown(2.,10.))-ground1.a;
  float under1=smoothstep(0.,.006,depth),damp=smoothstep(.034,.012,ground1.a),stone=max(0.,it.a);
  vec3 n=vec3(it.xy,sqrt(max(.05,1.-dot(it.xy,it.xy)))),dir=normalize(vec3(p,0.)-vec3(0.,camera.yz)/camera.w);
  vec3 base=ground1.rgb*mix(1.,mix(.62,.9,under1),damp);
  float sun=max(0.,dot(n,SUN))*it.z;
  vec3 sky1=mix(vec3(.34,.45,.55),vec3(.016,.026,.085),night)*skylight*mix(it.z,.55+.45*it.z,smoothstep(.05,.2,ground1.a))*(.6+.4*n.z);
  vec3 prism=mix(vec3(1.),beneath.rgb,smoothstep(0.,.05,depth));
  vec3 spill=pool*(.75+.8*max(0.,textureLod(warm,was,0.).a*2.-1.))*mix(.35,1.5,night);
  float tall1=smoothstep(.05,.16,ground1.a);
  if(tall1>0.){
   // What stands up takes the light of the whole pool on the side that faces it.
   vec2 foot1=p-steep(p)*ground1.a,near1=clamp(foot1,-.9*bounds,.9*bounds);
   vec3 from1=normalize(vec3(near1*.6-foot1,.35-.5*ground1.a));
   float face1=max(0.,.15+.85*dot(n,from1))*exp(-.8*length(foot1-near1));
   vec3 net1=caustic(foot1*.9+vec2(0.,ground1.a),vec2(.008));
   vec3 lit1=(diffuse(near1)*.9+diffuse(near1*.6)*.9)*mix(.8,2.6,night);
   spill=mix(spill,(lit1+net1*net1*(lit1*1.2+key*.25))*face1+pool*.15,tall1);
  }
  c=base*(key*sun*prism+sky1+spill);
  // Dry and drowned, the sand glistens.
  if(abs(it.a)<.01&&zoom<4.)c+=(1.-grown(1.,4.))*(glitter(p,215.,tilt*under1)+.8*glitter(p.yx+3.1,121.,tilt*under1))*it.z*(key*2.6*prism+spill*2.)*mix(1.,.8,under1);
  // At night the weed answers the violet, brightest at its tips.
  c+=max(0.,-it.a)*night*grown(2.,4.)*vec3(2.6,1.35,.42);
  c+=(1.-grown(0.,2.))*max(0.,-it.a)*night*ultra*(.25*skylight+.05+spill.b*2.)*vec3(.02,.5,.42)*(.55+.45*sin(clock*.8+9.*p.x+7.*p.y))*.5;
  vec3 r=reflect(dir,normalize(n+vec3(0.,0.,.6)));
  c+=damp*(1.-under1)*(.05+.3*stone)*key*pow(max(0.,dot(r,SUN)),mix(24.,60.,stone))*it.z*3.;
  if(depth>0.){
   // Out in deep water it rolls: low in a lagoon, tall on the open sea.
   vec3 roll1=vec3(0);
   float open1=(.05*grown(1.5,3.5)+.3*grown(12.2,13.4))*(1.-grown(16.8,18.))*smoothstep(.03,.4,d)*smoothstep(.02,.16,depth);
   if(open1>.002){
    vec2 lean3=steep(p)+vec2(0.,-.25);float z1=0.;
    for(int i=0;i<3;i++){roll1=rolling(p-lean3*z1);z1=mix(z1,roll1.x*open1,.75);}
    roll1*=open1;tilt-=roll1.yz*.1;
   }
   vec3 clear=exp(-absorb()*depth*mix(1.5,2.1,night));
   vec3 body=mix(vec3(.06,.95,.98),vec3(.012,.08,.34),night);
   body=mix(body,mix(vec3(.012,.1,.3),vec3(.005,.02,.1),night),grown(1.,7.)*(1.-exp(-5.*depth)))*(.55+.3*film.z)*skylight+spill*.25;
   // Light comes through where it is thin, and foam slides down from the crests.
   float crest=roll1.x/max(open1,.002),slope1=1.;
   if(open1>.002){
    vec3 m1=normalize(vec3(-roll1.yz*1.6,1.));
    float lit1=max(0.,dot(m1,SUN)),tall1=min(1.,open1*5.);
    vec2 near1=clamp(p,-.9*bounds,.9*bounds);
    slope1=mix(1.,.12+1.25*lit1*lit1+.75*smoothstep(.1,1.2,crest),tall1);
    body+=(mix(vec3(.02,.5,.46),vec3(.03,.12,.36),night)*skylight*(.4+.6*lit1)+spill*.5)*smoothstep(.35,1.4,crest)*tall1;
    body+=diffuse(near1)*max(0.,dot(m1.xy,normalize(near1*.6-p)))*exp(-1.1*length(p-near1))*tall1*mix(.7,2.2,night);
   }
   c=c*clear+body*(1.-exp(-4.2*depth))*.62;
   c=mix(c,tinged(c,p),under1*(1.-grown(1.5,5.)));
   vec3 up=normalize(vec3(-(1.9-1.2*min(1.,open1*4.))*tilt-(.5-.36*min(1.,open1*4.))*(texture(grain,p*2.3+.021*clock).rg-.5),1.)),back=reflect(dir,up);
   float fresnel=.025+.5*smoothstep(.1,.36,1.-max(0.,-dot(dir,up))),toward=max(0.,dot(back,SUN));
   vec3 above=mix(vec3(.5,.9,1.05),vec3(.05,.1,.36),night)*skylight+spill*.2;
   c=mix(c,above,fresnel*.6*under1);
   c+=key*under1*(.03*pow(toward,14.)+.9*smoothstep(.993,.998,toward));
   c*=slope1;
   if(open1>.06){
    float lace1=textureLod(foam,p*1.3-.05*roll1.yz+.02*clock,fine1).r;
    c+=(key*.35+sky1+spill)*smoothstep(.62,1.05,crest+.6*(lace1-.5))*smoothstep(.3,.6,lace1)*.9;
   }
   c=mix(c,tone(c),under1);
  }
  // The last of each wave: lace on the sand, a thread round every stone.
  if(abs(depth-.014)<.034){
  float bubbles=textureLod(foam,p*1.7+.014*vec2(sin(clock*.6),clock*.5),fine1).r,fine=textureLod(foam,p.yx*4.1-.02*clock,fine1+1.3).r;
  float lap=exp(-sq((depth-.003+.012*(bubbles-.5))/.0055)),trail=exp(-sq((depth-.024-.02*(bubbles-.5))/.009))*.55;
  float lace=lap*smoothstep(.35,.75,fine)+trail*smoothstep(.55,.95,fine);
  c=mix(c,(key*.6+sky1+spill*.5)*vec3(.95,1.,1.),min(1.,lace)*.8);
  }
  if(zoom>6.)c*=1.-.55*cloudy(p+.12*SUN.xy);
  // The edge of the planet, past it the stars.
  if(zoom>17.){
   float limb=mix(1.1,.105,grown(17.,20.5)),out1=d-limb,air=mix(9.,26.,grown(17.,20.5));
   vec3 blue=mix(vec3(.25,.6,1.3),vec3(.1,.26,.95),night);
   vec3 space=vec3(.0006,.0008,.003)+stars(p)+blue*exp(-air*max(0.,out1))*1.1;
   c=mix(c+blue*.8*exp(air*min(0.,out1)),space,smoothstep(-.004,.004,out1));
  }
  color=vec4(stored(c),1.);
 }`,framed('.02'));
 // The lagoon as it stands, with the rim on top.
 const shore=g.pass(common+lighting+roundRim+`
 uniform sampler2D sea,wood,warm;
 void main(){
  ivec2 here=ivec2(gl_FragCoord.xy);
  vec2 was=ashore(uv);
  vec4 timber=textureLod(wood,was,0.);
  vec2 p=plane(uv*2.-1.);
  float d=wall(p);
  if(timber.a==0.&&d>.1){color=vec4(texelFetch(sea,here,0).rgb,1.);return;}
  vec4 glowing=textureLod(warm,was,0.);
  timber.rgb+=diffuse(p)*glowing.rgb;
  // The rim's shadow falls into the pool as well.
  float outside=smoothstep(0.,.092,d),shade=max(0.,1.-2.*glowing.a);
  vec4 sum=vec4(texelFetch(sea,here,0).rgb*outside,1.-(1.-outside)*(1.-shade));
  sum=mix(sum,vec4(timber.rgb,1.),timber.a);
  if(fairy>0.){
   // The wire winds along the top from lamp to lamp.
   vec2 high=p-vec2(p.x,p.y-camera.y/camera.w)*camera.w/camera.z*(HIGH+.008);
   vec4 f=along(high);
   vec2 v=fromLamp(f),glass=v*vec2(1.,.82);
   float px=fwidth(p.x),wire=smoothstep(px,-px,abs(f.y-.013*cos(6.2832*f.x)*(1.-.3*sin(f.x*2.4)))-.0021);
   sum=mix(sum,vec4(vec3(.01,.045,.02)*(.3+skylight)+diffuse(p)*.03,1.),wire*step(.0165,length(v)));
   vec3 hue=lampColour(p,f);
   float r=length(glass)/.0165,body=smoothstep(1.+px*60.,1.-px*60.,r);
   vec3 lit=hue*(1.1+2.6*exp(-2.2*r*r))+vec3(1.,.93,.8)*fairy*1.1*exp(-7.*r*r)+.35*lamp()*smoothstep(.35,.1,length(glass/.0165-vec2(-.35,-.4)));
   sum=mix(sum,vec4(lit,1.),body);
   vec3 halo=hue*(.5*exp(-.35*r*r)+.13*exp(-.05*r*r))*(1.-body);
   sum=vec4(sum.rgb+halo,max(sum.a,min(1.,dot(halo,vec3(1.)))));
  }
  color=vec4(stored(sum.rgb/max(sum.a,.001)),sum.a);
 }`,framed('-.1'));
 return {land,strand,terrain,nation,timbered,lagoon,shore}
}
