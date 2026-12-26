// Two things becoming one. At the impact, what is seen of both is one picture:
// the smaller lies as a disc at the side it came from. A small FLIP fluid is
// struck there and carries that picture about, as the pool carries dye, for as
// long as it moves. Its last frame stays on the piece for good.
//
// What moves is not colour but where each spot came from, so wood, feathers,
// stones and stickers all flow, and stay as sharp as they were.
//
// A picture is a disc with the whole ball on it, all areas true: the middle is
// what faced the viewer, and +x is where the other one was. Its rim is one spot
// at the back, so nothing moves there. way holds those two
// ways in the axes of who stayed, came in the axes of who was taken in. under is
// the mix there was before, and within the one the other brought along. The
// same share and seed give the same fluid, so nothing of it needs to be saved.
const mingleSide=128,mingleTiles=96,mingleSteps=150,mingleRows=5,mostMerges=6;
// Steps until the one taken in has come in whole, from the spot where they met.
const mingleIn=48;
// How many merges a flag has been through, and whether it came with the one
// taken in, in one number: bits 0, 1 and 3, and bit 2.
const flownBy=(n,borne)=>n&3|(n&4)<<1|(borne?4:0),timesFlown=f=>f&3|(f&8)>>1;
// When each mix was made here, and when it began to wither.
const impacts=new WeakMap(),withers=new WeakMap(),witherIn=550;
const sameMix=(mix,own)=>{const n={...mix,...own};for(const map of [impacts,withers])if(map.has(mix))map.set(n,map.get(mix));return n};
// A mix as it was dealt has its way from the look of its piece. Written down,
// it stays as it is when more comes on top. even: what was never stirred, 1 for
// a coat, and for a sweet poured over it 2, its sort, and .9 of how much.
const baked=(mix,look)=>{
 if(!mix)return null;
 const even=mix.even??(mix.way?0:coated1(mix)?1:mix.kind>=sweetFrom?2+stuffOf(mix).sort+.9*mix.much:0);
 const own={seed:mix.seed??look%3,even,way:mix.way??anyWay(look),under:baked(mix.under,look+2),within:baked(mix.within,look+1)};
 return Object.keys(own).every(k=>own[k]===(mix[k]??(k==='under'||k==='within'?null:undefined)))?mix:sameMix(mix,own)
};
// The merges on a body, the latest first, and one mix of them again.
const levelsOf=mix=>mix?[mix,...levelsOf(mix.under)]:[];
const stacked=levels=>levels.reduceRight((under,m)=>under===(m.under??null)?m:sameMix(m,{under}),null);
const passed=(since,ms)=>!(performance.now()-since<ms);
// Room for one more: of more than so many, those shrink away of which least is in
// sight, but no coat and no flag. How many still count.
const keptMerges=4;
function thinned(levels,flown){
 const flag=flown&4?timesFlown(flown)-1:-1,many=levels.filter(m=>!m.wither).length+1-keptMerges;let bare=1;
 const spare=levels.map((m,i)=>{const seen=bare*m.much;bare*=1-m.much;return [seen,m,i]}).filter(([,m,i])=>!m.wither&&!m.even&&!coated1(m)&&i!==flag).sort((a,b)=>a[0]-b[0]).slice(0,Math.max(0,many)).map(v=>v[1]);
 return levels.map(m=>{if(!spare.includes(m))return m;const n=sameMix(m,{wither:1});withers.set(n,performance.now());return n})
}
// What no longer shows is let go: a merge that has withered, and all that lies
// under a coat once that is all over. Null while there is nothing to do.
function tidied(p){
 let levels=levelsOf(mixOf(p)),layers=layersOf(p).map((l,i)=>({...l,own:l.own??i})),{flown,scheme}=p,n;const all=levels.length;
 while((n=levels.findIndex(m=>m.wither&&passed(withers.get(m),witherIn))+1)){
  levels.splice(n-1,1);
  layers=layers.flatMap(l=>(l.past??0)<n?[l]:l.past===n&&l.borne?[]:[{...l,past:l.past-1}]);
  const many=timesFlown(flown);
  if(many===n&&flown&4){scheme=-2;flown=0}else if(many>=n)flown=flownBy(many-1,flown&4)
 }
 if((n=levels.findIndex(m=>coated1(m)&&passed(impacts.get(m),1100))+1)&&n<levels.length){
  levels.length=n;
  // Hair and ears are not under it.
  const parts=p.kind===slimeKind?hairOf(p):p.kind in partsOf;
  layers=layers.flatMap(l=>(l.past??0)<n||l.past===n&&l.borne?[l]:parts&&!l.borne&&l.part!==1?[{...l,part:l.part||2,past:n}]:[])
 }
 return levels.length===all?null:{mix:stacked(levels)??0,layers,flown,scheme}
}
// Who is being taken in, by id: by whom, since when, from which side, and how
// much of it is through. It stays a little longer, for the quiver.
const unions=new Map();
// How far it is drawn out toward the other: it reaches for it, and then it
// quivers, less and less.
const twitched=t=>t<.35?.2*Math.sin(t/.35*Math.PI/2):.2*Math.exp(-3.4*(t-.35))*Math.cos(12.5*(t-.35));
// The disc of the smaller: how far across, and how far out it starts.
// Its share of the ball is its share of the stuff: a half if both were as large.
// A clean one is told by a minus. The larger it is the further round it reaches,
// so that some of either is always in front.
const discOf=mix=>coated1(mix)?1:(mix.how==='split'?-1:1)*Math.max(1,Math.round(24*Math.sqrt(mix.much)))/24;
const trimmed=(mix,deep=mostMerges,inner=2)=>{
 if(!mix||deep<1)return null;
 const under=trimmed(mix.under,deep-1,inner),within=inner?trimmed(mix.within,inner,0):null;
 return under===(mix.under??null)&&within===(mix.within??null)?mix:sameMix(mix,{under,within})
};
// Any two ways square to each other, for a mix that nobody saw happen.
function anyWay(look){
 const roll=rolls(look,733),z=2*roll()-1,a=6.283*roll(),s=Math.sqrt(1-z*z),out=[s*Math.cos(a),s*Math.sin(a),z];
 const side=Math.abs(z)<.8?[-out[1],out[0],0]:[0,-out[2],out[1]],size=Math.hypot(...side);
 return [...out,...side.map(v=>v/size)].map(v=>+v.toFixed(3))
}
// The way of moving that the bath and the kneading have in common.
const carrying=`
 // What was upstream, spread a little.
 vec4 carried(sampler2D it,vec2 from,vec2 o){return .25*(texture(it,from+o)+texture(it,from-o)+texture(it,from+vec2(o.x,-o.y))+texture(it,from-vec2(o.x,-o.y)));}
 // Small eddies that neither gather nor thin what they carry.
 vec2 eddies(vec2 q){
  const float e=.05;
  float here=texture(grain,q).r;
  return vec2(texture(grain,q+vec2(0.,e)).r-here,here-texture(grain,q+vec2(e,0.)).r);
 }`;
