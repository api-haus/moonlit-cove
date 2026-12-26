// The most pieces the bowl holds. It fixes the width of the piece texture.
const crowd=96;
// Blur the scalar light field once. Separating the two five-tap passes
// keeps both the cached texture and the per-frame composite small.
function softened(field,n){
 const across=new Float32Array(field.length),out=new Float32Array(field.length);
 const weight=[1,4,6,4,1];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  let total=0;
  for(let d=-2;d<=2;d++)total+=weight[d+2]*field[y*n+Math.max(0,Math.min(n-1,x+d))];
  across[y*n+x]=total/16;
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  let total=0;
  for(let d=-2;d<=2;d++)total+=weight[d+2]*across[Math.max(0,Math.min(n-1,y+d))*n+x];
  out[y*n+x]=total/16;
 }
 return out
}
// Project light through a field of overlapping waves once. A folded
// projection concentrates many samples in the same bright, curved line.
function caustics(n,offset){
 const field=new Float32Array(n*n),wave=new Float32Array(1024);
 for(let i=0;i<1024;i++)wave[i]=Math.sin(i*Math.PI/512);
 const put=(i,w)=>{field[i]+=w};
 for(let j=0;j<2*n;j++)for(let i=0;i<2*n;i++){
  const a=wave[(i*11+j*5+offset)&1023],b=wave[(i*3-j*15-offset)&1023];
  const d=wave[(i*19-j*11+322+offset*2)&1023],e=wave[(i*7+j*24+56-offset)&1023];
  const x=i*.5+7*a+1.45*b+3.8*d+e,y=j*.5+3*a-7*b-2*d+3.6*e;
  if(x<0||y<0||x>=n-1||y>=n-1)continue;
  const k=(y|0)*n+(x|0),u=x%1,v=y%1;
  put(k,(1-u)*(1-v));put(k+1,u*(1-v));put(k+n,(1-u)*v);put(k+n+1,u*v)
 }
 return field
}
// One tile of value noise in two channels, a caustic net and white noise.
async function bakeBowlMaps(caustics,softened,yieldFrame){
 const n=256,tile=new Uint8ClampedArray(n*n*4);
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
  const k=(j*n+i)*4;
  tile[k]=255*cloud(i,j);tile[k+1]=255*cloud((i+104)%n,(j+77)%n);
  const edge=Math.min(1,i/11,j/11,(255-i)/11,(255-j)/11);
  // A shoulder instead of a clip, so a bright fold keeps its shape.
  tile[k+2]=255*edge*(1-Math.exp(-(soft[k/4]*9+field[k/4]*7)/230));
  tile[k+3]=255*rand()
 }
 return {n,grain:new Uint8Array(tile.buffer)}
}

