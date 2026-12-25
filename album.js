// Yours: pieces somebody has changed by hand, newest first, each with the
// picture taken of it, so any of them can come back.
//
// shelf: {get(key), set(key, value)}, put(piece) answers whether it fitted.
const mostKept=120;
function createAlbum({controls,shelf,put,tell}){
 const grid=make('div',{class:'shelf album'}),tab=document.querySelector('#rail [data-topic=Yours]');
 let kept=shelf.get('touched')??[];
 // One let go stays in its place, so it can be kept after all, until the next.
 const save=()=>shelf.set('touched',kept.filter(one=>!one.gone));
 function cell(one){
  const {piece,picture}=one,name=nameOf(whole(piece));
  const back=make('button',{title:name,'aria-label':'Put back '+name,onclick(){tell(put(piece)?'Back in the bowl.':'The bowl is full. Scoop a few out first.')}},
   picture?make('img',{src:picture,alt:''}):make('i',{class:'face',style:'--kind:'+piece.kind}),make('span',{},name));
  const bin=make('button',{class:'let'});
  const mark=()=>{
   back.disabled=!!one.gone;
   bin.innerHTML=drawn(one.gone?'<path d="M9 7 4 12l5 5M4 12h10a5 5 0 0 1 0 10"/>':'<path d="M6 6l12 12M18 6 6 18"/>');
   bin.ariaLabel=bin.title=one.gone?'Keep it':'Let it go'
  };
  bin.onclick=()=>{one.gone=!one.gone;mark();save()};mark();
  return make('div',{},back,bin)
 }
 function draw(){tab.hidden=!kept.length;grid.replaceChildren(...kept.map(cell))}
 controls.section('Yours').append(grid);
 draw();
 return {
  keep(piece,picture){
   const same=essence(piece);
   kept=[{piece,picture},...kept.filter(one=>!one.gone&&essence(whole(one.piece))!==same)].slice(0,mostKept);
   save();draw()
  }
 }
}
