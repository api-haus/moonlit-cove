// Fluff. A simple body wears a coat of a certain depth, and the line of sight is
// followed through it. Every spot in the coat asks which hair it would belong
// to: back down the way the hair is combed, to its root, and there one picture
// of a pelt tells how tall that hair grows. The picture has smaller and smaller
// versions of itself, so far hairs blend into a soft coat instead of flickering.

// Cushions, all with the face of a slime on a plate of felt. ears: where, how wide
// and tall, how far they hang over, and how far
// one of them does on an uneven pair.
const pelts=[[0,0,0,0,0,0],[.3,.52,.14,.3,.2,1.2],[.52,.46,.17,.36,2.3,-.05],[.55,.55,.22,.22,.45,1.15],[0,0,0,0,0,0]];
const worn3=`
 flat IO vec3 across,down,start,ahead,lampward,core;
 flat IO mat3 B;
 flat IO vec4 jelly;
 flat IO float own1;
 flat IO float tall1;
`;
function fluffShaders(g,{surface,seen,stands,rough1,outline}){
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
 const list=(name,of)=>`const vec4 ${name}[${pelts.length}]=vec4[](${pelts.map(p=>'vec4('+of(p).map(v=>v.toFixed(3)).join()+')').join()});`;
 // grown is a coat on some other piece: a slime, or a ball. It leaves the
 // skin under it to the piece itself, and the face free.
 const coated2=(grown,vs)=>g.pass(surface+(grown?worn3.replaceAll('IO','in'):seen)+rough1+list('earsAt',p=>p.slice(0,4))+list('leans',p=>[p[4],p[5],0,0])+`
${grown?' const vec3 size=vec3(1.);':' const vec3 size=vec3(.72,.7,.64);'}
 uniform sampler2D pelt;
 // How deep the coat is, how strongly combed, and how much hairs lean into tufts.
 const vec3 pile=${grown?'vec3(.21,.6,.7)':'vec3(.28,.5,.66)'};
 // Which way each ear hangs, left and right.
 vec2 lobes[2];
 // Its ears, on a body so many times the size of a cushion.
 void listen1(vec3 p,float by,int pair,inout float d,inout vec3 n,inout vec3 root,inout float ear){
  vec4 e=earsAt[pair];${grown?'e.zw*=texelFetch(pieces,ivec2(bead,34),0).x;':''}
  if(e.z<=.004)return;
  float side=p.x<0.?-1.:1.;
  vec2 way=lobes[p.x<0.?0:1],far=p.xy*vec2(side,1.)-e.xy-way*e.w*.8;
  vec3 q=vec3(dot(far,vec2(way.y,-way.x))/e.z,dot(far,way)/e.w,p.z/(.6*e.z));
  float l=length(q);
  vec3 m=q/(l*vec3(e.z,e.w,.6*e.z));
  float flat1=1./length(m),d1=(l-1.)*flat1*by;
  if(d1<d){
   d=d1;m*=flat1;root=q/l;ear=1.;
   n=vec3((m.x*way.y+m.y*way.x)*side,m.y*way.y-m.x*way.x,m.z);
  }
 }
 // Below zero inside the body. Leaves the way out of it, and the root of the
 // hair that would stand here, on a ball of radius one; an ear has its own.
 float hide(vec3 p,int sort,out vec3 n,out vec3 root,out float ear){
${grown?`
  ear=0.;
  if(tall1<.5){float l=length(p);n=root=p/l;return l-1.;}
  // See body: its squared width is a cubic in its height.
  float t=clamp(.5*p.y,-.3,1.35),q=t*(5.4+t*(-8.6+t*3.2)),slope=.25*(5.4+t*(-17.2+9.6*t)),d=(dot(p.xz,p.xz)-q)/(2.*sqrt(dot(p.xz,p.xz)+slope*slope+.02));
  n=normalize(vec3(p.x,-slope,p.z));root=normalize(p-vec3(0.,.9,0.));
  listen1((p-vec3(0.,.9,0.))/1.35,1.35,sort,d,n,root,ear);
  return d;
 }
 float unused1(vec3 p,int sort,out vec3 n,out vec3 root,out float ear){
`:''}  vec3 v=p/size;
  float f=sqrt(sqrt(dot(v*v,v*v)));
  vec3 w=v*v*v/(f*f);
  n=w/(f*size);
  float steep=1./length(n),d=(f-1.)*steep;
  n*=steep;root=v/f;ear=0.;
  listen1(p,1.,sort,d,n,root,ear);
  return d;
 }
${grown?`
 // How far from the middle of a slime's face: one at the rim of its hood.
 float bare1(vec3 p){return tall1>.5&&p.z>0.?length(vec2((atan(p.x,p.z)-.2*sin(clock*.31+own1)+.5*jelly.x)/.76,(p.y-.96-.05*sin(clock*.23+own1))/.43)):9.;}
 float taken1(vec3 r){return furry(r);}
 vec3 furred(vec3 r){vec4 w=worn2(r);return mix(inkOf(mixed.z),w.rgb,(mixed.w>0.&&mixed.y<15.5?.92:.55)*w.a);}`:''}
 // Where a root lies in the picture of the pelt: on one of six sides.
 vec2 parting(vec3 r){
  vec3 a=abs(r);
  vec3 q=a.z>=a.x&&a.z>=a.y?vec3(r.xy/a.z,.1):a.x>=a.y?vec3(r.zy/a.x,.43):vec3(r.xz/a.y,.77);
  return q.xy*(1.2733-.2733*abs(q.xy))*.5+q.z+wish.x*.173;
 }
 // Where the plate of the face ends is one, on the front.
 float plate(vec3 root){return root.z>0.?length(vec2(root.x*size.x/.48,(root.y*size.y+.03)/.38)):9.;}
 void main(){
  // A slime takes the ears along with the fur.
  int sort=${grown?'tall1>.5?1+int(fract(wish.x*.53)*3.):0':'int(shade.a+.5)'};
  vec3 o=at.x*across+at.y*down+start;
  // Its hair stands on end when it is knocked.
  vec4 middle=texelFetch(pieces,ivec2(bead,19),0),tips=texelFetch(pieces,ivec2(bead,20),0);
  float loose=texelFetch(pieces,ivec2(bead,21),0).x;
${grown?'  // A slime leaves its hair behind as it does its top. A ball rolls in it.\n  middle=tips=vec4(0);loose=0.;if(tall1>.5)tips.xyz=B*vec3(-.8*jelly.x,0.,0.);\n':''}  vec3 trail=middle.xyz*B,whip=tips.xyz*B,drift=clock*vec3(.43,.36,.51)+wish.x;
  for(int i=0;i<2;i++){
   float side=float(2*i-1),a=int(fract(wish.x*.29)*4.)==i?leans[sort].y:leans[sort].x;
   a+=(a>1.5?-loose*(.95+.14*sin(clock*.7+wish.x+float(i)))-.42*(side*whip.x+whip.y):.16*side*whip.x);
   lobes[i]=vec2(sin(a),cos(a));
  }
  float px=max(.002,fwidth(at.x)*1.2),reach=${grown?'tall1>.5?3.7:1.72':'earsAt[sort].z>0.?2.4:1.72'},m1=dot(${grown?'o-core':'o'},ahead),room1=m1*m1-${grown?'dot(o-core,o-core)':'dot(o,o)'}+reach;
  if(room1<0.){color=vec4(0);return;}
  room1=sqrt(room1);
  float L=pile.x*(1.+.22*style.z+.12*loose),s=-m1-room1,last1=room1-m1,own=wish.x,ear;
  vec3 n,root,p;
  for(int i=0;i<7;i++){
   float d=hide(o+ahead*s,sort,n,root,ear)-L;
   if(d<.01||s>last1)break;
   s+=d;
  }
  if(s>last1){color=vec4(0);return;}
  float lod=log2(max(1.,px*280.)),left=1.,soft1=.1+.07*lod,step1=L*mix(.1,.25,smoothstep(.006,.024,px));
  // Combed by its own weight, if it has any.
  vec3 comb=pile.y*(1.-loose)*vec3(0.,-1.,.12);
  float tufted=pile.z*(1.-.3*loose);
  vec2 last2=vec2(9.);
  bool bare=false;
  // What the hair met on the way is gathered here, and lit once at the end.
  vec3 out1,ways=vec3(0),hues=vec3(0),bends=vec3(0),roots=vec3(0);
  float high=0.,deep=0.,long1=0.,glow1=0.,gone=0.;
  s+=.3*step1;
  for(int i=0;i<22;i++){
   p=o+ahead*s;
   float d=hide(p,sort,n,root,ear),h=d/L,along=dot(n,ahead);
   if(h<=0.){bare=true;break;}
   if(left<.04||s>last1)break;
   if(h<1.){
    // The tips trail behind the middle, and drift where nothing weighs.
    vec3 swing=mix(trail,whip,h),pull=comb+swing+mix(middle.w,tips.w,h)*vec3(root.z,0.,-root.x);
    if(loose>0.)pull+=loose*.4*sin(vec3(3.1,2.3,2.7)*root.yzx+vec3(1.9,2.9,1.3)*root.zxy+drift);
    // Bent over, a hair lies lower. On the side that leads it is pressed down.
    pull-=n*dot(pull,n);
    float bent=dot(pull,pull),crop=(1.-.3*clamp(-dot(swing,n),0.,1.))*inversesqrt(1.+.3*bent);
    pull*=inversesqrt(1.+.6*bent);
    zone=ear>.5?2:1;
    vec3 r=root-pull*h*h*L/(ear>.5?vec3(.3):size),hue=${grown?'furred(r)':'hued(r)'};
    // Cropped about the face.
    ${grown?'if(ear<.5)crop*=smoothstep(.3,.85,smoothstep(1.,1.5,bare1(p))*taken1(root));':'if(ear<.5)crop*=smoothstep(.8,1.12,plate(root));'}
    // One step slices through hairs. It sees them drawn out along the slice, or
    // the slices would show.
    vec2 u=parting(r),slid=u-last2;last2=u;
    float run=length(slid),far1=run;
    if(run>.2||run<1e-5){slid=vec2(1e-4,0.);run=1e-4;}
    vec2 thin=vec2(-slid.y,slid.x)/run*px*.62;slid*=max(1.1,px*.62/run);
    vec2 lean=(textureLod(pelt,u,lod+1.).ba-.5)/.42;
    float drawn=tufted*h*.8,wide=1./(1.-drawn);
    vec4 t=textureGrad(pelt,u-lean/7.*drawn*wide,thin*wide,slid*wide);
    // Tufts come to a point.
    float tall=(t.r*1.34-.2*dot(lean,lean))*crop,blur=soft1*(1.+1.3*h);
    float cover=smoothstep(h-blur,h+blur,tall+.05)*smoothstep(1.,.72,h)*smoothstep(.02,.14,crop);
    if(cover>.004){
     float h1=min(1.,h/max(.05,crop)),a=1.-exp(-cover*(1.3+1.6*(1.-h1))*step1/(.075*L)*.5);
     if(sort==4)glow1+=left*a*smoothstep(.5,.95,h)*step(.35,t.g);
     if(ear>.5)hue=mix(hue,vec3(1.,.66,.74),.7*smoothstep(.6,.9,root.z));
     hue*=.84+.32*t.g;
     // Crumbs of sugar caught in it.
     if(sort<4&&h>.4&&crop>.6){
      vec2 q=u*7.,cell=floor(q);
      float k=iceChance(cell.x+17.*cell.y+own,3.),turn1=6.28*iceChance(cell.y-9.*cell.x+own,5.);
      vec2 w=fract(q)-.5-.4*(vec2(iceChance(k,7.),iceChance(k,9.))-.5);
      w=vec2(w.x*cos(turn1)+w.y*sin(turn1),w.y*cos(turn1)-w.x*sin(turn1));
      float bit=smoothstep(.02,-.02,length(vec2(max(0.,abs(w.x)-.15),w.y))-.06)*step(k,.6)*smoothstep(.032,.016,far1);
      hue=mix(hue,pow(.62+.38*cos(6.2832*(k*1.7+vec3(0.,.33,.67))),vec3(1.6)),bit);a=mix(a,1.,.7*bit);
     }
     a*=left;left-=a;
     ways+=a*n;hues+=a*hue;bends+=a*pull*h;roots+=a*r;high+=a*h1;deep+=a*(1.-h1)*crop;long1+=a*min(1.,crop);gone+=a;
    }
    s+=step1*mix(.8,1.35,1.-abs(along));
   }else{
    if(along>0.&&ear<.5&&earsAt[sort].z<=0.)break;
    s+=max(d-L+.01,step1);
   }
  }
  bool met1=left>.04&&bare;
  if(gone<.004&&!met1){color=vec4(0);return;}
  // Light that is alike all through the coat: what shines about it on this
  // side and beyond its edge, the open air, and the lamp past what is above.
  vec3 E=cross(U,V),mid=b.xyz+b.w*(B*(p${grown?'-core':''})),one=${grown?'furred(root)':'hued(root)'},sum=vec3(0);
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
   high*=by;deep*=by;long1*=by;
   // Short hair hides little.
   high=mix(.9,high,smoothstep(0.,.7,long1));
   vec3 hue=hues*by,bend=bends*by,r=roots*by;
   // The lamp comes in through the coat above, and past the tufts beside.
   float facing=dot(n,lampward),beside=textureLod(pelt,parting(r+(lampward-n*facing)*.085),lod+1.7).r*long1;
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
${grown?`  if(met1&&ear>.5){
   sum+=left*one*.6*(lamp1*smoothstep(-.3,1.,dot(n,lampward))*1.05+near*1.15+room);left=0.;
  }
`:`  if(met1){
   // The hide itself, and the plate of felt: eyes, cheeks and mouth as slimes have.
   float felt1=ear<.5?smoothstep(1.1,.95,plate(root)):0.;
   vec3 light=lamp1*smoothstep(-.3,1.,dot(n,lampward))*1.05+near*1.15+room,skin=mix(vec3(.97,.84,.8),mix(one,vec3(1.),.5),.35);
   vec2 f=vec2(root.x*size.x-.05*sin(clock*.31+own),root.y*size.y+.03),eye=vec2(abs(f.x)-.235,f.y-.05);
   float cheek=length(vec2(abs(f.x)-.355,f.y+.1)/vec2(.08,.047));
   skin=mix(skin,vec3(1.,.36,.46),.6*smoothstep(1.+px*9.,.45,cheek));
   vec3 c=mix(one*.6*light,skin*light*(.9+.25*pow(1.-abs(dot(n,ahead)),2.)),felt1),ink=vec3(.03,.012,.025);
   // Open and shining, or shut in two arcs: smiling, asleep, or in a blink.
   float mood=fract(own*.37),e=eye.x/.085,nap=night>.5||mood<.25?1.:-1.,dark,shine=0.;
   vec3 iris=ink;
   if(mood<mix(.5,.8,night)||fract(clock*.19+mood)>.97)dark=smoothstep(px,-px,abs(eye.y-nap*(.055*e*e-.028))-.0165*(1.-.45*e*e))*step(abs(e),1.1);
   else{
    dark=smoothstep(1.+px*8.,1.-px*8.,length(eye/vec2(.085,.115)));
    iris+=one*.4*smoothstep(-.01,-.1,eye.y)*light;
    vec2 g1=vec2(eye.x*sign(f.x),eye.y);
    shine=min(1.,smoothstep(.032+px,.032-px,length(g1-vec2(.028,.045)))+smoothstep(.017+px,.017-px,length(g1+vec2(.03,.045))));
   }
   c=mix(c,mix(iris,vec3(1.5,1.4,1.15)*(.35+.65*skylight),shine),dark*felt1);
   vec2 lip=vec2(abs(f.x)-.036,f.y+.085);
   float curl=lip.y<0.?abs(length(lip)-.036):length(vec2(abs(lip.x)-.036,lip.y));
   float smile=smoothstep(.0105+px,.0105-px,curl)*felt1;
   c=mix(c,ink,smile);faced=max(faced,left*felt1);
   sum+=left*c;left=0.;
  }
`}  float cover=1.-left;
  vec3 c=sum/cover;
  ${grown?`float under=smoothstep(.02,-.05,mid.z);
  c=mix(c,c*.5+diffuse(mid.xy)*.35*one,under);`:'c=immersed(c,mid,B,-.47,cover);'}
  ${grown?'// It is lit already, and is no surface to be made over.\n  spotted=vec3(0);':''}
  color=shown(c,cover);
 }`,vs);
 const fluffs=coated2(false,stands(.36,'shade.a==1.||shade.a==2.?1.62:shade.a==3.?1.6:1.36')),pelted=coated2(true,outline(worn3.replaceAll('IO','out'),`
  tall1=float(tall);own1=wish.x*2.399;core=vec3(0);
  vec3 E=cross(U,V);
  if(tall){
   // The space of a slime. See gelled.
   jelly=texelFetch(pieces,ivec2(bead,18),0);
   float roll=.75*jelly.x;
   vec3 rise=sin(roll)*U-cos(roll)*V,fit=vec3(sqrt(jelly.z),1./jelly.z,sqrt(jelly.z));
   B=mat3(cos(roll)*U+sin(roll)*V,.94*rise+.342*E,.94*E-.342*rise);
   across=U*B*fit;down=V*B*fit;core=vec3(0.,.86,0.)*fit;ahead=normalize(-E*B*fit);lampward=normalize(SUN*B);
  }else{
   B=mat3(U,V,E)*transpose(mat3(Lu,Lv,cross(Lu,Lv)));
   across=Lu;down=Lv;ahead=-cross(Lu,Lv);lampward=sun;jelly=vec4(0);
  }
  start=core;`,`mixed.x==${fluffKind}.?tall?2.1:1.36:0.`));
 return {pelt,fluffs,pelted}
}