// Transfer the baked bytes once. Keep the worker self-contained so the
// offline HTML needs no extra URL fetches or module loader.
async function prepareBowlMaps(){
 let worker,url;
 try{
  const source=`(${bakeBowlMaps})(${caustics},${softened}).then(m=>postMessage(m,[m.grain.buffer]))`;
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

// Texels across one unrolled piece, for the shape of its marks and their dye.
const gelSide=160,dyeSide=48;
function bowlShaders(g){
 const common=`
 uniform vec2 bounds;
 uniform vec4 camera;
 uniform float laid1;
 uniform float extent,clock,relief,night,seed,ultra,zoom;
 // The sun or the moon: where it stands, the drift of its rays per unit of
 // depth once the surface has bent them, the sides of its window, its colour.
 // skylight is the share of the open sky's own light, near nothing in the dark.
 uniform vec3 SUN,RIGHT,UP,lampHue;
 uniform vec2 SLANT;
 uniform float skylight,beam;
 uniform vec2 dial;
 uniform sampler2D swirl,grain,cells,ground;
 uniform vec3 accent;
 // One column per piece: where it is, its finish, its colour, how it is
 // turned, and its eight nearest neighbours.
 uniform sampler2D pieces;
 vec4 sphere(int i){return texelFetch(pieces,ivec2(i,0),0);}
 // Drawn out toward what it takes in, or pressed flat by the walls, as full as before.
 vec3 pulled(int i,vec3 p){
  vec4 t=texelFetch(pieces,ivec2(i,33),0);
  vec3 o=p-sphere(i).xyz;
  return p+1.45*vec3(mat2(t.xyyz)*o.xy,0.)-.45*(t.x+t.z)*o;
 }
 vec4 finish(int i){return texelFetch(pieces,ivec2(i,1),0);}
 vec4 pigment(int i){return texelFetch(pieces,ivec2(i,2),0);}
 // How wide a piece is where it stands in the water, against its ball.
 float girth(float kind){return kind>16.5?float[10](.92,.74,.62,.5,.6,.6,.7,.86,1.,.8)[int(kind-16.5)]:1.;}
 // Half the side of the ice round a piece, in radii of what it holds.
 float iced(int i){return max(0.,-texelFetch(pieces,ivec2(i,26),0).w);}
 float iceHalf(int i){float ice=iced(i);return step(.001,ice)*(.5+.3*pow(ice,.7))/(1.-.24*ice);}
 // What a block of ice is like, from its piece's own number.
 float iceChance(float own,float k){return fract(sin(own*12.9898+k*78.233)*43758.5453);}
 vec3 iceHue(float own){
  float k=iceChance(own,23.)*7.;
  return k<2.?vec3(.08,.62,.95):k<3.?vec3(.0,.78,.72):k<4.?vec3(.25,.9,.45):k<5.?vec3(1.,.3,.55):k<6.?vec3(1.,.55,.08):vec3(.5,.25,1.);
 }
 // Its own number, for grain and marks; the mark and dye asked for, below
 // zero for whatever it was born with; and how strongly it glows.
 vec4 look(int i){return texelFetch(pieces,ivec2(i,12),0);}
 // A colour laid over the finish. Nothing where alpha is zero.
 vec4 paint(int i){return texelFetch(pieces,ivec2(i,13),0);}
 uniform sampler2D flags;
 // Which colours a piece wears, how, and whether it stands up. See schemes.
 vec4 liveryOf(int i){return texelFetch(pieces,ivec2(i,29),0);}
 // Whether its colours are those of its flag. One that came with a merge is only on a part.
 bool waves(vec4 its){return its.x>=0.&&its.y<2.5&&fract(its.w)<.6;}
 vec3 banner(float which,vec2 q,float lod){
  q=clamp(q,0.,1.)*vec2(${flagWide-2*flagEdge}.,${flagTall-2*flagEdge}.)+${flagEdge}.+vec2(mod(which,5.),floor(which/5.))*vec2(${flagWide}.,${flagTall}.);
  return pow(textureLod(flags,q/vec2(textureSize(flags,0)),min(lod,2.7)).rgb,vec3(2.2));
 }
 // Where in the flag the spot L lies, on a ball of radius one with y up, when
 // it is worn blended, striped or swirled.
 vec2 draped(float way,vec3 L,float own){
  vec2 fold=texture(grain,L.xy*.19+L.z*.11+own*.37).rg-.5;
  return way<1.?vec2(.72,.5-.5*L.y+.16*fold.r):way<2.?vec2(.5+.5*L.x,.5-.52*L.y+.05*fold.r):
   vec2(.72,abs(fract(atan(L.y,L.x)*.3183+.9*length(L.xy)+.22*fold.r)*2.-1.));
 }
 // What is laid over a piece. See packLayers.
 uniform sampler2D layers;
 vec3 inkOf(float v){return pow(vec3(floor(v/65536.),mod(floor(v/256.),256.),mod(v,256.))/255.,vec3(2.2))*.95+.012;}
 // The colour piece i shows towards m, a way in the room: what it throws on
 // the water and on its neighbours. Stripe by stripe if it wears any.
 vec3 flown(int i,vec4 its,vec3 m){
  if(!waves(its))return texelFetch(pieces,ivec2(i,14),0).rgb;
  vec3 L=vec3(m.x,-m.y,m.z);
  if(its.z<.5){vec4 q=texelFetch(pieces,ivec2(i,3),0);q.xyz=-q.xyz;L=m+2.*cross(q.xyz,cross(q.xyz,m)+q.w*m);}
  return banner(its.x,draped(its.y,L,look(i).x),2.7);
 }
 vec3 thrown(int i,vec3 m){
  vec4 its=liveryOf(i),over=its.w>0.?texelFetch(layers,ivec2(i,${2*mostLayers}),0):vec4(0);
  return mix(flown(i,its,m),over.rgb,over.a);
 }
 // Turn the hue of everything the water colours. dial = cos, sin.
 vec3 tone(vec3 c){
  return max(c*dial.x+cross(vec3(.57735),c)*dial.y+dot(c,vec3(1./3.))*(1.-dial.x),0.);
 }
 // camera = scale, sin(tilt), cos(tilt), inverse distance
 vec2 project(vec3 p){
  float w=1.-dot(camera.yz,p.yz)*camera.w;
  return vec2(p.x,p.z*camera.y-p.y*camera.z)*camera.x/(bounds*w)+vec2(0.,camera.y*camera.w*bounds.y*.9);
 }
 // Eye to ground: how far a point moves, on the ground below it, for each unit
 // it stands up. What is tall is seen from closer by than the pool is.
 vec2 steep(vec2 p){return (p*3.-vec2(0.,min(camera.y/camera.w,2.9*bounds.y)))*camera.w/camera.z;}
 // The shore is laid for one camera and may be seen by the next.
 vec2 ashore(vec2 at){float off=.5+.45*camera.y*camera.w*bounds.y;vec2 mid=vec2(.5,off);return mid+(at-mid)/laid1;}
 vec2 plane(vec2 screen){
  screen.y-=camera.y*camera.w*bounds.y*.9;
  vec2 v=screen*bounds/camera.x;
  float y=-v.y/(camera.z-camera.y*camera.w*v.y);
  return vec2(v.x*(1.-camera.y*camera.w*y),y);
 }
 float sq(float x){return x*x;}
 vec3 linear(vec3 c){return pow(max(c,0.),vec3(2.2));}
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
 // The mean of four taps at the corners of this box is a quadratic B-spline,
 // and small pictures grow through it without showing their texels. Two
 // opposite corners are close enough for the cards.
 vec4 tent(vec2 at,vec2 n){
  vec2 f=fract(at*n),c=(f*(f-1.)+.5)/n;
  return vec4(at-c,at+c);
 }
 // The colour in the water at p, and how much of the water it takes up.
 uniform sampler2D stain;
 uniform float bath;
 vec4 stained(vec2 p){
  if(bath<=0.)return vec4(0);
  vec4 s=cubic(stain,.5+p/(5.*bounds));
  return vec4(s.rgb/max(s.a,.001),1.-exp(-s.a));
 }
 // The solved water, already smoothed to three times its grid.
 vec4 fluid(vec2 p){return textureLod(swirl,tank(p),0.);}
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
 vec3 lamp(){return lampHue;}
 vec3 absorb(){return mix(vec3(1.9,.62,.3),vec3(2.3,1.25,.42),night);}
 // Relief on the bed, shallower towards the fence.
 float basin(vec2 p){
  float lift=clamp(1.+wall(p)/.42,0.,1.);
  return (.3+.62*depthAt(p))*sqrt(1.-.8*lift*lift);
 }
 // The same, drawn once: slope of the bed, then its depth.
 vec3 bed(vec2 p){return textureLod(ground,.5+.48*p/bounds,0.).xyz;}
 // Follow a ray from the surface down to the bed.
 vec3 descend(vec2 p,vec2 slope){
  float z=bed(p).z;
  z=bed(p+slope*z).z;
  return vec3(p+slope*z,z);
 }
 vec2 viewSlope(vec2 p,vec2 tilt){
  vec3 dir=normalize(vec3(p,0.)-vec3(0.,camera.yz)/camera.w);
  dir=refract(dir,normalize(vec3(-tilt,1.)),.752);
  return dir.xy/-dir.z;
 }
 // How strongly each finish answers ultraviolet, by its milky, clear and
 // amber relatives: ivory most, jade and glaze some, wood barely.
 float fluoresce(float kind){
  return kind==6.?.9:kind==5.?.5:kind==7.?.4:kind==9.?.3:kind<5.?.05:.12;
 }
 float chance(float n){return fract(sin(n*12.9898+seed*.731)*43758.5453);}
 // Fluorescent dyes: green, orange, magenta, cyan and lemon.
 vec3 dye(float h){
  return h<.34?vec3(.06,1.,.2):h<.52?vec3(1.,.3,.01):h<.6?vec3(1.,.05,.42):h<.82?vec3(.02,.8,1.):vec3(.8,1.,.04);
 }
 // 1 when marks are painted on a piece, 2 when they are cut in. See marksOf.
 float painted(int i){return finish(i).x==9.?0.:texelFetch(pieces,ivec2(i,14),0).a;}
 // Discs of uneven size at uneven places, from a tile drawn once.
 float bubble(vec2 q){return texture(cells,q/32.).r;}
 // How high the lagoon stands over its mean, a wave of that height on it.
 float tide(vec2 p,float wave){return .011*sin(clock*.6+dot(p,vec2(2.3,-1.7)))+.005*sin(clock*1.07+5.*p.x-3.*p.y)+.012*(wave-.5);}
 float grown(float a,float b){return smoothstep(a,b,zoom);}
 // Soft noise that keeps its true size while the picture widens.
 vec4 strata(vec2 p){
  float whole=floor(zoom),part=zoom-whole,all=0.;vec4 sum=vec4(0);
  for(int m=0;m<4;m++){
   float k=float(m),w=exp2(-.8*(k+part))*(m==0?part:m==3?1.-part:1.);
   sum+=w*texture(grain,p*.11*exp2(part+k)+(whole-k)*vec2(.7549,.5698));all+=w;
  }
  return sum/all;
 }
 // How much cloud hangs over a place.
 float cloudy(vec2 p){
  float edge=mix(.7,.485,grown(6.,12.));
  return smoothstep(edge,edge+.17,strata(p+.012*clock*vec2(1.,-.6)).r)*grown(6.,9.);
 }
 vec2 eddy(vec2 p){
  return texture(grain,p*.46+vec2(.016,-.011)*clock).rg-.5;
 }
 // Wind waves: each train drags the next, so crests pinch and troughs stay
 // round. Height in z, about zero. The slope is exact, never sampled.
 vec3 waves(vec2 p){
  vec2 q=p+.22*eddy(p*.8),slope=vec2(0);
  float rate=5.2,size=1.,sum=0.,height=0.,turn=.6;
  for(int i=0;i<9;i++){
   vec2 way=vec2(sin(turn),cos(turn));
   float x=dot(way,q)*rate+clock*(.5+.21*sqrt(rate))+turn*3.;
   float crest=exp(sin(x)-1.),steep=crest*cos(x);
   q-=way*steep*size*.3/rate;
   height+=crest*size;slope+=way*steep*size*rate;
   sum+=size;size*=.76;rate*=1.27;turn+=2.399;
  }
  return vec3(slope*.115,height-.47*sum)/sum;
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
 const ground=g.pass(common+`
 void main(){
  vec2 p=(uv-.5)*bounds/.48;
  const float e=.012;
  color=vec4(vec2(basin(p+vec2(e,0.))-basin(p-vec2(e,0.)),basin(p+vec2(0.,e))-basin(p-vec2(0.,e)))/(2.*e),basin(p),1.);
 }`);
 const cells=g.pass(`
 uniform sampler2D grain;
 void main(){
  vec2 q=uv*32.,cell=floor(q);
  vec4 h=textureLod(grain,(cell+.5)/256.,0.),j=textureLod(grain,(cell+vec2(91.5,37.5))/256.,0.);
  float size=.06+.4*h.a*h.a+.04*j.a;
  color=vec4(smoothstep(size,size*.55,length(fract(q)-.5-(vec2(h.a,j.a)-.5)*(.9-2.*size))));
 }`);
 // The map of wear, with the slope worked out beside the height.
 const wear=g.pass(`
 uniform sampler2D scan;
 void main(){
  float h=texture(scan,uv).r;
  color=vec4(h,.50196+vec2(texture(scan,uv+vec2(.003,0.)).r,texture(scan,uv+vec2(0.,.003)).r)-h,1.);
 }`);
 // One tile of glitter: which way each flake tilts, its hue, and where it is.
 // Tilted ones look narrow. Some cells hold a bubble, a ring that faces outward.
 const flakes=g.pass(`
 uniform sampler2D grain;
 vec4 roll(vec2 cell,vec2 at){return vec4(textureLod(grain,(cell+at+.5)/256.,0.).a,textureLod(grain,(cell+at+vec2(17.5,53.5))/256.,0.).a,
  textureLod(grain,(cell+at+vec2(71.5,29.5))/256.,0.).a,textureLod(grain,(cell+at+vec2(113.5,87.5))/256.,0.).a);}
 void main(){
  vec2 q=uv*16.,cell=floor(q);
  vec4 a=roll(cell,vec2(0.)),h=roll(cell,vec2(130.,60.));
  float size=.1+.24*a.z*a.z,turn=6.2832*h.y;
  vec2 way=vec2(cos(turn),sin(turn)),v=q-cell-size-(1.-2.*size)*a.xy,tilt=way*(.15+.75*a.w);
  vec2 w=abs(vec2(dot(v,way)/(1.-.6*a.w*a.w),dot(v,vec2(-way.y,way.x))));
  float edge=h.w<.55?max(w.x*.866+w.y*.5,w.y):(w.x+w.y)*.8,cover=smoothstep(size*.8+.02,size*.8-.02,edge);
  if(h.x<.1){
   float r=length(v)/size;
   tilt=.9*v/size;cover=smoothstep(.95,.85,r)*smoothstep(.55,.85,r);
  }
  color=vec4(vec3(.5+.5*tilt,h.z)*cover,cover);
 }`);
 // One tile of foam, as the depth of water it takes to drown each spot.
 // Bubbles of uneven size lean on each other, so their films curve and no two
 // are spaced alike. They thicken where the noise gathers them.
 const foam=g.pass(`
 uniform sampler2D grain;
 float roll(ivec2 c,int n,int k){return texelFetch(grain,((c%n+n)%n+ivec2(k*37,k*91))&255,0).a;}
 float slope(ivec2 c,vec2 f,int n,int k){float a=6.2832*roll(c,n,k);return dot(vec2(cos(a),sin(a)),f);}
 // Gradient noise that repeats after n cells.
 float noise(vec2 p,int n,int k){
  p*=float(n);
  ivec2 c=ivec2(floor(p));
  vec2 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);const ivec2 e=ivec2(0,1);
  return 1.4*mix(mix(slope(c,f,n,k),slope(c+e.yx,f-vec2(1,0),n,k),u.x),mix(slope(c+e.xy,f-vec2(0,1),n,k),slope(c+e.yy,f-1.,n,k),u.x),u.y);
 }
 // How far a spot is from the film between the two bubbles nearest to it.
 float film(vec2 p,int n,int k){
  p*=float(n);
  ivec2 c=ivec2(floor(p));
  float one=9.,two=9.;
  for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){
   ivec2 at=c+ivec2(x,y);
   float d=length(vec2(at)+vec2(roll(at,n,k),roll(at,n,k+1))-p)-.55*roll(at,n,k+2);
   if(d<one){two=one;one=d;}else two=min(two,d);
  }
  return two-one;
 }
 void main(){
  vec2 p=uv+.035*vec2(noise(uv,5,1),noise(uv,5,2))+.012*vec2(noise(uv,14,3),noise(uv,14,4));
  float heap=noise(p,5,5)+.6*noise(p,11,6)+.4*noise(p,23,7)+.25*noise(p,51,8);
  float films=1.-smoothstep(0.,.42,film(p,41,9)),fizz=1.-smoothstep(0.,.5,film(p,103,12));
  color=vec4(.42+.3*heap+.26*films+.14*fizz);
 }`);
 // One tile of suds seen from above: balls of two sizes, sunk into each other.
 // Slope of the highest one, its height, and a number of its own.
 const froth=g.pass(`
 uniform sampler2D grain;
 vec4 roll(ivec2 c,int n,int k){return texelFetch(grain,((c%n+n)%n+ivec2(k*37,k*91))&255,0);}
 // Slope and height of the caps, and which one this is.
 vec4 caps(vec2 p,int n,int k){
  p*=float(n);
  ivec2 c=ivec2(floor(p));
  vec4 best=vec4(0.,0.,-9.,0.);
  for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){
   ivec2 at=c+ivec2(x,y);
   vec2 v=p-vec2(at)-vec2(roll(at,n,k).a,roll(at,n,k+1).a);
   float r=.42+.5*roll(at,n,k+2).a,d=length(v),high=d<r?sqrt(r*r-d*d):r-d;
   if(high>best.z)best=vec4(v/r,high,roll(at,n,k+3).a);
  }
  return best;
 }
 void main(){
  vec4 big=caps(uv,17,1),small=caps(uv,43,6);
  small.z=.12+.4*small.z;
  big.z-=.42*step(.45,big.w);
  vec4 q=big.z>small.z?big:small;
  color=vec4(.5+.5*q.xy,clamp(q.z,0.,1.),q.w);
 }`);
 const swirl=g.pass(common+`
 uniform sampler2D flow;
 void main(){
  vec2 dim=vec2(textureSize(flow,0));
  color=cubic(flow,(uv*(dim-2.)+1.)/dim);
 }`);
 // A quantity held at eight points round the rim of a piece, as a smooth
 // closed curve. One line per piece: the waterline, the wet film, the foam.
 const rim=g.pass(common+`
 float around(int bead,int row,float a){
  float f=fract(a),g=1.-f;int i=int(floor(a))+8;
  vec4 w=vec4(g*g*g,3.*f*f*f-6.*f*f+4.,3.*g*g*g-6.*g*g+4.,f*f*f)/6.,v;
  for(int k=0;k<4;k++){int j=(i+k-1)&7;v[k]=texelFetch(pieces,ivec2(bead,row+j/4),0)[j%4];}
  return dot(w,v);
 }
 void main(){
  int bead=int(gl_FragCoord.y);
  float side=uv.x*8.;
  color=vec4(around(bead,6,side),around(bead,8,side),around(bead,10,side),1.);
 }`);
 // Transport through the projected water plane. Express extinction per
 // world unit so changing the cascade spacing preserves optical depth.
 // What the light crosses, in linear light. Colours are picked in display
 // values and turned linear before the solver adds them up: added up first,
 // they would fall off far too fast.
 const medium=g.pass(common+roundRim+embers+`
 uniform sampler2D hearth;
 uniform int blazing;
 uniform vec4 wisps[9];
 uniform vec3 wispHues[9];
 uniform int count,lightSize;
 uniform sampler2D irradiance,blaze;
 uniform vec2 spread;
 uniform int nested;
 uniform float feedbackAge;
 void main(){
  vec2 p=(uv-.5)*extent;
  float d=wall(p),cell=extent/float(lightSize);
  // The rim lets some through its openings and over its top, and past it is
  // clear air over open water.
  vec3 strung=vec3(0);
  if(fairy>0.&&abs(d-.034)<.13){
   vec4 f=along(p);
   vec2 off=fromLamp(f);
   float wide=max(.034,1.3*cell);
   strung=lampColour(p,f)*exp(-dot(off,off)/sq(wide))*.42*cell/wide;
  }
  if(d>.03){
   color=vec4(strung,exp(-cell*(.35+8.*smoothstep(.1,.08,d))));
   return;
  }
  vec4 f=fluid(p);
  vec3 prism=caustic(p+.08*f.rg,vec2(.009,.006));
  float shallow=1.-depthAt(p),focus=prism.g;
  float shaft=exp(-sq((.62*p.x+.43*p.y+.21)*1.46));
  float veil=.32+.36*texture(grain,p*.38+clock*.009).r+.3*abs(f.b);
  veil*=.35+.65*mix(1.,skylight,night);
  veil*=.45;
  float transmit=exp(-cell*veil);
  vec3 light=mix(vec3(.025,.17,.56),vec3(.015,.89,1.),shallow)+.32*accent*focus;
  light=mix(light,vec3(.032,.005,.25)+vec3(.01,.13,.63)*shallow,night)*skylight;
  vec3 emission=linear(light)*(1.-transmit);
  // Submerged caustics and the illuminated lip supply the incoming
  // directions. The same sources reach the mist, water and wet coat.
  float beam1=.5+.5*sin(3.8*p.y-2.4*p.x+1.);
  // Nothing here may be thinner than the grid can carry. Widen to a cell
  // and keep the energy, or a moving source blinks from texel to texel.
  float edge=inversesqrt(1./576.+1.44*cell*cell);
  float rim=exp(-sq(d*edge))*edge/24.*(1.2+39.*sq(sq(beam1)));
  vec3 key=mix(vec3(.1,.68,1.),vec3(1.,.68,.29),smoothstep(.12,.9,-p.x-.7*p.y));
  key=mix(key,mix(vec3(.012,.22,1.),vec3(.72,.016,.96),beam1),night)*skylight;
  float pool=(.31+3.*shaft)*sq(shallow)+1.65*focus+.7*abs(f.b);
  // In the dark the water lets a lamp through further.
  pool*=.45*(.3+.7*mix(1.,skylight,night));
  vec3 blue=mix(vec3(.12,.94,1.),vec3(.012,.46,1.),night)*skylight;
  vec4 dip=stained(p);
  blue=mix(blue,dip.rgb*dot(blue,vec3(.4)),.8*dip.a);
  float tr=exp(-cell*(pool+rim));
  vec3 hue=blue*mix(vec3(1),prism/max(.05,(prism.r+prism.g+prism.b)/3.),.8)+vec3(.5,0.,.35)*night*skylight*max(0.,prism.r-prism.g);
  emission=emission*tr+linear(mix(hue,key,rim/max(.001,rim+pool)))*(1.-tr);
  transmit*=tr;
  for(int i=0;i<${crowd};i++){
   if(i>=count)break;
   // A solve is seen a little later, so put each piece where it will be then.
   vec2 centre=sphere(i).xy+texelFetch(pieces,ivec2(i,26),0).xy,delta=p-centre;
   float r=sphere(i).w,dist=dot(delta,delta);
   float ice=1.1*iceHalf(i);
   if(dist>sq(max(1.3,ice)*r+3.*cell))continue;
   float q=sqrt(dist)/r,soft=max(.1,1.3*cell/r);
   if(finish(i).x==24.)soft=max(soft,.24);
   float cover=1.-smoothstep(.94-soft,.94+soft,q);
   float kind=finish(i).x;
   bool lamp1=kind==11.||kind==13.||kind==14.||kind==17.||kind==21.||kind==24.&&texelFetch(pieces,ivec2(i,14),0).a==4.;
   // Pieces are low: much of the light passes over them.
   float extinction=lamp1?22.:kind==9.?1.2:kind==5.?2.:kind==6.?2.8:3.6;
   float passThrough=exp(-cover*cell*extinction);
   vec2 radial=delta/max(.001,sqrt(dist));
   float facing=max(0.,dot(radial,vec2(-.55,-.74)));
   // Read last solve just outside the surface. The gain stays below
   // unity and stale irradiance is disabled after a pause.
   vec2 sampleAt=centre+radial*(r+1.9*cell);
   vec4 prior=texture(irradiance,.5+(sampleAt-f.rg*feedbackAge)/extent);
   vec3 incoming=pow(max(prior.rgb,0.),vec3(.4545))*(feedbackAge>0.?smoothstep(.25,.86,prior.a):0.);
   // Flags throw their light stripe by stripe, and catch the ultraviolet.
   bool worn1=waves(liveryOf(i));
   vec3 thrown1=lamp1||worn1?thrown(i,vec3(delta/r,sqrt(max(.04,1.-dist/(r*r))))*min(1.,1./max(q,.001))):vec3(0),albedo=worn1?pow(thrown1,vec3(.4545)):pigment(i).rgb;
   if(worn1)thrown1=max(mix(vec3(dot(thrown1,vec3(.3,.5,.2))),thrown1,1.3),0.);
   vec3 direct=mix(vec3(.91,.74,.55),vec3(.56,.07,.82),night)*facing*shaft*skylight;
   vec3 bounce=albedo*(direct*.65+.62*incoming);
   // Fluorescent finishes turn the violet they absorb into cyan. Cut stones
   // return what reaches them as a wheel of colours that turns with them.
   bounce+=fluoresce(kind)*ultra*night*(direct.b+incoming.b)*vec3(.0,.27,1.);
   bounce+=min(1.,painted(i))*night*((direct.b+incoming.b)*.3+.07*ultra*(1.-skylight))*(dye(chance(float(i)*7.))+dye(chance(float(i)*7.+1.)));
   if(worn1)bounce+=albedo*(night*.55*(direct.b+incoming.b)+.12*ultra*night);
   if(kind==9.){
    float turn=atan(radial.y,radial.x)-finish(i).y;
    bounce+=mix(spectrum(fract(turn*.9549)),albedo*1.6,step(.5,texelFetch(pieces,ivec2(i,14),0).a))*(direct.b+.5*incoming.b+.08)*.34;
   }
   // Slimes, charged plastic and nightlights are lamps.
   bounce=lamp1?(kind==17.||kind==21.?vec3(1.,.36,.05):thrown1)*look(i).w*mix(.7,1.6,night):linear(bounce);
   emission=mix(bounce,emission,passThrough);
   transmit*=passThrough;
   float ring=inversesqrt(1./81.+1.44*sq(cell/r));
   float wake=exp(-sq((q-1.08)*ring))*ring/9.*(.13+finish(i).z+.73*facing);
   float film=exp(-cell*wake*(pool+shaft)*4.);
   emission=mix(blue,emission,film);
   transmit*=film;
   if(ice>0.){
    // Ice takes a little of what passes and gives part back in its own
    // colour. Cloudy ice takes most.
    float own=look(i).x,taken=1.-exp(-cell*(iceChance(own,24.)<.75?1.6:4.)*(1.-smoothstep(ice-soft,ice+soft,q)));
    emission=mix(linear(iceHue(own)*(.65*incoming+.3*direct)),emission,1.-taken);
    transmit*=1.-taken;
   }
  }
  // The drifting lights, and what a tool throws, are too small to stand in
  // anything's way.
  for(int i=0;i<9;i++){
   vec2 off=p-wisps[i].xy;
   float wide=max(.045,1.3*cell);
   emission+=wispHues[i]*exp(-dot(off,off)/sq(wide))*1.4*cell/wide;
  }
  // What burns about a bird lights the pool. See kindle.
  if(nested>0)emission+=texture(blaze,.5+.5*p/spread).rgb*3.*(1.-transmit*.4)*cell*6.;
  if(blazing>0)emission+=embered(min(1.25,texture(hearth,.5+.5*p/spread).x))*(1.-transmit*.4)*cell*3.2;
  color=vec4(emission+strung,transmit);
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
 uniform sampler2D glow;
 vec3 tint(){return mix(vec3(.95),vec3(.5,.86,1.04),night*skylight);}
 vec3 diffuse(vec2 p){return textureLod(glow,.5+p/extent,0.).rgb;}
 // c seen through that colour, which keeps its light and shade.
 vec3 tinged(vec3 c,vec2 p){
  vec4 s=stained(p);
  return mix(c,s.rgb*(1.8*dot(c,vec3(.3,.5,.2))+mix(.3*skylight,.03+.07*ultra,night)+.8*textureLod(glow,.5+p/extent,0.).rgb),.92*s.a);
 }
 // The scene keeps five or six bits of each colour. Spread the rounding, so
 // that a dark slope of blue has no steps in it.
 vec3 stored(vec3 c){
  float noise=fract(dot(gl_FragCoord.xy,vec2(.7548777,.5698403)));
  return max(c,0.)*(1.+(noise-.5)*vec3(.0156,.0156,.0312));
 }
 // The room above: one large soft lamp, a cool strip opposite, a dim dome.
 vec3 window(vec3 d,float blur){
  vec2 k=vec2(dot(d,RIGHT),dot(d,UP))/max(.05,dot(d,SUN));
  vec2 box=smoothstep(vec2(.3,.17)+blur,vec2(.3,.17)-blur,abs(k));
  return dot(d,SUN)>0.?lamp()*box.x*box.y*11./(1.+9.*blur):vec3(0);
 }
 vec3 indoors(vec3 d,float blur){
  float strip=exp(-sq((d.x-.62)/(.05+blur)))*smoothstep(.75,.1,abs(d.y-.1))*max(0.,d.z);
  float low=1.-clamp(d.z,0.,1.);
  vec3 dome=mix(vec3(.16,.34,.52)+vec3(.5,.52,.5)*low*low,vec3(.012,.012,.075)+vec3(.09,.012,.34)*low*low,night);
  return (dome+mix(vec3(.9,1.1,1.2),vec3(.05,.85,1.7),night)*strip*2.4)*skylight;
 }
 vec3 sky(vec3 d,float blur){return indoors(d,blur)+window(d,blur);}
 float dust(vec2 p){
  vec2 q=p*17.+.57*eddy(p)+vec2(.05,.19)*clock;
  float k=textureLod(grain,(floor(q)+.5)/256.,0.).a;
  vec2 d=fract(q)-.5;
  return smoothstep(.74,1.,k)*exp(-dot(d,d)*128.)*(.5+.5*sin(k*840.+clock*1.6));
 }
 `;
 // Where the foam is kept: a field wider than the pool, over a floor that is
 // flat but for the rim.
 const heaped=`
 uniform vec2 reach;
 vec2 field(vec2 p){return .5+.5*p/reach;}
 float ledge(float d){return .085*smoothstep(-.015,.03,d)*smoothstep(.11,.065,d);}`;
 // Light through a thin film, by the way through it in thousandths of a
 // millimetre. From nothing: dark, straw, magenta, blue, green, and round again.
 const oily=`
 vec3 petrol(float way){return .5-.5*cos(6.2832*way/vec3(.65,.54,.45));}`;
 const glow=g.pass(common+lighting+`
 uniform sampler2D irradiance;
 void main(){
  // In the dark the eye opens to the lamps: they reach further, and what is
  // close to them does not burn out.
  float open=night*(1.-skylight);
  vec3 c=max(cubic(irradiance,uv).rgb,0.)*linear(tint())*(1.+2.*open*open);
  color=vec4(c/(1.+mix(.12,1.5,open)*max(c.r,max(c.g,c.b))),1.);
 }`);
 // An old picture of the water plane, stretched to a bowl of another shape.
 const carry=g.pass(`
 uniform sampler2D source;
 uniform vec2 stretch;
 void main(){color=texture(source,.5+(uv-.5)*stretch);}`);
 const quad=common+`
 out vec2 uv;
 flat out int bead;
 void main(){
  bead=gl_InstanceID;
  vec4 b=sphere(bead);
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  gl_Position=vec4(QUAD,0.,1.);
 }`;
 // Every piece as a coarse dome that faces the eye, twelve sides, a flat
 // cap and a ring. Grown a little it covers the piece, so nothing outside is shaded.
 // Shrunk a little it hides inside, so what it hides is surely hidden.
 // Drawn from the back to the front, so soft edges lie over what is behind.
 const dome=common+`
 vec4 domed(vec4 b,float grow,float border,float lead,out vec3 p){
  const float ring[3]=float[3](0.,1.05,1.5708);
  int side,level;
  if(gl_VertexID<30){
   int k=gl_VertexID/3+gl_VertexID%3;
   side=k%2==0?k/2:12-(k+1)/2;level=1;
  }else{
   int k=gl_VertexID-30,c=k%6,cell=(k/6)%12;
   ivec2 at=c==0?ivec2(0,0):c==1||c==3?ivec2(1,0):c==2||c==5?ivec2(0,1):ivec2(1,1);
   side=cell+at.x;level=1+at.y;
  }
  vec3 e=normalize(vec3(0.,camera.yz)/camera.w-b.xyz),u=normalize(cross(vec3(0.,1.,0.),e)),v=cross(e,u);
  float a=float(side)*.5235988,t=ring[level];
  p=pulled(gl_InstanceID,b.xyz+(b.w*grow+border)*(sin(t)*(cos(a)*u+sin(a)*v)+cos(t)*e));
  return vec4(project(p),-.7*dot(p.yz+e.yz*b.w*lead,camera.yz)/max(bounds.x,bounds.y),1.);
 }`;
 // What each floating piece does to the surface: the light it blocks, its
 // wet ring, and the slope of the water climbing its side.
 const contact=g.pass(common+`
 flat in vec3 piece;
 void main(){
  vec2 v=uv*2.4;
  float d=length(v);
  if(d>2.4)discard;
  float wake=piece.x,afloat=piece.y;
  float climb=exp(-max(0.,d-.97)*8.5)*smoothstep(2.1,1.5,d)*smoothstep(.2,.9,d);
  color=vec4(1.-smoothstep(.62,1.28,d),afloat*exp(-sq((d-1.03)*13.))*(.5+wake),afloat*v/max(d,.01)*(climb+(.12+wake)*.5*sin(d*10.-clock*8.+piece.z)*exp(-max(0.,d-1.)*1.2)*smoothstep(2.4,1.6,d)*smoothstep(.8,1.1,d)));
 }`,common+`
 out vec2 uv;
 flat out vec3 piece;
 void main(){
  vec4 b=sphere(gl_InstanceID);
  // What stands upright meets the water at its foot, a ring seen aslant.
  float kind=finish(gl_InstanceID).x;
  vec2 foot=iced(gl_InstanceID)>0.?vec2(0.,1.):kind==15.?vec2(.26,.45):kind>16.5&&kind<24.||kind==26.?vec2(.26,.42):vec2(0.,1.);
  b.y+=foot.x*b.w;
  b.w*=max(girth(kind),iceHalf(gl_InstanceID)*1.08);
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  // A piece riding on others barely touches the water.
  piece=vec3(finish(gl_InstanceID).z,1.-smoothstep(.3,.9,b.z/b.w-.15),gl_InstanceID);
  gl_Position=vec4((b.xy+pulled(gl_InstanceID,sphere(gl_InstanceID).xyz+vec3(uv*b.w*2.4*vec2(1.,foot.y),0.)).xy-sphere(gl_InstanceID).xy)/bounds,0.,1.);
 }`);

 // The same for pieces adrift past the rim, laid straight on the open water:
 // their shade, a ring of foam and what a lamp among them casts. Space has none.
 const stray=g.pass(common+lighting+`
 flat in vec4 hue;
 flat in float own,near;
 flat in int which;
 void main(){
  vec2 v=uv*3.2;
  float d=length(v),grit=texture(grain,v*.13+own*.37+clock*.004).r;
  float shade=.55*smoothstep(1.7,.5,length(v+SLANT*.5));
  float ring=exp(-sq((d-1.04-.05*sin(3.*atan(v.y,v.x)+clock+own))*11.))*smoothstep(.35,.7,grit)+.35*exp(-sq((d-1.5-.12*sin(clock*.9+own))*9.))*smoothstep(.5,.8,grit);
  vec3 tone1=hue.a>0.?thrown(which,normalize(vec3(v,.4))):hue.rgb,glow1=tone1*hue.a*exp(-1.5*max(0.,d-.8))*smoothstep(3.2,1.6,d);
  float foam=.6*ring*near;
  color=vec4(foam*(vec3(.75,.92,1.)*(.12+.88*skylight)+tone1*hue.a)+glow1,max(foam,shade*mix(.5,1.,near)*(1.-hue.a)))*grown(19.,17.);
 }`,common+`
 out vec2 uv;
 flat out vec4 hue;
 flat out float own,near;
 flat out int which;
 void main(){
  int i=gl_InstanceID;which=i;
  vec4 b=sphere(i);
  float kind=finish(i).x,wide=b.w*max(girth(kind),iceHalf(i)*1.08);
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  own=look(i).x;near=1.-smoothstep(.3,.8,b.z/b.w-.15);
  bool lamp1=kind==11.||kind==13.||kind==14.||kind==17.||kind==21.;
  hue=vec4(texelFetch(pieces,ivec2(i,14),0).rgb,lamp1?min(1.,look(i).w)*mix(.05,.36,night):0.);
  gl_Position=wall(b.xy)>.05?vec4(project(vec3(b.xy+uv*wide*3.2,0.)),0.,1.):vec4(2.);
 }`);

 // The pieces as the water mirrors them, looked down on, at a sixth of the
 // resolution. A wave picks its image out of this by where it looks.
 const mirror=g.pass(common+lighting+`
 flat in vec4 hue,at;
 flat in int which;
 void main(){
  float d=dot(uv,uv);
  if(d>1.){color=vec4(0);return;}
  vec3 n=vec3(uv,sqrt(1.-d));
  float cover=smoothstep(1.,.6,d);
  vec3 c=thrown(which,n)*(lamp()*1.7*max(0.,dot(n,SUN))+diffuse(at.xy+uv*at.w)*.8+.12*skylight+2.2*hue.a);
  color=vec4(c,1.)*cover;
 }`,common+`
 out vec2 uv;
 flat out vec4 hue,at;
 flat out int which;
 void main(){
  which=gl_InstanceID;
  at=sphere(gl_InstanceID);
  hue=vec4(texelFetch(pieces,ivec2(gl_InstanceID,14),0).rgb,float(finish(gl_InstanceID).x==11.||finish(gl_InstanceID).x==13.||finish(gl_InstanceID).x==14.||finish(gl_InstanceID).x==17.||finish(gl_InstanceID).x==21.)*look(gl_InstanceID).w);
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  gl_Position=vec4((at.xy+uv*at.w)/bounds,0.,1.);
 }`);
 // Light inside the water, at a quarter of the resolution. Each step looks back up along
 // the lamp to the surface, so a piece casts a shaft of shade through the
 // depth and the caustic net hangs from the surface in curtains.
 const volume=g.pass(common+lighting+`
 uniform sampler2D contacts;
 void main(){
  vec2 p=plane(uv*2.-1.);
  if(wall(p)>.02){color=vec4(0);return;}
  vec2 slope=viewSlope(p,.05*fluid(p).rg);
  vec3 end=descend(p,slope),k=absorb();
  float shaft=.3+.7*exp(-sq((.62*p.x+.43*p.y+.21)*1.3));
  vec3 sum=vec3(0);
  const int steps=6;
  float dz=end.z/float(steps);
  vec2 drift=.13*eddy(p+slope*end.z*.4)+vec2(.018,.009)*clock;
  for(int i=0;i<steps;i++){
   float z=(float(i)+.5)*dz;
   vec2 top=p+(slope-SLANT)*z;
   float open=1.-.94*min(1.,texture(contacts,tank(top)).r);
   vec2 q=top*.49+drift;
   float curtain=textureLod(grain,q,1.5+2.*z).b;
   sum+=open*(.1+2.6*curtain*curtain)*exp(-k*z*1.6);
  }
  vec3 blue=mix(vec3(.05,.5,.62),vec3(.035,.09,.92),night)+night*vec3(.12,0.,.16)*(1.-shaft);
  vec3 near=diffuse(p+slope*end.z*.3);
  color=vec4(sum*dz*shaft*blue*.95*skylight+near*mix(vec3(.34,.5,.6),blue,skylight)*(1.-exp(-1.3*end.z))*.16,1.);
 }`);

 // The top of the water: slope of the solved waves with wind on them, their
 // height, and the foam they carry.
 const skin=g.pass(common+`
 uniform sampler2D contacts;
 uniform int third;
 void main(){
  vec2 p=plane(uv*2.-1.);
  // Only for the third of the lagoon that is drawn next.
  if(third>=0&&wall(p)>.15&&abs(uv.y-(float(third)+.5)/3.)>.2){color=vec4(0);return;}
  vec4 f=fluid(p)*exp(-7.*max(0.,wall(p)));
  const float e=.016;
  vec2 rise=vec2(fluid(p+vec2(e,0.)).b-fluid(p-vec2(e,0.)).b,fluid(p+vec2(0.,e)).b-fluid(p-vec2(0.,e)).b)*(.3/(2.*e));
  rise/=sqrt(1.+3.*dot(rise,rise));
  vec3 wave=waves(p+.1*f.rg);
  // Calm in the lee of a piece.
  float calm=1.-.6*min(1.,texture(contacts,tank(p)).r);
  // The swell flattens as it shrinks in the picture.
  color=vec4((rise+.06*f.rg+calm*wave.xy)*(1.-.72*grown(1.,8.)),.5+1.6*wave.z+1.4*f.b,f.a);
 }`,g.behind);

 // All that lies below, at about a third of the resolution: the refraction softens it anyway.
 const under=g.pass(common+lighting+`
 uniform sampler2D contacts,volume,skin,coast,suds1;
 uniform float tall;
 uniform int third;
 // Fine sand combed by the current, with a few grains of mica in it.
 vec3 sand(vec3 at,vec2 tilt,float open,vec3 prism){
  vec2 q=at.xy;
  vec4 a=texture(grain,q*.9),b=texture(grain,q*3.7);
  float comb=dot(q,vec2(9.,21.))+5.5*(a.r-.5)+2.2*(b.g-.5);
  vec2 slope=bed(q).xy+vec2(.39,.92)*cos(comb)*.34*(.4+a.g)+(b.rg-.5)*.9;
  vec3 n=normalize(vec3(slope,1.));
  float face=max(0.,dot(n,normalize(vec3(-SLANT,1.))));
  vec3 body=mix(vec3(.62,.55,.4),vec3(.34,.2,.5),night)*(.3+.95*b.r+.3*a.g+.16*sin(comb));
  float focus=dot(prism,vec3(1./3.));
  vec3 fringe=prism-focus;
  vec3 net=max(vec3(0),.2+1.5*focus*focus+mix(1.5,3.2,night)*fringe*sqrt(max(focus,0.)));
  vec3 key=lamp()*mix(vec3(1.),vec3(.7,1.1,1.),night)*2.2;
  vec3 c=body*(key*face*open*net+diffuse(q)*(.22+.6*focus)+mix(vec3(.12,.2,.22),vec3(.008,.012,.07),night)*skylight);
  float mica=textureLod(grain,(floor(q*61.)+.5)/256.,0.).a;
  vec2 cell=fract(q*61.)-.5;
  float flash=smoothstep(.982,1.,mica)*exp(-dot(cell,cell)*22.)*(.5+.5*sin(mica*9e3+clock*.7+dot(tilt,vec2(60.))));
  return c+spectrum(fract(mica*713.))*flash*open*(.4+5.*focus);
 }
 void main(){
  if(tall>0.&&texture(suds1,uv).a>.12){color=vec4(0);return;}
  vec2 p=plane(uv*2.-1.);
  float d=wall(p);
  vec4 film=texture(skin,uv);
  // Past the rim, only the light that the lagoon's own waves focus, and how
  // deep it stands.
  if(d>.1){
   // Only for the third of the lagoon that is drawn next.
   if(third>=0&&abs(uv.y-(float(third)+.5)/3.)>.187){color=vec4(0);return;}
   vec3 net=caustic(p*1.35+.1*film.xy,vec2(.005));color=vec4(.5+3.1*net*net,tide(p,film.z)-texture(coast,ashore(uv)).a);return;
  }
  float height=film.z,deep=grown(1.5,5.),shadow=zoom>6.?1.-.55*cloudy(p+.12*SUN.xy):1.;
  // From far off the bed is out of reach: turquoise by the rim, then the deep.
  vec3 sea=mix(mix(vec3(.008,.055,.21),vec3(.02,.36,.46),exp(11.*d)*(1.-.6*grown(10.,18.))),vec3(.004,.014,.075),night)*(.55+.9*height)*(.3+.7*skylight);
  if(deep==1.){color=vec4(sea*(1.-.56*min(1.,texture(contacts,tank(p-.1*SLANT)).r))+diffuse(p)*vec3(.05,.11,.17),shadow);return;}
  vec4 wet=texture(contacts,tank(p)),f=fluid(p);
  vec2 tilt=film.xy-.55*wet.ba;
  // The water climbs every edge it touches.
  if(d>-.2)tilt+=.18*vec2(wall(p+vec2(.01,0.))-d,wall(p+vec2(0.,.01))-d)*100.*exp(-abs(d)*30.);
  vec2 slope=viewSlope(p,tilt);
  vec3 hit=descend(p,slope);
  vec2 top=hit.xy-SLANT*hit.z;
  float open=1.-.93*min(1.,texture(contacts,tank(top)).r);
  // Foam shades the bed, a hand's depth below and to one side.
  open*=1.-.35*smoothstep(.1,.6,fluid(top).a);
  float shaft=.3+.7*exp(-sq((.62*p.x+.43*p.y+.21)*1.3));
  // Deeper water spreads the colours of a caustic further apart.
  vec3 prism=caustic(top+.12*f.rg,.004+vec2(.012,.009)*hit.z);
  vec3 through=exp(-absorb()*hit.z*1.15);
  vec3 c=sand(hit,tilt,open,prism)*through*(.35+shaft);
  c+=texture(volume,uv).rgb;
  c+=dust(p+slope*.2)*(.1+open)*mix(vec3(.5,.8,.8)*.4,vec3(.12,.4,1.)*.6,night)*skylight;
  // Subsurface light. Rays entering the far face of a crest scatter towards
  // the eye. A thin crest passes turquoise; the longer the way through the
  // water, the further it falls to azure and then ultramarine.
  float face=clamp(.5+2.6*dot(tilt,normalize(SUN.xy)),0.,1.);
  float way=hit.z*(1.35-.75*clamp(height,0.,1.));
  vec3 scatter=mix(vec3(.16,.92,.74),vec3(.1,.62,1.05),night);
  vec3 milk=scatter*exp(-mix(vec3(3.2,1.35,.32),vec3(3.,3.1,.75),night)*way);
  float glow=(.16+.95*sq(clamp(height,0.,1.))*face)*(.35+shaft)*(.3+.7*open);
  c=c*(1.-.42*smoothstep(.15,.8,way))+milk*glow*(mix(.8,.62,night)*skylight+diffuse(p)*.5*(1.-skylight));
  c=mix(tinged(c,p+.1*slope),sea*(.4+.6*open)+diffuse(p)*vec3(.05,.11,.17),deep);
  color=vec4(c,shadow);
 }`,g.behind);
 const water=g.pass(common+lighting+`
 uniform sampler2D contacts,under,skin,foam,mirror,suds1;
 uniform float tall;
 // Foam is carried by the flow, and swapped for a fresh patch before it
 // stretches. Each patch is turned and set down somewhere else. The flow has
 // to be read smoothly: a crease in it would draw its grid into the foam.
 float raft(vec2 p,vec2 v,float t,float turn){
  float age=fract(t),n=floor(t);
  vec2 q=p-v*(age-.5)*1.1;
  return texture(foam,mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*q*.47+n*vec2(.7549,.5698)).r;
 }
 float lace(vec2 p,vec2 v,float amount){
  float t=clock*.6,fade=abs(2.*fract(t)-1.);
  float body=mix(raft(p,v,t,.61),raft(p,v,t+.5,2.17),fade);
  // Two patches laid over each other are flatter than one.
  body=.42+(body-.42)/sqrt(1.-2.*fade*(1.-fade));
  float edge=1.1-.8*amount;
  return smoothstep(edge,edge+.32,body)*smoothstep(.08,.22,amount);
 }
 void main(){
  vec2 p=plane(uv*2.-1.);
  float d=wall(p);
  if(d>.1){color=vec4(0);return;}
  // Deep suds hide the water.
  if(tall>0.){
   vec4 over=texture(suds1,uv);
   if(over.a>.08){color=vec4(over.rgb*.8,1.);return;}
  }
  vec4 wet=texture(contacts,tank(p));
  vec4 film=texture(skin,uv);
  vec2 tilt=film.xy-.55*wet.ba;
  // The water climbs every edge it touches.
  if(d>-.2)tilt+=.18*vec2(wall(p+vec2(.01,0.))-d,wall(p+vec2(0.,.01))-d)*100.*exp(-abs(d)*30.);
  vec4 deep=texture(under,uv);
  float foam1=film.w>.08?lace(p,cubic(swirl,tank(p)).rg,film.w):0.;
  float shaft=.3+.7*exp(-sq((.62*p.x+.43*p.y+.21)*1.3));
  vec3 c=deep.rgb;
  // Wet surface. Looking down it is a window; tilted, it is a mirror.
  vec3 n=normalize(vec3(-tilt,1.));
  vec3 eye=normalize(vec3(0.,camera.yz)/camera.w-vec3(p,0.)),r=reflect(-eye,n);
  // Drawn a little larger than life: slopes turn to mirror early and with an
  // edge, so a wave reads as a line of sky.
  vec3 steep=normalize(vec3(-2.2*tilt,1.));
  float fresnel=.03+.6*smoothstep(.1,.34,1.-max(0.,dot(eye,steep)));
  float toward=max(0.,dot(r,SUN));
  vec3 room=mix(vec3(.45,.95,1.15),vec3(.1,.22,1.05),night)*(.5+.5*r.y*r.y)*skylight+.5*lamp()*smoothstep(.84,1.,toward);
  // The sky is not even, so a slope shows where it looks.
  float veiled=.5+.3*sin(7.*r.x+2.*p.y+.2*clock)*sin(9.*r.y-1.7*p.x);
  c=mix(c,room*(.35+1.3*smoothstep(.3,.72,veiled)),fresnel*.75);
  // The pieces in the waves: follow the mirrored ray to half their height.
  if(fresnel>.031){
   vec4 image=textureLod(mirror,tank(p+r.xy/max(.35,r.z)*.2),0.);
   float shown=min(.9,2.2*(fresnel-.03));
   c=c*(1.-image.a*shown)+image.rgb*shown;
  }
  c+=lamp()*(.05*pow(toward,14.)+1.9*smoothstep(mix(.9905,.9962,night),mix(.9945,.9984,night),toward)+mix(.22,.1,night)*smoothstep(.955,.968,toward))*(1.-.6*min(1.,wet.r));
  // What comes along the water from where the wave looks.
  vec3 near=diffuse(p+tilt*.12+r.xy*.12),there=diffuse(p);
  c+=near*(.05+1.1*dot(tilt,tilt));
  float ring=wet.g+.3*exp(-abs(d)*46.);
  c+=ring*(near*.8+there*.5)*(.35+1.6*max(0.,dot(tilt,-SUN.xy)));
  // Foam stands proud of the water and scatters whatever lands on it.
  float puff=.55+.45*clamp(.5-2.*dot(tilt,-SUN.xy),0.,1.);
  vec3 froth=mix(vec3(.95,1.,.98),vec3(.42,.5,1.35),night)*(.55+.6*shaft)*puff*skylight+there*.8;
  c=mix(c,froth,foam1*.85);
  // Ultraviolet: everything wet and alive answers the violet in cyan.
  c+=ultra*night*skylight*ring*(.3+.7*shaft)*vec3(.004,.1,.24);
  if(zoom>2.5){
   vec2 fine=1.3*texture(grain,p*1.17+.4*tilt+.007*clock).rg+1.1*texture(grain,mat2(.8,.6,-.6,.8)*p*3.1-.011*clock).gr-1.2;
   float far=grown(2.5,6.),face1=dot(fine+tilt,normalize(SUN.xy)),satin=exp(-3.*dot(p-.25*SUN.xy,p-.25*SUN.xy));
   c*=1.+far*1.5*face1;
   c+=far*lamp()*satin*(.05+.5*smoothstep(.16,.42,face1));
  }
  c=tone(c)*deep.a;
  color=vec4(stored(c),1.);
 }`,g.behind);
 // Rainbows on the bed under the cut stones. Each facet throws one beam,
 // spread along its own direction from red by the stone to violet far out.
 const rainbow=g.pass(common+lighting+`
 flat in int bead;
 uniform vec2 resolution;
 void main(){
  vec4 b=sphere(bead);
  vec2 p=plane(gl_FragCoord.xy/resolution*2.-1.);
  if(wall(p)>0.){color=vec4(0);return;}
  vec2 ripple=.2*eddy(p*1.7);
  vec3 hit=descend(p,viewSlope(p,ripple));
  vec2 v=(hit.xy-b.xy-SLANT*hit.z*.8)/b.w;
  float out1=length(v);
  if(out1>3.6){color=vec4(0);return;}
  float az=atan(v.y,v.x);
  vec3 sum=vec3(0);
  float spin=finish(bead).y;
  for(int i=0;i<5;i++){
   float k=float(i),turn=spin*(i%2==0?1.:-.6)+k*1.2566;
   float off=mod(az-turn+3.14159,6.28318)-3.14159;
   float start=.55+.28*sin(k*2.4+spin),span=1.25+.5*sin(k*1.7);
   float t=(out1-start)/span;
   float beam=exp(-sq(off*(3.2+1.3*sin(k*3.1))))*smoothstep(0.,.2,t)*(1.-smoothstep(.55,1.,t));
   sum+=spectrum(1.-t)*beam;
  }
  float weave=.45+1.7*caustic(hit.xy-SLANT*hit.z,vec2(0)).g;
  vec3 light=diffuse(b.xy+SLANT*b.w);
  // The water lays this on after its own absorption.
  color=vec4(sum*mix(vec3(1.),2.2*pigment(bead).rgb,step(.5,texelFetch(pieces,ivec2(bead,14),0).a))*weave*(.2+1.4*dot(light,vec3(.3,.3,.6)))*(.5+4.*b.w)*exp(-.3*out1)*mix(.9,.75,night),0.);
 }`,quad.replace('QUAD','finish(bead).x==9.?project(vec3(b.xy+SLANT*.5+uv*(b.w*3.6+.3),-.5)):vec2(2)'));
 // The part of each piece that surely hides what is behind it. Drawn to depth
 // alone, so what lies below is never shaded.
 const core=g.pass(`void main(){color=vec4(0);}`,dome+`
 uniform float shrink;
 void main(){
  vec4 b=sphere(gl_InstanceID);
  vec3 p;
  gl_Position=domed(b,finish(gl_InstanceID).x==9.?.83:finish(gl_InstanceID).x==12.?.45:finish(gl_InstanceID).x==15.?.28:finish(gl_InstanceID).x==19.?.1:finish(gl_InstanceID).x>16.5?.45*girth(finish(gl_InstanceID).x):finish(gl_InstanceID).x==15.?.6:finish(gl_InstanceID).x==11.?.8*min(1.,texelFetch(pieces,ivec2(gl_InstanceID,18),0).z):.99,-shrink,0.,p);
 }`);
 // Marks in thick fluorescent gel, unrolled from each piece once. A texel
 // holds the distance inside the nearest edge and which way it falls, or the
 // colour of the dye.
 const unrolled=`
 vec2 unroll(vec3 n){
  n/=abs(n.x)+abs(n.y)+abs(n.z);
  return n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x<0.?-1.:1.,n.y<0.?-1.:1.);
 }
 // Twelve by eight tiles, each with a spare texel all round.
 vec2 tile(int bead,vec2 at,float side){
  return (vec2(bead%12,bead/12)+.5+.5*at*(side-2.)/side)/vec2(12.,8.);
 }`;
 const gel=g.pass(common+`
 uniform int bead;
 uniform int dyed;
 uniform float side;
 // Distance inside the edge of a mark, in units of its own
 // radius.
 float mark(vec2 v,float shape,float h){
  float r=length(v),a=atan(v.y,v.x);
  if(shape<1.)return max(.13-min(abs(r-.82),abs(r-.44)),.17-r);
  if(shape<2.)return (.56+.36*cos((4.+floor(h*4.))*a)-r)*.62;
  if(shape<3.)return min(.9-r,length(v-vec2(.36,.1))-.62);
  if(shape<4.){
   float d=-1.;
   for(int k=0;k<8;k++){
    float t=float(k),turn=t*(.75+h)+h*6.;
    d=max(d,.2-.013*t-length(v-(.1+.115*t)*vec2(cos(turn),sin(turn))));
   }
   return d;
  }
  if(shape>=6.)return .86-max(abs(v.x)*.866+abs(v.y)*.5,abs(v.y));
  if(shape<5.){
   float zig=abs(fract(v.x*1.4+h)-.5)*.9-.22;
   return min(.14-abs(abs(v.y-zig)-.27),.95-r);
  }
  float rim=.52+.17*sin(3.*a+h*9.)+.13*sin(5.*a-h*21.)+.07*sin(9.*a+h*40.);
  vec2 drop=v-.86*vec2(cos(h*17.),sin(h*17.));
  return max((rim-r)*.7,.12-length(drop));
 }
 void main(){
  // Past the edge of its tile the map folds back into itself.
  vec2 at=(uv-.5)*2.*side/(side-2.);
  if(abs(at.x)>1.)at=vec2(2.*sign(at.x)-at.x,-at.y);
  if(abs(at.y)>1.)at=vec2(-at.x,2.*sign(at.y)-at.y);
  vec3 q=vec3(at,1.-abs(at.x)-abs(at.y));
  if(q.z<0.)q.xy=(1.-abs(q.yx))*vec2(q.x<0.?-1.:1.,q.y<0.?-1.:1.);
  q=normalize(q);
  // The mark nearest this point, out of seven scattered over the piece.
  vec4 wish=look(bead);
  float best=-2.,id=0.;vec3 heart=vec3(0.,0.,1.);
  for(int k=0;k<7;k++){
   float t=float(k),s=wish.x*7.+t;
   float z=clamp(1.-2.*(t+.5)/7.+.16*(chance(s+90.)-.5),-1.,1.),a=t*2.4+6.283*chance(wish.x+40.);
   vec3 c=vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z);
   float near=dot(q,c);
   if(near>best){best=near;heart=c;id=s;}
  }
  if(dyed==1){color=vec4(dye(wish.z<0.?chance(id-mod(id,7.)+step(.6,chance(id+11.))):wish.z),1.);return;}
  color=vec4(-1.,0.,0.,0.);
  if(chance(id+23.)<.1)return;
  vec3 u=normalize(cross(heart,abs(heart.z)<.8?vec3(0.,0.,1.):vec3(1.,0.,0.))),w=cross(heart,u);
  float turn=6.283*chance(id+31.),size=.46+.2*chance(id+47.),shape=wish.y<0.?6.*chance(id+59.):mod(wish.y,10.)+.5,h=chance(id+71.);
  // Left to itself a chisel cuts sockets and moons.
  if(wish.y<0.&&painted(bead)>1.5)shape=shape<3.8?6.5:shape<5.2?2.5:.5;
  vec3 x=cos(turn)*u+sin(turn)*w,y=cross(heart,x);
  vec2 v=vec2(dot(q,x),dot(q,y))/size;
  if(dot(v,v)>2.)return;
  const float e=.03;
  float d=mark(v,shape,h);
  color=vec4(d,((mark(v+vec2(e,0.),shape,h)-d)*x+(mark(v+vec2(0.,e),shape,h)-d)*y)/(e*size));
 }`);
 // Solid pieces. Every pattern is cut from a block in the piece's own space, so
 // rolling one brings its far side into view. Lamp, room and the light inside
 // change slowly across a piece. They are worked out on a small card for each
 // one, and only the grain, the marks and the waterline are drawn pixel by pixel.
 const shared=`
 flat IO int bead;
 // What the whole piece shares: place, finish, grain and marks, the colour
 // laid over it, its colour in linear light, the lamp, and its card.
 flat IO vec4 b,style,wish,coat,shade,key,card;
 // The way across it as the eye sees it, in the room and in its own block.
 flat IO vec3 U,V,Lu,Lv;
 // Both lamps, from its own side, and where it mirrors the first to the eye.
 flat IO vec3 sun,tube,shiny;
 // How much snow lies on it, and about which spot of its own.
 flat IO float laden;
 flat IO vec3 crown;
 // What it wears. See liveryOf.
 flat IO vec4 livery;
 // The surface of another kind on it: which, how much, its colour, which gem.
 flat IO vec4 mixed;
 IO vec2 at;`;
 const placed=dome+shared.replaceAll('IO','out')+`
 vec3 turn(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
 vec3 twitched(vec3 p){return pulled(bead,p);}
 // What it wears goes in before it.
 vec3 tucked(vec3 p){return twitched(mix(p,b.xyz,texelFetch(pieces,ivec2(bead,33),0).w));}
 void place(int i){
  bead=i;
  b=sphere(i);style=finish(i);wish=look(i);
  coat=paint(i);coat.rgb=pow(coat.rgb,vec3(2.2));
  shade=texelFetch(pieces,ivec2(i,14),0);card=texelFetch(pieces,ivec2(i,17),0);
  float seat=.62+.38*exp(-sq(.84*b.x+.58*b.y+.29));
  key=vec4(lamp()*seat*2.1,seat);
  style.y=painted(i);
  vec4 spun=texelFetch(pieces,ivec2(i,3),0);spun.xyz=-spun.xyz;
  vec3 e=normalize(vec3(0.,camera.yz)/camera.w-b.xyz);
  shiny=normalize(e+SUN);
  U=normalize(cross(vec3(0.,1.,0.),e));V=cross(e,U);
  Lu=turn(spun,U);Lv=turn(spun,V);
  laden=texelFetch(pieces,ivec2(i,26),0).z;crown=texelFetch(pieces,ivec2(i,28),0).xyz;livery=liveryOf(i);
  mixed=fract(livery.w)>0.?texelFetch(layers,ivec2(i,${2*mostLayers+1}),0):vec4(-1,0,0,0);livery.w=floor(livery.w);
  sun=turn(spun,SUN);tube=turn(spun,vec3(.922*cos(clock*.31),.922*sin(clock*.31),.387));
 }`;
 const surface=common+lighting.replace('vec3 diffuse(','vec3 untinted(').replace('vec3 stored(','vec3 plainly(')+unrolled+shared.replaceAll('IO','in')+`
 vec3 diffuse(vec2 p){return tone(untinted(p));}
 uniform sampler2D rims;
 // Snow that has settled, and turns with what it lies on. q is where on it.
 vec3 snowy(vec3 c,vec3 n,float amount,vec2 q){
  vec4 lump=texture(grain,q*.23+wish.x*.371),crumb=texture(grain,q*.9+wish.x*.137);
  float deep=amount+.8*(lump.r+lump.g-1.)+.35*(crumb.r+crumb.g-1.);
  float white=smoothstep(0.,.05,deep);
  vec3 soft1=normalize(n+vec3(.7*(lump.gr-.5)+.6*(crumb.gr-.5),0.)-.5*smoothstep(.3,0.,deep)*vec3(0.,-.6,.8));
  vec3 room=mix(vec3(.27,.36,.47),vec3(.05,.065,.19),night)*skylight;
  vec3 lit=key.rgb*.62*max(0.,-.1+1.1*dot(soft1,vec3(dot(SUN,U),dot(SUN,V),dot(SUN,cross(U,V)))))+diffuse(b.xy+b.w*.6*(n.x*U.xy+n.y*V.xy))*.9+room;
  return mix(c,vec3(.86,.92,1.)*lit*(.6+.4*smoothstep(0.,.3,deep)),white);
 }
 // Paper stuck on: dull, with a little gloss, and a shade about its edge.
 vec4 glued=vec4(0);
 float ridge=0.;
 // Where a face looks out through whatever is stuck on.
 float faced=0.;
 // Where on it, and on which part, this pixel lies. A program built as FELT
 // tells that, or the outline, instead of being lit: see lay.
#ifdef FELT
 uniform float asked;
#else
 const float asked=0.;
#endif
 vec3 spotted=vec3(0);
 int spottedOn=1;
 // The way the surface looks, for shapes that are no ball, and what it wears.
 vec3 outward1=vec3(0);
 vec4 dressed=vec4(0);
 float rosy=0.;
 vec3 remade(vec3 c);
 ${charring}
 vec3 stored(vec3 c){
  vec3 n=vec3(at,sqrt(max(0.,1.-dot(at,at))));
  if(mixed.x>=0.&&(spottedOn==1||style.x==${drinkKind}.)&&dot(spotted,spotted)>0.)c=remade(c);
  glued.a*=1.-faced;ridge*=1.-faced;
  if(glued.a+ridge>0.){
   vec3 m=n.x*U+n.y*V+n.z*cross(U,V),lit=key.rgb*.7*max(0.,dot(m,SUN))+diffuse(b.xy+b.w*.6*m.xy)*.9+mix(vec3(.27,.36,.47),vec3(.05,.065,.19),night)*skylight;
   c=mix(c*(1.-.4*ridge),glued.rgb*lit+key.rgb*.12*pow(max(0.,dot(m,shiny)),40.),glued.a);
  }
  if(burning>0)c=charred(c,n);
  if(laden<=0.)return plainly(c);
  vec3 own1=n.x*Lu+n.y*Lv+n.z*cross(Lu,Lv);
  // What dips into the water is gone.
  float amount=(dot(own1,crown)-1.)*3.2+laden-.6*smoothstep(.25,.0,laden)-1.6*smoothstep(.3,.02,n.x*U.z+n.y*V.z+n.z*cross(U,V).z);
  if(amount<=-.5)return plainly(c);
  vec3 east=normalize(cross(crown,abs(crown.z)<.8?vec3(0,0,1):vec3(1,0,0)));
  return plainly(snowy(c,n,amount,vec2(dot(own1,east),dot(own1,cross(crown,east)))));
 }
 vec4 shown(vec3 c,float cover){
#ifndef FELT
  vec3 c1=stored(c);return vec4(c1,cover*whole);
#else
  // Asked for its outline, only how high it stands. See stand.
  if(asked>1.5)return vec4(vec2(b.z+b.w*(sqrt(max(.2,1.-.8*dot(at,at)))+max(0.,-at.y))),0.,1.)*cover;
  vec3 l=normalize(spotted+vec3(0.,0.,1e-6));
  return vec4(atan(l.x,l.z)/3.1416,asin(clamp(l.y,-1.,1.))/1.5708,dot(spotted,spotted)>0.?float(bead)+1.+.25*float(spottedOn):0.,step(.5,cover));
#endif
 }
 // The colours it wears at L, on a ball of radius one in its own block, y up,
 // and how much of the spot they cover.
 vec4 pennant(vec3 L){
  if(livery.x<0.)return vec4(0);
  float lod=log2(max(1.,fwidth(at.x)*44.)),cover=1.,edge=0.;
  vec2 q;
  if(livery.y<2.5){q=draped(livery.y,L,wish.x);lod=max(lod,livery.y<1.?2.7:livery.y<2.?0.:1.6);}
  else{
   // Stickers, cut round with a white edge: a heart, a badge, a star, a flag.
   float best=-2.,id=0.;vec3 heart=vec3(0,0,1);
   int many=livery.z>0.?2:7;
   for(int i=0;i<many;i++){
    float t=float(i),z=1.-(2.*t+1.)/7.,a=t*2.39996+wish.x;
    vec3 c=livery.z>0.?normalize(i==0?vec3(.62,-.3,.72):vec3(-.66,.34,.66)):vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z);
    float d=dot(normalize(L),c);
    if(d>best){best=d;heart=c;id=t;}
   }
   vec3 up=livery.z>0.||abs(heart.y)<.8?vec3(0,1,0):vec3(1,0,0),x=normalize(cross(up,heart)),y=cross(heart,x);
   float tip=.5*(fract(wish.x*.37+id*.618)-.5),shape=mod(floor(wish.x)+id,4.),px=fwidth(at.x)*2.7,d;
   vec2 v=vec2(dot(L,x),dot(L,y))/.36;v=mat2(cos(tip),-sin(tip),sin(tip),cos(tip))*v;
   if(shape<1.){
    vec2 h=vec2(abs(v.x),v.y+.95)*.62;float m=.5*max(h.x+h.y,0.);
    d=(h.x+h.y>1.?length(h-vec2(.25,.75))-.3536:min(length(h-vec2(0.,1.)),length(h-m))*sign(h.x-h.y))/.62-.05;
   }
   else if(shape<2.)d=length(v)-.82;
   else if(shape<3.){float a=abs(mod(atan(v.x,v.y)+.6283,1.2566)-.6283);d=dot(length(v)*vec2(sin(a),cos(a))-vec2(0.,.9),vec2(.75,.66))-.08;}
   else{vec2 h=abs(v)-vec2(.9,.55);d=length(max(h,0.))+min(max(h.x,h.y),0.)-.1;v.y*=1.45;}
   cover=smoothstep(px,-px,d)*step(.6,best);edge=smoothstep(-.13-px,-.13+px,d);
   q=.5+vec2(.52,-.54)*v;lod=log2(max(1.,fwidth(at.x)*150.));
  }
  vec3 c=banner(livery.x,q,lod);
  return vec4((.012+.95*mix(c,vec3(1.),edge))*mix(vec3(1.),vec3(.93,.82,1.08),night),cover);
 }
 uniform sampler2D stencils;
 // The part being coloured: 1 the body, 2 the other one. See partsOf.
 int zone=1;
 // Rows of cells round a ball, each row with as many as fit: xy is where in
 // the cell p lies, in cells, and zw which one it is. No seam, no pinched pole.
 vec4 celled(vec3 p,float rows,float even){
  float up=asin(clamp(normalize(p).y,-1.,1.))/3.1416+.5,row=min(floor(up*rows),rows-1.),a=atan(p.x,p.z)/6.2832+.5;
  float round2=cos(((row+.5)/rows-.5)*3.1416),many=even>0.?2.*rows:max(1.,floor(2.*rows*round2+.5));
  float along=a*many+(even>0.?0.:.5*mod(row,2.)),cell=mod(floor(along),many);
  return vec4((fract(along)-.5)*(even>0.?1.:2.*rows*round2/many),up*rows-row-.5,cell,row);
 }
