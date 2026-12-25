// Mist over the pool when it hangs in space. A thin heavy fluid on a grid seen
// from above: it wells up in three banks, streams out from each round the pieces,
// curls, and pours off over the rim. Between the banks the water lies open.
// A texel holds its velocity, its depth and its spin.
// The height that clouds meet. They run on a little under the outline of what
// rises out of them, and the finish cuts them there. See stand.
const clearing=`
 float clearing(vec4 at){return at.b>.99&&at.a>.99?at.r:at.g;}
`;
function vaporShaders(g,common,lighting){
 // The floor it runs on: the pool, the rim, and the drop beyond.
 const ground=`
 uniform sampler2D vapor;
 uniform vec2 spread;
 float drop(float d){return .03*smoothstep(-.03,.04,d)*smoothstep(.14,.07,d)-.6*max(0.,d-.1);}`;
 const brew=()=>g.pass(common+ground+`
 uniform sampler2D contacts;
 uniform float beat,haze;
 float top(vec2 p,float deep){
  vec2 q=tank(p);
  // Pieces part it like stones in a stream. The low ones it rolls over.
  float stone=all(lessThan(abs(q-.5),vec2(.5)))?.09*texture(contacts,q).r:0.;
  return drop(wall(p))+stone+deep;
 }
 float churning(vec2 p){return texture(grain,p*.42+clock*vec2(.004,-.003)).r+.4*texture(grain,p*1.3-clock*vec2(.007,.01)).g;}
 void main(){
  vec2 s=1./vec2(textureSize(vapor,0)),e=2.*spread*s,p=(uv*2.-1.)*spread,x=vec2(s.x,0.),y=vec2(0.,s.y);
  vec4 l=texture(vapor,uv-x),r=texture(vapor,uv+x),d=texture(vapor,uv-y),u=texture(vapor,uv+y);
  vec2 v=texture(vapor,uv).rg;
  vec4 from=texture(vapor,uv-v*beat/(2.*spread));
  v=from.rg;
  float deep=from.b,past=wall(p),out1=smoothstep(-.02,.1,past);
  vec2 slope=vec2(top(p+vec2(e.x,0.),r.b)-top(p-vec2(e.x,0.),l.b),top(p+vec2(0.,e.y),u.b)-top(p-vec2(0.,e.y),d.b))/(2.*e);
  v-=beat*mix(1.2,.4,out1)*clamp(slope,-3.,3.);
  // What spins keeps spinning, though the grid would smear it.
  float spin=(r.g-l.g)/(2.*e.x)-(u.r-d.r)/(2.*e.y);
  vec2 way=vec2(abs(r.a)-abs(l.a),abs(u.a)-abs(d.a));way/=length(way)+.05;
  v+=beat*3.2*e.x*spin*vec2(way.y,-way.x);
  // Eddies of two sizes, strongest where it falls.
  const vec2 h=vec2(.03,0.);
  v+=beat*mix(.16,.5,out1)*vec2(churning(p+h.yx)-churning(p-h.yx),churning(p-h)-churning(p+h))/(2.*h.x);
  // Three banks, a great one and two lesser, wander about the middle. Each
  // keeps welling, in lumps, and a draught carries it out over the rim.
  float well=0.,lump=texture(grain,p*.55+clock*vec2(-.005,.007)).g,swept=0.;
  vec2 draught=vec2(0);
  for(int i=0;i<3;i++){
   float k=float(i),a=k*2.25+.6+clock*(.009-.003*k)+.35*sin(clock*.02+k*2.);
   vec2 at=bounds*.58*vec2(cos(a),sin(a)),out2=normalize(at),off=p-at;
   float along=dot(off,out2),side=dot(off,vec2(-out2.y,out2.x)),size=1.-.22*k;
   well+=size*exp(-dot(off,off)*22./(size*size));
   float band=exp(-side*side*9./(size*size))*smoothstep(-.12,.12,along);
   draught+=out2*band;swept+=band;
  }
  v=mix(v,.5*draught/max(swept,.001),min(1.,swept)*min(1.,beat*2.6));
  // Past the rim it rushes outward, and falls down the picture as the eye sees it.
  v+=beat*out1*vec2(.9*p.x/bounds.x*smoothstep(.75,1.,abs(p.x)/bounds.x),.8+.7*p.y/bounds.y*smoothstep(.75,1.,abs(p.y)/bounds.y));
  // The hand that stirs the water stirs this too.
  v=mix(v,fluid(p).rg,(1.-out1)*min(1.,beat*.8));
  v*=exp(-beat*mix(.7,1.1,out1));
  v*=min(1.,1.1/max(length(v),.001));
  // Falling, it breaks up rather than thins.
  deep*=1.-mix(1.,.12,out1)*clamp(beat*((r.r-l.r)/(2.*e.x)+(u.g-d.g)/(2.*e.y)),-.25,.25);
  deep=mix(deep,.25*(l.b+r.b+d.b+u.b),.012);
  deep+=beat*haze*well*(1.5+3.*smoothstep(.4,.62,lump));
  deep*=exp(-beat*mix(.36,.2,out1));
  vec2 rim1=abs(uv*2.-1.);
  deep*=smoothstep(1.,.93,max(rim1.x,rim1.y));
  color=vec4(v,clamp(deep,0.,.6),clamp(spin,-30.,30.));
 }`);
 // Seen as clouds, through seven levels, near ones first. Each puff floats clear
 // of the water on a dark, rounded base, heaps up into lumps, is bright on its
 // crown and dim on its far side, and throws a shadow on what lies below.
 const vapors=()=>g.pass(common+lighting+ground+clearing+embers+`
 uniform sampler2D stand,gloom,blaze;
 uniform sampler2D hearth;
 uniform int nested,blazing;
 // Broad billows, crusted with round lumps that meet in creases.
 float heap1(vec2 p,float z){
  vec2 fold=texture(grain,p*.7+z*vec2(.12,-.08)).rg-.5;
  p+=.13*fold;
  vec2 lump=abs(vec2(texture(grain,p*.85-z*vec2(.1,.14)).g,texture(grain,p*1.9+z*vec2(.2,.13)).r)-.5);
  return texture(grain,p*.4-z*vec2(.09,.13)).r+.72*lump.x+.2*lump.y-.09;
 }
 // They ride the flow in two turns, each faded out before it tears.
 float puff(vec2 p,vec2 run,float z){
  vec2 turns=fract(clock*.105+vec2(0.,.5));
  return mix(heap1(p-run*(turns.x-.5),z),heap1(p-run*(turns.y-.5)+.37,z),abs(2.*turns.x-1.));
 }
 // However much has gathered, hollows stay open between the billows.
 float gathered(float deep){return .21*(1.-exp(-deep/.21));}
 void main(){
  vec3 eye=vec3(0.,camera.yz)/camera.w;
  vec2 ground1=plane(uv*2.-1.),sun1=normalize(SUN.xy);
  float past=wall(ground1),height=clearing(texture(stand,uv)),off=smoothstep(.02,.22,past);
  float high=mix(.5,.2,off),low=mix(.04,-.32,off),step1=(high-low)/7.,clear=1.;
  // The flow about here, evened out: a single eddy must not tug at a billow.
  vec2 run=vec2(0);
  for(int i=0;i<8;i++){float t=float(i)*2.4;run+=texture(vapor,.5+.5*(ground1+.045*sqrt(float(i)+.5)*vec2(cos(t),sin(t)))/spread).rg;}
  // It streams past the rim, and there comes apart into wisps.
  run*=mix(.16,.36,smoothstep(-.25,.45,past));
  vec3 sum=vec3(0),key=mix(vec3(.62,.66,.86),vec3(.3,.3,.84),night),sky1=mix(vec3(.13,.17,.34),vec3(.028,.03,.15),night);
  // The giants among them throw theirs across the tops.
  float open=mix(1.,texture(gloom,uv).r,.75);
  for(int i=0;i<7;i++){
   float z=high-step1*(float(i)+.5),shown=smoothstep(.06,-.06,height-z);
   if(shown<=0.)continue;
   vec2 p=ground1+(eye.xy-ground1)*z/eye.z,at=.5+.5*p/spread;
   vec4 here=texture(vapor,at);
   if(here.b<.004)continue;
   float deep=gathered(here.b),n=puff(p,run,z),apart=.17*smoothstep(.06,.36,wall(p)),full=smoothstep(.385+apart,.62+apart,n);
   float base=drop(wall(p))+.13-.07*full,top=base+deep*2.3*full,rise=(z-base)/max(top-base,.05);
   float a=smoothstep(0.,.07,top-z)*smoothstep(-.05,.02,z-base)*smoothstep(0.,.07,deep)*shown;
   if(a<=0.)continue;
   // What is thicker towards the lamp throws its shade, near and further off.
   float lit=.2+5.5*(n-puff(p+.05*sun1,run,z))+1.6*(n-.55)+3.*(here.b-texture(vapor,at+.05*sun1/spread).b);
   lit=clamp(lit+.5*rise,.0,1.25)*mix(.2,1.,smoothstep(-.1,.75,rise));
   vec3 c=key*lit*lit*1.25*open+sky1*(.45+.55*lit)+diffuse(p)*.4*(.3+.7*lit);
   // A bird's fire burns on in it.
   if(nested>0)c+=texture(blaze,at).rgb*(.35+.9*lit);
   if(blazing>0)c+=embered(texture(hearth,at).x)*(.3+.8*lit);
   a*=mix(.5,.55,off);
   sum+=clear*a*c;clear*=1.-a;
  }
  // The shadow, thrown aside by the height they float at.
  float under=max(0.,height),aside=.17-under;
  if(aside>0.&&off<1.){
   vec2 p=ground1+(eye.xy-ground1)*under/eye.z+sun1*(.05+.9*aside);
   vec4 here=texture(vapor,.5+.5*p/spread);
   float dark=smoothstep(.34,.52,puff(p,run,.16))*smoothstep(0.,.1,gathered(here.b))*smoothstep(0.,.1,aside)*(1.-off);
   clear*=1.-.78*dark;
  }
  color=vec4(sum,1.-clear)*grown(14.,17.5);
 }`);
 return {brew,vapors}
}
