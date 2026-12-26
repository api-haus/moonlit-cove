// What the places along the zoom sound like, for someone falling asleep: leaves,
// a skate park, wind over a roof, a city below it, fields, heights, the open sea,
// and the quiet above the air. All of it is far off.
//   Air is broad and dark: pink noise under two soft low-passes. A narrow band
//   of noise growls, and white noise is sand in the ear.
//   Only its loudness moves, over seconds. A band that slides up and down is an
//   engine or a siren. Anything from 3 to 150 times a second is scratching.
//   Notes are few, short and steady, and hardly reach the long echo, which would
//   run them together into a horn.
#include "leaves.h"
enum { LEAVES,BREEZE,PARK,CITY,FIELDS,HEIGHTS,OCEAN,ORBIT,PLACES,PASSERS=5,CHIMES=16 };
// Zoom at which each comes in, is all there, begins to go, is gone.
static const float placeAt[PLACES][4]={
 {-2,-1,2.8,4.4},{2.6,4.6,13.4,15.4},{2,3,3.8,4.8},{4.4,6,8.8,10.4},{8.6,10,11.4,12.8},{10.8,12.4,13.4,15},{12.8,14.6,16.8,18.6},{16.6,18.8,99,100}};
static float place[PLACES],scapeLevel=1,scapeGoal=1,nightly,nightGoal,parkPan;
static int scapeOn;
// Pink noise for each ear, in three slopes.
static float pinkA[2],pinkB[2],pinkC[2],pinkPole[3];
typedef struct { float a,b,low,cut,floor; } Air; // Two low-passes, less the depths.
static Air leafAir[2],windAir[2],cityAir[2],rollAir[2],foamAir[2],darkAir[2];
// Wanders between 0 and 1 over some seconds, with no corners.
typedef struct { float now,mid,goal; int wait; } Gust;
static Gust gusts[2],blows[2],deeps[2];
static float leafShare,leafGoal;
static float leafGain[2],windGain[2],cityGain[2],rollGain[2],foamGain[2],darkGain[2]; // Glide to these.
static float leafNow[2],windNow[2],cityNow[2],rollNow[2],foamNow[2],darkNow[2],glide;
// A long swell of the open sea, one to each side, each of its own length.
typedef struct { float u,step,size; } Swell;
static Swell swells[2];
// Something that goes by: a car, a train far off, wheels on concrete.
typedef struct { Mode tone; float u,step,from,to,gain,joint,joints; } Passer;
// A soft note: a bird, a cricket, a bell. Without a pitch it is a puff of air.
typedef struct { float phase,step,rise,fall,level,pan,gain; int wait,left; } Chime;
static Passer passers[PASSERS];
static Chime chimes[CHIMES];
static Mode puff;
static U placeSeed;
static int nextBird,nextCricket[2],nextTap,nextCar,nextHerd,nextOrbit,beepsLeft,nextBeep,beepAt;
static float orbitFrom,orbitBeeps;
static float draw1(void){return rand1(&placeSeed);}
static int later(float from,float to){return sr*(from+(to-from)*draw1());}
void places(float level,float night,float side){
 scapeGoal=level<0?0:level>2?2:level;nightGoal=night;parkPan=side;
 if(!t){scapeLevel=scapeGoal;nightly=night;}
}
static float shareOf(const float *a,float z){return s((z-a[0])/(a[1]-a[0]))*(1-s((z-a[2])/(a[3]-a[2])));}
// swell: seconds to come up. holds: seconds at the top. fades: seconds to fall
// to a tenth.
static void chime(float hz,float gain,float pan,float swell,float holds,float fades,float after){
 for(int i=0;i<CHIMES;i++){
  Chime *p=chimes+i;
  if(p->left>0||p->level>=.0004f)continue;
  p->phase=0;p->step=hz/sr;p->level=0;p->rise=1/(swell*sr);p->fall=1-2.3f/(fades*sr);p->gain=gain*share[hz?NOTES:ORBITER];p->pan=pan;
  p->wait=after*sr;p->left=(swell+holds)*sr;
  return;
 }
}
// joints: how strongly the seams of the ground are felt.
static void passBy(float hz,float width,float seconds,float gain,float from,float to,float joints){
 for(int i=0;i<PASSERS;i++){
  Passer *p=passers+i;
  if(p->u<1&&p->step>0)continue;
  tune(&p->tone,hz,width);p->u=0;p->step=1/(seconds*sr);p->gain=gain;p->from=from;p->to=to;p->joints=joints;p->joint=0;
  return;
 }
}
// A satellite crosses in so many seconds: -1 from the left, 1 from the right.
void satellite(float from,float seconds){
 orbitFrom=from<0?-1:1;beepAt=0;beepsLeft=orbitBeeps=(int)((seconds<90?seconds:90)/.72f);nextBeep=1;nextOrbit=later(38,80)+(int)(orbitBeeps*.72f*sr);
}
static float wander(Gust *g,float from,float to,float slow){
 if((g->wait-=64)<=0){g->goal=draw1();g->wait=later(from,to);}
 float ease=64/(slow*sr);
 g->mid+=ease*(g->goal-g->mid);g->now+=ease*(g->mid-g->now);
 return g->now;
}
static void clear(Air *a,float hz,float floor){a->cut=pole(hz);a->floor=pole(floor);}
static float breathe(Air *a,float x){
 a->a+=a->cut*(x-a->a);a->b+=a->cut*(a->a-a->b);a->low+=a->floor*(a->b-a->low);
 return a->b-a->low;
}
// The wind falls away for a while. Keep some air under the echo. The drowsier it is, the longer that lasts.
static float blowing(void){return 1-.95f*calm;}
static int lullLeft,lulled;
static float lullGoal;
static void lull(void){
 if((lullLeft-=64)<=0){
  lulled=!lulled;lullGoal=lulled?.56f+.16f*draw1():0;
  lullLeft=lulled?later(9,13)*(1+.8f*drowse):later(8,15);
 }
 // It dies down slower than one notices and comes back slower still.
 static float half;
 half+=64/((lulled?1.3f:2.9f)*sr)*(lullGoal-half);calm+=64/((lulled?1.3f:2.9f)*sr)*(half-calm);
}
static void placeTurn(void){
 float z=21*vastSize,ease=64/(.9f*sr);
 sceneTurn(z);lull();
 scapeLevel=approach(scapeLevel,scapeGoal,64*mixStep*.1f);
 nightly+=64/(2.5f*sr)*(nightGoal-nightly);
 scapeOn=scapeLevel>0;
 for(int i=0;i<PLACES;i++)place[i]+=ease*(shareOf(placeAt[i],z)-place[i]);
 inland=.65f*place[CITY]+.7f*place[FIELDS]+.35f*place[HEIGHTS]+.9f*place[ORBIT];inland=(inland>.9f?.9f:inland)*(scapeLevel<1?scapeLevel:1);
 if(!scapeOn)return;
 float day=1-nightly,awake=blowing(),green=place[LEAVES]>place[FIELDS]?place[LEAVES]:place[FIELDS];
 leafGoal=place[LEAVES]+.7f*place[FIELDS]+.35f*place[HEIGHTS]+.25f*place[CITY];
 for(int c=0;c<2;c++){
  // A gust takes some seconds to arrive and longer to leave.
  float gust=(1-calm)*wander(gusts+c,3,8,1.5f),blow=wander(blows+c,4,11,2.3f),deep=wander(deeps+c,6,14,3.5f);
  leafGain[c]=share[GREEN]*(.1f+1.2f*gust*gust)*(place[LEAVES]+.5f*place[FIELDS]);
  // One tree to each side, and one overhead that both gusts reach.
  if(leafGoal>.001f){sway(trees+c,place[FIELDS]>place[LEAVES],gust);if(c)sway(trees+2,place[FIELDS]>place[LEAVES],.5f*(1-calm)*(gusts[0].mid+gusts[1].mid));}
  windGain[c]=share[WIND]*(.3f+.95f*blow)*place[BREEZE]*(1-.15f*place[HEIGHTS])*(1-.52f*place[CITY])*(1-.55f*place[FIELDS])*(1-.58f*place[OCEAN]);
  cityGain[c]=share[TOWN]*(.8f+.3f*deep)*place[CITY];
  darkGain[c]=share[DARK]*(.75f+.4f*deep)*place[ORBIT];
  // Leaves show more of their edge the harder they are stirred. A little.
  clear(leafAir+c,720+80*c+300*gust,190);
  // The swell heaves up, leans over far out and draws back with a long sigh.
  Swell *w=swells+c;
  w->u+=64*w->step;
  if(w->u>=1){w->u-=1;w->step=1/((10.5f+4*draw1())*sr);w->size=.72f+.28f*draw1();}
  float u=w->u,heave=s(u/.42f)*(1-s((u-.42f)/.58f)),sigh=s((u-.2f)/.32f)*(1-s((u-.52f)/.48f));
  rollGain[c]=share[SWELL]*.8f*place[OCEAN]*(.3f+.7f*w->size*heave);
  foamGain[c]=share[SPRAY]*.62f*place[OCEAN]*(.12f+.88f*w->size*w->size*sigh);
  leafGain[c]*=awake;windGain[c]*=awake;cityGain[c]*=awake;darkGain[c]*=awake;rollGain[c]*=awake;foamGain[c]*=awake;
 }
 float pan=1.4f*(draw1()-.5f);
 if((nextBird-=64)<=0){
  if(green*day>.2f){
   // A few quick notes from behind the trees, no two alike. Two that take turns
   // are an alarm.
   int n=3+3.9f*draw1();float hz=1380+240*draw1(),after=0;
   for(int i=0;i<n;i++){chime(hz*(.84f+.4f*draw1()),.00045f*green*day*(1-.6f*calm)*(.3f+.7f*draw1()),pan,.02f+.02f*draw1(),.004f,.05f+.04f*draw1(),after);after+=.075f+.15f*draw1()*draw1();}
  }
  nextBird=later(10,26);
 }
 for(int c=0;c<2;c++)if((nextCricket[c]-=64)<=0){
  // A meadow of crickets, slow and round, each chirp from another one. The same
  // two over and over would whistle.
  if(green*nightly>.1f)chime(1380+640*draw1(),.0003f*green*nightly*(.3f+.7f*draw1())*(.55f+.45f*gusts[1-c].now),(c?1:-1)*(.2f+.7f*draw1()),.05f,.01f,.08f,0);
  nextCricket[c]=draw1()<.03f?later(2,6):later(.24f,.62f);
 }
 if((nextTap-=64)<=0){
  if(place[PARK]>.3f){
   // Somebody rolls across, with nowhere to be.
   float turn=draw1()>.5f?1:-1,wide=.45f;
   passBy(640+90*draw1(),900,5+2.4f*draw1(),.011f*share[WHEELS]*place[PARK]*(1-.35f*nightly),parkPan-turn*wide,parkPan+turn*wide,.16f);
  }
  nextTap=later(6,13)*(1+.6f*nightly);
 }
 if((nextCar-=64)<=0){
  if(place[CITY]>.1f){
   float turn=draw1()>.5f?1:-1;
   if(draw1()<.12f)passBy(170,230,20+8*draw1(),.023f*share[CARS]*place[CITY],-.8f*turn,.8f*turn,.12f);
   else passBy(330+90*draw1(),520,8+5*draw1(),.020f*share[CARS]*place[CITY]*(.5f+.5f*draw1()),-turn*(.3f+.5f*draw1()),turn*(.3f+.5f*draw1()),0);
  }
  nextCar=later(3,8);
 }
 if((nextHerd-=64)<=0){
  // Bells of a flock across the valley, by day.
  float herd=day*(.8f*place[FIELDS]+.8f*place[HEIGHTS]);
  // Not into a lull, where the echo would make a horn of one.
  if(herd>.3f&&calm<.1f&&!lulled){int n=1+2.9f*draw1();float after=0;for(int i=0;i<n;i++){float hz=draw1()>.5f?590:525,g=.00045f*herd*(.5f+.5f*draw1());chime(hz,g,pan,.014f,.01f,.4f,after);chime(1.52f*hz,.4f*g,pan,.012f,.01f,.2f,after);after+=.7f+1.2f*draw1();}}
  nextHerd=later(9,24);
 }
 if((nextOrbit-=64)<=0){if(place[ORBIT]>.4f)satellite(draw1()-.5f,15);else nextOrbit=later(4,10);}
 if(beepsLeft>0&&(nextBeep-=64)<=0){
  // Three short and a rest as long, over and over, while it crosses, in step with
  // its lamp. A dark swell and no note: any note up here sounds like an alarm
  // far away, and a crisp puff like somebody at the microphone.
  float u=beepAt/orbitBeeps,arc=sine(.5*u+.012);
  if(beepAt%6<3)chime(0,.0058f*place[ORBIT]*arc*arc,.9f*orbitFrom*(1-2*u),.42f,.02f,.8f,0);
  beepAt++;beepsLeft--;nextBeep=.72f*sr;
 }
}
static float ease1(float *now,float goal){return *now+=glide*(goal-*now);}
static void placeFrame(float *pair){
 static int turn;
 if(turn--<=0){turn=63;placeTurn();}
 if(!scapeOn)return;
 float far[2]={0,0},notes[2]={0,0},pink[2],k=scapeLevel*__builtin_sqrt(sr/48000);
 for(int c=0;c<2;c++){
  float x=2*rand1(&placeSeed)-1;
  pinkA[c]+=pinkPole[0]*(x-pinkA[c]);pinkB[c]+=pinkPole[1]*(x-pinkB[c]);pinkC[c]+=pinkPole[2]*(x-pinkC[c]);
  x=pink[c]=pinkA[c]+.4f*pinkB[c]+.16f*pinkC[c];
  float leaf=ease1(leafNow+c,leafGain[c]),wind=ease1(windNow+c,windGain[c]),city=ease1(cityNow+c,cityGain[c]);
  float roll1=ease1(rollNow+c,rollGain[c]),foam1=ease1(foamNow+c,foamGain[c]),dark1=ease1(darkNow+c,darkGain[c]);
  if(leaf>.001f)far[c]+=.021f*leaf*breathe(leafAir+c,x);
  if(wind>.001f)far[c]+=.024f*wind*breathe(windAir+c,x);
  if(city>.001f)far[c]+=.012f*city*breathe(cityAir+c,x);
  if(roll1>.001f)far[c]+=.026f*roll1*breathe(rollAir+c,x);
  if(foam1>.001f)far[c]+=.036f*foam1*breathe(foamAir+c,x);
  if(dark1>.001f)far[c]+=.027f*dark1*breathe(darkAir+c,x);
 }
 if(ease1(&leafShare,share[GREEN]*leafGoal)>.001f){
  float left=rustle(trees),right=rustle(trees+1),above=.7f*rustle(trees+2),k=(place[FIELDS]>place[LEAVES]?.008f:.0082f)*leafShare;
  far[0]+=k*(left+.35f*right+above);far[1]+=k*(right+.35f*left+above);
 }
 for(int i=0;i<PASSERS;i++){
  Passer *p=passers+i;
  if(p->u>=1||p->step==0)continue;
  float swell=sine(.5*p->u),pan=p->from+(p->to-p->from)*p->u;
  swell*=swell;
  if(p->joints){
   // Over the seams, two pairs of wheels, blurred by the distance.
   p->joint+=1.7f/sr;if(p->joint>=1)p->joint-=1;
   float a=p->joint<.26f?sine(.5*p->joint/.26f):p->joint>.3f&&p->joint<.54f?.7f*sine(.5*(p->joint-.3f)/.24f):0;
   swell*=1+p->joints*(a*a-.35f);
  }
  float y=p->gain*swell*(1-.8f*calm)*ring(&p->tone,.7f*(i&1?pink[0]:pink[1]));
  far[0]+=y*(1-.8f*pan);far[1]+=y*(1+.8f*pan);
  p->u+=p->step;
 }
 float air=ring(&puff,.5f*(pink[0]+pink[1]));
 for(int i=0;i<CHIMES;i++){
  Chime *p=chimes+i;
  if(p->wait>0){p->wait--;continue;}
  if(p->left>0){p->left--;p->level+=p->rise;if(p->level>1)p->level=1;}
  else if(p->level<.0004f)continue;
  else p->level*=p->fall;
  p->phase+=p->step;if(p->phase>=1)p->phase-=1;
  float y=p->gain*s(p->level)*(p->step?sine(p->phase):air);
  notes[0]+=y*(1-.8f*p->pan);notes[1]+=y*(1+.8f*p->pan);
 }
 for(int c=0;c<2;c++)pair[c]+=k*far[c]+scapeLevel*notes[c];
 // It lies out there, so the open space answers it more than the bowl's bed.
 vastSend+=.35f/(1+.6f*vastWet)*(k*(far[0]+far[1])+.08f*scapeLevel*(notes[0]+notes[1]));
}
static void placeInit(U key){
 leavesInit(key);placeSeed=key^0x5ca9e33u;if(!placeSeed)placeSeed=1;
 pinkPole[0]=pole(40);pinkPole[1]=pole(250);pinkPole[2]=pole(1600);glide=1/(.05f*sr);tune(&puff,240,260);
 for(int c=0;c<2;c++){
  clear(leafAir+c,900,190);clear(windAir+c,470+40*c,115);clear(cityAir+c,350+30*c,100);
  clear(rollAir+c,290+24*c,90);clear(foamAir+c,820+60*c,210);clear(darkAir+c,315+16*c,85);
  gusts[c].now=gusts[c].mid=draw1();blows[c].now=blows[c].mid=draw1();deeps[c].now=deeps[c].mid=draw1();
  swells[c]=(Swell){.1f+.5f*c,1/((11+3*draw1())*sr),.9f};
 }
 lullLeft=later(7,10);nextBird=later(2,6);nextTap=later(1,3);nextCar=0;nextHerd=later(3,9);nextOrbit=later(3,8);
}