`+mixing+` float inside1(float d,float px){return smoothstep(-px,px,d);}
 // One of the patterns at p, as how much there is of each colour. by is its
 // size, and px how far apart two pixels are in it.
 vec3 patterned(int which,vec3 p,float by,float px,float own){
  vec3 q=p/by;
  vec4 cloud=texture(grain,q.xy*.31+q.z*vec2(.15,-.21)+own*.37);
  float a=atan(q.x,q.z),rows=max(3.,floor(6./by));
  if(which==0)return vec3(1,0,0);
  if(which==1)return vec3(inside1(-.1-q.y+.09*sin(3.*a+own)+.2*(cloud.r-.5),px),0,0);
  if(which==2)return vec3(inside1(abs(fract(q.y*1.3)-.5)-.25,px),0,0);
  if(which==4){vec4 c=celled(p,2.*floor(rows*.5),1.);float odd=mod(c.z+c.w,2.),d=.5-max(abs(c.x),abs(c.y));return vec3(.5+(odd-.5)*smoothstep(0.,2.*px,d),0,0);}
  if(which==3||which==11||which==15){
   vec4 c=celled(p,which==15?rows*1.5:rows,0.);
   float k=iceChance(c.z+13.*c.w+own,31.),k1=iceChance(c.z-7.*c.w+own,37.);
   px*=2.;
   if(which==3)return vec3(inside1(.3-length(c.xy),px),0,0);
   vec2 v=c.xy;
   if(which==11){
    v+=.14*vec2(k-.5,k1-.5);
    float r=length(v)*(1.+.1*sin(3.*atan(v.y,v.x)+6.*k)),gap=abs(sin(atan(v.y,v.x)+9.*k1));
    return vec3(inside1(.17-r,px),inside1(.075-abs(r-.29),px)*smoothstep(.98,.9,gap),0);
   }
   float turn1=6.28*k;v-=.2*(vec2(k,k1)-.5);v=mat2(cos(turn1),-sin(turn1),sin(turn1),cos(turn1))*v;
   float bit=inside1(.07-length(max(abs(v)-vec2(.2,.04),0.)),px);
   return bit*vec3(step(k1,.34),step(.34,k1)*step(k1,.67),step(.67,k1));
  }
  if(which==5)return vec3(inside1(.7*(cloud.r+.3*cloud.g-.68),.5*px),0,0);
  if(which==6){
   // Where the noise crosses its middle, drawn as thin as it is steep.
   return vec3(smoothstep(1.6,.6,abs(cloud.r-.5)/max(fwidth(cloud.r),1e-3)*max(px,1e-4)/.03),0,0);
  }
  if(which==7){
   float k=.5+.3*sin(5.*a+own)+.28*sin(8.*a+2.6*own);
   return vec3(inside1(q.y-.4+.95*k*k,2.*px),0,0);
  }
  if(which==8)return vec3(1,1.-smoothstep(-.8,.8,p.y/by+.3*(cloud.r-.5)),0);
  if(which==9)return vec3(1,inside1(sin(2.*atan(q.y,q.x)+7.*length(q.xy)+1.2*(cloud.r-.5))*.28,px),0);
  if(which==10)return vec3(1,inside1(.25-abs(fract(2.1*length(q-vec3(0,0,1./by)))-.5),2.*px),0);
  if(which==12)return vec3(1,inside1(.25-abs(fract(1.5*q.y+.34*abs(fract(a*1.2732)-.5))-.5),px),0);
  if(which==13){float k=clamp(1.5-1.6*q.y,0.,3.);return vec3(1,inside1(k-1.,px)*inside1(2.-k,px),inside1(k-2.,px));}
  return vec3(1,inside1(.7*(cloud.r-.55),.5*px),inside1(.7*(cloud.g-.58),.5*px));
 }
 vec4 over(vec4 below,vec3 c,float a){float all=a+below.a*(1.-a);return vec4((c*a+below.rgb*below.a*(1.-a))/max(all,1e-4),all);}
 // What covers L on a part of it, from the lowest up: the colours it wears,
 // if asked for, then every layer that lies there.
 vec4 layered(vec3 L0,bool flown){
#ifdef BARE
  glued=vec4(0);ridge=0.;return vec4(0);
#else
  vec4 w=vec4(0);
  glued=vec4(0);ridge=0.;
  float wide=max(fwidth(at.x),1e-4)*1.2;
  for(int j=flown&&livery.x>=0.?-1:0;j<int(livery.w);j++){
   vec4 inks=vec4(0),set1=vec4(0);
   int code=0,part=0,past=int(mixed.y);
   bool borne1=mixed.w>0.&&(past&4)>0;
   past=mixed.w>0.?(past&3)|((past&8)>>1):0;
   if(j>=0){
    inks=texelFetch(layers,ivec2(bead,2*j),0);set1=texelFetch(layers,ivec2(bead,2*j+1),0);
    code=int(inks.w);part=code/${partBit}&3;past=code/${pastBit}&7;borne1=(code&${borneBit})>0;
   }
   int which=code%${partBit};
   if(part!=0&&part!=zone)continue;
   // What came with the other goes no further than the body.
   if(borne1&&zone!=1)continue;
   // Its own number, whichever others come and go.
   float own1=float(code/${ownBit});
   vec3 L=L0;float keep=1.;
   if(past>0&&zone==1){keep=since(L,past,borne1,wide);if(keep<=0.)continue;}
   if(j<0){w=pennant(keep<1.?L:L0);w.a*=keep;continue;}
   float c1=cos(set1.y),s1=sin(set1.y),by=1.;
   vec3 mask;float back=0.,round1=0.;
   if(which<${firstEmblem}){
    float size=.35+1.3*set1.x;
    vec3 p=L-vec3(set1.zw,0.);
    p=vec3(c1*p.x+s1*p.y,c1*p.y-s1*p.x,p.z);
    mask=patterned(which,p,size,wide/size,wish.x+own1*7.);
    back=max(mask.x,max(mask.y,mask.z));
   }else{
    // One in front, or seven spread over the ball.
    float yaw=set1.z*3.1416,lift=set1.w*1.5708,best=-1.,tip=0.;
    vec3 seat=vec3(sin(yaw)*cos(lift),sin(lift),cos(yaw)*cos(lift)),l1=normalize(L);
    if((code&${spreadBit})>0)for(int n=0;n<7;n++){
     float t=float(n),z=1.-(2.*t+1.)/7.,a=t*2.39996+yaw+own1*1.3;
     vec3 c=vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z);
     if(livery.z>0.)c=c.xzy;
     // Never over the eyes.
     if(livery.z>0.&&c.z>.2&&abs(c.y)<.6)continue;
     float d=dot(l1,c);
     if(d>best){best=d;seat=c;tip=.5*sin(t*2.4);}
    }
    if(dot(l1,seat)<.25)continue;
    vec3 x=normalize(cross(abs(seat.y)<.85?vec3(0,1,0):vec3(0,0,1),seat)),y=cross(seat,x);
    float size=.12+.75*set1.x;
    vec2 v=vec2(dot(L,x),dot(L,y))/size;
    c1=cos(set1.y+tip);s1=sin(set1.y+tip);
    v=vec2(c1*v.x+s1*v.y,s1*v.x-c1*v.y);
    if(max(abs(v.x),abs(v.y))>1.)continue;
    int n=which-${firstEmblem};
    vec2 at1=(vec2(n%8,n/8)+.5+.5*v)*${stencilSide}./vec2(textureSize(stencils,0));
    float texels=wide/size*${stencilSide/2}.,lod=log2(max(1.,texels)),soft1=clamp(.5*texels,.1,.5);
    vec4 s=smoothstep(vec4(.5-soft1),vec4(.5+soft1),textureLod(stencils,at1,lod));
    mask=s.rgb;back=(code&${stuckBit})>0?s.a:max(mask.x,max(mask.y,mask.z));
    round1=textureLod(stencils,at1+vec2(0.,-.004),lod+3.).a;
   }
   back*=keep;round1*=keep;
   vec3 c=(code&${stuckBit})>0?vec3(.9):inkOf(inks.x);
   c=mix(mix(mix(c,inkOf(inks.x),mask.x),inkOf(inks.y),mask.y),inkOf(inks.z),mask.z);
   if((code&${stuckBit})>0){glued=over(glued,c,back);ridge=max(ridge*(1.-back),round1);}
   else{w=over(w,c*mix(vec3(1.),vec3(.93,.82,1.08),night),back);glued.a*=1.-back;}
  }
  return w;
