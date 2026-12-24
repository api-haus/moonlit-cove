// The lagoon the fence stands in: sand, stones and weed, laid out once for a
// window, and the water, light and glitter that move over them every frame.
function shoreShaders(g,common,lighting){
 // The rim is one thick wall of wood with a worn, unbroken top. Low openings
 // run through its sides at the waterline and let the lagoon in. How far
 // round it a spot is, in openings, and how far from its middle line. Every
 // quarter mirrors the next.
 const carved=`
 const float MIDDLE=.047,HIGH=.092;
 vec4 along(vec2 p){
  vec2 q=abs(p)-bounds+.125,side=bounds-.125;
  const float r=.125+MIDDLE;
  float s=q.x>0.&&q.y>0.?side.y+r*atan(q.y,q.x):q.x>q.y?abs(p.y):side.y+r*1.5708+side.x-abs(p.x);
  float whole=side.x+side.y+r*1.5708,count=floor(whole/.23+.5);
  return vec4(s*count/whole,wall(p)-MIDDLE,whole/count,count);
 }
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
  color=vec4(h,kind,weed,own);
 }`);
 // Its colour with its height, then its slope, the sun or moon it gets and
 // how open it lies. Both lamps stand in one place, so shadows are kept.
 const strand=g.pass(common+rough+carved+`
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
  color=vec4(c,h);
  lay=vec4(n.xy,(.2+.8*clamp(sun,0.,1.)*(1.-.62*barred(p+.067*SUN.xy/SUN.z)))/(1.+1.1*open),gloss);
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
 layout(location=1) out vec4 warm;
 void main(){
  vec2 p=plane(uv*2.-1.);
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
    vec3 above=mix(vec3(.36,.45,.52),vec3(.045,.05,.17),night)*skylight,key=moon();
    float facing=max(0.,-dot(n,dir)),fresnel=(.04+.22*pow(1.-facing,4.))*(.3+.7*max(0.,n.z));
    float inward1=.35+.65*max(0.,-m.y);
    w+=mar*vec3(.05,.03,.018);
    wood=w*(key*max(0.,dot(n,SUN))*clear+above*(.35+.65*n.z)*open);
    wood+=fresnel*open*sky(r,.14)*mix(.8,1.3,night);
    warm1=(w*(.4+.6*open)+fresnel*open)*inward1*mix(.4,1.15,night);
    wood+=key*clear*(.9*(1.-.7*mar)*pow(max(0.,dot(r,SUN)),mix(90.,30.,mar))+.09*pow(max(0.,dot(r,SUN)),9.));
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
 void main(){
  ivec2 here=ivec2(gl_FragCoord.xy);
  color=vec4(0);
  if(texelFetch(wood,here,0).a>.996)return;
  vec2 p=plane(uv*2.-1.),near=clamp(p,.05-bounds,bounds-.05);
  vec4 film=texture(skin,uv);
  float d=wall(p),fine1=log2(1740.*fwidth(p.x));
  vec3 key=moon(),c,pool=diffuse(near);
  // Bent by the surface, more where it is deeper.
  vec2 tilt=film.xy;
  vec4 beneath=texture(under,uv);
  vec2 there=uv-tilt*.3*clamp(beneath.a,0.,.3)*vec2(.5,-.5)*camera.x/bounds;
  vec4 ground1=texture(coast,there),it=texture(lay,there);
  float depth=tide(p,film.z)-ground1.a;
  float under1=smoothstep(0.,.006,depth),damp=smoothstep(.034,.012,ground1.a),stone=max(0.,it.a);
  vec3 n=vec3(it.xy,sqrt(max(.05,1.-dot(it.xy,it.xy)))),dir=normalize(vec3(p,0.)-vec3(0.,camera.yz)/camera.w);
  vec3 base=ground1.rgb*mix(1.,mix(.62,.9,under1),damp);
  float sun=max(0.,dot(n,SUN))*it.z;
  vec3 sky1=mix(vec3(.34,.45,.55),vec3(.016,.026,.085),night)*skylight*it.z*(.6+.4*n.z);
  vec3 prism=mix(vec3(1.),beneath.rgb,smoothstep(0.,.05,depth));
  vec3 spill=pool*1.55*max(0.,texelFetch(warm,here,0).a*2.-1.)*mix(.35,1.5,night);
  c=base*(key*sun*prism+sky1+spill);
  // Dry and drowned, the sand glistens.
  if(abs(it.a)<.01)c+=(glitter(p,215.,tilt*under1)+.8*glitter(p.yx+3.1,121.,tilt*under1))*it.z*(key*2.6*prism+spill*2.)*mix(1.,.8,under1);
  // At night the weed answers the violet, brightest at its tips.
  c+=max(0.,-it.a)*night*ultra*(.25*skylight+.05+spill.b*2.)*vec3(.02,.5,.42)*(.55+.45*sin(clock*.8+9.*p.x+7.*p.y))*.5;
  vec3 r=reflect(dir,normalize(n+vec3(0.,0.,.6)));
  c+=damp*(1.-under1)*(.05+.3*stone)*key*pow(max(0.,dot(r,SUN)),mix(24.,60.,stone))*it.z*3.;
  if(depth>0.){
   vec3 clear=exp(-absorb()*depth*mix(1.5,2.1,night));
   vec3 body=mix(vec3(.06,.95,.98),vec3(.012,.08,.34),night)*(.55+.3*film.z)*skylight+spill*.25;
   c=c*clear+body*(1.-exp(-4.2*depth))*.62;
   vec3 up=normalize(vec3(-1.9*tilt-.5*(texture(grain,p*2.3+.021*clock).rg-.5),1.)),back=reflect(dir,up);
   float fresnel=.025+.5*smoothstep(.1,.36,1.-max(0.,-dot(dir,up))),toward=max(0.,dot(back,SUN));
   vec3 above=mix(vec3(.5,.9,1.05),vec3(.05,.1,.36),night)*skylight+spill*.2;
   c=mix(c,above,fresnel*.6*under1);
   c+=key*under1*(.03*pow(toward,14.)+.9*smoothstep(.993,.998,toward));
   c=mix(c,tone(c),under1);
  }
  // The last of each wave: lace on the sand, a thread round every stone.
  if(abs(depth-.014)<.034){
  float bubbles=textureLod(foam,p*1.7+.014*vec2(sin(clock*.6),clock*.5),fine1).r,fine=textureLod(foam,p.yx*4.1-.02*clock,fine1+1.3).r;
  float lap=exp(-sq((depth-.003+.012*(bubbles-.5))/.0055)),trail=exp(-sq((depth-.024-.02*(bubbles-.5))/.009))*.55;
  float lace=lap*smoothstep(.35,.75,fine)+trail*smoothstep(.55,.95,fine);
  c=mix(c,(key*.6+sky1+spill*.5)*vec3(.95,1.,1.),min(1.,lace)*.8);
  }
  color=vec4(stored(c),1.);
 }`,framed('.02'));
 // The lagoon as it stands, with the rim on top.
 const shore=g.pass(common+lighting+`
 uniform sampler2D sea,wood,warm;
 void main(){
  ivec2 here=ivec2(gl_FragCoord.xy);
  vec4 timber=texelFetch(wood,here,0);
  vec2 p=plane(uv*2.-1.);
  float d=wall(p);
  if(timber.a==0.&&d>.1){color=vec4(texelFetch(sea,here,0).rgb,1.);return;}
  vec4 glowing=texelFetch(warm,here,0);
  timber.rgb+=diffuse(clamp(p,.05-bounds,bounds-.05))*glowing.rgb;
  // The rim's shadow falls into the pool as well.
  float outside=smoothstep(0.,.092,d),shade=max(0.,1.-2.*glowing.a);
  vec4 sum=vec4(texelFetch(sea,here,0).rgb*outside,1.-(1.-outside)*(1.-shade));
  sum=mix(sum,vec4(timber.rgb,1.),timber.a);
  color=vec4(stored(sum.rgb/max(sum.a,.001)),sum.a);
 }`,framed('-.1'));
 return {land,strand,timbered,lagoon,shore}
}