const kneading=`
 uniform sampler2D grain,mingle,jets;
 // Which tile, how long this step is, and the seed.
 uniform vec4 knead;
 const float thick=1.5;
 ${carrying}
 void main(){
  vec2 q=(uv-.5)/.49;
  if(knead.z<=0.){color=vec4(q,0.,0.);return;}
  float out1=length(q),fade=smoothstep(.94,.6,out1);
  vec2 v=texture(jets,((q+1.1)*40./2.2+1.)/42.).rg*fade;
  v+=.6*length(v)*eddies(q*.24+knead.w*vec2(.37,.61));
  // Thick as chocolate: what would be drawn out thin runs together instead.
  color=mix(vec4(q,0.,0.),carried(mingle,(vec2(mod(knead.x,12.),floor(knead.x/12.))+.5+.49*(q-knead.z*v))/vec2(12.,8.),vec2(mix(.3,thick,fade))/vec2(12.,8.)/${mingleSide}.),smoothstep(1.,.94,out1));
 }`;
const mingling=`
 uniform sampler2D mingle;
 // What lies at a spot after every merge: which kind, its colour, how much of
 // it, how far inside its edge, how near what lies on top of it, and where on
 // its own body it was.
 int made=-1;
 float part1=0.,brink1=0.,lee1=-1.;
 vec3 pig2=vec3(0),spot1=vec3(0);
 vec3 lean1=vec3(0);
 vec4 smoothly(sampler2D it,vec2 p){
  vec2 c=p-.5,f=fract(c),g=f*f,h=g*f;c=c-f;
  vec2 w0=(1.-3.*f+3.*g-h)/6.,w1=(4.-6.*g+3.*h)/6.,w3=h/6.,w2=1.-w0-w1-w3,a=w0+w1,b1=w2+w3;
  vec2 p0=c-.5+w1/a,p1=c+1.5+w3/b1,s=1./vec2(textureSize(it,0));
  return mix(mix(textureLod(it,(p1+.0)*s,0.),textureLod(it,vec2(p0.x,p1.y)*s,0.),a.x),mix(textureLod(it,vec2(p1.x,p0.y)*s,0.),textureLod(it,p0*s,0.),a.x),a.y);
 }
 vec3 balled(vec2 q,vec4 out1,vec4 side){
  float r=min(1.,dot(q,q)),s=2.*sqrt(1.-r);
  return (1.-2.*r)*out1.xyz+s*(q.x*side.xyz+q.y*cross(out1.xyz,side.xyz));
 }
 // One merge back from L: where that spot was, and how far inside the disc of
 // the one taken in.
 float even1=0.,soak1=.92;
 // Poured over from the top, it runs down in fingers with round ends. Above
 // nothing is where it has got to.
 float pouring(vec3 p,int sort,float much){
  vec3 l=normalize(p);
  float many=sort==0?11.:sort==1?9.:6.,f=(atan(l.x,l.z)/6.2832+.5)*many,id=mod(floor(f),many),u=fract(f)-.5;
  float far1=(sort==2?.3:.62)*((.25+.75*iceChance(id+wish.x,17.))*smoothstep(.46,.14,abs(u))-1.8*u*u);
  return (2.15*much-1.2+far1+l.y)*.5;
 }
 float back1(int node,inout vec3 L,out vec4 what){
  what=texelFetch(layers,ivec2(node,MINGLED),0);
  even1=texelFetch(layers,ivec2(node,MINGLED+4),0).w;if(even1>1.5)return pouring(L,int(even1)-2,fract(even1)/.9);if(even1>.5)return 1.;
  vec4 out1=texelFetch(layers,ivec2(node,MINGLED+1),0),side=texelFetch(layers,ivec2(node,MINGLED+2),0);
  float z=dot(L,out1.xyz);
  vec2 q=vec2(dot(L,side.xyz),dot(L,cross(out1.xyz,side.xyz)))/sqrt(max(.02,2.+2.*z));
  // As it withers, what it stirred runs back.
  q=mix(smoothly(mingle,(vec2(mod(side.w,12.),floor(side.w/12.))+.5+.49*q)*${mingleSide}.).xy,q,max(0.,-even1));
  float wide=abs(out1.w),off=sin(.5+.57*wide*wide),c1=1.-2.*off*off,s1=2.*off*sqrt(1.-off*off);
  // The one taken in is a cap on the ball, about the way it came.
  vec3 p=balled(q,out1,side),up1=cross(out1.xyz,side.xyz),mid=c1*out1.xyz+s1*side.xyz,on=c1*side.xyz-s1*out1.xyz;
  float z1=dot(p,mid),far1=sqrt(max(0.,.5-.5*z1)),d=wide>=1.?1.:wide-far1+.12*wide*(texture(grain,q*.2+side.w*.17).r-.5);
  vec2 its=vec2(dot(p,on),dot(p,up1));
  // What was there gives way to it. Pushed all the way it would be drawn out
  // thin along the edge, so a little of it is covered.
  L=d>0.?balled(its/sqrt(max(.02,2.+2.*z1))/max(.02,wide)*.8,texelFetch(layers,ivec2(node,MINGLED+3),0),texelFetch(layers,ivec2(node,MINGLED+4),0))
   :balled(its/max(1e-4,length(its))*sqrt(clamp(mix(.75*wide*wide,1.,(far1*far1-wide*wide)/(1.-wide*wide)),0.,1.)),vec4(mid,0.),vec4(on,0.));
  return d;
 }
 // A slime in fur looks out of it with its own skin.
 vec2 hood=vec2(0);
 float hooded(vec3 L){return style.x==11.&&mixed.x==24.&&L.z>0.?.3*(length(vec2((atan(L.x,L.z)-hood.x)/.76,(L.y-.01-hood.y)/.43))-1.07):9.;}
 void mingled(vec3 L,float px){
  made=-1;part1=0.;brink1=lee1=-1.;L=normalize(L);
  int node=int(mixed.w)-1,maybe=-1;
  float w=.012+min(.03,2.*px),s1=0.,free=hooded(L);vec3 pig1=vec3(0),was=L;
  for(int i=0;i<${mostMerges+2}&&node>=0;i++){
   vec4 what;
   float d=back1(node,L,what);if(int(what.x)==24)d=min(d,free);
   float s=smoothstep(-w,w,d);
   vec3 ink=inkOf(what.y);
   if(s>.5){
    if(made<0){part1=s;pig2=ink;brink1=d;}else pig2=mix(pig2,ink,s);
    made=int(what.x);spot1=L;soak1=even1>.5?.55:.92;
   }else if(s>0.){
    if(made>=0)pig2=mix(pig2,ink,s);
    else if(maybe<0){maybe=int(what.x);pig1=ink;s1=s;was=L;}
   }
   if(s<=.5){lee1=max(lee1,d);if(made<0)brink1=lee1;}
   node=int(s>.5?what.z:what.w)-1;
  }
  if(made<0){if(maybe>=0){made=maybe;pig2=pig1;part1=s1;spot1=was;}}
  else if(maybe>=0)pig2=mix(pig2,pig1,s1);
 }
 // A layer that has been through so many merges, as one of who stayed or of
 // who was taken in: how much of it is here, and where that was.
 float since(inout vec3 L,int many,bool borne,float px){
#ifdef PLAIN
  return 1.;
#else
  int node=int(mixed.w)-1;
  float keep=1.,w=.012+min(.03,2.*px),free=hooded(L);L=normalize(L);
  for(int i=0;i<many&&node>=0;i++){
   vec4 what;
   float d=back1(node,L,what);if(int(what.x)==24)d=min(d,free);
   float s=smoothstep(-w,w,d);
   keep*=borne&&i==many-1?s:1.-s;
   node=int(what.w)-1;
  }
  return keep;
#endif
 }`;
