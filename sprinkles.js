// Sprinkles out of the jar. They fall, bounce off what is hard, and lie where
// they come to rest: the living take them in and grow, on things they melt, and
// the water carries them off and takes their colour.
const mostSprinkles=512,sprinkleHues=['#ff4f9a','#ffd12e','#2fc9ff','#ff8a2a','#7be04a','#a45cff','#ffffff'];
const falling=1,floating=2,lying=3;
function createSprinkles(){
 const all=Array.from({length:mostSprinkles},()=>({as:0})),rows=new Float32Array(12*mostSprinkles),eaten=new Map();
 let next=0,owed=0,hues=null,told=0;
 const rgb=hex=>[1,3,5].map(i=>(parseInt(hex.slice(i,i+2),16)/255)**2.2);
 // seen: jar, where it is held or null; at(i,way) and back(i,way), a way in the
 // world in the axes of a piece and back; eye(i), the way to who looks.
 function step(dt,now,{jar,ids,pieces,sphere,flow,bounds:[bx,by],at,back,eye},fed){
  if(!jar)hues=null;
  else{
   // One flag or the whole jar, anew with every pour.
   hues??=(Math.random()<.5?schemes[Math.random()*schemes.length|0].stripes:sprinkleHues).map(rgb);
   for(owed=Math.min(8,owed+80*dt);owed>=1;owed--){
    const a=6.283*Math.random(),d=.15*Math.sqrt(Math.random()),t=6.283*Math.random();
    all[next++%mostSprinkles]={as:falling,x:jar[0]+d*Math.cos(a),y:jar[1]+d*Math.sin(a),z:.9+.35*Math.random(),vx:.12*Math.cos(a),vy:.12*Math.sin(a),vz:-.4,
     way:unit3([Math.cos(t),Math.sin(t),Math.random()-.5]),turn:unit3([Math.random()-.5,Math.random()-.5,Math.random()-.5]),pace:4+7*Math.random(),hue:hues[Math.random()*hues.length|0],own:Math.random(),age:0}
   }
  }
  const seats=new Map(ids.map((id,i)=>[id,i]));let n=0,wet=0;
  for(const s of all){
   if(!s.as)continue;
   let show=1,wide=1;
   s.age+=dt;
   if(s.as===lying&&!seats.has(s.on)){s.as=falling;s.vx=s.vy=s.vz=0;s.hard=1}
   if(s.as===falling){
    s.vz-=3.4*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;
    const w=s.way,t=s.turn,a=s.pace*dt,c=cross3(t,w);s.way=unit3([w[0]+c[0]*a,w[1]+c[1]*a,w[2]+c[2]*a]);
    for(let i=0;i<ids.length;i++){
     const dx=s.x-sphere[4*i],dy=s.y-sphere[4*i+1],dz=s.z-sphere[4*i+2],r=sphere[4*i+3],d=Math.hypot(dx,dy,dz);
     if(d>r||s.vz>0)continue;
     const out=[dx/d,dy/d,dz/d],soft=living.includes(pieces[i].kind);
     // Too steep to lie on, or its first knock on something hard.
     if(out[2]<.3||!soft&&!s.hard){
      const hit=dot3(out,[s.vx,s.vy,s.vz]),k=out[2]<.3?1.05:1.38;
      s.vx-=k*hit*out[0];s.vy-=k*hit*out[1];s.vz-=k*hit*out[2];s.hard=1;
      s.x=sphere[4*i]+out[0]*r*1.01;s.y=sphere[4*i+1]+out[1]*r*1.01;s.z=sphere[4*i+2]+out[2]*r*1.01;break
     }
     let l=at(i,out);
     // Faces stay clear.
     if(soft&&l[2]>0&&l[1]<.5)l=unit3([l[0],.55+.7*s.own,.8*l[2]]);
     const lean=dot3(s.way,out),flat=unit3(s.way.map((v,j)=>v-lean*out[j]+1e-4));
     Object.assign(s,{as:lying,on:ids[i],l,lt:at(i,flat),age:0,soft,stay:soft?3.5+4*s.own:5+5*s.own});break
    }
    if(s.as===falling&&s.z<=.012){Object.assign(s,{as:floating,z:.012,age:0,stay:5+6*s.own});s.way=unit3([s.way[0],s.way[1]+1e-3,0]);s.pace*=.12*Math.sign(s.own-.5)}
   }
   if(s.as===floating){
    const inside=Math.abs(s.x)<bx&&Math.abs(s.y)<by,[u,v]=inside?flow.velocity(s.x,s.y):[.05,.04],a=s.pace*Math.exp(-.5*s.age)*dt;
    s.x+=u*dt;s.y+=v*dt;s.way=[s.way[0]-s.way[1]*a,s.way[1]+s.way[0]*a,0];
    for(let i=0;i<ids.length;i++){
     const dx=s.x-sphere[4*i],dy=s.y-sphere[4*i+1],r2=sphere[4*i+3]**2-sphere[4*i+2]**2,d=Math.hypot(dx,dy)||1;
     if(r2>0&&d*d<r2){const push=(Math.sqrt(r2)-d)*Math.min(1,8*dt);s.x+=dx/d*push;s.y+=dy/d*push}
    }
    const left=1-s.age/s.stay;show=Math.min(1,2.2*left);wide=.5+.5*Math.min(1,1.6*left);wet++
   }
   if(s.as===lying){
    const i=seats.get(s.on),t=s.age/s.stay,r=sphere[4*i+3],sink=s.soft?.02+.2*t*t:.0,out=back(i,s.l);
    [s.x,s.y,s.z]=out.map((v,j)=>sphere[4*i+j]+v*r*(1.01-sink));s.way=back(i,s.lt);
    show=Math.max(0,Math.min(1,s.soft?1.9*(1-t):2.5*(1-t)))*Math.max(0,Math.min(1,5*dot3(out,eye(i))));wide=s.soft?1-.35*t:1+1.3*Math.max(0,2*t-1)
   }
   if(s.age>s.stay){if(s.as===lying&&s.soft)eaten.set(s.on,(eaten.get(s.on)??0)+1);s.as=0;continue}
   rows.set([s.x,s.y,s.z,.022*(.8+.4*s.own)],4*n);rows.set([...s.way,show],4*(mostSprinkles+n));rows.set([...s.hue,(s.as===floating?-1:1)*wide],4*(2*mostSprinkles+n));n++
  }
  if(eaten.size&&now-told>400){told=now;fed?.(new Map(eaten));eaten.clear()}
  return [n,wet]
 }
 return {rows,step,clear(){for(const s of all)s.as=0}}
}
function sprinkleShaders(g,{common,lighting}){
 const crumb=`
 uniform sampler2D crumbs;
 vec4 crumb(int row){return texelFetch(crumbs,ivec2(gl_InstanceID,row),0);}
 `;
 return {crumbs1:()=>g.pass(common+lighting+`
 flat in vec4 hue;
 flat in float long1;
 flat in vec2 spot,across1;
 void main(){
  vec2 q=vec2(max(0.,abs(uv.x)*(long1+1.)-long1),uv.y);
  float d=dot(q,q),px=fwidth(uv.y);
  if(d>1.){color=vec4(0);return;}
  // A little rod, round all along and at both ends.
  float up1=sqrt(1.-d);
  vec2 lean=across1*q.y+vec2(across1.y,-across1.x)*sign(uv.x)*q.x;
  vec3 n=normalize(vec3(lean,up1)),sky=mix(vec3(.75,.92,1.),vec3(.22,.3,.62),night)*skylight;
  vec3 c=hue.rgb*(.12+sky*(.35+.5*n.z)+diffuse(spot)*.75+lamp()*.6*max(0.,dot(n,normalize(vec3(-.4,-.5,.8)))))+lamp()*.5*pow(max(0.,dot(n,normalize(vec3(-.3,-.4,.87)))),40.);
  float a=smoothstep(1.,1.-2.*px,sqrt(d))*hue.a;
  color=vec4(c*a,a);
 }`,common+crumb+`
 out vec2 uv;
 flat out vec4 hue;
 flat out float long1;
 flat out vec2 spot,across1;
 void main(){
  vec4 p=crumb(0),w=crumb(1),c=crumb(2);
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  float thick=p.w*.46*abs(c.w),by=camera.x/(1.-dot(camera.yz,p.yz)*camera.w);
  vec2 one=project(p.xyz+w.xyz*p.w)*bounds,two=project(p.xyz-w.xyz*p.w)*bounds,way=one-two;
  float far1=max(length(way),1e-5);way/=far1;across1=vec2(-way.y,way.x);
  long1=.5*far1/(thick*by);hue=vec4(c.rgb,w.a);spot=p.xy;
  gl_Position=vec4((.5*(one+two)+way*uv.x*(.5*far1+thick*by)+across1*uv.y*thick*by)/bounds,0.,1.);
 }`),
 // What those afloat give to the water.
 leach:()=>g.pass(common+`
 uniform float beat;
 flat in vec4 hue;
 void main(){float a=beat*.3*hue.a*exp(-5.*dot(uv,uv))*smoothstep(1.,.7,length(uv));color=vec4(hue.rgb*a,a);}`,common+crumb+`
 out vec2 uv;
 flat out vec4 hue;
 void main(){
  vec4 p=crumb(0),c=crumb(2);
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;hue=vec4(mix(c.rgb,vec3(1.),.12),crumb(1).a);
  gl_Position=c.w<0.?vec4((p.xy+uv*.11)/(2.5*bounds),0.,1.):vec4(2.);
 }`)}
}
