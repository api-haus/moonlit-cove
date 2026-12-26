// The last thing the sound goes through: a worn tape that grows softer the longer
// nobody touches anything, as one falls asleep.
//   drowse  0 awake, 1 asleep. Some ten minutes of peace bring most of it, and so
//           does going far out. A hand on the bowl takes it back over some seconds.
//   Knocks come softer the drowsier it is. Nothing here follows how loud the sound
//   is: that would make the sea pump with every knock.
//   Treble is rounded off a little, more so when drowsy.
static float tapeLow[2];
static float tapeSink;
static double touched;
static void cassetteTurn(void){
 if(held||grabbed>=0)touched=t;
 float rest=(t-touched)/900,far=s(1.1f*vastSize);
 rest=1-1/(1+3*rest*rest+1.6f*rest);
 float goal=1-(1-rest)*(1-.55f*far);
 drowse+=64/((goal>drowse?14:6)*sr)*(goal-drowse);
 tapeSink+=64/((rest>tapeSink?14:6)*sr)*(rest-tapeSink);
}
static void cassette(float *pair){
 static int turn;
 if(turn--<=0){turn=63;cassetteTurn();}
 for(int k=0;k<2;k++){
  tapeLow[k]+=(14500/sr)*(pair[k]-tapeLow[k]);
  pair[k]=mix(tapeLow[k],pair[k],.72f-.22f*drowse);
 }
}