// The mixes in the bowl, each on a row of its own, and their fluids.
function createMingler(gl,g,shader,table,across,first){
 const mingle=g.target(12*mingleSide,8*mingleSide),spare=g.target(mingleSide,mingleSide),jets=g.texture(42,42,null,false,'RGBA16F');
 const nodes=new Map(),runs=new Map();
 let now=0,fresh=false;
 // A place in one of the two lists. What has not been seen for longest makes room.
 const seat=(map,key,make)=>{
  let one=map.get(key);
  if(!one){
   let slot=map.size;
   if(slot>=mingleTiles){
    const [old,its]=[...map].reduce((a,b)=>b[1].seen<a[1].seen?b:a);
    if(its.seen===now)return null;
    slot=its.slot;map.delete(old)
   }
   map.set(key,one=make(slot));one.slot=slot
  }
  one.seen=now;return one
 };
 function runOf(mix,seed){
  const wide=discOf(mix);
  const run=seat(runs,wide+'/'+seed,()=>({wide,seed,step:0,live:impacts.has(mix),from:performance.now()}));
  return run
 }
 // A coat all over needs no fluid, nor does what was poured, until something
 // else comes on top.
 function node(mix,look,below){
  if(!mix||!below&&!mix.way&&(mix.kind>=sweetFrom||coated1(mix)))return 0;
  const seed=mix.seed??look%3,run=mix.even?{slot:0,wide:1}:runOf(mix,seed);
  if(!run)return 0;
  const one=seat(nodes,mix,()=>({}));
  if(!one)return 0;
  const within=node(mix.within,look+1,true),under=node(mix.under,look+2,true),key=[run.slot,within,under].join();
  if(one.key!==key){
   one.key=key;one.wide=run.wide;one.rings=one.back=0;fresh=true;
   const way=mix.way??anyWay(look),came=mix.came??way,put=(row,...v)=>table.set(v,4*((first+row)*across+one.slot));
   put(0,mix.kind,packed(mix.ink),within,under);
   put(1,...way.slice(0,3),run.wide);put(2,...way.slice(3),run.slot);
   put(3,...came.slice(0,3),0);put(4,...came.slice(3),mix.even??0)
  }
  // It comes in little by little, so its size follows the clock at first.
  const t=run.live?Math.min(1,run.step/mingleIn):1,old=mix.wither?Math.min(1,(performance.now()-(withers.get(mix)??-1e9))/witherIn):0,wide=run.wide*Math.max(old?0:.02,Math.sqrt(t*t*(3-2*t))*(1-old*old*(3-2*old)));
  const rings=run.live&&run.step<108?(run.step+1)/60:0;
  if((one.rings??0)!==rings){one.rings=rings;fresh=true;table[4*((first+3)*across+one.slot)+3]=rings}
  const back=old*old*(3-2*old);
  if(back&&one.back!==back){one.back=back;fresh=true;table[4*((first+4)*across+one.slot)+3]=-back}
  if(one.wide!==wide){one.wide=wide;fresh=true;table[4*((first+1)*across+one.slot)+3]=wide}
  return one.slot+1
 }
 // What strikes the fluid: the one taken in goes across, and the other gives
 // way round both its sides.
 function strike(run,t){
  const roll=rolls(run.seed*7+3,Math.round(12*run.wide)),size=Math.abs(run.wide),split=run.wide<0,off=Math.sin(.5+.57*size*size),bend=.5*(roll()-.5),wide=Math.max(.12,Math.min(.55,size)),by=split?.6*Math.min(.7,size):1;
  const go=(x,y,vx,vy,r)=>[x+by*vx*t,y+by*vy*t,r/1.55,0,1],up=.42+.3*roll(),low=-.42-.3*roll();
  return [...go(off+.25,.1*(roll()-.5),-1.3,.7*bend,wide),...go(-.5,up,.6+.5*roll(),-.3*roll(),.3),...go(-.45,low,.6+.5*roll(),.3*roll(),.3)]
 }
 function advance(run,params){
  const beat=1/90,t=run.step*beat,put=beat=>{
   g.draw(shader,spare,{grain:params.grain,mingle,jets,knead:[run.slot,0,beat,run.seed%64]});
   gl.bindFramebuffer(gl.FRAMEBUFFER,spare.fb);gl.bindTexture(gl.TEXTURE_2D,mingle.tex);
   gl.copyTexSubImage2D(gl.TEXTURE_2D,0,run.slot%12*mingleSide,(run.slot/12|0)*mingleSide,0,0,mingleSide,mingleSide)
  };
  if(!run.step){run.flow=createBowlFlow([1.1,1.1],40);run.last=new Float32Array(strike(run,-2*beat));put(0)}
  // The fluid takes every other step.
  if(!(run.step&1)){
   const struck=t<.42?strike(run,t):[];
   run.flow.step(struck,struck.length?run.last:new Float32Array(0),2*beat,.12)
  }
  gl.bindTexture(gl.TEXTURE_2D,jets.tex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,42,42,gl.RGBA,gl.FLOAT,run.flow.pixels);
  put(beat);
  if(++run.step>=mingleSteps)run.flow=run.last=null
 }
 return {mingle,node,
  begin(){now++;fresh=false},
  get fresh(){return fresh},
  // Seen ones keep the time of day, and the rest are done in passing.
  knead(params,still){
   let left=24;const clock=performance.now();
   for(const run of runs.values())if(run.step<mingleSteps&&run.live&&!still)while(run.step<mingleSteps&&run.step<=(clock-run.from)*.06&&left-->0)advance(run,params);
   for(const run of runs.values())while(run.step<mingleSteps&&(!run.live||still)&&left-->0)advance(run,params)
  }}
}
