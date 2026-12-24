// Everything after shading. The scene arrives in linear HDR. Glamour stars
// what glistens, and finish grades and encodes for an SDR display.
function framePrograms({pass}){
 // What is brighter than the grade can hold, at a quarter of the canvas.
 // Weight by inverse brightness, so one hot pixel cannot blink a whole star.
 const glisten=pass(`
 uniform sampler2D frame;
 vec4 excess(vec2 p){
  vec3 c=texture(frame,p).rgb;
  float peak=max(c.r,max(c.g,c.b));
  return vec4(c*max(0.,1.-2.6/max(peak,.001)),1.)/(1.+peak);
 }
 void main(){
  vec2 t=1./vec2(textureSize(frame,0));
  vec4 c=excess(uv+t)+excess(uv-t)+excess(uv+vec2(t.x,-t.y))+excess(uv+vec2(-t.x,t.y));
  color=vec4(min(vec3(16),c.rgb/c.a),1.);
 }`);
 // Diagonal rainbow crosses. A grating throws long wavelengths further, so
 // each arm runs from blue by the source to red at its tip, twice over.
 const star=pass(`
 uniform sampler2D glints,veil;
 uniform float span,sparkle;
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
 return {glisten,star,finish:finish(false),clouded:()=>finish(true)}
}
function createFrame(g,{glisten,star,finish}){
 let scene,small=[];
 return {
  resize(w,h){
   [scene,...small].forEach(g.release);
   scene=g.target(w,h,'R11F_G11F_B10F',true);
   small=[0,1].map(()=>g.target(Math.ceil(w/4),Math.ceil(h/4)));
   return scene
  },
  // The stars are soft enough to keep for a second frame.
  present(exposure,sparkle,fresh,veil,last=finish,deck,stand){
   if(fresh){
    g.draw(glisten,small[0],{frame:scene});
    g.draw(star,small[1],{glints:small[0],veil,sparkle,span:Math.min(small[0].w,small[0].h)*.13})
   }
   g.draw(last,null,{frame:scene,glamour:small[1],exposure,deck,stand})
  }
 }
}
