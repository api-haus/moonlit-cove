// The last stage: one fixed gain, so the sound keeps all its own swells and knocks.
//   LEVEL  Volume at 100 plays near -20 LUFS (ITU-R BS.1770). When
//          nobody has touched anything for long, the whole sinks by 3 dB.
//   STOP   Only for the rare peak above -1 dB. Each block of 32 samples knows how far
//          it must come down, and the gain looks MASTER_AHEAD blocks ahead. It must
//          hardly ever work: test_loud.mjs counts.
enum{MASTER_BLOCK=32,MASTER_AHEAD=10,MASTER_HOLD=MASTER_BLOCK*(MASTER_AHEAD+1)};
static float masterLine[MASTER_HOLD][2],masterNeed[MASTER_AHEAD+1],masterPast[2][3],masterPeak,masterFrom=1,masterTo=1,masterLift;
static int masterAt;
#ifdef CHECK
static float heldFor,heldOf;
// The share of the time that the stop took off more than half a dB.
float masterHeld(void){float share=heldFor/heldOf;heldFor=heldOf=0;return share;}
#endif
static void masterTurn(int row){
 // The oldest block leaves now, between the gains at its two ends.
 float least=1,ease=1;
 for(int k=0;k<=MASTER_AHEAD;k++){
  float need=masterNeed[(row+k)%(MASTER_AHEAD+1)];
  need=(need>0?need:1)*ease;
  if(need<least)least=need;
  if(k)ease*=1.122f;
 }
 masterFrom=masterTo;
 float back=masterTo+(1-masterTo)*(MASTER_BLOCK/(.06f*sr));
 masterTo=least<back?least:back;
#ifdef CHECK
 heldOf++;heldFor+=masterTo<.944f;
#endif
 masterLift=115*(1-.3f*tapeSink);
 masterPeak=0;
}
// open is how far the whole is faded in.
static void master(const float *in,float open,float *out){
 int spot=masterAt%MASTER_BLOCK,row=masterAt/MASTER_BLOCK;
 if(!spot)masterTurn(row);
 float *cell=masterLine[masterAt],gain=masterFrom+(masterTo-masterFrom)*spot/MASTER_BLOCK;
 for(int k=0;k<2;k++){
  out[k]=gain*cell[k];
  float x=masterLift*open*in[k],*p=masterPast[k];
  // Between the samples it may rise higher than at them.
  float between=.5625f*(p[0]+p[1])-.0625f*(x+p[2]);
  p[2]=p[1];p[1]=p[0];p[0]=x;cell[k]=x;
  if(absf(x)>masterPeak)masterPeak=absf(x);
  if(absf(between)>masterPeak)masterPeak=absf(between);
 }
 if(spot==MASTER_BLOCK-1)masterNeed[row]=masterPeak>.86f?.86f/masterPeak:1;
 if(++masterAt==MASTER_HOLD)masterAt=0;
}
