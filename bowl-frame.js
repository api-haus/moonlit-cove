// Everything after shading. The scene arrives in linear HDR below canvas
// resolution, sampled off-centre by a different fraction of a pixel each frame.
// Resolve reconstructs the canvas from those samples, glamour stars what
// glistens, and finish grades, sharpens and encodes for an SDR display.
function framePrograms({pass}){
 const range=`
 // Weight by inverse brightness so one hot sample cannot own an average.
 vec3 fold(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}
 vec3 unfold(vec3 c){return c/max(.004,1.-max(c.r,max(c.g,c.b)));}
 `;
 const resolve=pass(range+`
 uniform sampler2D scene,motion,history;
 uniform vec2 jitter;
 uniform float fresh;
 vec3 ycocg(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),.5*(c.r-c.b),dot(c,vec3(-.25,.5,-.25)));}
 vec3 rgb(vec3 c){return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);}
 float reach(vec2 d){float x=min(1.,dot(d,d)*.5);return (.905*x-1.9)*x+1.;}
 // Catmull-Rom in five bilinear taps, for history read between its pixels.
 vec3 past(vec2 at){
  vec2 size=vec2(textureSize(history,0)),x=at*size,mid=floor(x-.5)+.5,f=x-mid;
  vec2 a=f*(-.5+f*(1.-.5*f)),b=1.+f*f*(-2.5+1.5*f),c=f*(.5+f*(2.-1.5*f)),d=f*f*(-.5+.5*f),m=b+c;
  vec2 p=(mid-1.)/size,q=(mid+c/m)/size,r=(mid+2.)/size;
  vec4 w=vec4(m.x*a.y,a.x*m.y,d.x*m.y,m.x*d.y);
  float centre=m.x*m.y;
  return (texture(history,vec2(q.x,p.y)).rgb*w.x+texture(history,vec2(p.x,q.y)).rgb*w.y+
          texture(history,vec2(r.x,q.y)).rgb*w.z+texture(history,vec2(q.x,r.y)).rgb*w.w+
          texture(history,q).rgb*centre)/(w.x+w.y+w.z+w.w+centre);
 }
 void main(){
  vec2 size=vec2(textureSize(scene,0)),at=uv*size-jitter,mid=floor(at),off=at-mid-.5;
  ivec2 k=ivec2(mid),last=ivec2(size)-1;
  vec3 sum=vec3(0),square=vec3(0);
  vec2 move=vec2(0);
  float total=0.;
  for(int i=0;i<9;i++){
   ivec2 o=ivec2(i%3,i/3)-1,q=clamp(k+o,ivec2(0),last);
   vec3 c=ycocg(fold(texelFetch(scene,q,0).rgb));
   float w=reach(vec2(o)-off);
   sum+=c*w;square+=c*c*w;total+=w;
   // Beads carry their own motion one pixel past the silhouette.
   if(i%2==0){
    vec2 m=texelFetch(motion,q,0).rg;
    if(dot(m,m)>dot(move,move))move=m;
   }
  }
  sum/=total;
  // The plausible range, from moments weighted by distance. Taking it from
  // whole neighbours would print the source texels on a moving glow.
  vec3 spread=1.2*sqrt(max(vec3(0),square/total-sum*sum));
  vec2 from=uv-move;
  float speed=length(move*vec2(textureSize(history,0)));
  vec3 old=ycocg(speed>.02?past(from):texelFetch(history,ivec2(gl_FragCoord.xy),0).rgb);
  vec3 kept=clamp(old,sum-spread,sum+spread);
  // Trust this frame where one of its samples landed near this pixel, and
  // wherever the past had to be pulled far to look like the present.
  float miss=length(old-kept)/(length(spread)+.01);
  float blend=mix(.05+.07*reach(off),.22,min(1.,speed/24.));
  blend=max(blend,.65*smoothstep(.05,.9,miss));
  old=kept;
  if(fresh>0.||from!=clamp(from,0.,1.))blend=1.;
  color=vec4(max(vec3(0),rgb(mix(old,sum,max(.03,blend)))),1.);
 }`);
 // What is brighter than the grade can hold, at a quarter of the canvas.
 const glisten=pass(range+`
 uniform sampler2D frame;
 vec3 excess(vec2 p){
  vec3 c=unfold(texture(frame,p).rgb);
  float peak=max(c.r,max(c.g,c.b));
  return c*max(0.,1.-3./max(peak,.001));
 }
 void main(){
  vec2 t=1./vec2(textureSize(frame,0));
  color=vec4(min(vec3(24),.25*(excess(uv+t)+excess(uv-t)+excess(uv+vec2(t.x,-t.y))+excess(uv+vec2(-t.x,t.y)))),1.);
 }`);
 // Diagonal rainbow crosses. A grating throws long wavelengths further, so
 // each arm runs from blue by the source to red at its tip, twice over.
 const star=pass(`
 uniform sampler2D glints;
 uniform float span;
 vec3 band(float t){return exp(-24.*pow(vec3(t)-vec3(.78,.5,.24),vec3(2)));}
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
  color=vec4(sum*.075+halo*.03,1.);
 }`);
 const finish=pass(range+`
 uniform sampler2D frame,glamour;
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
  // Contrast-adaptive sharpening, after the average and never inside it.
  // The folded range is bounded like a display, so the grade runs once.
  ivec2 p=ivec2(gl_FragCoord.xy),last=textureSize(frame,0)-1;
  vec3 m=sqrt(texelFetch(frame,p,0).rgb);
  vec3 e=sqrt(texelFetch(frame,ivec2(min(p.x+1,last.x),p.y),0).rgb),w=sqrt(texelFetch(frame,ivec2(max(p.x-1,0),p.y),0).rgb);
  vec3 n=sqrt(texelFetch(frame,ivec2(p.x,min(p.y+1,last.y)),0).rgb),s=sqrt(texelFetch(frame,ivec2(p.x,max(p.y-1,0)),0).rgb);
  vec3 lo=min(m,min(min(e,w),min(n,s))),hi=max(m,max(max(e,w),max(n,s)));
  float low=max(lo.r,max(lo.g,lo.b)),high=max(hi.r,max(hi.g,hi.b));
  float k=-.15*sqrt(clamp(min(low,1.-high)/max(high,.001),0.,1.));
  vec3 c=clamp((m+(e+w+n+s)*k)/(1.+4.*k),0.,1.);
  c=encode(clamp(grade(unfold(c*c)+texture(glamour,uv).rgb),0.,1.));
  // Half a step of ordered noise keeps the night gradients from banding.
  float noise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  color=vec4(c+(noise-.5)/255.,1.);
 }`);
 return {resolve,glisten,star,finish}
}
function createFrame(g,{resolve,glisten,star,finish}){
 const halton=(n,base)=>{let f=1,r=0;for(;n;n=Math.floor(n/base))r+=(f/=base)*(n%base);return r-.5};
 let scene,history=[],small=[],current=0,index=0,phases=8,fresh=1;
 return {
  // Sixteen phases at half scale, eight at full: every canvas pixel gets
  // the same number of samples whatever the scene costs.
  resize(w,h,scale){
   g.release(scene);
   scene=g.target(Math.ceil(w*scale),Math.ceil(h*scale),['RGBA16F','RG16F'],true);
   phases=Math.min(32,Math.round(8/(scale*scale)));
   if(history[0]?.w!==w||history[0].h!==h){
    [...history,...small].forEach(g.release);
    history=[0,1].map(()=>g.target(w,h));
    small=[0,1].map(()=>g.target(Math.ceil(w/4),Math.ceil(h/4)));
    fresh=1
   }
   return scene
  },
  jitter(){
   const i=index++%phases+1;
   return [halton(i,2),halton(i,3)]
  },
  reset(){fresh=1},
  present(jitter,exposure){
   const last=history[current],next=history[current=1-current];
   g.draw(resolve,next,{scene,motion:scene.extra,history:last,jitter,fresh});
   g.draw(glisten,small[0],{frame:next});
   g.draw(star,small[1],{glints:small[0],span:Math.min(small[0].w,small[0].h)*.13});
   g.draw(finish,null,{frame:next,glamour:small[1],exposure});
   fresh=0
  }
 }
}
