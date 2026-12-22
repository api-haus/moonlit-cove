// Four 90° frusta in a 2x2 atlas. A texel stores RGB radiance and
// scalar transmission. Based on Freeman, Sannikov & Margel's 2D HRC
// and the ray extension method in github.com/Yaazarai/Volumetric-HRC.
function radiancePrograms({pass}){
 const layoutCode=`
 uniform int span;
 uniform int side;
 ivec2 lane;
 // Local coordinates travel left to right in all four quadrants.
 ivec2 world(ivec2 p){
  if(lane.x==1)p.x=side-1-p.x;
  return lane.y==0?p:p.yx;
 }
 vec4 fetchRay(sampler2D source, int width, int plane, int y, int index){
  int pitch=side+side/width;
  if(y<0||y>=side||plane*width>=side)return vec4(0,0,0,1);
  // The two unit rays share one medium cell for all four directions.
  // Read it in place instead of storing eight copies of the source.
  if(width==1)return texelFetch(source,world(ivec2(plane,y)),0);
  return texelFetch(source,lane*ivec2(pitch,side)+ivec2(plane*(width+1)+index,y),0);
 }
 vec4 joinLight(vec4 a, vec4 b){
  return vec4(a.rgb+a.a*b.rgb,a.a*b.a);
 }`;
 const extend=pass(layoutCode+`
 uniform sampler2D source;
 vec4 chain(int plane,int y,int lo,int hi){
  int d=span/2;
  return joinLight(fetchRay(source,d,2*plane,y,lo),
                   fetchRay(source,d,2*plane+1,y+2*lo-d,hi));
 }
 void main(){
  ivec2 p=ivec2(gl_FragCoord.xy),block=ivec2(side+side/span,side);
  lane=p/block;p-=lane*block;
  int plane=p.x/(span+1),index=p.x%(span+1);
  int lo=index/2,hi=(index+1)/2;
  color=.5*(chain(plane,p.y,lo,hi)+chain(plane,p.y,hi,lo));
 }`);
 const merge=pass(layoutCode+`
 uniform sampler2D segments,farther;
 vec3 distant(int x,int y,int index){
  if(x>=side||y<0||y>=side||span*2>=side)return vec3(0);
  return texelFetch(farther,lane*side+ivec2(x+index,y),0).rgb;
 }
 // Each cone stores its mean, keeping narrow angles representable
 // on normalized eight-bit targets. Weight children by their arc.
 vec3 edge(int plane,int y,int ray,int child){
  int dy=2*ray-span,x=plane*span;
  vec4 r=fetchRay(segments,span,plane,y,ray);
  if(plane%2==1)return r.rgb+r.a*distant(x+span,y+dy,child);
  vec4 both=joinLight(r,fetchRay(segments,span,plane+1,y+dy,ray));
  vec3 end=both.rgb+both.a*distant(x+2*span,y+2*dy,child);
  if(span*2>=side)return end;
  return .5*(distant(x,y,child)+end);
 }
 void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);lane=p/side;p-=lane*side;
  int plane=p.x/span,i=p.x%span;
  vec3 arc=atan(vec3(2*i,2*i+1,2*i+2)/float(span)-1.);
  float weight=(arc.y-arc.x)/(arc.z-arc.x);
  color=vec4(mix(edge(plane,p.y,i+1,2*i+1),edge(plane,p.y,i,2*i),weight),1.);
 }`);
 const resolve=pass(layoutCode+`
 uniform sampler2D light,previous,scene,flow;
 uniform float retain,extent;
 uniform vec2 bounds;
 void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);lane=p/side;p-=lane*side;
  // Resolve starts in world coordinates. Undo the axis swap before
  // the mirror, in reverse order to the ray-to-world transform.
  ivec2 local=lane.y==0?p:p.yx;
  if(lane.x==1)local.x=side-1-local.x;
  vec2 uv=(vec2(p)+.5)/float(side);
  vec2 q=(uv-.5)*extent;
  vec2 vel=(texture(flow,.5+.5*q/bounds).rg-128./255.)*2.55;
  vec2 shift=clamp(uv-vel*retain/extent,vec2(.5/float(side)),vec2(1.-.5/float(side)));
  vec4 old=texture(previous,(vec2(lane)+shift)*.5);
  float tr=texelFetch(scene,p,0).a;
  vec3 fresh=texelFetch(light,lane*side+local,0).rgb;
  float stable=(1.-smoothstep(.015,.13,abs(old.a-tr)))*(1.-smoothstep(.05,.4,length(fresh-old.rgb)));
  color=vec4(mix(fresh,old.rgb,retain>0.?.48*stable:0.),tr);
 }`);
 return {extend,merge,resolve}
}
function createRadiance(g,n,{extend,merge,resolve}=radiancePrograms(g)){
 const {target,draw,release}=g;
 const levels=Math.log2(n),size=2*n;
 const rays=[target(n,n)];
 for(let i=1;i<levels;i++)rays.push(target(2*(n+(n>>i)),size));
 const medium=rays[0];
 const cones=[target(size,size),target(size,size)];
 const history=[target(size,size),target(size,size)];
 let current=0;
 return {
  update(shader,uniforms,dt){
   draw(shader,medium,uniforms);
   for(let i=1;i<levels;i++)
    draw(extend,rays[i],{side:n,span:1<<i,source:rays[i-1]});
   for(let i=levels-1;i>=0;i--)
    draw(merge,cones[i%2],{side:n,span:1<<i,segments:rays[i],farther:cones[1-i%2]});
   draw(resolve,history[1-current],{side:n,scene:medium,light:cones[0],previous:history[current],
    flow:uniforms.flow,bounds:uniforms.bounds,extent:uniforms.extent,retain:dt});
   current=1-current;
   return history[current]
  },
  dispose(){[...rays,...cones,...history].forEach(release)}
 }
}
