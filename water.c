// Night Water. All time, including fades, advances on the audio sample clock.
// A freestanding stereo instrument. The host provides no audio or random numbers.
typedef unsigned int U;
typedef struct {double phase,step; float l,r,dl,dr;} Pipe;
typedef struct {float oil,head,core,hiss,swash,edge,dc;} Reel;
typedef struct {double start,span; float bend,voice,grain,rate,side;} Wave;
enum { CHOIR=16, CLEAN=CHOIR+8+4, PIPES=CLEAN+4 };
static Pipe pipes[PIPES];
// A distant fifth harmonic of 55 Hz, split between the ears.
// No tape speed modulation or crossfeed on these two strands.
static double reflectionPhase[2];
static float reflectionLevel,reflectionStep;
static float weight,weather;
static Wave wave;
static Reel reels[2];
static double sr,t,origin,span;
static U seed,noise,night,number;
static int voices,left;
static float table[4097],output[4096],color,request,shade,focus;
static double releaseAt,fadeTime,limit,hold,changed;
static float flutter,slip,lo,mid,hi,body,air;
static float droneGain,droneTarget,mixStep;
static float absf(float x){return __builtin_fabsf(x);}
static float s(float x){return x<0?0:x>1?1:x*x*(3-2*x);}
static float mix(float a,float b,float u){return a+u*(b-a);}
static float rand1(U *p){U n=*p;n^=n<<13;n^=n>>17;n^=n<<5;*p=n;return (float)(n>>8)*(1.f/16777216);}
static float rnd(void){return rand1(&seed);}
static float dust(void){return 2*rand1(&noise)-1;}
static float sine(double p){
 double ix=(p-__builtin_floor(p))*4096;
 int i=(int)ix;
 return mix(table[i],table[i+1],ix-i);
}
static float lfo(double phase){return .5f+.5f*sine(phase);}
static float curve(float x){return x/(1+absf(x));}
// Slew live controls at 25 units per second, with exact endpoints.
static float approach(float current,float target,float step){
 float delta=target-current;
 if(delta>step)return current+step;
 if(delta< -step)return current-step;
 return target;
}
#include "scene.h"
#include "rim.h"
#include "shore.h"
#include "bowl.h"
#include "sandbox.h"
#include "scape.h"
#include "ambience.h"
#include "cassette.h"
#include "master.h"
// Seven crossings in ten hours. Move the bass first, the reflections last.
typedef struct {int minutes;float rise,low,fifth,light;} Arc;
static const Arc arcs[]={
 {78,.70f,.68f,.83f,.70f},{86,.76f,1,.24f,.42f},{94,.72f,.44f,.36f,.25f},
 {81,.65f,.84f,.09f,.32f},{98,.62f,.33f,.88f,.51f},{87,.56f,.71f,.55f,.66f},
 {76,.59f,.23f,.45f,.78f}
};
enum { ARCS=sizeof(arcs)/sizeof(*arcs) };
static float riseAt;
static void cycle(void){
 const Arc *a=arcs+night%ARCS;
 span=60*a->minutes;
 riseAt=a->rise+.06f*(rnd()-.5f);
}
static void turn(void){
 wave.span=(number?136+157*rnd():138)*(1+.28*shade);
 wave.bend=.32+.28*rnd();wave.voice=number?rnd():.66;
 wave.grain=.53+.47*rnd();wave.rate=.52+.69*rnd();
 wave.side=rnd()>.5?1:-1;
 number++;
}
static void orbit(void){
 while(t>=origin+span){origin+=span;night++;cycle();}
 double q=(t-origin)/span;
 shade=s(q/.27)*(1-s((q-riseAt)/(.98f-riseAt)));
 while(t>=wave.start+wave.span){wave.start+=wave.span;turn();}
 float u=(t-wave.start)/wave.span;
 focus=u<wave.bend?s(u/wave.bend):s((1-u)/(1-wave.bend));
}
// Each strand has its own clock. Targets are interpolated at audio rate.
static void line(double hz,float amount,float pan,float spread,float drift){
 int i=voices++;Pipe *p=pipes+i;
 float meander=sine(t*(.0061+.00056*i)+.372*i)+.31*sine(t*(.034+i*.0008)+i*.17);
 p->step=(hz+drift*meander)/sr;
 float lr=pan+spread*.18f*meander;
 amount*=weight*(1+.048f*meander);
 p->dl=(amount*(1-lr)-p->l)/64;p->dr=(amount*(1+lr)-p->r)/64;
}
// The common A stays while the low D, the open E and the C sharp trade places.
static float choir(float dusk,float glow){
 const Arc *a=arcs+night%ARCS,*b=arcs+(night+1)%ARCS;
 float q=(t-origin)/span;
 float low=mix(a->low,b->low,s((q-.12f)/.43f));
 float fifth=mix(a->fifth,b->fifth,s((q-.27f)/.41f));
 float light=mix(a->light,b->light,s((q-.43f)/.39f))*(1-.87f*shade);
 float tide=lfo(t/337+.16*sine(t/491));
 float veil=lfo(t/193+.12*sine(t/317));
 float gleam=light*(.38f+.8f*color)*(.32f+.68f*glow);
 float side=focus*wave.side;
 float glint=glow*wave.voice*lfo(wave.rate*(t-wave.start)/79);
 weight=dusk*(1-.11f*low);
 // A narrow pair beats once in 16 seconds. Never retune it at a crossing.
 line(110,.068f-.025f*low,0,.04f,0);
 line(110.0625,.009f+.006f*tide,-.10f,.13f,0);
 line(220,.034f+.015f*veil,.08f,.18f,0);
 line(220.043,.009f*(1-.6f*shade),-.22f,.26f,0);
 // Thin the low pair as its octave emerges.
 line(220./3,low*(.073f-.015f*tide),-.02f,.04f,0);
 line(220./3-.047,low*.013f,.11f,.09f,0);
 line(440./3,low*(.039f+.024f*tide),.035f,.15f,0);
 line(880./3,.026f*low*(.26f+gleam),-.19f,.37f,0);
 // The third and fifth take turns below a shared octave.
 line(165,.056f*fifth*(1-.42f*low),-.09f,.17f,0);
 line(275.054,.013f*(1-fifth)*(1-low),-.29f,.23f,0);
 line(275,.036f*(1-fifth)*(.42f+light*veil),.23f,.32f,0);
 line(330,.035f*(.54f+light)*(1-.24f*veil),-.19f,.42f,0);
 // Let the return emerge on the opposite bank.
 line(330.071,(.016f+.014f*glint)*gleam,.48f*side,.37f,0);
 line(440,.034f*gleam*(1-.45f*tide),-.32f,.48f,0);
 line(550,.014f*gleam*(1-fifth),.35f,.54f,0);
 line(660.035,.009f*gleam*tide,-.41f*side,.52f,0);
 return light;
}
static void score(void){
 orbit();
 beachScore();
 voices=0;
 color+= (request-color)*(.23*64/sr);
 float g=focus,glow=g*wave.grain;
 float dusk=s((t-12)/206),quiet=1-dusk;
 float opening=1-s((t-73)/99);
 float wash=1+.07*sine(t*.021)+.08*sine(t*.0437+.3);
 weather=.16+.84*dusk;
 float lightNow=choir(sine(.25*dusk),glow);
 // The air remains where the tones have receded.
 air=(.23+.43*color)*(.47+.31*(1-g)+.41*opening+.95*(1-s(t/17)))*wash*(1-.48*shade);
 air*=.65*(.085+.915*dusk*dusk);
 body=.66+.38*color+.17*glow;
 // Keep the quiet fifth perceptible under the whole fade.
 weight=sine(.25*quiet);
 if(t<240)rimScore(quiet*(.20+.28*s(t/85)),swellHeight);
 float settle=s(t/55),deep=s(t/112);
 // First catch the 4th and 6th partials of the approaching 165 Hz
 // voice. Give its octave back the foreground as the body fills in.
 float glint=s(t/8)*(1-s((t-11)/19))*(1-.38*swellHeight);
 float reflection=glint*(.62+.38*lfo(.061*t-.18));
 line(330,(.053+.014*settle+.006*glow)*(1-.23*glint),0,.035,.002);
 line(165,(.066+.008*settle)*quiet,-.025,.12,.003);
 line(110,.037+.004*deep,.016,.04,.002);
 line(220,.030+.011*settle,.07,.24,.008);
 line(660.026,.006-.002*settle+.005*glow+.008*reflection,.23,.42,.016);
 line(440.01,.006+.016*glow,-.22,.28,.015);
 line(550.012,.004+.012*glow,.22,.35,.023);
 line(330.041,.015*(1-.58*settle),-.19,.35,.009);
 // The rim sings briefly through the gaps in the wash. A split partial
 // moves in and out of focus as the two higher tones recede.
 if(t<138){
  float open=lfo(.047*t+.139*sine(.027*t)+.47);
  float gleam=.25*quiet*(1-s(t/137))*(1-.66f*swellHeight)*(.68f+.52f*color);
  weight=gleam;
  line(990.06,.006+.017*open+.034*glint,-.29,.61,.057);
  line(990.42,.004+.010*open+.017*reflection,.5,.48,.182);
  line(1320.14,.003+.006*(1-open),-.27,.51,.091);
  line(1100.02,.012*(1-open),.28,.55,.053);
 }
 // Untaped reflections keep their own clock. Keep these slots fixed
 // when the four temporary rim voices leave the score.
 int recorded=t<240?voices:CHOIR;
 voices=CLEAN;
 float light=lfo(.019*t+.12*sine(.012*t)-.16);
 float veil=lfo(.011*t+.19*sine(.007*t)+.31);
 // The thin film behind each retreating wave catches the clean pair.
 // Leave some slow motion even after the shore has receded.
 float film=s(backwash*1.24f);
 float shimmer=.21+.34*film+.31*lfo(.083*t+.18*sine(.037*t)+.21);
 weight=shimmer*(.40+.60*s(t/16))*(1-.45*swellHeight)*
        (quiet+dusk*(.32+.38*glow)*lightNow);
 // A faint octave pair stays above the taped voices.
 line(660,.004+.009*light,-.32,.46,.015);
 line(880,.004+.007*veil,.38,.55,.021);
 line(880.09,.002+.004*(1-light),-.41,.33,.026);
 line(1320,.001+.004*light*veil,.16,.5,.036);
 // First heard behind the foam. Open more space for the return
 // each time the water drains, then give it back to the quiet fifth.
 float returnLight=s(t/13)*(1-s((t-54)/83))*(.46+.54*film);
 reflectionStep=(.0027f*returnLight-reflectionLevel)/64;
 voices=recorded;
}
static float tape(Reel *r,float x,float breeze,float bias,float hiss){
 // Head bump and short magnetisation memory. Shared speed error, independent
 // asperities and slowly varying input pressure at the two heads.
 r->head+=lo*(x-r->head);
 r->core+=mid*(x+.24*r->head-r->core);
 r->oil+=hi*(r->core-r->oil);
 r->hiss+=hi*(hiss-r->hiss);
 float grain=.014*weather*color*(.21+absf(x))*(hiss-r->hiss);
 float push=body*(1+.066*bias);
 float y=curve((x+.29*r->oil+.07*bias*x*x)*push+grain);
 r->edge+=hi*(y-r->edge);
 float magnetic=(.34*y+.66*r->edge)/(.46+.54*push);
 float m=.32*x+.68*magnetic+breeze;
 r->dc+=.041f*lo*(m-r->dc);
 return .194f*curve((m-r->dc)*.96f);
}
void init(double rate,U key,float tint,double timer){
 reflectionPhase[0]=reflectionPhase[1]=0;
 reflectionLevel=reflectionStep=0;
 sr=rate;seed=key?key:1;noise=seed^0x7b32ab31u;if(!noise)noise=17;
 hold=1;changed=-20;color=request=tint;releaseAt=1e18;fadeTime=1;limit=timer;
 lo=545/sr;mid=3300/sr;hi=9700/sr;
 droneGain=droneTarget=1;mixStep=25/sr;
 for(int i=0;i<4096;i++){
  double x=i*(6.283185307179586/4096);
  if(x>3.141592653589793)x-=6.283185307179586;
  if(x>1.57079632679)x=3.141592653589793-x;
  if(x< -1.57079632679)x=-3.141592653589793-x;
  double a=x*x;
  table[i]=x*(1-a*(1./6-a*(1./120-a*(1./5040-a*(1./362880-a/39916800)))));
 }
 table[4096]=0;
 bowlInit(key);
 for(int i=0;i<PIPES;i++)pipes[i].phase=rnd();
 beachInit(key);rimInit(key);slimeInit(key);birdInit(key);ambienceInit(key);
 cycle();turn();
}
void tint(float value){request=value<0?0:value>1?1:value;}
void drone(float value){
 droneTarget=value<0?0:value>1?1:value;
 if(!t)droneGain=droneTarget;
}
void stop(double seconds){releaseAt=t;fadeTime=seconds>.1?seconds:.1;}
static float timerGain(void){
 float tail=limit>0?s((limit-t)/90):1;
 return mix(hold,tail,s((t-changed)/10));
}
void timer(double seconds){
 hold=timerGain();changed=t;limit=seconds>0?t+seconds:0;
}
double timeNow(void){return t;}
double length(void){return span;}
double position(void){return t-origin;}
double depth(void){return shade;}
double waveNow(void){return focus;}
int finished(void){return t>=releaseAt+fadeTime||(limit>0&&t>=limit);}
int buffer(void){return (int)output;}
void render(int frames){
 for(int i=0;i<frames;i++){
  if(!left){score();left=64;} left--;
  float a=dust(),b=dust(),c=dust();
  flutter+=(191/sr)*(a-flutter);
  slip+=(6.2/sr)*(b-slip);
  double speed=1+.00021*sine(t*.218+.07*sine(t*.039))+.000058*sine(t*3.21)+.001*flutter+.015*slip;
  double softSpeed=1+weather*(speed-1);
  float x=0,y=0;
  for(int j=0;j<voices;j++){
   Pipe *p=pipes+j;
   p->phase+=p->step*(j<CHOIR?speed:softSpeed);if(p->phase>=1)p->phase-=1;
   float tone=sine(p->phase);
   p->l+=p->dl;p->r+=p->dr;
   x+=tone*p->l;y+=tone*p->r;
  }
  if(t<240)rimFrame(&x,&y);
  float clean[2]={0,0};
  for(int j=CLEAN;j<PIPES;j++){
   Pipe *p=pipes+j;
   p->phase+=p->step;if(p->phase>=1)p->phase-=1;
   float v=.194f*sine(p->phase);
   p->l+=p->dl;p->r+=p->dr;
   clean[0]+=v*p->l;clean[1]+=v*p->r;
  }
  if(t<138){
   reflectionLevel+=reflectionStep;
   for(int k=0;k<2;k++){
    double phase=reflectionPhase[k]+(k?278.:272.)/sr;
    reflectionPhase[k]=phase>=1?phase-1:phase;
    clean[k]+=reflectionLevel*sine(reflectionPhase[k]);
   }
  }
  float env=s(t/6)*(1-s((t-releaseAt)/fadeTime));
  env*=timerGain();
  droneGain=approach(droneGain,droneTarget,mixStep);
  float sea[2]={0,0},hum=droneGain*share[DRONE]*(1-.87f*calm);
  vastSpare=0;
  beachFrame(sea);
  for(int k=0;k<2;k++)sea[k]*=1-.88f*calm;
  bowlFrame(sea);lapFrame(sea);placeFrame(sea);
  for(int k=0;k<2;k++){
   Reel *r=reels+k;
   float h=k?c:b;
   r->swash+=mid*(.68*a+.32*h-r->swash);
   float breath=r->swash;
   // A separate pink band prevents tape hiss from turning into a bright wash.
   static float lows[2],band[2];
   lows[k]+=lo*(breath-lows[k]);band[k]+=mid*(breath-lows[k]-band[k]);
   float taped=.185f*tape(r,k?y:x,air*band[k],flutter*5+slip*14,h);
   float held=hum*(taped+.32f*clean[k]);
   sea[k]+=held;vastSpare+=held;
  }
  enclose(sea);
  cassette(sea);
  master(sea,env,output+2*i);
  t+=1/sr;
 }
}
#ifdef CHECK
// Wet-only impulse, using the same preallocated room as playback.
void roomProbe(int frames,int strike){
 for(int i=0;i<frames;i++)roomFrame(strike&&i==0,output+2*i);
}
// Control-only traversal for unattended timing tests and long-distance auditions.
void travel(double seconds){while(t+1<seconds){t+=1;orbit();}t=seconds;orbit();}
// Isolate the perspective mixer from the score for stereo impulse tests.
void locationProbe(int frames,float x,float y,int strike){
 spatialMix=spatialTarget;
 for(int i=0;i<frames;i++){
  float mono=0,side=0,far=0,wide=0;
  placeHit(strike&&i==0?.002f:0,screenPan(x,y),y/halfY,&mono,&side,&far,&wide);
  float *pair=output+2*i;
  pair[0]=pair[1]=returnDelta=0;
  mixLocation(pair,mono,side,far,wide,0,0,0,1);
  enclose(pair);
 }
}
#endif
