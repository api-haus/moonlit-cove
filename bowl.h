// Surface coordinates in bowl radii. Fixed 120 Hz horizontal disc dynamics.
// Vertical buoyancy is assumed at equilibrium. The finger entrains the water.
#include "materials.h"
enum { PIECES=96 };
static int beadCount=16,populated=0,mixStyle;
static float sizeSpread=1,magnetChance;
typedef struct {
 float x,y,r,angle,wake;
} FloatPose;
typedef struct {
 float dx,dy,spin,force,last,film,roll,mass,drag,drift,softness;
 float slip,filmLoss,edgeGain,hardness;
 int ringing,release,material,polarity,charge,still,out,called; // out: 1 on its way over the rim, 2 past it
 float weight,bounce,lowered,draw[3],homeX,homeY;
 double flipAt;
 U fieldSeed;
 float fieldStrength,reach,pole; // pole follows the polarity.
 float runX,runY,run;int keen; // Running: where to, seconds left, and 1 out over the rim, -1 back in.
 float doze,roused,breath,lungs; // Asleep, seconds until then, share of a breath, breaths a second.
 float bodyHz,edgeHz,grainHz,bodyWidth,edgeWidth,pitch,pitchTarget,bodyGain;
 Mode body,edge,grain;
} Timber;
static FloatPose poses[PIECES];
static Timber wood[PIECES];
static Mode glass[2],wash[2],magnetModes[2];
static float magneticClick,magneticPan;
static double lastMagneticHit=-1;
static unsigned long long magneticLatch[PIECES][2]; // One bit per partner.
static U poolSeed;
static double poolTick;
static float wet,targetWet,px,py,dragX,dragY,swirl,foam,flow,lip,lipPan;
static int held,grabbed=-1;
static float grabX,grabY;
// What a hand does on purpose. A held or thrown ball is aimed, and hands a
// little of that on to what it hits. Clean, single, aimed hits ring out and
// the rest of the bowl steps back. A flurry of them wears that off.
static float aimed[PIECES],flurry,hush;
static double rang[PIECES];
// The ball last in hand, and when each other one last touched it. Pressing on
// a neighbour is not a hit. Both have to have been apart.
static int hand=-1;
static double met[PIECES];
static float halfX=1,halfY=1;
#include "vast.h"
#include "spatial.h"
static float given[PIECES],lift[PIECES];
// From 0 at 22 pieces to 1 at 58, the default. Pieces there lean on each other all
// the time, so the sound keeps to real impacts and grows lower and rounder.
static float packed,packedTarget;
// Every radius is stretched to suit the water. The page can scale them all.
static float stretch=1,girth=1,crowd;
// Slimes are dealt at least twice as large as the middle of the rest. After
// that they can be made any size.
static void fatten(void){
 int others=0;
 for(int i=0;i<beadCount;i++)others+=wood[i].material!=SLIME;
 float middle=0;
 for(int i=0;i<beadCount;i++){
  if(wood[i].material==SLIME)continue;
  int rank=0;
  for(int j=0;j<beadCount;j++)
   rank+=wood[j].material!=SLIME&&(given[j]<given[i]||(given[j]==given[i]&&j<i));
  if(rank==others/2)middle=given[i];
 }
 for(int i=0;i<beadCount;i++)
  if(wood[i].material==SLIME&&given[i]<2*middle)given[i]=2*middle;
}
static float cover(void){
 float sum=.0001f;
 for(int i=0;i<beadCount;i++)sum+=3.14159f*given[i]*given[i];
 return sum;
}
// How far to stretch every radius. A crowd past 22 grows towards a full bowl,
// where all cover 76% of the water. Any more could not lie side by side. Fewer
// pieces keep their size and leave water between them.
static float crowding(float x,float y){
 float covered=cover();
 float most=.76f*4*x*y/covered,least=crowd*4*x*y;
 least=(least>1?least:1)*girth*girth;
 return __builtin_sqrtf(most<least?most:least);
}
// Past .48 only what outgrew the world, and that goes on until it fills the pond.
static float radius(int i){
 float r=given[i]*stretch,most=given[i]>.48f?1.25f*given[i]:.6f;
 return r<most?r:most;
}
// How far the middle of a piece can be from that of the pond. A giant is held by
// the walls and pressed flat between them: .98 the short way, where half is 1,
// and so much the longer the other.
static float berth(float half,float r){
 float wide=r<.98f?r:half>1?r*r/.98f:.98f;
 return half-wide>.001f?half-wide:.001f;
}
// How high its middle is. What is small goes in under the curve of a giant.
static float high(int i){float over=poses[i].r-.6f;return lift[i]+(over>0?1.6f*over:0);}
// Preserve relative position on rotation without imparting velocity.
void bounds(float x,float y){
 stretch=crowding(x,y);
 for(int i=0;i<beadCount;i++){
  FloatPose *p=poses+i;
  float r=radius(i);
  p->x*=berth(x,r)/berth(halfX,p->r);
  p->y*=berth(y,r)/berth(halfY,p->r);
  p->r=r;
 }
 halfX=x;halfY=y;held=0;grabbed=-1;dragX=dragY=0;
}
// The rim stands from 0 to .094 past the edge of the water, .092 high, with
// round corners. How far past that edge a spot is, and the way out from there.
static float past(float x,float y,float *nx,float *ny){
 const float corner=.125f;
 float u=absf(x)-halfX+corner,v=absf(y)-halfY+corner,d;
 if(u>0&&v>0){d=__builtin_sqrtf(u*u+v*v);*nx=u/d;*ny=v/d;}
 else{d=u>v?u:v;*nx=u>v;*ny=u<=v;}
 if(x<0)*nx=-*nx;
 if(y<0)*ny=-*ny;
 return d-corner;
}
static float open1; // From 0 on the water to 1 in space, where the pool is a planet.
static float climb[PIECES];
static float rough; // Shaken or stirred hard just now. Left alone, a bowl keeps its pieces.
static int roams; // Whether the ball in hand has been over the pool since it was taken.
static float pace=1,damping1=1;
// The two that live: they speak, breathe and nap.
static int living(int i){return wood[i].material==SLIME||wood[i].material==BIRD;}
#include "slime.h"
#include "bird.h"
// A stroke entrains air. Small pockets detach in groups as the film
// breaks. Schedule them on the sample clock, between the physics ticks.
enum { POCKETS=40 };
typedef struct {
 float phase,step,sweep,level,decay,attack,pan,shape,rough,rise;
 float tone,jet,decayJet;
 Mode spray;
 U seed;
 int wait;
} Pocket;
static Pocket bubbles[POCKETS];
static U waterSeed;
static float carried,draining,trail,activity,surface,pressure;
static float currentX,currentY,foamPan,waterPan;
static float wake[PIECES],shear[PIECES];
static Mode eddy[2];
#ifdef CHECK
static int emitted,magneticHits;
// Isolated unit impulse through a copy of one body, leaving playback intact.
void probeBody(int i){
 Mode body=wood[i].body;
 for(int n=0;n<4096;n++)output[n]=ring(&body,n==0);
}
int magnetContacts(void){return magneticHits;}
int beadPolarity(int i){return wood[i].polarity;}
int pocketsEmitted(void){return emitted;}
#endif
static float waterRand(void){return rand1(&waterSeed);}
// Local surface motion. A patch retains the energy of a closing gap,
// the width of the submerged wood and the film drawn up by rotation.
// The final patch follows the hand. Units are relative except for seconds,
// the effective air radius (mm) and resonance frequency (Hz).
typedef struct {
 float heave,velocity,compression,film,remaining,pan;
} Patch;
static Patch patches[PIECES+1];

