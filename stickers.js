// The drawer of stickers: found by name or label, given other names and labels,
// and stuck onto whatever lies under the pointer, just where it is let go.
//
// A sticker: {key, stencil, colours, size, name, labels}. Those that come with
// the cove go by the emblem's name, whatever people call them.
const stickerLabels=[
 ['love','Heart,Open hand,Infinity,Transgender symbol,Linked rings,Dove'],
 ['sky','Star,Crescent,Cloud,Bolt,Sun,Planet,Rainbow,Rocket,Shooting star,Sun and moon,Snowflake,Kite'],
 ['animals','Paw,Cat,Butterfly,Fish,Bear,Turtle,Dove,Shell,Feather'],
 ['plants','Flower,Leaf,Mushroom,Smiling daisy,Marigold,Wheat,Tree,Sprout,Lotus'],
 ['treats','Cherries,Strawberry,Ice cream,Cupcake,Doughnut,Apple,Cup'],
 ['cosy','Candle,Paper lantern,Campfire,House,Open book,Cup,Ghost,Bow'],
 ['water','Drop,Fish,Wave,Shell,Turtle'],
 ['people','Wheelchair,Open hand,Speech bubble,Crown,Transgender symbol,Tune,Drum']
].map(([label,names])=>[label,names.split(',')]);
// Palettes whose first colour shows on the dark of the drawer.
const clearPalettes=palettes.filter(([c])=>[1,3,5].reduce((sum,at,i)=>sum+[.21,.72,.07][i]*parseInt(c.slice(at,at+2),16),0)>105);
const labelsFrom=text=>[...new Set(text.split(',').map(v=>v.trim().toLowerCase()).filter(Boolean))];
// Those that have every word asked for, in a name they go or went by or a label.
function stickersFor(list,text,label){
 const words=text.toLowerCase().split(/\s+/).filter(Boolean);
 return list.filter(s=>{
  const all=[s.name,stencils[s.stencil].name,stencils[s.stencil].fond,...s.labels].join(' ').toLowerCase();
  return (!label||s.labels.includes(label))&&words.every(w=>all.includes(w))
 })
}
// The turn that stands a sticker upright to the eye. seat is where it sits, and
// above and below are two spots over and under it on the screen.
function uprightTurn(seat,above,below){
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const x=cross(Math.abs(seat[1])<.85?[0,1,0]:[0,0,1],seat),y=cross(seat,x),way=above.map((v,i)=>v-below[i]);
 return Math.atan2(-dot(way,x),dot(way,y))*180/Math.PI
}
const seatOf=(across,up)=>{const a=across*Math.PI,b=up*Math.PI/2;return [Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)]};
// start(event) begins a press that this tool gets, hold(on) makes it the tool.
function createStickers({host,shelf,toys,water,tell,start,hold}){
 const book={named:{},own:[],...shelf.get('stickers')};
 const keep=()=>{shelf.set('stickers',book);keepsake.set('stickers',book)};
 const all=()=>[...book.own,...emblems.map(({name},i)=>({key:name,stencil:firstEmblem+i,colours:clearPalettes[i*2%clearPalettes.length],size:.36,name,labels:stickerLabels.filter(([,names])=>names.includes(name)).map(([label])=>label),...book.named[name]}))];
 let held=null,label='',carried=null,at=[0,0],aim=null,run=0,size=1,turn=0;
 const icon=(name,path,onclick,set)=>make('button',{title:name,'aria-label':name,innerHTML:drawn(path),onclick,...set});
 const search=make('input',{type:'text',class:'field',placeholder:'Search stickers','aria-label':'Search stickers',spellcheck:'false',enterkeyhint:'search',oninput:()=>fill()});
 const chips=make('div',{class:'labels',role:'group','aria-label':'Labels'}),finding=make('div',{class:'line'},search,chips);
 const named=make('input',{type:'text',class:'field',maxlength:40,'aria-label':'Sticker name',spellcheck:'false',oninput:()=>change({name:named.value.trim()||stencils[held.stencil].name})});
 const labelled=make('input',{type:'text',class:'field',maxlength:120,placeholder:'Labels, with commas','aria-label':'Sticker labels',spellcheck:'false',oninput:()=>change({labels:labelsFrom(labelled.value)})});
 const bin=icon('Throw this sticker away','<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',()=>{book.own=book.own.filter(s=>s.key!==held.key);keep();hold(false)});
 const editing=make('div',{class:'line',hidden:true},named,labelled,bin,icon('Done','<path d="m5 13 4 4L19 7"/>',()=>hold(false)));
 const grid=make('div',{class:'sheet'}),ghost=make('div',{id:'ghost','aria-hidden':'true',hidden:true});
 const drawer=make('div',{class:'kit stickers',role:'group','aria-label':'Stickers'},finding,editing,grid);
 host.append(ghost);
 function change(patch){
  held={...held,...patch};
  if(held.key in book.named||emblemNames.includes(held.key))book.named[held.key]={name:held.name,labels:held.labels};
  else book.own=book.own.map(s=>s.key===held.key?held:s);
  keep();
  const face=[...grid.children].find(b=>b.sticker?.key===held.key);
  if(face){face.sticker=held;face.title=face.ariaLabel=face.lastChild.textContent=held.name}
 }
 function cell(s){
  const b=make('button',{title:s.name,'aria-label':s.name,'aria-pressed':String(s.key===held?.key),innerHTML:layerArt(s)},make('span',{},s.name));
  // Tap to keep it at hand, or pull it straight onto something.
  let from=null,pulled=false;
  b.sticker=s;
  b.onpointerdown=e=>{if(!e.button&&e.isPrimary){from=[e.clientX,e.clientY];pulled=false;b.setPointerCapture(e.pointerId)}};
  b.onpointermove=e=>{
   if(!from||from[1]-e.clientY<22&&e.clientY>drawer.getBoundingClientRect().top)return;
   from=null;pulled=true;carried=b.sticker;start(e)
  };
  b.onpointerup=b.onpointercancel=()=>{from=null};
  b.onclick=()=>{if(pulled){pulled=false;return}hold(held?.key!==b.sticker.key&&b.sticker)};
  return b
 }
 function fill(){
  const list=all(),labels=[...new Set(list.flatMap(s=>s.labels))],found=stickersFor(list,search.value,label);
  if(!labels.includes(label))label='';
  chips.replaceChildren(...labels.map(name=>make('button',{'aria-pressed':String(name===label),onclick(){label=name===label?'':name;fill()}},name)));
  grid.replaceChildren(...found.length?found.map(cell):[make('p',{},'No sticker goes by that.')]);
  grid.scrollLeft=0
 }
 // ---- On the way to its place
 const over=()=>at[1]>document.querySelector('#tray').getBoundingClientRect().top;
 const look=()=>Promise.race([water.spot(...at),new Promise(done=>setTimeout(done,3000,null))]);
 const layer=()=>({...plainLayer,stencil:carried.stencil,colours:[...carried.colours],stuck:1,size:Math.max(0,Math.min(1,(.16+carried.size)*size-.16)),
  turn:((Math.round(aim.turn+turn)+540)%360)-180,part:aim.part,across:aim.across,up:aim.up});
 function point({event}){at=[event.clientX,event.clientY];ghost.style.transform=`translate(${at[0]}px,${at[1]}px)`}
 function lay(){
  const full=aim&&layersOf(toys.get(aim.id)).length>=mostLayers;
  toys.try(aim&&!full?aim.id:null,p=>({layers:[...layersOf(p),layer()]}));
  ghost.classList.toggle('on',!!aim&&!full)
 }
 function stop(){run++;toys.try(null);ghost.hidden=true;carried=null}
 // Rolled while it is carried, the wheel sizes it, and with shift turns it.
 document.addEventListener('wheel',e=>{
  if(!carried||ghost.hidden)return;
  e.preventDefault();e.stopImmediatePropagation();
  const by=e.deltaY||e.deltaX;
  if(e.shiftKey)turn-=by*.1;else size=Math.max(.45,Math.min(2.6,size*Math.exp(-by*.0012)))
 },{passive:false,capture:true});
 const tool={
  down(to){
   carried??=held;size=1;turn=0;aim=null;point(to);
   ghost.innerHTML=layerArt(carried);ghost.className='';ghost.hidden=false;
   const mine=++run;
   (async()=>{
    while(run===mine){
     const seen=over()?null:await look();
     if(run===mine){aim=seen&&toys.get(seen.id)?seen:null;lay()}
     await new Promise(requestAnimationFrame)
    }
   })()
  },
  move:point,
  async up(to){
   point(to);
   const mine=++run,away=over(),seen=away?null:await look();
   if(run!==mine)return;
   aim=seen&&toys.get(seen.id)?seen:null;
   if(aim){
    const p=toys.get(aim.id),own=layersOf(p);
    if(own.length>=mostLayers)tell('That is all it can hold. Take one off on its card.');
    else toys.change([aim.id],{layers:[...own,layer()]})
   }else if(!away)tell('Let go over something to stick it there.');
   stop()
  },
  stop
 };
 fill();
 keepsake.get('stickers').then(kept=>{if(kept&&!shelf.get('stickers')){Object.assign(book,kept);shelf.set('stickers',book);fill()}});
 return {drawer,tool,
  get at(){return held},
  // The one at hand, or none.
  held(s){
   held=s||null;finding.hidden=!!held;editing.hidden=!held;
   if(held){named.value=held.name;labelled.value=held.labels.join(', ');bin.hidden=emblemNames.includes(held.key);tell('Tap where it should stick.')}
   fill()
  },
  // From the card of a piece into the drawer.
  add({stencil,colours,size}){
   const {name}=stencils[stencil];
   book.own=[{key:'own '+Date.now(),stencil,colours,size,name,labels:['mine']},...book.own];
   keep();fill();tell(name+' is in the sticker drawer.')
  }
 }
}
