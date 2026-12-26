// One look for each of gadgets, in their order: the light it throws, on the
// scene and into the light cascades.
const gadgetHues=[[.25,.8,1.3],[1.3,.75,.25],[.3,1.2,.75],[.45,1.3,.12],[.85,.35,1.3],[1.3,.4,.3],[1.2,.5,.12],[.3,.36,.6],[.2,.62,1.1],[1,.45,.7],[2.3,.8,.16],[.55,.72,1.35]];
// What each does to the air: out from where it lands, round it, down the
// picture, apart to both sides, and over how wide a spot.
const rayWinds=[[24,9,1.6,0,.02],[40,30,0,0,.014],[-55,50,0,0,.03],[26,-26,.8,0,.014],[-40,70,0,0,.03],[0,0,0,110,.014],[16,0,-9,0,.03],[-95,70,0,0,.05],[26,0,0,0,.016],[0,0,0,0,.01],[130,0,-4,0,.0075],[7,16,1.2,0,.02]];
// The plume: its colour, and how thick it gets.
const rayPlumes=[[.72,.9,1,.95],[1,.72,.3,.5],[.25,.9,.62,.5],[.5,.95,.2,.8],[.62,.35,.95,.6],[1,.5,.32,.55],[1,.72,.5,.24],[.62,.66,.8,.55],[.8,.92,1,.5],[1,1,1,0],[1,1,1,0],[.6,.7,1,.28]];
// How many bits fly about.
const sparkRay=11,rayBits=[64,46,46,42,40,44,30,90,130,0,46,26];
function rayShaders(g,{common,lighting}){
 // A stream out of the hand, from below the picture to where it points. Along
 // it uv.x runs from 0 to 1, and uv.y is 1 at its edge.
 const jet=`
 uniform vec4 ray;
 vec3 along1(float t){
  bool wet=ray.w==${hoseRay}.;
  return mix(vec3(.45*ray.x+.5*bounds.x,1.75*bounds.y,wet?.75:.6),vec3(ray.xy,.07),t)+vec3(0.,0.,(wet?1.35:.5)*t*(1.-t));
 }
 // Its width by the hand, where it lands, and how it gets from one to the other.
 const vec3 widths[12]=vec3[12](vec3(.04,.3,.9),vec3(.05,.24,1.3),vec3(.17,.03,.8),vec3(.06,.2,1.3),vec3(.17,.13,1.),vec3(.07,.21,2.),vec3(.06,.34,.9),vec3(.05,.3,1.7),vec3(.05,.1,2.),vec3(0.),vec3(.05,.24,.8),vec3(.05,.24,1.3));
 `;
 const jets=()=>g.pass(common+lighting+embers+`
 uniform vec4 ray;
 uniform vec3 rayHue;
 float strands(vec2 q){return texture(grain,q).r*.6+texture(grain,q*vec2(2.1,2.7)+.37).g*.4;}
 float lane(float y,float at1,float w){return exp(-sq((y-at1)/w));}
 void main(){
  float t=uv.x,w=abs(uv.y),on=ray.z*smoothstep(0.,.04,t);
  int mode=int(ray.w);
  vec3 sky=mix(vec3(.72,.9,1.),vec3(.2,.3,.62),night)*skylight,near2=diffuse(ray.xy),c=vec3(0);
  float a=0.,soft1=smoothstep(1.,.35,w),end1=smoothstep(1.,.88,t);
  if(mode==${burnRay}){
   vec2 q=vec2(pow(t,.8)*1.5-clock*1.75,uv.y*mix(.1,.2,t));
   float n=strands(q+.05*(texture(grain,q*.6+.5).gb-.5)),body=1.-1.55*w+(n-.5)*mix(.9,4.4,t),f=smoothstep(0.,.9,body);
   float t1=f*mix(1.16,.86,t)*smoothstep(1.,.6,w);
   c=embered(t1)*1.7+vec3(.1,.25,1.1)*exp(-9.*t)*exp(-4.*w*w);
   on*=smoothstep(1.,.86,t+.25*(n-.5));
   color=vec4(c*on,.92*smoothstep(0.,.35,t1)*on);
   return;
  }
  if(mode==${hoseRay}){
   // Water holds together, then tears into ropes and drops.
   vec2 q=vec2(t*1.15-clock*1.5,uv.y*mix(.09,.17,t));
   float n=strands(q),n1=strands(q*vec2(1.8,1.3)+vec2(-clock*.4,.21)),body=1.-1.5*w+(n-.47)*mix(.7,5.6,t*t),f=smoothstep(0.,.16,body);
   float edge=f*smoothstep(.62,.05,body),shine=smoothstep(.56,.72,n1);
   c=mix(vec3(.2,.55,.68),vec3(1.05,1.12,1.15),.2+.7*edge+.75*smoothstep(.35,.7,n))*(sky*1.1+near2*.7)+lamp()*(.25*shine+.18*edge);
   a=f*(.4+.4*edge+.3*shine);
   // A mist about it, wider as it goes.
   float mist=.2*t*smoothstep(1.,.2,w)*smoothstep(.35,.75,strands(q*.7+.4));
   c=c*a+(sky+near2*.5)*mist*(1.-a);a+=mist*(1.-a);
   color=vec4(c*on,a*on);
   return;
  }
  if(mode==0){
   // Icy breath: a firm heart, torn to vapour, with crystals that catch the light.
   vec2 q=vec2(t*.95-clock*.72,uv.y*mix(.07,.25,t));
   float n=strands(q+.06*(texture(grain,q*.5+.3).rg-.5)),body=1.-1.15*w+(n-.5)*mix(1.2,4.2,t),f=smoothstep(0.,.75,body),heart=lane(uv.y,.12*sin(9.*t-3.*clock),mix(.34,.16,t))*(1.-.7*t);
   vec2 g1=vec2(t*46.-clock*17.,uv.y*mix(2.,8.,t)),cell=floor(g1);float own=fract(sin(dot(cell,vec2(12.99,78.23)))*43758.55);
   float glint=smoothstep(.2,.02,length(g1-cell-.5-.5*vec2(fract(own*17.)-.5,fract(own*41.)-.5)))*step(.78,own);
   a=(f*.62+heart*.3)*soft1*mix(1.,.55,t);
   c=(vec3(.8,.95,1.05)*(sky*1.05+near2*.45)+rayHue*(.1+.24*heart))*a+vec3(.8,1.05,1.2)*glint*f*(.35+.5*skylight);
  }else if(mode==1){
   // Golden, with swells that travel out along it.
   float swell1=.5+.5*sin(15.*t-3.1*clock),n=strands(vec2(t*.6-clock*.5,uv.y*.2+.03*sin(12.*t-3.*clock))),body=smoothstep(.85,.1,w/(.45+.5*swell1)+(.5-n)*1.3);
   float heart=lane(uv.y,0.,.13+.1*swell1);
   float curl1=smoothstep(.44,.62,n);a=body*(.08+.3*curl1)*soft1;c=rayHue*(body*(.1+.75*curl1)+heart*.7)*soft1+vec3(1.,.95,.8)*heart*heart*.4;
  }else if(mode==2){
   // Rings that run together to a point.
   float n=strands(vec2(t*.8-clock*.6,uv.y*.14)),ring=pow(max(0.,.5+.5*cos(34.*t+5.*w*w-6.*clock)),5.);
   float body=smoothstep(1.,.2,w+(.5-n)*.9),heart=lane(uv.y,0.,.2+.5*t);
   a=body*(.2+.25*ring);c=rayHue*(body*(.2+.55*ring)+heart*(.25+.9*t*t))+vec3(.8,1.,.95)*heart*t*t*.4;
  }else if(mode==3){
   // Goo: fat lobes that hang together, and never keep a colour for long.
   vec2 q=vec2(t*.62-clock*.34,uv.y*.11);
   float n=strands(q),e=.012,bead2=.5+.5*sin(13.*t-2.3*clock+4.*n),high=1.-w*w*mix(2.6,1.2,bead2)+(n-.5)*mix(1.6,3.,t)-1.5*pow(t,9.),f=smoothstep(.12,.17,high);
   float nx=strands(q+vec2(e,0.))-n,ny=strands(q+vec2(0.,e))-n;
   vec3 m=normalize(vec3(-nx*16.,-ny*16.+1.3*uv.y,1.)),wild=.5+.5*cos(6.2832*(1.1*t-.16*clock+.8*n+vec3(0.,.33,.67)));
   wild=mix(wild,vec3(.45,1.,.12),.45);
   c=(wild*wild*(sky*(.45+.5*m.z)+near2*.5+.18)+rayHue*.1+lamp()*.7*pow(max(0.,dot(m,normalize(vec3(-.4,-.5,.8)))),18.))*f;a=f*.94;
  }else if(mode==4){
   // Two strands wind about each other, and are one when they land.
   float s=11.*t-2.6*clock,apart=.52*(1.-t*t),y0=apart*sin(s),front=cos(s),n=strands(vec2(t*.9-clock*.6,uv.y*.2));
   float one=lane(uv.y,y0,.2+.1*t),two=lane(uv.y,-y0,.2+.1*t),hold1=smoothstep(.3,.6,n+.25);
   one*=mix(.55,1.,.5+.5*front)*hold1;two*=mix(.55,1.,.5-.5*front)*hold1;
   vec3 violet=vec3(.75,.3,1.35),amber=vec3(1.35,.62,.2);
   c=(violet*one+amber*two)*.95+vec3(1.,.9,.95)*(one*one+two*two)*.28+mix(violet,amber,.5)*.16*soft1*n;a=min(.6,.5*(one+two)+.08*soft1);
  }else if(mode==5){
   // One stream that forks, with a fine crackle down the middle until then.
   float fork=.62*smoothstep(.42,1.,t),n=strands(vec2(t*.9-clock*.75,uv.y*.2)),y=uv.y+.35*(n-.5)*(.4+t);
   float both=lane(y,fork,.17)+lane(y,-fork,.17),zig=texture(grain,vec2(t*2.3-floor(clock*7.)*.37,.3)).r-.5;
   float bolt=lane(uv.y,1.3*zig*(1.-.4*t),.035+.02*t)*smoothstep(.75,.4,t);
   c=mix(vec3(1.4,.36,.3),vec3(1.4,.62,.25),.5+.5*sign(uv.y)*smoothstep(.4,.6,t))*both*(.5+.5*smoothstep(.35,.65,n))+vec3(1.3,1.1,.95)*(bolt*.7+both*both*.12);a=min(.55,both*.42);
  }else if(mode==6){
   // Warm air shows by its strands, and by how it shivers.
   vec2 q=vec2(t*.42-clock*.62,uv.y*mix(.1,.24,t)+.012*sin(17.*t-7.*clock));
   float n=strands(q),line=smoothstep(.52,.72,n)*soft1*end1;
   c=rayHue*(line*.6+.2*soft1*exp(-3.2*t))+(sky+near2)*vec3(1.,.9,.78)*line*.26;a=line*.3;
  }else if(mode==7){
   // The other way: all of it is drawn up in a slow twist.
   float turn1=uv.y*.5+.22*sin(8.*t+4.6*clock)*(1.-.5*t),n=strands(vec2(t*.6+clock*.66,turn1*mix(.12,.42,t))),line=smoothstep(.44,.72,n);
   float wall1=smoothstep(.45,.95,w)*smoothstep(1.,.93,w);
   a=(line*.62+wall1*.2+.12)*soft1*end1;c=vec3(.75,.82,1.)*(sky*.95+near2*.55)*a+rayHue*.12*line*soft1;
  }
  // It frays where it lands, and ends in no straight line.
  on*=smoothstep(1.,.74,t+.24*w*w+.5*(strands(vec2(t*.8-clock*.7,uv.y*.17))-.5));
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
  vec3 by=widths[int(ray.w)];
  uv=vec2(t*upto,side);
  gl_Position=vec4(project(at1)+vec2(-way.y,way.x)*side*mix(by.x,by.y,pow(t,by.z))*camera.x/(bounds*w),0.,1.);
 }`);
 // What flies about where it lands.
 const spatter=()=>g.pass(common+lighting+embers+`
 uniform vec4 ray;
 uniform vec3 rayHue;
 flat in vec3 of;
 void main(){
  int mode=int(ray.w);
  float d=dot(uv,uv);
  if(d>1.){color=vec4(0);return;}
  if(mode==${burnRay}){color=vec4(embered(1.15*(1.-of.x))*exp(-4.*d)*2.*ray.z,0.);return;}
  vec3 n=vec3(uv,sqrt(1.-d)),sky=mix(vec3(.75,.92,1.),vec3(.2,.3,.62),night)*skylight,near2=diffuse(ray.xy),c;
  float shine=pow(max(0.,dot(n,normalize(vec3(-.4,-.5,.8)))),24.),life=smoothstep(0.,.1,of.x)*smoothstep(1.,.75,of.x)*ray.z,a;
  if(mode==0){
   // A snow crystal: six arms with barbs.
   float turn1=of.y*6.+clock*(of.y-.5),far=length(uv),b=abs(mod(atan(uv.y,uv.x)+turn1,1.0472)-.5236);
   vec2 v=far*vec2(cos(b),sin(b));
   float arm=min(v.y,abs(v.y-.55*(fract(v.x*3.2)-.15)*.4)+.02),px=fwidth(far);
   a=max(smoothstep(.07+px,.05,arm)*step(far,.95),smoothstep(.24,.2,far))*life;
   color=vec4((vec3(.85,1.,1.1)*(sky*1.1+near2*.4)+rayHue*.35)*a,a*.85);return;
  }
  if(mode==3){
   vec3 wild=.5+.5*cos(6.2832*(of.y*3.+.2*clock+vec3(0.,.33,.67)));
   c=mix(wild*wild,vec3(.3,.9,.08),.4)*(sky*(.4+.5*n.z)+near2*.5+.15)+lamp()*.8*shine;a=smoothstep(1.,.8,d)*life;
   color=vec4(c*a,a);return;
  }
  if(mode==${hoseRay}||mode==7){
   c=(sky*(.35+.65*d)+near2*.7)*vec3(.75,.95,1.)+lamp()*1.6*shine;
   a=(.35+.6*d)*smoothstep(1.,.8,d)*life;
   // Dust and crumbs among the drops.
   if(mode==7&&of.y>.5){c=(.35+.4*cos(6.2832*(of.y*7.+vec3(0.,.3,.6))))*(sky+near2*.6);a=smoothstep(1.,.7,d)*life;}
   color=vec4(c*a,a);return;
  }
  // Motes of light.
  vec3 hue=mode==4?(of.y<.5?vec3(.75,.3,1.35):vec3(1.35,.62,.2)):rayHue;
  float glow1=exp(-3.4*d)*(1.-d);
  color=vec4((hue*glow1*1.3+vec3(1.,.95,.9)*exp(-16.*d)*.8)*life*(mode==6?.45:1.),0.);
 }`,common+jet+`
 out vec2 uv;
 flat out vec3 of;
 // How fast one lives, how far it goes, and the least and most it measures.
 const vec4 bits[12]=vec4[12](vec4(.42,.36,.016,.036),vec4(.5,.34,.009,.027),vec4(.55,.38,.009,.026),vec4(.8,.28,.009,.027),vec4(.5,.36,.012,.026),vec4(.8,.46,.009,.024),vec4(.7,.4,.007,.016),vec4(.62,.6,.006,.017),vec4(1.7,.3,.005,.015),vec4(0.),vec4(.9,.2,.003,.0065),vec4(.6,.34,.006,.018));
 void main(){
  int mode=int(ray.w);
  vec4 by=bits[mode];
  float i=float(gl_InstanceID),k=clock*by.x+i*.6180,own=fract(sin(i*12.9898+floor(k)*4.1)*43758.5453),own1=fract(own*57.3),t=fract(k),a=6.2832*fract(own*19.7),s=t/by.x,r=mix(by.z,by.w,own1*own1);
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;of=vec3(t,own,own1);
  vec2 way=vec2(cos(a),sin(a));
  vec3 at1=vec3(ray.xy,.07);
  float far1=by.y*(.4+.6*own1);
  if(mode==${hoseRay}){at1=vec3(ray.xy+way*(.03+(.2+.5*own)*s),.07+(.55+1.15*own1)*s-2.5*s*s);if(at1.z<.02)r=0.;}
  else if(mode==${burnRay})at1=vec3(ray.xy+way*(.03+(.12+.3*own)*s)+vec2(.05*sin(9.*s+i),-.35*s),.07+.5*own1*s);
  else if(mode==0)at1+=vec3(way*far1*(1.-exp(-2.6*t))+vec2(.03*sin(2.*s+i),.08*t*t),.16*own1*(1.-t));
  // They swell as they fly out.
  else if(mode==1){a+=1.6*t;at1+=vec3(vec2(cos(a),sin(a))*(.04+far1*sqrt(t)),.3*t);r*=.3+1.1*t;}
  else if(mode==2){a+=2.4*t*t;at1+=vec3(vec2(cos(a),sin(a))*far1*(1.-t*t),.2*(1.-t));r*=1.2-t;}
  else if(mode==3){at1+=vec3(way*(.04+far1*1.3*t),(.35+.5*own1)*s-.62*s*s);r*=1.-.4*t;if(at1.z<.02)r=0.;}
  // In pairs, each across from the other, until they meet.
  else if(mode==4){float j=floor(i*.5),k1=clock*by.x+j*.6180,h=fract(sin(j*12.9898+floor(k1)*4.1)*43758.5453);t=fract(k1);a=6.2832*h+3.*t*t+mod(i,2.)*3.1416;of=vec3(t,mod(i,2.),h);at1+=vec3(vec2(cos(a),sin(a))*by.y*(.5+.5*fract(h*57.3))*(1.-t*t),.1);}
  else if(mode==5){float side=own<.5?-1.:1.;at1+=vec3(side*(.03+far1*(1.-exp(-3.*t))),(own1-.5)*.22*t,.12+.2*own1*t);}
  // With the wind.
  else if(mode==6){vec2 on=normalize(ray.xy-vec2(.45*ray.x+.5*bounds.x,1.75*bounds.y));at1+=vec3(on*(-.12+by.y*1.5*t)+vec2(-on.y,on.x)*(own1-.5)*(.15+.5*t),.05);}
  // Up from all about, round into the mouth, and away along the hose.
  else if(mode==7){float in1=min(1.,t/.62);a+=3.4*in1*in1;at1=t<.62?vec3(ray.xy+vec2(cos(a),sin(a))*far1*pow(1.-in1,.7),.03+.06*in1):along1(1.-(t-.62)/.38*.8)+vec3(.05*vec2(cos(a+20.*t),sin(a+20.*t)),0.);}
  float w=1.-dot(camera.yz,at1.yz)*camera.w;
  gl_Position=vec4(project(at1)+uv*r*camera.x/(bounds*w),0.,1.);
 }`);
 // Its plume, carried on by the air of the hearth: colour times amount, and the
 // amount.
 const puff=()=>g.pass(common+`
 uniform sampler2D hearth,mist;
 uniform vec2 spread;
 uniform vec4 ray,plume;
 uniform float beat;
 ${carrying}
 void main(){
  vec2 p=(uv*2.-1.)*spread,off=p-ray.xy;
  // Eddies of its own tear its edge, more so the thicker it is.
  vec2 v=texture(hearth,uv).zw+3.2*eddies(p*.5+vec2(.05,-.07)*clock)+1.5*eddies(p*1.4-vec2(.09,.05)*clock);
  vec4 m=carried(mist,uv-v*beat/(2.*spread),.8/vec2(textureSize(mist,0)))*exp(-beat*1.05);
  float d=length(off),n=texture(grain,p*1.1+vec2(.3,-.6)*clock).r;
  // What is drawn in comes from all about, and all else from where it lands.
  float from=ray.w==7.?exp(-sq((d-.33)/.09)):exp(-d*d/.007);
  vec3 hue=plume.rgb;
  if(ray.w==3.)hue=mix(hue,.5+.5*cos(6.2832*(.22*clock+1.3*d+vec3(0.,.33,.67))),.6);
  if(ray.w==4.)hue=off.x*cos(clock)+off.y*sin(clock)>0.?vec3(.7,.3,1.):vec3(1.,.55,.25);
  float a=beat*ray.z*plume.a*from*smoothstep(.36,.6,n)*13.;
  color=min(m+vec4(hue*a,a),vec4(1.6));
 }`);
 const plumes=()=>g.pass(common+lighting+`
 uniform sampler2D hearth,mist;
 uniform vec2 spread;
 void main(){
  vec2 p=plane(uv*2.-1.),at=.5+.5*p/spread;
  if(any(greaterThan(abs(at-.5),vec2(.5)))){color=vec4(0);return;}
  vec2 v=texture(hearth,at).zw,q=p*1.5-.12*v;
  vec2 bend=texture(grain,q*.21+vec2(.02,-.03)*clock).rg-.5;
  float n=texture(grain,q*.42+.2*bend-.04*clock).r*.6+texture(grain,q*1.1-.3*bend+.05*clock).g*.4;
  vec4 m=texture(mist,at+.06*bend/spread);
  if(m.a<.004){color=vec4(0);return;}
  vec3 hue=m.rgb/m.a;
  float thick1=max(0.,m.a*1.5-.5*smoothstep(.66,.34,n)),a=.72*(1.-exp(-1.3*thick1));
  // Its puffs are lighter toward the lamp.
  float side=texture(mist,at+vec2(-.05,-.06)/spread).a-m.a;
  vec3 lit=mix(vec3(.72,.9,1.),vec3(.2,.27,.6),night)*skylight*(.8-.5*clamp(side,-.6,.8))+diffuse(p)*.6;
  color=vec4(hue*(lit+.14)*a,a);
 }`);
 // The light where it lands, and the ruffle of white under a jet of water.
 return {jets,spatter,puff,plumes,burst1:()=>g.pass(...burstShader(common,lighting)),rays:g.pass(common+lighting+`
 uniform vec4 ray;
 uniform vec3 rayHue;
 void main(){
  float d=length(uv);
  if(d>1.||ray.w==9.){color=vec4(0);return;}
  float edge=smoothstep(1.,.45,d),solid=0.;
  vec3 c=rayHue*(ray.w==7.?.05:ray.w==6.?.1:.2)*exp(-5.*d*d)*edge;
  if(ray.w==${hoseRay}.){
   vec4 n=texture(grain,uv*.21+vec2(.05,-.03)*clock);
   float ruffle=smoothstep(.42,.75,n.g+.75*exp(-7.*d*d))*exp(-3.6*d*d),ring=exp(-sq((fract(2.2*d-1.44*clock+.12*n.r)-.5)*7.))*edge*(1.-d);
   vec3 lit=vec3(.8,.95,1.)*(.12+.8*skylight)+diffuse(ray.xy)*.8;
   solid=min(.9,ruffle*.85+.4*ring*smoothstep(.4,.6,n.b));c=c*.4+lit*solid;
  }
  color=vec4(stored(max(c,0.)*ray.z),solid*ray.z);
 }`,common+`
 uniform vec4 ray;
 out vec2 uv;
 void main(){
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  gl_Position=vec4(project(vec3(ray.xy+uv*.34,.12)),0.,1.);
 }`)}
}
