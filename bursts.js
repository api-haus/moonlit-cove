// Sparks, rings and bursts: pictures out of one sheet, textures/bursts.avif, each
// laid flat in the pool or drawn out between two spots. All of them are light.
//
// What the sheet holds, as [x, y, w, h] in its own pixels: eight bolts, the ring,
// then a flash, a swirl, two spiders of sparks, a crack, a splash and two rounds.
const sheetSize=[1024,1280],burstTiles=[...Array.from({length:8},(_,i)=>[512*(i%2),128*(i>>1),512,128]),[0,512,512,512],[512,512,256,256],[768,512,256,256],[512,768,256,256],[768,768,256,256],[0,1024,256,256],[256,1024,256,256],[512,1024,256,256],[768,1024,256,256]];
const mostBursts=40,ringTile=8,flashTile=9,swirlTile=10,spiderTile=11,crackTile=13,splashTile=14,roundTile=15;
const burstShader=(common,lighting)=>[common+lighting+`
 uniform sampler2D bursts;
 flat in vec4 hue2;
 flat in float cut;
 in vec2 at;
 void main(){
  float v=texture(bursts,at).r;
  // It goes from its thin parts inward.
  v*=smoothstep(cut-.02,cut+.22,v+.02);
  vec3 c=hue2.rgb*v*(.55+.9*v)+vec3(1.,.97,.93)*v*v*v*.9;
  // By day there is no dark to shine in, so it dims what is behind it.
  float a=min(1.,v*1.3)*mix(.55,.12,night)*hue2.a;
  color=vec4(stored(c*hue2.a*mix(1.6,1.,night)),a);
 }`,common+`
 // Two ends and half its width, or the middle, how far it has worn off, its
 // turn and half its side. Then its light, and the tile with how strong it is.
 uniform vec4 burstAt[${mostBursts}],burstTo[${mostBursts}],burstHue[${mostBursts}];
 const vec4 tiles[${burstTiles.length}]=vec4[${burstTiles.length}](${burstTiles.map(([x,y,w,h])=>`vec4(${[(x+2)/sheetSize[0],(y+2)/sheetSize[1],(w-4)/sheetSize[0],(h-4)/sheetSize[1]].map(v=>v.toFixed(6)).join()})`).join()});
 flat out vec4 hue2;
 flat out float cut;
 out vec2 at;
 void main(){
  vec4 a=burstAt[gl_InstanceID],b1=burstTo[gl_InstanceID],h=burstHue[gl_InstanceID];
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);
  int tile=int(h.w);
  hue2=vec4(h.rgb,2.*fract(h.w));
  vec3 p;cut=0.;
  if(tile<8){
   vec2 way=b1.xy-a.xy;way=vec2(-way.y,way.x)/max(length(way),1e-4);
   p=mix(a.xyz,b1.xyz,q.x)+vec3(way*(2.*q.y-1.)*a.w,0.);
  }else{
   vec2 v=(2.*q-1.)*a.w;cut=b1.x;
   p=a.xyz+vec3(cos(b1.y)*v.x-sin(b1.y)*v.y,sin(b1.y)*v.x+cos(b1.y)*v.y,0.);
  }
  vec4 t=tiles[tile];at=t.xy+t.zw*q;
  gl_Position=vec4(project(p),0.,1.);
 }`];
// Fills the lists above for one frame, and tells how many there are. spot(id): x,
// y, z and size of a piece in the picture. lights: where they shine from.
function layBursts({under,shows,bolts},now,{params,spot,bounds,still}){
 const {burstAt,burstTo,burstHue}=params,lights=[];let n=0;
 const put=(at,to,hue,tile,strength)=>{
  if(n>=mostBursts||strength<=.004)return;
  burstAt.set(at,4*n);burstTo.set(to,4*n);burstHue.set([...hue,tile+Math.min(.499,strength/2)],4*n);n++
 };
 const flat=(x,y,z,side,turn,cut,hue,tile,strength)=>put([x,y,z,side],[cut,turn,0,0],hue,tile,strength);
 const t=still?0:now/1000;
 for(const [id,{path,done}] of under){
  const at=spot(id);
  if(!at)continue;
  const [x,y,z,r]=at,grown=1-(1-done)**2,side=r*(2.5-.75*grown),on=Math.min(1,4*done);
  flat(x,y,z+.3*r,side,.5*t+2*done,.55*(1-grown),path.hue,ringTile,on*(.45+.5*grown));
  flat(x,y,z+.3*r,1.5*r,-.9*t,.45-.3*grown,path.hue,swirlTile,.7*on*grown);
  lights.push([x,y,path.hue,.7*grown])
 }
 for(const {id,x:x0,y:y0,r:r0,hue,how,at,turn} of shows){
  const age=(now-at)/1000,[x,y,z,r]=spot(id)??[x0,y0,.1,r0],out=1-Math.exp(-3.4*age),fade=Math.max(0,1-age/1.6);
  if(age<0)continue;
  const soft=how==='tickle'?.55:1;
  flat(x,y,z+r,r*(1.2+(how==='tickle'?.7:2.1)*out),turn+.4*age,.1+.8*(1-fade),hue,flashTile,soft*Math.min(1,age/.07)*Math.exp(-2.6*age));
  flat(x,y,.03,r*(1.5+(how==='tickle'?.9:2.7)*out),turn-.5*age,.95*(1-fade),hue,ringTile,.8*soft*fade);
  const tile={spark:spiderTile,tickle:spiderTile+1,freeze:crackTile,hose:splashTile,dry:swirlTile}[how]??roundTile;
  flat(x,y,z+.8*r,r*(1.4+1.3*out),turn,.15+.8*(1-fade),hue,tile,soft*fade);
  // Crumbs of it fly off and settle.
  for(let k=0;k<(how==='tickle'?3:6);k++){
   const a=turn+k*2.39996,far=r*(.8+(1.5+.5*(k%3))*out),up=z+r*(.9*Math.sin(Math.min(3.14,2.4*age))+.3);
   flat(x+far*Math.cos(a),y+far*Math.sin(a),up,r*(.42-.2*out),a+2*age,.3+.65*(1-fade),hue,k%2?roundTile+1:flashTile,.75*fade)
  }
  lights.push([x,y,hue,1.6*soft*Math.exp(-2.2*age)])
 }
 // Two strips at a time, one coming as the other goes: a spark, but no flicker.
 bolts.forEach(({from,to,wide,strength},i)=>{
  const [a,b]=[from,to].map(end=>typeof end==='number'?spot(end):end);
  if(!a||!b)return;
  for(let k=0;k<2;k++){
   const beat=1.5*t+.37*i+.5*k,own=Math.floor(beat),f=beat-own,sway=.5*wide*Math.sin(2.1*t+i+3*k),dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1;
   put([a[0]-sway*dy/d,a[1]+sway*dx/d,a[2]+.03,wide*(own%2?1:-1)],[b[0],b[1],b[2]+.03,0],[.55,.72,1.35],(5*own+3*i+4*k)%8,strength*Math.sin(3.1416*f)**.7)
  }
  lights.push([b[0],b[1],[.5,.7,1.3],.6*strength])
 });
 return {count:n,lights}
}
