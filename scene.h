// The scene mix: how much of each sound is heard at each height of the zoom.
// One row for each kind of sound, one column for each scene. All of a sound's
// loudness over distance is in here, so a scene is mixed by reading one column.
enum { TOUCH,AIMED,CHOSEN,SNAP,THROAT,FEATHERS,CRACKLES,DROPS,WASH,LAP,LACE,SURF,BREATHS,DRONE,GREEN,WIND,WHEELS,TOWN,CARS,NOTES,SWELL,SPRAY,DARK,ORBITER,SOUNDS };
enum { SCENES=7 };
static const float sceneAt[SCENES]={1,3.4f,7,10,14,17.5f,20};
static const float sceneMix[SOUNDS][SCENES]={
 // Bowl Park  City  Fields Sea  Edge  Space
 {1,.05f,.05f,.05f,.05f,.05f,.05f},        // Small knocks, one ball on another
 {1,.31f,.31f,.33f,.45f,.65f,.8f},         // A knock somebody aimed
 {0,0,0,.15f,1,2,4.5f},                    // One small knock let through whole, now and then
 {1,.06f,.06f,.06f,.06f,.09f,.12f},        // Magnets
 {1,.4f,.4f,.4f,.4f,.4f,.4f},              // Slimes
 {1,.38f,.38f,.38f,.38f,.29f,.22f},        // Feathers of the 67 bird
 {1,.05f,.05f,.05f,.05f,.05f,.05f},        // and its sparks
 {1,.07f,.07f,.07f,.07f,.07f,.07f},        // Drops
 {1,1,1,1,.9f,.6f,.35f},                   // The wash round the balls
 {.96f,.88f,.75f,.64f,.4f,.2f,.1f},        // Water along the rim, its dark half
 {.96f,.13f,.11f,.1f,.05f,.02f,0},         // and its bright half
 {1.08f,1.26f,1.53f,1.6f,1.3f,.4f,0},      // Surf
 {1,.15f,.15f,.15f,.15f,.15f,.15f},        // The breath in the surf
 {.97f,.75f,.36f,.24f,.34f,.54f,.7f},      // Drone
 {1,1,1,1,1,1,1},                          // Leaves and grass
 {1,1,1,1,.9f,.8f,.8f},                    // Wind
 {1,1,1,1,1,1,1},                          // Wheels in the park
 {1,1,1,1,1,1,1},                          // The city's bed
 {1,1,1,1,1,1,1},                          // Cars and trains
 {1,1,1,1,1,1,1},                          // Birds, crickets, bells
 {1,1,1,1,1,1,1},                          // The swell of the open sea
 {1,1,1,1,.7f,.5f,.5f},                    // and its long sigh
 {1,1,1,1,1,.45f,.34f},                    // The dark bed of orbit
 {1,1,1,1,1,1.8f,1.8f},                    // Satellites
};
static float share[SOUNDS];
#ifdef CHECK
static int alone=-1;
// Leaves one sound alone. -1 brings them all back.
void solo(int which){alone=which;}
int sounds(void){return SOUNDS;}
#endif
static void sceneTurn(float z){
 int k=0;
 while(k<SCENES-2&&z>sceneAt[k+1])k++;
 float u=s((z-sceneAt[k])/(sceneAt[k+1]-sceneAt[k]));
 for(int i=0;i<SOUNDS;i++){
  share[i]=mix(sceneMix[i][k],sceneMix[i][k+1],u);
#ifdef CHECK
  if(alone>=0&&i!=alone)share[i]=0;
#endif
 }
}
