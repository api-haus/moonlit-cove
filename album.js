// Yours: pieces somebody has changed by hand, newest first, each with the
// picture taken of it, so any of them can come back. Loved ones come first, and
// as many as there are.
//
// shelf: {get(key), set(key, value)}, put(piece) answers whether it fitted.
const mostKept=120;
function createAlbum({controls,shelf,put,tell}){
 const grid=make('div',{class:'shelf album'}),dear=make('div',{class:'shelf album'}),title=make('h3',{class:'dear'},'Loved ones'),rest=make('h3',{},'Changed by you'),tab=document.querySelector('#rail [data-topic=Yours]');
 let kept=shelf.get('touched')??[];
 // One let go stays in its place, so it can be kept after all, until the next.
 const save=()=>shelf.set('touched',kept.filter(one=>!one.gone));
 function cell(one){
  const {piece,picture}=one,name=nameOf(whole(piece));
  const back=make('button',{title:name,'aria-label':'Put back '+name,onclick(){tell(put(piece)?'Back in the bowl.':'The bowl is full. Scoop a few out first.')}},
   picture?make('img',{src:picture,alt:''}):make('i',{class:'face',style:'--kind:'+faceAt(coated1(piece.mix)&&piece.kind===sweetBody?piece.mix.kind:piece.kind)}),make('span',{},name));
  const bin=make('button',{class:'let'});
  const mark=()=>{
   back.disabled=!!one.gone;
   bin.innerHTML=drawn(one.gone?'<path d="M9 7 4 12l5 5M4 12h10a5 5 0 0 1 0 10"/>':'<path d="M6 6l12 12M18 6 6 18"/>');
   bin.ariaLabel=bin.title=one.gone?'Keep it':'Let it go'
  };
  bin.onclick=()=>{one.gone=!one.gone;mark();save()};mark();
  return make('div',{},back,bin)
 }
 function draw(){
  const [loved,others]=[1,0].map(is=>kept.filter(one=>+!!one.piece.loved===is).map(cell));
  tab.hidden=!kept.length;title.hidden=dear.hidden=!loved.length;rest.hidden=!loved.length||!others.length;
  dear.replaceChildren(...loved);grid.replaceChildren(...others)
 }
 controls.section('Yours').append(title,dear,rest,grid);
 draw();
 return {
  keep(piece,picture){
   // A loved one is a single piece, however it changes.
   const plain=p=>essence({...whole(p),loved:0}),same=plain(piece);let room=mostKept;
   kept=[{piece,picture},...kept.filter(one=>!one.gone&&plain(one.piece)!==same&&!(piece.loved&&one.piece.loved===piece.loved))]
    .filter(one=>one.piece.loved||room-->0);
   save();draw()
  }
 }
}
