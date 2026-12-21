// Surface coordinates in bowl radii. Fixed 120 Hz horizontal disc dynamics.
// Vertical buoyancy is assumed at equilibrium. The finger entrains the water.
enum { PIECES=16 };
typedef struct {
 float x,y,r,angle,wake;
} FloatPose;
typedef struct {
 float dx,dy,spin,force,last,film,roll,mass,drag,drift,softness;
 float slip,filmLoss,edgeGain;
 int release;
 Mode body,edge,grain;
} Timber;
static FloatPose poses[PIECES];
static Timber wood[PIECES];
static Mode glass[2],wash[2];
static U poolSeed;
static double poolTick;
static float wet,targetWet,px,py,dragX,dragY,swirl,foam,flow,lip,lipPan;
static int held;
static float halfX=1,halfY=1;
// Preserve relative position on rotation without imparting velocity.
void bounds(float x,float y){
 for(int i=0;i<PIECES;i++){
  FloatPose *p=poses+i;
  p->x*=(x-p->r)/(halfX-p->r);
  p->y*=(y-p->r)/(halfY-p->r);
 }
 halfX=x;halfY=y;held=0;dragX=dragY=0;
}
// A stroke entrains air. Small pockets detach in groups as the film
// breaks. Schedule them on the sample clock, between the physics ticks.
enum { POCKETS=16 };
typedef struct {
 float phase,step,sweep,level,decay,attack,pan;
 int wait;
} Pocket;
static Pocket bubbles[POCKETS];
static U waterSeed;
static float carried,draining,trail,activity,surface,pressure;
static float currentX,currentY,foamPan,waterPan,airSupply=1;
static float wake[PIECES],shear[PIECES];
static Mode eddy[2];
#ifdef CHECK
static int emitted;
int pocketsEmitted(void){return emitted;}
#endif
static float waterRand(void){return rand1(&waterSeed);}
// A single detached pocket. Size comes from displaced volume and
// breakup from shear. A thin film breaks up faster than a deep wake.
static void detach(float pan,float volume,float breakup,float delay){
 Pocket *p=bubbles;
 for(int i=1;i<POCKETS;i++)if(bubbles[i].level<p->level)p=bubbles+i;
 if(p->level>.00002f||volume<.035f)return;
 float size=(.26f+volume)*(.75f+.5f*waterRand())/(1+.8f*breakup);
 float hz=870+4800/(1+4.5f*size);
 p->phase=0;p->step=hz/sr;
 p->sweep=(2+13*breakup)*waterRand()/sr;
 p->decay=(95+hz*(.042f+.073f*waterRand())+140*breakup)/sr;
 p->attack=1;
 p->level=.0047f*volume*(.58f+.42f*waterRand());
 p->pan=pan;
 p->wait=delay*sr;
#ifdef CHECK
 emitted++;
#endif
}
// Both bodies displace the same patch of water. Once disturbed it
// takes time to trap more air. Glancing contacts mainly move the film.
static void displace(int i,int j,float normal,float tangent,float pan){
 float width=poses[i].r+poses[j].r;
 float shove=curve(normal*width*2.8f);
 float slide=curve(tangent*1.9f);
 float force=shove*(1-.52f*slide);
 float trapped=(1-wake[i])*(1-wake[j]);
 wake[i]+=force*(1-wake[i]);
 if(i!=j)wake[j]+=force*(1-wake[j]);
 float air=airSupply*force*(.38f+.62f*trapped);
 if(air<.13f||waterRand()>(air-.13f)*2.6f)return;
 airSupply*=.36f;
 detach(pan,air,slide,.002f+.024f*slide);
 if(air>.37f)detach(pan,.39f*air,1,.025f+.075f*waterRand());
}
static float poolRand(void){return rand1(&poolSeed);}
FloatPose *floats(void){return poses;}
int poseLength(void){return PIECES * sizeof(FloatPose) / sizeof(float);}
void bowl(int on){targetWet=on?1:0;if(!on)held=0;}
void stir(float x,float y,int down){
 if(!down){held=0;return;}
 if(held){
  dragX+=x-px;dragY+=y-py;
 }else foam+=.12f;
 px=x;py=y;held=1;
}
static void bowlInit(U key){
 waterSeed=(key^0x5415b23u)|1;
 poolSeed=key^0xbead51;if(!poolSeed)poolSeed=17;
 for(int i=0;i<PIECES;i++){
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
  float depth=s((p->r-.16f)/.06f);
  float large=s((p->r-.22f)/.08f);
  b->mass=p->r*p->r*(1+.85f*depth);
  b->drag=1-.50f*depth-.14f*large;
  b->drift=1-.61f*depth-.15f*large;
  b->softness=depth+.14f*large;
  float f=(76+17*poolRand())/p->r*(1-.24f*depth);
  tune(&b->body,f*1.35f,(49+21*poolRand())*(1-.46f*depth));
  tune(&b->edge,f*(1.92+.38*poolRand()),79-22*depth);
  tune(&b->grain,3.6f*f,350);
  b->last=-1;
 }
 tune(glass,879,12);tune(glass+1,2037,22);
 tune(wash,340,380);tune(wash+1,1190,860);
 tune(eddy,680,470);tune(eddy+1,2670,1750);
}
static void knock(int i,float v,float tangent,int wall){
 Timber *b=wood+i;FloatPose *p=poses+i;
 // Resting pressure and repeated constraint corrections are one contact.
 float gap=t-b->last;
 b->last=t;
 if(v<.046f||gap<.082f)return;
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
 b->slip=glance;
 b->film=soft*(.038f+.102f*slipSpeed+.035f*depth);
 b->filmLoss=(83-49*glance)/(1+.64f*b->softness);
 b->edgeGain=(1-.55f*glance)*(1-.32f*depth);
 b->force+=soft*(.80f+.2f*waterRand())*(1-.35f*glance);
 // Rolling contact only re-excites the edge when it has slipped.
 b->roll=soft*slipSpeed*glance*(.15f+.4f*waterRand());
 b->release=(.004f+.013f*p->r/(.07f+tangent))*sr;
 foam+=.045f*power;
 if(wall){lip+=soft;lipPan=p->x/halfX;}
}
static void poolStep(void){
 float ux=curve(37*dragX),uy=curve(37*dragY);
 dragX=dragY=0;
 float speed=__builtin_sqrtf(ux*ux+uy*uy);
 swirl=.992f*swirl+.087f*(px*uy-py*ux);
 foam=curve(.14f*(foam+.12f*speed))/.14f;
 // Smooth pointer velocity across input reports. A change of direction
 // shears the wake. A lift drains only water actually gathered in motion.
 currentX+=.14f*(ux-currentX);currentY+=.14f*(uy-currentY);
 float travel=__builtin_sqrtf(currentX*currentX+currentY*currentY);
 float turn=absf(currentX*uy-currentY*ux);
 airSupply+=.018f*(1-airSupply);
 carried+=.058f*travel*(1-carried);
 float spill=carried*(held?.004f+.055f*turn:.029f+.042f*carried);
 carried-=spill;
 draining=.961f*draining+spill;
 if(speed>0)trail+=.19f*(px/halfX-trail);
 if(spill>.002f&&waterRand()<spill*(held?2.1f:6.8f)){
  float volume=curve(33*spill);
  detach(trail,volume,.35f+turn,.012f*waterRand());
  if(volume>.38f)detach(trail,.48f*volume,.82f,.02f+.063f*waterRand());
 }
 pressure*=.86f;
 float current=.27f*sine(.075*t+.13*sine(.19*t))+1.25f*curve(swirl);
 float energy=0,spread=0,where=0;
 for(int i=0;i<PIECES;i++){
  FloatPose *p=poses+i;Timber *b=wood+i;
  float x=p->x-px,y=p->y-py,d2=x*x+y*y;
  float catchment=1/(1+10*d2);
  float push=held?5*s(1-d2/.065f):0;
  float vx=.18f*sine(.152*t+.32*p->y+i*.16)-current*p->y/halfY;
  float vy=.17f*sine(.113*t-.4*p->x+i*.31)+current*p->x/halfX;
  b->dx+=b->drag*(.018f*(b->drift*vx-b->dx+push*x)+.185f*b->drift*catchment*ux);
  b->dy+=b->drag*(.018f*(b->drift*vy-b->dy+push*y)+.185f*b->drift*catchment*uy);
  b->spin+=b->drag*(.018f*(b->drift*current-b->spin)+b->drift*catchment*(y*ux-x*uy));
  p->angle+=b->spin/120;p->wake*=.974f;
  p->x+=b->dx/120;p->y+=b->dy/120;
  // Flow relative to the wood, weighted by the width that cuts it.
  float rx=b->dx-vx-catchment*currentX,ry=b->dy-vy-catchment*currentY;
  float slip=__builtin_sqrtf(rx*rx+ry*ry)+p->r*absf(b->spin-current);
  shear[i]+=.11f*(curve(slip)-shear[i]);
  wake[i]*=1-.0045f/p->r;
  float displaced=p->r*(shear[i]*shear[i]+wake[i]);
  energy+=displaced;where+=p->x*displaced;
  spread+=displaced*shear[i];
 }
 for(int i=0;i<PIECES;i++){
  FloatPose *p=poses+i;Timber *b=wood+i;
  for(int j=i+1;j<PIECES;j++){
   FloatPose *q=poses+j;Timber *c=wood+j;
   float x=q->x-p->x,y=q->y-p->y,d=__builtin_sqrtf(x*x+y*y),r=p->r+q->r;
   if(d>=r||d==0)continue;
   x/=d;y/=d;
   float w=c->mass/(c->mass+b->mass);
   p->x-=w*(r-d)*x;p->y-=w*(r-d)*y;
   q->x+=(1-w)*(r-d)*x;q->y+=(1-w)*(r-d)*y;
   float v=(b->dx-c->dx)*x+(b->dy-c->dy)*y;
   if(v<=0)continue;
   float tangent=absf((b->dy-c->dy)*x-(b->dx-c->dx)*y+b->spin*p->r+c->spin*q->r);
   displace(i,j,v,tangent,(p->x+p->r*x)/halfX);
   knock(i,v,tangent,0);knock(j,v,tangent,0);
   b->dx-=1.46f*w*v*x;b->dy-=1.46f*w*v*y;
   c->dx+=1.46f*(1-w)*v*x;c->dy+=1.46f*(1-w)*v*y;
  }
  for(int axis=0;axis<2;axis++){
   float *coord=axis?&p->y:&p->x,*velocity=axis?&b->dy:&b->dx;
   float sign=*coord<0?-1:1,limit=(axis?halfY:halfX)-p->r;
   if(*coord*sign<=limit)continue;
   *coord=sign*limit;
   float v=sign * (*velocity);
   if(v>0){
    float tangent=absf(axis?b->dx-sign*b->spin*p->r:b->dy+sign*b->spin*p->r);
    displace(i,i,.64f*v,tangent,p->x/halfX);
    knock(i,v,tangent,1);*velocity*=-.52f;
   }
  }
 }
 flow=curve(1.5f*energy+.75f*travel+.45f*foam);
 activity=curve(2*spread+1.5f*draining+turn);
 foamPan=(where/halfX+trail*draining)/(.01f+energy+draining);
}
// A few diffuse returns from the water and the surroundings. Keep these
// on the bowl bus so the rest of the cove is unchanged when it is off.
static float reflections[8192],returnTone[2];
static U cursor;
static void bowlFrame(float *sea){
 if(!targetWet&&!wet)return;
 wet+=(targetWet-wet)*(2.8/sr);
 if(!targetWet&&wet<.00001f)wet=0;
 if(poolTick<=0){poolStep();poolTick+=sr/120;}
 poolTick--;
 float mono=0,side=0;
 float grit=2*poolRand()-1;
 for(int i=0;i<PIECES;i++){
  Timber *b=wood+i;
  if(b->release>0&& --b->release==0)b->force+=b->roll;
  float impact=b->force*(1+.38f*grit)+b->film*grit;
  b->film*=1-b->filmLoss/sr;
  b->force*=1-(5500-2850*b->softness)/sr;
  float hit=.126f*ring(&b->body,impact)
           +(.142f-.081f*b->softness)*b->edgeGain*ring(&b->edge,impact)
           +(.020f-.014f*b->softness)*(1+.6f*b->slip)*ring(&b->grain,impact);
  mono+=hit;side+=hit*poses[i].x/halfX;
 }
 float ping=.072f*ring(glass,lip)+.024f*ring(glass+1,lip);
 lip*=1-6200/sr;
 for(int i=0;i<POCKETS;i++){
  Pocket *p=bubbles+i;
  if(p->level<.000001f)continue;
  if(p->wait>0){p->wait--;continue;}
  float drop=p->level*(1-p->attack)*(.91f*sine(p->phase)+.35f*grit);
  p->phase+=p->step;
  p->step+=p->step*p->sweep;
  p->sweep*=1-150/sr;
  p->attack*=1-4800/sr;p->level*=1-p->decay;
  mono+=drop;side+=p->pan*drop;
 }
 surface+=(.61f*flow+.54f*activity-surface)*(24/sr);
 waterPan+=(foamPan-waterPan)*(14/sr);
 float water=surface*__builtin_sqrt(sr/48000)*(.0024f*ring(wash,grit)+.0012f*ring(wash+1,grit));
 float rush=activity*(__builtin_sqrt(sr/48000)*surface);
 float texture=rush*(.0037f*ring(eddy,grit)+.00115f*ring(eddy+1,grit));
 mono+=texture;side+=waterPan*(texture+.55f*water);
 float reflected=0;
 for(int k=0;k<2;k++){
  float tap=reflections[(cursor-(U)(sr*(k?.0131:.0087)))&8191]
           +.67f*reflections[(cursor-(U)(sr*(k?.0277:.0323)))&8191];
  returnTone[k]+=(tap-returnTone[k])*(17800/sr);
  reflected+=returnTone[k];
  float near=water+mono+(k?.59f:-.59f)*side+.24f*returnTone[k];
  sea[k]+=.013f*wet*curve(near/.016f);
 }
 reflections[cursor++&8191]=mono+.16f*reflected;
}
