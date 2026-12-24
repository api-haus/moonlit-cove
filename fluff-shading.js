// Fluff. A simple body wears a coat of a certain depth, and the line of sight is
// followed through it. Every spot in the coat asks which hair it would belong
// to: back down the way the hair is combed, to its root, and there one picture
// of a pelt tells how tall that hair grows. The picture has smaller and smaller
// versions of itself, so far hairs blend into a soft coat instead of flickering.

// The body and coat of each skin. body: half its width, height and depth. coat:
// how deep, how strongly combed, how much hairs lean together into tufts, and
// how square the body is. ear: where, how wide and tall, how far it hangs over.
// eyes: how far apart, how high, how large, and 1 for glass.
const pelts=[
 {body:[.72,.7,.64],coat:[.26,.5,.5,1],ear:[0,0,0,0,0],eyes:[.2,.03,.085,0]},
 {body:[.64,.68,.6],coat:[.34,1.25,.62,0],ear:[.5,.36,.2,.44,2.55],eyes:[.23,.1,.105,1]},
 {body:[.72,.7,.7],coat:[.27,.35,.4,0],ear:[0,0,0,0,0],eyes:[.21,.02,.12,1]},
 {rolls:true,body:[.62,.62,.62],coat:[.38,.3,.55,0],ear:[0,0,0,0,0],eyes:[0,0,0,0]},
 {rolls:true,body:[.62,.62,.62],coat:[.38,.2,.35,0],ear:[0,0,0,0,0],eyes:[0,0,0,0]},
 {body:[.62,.72,.6],coat:[.36,1.5,.62,0],ear:[0,0,0,0,0],eyes:[.21,.1,.09,1]},
 {body:[.7,.68,.66],coat:[.22,.45,.4,0],ear:[.56,.56,.23,.23,.35],eyes:[.24,.08,.075,1]}
];
function fluffShaders(g,{surface,seen,stands,rough1}){
 // One tile of hairs seen from above: how tall each is at its middle, falling
 // off to its sides, a number of its own, and the way to the middle of its tuft.
 const pelt=g.pass(`
 uniform sampler2D grain;
 vec2 roll(vec2 cell,float n,vec2 at){cell=mod(cell,n)+at;return vec2(textureLod(grain,(cell+.5)/256.,0.).a,textureLod(grain,(cell+vec2(97.5,43.5))/256.,0.).a);}
 void main(){
  vec2 p=uv*24.,q=uv*7.,c=floor(p),lean=vec2(9.);
  float tall=0.,own=.5;
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){
   vec2 cell=c+vec2(x,y),h=roll(cell,24.,vec2(0.)),k=roll(cell,24.,vec2(41.,120.)),d=p-cell-.5-.8*(h-.5);
   float high=(.55+.45*k.x)*(1.-length(d)/.82);
   if(high>tall){tall=high;own=k.y;}
   cell=floor(q)+vec2(x,y);d=cell+.5+.8*(roll(cell,7.,vec2(160.,30.))-.5)-q;
   if(dot(d,d)<dot(lean,lean))lean=d;
  }
  color=vec4(tall,own,.5+.42*lean);
 }`);
 const list=(name,size,of)=>`const ${size===1?'float':'vec'+size} ${name}[${pelts.length}]=${size===1?'float':'vec'+size}[](${pelts.map(p=>(size===1?'':'vec'+size)+'('+of(p).map(v=>v.toFixed(3)).join()+')').join()});`;
 const fluffs=g.pass(surface+seen+rough1+list('bodies',3,p=>p.body)+list('coats',4,p=>p.coat)+list('earsAt',4,p=>[p.ear[0],p.ear[1],p.ear[2],p.ear[3]])+list('earLean',1,p=>[p.ear[4]])+list('eyesAt',4,p=>p.eyes)+`
 uniform sampler2D pelt;
 // Below zero inside the body. Leaves the way out of it, and the root of the
 // hair that would stand here, on a ball of radius one; an ear has its own.
 float hide(vec3 p,int sort,out vec3 n,out vec3 root,out float ear){
  vec3 size=bodies[sort],v=p/size,w=v;
  float f=length(v);
  if(coats[sort].w>.5){f=sqrt(sqrt(dot(v*v,v*v)));w=v*v*v/(f*f);}
  n=w/(f*size);
  float steep=1./length(n),d=(f-1.)*steep;
  n*=steep;root=v/f;ear=0.;
  vec4 e=earsAt[sort];
  if(e.z>0.){
   float side=p.x<0.?-1.:1.,a=earLean[sort];
   vec2 way=vec2(sin(a),cos(a)),far=p.xy*vec2(side,1.)-e.xy-way*e.w*.8;
   vec3 q=vec3(dot(far,vec2(way.y,-way.x))/e.z,dot(far,way)/e.w,p.z/(.6*e.z));
   float l=length(q);
   vec3 m=q/(l*vec3(e.z,e.w,.6*e.z));
   float flat1=1./length(m),d1=(l-1.)*flat1;
   if(d1<d){
    d=d1;m*=flat1;root=q/l;ear=1.;
    n=vec3((m.x*way.y+m.y*way.x)*side,m.y*way.y-m.x*way.x,m.z);
   }
  }
  return d;
 }
 // Where a root lies in the picture of the pelt: on one of six sides.
 vec2 parting(vec3 r){
  vec3 a=abs(r);
  vec3 q=a.z>=a.x&&a.z>=a.y?vec3(r.xy/a.z,.1):a.x>=a.y?vec3(r.zy/a.x,.43):vec3(r.xz/a.y,.77);
  return q.xy*(1.2733-.2733*abs(q.xy))*.5+q.z+wish.x*.173;
 }
 // How far along the ray a ball drawn out to these sizes begins, else far, and
 // how much of the pixel it fills.
 vec2 met(vec3 o,vec3 d,vec3 at1,vec3 size,float px){
  o=(o-at1)/size;d/=size;
  float a=dot(d,d),h=dot(o,d),k=h*h-a*(dot(o,o)-1.);
  float fill=clamp(.5+(1.-sqrt(max(0.,dot(o,o)-h*h/a)))*size.x/px,0.,1.);
  return vec2(fill>0.?(-h-sqrt(max(0.,k)))/a:9.,fill);
 }
 void main(){
  int sort=int(shade.a+.5);
  vec3 size=bodies[sort],o=at.x*across+at.y*down+start;
  vec4 coat1=coats[sort],eyes=eyesAt[sort];
  // Its hair stands on end when it is knocked.
  float px=max(.002,fwidth(at.x)*1.2),reach=earsAt[sort].z>0.?1.95:1.5,m1=dot(o,ahead),room1=m1*m1-dot(o,o)+reach;
  if(room1<0.){color=vec4(0);return;}
  room1=sqrt(room1);
  float L=coat1.x*(1.+.22*style.z),s=-m1-room1,last1=room1-m1,own=wish.x,ear;
  vec3 n,root,p;
  for(int i=0;i<7;i++){
   float d=hide(o+ahead*s,sort,n,root,ear)-L;
   if(d<.01||s>last1)break;
   s+=d;
  }
  if(s>last1){color=vec4(0);return;}
  // Eyes and nose stand in the coat, and it is cropped about them.
  vec3 v=vec3(eyes.x,eyes.y,0.)/size,eyeAt=vec3(eyes.x,eyes.y,size.z*(coat1.w>.5?sqrt(sqrt(1.-dot(v*v,v*v))):sqrt(1.-dot(v,v)))+(sort==5?1.2:sort==0?0.:.35)*eyes.z);
  vec2 hit1=vec2(9.,0.);int which=0;
  if(eyes.z>0.)for(int i=0;i<2;i++){
   vec2 t=met(o,ahead,vec3(i==0?eyeAt.x:-eyeAt.x,eyeAt.yz),eyes.z*vec3(1.,1.12,.8),px);
   if(t.x<hit1.x){hit1=t;which=1+i;}
  }
  vec3 noseAt=vec3(0.,sort==5?.02:eyes.y-.13,size.z+(sort==5?.26:.1)),noseSize=sort==5?vec3(.11,.085,.07):vec3(.075,.052,.05);
  bool nosed=sort==1||sort==5||sort==6;
  if(nosed){vec2 t=met(o,ahead,noseAt,noseSize,px);if(t.x<hit1.x){hit1=t;which=3;}}
  float hard=hit1.x;
  float awake=night>.5&&fract(own*.37)<.55||fract(clock*.19+own*.37)>.97?0.:1.;
  // Light that is alike all through the coat: what shines about it on this
  // side and beyond its edge, the open air, and the lamp.
  vec3 E=cross(U,V),mid=b.xyz+b.w*(B*(o+ahead*s)),N0=B*normalize(o+ahead*s);
  vec3 near=diffuse(b.xy+N0.xy*b.w*.55),beyond1=diffuse(b.xy+N0.xy*b.w*1.45),room=mix(vec3(.34,.4,.44),vec3(.05,.045,.16),night)*skylight;
  float shaded=1.;
  vec4 over=texelFetch(pieces,ivec2(bead,15),0);
  for(int k=0;k<4;k++){
   if(over[k]<0.)break;
   vec4 q=sphere(int(over[k]));
   vec3 w=q.xyz-mid;
   float t=dot(w,SUN);
   shaded*=mix(1.,smoothstep(.62,1.35,length(w-SUN*t)/q.w),smoothstep(0.,.6*q.w,t));
  }
  vec3 lamp1=key.rgb*shaded,one=shade.rgb,sum=vec3(0);
  bool bare=false;
  float lod=log2(max(1.,px*280.)),left=1.,soft1=.1+.07*lod;
  vec2 last2=vec2(9.);
  // Combed down, and left behind when it is moved.
  vec3 comb=coat1.y*(vec3(0.,-1.,.12)+vec3(1.6*candle.z,1.6*candle.w,0.));
  float step1=.25*L;
  if(sort==5)comb.x+=1.1*tanh(5.*at.x);
  s+=.3*step1;
  for(int i=0;i<30;i++){
   p=o+ahead*s;
   float d=hide(p,sort,n,root,ear),h=d/L;
   if(h<=0.){bare=true;break;}
   if(s>=hard||left<.015||s>last1)break;
   if(h<1.){
    vec3 pull=comb-n*dot(comb,n);
    vec3 r=root-pull*h*h*L/(ear>.5?vec3(.3):size);
    // Cropped about the face, longer at the brow.
    float crop=1.,dark=0.;
    if(ear<.5&&root.z>0.){
     vec2 f=vec2(abs(root.x)*size.x,root.y*size.y);
     if(sort==0)crop=smoothstep(.8,1.12,length(vec2(f.x/.5,(f.y+.02)/.36)));
     else if(eyes.z>0.)crop=mix(.22,1.,smoothstep(eyes.z*.9,eyes.z*2.4,length(f-eyes.xy)))*mix(.35,1.,smoothstep(.08,.24,length(f-vec2(0.,noseAt.y-.02))));
     if(sort==2){
      vec2 w=f-vec2(.2,.2);w=vec2(w.x*.93+w.y*.37,w.y*.93-w.x*.37);
      dark=smoothstep(.05,-.02,max(abs(w.x)-.15,abs(w.y)-.035));
     }
     if(sort==6)dark=-smoothstep(.24,.16,length(vec2(f.x,(f.y+.1)*1.25)));
    }
    // One step slices through hairs. It sees them drawn out along the slice, or
    // the slices would show.
    vec2 u=parting(r),slid=u-last2;last2=u;
    float run=length(slid);
    if(run>.12||run<1e-5){slid=vec2(1e-4,0.);run=1e-4;}
    vec2 beside2=vec2(-slid.y,slid.x)/run*px*.62;slid*=max(1.15,px*.62/run);
    vec3 T=normalize(n+pull*2.*h);
    vec4 t=textureLod(pelt,u,lod+1.);
    float drawn=coat1.z*h*.8;
    vec2 way=(t.ba-.5)/(.42*7.);
    t=textureGrad(pelt,u-way*drawn/(1.-drawn),beside2/(1.-drawn),slid/(1.-drawn));
    float tall=t.r*1.12*crop,cover=smoothstep(h-soft1*(.8+1.5*h),h+soft1*(.8+1.5*h),tall+.04)*smoothstep(.02,.14,crop);
    if(cover>.004){
     // The lamp comes in through the coat above, and past the tufts beside.
     float h1=min(1.,h/max(.05,crop)),facing=dot(n,lampward),deep=(1.-h1)*crop;
     float beside=textureLod(pelt,parting(r+(lampward-n*facing)*.075),lod+2.2).r;
     float lit=smoothstep(-.35,.75,facing)*exp(-1.9*deep/max(.3,facing+.45))*smoothstep(-.35,.25,h-beside*crop+.12);
     float open=mix(.16+.4*(1.-crop),1.,h1*h1*(3.-2.*h1))*(.62+.38*n.y*.6+.2*n.z);
     vec3 way2=normalize(lampward-ahead);
     float across1=dot(T,way2),sheen=pow(max(0.,1.-across1*across1),14.)*lit,edge=1.-abs(dot(n,ahead));
     vec3 hue=one;float glow1=0.;
     if(sort==3)hue=mix(one,mix(one.brg,vec3(1.),.35),smoothstep(-.5,.6,root.y+.25*(t.g-.5)));
     if(sort==4){hue=mix(vec3(.02,.018,.03),one,.06);glow1=smoothstep(.55,1.,h)*step(.35,t.g)*(.55+.45*sin(clock*.8+5.*root.y+3.*root.x+own));}
     if(sort==6&&ear>.5)hue=mix(hue,vec3(1.,.72,.72),.6*smoothstep(.72,.92,root.z));
     hue=dark>0.?mix(hue,hue*hue*.12,dark):mix(hue,vec3(.93,.88,.8),-dark*.8);
     // Dark at the roots, where light has gone from hair to hair; pale at the tips.
     hue*=.82+.36*t.g;
     vec3 deepHue=hue*hue*(.55+.45*hue),tone1=mix(mix(deepHue,hue,.35),mix(hue,vec3(1.),.16),smoothstep(0.,1.,h1));
     vec3 c=tone1*(lamp1*lit*1.25+(near*mix(.55,1.,h1)+beyond1*edge*h*.9)*open*1.35+room*open);
     c+=lamp1*sheen*mix(vec3(.2),hue,.5)*.35*h;
     // Fine tips against the light catch it from behind.
     c+=mix(hue,vec3(1.),.2)*h*h*edge*edge*(beyond1*.8+lamp1*.35*smoothstep(-.6,.5,facing)+room*.5);
     c+=one*glow1*look(bead).w*mix(2.2,4.2,night);
     float a=1.-exp(-cover*(2.6+3.*(1.-h1)));
     sum+=left*a*c;left*=1.-a;
     // Crumbs of sugar caught in it.
     if(sort==0&&h>.45&&h<.92&&crop>.9){
      vec2 q=u*7.,cell=floor(q);
      float k=iceChance(cell.x+17.*cell.y+own,3.),turn1=6.28*iceChance(cell.y-9.*cell.x+own,5.);
      vec2 w=fract(q)-.5-.4*(vec2(iceChance(k,7.),iceChance(k,9.))-.5);
      w=vec2(w.x*cos(turn1)+w.y*sin(turn1),w.y*cos(turn1)-w.x*sin(turn1));
      float bit=smoothstep(.02,-.02,length(vec2(max(0.,abs(w.x)-.13),w.y))-.055)*step(k,.4);
      if(bit>0.){
       vec3 candy=pow(.62+.38*cos(6.2832*(k*2.5+vec3(0.,.33,.67))),vec3(1.6));
       sum+=left*bit*candy*(lamp1*(.35+.65*lit)*1.2+near*1.1+room);left*=1.-bit;
      }
     }
    }
    s+=step1*mix(.3,.5,1.-abs(dot(n,ahead)));
   }else{
    if(dot(n,ahead)>0.&&d>L*1.02&&ear<.5&&earsAt[sort].z<=0.)break;
    s+=max(d-L+.01,step1);
   }
  }
  if(left>.015&&(bare||s>=hard)){
   vec3 c=vec3(0),out1;
   if(s>=hard){
    p=o+ahead*hard;
    vec3 centre=which==3?noseAt:vec3(which==1?eyeAt.x:-eyeAt.x,eyeAt.yz),r1=which==3?noseSize:eyes.z*vec3(1.,1.12,.8);
    n=normalize((p-centre)/(r1*r1));
    vec3 N=B*n;out1=reflect(-E,N);
    float turned=max(0.,dot(E,N)),fresnel=.045+.6*pow(1.-turned,5.);
    vec2 f=(p-centre).xy/r1.xy;
    vec3 light=lamp1*max(0.,.15+.85*dot(n,lampward))+near*.8+room;
    if(which==3)c=vec3(.035,.018,.022)*light+(sky(out1,.22)*fresnel+lamp1*.12*pow(max(0.,dot(out1,SUN)),14.));
    else if(awake<.5){
     // A lid of its own colour, and lashes.
     c=(sort==0?vec3(.95,.78,.72):one*.7)*light;
     c=mix(c,vec3(.03,.015,.02),smoothstep(.13,.06,abs(f.y+.28-.42*f.x*f.x))*smoothstep(.98,.85,abs(f.x)));
    }else if(sort==0)c=vec3(.012,.01,.014)*light+vec3(.02)*light*smoothstep(.2,1.,n.y)+sky(out1,.6)*.03;
    else{
     // Glass: a deep pupil, a warm ring about it, and the room in it.
     float r2=length(f);
     vec3 iris=sort==2?mix(vec3(.85,.42,.03),vec3(.25,.6,.12),step(1.,mod(own,3.))):vec3(.3,.12,.035);
     float pupil=sort==2?.5:.68;
     c=mix(vec3(.006,.004,.008),iris*(.4+.9*smoothstep(.3,-.8,f.y))*(light+.12),smoothstep(pupil,pupil+.12,r2)*smoothstep(1.,.86,r2));
     c+=sky(out1,.04)*fresnel*1.4+(lamp1*.9+.25*(near+room)+.12)*smoothstep(.3,.18,length(f-vec2(-.28,.36)))+.3*(near+room)*smoothstep(.16,.08,length(f-vec2(.3,-.32)));
     if(sort==2)c=mix(c,one*.55*light,smoothstep(.02,-.02,.38-.3*f.x*(which==1?1.:-1.)-f.y));
    }
    c=mix((sort==0&&which<3?vec3(.95,.8,.74):one*.6)*(near+room+lamp1*.5),c,hit1.y);
   }else{
    // The hide itself: felt where the coat is cropped to the face.
    vec3 f=root*size;
    float plate=sort==0&&root.z>0.?smoothstep(1.1,.95,length(vec2(f.x/.5,(f.y+.02)/.36))):0.;
    vec3 light=lamp1*smoothstep(-.3,1.,dot(n,lampward))*1.05+near*1.15+room;
    vec3 face1=mix(vec3(.95,.8,.74),mix(one,vec3(1.),.45),.3);
    face1=mix(face1,vec3(1.,.38,.42),.55*smoothstep(.09,.03,length(vec2(abs(f.x)-.33,(f.y+.09)*1.3))));
    float smile=max(abs(length(f.xy-vec2(0.,-.05))-.055)-.011,f.y+.055);
    face1=mix(face1,vec3(.05,.02,.03),smoothstep(px,-px,smile));
    c=mix(one*one*.3*light,face1*light*(.9+.25*pow(1.-abs(dot(n,ahead)),2.)),plate);
   }
   sum+=left*c;left=0.;
  }
  float cover=1.-left;
  if(cover<.004){color=vec4(0);return;}
  vec3 c=sum/cover;
  vec3 home=b.xyz+b.w*(B*p);
  float under=smoothstep(.02,-.05,home.z);
  c=mix(c,c*.5+diffuse(home.xy)*.35*shade.rgb,under);
  color=vec4(stored(c),cover);
 }`,stands(.36,'1.5'));
 return {pelt,fluffs}
}
