// What the places along the zoom sound like, for someone falling asleep: leaves,
// a skate park, wind over a roof, a city below it, fields, heights, the open sea,
// satellites. All of it is far off, so most of what is heard is the space it
// crosses. Nothing starts at once, holds a gliding note or is louder than the
// water.
enum { LEAVES,BREEZE,PARK,CITY,FIELDS,HEIGHTS,OCEAN,ORBIT,PLACES,PASSERS=5,CHIMES=28 };
// Zoom at which each comes in, is all there, begins to go, is gone, twice over.
static const float placeAt[PLACES][8]={
 {-2,-1,2.8,4.2,8.6,9.6,11.6,12.8},{-2,-1,16.2,17.6,99,99,99,99},{2,3,3.8,4.6,99,99,99,99},{4.2,5.6,8.8,10.4,99,99,99,99},
 {8.8,9.8,11.4,12.4,99,99,99,99},{10.8,12,13.4,14.4,99,99,99,99},{12.8,14.2,16.8,18.2,99,99,99,99},{16.8,18.4,99,100,99,99,99,99}};
// How strong the wind blows along the way: over a roof, along cliffs, on heights.
static const float windAt[12]={.3f,.26f,.55f,.85f,.6f,.7f,.95f,.75f,.9f,.6f,.4f,.4f};
static float place[PLACES],scapeLevel=1,scapeGoal=1,nightly,nightGoal,parkPan;
static float sway[2],swayGoal[2],flutter1[2],flutterGoal[2],bigSea[2];
static int swayWait[2],flutterWait[2],scapeOn;
static double seaPhase=.2;
static Mode leaf[2],twig[2],wind[2],street[2],roll1[2],foam1[2],dark1[2];
// Something that goes by: a car, a train far off, wheels on concrete.
typedef struct { Mode tone; float u,step,from,to,gain,joint; int wheels; } Passer;
// A soft note: a bird, a cricket, an owl, a bell, a board set down, a beep.
typedef struct { float phase,step,rise,fall,level,pan,gain; int wait,left; } Chime;
static Passer passers[PASSERS];
static Chime chimes[CHIMES];
static U placeSeed;
static int nextBird,nextCricket[3],nextOwl,nextTap,nextCar,nextBell,nextHerd,nextBuoy,nextOrbit,beepsLeft,nextBeep,beepAt;
static float orbitFrom,orbitHz,orbitBeeps;
static float draw1(void){return rand1(&placeSeed);}
static int later(float from,float to){return sr*(from+(to-from)*draw1());}
void places(float level,float night,float side){
 scapeGoal=level<0?0:level>2?2:level;nightGoal=night;parkPan=side;
 if(!t){scapeLevel=scapeGoal;nightly=night;}
}
static float shareOf(const float *a,float z){return s((z-a[0])/(a[1]-a[0]))*(1-s((z-a[2])/(a[3]-a[2])));}
// swell: seconds to come up. fades: seconds to fall to a tenth. holds: seconds
// between the two.
static void chime(float hz,float gain,float pan,float swell,float holds,float fades,float after){
 for(int i=0;i<CHIMES;i++){
  Chime *p=chimes+i;
  if(p->left>0||p->level>=.0004f)continue;
  p->phase=0;p->step=hz/sr;p->level=0;p->rise=1/(swell*sr);p->fall=1-2.3f/(fades*sr);p->gain=gain;p->pan=pan;
  p->wait=after*sr;p->left=(swell+holds)*sr;
  return;
 }
}
static void bell1(float hz,float gain,float pan,float rings,float after){
 chime(hz,gain,pan,.012f,.01f,rings,after);chime(2.01f*hz,.34f*gain,pan,.01f,.01f,.55f*rings,after);chime(2.76f*hz,.14f*gain,pan,.008f,.01f,.3f*rings,after);
}
static void passBy(float hz,float width,float seconds,float gain,float from,float to,int wheels){
 for(int i=0;i<PASSERS;i++){
  Passer *p=passers+i;
  if(p->u<1&&p->step>0)continue;
  tune(&p->tone,hz,width);p->u=0;p->step=1/(seconds*sr);p->gain=gain;p->from=from;p->to=to;p->wheels=wheels;p->joint=0;
  return;
 }
}
// A satellite crosses in so many seconds: -1 from the left, 1 from the right.
void satellite(float from,float seconds){
 orbitFrom=from<0?-1:1;beepAt=0;beepsLeft=orbitBeeps=(int)((seconds<90?seconds:90)/.72f);nextBeep=1;nextOrbit=later(38,80)+(int)(orbitBeeps*.72f*sr);
 static const float hz[5]={442.5f,497.8f,590,663.8f,737.5f};
 orbitHz=hz[(int)(4.99f*draw1())];
}
static void placeTurn(void){
 float z=21*vastSize,ease=64/(.7f*sr);
 scapeLevel=approach(scapeLevel,scapeGoal,64*mixStep*.1f);
 nightly+=64/(2.5f*sr)*(nightGoal-nightly);
 scapeOn=scapeLevel>0;
 float at=z*.55f;int k=at;if(k>10)k=10;
 float blow=mix(windAt[k],windAt[k+1],at-k<1?at-k:1);
 for(int i=0;i<PLACES;i++){
  float goal=shareOf(placeAt[i],z)*(i==BREEZE?blow:1);
  if(shareOf(placeAt[i]+4,z)>goal)goal=shareOf(placeAt[i]+4,z);
  place[i]+=ease*(goal-place[i]);
 }
 if(!scapeOn)return;
 for(int c=0;c<2;c++){
  if((swayWait[c]-=64)<=0){swayGoal[c]=draw1();swayGoal[c]*=swayGoal[c];swayWait[c]=later(1.6f,6);}
  sway[c]+=64/(1.4f*sr)*(swayGoal[c]-sway[c]);
  if((flutterWait[c]-=64)<=0){flutterGoal[c]=.25f+draw1();flutterWait[c]=later(.03f,.13f);}
  flutter1[c]+=64/(.045f*sr)*(flutterGoal[c]-flutter1[c]);
  tune(&wind[c],(150+190*sway[c]+30*c)*(1+.25f*place[HEIGHTS]),240+150*sway[c]);
 }
 // Two slow swells out of step, one to each side.
 seaPhase+=64/(11.5*sr);
 for(int c=0;c<2;c++){float u=.5f+.5f*sine(seaPhase+.31*c);bigSea[c]=u*u*(.6f+.4f*sine(seaPhase*.37+.2*c));if(bigSea[c]<0)bigSea[c]=0;}
 float day=1-nightly,green=place[LEAVES]>place[FIELDS]?place[LEAVES]:place[FIELDS];
 float pan=1.7f*(draw1()-.5f);
 if((nextBird-=64)<=0){
  if(green*day>.2f){
   int n=2+3.9f*draw1();float hz=1350+650*draw1(),after=0;
   for(int i=0;i<n;i++){chime(hz*(1-.06f*draw1())*(i&1?.84f:1),.0035f*green*day*(.6f+.4f*draw1()),pan,.03f,.01f+.05f*draw1(),.07f,after);after+=.13f+.13f*draw1();}
  }
  nextBird=later(5,17);
 }
 for(int c=0;c<3;c++)if((nextCricket[c]-=64)<=0){
  // Three crickets, each at its own pace, with rests.
  if(green*nightly>.2f&&draw1()>.16f)for(int i=0;i<3;i++)chime(1960+170*c,.0009f*green*nightly,-.75f+.7f*c,.012f,.004f,.022f,.046f*i);
  nextCricket[c]=draw1()<.06f?later(4,9):sr*(.93f+.17f*c+.04f*draw1());
 }
 if((nextOwl-=64)<=0){
  if(place[LEAVES]*nightly>.3f){chime(318,.0036f*place[LEAVES],pan,.12f,.1f,.22f,0);chime(312,.0042f*place[LEAVES],pan,.14f,.34f,.4f,.75f);}
  nextOwl=later(24,65);
 }
 if((nextTap-=64)<=0){
  if(place[PARK]>.3f){
   float turn=draw1()>.5f?1:-1,wide=.45f,long1=2.6f+2.6f*draw1();
   passBy(235+70*draw1(),230,long1,.038f*place[PARK],parkPan-turn*wide,parkPan+turn*wide,1);
   if(draw1()>.45f){
    // The board comes down on its wheels.
    float when=long1*(.55f+.2f*draw1()),g=.011f*place[PARK];
    chime(196,g,parkPan,.008f,.004f,.09f,when);chime(331,.6f*g,parkPan,.006f,.003f,.055f,when);chime(204,.5f*g,parkPan,.008f,.004f,.08f,when+.085f);
   }
  }
  nextTap=later(5,15);
 }
 if((nextCar-=64)<=0){
  if(place[CITY]>.1f){
   float turn=draw1()>.5f?1:-1;
   if(draw1()<.12f)passBy(92,70,15+8*draw1(),.021f*place[CITY],-.8f*turn,.8f*turn,0);
   else passBy(230+230*draw1(),330,5+7*draw1(),.017f*place[CITY]*(.5f+.5f*draw1()),-turn*(.3f+.6f*draw1()),turn*(.3f+.6f*draw1()),0);
  }
  nextCar=later(1.6f,6);
 }
 if((nextBell-=64)<=0){
  if(place[CITY]>.4f){int n=1+2.99f*draw1();float side1=.8f*(draw1()-.5f);for(int i=0;i<n;i++)bell1(i&1?147.5f:184.4f,.0032f*place[CITY],side1,3.4f,2.6f*i);}
  nextBell=later(45,110);
 }
 if((nextHerd-=64)<=0){
  float herd=.7f*place[FIELDS]+place[HEIGHTS];
  if(herd>.3f){int n=2+3.9f*draw1();float hz=(place[HEIGHTS]>.5f?442.5f:368.75f)*(draw1()>.5f?1:1.125f),after=0;for(int i=0;i<n;i++){bell1(hz,.0024f*herd*(.4f+.6f*draw1()),pan,1.1f,after);after+=.5f+1.1f*draw1();}}
  nextHerd=later(9,28);
 }
 if((nextBuoy-=64)<=0){
  if(place[OCEAN]>.3f){bell1(221.25f,.0058f*place[OCEAN],.5f,3.2f,0);if(draw1()>.4f)bell1(196.7f,.0042f*place[OCEAN],.5f,3,1.7f+.8f*draw1());}
  nextBuoy=later(11,26);
 }
 if((nextOrbit-=64)<=0){if(place[ORBIT]>.4f)satellite(draw1()-.5f,15);else nextOrbit=later(4,10);}
 if(beepsLeft>0&&(nextBeep-=64)<=0){
  // Three short and a rest as long, over and over, while it crosses.
  float u=beepAt/orbitBeeps,arc=sine(.5*u+.012);
  if(beepAt%6<3)chime(orbitHz,.0062f*place[ORBIT]*arc*arc,.9f*orbitFrom*(1-2*u),.08f,.03f,.15f,0);
  beepAt++;beepsLeft--;nextBeep=.72f*sr;
 }
}
static void placeFrame(float *pair){
 static int turn;
 if(turn--<=0){turn=63;placeTurn();}
 if(!scapeOn)return;
 float far[2]={0,0},k=scapeLevel*__builtin_sqrt(sr/48000);
 for(int c=0;c<2;c++){
  float x=2*rand1(&placeSeed)-1;
  if(place[LEAVES]>.001f||place[CITY]>.001f){
   float gust=(.12f+.88f*sway[c])*flutter1[c]*(place[LEAVES]+.1f*place[CITY]);
   far[c]+=gust*(.017f*ring(&leaf[c],x)+.005f*ring(&twig[c],x));
  }
  if(place[BREEZE]>.001f)far[c]+=.017f*place[BREEZE]*(.25f+.75f*sway[c])*ring(&wind[c],x);
  if(place[CITY]>.001f)far[c]+=.011f*place[CITY]*ring(&street[c],x);
  if(place[OCEAN]>.001f)far[c]+=place[OCEAN]*bigSea[c]*(.022f*ring(&roll1[c],x)+.0055f*bigSea[c]*ring(&foam1[c],x));
  if(place[ORBIT]>.001f)far[c]+=.03f*place[ORBIT]*(.6f+.4f*sway[c])*ring(&dark1[c],x);
 }
 for(int i=0;i<PASSERS;i++){
  Passer *p=passers+i;
  if(p->u>=1||p->step==0)continue;
  float x=2*rand1(&placeSeed)-1,swell=sine(.5*p->u),pan=p->from+(p->to-p->from)*p->u;
  swell*=swell;
  if(p->wheels){
   // Over the joints of the slabs, two pairs of wheels.
   p->joint+=3.1f/sr;if(p->joint>=1)p->joint-=1;
   float a=p->joint<.12f?sine(.5*p->joint/.12f):p->joint>.2f&&p->joint<.3f?.7f*sine(.5*(p->joint-.2f)/.1f):0;
   swell*=.75f+.7f*a;
  }
  float y=p->gain*swell*ring(&p->tone,x);
  far[0]+=y*(1-.8f*pan);far[1]+=y*(1+.8f*pan);
  p->u+=p->step;
 }
 for(int i=0;i<CHIMES;i++){
  Chime *p=chimes+i;
  if(p->wait>0){p->wait--;continue;}
  if(p->left>0){p->left--;p->level+=p->rise;if(p->level>1)p->level=1;}
  else if(p->level<.0004f)continue;
  else p->level*=p->fall;
  p->phase+=p->step;if(p->phase>=1)p->phase-=1;
  float y=p->gain*s(p->level)*sine(p->phase);
  far[0]+=y*(1-.8f*p->pan);far[1]+=y*(1+.8f*p->pan);
 }
 pair[0]+=k*far[0];pair[1]+=k*far[1];
 // It lies out there, so the open space answers it more than the bowl's bed.
 vastSend+=.35f/(1+.6f*vastWet)*k*(far[0]+far[1]);
}
static void placeInit(U key){
 placeSeed=key^0x5ca9e33u;if(!placeSeed)placeSeed=1;
 for(int c=0;c<2;c++){
  tune(&leaf[c],1250+130*c,1300);tune(&twig[c],2100+160*c,1300);
  tune(&street[c],118+14*c,120);tune(&roll1[c],150+18*c,170);tune(&foam1[c],720+60*c,760);tune(&dark1[c],70+7*c,46);
 }
 nextBird=later(2,6);nextOwl=later(12,30);nextTap=later(1,4);nextCar=0;nextBell=later(12,30);nextHerd=later(3,9);nextBuoy=later(3,8);nextOrbit=later(3,8);
}
