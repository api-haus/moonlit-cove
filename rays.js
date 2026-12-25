// What a tool in the hand looks like over the bowl, one look each, in the order
// of gadgets. ray: where it points, how strongly, and which. rayHue: the light
// it throws, which the light cascades get as well.
// Two lists by the order of gadgets: how far each look reaches, and its light.
const rayReach=[.42,.36,.36,.34,.62,.3,.66,.85,.6,.45];
const gadgetHues=[[.25,.8,1.3],[1.3,.75,.25],[.3,1.2,.75],[.45,1.3,.12],[.85,.35,1.3],[1.3,.4,.3],[1.2,.5,.12],[.3,.36,.6],[.2,.62,1.1],[1,.45,.7]];
function rayShaders(g,{common,lighting}){
 return {rays:g.pass(common+lighting+`
 uniform vec4 ray;
 uniform vec3 rayHue;
 float ringed(float x,float k){return exp(-sq((fract(x)-.5)*k));}
 // Small things strewn over a grid that runs along: where in its cell v is, and
 // the cell's own number.
 vec3 strewn(vec2 v){
  vec2 cell=floor(v);
  float own=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
  return vec3(v-cell-.5-.44*vec2(fract(own*17.)-.5,fract(own*41.)-.5),own);
 }
 void main(){
  float d=length(uv);
  if(d>1.){color=vec4(0);return;}
  float a=atan(uv.y,uv.x),t=clock*1.6,edge=smoothstep(1.,.55,d),core=exp(-9.*d*d);
  vec4 n=texture(grain,uv*.21+vec2(.03,-.02)*t);
  vec3 c=rayHue*(.1*edge+.22*core);
  float solid=0.;
  if(ray.w<.5){
   // Crystals that drift in, and ferns of frost about them.
   for(int i=0;i<2;i++){
    vec3 s=strewn(uv*(5.+3.*float(i))+vec2(.3*sin(t*.5),-.5*t)*(1.+float(i)));
    float turn1=s.z*6.+t*(s.z-.5),far=length(s.xy),arm=abs(sin(3.*(atan(s.y,s.x)+turn1)))*far;
    float leaf=smoothstep(.05,.015,arm*.33+.02*step(.12,far)*abs(sin(far*60.)))*smoothstep(.3,.24,far);
    c+=vec3(.8,1.05,1.2)*leaf*step(.45,s.z)*edge;
   }
   c+=vec3(.35,.7,.95)*smoothstep(.52,.68,n.r+.25*d)*edge*.35;
  }else if(ray.w<2.5){
   // Rings run out to grow and in to shrink, with a spark on each.
   float way=ray.w<1.5?-1.:1.,run=2.6*d+way*.55*t;
   float ring=ringed(run,9.),spark=smoothstep(.93,1.,cos(5.*a+floor(run)*2.4+.4*t));
   c+=(rayHue*.75+.25)*ring*edge*(.4+1.1*spark);
  }else if(ray.w<3.5){
   // Goo that swells and turns through its colours.
   vec4 m=texture(grain,uv*.33+.12*(n.rg-.5)+.02*t);
   float blob=smoothstep(.47,.6,m.r+.18*(1.-d)),brim=blob*smoothstep(.72,.58,m.r+.18*(1.-d));
   vec3 wild=.55+.55*cos(6.2832*(m.g*1.6+.09*t+vec3(0.,.33,.67)));
   c+=(wild*.55*blob+vec3(.7,1.2,.3)*brim*.4)*edge;
  }else if(ray.w<4.5){
   // Two arms wind in to the middle.
   float arm=.5+.5*cos(2.*a+7.*d+2.2*t);
   c+=rayHue*(1.1*pow(arm,16.)*edge*smoothstep(0.,.2,d)+.5*core);
   c+=vec3(1.)*exp(-140.*d*d)*.8;
  }else if(ray.w<5.5){
   // A crack of light, and both halves leaning away from it.
   float zig=.09*(abs(fract(uv.y*2.3+.1*floor(t*3.))-.5)*4.-1.),off=abs(uv.x-zig);
   c+=vec3(1.3,.95,.8)*exp(-38.*off)*edge*(.75+.25*sin(t*4.))+rayHue*.35*exp(-9.*abs(off-.35))*edge;
  }else if(ray.w<6.5){
   // Warm air in long strands.
   float strand=texture(grain,vec2(a*.1591549,.16*d-.13*t)).r+.5*texture(grain,vec2(a*.4774648+.3,.3*d-.24*t)).g;
   c+=rayHue*smoothstep(.68,1.02,strand)*edge*smoothstep(.02,.35,d)*.55;
  }else if(ray.w<7.5){
   // Everything streams in and round, to a dark mouth with a rim.
   float strand=texture(grain,vec2(a*.3183099+.57*log(d+.05)+.16*t,.35*log(d+.05)+.25*t)).r;
   c=vec3(.55,.68,.95)*(.15+.85*skylight+.3*diffuse(ray.xy))*smoothstep(.5,.72,strand)*edge*.5;
   float mouth=smoothstep(.135,.12,d),lip=exp(-sq((d-.135)*42.));
   solid=max(mouth*.92,lip);c=mix(c,vec3(.012,.014,.03),mouth)+vec3(.5,.56,.75)*lip*(.25+.75*skylight);
   solid=max(solid,smoothstep(.5,.72,strand)*edge*.3);
  }else if(ray.w<8.5){
   // Drops fly out from where the jet lands, over a ruffle of white.
   vec3 s=strewn(vec2(a*3.82,7.*d-2.6*t)),s1=strewn(vec2(a*6.366+.5,11.*d-3.6*t));
   float drop=smoothstep(.2,.1,length(s.xy*vec2(1.,.6)))*step(.3,s.z)+smoothstep(.2,.1,length(s1.xy*vec2(1.,.6)))*step(.5,s1.z);
   float ruffle=smoothstep(.45,.75,n.g+.6*exp(-14.*d*d))*exp(-5.*d*d);
   vec3 lit=vec3(.8,.95,1.)*(.12+.8*skylight)+diffuse(ray.xy)*.8;
   solid=min(.9,drop*edge*.8+ruffle*.85);c=c*.4+lit*solid;
  }else{
   // Sprinkles tumble down out of the hand and grow small.
   for(int i=0;i<3;i++){
    float k=float(i),fall=fract(.55*t+k*.333),big=mix(1.7,.75,fall);
    vec2 v=uv/big*(7.+k)+7.*floor(.55*t+k*.333)*vec2(.755,.57)+k*3.3;
    vec3 s=strewn(v);
    float turn1=s.z*31.+t*(s.z-.5)*3.,cs=cos(turn1),sn=sin(turn1);
    vec2 q=mat2(cs,sn,-sn,cs)*s.xy;q.x-=clamp(q.x,-.13,.13);
    float bit=smoothstep(.075,.05,length(q))*step(.5,s.z)*smoothstep(1.,.86,fall)*smoothstep(0.,.12,fall)*step(d,.92/1.15);
    vec3 hue=.52+.48*cos(6.2832*(fract(s.z*7.3)+vec3(0.,.35,.65)));
    vec3 lit=hue*(.25+.8*skylight+.8*diffuse(ray.xy))*(1.15-.5*smoothstep(-.05,.06,q.y));
    c=mix(c,lit,bit);solid=max(solid,bit);
   }
  }
  color=vec4(stored(max(c,0.)*ray.z),solid*ray.z);
 }`,common+`
 uniform vec4 ray;
 uniform float reach1;
 out vec2 uv;
 void main(){
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  gl_Position=vec4(project(vec3(ray.xy+uv*reach1,.12)),0.,1.);
 }`)}
}