static void detach(float pan,float radius,float power,float rough,float flight){
 Pocket *p=bubbles;
 for(int i=1;i<POCKETS;i++)if(bubbles[i].level+bubbles[i].jet<p->level+p->jet)p=bubbles+i;
 if(p->level>.00002f||p->jet>.00002f)return;
 // Minnaert scale at atmospheric pressure in water. Faster shear
 // fragments the film. Smaller pockets ring higher and die sooner.
 float hz=3260/radius;
 p->phase=0;p->step=hz/sr;
 // The fraction of the jet that traps a coherent pocket changes with
 // shear. More broken sheets excite a wider, shorter resonance and a
 // longer noisy tail. Each jet has its own excitation and filter state.
 float mist=curve(rough*(1.5f+4*waterRand())+.65f/radius);
 p->tone=1-.87f*mist;
 p->decay=(76+hz*(.028f+.092f*mist)+205*rough*rough)/sr;
 p->spray.a=p->spray.b=0;
 tune(&p->spray,hz*(.68f+.66f*waterRand()),hz*(.24f+.78f*mist));
 p->decayJet=(60+184*rough+65/radius)/sr;
 p->jet=mist;
 p->sweep=(.003f+.042f*rough)*p->tone*p->decay;
 p->attack=1;p->rise=(2300+hz*(.35f+rough))/sr;
 p->shape=(.08f+.42f*rough)*waterRand();
 p->rough=.8f+1.4f*mist;
 p->level=.0052f*power*(.33f+.85f*waterRand())*share[DROPS];
 p->jet*=p->level;
 p->pan=pan;p->seed=waterSeed;
 p->wait=(flight+waterRand()/120)*sr;
#ifdef CHECK
 emitted++;
#endif
}

// Integrate displaced water until a fragment pinches off. A variable
// threshold accounts for unresolved surface roughness. Subsequent sizes
// and launch times depend on the changing local state rather than a burst.
static void shed(Patch *a,float flux,float size,float power,float rough,float pan){
 a->remaining-=flux;
 while(a->remaining<0){
  float radius=.43f+size*(.19f+1.39f*waterRand())/(1+1.4f*rough);
  float vertical=(.015f+.48f*power*rough)*waterRand();
  float flight=2*vertical/9.81f;
  float side=pan+flight*(waterRand()-.5f)*rough;
  detach(side,radius,power*(.64f+.29f*radius),rough,flight);
  a->remaining+=.28f+.48f*waterRand()+.29f*radius*radius*radius;
 }
}
static void displace(int i,int j,float normal,float tangent,float pan){
 normal-=.09f*packed; // Leaning is not a splash.
 if(normal<=0)return;
 float width=poses[i].r+poses[j].r;
 float shove=curve(normal*width*2.8f);
 float slide=curve(tangent*1.9f);
 float force=shove*(1-.52f*slide)*(1-.6f*packed);
 wake[i]+=force*(1-wake[i]);
 if(i!=j)wake[j]+=force*(1-wake[j]);
 // Split the collision impulse according to the two inertias.
 float share=wood[j].mass/(wood[i].mass+wood[j].mass);
 for(int k=0;k<(i==j?1:2);k++){
  int n=k?j:i;Patch *a=patches+n;
  float part=force*(i==j?1:k?1-share:share);
  a->velocity-=part*11;
  a->compression+=part*(1-a->compression);
  a->film+=slide*part*(1-a->film);
  a->pan=pan;
 }
}
static float bounded(float value,float low,float high);
static void wetWood(int i,float slip,float acceleration){
 slip*=1-.75f*packed;acceleration*=1-.9f*packed;
 Patch *a=patches+i;
 FloatPose *p=poses+i;
 // Damped buoyant return. Larger pieces take longer to resurface.
 float omega=8/__builtin_sqrtf(p->r);
 float shove=curve(acceleration*7);
 a->velocity+=(shove*13-.48f*omega*a->velocity-omega*omega*a->heave)/120;
 a->heave+=a->velocity/120;
 float bob=curve(absf(a->velocity)*.47f);
 float roll=curve(p->r*absf(wood[i].spin));
 float agitation=curve(slip+roll+.7f*bob+shove);
 a->film+=.084f*agitation*(1-a->film);
 float drain=a->film*(.018f+.042f*bob+.024f*roll);
 a->film-=drain;
 float impact=a->compression;
 a->compression*=1-.018f/p->r;
 float rough=curve(1.6f*agitation+roll+.3f*shove);
 float flux=p->r*(2.1f*impact+1.1f*bob*bob+.52f*agitation*agitation+5.6f*drain);
 float power=curve(2.4f*impact+.85f*bob+.59f*agitation+.32f*roll);
 float radius=.48f+4.6f*p->r+1.3f*impact+.45f*bob;
 float pan=mix(screenPan(p->x,p->y),a->pan,impact);
 // In a full bowl only a real plunge lets go of a drop.
 flux=mix(flux,.3f*bounded(flux-.22f,0,1),packed);
 shed(a,flux,radius*(1+.8f*packed),power*(1-.66f*packed),rough*(1-.7f*packed),pan);
}
static float woodGain=.54f,woodGainTarget=.54f,waterGainBowl=1,waterGainTarget=1;
static float bedLevel=1,bedLevelTarget=1,bedTexture=1,bedTextureTarget=1;
static float bedPitch=1,bedPitchTarget=1,bedWidth=1,bedWidthTarget=1;
static float viscosity=1,viscosityTarget=1,relief=0,reliefTarget=0,currentGain=1,currentGainTarget=1;


