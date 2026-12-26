// What slimes say, for someone falling asleep. A small throat with its mouth all
// but shut: pulses of breath through three resonances, and a purr laid over
// them. Every sound swells and fades by itself. No pitch ever climbs, and none
// sinks by more than a semitone: a held note that glides is a siren. Nothing
// hisses, clicks, cuts in or grows with how hard a slime is thrown. A parallel
// formant voice after Klatt 1980.
// The 67 bird has the same throat and two words of its own, QUACK close by and
// FEATHER from afar.
enum { PURR,COO,SIGH,NUM,DOZE,QUACK=DOZE+3,FEATHER,WORDS,MOUTHS=3,POSES=16 };
// Seconds, pitch as a share of the speaker's own, three resonances in Hz, how
// far the mouth is open, then voice, breath and purr.
typedef struct {float at,pitch,f1,f2,f3,open,voice,breath,purr;} Pose;
static const Pose words[WORDS][POSES]={
 {{0,1,330,1150,2700,.03f,0,0,.6f},{.45f,1,330,1150,2700,.04f,.4f,.06f,.75f},{1,1,340,1200,2700,.05f,.6f,.08f,.8f},{1.6f,.99f,330,1150,2700,.04f,.3f,.06f,.8f},
  {2.2f,.98f,330,1150,2700,.04f,.5f,.07f,.8f},{3,.97f,320,1100,2700,.03f,.25f,.05f,.75f},{3.9f,.96f,320,1100,2700,.03f,0,0,.6f}},
 {{0,1,350,950,2700,.02f,0,0,.4f},{.4f,1,380,1000,2700,.06f,.6f,.06f,.45f},{.8f,.99f,350,950,2700,.03f,.12f,.06f,.5f},{1.25f,.98f,400,1000,2700,.07f,.5f,.06f,.5f},
  {2.1f,.96f,340,900,2700,.02f,0,0,.6f}},
 {{0,1,360,950,2700,.02f,0,0,.4f},{.6f,1,400,1000,2700,.06f,.35f,.2f,.5f},{1.1f,.99f,410,1000,2700,.07f,.4f,.22f,.5f},{1.8f,.97f,370,950,2700,.04f,.15f,.14f,.6f},
  {2.7f,.96f,330,900,2700,.02f,0,0,.6f}},
 {{0,1,330,1100,2700,.02f,0,0,.5f},{.5f,1,330,1100,2700,.03f,.42f,.05f,.5f},{.8f,.99f,330,1100,2700,.03f,.12f,.05f,.5f},{1.15f,.98f,350,1150,2700,.05f,.5f,.05f,.5f},
  {1.5f,.98f,340,1150,2700,.04f,.35f,.05f,.6f},{2.2f,.96f,330,1100,2700,.02f,0,0,.6f}},
 // Asleep, in shares of a breath: a bird that murmurs with its head under its
 // wing. A few short round notes, each steady, a trill now and then, and a little
 // air on the way in.
 {{0.000f,3.50f,420,1150,2700,0.012f,0.00f,0.00f,0.12f},{0.021f,3.50f,420,1150,2700,0.012f,0.28f,0.03f,0.12f},{0.034f,3.46f,420,1150,2700,0.012f,0.24f,0.03f,0.12f},{0.055f,3.38f,420,1150,2700,0.012f,0.00f,0.00f,0.12f},
  {0.080f,3.50f,420,1150,2700,0.012f,0.00f,0.00f,0.12f},{0.105f,3.50f,420,1150,2700,0.012f,0.42f,0.03f,0.12f},{0.120f,3.46f,420,1150,2700,0.012f,0.36f,0.03f,0.12f},{0.145f,3.38f,420,1150,2700,0.012f,0.00f,0.00f,0.12f},
  {0.180f,3.42f,420,1150,2700,0.012f,0.00f,0.00f,0.12f},{0.222f,3.42f,420,1150,2700,0.012f,0.60f,0.03f,0.12f},{0.248f,3.39f,420,1150,2700,0.012f,0.51f,0.03f,0.12f},{0.290f,3.30f,420,1150,2700,0.012f,0.00f,0.00f,0.12f},
  {.7f,1,340,1100,2700,.010f,0,0,.2f},{.84f,1,350,1200,2700,.010f,0,.25f,.2f},{1,1,320,1050,2700,.010f,0,0,.2f}},
 {{0.000f,3.30f,420,1150,2700,0.012f,0.00f,0.00f,0.75f},{0.049f,3.30f,420,1150,2700,0.012f,0.40f,0.04f,0.75f},{0.081f,3.27f,420,1150,2700,0.012f,0.34f,0.04f,0.75f},{0.130f,3.18f,420,1150,2700,0.012f,0.00f,0.00f,0.75f},
  {0.170f,3.30f,420,1150,2700,0.012f,0.00f,0.00f,0.12f},{0.195f,3.30f,420,1150,2700,0.012f,0.45f,0.03f,0.12f},{0.210f,3.27f,420,1150,2700,0.012f,0.38f,0.03f,0.12f},{0.235f,3.18f,420,1150,2700,0.012f,0.00f,0.00f,0.12f},
  {0.260f,3.22f,420,1150,2700,0.012f,0.00f,0.00f,0.12f},{0.294f,3.22f,420,1150,2700,0.012f,0.55f,0.03f,0.12f},{0.316f,3.19f,420,1150,2700,0.012f,0.47f,0.03f,0.12f},{0.350f,3.11f,420,1150,2700,0.012f,0.00f,0.00f,0.12f},
  {.7f,1,340,1100,2700,.010f,0,0,.2f},{.84f,1,350,1200,2700,.010f,0,.25f,.2f},{1,1,320,1050,2700,.010f,0,0,.2f}},
 {{0.000f,2.45f,420,1150,2700,0.012f,0.00f,0.00f,0.12f},{0.034f,2.45f,420,1150,2700,0.012f,0.35f,0.03f,0.12f},{0.056f,2.43f,420,1150,2700,0.012f,0.30f,0.03f,0.12f},{0.090f,2.36f,420,1150,2700,0.012f,0.00f,0.00f,0.12f},
  {0.130f,2.40f,420,1150,2700,0.012f,0.00f,0.00f,0.12f},{0.176f,2.40f,420,1150,2700,0.012f,0.60f,0.03f,0.12f},{0.204f,2.38f,420,1150,2700,0.012f,0.51f,0.03f,0.12f},{0.250f,2.32f,420,1150,2700,0.012f,0.00f,0.00f,0.12f},
  {.7f,1,340,1100,2700,.010f,0,0,.2f},{.84f,1,350,1200,2700,.010f,0,.25f,.2f},{1,1,320,1050,2700,.010f,0,0,.2f}},
 // A quack with the edge taken off, that rounds into a coo.
 {{0,1,430,1050,2500,.03f,0,0,.15f},{.34f,1,520,1150,2500,.12f,.55f,.08f,.12f},{.5f,.985f,480,1050,2500,.08f,.3f,.08f,.12f},{.66f,.97f,390,900,2500,.04f,.1f,.06f,.15f},
  {1.02f,.965f,370,820,2500,.03f,.5f,.07f,.15f},{1.4f,.955f,350,800,2500,.02f,.3f,.06f,.2f},{1.95f,.95f,340,800,2500,.02f,0,0,.2f}},
 // Two breaths through a deep feathered chest.
 {{0,1,330,760,2300,.03f,0,0,.1f},{.55f,1,360,800,2300,.05f,.3f,.5f,.1f},{1,.99f,330,740,2300,.03f,.06f,.15f,.1f},{1.6f,.97f,350,760,2300,.05f,.34f,.6f,.1f},
  {2.2f,.96f,330,720,2300,.03f,.16f,.35f,.1f},{3.1f,.955f,310,700,2300,.02f,0,0,.1f}}
};
// Whether each one sleeps and how full its breath is, for the picture.
static float naps[2*PIECES];
float *napState(void){return naps;}
typedef struct {
 int word,who; // Who is -1 once the speaker is gone. The word is finished.
 float clock,rate,hz,size,loud,pan,depth,phase,last,wander,beat;
 float now[3],goal[3]; // voice, breath and purr
 float step,open,air;
 Mode throat[3];
} Mouth;
static Mouth mouths[MOUTHS];
static U tongue;
static double chatAt,stirred;
static float slimeGain=1,slimeGoal=1;
static float slimeRand(void){return rand1(&tongue);}
static void slimeInit(U key){tongue=(key^0x51ed270bu)|1;chatAt=9+8*slimeRand();}
void slimeVoices(float level){slimeGoal=level<0?0:level>2?2:level;}
// Few at a time, and none is cut short.
static void say(int i,int word,float loud){
 if(wood[i].material==BIRD&&word<NUM)word=remote()<.5f?QUACK:FEATHER;
 Mouth *m=0;
 for(int k=0;k<MOUTHS;k++){
  if(mouths[k].loud<=0)m=mouths+k;
  else if(mouths[k].who==i)return;
 }
 if(!m)return;
 static const Mouth shut;
 *m=shut;
 // Big ones speak lower, and all of them do from far away. Each has its own pitch.
 float big=__builtin_sqrtf(given[i]/.3f);
 m->word=word;m->who=i;m->loud=loud*(wood[i].material==BIRD?1.8f-.4f*remote():1)*(1-.45f*vastSize)*(1-(word==FEATHER?0:.6f)*remote());m->rate=(.92f+.16f*slimeRand())*(1-.25f*vastSize);
 m->hz=(205+45*wood[i].draw[0])/big*(1-.35f*vastSize);
 if(word>=DOZE&&word<QUACK){m->rate=wood[i].lungs*pace*(1+vastSize);m->hz*=.92f/big;m->loud*=.63f;}
 m->size=(1-.24f*vastSize)*(.94f+.12f*wood[i].draw[1])/__builtin_sqrtf(big);
}
// Over the rim it goes, with a coo, or a sigh if it was flung.
static void cry(int i,float speed){say(i,speed>1.25f?SIGH:COO,.3f);}
// Now and then one of them purrs or hums, and another may answer. Left alone
// they grow sleepy.
static void chat(void){
 if(t<chatAt)return;
 float sleepy=(t-stirred)/600;
 int slimes=0,pick=-1;
 for(int i=0;i<beadCount;i++)if(living(i)&&!wood[i].out&&wood[i].doze<.5f&&slimeRand()*++slimes<1)pick=i;
 float luck=slimeRand();
 chatAt=t+(slimes>1&&luck<.25f?3+3*slimeRand():(22+30*slimeRand())*(1+(sleepy<3?sleepy:3)));
 if(pick<0||rough>.3f||hush>.4f)return;
 luck=slimeRand();
 say(pick,luck<.7f?PURR:luck<.85f?COO:NUM,.2f+.06f*slimeRand());
}
// Two slimes in five are sleepers. They are heard on some of their breaths, fewer
// each the more they are, and the great ones slower and lower. A hand or a hard
// knock wakes one for a while.
static void nap(void){
 static int sleepers;
 int count=0;
 for(int i=0;i<beadCount;i++){
  Timber *b=wood+i;
  naps[2*i]=naps[2*i+1]=0;
  b->lungs=(.2f+.03f*b->draw[1])/__builtin_sqrtf(given[i]/.3f);
  if(!living(i)||b->draw[2]>=.4f)continue;
  b->roused=i==grabbed||b->out||b->run>0||poses[i].wake>.6f?9:b->roused-1/120.f;
  int asleep=b->roused<=0;
  b->doze+=(asleep-b->doze)*(asleep?.0052f:.07f);
  b->breath+=b->lungs/120;
  if(b->breath>=1){
   b->breath-=1;
   if(b->doze>.9f&&rough<=.3f&&hush<=.4f&&slimeRand()<.7f/(1+sleepers))say(i,DOZE+(int)(3*slimeRand()),.13f*(1+.5f*vastSize));
  }
  count+=b->doze>.9f;
  naps[2*i]=b->doze;naps[2*i+1]=.5f-.5f*sine(b->breath+.25f);
 }
 sleepers=count;
}
#ifdef CHECK
int saying(void){int n=0;for(int k=0;k<MOUTHS;k++)n+=mouths[k].loud>0;return n;}
int saidWord(void){int word=-1;float loud=0;for(int k=0;k<MOUTHS;k++)if(mouths[k].loud>loud){loud=mouths[k].loud;word=mouths[k].word;}return word;}
void probeCry(int i,float speed,int word){if(word<0)cry(i,speed);else say(i,word,.2f);}
#endif
static float utter(Mouth *m,float grit){
 if(m->step<=0){
  // Sixty-four samples at a time, where the mouth is between two poses.
  m->step=64;m->clock+=64/sr*m->rate;
  const Pose *a=words[m->word],*b=a+1;
  while(b->at>0&&b->at<=m->clock){a=b++;if(b-words[m->word]==POSES)break;}
  if(b-words[m->word]==POSES||b->at==0){m->loud=0;return 0;}
  float u=s((m->clock-a->at)/(b->at-a->at));
  m->wander+=.05f*(.05f*(slimeRand()-.5f)-m->wander);
  float pitch=mix(a->pitch,b->pitch,u);
  float hz=m->hz*mix(words[m->word][0].pitch,pitch,.24f)*(1+m->wander);
  m->open=mix(a->open,b->open,u);
  // Over miles the echo draws a murmur out into a horn. From afar only the
  // breath of it is left, without a pitch.
  float near=1-remote();
  if(m->word==FEATHER&&near<.15f)near=.15f;
  m->goal[0]=near*mix(a->voice,b->voice,u);m->goal[1]=mix(a->breath,b->breath,u);m->goal[2]=near*mix(a->purr,b->purr,u);
  // The first resonance never falls below the pitch, as when one sings high.
  float f1=m->size*mix(a->f1,b->f1,u);
  tune(m->throat,f1>hz?f1:hz,190);
  tune(m->throat+1,m->size*mix(a->f2,b->f2,u),230);
  tune(m->throat+2,m->size*mix(a->f3,b->f3,u),330);
  m->last=hz/sr;
  if(m->who>=0){m->pan=screenPan(poses[m->who].x,poses[m->who].y);m->depth=poses[m->who].y/halfY;}
 }
 m->step--;
 for(int k=0;k<3;k++)m->now[k]+=(60/sr)*(m->goal[k]-m->now[k]);
 m->phase+=m->last;if(m->phase>=1)m->phase-=1;
 // A cat's purr runs at 23 to 27 a second. See purr.h.
 m->beat+=24.5f*(1-.25f*vastSize)/sr;if(m->beat>=1)m->beat-=1;
 float flutter1=1-m->now[2]*(.5f+.5f*sine(m->beat));
 // Breath is dark, like surf behind a dune.
 m->air+=.1f*(3.2f*grit-m->air);
 // The folds open slowly and close fast.
 float p=m->phase,flow1=p<.42f?.5f-.5f*sine(.25+p/.84f):p<.6f?sine(.25+(p-.42f)/.72f):0;
 float push=m->now[0]*(flow1-.33f)+m->now[1]*(.25f+flow1)*m->air;
 float edge=m->now[0]*(p<.42f?.6f*sine(p/.84f):p<.6f?-1.4f*sine((p-.42f)/.72f):0)+.9f*m->now[1]*m->air;
 return m->loud*flutter1*(ring(m->throat,push)-m->open*(.95f*ring(m->throat+1,edge)-.75f*ring(m->throat+2,edge)));
}
#ifdef CHECK
// The voice by itself, before the water and the echo.
void utterProbe(int frames){
 for(int n=0;n<frames;n++){output[n]=0;for(int k=0;k<MOUTHS;k++)if(mouths[k].loud>0)output[n]+=utter(mouths+k,2*slimeRand()-1);}
}
#endif
