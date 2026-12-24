// Four 90° frusta in a 2x2 atlas. A texel stores RGB radiance and
// scalar transmission. Based on Freeman, Sannikov & Margel's 2D HRC
// and the ray extension method in github.com/Yaazarai/Volumetric-HRC.
function radiancePrograms({pass}){
 // One rectangle per quadrant, trimmed to the bowl. Outside it the medium is
 // opaque and dark, which is what an untouched texel already holds.
 const quadrant=`
 uniform int span,side,stride;
 uniform vec2 live;
 void main(){
  ivec2 lane=ivec2(gl_InstanceID&1,gl_InstanceID>>1);
  bool world=stride==0;
  vec2 reach=world||lane.y==0?live:live.yx;
  vec2 corner=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  vec2 at=clamp(float(side)*.5+corner*(float(side)*reach+2.),0.,float(side));
  float block=float(side);
  if(!world){
   float cut=at.x/float(span);
   at.x=(corner.x<0.?floor(cut):ceil(cut))*float(stride);
   block*=float(stride)/float(span);
  }
  gl_Position=vec4((at+vec2(lane)*vec2(block,side))/vec2(block,side)-1.,0.,1.);
 }`;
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
 }`,quadrant);
 const merge=pass(layoutCode+`
 uniform sampler2D segments,farther;
 vec3 distant(int x,int y,int index){
  if(x>=side||y<0||y>=side||span*2>=side)return vec3(0);
  return texelFetch(farther,lane*side+ivec2(x+index,y),0).rgb;
 }
 // Each cone stores its mean, keeping narrow angles representable
 // in half floats. Weight children by their arc.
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
  float through=1.;
  // The nearest cascade is the result. Write it in world coordinates, with
  // the axis swap undone before the mirror, so it can be filtered directly.
  if(span==1){
   through=texelFetch(segments,p,0).a;
   p=lane.y==0?p:p.yx;
   if(lane.x==1)p.x=side-1-p.x;
  }
  int plane=p.x/span,i=p.x%span;
  vec3 arc=atan(vec3(2*i,2*i+1,2*i+2)/float(span)-1.);
  float weight=(arc.y-arc.x)/(arc.z-arc.x);
  color=vec4(mix(edge(plane,p.y,i+1,2*i+1),edge(plane,p.y,i,2*i),weight),through);
 }`,quadrant);
 return {extend,merge}
}
function createRadiance(g,n,{extend,merge}=radiancePrograms(g)){
 const {target,draw,release}=g;
 const levels=Math.log2(n),size=2*n;
 const rays=[target(n,n)];
 for(let i=1;i<levels;i++)rays.push(target(2*(n+(n>>i)),size));
 const medium=rays[0];
 const cones=[target(size,size),target(size,size)];
 return {
  // A whole solve, or one part of it a frame: gather the rays, merge the far
  // half of them, then the near half. The fourth part is left to the caller.
  update(shader,uniforms,part){
   const live=uniforms.bounds.map(v=>Math.min(.5,(v+.05)/uniforms.extent));
   if(!part){
    draw(shader,medium,uniforms);
    for(let i=1;i<levels;i++)
     draw(extend,rays[i],{side:n,span:1<<i,stride:(1<<i)+1,live,source:rays[i-1]},4)
   }
   const middle=levels>>1,[first,last]=[[-1,0],[levels-1,middle],[middle-1,0],[-1,0]][part]??[levels-1,0];
   for(let i=first;i>=last;i--)
    draw(merge,cones[i%2],{side:n,span:1<<i,stride:i&&1<<i,live,segments:rays[i],farther:cones[1-i%2]},4);
   return cones[0]
  },
  dispose(){[...rays,...cones].forEach(release)}
 }
}
