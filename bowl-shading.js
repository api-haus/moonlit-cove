// Fixed lighting in camera space. Channels store soft irradiance, a
// warm area light, the broad wet lobe and a cool grazing reflection.
async function bakeBowlMaps(caustics,softened,yieldFrame){
 const n=256,cap=new Uint8ClampedArray(n*n*4),tile=new Uint8ClampedArray(n*n*4);
 let seed=1907;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const grids=[4,8,16,32,64,128].map(d=>Float32Array.from({length:d*d},rand));
 function cloud(x,y){
  let sum=0;
  for(let i=0;i<grids.length;i++){
   const d=4<<i,k=grids[i],X=x*d/n,Y=y*d/n,a=X|0,b=Y|0;
   let u=X-a,v=Y-b;u*=u*(3-2*u);v*=v*(3-2*v);
   const j=(a+1)%d,l=(b+1)%d;
   sum+=((k[b*d+a]*(1-u)+k[b*d+j]*u)*(1-v)+(k[l*d+a]*(1-u)+k[l*d+j]*u)*v)*(.48*.54**i)
  }
  return sum
 }
 const field=caustics(n,17),soft=softened(field,n);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  if(yieldFrame&&!i&&j%24===0)await yieldFrame();
  const k=(j*n+i)*4,x=(i+.5)*2/n-1,y=(j+.5)*2/n-1,z=Math.sqrt(Math.max(0,1-x*x-y*y));
  const key=Math.max(0,(.32-.54*x-.65*y+.53*z)/1.32);
  const spot=(u,v,a,b)=>Math.exp(-(((x-u)/a)**2+((y-v)/b)**2));
  cap[k]=24+223*key**.85;
  cap[k+1]=255*(spot(-.32,-.42,.084,.065)+.77*spot(-.44,-.345,.046,.046)
     +.73*spot(.51,-.67,.23,.034)+.29*spot(-.27,-.43,.27,.11));
  cap[k+2]=255*(.81*spot(-.31,-.4,.33,.25)+.45*spot(.46,-.63,.39,.16));
  cap[k+3]=255*((.46+.42*y)*(1-z)**1.7+.45*spot(-.81,.24,.065,.36)+.68*spot(.62,.52,.21,.105));
  tile[k]=255*cloud(i,j);tile[k+1]=255*cloud((i+104)%n,(j+77)%n);
  const edge=Math.min(1,i/11,j/11,(255-i)/11,(255-j)/11);
  // A shoulder instead of a clip, so a bright fold keeps its shape.
  tile[k+2]=255*edge*(1-Math.exp(-(soft[k/4]*9+field[k/4]*7)/230));
  tile[k+3]=255*rand()
 }
 return {n,cap:new Uint8Array(cap.buffer),grain:new Uint8Array(tile.buffer)}
}

// Transfer the baked bytes once. Keep the worker self-contained so the
// offline HTML needs no extra URL fetches or module loader.
async function prepareBowlMaps(){
 let worker,url;
 try{
  const source=`(${bakeBowlMaps})(${caustics},${softened}).then(m=>postMessage(m,[m.cap.buffer,m.grain.buffer]))`;
  url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
  worker=new Worker(url);
  return await new Promise((resolve,reject)=>{
   worker.onmessage=e=>resolve(e.data);
   worker.onerror=reject
  })
 }catch{
  return bakeBowlMaps(caustics,softened,()=>new Promise(resolve=>requestAnimationFrame(resolve)))
 }finally{
  worker?.terminate();
  if(url)URL.revokeObjectURL(url)
 }
}

