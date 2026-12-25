// Colour in the water. Fresh paint and bath bombs give it off, the flow of the
// pool pulls it into wisps, and it runs out past the rim on every side, where
// the tide takes it and it thins. The field holds colour times amount, and the
// amount.
function bathShaders(g,{common,surface,worn,outline}){
 const seep=g.pass(common+`
 uniform float beat;
 uniform vec4 ray;
 void main(){
  vec2 p=(uv-.5)*5.*bounds,q=p*.62+vec2(.013,-.009)*clock;
  float d=wall(p),past=smoothstep(-.34,-.02,d),brink=max(abs(uv.x-.5),abs(uv.y-.5));
  vec2 tideway=vec2(.05+.02*sin(clock*.13)+.03*sin(2.3*p.y+.31*clock),.045+.02*sin(clock*.17+1.)+.03*sin(2.1*p.x-.27*clock));
  // It runs out through the holes on every side, and slows as it gets away.
  vec2 off=sign(p)*max(abs(p)-bounds+.36,0.);
  tideway+=.17*off/max(length(off),.06)*exp(-1.3*max(d,0.));
  // Small eddies that neither gather nor thin what they carry.
  const float e=.05;
  float here=texture(grain,q).r;
  vec2 curl=vec2(texture(grain,q+vec2(0.,e)).r-here,here-texture(grain,q+vec2(e,0.)).r);
  vec2 v=fluid(p).rg*(1.-past)+tideway*past+.45*curl;
  // Strong colour spreads fast and thin colour hardly, so its edge stays soft
  // for a while and then holds.
  vec2 from=uv-beat*v/(5.*bounds),o=mix(.3,1.15,1.-exp(-texture(stain,from).a))/vec2(textureSize(stain,0));
  // A hose takes it out.
  float taken=ray.w==7.?ray.z*6.*exp(-9.*dot(p-ray.xy,p-ray.xy)):0.;
  color=.25*(texture(stain,from+o)+texture(stain,from-o)+texture(stain,from+vec2(o.x,-o.y))+texture(stain,from-vec2(o.x,-o.y)))*exp(-beat*(mix(.05,.022,past)+3.*smoothstep(.42,.5,brink)+taken));
 }`);
 // What leaves a piece: each colour on it by itself, in streaks that wander
 // round it.
 const bleed=g.pass(common+`
 uniform float beat;
 flat in float rate,own;
 flat in int which;
 void main(){
  vec2 v=uv*1.9;
  float d=length(v),ragged=texture(grain,v*.19+own*.37+vec2(.02,-.013)*clock).r;
  float a=beat*rate*exp(-sq((d-.95)*2.6))*smoothstep(1.9,1.4,d)*smoothstep(.36,.66,ragged);
  vec4 streak=texture(grain,v*.17+own*.71+vec2(-.011,.017)*clock);
  float many=floor(liveryOf(which).w),roll=smoothstep(.3,.7,streak.g)*(many+1.);
  vec3 hue=thrown(which,normalize(vec3(v/max(d,.01),.25)));
  if(roll<many){
   vec3 inks=texelFetch(layers,ivec2(which,2*int(roll)),0).rgb;
   hue=inkOf(streak.b<.45?inks.x:streak.b<.55?inks.y:inks.z);
  }
  hue=max(mix(vec3(dot(hue,vec3(.3,.5,.2))),hue,1.5),.003);
  color=vec4(hue*a,a);
 }`,common+`
 out vec2 uv;
 flat out float rate,own;
 flat out int which;
 void main(){
  int i=gl_InstanceID;which=i;
  vec4 b=sphere(i);
  own=look(i).x;
  rate=texelFetch(pieces,ivec2(i,30),0).x*(1.-smoothstep(.3,.9,b.z/b.w-.15));
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  gl_Position=rate>0.?vec4((b.xy+uv*b.w*1.9)/(2.5*bounds),0.,1.):vec4(2.);
 }`);
 // A bath bomb: powder pressed in two halves, with a band where they meet,
 // crumbs of salt and petals in it, and fizz where it touches the water.
 const bombs=g.pass(surface+worn+`
 void main(){
  float far=dot(at,at),px=fwidth(at.x)*1.3;
  float cover=smoothstep(1.+px*.4,1.-px,sqrt(far));
  if(cover<=0.){color=vec4(0);return;}
  float h=sqrt(max(0.,1.-far));
  vec3 E=cross(U,V),side=cross(Lu,Lv),n=at.x*U+at.y*V+h*E,L=at.x*Lu+at.y*Lv+h*side,home=b.xyz+b.w*n;
  vec3 near=diffuse(home.xy+n.xy*b.w*.5),room=mix(vec3(.4,.47,.52),vec3(.06,.055,.18),night)*skylight*(.6+.4*n.z);
  float flat1=smoothstep(.45,.75,abs(L.z));
  vec2 q=L.xy*.4+wish.x*.37,q1=vec2(L.y,atan(L.x,L.z)*sqrt(1.-L.y*L.y))*.4+wish.x*.59;
  vec4 coarse=mix(texture(grain,q1),texture(grain,q),flat1),fine=mix(texture(grain,q1*2.3+.4),texture(grain,q*2.3+.4),flat1);
  float band=exp(-sq(L.y*15.)),pit=smoothstep(.36,.27,coarse.g);
  vec3 up=Lu.y*U+Lv.y*V+side.y*E;
  vec3 m=normalize(n+up*L.y*15.*band*.8+1.1*((fine.r-.5)*U+(fine.g-.5)*V)+.9*((coarse.r-.5)*U+(coarse.b-.5)*V));
  vec3 col=mix(hued(L),vec3(.9),.07)*(.8+.4*fine.b)*(1.-.4*pit)*(1.-.3*smoothstep(.05,.0,abs(abs(L.y)-.085)));
  // Crumbs, each its own size and colour.
  vec4 cell=celled(L,9.,0.);
  float own=fract(sin(dot(cell.zw,vec2(12.9898,78.233))+wish.x)*43758.5453);
  float crumb=step(own,.4)*smoothstep(.02,-.02,length(cell.xy-.3*vec2(fract(own*37.)-.5,fract(own*91.)-.5))-.07-.2*own);
  col=mix(col,own<.24?vec3(.92,.9,.86):.15+.85*spectrum(fract(own*53.)),crumb*.85);
  float wrap=max(0.,.12+.88*dot(m,SUN)),shut=.35+.65*smoothstep(-.35,.6,n.z)*(.55+.45*h);
  vec3 c=col*(key.rgb*.85*wrap*wrap+(near*.8+room)*shut);
  // A little dust on it catches the light at the brink.
  c+=col*(key.rgb*.25*max(0.,dot(n,SUN))+near*.3)*sq(1.-h);
  // Soaked where the water has been, and foaming along the line.
  vec3 stand=standing(n,rag(n));
  float lap=stand.x-n.z,wet=smoothstep(-.1,.05,lap+.12*(coarse.r-.5));
  c=mix(c,c*c/(.25+c)*1.15+near*.2*col,wet*.8);
  float fizz=smoothstep(.5,.72,texture(grain,n.xy*1.9+vec2(.09,-.07)*clock).r*.55+texture(grain,n.yx*4.3-vec2(.05,.11)*clock).g*.4+.28*exp(-sq((lap+.05)*9.)));
  c=mix(c,(key.rgb*.5+near+room)*mix(vec3(.95),col,.3),fizz*exp(-sq((lap+.02)*6.)));
  outward1=m;color=shown(c,cover);
 }`,outline('','','1.05'));
 return {seep,bleed,bombs}
}