// The hand stands behind what it holds.
static float heavy(int i){return wood[i].mass*(i==grabbed?3:1);}
static float bounded(float value,float low,float high){
 return value<low?low:value>high?high:value;
}
void bowlPopulation(int count,float spread,int style,float magnets){
 beadCount=count<0?0:count>PIECES?PIECES:count;
 sizeSpread=bounded(spread,0,1.5f);
 mixStyle=style<0||style>2?0:style;
 magnetChance=bounded(magnets,0,1);
 populated=1;packed=packedTarget=s((beadCount-22)/36.f);
}
int beadMaterial(int i){return wood[i].material;}
void bowlFluid(float thickness,float floorRelief){
 viscosityTarget=bounded(thickness,.55f,2.6f);
 reliefTarget=bounded(floorRelief,-1,1);
 if(!wet){viscosity=viscosityTarget;relief=reliefTarget;}
}
// How strongly the water moves by itself.
void bowlCurrent(float gain){currentGainTarget=bounded(gain,0,5);if(!wet)currentGain=currentGainTarget;}
// Big things move slowly and ring long. 0 is a pool of balls, 1 a planet's.
// The next woodScale of each piece takes the ring up.
void bowlGiant(float size){size=bounded(size,0,1);open1=s((size-.8f)/.1f);vastness(size);pace=1-.45f*size;damping1=1-.68f*size;}
static void tuneWood(Timber *b,float pitch){
 b->pitch=pitch;
 tune(&b->body,bounded(b->bodyHz*pitch,20,.42*sr),b->bodyWidth*damping1);
 tune(&b->edge,bounded(b->edgeHz*pitch,20,.42*sr),b->edgeWidth*damping1);
 tune(&b->grain,bounded(b->grainHz*pitch,20,.42*sr),350*damping1);
}
static void tuneBed(float pitch,float width){
 bedPitch=pitch;bedWidth=width;
 tune(wash,340*pitch,380*width);tune(wash+1,1190*pitch,860*width);
 tune(eddy,680*pitch,470*width);tune(eddy+1,bounded(2670*pitch,20,.42*sr),1750*width);
}
float woodCenter(int i){return wood[i].bodyHz;}
void woodScale(int i,float ratio){
 Timber *b=wood+i;
 b->pitchTarget=bounded(ratio,.15f,32); // Allow deep bodies to reach unison at zero spread.
 if(!wet)tuneWood(b,b->pitchTarget);
}
void bowlMix(float timber,float water){
 woodGainTarget=.54f*bounded(timber,0,1.5f);waterGainTarget=bounded(water,0,4);
 if(!wet){woodGain=woodGainTarget;waterGainBowl=waterGainTarget;}
}
void waterBed(float level,float pitch,float width,float texture){
 bedLevelTarget=bounded(level,0,4);bedTextureTarget=bounded(texture,0,2);
 bedPitchTarget=bounded(pitch,.5f,2);bedWidthTarget=bounded(width,.25f,2);
 if(!wet){
  bedLevel=bedLevelTarget;bedTexture=bedTextureTarget;
  tuneBed(bedPitchTarget,bedWidthTarget);
 }
}
static float poolRand(void){return rand1(&poolSeed);}
// Read-only visual snapshot. Keep the five-float pose ABI unchanged.
float *surfaceState(void){
 static float state[PIECES*4];
 for(int i=0;i<beadCount;i++){
  state[i*4]=patches[i].heave;
  state[i*4+1]=patches[i].film;
  state[i*4+2]=wood[i].polarity;
  state[i*4+3]=lift[i];
 }
 return state;
}
FloatPose *floats(void){return poses;}
int poseLength(void){return beadCount * sizeof(FloatPose) / sizeof(float);}
void bowl(int on){targetWet=on?1:0;if(!on){held=0;grabbed=-1;}}
void stir(float x,float y,int down){
 if(!down){held=0;grabbed=-1;return;}
 if(held){
  dragX+=x-px;dragY+=y-py;
 }else foam+=.12f;
 px=x;py=y;held=1;stirred=t;
}
// Preserve where the pointer met the bead instead of snapping its center.
void grabBead(int i,float x,float y){
 if(!held||!targetWet||i<0||i>=beadCount)return;
 FloatPose *p=poses+i;
 grabbed=hand=i;roams=wood[i].out;for(int j=0;j<PIECES;j++)met[j]=-1;
 grabX=bounded(p->x-x,-p->r,p->r);
 grabY=bounded(p->y-y,-p->r,p->r);
}
// One in three stands out, half of those light and half heavy.
static float heft(U *rng){
 float kind=rand1(rng),much=rand1(rng);
 return kind<.16f?.32f+.25f*much:kind>.84f?1.9f+1.3f*much:.86f+.3f*much;
}
// A spring from the pointer to where the ball was taken. A light ball snaps
// after it, a heavy one trails, swings past and keeps its way when let go.
static float followGrab(float position,float speed,float target,float bound,float mass){
 const float omega=bounded(42/mass,17,62),damping=.65f;
 float error=bounded(bounded(target,-bound,bound)-position,-.24f,.24f);
 return speed+(omega*omega*error-2*damping*omega*speed)/120;
}
static int pickMaterial(U *rng){
 static const unsigned char weights[3][MAGNET]={
  {19,14,12,8,9,13,3,11,4,7},
  {24,17,16,13,15,4,1,3,2,5},
  {7,5,6,3,4,21,10,18,12,14}
 };
 if(rand1(rng)<magnetChance)return MAGNET;
 float draw=100*rand1(rng);
 for(int i=0;i<MAGNET-1;i++){
  draw-=weights[mixStyle][i];
  if(draw<0)return i;
 }
 return FACETED_GLASS;
}
// What a piece weighs, how it moves and how it rings, from its size and finish.
static void carve(int i){
 Timber *b=wood+i;
 const BeadMaterial *m=materials+b->material;
 float r=given[i],depth=s((r-.16f)/.06f),large=s((r-.22f)/.08f);
 // Sizes and finishes count for a quarter of their real weight, so that most
 // pieces are a fair match. `weight` makes the few that are not.
 b->mass=__builtin_sqrtf(__builtin_sqrtf(r*r*(1+.85f*depth)*m->mass/.0213f))*b->weight;
 b->drag=(1-.50f*depth-.14f*large)*m->mobility;
 b->drift=(1-.61f*depth-.15f*large)*m->mobility;
 b->softness=depth+.14f*large;
 float f=(76+17*b->draw[0])/r*(1-.24f*depth)*m->pitch;
 b->bodyHz=f*1.35f;b->bodyWidth=(49+21*b->draw[1])*(1-.46f*depth)*m->bandwidth;
 b->edgeHz=f*(1.92+.38*b->draw[2]);b->edgeWidth=(79-22*depth)*m->bandwidth;
 b->grainHz=3.6f*f;
}
// Give the larger bodies a lower, longer note. Keep a little more of
// the original edge so the contact still reads through the water.
static void voice(int i){
 Timber *b=wood+i;
 b->bodyHz*=b->lowered;b->edgeHz*=b->lowered;b->grainHz*=b->lowered;
 float size=s((given[i]-.17f)/.055f);
 b->bodyHz*=1-.32f*size;
 b->edgeHz*=1-.21f*size;
 b->grainHz*=1-.12f*size;
 // A narrower body mode loses attack level, so restore part of that energy.
 float low=s((460-b->bodyHz)/260);
 b->bodyWidth*=(1-.32f*low)*(1-.28f*size);
 b->bodyGain=.126f*(1+1.35f*low)*(1+.25f*size)*(1+.55f*packed);
 b->bodyHz*=1-.36f*packed;b->edgeHz*=1-.45f*packed;b->grainHz*=1-.5f*packed;
 b->softness+=.55f*packed*(1-b->softness);
 tuneWood(b,b->pitchTarget);
}
// Give the lower voices room even when the size draw is tightly clustered.
// Rank once at startup, then voice the larger pieces by actual radius.
static void voiceBowl(void){
 float original[PIECES];
 for(int i=0;i<beadCount;i++)original[i]=wood[i].bodyHz;
 for(int i=0;i<beadCount;i++){
  Timber *b=wood+i;
  int rank=0;
  for(int j=0;j<beadCount;j++)
   rank+=original[j]<original[i]||(original[j]==original[i]&&j<i);
  if(rank<(beadCount-1)/2){
   float ceilingHz=140+105*curve(original[i]/520)+1180.f*rank/beadCount;
   if(b->bodyHz>ceilingHz)b->lowered=ceilingHz/b->bodyHz;
  }
  voice(i);
 }
}
// Independent field clocks leave the population and splash draws alone.
static void magnetise(Timber *b){
 b->fieldStrength=.64f+.66f*rand1(&b->fieldSeed);
 b->reach=.19f+.16f*rand1(&b->fieldSeed);
}
static void populate(U key){
 U materialSeed=(key^0x795261bdu)|1,heftSeed=(key^0x3c6ef372u)|1;
 for(int i=0;i<beadCount;i++){
  float a=i*.381966f,d=.226f*__builtin_sqrtf(i+.35f);
  FloatPose *p=poses+i;Timber *b=wood+i;
  p->x=d*sine(a);p->y=d*sine(a+.25);
  p->angle=6*poolRand();p->r=.103f+.057f*poolRand();
  // Five wider, deeper-drafted pieces. Their size is also sent to
  // the canvas, where the wider pieces show figured end grain.
  if(i==2)p->r=.181f;
  if(i==7)p->r=.201f;
  if(i==11)p->r=.221f;
  if(i==14){p->r=.269f;p->x=-.54f;p->y=.30f;}
  if(i==15){p->r=.301f;p->x=.53f;p->y=-.31f;}
  if(populated){
   float radius=.104f+.071f*rand1(&materialSeed);
   if(rand1(&materialSeed)<.19f)radius+=.03f+.095f*rand1(&materialSeed);
   p->r=bounded(mix(.146f,radius,sizeSpread),.074f,.31f);
   double az=a+.065*(rand1(&materialSeed)-.5);
   float distance=.88f*__builtin_sqrtf((i+.28f)/beadCount);
   p->x=distance*sine(az);p->y=distance*sine(az+.25);
   b->material=pickMaterial(&materialSeed);
   if(b->material!=MAGNET){
    float rare=rand1(&heftSeed);
    if(rare<.065f){b->material=SLIME;p->r=bounded(2.3f*p->r,.2f,.42f);}
    else if(rare<.155f)b->material=GLOW;
    else if(rare<.205f)b->material=NIGHTLIGHT;
   }
   if(b->material==MAGNET){
    b->polarity=rand1(&materialSeed)<.5f?-1:1;b->charge=1;
    b->flipAt=t+1.2+7*rand1(&materialSeed);
    b->fieldSeed=(key^((i+1)*0x9e3779b9u))|1;
    magnetise(b);
   }
  }
  given[i]=p->r;
  for(int k=0;k<3;k++)b->draw[k]=poolRand();
  b->weight=populated?heft(&heftSeed):1;b->lowered=b->pitchTarget=1;b->bounce=materials[b->material].bounce;
  b->last=-1;
 }
 fatten();
 for(int i=0;i<beadCount;i++)carve(i);
 voiceBowl();
 crowd=.87f*packed*beadCount/(64*cover());
}
static void bowlInit(U key){
 waterSeed=(key^0x5415b23u)|1;
 poolSeed=key^0xbead51;if(!poolSeed)poolSeed=17;
 for(int i=0;i<beadCount;i++)patches[i].remaining=.1f+.9f*waterRand();
 patches[PIECES].remaining=.1f+.9f*waterRand();
 populate(key);
 tune(glass,879,12);tune(glass+1,2037,22);
 tuneBed(1,1);
 tune(magnetModes,1730,210);tune(magnetModes+1,3280,660);
}
// Vary excitation without consuming any physics or splash randomness.
static float articulation(float speed,float glance,float depth,float grain,float strike){
 float strength=.32f+1.16f*curve(3.1f*speed);
 float face=.73f+.46f*grain;
 return strength*face*(1-.45f*glance)*(1-.27f*depth)*(.71f+.58f*strike);
}
static void plop(int i,float lift);
// From afar every small knock at once is a growl. One at a time gets through
// whole instead, wood and the deep ones most often, and then some quiet.
static U carrySeed=1;
static double carryAt;
static float afar(int i,float aim,float soft){
 float part=mix(share[TOUCH],share[AIMED],aim),deep=wood[i].bodyHz*wood[i].pitch/330;
 if(share[CHOSEN]<=part||t<carryAt)return part*soft;
 float carry=materials[wood[i].material].carry;
 if(rand1(&carrySeed)>carry*carry/(1+deep*deep))return part*soft;
 carryAt=t+.5+2.6*rand1(&carrySeed)*rand1(&carrySeed)+.9*drowse;
 // A faint one is lifted, so that it is worth waiting for.
 return share[CHOSEN]*(.5f+.5f*carry)*__builtin_sqrtf(.15f*soft);
}
static void knock(int i,float v,float tangent,int wall,float aim){
 Timber *b=wood+i;FloatPose *p=poses+i;
 // Resting pressure and repeated constraint corrections are one contact.
 float gap=t-b->last;
 b->last=t;
 // A ball that leans on others is still free to be struck.
 float single=1-curve(flurry);
 aim*=s((v-.25f)/.75f)*s(1.6f*single);
 if(v<.046f||(gap<.082f&&(aim<.1f||t-rang[i]<.12)))return;
 rang[i]=t;
 float power=curve(3.6f*v)*(.73f+.27f*poolRand());
 p->wake=power;
 // Water cushions the contact. Simultaneous hits share a small crest budget.
 float soft=power/(1+.75f*pressure);
 pressure+=.48f*power;
 // Tangential slip draws a film along the grain. A rolling edge can
 // glance a second time before the two surfaces separate.
 float slipSpeed=curve(tangent*2.2f);
 float glance=tangent/(.025f+v+tangent);
 float depth=wake[i];
 float grain=lfo(p->angle*.31831f+.17f*i);
 float strike=waterRand();
 soft*=articulation(v,glance,depth,grain,strike);
 float clear=aim*(1-.6f*glance)*single;
 soft*=(1+.75f*clear)*(1-.55f*hush*(1-aim));
 soft*=1-.8f*(1-single)*(1-single);
 // From far off, small touches run together into a growl. Only a meant one carries.
 soft=afar(i,aim,soft);
 soft*=1-.5f*drowse*(1-aim);
 flurry+=.75f*aimed[i];if(clear>hush)hush=clear;
 // A hard blow spends more of its energy in the water.
 soft/=1+1.08f*soft;
 b->slip=glance;
 b->film=soft*(.038f+.102f*slipSpeed+.035f*depth);
 b->filmLoss=(83-49*glance)/(1+.64f*b->softness);
 // Grain orientation and immersion vary at every contact.
 b->hardness=(.54f+.35f*grain+.34f*curve(3*v))*(1-.32f*glance);
 b->edgeGain=(1.24f-.34f*glance)*(1-.18f*depth)*b->hardness*materials[b->material].edge*(1-.6f*packed)*(1+.55f*clear);
 b->ringing=1;
 b->force+=soft*(1-.18f*glance);
 // Rolling contact only re-excites the edge when it has slipped.
 b->roll=soft*slipSpeed*glance*(.15f+.4f*waterRand());
 b->release=(.004f+.013f*p->r/(.07f+tangent))*sr;
 foam+=.045f*power;
 // A slime squelches.
 if(b->material==SLIME)detach(screenPan(p->x,p->y),2.4f+6*p->r,.45f*power,.1f,0);
 if(wall){lip+=soft;lipPan=screenPan(p->x,p->y);lipDepth=p->y/halfY;}
}
#ifdef CHECK
float probeKnock(float speed,float tangent){
 knock(0,speed,tangent,0,0);
 return wood[0].force;
}
#endif
// One pass of contacts leaves a crowd overlapped. Ease the rest apart as
// spheres, without adding speed, heavier pieces least. A piece squeezed from
// both sides has only one way to go: up, over its neighbours, until there is
// room for it to sink back.
static void uncrowd(void){
 for(int i=0;i<beadCount;i++){
  // Some float a little higher, and those give way first.
  float rest=packed*poses[i].r*(i*7%5==0?.3f:.05f*(i%3));
  // Who runs climbs over the others.
  int runs=wood[i].run>0;
  if(runs)rest=.8f*poses[i].r;
  lift[i]+=wood[i].out?.14f*(climb[i]-lift[i]):bounded(rest-lift[i],-.19f*poses[i].r*poses[i].r-.001f,runs?.007f:.002f);
 }
 for(int pass=0;pass<6;pass++){
  for(int i=0;i<beadCount;i++){
   FloatPose *p=poses+i;
   for(int j=i+1;j<beadCount;j++){
    FloatPose *q=poses+j;
    float x=q->x-p->x,y=q->y-p->y,z=high(j)-high(i),r=p->r+q->r,d2=x*x+y*y+z*z;
    if(d2>=r*r||d2==0)continue;
    float d=__builtin_sqrtf(d2),w=heavy(j)/(heavy(i)+heavy(j)),push=.8f*(r-d)/d;
    p->x-=w*push*x;p->y-=w*push*y;lift[i]-=w*push*z;
    q->x+=(1-w)*push*x;q->y+=(1-w)*push*y;lift[j]+=(1-w)*push*z;
   }
   if(wood[i].out)continue;
   p->x=bounded(p->x,-berth(halfX,p->r),berth(halfX,p->r));
   p->y=bounded(p->y,-berth(halfY,p->r),berth(halfY,p->r));
   lift[i]=bounded(lift[i],0,.85f*p->r);
  }
 }
}
// Past the rim a piece rolls over it, falls in and drifts off. In space nothing
// slows it down.
static void roam(int i,float ux,float uy){
 FloatPose *p=poses+i;Timber *b=wood+i;
 float nx,ny,d=past(p->x,p->y,&nx,&ny),off=absf(d-.047f)-.047f,top=off>0?off/p->r:0;
 float *vx=&b->dx,*vy=&b->dy,go=*vx*nx+*vy*ny;
 climb[i]=top<1?.092f+p->r*(__builtin_sqrtf(1-top*top)-.15f):.9f*open1*p->r;
 if(b->out==1){
  int outward=b->keen?b->keen>0:d>.047f||go>0;
  if(i!=grabbed){
   float least=outward?.34f:-.34f,more=outward?(go<least?least-go:0):(go>least?least-go:0);
   *vx+=.12f*more*nx;*vy+=.12f*more*ny;
  }
  if(living(i)&&!b->called&&i!=grabbed&&d>.047f&&outward){b->called=1;cry(i,__builtin_sqrtf(*vx**vx+*vy**vy));}
  if(b->keen<=0&&d<-bounded(p->r,0,.8f)&&(i!=grabbed||past(px+grabX,py+grabY,&nx,&ny)<0))b->out=b->called=0;
  else if(b->keen>=0&&d>.094f+.8f*p->r){b->out=2;if(open1<.5f)plop(i,1);}
  return;
 }
 if(i==grabbed){if(off<p->r)b->out=1;return;}
 if(b->run>0){if(b->keen<0&&off<p->r)b->out=1;if(off>=p->r||b->keen<0)return;}
 float drag=.055f*b->drag*(1-open1),away=.045f+.02f*sine(.06*t+i*.31),along=.05f*sine(.041*t+i*.17);
 *vx+=drag*(away*nx-along*ny-*vx)+.05f*(1-open1)*b->drift*ux/(1+10*((p->x-px)*(p->x-px)+(p->y-py)*(p->y-py)));
 *vy+=drag*(away*ny+along*nx-*vy)+.05f*(1-open1)*b->drift*uy/(1+10*((p->x-px)*(p->x-px)+(p->y-py)*(p->y-py)));
 if(open1>.5f&&go<.16f){*vx+=.004f*nx;*vy+=.004f*ny;}
 if(off<p->r){
  p->x+=(p->r-off)*nx;p->y+=(p->r-off)*ny;
  if(go<0){*vx-=1.5f*go*nx;*vy-=1.5f*go*ny;knock(i,-go,0,1,0);}
 }
}
static void poolStep(void){
 // Coefficients glide on the physics clock, with resonator state intact.
 for(int i=0;i<beadCount;i++){
  Timber *b=wood+i;
  if(b->pitch!=b->pitchTarget)tuneWood(b,approach(b->pitch,b->pitchTarget,.08f));
 }
 if(bedPitch!=bedPitchTarget||bedWidth!=bedWidthTarget)
  tuneBed(approach(bedPitch,bedPitchTarget,.06f),approach(bedWidth,bedWidthTarget,.06f));
 viscosity=approach(viscosity,viscosityTarget,.025f);
 currentGain=approach(currentGain,currentGainTarget,.025f);
 packed=approach(packed,packedTarget,.004f);
 relief=approach(relief,reliefTarget,.025f);
 float fluidRate=1/(.35f+.65f*viscosity);
 // With a ball in hand the pointer is above the water, not in it.
 float dip=grabbed<0?fluidRate:.12f*fluidRate;
 float ux=curve(37*dragX)*dip,uy=curve(37*dragY)*dip;
 dragX=dragY=0;rough*=.98f;
 float speed=__builtin_sqrtf(ux*ux+uy*uy);
 if(speed>.8f)rough=1;
 swirl=.992f*swirl+.087f*(px*uy-py*ux);
 foam=curve(.14f*(foam+.12f*speed))/.14f;
 // Smooth pointer velocity across input reports. A change of direction
 // shears the wake. A lift drains only water actually gathered in motion.
 currentX+=.14f*(ux-currentX);currentY+=.14f*(uy-currentY);
 float travel=__builtin_sqrtf(currentX*currentX+currentY*currentY);
 float turn=absf(currentX*uy-currentY*ux);
 carried+=.058f*travel*(1-carried);
 float spill=carried*(held?.004f+.055f*turn:.029f+.042f*carried);
 carried-=spill;
 draining=.961f*draining+spill;
 if(speed>0)trail+=.19f*(screenPan(px,py)-trail);
 float spray=curve(3*travel+5*turn+draining);
 shed(patches+PIECES,(travel*.33f+turn*.9f+spill*15)*(1-.93f*packed),
      (.52f+carried+.75f*draining)*(1+.8f*packed),curve(1.4f*travel+draining+spill*15)*(1-.6f*packed),
      spray*(1-.6f*packed),trail);
 pressure*=.86f;flurry*=.985f;hush*=.985f;
 float current=(.27f*sine(.075*t+.13*sine(.19*t))+1.25f*curve(swirl))*(1-.4f*packed)*currentGain;
 float energy=0,spread=0,where=0;
 for(int i=0;i<beadCount;i++){
  FloatPose *p=poses+i;Timber *b=wood+i;
  // Retire silent resonators on the physics clock.
  if(b->ringing){
   if(b->force<1e-12f)b->force=0;
   if(!b->release&&b->film<1e-10f&&b->force==0&&
      absf(b->body.a)+absf(b->body.b)+absf(b->edge.a)+absf(b->edge.b)+
      absf(b->grain.a)+absf(b->grain.b)<1e-10f)b->ringing=0;
  }
  float x=p->x-px,y=p->y-py,d2=x*x+y*y;
  float catchment=1/(1+10*d2);
  float push=held&&grabbed<0?5*s(1-d2/.065f):0;
  float vx=currentGain*.18f*sine(.152*t+.32*p->y+i*.16)-current*p->y/halfY;
  float vy=currentGain*.17f*sine(.113*t-.4*p->x+i*.31)+current*p->x/halfX;
  float oldX=b->dx,oldY=b->dy,full=radius(i);
  if(absf(full-p->r)>1e-5f)p->r+=.05f*(full-p->r);
  float shoal=relief*(.55f*sine(.34f*p->x+.19f*p->y)+.45f*sine(.16f*p->x-.52f*p->y+.12f));
  float floorDrag=bounded(.3f+.7f*viscosity+.45f*shoal,.25f,3.6f);
  if(b->charge==1&&t>=b->flipAt){
   b->polarity=-b->polarity;
   float dwell=rand1(&b->fieldSeed);
   b->flipAt=t+1.4+8*dwell*dwell;
  }
  b->pole+=.02f*(b->polarity-b->pole);
  if(i==grabbed){
   // Held past the rim, it is lifted over.
   float nx,ny,d=past(px+grabX,py+grabY,&nx,&ny);
   roams|=d<0;
   if(!b->out&&roams&&d>.047f)b->out=1;
   float far=b->out?2:0;
   b->dx=followGrab(p->x,b->dx,px+grabX,far+berth(halfX,p->r),b->mass);
   b->dy=followGrab(p->y,b->dy,py+grabY,far+berth(halfY,p->r),b->mass);
   aimed[i]=1;
   b->homeX=p->x;b->homeY=p->y;
  }else if(b->out);
  else if(b->still){
   b->dx=followGrab(p->x,b->dx,b->homeX,berth(halfX,p->r),.5f);
   b->dy=followGrab(p->y,b->dy,b->homeY,berth(halfY,p->r),.5f);
  }else{
   b->dx+=b->drag*(.018f*(b->drift*vx-b->dx*floorDrag+push*x)+.185f*b->drift*catchment*ux);
   b->dy+=b->drag*(.018f*(b->drift*vy-b->dy*floorDrag+push*y)+.185f*b->drift*catchment*uy);
  }
  if(b->run>0){
   float nx,ny;
   b->run-=1/120.f;
   if(i!=grabbed){
    b->dx+=.07f*(b->runX-b->dx);b->dy+=.07f*(b->runY-b->dy);
    if(b->still&&!b->out){b->homeX=p->x;b->homeY=p->y;}
    if(b->keen>0&&!b->out&&past(p->x,p->y,&nx,&ny)>-p->r-.001f){b->out=1;b->dx+=.3f*nx;b->dy+=.3f*ny;}
   }
  }else b->keen=0;
  aimed[i]*=.992f;
  b->spin+=b->drag*(.018f*(b->drift*current-b->spin)+b->drift*catchment*(y*ux-x*uy));
  p->angle+=b->spin/120;p->wake*=.974f;
  if(b->out)roam(i,ux,uy);
  p->x+=b->dx/120;p->y+=b->dy/120;
  // Flow relative to the wood, weighted by the width that cuts it.
  float rx=b->dx-vx-catchment*currentX,ry=b->dy-vy-catchment*currentY;
  float slip=__builtin_sqrtf(rx*rx+ry*ry)+p->r*absf(b->spin-current);
  wetWood(i,slip*fluidRate,absf(b->dx-oldX)+absf(b->dy-oldY));
  shear[i]+=.11f*(curve(slip)-shear[i]);
  wake[i]*=1-.0045f/p->r;
  float displaced=p->r*(shear[i]*shear[i]+wake[i]);
  energy+=displaced;where+=(spatialTarget?screenPan(p->x,p->y)*halfX:p->x)*displaced;
  spread+=displaced*shear[i];
 }
 for(int i=0;i<beadCount;i++){
  FloatPose *p=poses+i;Timber *b=wood+i;
  for(int j=i+1;j<beadCount;j++){
   FloatPose *q=poses+j;Timber *c=wood+j;
   float x=q->x-p->x,y=q->y-p->y,d=__builtin_sqrtf(x*x+y*y),r=p->r+q->r;
   if(d==0)continue;
   // Where one rides over the other, they meet closer in plan.
   float above=high(j)-high(i);
   if(above)r=__builtin_sqrtf(r*r>above*above?r*r-above*above:0);
   int polarity=b->polarity*c->polarity;
   unsigned long long contact=1ull<<(j&63),*latch=&magneticLatch[i][j>>6];
   if(polarity>=0||d>r+.055f)*latch&=~contact;
   float reach=.5f*(b->reach+c->reach);
   if(d>=r&&(!polarity||d>r+reach))continue;
   x/=d;y/=d;
   float w=heavy(j)/(heavy(j)+heavy(i));
   if(polarity){
    // Poles turn over within a second, and what has met no longer pulls.
    float pull=-b->pole*c->pole*.13f*b->fieldStrength*c->fieldStrength*s(1-(d-r)/reach);
    if(pull>0)pull*=s((d-r)/.06f);
    b->dx+=w*pull*x;b->dy+=w*pull*y;
    c->dx-=(1-w)*pull*x;c->dy-=(1-w)*pull*y;
   }
   if(d>=r)continue;
   float aim=aimed[i]>aimed[j]?aimed[i]:aimed[j];
   if(i==hand||j==hand){
    double *touch=met+(i==hand?j:i);
    if(t-*touch<.1)aim=0;
    *touch=t;
   }
   p->x-=w*(r-d)*x;p->y-=w*(r-d)*y;
   q->x+=(1-w)*(r-d)*x;q->y+=(1-w)*(r-d)*y;
   float v=(b->dx-c->dx)*x+(b->dy-c->dy)*y;
   if(v<=0)continue;
   float tangent=absf((b->dy-c->dy)*x-(b->dx-c->dx)*y+b->spin*p->r+c->spin*q->r);
   displace(i,j,v,tangent,screenPan(p->x+p->r*x,p->y+p->r*y));
   knock(i,v,tangent,0,aim);knock(j,v,tangent,0,aim);
   if(v>.4f){aimed[i]=aimed[i]>.3f*aim?aimed[i]:.3f*aim;aimed[j]=aimed[j]>.3f*aim?aimed[j]:.3f*aim;}
   float bounce=1+.5f*(b->bounce+c->bounce);
   if(polarity<0){
    bounce=1.12f;
    if(!(*latch&contact)){
     *latch|=contact;
     if(v>.16f&&t-lastMagneticHit>.095+.7*packed){
      magneticClick+=(.16f-.1f*packed)*share[SNAP]*curve(1.6f*v);
      magneticPan=screenPan((p->x+q->x)*.5f,(p->y+q->y)*.5f);
      magneticDepth=(p->y+q->y)*.5f/halfY;lastMagneticHit=t;
#ifdef CHECK
      magneticHits++;
#endif
     }
    }
   }
   b->dx-=bounce*w*v*x;b->dy-=bounce*w*v*y;
   c->dx+=bounce*(1-w)*v*x;c->dy+=bounce*(1-w)*v*y;
  }
  for(int axis=0;axis<2&&!b->out;axis++){
   float *coord=axis?&p->y:&p->x,*velocity=axis?&b->dy:&b->dx;
   float sign=*coord<0?-1:1,limit=berth(axis?halfY:halfX,p->r);
   if(*coord*sign<=limit)continue;
   *coord=sign*limit;
   float v=sign * (*velocity);
   if(v>0){
    float tangent=absf(axis?b->dx-sign*b->spin*p->r:b->dy+sign*b->spin*p->r);
    displace(i,i,.64f*v,tangent,screenPan(p->x,p->y));
    knock(i,v,tangent,1,aimed[i]);
    // Fast enough, it goes over.
    if(v>1.2f&&(aimed[i]>.1f||rough>.3f)&&!b->still&&i!=grabbed){b->out=1;*velocity*=.8f;}
    else *velocity*=-.52f;
   }
  }
 }
 uncrowd();chat();nap();
 for(int i=0;i<beadCount;i++){
  directPan[i]=screenPan(poses[i].x,poses[i].y);
  directDepth[i]=poses[i].y/halfY;
 }
 energy*=1-.75f*packed;spread*=1-.75f*packed;where*=1-.75f*packed;
 flow=curve(1.5f*energy+.75f*travel+.45f*foam);
 activity=curve(2*spread+1.5f*draining+turn);
 foamPan=(where/halfX+trail*draining)/(.01f+energy+draining);
}
static void bowlFrame(float *sea){
 earlyInput[0]=earlyInput[1]=returnDelta=vastSend=0;
 spatialMix=approach(spatialMix,spatialTarget,mixStep);
 if(!targetWet&&!wet)return;
 wet+=(targetWet-wet)*(2.8/sr);
 if(!targetWet&&wet<.00001f)wet=0;
 if(poolTick<=0){poolStep();poolTick+=sr/(120*pace);}
 poolTick--;
 woodGain=approach(woodGain,woodGainTarget,mixStep);
 waterGainBowl=approach(waterGainBowl,waterGainTarget,mixStep);
 bedLevel=approach(bedLevel,bedLevelTarget,mixStep);
 bedTexture=approach(bedTexture,bedTextureTarget,mixStep);
 float mono=0,side=0,far=0,wide=0;
 float grit=2*poolRand()-1;
 for(int i=0;i<beadCount;i++){
  Timber *b=wood+i;
  if(!b->ringing)continue;
  if(b->release>0&& --b->release==0)b->force+=b->roll;
  float impact=b->force*(1+.38f*grit)+b->film*grit;
  b->film*=1-b->filmLoss/sr;
  b->force*=1-(5500-2850*b->softness)/sr;
  float hit=b->bodyGain*ring(&b->body,impact)
           +(.193f-.091f*b->softness)*b->edgeGain*ring(&b->edge,impact)
           +(.039f-.022f*b->softness)*(.68f+.4f*b->hardness+.27f*b->slip)*ring(&b->grain,impact);
  hit*=.62f*woodGain;
  if(spatialMix)placeHit(hit,directPan[i],directDepth[i],&mono,&side,&far,&wide);
  else{mono+=hit;side+=hit*poses[i].x/halfX;}
 }
 if(magneticClick>1e-7f||absf(magnetModes[0].a)+absf(magnetModes[0].b)+absf(magnetModes[1].a)+absf(magnetModes[1].b)>1e-7f){
  float snap=magneticClick*(.8f+.2f*grit);
  float pin=woodGain*(.094f*ring(magnetModes,snap)+.042f*ring(magnetModes+1,snap));
  if(spatialMix)placeHit(pin,magneticPan,magneticDepth,&mono,&side,&far,&wide);
  else{mono+=pin;side+=magneticPan*pin;}
  magneticClick*=1-3100/sr;
 }
 float ping=.072f*ring(glass,lip)+.024f*ring(glass+1,lip);
 lip*=1-6200/sr;
 ping*=.42f*woodGain;
 if(spatialMix)placeHit(ping,lipPan,lipDepth,&mono,&side,&far,&wide);
  else{mono+=ping;side+=lipPan*ping;}
 slimeGain=approach(slimeGain,slimeGoal,mixStep);
 for(int k=0;k<MOUTHS;k++){
  Mouth *m=mouths+k;
  if(m->loud<=0)continue;
  float call=.02f*slimeGain*utter(m,grit);
  if(spatialMix)placeHit(call,m->pan,m->depth,&mono,&side,&far,&wide);
  else{mono+=call;side+=m->pan*call;}
 }
 float hum=0,humPan=0;
 for(int k=0;k<FEATS;k++){
  Feat *f=feats+k;
  if(f->step<=0)continue;
  float own=0,y=slimeGain*feat(f,grit,&own);
  hum+=slimeGain*own;humPan+=slimeGain*own*f->pan;
  if(spatialMix)placeHit(y,f->pan,f->depth,&mono,&side,&far,&wide);
  else{mono+=y;side+=f->pan*y;}
 }
 for(int i=0;i<POCKETS;i++){
  Pocket *p=bubbles+i;
  if(p->level+p->jet<.000001f)continue;
  if(p->wait>0){p->wait--;continue;}
  // Distorted air cavities contribute a brief lower mode at entry.
  float entry=p->shape*sine(.51*p->phase);
  float fluid=ring(&p->spray,2*rand1(&p->seed)-1);
  float drop=(1-p->attack)*(p->level*(p->tone*sine(p->phase)+entry)
                 +p->jet*p->rough*fluid*__builtin_sqrt(sr/48000));
  p->jet*=1-p->decayJet;
  p->shape*=1-3*p->decay;
  p->phase+=p->step;
  p->step+=p->step*p->sweep;
  p->sweep*=1-p->decay;
  p->attack*=1-p->rise;p->level*=1-p->decay;
  drop*=.7f*waterGainBowl;
  if(spatialMix)placeHit(drop,p->pan,0,&mono,&side,&far,&wide);
  else{mono+=drop;side+=p->pan*drop;}
 }
 surface+=(.61f*flow+.54f*activity-surface)*(24/sr);
 waterPan+=(foamPan-waterPan)*(14/sr);
 float air=1-.8f*packed; // The bright half of the wash.
 float water=surface*__builtin_sqrt(sr/48000)*(.0024f*ring(wash,grit)+.0012f*air*ring(wash+1,grit));
 float rush=activity*(__builtin_sqrt(sr/48000)*surface);
 float texture=rush*(.0037f*ring(eddy,grit)+.00115f*air*ring(eddy+1,grit));
 float bedGainBowl=share[WASH]*waterGainBowl*bedLevel*(1-.85f*calm)*(1-.6f*packed);
 water*=bedGainBowl;
 texture*=bedGainBowl*bedTexture;
 mono+=texture;side+=waterPan*(texture+.55f*water);
 mixLocation(sea,mono,side,far,wide,water,texture,waterPan,wet);
 for(int k=0;k<2;k++){float v=wet*(hum+(k?.4f:-.4f)*humPan);sea[k]+=v;vastSpare+=v;}
}
