// The last thing the sound goes through: a worn tape that grows softer the longer
// nobody touches anything, as one falls asleep.
//   drowse  0 awake, 1 asleep. Some ten minutes of peace bring most of it, and so
//           does going far out. A hand on the bowl takes it back over some seconds.
//   The tape remembers how loud it has been lately. What stands out from that is
//   pressed into it, the more so the drowsier, and swells arrive smaller.
//   Only loud treble is rounded off. The quiet fine detail stays.
static float drowse,tapeQuick,tapeMemory=.012f,tapeGain=.7f,tapeLoss,tapeLow[2],tapeEdge[2];
static double touched;
static void cassetteTurn(void){
 if(held||grabbed>=0)touched=t;
 float rest=(t-touched)/900,far=s(1.1f*vastSize);
 rest=1-1/(1+3*rest*rest+1.6f*rest);
 float goal=1-(1-rest)*(1-.55f*far);
 drowse+=64/((goal>drowse?14:6)*sr)*(goal-drowse);
}
static void cassette(float *pair){
 static int turn;
 if(turn--<=0){turn=63;cassetteTurn();}
 float l=21.75f*absf(pair[0]),r=21.75f*absf(pair[1]),peak=l>r?l:r;
 // Up in some milliseconds, down in a third of a second.
 tapeQuick+=(peak>tapeQuick?180/sr:4/sr)*(peak-tapeQuick);
 // Up over ten seconds, down over twenty five.
 tapeMemory+=(tapeQuick>tapeMemory?.1f/sr:.04f/sr)*(tapeQuick-tapeMemory);
 float usual=1.25f*(tapeMemory>.004f?tapeMemory:.004f),over=tapeQuick/usual,press=1;
 if(over>1)press=mix(1/__builtin_sqrtf(over),1/over,.25f+.6f*drowse);
 // And the whole of it sinks, by 3 dB at first and 11 dB in the end. The cove itself
 // swells by some 3 dB in its first half hour.
 float goal=(.71f-.43f*drowse)*press;
 tapeGain+=(goal<tapeGain?160/sr:5/sr)*(goal-tapeGain);
 for(int k=0;k<2;k++){
  float x=pair[k];
  tapeLow[k]+=(14500/sr)*(x-tapeLow[k]);
  float high=x-tapeLow[k],loud=21.75f*absf(high);
  tapeEdge[k]+=(loud>tapeEdge[k]?900/sr:25/sr)*(loud-tapeEdge[k]);
  float keep=(1-.22f*drowse)/(1+(5+9*drowse)*tapeEdge[k]);
  pair[k]=tapeGain*(tapeLow[k]+keep*high);
 }
}
