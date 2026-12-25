// Fire as it looks: what it leaves of a piece, the flames over it, and the jets
// of the burn ray and the hose. What burns, and who runs from it, is in fire.js.
//
// Row 32 of the pieces: where on a piece the fire began, packed, how far round it
// has come, how much is eaten, below zero for what only glows, and how hot it is.
const burnRay=10,hoseRay=8,burnRow=32;
// A direction in one number, ten bits each way: an octahedron laid flat.
const packed1=([x,y,z])=>{
 const by=Math.abs(x)+Math.abs(y)+Math.abs(z)||1;
 let u=x/by,v=y/by;
 if(z<0)[u,v]=[(1-Math.abs(v))*(u<0?-1:1),(1-Math.abs(u))*(v<0?-1:1)];
 return [u,v].reduce((all,w)=>all*1024+Math.round((w*.5+.5)*1023),0)
};
const embers=`
 // The light of what is hot, from dull red to nearly white.
 vec3 embered(float h){h=max(0.,h);return vec3(1.7*pow(h,1.6),.86*pow(h,2.6),.05*pow(h,5.))*mix(.5,1.,night);}
 vec3 unpacked(float x){
  vec2 q=vec2(floor(x/1024.),mod(x,1024.))/1023.*2.-1.;
  vec3 v=vec3(q,1.-abs(q.x)-abs(q.y));
  if(v.z<0.)v.xy=(1.-abs(v.yx))*mix(vec2(-1.),vec2(1.),step(0.,v.xy));
  return normalize(v);
 }
 // How long ago, by the fire's own measure, it came to L. Below zero, not yet.
 float reached(vec4 fire,vec3 L){
  return fire.y*1.3-.5*(1.-dot(L,unpacked(fire.x)))-.3*(texture(grain,L.xy*.34+L.z*vec2(.21,.13)).r-.35);
 }
`;
// For pieces of every kind, over their own colours. See stored and shown.
const charring=embers+`
 uniform int burning;
 float whole=1.;
 // The grain seen from three sides, so that it is drawn out nowhere.
 vec4 allround(vec3 L,float k){
  vec3 w=pow(abs(L),vec3(4.));w/=w.x+w.y+w.z;
  return texture(grain,L.yz*k+.13)*w.x+texture(grain,L.zx*k+.57)*w.y+texture(grain,L.xy*k+.31)*w.z;
 }
 vec3 charred(vec3 c,vec3 n){
  vec4 fire=texelFetch(pieces,ivec2(bead,${burnRow}),0);
  if(fire.y<=0.)return c;
  vec3 m=n.x*U+n.y*V+n.z*cross(U,V),L=dot(spotted,spotted)>0.?normalize(spotted):n.x*Lu+n.y*Lv+n.z*cross(Lu,Lv);
  float far=.5*(1.-dot(L,unpacked(fire.x)));
  // What will not burn glows where it is heated.
  if(fire.z<0.)return c*(1.-.5*fire.w*exp(-3.*far))+embered(fire.w*1.05*exp(-2.6*far));
  float ago=reached(fire,L);
  if(ago<-.12)return c;
  vec4 lump=allround(L,.62),fine=allround(L,1.7);
  vec3 lit=key.rgb*.7*max(0.,dot(m,SUN))+diffuse(b.xy+b.w*.6*m.xy)*.9+mix(vec3(.27,.36,.47),vec3(.05,.065,.19),night)*skylight;
  float breath=.72+.28*sin(clock*1.1+9.*lump.r+fire.x),heat=fire.w;
  // Scorched before it is black, then coal in scales with a glow between them.
  c*=mix(vec3(1.),vec3(.42,.24,.13),smoothstep(-.12,.02,ago));
  float crack=smoothstep(.075,.0,abs(lump.g-.5))*.8+.6*smoothstep(.05,.0,abs(fine.r-.5));
  vec3 coal=(vec3(.026,.022,.022)+.14*vec3(1.,.95,.9)*smoothstep(.45,.75,fine.g))*lit*(.3+1.4*fine.r)*(1.-.75*min(1.,crack))+key.rgb*.05*pow(max(0.,dot(m,shiny)),14.)*fine.g;
  float ash=smoothstep(.1,.75,fire.z*1.15+.9*(lump.r-.5)+.3*(ago-.5));
  coal=mix(coal,vec3(.44,.43,.42)*lit*(.35+1.1*fine.r)*(1.-.45*min(1.,crack)),ash*.9);
  c=mix(c,coal,smoothstep(0.,.09,ago));
  c+=embered(heat*breath*(1.05*exp(-ago*ago*90.)*(.6+.8*fine.g)+crack*(.78-.25*ash)*smoothstep(0.,.1,ago)));
  // It opens. Inside lies the core, hot for longest.
  float open=fire.z*1.5-.32-1.5*(lump.r*.6+fine.g*.4)+.22+.25*min(0.,ago-.4);
  if(open>-.09){
   float core=.95,d=length(n.xy)/core;
   vec3 inside=embered(heat*.38)*(.3+.7*d*d)*.5+vec3(.012,.01,.012)*lit;
   if(d<1.){
    vec3 n1=vec3(n.xy/core,sqrt(1.-d*d)),L1=n1.x*Lu+n1.y*Lv+n1.z*cross(Lu,Lv);
    vec4 vein=allround(L1,.8),dust1=allround(L1,2.3);
    float glow=heat*(.55+.45*n1.z)*(.62+.9*(vein.r-.42)+.35*smoothstep(.08,.0,abs(vein.g-.5)));
    inside=mix(vec3(.03),vec3(.42,.4,.39),smoothstep(.45,.72,.5*vein.r+.5*dust1.g))*lit*(.2+.8*n1.z)*(.35+1.3*dust1.r)*(1.-.6*smoothstep(.07,.0,abs(vein.g-.5)))+embered(glow*breath*1.1);
   }
   c=mix(c+embered(heat*.95*smoothstep(-.09,.0,open)),inside,smoothstep(0.,.02,open));
   // Where the shell is long gone, only the core is left.
   whole=1.-smoothstep(.1,.15,open)*smoothstep(.98,1.03,d);
  }
  // Last of all it falls to pieces.
  float left1=1.-smoothstep(.8,1.,fire.z)*1.35-.35*(lump.r*.5+fine.g*.5)*step(.8,fire.z);
  whole*=smoothstep(-.02,.06,left1);
  c+=embered(heat*smoothstep(.14,.0,left1)*step(.8,fire.z));
  return c;
 }
`;
function fireShaders(g,{common,lighting}){
 // The fire's own grid, over the same room as the bird's: how hot, how much
 // smoke, and how fast it goes. Heat rises up the picture and carries itself.
 const stoke=()=>g.pass(common+`
 uniform sampler2D hearth;
 uniform vec2 spread;
 uniform vec4 ray;
 uniform float beat;
 void main(){
  vec2 p=(uv*2.-1.)*spread,e=1.5/vec2(textureSize(hearth,0)),was=texture(hearth,uv).zw;
  vec4 h=texture(hearth,uv-was*beat/(2.*spread));
  float l=texture(hearth,uv-vec2(e.x,0.)).x,r=texture(hearth,uv+vec2(e.x,0.)).x,t=texture(hearth,uv-vec2(0.,e.y)).x,d=texture(hearth,uv+vec2(0.,e.y)).x;
  // Hot air wants room, and turns over where it meets the cold.
  h.zw-=vec2(r-l,d-t)*beat*2.4;
  h.w-=beat*(3.6*min(h.x,1.4)+.5*h.y);
  vec2 s=p*1.7+vec2(0.,clock*.31);const vec2 k=vec2(.02,0.);
  h.zw+=beat*(h.x+.35*h.y)*1.1*vec2(texture(grain,s+k.yx).r-texture(grain,s-k.yx).r,texture(grain,s-k).r-texture(grain,s+k).r)/k.x*.5;
  h.zw*=exp(-beat*2.3);
  h.y=h.y*exp(-beat*1.3)+beat*.42*h.x;
  h.x=max(0.,h.x*exp(-beat*1.5)-beat*.42);
  vec2 off=p-ray.xy;float near1=exp(-dot(off,off)/.0075)*ray.z;
  if(ray.w==${burnRay}.){
   h.x+=beat*6.*near1*(.5+texture(grain,p*1.3-clock*.9).g);
   h.zw+=beat*near1*(off*130.+vec2(-3.,-4.));
  }
  // Water leaves steam.
  if(ray.w==${hoseRay}.){
   float wet=exp(-dot(off,off)/.045)*ray.z,hiss=h.x*(1.-exp(-beat*14.*wet));
   h.x-=hiss;h.y+=hiss*1.3;
  }
  vec2 rim1=abs(uv*2.-1.);
  color=clamp(h,vec4(0.,0.,-4.,-4.),vec4(1.25,1.2,4.,4.))*smoothstep(1.,.95,max(rim1.x,rim1.y));
 }`);
 // What each piece gives it, from wherever on it the fire has come and not gone.
 const fuel=()=>g.pass(common+embers+`
 uniform float beat;
 flat in int which;
 void main(){
  float d=length(uv);
  if(d>1.25){color=vec4(0);return;}
  vec4 fire=texelFetch(pieces,ivec2(which,${burnRow}),0),q=texelFetch(pieces,ivec2(which,3),0);q.xyz=-q.xyz;
  vec3 n=vec3(uv,sqrt(max(0.,1.-d*d)));n/=length(n);
  n+=2.*cross(q.xyz,cross(q.xyz,n)+q.w*n);
  float ago=reached(fire,n),on=smoothstep(-.02,.08,ago)*mix(1.,smoothstep(1.4,.3,ago+fire.z),.75)*(1.-.6*fire.z)*smoothstep(1.25,.9,d);
  float lick=smoothstep(.3,.62,texture(grain,uv*.21+float(which)*.37+clock*vec2(.03,.11)).r);
  float give=on*fire.w*step(0.,fire.z)*beat;
  color=vec4(give*(.35+3.4*lick),give*.12,give*uv*1.6);
 }`,common+`
 uniform vec2 spread;
 out vec2 uv;
 flat out int which;
 void main(){
  which=gl_InstanceID;uv=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*1.25;
  vec4 b=texelFetch(pieces,ivec2(which,0),0);
  gl_Position=texelFetch(pieces,ivec2(which,${burnRow}),0).w>.01?vec4((plane(project(b.xyz))+uv*b.w)/spread,0.,1.):vec4(2.,2.,2.,1.);
 }`);
 // The flames, torn finer than the grid by a pattern that climbs with them, the
 // smoke they end in, and sparks.
 const fires=()=>g.pass(common+lighting+embers+`
 uniform sampler2D hearth;
 uniform vec2 spread;
 void main(){
  vec2 p=plane(uv*2.-1.),at=.5+.5*p/spread;
  if(any(greaterThan(abs(at-.5),vec2(.5)))){color=vec4(0);return;}
  vec4 h=texture(hearth,at);
  float under=texture(hearth,at+vec2(0.,.07)).x;
  if(h.x+h.y+under<.006){color=vec4(0);return;}
  vec2 climb=p*vec2(4.6,2.3)+vec2(0.,clock*1.35)-.16*h.zw,bend=texture(grain,climb*.23).gb-.5;
  float n=texture(grain,climb*.31+.16*bend).r*.62+texture(grain,climb*.83-.2*bend+.3).g*.38;
  h=texture(hearth,at+(vec2(.05,.03)*(n-.5)+.05*bend)/spread);
  float torn=clamp((n-.5)*3.4+.5,0.,1.),t=clamp(h.x*1.5-.95*(1.-torn)-.35*(1.-smoothstep(.34,.6,texture(grain,climb*vec2(1.5,.62)+bend*.3).g)),0.,1.2);
  float body=smoothstep(0.,.42,t);
  vec3 c=embered(.42*body+.72*t)*1.6*body;
  float a=.94*body;
  // Smoke, lit from below by what burns.
  float veil=smoothstep(.05,.9,h.y*(.55+.9*texture(grain,climb*.17+vec2(.2,.0)).g)-.25*h.x)*.3*(1.-body);
  vec3 dim=mix(vec3(.3,.31,.34),vec3(.05,.055,.1),night)*(.3+.7*skylight)+embered(.6*sqrt(min(1.,under+h.x)))*.2;
  c+=dim*veil;a+=veil;
  // Sparks go up from it, and wink out.
  for(int i=0;i<2;i++){
   float k=float(i);vec2 q=p*(8.+4.*k)+vec2(.35*sin(clock*1.3+p.y*7.+k*2.),clock*(3.1+1.2*k)),cell=floor(q);
   float own=fract(sin(dot(cell,vec2(12.9898,78.233))+k)*43758.5453);
   vec2 w=q-cell-.5-.6*vec2(fract(own*17.)-.5,fract(own*41.)-.5);
   c+=embered(1.05)*exp(-dot(w*vec2(1.,.55),w*vec2(1.,.55))*330.)*step(.72,own)*smoothstep(.02,.22,under+h.x)*(.5+.5*sin(clock*9.+own*50.));
  }
  color=vec4(c,a);
 }`);
 // A jet out of the hand, from below the picture to where it points. Along it
 // uv.x runs from 0 to 1, and uv.y is 1 at its edge.
 const jet=`
 uniform vec4 ray;
 vec3 along1(float t){
  bool wet=ray.w==${hoseRay}.;
  return mix(vec3(.45*ray.x+.5*bounds.x,1.75*bounds.y,wet?.75:.6),vec3(ray.xy,.07),t)+vec3(0.,0.,(wet?1.35:.5)*t*(1.-t));
 }
 `;
 const jets=()=>g.pass(common+lighting+embers+`
 uniform vec4 ray;
 float strands(vec2 q){return texture(grain,q).r*.6+texture(grain,q*vec2(2.1,2.7)+.37).g*.4;}
 void main(){
  float t=uv.x,w=abs(uv.y),on=ray.z*smoothstep(0.,.04,t);
  if(ray.w==${burnRay}.){
   vec2 q=vec2(pow(t,.8)*1.5-clock*1.75,uv.y*mix(.1,.2,t));
   float n=strands(q+.05*(texture(grain,q*.6+.5).gb-.5)),body=1.-1.55*w+(n-.5)*mix(.9,4.4,t),f=smoothstep(0.,.9,body);
   float t1=f*mix(1.16,.86,t)*smoothstep(1.,.6,w);
   vec3 c=embered(t1)*1.7+vec3(.1,.25,1.1)*exp(-9.*t)*exp(-4.*w*w);
   on*=smoothstep(1.,.86,t+.25*(n-.5));
   color=vec4(c*on,.92*smoothstep(0.,.35,t1)*on);
   return;
  }
  // Water holds together, then tears into ropes and drops.
  vec2 q=vec2(t*1.15-clock*1.5,uv.y*mix(.09,.17,t));
  float n=strands(q),n1=strands(q*vec2(1.8,1.3)+vec2(-clock*.4,.21)),body=1.-1.5*w+(n-.47)*mix(.7,5.6,t*t),f=smoothstep(0.,.16,body);
  float edge=f*smoothstep(.62,.05,body),shine=smoothstep(.56,.72,n1);
  vec3 sky=mix(vec3(.72,.9,1.),vec3(.2,.3,.62),night)*skylight,near2=diffuse(ray.xy);
  vec3 c=mix(vec3(.2,.55,.68),vec3(1.05,1.12,1.15),.2+.7*edge+.75*smoothstep(.35,.7,n))*(sky*1.1+near2*.7)+lamp()*(.25*shine+.18*edge);
  float a=f*(.4+.4*edge+.3*shine);
  // A mist about it, wider as it goes.
  float mist=.2*t*smoothstep(1.,.2,w)*smoothstep(.35,.75,strands(q*.7+.4));
  c=c*a+(sky+near2*.5)*mist*(1.-a);a+=mist*(1.-a);
  color=vec4(c*on,a*on);
 }`,common+jet+`
 out vec2 uv;
 void main(){
  const float many=36.;
  int corner=gl_VertexID%6;
  float t=(float(gl_VertexID/6)+float(corner==1||corner==2||corner==4))/many,side=corner==2||corner==4||corner==5?1.:-1.;
  // It leaps out when it starts.
  float upto=min(1.,ray.z*1.5);
  vec3 at1=along1(t*upto);
  float w=1.-dot(camera.yz,at1.yz)*camera.w;
  vec2 way=(project(along1(t*upto+.01))-project(along1(t*upto-.01)))*bounds;
  way=normalize(way+1e-6);
  float wide=ray.w==${hoseRay}.?mix(.05,.1,t*t):mix(.05,.24,pow(t,.8));
  uv=vec2(t*upto,side);
  gl_Position=vec4(project(at1)+vec2(-way.y,way.x)*side*wide*camera.x/(bounds*w),0.,1.);
 }`);
 // Where it lands: drops that leap up and fall, or embers that fly.
 const spatter=()=>g.pass(common+lighting+embers+`
 uniform vec4 ray;
 flat in vec2 of;
 void main(){
  float d=dot(uv,uv);
  if(d>1.){color=vec4(0);return;}
  if(ray.w==${burnRay}.){color=vec4(embered(1.15*(1.-of.x))*exp(-4.*d)*2.*ray.z,0.);return;}
  vec3 n=vec3(uv,sqrt(1.-d)),sky=mix(vec3(.75,.92,1.),vec3(.2,.3,.62),night)*skylight;
  vec3 c=(sky*(.35+.65*d)+diffuse(ray.xy)*.7)*vec3(.75,.95,1.)+lamp()*1.6*pow(max(0.,dot(n,normalize(vec3(-.4,-.5,.8)))),24.);
  float a=(.35+.6*d)*smoothstep(1.,.8,d)*ray.z*smoothstep(1.,.85,of.x);
  color=vec4(c*a,a);
 }`,common+jet+`
 out vec2 uv;
 flat out vec2 of;
 void main(){
  bool wet=ray.w==${hoseRay}.;
  float i=float(gl_InstanceID),k=clock*(wet?1.7:.9)+i*.6180,own=fract(sin(i*12.9898+floor(k)*4.1)*43758.5453),own1=fract(own*57.3),t=fract(k),a=6.2832*fract(own*19.7);
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;of=vec2(t,own);
  vec2 way=vec2(cos(a),sin(a));
  float s=t/(wet?1.7:.9),z=wet?.07+(.55+1.15*own1)*s-2.*s*s*1.25:.07+.5*own1*s;
  vec3 at1=vec3(ray.xy+way*(.03+(wet?.2+.5*own:.12+.3*own)*s)+(wet?vec2(0.):vec2(.05*sin(9.*s+i),-.35*s)),max(.02,z));
  float w=1.-dot(camera.yz,at1.yz)*camera.w,r=wet?mix(.005,.015,own1*own1)*(z>.02?1.:0.):mix(.003,.0065,own1);
  gl_Position=vec4(project(at1)+uv*r*camera.x/(bounds*w),0.,1.);
 }`);
 return {stoke,fuel,fires,jets,spatter}
}
