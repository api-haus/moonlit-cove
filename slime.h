// What slimes say, for someone falling asleep. A small throat with its mouth all
// but shut: pulses of breath through three resonances, and a purr laid over
// them. Every sound swells and fades by itself, and falls in pitch as it ends.
// Nothing hisses, clicks, cuts in or grows with how hard a slime is thrown. A
// parallel formant voice after Klatt 1980.
enum { PURR,COO,SIGH,NUM,DOZE,WORDS=DOZE+3,MOUTHS=3 };
// Seconds, pitch as a share of the speaker's own, three resonances in Hz, how
// far the mouth is open, then voice, breath and purr.
typedef struct {float at,pitch,f1,f2,f3,open,voice,breath,purr;} Pose;
static const Pose words[WORDS][9]={
 {{0,.92f,330,1150,2700,.03f,0,0,.5f},{.45f,1,330,1150,2700,.04f,.5f,.02f,.6f},{1,1.07f,340,1200,2700,.05f,.75f,.03f,.7f},{1.6f,1,330,1150,2700,.04f,.4f,.02f,.7f},
  {2.2f,.97f,330,1150,2700,.04f,.62f,.03f,.7f},{3,.9f,320,1100,2700,.03f,.3f,.02f,.65f},{3.9f,.82f,320,1100,2700,.03f,0,0,.5f}},
 {{0,.86f,350,950,2700,.02f,0,0,.3f},{.45f,.95f,360,950,2700,.05f,.5f,.03f,.35f},{.95f,1.12f,430,1050,2700,.11f,.8f,.04f,.3f},{1.5f,1.03f,400,1000,2700,.08f,.55f,.03f,.4f},
  {2.5f,.82f,340,900,2700,.02f,0,0,.5f}},
 {{0,1.1f,360,950,2700,.02f,0,0,.3f},{.6f,1.16f,420,1000,2700,.07f,.6f,.05f,.3f},{1.1f,1.06f,430,1000,2700,.09f,.72f,.05f,.3f},{1.9f,.9f,380,950,2700,.05f,.4f,.04f,.45f},
  {3.1f,.76f,330,900,2700,.02f,0,0,.5f}},
 {{0,.84f,330,1100,2700,.02f,0,0,.4f},{.35f,.92f,330,1100,2700,.03f,.5f,.02f,.4f},{.7f,.88f,330,1100,2700,.03f,.25f,.02f,.4f},{1.15f,1.04f,350,1150,2700,.05f,.65f,.02f,.4f},
  {1.55f,1,340,1150,2700,.04f,.5f,.02f,.5f},{2.4f,.82f,330,1100,2700,.02f,0,0,.5f}},
 // Asleep, in shares of a breath: a hum on the way out, a little air on the way in.
 {{0,.94f,330,1050,2700,.03f,0,0,.4f},{.24f,1.14f,380,1100,2700,.06f,.7f,.03f,.35f},{.4f,1.05f,360,1050,2700,.05f,.55f,.03f,.4f},{.6f,.86f,330,950,2700,.03f,0,.02f,.5f},
  {.82f,.9f,420,1200,2700,.08f,0,.04f,.2f},{1,.94f,330,1050,2700,.03f,0,0,.2f}},
 {{0,.92f,330,1050,2700,.03f,0,0,.4f},{.13f,.96f,330,1050,2700,.03f,.4f,.02f,.4f},{.22f,.92f,330,1050,2700,.03f,.32f,.02f,.4f},{.38f,1.26f,400,1150,2700,.07f,.65f,.03f,.3f},
  {.5f,1.16f,380,1100,2700,.05f,.45f,.03f,.4f},{.66f,.9f,330,1000,2700,.03f,0,.02f,.5f},{.84f,.92f,420,1200,2700,.08f,0,.04f,.2f},{1,.92f,330,1050,2700,.03f,0,0,.2f}},
 {{0,1.16f,360,1050,2700,.03f,0,0,.4f},{.17f,1.24f,400,1100,2700,.07f,.6f,.04f,.3f},{.33f,1.1f,400,1050,2700,.06f,.65f,.04f,.35f},{.5f,.95f,360,1000,2700,.04f,.4f,.03f,.4f},
  {.7f,.84f,330,950,2700,.02f,0,.02f,.5f},{.86f,1,420,1200,2700,.08f,0,.04f,.2f},{1,1.1f,360,1050,2700,.03f,0,0,.2f}}
};
// Whether each one sleeps and how full its breath is, for the picture.
static float naps[2*PIECES];
float *napState(void){return naps;}
typedef struct {
 int word,who; // Who is -1 once the speaker is gone. The word is finished.
 float clock,rate,hz,size,loud,pan,depth,phase,last,wander,beat;
 float now[3],goal[3]; // voice, breath and purr
 float step,open;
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
 m->word=word;m->who=i;m->loud=loud*(1-.45f*vastSize);m->rate=(.92f+.16f*slimeRand())*(1-.25f*vastSize);
 m->hz=(205+45*wood[i].draw[0])/big*(1-.35f*vastSize);
 if(word>=DOZE){m->rate=wood[i].lungs*pace;m->hz/=big;}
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
 for(int i=0;i<beadCount;i++)if(wood[i].material==SLIME&&!wood[i].out&&wood[i].doze<.5f&&slimeRand()*++slimes<1)pick=i;
 float luck=slimeRand();
 chatAt=t+(slimes>1&&luck<.25f?3+3*slimeRand():(22+30*slimeRand())*(1+(sleepy<3?sleepy:3)));
 if(pick<0||rough>.3f||hush>.4f)return;
 luck=slimeRand();
 say(pick,luck<.7f?PURR:luck<.85f?COO:NUM,.2f+.06f*slimeRand());
}
// Two slimes in five are sleepers. They hum on some of their breaths, fewer
// each the more they are, and the great ones slower and lower. A hand or a hard
// knock wakes one for a while.
static void nap(void){
 static int sleepers;
 int count=0;
 for(int i=0;i<beadCount;i++){
  Timber *b=wood+i;
  naps[2*i]=naps[2*i+1]=0;
  b->lungs=(.2f+.03f*b->draw[1])/__builtin_sqrtf(given[i]/.3f);
  if(b->material!=SLIME||b->draw[2]>=.4f)continue;
  b->roused=i==grabbed||b->out||poses[i].wake>.6f?9:b->roused-1/120.f;
  int asleep=b->roused<=0;
  b->doze+=(asleep-b->doze)*(asleep?.0052f:.07f);
  b->breath+=b->lungs/120;
  if(b->breath>=1){
   b->breath-=1;
   if(b->doze>.9f&&rough<=.3f&&hush<=.4f&&slimeRand()<.7f/(1+sleepers))say(i,DOZE+(int)(3*slimeRand()),.22f*(1+.5f*vastSize));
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
  while(b->at>0&&b->at<=m->clock){a=b++;if(b-words[m->word]==9)break;}
  if(b-words[m->word]==9||b->at==0){m->loud=0;return 0;}
  float u=s((m->clock-a->at)/(b->at-a->at));
  m->wander+=.05f*(.05f*(slimeRand()-.5f)-m->wander);
  float pitch=mix(a->pitch,b->pitch,u);
  // From space a sleeper sings as whales do: long glides, wide and swaying.
  if(m->word>=DOZE)pitch=(1+(pitch-1)*(1+2.2f*vastSize))*(1+.014f*vastSize*sine(2.6*m->clock/m->rate));
  float hz=m->hz*pitch*(1+m->wander);
  m->open=mix(a->open,b->open,u);
  m->goal[0]=mix(a->voice,b->voice,u);m->goal[1]=mix(a->breath,b->breath,u);m->goal[2]=mix(a->purr,b->purr,u);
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
 // The folds open slowly and close fast.
 float p=m->phase,flow1=p<.42f?.5f-.5f*sine(.25+p/.84f):p<.6f?sine(.25+(p-.42f)/.72f):0;
 float push=m->now[0]*(flow1-.33f)+m->now[1]*(.25f+flow1)*grit;
 float edge=m->now[0]*(p<.42f?.6f*sine(p/.84f):p<.6f?-1.4f*sine((p-.42f)/.72f):0)+.9f*m->now[1]*grit;
 return m->loud*flutter1*(ring(m->throat,push)-m->open*(.95f*ring(m->throat+1,edge)-.75f*ring(m->throat+2,edge)));
}
#ifdef CHECK
// The voice by itself, before the water and the echo.
void utterProbe(int frames){
 for(int n=0;n<frames;n++){output[n]=0;for(int k=0;k<MOUTHS;k++)if(mouths[k].loud>0)output[n]+=utter(mouths+k,2*slimeRand()-1);}
}
#endif
