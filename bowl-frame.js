// Everything after shading. The scene arrives in linear HDR. Glamour stars
// what glistens, and finish grades and encodes for an SDR display. Smooth
// takes the stairs out of the edges, and enlarge fits the screen if that is
// finer than the scene.
function framePrograms({pass}){
 // What is brighter than the grade can hold, at a quarter of the scene or less.
 // Weight by inverse brightness, so one hot pixel cannot blink a whole star.
 const glisten=pass(`
 uniform sampler2D frame;
 vec4 excess(vec2 p){
  vec3 c=texture(frame,p).rgb;
  float peak=max(c.r,max(c.g,c.b));
  // A pixel without a number would make the largest star of all.
  if(any(equal(floatBitsToUint(c)&0x7f800000u,uvec3(0x7f800000u))))return vec4(0);
  return vec4(c*max(0.,1.-2.6/max(peak,.001)),1.)/(1.+peak);
 }
 void main(){
  vec2 cell=vec2(dFdx(uv.x),dFdy(uv.y))*.25;
  vec4 c=vec4(0);
  for(int i=0;i<16;i++)c+=excess(uv+cell*(vec2(i&3,i>>2)-1.5));
  color=vec4(min(vec3(16),c.rgb/c.a),1.);
 }`);
 // Diagonal rainbow crosses. A grating throws long wavelengths further, so
 // each arm runs from blue by the source to red at its tip, twice over.
 const star=pass(`
 uniform sampler2D glints,veil;
 uniform float span,sparkle;
 vec3 band(float t){vec3 off=vec3(t)-vec3(.78,.5,.24);return exp(-24.*off*off);}
 void main(){
  vec2 t=1./vec2(textureSize(glints,0));
  vec3 sum=vec3(0),halo=vec3(0);
  for(int i=1;i<=16;i++){
   float x=(float(i)-.5)/16.;
   vec2 d=t*span*x*.7071;
   vec3 light=texture(glints,uv+d).rgb+texture(glints,uv-d).rgb+
              texture(glints,uv+vec2(d.x,-d.y)).rgb+texture(glints,uv+vec2(-d.x,d.y)).rgb;
   float peak=max(light.r,max(light.g,light.b));
   sum+=mix(light,vec3(peak),.6)*(band(fract(x*2.))+.12)*exp(-3.4*x);
   float a=float(i)*2.4,r=sqrt(x)*span*.34;
   halo+=texture(glints,uv+t*r*vec2(cos(a),sin(a))).rgb*(1.-.8*x);
  }
  vec4 air=texture(veil,uv);
  color=vec4((sum*.075+halo*.03)*sparkle*(1.-air.a)+air.rgb,air.a);
 }`);
 // From far off, clouds lie over it all.
 const finish=clouded=>pass(`
 uniform sampler2D frame,glamour${clouded?',deck,stand':''};
 uniform float exposure;
 // Rolls highlights off along their own hue. Below the knee it is almost
 // the identity, so the authored blues and violets stay where they were.
 vec3 neutral(vec3 c){
  float peak=max(c.r,max(c.g,c.b));
  if(peak<.76)return c;
  float rolled=1.-.0576/(peak-.52);
  return mix(vec3(rolled),c*rolled/peak,1./(.15*(peak-rolled)+1.));
 }
 vec3 grade(vec3 c){
  c*=exposure;
  float y=dot(c,vec3(.2126,.7152,.0722));
  // Pale colours take the whole push. Pure ones are already at the edge of
  // the display and would only clip.
  float peak=max(c.r,max(c.g,c.b)),pure=1.-min(c.r,min(c.g,c.b))/max(peak,.0001);
  vec3 rich=mix(vec3(1.3,1.4,1.05)*1.12,vec3(1),pure*pure)*mix(1.,.8,smoothstep(.5,2.,y));
  c=max(vec3(0),mix(vec3(y),c,rich));
  // Contrast by the strongest channel. Blue carries little luminance, and
  // a luminance curve would leave this palette's shadows milky.
  peak=max(c.r,max(c.g,c.b));
  return neutral(c*clamp(pow(max(peak,.0001)/.42,.42),.2,1.25));
 }
 vec3 encode(vec3 c){return mix(1.055*pow(c,vec3(1./2.4))-.055,c*12.92,step(c,vec3(.0031308)));}
 void main(){
  vec4 over=texture(glamour,uv);
  vec3 c=texelFetch(frame,ivec2(gl_FragCoord.xy),0).rgb;
  c=c*(1.-over.a)+over.rgb;
  ${clouded?'vec4 at=texture(stand,uv),cloud=texture(deck,uv)*(1.-clamp(.5+12.*(at.b-.5),0.,1.)*at.a);c=c*(1.-cloud.a)+cloud.rgb;':''}
  c=encode(clamp(grade(c),0.,1.));
  // Half a step of ordered noise keeps the night gradients from banding.
  float noise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  color=vec4(c+(noise-.5)/255.,1.);
 }`);
 // Follows an edge both ways to where it steps, and takes the colour as far
 // across it as the edge really lies there.
 const smooth=pass(`
 uniform sampler2D picture;
 float weigh(vec3 c){return dot(c,vec3(.32,.5,.18));}
 float at(vec2 p){return weigh(textureLod(picture,p,0.).rgb);}
 void main(){
  vec2 t=1./vec2(textureSize(picture,0));
  vec3 c=textureLod(picture,uv,0.).rgb;
  float m=weigh(c),n=at(uv+vec2(0.,t.y)),s=at(uv-vec2(0.,t.y)),e=at(uv+vec2(t.x,0.)),w=at(uv-vec2(t.x,0.));
  float high=max(m,max(max(n,s),max(e,w))),range=high-min(m,min(min(n,s),min(e,w)));
  color=vec4(c,1.);
  if(range<max(.03,.1*high))return;
  float ne=at(uv+t),nw=at(uv+vec2(-t.x,t.y)),se=at(uv+vec2(t.x,-t.y)),sw=at(uv-t);
  float level=abs(ne+se-2.*e)+2.*abs(n+s-2.*m)+abs(nw+sw-2.*w),upright=abs(ne+nw-2.*n)+2.*abs(e+w-2.*m)+abs(se+sw-2.*s);
  bool flat1=level>=upright;
  float a=flat1?s:w,b=flat1?n:e;
  vec2 over=flat1?vec2(0.,t.y):vec2(t.x,0.),along=flat1?vec2(t.x,0.):vec2(0.,t.y);
  bool lower=abs(a-m)>=abs(b-m);
  if(lower)over=-over;
  float mid=.5*(m+(lower?a:b)),enough=.25*max(abs(a-m),abs(b-m));
  vec2 on=uv+.5*over;
  float back=0.,ahead=0.,endBack=0.,endAhead=0.,step1=1.;
  bool foundBack=false,foundAhead=false;
  for(int i=0;i<9;i++){
   if(!foundBack){back+=step1;endBack=at(on-along*back)-mid;foundBack=abs(endBack)>=enough;}
   if(!foundAhead){ahead+=step1;endAhead=at(on+along*ahead)-mid;foundAhead=abs(endAhead)>=enough;}
   if(foundBack&&foundAhead)break;
   step1=i<3?1.:i<6?2.:4.;
  }
  bool near=back<ahead;
  float reach=min(back,ahead),shift=((near?endBack:endAhead)<0.)!=(m-mid<0.)?.5-reach/(back+ahead):0.;
  // A lone speck is spread a little.
  float speck=clamp(abs((2.*(n+s+e+w)+ne+nw+se+sw)/12.-m)/range,0.,1.);
  speck=speck*speck*(3.-2.*speck);
  color=vec4(textureLod(picture,uv+over*max(shift,.45*speck*speck),0.).rgb,1.);
 }`);
 // Twelve texels under a cubic kernel that lies along the edge it is on, so
 // slopes do not turn to stairs. What it overshoots is cut to its neighbours.
 const enlarge=pass(`
 uniform sampler2D picture;
 float cubic(float x){return x<1.?(1.5*x-2.5)*x*x+1.:x<2.?((-.5*x+2.5)*x-4.)*x+2.:0.;}
 void main(){
  vec2 size=vec2(textureSize(picture,0)),p=uv*size-.5,cell=floor(p),f=p-cell;
  ivec2 base=ivec2(cell),last=ivec2(size)-1;
  const ivec2 spots[12]=ivec2[](ivec2(0,-1),ivec2(1,-1),ivec2(-1,0),ivec2(0,0),ivec2(1,0),ivec2(2,0),ivec2(-1,1),ivec2(0,1),ivec2(1,1),ivec2(2,1),ivec2(0,2),ivec2(1,2));
  vec3 c[12];float l[12];
  for(int i=0;i<12;i++){c[i]=texelFetch(picture,clamp(base+spots[i],ivec2(0),last),0).rgb;l[i]=dot(c[i],vec3(.32,.5,.18));}
  // Which way it changes here, and how surely.
  vec4 w=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y);
  vec2 slope=w.x*vec2(l[4]-l[2],l[7]-l[0])+w.y*vec2(l[5]-l[3],l[8]-l[1])+w.z*vec2(l[8]-l[6],l[10]-l[3])+w.w*vec2(l[9]-l[7],l[11]-l[4]);
  float swing=w.x*(abs(l[4]-l[3])+abs(l[3]-l[2])+abs(l[7]-l[3])+abs(l[3]-l[0]))+w.y*(abs(l[5]-l[4])+abs(l[4]-l[3])+abs(l[8]-l[4])+abs(l[4]-l[1]))
             +w.z*(abs(l[8]-l[7])+abs(l[7]-l[6])+abs(l[10]-l[7])+abs(l[7]-l[3]))+w.w*(abs(l[9]-l[8])+abs(l[8]-l[7])+abs(l[11]-l[8])+abs(l[8]-l[4]));
  float steep=length(slope),sure=swing>.004?clamp((abs(slope.x)+abs(slope.y))/swing,0.,1.):0.;
  sure*=sure*smoothstep(.02,.12,steep);
  vec2 across=steep>1e-4?slope/steep:vec2(1.,0.);
  vec3 sum=vec3(0);float all1=0.;
  for(int i=0;i<12;i++){
   vec2 d=vec2(spots[i])-f;
   float k=cubic(length(vec2(dot(d,across)*(1.+.1*sure),dot(d,vec2(-across.y,across.x))*(1.-.5*sure))));
   sum+=k*c[i];all1+=k;
  }
  vec3 low=min(min(c[3],c[4]),min(c[7],c[8])),top=max(max(c[3],c[4]),max(c[7],c[8]));
  color=vec4(clamp(sum/all1,low,top),1.);
 }`);
 return {glisten,star,smooth,enlarge,finish:finish(false),clouded:()=>finish(true)}
}
function createFrame(g,{glisten,star,finish,smooth,enlarge}){
 let scene,small=[],plain=[];
 return {
  // w, h: the scene. fits: whether the screen has as many pixels.
  resize(w,h,fits){
   [scene,...small,...plain].forEach(g.release);
   plain=Array.from({length:fits?1:2},()=>g.target(w,h,'RGBA8'));
   scene=g.target(w,h,'R11F_G11F_B10F',true);
   // The rays are so many steps long, so what they start from is never finer
   // than they can follow.
   const part=4*Math.max(1,Math.sqrt(w*h/1100000));
   small=[0,1].map(()=>g.target(Math.ceil(w/part),Math.ceil(h/part)));
   return scene
  },
  // The stars are soft enough to keep for a second frame.
  present(exposure,sparkle,fresh,veil,over,last=finish,deck,stand){
   if(fresh){
    g.draw(glisten,small[0],{frame:scene});
    g.draw(star,small[1],{glints:small[0],veil,sparkle,span:Math.min(small[0].w,small[0].h)*.13})
   }
   g.draw(last,plain[0],{frame:scene,glamour:small[1],exposure,deck,stand});
   over?.(plain[0]);
   g.draw(smooth,plain[1]??null,{picture:plain[0]});
   if(plain[1])g.draw(enlarge,null,{picture:plain[1]})
  }
 }
}