#endif
 }
 vec4 worn2(vec3 L){spotted=L;spottedOn=zone;dressed=layered(L,true);return dressed;}
 vec3 hued(vec3 L){vec4 w=worn2(L);return mix(shade.rgb,w.rgb,w.a);}
 // Another part of a piece, whose own colour is c.
 vec3 dyed(vec3 c,vec3 L,int part){
  spotted=L;spottedOn=part;
  if(livery.w<1.)return c;
  zone=part;vec4 w=layered(L,false);zone=1;
  return mix(c,w.rgb,w.a);
 }
 // Into the piece's own block.
 vec3 inward(vec3 v){return dot(v,U)*Lu+dot(v,V)*Lv+dot(v,cross(U,V))*cross(Lu,Lv);}
 vec4 flecks(vec3 q){return texture(grain,q.xy*.38+q.z*vec2(.14,-.22)+wish.x*.315,-.5);}
 // Where the water stands on this side, how high it has been, and its foam.
 vec3 standing(vec3 ball,vec2 ragged){
  vec3 line=textureLod(rims,vec2(atan(ball.y,ball.x)*.1591549,(float(bead)+.5)/96.),0.).rgb;
  return vec3(line.r+ragged.x,max(line.r+ragged.x,line.g+ragged.x+.2*ragged.y),clamp(line.b,0.,1.));
 }
 // How much a dry or a soaked piece mirrors straight on, how blurred, how
 // bright.
 vec3 coating(int kind,float soaked){
  float porous=kind<5?1.:kind==5||kind==6?.55:0.,f0=kind<5?.05:kind==8?.07:kind==10?.32:.055;
  return mix(vec3(f0,(kind<5?.1:kind==8?.05:kind==10?.08:.045)+.12*porous,(kind<5?.75:1.)*(1.-.55*porous)),vec3(max(f0,.075),.045,1.),soaked);
 }
 vec2 rag(vec3 ball){return eddy(ball.xy*1.4+b.xy*3.)*.16;}
 // What is lap deep under the water that stands on it, near the light there
 // and dir the way of the eye. ball is where on the piece.
 vec3 drowned(vec3 c,float lap,vec3 ball,vec2 ragged,vec3 near1,vec3 dir){
  // Water standing on the piece. It thickens from a rounded edge, tints what is
  // under it and carries its own reflections.
  vec3 out1=normalize(vec3(ball.xy,.001));
  float sheet=smoothstep(0.,.05,lap),deepness=max(0.,lap)*b.w/max(.25,-dir.z);
  vec3 veil=exp(-absorb()*deepness*9.);
  vec3 body=near1*.6+mix(vec3(.03,.3,.36),vec3(.02,.045,.3),night)*skylight;
  c=mix(c,c*veil+(1.-veil)*body+body*.1,sheet);
  // Surface tension: the edge stands up as a bead of water. It bends light
  // into a bright thread and keeps a thin shadow on its dry side.
  float swell1=exp(-sq((lap-.035)*30.)),shade=exp(-sq((lap+.035)*34.));
  c*=1.-.45*shade*(1.-sheet);
  vec3 curl=normalize(vec3(ball.xy*(.35+1.1*swell1)-.9*ragged,1.));
  vec3 up1=reflect(dir,curl);
  float gleam=smoothstep(.955,.985,max(0.,dot(up1,SUN)));
  float graze=.05+.6*smoothstep(.12,.5,1.-max(0.,-dot(dir,curl)));
  vec3 cool=mix(vec3(.5,1.,1.15),vec3(.12,.34,1.2),night)*skylight+near1*.7*(1.-skylight);
  c=mix(c,cool,sheet*graze*.45);
  c+=swell1*cool*(.35+.5*max(0.,dot(out1.xy,normalize(SUN.xy))))+sheet*gleam*lamp()*1.5;
  return c;
 }
 // An upright piece sits in the water to some height of its own axes, B: a
 // line that dips towards the eye. Heavy ones sit deeper, and what rides on
 // others is dry. What is deep fades into the pool.
 vec3 immersed(vec3 c,vec3 home,mat3 B,float line,inout float cover){
  vec3 ball=(home-b.xyz)/b.w,q=ball*B;
  vec2 ragged=rag(ball);
  float lap=min(-.02,line+.55*clamp(standing(vec3(ball.xy,0.),ragged).x-.05,-2.,.3))-q.y-.42*q.z;
  if(lap<-.1)return c;
  cover*=mix(1.,.3,smoothstep(.12,.7,lap));
  return drowned(c,lap,ball,ragged,diffuse(home.xy),-cross(U,V));
 }
`;
 const cards=g.pass(surface+`
 layout(location=1) out vec4 extra;
 layout(location=2) out vec4 image;
 // Share of the lamp that reaches a point past the pieces that lean over it.
 float unshaded(vec3 at){
  float open=1.;
  vec4 list=texelFetch(pieces,ivec2(bead,15),0);
  for(int k=0;k<4;k++){
   if(list[k]<0.)break;
   vec4 n=sphere(int(list[k]));
   vec3 o=n.xyz-at;
   float t=dot(o,SUN);
   open*=mix(1.,smoothstep(.72,1.3,length(o-SUN*t)/n.w),smoothstep(0.,.6*n.w,t));
  }
  return open;
 }
 // Along a mirror ray past the other pieces: the water, else the room.
 vec3 beyond(vec3 at,vec3 d,float blur){
  if(d.z>.3)return indoors(d,blur);
  // Level rays reach the water no further off than the next piece stands.
  vec2 q=at.xy+d.xy*min(b.w,max(0.,at.z)/max(.02,-d.z));
  vec3 water=diffuse(q)*1.15+mix(vec3(.01,.1,.14),vec3(.002,.006,.05),night)*skylight;
  return d.z<-.1?water:mix(water,indoors(d,blur),smoothstep(-.1,.3,d.z));
 }
 // The other pieces along the same ray. Alpha is above zero where it meets
 // one, and runs smoothly through their outline, so that a small picture of
 // it still tells exactly where the edge is.
 vec4 others(vec3 at,vec3 d){
  // Looking up this steeply clears everything that floats.
  if(d.z>.85)return vec4(0,0,0,-1);
  float best=-1e3,inside=-1.;int which=-1;vec4 ball;
  for(int row=4;row<6;row++){
   vec4 list=texelFetch(pieces,ivec2(bead,row),0);
   for(int k=0;k<4;k++){
    if(list[k]<0.)break;
    vec4 n=sphere(int(list[k]));
    vec3 o=at-n.xyz;
    float h=dot(o,d),q=1.+(h*h-dot(o,o))/(n.w*n.w);
    if(h>0.)continue;
    inside=max(inside,q);
    // The first one it meets, else the one it passes closest.
    float rank=q>0.?99.+h+sqrt(q)*n.w:q;
    if(rank>best){best=rank;which=int(list[k]);ball=n;}
   }
  }
  if(which<0)return vec4(0,0,0,-1);
  vec3 o=at-ball.xyz;
  float h=dot(o,d);
  vec3 q=at+d*(-h-sqrt(max(0.,h*h-dot(o,o)+ball.w*ball.w))),m=normalize(q-ball.xyz);
  float graze=min(0.,dot(d,m));
  return vec4(thrown(which,m)*(lamp()*max(0.,dot(m,SUN))*1.3+diffuse(ball.xy+m.xy*ball.w*1.25)*.8)+
              sky(reflect(d,m),.6)*(.04+.5*pow(1.+graze,5.)),min(inside,8.*(q.z+.01)));
 }
 void main(){
  // Past the rim, repeat it, so that a soft reading at the edge stays true.
  vec2 v=at*min(1.,.999/length(at));
  float h=sqrt(max(0.,1.-dot(v,v)));
  vec3 E=cross(U,V),n=v.x*U+v.y*V+h*E,dir=-E,pos=b.xyz+n*b.w,local=v.x*Lu+v.y*Lv+h*cross(Lu,Lv);
  int kind=int(style.x);
  float open=unshaded(pos);
  vec3 key=key.rgb,bounced=diffuse(b.xy+n.xy*b.w*1.25),deep=vec3(0);
  vec3 stand=standing(n,rag(n));
  float soaked=smoothstep(-.03,.09,stand.y-n.z),facing=h,lit=max(0.,dot(n,SUN))*open;
  vec3 skin=coating(kind,soaked);
  float occlusion=.45+.55*smoothstep(-.35,.75,n.z);
  vec4 fleck=flecks(local);
  if(kind>=5&&kind<=7){
    // Clear and milky pieces are lit through. March the bent ray and ask how
    // much stone the lamp crossed to reach each point.
    vec3 bent=refract(-E,n,.68),ray=inward(bent),lampLocal=sun;
    float reach=-2.*dot(bent,n);
    vec3 k=kind==5?vec3(4.6,1.5,2.8):kind==6?vec3(2.6,3.3,4.4):vec3(.9,.5,.28),clear=vec3(1);
    k*=mix(vec3(1.),vec3(.8,1.,.45),night);
    // Tinted stone swallows what is not its own colour.
    vec4 livery1=worn2(local),coat1=mix(coat,vec4(livery1.rgb,1.),livery1.a);
    k=mix(k,-log(max(coat1.rgb,.015))*.75+.1,coat1.a);
    vec3 colour0=mix(vec3(.85),(.1+.95*coat1.rgb)*mix(vec3(1.),vec3(.8,2.1,.65),night*(1.-livery1.a)),coat1.a);
    float milk=kind==5?1.5:kind==6?3.4:.35;
    const int steps=4;
    float part=reach/float(steps);
    for(int i=0;i<steps;i++){
     float t=(float(i)+.5)*part;
     vec3 q=local+ray*t;
     float h=dot(q,lampLocal),path=-h+sqrt(max(0.,h*h+1.-dot(q,q)));
     vec4 cloud=texture(grain,q.xy*.31+q.z*vec2(.27,.19)+wish.x*.21);
     float body=milk*(.35+1.3*cloud.r*cloud.r);
     if(kind==5)body+=2.6*smoothstep(.6,.8,cloud.g);
     vec3 light=key*open*exp(-k*path)*1.05+bounced*(.12+.3*exp(-2.*(1.+dot(q,inward(vec3(0.,0.,1.))))))+.01;
     vec3 step1=exp(-(k*.5+body)*part);
     deep+=clear*(1.-step1)*light*colour0*body/(k*.5+body);
     clear*=step1;
    }
    // Whatever is left is the water behind, seen upside down.
    vec3 far=b.xyz+b.w*(n+bent*reach);
    deep*=mix(1.,.38+.62*smoothstep(-.55,.75,dot(n,SUN)),kind==7?.3:1.);
    deep+=clear*(diffuse(far.xy)*.9+mix(vec3(.02,.2,.26),vec3(.004,.014,.09),night)*skylight);
    // The far wall gathers the lamp into a bright spot low on the piece.
    float lens=max(0.,dot(normalize(n+.75*SUN),-SUN)+.12);
    deep+=key*open*pow(lens,1.4)*mix(vec3(1.),shade.rgb*3.,.7)*(kind==6?.12:.4);
  }
  float fresnel=skin.x+(1.-skin.x)*pow(1.-facing,5.),gloss=skin.z;
  // Never sharper than the card can hold.
  vec3 out1=reflect(dir,n),mirror=beyond(pos,out1,max(skin.y,2.6/card.z));
  image=others(pos,out1);
  // What meeting it changes. Nothing where there is none to meet.
  if(image.a>-1.)image.rgb=(image.rgb-mirror)*fresnel*gloss;
  vec3 ambient=mix(vec3(.2,.3,.36),vec3(.016,.012,.07),night)*(.4+.6*n.z)*skylight;
  color.rgb=(key*lit+ambient*occlusion+bounced*(.55+.5*(1.-facing))*occlusion)*(1.-fresnel);
  vec3 c=deep*(1.-fresnel)+mirror*fresnel*gloss;
  // Lacquer and glaze hold a film that runs through the spectrum at the rim.
  float fade=1.-facing,film=kind==8?1.:kind==10?.6:kind<5?.12:.3;
  c+=film*spectrum(fract(.15+1.5*fade+.22*n.x+.13*fleck.g))*pow(fade,1.6)*(1.-.55*fade)*dot(mirror+bounced,vec3(.12));
  c+=night*(.3*key.g+dot(bounced,vec3(.1,.2,.7)))*fluoresce(style.x)*ultra*wish.w*vec3(0.,.27,1.)*(.12+.5*fade)*(.35+.65*fleck.r);
  extra=vec4(c,open);
  // Water runs over the marks. It stays with the room while they roll under
  // it, and bends both lamps into bands that slide across them.
  vec2 over=n.xy*1.5+b.xy*4.;
  vec2 film1=texture(grain,over*.13+clock*.021).rg+texture(grain,over*.31-clock*.034).gr-.95;
  float band=style.y>0.?caustic(n.xy*.3+b.xy*1.6+.025*film1,vec2(0)).g:0.;
  color.a=.45+4.2*band*band;
 }`,placed+`
 uniform vec2 atlas;
 uniform int third;
 void main(){
  place(gl_InstanceID);
  vec2 corner=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  at=corner*card.z/(card.z-4.);
  // A third of them at a time. Stones are drawn whole.
  bool rest=style.x==9.||style.x>=11.||(third>=0&&bead%3!=third);
  gl_Position=rest?vec4(2.,2.,2.,1.):vec4((card.xy+card.z*(corner*.5+.5))/atlas*2.-1.,0.,1.);
 }`);
 // Wear on a surface, from one map of heights: how much there is, and which
 // way it falls. Everything the wear does follows from these three numbers.
 const worn=`
 uniform sampler2D wear;
 vec3 worn(vec2 q){return texture(wear,q*(1.+2.4*grown(2.,12.))).rgb-vec3(0.,.50196,.50196);}`;
 // The loop over the facets, written out: a direction, how far A and B reach
 // along it, and the depth of its cut.
 const ways=[[1,0,0],[0,1,0],[0,0,1],[1,1,0],[1,-1,0],[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1],[-1,1,1],[1,-1,1],[-1,-1,1]];
 const each=body=>ways.map((way,i)=>{
  const size=1/Math.hypot(...way),along=v=>'('+way.map((x,k)=>x?(x>0?'+':'-')+v+'.'+'xyz'[k]:'').join('')+')*'+size.toFixed(5);
  return body(`vec3(${way.map(x=>(x*size).toFixed(5))})`,along('A'),along('B'),`W${i>>2}.${'xyzw'[i&3]}`)
 }).join('\n  ');
 // Wood, polished balls, marbles and cut stones share what water does to them
 // and little else. Each gets a program of its own, as one would slow the
 // others: what a program holds costs every pixel, used or not.
 const outline=(own='',more='',size='tall?1.42:style.x==9.?1.14:style.x>14.5?1.24:1.04')=>placed+own+`
 uniform float soft;
 uniform int first;
 void main(){
  place(int(texelFetch(pieces,ivec2(first+gl_InstanceID,16),0).x));
  vec3 e=cross(U,V),p;
  // Twelve corners about it, at the depth of its front.
  int k=gl_VertexID/3+gl_VertexID%3;
  float a=float(k%2==0?k/2:12-(k+1)/2)*.5235988;
  // A slime stands up on the screen, taller than its footprint.
  bool tall=style.x==11.;
  p=b.xyz+(b.w*(${size})+soft)*(cos(a)*U+sin(a)*V)-(tall?.24*b.w*V:vec3(0));
  gl_Position=vec4(project(twitched(p)),-.7*dot(b.yz+e.yz*b.w*1.2,camera.yz)/max(bounds.x,bounds.y),1.);
  // Where the line of sight through this corner passes the centre.
  vec3 eye=vec3(0.,camera.yz)/camera.w,o=(eye-b.xyz)/b.w,way=normalize(p-eye);
  o-=dot(o,way)*way;
  at=vec2(dot(o,U),dot(o,V));${more}
 }`;
 // What stands in for a piece until its own program is ready: a soft pearl of
 // its colour. pale: how much of it is left.
 const pearl=g.pass(common+lighting+shared.replaceAll('IO','in')+`
 uniform float pale;
 void main(){
  float r=dot(at,at),px=fwidth(at.x)*2.;
  vec3 E=cross(U,V),N=at.x*U+at.y*V+sqrt(max(0.,1.-r))*E,mirror=reflect(-E,N);
  float rim=pow(1.-max(0.,dot(N,E)),2.5),sheen=.5+.5*sin(5.*N.y+3.*N.x+.6*clock+wish.x);
  vec3 soft1=mix(shade.rgb,vec3(1.),.22),c=soft1*(key.rgb*(.2+.5*max(0.,dot(N,SUN)))+diffuse(b.xy+b.w*.6*N.xy)*.9+mix(vec3(.27,.36,.47),vec3(.05,.065,.19),night)*skylight);
  c+=rim*mix(vec3(.5,.7,.9),vec3(.9,.55,.75),sheen)*(.12+.5*dot(diffuse(b.xy+b.w*N.xy),vec3(.33)))+window(mirror,.35)*.05;
  color=vec4(stored(c),pale*smoothstep(1.,1.-px,r));
 }`,outline());
 const piece=sort=>g.pass(surface+`const bool WOOD=${sort===0},MARBLE=${sort===2},CUT=${sort===3};`+worn+`
 uniform vec2 atlas;
 uniform sampler2D gels,dyes,glaze,shine,image;
 // Wisps of a twisted ribbon of colour cast into a marble, and how much of
 // what is behind them shows. Along each stretch of the ray the distance to
 // the ribbon changes evenly, so the thickness crossed has an exact answer,
 // without steps to see. Red, green and blue drift apart on their way in.
 float edge(float s){return s*inversesqrt(.004+s*s);}
 vec3 ribbon(vec3 from,vec3 ray,vec3 around,out vec3 clear){
  float part=-.3333*dot(ray,from),turn=2.6*part*ray.y;
  vec2 way=vec2(cos(2.6*from.y),sin(2.6*from.y)),bend=vec2(cos(turn),sin(turn));
  vec3 q=from,sum=vec3(0),step1=ray*part;
  float s=dot(q.xz,way),t=edge(s),w=q.z*way.x-q.x*way.y;
  clear=vec3(1);
  for(int i=0;i<6;i++){
   vec3 next=q+step1;
   way=vec2(way.x*bend.x-way.y*bend.y,way.x*bend.y+way.y*bend.x);
   float far=dot(next.xz,way),run=far-s,t1=edge(far),w1=next.z*way.x-next.x*way.y;
   run=abs(run)<.004?.004:run;
   float depth=part*(t1-t)/run;
   if(depth>.04){
    float hit=clamp(-s/run,0.,1.),wide=mix(w,w1,hit),y=mix(q.y,next.y,hit);
    // Dense in places, gone in others, and thinning out to its borders.
    float wisp=smoothstep(-.25,.8,sin(4.3*y+7.*wide+1.)*cos(3.9*wide-3.7*y));
    vec3 fan=vec3(-.1,0.,.1)*part*(float(i)+hit);
    vec3 held=clear*(1.-exp(-.47*wisp*depth))*smoothstep(.64,.47,abs(wide+fan))*smoothstep(.85,.5,abs(y));
    sum+=held*spectrum(.5+.75*wide);clear-=held;
   }
   q=next;s=far;t=t1;w=w1;
  }
  // Lit as deep as the middle of the strands lies.
  return sum*(key.rgb*mix(vec3(.45,.65,.8),vec3(.55,.65,.9),night)+around);
 }
 float swell(float d){float t=clamp(d/.17,0.,1.);return sqrt(t*(2.-t));}
 // A cut stone: thirteen pairs of parallel facets, polished flat. Every stone
 // has the same directions and cuts each pair to a depth of its own.
 vec4 W0,W1,W2,W3;
 // Where a ray enters and leaves, the facet it meets, and how far that spot
 // is from the edge the ray passes next.
 vec2 facets(vec3 o,vec3 d,out vec3 enter,out float edge1){
  vec2 t=vec2(-1e3,1e3);float b,s,k,x,last=-1e3;vec3 A=o,B=d;
  ${each((way,a,b,w)=>`b=${b};b=abs(b)<1e-4?1e-4:b;s=b>0.?1.:-1.;k=1./b;x=(-s*${w}-${a})*k;if(x>t.x){last=t.x;t.x=x;enter=-s*${way};}else last=max(last,x);t.y=min(t.y,(s*${w}-${a})*k);`)}
  edge1=t.x-last;
  return t;
 }
 // Only where the ray gets out.
 float through(vec3 o,vec3 d,out vec3 leave){
  float t=1e3,b,s,x;vec3 A=o,B=d;
  ${each((way,a,b,w)=>`b=${b};s=b>0.?1.:-1.;x=(${w}-s*${a})/max(abs(b),1e-4);if(x<t){t=x;leave=s*${way};}`)}
  return t;
 }
 // From a spot on facet n to the nearest edge.
 float seam(vec3 o,vec3 n){
  float t=1e3,b,g;vec3 A=o,B=n;
  ${each((way,a,b,w)=>`b=${b};g=abs(b);if(g<.997)t=min(t,(${w}-(b>0.?${a}:-${a}))*inversesqrt(1.-g*g));`)}
  return t;
 }
 // The nearest pieces, as patches of their own colour.
 vec4 beside(vec3 from,vec3 d){
  vec4 list=texelFetch(pieces,ivec2(bead,4),0),seen=vec4(0);
  for(int k=0;k<4;k++){
   if(list[k]<0.)break;
   int i=int(list[k]);
   vec4 n=sphere(i);
   vec3 o=n.xyz-from;
   float t=dot(o,d);
   if(t>0.&&dot(o,o)-t*t<n.w*n.w){seen=vec4(thrown(i,normalize(from+d*t-n.xyz))*(key.rgb*max(0.,.35-.65*dot(d,SUN))+diffuse(n.xy)*.8),1.);break;}
  }
  return seen;
 }
 // Along a ray that leaves the stone: the water, else the room.
 vec3 beyond(vec3 from,vec3 d){
  if(d.z<0.)return diffuse(from.xy+d.xy*min(1.2,.3/max(.02,-d.z)))*1.15+mix(vec3(.01,.1,.14),vec3(.002,.006,.05),night)*skylight;
  return sky(d,.06);
 }
 // Follow the light through the stone and out of its back. Red, green and
 // blue share the way there and part as they leave.
 vec3 stone(vec3 o,vec3 n,vec3 home,mat3 room){
  vec3 eta=vec3(2.18,2.42,2.72),d=-cross(Lu,Lv),back,c;
  float facing=max(0.,-dot(d,n)),fresnel=.17+.83*pow(1.-facing,5.);
  vec3 dir=refract(d,n,1./2.42);
  for(int k=0;k<2;k++){
   o+=dir*through(o,dir,back);
   if(k==1||dot(refract(dir,-back,2.42),vec3(1.))!=0.)break;
   dir=reflect(dir,back);
  }
  vec4 seen=vec4(0);
  for(int i=0;i<3;i++){
   vec3 leave=refract(dir,-back,eta[i]);
   // The colours that cannot leave here run along the face.
   leave=room*(dot(leave,leave)>0.?leave:normalize(dir-back*dot(dir,back)));
   if(i==0)seen=beside(home,leave);
   vec3 light=seen.a>0.?seen.rgb:beyond(home,leave);
   if(leave.z<0.){
    float net=texture(grain,(home.xy+leave.xy*min(1.4,.45/-leave.z))*.49+vec2(.018,.009)*clock).b;
    light*=.2+7.*net*net;
   }
   c[i]=light[i];
  }
  // The violet lamp has little green. Give the fire its full spectrum.
  float bright=max(c.r,max(c.g,c.b));
  c=mix(c,c*vec3(1.15,1.5,.95)+bright*vec3(.03,.05,.05),night);
  return c*(1.-fresnel)*mix(vec3(.92,.98,1.),vec3(.86,.95,1.),night)*1.25+beyond(home,room*reflect(d,n))*fresnel;
 }
 vec4 stoneRow(int k){return texelFetch(pieces,ivec2(bead,18+k),0);}
 float own(vec3 facet){return fract(sin(dot(facet,vec3(127.1,311.7,74.7))+wish.x)*43758.5453);}
 // The length of a ray inside a ball about the centre, stretched on its axis.
 float inside(vec3 o,vec3 d,float axis,float size){
  o-=(1.-axis)*dot(o,vec3(.57735))*vec3(.57735);d-=(1.-axis)*dot(d,vec3(.57735))*vec3(.57735);
  float a=dot(d,d),h=dot(o,d),q=h*h-a*(dot(o,o)-size*size);
  return q>0.?2.*sqrt(q)/a:0.;
 }
 // Coloured glass in zones, after the crystals of the Raycat quarry. A ray
 // runs through the rind, a clear band and a heart with rough facets of its
 // own. The rind fades with the length of glass crossed, so thin edges stay
 // pale and the middle deepens. Light that has wandered about between the two
 // surfaces comes back as milk.
 vec3 gem(float bend,float axis,float near,vec3 o,vec3 n,vec3 home,mat3 room){
  vec4 heart=stoneRow(4),band=stoneRow(5),rind=stoneRow(6),milk=stoneRow(7);
  vec3 d=-cross(Lu,Lv),back,inner;
  float mine=own(n),unused,pixel=fwidth(near);
  // Scratches and prints on this face.
  vec3 flat1=abs(n),mar=flat1.z>max(flat1.x,flat1.y)?worn(o.xy*.45+mine):flat1.x>flat1.y?worn(o.yz*.45+mine):worn(o.zx*.45+mine);
  vec3 fall=flat1.z>max(flat1.x,flat1.y)?vec3(mar.yz,0.):flat1.x>flat1.y?vec3(0.,mar.yz):vec3(mar.z,0.,mar.y);
  // Each face swells a little, so that lamps slide over it.
  vec3 m=normalize(n-.5*fall+rind.w*sin(o*vec3(9.,8.,7.)+6.28*vec3(mine,fract(mine*7.),fract(mine*31.))));
  vec3 way=refract(d,m,bend);
  float run=through(o,way,back);
  // The heart is the same crystal, smaller and set another way.
  const mat3 SET=mat3(0.7861,0.5582,-0.2654,-0.4874,0.8239,0.2893,0.3801,-0.0980,0.9197);
  vec2 core=facets(SET*o/heart.w,SET*way/heart.w,inner,unused);
  core=core.y>max(core.x,0.)?min(max(core,0.),run):vec2(run*.5);
  inner=inner*SET;
  float deep=core.y-core.x,wide=clamp(inside(o,way,axis,band.w),deep,run);
  vec3 tint=exp(-(rind.rgb*(run-wide)+band.rgb*(wide-deep)+heart.rgb*deep));
  vec3 lampward=sun,lit=key.rgb,glow1=diffuse(home.xy);
  // How far the lamp's light comes through the glass to where the heart
  // begins, and what is left of it.
  vec3 q=o+way*core.x;
  float h=dot(q,lampward),path=-h+sqrt(max(0.,h*h+1.-dot(q,q)));
  vec3 fed=exp(-(rind.rgb*.35+band.rgb*.3)*path-.25*path);
  float held=smoothstep(0.,.1,deep),face=.5+.5*dot(inner,lampward),its=own(inner);
  vec3 blush=exp(-heart.rgb*1.4)*held*(.3+.85*face*face)*(.55+1.3*its);
  // The far facet and what lies past it.
  float gather=.5-.5*dot(back,lampward),far=own(back);
  vec3 leave=refract(way,-back,1./bend);
  leave=dot(leave,leave)>.5?leave:reflect(way,back);
  float across=.15*far-dot(back,lampward),crescent=smoothstep(.15,.75,across)*(1.-smoothstep(.85,1.05,across));
  vec3 clear=tint*(beyond(home,room*leave)*(.14+.9*far*far+1.3*smoothstep(.45,.95,gather))+.3*crescent*lit)*mix(1.,.45+1.1*its,held)*1.15;
  vec3 wandered=pow(tint,vec3(.55))*milk.rgb*(lit*(.05+.24*sq(max(0.,.45+.55*dot(m,lampward))))+glow1*.35);
  // Where the skin is worn, more of the light is scattered.
  vec3 c=mix(clear,wandered,1.-exp(-milk.w*run-.5*mar.x));
  // The heart shines by itself: some of its faces flash, all of them mirror
  // the lamp and pale towards their edges.
  float toLamp=max(0.,dot(reflect(way,inner),lampward)),skim=pow(1.-abs(dot(way,inner)),3.);
  c+=blush*(lit*.38+glow1*.3)*fed*pow(tint,vec3(.45))*(.28+1.6*pow(toLamp,12.));
  c+=held*pow(tint,vec3(.6))*((lit*.5+glow1*.8)*(.4*smoothstep(.55,.95,its)+.4*skim)*mix(vec3(1.),exp(-heart.rgb),.7)+lit*(.9*pow(toLamp,6.)+2.2*pow(toLamp,40.)));
  // The violet lamp wakes a glow of the stone's own colour.
  c+=night*ultra*wish.w*(.1*key.b+.3*dot(glow1,vec3(.1,.2,.7)))*pow(tint,vec3(.7))*milk.rgb*(.05+.8*far*far+.9*held*face*its);
  // So does the shell, by how much of it the eye looks through.
  c+=night*ultra*wish.w*key.b*.34*(run-wide)*exp(-rind.rgb);
  float facing=max(0.,-dot(d,m)),fresnel=.06+.94*pow(1.-facing,5.);
  vec3 mirror=reflect(d,m);
  // Faces turned from the lamp stand darker, and give the stone its form.
  c=c*(1.-fresnel)*(.5+.75*max(0.,dot(m,lampward)))*(1.+.25*exp(-10.*near))+beyond(home,room*mirror)*fresnel*(1.6-mar.x)+lit*mar.x*(.02+.6*smoothstep(.97,1.,dot(normalize(mirror-3.*fall),lampward)));
  c+=lit*step(mine,.25)*.5*smoothstep(.9,.985,dot(mirror,lampward));
  // A hair of light along each edge.
  float hair=(1.-smoothstep(0.,.006+1.2*pixel,near))*min(1.,.016/(.016+pixel));
  return c+hair*.24*sq(.6+.5*dot(m,lampward))*mix(c/max(.001,max(c.r,max(c.g,c.b))),vec3(1.),.6)*dot(lit+glow1,vec3(.33));
 }
 // Bismuth: square terraces sunk into each face, under oxide in the colours
 // of thin films.
 vec3 metal(vec3 o,vec3 n,vec3 home,mat3 room){
  vec3 d=-cross(Lu,Lv);
  float mine=own(n),near=seam(o,n),pixel=fwidth(near);
  float stair=near*(9.+4.*mine),level=floor(stair),part=stair-level;
  float rim=smoothstep(.72,.8,part)*smoothstep(.35,.12,pixel*11.);
  // The riser of each step faces its middle.
  vec3 away=normalize(o-n*dot(o,n)+1e-4),m=normalize(n-rim*away*.9+stoneRow(6).w*sin(o*17.+6.*mine));
  float facing=max(0.,-dot(d,m)),phase=.33*mine+.13*level+.55*(1.-facing)+.1*sin(5.*dot(o,vec3(1.,.7,.4))+wish.x);
  vec3 film=.5+.5*cos(6.2832*(phase+vec3(0.,.34,.62)));
  film=mix(vec3(.62,.56,.55),film*film*1.35,.8);
  float shut=.45+.55*smoothstep(0.,.5,near*3.+.3*part);
  vec3 light=beyond(home,room*reflect(d,m))*1.25+key.rgb*(.1+.5*pow(max(0.,dot(reflect(d,m),sun)),10.)+.28*max(0.,dot(m,sun)))+diffuse(home.xy)*.35;
  return film*light*shut;
 }
 void main(){
  int kind=MARBLE?7:CUT?9:int(style.x);
  float seat=key.a;
  vec3 E=cross(U,V),Le=cross(Lu,Lv),ball,c;
  float dist=dot(at,at),cover;
  if(CUT){
   vec3 enter,o=at.x*Lu+at.y*Lv;
   float near;
   int skin=int(shade.a);
   W0=stoneRow(0);W1=stoneRow(1);W2=stoneRow(2);W3=stoneRow(3);
   // Set a little off the middle.
   o-=W3.yzw;
   vec2 t=facets(o,-Le,enter,near);
   cover=smoothstep(0.,max(fwidth(t.y-t.x),.001),t.y-t.x);
   if(t.y<=t.x){color=vec4(0);return;}
   ball=at.x*U+at.y*V-t.x*E;
   mat3 room=mat3(U,V,E)*transpose(mat3(Lu,Lv,Le));
   vec3 home=b.xyz+b.w*ball;
   o-=Le*t.x;
   c=skin==0?stone(o,enter,home,room):skin==7?metal(o,enter,home,room):gem(1./(skin==4?1.7:1.55),skin==2?.2:1.,near,o,enter,home,room);
   vec4 livery1=worn2(o),coat1=mix(coat,vec4(livery1.rgb,1.),livery1.a);
   c*=mix(vec3(1.),.12+1.7*coat1.rgb,coat1.a);
  }else{
   cover=smoothstep(0.,max(fwidth(dist),.001),1.-dist);
   if(dist>1.){color=vec4(0);return;}
   float h=sqrt(1.-dist);
   ball=at.x*U+at.y*V+h*E;
  }
  vec2 ragged=rag(ball);
  vec3 stand=standing(ball,ragged);
  float level=stand.x,high=stand.y,froth=stand.z,lap=level-ball.z;
  if(!CUT){
   vec3 local=at.x*Lu+at.y*Lv+sqrt(1.-dist)*Le,base=shade.rgb,deep=vec3(0);
   vec4 livery1=worn2(local),coat1=mix(coat,vec4(livery1.rgb,1.),livery1.a);
   base=mix(base,livery1.rgb,livery1.a);
   float soaked=smoothstep(-.03,.09,high-ball.z);
   // Water fills the scratches.
   vec3 mar=worn(local.xy/(1.+abs(local.z))*.42+wish.x*vec2(.37,.61))*(1.-.75*soaked);
   vec3 fall=vec3(mar.yz,0.);fall-=local*dot(fall,local);
   vec2 lean=vec2(dot(fall,Lu),dot(fall,Lv));
   vec3 n=normalize(ball-.05*(lean.x*U+lean.y*V));
   // Mirror images break where the skin does.
   vec2 seen=at-.12*lean;seen*=min(1.,inversesqrt(max(.01,dot(seen,seen))));
   vec2 spot=(card.xy+card.z*.5+seen*(card.z*.5-2.))/atlas;
   vec4 K=textureLod(glaze,spot,0.),S,I=textureLod(image,spot,0.);
   vec4 around=tent(spot,atlas);
   S=.5*(textureLod(shine,around.xy,0.)+textureLod(shine,around.zw,0.));
   vec3 key=key.rgb;
   vec4 fleck=flecks(local);
   float plain=max(0.,dot(local,sun))*S.a,lit=plain,open=S.a,whole=1.,gloss=1.,shone=0.;
   if(WOOD){
    // Growth rings about a pith that runs off centre through the ball.
    vec2 pith=local.xz+vec2(.42,.23)+.16*(fleck.rg-.5)+.05*sin(2.*local.y);
    float ring=length(pith)*(kind==3?7.5:6.)+1.1*fleck.g,late=fract(ring);
    float line=mix(smoothstep(.05,.8,late)*smoothstep(1.,.86,late),.5,smoothstep(.25,.7,fwidth(ring)));
    float pore=texture(grain,vec2(atan(pith.y,pith.x)*1.3,local.y*.32)+wish.x*.1,-.5).a;
    base*=.55+.85*line*line+.3*(fleck.r-.4)-.22*smoothstep(.72,.95,pore);
    base+=base*vec3(.5,.24,.1)*line*(1.-night*.6);
    }else if(kind==8)base*=mix(.12,.5,coat1.a);
   else if(kind==10){
    float band=abs(local.y+.23*local.z);
    base=mix(base*mix(.35,.8,coat1.a),vec3(.32,.38,.5),smoothstep(.66,.7,band)*.5);
    base*=.86+.14*sin(130.*band);
    vec3 pole=style.w<0.?vec3(.01,.55,.95):vec3(1.,.2,.03);
    float mark=1.-smoothstep(.02,.034,abs(band-.61));
    base=mix(base,pole,mark);
    deep+=pole*mark*(.12+.5*night);
    }else base*=kind==6?.4:.1;
   // Bored through. Look down the hole to the wall the ray would meet.
   if(WOOD&&int(wish.x)%3!=1){
    vec3 axis=normalize(vec3(.29+.18*sin(wish.x*4.),.2*cos(wish.x),1.));
    float bore=length(cross(local,axis)),hole=1.-smoothstep(.15,.17,bore);
    if(bore<.3){
     if(hole>0.){
      vec3 o=local-axis*dot(local,axis),v=axis*dot(Le,axis)-Le;
      float a=max(1e-4,dot(v,v)),h=dot(o,v),t=(-h+sqrt(max(0.,h*h-a*(dot(o,o)-.028))))/a;
      float sunk=abs(t*dot(Le,axis));
      vec3 wall1=-normalize(o+v*t+1e-5);
      vec3 inner=base*(key*max(0.,dot(wall1,sun))*exp(-5.*sunk)+K.rgb*.35*exp(-2.4*sunk));
      base=mix(base,vec3(0),hole);deep+=inner*hole;gloss*=1.-hole;whole=1.-hole;
     }
     // The chamfer round it catches the lamp on its far lip.
     float lip1=exp(-sq((bore-.19)*30.));
     vec3 outward=normalize(local-axis*dot(local,axis)+1e-5);
     lit=mix(lit,max(0.,dot(normalize(local-.8*outward),sun))*open,lip1*.8);
    }
   }
   if(kind<7||soaked>0.){
   // Pores and droplets, on a map of the piece folded at its equator.
   vec2 skin1=local.xy/(1.+abs(local.z));
   vec2 shift=sun.xy*.012;
   float porous=WOOD?1.:kind==5||kind==6?.55:0.;
   skin1+=.11*(fleck.rg-.5);
   float open1=smoothstep(.4,.62,fleck.g),open2=smoothstep(.62,.42,fleck.r);
   float pit=bubble(skin1*8.)*.8*open1,fine=bubble(skin1*19.+.4)*.55*open2;
   float lifted=bubble((skin1-shift)*8.)*.8*open1;
   // Dry, a pore is a dark pit in a dull skin. Wet, the skin darkens and
   // turns glossy, and every pore holds a drop that catches the lamp.
   base*=1.-porous*(pit+fine)*.5;
   lit=clamp(lit+(pit-lifted)*mix(-.55*porous,.4,soaked)*open,0.,1.4);
   base=mix(base,base*base*.75+base*.32,soaked*(kind<7?.8:.2));
   shone=soaked*(max(0.,pit-lifted)*1.5+.25*pit*pit);
   }
   if(style.y>0.){
    vec2 tiled=unroll(local);
    vec4 near=textureLod(gels,tile(bead,tiled,GELSIDE.),0.);
    float d=near.x,wide=1.5*fwidth(d);
    if(d>-.27){
    vec3 hue=textureLod(dyes,tile(bead,tiled,DYESIDE.),0.).rgb;
    if(style.y>1.5){
     // Cut in with a chisel: an upright wall in flat facets down to a floor
     // that keeps the skin. Follow the eye to that floor. Where it lands
     // outside the mark, the wall stood in between.
     float charge=(mix(.16,1.9,night)*(sq(max(0.,(plain+.5)/1.5))*seat+.35*K.a)+.1)*ultra*wish.w,inside=smoothstep(0.,max(.02,wide),d)*whole;
     if(inside>0.){
      const float DEEP=.2;
      float up=dot(local,Le),way=up-sqrt(max(0.,up*up-DEEP*(2.-DEEP)));
      vec3 floor1=normalize(local-way*Le);
      vec4 low=textureLod(gels,tile(bead,unroll(floor1),GELSIDE.),0.);
      float down=clamp(d/max(1e-3,d-low.x),0.,1.);
      float wall=smoothstep(.012,-.012,low.x);
      vec3 lean1=mix(near.yzw,low.yzw,down);
      vec3 facet=normalize(floor(normalize(lean1+1e-4)*1.9+.5)+.3*local);
      float glint=fract(sin(dot(facet,vec3(41.3,17.7,29.1)))*917.3);
      // The wall glows from its foot. The floor takes some of that light, and
      // the shadow of the rim.
      vec3 fire=hue*charge*(.35+.95*down)*(.55+.9*glint)+.1*sq(charge*down);
      fire+=hue*key*max(0.,dot(facet,sun))*.3+key*pow(max(0.,dot(reflect(-Le,facet),sun)),14.)*.5;
      float shaded=smoothstep(-.06,.05,low.x+dot(low.yzw,sun)*DEEP/max(.3,dot(floor1,sun)));
      float spill=exp(-7.*max(0.,low.x));
      vec3 bed=base*.8;
      base=mix(base,mix(bed,vec3(0),wall),inside);
      lit=mix(lit,max(0.,dot(floor1,sun))*open*shaded,inside);
      deep=mix(deep,mix(deep*.6+hue*charge*spill*.55,fire,wall),inside);
      S.rgb*=1.-inside*mix(.55,.9,wall);
     }
     // The worn arris round it catches the lamp, and lets a little glow out.
     float arris=smoothstep(max(.035,wide),0.,abs(d-.01))*whole;
     lit+=arris*.5*max(0.,dot(normalize(local-.7*near.yzw/max(1.,length(near.yzw))),sun))*open;
     deep+=(1.-inside)*whole*hue*charge*.22*exp(12.*min(0.,d));
    }else{
    float thick=swell(d);
    // How the skin of the gel falls away, over a small step.
    vec3 slope=near.yzw*(swell(d+.03)-thick)*1.667;
    float edge=smoothstep(0.,max(.05,wide),d)*whole;
    vec3 relief1=normalize(local-(slope-local*dot(slope,local))*edge);
    // Violet from the key lamp and from a second tube circling the bowl. Gel
    // is translucent, so the light wraps past its edge.
    float first=max(0.,(dot(relief1,sun)+.22)/1.22)*(.25+.75*open);
    float second=max(0.,(dot(relief1,tube)+.22)/1.22);
    float violet=(sq(first)*seat+.8*sq(second))*K.a+.9*max(0.,K.b-key.b*plain);
    float rimmed=4.*thick*(1.-thick),load=.65+.6*fleck.g;
    float glow=violet*load*(.5+.5*thick+.55*rimmed)*mix(.05,2.,night)*ultra*wish.w;
    base=mix(base,hue*mix(.5,.05,night)+.05,edge*mix(.8,.92,night));
    lit=mix(lit,max(0.,dot(relief1,sun))*open,edge);
    // Thick gel saturates to a paler core, and stains what lies around it.
    deep=mix(deep,vec3(0),edge)+edge*(hue*glow+.12*sq(glow));
    deep+=(1.-edge)*whole*hue*pow(max(0.,1.+3.7*min(0.,d)),2.5)*violet*.3*night*ultra*wish.w;
    // Gel is glossier than what it lies on, and hides the light inside.
    S.rgb*=WOOD?1.+edge*(1.-soaked):1.-.6*edge*float(kind<8);
    }}
   }
   // Neighbours in the mirror. Dull skins blur their outline, wet ones do not.
   float blurred=max(.75*fwidth(I.a),(kind<7?.5:.04)*(1.-.9*soaked)+.3*mar.x);
   S.rgb+=I.rgb*smoothstep(-blurred,blurred,I.a);
   if(MARBLE){
    float grazing=pow(1.-dot(n,E),3.);
    vec3 clear,R=ribbon(local,refract(-Le,local,.68),diffuse(b.xy+ball.xy*b.w)*.25+.01,clear);
    R*=mix(vec3(1.),.15+2.*livery1.rgb,livery1.a);
    S.rgb=S.rgb*mix(clear,vec3(1.),grazing)+R*(1.-grazing);
   }
   // The lamp's own reflection is drawn here, where its corners stay sharp.
   if(dot(ball,shiny)>.94){
    vec3 skin=coating(kind,soaked);
    float facing=dot(n,E);
    S.rgb+=window(2.*facing*n-E,skin.y+.12*mar.x)*open*(skin.x+(1.-skin.x)*pow(1.-facing,5.))*skin.z*(1.-.65*mar.x);
    // Hairs that happen to face the lamp shine in rings about it.
    float hair=dot(normalize(ball-1.6*(lean.x*U+lean.y*V)),shiny);
    S.rgb+=key*open*mar.x*sq(smoothstep(.93,1.,hair))*(kind<7?.05:.16);
   }
   // Worn metal and glaze lose their mirror to a dull bloom.
   S.rgb*=1.-(kind==10?.45:.25)*mar.x;
   base+=mar.x*(kind==10?.16:.03)*(1.-coat1.a*.5);
   deep+=night*ultra*mar.x*K.a*vec3(.004,.03,.05);
   c=base*max(vec3(0),K.rgb+key*(lit-plain))+deep+S.rgb*gloss+shone*lit*key*.35;
  }
  vec3 near1=vec3(0),dir=-E;
  bool foamy=froth>.03&&ball.z<max(level+.3,high+.03);
  if(lap>-.1||foamy)near1=diffuse(b.xy+ball.xy*b.w);
  if(lap>-.1){
  c=drowned(c,lap,ball,ragged,near1,dir);
  }
  if(foamy){
  // Foam rides the edge as a crescent. When the water sinks, some of it stays
  // on the wet skin and bursts.
  vec2 fizz=ball.xy*3.6+b.xy*9.;
  float cells=bubble(fizz*2.3)*.75+bubble(fizz*4.7+.4)*.6;
  float width=.03+.13*froth;
  float crescent=exp(-sq((lap-.02)/width))*smoothstep(.04,.4,froth);
  float left1=smoothstep(0.,.05,-lap)*(1.-smoothstep(level,high+.02,ball.z))*froth;
  float cover1=smoothstep(.42,.75,crescent*(1.25-.45*cells)+.1*crescent)+.75*left1*smoothstep(.5,.8,cells);
  vec3 white=mix(vec3(.95,1.,.98),vec3(.5,.58,1.45),night)*(.45+.55*max(0.,dot(normalize(ball+vec3(0.,0.,.4)),SUN)))*(.75+.35*cells)*skylight+near1*.5;
  c=mix(c,white,min(1.,cover1)*.92);
  }

  color=shown(c,cover);
 }`.replaceAll('GELSIDE',gelSide).replaceAll('DYESIDE',dyeSide),outline());
 // A slime: a solid of revolution whose squared width is a cubic in its height,
 // so a ray meets it where a cubic is zero. The same few lines find where light
 // enters, and after it bends, where it leaves. Its space has the foot at the
 // origin, y along its axis up to 2, and the face towards positive z.
 const gelled=`
 // Its own axes in the room; from the eye's picture into its space; the ray,
 // the lamp and its colours, thin and deep.
 flat IO mat3 B;
 flat IO vec3 across,down,foot,ahead,lampward,hot,rind;
 // How far its top trails behind, its frost, how tall it stands, and its
 // eyelids: 1 open. Below zero it sleeps, with a bubble that big at its nose.
 flat IO vec4 jelly;
 flat IO float own;
