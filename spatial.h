// The same water-plane perspective as the renderer. Positive y is nearer.
// Only the mixer sees these coefficients. Toggling the view cannot steer
// a bead, reset a polarity clock or consume a random draw.
static float projection,foreshorten,spatialMix,spatialTarget;
static float directPan[PIECES],directDepth[PIECES],lipDepth,magneticDepth;
static float earlyInput[2],returnDelta;
void bowlView(float scale,float slope){
 spatialTarget=scale>0;
 if(scale>0){projection=scale;foreshorten=slope;}
}
static float screenPan(float x,float y){
 float pan=x/halfX;
 return spatialTarget?pan*projection/(1-foreshorten*y):pan;
}
static void placeHit(float hit,float pan,float depth,float *mono,float *side,float *far,float *wide){
 float d=depth*spatialMix;
 float dry=hit*(1+.12f*d);
 *mono+=dry;*side+=dry*pan;
 float send=hit*(1-.32f*d);
 *far+=send;*wide+=send*pan;
}
// Short wall returns preserve lateral information before the diffuse room.
// Delays in seconds are converted once per sample rate.
static float wallDelay[2][4096],wallTone[2],wallFilter;
static int wallHead,wallTap[3];
static void wallsInit(void){
 wallTap[0]=(int)(.0032*sr);
 wallTap[1]=(int)(.0067*sr);
 wallTap[2]=(int)(.0103*sr);
 wallFilter=29000/(sr+29000);
}
static void wallFrame(float *pair,float gain){
 for(int k=0;k<2;k++){
  wallTone[k]+=wallFilter*(earlyInput[k]-wallTone[k]);
  wallDelay[k][wallHead]=wallTone[k];
  float echo=.31f*wallDelay[k][(wallHead-wallTap[0])&4095]
            +.14f*wallDelay[1-k][(wallHead-wallTap[1])&4095]
            +.12f*wallDelay[k][(wallHead-wallTap[2])&4095];
  pair[k]+=gain*echo;
 }
 wallHead=(wallHead+1)&4095;
}
static void mixLocation(float *sea,float mono,float side,float far,float wide,
                        float water,float texture,float waterPan,float level){
 vastSend=.022f*level*curve((spatialMix?far:mono-texture)/.016f);
 for(int k=0;k<2;k++){
  float near=water+mono+(k?.59f:-.59f)*side;
  float dry=.022f*level*curve(near/.016f);
  sea[k]+=dry;
  if(spatialMix){
   float send=far+water+texture+(k?.69f:-.69f)*(wide+waterPan*(texture+.55f*water));
   earlyInput[k]=.022f*level*curve(send/.016f);
   returnDelta+=.5f*(earlyInput[k]-dry);
  }
 }
}
