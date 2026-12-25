// Distant spilling breakers. Three stretches of sand, one shared swell.
// Port of the staggered slap and granular spray gestures in magic-sfx/matter.py.
// Independent random streams keep the drone and its tape transport unchanged.
#include "purr.h"
static PurrState sandPurr;
static float purrLevel,purrTarget;
static float remote(void);
typedef struct {float crest,scale,energy,slant,fold;} Break;
typedef struct {
 Mode curl;
 float undertow,sandbar,floor,roll,lace,lip,grit,rush,back,slow;
 float body,foam,drain,db,df,dd;
} Sand;
static Sand sand[3];
static Break breakers[4];
static U tideSeed,splashSeed;
// 1 where the wind has died down and all but silence is left. See lull() in
// scape.h.
static float calm,drowse;
static float nextBreak,shoreLevel,shoreTarget,waterGain,waterStep,rateScale;
static int nextSlot;
static float swellHeight,backwash,bedGain,bedStep,furNear=1; // The purr is for those close by.
static float inland; // How far from any beach: in town, over fields, above the air.
static float tide(void){return rand1(&tideSeed);}
void shore(float amount){
 shoreTarget=amount<0?0:amount>1?1:amount;
 if(!t)shoreLevel=shoreTarget;
}
void purrDepth(float amount){
 purrTarget=amount<0?0:amount>1.1f?1.1f:amount;
 if(!t)purrLevel=purrTarget;
}
static void beachInit(U key){
 purrLevel=purrTarget=1;
 // Independent of the tide and spray. The low wash carries the breath.
 purr_init(&sandPurr,sr,key^0xd1cb5693u,purr_rocky,purr_natural);
 tideSeed=key^0x85c319du;if(!tideSeed)tideSeed=139;
 splashSeed=key^0x340f732u;if(!splashSeed)splashSeed=127;
 nextBreak=-5;rateScale=__builtin_sqrt(48000/sr);shore(.57f);
}
static float washShape(float x,float a,float b,float c){
 return s((x-a)/(b-a))*(1-s((x-b)/(c-b)));
}
static void beachScore(void){
 swellHeight=backwash=0;
 if(t>=210)return;
 if(t>=nextBreak){
  float height=.59f+.37f*tide()+.10f*sine(t*.031);
  Break *w=breakers+nextSlot;
  *w=(Break){nextBreak+3.2f,.83f+.36f*tide(),height,1.64f*tide()-.82f,.68f+.68f*tide()};
  nextSlot=(nextSlot+1)%4;
  nextBreak+=7.6f+4.8f*tide();
 }
 for(int j=0;j<3;j++){
  float body=.13f,foam=.085f,drain=.08f;
  for(int i=0;i<4;i++){
   Break *w=breakers+i;
   if(w->scale==0)continue;
   float age=(t-w->crest-(j-1)*w->slant)/w->scale;
   float power=w->energy*(.93f+.07f*sine(.037*t+j*.36));
   // The swell shoals before its lip falls. A late fold crosses the first.
   body+=power*(.79f*washShape(age,-3.2,-.15,3.95)+.22f*washShape(age,-.28,w->fold,4.1));
   foam+=power*power*(.92f*washShape(age,-1.05,.53,4.1)+.51f*washShape(age,.44,1.15+w->fold,6.1));
   drain+=power*washShape(age,1.64,4.33,9.5);
  }
  Sand *p=sand+j;
  // A broad hollow roll climbs as the lip thins, then drops into the wash.
  float hz=202+27*j+118*foam-34*body;
  tune(&p->curl,hz,.75f*hz);
  swellHeight+=body/3;backwash+=drain/3;
  p->db=(body-p->body)/64;p->df=(foam-p->foam)/64;p->dd=(drain-p->drain)/64;
 }
 shoreLevel+=(shoreTarget*(1-inland)-shoreLevel)*(64*2.5/sr);furNear=1-.85f*remote();
 float retreat=1-s((t-79)/131);
 bedStep=(shoreLevel*retreat*(1.24f-.84f*s(t/135))-bedGain)/64;
 waterStep=(shoreLevel*(.28f+.48f*s(t/76))*retreat-waterGain)/64;
}
static void beachFrame(float *sea){
 if(t>=210)return;
 PurrFrame fur=purr_tick(&sandPurr);
 purrLevel=approach(purrLevel,purrTarget,mixStep);
 waterGain+=waterStep;bedGain+=bedStep;
 float k=48000/sr;
 for(int j=0;j<3;j++){
  Sand *p=sand+j;
  p->body+=p->db;p->foam+=p->df;p->drain+=p->dd;
  float x=rand1(&splashSeed)*2-1,y=rand1(&splashSeed)*2-1;
  // Fine spray contacts collect in irregular groups. Soften both sides of
  // the band so the crests stay beyond the listener, without close drips.
  float hit=rand1(&splashSeed);
  float grain=hit<(.09f+.13f*p->foam)?y:0;
  p->slow+=.00062f*k*(x-p->slow);
  p->roll+=.038f*k*(x-p->roll);
  p->floor+=.016f*k*(p->roll-p->floor);
  // The broad wash carries on between crests. Remove the deep rumble
  // and soften the upper edge again behind the sandbar.
  p->undertow+=.007f*k*(p->floor-p->undertow);
  p->sandbar+=.024f*k*(p->floor-p->undertow-p->sandbar);
  float bed=p->sandbar*(1.23f+.23f*p->drain+.12f*p->body);
  p->lip+=.168f*k*(.42f*y+.7f*grain-p->lip);
  p->lace+=.132f*k*(p->lip-p->lace);
  p->grit+=.046f*k*(p->lace-p->grit);
  p->rush+=.082f*k*(y-p->rush);
  p->back+=.029f*k*(p->rush-p->back);
  float curl=ring(&p->curl,x);
  float surf=((p->roll-p->floor)*.62f+curl*.48f)*p->body+
             curl*(.30f*p->foam+.22f*p->drain)+
             (p->lace-p->grit)*(.63f+2.5f*p->slow)*p->foam+
             (p->rush-p->back)*.22f*p->drain;
  // Only the low turbulence moves with the breath. No separate animal voice.
  float ebb=s(p->drain)*(1-s(p->body));
  surf=surf*waterGain+purr_apply(bed,fur,furNear*purrLevel*(.08f+.12f*ebb),0)*bedGain;
  float pan=(j-1)*.64f;
  sea[0]+=surf*(1-pan);sea[1]+=surf*(1+pan);
 }
 float distance=.039f/rateScale;
 sea[0]*=distance;sea[1]*=distance;
}
