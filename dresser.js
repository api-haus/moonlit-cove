// The layers of the picked piece, on its card: what lies on what, and the
// pattern or emblem, colours, part and place of the one being worked on.
//
// edit(list, key) puts a new list of layers on what is being changed.
function createDresser({edit}){
 let list=[],kind=0,at=-1,ink=0;
 const art=({stencil,colours})=>`<svg class="art" viewBox="0 0 24 24" aria-hidden="true">${stencils[stencil].art.map((path,i)=>{
  const [,wide,line]=/^(?:~([\d.]+) )?(.*)$/.exec(path);
  return `<path d="${line}" ${wide?`style="stroke:${colours[i]};stroke-width:${wide}"`:`style="fill:${colours[i]};stroke:none"`}/>`
 }).join('')}</svg>`;
 const change=(patch,key)=>edit(list.map((layer,i)=>i===at?{...layer,...patch}:layer),key);
 const inks=()=>stencils[list[at].stencil].art.length;
 const strip=make('div',{class:'tiles layers'}),editor=make('div',{class:'layer',hidden:true});
 const tool=(name,icon,onclick)=>make('button',{title:name,'aria-label':name,innerHTML:drawn(icon),onclick});
 function move(by){
  const next=[...list],[one]=next.splice(at,1);
  at=Math.max(0,Math.min(next.length,at+by));next.splice(at,0,one);
  edit(next)
 }
 const down=tool('Move it under','<path d="M12 5v14M6 13l6 6 6-6"/>',()=>move(-1)),up=tool('Move it over','<path d="M12 19V5M6 11l6-6 6 6"/>',()=>move(1));
 const again=tool('Copy this layer','<rect x="4" y="4" width="11" height="11" rx="3"/><path d="M9 19h7a4 4 0 0 0 4-4V8"/>',()=>{const next=[...list];next.splice(at+1,0,list[at]);at++;edit(next)});
 const bin=tool('Remove this layer','<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',()=>{const next=list.filter((_,i)=>i!==at);at=Math.min(at,next.length-1);edit(next)});
 // Stencils, by how many colours they take.
 const groups=['One colour','Two colours','Three colours'].map((title,n)=>{
  const tiles=make('div',{class:'tiles stencils'},...stencils.flatMap(({name,art:paths},stencil)=>{
   if(paths.length!==n+1)return [];
   const b=make('button',{title:name,'aria-label':name,onclick:()=>{ink=Math.min(ink,n);change({stencil},'stencil')}});
   b.stencil=stencil;return [b]
  }));
  return [make('h3',{},title),tiles]
 });
 const wells=make('div',{class:'chips wells',role:'radiogroup','aria-label':'Which colour'},...[0,1,2].map(i=>make('button',{role:'radio','aria-label':'Colour '+(i+1),onclick(){ink=i;draw()}})));
 const paint=(hex,key)=>change({colours:list[at].colours.map((c,i)=>i===ink?hex:c)},key);
 const any=make('input',{type:'color','aria-label':'Any colour',oninput:e=>paint(e.target.value,'ink')});
 const dots=make('div',{class:'tiles dots'},...swatches.map(hex=>make('button',{title:hex,'aria-label':'Ink '+hex,style:'--dot:'+hex,onclick:()=>paint(hex)})),any);
 const finish=createChips({id:'layer-finish',name:'Finish',value:0,options:[['0','In the material','Colours the material itself'],['1','Sticker','Stuck on top']],change:v=>change({stuck:+v})});
 const spread=createChips({id:'layer-spread',name:'How many',value:0,options:[['0','Just one','Just one'],['1','All round','All round']],change:v=>change({spread:+v})});
 const parts=make('div');
 const percent=v=>Math.round(v)+'%',bars={};
 const bar=(field,by,options)=>(bars[field]={by,...createBar({id:'layer-'+field,value:options.min,change:v=>change({[field]:v/by},'layer-'+field),...options})}).row;
 editor.append(make('div',{class:'group'},down,up,again,bin),...groups.flat(),make('h3',{},'Its colours'),wells,dots,finish.row,parts,spread.row,
  bar('size',100,{name:'Scale',min:0,max:100,show:percent,home:50}),
  bar('turn',1,{name:'Turn',min:-180,max:180,step:5,show:v=>v+'°',home:0}),
  bar('across',100,{name:'Across',min:-100,max:100,show:percent,home:0}),
  bar('up',100,{name:'Up',min:-100,max:100,show:percent,home:0}));
 const add=make('button',{title:'Add a layer','aria-label':'Add a layer',innerHTML:drawn('<path d="M12 5v14M5 12h14"/>'),onclick(){
  at=list.length;ink=0;
  const last=list.at(-1);
  edit([...list,{...plainLayer,stencil:firstEmblem,stuck:1,colours:last?.colours??plainLayer.colours}])
 }});
 let shownKind=-1;
 function draw(){
  strip.replaceChildren(...list.map((layer,i)=>make('button',{title:stencils[layer.stencil].name,'aria-label':'Layer '+(i+1)+': '+stencils[layer.stencil].name,'aria-pressed':String(i===at),innerHTML:art(layer),onclick(){at=i===at?-1:i;ink=0;draw()}})),...(list.length<mostLayers?[add]:[]));
  const layer=list[at];
  editor.hidden=!layer;
  if(!layer)return;
  down.disabled=at===0;up.disabled=at===list.length-1;again.disabled=list.length>=mostLayers;
  for(const [,tiles] of groups)for(const b of tiles.children){b.innerHTML=art({...layer,stencil:b.stencil});b.setAttribute('aria-pressed',String(b.stencil===layer.stencil))}
  [...wells.children].forEach((b,i)=>{b.hidden=i>=inks();b.style.setProperty('--dot',layer.colours[i]);b.setAttribute('aria-checked',String(i===ink))});
  any.value=layer.colours[ink];
  finish.set(layer.stuck);spread.set(layer.spread);spread.row.hidden=layer.stencil<firstEmblem;
  if(shownKind!==kind){
   shownKind=kind;
   const chips=kind in partsOf&&createChips({id:'layer-part',name:'Which part',value:layer.part,options:[['0','All of it','All of it'],['1','Body','Body'],...partsOf[kind].map((part,i)=>[2+i,part,part])],change:v=>change({part:+v})});
   parts.replaceChildren(...chips?[chips.row]:[]);parts.set=chips?.set
  }
  parts.set?.(layer.part);
  for(const [field,{by,set}] of Object.entries(bars))set(Math.round(layer[field]*by))
 }
 return {
  row:[strip,editor],
  // Another piece was picked, or this one changed.
  show(piece,fresh){
   if(fresh){at=-1;ink=0}
   const next=layersOf(piece);
   if(next===list&&piece.kind===kind&&!fresh)return;
   list=next;kind=piece.kind;at=Math.min(at,list.length-1);
   draw()
  }
 }
}
