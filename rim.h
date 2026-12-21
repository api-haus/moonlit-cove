// Band-pass resonator with two trapezoidal integrators. The wide modes
// follow the breakers. Much narrower ones catch air on the ceramic rim.
typedef struct {float a,b,g,k,inv;} Mode;
static void tune(Mode *m,float hz,float width){
 float w=3.14159265*hz/sr;
 m->g=w*(1+w*w/3);
 m->k=width/hz;
 m->inv=1/(1+m->g*(m->g+m->k));
}
static float ring(Mode *m,float force){
 float band=(m->a+m->g*(force-m->b))*m->inv;
 m->b+=2*m->g*band;
 m->a=2*band-m->a;
 return band*m->k;
}

typedef struct {Mode mode; float pan,level,step;} Rim;
static Rim rim[6];
static U friction;
static float touch,contact,third,fifth,dThird,dFifth;
static void rimInit(U key){
 friction=key^0x7a31ee1u;if(!friction)friction=79;
 const float hz[]={329.7,331.2,495.4,659.6,827.2,991.3};
 const float width[]={4,6,4,8,10,15};
 const float pan[]={-.47,.44,.21,-.32,.42,-.26};
 for(int i=0;i<6;i++){
  tune(&rim[i].mode,hz[i],width[i]);rim[i].pan=pan[i];
 }
}
// A wet finger travelling around the same rim. Air and pressure change
// in different arcs. Leave a little more space for the grain between waves.
static void rimScore(float quiet,float swell){
 float turn=lfo(.038*t+.10*sine(.017*t)-.12);
 float tilt=lfo(.057*t+.093*sine(.031*t)+.21);
 float stroke=quiet*(.79f+.21f*lfo(.089*t+.11*sine(.043*t)))*(1-.24f*swell);
 float light=stroke*(.55f+.7f*color);
 dThird=(stroke*(.012f+.021f*turn)-third)/64;
 dFifth=(light*(.008f+.024f*tilt*(1-.69f*turn))-fifth)/64;
 float drive[]={.94f,.58f,.54f+.86f*turn,.4f+.48f*tilt,.22f+.54f*(1-turn),.12f+.35f*(1-tilt)};
 float strength=light*__builtin_sqrt(sr/48000);
 for(int i=0;i<6;i++)rim[i].step=(drive[i]*strength-rim[i].level)/64;
}
static void rimFrame(float *x,float *y){
 // The hand sustains two partials of the octave below the main ring.
 // Both inherit its phase and the same small pressure fluctuations.
 float f=2*rand1(&friction)-1;
 touch+=(46/sr)*(f-touch);
 contact+=(5/sr)*(f-contact);
 float pressure=1+.23f*curve(31*touch+66*contact);
 third+=dThird;fifth+=dFifth;
 double ph=pipes[28].phase;
 float a=third*sine(3*ph)*pressure,b=fifth*sine(5*ph+.09)*pressure;
 *x+=.81f*a+1.29f*b;*y+=1.19f*a+.71f*b;
 for(int i=0;i<6;i++){
  Rim *r=rim+i;
  r->level+=r->step;
  float v=pressure*r->level*ring(&r->mode,f);
  *x+=v*(1-r->pan);*y+=v*(1+r->pan);
 }
}
