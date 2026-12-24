// Mist over the pool when it hangs in space. A thin heavy fluid on a grid seen
// from above: it wells up in three banks, streams out from each round the pieces,
// curls, and pours off over the rim. Between the banks the water lies open.
// A texel holds its velocity, its depth and its spin.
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
 float churning(vec2 p){return texture(grain,p*.42+clock*vec2(.013,-.009)).r+.4*texture(grain,p*1.3-clock*vec2(.021,.03)).g;}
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
  v+=beat*mix(.16,.34,out1)*vec2(churning(p+h.yx)-churning(p-h.yx),churning(p-h)-churning(p+h))/(2.*h.x);
  // Three banks, a great one and two lesser, wander about the middle. Each
  // keeps welling, in lumps, and a draught carries it out over the rim.
  float well=0.,lump=texture(grain,p*.55+clock*vec2(-.017,.023)).g,swept=0.;
  vec2 draught=vec2(0);
  for(int i=0;i<3;i++){
   float k=float(i),a=k*2.25+.6+clock*(.021-.006*k)+.35*sin(clock*.05+k*2.);
   vec2 at=bounds*.58*vec2(cos(a),sin(a)),out2=normalize(at),off=p-at;
   float along=dot(off,out2),side=dot(off,vec2(-out2.y,out2.x)),size=1.-.22*k;
   well+=size*exp(-dot(off,off)*22./(size*size));
   float band=exp(-side*side*9./(size*size))*smoothstep(-.12,.12,along);
   draught+=out2*band;swept+=band;
  }
  v=mix(v,.5*draught/max(swept,.001),min(1.,swept)*min(1.,beat*2.6));
  // Past the rim it falls, down the picture as the eye sees it.
  v.y+=beat*.8*out1;
  // The hand that stirs the water stirs this too.
  v=mix(v,fluid(p).rg,(1.-out1)*min(1.,beat*.8));
  v*=exp(-beat*mix(.7,1.4,out1));
  v*=min(1.,1.1/max(length(v),.001));
  // Falling, it breaks up rather than thins.
  deep*=1.-mix(1.,.12,out1)*clamp(beat*((r.r-l.r)/(2.*e.x)+(u.g-d.g)/(2.*e.y)),-.25,.25);
  deep=mix(deep,.25*(l.b+r.b+d.b+u.b),.02);
  deep+=beat*haze*well*(1.5+3.*smoothstep(.4,.62,lump));
  deep*=exp(-beat*mix(.36,.2,out1));
  vec2 rim1=abs(uv*2.-1.);
  deep*=smoothstep(1.,.93,max(rim1.x,rim1.y));
  color=vec4(v,clamp(deep,0.,.6),clamp(spin,-30.,30.));
 }`);
 // Looked at through seven levels, near ones first. Whatever stands higher
 // rises out of it.
 const vapors=()=>g.pass(common+lighting+ground+`
 uniform sampler2D stand;
 // Billows folded by billows.
 float puff(vec2 p,float z){
  vec2 fold=texture(grain,p*.7+z*vec2(.21,-.13)).rg-.5;
  p+=.16*fold;
  return .58*texture(grain,p*.55-z*vec2(.17,.24)).r+.42*texture(grain,p*1.7+.1*fold.yx+z*vec2(.4,.27)).g;
 }
 void main(){
  vec3 eye=vec3(0.,camera.yz)/camera.w;
  vec2 ground1=plane(uv*2.-1.),sun1=normalize(SUN.xy);
  float past=wall(ground1),height=texture(stand,uv).r,off=smoothstep(.02,.22,past);
  float high=mix(.46,.16,off),low=mix(0.,-.36,off),step1=(high-low)/7.,clear=1.;
  vec3 sum=vec3(0),key=mix(vec3(.5,.56,.82),vec3(.24,.26,.78),night),sky1=mix(vec3(.16,.2,.38),vec3(.035,.04,.17),night);
  // Fine billows ride the flow in two turns, each faded out before it tears.
  vec2 turns=fract(clock*.3+vec2(0.,.5));
  for(int i=0;i<7;i++){
   float z=high-step1*(float(i)+.5),shown=smoothstep(.06,-.06,height-z);
   if(shown<=0.)continue;
   vec2 p=ground1+(eye.xy-ground1)*z/eye.z,at=.5+.5*p/spread;
   vec4 here=texture(vapor,at);
   if(here.b<.004)continue;
   // However much has gathered, hollows stay open between the billows.
   here.b=.21*(1.-exp(-here.b/.21));
   vec2 run=here.rg*3.3;
   float n=mix(puff(p-run*(turns.x-.5),z),puff(p-run*(turns.y-.5)+.37,z),abs(2.*turns.x-1.)),floor1=drop(wall(p));
   float full=here.b*mix(.06,2.5,smoothstep(.35,.62,n)),over=floor1+full-z;
   float a=smoothstep(0.,.09,over)*smoothstep(-.09,.0,z-floor1)*smoothstep(.0,.07,here.b)*shown;
   if(a<=0.)continue;
   // Lit from the side: what is thicker towards the lamp throws its shade.
   float toward=mix(puff(p-run*(turns.x-.5)+.06*sun1,z),puff(p-run*(turns.y-.5)+.37+.06*sun1,z),abs(2.*turns.x-1.));
   float lit=clamp(.12+7.5*(n-toward)+2.6*(n-.5)+.75*(z-floor1)/max(full,.08),.03,1.3);
   vec3 c=key*lit*lit+sky1*(.6+.4*lit)+diffuse(p)*.4*(.35+.65*lit);
   a*=mix(.34,.5,off);
   sum+=clear*a*c;clear*=1.-a;
  }
  color=vec4(sum,1.-clear)*grown(14.,17.5);
 }`);
 return {brew,vapors}
}