function bowlShaders(g){
 const common=`
 uniform vec2 bounds;
 uniform vec4 camera;
 uniform float extent,clock,relief,night;
 uniform sampler2D flow,grain;
 uniform vec3 accent;
 uniform vec4 sphere[22],finish[22],pigment[22];
 uniform vec2 lightShift;
 // camera = scale, sin(tilt), cos(tilt), inverse distance
 vec2 project(vec3 p){
  float w=1.-dot(camera.yz,p.yz)*camera.w;
  return vec2(p.x,p.z*camera.y-p.y*camera.z)*camera.x/(bounds*w)+vec2(0.,camera.y*camera.w*bounds.y*.9);
 }
 vec2 plane(vec2 screen){
  screen.y-=camera.y*camera.w*bounds.y*.9;
  vec2 v=screen*bounds/camera.x;
  float y=-v.y/(camera.z-camera.y*camera.w*v.y);
  return vec2(v.x*(1.-camera.y*camera.w*y),y);
 }
 float sq(float x){return x*x;}
 vec2 tank(vec2 p){return .5+.5*p/bounds;}
 // Cubic B-spline in four bilinear taps. Its slope is continuous across
 // texels, so neither the light nor a normal taken from it shows the grid.
 vec4 cubic(sampler2D map,vec2 at){
  vec2 dim=vec2(textureSize(map,0)),x=at*dim-.5,f=fract(x),g=1.-f;
  x-=f;
  vec2 a=g*g*g/6.,d=f*f*f/6.,b=2./3.-f*f+.5*f*f*f,c=1.-a-b-d,s=a+b;
  vec4 q=vec4(x-.5+b/s,x+1.5+d/(c+d))/dim.xyxy;
  return mix(mix(texture(map,q.zw),texture(map,q.xw),s.x),
             mix(texture(map,q.zy),texture(map,q.xy),s.x),s.y);
 }
 vec4 fluid(vec2 p){
  vec2 dim=vec2(textureSize(flow,0));
  return cubic(flow,(tank(p)*(dim-2.)+1.)/dim);
 }
 // Wavelength from violet at zero to deep red at one.
 vec3 spectrum(float t){
  vec3 x=vec3(3.545,2.932,2.416)*(vec3(t)-vec3(.695,.492,.277));
  return clamp(1.-x*x-vec3(.023,.152,.526)*t,0.,1.);
 }
 float depthAt(vec2 p){
  float shelf=.55*sin(6.283*dot(p,vec2(.34,.19)))+.45*sin(6.283*(dot(p,vec2(.16,-.52))+.12));
  return .49-(.31+.17*abs(relief))*shelf*(relief<0.?-1.:1.);
 }
 float wall(vec2 p){
  vec2 d=abs(p)-bounds+.125;
  return length(max(d,0.))+min(max(d.x,d.y),0.)-.125;
 }
 // How strongly each finish answers ultraviolet, by its milky, clear and
 // amber relatives: ivory most, jade and glaze some, wood barely.
 float fluoresce(float kind){
  return kind==6.?.9:kind==5.?.5:kind==7.?.4:kind==9.?.3:kind<5.?.05:.12;
 }
 vec2 eddy(vec2 p){
  return texture(grain,p*.46+vec2(.016,-.011)*clock).rg-.5;
 }
 // Refraction bends each wavelength by a different amount, so a caustic
 // focuses three times along the spread. Where the folds agree it is white.
 vec3 caustic(vec2 p,vec2 spread){
  vec2 q=p*.49+.13*eddy(p),t=vec2(.018,.009)*clock;
  float b=texture(grain,q.yx*1.43-t).b;
  vec3 a=vec3(texture(grain,q+t-spread).b,texture(grain,q+t).b,texture(grain,q+t+spread).b);
  return .62*a+.47*b+1.65*a*b;
 }
 `;
 // Transport through the projected water plane. Express extinction per
 // world unit so changing the cascade spacing preserves optical depth.
 const medium=g.pass(common+`
 uniform int count,lightSize;
 uniform sampler2D irradiance;
 uniform vec2 priorShift;
 uniform float feedbackAge;
 void main(){
  vec2 p=(uv-.5)*extent+lightShift;
  float d=wall(p),cell=extent/float(lightSize);
  if(d>.05){color=vec4(0);return;}
  vec4 f=fluid(p);
  vec3 prism=caustic(p+.08*f.rg,vec2(.009,.006));
  float shallow=1.-depthAt(p),focus=prism.g;
  float shaft=exp(-sq((.62*p.x+.43*p.y+.21)*1.46));
  float veil=.32+.36*texture(grain,p*.38+clock*.009).r+.3*abs(f.b);
  float transmit=exp(-cell*veil);
  vec3 light=mix(vec3(.025,.17,.56),vec3(.015,.89,1.),shallow)+.32*accent*focus;
  light=mix(light,vec3(.032,.005,.25)+vec3(.01,.13,.63)*shallow,night);
  vec3 emission=light*(1.-transmit);
  // Submerged caustics and the illuminated lip supply the incoming
  // directions. The same sources reach the mist, water and wet coat.
  float beam=.5+.5*sin(3.8*p.y-2.4*p.x+1.);
  // Nothing here may be thinner than the grid can carry. Widen to a cell
  // and keep the energy, or a moving source blinks from texel to texel.
  float edge=inversesqrt(1./576.+1.44*cell*cell);
  float rim=exp(-sq(d*edge))*edge/24.*(1.2+39.*sq(sq(beam)));
  vec3 key=mix(vec3(.1,.68,1.),vec3(1.,.68,.29),smoothstep(.12,.9,-p.x-.7*p.y));
  key=mix(key,mix(vec3(.012,.22,1.),vec3(.72,.016,.96),beam),night);
  float pool=(.31+3.*shaft)*sq(shallow)+1.65*focus+.7*abs(f.b);
  vec3 blue=mix(vec3(.12,.94,1.),vec3(.012,.46,1.),night);
  float tr=exp(-cell*(pool+rim));
  vec3 hue=blue*mix(vec3(1),prism/max(.05,(prism.r+prism.g+prism.b)/3.),.8)+vec3(.5,0.,.35)*night*max(0.,prism.r-prism.g);
  emission=emission*tr+mix(hue,key,rim/max(.001,rim+pool))*(1.-tr);
  transmit*=tr;
  for(int i=0;i<22;i++){
   if(i>=count)break;
   vec2 delta=p-sphere[i].xy;
   float r=sphere[i].w,dist=dot(delta,delta);
   if(dist>sq(1.3*r+3.*cell))continue;
   float q=sqrt(dist)/r,soft=max(.1,1.3*cell/r);
   float cover=1.-smoothstep(.94-soft,.94+soft,q);
   float kind=finish[i].x;
   float extinction=kind==9.?1.6:kind==5.?5.:kind==6.?16.:68.;
   float passThrough=exp(-cover*cell*extinction);
   vec2 radial=delta/max(.001,sqrt(dist));
   float facing=max(0.,dot(radial,vec2(-.55,-.74)));
   // Read last solve just outside the surface. The gain stays below
   // unity and stale irradiance is disabled after a pause or resize.
   vec2 sampleAt=sphere[i].xy+radial*(r+1.9*cell);
   vec4 prior=texture(irradiance,.5+(sampleAt-priorShift-f.rg*feedbackAge)/extent);
   vec3 incoming=prior.rgb*(feedbackAge>0.?smoothstep(.25,.86,prior.a):0.);
   vec3 albedo=pigment[i].rgb;
   vec3 direct=mix(vec3(.91,.74,.55),vec3(.56,.07,.82),night)*facing*shaft;
   vec3 bounce=albedo*(direct*.65+.62*incoming);
   // Fluorescent finishes turn the violet they absorb into cyan. Cut stones
   // return what reaches them as a wheel of colours that turns with them.
   bounce+=fluoresce(kind)*night*(direct.b+incoming.b)*vec3(.0,.27,1.);
   if(kind==9.){
    float turn=atan(radial.y,radial.x)-finish[i].y;
    bounce+=spectrum(fract(turn*.9549))*(direct.b+.5*incoming.b+.08)*.34;
   }
   emission=mix(bounce,emission,passThrough);
   transmit*=passThrough;
   float ring=inversesqrt(1./81.+1.44*sq(cell/r));
   float wake=exp(-sq((q-1.08)*ring))*ring/9.*(.13+finish[i].z+.73*facing);
   float film=exp(-cell*wake*(pool+shaft)*4.);
   emission=mix(blue,emission,film);
   transmit*=film;
  }
  color=vec4(emission,transmit);
 }`);
 // Cache the angular integral once per light tick. The next medium
 // injection and both full-resolution draws share this one texel.
 const integrate=g.pass(`
 uniform sampler2D radiance;
 void main(){
  vec2 q=uv*.5;
  color=.25*(texture(radiance,q)+texture(radiance,q+vec2(.5,0.))+
             texture(radiance,q+vec2(0.,.5))+texture(radiance,q+.5));
 }`);
 const lighting=`
 uniform sampler2D radiance,irradiance;
 uniform float age;
 // Keep the whole cubic footprint inside one quadrant of the atlas.
 vec2 probe(vec2 p){
  vec2 inset=vec2(3)/vec2(textureSize(radiance,0));
  return clamp(.5+(p-lightShift)/extent,inset,1.-inset)*.5;
 }
 vec3 incident(vec2 p,vec2 n){
  vec2 q=probe(p);
  vec3 x=cubic(radiance,q+vec2(n.x<0.?.5:0.,0.)).rgb;
  vec3 y=cubic(radiance,q+vec2(n.y<0.?.5:0.,.5)).rgb;
  return mix(x,y,abs(n.y)/(abs(n.x)+abs(n.y)+.0001))*mix(vec3(.9),vec3(.5,.84,.96),night);
 }
 vec3 diffuse(vec2 p){
  return cubic(irradiance,.5+(p-lightShift)/extent).rgb*mix(vec3(.9),vec3(.42,.72,.86),night);
 }
 // Integrate two samples along the eye ray through the shallow fog.
 vec3 mist(vec3 base,vec2 p,float z,vec3 low){
  float height=max(0.,.43-z);
  vec2 slope=(vec2(0.,camera.y)-camera.w*p)/(camera.z-camera.w*z);
  vec2 q=p+height*.75*slope;
  vec2 drift=eddy(q*.71+clock*.014);
  float band=exp(-sq(1.83*(.57*p.x+.39*p.y+.26+drift.x*.53)));
  float tau=height*max(.04,.14+.99*band+.62*drift.x+.36*drift.y);
  vec3 high=diffuse(q+drift*.093);
  float tr=exp(-.5*tau);
  vec3 scatter=(high+tr*low)*mix(vec3(.93,1.,1.08),vec3(.86,.64,1.),night);
  scatter+=night*high.b*band*vec3(.31,.092,.23);
  return base*tr*tr+(1.-tr)*scatter;
 }
 // The palette is authored as displayed. Carry it into linear light, where
 // highlights, caustics and glints may exceed one.
 vec3 linear(vec3 c){return pow(max(c,0.),vec3(2.2));}
 float dust(vec2 p){
  vec2 q=p*17.+.57*eddy(p)+vec2(.05,.19)*clock;
  float k=textureLod(grain,(floor(q)+.5)/256.,0.).a;
  vec2 d=fract(q)-.5;
  return smoothstep(.74,1.,k)*exp(-dot(d,d)*128.)*(.5+.5*sin(k*840.+clock*1.6));
 }
 `;
 const quad=common+`
 out vec2 uv;
 flat out int bead;
 void main(){
  bead=gl_InstanceID;
  vec4 b=sphere[bead];
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  gl_Position=vec4(QUAD,0.,1.);
 }`;
 const contact=g.pass(common+`
 flat in int bead;
 void main(){
  vec2 v=uv*2.12;
  float d=length(v),w=finish[bead].z;
  float shade=1.-smoothstep(.55,1.77,length(v-vec2(.34,.44)));
  float rim=exp(-sq((d-1.012)*13.5));
  float ring=exp(-sq((d-1.09)*5.));
  color=vec4(shade,rim*(.68-.32*v.y),ring,w*(1.-smoothstep(1.,2.,d)));
 }`,quad.replace('QUAD','(b.xy+uv*b.w*2.12)/bounds'));

 const water=g.pass(common+lighting+`
 uniform sampler2D contacts;
 uniform vec2 resolution,jitter;
 layout(location=1) out vec4 motion;
 vec3 lip(vec2 p,float d){
  float t=d*24.;
  vec2 v=p/bounds;
  float grainy=texture(grain,p*3.).r;
  float glint=.55+.45*sin(5.*v.x+2.*v.y+grainy*.46);
  vec3 gold=mix(vec3(.33,.14,.09),vec3(1.,.82,.48),glint);
  float grainLine=sin(35.*t+grainy*2.+1.5*sin(9.*v.x+12.*v.y));
  float bevel=exp(-sq((t-.81)*1.32));
  vec3 wood=vec3(.32,.125,.063)*(.51+grainy*.73+.18*grainLine);
  wood=mix(wood,vec3(.127,.021,.113)*(.74+.23*grainLine+grainy),night);
  vec3 sheen=mix(gold,vec3(.38,.14,.57),night);
  vec3 finishLight=sheen*(.26*exp(-sq((t-.73)*3.))+.46*exp(-sq((t-.95)*16.))
                    +.17*exp(-sq((t-.37)*21.)));
  vec3 gleam=mix(vec3(.04,.23,.33),vec3(.18,.024,.63),night);
  return wood*bevel+finishLight+gleam*exp(-sq(t*4.))+vec3(.009,.004,.026);
 }
 void main(){
  vec2 p=plane((uv+jitter/resolution)*2.-1.);
  float d=wall(p);
  motion=vec4(0);
  if(d>0.){color=vec4(linear(lip(p,d)),1.);return;}
  vec4 wet=texture(contacts,tank(p));
  vec4 f=fluid(p);
  vec2 dh=vec2(dFdx(f.b),-dFdy(f.b))/max(fwidth(p),vec2(.0001));
  vec2 tilt=clamp(.012*dh+.1*f.rg,vec2(-.3),vec2(.3));
  vec2 ripple=eddy(p*1.7+tilt*.18);
  vec2 bend=tilt+.16*ripple+.03*wet.b;
  vec2 q=p+bend*.24;
  float depth=depthAt(q);
  vec3 prism=caustic(q+.26*bend+.09*f.rg,.005+.035*bend);
  float focus=dot(prism,vec3(1./3.));
  // Colour is what the three focal sheets disagree on.
  vec3 fringe=prism-focus;
  float shaft=exp(-sq((.62*p.x+.43*p.y+.21+eddy(p).x*.31)*1.46));
  float sun=.32+.68*shaft;
  float light=clamp(1.-depth+.23*eddy(q).x,0.,1.);
  vec3 pool=mix(vec3(.015,.042,.223),vec3(.0,.36,.83),smoothstep(.0,.77,light));
  pool=mix(pool,vec3(.034,.94,.96),light*light*.93);
  pool*=.62+.43*sun;
  pool+=focus*(.17+.56*light)*sun*vec3(.36,.93,.83);
  pool+=.13*accent*(.3+shaft);
  vec3 indigo=mix(vec3(.012,.003,.113),vec3(.014,.034,.83),light);
  indigo+=vec3(.056,.015,.53)*focus*(.39+.87*light);
  indigo+=vec3(.0,.3,.54)*sq(shaft)*light;
  indigo+=vec3(.14,.008,.19)*(1.-shaft)*light;
  pool=mix(pool,indigo*(.41+.42*shaft+.17*light),night);
  pool*=1.-.49*exp(d*11.);
  vec2 lookup=p-f.rg*age*.81;
  vec3 bounce=diffuse(lookup);
  vec3 eye=normalize(vec3(-p*camera.w+vec2(0.,camera.y),camera.z));
  vec3 normal=normalize(vec3(-bend,1.));
  vec3 reflection=incident(lookup+bend*.19,reflect(-eye,normal).xy);
  float slope=length(bend);
  pool*=.66*(1.-night*.31*(1.-shaft));
  pool+=bounce*(.31+.24*focus)+reflection*(.14+.78*slope);
  pool*=1.-.69*wet.r-.19*wet.b;
  float line=exp(-sq((d+.018+.006*ripple.y)*127.));
  float glint=clamp(.41+.97*ripple.y+.26*f.b,0.,1.);
  float crest=pow(clamp(.35+dot(bend,vec2(2.,2.))+.19*f.b,0.,1.),5.);
  pool+=vec3(.38,.86,1.)*(line*.14+.18*wet.a*focus+crest*.91);
  pool+=(reflection+.64*bounce)*(wet.g*(.28+1.65*glint)+wet.b*(.16+focus)+.24*exp(d*29.));
  pool+=wet.g*sq(glint)*reflection.b*vec3(.38,.61,.68);
  pool=mist(pool,p,.012*f.b,bounce);
  pool+=dust(p+f.rg*.025)*(.25+.54*light)*vec3(.65,.95,1.);
  vec3 lit=linear(pool);
  // Focused light is the scene's brightest water. Take its strength from
  // the solved field, so a caustic dims in a shadow and warms by the rim.
  float power=dot(bounce,vec3(.2,.3,.5));
  float sheet=smoothstep(.2,2.1,focus);
  lit+=max(vec3(0),focus*vec3(.05,.24,.6)+3.4*fringe)*sq(sheet)*(.06+1.5*power)*sun*(1.-.8*wet.r)*mix(.6,1.,night);
  // Ultraviolet: violet leaks from the lamp and everything alive answers cyan.
  float uvLight=night*(.35+.65*shaft)*bounce.b;
  lit+=uvLight*(vec3(.1,0.,.5)*.22+vec3(0.,.27,1.)*(.5*sq(wet.g)+.16*sq(wet.b)));
  color=vec4(lit,1.);
 }`);
 // Rainbows under the cut stones. Each facet throws one beam, spread along
 // its own direction from red near the stone to violet far from it.
 const rainbow=g.pass(common+lighting+`
 flat in int bead;
 uniform vec2 resolution,jitter;
 layout(location=1) out vec4 motion;
 void main(){
  motion=vec4(0);
  vec4 b=sphere[bead];
  vec2 p=plane((gl_FragCoord.xy+jitter)/resolution*2.-1.),v=(p-b.xy)/b.w;
  float far=length(v),d=wall(p);
  if(d>0.||far>3.6){color=vec4(0);return;}
  vec2 away=vec2(.6,.8);
  float down=dot(v,away)/max(far,.01),az=atan(v.y,v.x);
  vec3 sum=vec3(0);
  for(int i=0;i<7;i++){
   float k=float(i),turn=finish[bead].y*(i%2==0?1.:-.6)+k*.8976;
   float off=mod(az-turn+3.14159,6.28318)-3.14159;
   float start=.95+.28*sin(k*2.4+finish[bead].y),span=1.05+.4*sin(k*1.7);
   float t=(far-start)/span;
   float beam=exp(-sq(off*(3.6+1.3*sin(k*3.1))))*smoothstep(0.,.16,t)*(1.-smoothstep(.62,1.,t));
   sum+=spectrum(1.-t)*beam;
  }
  vec2 ripple=eddy(p*1.7);
  float weave=.55+1.5*caustic(p+.05*ripple,vec2(0)).g;
  float seat=smoothstep(.0,.9,.62+down);
  vec3 light=diffuse(b.xy+away*b.w*1.3);
  color=vec4(sum*weave*seat*(.12+dot(light,vec3(.3,.3,.6)))*(.5+4.*b.w)*exp(-.36*far)*1.5,0.);
 }`,quad.replace('QUAD','finish[bead].x==9.?project(vec3(b.xy+uv*b.w*3.6,0.)):vec2(2)'));
 // Analytic spheres on instanced bounds. Intersect the actual perspective
 // ray, so normals, the moving waterline, depth and picking all agree.
 const beads=g.pass(common+lighting+`
 flat in int bead;
 uniform sampler2D cap;
 uniform vec2 resolution,jitter;
 uniform vec4 prior[22];
 layout(location=1) out vec4 motion;
 void main(){
  vec4 b=sphere[bead],style=finish[bead];
  int kind=int(style.x);
  vec2 p=plane((gl_FragCoord.xy+jitter)/resolution*2.-1.);
  vec3 eye=vec3(0.,camera.yz)/camera.w;
  vec3 dir=normalize(vec3(p,0.)-eye);
  vec3 offset=(vec3(p,0.)-b.xyz)/b.w;
  vec3 foot=offset-dot(offset,dir)*dir;
  float dist=dot(foot,foot);
  if(dist>1.)discard;
  float facing=sqrt(1.-dist);
  vec3 n=foot-facing*dir;
  vec3 pos=b.xyz+n*b.w;
  gl_FragDepth=.5-.35*(dot(pos.yz,camera.yz)/max(bounds.x,bounds.y));
  float angle=style.y;
  // Where this point of the wood was one frame ago, turn included.
  float turned=prior[bead].w-angle,cs=cos(turned),sn=sin(turned);
  vec3 before=vec3(cs*n.x-sn*n.y,sn*n.x+cs*n.y,n.z);
  motion.rg=.5*(project(pos)-project(prior[bead].xyz+before*b.w));
  vec3 local=vec3(mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*n.xy,n.z);
  vec2 st=local.xy*.38+local.z*vec2(.14,-.22)+float(bead)*.315;
  vec4 fleck=texture(grain,st,-.6);
  float glint=0.;
  vec3 fire=vec3(0);
  vec3 base=pigment[bead].rgb;
  vec2 norm=vec2(n.x,dot(n.yz,vec2(camera.z,-camera.y)));
  float polish=pigment[bead].a;
  if(kind<5){
   float ring=length(local.xy+vec2(.43,-.35)+.17*fleck.rg);
   float vein=kind==3?ring:local.y+.23*local.z+.31*fleck.r+.12*sin(3.*local.x);
   float phase=vein*(kind==3?47.:38.)+fleck.g*7.+2.*sin(13.*vein+fleck.r*5.);
   float line=sin(phase)*(.64+.36*sin(phase*.62));
   float thin=smoothstep(.82,.98,line);
   base*=.61+.48*fleck.r+.17*line+.08*thin+.17*fleck.a+.055*sin(phase*3.);
   base+=vec3(.073,.04,.016)*thin;
   norm+=.006*line;
  }else if(kind==5||kind==6){
   float marble=sin(6.*local.x+fleck.r*12.+fleck.g*7.);
   base*=.75+.27*fleck.r+.074*marble;
   base+=vec3(.14,.18,.12)*smoothstep(.89,1.,marble)*fleck.g;
   base+=vec3(.23,.32,.19)*pow(1.-facing,1.2);
  }else if(kind==7){
   float band=abs(local.x+.22*local.z);
   base=mix(base,vec3(.94,.79,.46),1.-smoothstep(.009,.028,abs(band-.53)));
  }else if(kind==8){
   base+=vec3(.07,.04,.066)*sin(11.*local.y+fleck.r*8.);
  }else if(kind==9){
   float az=atan(local.y,local.x),r=length(local.xy);
   float section=floor(az*1.91+.5);
   float edge=cos(az-section*.5236)*r;
   float facet=step(.49,edge)+step(.82,edge);
   float turn=angle+section*.5236+.22*facet;
   vec2 face=vec2(cos(turn),sin(turn));
   norm=mix(norm,face*(.23+.31*facet),.68);
   // Diamond splits light widely. Read the field along three exits.
   vec2 side=vec2(-face.y,face.x)*.42,at=b.xy+face*b.w*1.54;
   vec3 glass=vec3(incident(at-side*b.w,face-side).r,incident(at,face).g,incident(at+side*b.w,face+side).b);
   float flash=.5+.5*cos(section*6.91+facet*3.+4.*dot(b.xy,vec2(3.,2.))+angle*2.);
   base=base*.61+glass*.57+vec3(.11,.26,.3)*(.54+.46*cos(section*6.91+facet*3.));
   float seam=exp(-sq(95.*(edge-.82)))+.5*exp(-sq(70.*(edge-.49)));
   base+=vec3(.37,.65,.74)*seam;
   base*=.42;
   fire=spectrum(fract(section*.31+facet*.37+.9*dot(local.xy,face)+angle*.6))*
        pow(flash,6.)*(.25+2.2*dot(glass,vec3(.33)))*smoothstep(1.,.86,r);
   glint=pow(flash,40.)*exp(-sq(9.*(r-.5-.2*facet)))*smoothstep(.985,1.,cos(7.*(az-section*.5236)));
  }else{
   float band=abs(local.y+.23*local.z);
   float lathe=sin(130.*band);
   base*=.84+.21*fleck.g+.05*lathe;
   base+=vec3(.24,.28,.32)*smoothstep(.67,.78,band);
   vec3 pole=style.w<0.?vec3(.11,.79,.96):vec3(1.,.55,.21);
   base=mix(base,pole,1.-smoothstep(.018,.036,abs(band-.61)));
  }
  // A fixed area light seen from the local viewing direction.
  vec4 light=texture(cap,.5+.496*norm+.092*b.xy/bounds*facing);
  float z=pos.z-.012*fluid(pos.xy).b;
  float edge=length(n.xy);
  // As the normal turns towards the eye the footprint moves onto
  // the bead. Avoid stretching a single rim sample to its centre.
  vec2 sampleAt=b.xy+n.xy*b.w*(1.66-.46*edge);
  vec3 bounced=diffuse(sampleAt);
  vec2 mirror=reflect(dir,n).xy;
  vec3 reflected=mix(bounced,incident(sampleAt,mirror),smoothstep(.08,.62,edge)*polish);
  float fresnel=.035+.965*pow(1.-facing,5.);
  float keyField=exp(-sq(.84*b.x+.58*b.y+.29));
  vec3 tint=mix(vec3(1.06,1.,.94),vec3(.66,.15,1.22),night);
  vec3 key=mix(vec3(1.,.9,.77),vec3(.79,.14,1.),night);
  float direct=mix(.9+.29*keyField,.31+.63*keyField,night);
  vec3 skin=base*tint*(.11+light.r)*direct+night*vec3(.06,.007,.31)*sq(light.r)*direct;
  skin+=base*bounced*(.19+.54*edge);
  skin+=reflected*(.035+.48*polish*edge*edge+fresnel*.91);
  skin+=light.a*(.19+.53*polish)*(reflected+.26*vec3(.21,.53,1.));
  skin+=key*light.b*(.12+.26*polish)*direct;
  skin+=light.g*(.54+.65*light.g)*mix(vec3(1.,.98,.89),vec3(.93,.73,1.),night)*direct*(.83+.5*polish+.16*style.z);
  if(kind==5||kind==9)skin+=bounced*base*.42;
  if(kind==10)skin+=smoothstep(.49,.71,base.g)*vec3(.012,.3,.42)*night;
  // A shallow bevel around the bore in turned wood. Its axis follows
  // the grain so the drilled opening rotates with the floating piece.
  if(kind<5&&bead%3!=1){
   vec3 axis=normalize(vec3(.29+.18*sin(float(bead)*4.),.2*cos(float(bead)),1.));
   float bore=length(cross(local,axis));
   float hole=1.-smoothstep(.126,.17,bore);
   vec3 interior=base*vec3(.19,.095,.077)+.067*bounced;
   skin=mix(skin,interior,hole);
   skin+=vec3(.48,.32,.23)*exp(-sq((bore-.175)*34.))*(.56+.4*n.x)*(1.-night*.63);
  }
  float surfaceZ=z-.075*b.w-.002*sin(14.*n.x+clock);
  float sub=1.-smoothstep(-.028,.014,surfaceZ);
  skin=mix(skin,mix(vec3(.015,.37,.58),vec3(.032,.069,.76),night)+reflected*.49,sub*.74);
  skin*=1.-.23*exp(-sq((surfaceZ-.008)*105.));
  skin+=vec3(.53,.92,.96)*exp(-sq(surfaceZ/max(.004,fwidth(surfaceZ))))*(.47+.29*sin(7.*n.x));
  skin=mist(skin,pos.xy,max(0.,pos.z),bounced);
  vec3 lit=linear(skin);
  // Highlights keep their true height above the diffuse body.
  lit+=key*direct*(sq(light.g)*(2.6+5.*style.z)*(.3+polish)+sq(light.b)*.12);
  lit+=(fire*1.6+glint*vec3(14.,15.,18.))*mix(.8,1.,night);
  // Lacquer and glaze hold a film that turns through the spectrum towards
  // the rim. Wood keeps a trace of it, like oil on water.
  float film=kind==7||kind==8?1.:kind==10?.7:kind<5?.12:.35;
  float fade=1.-facing;
  lit+=film*spectrum(fract(.15+1.5*fade+.22*norm.x+.13*fleck.g))*pow(fade,1.6)*(1.-.55*fade)*dot(reflected+bounced,vec3(.16));
  float uvLight=night*(.25*keyField+dot(bounced,vec3(.1,.2,.7)));
  lit+=uvLight*(fluoresce(style.x)*vec3(0.,.27,1.)*(.35+.65*fleck.r)*(.1+.5*fade)+vec3(.1,0.,.5)*.3*pow(fade,2.));
  float cover=smoothstep(0.,max(fwidth(dist),.001),1.-dist);
  color=vec4(lit,cover);
  motion.a=cover;
 }`,quad.replace('QUAD','project(b.xyz)+uv*b.w*camera.x*1.12/(bounds*(1.-dot(camera.yz,b.yz)*camera.w))'));
 return {water,rainbow,beads,contact,medium,integrate}
}
