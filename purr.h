#ifndef REALITY_PURR_H
#define REALITY_PURR_H
/* C11 / C++17. One state per source. SI seconds, Hz, linear amplitude.
   See docs/synthesis.md for provenance and use in the shore model. */
#include <stdint.h>
typedef struct { float hz, seconds, level; } PurrHalf;
typedef struct { PurrHalf inward, outward; } PurrProfile;
/* Schötz & Eklund 2011, Table 1. Relative levels normalized per animal. */
static const PurrProfile purr_donna   = {{24.63f,.673f,.776f},{27.21f,.587f,1}};
static const PurrProfile purr_rocky   = {{26.09f,.819f,1},{26.64f,.756f,.976f}};
static const PurrProfile purr_turbo   = {{23.00f,.604f,.515f},{24.43f,.511f,1}};
static const PurrProfile purr_vincent = {{23.45f,.511f,1},{20.94f,.484f,.985f}};

typedef struct { float breathScale, rateScale, variation, air, bodyHz, widthHz; } PurrControls;
static const PurrControls purr_natural = {1,1,1,.055f,114,94};
typedef struct {
    PurrProfile profile;
    PurrControls controls;
    uint32_t seed;
    double dt, breath, phase;
    float span, rate, jitter, gain, pressure, low, band, g, damping, norm;
    int outward;
} PurrState;
typedef struct {
    float hz, pressure, pulse, excitation, body;
    int outward;
} PurrFrame;

static inline float purr_noise(PurrState *p){
    uint32_t n=p->seed;
    n^=n<<13; n^=n>>17; n^=n<<5; p->seed=n;
    return (float)(n>>8)*(1.f/8388608.f)-1.f;
}
static inline void purr_turn(PurrState *p){
    PurrHalf h=p->outward?p->profile.outward:p->profile.inward;
    float v=p->controls.variation;
    p->span=h.seconds*p->controls.breathScale*(1+.095f*v*purr_noise(p));
    p->rate=h.hz*p->controls.rateScale*(1+.022f*v*purr_noise(p));
    p->gain=h.level*(1+.07f*v*purr_noise(p));
}
static inline int purr_init(PurrState *p,double sr,uint32_t seed,PurrProfile profile,PurrControls c){
    if(!p || !(sr>=8000 && sr<=384000 && c.breathScale>=.25f && c.breathScale<=4 &&
        c.rateScale>=.25f && c.rateScale<=3 && c.variation>=0 && c.variation<=1 &&
        c.air>=0 && c.air<=1 && c.bodyHz>=20 && c.bodyHz<=sr*.1 &&
        c.widthHz>=5 && c.widthHz<=sr*.1)) return 0;
    for(int i=0;i<2;i++){
        PurrHalf h=i?profile.outward:profile.inward;
        if(!(h.hz>=10 && h.hz<=50 && h.seconds>=.1 && h.seconds<=5 &&
             h.level>=0 && h.level<=1)) return 0;
    }
    PurrState fresh={0};
    *p=fresh; p->profile=profile; p->controls=c; p->seed=seed?seed:1; p->dt=1/sr;
    float w=(float)(3.14159265359*c.bodyHz/sr);
    p->g=w*(1+w*w/3); p->damping=c.widthHz/c.bodyHz;
    p->norm=1/(1+p->g*(p->g+p->damping));
    purr_turn(p);
    return 1;
}
static inline PurrFrame purr_tick(PurrState *p){
    if(p->breath>=p->span){
        p->breath-=p->span; p->outward=!p->outward; purr_turn(p);
    }
    float u=(float)(p->breath/p->span);
    p->breath+=p->dt;
    float arch=4*u*(1-u);
    p->pressure+=(float)(85*p->dt)*(p->gain*(.24f+.76f*arch)-p->pressure);
    float hz=p->rate*(1+p->jitter);
    p->phase+=hz*p->dt;
    if(p->phase>=1){
        p->phase-=1;
        p->jitter=.018f*p->controls.variation*purr_noise(p);
    }
    /* Smooth pulse of unit height before subtraction of its cycle mean.
       Integral of (1-x*x)^16 on [0,1] is 0.21652765. */
    float x=(float)(2*p->phase-1), q=1-x*x;
    q*=q; q*=q; q*=q; q*=q;
    float pulse=q-.21652765f;
    float drive=p->pressure*(pulse+p->controls.air*(.18f+q)*purr_noise(p));
    float b=(p->band+p->g*(drive-p->low))*p->norm;
    p->low+=2*p->g*b;
    p->band=2*b-p->band;
    PurrFrame frame={hz,p->pressure,pulse,drive,b*p->damping,p->outward};
    return frame;
}
/* Linear gain modulation. Zero depths are an exact dry bypass.
   Step once per sample and share the frame across channels. */
static inline float purr_apply(float dry,PurrFrame f,float breathDepth,float grainDepth){
    return dry*(1+breathDepth*(f.pressure-.5f)+grainDepth*f.pressure*f.pulse);
}
#endif
