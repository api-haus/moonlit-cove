// The open space round the bowl, from a lagoon to a continent, and then none.
// A live port of the echo paths and the diffuse network of Stampede's
// acoustics, for one listener over the pool. Sizes follow the zoom.
enum { SHORES=7,LINES=16,HEARD=1<<19,RUN=1<<16 };
typedef struct { float now,next,fade,low,pole,gain; } Shore;
static const float shoreAt[SHORES]={1,1.19,1.47,1.71,2.06,2.43,2.84};
static const float shorePan[SHORES]={-.55f,.62f,-.18f,.3f,.85f,-.88f,.05f};
static const float lineMs[LINES]={61.3f,67.1f,71.9f,79.3f,83.9f,89.7f,97.1f,101.9f,107.3f,113.9f,127.1f,131.3f,137.9f,149.3f,157.3f,163.7f};
static const float smearMs[3]={11.3f,19.7f,31.1f};
static Shore shores[SHORES];
static float heard[HEARD],lineRun[LINES][RUN],smear[3][8192];
static float lineLow[LINES],lineBass[LINES],lineTreble[LINES],lineLength[LINES];
static float vastSize,vastGoal,vastWet,vastDeep,vastRumble,vastSplit,vastCut,vastAir=1,vastHaze,dull[2],space1;
static U heardAt;
static int vastIdle=1;
static float vastSend; // What the pieces send out, without the bed of the water.
static float vastSpare; // What stays out of the echo. In there held notes would run into a horn.
static float expo(float x){
 x=1+x/1024;
 for(int i=0;i<10;i++)x*=x;
 return x;
}
static float pole(float hz){float x=6.2832f*hz/sr;return x/(1+x);}
void vastness(float size){vastGoal=size<0?0:size>1?1:size;if(vastGoal>0)vastIdle=0;}
// Every 64 samples: how far the shores are, how long the field rings.
static void vastTurn(void){
 float ease=64/(.22f*sr);
 vastSize+=ease*(vastGoal-vastSize);
 if(vastGoal==0&&vastSize<.0005f)vastSize=0;
 float z=21*vastSize,far=z<17?z:17;
 space1=s((z-16.8f)/2.4f);
 float reach=5*expo(.215f*far),lasts=1.1f*expo(.147f*far)*(1+.35f*space1);
 for(int i=0;i<SHORES;i++){
  Shore *p=shores+i;
  float path=2*reach*shoreAt[i],delay=path/343*sr;
  if(delay>HEARD-64)delay=HEARD-64;
  // A shore that moved gets a new read head, faded in over the old one.
  if(p->fade>=1&&absf(delay-p->next)>.004f*p->next+8){p->now=p->next;p->next=delay;p->fade=0;}
  p->pole=pole(9500/(1+path/70));
  p->gain=(1-space1)*(.8f-.055f*i);
 }
 for(int i=0;i<LINES;i++){
  float each=6.9078f*lineMs[i]*.001f/lasts;
  lineBass[i]=expo(-each);
  lineTreble[i]=expo(-each*(2.2f+.16f*far+2.5f*space1));
 }
 // Loud over the open country, a little held back in space.
 vastWet=s(z/5)*(.9f+.16f*far)*(1+.12f*space1);
 vastAir=pole(9000/(1+reach/22)*(1-.55f*space1));
}
// How much of the bowl's own small life is lost on the way up here.
static float remote(void){return s((21*vastSize-1)/2.4f);}
static float headAt(float delay){return heard[(heardAt-(U)delay)&(HEARD-1)];}
static void vastFrame(float *pair,float level){
 static int turn;
 if(vastIdle)return;
 if(turn--<=0){turn=63;vastTurn();if(vastSize==0){vastIdle=1;return;}}
 float in=vastSend+.05f*(pair[0]+pair[1]-vastSpare);
 vastRumble+=vastSplit*(in-vastRumble);in-=vastRumble;
 heard[heardAt&(HEARD-1)]=in;
 float out[2]={0,0},back=0;
 for(int i=0;i<SHORES;i++){
  Shore *p=shores+i;
  float y=p->next>0?headAt(p->next):0;
  if(p->fade<1){y=p->fade*y+(1-p->fade)*(p->now>0?headAt(p->now):0);p->fade+=1/(.07f*sr);}
  p->low+=p->pole*(y-p->low);
  float echo=p->gain*p->low;
  out[0]+=echo*(.72f-.5f*shorePan[i]);out[1]+=echo*(.72f+.5f*shorePan[i]);back+=echo;
 }
 // Three short all-pass runs close the gaps before the long field.
 vastHaze+=vastAir*(in-vastHaze);
 float send=vastHaze+.4f*back;
 for(int i=0;i<3;i++){
  float *line=smear[i];U at=heardAt&8191,from=(heardAt-(U)(smearMs[i]*.001f*sr))&8191;
  float old=line[from],put=send+.62f*old;
  line[at]=put;send=old-.62f*put;
 }
 float mixed[LINES],late[2]={0,0};
 for(int i=0;i<LINES;i++){
  // A slow drift of a few of them keeps the long tail from ringing.
  float delay=lineLength[i];
  if(i%3==0)delay+=.00035f*sr*sine(t*(.11+.023*i)+.17*i);
  U whole=(U)delay;float part=delay-whole;
  float a=lineRun[i][(heardAt-whole)&(RUN-1)],b=lineRun[i][(heardAt-whole-1)&(RUN-1)],y=a+part*(b-a);
  late[0]+=i&1?-y:y;late[1]+=i&2?-y:y;
  lineLow[i]+=vastCut*(y-lineLow[i]);
  mixed[i]=lineTreble[i]*y+(lineBass[i]-lineTreble[i])*lineLow[i];
 }
 for(int stride=1;stride<LINES;stride*=2)
  for(int base=0;base<LINES;base+=2*stride)
   for(int i=base;i<base+stride;i++){
    float a=mixed[i],b=mixed[i+stride];
    mixed[i]=a+b;mixed[i+stride]=a-b;
   }
 for(int i=0;i<LINES;i++){
  float put=.25f*(mixed[i]+send);
  lineRun[i][heardAt&(RUN-1)]=absf(put)<1e-20f?0:put;
 }
 heardAt++;
 for(int k=0;k<2;k++){
  pair[k]+=level*vastWet*(out[k]+.5f*late[k]);
  // With no air between, only the low end of anything comes through whole.
  dull[k]+=vastDeep*(pair[k]-dull[k]);
  pair[k]+=.36f*space1*(dull[k]-pair[k]);
 }
}
static void vastInit(void){
 for(int i=0;i<LINES;i++)lineLength[i]=(U)(lineMs[i]*.001f*sr);
 for(int i=0;i<SHORES;i++)shores[i].fade=1;
 vastSplit=pole(38);vastCut=pole(1500);vastDeep=pole(900);
}