`;
 const upright=outline(gelled.replaceAll('IO','out'),`
  jelly=texelFetch(pieces,ivec2(bead,18),0);
  own=wish.x*2.399;
  // It leans back a little, so that the eye sees over its shoulders.
  float roll=.75*jelly.x;
  vec3 E=cross(U,V),rise=sin(roll)*U-cos(roll)*V,fit=vec3(sqrt(jelly.z),1./jelly.z,sqrt(jelly.z));
  B=mat3(cos(roll)*U+sin(roll)*V,.94*rise+.342*E,.94*E-.342*rise);
  across=U*B*fit;down=V*B*fit;foot=vec3(0.,.86,0.)*fit;ahead=normalize(-E*B*fit);
  lampward=normalize(SUN*B);
  hot=pow(shade.rgb,vec3(.7));rind=-log(clamp(shade.rgb,.015,.93))*.55;`);
 const flesh=`
 const vec3 GIRTH=vec3(5.4,-8.6,3.2);
 // Where a ray enters, side -1, or leaves, side 1. Low is how far it stays
 // outside, below zero when it hits.
 float body(vec3 o,vec3 d,float side,out float low){
  float A=.5*o.y,B=.5*d.y;
  vec4 c=vec4(dot(o.xz,o.xz)-A*(GIRTH.x+A*(GIRTH.y+A*GIRTH.z)),2.*dot(o.xz,d.xz)-B*(GIRTH.x+A*(2.*GIRTH.y+3.*A*GIRTH.z)),
              dot(d.xz,d.xz)-B*B*(GIRTH.y+3.*A*GIRTH.z),-GIRTH.z*B*B*B);
  float k=sqrt(max(1e-4,c.z*c.z-3.*c.w*c.y)),mid=-c.y/(c.z+k);
  low=c.x+mid*(c.y+mid*(c.z+mid*c.w));
  float s=mid+side*sqrt(max(0.,-low)/k);
  for(int i=0;i<2;i++){
   float slope=c.y+s*(2.*c.z+3.*c.w*s);
   s-=side*(c.x+s*(c.y+s*(c.z+s*c.w)))/max(side*slope,.05);
  }
  return s;
 }
`;
 const slimes=g.pass(surface+gelled.replaceAll('IO','in')+`
 uniform sampler2D flakes,larder;
