// What slimes say. A small throat: pulses of breath through three resonances
// that the mouth moves, and a hiss at the teeth. A word is a few poses of that
// mouth in time. A parallel formant voice after Klatt 1980, with the pitch
// glides and resonances that Stampede measured on a small, high voice.
enum { YEET,WHEE,MLEM,SNEEZE,CHIRP,HUM,WORDS,MOUTHS=4 };
// Seconds, pitch as a share of the speaker's own, three resonances in Hz, how
// far the mouth is open, then voice, breath and hiss, and where the hiss lies.
typedef struct {float at,pitch,f1,f2,f3,open,voice,breath,hiss,hissHz;} Pose;
static const Pose words[WORDS][12]={
 {{0,.56f,300,2150,3200,.2f,0,0,0,5600},{.04f,.6f,300,2200,3200,.45f,.75f,.08f,0,5600},{.075f,.7f,320,2350,3300,.6f,.85f,.08f,0,5600},{.14f,1.02f,420,2950,3700,1,1,.05f,0,5600},
  {.23f,1.24f,430,3050,3700,1,1,.05f,0,5600},{.3f,1.1f,430,3000,3700,.9f,.8f,.05f,0,5600},{.316f,1,400,2900,3700,.2f,0,0,0,5600},
  {.366f,1,400,2900,3700,.6f,0,0,0,5600},{.37f,1,400,2900,3700,.8f,0,.2f,.8f,5600},{.392f,1,400,2800,3700,.8f,0,.25f,.22f,6400},{.46f,1,400,2800,3700,.6f,0,0,0,6400}},
 {{0,.64f,420,900,2900,.12f,0,.02f,0,5000},{.08f,.66f,420,950,2900,.3f,.55f,.05f,0,5000},{.17f,.78f,430,2100,3300,.8f,.8f,.08f,0,5000},
  {.27f,.92f,430,2950,3700,1,.9f,.1f,0,5000},{.65f,1.16f,430,3050,3700,1,1,.12f,0,5000},{.95f,1.24f,430,3050,3700,1,.8f,.12f,0,5000},
  {1.2f,1,430,2950,3600,.8f,.45f,.1f,0,5000},{1.45f,.74f,430,2700,3500,.4f,0,0,0,5000}},
 {{0,.8f,330,1300,2800,.08f,0,0,0,3200},{.045f,.82f,330,1300,2800,.1f,.6f,0,0,3200},{.1f,.86f,340,1300,2800,.1f,.65f,0,0,3200},
  {.125f,.94f,480,1500,3300,.45f,.7f,.03f,.05f,3200},{.17f,1.1f,820,2350,3300,1,1,.05f,0,3200},{.25f,1.04f,840,2400,3300,1,.9f,.05f,0,3200},
  {.29f,.92f,420,1500,2900,.12f,.6f,0,0,3200},{.38f,.8f,330,1300,2800,.08f,.45f,0,0,3200},{.47f,.7f,330,1300,2800,.08f,0,0,0,3200}},
 {{0,1.4f,520,2800,3900,.6f,0,0,0,7000},{.05f,1.6f,520,2850,3900,.6f,.1f,.4f,0,7000},{.105f,1.9f,520,2900,3900,.6f,.12f,.5f,0,7000},
  {.125f,2,520,2900,3900,.3f,0,0,0,7000},{.2f,2.2f,520,3000,4100,.8f,0,0,0,7400},{.205f,2.2f,520,3000,4100,.8f,.4f,.3f,.8f,7400},
  {.235f,1.8f,520,3000,4100,.8f,.6f,.3f,.5f,6300},{.28f,1.35f,520,2900,3900,.7f,.2f,.2f,.12f,5600},{.34f,1.1f,520,2800,3800,.5f,0,0,0,5600}},
 {{0,1.6f,600,3000,4200,.7f,0,0,0,6500},{.012f,1.8f,600,3000,4200,.7f,.7f,.1f,.04f,6500},{.032f,2.35f,600,3100,4300,.8f,.8f,.1f,0,6500},
  {.058f,1.75f,600,3000,4200,.6f,0,0,0,6500},{.115f,1.6f,600,3000,4200,.6f,0,0,0,6500}},
 {{0,.8f,330,1300,2800,.08f,0,0,0,5000},{.06f,.8f,330,1300,2800,.1f,.6f,0,0,5000},{.17f,.95f,340,1300,2800,.12f,.6f,.02f,0,5000},
  {.25f,1.26f,350,1400,2900,.15f,.5f,.02f,0,5000},{.33f,1.34f,350,1400,2900,.1f,0,0,0,5000}}
};
typedef struct {
 int word,who,again; // Who is -1 once the speaker is gone. The word is finished.
 float clock,rate,hz,size,loud,pan,depth,phase,last,wander;
 float now[3],goal[3]; // voice, breath and hiss
 float step,open;
 Mode throat[3],teeth;
} Mouth;
static Mouth mouths[MOUTHS];
static U tongue;
static double chatAt,stirred;
static float slimeGain=1,slimeGoal=1;
static float slimeRand(void){return rand1(&tongue);}
static void slimeInit(U key){tongue=(key^0x51ed270bu)|1;chatAt=9+8*slimeRand();}
void slimeVoices(float level){slimeGoal=level<0?0:level>2?2:level;}
static void say(int i,int word,float loud,float lift1,float rate){
 Mouth *m=mouths;
 for(int k=0;k<MOUTHS;k++){
  if(mouths[k].loud>0&&mouths[k].who==i){m=mouths+k;break;}
  if(mouths[k].loud<m->loud)m=mouths+k;
 }
 if(m->loud>loud)return;
 static const Mouth shut;
 *m=shut;
 // Big ones speak lower, and all of them do from far away. Each has its own pitch.
 float big=__builtin_sqrtf(given[i]/.3f);
 m->word=word;m->who=i;m->loud=loud*(1-.45f*vastSize);m->rate=rate;
 m->hz=(470+90*wood[i].draw[0])/big*(1-.42f*vastSize)*lift1;
 m->size=(1-.24f*vastSize)*(.94f+.12f*wood[i].draw[1])/__builtin_sqrtf(big);
 m->again=word==CHIRP?1+(int)(3*slimeRand()):0;
}
// Over the rim it goes: slowly with a mlem or a soft whee, faster with a
// quicker one, and flung with a yeet that rises with its speed.
static void cry(int i,float speed){
 float wild=s((speed-1.3f)/2.6f),luck=slimeRand();
 if(speed>1.25f)say(i,YEET,.55f+.4f*wild,1+.42f*wild,1.02f+.5f*wild);
 else if(speed<.6f&&luck<.4f)say(i,MLEM,.5f,1,.95f);
 else say(i,WHEE,.42f+.2f*speed,.94f+.12f*speed,.8f+.5f*speed);
}
// Now and then one of them sneezes, chirps or hums, and another may answer.
// Left alone they grow sleepy.
static void chat(void){
 if(t<chatAt)return;
 float sleepy=(t-stirred)/600;
 int slimes=0,pick=-1;
 for(int i=0;i<beadCount;i++)if(wood[i].material==SLIME&&!wood[i].out&&slimeRand()*++slimes<1)pick=i;
 float luck=slimeRand();
 chatAt=t+(slimes>1&&luck<.3f?.7+slimeRand():(11+20*slimeRand())*(1+(sleepy<5?sleepy:5)));
 if(pick<0||rough>.3f||hush>.4f)return;
 luck=slimeRand();
 say(pick,luck<.4f?CHIRP:luck<.62f?SNEEZE:luck<.8f?HUM:MLEM,.2f+.14f*slimeRand(),.94f+.2f*slimeRand(),.9f+.25f*slimeRand());
}
#ifdef CHECK
int saying(void){int n=0;for(int k=0;k<MOUTHS;k++)n+=mouths[k].loud>0;return n;}
int saidWord(void){int word=-1;float loud=0;for(int k=0;k<MOUTHS;k++)if(mouths[k].loud>loud){loud=mouths[k].loud;word=mouths[k].word;}return word;}
void probeCry(int i,float speed,int word){if(word<0)cry(i,speed);else say(i,word,.2f,1,1);}
#endif
static float utter(Mouth *m,float grit){
 if(m->step<=0){
  // Sixty-four samples at a time, where the mouth is between two poses.
  m->step=64;m->clock+=64/sr*m->rate;
  const Pose *a=words[m->word],*b=a+1;
  while(b->at>0&&b->at<=m->clock){a=b++;if(b-words[m->word]==12)break;}
  if(b-words[m->word]==12||b->at==0){
   if(m->again--<=0){m->loud=0;return 0;}
   m->clock=0;m->hz*=.94f+.14f*slimeRand();a=words[m->word];b=a+1;
  }
  float u=s((m->clock-a->at)/(b->at-a->at));
  m->wander+=.2f*(.05f*(slimeRand()-.5f)-m->wander);
  float sung=m->word==WHEE?.016f*sine(5.6*m->clock/m->rate)*s(2*m->clock-.4f):0;
  float hz=m->hz*mix(a->pitch,b->pitch,u)*(1+m->wander+sung);
  m->open=mix(a->open,b->open,u);
  m->goal[0]=mix(a->voice,b->voice,u);m->goal[1]=mix(a->breath,b->breath,u);m->goal[2]=mix(a->hiss,b->hiss,u);
  // The first resonance never falls below the pitch, as when one sings high.
  float f1=m->size*mix(a->f1,b->f1,u);
  tune(m->throat,f1>hz?f1:hz,190);
  tune(m->throat+1,m->size*mix(a->f2,b->f2,u),230);
  tune(m->throat+2,m->size*mix(a->f3,b->f3,u),330);
  float high=m->size*mix(a->hissHz,b->hissHz,u);
  tune(&m->teeth,high<.36*sr?high:.36*sr,2600);
  m->last=hz/sr;
  if(m->who>=0){m->pan=screenPan(poses[m->who].x,poses[m->who].y);m->depth=poses[m->who].y/halfY;}
 }
 m->step--;
 for(int k=0;k<3;k++)m->now[k]+=(520/sr)*(m->goal[k]-m->now[k]);
 m->phase+=m->last;if(m->phase>=1)m->phase-=1;
 // The folds open slowly and close fast.
 float p=m->phase,flow1=p<.42f?.5f-.5f*sine(.25+p/.84f):p<.6f?sine(.25+(p-.42f)/.72f):0;
 float push=m->now[0]*(flow1-.33f)+m->now[1]*(.25f+flow1)*grit;
 float edge=m->now[0]*(p<.42f?.6f*sine(p/.84f):p<.6f?-1.4f*sine((p-.42f)/.72f):0)+.9f*m->now[1]*grit;
 return m->loud*(ring(m->throat,push)-m->open*(.95f*ring(m->throat+1,edge)-.75f*ring(m->throat+2,edge))+.5f*m->now[2]*ring(&m->teeth,grit));
}
#ifdef CHECK
// The voice by itself, before the water and the echo.
void utterProbe(int frames){
 for(int n=0;n<frames;n++){output[n]=0;for(int k=0;k<MOUTHS;k++)if(mouths[k].loud>0)output[n]+=utter(mouths+k,2*slimeRand()-1);}
}
#endif
