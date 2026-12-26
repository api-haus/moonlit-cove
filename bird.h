// What the 67 bird does besides speaking: wings, static, beams, waves. It looks
// loud and is not. Each comes when the page says so, swells and goes by itself
// and stays under the water. The great bird far out does all of it slower and
// lower. The voice is the slimes', see slime.h.
//   FLAP     two or three strokes of soft wings
//   CRACKLE  a wool jumper in the dark: small round ticks, none alike
//   BEAM     a warm hum on one steady pitch. It stays out of the long echo, which
//            would hold it like a horn
//   SURGE    one low slow swell
//   TONGUE   a small wet lick
enum { FLAP,CRACKLE,BEAM,SURGE,TONGUE,DEEDS,FEATS=6 };
typedef struct {
 int what,who; // Who is -1 once the bird is gone. The deed is finished.
 float u,step,loud,pan,depth,strokes,hz,phase,other,a,b,low,cut,floor,tick,snap;
} Feat;
static Feat feats[FEATS];
static U plume;
static void detach(float pan,float radius,float power,float rough,float flight);
static void birdInit(U key){plume=(key^0x67b12d67u)|1;}
void birdDo(int i,int what,float strength,float seconds){
 if(i<0||i>=beadCount||what<0||what>=DEEDS||!(strength>0)||!wet)return;
 if(strength>1)strength=1;
 float big=__builtin_sqrtf(given[i]/.3f),slow=(1+.6f*vastSize)*(big>1?big:1),deep=(1-.4f*vastSize)/(big>.7f?big:.7f);
 float pan=screenPan(poses[i].x,poses[i].y);
 if(what==TONGUE){say(i,NUM,.2f*strength);detach(pan,3+4*given[i],.5f*strength,.08f,0);return;}
 Feat *f=0;
 for(int k=0;k<FEATS;k++){
  Feat *p=feats+k;
  if(p->step<=0)f=p;
  else if(p->who==i&&p->what==what)return;
 }
 if(!f)return;
 static const Feat none;
 static const float least[4]={1.3f,.6f,2,3},most[4]={4,6,20,20},usual[4]={1.7f,1.6f,4,6};
 // Never hurried, whatever the page asks for.
 if(!(seconds>0))seconds=usual[what];
 seconds=(seconds<least[what]?least[what]:seconds>most[what]?most[what]:seconds)*(what==CRACKLE?1:slow);
 *f=none;f->what=what;f->who=i;f->step=1/(seconds*sr);f->loud=strength*share[what==CRACKLE?CRACKLES:FEATHERS]*(what==SURGE?1-.35f*remote():1);f->pan=pan;f->depth=poses[i].y/halfY;
 f->strokes=seconds/slow>1.9f?3:2;
 f->hz=110.625f*deep/sr;
 f->cut=pole(what==CRACKLE?1050:(what==FLAP?460:what==BEAM?380:260)*deep);f->floor=pole(what==CRACKLE?260:(what==SURGE?85:140)*deep);
}
// One sample of all of them. The hum comes back by itself.
static float feat(Feat *f,float grit,float *hum){
 float u=f->u,swell=sine(.5*u),y=0;
 swell*=swell;f->u+=f->step;
 if(f->u>=1){f->step=0;return 0;}
 if(f->who>=0){f->pan+=(4/sr)*(screenPan(poses[f->who].x,poses[f->who].y)-f->pan);}
 float push=grit;
 if(f->what==FLAP){
  // Down, slowly, and a lighter lift. Each one weaker.
  float v=u*f->strokes;int n=(int)v;v-=n;
  float wing=v<.62f?sine(.5*v/.62f):.34f*sine(.5*(v-.62f)/.38f);
  push*=wing*wing*(1-.22f*n);
 }else if(f->what==CRACKLE){
  // Wool on wool, and in it a few sparks too small to have an edge.
  if(rand1(&plume)<11*swell/sr)f->tick+=.2f+.8f*rand1(&plume);
  f->snap+=(260/sr)*(f->tick-f->snap);f->tick*=1-85/sr;
  push*=.16f*swell+.8f*f->snap;
 }else push*=swell;
 f->a+=f->cut*(push-f->a);f->b+=f->cut*(f->a-f->b);f->low+=f->floor*(f->b-f->low);
 y=(f->b-f->low)*__builtin_sqrt(sr/48000);
 if(f->what==BEAM){
  f->phase+=f->hz;if(f->phase>=1)f->phase-=1;
  f->other+=f->hz+.23f/sr;if(f->other>=1)f->other-=1;
  *hum+=f->loud*swell*(sine(f->phase)+.8f*sine(f->other)+.42f*sine(2*f->phase)+.13f*sine(3*f->other))*.00094f;
  return f->loud*.022f*y;
 }
 static const float loud[4]={.021f,.030f,0,.023f};
 return f->loud*loud[f->what]*y;
}
#ifdef CHECK
int birdBusy(void){int n=0;for(int k=0;k<FEATS;k++)n+=feats[k].step>0;return n;}
#endif
