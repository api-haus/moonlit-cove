// The willow of "The Latch": every leaf that brushes another is a small thing of
// its own, with a length, a fold and a roughness. It is pressed on, slides along
// the other and lets go at its tip. What it stirs goes on brushing after it, and
// that trail is most of the rustle. Meadow grass is the same with longer blades.
// Nothing strikes: each touch swells and fades.
enum { TWIGS=14,TREES=3,GRASS=4,BLADES=12 };
typedef struct { float length,width,fold,rough; } Blade;
static const Blade blades[BLADES]={
 {.21f,.004f,.22f,.6f},{.31f,.008f,.70f,.35f},{.17f,.006f,.1f,.9f},{.28f,.003f,.49f,.45f},
 {.117f,.013f,.28f,.45f},{.078f,.009f,.72f,.73f},{.142f,.017f,.08f,.19f},{.094f,.012f,.48f,.86f},
 {.129f,.010f,.81f,.51f},{.102f,.016f,.23f,.68f},{.082f,.011f,.09f,.27f},{.138f,.014f,.53f,.34f}};
typedef struct {
 Mode rib,edgy;
 float age,step,peak,force,edge,broad,rim,tooth,pitch,grain,skin,drag,rub,give,grip,lets,fold;
} Touch;
typedef struct { Touch touch[TWIGS];float flex[BLADES],wake,veil,a,b,low;int next,last; } Tree;
static Tree trees[TREES];
static U sap;
static float leafSlow,leafQuick,leafVeil,leafCut,leafFloor;
static void leavesInit(U key){
 sap=(key^0x1ea75e5u)|1;
 leafSlow=pole(.7f);leafQuick=pole(2.2f);leafVeil=pole(2200);leafCut=pole(1750);leafFloor=pole(520);
 for(int i=0;i<TREES;i++)for(int k=0;k<TWIGS;k++)trees[i].touch[k].age=1;
}
// load: how hard the wind leans on it, 0 to 1.
static void brush(Tree *t,int grass,float load){
 Touch *v=0;
 for(int k=0;k<TWIGS&&!v;k++)if(t->touch[(t->next+k)%TWIGS].age>=1){t->next=(t->next+k+1)%TWIGS;v=t->touch+(t->next+TWIGS-1)%TWIGS;}
 if(!v)return;
 int id=grass?(int)(GRASS*rand1(&sap)):GRASS+(int)((BLADES-GRASS)*rand1(&sap));
 if(id==t->last)id=grass?(id+1)%GRASS:GRASS+(id-GRASS+1)%(BLADES-GRASS);
 t->last=id;
 Blade b=blades[id];
 float x=rand1(&sap),angle=rand1(&sap),speed=(grass?.45f:.3f)+.5f*load+.3f*rand1(&sap),bent=t->flex[id];
 float path=b.length*(.62f+.54f*x)*(1.16f-.32f*angle);
 *v=(Touch){0};
 v->step=speed/(sr*path);
 v->peak=.3f+.3f*x+.13f*b.fold;
 v->edge=.06f+.44f*b.fold+.24f*x+.24f*(1-angle);
 v->force=__builtin_sqrtf(load)*(.48f+.45f*load)*(.79f+.37f*angle)*(1.14f-.26f*x*x)*(1-.26f*bent);
 // Which side of it one sees.
 float along=.5f*rand1(&sap),across=rand1(&sap),face=1.2f-across,sum=along+across+face;
 v->broad=(.8f*along+.71f*across+1.18f*face)/sum;v->rim=(along+1.27f*across+.62f*face)/sum;
 v->pitch=(grass?.31f:1)*(170+440*b.rough)*speed/sr;
 v->grip=s((v->edge*load-.32f)*2.4f);
 v->give=pole(26+36*b.rough+9*speed);v->drag=pole((grass?.6f:1)*(850+780*b.rough+320*speed));
 v->fold=b.fold;v->lets=.64f+.2f*x+.08f*angle;
 tune(&v->rib,(grass?.6f:1)*.12f/b.length*(960+800*b.fold+320*x),900);
 tune(&v->edgy,(grass?.5f:.72f)*(2450+23/b.width)*(1+.22f*b.fold-.21f*x),2600);
 t->flex[id]=bent+.59f*load>1?1:bent+.59f*load;
}
// A tree in a wind between 0 and 1. Called every 64 samples.
static void sway(Tree *t,int grass,float wind){
 for(int i=0;i<BLADES;i++)t->flex[i]*=1-8*64/sr;
 float push=s((wind-.12f)*1.3f);
 if(rand1(&sap)*sr<64*(grass?34:80)*(.05f+push)){float x=rand1(&sap);brush(t,grass,(.1f+.4f*x*x)*(.35f+.65f*wind));}
}
static float rustle(Tree *t){
 float face=0,rim=0,stir=0;
 for(int k=0;k<TWIGS;k++){
  Touch *v=t->touch+k;
  if(v->age>=1)continue;
  float u=v->age,press=s(u/v->peak)*s((1-u)/(1-v->peak)),sweep=u+v->edge*(1-2*u),n=2*rand1(&sap)-1;
  v->tooth+=v->pitch*(.6f+sweep);
  if(v->tooth>=1){v->tooth-=1;v->grain=2*rand1(&sap)-1;}
  v->skin+=v->drag*(n-v->skin);v->rub+=v->give*(v->grain-v->rub);
  float weight=v->force*press*(.86f+.2f*v->rub),d=(u-v->lets)/(.16f+.09f*(1-v->fold)),stress=1-d*d;
  stress=v->force*(stress>0?stress*stress:0)*(.022f+.2f*v->grip);
  face+=v->broad*weight*v->skin*(1-.37f*sweep);stir+=weight*weight;
  rim+=v->rim*(ring(&v->rib,(.13f*weight+.34f*stress)*n)+ring(&v->edgy,(n-v->skin)*(.19f*stress+weight*(.095f+.19f*sweep))));
  v->age+=v->step;
 }
 t->wake+=(stir>t->wake?leafQuick:leafSlow)*(stir-t->wake);
 t->veil+=leafVeil*(2*rand1(&sap)-1-t->veil);
 float y=.3f*face+.7f*rim+1.5f*__builtin_sqrtf(t->wake)*t->veil;
 // Some way off, through the air and the other leaves.
 t->a+=leafCut*(y-t->a);t->b+=leafCut*(t->a-t->b);t->low+=leafFloor*(t->b-t->low);
 return t->b-t->low;
}