`+crumbling+`
`+flesh+`
 vec3 skin(vec3 p){float t=.5*p.y;return normalize(vec3(p.x,-.25*(GIRTH.x+t*(2.*GIRTH.y+3.*t*GIRTH.z)),p.z));}
 vec3 around(vec3 from,vec3 d){
  if(d.z>0.)return indoors(d,.06);
  vec2 q=from.xy+d.xy*min(1.2,.35/max(.02,-d.z));
  float net=texture(grain,q*.49+vec2(.018,.009)*clock).b;
  return diffuse(q)*(.45+3.*net*net)+mix(vec3(.01,.1,.14),vec3(.002,.006,.05),night)*skylight;
 }
 void main(){
  vec3 o=at.x*across+at.y*down+foot,d=ahead;
  // The bubble at its nose is a film: clear in the middle, milky and coloured
  // towards the edge, with a window and its image in it. It shades the skin
  // behind it, and stands out past the body.
  vec3 blown=vec3(0);
  float shade1=1.,film=0.,rim1=0.,glint=0.;
  if(jelly.w<-.02){
   float R=-jelly.w,side=fract(own*.37)<.5?-1.:1.,a=.2*sin(clock*.31+own)-.5*jelly.x+.05*side;
   vec3 nose=vec3(.99*sin(a),.93+.05*sin(clock*.23+own),.99*cos(a)),v=o-nose-R*vec3(.72*side+jelly.x,-.3,.62),near1=v-d*dot(v,d);
   vec2 across1=near1.xy;
   float q1=R*R-dot(near1,near1);
   shade1=1.-.3*smoothstep(1.5*R,.8*R,length(across1-vec2(0.,-.18*R)));
   if(q1>0.){
    vec3 m=normalize(near1-d*sqrt(q1)),M=B*m,E=cross(U,V);
    float graze=1.-sqrt(q1)/R;
    film=smoothstep(0.,.1*R*R,q1);rim1=graze*graze;
    vec3 sheen=spectrum(fract(.9*graze+.3*m.y+.05*clock+own)),pale=mix(hot,vec3(.8,.95,1.1),.65)*(.45*key.rgb*wish.w+diffuse(b.xy)*.8+.22);
    glint=smoothstep(.09,.05,length(across1/R-vec2(-.38,.42)))+.5*smoothstep(.07,.03,length(across1/R-vec2(.42,-.45)));
    blown=pale*(.13+1.1*rim1)+sheen*pale*1.3*smoothstep(.15,.6,graze)*smoothstep(1.,.7,graze)+around(b.xyz+b.w*(at.x*U+at.y*V),B*reflect(d,m))*rim1*.6+vec3(1.9,1.9,2.)*glint;
   }
  }
  float low;
  float s=body(o,d,-1.,low);
  float cover=smoothstep(0.,max(fwidth(low),.001),-low);
  vec3 p=o+d*s;
  float veil1=min(1.,.13+.6*rim1+glint);
  if(low>=0.||p.y>2.1){color=shown(blown/veil1,film*veil1);return;}
  vec3 n=skin(p);
  // The skin quivers.
  n=normalize(n+.09*(texture(grain,p.xy*.11+own+vec2(.021,.013)*clock).rgb-.5));
  vec3 way=refract(d,n,.74);
  float unused,len=max(0.,body(p,way,1.,unused));
  vec3 q=p+way*len,back=skin(q);
  // What it wears runs right through it.
  vec3 col=hued(vec3(p.x,p.y-.95,p.z)),hot=pow(col,vec3(.7)),rind=-log(clamp(col,.015,.93))*.55,E=cross(U,V),home=b.xyz+b.w*(at.x*U+at.y*V),near=diffuse(b.xy),lit=key.rgb*wish.w;
  float stop=len;
  vec3 pearl=vec3(0);
  float held=0.;
  for(int i=0;i<5;i++){
   vec4 it=texelFetch(pieces,ivec2(bead,19+i),0);
   vec3 v=p-it.xyz;
   float r=it.w;
   float h=dot(v,way),q1=h*h-dot(v,v)+r*r,x=-h-sqrt(max(q1,0.));
   if(q1<=0.||x<0.||x>stop)continue;
   vec3 m=(v+way*x)/r;
   float graze=1.+dot(m,way);
   vec3 shown=mix(hot,spectrum(fract(float(i)*.29+own)),.55),mirror=reflect(way,m);
   bool hollow=i%3==1;
   vec3 tone1=(hollow?hot*.25:shown*(.25+.75*max(0.,dot(m,lampward)))*(lit*.5+hot*.7))
     +shown*graze*graze*1.6+vec3(3.)*smoothstep(.9,.97,dot(mirror,lampward));
   held=smoothstep(0.,.25*r*r,q1)*(hollow?.45+.55*graze:1.);
   pearl=tone1;stop=x;
  }
  // What lies behind, bent by the way out. The colour deepens with the jelly
  // on the way.
  vec3 leave=refract(way,-back,1.35);
  leave=dot(leave,leave)>.5?leave:reflect(way,back);
  float gather=.5-.5*dot(back,lampward);
  vec3 c=exp(-rind*len)*(min(around(home,B*leave),1.2)*.5+lit*.25*gather);
  c=mix(c,pearl*exp(-rind*.6*stop),held);
  float seen=mix(len,stop,held);
  // Light from the lamp within, gathered along the way to there.
  vec3 v=p-vec3(-.12,.5,-.05);
  float h=dot(v,way),off=sqrt(max(.045,dot(v,v)-h*h)),glow1=(atan((seen+h)/off)-atan(h/off))/off;
  c+=hot*col*glow1*.05*wish.w;
  c+=hot*exp(-11.*off*off)*step(-h,seen)*.3*wish.w;
  // Haze in the jelly takes the lamp from its side.
  float wrap=max(0.,.4+.6*dot(n,lampward)),haze=1.-exp(-.55*seen);
  c+=haze*col*(lit*.24*wrap*wrap+min(near,1.)*.16);
  // Turned from the lamp it stands darker, which gives it its form.
  c*=.3+1.05*sq(max(0.,.25+.75*dot(n,lampward)));
  // The body gathers the lamp into a crescent on its far side.
  float away=-dot(n.xy,normalize(lampward.xy));
  c+=hot*lit*1.5*smoothstep(.3,.72,away)*smoothstep(1.02,.8,away)*smoothstep(.1,.5,p.y);
  // Something it has swallowed, seen through the jelly, crumbles and lights its
  // edges as it goes.
  vec4 meal=texelFetch(pieces,ivec2(bead,27),0);float eaten=0.;
  if(meal.w>0.){
   vec4 of=texelFetch(pieces,ivec2(bead,28),0);
   float x=(meal.z-p.z)/min(way.z,-.2),c1=cos(of.z),s1=sin(of.z);
   vec2 at1=(p.xy+way.xy*x-meal.xy-vec2(jelly.x*.2,0.))/meal.w;
   at1=vec2(at1.x,-at1.y)+.05*sin(3.*at1.yx+clock*vec2(1.3,1.1));
   at1=vec2(c1*at1.x+s1*at1.y,c1*at1.y-s1*at1.x);
   if(x>0.&&max(abs(at1.x),abs(at1.y))<1.28){
    vec4 it=texture(larder,vec2((of.x+.5+at1.x/2.6)/8.,.5+at1.y/2.6));
    float left=crumble(at1,of.w,of.y),bright=left-crumble(at1,of.w,of.y+.07);
    vec3 seep=mix(vec3(1.),exp(-rind*x),.45);
    eaten=it.a*left;
    c*=1.-.35*left*smoothstep(1.25,.5,length(at1));
    c=mix(c,it.rgb/max(it.a,.05)*seep*1.5+col*.1,eaten*.96)+(1.-it.a)*it.rgb*seep*left+hot*it.a*bright*1.8;
   }
  }
  // Glitter on two sheets through the body. Each swirls its own way.
  for(int k=1;k>=0;k--){
   float deep=float(k),x=(.45-.62*deep-p.z)/min(way.z,-.2);
   vec2 at2=p.xy+way.xy*x,swirl1=at2-vec2(0.,.8);
   at2=swirl1+.07*sin(2.7*swirl1.yx+clock*vec2(.47,.36)+deep*2.)+clock*(deep-.5)*vec2(.016,.009)-vec2(jelly.x*.25*deep,0.);
   vec4 it=texture(flakes,at2/(2.15-.45*deep)+deep*vec2(.37,.53)+wish.x*vec2(.318,.173));
   it.rgb/=max(it.a,.01);
   vec2 tilt=2.*it.rg-1.+.38*sin(clock*(.5+it.b)+it.b*vec2(41.,57.))+vec2(jelly.x,0.);
   vec2 over=tilt-lampward.xy*.8-n.xy*.3,within=tilt+vec2(at2.x,at2.y+.3)*.7;
   vec2 beam=max(vec2(0.),1.-vec2(1.3*dot(over,over),1.6*dot(within,within)));
   float flash=dot(beam*beam*beam*beam,vec2(1.,.7));
   vec3 foil=mix(hot,spectrum(fract(it.b*3.+.4*dot(tilt,n.xy))),.6);
   float inside=smoothstep(0.,.12,x)*smoothstep(0.,.12,seen-x);
   c=mix(c,c*.35+foil*(.05+10.*flash)/(1.+rind*.5*max(0.,x)),it.a*inside*.95*(1.-.75*eaten));
  }
  // The face, on the skin. It looks round, slowly, and where it is going.
  float wide=atan(p.x,p.z)-.2*sin(clock*.31+own)+.5*jelly.x,high=p.y-.98-.05*sin(clock*.23+own);
  float px=fwidth(p.x)+.002;
  hood=vec2(.2*sin(clock*.31+own)-.5*jelly.x,.05*sin(clock*.23+own));
  if(abs(high+.05)<.32&&abs(wide)<.8){
  float half1=sign(wide);
  vec2 eye=vec2(wide-.47*half1,(high-.04)/max(.06,jelly.w));
  float lid=length(eye/vec2(.15,.185));
  float dark=smoothstep(1.+px*6.,1.-px*6.,lid);
  if(jelly.w<0.){
   // Shut in two soft arcs.
   vec2 e=vec2((wide-.47*half1)/.15,high+.015);
   float line1=abs(e.y-.065*e.x*e.x+.035)-.02*(1.-.55*e.x*e.x);
   dark=smoothstep(px,-px,line1)*step(abs(e.x),1.1);
  }
  vec3 ink=col*.03+vec3(.01,.004,.004)+col*.4*smoothstep(-.02,-.17,eye.y)*smoothstep(1.,.75,lid);
  float shine=smoothstep(.052+px,.052-px,length(eye-vec2(.05,.075)))+smoothstep(.028+px,.028-px,length(eye+vec2(.055,.075)));
  c=mix(c,mix(ink,vec3(1.5,1.4,1.15),min(1.,shine)*step(.5,jelly.w)),dark);
  faced=dark;
  vec2 lip=vec2(abs(wide)-.062,high+.17);
  float curl=lip.y<0.?abs(length(lip)-.062):length(vec2(abs(lip.x)-.062,lip.y));
  float smile=smoothstep(.016+px,.016-px,curl);
  c=mix(c,ink,smile);
  float cheek=length(vec2(abs(wide)-.6,high+.17)/vec2(.15,.075)),blush=.6*smoothstep(1.+px*8.,.5,cheek);
  c=mix(c,(hot+vec3(.75,.42,.3))*.8*mix(vec3(1.),vec3(.95,.8,1.05),night),blush);
  // On paper it is drawn in the same ink, on a paler patch.
  glued.rgb=mix(glued.rgb,vec3(1.),.45*smoothstep(1.,.3,length(vec2(wide/.79,(high+.05)/.31))));
  faced=max(max(faced,smile),blush);rosy=blush;
  }
  // Wet all over: the room and the lamp in the skin, and the waterline.
  vec3 N=B*n,mirror1=reflect(-E,N);
  float facing=max(0.,-dot(d,n)),fresnel=.04+.96*pow(1.-facing,5.);
  c=c*(1.-fresnel)+around(home,mirror1)*fresnel+window(mirror1,.035)*(fresnel+.045);
  vec3 cool=mix(vec3(.5,1.,1.15),vec3(.14,.4,1.3),night)*skylight+near*.7*(1.-skylight);
  float line=.09+.03*sin(4.*p.x+clock*1.3+own);
  c=mix(c,c*.4+near*.5+col*.12,smoothstep(line+.03,line-.05,p.y));
  c+=cool*exp(-sq((p.y-line)*32.))*(.35+.65*max(0.,.6-.4*n.x))*.6;
  // Out in space a little frost creeps in from its outline. With time it grows
  // in ferns over all of it but the eyes, up from the foot and down from the crown.
  float cold=grown(16.5,19.),ice1=jelly.y;
  if(cold+ice1>0.){
   vec4 fern=texture(grain,p.xy*.55+own),fine=texture(grain,p.xy*2.3+p.z*.7);
   float rime=smoothstep(.5,.95,1.-facing+.5*(fern.r-.5)+.45*(fine.g-.5));
   float clear1=smoothstep(.2,.38,length(vec2(abs(wide)-.47,high-.04)))*smoothstep(.1,.3,length(vec2(wide,high+.17)));
   float grow=1.5*ice1-.62+.42*abs(p.y-.95)+.9*(fern.r-.5)+.7*(fine.g-.5)-.35*abs(fern.g-.5);
   rime=max(rime,smoothstep(.0,.34,grow)*(.55+.45*fine.b)*clear1*step(.001,ice1));
   cold=max(cold,min(1.,3.*ice1));
   vec3 icy=(key.rgb*.5+near*.6+mix(vec3(.4),vec3(.1,.13,.3),night))*vec3(.8,.93,1.)*(.55+.9*fine.r);
   c=mix(c,icy,rime*.62*cold)+key.rgb*rime*cold*1.2*smoothstep(.78,.9,fine.a);
  }
  c=mix(c*shade1,c*shade1*(1.-.6*rim1)+blown,film);
  // Where the body ends, the film goes on.
  float out1=(1.-cover)*film*veil1;
  c=(c*cover+blown/veil1*out1)/max(cover+out1,.001);cover+=out1;
  outward1=N;color=shown(c,cover);
 }`,upright);
 // How far inside its outline each spot lies, for the clouds to be cut by. See stand.
 const girths=g.pass(surface+gelled.replaceAll('IO','in')+flesh+`
 void main(){
  vec3 o=at.x*across+at.y*down+foot;
  float low,s=body(o,ahead,-1.,low),y=o.y+ahead.y*s;
  // Mist laps over its foot.
  float off=low/max(length(vec2(dFdx(low),dFdy(low))),1e-4);
  // Its fur stands out past it.
  if(int(mixed.x)==${fluffKind}&&mixed.w<=0.)off-=.19/fwidth(at.x);
  // Its face is held up to the eye.
  color=y>2.1?vec4(-1):vec4(b.z+b.w*max(.8,1.4-.6*dot(at,at))-3.*max(0.,off-.2),-1.,.5-.25*off,mix(.4,1.,smoothstep(.05,.8,y)));
 }`,upright);
 // A bar of soap: a rounded box with a crest pressed into both faces, found by
 // stepping to it. Its space is the bar's own, z up, in radii.
 const barred=`
 flat IO vec3 across,down,start,ahead,lampward,X,Y,Z;
`;
 const soaps=g.pass(surface+barred.replaceAll('IO','in')+`
 const vec3 HALF=vec3(.66,.34,.1);
 const float ROUND=.23;
 float far(vec3 p){vec3 q=abs(p)-HALF;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-ROUND;}
 // How deep the crest is pressed: a ring, with a moon over two waves.
 float crest(vec2 p){
  float ring=abs(length(p/vec2(1.62,1.))-.38)-.022;
  float moon=max(length(p-vec2(0.,.09))-.15,.125-length(p-vec2(.065,.13)));
  float wave=abs(p.y+.14+.03*sin(p.x*21.))-.018;
  return smoothstep(.022,-.022,min(ring,min(moon,max(wave,abs(p.x)-.27))));
 }
 void main(){
  vec3 o=at.x*across+at.y*down+start,p;
  float s=0.,low=9.,near1=0.;
  for(int i=0;i<18;i++){
   float d=far(o+ahead*s);
   if(d<low){low=d;near1=s;}
   s+=max(d,.004);
   if(d<.002||s>2.4)break;
  }
  float px=fwidth(at.x)*1.2;
  float cover=smoothstep(px,.0,low-.002);
  if(cover<=0.){color=vec4(0);return;}
  p=o+ahead*near1;
  vec3 q=max(abs(p)-HALF,0.),n=normalize(sign(p)*q+1e-5);
  float flat1=smoothstep(.9,.99,abs(n.z)),press=0.;
  if(flat1>0.){
   const float e=.014;
   press=crest(p.xy)*flat1;
   n=normalize(n+flat1*sign(n.z)*vec3(crest(p.xy+vec2(e,0.))-press,crest(p.xy+vec2(0.,e))-press,0.)*.85);
  }
  vec3 N=n.x*X+n.y*Y+n.z*Z,home=b.xyz+b.w*(p.x*X+p.y*Y+p.z*Z),E=cross(U,V);
  // Milled soap keeps the streaks of its making.
  vec2 vein=texture(grain,p.xy*vec2(.13,.31)+p.z*.1+wish.x*.37).rg;
  vec3 col=hued(vec3(p.x,p.y*1.7,p.z))*mix(vec3(.86),vec3(1.14,1.12,1.1),smoothstep(.36,.62,vein.x+.25*(vein.y-.5)));
  // Wax: light enters, wanders and comes out softened, most where it is thin.
  float wrap=max(0.,.35+.65*dot(n,lampward)),thin=length(q)/ROUND*(1.-abs(n.z));
  vec3 light=diffuse(home.xy+N.xy*b.w*.4),room=mix(vec3(.3,.36,.4),vec3(.05,.045,.16),night)*skylight;
  vec3 c=col*(key.rgb*(.62*wrap*wrap+.1)+light*.85+room*(.6+.4*N.z));
  c+=pow(col,vec3(1.7))*thin*(key.rgb*.2+light*.35);
  c*=1.-.3*press;
  // Wet, and slick with it.
  vec3 out1=reflect(-E,N);
  float fresnel=.05+.8*pow(1.-max(0.,dot(E,N)),5.);
  c=c*(1.-fresnel)+sky(out1,.1)*fresnel;
  c+=spectrum(fract(.4+1.3*dot(E,N)+vein.x))*fresnel*.35;
  float under=smoothstep(.02,-.03,home.z);
  c=mix(c,c*.45+light*.5,under);
  outward1=N;color=shown(c,cover);
 }`,outline(barred.replaceAll('IO','out'),`
  vec4 rock=texelFetch(pieces,ivec2(bead,18),0);
  vec3 E=cross(U,V);
  float turn1=finish(bead).y;
  Z=normalize(vec3(-rock.xy,1.));X=normalize(cross(vec3(-sin(turn1),cos(turn1),0.),Z));Y=cross(Z,X);
  mat3 B=mat3(X,Y,Z);
  across=U*B;down=V*B;start=E*B*1.2;ahead=-E*B;lampward=SUN*B;`));
 // Moulded plastic that glows by itself, and nightlights. Flat, even light
 // comes out of the pale parts, and what is dark between them only catches it.
 const glows=g.pass(surface+worn+`
 float star(vec2 v,float r){
  float a=atan(v.x,v.y),part=1.2566;
  a=abs(mod(a+.5*part,part)-.5*part);
  vec2 q=length(v)*vec2(sin(a),cos(a))-vec2(0.,r);
  return dot(q,normalize(vec2(.69,.45)));
 }
 void main(){
  float far=dot(at,at),px=fwidth(at.x)*1.3;
  float cover=smoothstep(1.+px*.4,1.-px,sqrt(far));
  if(cover<=0.){color=vec4(0);return;}
  float h=sqrt(max(0.,1.-far));
  vec3 E=cross(U,V),n=at.x*U+at.y*V+h*E,L=at.x*Lu+at.y*Lv+h*cross(Lu,Lv),home=b.xyz+b.w*n;
  vec3 hue=hued(L),near=diffuse(home.xy+n.xy*b.w*.5);
  vec3 marks=worn(L.xy*.45+L.z*.2+wish.x*.37);
  float mist1=texture(grain,L.xy*.3+L.z*vec2(.21,.13)+wish.x*.29).r;
  // shine: how much of the glow leaves here. seam: a groove. deep: how much
  // plastic it came through, which takes everything but the green.
  float shine=1.,seam=0.,rim=0.,deep=0.;
  px=max(px,.004);
  if(style.x==14.){
   // A paper globe in a float, on dark ribs that meet under a cap.
   float ring=n.z+.16,edge=smoothstep(-px,px,ring);
   vec3 heart=vec3(0.,0.,-.05)-n;
   float through=max(0.,dot(normalize(heart),-E));
   shine=edge*(.42+1.5*through*through*through)*(.85+.3*mist1);
   float a=atan(n.y,n.x)-finish(bead).y,round1=length(n.xy);
   seam=max((1.-edge)*(.5+.5*sin(n.z*70.)),max(smoothstep(.016+px,.01,abs(sin(3.5*a))*round1/3.5)*step(.2,round1),smoothstep(.02+px,.012,abs(round1-.2))));
   shine*=mix(.22,1.,smoothstep(.2-px,.2+px,round1))*(.86+.14*sin(asin(clamp(n.z,-1.,1.))*34.));
   rim=exp(-sq((ring-.02)*26.));
  }else{
   float which=mod(wish.x,3.);
   if(which<1.){
    // Stickers of stars on a dark ball.
    shine=0.;
    float best=9.;vec3 heart=vec3(0,0,1);float id=0.;
    for(int i=0;i<16;i++){
     float t=float(i),z=1.-(2.*t+1.)/16.,a=t*2.39996+wish.x;
     vec3 c=vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z);
     float d=distance(L,c);
     if(d<best){best=d;heart=c;id=t;}
    }
    vec3 x=normalize(cross(heart,abs(heart.z)<.8?vec3(0,0,1):vec3(1,0,0))),y=cross(heart,x);
    vec2 v=vec2(dot(L,x),dot(L,y));float s=sin(id*3.1+wish.x),c=cos(id*3.1+wish.x);
    float d=star(mat2(c,-s,s,c)*v,.2+.1*fract(id*.618));
    shine=smoothstep(px,-px,d)*(.9+.2*fract(id*.41));
    seam=.25*smoothstep(.03,0.,d)*(1.-shine);
   }else{
    // Drops spread evenly over the ball: craters of a small moon, or the
    // knobs of an urchin shell between its ribs.
    if(which<2.){
     float brim=0.,floor1=0.;
     for(int i=0;i<18;i++){
      float t=float(i),z=1.-(2.*t+1.)/18.,a=t*2.39996+wish.x*1.7,wide=.1+.2*fract(t*.618+wish.x*.31);
      float d=distance(L,vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z))/wide;
      floor1=max(floor1,smoothstep(1.,.7,d));
      brim=max(brim,exp(-sq((d-1.05)*6.)));
     }
     shine=.8-.55*floor1+.45*brim;
     deep=.9*floor1;
    }else{
     float around=atan(L.y,L.x),flat1=length(L.xy),rib=abs(sin(5.*around));
     float row=asin(clamp(L.z,-1.,1.))*7.,knob=length(vec2((rib-1.)*2.2,fract(row)-.5));
     float valley=smoothstep(.34,.06,rib)*smoothstep(.12,.3,flat1);
     shine=.72-.5*valley+.6*smoothstep(.34,.2,knob)*smoothstep(.15,.35,flat1);
     deep=valley;
     seam=.6*smoothstep(.12,.09,flat1);
    }
   }
   // Handled: the glow is patchy, and scratches have rubbed it thin.
   shine*=(.78+.36*mist1)*(1.-.45*smoothstep(.25,.8,marks.r));
  }
  shine*=(1.-.93*seam);
  float lit=max(0.,dot(n,SUN));
  vec3 room=mix(vec3(.24,.33,.38),vec3(.03,.03,.1),night)*skylight*(.6+.4*n.z);
  vec3 pale=mix(vec3(.8,.84,.7),hue,livery.x<0.?.22:.85),dark=style.x==14.?vec3(.05,.07,.06):vec3(.035,.03,.05);
  vec3 body=mix(dark,pale,clamp(shine,0.,1.));
  vec3 c=body*(key.rgb*lit*.8+near*.75+room);
  // The glow itself is the same from every side. It only thins at the brink.
  float strong=wish.w*(style.x==14.?1.5:.5);
  vec3 out1=style.x==14.?mix(hue,vec3(1.),.28*shine*min(1.,strong)):pow(hue,vec3(1.25+1.1*max(deep,1.-h)))*(1.-.45*max(deep,1.-h));
  c+=out1*shine*strong*(.86+.14*h);
  // Its own light creeps over the dark parts beside it.
  c+=hue*strong*(1.-clamp(shine,0.,1.))*(.025+.05*mist1+.3*rim);
  // Moulded gloss.
  vec3 mirror=reflect(-E,normalize(n-.25*(marks.g*U+marks.b*V)));
  float fresnel=.04+.7*pow(1.-h,5.);
  c=c*(1.-fresnel)+(mirror.z>0.?sky(mirror,.08+.2*marks.r):near)*fresnel;
  // Wet where the water has been.
  vec3 stand=standing(n,rag(n));
  float lap=stand.x-n.z,wet=smoothstep(-.01,.03,lap);
  c=mix(c,c*.55+near*.35,wet);
  c+=(near*.7+hue*strong*.25+room)*exp(-sq((lap+.01)*30.));
  color=shown(c,cover);
 }`,outline());
 // A present: a soft box in paper, a satin ribbon round it, and a bow of four
 // stiff loops that swings on its knot. Its space is its own, z up, in radii.
 const parcel=`
 flat IO vec3 across,down,start,ahead,lampward,X,Y,Z,size;
 flat IO vec2 swing;
