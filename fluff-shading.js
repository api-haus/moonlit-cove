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
 {body:[.72,.7,.64],coat:[.28,.5,.66,1],ear:[0,0,0,0,0],eyes:[.2,.03,.085,0]},
 {body:[.64,.68,.6],coat:[.32,.8,.62,0],ear:[.5,.36,.2,.44,2.55],eyes:[.22,.05,.095,1]},
 {body:[.72,.7,.7],coat:[.28,.35,.62,0],ear:[0,0,0,0,0],eyes:[.21,.02,.12,1]},
 {rolls:true,body:[.64,.64,.64],coat:[.36,.3,.66,0],ear:[0,0,0,0,0],eyes:[0,0,0,0]},
 {rolls:true,body:[.64,.64,.64],coat:[.36,.2,.5,0],ear:[0,0,0,0,0],eyes:[0,0,0,0]},
 {body:[.68,.66,.62],coat:[.33,.7,.7,0],ear:[.5,.5,.18,.27,2.25],eyes:[.25,.0,.088,1]},
 {body:[.7,.68,.66],coat:[.24,.45,.6,0],ear:[.56,.56,.23,.23,.35],eyes:[.24,.03,.08,1]}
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
   float high=(.62+.38*k.x)*(1.-length(d)/.86);
   if(high>tall){tall=high;own=k.y;}
   cell=floor(q)+vec2(x,y);d=cell+.5+.8*(roll(cell,7.,vec2(160.,30.))-.5)-q;
   if(dot(d,d)<dot(lean,lean))lean=d;
  }
  color=vec4(tall,own,.5+.42*lean);
 }`);
 const list=(name,size,of)=>`const ${size===1?'float':'vec'+size} ${name}[${pelts.length}]=${size===1?'float':'vec'+size}[](${pelts.map(p=>(size===1?'':'vec'+size)+'('+of(p).map(v=>v.toFixed(3)).join()+')').join()});`;
 const fluffs=g.pass(surface+seen+rough1+list('bodies',3,p=>p.body)+list('coats',4,p=>p.coat)+list('earsAt',4,p=>[p.ear[0],p.ear[1],p.ear[2],p.ear[3]])+list('earLean',1,p=>[p.ear[4]])+list('eyesAt',4,p=>p.eyes)+`
 uniform sampler2D pelt;
 // Which way each ear hangs, left and right.
 vec2 lobes[2];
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
   float side=p.x<0.?-1.:1.;
   vec2 way=lobes[p.x<0.?0:1],far=p.xy*vec2(side,1.)-e.xy-way*e.w*.8;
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
  vec4 middle=texelFetch(pieces,ivec2(bead,19),0),tips=texelFetch(pieces,ivec2(bead,20),0);
  float loose=texelFetch(pieces,ivec2(bead,21),0).x;
  vec3 trail=middle.xyz*B,whip=tips.xyz*B,drift=clock*vec3(.43,.36,.51)+wish.x;
  for(int i=0;i<2;i++){
   float side=float(2*i-1),a=earLean[sort]+(earLean[sort]>1.?-loose*(.95+.14*sin(clock*.7+wish.x+float(i)))-.42*(side*whip.x+whip.y):.16*side*whip.x);
   lobes[i]=vec2(sin(a),cos(a));
  }
  float px=max(.002,fwidth(at.x)*1.2),reach=earsAt[sort].z>0.?1.95:1.5,m1=dot(o,ahead),room1=m1*m1-dot(o,o)+reach;
  if(room1<0.){color=vec4(0);return;}
  room1=sqrt(room1);
  float L=coat1.x*(1.+.22*style.z+.12*loose),s=-m1-room1,last1=room1-m1,own=wish.x,ear;
  vec3 n,root,p;
  for(int i=0;i<7;i++){
   float d=hide(o+ahead*s,sort,n,root,ear)-L;
   if(d<.01||s>last1)break;
   s+=d;
  }
  if(s>last1){color=vec4(0);return;}
  // Eyes and nose stand in the coat, and it is cropped about them.
  vec3 v=vec3(eyes.x,eyes.y,0.)/size,eyeAt=vec3(eyes.x,eyes.y,size.z*(coat1.w>.5?sqrt(sqrt(1.-dot(v*v,v*v))):sqrt(1.-dot(v,v)))+(sort==0?0.:sort==2?.35:.7)*eyes.z);
  vec2 hit1=vec2(9.,0.);int which=0;
  if(eyes.z>0.)for(int i=0;i<2;i++){
   vec2 t=met(o,ahead,vec3(i==0?eyeAt.x:-eyeAt.x,eyeAt.yz),eyes.z*vec3(1.,1.12,.8),px);
   if(t.x<hit1.x){hit1=t;which=1+i;}
  }
  vec3 noseAt=vec3(0.,eyes.y-.12,size.z+.1),noseSize=vec3(.07,.048,.05),tongueAt=vec3(0.,noseAt.y-.13,size.z+.05),tongueSize=vec3(.055,.075,.035);
  if(sort==1||sort>4){vec2 t=met(o,ahead,noseAt,noseSize,px);if(t.x<hit1.x){hit1=t;which=3;}}
  if(sort==5){vec2 t=met(o,ahead,tongueAt,tongueSize,px);if(t.x<hit1.x){hit1=t;which=4;}}
  float hard=hit1.x;
  float awake=night>.5&&fract(own*.37)<.55||fract(clock*.19+own*.37)>.97?0.:1.;
  float lod=log2(max(1.,px*280.)),left=1.,soft1=.1+.07*lod,step1=L*mix(.1,.25,smoothstep(.006,.024,px));
  // Combed by its own weight, if it has any.
  vec3 comb=coat1.y*(1.-loose)*vec3(0.,-1.,.12);
  coat1.z*=1.-.3*loose;
  vec2 last2=vec2(9.);
  bool bare=false;
  // What the hair met on the way is gathered here, and lit once at the end.
  vec3 out1,ways=vec3(0),hues=vec3(0),bends=vec3(0),roots=vec3(0);
  float high=0.,deep=0.,glow1=0.,gone=0.;
  s+=.3*step1;
  for(int i=0;i<22;i++){
   p=o+ahead*s;
   float d=hide(p,sort,n,root,ear),h=d/L,along=dot(n,ahead);
   if(h<=0.){bare=true;break;}
   if(s>=hard||left<.04||s>last1)break;
   if(h<1.){
    // The tips trail behind the middle, and drift where nothing weighs.
    vec3 swing=mix(trail,whip,h),pull=comb+swing+mix(middle.w,tips.w,h)*vec3(root.z,0.,-root.x);
    if(loose>0.)pull+=loose*.4*sin(vec3(3.1,2.3,2.7)*root.yzx+vec3(1.9,2.9,1.3)*root.zxy+drift);
    // Bent over, a hair lies lower. On the side that leads it is pressed down.
    pull-=n*dot(pull,n);
    float bent=dot(pull,pull),crop=(1.-.3*clamp(-dot(swing,n),0.,1.))*inversesqrt(1.+.3*bent);
    pull*=inversesqrt(1.+.6*bent);
    vec3 r=root-pull*h*h*L/(ear>.5?vec3(.3):size),hue=shade.rgb;
    // Cropped about the face.
    if(ear<.5&&root.z>0.){
     vec2 f=vec2(abs(root.x)*size.x,root.y*size.y);
     if(sort==0)crop*=smoothstep(.8,1.12,length(vec2(f.x/.5,(f.y+.02)/.36)));
     else if(eyes.z>0.){
      crop*=mix(.16,1.,smoothstep(eyes.z*.9,eyes.z*2.4,length(f-eyes.xy)))*mix(.34,1.,smoothstep(.08,.26,length(f-vec2(0.,noseAt.y-.03))));
      if(sort==2){
       vec2 w=f-vec2(.2,.2);w=vec2(w.x*.93+w.y*.37,w.y*.93-w.x*.37);
       hue=mix(hue,hue*hue*.12,smoothstep(.05,-.02,max(abs(w.x)-.15,abs(w.y)-.035)));
      }else{
       // A pale muzzle, and warm cheeks.
       hue=mix(hue,vec3(.95,.9,.82),(sort==1?.45:.85)*smoothstep(.27,.14,length(vec2(f.x*.85,f.y-noseAt.y+.05))));
       hue=mix(hue,vec3(1.,.36,.4),.42*smoothstep(.15,.02,length(f-vec2(eyes.x+.1,eyes.y-.17))));
      }
     }
    }
    // One step slices through hairs. It sees them drawn out along the slice, or
    // the slices would show.
    vec2 u=parting(r),slid=u-last2;last2=u;
    float run=length(slid);
    if(run>.2||run<1e-5){slid=vec2(1e-4,0.);run=1e-4;}
    vec2 thin=vec2(-slid.y,slid.x)/run*px*.62;slid*=max(1.1,px*.62/run);
    vec2 lean=(textureLod(pelt,u,lod+1.).ba-.5)/.42;
    float drawn=coat1.z*h*.8,wide=1./(1.-drawn);
    vec4 t=textureGrad(pelt,u-lean/7.*drawn*wide,thin*wide,slid*wide);
    // Tufts come to a point.
    float tall=(t.r*1.34-.2*dot(lean,lean))*crop,blur=soft1*(1.+1.3*h);
    float cover=smoothstep(h-blur,h+blur,tall+.05)*smoothstep(1.,.72,h)*smoothstep(.02,.14,crop);
    if(cover>.004){
     float h1=min(1.,h/max(.05,crop)),a=1.-exp(-cover*(1.3+1.6*(1.-h1))*step1/(.075*L)*.5);
     if(sort==3)hue=mix(hue,mix(hue.brg,vec3(1.),.35),smoothstep(-.5,.6,root.y+.25*(t.g-.5)));
     if(sort==4)glow1+=left*a*smoothstep(.5,.95,h)*step(.35,t.g);
     if(ear>.5&&sort==6)hue=mix(hue,vec3(1.,.72,.72),.6*smoothstep(.72,.92,root.z));
     hue*=.84+.32*t.g;
     // Crumbs of sugar caught in it.
     if(sort==0&&h>.4&&crop>.6){
      vec2 q=u*7.,cell=floor(q);
      float k=iceChance(cell.x+17.*cell.y+own,3.),turn1=6.28*iceChance(cell.y-9.*cell.x+own,5.);
      vec2 w=fract(q)-.5-.4*(vec2(iceChance(k,7.),iceChance(k,9.))-.5);
      w=vec2(w.x*cos(turn1)+w.y*sin(turn1),w.y*cos(turn1)-w.x*sin(turn1));
      float bit=smoothstep(.02,-.02,length(vec2(max(0.,abs(w.x)-.15),w.y))-.06)*step(k,.6);
      hue=mix(hue,pow(.62+.38*cos(6.2832*(k*1.7+vec3(0.,.33,.67))),vec3(1.6)),bit);a=mix(a,1.,.7*bit);
     }
     a*=left;left-=a;
     ways+=a*n;hues+=a*hue;bends+=a*pull*h;roots+=a*r;high+=a*h1;deep+=a*(1.-h1)*crop;gone+=a;
    }
    s+=step1*mix(.8,1.35,1.-abs(along));
   }else{
    if(along>0.&&ear<.5&&earsAt[sort].z<=0.)break;
    s+=max(d-L+.01,step1);
   }
  }
  bool met1=left>.04&&(bare||s>=hard);
  if(gone<.004&&!met1){color=vec4(0);return;}
  // Light that is alike all through the coat: what shines about it on this
  // side and beyond its edge, the open air, and the lamp past what is above.
  vec3 E=cross(U,V),mid=b.xyz+b.w*(B*p),one=shade.rgb,sum=vec3(0);
  if(gone>0.)n=normalize(ways);
  vec3 N0=B*n,near=diffuse(b.xy+N0.xy*b.w*.6),beyond1=diffuse(b.xy+N0.xy*b.w*1.45),room=mix(vec3(.34,.4,.44),vec3(.05,.045,.16),night)*skylight;
  float shaded=1.;
  vec4 over=texelFetch(pieces,ivec2(bead,15),0);
  for(int k=0;k<4;k++){
   if(over[k]<0.)break;
   vec4 q=sphere(int(over[k]));
   vec3 w=q.xyz-mid;
   float t=dot(w,SUN);
   shaded*=mix(1.,smoothstep(.62,1.35,length(w-SUN*t)/q.w),smoothstep(0.,.6*q.w,t));
  }
  vec3 lamp1=key.rgb*shaded;
  if(gone>0.){
   float by=1./gone;
   high*=by;deep*=by;
   vec3 hue=hues*by,bend=bends*by,r=roots*by;
   if(sort==4)hue=mix(vec3(.02,.018,.03),hue,.06);
   // The lamp comes in through the coat above, and past the tufts beside.
   float facing=dot(n,lampward),beside=textureLod(pelt,parting(r+(lampward-n*facing)*.085),lod+1.7).r;
   float lit=smoothstep(-.25,.8,facing)*exp(-1.9*deep/max(.3,facing+.45))*smoothstep(-.32,.22,high-1.15*beside+.08);
   float open=mix(.3,1.,high*high*(3.-2.*high))*(.62+.23*n.y+.2*n.z),edge=1.-abs(dot(n,ahead));
   vec3 T=normalize(n+bend*2.);
   float across1=dot(T,normalize(lampward-ahead)),sheen=pow(max(0.,1.-across1*across1),14.)*lit;
   // Dark at the roots, where light has gone from hair to hair; pale at the tips.
   vec3 tone1=mix(mix(hue*hue*(.55+.45*hue),hue,.35),mix(hue,vec3(1.),.16),smoothstep(0.,1.,high));
   vec3 c=tone1*(lamp1*lit*1.25+(near*mix(.55,1.,high)+beyond1*edge*high*.9)*open*1.35+room*open);
   c+=lamp1*sheen*mix(vec3(.2),hue,.5)*.35*high;
   // Fine tips against the light catch it from behind.
   c+=mix(hue,vec3(1.),.2)*high*high*edge*edge*(beyond1*.8+lamp1*.35*smoothstep(-.6,.5,facing)+room*.5);
   c+=one*glow1*by*(.55+.45*sin(clock*.8+5.*r.y+3.*r.x+own))*look(bead).w*mix(2.2,4.2,night);
   sum=c*gone;
  }
  if(met1){
   vec3 c;
   if(s>=hard){
    p=o+ahead*hard;
    vec3 centre=which==3?noseAt:which==4?tongueAt:vec3(which==1?eyeAt.x:-eyeAt.x,eyeAt.yz),r1=which==3?noseSize:which==4?tongueSize:eyes.z*vec3(1.,1.12,.8);
    n=normalize((p-centre)/(r1*r1));
    vec3 N=B*n;out1=reflect(-E,N);
    float fresnel=.045+.6*pow(1.-max(0.,dot(E,N)),5.);
    vec2 f=(p-centre).xy/r1.xy;
    vec3 light=lamp1*max(0.,.15+.85*dot(n,lampward))+near*.8+room;
    if(which==3)c=vec3(.035,.018,.022)*light+(sky(out1,.22)*fresnel+lamp1*.12*pow(max(0.,dot(out1,SUN)),14.));
    else if(which==4)c=vec3(.95,.25,.32)*(1.-.35*smoothstep(.2,.0,abs(f.x)))*light+sky(out1,.3)*fresnel;
    else if(awake<.5){
     // A lid of its own colour, and lashes.
     c=(sort==0?vec3(.95,.78,.72):one*.7)*light;
     c=mix(c,vec3(.03,.015,.02),smoothstep(.13,.06,abs(f.y+.28-.42*f.x*f.x))*smoothstep(.98,.85,abs(f.x)));
    }else if(sort==0)c=vec3(.012,.01,.014)*light+vec3(.02)*light*smoothstep(.2,1.,n.y)+sky(out1,.6)*.03;
    else{
     // Glass: dark, with a warm glow low in it, and the room in it.
     float r2=length(f),pupil=sort==2?.5:.3;
     vec3 iris=sort==2?mix(vec3(.85,.42,.03),vec3(.25,.6,.12),step(1.,mod(own,3.))):vec3(.16,.06,.03)*smoothstep(.25,-.9,f.y);
     c=mix(vec3(.006,.004,.008),iris*(.4+.9*smoothstep(.3,-.8,f.y))*(light+.12),smoothstep(pupil,pupil+.12,r2)*smoothstep(1.,.86,r2));
     c+=sky(out1,.04)*fresnel+(lamp1*.9+.25*(near+room)+.12)*smoothstep(.34,.22,length(f-vec2(-.26,.34)))+.35*(near+room)*smoothstep(.18,.09,length(f-vec2(.3,-.3)));
     if(sort==2)c=mix(c,one*.55*light,smoothstep(.02,-.02,.38-.3*f.x*(which==1?1.:-1.)-f.y));
    }
    c=mix((sort==0&&which<3?vec3(.95,.8,.74):one*.6)*(near+room+lamp1*.5),c,hit1.y);
   }else{
    // The hide itself: felt where the coat is cropped to the face.
    vec3 f=root*size;
    float plate=sort==0&&root.z>0.?smoothstep(1.1,.95,length(vec2(f.x/.5,(f.y+.02)/.36))):0.;
    vec3 light=lamp1*smoothstep(-.3,1.,dot(n,lampward))*1.05+near*1.15+room;
    vec3 felt1=mix(vec3(.95,.8,.74),mix(one,vec3(1.),.45),.3);
    felt1=mix(felt1,vec3(1.,.38,.42),.55*smoothstep(.09,.03,length(vec2(abs(f.x)-.33,(f.y+.09)*1.3))));
    float smile=max(abs(length(f.xy-vec2(0.,-.05))-.055)-.011,f.y+.055);
    felt1=mix(felt1,vec3(.05,.02,.03),smoothstep(px,-px,smile));
    c=mix(one*one*.3*light,felt1*light*(.9+.25*pow(1.-abs(dot(n,ahead)),2.)),plate);
   }
   sum+=left*c;left=0.;
  }
  float cover=1.-left;
  vec3 c=sum/cover;
  float under=smoothstep(.02,-.05,mid.z);
  c=mix(c,c*.5+diffuse(mid.xy)*.35*one,under);
  color=vec4(stored(c),cover);
 }`,stands(.36,'shade.a==1.?1.5:shade.a>4.5?1.36:shade.a==0.?1.26:1.12'));
 return {pelt,fluffs}
}
