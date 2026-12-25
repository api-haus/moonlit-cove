// A 67 bird that has come all the way out may decide to ascend: a cut-in as
// before a great blow, and then it comes apart into dust, which stays in the
// sky. In radii and seconds from the start:
//   0    lines rush at it, a band with its eyes slides in, the words land
//   3.6  the band leaves
//   4    it rises with open wings and turns to dust, from its feet up
//   13   it is gone
const cutIn=3.6,ascendsAt=4,ascended=13;
const dustOf=seconds=>Math.max(0,Math.min(1,(seconds-ascendsAt-1)/(ascended-ascendsAt-1)));
const ease1=t=>1-(1-Math.max(0,Math.min(1,t)))**4;
// Where the band with its eyes lies, in shares of the screen, from the top.
const bandAt=t=>({from:-1.15*(1-ease1((t-.25)/.45))+1.15*(1-ease1(1-(t-cutIn+.45)/.45)),mid:.33,tall:.34,lean:.07});
// ready(): whether all of it is out as far as one gets. left(piece): one is gone.
function createAscent({host,toys,water,ready,left}){
 const lines=make('canvas'),name=make('b',{}),cut=make('div',{id:'ascent',hidden:true,role:'status'},lines,make('p',{},make('em',{},'Attention!'),make('span',{},'67 Bird ',name),make('span',{},'has decided to be ascending!')));
 host.append(cut);
 const to=lines.getContext('2d');
 let now=null,waited=0,asked=false,last=0;
 function begin(piece){
  now={id:piece.id,piece,from:performance.now(),seed:piece.look};
  name.textContent=piece.name||titleOf(piece)||'Pip';
  document.body.classList.add('ascending');cut.hidden=false;cut.classList.remove('off');lines.width=Math.round(innerWidth*.75);lines.height=Math.round(innerHeight*.75)
 }
 function draw(t){
  const at=water.locate(now.id),w=lines.width,h=lines.height,out=ease1((t-cutIn+.35)/.35),come=ease1(t/.4)*(1-out);
  to.clearRect(0,0,w,h);
  if(!at||t>cutIn)return;
  const [cx,cy]=[at[0]*w/innerWidth,at[1]*h/innerHeight],far=Math.hypot(w,h),beat=Math.floor(t*9),roll=rolls(beat+now.seed,71);
  // Ink runs in from the edges, on every seventh picture or so, as drawn.
  const shade=to.createRadialGradient(cx,cy,.16*h,cx,cy,.8*far);
  shade.addColorStop(0,'#0a061800');shade.addColorStop(.45,'#0a0618a0');shade.addColorStop(1,'#0a0618f2');
  to.globalAlpha=come;to.fillStyle=shade;to.fillRect(0,0,w,h);
  for(let k=0;k<110;k++){
   const a=6.2832*(k+roll())/110,near=(.3+.5*roll())*h,wide=.004+.012*roll();
   to.fillStyle=k%11?'#fff4dc':`hsl(${k*31%360} 95% 68%)`;to.globalAlpha=come*(.16+.4*roll());
   to.beginPath();to.moveTo(cx+near*Math.cos(a),cy+near*Math.sin(a));
   for(const side of [-wide,wide])to.lineTo(cx+far*Math.cos(a+side),cy+far*Math.sin(a+side));
   to.fill()
  }
  // Nothing is drawn over the band. See cutin.
  const {from,mid,tall,lean}=bandAt(t);
  to.globalAlpha=1;to.globalCompositeOperation='destination-out';to.beginPath();
  for(const [x,y] of [[0,mid-tall/2+lean],[1,mid-tall/2-lean],[1,mid+tall/2-lean],[0,mid+tall/2+lean]])to.lineTo((from+x)*w,y*h);
  to.fill();to.globalCompositeOperation='source-over'
 }
 const hide=()=>{cut.hidden=true;document.body.classList.remove('ascending')};
 return {
  // Before the picture: which one, and how long since it decided.
  get state(){return now&&{id:now.id,since:(performance.now()-now.from)/1000}},
  // After it, while the canvas still holds it.
  follow(){
   const clock=performance.now(),dt=Math.min(.1,(clock-last)/1000);last=clock;
   if(now){
    const t=(clock-now.from)/1000;
    if(!toys.get(now.id)&&t<ascended){hide();now=null;return}
    if(!cut.hidden){draw(t);if(t>cutIn-.4)cut.classList.add('off');if(t>cutIn+.2)hide()}
    if(t>ascended){left(now.piece);now=null}
    return
   }
   if(!ready()){waited=0;asked=false;return}
   if(asked||(waited+=dt)<2.5)return;
   // Asked once each time it is out this far. Loved ones stay.
   asked=true;
   const birds=toys.all().map(toys.get).filter(p=>p.kind===birdKind&&!p.loved&&Math.random()<.6);
   if(birds.length)begin(birds[Math.floor(Math.random()*birds.length)])
  },
  begin
 }
}