`;
 const gifts=g.pass(surface+parcel.replaceAll('IO','in')+`
 float seam(){return size.z-max(.24,.4*size.z);}
 float sheer(vec2 p){return min(abs(p.x),abs(p.y));}
 float box(vec3 p){
  // A lid stands out past the box it closes.
  float cut=seam(),half1=.5*(size.z+(p.z>cut?-cut:cut));
  vec2 wide=size.xy-(p.z>cut?0.:.08);
  vec3 q=abs(p-vec3(0.,0.,cut+(p.z>cut?half1:-half1)))-vec3(wide,half1)+.115;
  float d=length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-.115;
  if(p.z<=cut)d=min(d,max(max(abs(p.x)-wide.x,abs(p.y)-wide.y),abs(p.z-cut+.1)-.1));
  // The ribbon pulls the paper in beside it, and lies on top.
  float t=sheer(p.xy);
  return d+.03*exp(-sq((t-.16)*13.))-.022*smoothstep(.125,.1,t);
 }
 float bow(vec3 p){
  p.z-=size.z;
  float tight=min(1.1,1.5*min(size.x,size.y));
  p/=tight;
  p.xy-=swing*(p.z+.04)*(1.+.8*(p.z+.04));
  vec2 q=mat2(.7986,.6018,-.6018,.7986)*p.xy;
  q=abs(q);if(q.y>q.x)q=q.yx;
  // One loop: a band bent into a drop, wider at its far end.
  vec2 v=vec2((q.x-.3)*.72,p.z-.17-.12*q.x);
  float ring=abs(length(v)-.165)-.018,wide=abs(q.y)-(.045+.22*q.x);
  float loop1=length(max(vec2(ring,wide),0.))+min(max(ring,wide),0.)-.014;
  float knot=length(p*vec3(1.,1.,1.25)-vec3(0.,0.,.09))-.105;
  return min(loop1*.8,knot)*tight;
 }
 // The bow stands on the lid: nearer the box than the lid's top, it is out of reach.
 float far(vec3 p){float d=box(p);return d<size.z-.05-p.z?d:min(d,bow(p));}
 void main(){
  vec3 o=at.x*across+at.y*down+start,p;
  // Only through the block that holds it and its bow.
  vec3 middle=vec3(0.,0.,.27),slow=1./ahead,t0=(middle-o)*slow,reach=abs((size+vec3(.12,.12,.33))*slow);
  vec3 in1=t0-reach,out2=t0+reach;
  float px=fwidth(at.x)*1.2,s=max(in1.x,max(in1.y,in1.z)),last=min(out2.x,min(out2.y,out2.z)),low=9.,near1=s;
  if(s>last){color=vec4(0);return;}
  for(int i=0;i<20;i++){
   float d=far(o+ahead*s);
   if(d<low){low=d;near1=s;}
   s+=max(d*.92,.35*px);
   if(d<.2*px||s>last)break;
  }
  float cover=smoothstep(px,.0,low-.2*px);
  if(cover<=0.){color=vec4(0);return;}
  p=o+ahead*near1;
  const vec2 e=vec2(.004,-.004);
  vec3 n=normalize(e.xyy*far(p+e.xyy)+e.yyx*far(p+e.yyx)+e.yxy*far(p+e.yxy)+e.xxx*far(p+e.xxx));
  bool tied=bow(p)<box(p),satin=tied||sheer(p.xy)<.112;
  vec3 N=n.x*X+n.y*Y+n.z*Z,home=b.xyz+b.w*(p.x*X+p.y*Y+p.z*Z),E=cross(U,V);
  float own=wish.x,kind=mod(own,4.),pixel=fwidth(at.x)*2.;
  // Paper: dots, stripes, or stars of snow, unrolled over the sides.
  vec2 q=abs(n.z)>.6?p.xy:abs(n.x)>abs(n.y)?p.yz:p.xz;
  vec3 paper=hued(p/size),pale=mix(vec3(.93,.9,.82),vec3(.78,.5,.12),step(4.,mod(own,7.)));
  if(dot(paper,vec3(1./3.))>.55)pale=vec3(.62,.05,.07);
  float print=0.;
  if(kind<1.){vec2 c=q*5.;c.x+=.5*mod(floor(c.y),2.);print=smoothstep(.24+pixel*4.,.24-pixel*4.,length(fract(c)-.5));}
  else if(kind<2.){float c=abs(fract((q.x+q.y)*2.7)-.5);print=smoothstep(.15-pixel*3.,.15+pixel*3.,c);}
  else if(kind<3.){
   vec2 c=q*3.1;c.x+=.5*mod(floor(c.y),2.);c=fract(c)-.5;
   float a=atan(c.y,c.x),l=length(c);a=abs(mod(a+.5236,1.0472)-.5236);
   vec2 v=l*vec2(cos(a),sin(a));
   float arm=max(abs(v.y)-.024,v.x-.36),barb=max(abs(v.y-abs(v.x-.2)*.0-(v.x-.16)*.9)-.022,max(.16-v.x,v.x-.27));
   print=smoothstep(pixel*3.,-pixel*3.,min(arm,barb));
  }
  // The box is wrapped in the lid's colours the other way about.
  bool below=p.z<seam();
  paper=mix(paper,pale,below?1.-print:print);
  vec4 fold=texture(grain,q*.21+own*.37);
  vec3 band=own-floor(own*.3333)*3.<1.?vec3(.8,.62,.2):own-floor(own*.3333)*3.<2.?vec3(.86,.84,.8):vec3(.62,.03,.06);
  if(distance(band,paper)<.35)band=vec3(.85,.66,.22);
  vec3 col=satin?dyed(band,p/size,2):paper;
  if(!satin)n=normalize(n+.16*(fold.rgb-.5));
  N=n.x*X+n.y*Y+n.z*Z;
  // The bow and the ribbon shade the paper by them.
  float shut=satin?1.:.62+.38*smoothstep(.1,.24,sheer(p.xy));
  if(!tied&&p.z>size.z-.14)shut*=.5+.5*smoothstep(.02,.4,bow(p+lampward*.12));
  if(below)shut*=.22+.78*smoothstep(0.,-.36,p.z-seam());
  float wrap=max(0.,.2+.8*dot(n,lampward));
  vec3 light=diffuse(home.xy+N.xy*b.w*.4),room=mix(vec3(.3,.36,.4),vec3(.05,.045,.16),night)*skylight;
  vec3 c=col*(key.rgb*wrap*.8*shut+light*.95*(.6+.4*shut)+room*(.55+.45*N.z)*shut);
  vec3 out1=reflect(-E,N);
  float turn1=max(0.,dot(E,N)),fresnel=.045+.6*pow(1.-turn1,5.);
  if(satin){
   // Satin shines in a streak across its threads.
   vec3 along=normalize(tied?vec3(-p.y,p.x,.2):abs(p.x)<abs(p.y)?vec3(1,0,0):vec3(0,1,0));
   vec3 half1=normalize(lampward-ahead);float t=dot(along,half1);
   c+=(col*.7+.3)*(key.rgb*.55+light*.7)*pow(max(0.,1.-t*t),22.)*shut;
   c+=col*light*.4;
  }
  c=c*(1.-fresnel)+sky(out1,satin?.16:.09)*fresnel*(satin?1.4:1.);
  c=immersed(c,home,mat3(U,.39*E-.92*V,.92*E+.39*V),-.3,cover);
  outward1=N;color=shown(c,cover);
 }`,outline(parcel.replaceAll('IO','out'),`
  vec4 rock=texelFetch(pieces,ivec2(bead,18),0);
  vec3 E=cross(U,V);
  float turn1=finish(bead).y;
  // Flat, tall, long and square ones, no two alike.
  size=1.13*normalize(.34+.74*fract((wish.x+.5)*vec3(.7548777,.5698403,.6180340)));
  // It leans back to show the box under its lid.
  Z=normalize(vec3(-rock.xy,1.)-.5*V);X=normalize(cross(vec3(-sin(turn1),cos(turn1),0.),Z));Y=cross(Z,X);
  mat3 B=mat3(X,Y,Z);
  swing=(vec3(rock.zw,0.)*B).xy;
  across=U*B;down=V*B;start=E*B*1.35;ahead=-E*B;lampward=SUN*B;`));
 // Glass from the tree, silvered inside: smooth kugels, ribbed ones, bunches
 // of grapes, balls with a star pressed into them, and painted bands. Each
 // hangs from a brass cap, turned with the ball.
 const ornaments=g.pass(surface+worn+`
 uniform sampler2D mirror;
 void main(){
  float far=dot(at,at),px=max(.004,fwidth(at.x)*1.3);
  vec3 E=cross(U,V),pole=vec3(dot(vec3(0,0,1),Lu),dot(vec3(0,0,1),Lv),dot(vec3(0,0,1),cross(Lu,Lv)));
  // Cap and loop, where they stand out beyond the glass.
  vec2 v=at-pole.xy*1.0;
  float w=length(vec3(v,0.)),capped=.0196+.0-dot(v,v);
  float disc=.17*.17-dot(v,v),capz=pole.z*1.0+sqrt(max(0.,disc));
  float ball=sqrt(max(0.,1.-far));
  bool cap=disc>0.&&(far>1.||capz>ball)&&pole.z>-.35;
  // The loop stands on the cap, seen as a ring drawn out along the pole.
  vec2 way=normalize(pole.xy+1e-4),l=at-pole.xy*1.24;
  l=vec2(dot(l,way),dot(l,vec2(-way.y,way.x)));l.x/=max(.35,length(pole.xy));
  float loop1=abs(length(l)-.085)-.02;
  bool hung=loop1<0.&&pole.z>-.3;
  float cover=max(smoothstep(1.+px*.4,1.-px,sqrt(far)),max(smoothstep(0.,px*.3,disc)*float(pole.z>-.35),smoothstep(px*.5,-px*.5,loop1)*float(pole.z>-.3)));
  if(cover<=0.){color=vec4(0);return;}
  vec3 hue=shade.rgb,near;
  if(cap||hung){
   vec3 n=normalize(vec3(cap&&!hung?v/.17:v*2.,.7)),m=n.x*U+n.y*V+n.z*E;
   vec3 home1=b.xyz+b.w*(at.x*U+at.y*V);
   near=diffuse(home1.xy);
   float around=atan(v.y,v.x);
   vec3 brass=vec3(.83,.56,.2)*(cap&&!hung?.75+.25*sin(around*16.):1.);
   brass=dyed(brass,vec3(v*3.,.7),2);
   vec3 c=brass*(key.rgb*max(0.,dot(m,SUN))*.6+near*.8+.7*sky(reflect(-E,m),.12));
   outward1=m;color=shown(c,cover);return;
  }
  vec3 n0=vec3(at,ball),L=at.x*Lu+at.y*Lv+ball*cross(Lu,Lv),bent=vec3(0);
  hue=hued(L);
  vec3 paint1=hue;
  float kind=mod(wish.x,5.),matt=0.,flat1=length(L.xy),around=atan(L.y,L.x),shut=1.;
  vec3 marks=worn(L.xy*.4+L.z*.2+wish.x*.37);
  vec3 K=vec3(0);
  if(kind<1.){
   // A kugel: thick old glass. Its silver has crazed and gone in spots.
   float craze=abs(texture(grain,L.xy*.55+L.z*vec2(.3,-.2)+wish.x*.3).r-.5);
   float gone=smoothstep(.64,.8,texture(grain,L.yz*.24+L.x*vec2(.12,.2)+wish.x*.17).g);
   shut=1.-.32*smoothstep(.02,.0,craze)-.55*gone;matt=.25*gone;
  }else if(kind<2.){
   // Ribs from pole to pole.
   float rib=sin(7.*around);
   K=normalize(vec3(-L.y,L.x,0.)+1e-4)*rib*.42*smoothstep(.12,.4,flat1);
   shut=.72+.28*abs(cos(3.5*around));
  }else if(kind<3.){
   // Grapes, laid in rows.
   float row=asin(clamp(L.z,-1.,1.))*4.2,r0=floor(row)+.5,many=max(1.,floor(6.2832*cos(r0/4.2)*4.2));
   vec2 q=vec2(fract(around/6.2832*many+.5*mod(floor(row),2.))-.5,row-r0);
   vec3 east=normalize(vec3(-L.y,L.x,0.)+1e-4),north=cross(L,east);
   K=(east*q.x+north*q.y)*1.45;shut=smoothstep(.62,.36,length(q))*.75+.25;
  }else if(kind<4.){
   // A star pressed in, silver and a second colour, in steps.
   float deep=L.x;
   if(deep>.42){
    vec2 q=L.yz;float r1=length(q),a=atan(q.y,q.x),pleat=abs(fract(a*1.9099)-.5)*2.;
    float star1=r1/(.62+.28*pleat);
    K=vec3(0.,q/max(r1,.02))*(-1.15)*smoothstep(.98,.9,star1)+vec3(0.,-q.y,q.x)/max(r1,.02)*(pleat>.5?.4:-.4)*sign(fract(a*1.9099)-.5)*step(star1,.95);
    float ring=fract(star1*3.);
    paint1=star1<1.?mix(vec3(.86,.87,.9),vec3(.8,.5,.1),step(.5,fract(star1*1.5))):hue;
    shut=star1<1.?.62+.38*smoothstep(0.,.3,ring):1.-.35*smoothstep(1.12,1.,star1);
   }
  }else{
   // Bands, with frost laid on in points.
   float z=L.z,wave=.09*abs(fract(around*1.2732)-.5);
   float line=smoothstep(px,-px,abs(abs(z)-.42)-.028)+smoothstep(px,-px,abs(z-wave*2.+.09)-.045);
   float ice=min(1.,line);
   vec4 sugar=texture(grain,L.xy*2.3+L.z*1.7);
   paint1=mix(hue,vec3(.9,.93,1.),ice);matt=ice*.9;
   K+=ice*(sugar.rgb-.5)*1.2;
  }
  vec3 n=n0;
  bent=K.x*vec3(Lu.x,Lv.x,cross(Lu,Lv).x)+K.y*vec3(Lu.y,Lv.y,cross(Lu,Lv).y)+K.z*vec3(Lu.z,Lv.z,cross(Lu,Lv).z);
  n=normalize(n+bent-.12*vec3(marks.gb,0.));
  vec3 N=n.x*U+n.y*V+n.z*E,home=b.xyz+b.w*(at.x*U+at.y*V+ball*E),out1=reflect(-E,N);
  near=diffuse(home.xy+N.xy*b.w*.5);
  float facing=max(0.,dot(E,N)),fresnel=pow(1.-facing,4.);
  // The mirror holds the room above, the water and its neighbours below.
  vec3 above=sky(out1,.05+.3*matt);
  vec2 there=home.xy+out1.xy/max(.3,abs(out1.z)+.25)*b.w*1.3;
  vec4 image=textureLod(mirror,tank(there),0.);
  float net=texture(grain,there*.49+vec2(.018,.009)*clock).b;
  vec3 low=diffuse(there)*(.5+2.6*net*net)+mix(vec3(.02,.16,.2),vec3(.004,.01,.05),night)*skylight;
  low=mix(low,image.rgb,image.a*.85);
  vec3 seen=mix(low,above,smoothstep(-.05,.45,out1.z));
  vec3 tint=mix(pow(paint1,vec3(1.15))*1.25,vec3(1.),.03+.75*fresnel);
  vec3 c=seen*tint*(1.-.75*matt)*1.15*shut;
  c+=paint1*(key.rgb*max(0.,dot(N,SUN))*(.16+.7*matt)+near*(.28+.6*matt)+mix(vec3(.05),vec3(.012,.01,.04),night)*skylight)*shut;
  c+=key.rgb*smoothstep(.965,.99,dot(out1,SUN))*(1.-matt)*1.1;
  // Frost and old silver catch the lamps in points.
  c+=matt*smoothstep(.8,1.,texture(grain,L.xy*6.+L.z*5.).a)*(key.rgb*1.4+near*2.);
  vec3 stand=standing(N,rag(N));
  float lap=stand.x-N.z,wet=smoothstep(-.01,.03,lap);
  c=mix(c,c*.6+near*.3,wet);
  c+=(near*.7+.1*skylight)*exp(-sq((lap+.01)*30.));
  outward1=N;color=shown(c,cover);
 }`,outline());
 // Hats, in the space of the slime below: it is two high, and y is up.
 // Hats against the size they would be to fit.
 const mini=.48;
 // How far hair lifts a hat off the head.
 const heaped1=` float perched(float hair){return hair<6.?0.:float[7](.46,.38,.28,.3,.2,.32,.4)[int(hair-5.5)];}`;
 const brimmed=surface+gelled.replaceAll('IO','in')+`
 flat in float which,tall,perch;
 const float MINI=${mini},SEAT=1.72;
 float rod(vec3 p,vec3 a,vec3 c,float ra,float rc){
  vec3 v=p-a,w=c-a;float h=clamp(dot(v,w)/dot(w,w),0.,1.);
  return length(v-w*h)-mix(ra,rc,h);
 }
 float fuse(float a,float c,float k){float h=max(0.,k-abs(a-c))/k;return min(a,c)-h*h*k*.25;}
 vec3 seat(vec3 p){
  float tilt=(which<1.5?.16:.07)*(fract(own*.37)<.5?-1.:1.)+.25*jelly.x;
  p.y-=SEAT+perch;p.xy=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p.xy;
  return p/MINI;
 }
 vec3 bloom(vec3 p){vec3 h=p-vec3(.24,.17,.44);h.xz=mat2(.88,.48,-.48,.88)*h.xz;return h;}
 // Distance, and what is there: 1 cloth, 2 its band or fur, 3 a berry, 4 a leaf.
 vec2 felt(vec3 p){
  float r=length(p.xz);
  if(which<1.5||which==3.){
   float curl=.12*sq(r/.78)*(.6+.4*abs(p.x)/max(r,.01));
   vec2 q=abs(vec2(r-.39,p.y-.06-curl))-vec2(.38,.012);
   float brim=(length(max(q,0.))+min(max(q.x,q.y),0.)-.022)*.8;
   float wide=.43+.07*sq((p.y-.1)/.75/tall);
   vec2 k=vec2(r-wide,abs(p.y-.06-.42*tall)-.42*tall);
   float crown=(length(max(k+.04,0.))+min(max(k.x+.04,k.y+.04),0.)-.04)*.95;
   vec2 found=vec2(min(brim,crown),1.);
   float band=length(max(vec2(r-wide-.018,abs(p.y-.17)-.075),0.))-.006;
   if(band<found.x)found=vec2(band,2.);
   if(which==3.){
    // A gold buckle on the band.
    vec3 h=abs(p-vec3(0.,.17,.47));
    float buckle=max(max(max(h.x-.13,h.y-.115),.065-max(h.x-.015,h.y)),h.z-.05);
    if(buckle<found.x)found=vec2(buckle,3.);
    return found;
   }
   vec3 h=p-vec3(.2,.2,.45);
   if(dot(h,h)>.16)return found;
   float berry=min(length(h),min(length(h-vec3(.085,.03,-.02)),length(h-vec3(.035,-.075,.02))))-.05;
   if(berry<found.x)found=vec2(berry,3.);
   vec3 f=h-vec3(-.02,.05,-.02);f.x=abs(f.x)-.13;f.xy=mat2(.9,.44,-.44,.9)*f.xy;
   float leaf=max(length(f*vec3(1.,1.9,1.))-.13+.02*abs(sin(f.x*40.)),abs(f.z)-.02);
   if(leaf*.7<found.x)found=vec2(leaf*.7,4.);
   return found;
  }
  if(which==4.){
   // A witch's: a wide brim gone wavy, and a cone that has slumped.
   float lag1=.5*jelly.x+.03*sin(clock*1.1+own),way=fract(own*.37)<.5?-1.:1.;
   vec2 q=vec2(r-.47,p.y-.05-.06*sin(3.*atan(p.z,p.x)+own)*r-.05*r*r);
   float brim=(length(max(abs(q)-vec2(.46,.008),0.))-.022)*.75;
   vec3 v=vec3(p.x*way,p.yz);
   float cone=rod(v,vec3(0.,.0,0.),vec3(.05,.6,-.02),.46,.24);
   cone=fuse(cone,rod(v,vec3(.05,.6,-.02),vec3(.2+lag1*way,.94,-.02),.24,.12),.08);
   cone=fuse(cone,rod(v,vec3(.2+lag1*way,.94,-.02),vec3(.46+2.*lag1*way,.98,.02),.12,.03),.06);
   vec2 found=vec2(min(brim,max(cone*.9,.04-p.y)),1.);
   float band=max(cone-.02,abs(p.y-.16)-.07);
   if(band<found.x)found=vec2(band,2.);
   vec3 h=abs(p-vec3(0.,.16,.46));
   float buckle=max(max(max(h.x-.12,h.y-.11),.06-max(h.x-.01,h.y)),h.z-.06);
   if(buckle<found.x)found=vec2(buckle,3.);
   return found;
  }
  if(which==5.){
   // A straw hat with a ribbon and a hibiscus.
   vec2 q=vec2(r-.47,p.y-.07+.13*r*r-.025*sin(2.*atan(p.z,p.x)+own)*r),k=vec2(r-.45+.12*p.y,abs(p.y-.18)-.2);
   float brim=(length(max(abs(q)-vec2(.46,.01),0.))-.02)*.85,crown=(length(max(k+.14,0.))+min(max(k.x,k.y)+.14,0.)-.14)*.95;
   vec2 found=vec2(min(brim,crown),1.);
   float band=max(crown-.018,abs(p.y-.13)-.06);
   if(band<found.x)found=vec2(band,2.);
   vec3 h=bloom(p);
   float l=length(h.xy),flower=max(l-.13-.13*abs(cos(2.5*atan(h.x,h.y))),abs(h.z-.5*l*l)-.018)*.7,stamen=rod(h,vec3(0.),vec3(.03,.05,.16),.022,.03);
   if(flower<found.x)found=vec2(flower,3.);
   if(stamen<found.x)found=vec2(stamen,4.);
   return found;
  }
  float side=fract(own*.37)<.5?-1.:1.,lag=.5*jelly.x+.04*sin(clock*1.3+own);
  p.x*=side;lag*=side;
  float cone=rod(p,vec3(0.,.02,0.),vec3(.06+.2*lag,.5,0.),.52,.34);
  cone=fuse(cone,rod(p,vec3(.06+.2*lag,.5,0.),vec3(.4+.6*lag,.78,.04),.33,.19),.2);
  cone=fuse(cone,rod(p,vec3(.4+.6*lag,.78,.04),vec3(.78+lag,.46,.12),.18,.09),.16);
  vec2 found=vec2(max(cone*.9,.05-p.y),1.);
  float fur=length(vec2(r-.54,p.y*.9-.05))-.15;
  fur=min(fur,length(p-vec3(.82+1.05*lag,.36,.13))-.17);
  if(fur*.8<found.x)found=vec2(fur*.8,2.);
  return found;
 }
 void main(){
  vec3 o=at.x*across+at.y*down+foot-ahead*1.4,p;
  float s=0.,low=9.,near1=0.,px=fwidth(at.x)*1.3;
  // Only through the ball that holds it.
  vec3 v=o-vec3(0.,SEAT+perch+.42*tall*MINI,0.);
  float along1=dot(v,ahead),inside=along1*along1-dot(v,v)+sq((.06+length(vec2(.95,.42*tall)))*MINI);
  if(inside<0.){color=vec4(0);return;}
  inside=sqrt(inside);s=near1=-along1-inside;
  for(int i=0;i<22;i++){
   p=seat(o+ahead*s);
   float d=felt(p).x*MINI;
   if(d<low){low=d;near1=s;}
   s+=max(d*.95,.35*px);
   if(d<.2*px||s>inside-along1)break;
  }
`;
 const crowned=placed+gelled.replaceAll('IO','out')+`
 flat out float which,tall,perch;
`+heaped1+`
 uniform int first;
 uniform float soft;
 void main(){
  place(int(texelFetch(pieces,ivec2(first+gl_InstanceID,16),0).x));
  float worn3=max(0.,texelFetch(pieces,ivec2(bead,26),0).w);
  which=mod(worn3,16.);perch=perched(floor(worn3/16.));
  if(which<.5){gl_Position=vec4(2.);return;}
  jelly=texelFetch(pieces,ivec2(bead,18),0);
  own=wish.x*2.399;
  // Half the top hats are stovepipes.
  tall=which<1.5?1.+1.1*max(0.,2.*fract((wish.x+.5)*.7548777)-1.)+.3*step(.5,fract((wish.x+.5)*.7548777)):which==4.?1.3:1.;
  float roll=.75*jelly.x;
  vec3 E=cross(U,V),rise=sin(roll)*U-cos(roll)*V,fit=vec3(sqrt(jelly.z),1./jelly.z,sqrt(jelly.z));
  B=mat3(cos(roll)*U+sin(roll)*V,.94*rise+.342*E,.94*E-.342*rise);
  across=U*B*fit;down=V*B*fit;foot=vec3(0.,.86,0.)*fit;ahead=normalize(-E*B*fit);
  lampward=normalize(SUN*B);
  hot=pow(shade.rgb,vec3(.7));rind=fit;
  // A square about the hat, over the top of its head.
  int k=gl_VertexID%6;
  vec2 q=vec2(k==1||k==2||k==4?1.:-1.,k==2||k==4||k==5?1.:-1.);
  vec3 top=B*((vec3(0.,1.72+perch+(.07+.45*tall)*${mini},0.)-foot)/fit);
  vec3 p=b.xyz+b.w*(top+${mini}*(q.x*(.9+.3*tall)*U+q.y*(.55+.45*tall)*V));
  gl_Position=vec4(project(tucked(p)),-.7*dot(b.yz+E.yz*b.w*1.2,camera.yz)/max(bounds.x,bounds.y)-.004-step(.01,perch)*.004,1.);
  vec3 eye=vec3(0.,camera.yz)/camera.w,o=(eye-b.xyz)/b.w,way=normalize(p-eye);
  o-=dot(o,way)*way;
  at=vec2(dot(o,U),dot(o,V));
 }`;
 const hats=g.pass(brimmed+`
  float cover=smoothstep(px,0.,low-.2*px);
  if(cover<=0.){color=vec4(0);return;}
  p=seat(o+ahead*near1);
  float kind=felt(p).y;
  const vec2 e=vec2(.006,-.006);
  vec3 n=normalize(e.xyy*felt(p+e.xyy).x+e.yyx*felt(p+e.yyx).x+e.yxy*felt(p+e.yxy).x+e.xxx*felt(p+e.xxx).x);
  vec4 weave=texture(grain,p.xy*1.3+p.z*.9);
  bool santa=which==2.;
  vec3 col=kind==1.?santa?vec3(.6,.012,.02):vec3(.018,.016,.024):kind==2.?santa?vec3(.86,.85,.82):vec3(.5,.02,.05):kind==3.?vec3(.75,.02,.02):vec3(.02,.2,.05);
  if(which==3.)col=kind==1.?vec3(.015,.2,.045):kind==2.?vec3(.012,.012,.014):vec3(.95,.6,.14);
  if(which==4.)col=kind==1.?vec3(.022,.014,.032):kind==2.?vec3(.26,.03,.5):vec3(.95,.6,.14);
  if(which==5.){
   // Straw is plaited in rings; the flower is deeper at its heart.
   float ring=length(p.xz)*20.+p.y*9.,l=length(bloom(p).xy),plait=.5+.5*sin(ring*3.1416)*sin(atan(p.z,p.x)*38.+3.1416*floor(ring));
   col=kind==1.?mix(vec3(.42,.24,.07),vec3(.9,.64,.27),plait):kind==2.?vec3(.02,.3,.32):kind==3.?mix(vec3(.45,.0,.06),mix(vec3(1.,.12,.2),vec3(1.,.5,.05),step(.5,fract(own*.61))),smoothstep(.02,.13,l)):vec3(1.,.72,.12);
  }
  col=dyed(col,vec3(p.x,1.6*p.y-.8,p.z),3);
  bool soft1=santa||kind==1.;
  if(santa&&kind==2.)n=normalize(n+.8*(weave.rgb-.5));
  float wrap=max(0.,(soft1?.3+.7*dot(n,lampward):dot(n,lampward))),facing=max(0.,-dot(n,ahead));
  vec3 N=B*n,E=cross(U,V),near=diffuse(b.xy+vec2(0.,-b.w*.7)+N.xy*b.w*.5);
  vec3 room=mix(vec3(.3,.36,.4),vec3(.06,.055,.17),night)*skylight;
  vec3 lit=key.rgb*wrap+near*.9+room*(.6+.4*N.z);
  // It stands in the slime's own light.
  lit+=hot*wish.w*(.10+.55*smoothstep(.35,-.05,p.y)*max(0.,.4-.6*n.y));
  vec3 c=col*lit*(.88+.24*weave.r);
  // Velvet and silk brighten where they turn away.
  float sheen=pow(1.-facing,santa?2.5:3.5);
  c+=(santa?col*.9+.02:which==5.?col*.5:vec3(.22,.21,.26))*sheen*(key.rgb*.45*wrap+near*.6+room*.6)*step(kind,1.5);
  if(!santa&&kind==1.&&which<1.5){vec3 h=normalize(lampward-ahead);c+=key.rgb*.22*pow(max(0.,1.-sq(dot(normalize(vec3(-p.z,0.,p.x)+1e-4),h))),10.)*pow(max(0.,dot(n,h)),6.);}
  if(!soft1||kind>2.5)c+=key.rgb*.6*pow(max(0.,dot(n,normalize(lampward-ahead))),60.);
  // Darker under the brim and in the folds.
  c*=.45+.55*clamp(felt(p+n*.12).x/.1,0.,1.);
  color=shown(c,cover);
 }`,crowned);
 // A hat stands clear of the clouds and the foam. See stand.
 const crests=g.pass(brimmed+`
  color=vec4(b.z+b.w*2.-3.*max(0.,low/px-.2),-1.,.6-.325*max(0.,low/px-.2),1.);
 }`,crowned);
 // A light that drifts in the air.
 // Flakes on their way down. Those high up are near the eye, large and faint.
 const snowfall=g.pass(common+lighting+`
 flat in vec4 flake;
 flat in vec2 spot;
 void main(){
  float r=length(uv);
  if(r>1.){color=vec4(0);return;}
  float arms=.5+.5*cos(6.*atan(uv.y,uv.x)+flake.w*6.);
  float a=mix(smoothstep(1.,.2,r),smoothstep(.25+.7*arms,.1+.5*arms,r),flake.z)*flake.x;
  color=vec4(stored(mix(vec3(.75,.85,.95),vec3(.1,.13,.34),night)*skylight+lamp()*.25+diffuse(spot)*.7),a);
 }`,common+`
 out vec2 uv;
 flat out vec4 flake;
 flat out vec2 spot;
 uniform vec2 scope;
 void main(){
  float i=float(gl_InstanceID);
  vec4 h=fract((i+.5)*vec4(.7548777,.5698403,.6180340,.3247180)+vec4(0.,0.,floor(i/7.)*.13,.5));
  float fall=fract(h.z+clock*(.045+.03*h.w)),z=1.15*(1.-fall);
  vec2 p=scope*1.12*(2.*fract(h.xy+vec2(.011,.004)*clock)-1.)+.035*vec2(sin(clock*(.7+h.w)+i),cos(clock*(.5+h.z)+2.*i));
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;spot=p;
  float near=1./(1.-dot(camera.yz,vec2(p.y,z))*camera.w),size=(.0065+.0105*h.w*h.w)*near*near;
  flake=vec4((.95-.55*smoothstep(.3,1.1,z))*smoothstep(0.,.07,fall)*smoothstep(1.,.93,fall)*(1.-grown(1.,5.)),0.,smoothstep(.011,.016,size),h.w);
  gl_Position=vec4(project(vec3(p,z))+uv*size*camera.x/bounds,0.,1.);
 }`);
 // Shards of ice adrift: plates with a bevel, thick enough to be blue.
 const shards=g.pass(common+lighting+`
 flat in vec4 floe;
 flat in float own;
 in vec2 spot;
 void main(){
  float first=-9.,second=-9.;vec2 side=vec2(0);
  for(int k=0;k<6;k++){
   float r1=fract(own*7.3+float(k)*.618),a=(float(k)+.7*r1)*1.0472;
   vec2 n=vec2(cos(a),sin(a));
   float d=dot(uv,n)-(.52+.42*fract(r1*17.3+own));
   if(d>first){second=first;first=d;side=n;}else second=max(second,d);
  }
  float px=fwidth(uv.x);
  // What stands under the water shows round it.
  float cover=smoothstep(px,-px,first),sunk=smoothstep(.13,.02,first);
  if(sunk<=0.){color=vec4(0);return;}
  float c1=cos(floe.z),s1=sin(floe.z);
  mat2 turn=mat2(c1,s1,-s1,c1);
  vec4 a=texture(grain,uv*.17+own*3.1),b=texture(grain,uv*.55+own*5.7);
  float bevel=smoothstep(-.17,-.03,first);
  vec3 n=normalize(vec3(turn*(side*bevel*1.1+.45*(a.gb-.5)+.2*(b.rg-.5)),1.));
  vec3 eye=normalize(vec3(0.,camera.yz)/camera.w-vec3(spot,0.)),r=reflect(-eye,n),near=diffuse(spot+n.xy*.08);
  vec3 room=mix(vec3(.4,.52,.6),vec3(.035,.06,.2),night)*skylight;
  float vein=smoothstep(.05,0.,abs(a.r-.5))*.6+smoothstep(.04,0.,abs(b.g-.52))*.25;
  vec3 blue=mix(vec3(.28,.66,.8),vec3(.7,.9,.97),clamp(.25+.5*b.r+vein,0.,1.));
  vec3 c=blue*(lamp()*(.2+.75*max(0.,dot(n,SUN)))+near*1.1+room);
  c+=sky(r,.05)*(.05+.5*pow(1.-max(0.,dot(eye,n)),4.))+lamp()*.9*pow(max(0.,dot(r,SUN)),70.);
  // Snow in the middle.
  float white=smoothstep(.0,.12,-first-.34+.5*(b.r-.5)+.3*(a.g-.5));
  c=mix(c,vec3(.86,.92,1.)*(lamp()*.7+near+room),white);
  vec3 deep1=vec3(.12,.5,.6)*(room+near*.8+lamp()*.15);
  color=vec4(stored(mix(deep1,c,cover)),mix(.45*sunk,mix(.8,.97,max(white,bevel)),cover)*floe.w);
 }`,common+`
 uniform vec4 floes[18];
 uniform sampler2D coast;
 out vec2 uv,spot;
 flat out vec4 floe;
 flat out float own;
 void main(){
  vec4 it=floes[gl_InstanceID];
  own=fract((float(gl_InstanceID)+.5)*.6180340);
  uv=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*1.1;
  spot=it.xy+it.w*(mat2(cos(it.z),sin(it.z),-sin(it.z),cos(it.z))*uv);
  // None over the beach.
  float deep=wall(it.xy)<0.?1.:smoothstep(-.02,-.035,textureLod(coast,ashore(.5+.5*project(vec3(it.xy,0.))),0.).a);
  floe=vec4(it.xy,it.z,deep*(1.-grown(.3,1.4)));
  gl_Position=vec4(project(vec3(spot,.008)),.9998,1.);
 }`);
 // Frost on the glass, from the edges of the picture inwards.
 const frost=g.pass(common+lighting+`
 uniform float snow;
 float ridge(vec2 p){return 1.-min(1.,2.4*abs(texture(grain,p).r-.5));}
 void main(){
  vec2 edge=(1.-abs(uv*2.-1.))*bounds;
  float in1=min(edge.x,edge.y)-.14*exp(-9.*(edge.x+edge.y));
  vec2 p=uv*bounds,bend=texture(grain,p*.4).rg-.5;
  float reach=.13*sqrt(snow)*(.35+1.7*texture(grain,p*.33+.3).g);
  float t=in1/reach;
  if(t>1.){color=vec4(0);return;}
  vec2 q=p+.12*bend;
  float fern=pow(ridge(q*1.1),7.)*.8+pow(ridge(q.yx*2.7+bend*.4),5.)*.55+pow(ridge(q*6.1+bend*.7),4.)*.35;
  float a=.4*pow(1.-t,4.)+smoothstep(.45,1.3,fern*(1.3-t))*sqrt(1.-t)*.7;
  vec2 at1=plane(uv*2.-1.);
  vec3 c=vec3(.8,.9,1.)*(mix(vec3(.62,.74,.84),vec3(.16,.22,.5),night)*skylight+lamp()*.14+diffuse(clamp(at1,-extent*.48,extent*.48))*.8);
  color=vec4(stored(c),min(.8,a));
 }`,`
 out vec2 uv;
 void main(){
  int side=gl_VertexID/6,k=gl_VertexID%6,turn=(side+(k==1||k==2||k==4?1:0))&3;
  vec2 q=vec2(turn==0||turn==3?-1.:1.,turn<2?-1.:1.)*(k==2||k==4||k==5?.72:1.);
  uv=q*.5+.5;gl_Position=vec4(q,0.,1.);
 }`);
 const wisp=g.pass(common+`
 flat in vec3 hue;
 void main(){
  float d=length(uv);
  if(d>1.){color=vec4(0);return;}
  float fade=sq(1.-d*d);
  color=vec4(hue*(5.*smoothstep(.187,.11,d)+.55*fade/(1.+14.*d*d)),0.);
 }`,common+`
 uniform vec4 wisps[9];
 uniform vec3 wispHues[9];
 out vec2 uv;
 flat out vec3 hue;
 void main(){
  vec4 it=wisps[gl_InstanceID];hue=wispHues[gl_InstanceID];
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  gl_Position=vec4(project(it.xyz)+uv*it.w*5.*camera.x/bounds,0.,1.);
 }`);
 // Suds, drawn as a relief that the eye's ray is stepped into. First the lie of
 // the heap over pool, rim and sea: puffs that ride the flow, piled on the
 // depth the solver keeps. Two patches take turns, so none is stretched for
 // long. Under a large bubble only a thin raft is left.
 const heap=g.pass(common+heaped+`
 uniform sampler2D lather,froth;
 uniform vec4 bubbles[14];
 uniform int settled;
 float puffs(vec2 p,float t,vec2 v,float set){
  float n=floor(t);
  return texture(froth,(p-v*(fract(t)-.5)*2.)*.4+n*vec2(.7549,.5698)+set).b;
 }
 void main(){
  vec2 dim=vec2(textureSize(lather,0)),p=(uv*2.-1.)*reach;
  vec4 it=cubic(lather,(uv*(dim-2.)+1.)/dim);
  float under=ledge(wall(p)),h=min(max(0.,it.r-under),1.5*it.g),t=clock*.41,fade=abs(2.*fract(t)-1.);
  vec2 v=it.ba*.5*min(1.,.25/(length(it.ba)+1e-4));
  float puff=mix(puffs(p,t,v,0.),puffs(p,t+.5,v,.37),fade);
  float loose=texture(grain,p*.33).r,billow=texture(froth,p*.15+.02*vec2(sin(clock*.07),cos(clock*.06))).b;
  // Puffs on billows. They stay in proportion to a low heap, and no taller on a high one.
  float m=min(h,.2+.3*h);
  h=h<=.0005?0.:max(0.,h+m*(.62*puff*(.55+.9*loose)-.3+1.5*min(1.,h*3.)*(billow-.45)));
  for(int i=0;i<settled;i++)h=mix(min(h,.032),h,smoothstep(.45,1.12,distance(p,bubbles[i].xy)/bubbles[i].w));
  color=vec4(under+h,puff,h,0.);
 }`);
 // The skin of the suds: small bubbles sit on large ones, thin walls part them
 // all, and each large one is clear in the middle. Slope, height, clearness.
 const lace=g.pass(`
 uniform sampler2D froth;
 void main(){
  vec4 a=texture(froth,uv*3.),large=texture(froth,uv);
  float clear=smoothstep(.12,.62,large.b);
  color=vec4(.5+.42*(a.rg-.5)+.95*(large.rg-.5),mix(a.b,.45+.55*a.b,clear),clear);
 }`);
 // How high each ball and bar stands along the line of sight. Past its outline
 // the height falls away within a texel or two but without a break, so a small
 // picture will do. What is no ball draws its own outline: see shown and girths.
 // Holds the height; that without slimes; how far inside the outline of what
 // rises out of the clouds, .5 on it and .25 a texel; and how much of it does.
 const stand=g.pass(common+`
 flat in vec4 b,form;
 flat in vec3 U,V;
 void main(){
  vec2 v=uv;
  float high;
  if(form.x==12.){
   v=vec2(dot(v,form.yz),dot(v,vec2(-form.z,form.y)))/vec2(.86,.54);
   v*=v;v*=v;
   float d=sqrt(sqrt(v.x+v.y));
   high=.32-max(30.,3./(b.w*fwidth(d)))*max(0.,d-.95);
  }else{
   float d=length(v);
   high=d<1.?sqrt(1.-d*d):(1.-d)*max(30.,3./(b.w*fwidth(d)));
   vec3 e=cross(U,V);
   high=v.x*U.z+v.y*V.z+high*e.z;
  }
  color=vec4(vec2(b.z+b.w*high),-1.,-1.);
 }`,common+`
 out vec2 uv;
 flat out vec4 b,form;
 flat out vec3 U,V;
 void main(){
  b=sphere(gl_InstanceID);
  vec4 f=finish(gl_InstanceID);
  vec3 e=normalize(vec3(0.,camera.yz)/camera.w-b.xyz);
  U=normalize(cross(vec3(0.,1.,0.),e));V=cross(e,U);
  vec2 way=vec2(dot(vec3(cos(f.y),sin(f.y),0.),U),dot(vec3(cos(f.y),sin(f.y),0.),V));
  form=vec4(f.x,normalize(way),0.);
  uv=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*1.5;
  gl_Position=${ownOutline.map(k=>`f.x==${k}.`).join('||')}?vec4(2.):vec4(project(pulled(gl_InstanceID,b.xyz+b.w*(uv.x*U+uv.y*V))),0.,1.);
 }`);
 // Then where each ray meets the heap, and the light there.
 const trace=g.pass(common+lighting+heaped+oily+`
 layout(location=1) out vec4 lie;
 layout(location=2) out vec4 place;
 uniform sampler2D heap,stand,lather;
 uniform float tall;
 float at(vec2 p){return textureLod(heap,field(p),0.).r;}
 void main(){
  vec2 p=plane(uv*2.-1.);
  vec3 eye=vec3(0.,camera.yz)/camera.w;
  vec2 lean=(eye.xy-p)/eye.z;
  // No side is so steep that the ray, falling this share of its height over
  // the heap, could pass through it.
  place=vec4(p,0.,0.);
  float z=tall,h=0.,share=1./(1.+2.6*length(lean));
  for(int i=0;i<11;i++){
   h=at(p+lean*z);
   float over=z-h;
   z-=over*share;
   if(over<.0015)break;
  }
  vec2 q=p+lean*z;
  vec4 on=textureLod(heap,field(q),0.);
  if(on.b<.0005){color=lie=vec4(0);return;}
  const float e=.024;
  vec2 grade=vec2(at(q+vec2(e,0.))-at(q-vec2(e,0.)),at(q+vec2(0.,e))-at(q-vec2(0.,e)))/(2.*e);
  // The heap shades itself, and its creases see less of the room.
  vec2 toward=SUN.xy/SUN.z;
  // How far what stands in the way of the lamp rises over its ray, by how far
  // off it is, so a shadow softens with distance. Puffs shade only what is near.
  float shaded=-1.,away=.03;
  for(int i=0;i<7;i++){shaded=max(shaded,((i<2?at(q+toward*away):textureLod(lather,field(q+toward*away),0.).r)-z)/away-1.);away*=1.5;}
  float open=1.-.36*smoothstep(-.7,.9,shaded),crease=on.g;
  vec3 n=normalize(vec3(-grade,1.3));
  // Light wanders through lather, so its shaded side stays bright.
  float lit=(.24+.76*sq(max(0.,.38+.62*dot(n,SUN))))*open;
  // The water's own light fades on the way up.
  vec3 around=diffuse(q+n.xy*(.06+.3*z))*(.35+.65*exp(-2.5*z)),room=mix(vec3(.13,.2,.25),vec3(.04,.045,.16),night)*skylight;
  vec3 c=lamp()*mix(.7,.5,night)*lit+(around*mix(.36,.62,night)+room*1.25)*(.62+.62*crease);
  // Light that sinks in comes back from the hollows a little bluer.
  c+=mix(vec3(.05,.13,.15),vec3(.07,.05,.24),night)*(1.3-crease-.5*open)*skylight;
  // It rises from the water and takes its colour along.
  vec4 dip=stained(q);
  c*=mix(vec3(1.),.25+dip.rgb,.75*dip.a);
  // Broad bands of petrol drift over the whole of it.
  c*=.9+.2*petrol(.5+1.3*texture(grain,q*.21+.01*clock).g);
  color=vec4(c+ultra*night*skylight*vec3(.004,.01,.025),on.b);
  lie=vec4(z,z-texture(stand,uv).r,grade);
  vec2 v=textureLod(lather,field(q),0.).ba;
  place=vec4(q,v*min(1.,.25/(length(v)+1e-4)));
 }`);
 // Last, bubble by bubble at full size, over water and pieces alike.
 const suds=g.pass(common+lighting+`
 uniform sampler2D suds1,lie,place,lace;
 void main(){
  vec4 light=texture(suds1,uv);
  if(light.a<.0015){color=vec4(0);return;}
  vec4 on=texture(lie,uv),spot=texture(place,uv);
  vec2 p=spot.xy,v=spot.zw;
  float t=clock*.41,n1=floor(t),n2=floor(t+.5),fade=smoothstep(.3,.7,abs(2.*fract(t)-1.));
  vec2 p1=p-v*(fract(t)-.5),p2=p-v*(fract(t+.5)-.5);
  vec4 a=mix(texture(lace,p1*.6+n1*vec2(.7549,.5698)),texture(lace,p2*.6+n2*vec2(.7549,.5698)+.37),fade);
  // On a steep side the skin is laid on from the side, or it would smear.
  vec2 lean=on.zw*on.zw;
  float slope=lean.x+lean.y,side=slope*slope/(1.+slope*slope),steep=1./(1.+slope);
  float fine=log2(abs(dFdx(p.x))*614.);
  if(side>.06)a=mix(a,mix(textureLod(lace,vec2(p.x,on.x)*.6+.63,fine),textureLod(lace,vec2(p.y,on.x)*.6+.21,fine),lean.x/slope),side);
  float clear=a.a,h=a.b;
  // Thin suds come apart into single bubbles, and so does their edge
  // against a piece.
  float cover=clamp(67.*light.a-3.7*(1.-h),0.,1.)*clamp(.33+110.*on.y+2.*(h-.6),0.,1.);
  if(cover<=0.){color=vec4(0);return;}
  vec3 n=normalize(vec3((a.rg-.5)*1.7*steep-.35*on.zw,1.));
  float skin=1.-max(0.,dot(n.yz,camera.yz));
  vec3 c=light.rgb*((.5+.6*max(0.,dot(n,SUN)))*(.66+.42*min(1.,2.*h))*(1.14-.4*clear)*mix(.86,1.15,night));
  // Each cap is a film: colour runs round its rim, and the lamp's window is
  // mirrored on the large ones.
  vec3 round1=fract((.4+.75*a.r+.3*h)*(1.-.5*skin)*vec3(1.538,1.852,2.222))-.5;
  c+=light.rgb*((.7-4.*round1*round1)*skin*1.3*steep);
  vec3 r=vec3(2.*n.z*n.xy,2.*n.z*n.z-1.);
  float ahead=dot(r,SUN);
  vec2 box=clamp(vec2(6.,3.6)-20.*abs(vec2(dot(r,RIGHT),dot(r,UP)))/max(.05,ahead),0.,1.);
  c+=lampHue*(.5*box.x*box.y*clear);
  c*=.72+.28*min(1.,20.*max(0.,on.y));
  // What is just under the skin shows through it.
  float thin=1./(1.+(14.-6.*clear)*max(0.,min(on.y,light.a)));
  color=vec4(stored(c),cover*(1.-(.5+.3*clear)*thin*thin));
 }`);
 // Large bubbles, in the foam and in the air: a film that is clear in the
 // middle, mirrors the sky at the brink on both its faces, and runs through
 // the colours of petrol as it drains.
 const bubble=g.pass(common+lighting+oily+`
 uniform sampler2D lie,suds1;
 uniform vec2 resolution;
 uniform float tall;
 flat in vec4 b,mood;
 flat in vec3 U,V;
 void main(){
  float a=atan(uv.y,uv.x),soft1=.012+.07*mood.y;
  float d=length(uv)/(1.+soft1*sin(2.*a+2.1*clock+9.*mood.w)+.6*soft1*sin(3.*a-1.6*clock+5.*mood.w));
  float px=fwidth(d),cover=smoothstep(1.+px,1.-px,d);
  vec2 at=uv/max(length(uv),1e-4)*min(d,1.);
  vec3 E=cross(U,V);
  float h=sqrt(max(0.,1.-dot(at,at)));
  vec3 n=at.x*U+at.y*V+h*E;
  // It bursts from one side, and is gone where the hole has been.
  float ragged=texture(grain,at*.4+mood.w).r;
  cover*=smoothstep(0.,.12,.5+.5*dot(at,vec2(.7,-.7))+.35*ragged+.25-1.7*mood.z);
  vec2 screen=gl_FragCoord.xy/resolution;
  if(tall>0.&&mood.x==0.){float front=b.z+b.w*n.z-texture(lie,screen).x;cover*=texture(suds1,screen).a>.002?smoothstep(-.02,.012,front):1.;}
  if(cover<=0.){color=vec4(0);return;}
  vec2 swim=at*.32+.05*vec2(sin(.4*clock+7.*mood.w),cos(.33*clock+4.*mood.w))+mood.w;
  float flow1=texture(grain,swim+.12*texture(grain,swim*.6-.013*clock).rg).g;
  float way=(.22+.42*(1.-n.y*.6-n.z*.3)+.75*(flow1-.3))*2.*sqrt(1.-(1.-h*h)/1.77);
  vec3 film=petrol(way);
  float edge=pow(1.-h,2.2),mirror1=.05+.95*edge;
  vec3 r=reflect(-E,n),r2=reflect(-E,normalize(vec3(0.)-at.x*U-at.y*V+(h+.2)*E));
  vec3 seen=sky(r,.05)+.55*sky(r2,.12),near=diffuse(b.xy+n.xy*b.w*1.8);
  vec3 c=seen*mirror1*mix(vec3(.75),film*1.5,.75);
  c+=(near*1.5+lamp()*.3+.1*skylight)*(film*(.05+.5*edge)+mix(.35,1.1,night)*smoothstep(.88,1.,length(at)));
  color=vec4(c,.06+.22*edge)*cover;
 }`,common+`
 uniform vec4 bubbles[14],moods[14];
 out vec2 uv;
 flat out vec4 b,mood;
 flat out vec3 U,V;
 void main(){
  b=bubbles[gl_InstanceID];mood=moods[gl_InstanceID];
  vec3 e=normalize(vec3(0.,camera.yz)/camera.w-b.xyz);
  U=normalize(cross(vec3(0.,1.,0.),e));V=cross(e,U);
  uv=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*1.16;
  gl_Position=vec4(project(b.xyz+b.w*(uv.x*U+uv.y*V)),0.,1.);
 }`);
 // Mist over the bowl, at a quarter of the resolution. It is five sheets that
 // hang at five heights and slide past each other as the eye would see them.
 // Billows are carved out of broad banks by finer ones, each sheet shades
 // those under it, and all of them take their colour from the light field, so
 // a glow is seen in the air above what gives it. The air itself is in air.js.
 const mist=g.pass(common+lighting+aerial+`
 uniform float haze;
 uniform sampler2D stand;
 void main(){
  vec3 eye=vec3(0.,camera.yz)/camera.w,ground1=vec3(plane(uv*2.-1.),0.);
  vec3 sum=vec3(0);
  float clear=1.;
  vec3 room=mix(vec3(.17,.24,.28),vec3(.03,.028,.12),night)*skylight;
  vec2 wind=vec2(.0061,-.0037)*clock;
  float thin=1.-grown(1.5,5.),top=0.;
  // Outlines finer than this picture's grid, softened over one step of it.
  vec2 step1=1./vec2(textureSize(stand,0));
  for(int i=0;i<4;i++)top+=.25*max(0.,texture(stand,uv+step1*vec2(i&1,i>>1)*2.-step1).r);
  if(thin>0.)for(int i=0;i<5;i++){
   float z=.74-.15*float(i);
   vec2 p=ground1.xy+(eye.xy-ground1.xy)*z/eye.z;
   vec2 way=wind*(1.+.35*float(i))+float(i)*vec2(.171,.093);
   vec2 bank=texture(grain,p*.105+way).rg;
   vec2 curl=(bank-.5)*.16;
   float billow=texture(grain,p*.31+curl-1.7*way).g,wisp=texture(grain,p*.83+2.*curl+way*2.3).r;
   float body=bank.r+.42*(billow-.5)+.2*(wisp-.5);
   float dense=smoothstep(.48,.68,body)*(.4+.12*float(i))*haze*thin*smoothstep(.1,-.1,top-z);
   // Light spreads and thins out on its way up, so the mist glows round a
   // lamp and leaves the lamp itself clear.
   vec3 light=textureLod(glow,.5+p/extent,1.+4.5*z).rgb*1.5/(1.+1.6*z)+room;
   // Thick parts face the lamp with a pale crest and keep a dark foot.
   light*=.3+1.5*smoothstep(.3,.8,.55*wisp+.45*billow);
   float a=1.-exp(-.36*dense);
   sum+=clear*a*light;
   clear*=1.-.75*a;
  }
  // Under them the air, in which the feet of things stand deeper than their tops.
  vec3 p=mix(ground1,eye,top/eye.z);
  float thick=(.2+.35*grown(1.,6.)-.46*grown(13.,17.))*haze*(.6+.8*texture(grain,p.xy*.16+wind).r)*smoothstep(.02,-.05,wall(p.xy));
  vec4 veil=air(eye,p,thick,textureLod(glow,.5+p.xy/extent,3.).rgb*.7);
  color=vec4(sum+clear*veil.rgb,1.-clear*(1.-veil.a));
 }`);
 // Clouds, seen from above: three sheets, lower in the picture the further off
 // it is. Whatever stands higher rises out of them.
 const clouds=()=>g.pass(common+lighting+clearing+`
 uniform sampler2D stand,gloom;
 void main(){
  vec3 eye=vec3(0.,camera.yz)/camera.w;
  vec2 ground1=plane(uv*2.-1.);
  float low=mix(.44,.055,grown(8.,15.)),thick=mix(.13,.05,grown(8.,15.)),top=clearing(texture(stand,uv));
  float edge=mix(.7,.485,grown(6.,12.)),clear=1.;
  vec3 sum=vec3(0),key=lamp()*mix(1.15,.5,night),sky1=mix(vec3(.5,.62,.75),vec3(.05,.07,.2),night)*skylight;
  for(int i=1;i>=0;i--){
   float z=low+thick*float(i),shown=smoothstep(.05,-.05,top-z);
   if(shown<=0.)continue;
   vec2 p=ground1+(eye.xy-ground1)*z/eye.z,at=p+.012*clock*vec2(1.,-.6);
   vec4 here=strata(at);
   float body=here.r+.16*(here.g-.5),a=smoothstep(edge+.06*float(i),edge+.06*float(i)+.13,body)*shown*grown(6.,9.);
   if(a<=0.)continue;
   float lit=clamp(.62+4.5*(here.r-strata(at+.05*normalize(SUN.xy)).r)+.26*float(i),0.,1.25);
   vec3 c=key*lit*lit+sky1*.8+diffuse(p)*.5/(1.+3.*z);
   // In space the mist takes over. See vapors.
   a*=.85-.85*grown(15.5,18.);sum+=clear*a*c;clear*=1.-a;
  }
  // Under them the shadows of the pieces, blue with what the sky still gives.
  vec2 open=texture(gloom,uv).ra;
  float dark=(1.-(1.-mix(.78,.74,night)*(1.-open.r))*(1.-.75*(1.-open.g)))*grown(5.,11.);
  sum+=clear*dark*sky1*.07;clear*=1.-dark;
  color=vec4(sum,1.-clear)*(1.-grown(18.5,20.5)*smoothstep(.1,.125,wall(ground1)));
 }`);
 // Boats, seen from above, each with its wake. x runs from the stern to the
 // bow, in halves of its length.
 const boats=()=>g.pass(common+lighting+`
 flat in vec4 craft;
 flat in vec2 at;
 void main(){
  float x=uv.x,y=abs(uv.y),kind=craft.x,own=craft.y;
  float wide=(kind<.5?.36:kind<1.5?.27:.15)*sqrt(max(0.,1.-pow(max(0.,x*.5+.5),kind<2.?3.:14.)))*step(-1.,x);
  float soft1=fwidth(uv.x),hull=smoothstep(soft1,-soft1,y-wide)*step(abs(x),1.);
  float back=max(0.,.6-x),spread=.1+.2*back,far=exp(-.42*back);
  float churn=texture(grain,at*.7+uv*vec2(.11,.17)).r;
  float wake=far*(smoothstep(.13+.05*back,0.,abs(y-spread))+.7*smoothstep(spread,0.,y)*step(x,-.9))*smoothstep(.35,.62,churn);
  vec3 key=lamp()*mix(1.6,.7,night),air=mix(vec3(.5,.6,.7),vec3(.03,.045,.13),night)*skylight+diffuse(at);
  vec3 c=vec3(.75,.85,.9);
  if(hull>0.){
   c=kind<.5?vec3(.36,.17,.07)*(y<wide-.09?.45:1.):kind<1.5?vec3(.8,.76,.68):own<.5?vec3(.32,.05,.035):vec3(.06,.09,.16);
   // A sail to one side; stacks of boxes, with the bridge at the stern.
   float sail=.5*smoothstep(.75,-.55,x)*step(-.6,x)*step(x,.75);
   if(kind>.5&&kind<1.5&&uv.y>-.05&&uv.y<sail)c=vec3(.95,.93,.86)*(.75+.5*uv.y);
   if(kind>1.5&&y<wide-.03&&x<.8&&x>-.7){
    vec2 box=floor(vec2(x*13.,uv.y*16.));float h=fract(sin(dot(box,vec2(12.99,78.2))+own*40.)*4375.5);
    c=(h<.3?vec3(.5,.09,.05):h<.55?vec3(.05,.2,.42):h<.75?vec3(.55,.32,.05):vec3(.42,.44,.42))*(.7+.4*h);
   }
   if(kind>1.5&&x<-.74&&x>-.9&&y<wide*.9)c=vec3(.85);
  }
  c*=key*.8+air;
  float lit=night*exp(-dot(uv-vec2(-.5,0.),uv-vec2(-.5,0.))*9.);
  float a=max(hull,min(.9,wake*1.3))*craft.z;
  color=vec4(c*a+vec3(1.,.62,.25)*lit*1.4*craft.z,a);
 }`,common+`
 uniform vec4 fleet[20],crews[20];
 out vec2 uv;
 flat out vec4 craft;
 flat out vec2 at;
 void main(){
  vec4 b=fleet[gl_InstanceID];
  craft=crews[gl_InstanceID];at=b.xy;
  uv=mix(vec2(-7.,-1.6),vec2(1.6,1.6),vec2(gl_VertexID&1,gl_VertexID>>1));
  vec2 way=vec2(cos(b.z),sin(b.z));
  gl_Position=craft.z>0.?vec4(project(vec3(b.xy+b.w*(uv.x*way+uv.y*vec2(-way.y,way.x)),0.)),0.,1.):vec4(2.);
 }`);
 return {pearl,snowfall,shards,frost,gifts,ornaments,hats,crests,girths,boats,clouds,slimes,soaps,glows,wisp,bubble,froth,lace,heap,stand,trace,suds,mist,...shoreShaders(g,common,lighting),...shadeShaders(g,common),...hairShaders(g,surface,placed,gelled,heaped1),...bathShaders(g,{common,surface,worn,outline}),...rayShaders(g,{common,lighting}),...sprinkleShaders(g,{common,lighting}),...fireShaders(g,{common,lighting}),...vaporShaders(g,common,lighting),...flightShaders(g,common,lighting),carry,under,cards,ground,cells,foam,flakes,wear,swirl,rim,glow,gel,water,mirror,core,skin,volume,rainbow,wood:piece(0),beads:piece(1),marbles:piece(2),gems:piece(3),contact,stray,medium,integrate,...festiveShaders(g,{common,lighting,surface,outline})}
}
