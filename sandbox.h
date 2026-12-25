// Hands in the bowl. Pieces arrive, leave and change while it plays. The page
// names pieces by its own ids and mirrors the order kept here: an arrival goes
// last, and the last piece takes the place of one that leaves. Sizes are
// natural ones, before the stretch that suits them to the water.
int beadLimit(void){return PIECES;}
static void settle(void){
 stretch=crowding(halfX,halfY);
 packedTarget=s((beadCount-22)/36.f);
}
// One round drop of air as a piece breaks the surface.
static void plop(int i,float lift){
 FloatPose *p=poses+i;
 if(!wet)return;
 detach(screenPan(p->x,p->y),(1.3f+7*radius(i))*lift,1.1f,.12f,0);
 foam+=.12f;p->wake=1;
}
// How far a dealt bowl grows to fill the water. Saved along with its pieces.
float bowlCrowd(void){return crowd;}
void setCrowd(float share){crowd=share;settle();}
void bowlGirth(float scale){girth=bounded(scale,.3f,3);settle();}
// charge: 0 none, 1 flips by itself, 2 and 3 hold one pole.
void beadShape(int i,int material,float r,float weight,float bounce,int charge,int still){
 if(i<0||i>=beadCount)return;
 Timber *b=wood+i;
 b->material=material<0||material>=MATERIAL_COUNT?MAPLE:material;
 given[i]=bounded(r,.02f,.48f);
 b->weight=bounded(weight,.1f,10);
 b->bounce=bounce<0?materials[b->material].bounce:bounded(bounce,0,1);
 if(charge!=b->charge){
  if(charge&&!b->charge)magnetise(b);
  b->charge=charge;
  b->polarity=charge==0?0:charge==3?-1:1;
  b->flipAt=t+1.4+4*rand1(&b->fieldSeed);
 }
 if(still&&!b->still){b->homeX=poses[i].x;b->homeY=poses[i].y;}
 b->still=still;
 settle();
 carve(i);voice(i);
 if(still)b->mass*=40;
}
int beadAdd(float x,float y,int material,float r,float weight,float bounce,int charge,int still){
 if(beadCount>=PIECES)return -1;
 static const Timber fresh;
 static const Patch calm;
 int i=beadCount++;
 wood[i]=fresh;patches[i]=calm;rang[i]=-1;aimed[i]=lift[i]=wake[i]=shear[i]=0;
 Timber *b=wood+i;
 for(int k=0;k<3;k++)b->draw[k]=poolRand();
 b->lowered=b->pitchTarget=1;b->last=-1;
 b->fieldSeed=(U)(poolRand()*4e9f)|1;
 patches[i].remaining=.1f+.9f*waterRand();
 poses[i]=(FloatPose){x,y,.02f,6*poolRand(),1};
 float nx,ny;
 if(past(x,y,&nx,&ny)>.047f)b->out=2;
 beadShape(i,material,r,weight,bounce,charge,still);
 poses[i].r=.3f*radius(i);
 plop(i,1);
 return i;
}
// A piece that has gone out of view for good, or -1.
int beadAway(void){
 for(int i=0;i<beadCount;i++){
  FloatPose *p=poses+i;
  if(i!=grabbed&&wood[i].out&&(absf(p->x)>1.5f*halfX+2*p->r||absf(p->y)>1.5f*halfY+2*p->r))return i;
 }
 return -1;
}
void beadDrop(int i){
 if(i<0||i>=beadCount)return;
 if(!wood[i].out)plop(i,.55f);
 int last=--beadCount;
 for(int k=0;k<MOUTHS;k++)mouths[k].who=mouths[k].who==i?-1:mouths[k].who==last?i:mouths[k].who;
 for(int k=0;k<FEATS;k++)feats[k].who=feats[k].who==i?-1:feats[k].who==last?i:feats[k].who;
 poses[i]=poses[last];wood[i]=wood[last];patches[i]=patches[last];
 given[i]=given[last];climb[i]=climb[last];aimed[i]=aimed[last];rang[i]=rang[last];lift[i]=lift[last];wake[i]=wake[last];shear[i]=shear[last];
 for(int k=0;k<PIECES;k++)magneticLatch[k][0]=magneticLatch[k][1]=0;
 hand=grabbed=grabbed==i?-1:grabbed==last?i:grabbed;
 settle();
}
// Tip everything out and fill the bowl again. Radii swell from nothing.
void restock(U key){
 for(int i=0;i<beadCount;i++){
  Timber *b=wood+i;
  b->polarity=b->charge=b->still=b->out=b->called=b->keen=0;b->dx=b->dy=b->spin=b->run=0;
  lift[i]=wake[i]=shear[i]=aimed[i]=0;
 }
 grabbed=-1;
 populate(key);
 bounds(halfX,halfY);
 for(int i=0;i<beadCount;i++){
  poses[i].r*=.3f;
  if(i%9==0)plop(i,.8f+.05f*(i%7));
 }
}
// Something flew into it, and gulp is 1 when a slime swallows that. Below zero
// it is only wind.
void beadNudge(int i,float x,float y,int gulp){
 if(i<0||i>=beadCount)return;
 Timber *b=wood+i;
 if(!b->still&&i!=grabbed){b->dx+=x/b->mass;b->dy+=y/b->mass;}
 if(gulp>0)say(i,NUM,.24f);
 else if(!gulp)knock(i,.12f+.9f*__builtin_sqrtf(x*x+y*y),0,0,0);
}
// Something alive runs, at x and y a second, and is told so again and again. way
// is 1 when it will out over the rim, and -1 when it wants back in.
void beadDash(int i,float x,float y,int way){
 if(i<0||i>=beadCount)return;
 Timber *b=wood+i;
 b->runX=x;b->runY=y;b->run=.15f;b->keen=way;
}
void shakeBowl(float force){
 for(int i=0;i<beadCount;i++){
  wood[i].dx+=force*(2*poolRand()-1);wood[i].dy+=force*(2*poolRand()-1);
  wood[i].spin+=2*force*(2*poolRand()-1);
 }
 rough=1;foam+=.4f*force;swirl+=.5f*force*(2*poolRand()-1);
}
// What the page needs to know about a piece it did not place itself.
float *beadSpec(int i){
 static float spec[6];
 const Timber *b=wood+i;
 spec[0]=b->material;spec[1]=given[i];spec[2]=b->weight;
 spec[3]=b->bounce;spec[4]=b->charge;spec[5]=b->still;
 return spec;
}
