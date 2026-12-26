// A little water brushing the inside of the bowl. Two independent
// patches of soft friction, interrupted by short runs of receding film.
#include "room.h"
static float roomLevel=.76f,roomTarget=.76f,foleyLevel=.24f,foleyTarget=.24f;
static U airSeed;
typedef struct {
 Mode wash,edge;
 float pressure,goal,film;
 int wait;
} Lapping;
static Lapping banks[2];

void ambience(float room,float foley){
 roomTarget=room<0?0:room>1?1:room;
 foleyTarget=foley<0?0:foley>1?1:foley;
 if(!t){roomLevel=roomTarget;foleyLevel=foleyTarget;}
}
static void ambienceInit(U key){
 airSeed=key^0xcb70471u;if(!airSeed)airSeed=1;
 roomInit(sr);wallsInit();vastInit();sceneTurn(0);placeInit(key);
 for(int i=0;i<2;i++){
  tune(&banks[i].wash,(410+105*i)*(1-.4*packed),475-215*packed);
  tune(&banks[i].edge,1640+320*i,1280);
 }
}
static void lapFrame(float *pair){
 foleyLevel=approach(foleyLevel,foleyTarget,mixStep);
 if(!wet)return;
 for(int i=0;i<2;i++){
  Lapping *p=banks+i;
  if(--p->wait<=0){
   float draw=rand1(&airSeed);
   p->goal=draw*draw;
   p->wait=sr*(.38f+3.7f*rand1(&airSeed))*(1+packed);
  }
  // A full bowl breathes slowly and hardly crackles.
  p->pressure+=(p->goal-p->pressure)*((2.1-1.5*packed)/sr);
  if(rand1(&airSeed)<(1+8*p->pressure)*(1-.97f*packed)/sr)p->film+=rand1(&airSeed);
  p->film*=1-19/sr;
  float grit=2*rand1(&airSeed)-1;
  float hush=(.31f+.56f*p->pressure+.13f*activity)*(1-.25f*packed)*share[LAP]*ring(&p->wash,grit);
  float foam=(1-.9f*packed)*share[LACE]*(.035f+.13f*p->pressure+.22f*curve(p->film))*ring(&p->edge,grit);
  float patch=.0038f*(1-.85f*calm)*wet*foleyLevel*__builtin_sqrt(sr/48000)*(hush+foam);
  pair[i]+=patch;pair[1-i]+=.36f*patch;
 }
}
static void enclose(float *pair){
 float echo[2];
 roomLevel=approach(roomLevel,roomTarget,mixStep);
 roomFrame(.5f*(pair[0]+pair[1])+spatialMix*returnDelta,echo);
 // The near walls draw back as the space opens.
 float near=roomLevel*(1-.8f*s(3.5f*vastSize));
 if(spatialMix)wallFrame(pair,near*spatialMix);
 for(int k=0;k<2;k++)pair[k]+=near*echo[k];
 vastFrame(pair,roomLevel);
}
