// The last stage: as loud as what else people play, and no peak above -1 dB.
//   LEVEL  Loudness as in ITU-R BS.1770, near enough: treble counts more, deep bass
//          less, and lulls hardly at all. It is held near -16 LUFS at Volume 100,
//          over half a minute, so waves still come and go. When nobody has touched
//          anything for long, the whole sinks by 3 dB.
//   PEAKS  Each block of 32 samples knows how far it must come down. The gain looks
//          MASTER_AHEAD blocks ahead and gets there in steps of 1 dB, and comes back
//          over a quarter of a second.
enum{MASTER_BLOCK=32,MASTER_AHEAD=10,MASTER_HOLD=MASTER_BLOCK*(MASTER_AHEAD+1)};
#define MASTER_REF 1.9664e-07f
static float masterLine[MASTER_HOLD][2],masterNeed[MASTER_AHEAD+1],masterPast[2][3],masterPeak,masterFrom=1,masterTo=1;
static float masterBass[2],masterDeep[2],masterDark[2],masterPower,masterNow=MASTER_REF,masterUsual=MASTER_REF,masterLift=387;
static int masterAt;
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
 float back=masterTo+(1-masterTo)*(MASTER_BLOCK/(.25f*sr));
 masterTo=least<back?least:back;
 float step=MASTER_BLOCK/sr;
 masterNow+=step/.4f*(masterPower/MASTER_BLOCK-masterNow);
 masterUsual+=step/(masterNow<.1f*masterUsual?120:25)*(masterNow-masterUsual);
 masterLift=387*bounded(__builtin_sqrtf(MASTER_REF/(masterUsual+1e-12f)),.4f,6)*(1-.3f*tapeSink);
 masterPeak=masterPower=0;
}
// open is how far the whole is faded in.
static void master(const float *in,float open,float *out){
 int spot=masterAt%MASTER_BLOCK,row=masterAt/MASTER_BLOCK;
 if(!spot)masterTurn(row);
 float *cell=masterLine[masterAt],gain=masterFrom+(masterTo-masterFrom)*spot/MASTER_BLOCK;
 for(int k=0;k<2;k++){
  out[k]=gain*cell[k];
  float x=in[k],*p=masterPast[k];
  masterBass[k]+=(240/sr)*(x-masterBass[k]);
  float heard=x-masterBass[k];
  masterDeep[k]+=(240/sr)*(heard-masterDeep[k]);heard-=masterDeep[k];
  masterDark[k]+=(9400/sr)*(heard-masterDark[k]);heard+=.58f*(heard-masterDark[k]);
  masterPower+=heard*heard;
  x*=masterLift*open;
  // Between the samples it may rise higher than at them.
  float between=.5625f*(p[0]+p[1])-.0625f*(x+p[2]);
  p[2]=p[1];p[1]=p[0];p[0]=x;cell[k]=x;
  if(absf(x)>masterPeak)masterPeak=absf(x);
  if(absf(between)>masterPeak)masterPeak=absf(between);
 }
 if(spot==MASTER_BLOCK-1)masterNeed[row]=masterPeak>.86f?.86f/masterPeak:1;
 if(++masterAt==MASTER_HOLD)masterAt=0;
}
