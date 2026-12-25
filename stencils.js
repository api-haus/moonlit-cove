// What can be laid over any piece, one layer on another: patterns that run
// through all of it, and emblems. Each takes one, two or three colours.
//
// A layer: {stencil, colours, part, stuck, spread, size, turn, across, up}.
//  part    0 all of it, 1 its body, 2 and 3 its other parts (see partsOf)
//  stuck   0 it colours the material itself, 1 it is a sticker on top
//  spread  emblems only: 0 one of them, 1 all round
//
// Pictures are drawn in a box of 24, one path per colour, each over the last.
// '~w' before a path strokes it that wide instead of filling it.
const patterns=[
 {name:'All of it',art:['M3 3h18v18H3Z']},
 {name:'Dipped',art:['M3 11c3 2 6-2 9 0s6 2 9 0v10H3Z']},
 {name:'Stripes',art:['M3 4h18v3H3ZM3 10.500h18v3H3ZM3 17h18v3H3Z']},
 {name:'Dots',art:['M9 7a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0ZM20 7a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0ZM14.500 13a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0ZM9 19a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0ZM20 19a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0Z']},
 {name:'Checks',art:['M3 3h6v6H3ZM15 3h6v6h-6ZM9 9h6v6H9ZM3 15h6v6H3ZM15 15h6v6h-6Z']},
 {name:'Patches',art:['M3 3h8c1 4-3 4-3 7s-3 3-5 2ZM14 7c3-3 7-1 7 3s-3 4-5 3-4-4-2-6ZM8 15c4-2 7 1 6 6H6c-1-2 0-5 2-6Z']},
 {name:'Veins',art:['~1.6 M3 7c5 0 5 5 9 4s5-6 9-6M8 9c1 5-2 6-2 12M13 11c4 2 4 6 8 7']},
 {name:'Dripping',art:['M3 3h18v9c-1 3-3 3-3 0-1-3-3-2-3 1v5c-1 3-3 3-3 0v-6c-1-2-3-2-3 0v3c-1 3-3 3-3 0v-3c-1-2-2-1-3 1Z']},
 {name:'Fade',art:['M3 3h18v18H3Z','M3 13c4 3 6-3 10 0s5 1 8 0v8H3Z']},
 {name:'Swirl',art:['M3 3h18v18H3Z','~2.6 M12 12c1-3 5-1 4 2-2 5-10 3-9-3C8 4 18 4 20 11']},
 {name:'Rings',art:['M3 3h18v18H3Z','~2.4 M12 4a8 8 0 1 0 .01 0M12 9a3 3 0 1 0 .01 0']},
 {name:'Leopard',art:['M7 5a2 2 0 1 0 .01 0M16 6a2 2 0 1 0 .01 0M11 14a2 2 0 1 0 .01 0M18 16a2 2 0 1 0 .01 0','~1.7 M4 8c-1-4 4-6 6-3M14 10c5 2 7-4 3-6M8 17c1 4 7 3 6-1M20 14c3 3 0 7-3 6']},
 {name:'Zigzag',art:['M3 3h18v18H3Z','~2.6 M2 9l4-4 4 4 4-4 4 4 4-4M2 18l4-4 4 4 4-4 4 4 4-4']},
 {name:'Bands',art:['M3 3h18v6H3Z','M3 9h18v6H3Z','M3 15h18v6H3Z']},
 {name:'Camouflage',art:['M3 3h18v18H3Z','M3 5c5-2 9 1 7 5s-5 2-7 3ZM21 13c-5-1-8 2-7 8h7Z','M13 3c-1 4 3 6 8 5V3ZM3 16c4-2 7 1 5 5H3Z']},
 {name:'Confetti',art:['M4 5l3-1 1 2-3 1ZM15 11l3 1-1 2-3-1ZM8 18l3-1 1 2-3 1Z','M13 4l2 2-2 2-2-2ZM5 11l2 2-2 2-2-2ZM18 17l2 2-2 2-2-2Z','M19 5l2 1-1 3-2-1ZM10 10l2 1-1 3-2-1ZM4 18l2 1-1 2-2-1Z']}
];
const emblems=[
 {name:'Heart',fond:'hearts',art:['M12 20C5 15 3 12 3 8.500a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1C21 12 19 15 12 20Z']},
 {name:'Star',fond:'stars',art:['M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8Z']},
 {name:'Crescent',fond:'the moon',art:['M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500Z']},
 {name:'Cloud',fond:'clouds',art:['M7 19a4 4 0 0 1-.6-8A5.500 5.500 0 0 1 17 9.500 4.800 4.800 0 0 1 17 19Z']},
 {name:'Bolt',fond:'lightning',art:['M14 3 5 13.500h5.500L9 21l10-11.500h-6Z']},
 {name:'Paw',fond:'paws',art:['M12 12c3 0 6 4 5 6.500s-3 1.500-5 1.500-4 1-5-1.500S9 12 12 12ZM7.300 11.500a1.900 2.500 0 1 1-3.800 0 1.900 2.500 0 0 1 3.800 0ZM11.300 7a1.900 2.600 0 1 1-3.800 0 1.900 2.600 0 0 1 3.800 0ZM16.500 7a1.900 2.600 0 1 1-3.800 0 1.900 2.600 0 0 1 3.800 0ZM20.500 11.500a1.900 2.500 0 1 1-3.800 0 1.900 2.500 0 0 1 3.800 0Z']},
 {name:'Tune',fond:'music',art:['M9 5l11-2v13a3 2.500 0 1 1-2-2.400V8l-7 1.300V18a3 2.500 0 1 1-2-2.400Z']},
 {name:'Drop',fond:'raindrops',art:['M12 3c4 5 6.500 8 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 11 8 8 12 3Z']},
 {name:'Cat',fond:'cats',art:['M5 4l4 3.500h6L19 4c1.500 4 2 6 2 8.500 0 4.500-4 7.500-9 7.500s-9-3-9-7.500C3 10 3.500 8 5 4Z']},
 {name:'Flower',fond:'flowers',art:['M12 12C6 9 7 3 12 3s6 6 0 9c3-6 9-5 9 0s-6 6-9 0c6 3 5 9 0 9s-6-6 0-9c-3 6-9 5-9 0s6-6 9 0Z','M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z']},
 {name:'Cherries',fond:'cherries',art:['M11 17a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM21 16a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z','~1.7 M7 13c1-5 4-8 9-9M17 12c0-4-1-6-1-8M16 4c2-1 4 0 5 1.500-2 1-4 .5-5-1.500']},
 {name:'Sun',fond:'sunshine',art:['M12 2l2 4 4-1.500-.5 4.500 4.500 1-3.500 3 2.500 3.500-4.500.5.500 4.500-4-2-3 3.500-1.500-4.300L4 20l1.500-4.300L2 13l4-2-1.500-4.500 4.500.5Z','M17 12.500a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z']},
 {name:'Planet',fond:'planets',art:['M18.500 12a6.500 6.500 0 1 1-13 0 6.500 6.500 0 0 1 13 0Z','~1.700 M6 14c-3 2-4 3.500-3.500 4.300C4 20 21 9.500 21.500 6.500 21.700 5.300 19.500 5.500 17 6.500']},
 {name:'Leaf',fond:'leaves',art:['M4 20C3 9 9 3 21 3c0 12-6 18-17 17Z','~1.400 M4 20 16 8M8.500 15.500V10M8.500 15.500H14M12 12V7.500M12 12h4.500']},
 {name:'Bow',fond:'bows',art:['M12 12C8 6 3 5 3 7v10c0 2 5 1 9-5 4 6 9 7 9 5V7c0-2-5-1-9 5Z','M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z']},
 {name:'Butterfly',fond:'butterflies',art:['M12 12C10 5 3 3 3 7c0 3 2 5 5 5.500C5 13 4 15 5 18c2 3 6 1 7-5 1 6 5 8 7 5 1-3 0-5-3-5.500 3-.5 5-2.500 5-5.500 0-4-7-2-9 5Z','M12 8.500c1.300 0 1.400 9.500 0 10.500-1.400-1-1.300-10.500 0-10.500ZM8 8a1.500 1.500 0 1 1-3 0 1.500 1.500 0 0 1 3 0ZM19 8a1.500 1.500 0 1 1-3 0 1.500 1.500 0 0 1 3 0Z']},
 {name:'Ghost',fond:'ghosts',art:['M4.500 21V11a7.500 7.500 0 0 1 15 0v10l-3-2-2.300 2L12 19l-2.300 2-2.200-2Z','M10.500 11a1.300 1.800 0 1 1-2.600 0 1.300 1.800 0 0 1 2.600 0ZM16.100 11a1.300 1.800 0 1 1-2.600 0 1.300 1.800 0 0 1 2.600 0ZM10.700 14.500h2.600c0 2-2.600 2-2.600 0Z']},
 {name:'Crown',fond:'crowns',art:['M3 7l5 4 4-7 4 7 5-4-2 12H5Z','M12 17a1.700 1.700 0 1 1 .01 0M7.500 17a1.200 1.200 0 1 1 .01 0M16.500 17a1.200 1.200 0 1 1 .01 0']},
 {name:'Fish',fond:'fish',art:['M3 12c3-5 9-6 13-1.500L21 7c-1 3-1 7 0 10l-5-3.500C12 18 6 17 3 12Z','M8 11a1.200 1.200 0 1 1-2.400 0A1.200 1.200 0 0 1 8 11ZM10 8.500c2 2 2 5 0 7h1.500c2-2 2-5 0-7Z']},
 {name:'Strawberry',fond:'strawberries',art:['M12 21C6 18 3.500 13 4.500 9.500 6 6 10 7 12 7s6-1 7.500 2.500C20.500 13 18 18 12 21Z','M12 8C9 10 7 9.500 6 8c2-.5 3-1.500 4-2l1.200-3h1.600L14 6c1 .5 2 1.500 4 2-1 1.500-3 2-6 0Z','M9 12.500a.8 1.100 0 1 1-1.600 0 .8 1.100 0 0 1 1.600 0ZM12.800 13.500a.8 1.100 0 1 1-1.600 0 .8 1.100 0 0 1 1.600 0ZM16.600 12.500a.8 1.100 0 1 1-1.600 0 .8 1.100 0 0 1 1.600 0ZM10.800 16.500a.8 1.100 0 1 1-1.600 0 .8 1.100 0 0 1 1.600 0ZM14.800 16.500a.8 1.100 0 1 1-1.600 0 .8 1.100 0 0 1 1.600 0Z']},
 {name:'Mushroom',fond:'mushrooms',art:['M3 13C3 7 7 3.500 12 3.500S21 7 21 13c0 1.500-18 1.500-18 0Z','M9 13.500h6c0 3 .8 4 .8 5.500 0 2.500-7.600 2.500-7.600 0 0-1.500.8-2.500.8-5.500Z','M10.500 7.500a1.800 1.800 0 1 1-3.600 0 1.800 1.800 0 0 1 3.600 0ZM17 9a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM8 11.300a1.100 1.100 0 1 1-2.200 0 1.100 1.100 0 0 1 2.200 0Z']},
 {name:'Rainbow',fond:'rainbows',art:['~3 M4.500 18.500a7.500 9 0 0 1 15 0','~3 M7.300 18.500a4.700 6.200 0 0 1 9.400 0','~3 M10 18.500a2 3.300 0 0 1 4 0']},
 {name:'Bear',fond:'bears',art:['M4.500 3.500a3.500 3.500 0 0 1 4.300 1.200 12 12 0 0 1 6.400 0 3.500 3.500 0 1 1 4.400 5.300c2.500 6-1.600 11-7.600 11S2 16 4.400 10a3.500 3.500 0 0 1 .1-6.500Z','M16 15.500a4 3.500 0 1 1-8 0 4 3.500 0 0 1 8 0Z','M9 10.500a1.200 1.200 0 1 1-2.400 0 1.200 1.200 0 0 1 2.400 0ZM17.400 10.500a1.200 1.200 0 1 1-2.400 0 1.200 1.200 0 0 1 2.400 0ZM10.500 13.500h3L12 15.500Z']},
 {name:'Ice cream',fond:'ice cream',art:['M6 11.500a6 6.500 0 1 1 12 0c0 2.500-12 2.500-12 0Z','M7 12.500h10L12 21.500Z','M13.800 4.500a1.800 1.800 0 1 1-3.600 0 1.800 1.800 0 0 1 3.600 0ZM8.500 9.500l2-1 .4 1-2 1ZM13.500 9l1.700 1.200-.6.900-1.700-1.200Z']},
 {name:'Cupcake',fond:'cupcakes',art:['M5 12c-2-3 1-5 2.500-5C8 4 16 4 16.500 7c1.500 0 4.500 2 2.500 5Z','M5.500 12.500h13L16.500 21h-9Z','M13.700 4.200a1.700 1.700 0 1 1-3.400 0 1.700 1.700 0 0 1 3.400 0ZM9 13.500l.8 6.500h1l-.5-6.500ZM14 13.500l-.5 6.500h1l.8-6.500Z']},
 {name:'Rocket',fond:'rockets',art:['M12 2.500c4 3 5 8 4 14H8c-1-6 0-11 4-14Z','M8 11l-4 5v3l4.500-2.500ZM16 11l4 5v3l-4.500-2.500ZM14 9a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z','M9.500 17h5L12 22Z']},
 {name:'Smiling daisy',fond:'daisies',art:['M12 3l2 3.300L17.500 4l.3 4L21.500 9l-2 3 2 3-3.700 1-.3 4-3.500-2.300L12 21l-2-3.300L6.500 20l-.3-4L2.500 15l2-3-2-3 3.700-1 .3-4L10 6.300Z','M16.500 12a4.500 4.500 0 1 1-9 0 4.500 4.500 0 0 1 9 0Z','M11 11.500a.9 1.100 0 1 1-1.800 0 .9 1.100 0 0 1 1.800 0ZM14.800 11.500a.9 1.100 0 1 1-1.800 0 .9 1.100 0 0 1 1.800 0ZM10.300 13.500h3.400c0 2-3.400 2-3.400 0Z']}
];
const stencils=[...patterns,...emblems],firstEmblem=patterns.length,mostLayers=6;
// What the other parts of a piece are called, where it has any.
const partsOf={11:['Hair','Hat'],15:['Ribbon'],16:['Cap'],17:['Stalk'],22:['Cup'],24:['Ears']};
const plainLayer={stencil:0,colours:['#ff5fa8','#ffd84a','#4ad8ff'],part:0,stuck:0,spread:0,size:.5,turn:0,across:0,up:0};
// Colours that go together. Flags lend theirs as well.
const palettes=[['#ff5fa8','#ffd84a','#4ad8ff'],['#ff7a59','#ffe3b3','#2f8f83'],['#8f6bff','#ffb3e6','#fff4e0'],['#13304a','#4ad8ff','#f6fbff'],['#ff3b3b','#fff4e0','#15131f'],['#7ed957','#fff06b','#ff8fc6'],
 ['#ffb84d','#e4572e','#4a2c5e'],['#00b8a9','#f8f3d4','#f6416c'],['#5b2a86','#9ac6c5','#f7e7a9'],['#ff9ecb','#b9f0ff','#fffbe0'],['#2b2d42','#ffd6e8','#ef233c'],['#3ddc97','#22577a','#fffa9e']];
// What a piece wears by itself: nothing, one thing, or a whole composition.
const outfits=new Map(),patternNames=patterns.slice(1).map(p=>p.name),emblemNames=emblems.map(e=>e.name);
function dealtLayers(p){
 const {look,kind,day}=p;
 if(kind===tombKind)return [];
 const who=personOf(p);
 if(who)return who.layers;
 const key=look+'/'+kind+'/'+day;
 if(outfits.has(key))return outfits.get(key);
 const roll=rolls(look,101),list=[],colours=palettes[drawnOf(palettes.map((_,i)=>'palette '+i),roll(),day)],much=roll()/rising('dress',day,.85,1.25)*(kind===bombKind?.46:1),stuck=rising('stickers',day,.35,.8);
 const mixed=()=>{const at=Math.floor(roll()*3);return [0,1,2].map(i=>colours[(at+i)%3])};
 const lay=layer=>list.push({...plainLayer,colours:mixed(),turn:roll()<.5?0:Math.round(360*roll()-180),...layer});
 const pattern=()=>lay({stencil:1+drawnOf(patternNames,roll(),day,'pattern '),size:.35+.4*roll(),part:kind in partsOf&&roll()<.3?1:0,stuck:+(roll()<.4*stuck)});
 const emblem=spread=>lay({stencil:firstEmblem+drawnOf(emblemNames,roll(),day,'emblem '),size:spread?.3+.12*roll():.4+.2*roll(),spread,up:[slimeKind,fluffKind].includes(kind)?.38:0,across:.3*roll()-.15,stuck:+(roll()<stuck),turn:Math.round(50*roll()-25),part:1});
 if(much<.55){
  if(much>.41)pattern();
  else if(much>.28)emblem(1);
  else{
   if(kind in partsOf&&roll()<.7)lay({part:2,colours:mixed()});
   if(roll()<.5)lay({part:1,colours:mixed()});
   pattern();
   if(much<.15)pattern();
   if(roll()<.75)emblem(+(roll()<.7))
  }
 }
 outfits.set(key,list);
 return list
}
const layersOf=p=>p.layers??dealtLayers(p);
// Every emblem, 8 across: one colour in each of red, green and blue, and how far
// a sticker of it reaches in alpha.
const stencilSide=128;
function stencilSheet(){
 const w=8*stencilSide,h=Math.ceil(emblems.length/8)*stencilSide,data=new Uint8Array(4*w*h);
 const canvas=Object.assign(document.createElement('canvas'),{width:w,height:h}),to=canvas.getContext('2d',{willReadFrequently:true});
 const draw=(path,fat)=>{
  const [,wide,line]=/^(?:~([\d.]+) )?(.*)$/.exec(path),shape=new Path2D(line);
  to.lineWidth=(+wide||0)+fat;
  if(!wide)to.fill(shape);
  if(wide||fat)to.stroke(shape)
 };
 for(let c=0;c<4;c++){
  to.setTransform(1,0,0,1,0,0);to.fillStyle='#000';to.fillRect(0,0,w,h);
  to.lineCap=to.lineJoin='round';
  emblems.forEach(({art},n)=>{
   const by=stencilSide/27;
   to.setTransform(by,0,0,by,n%8*stencilSide+1.5*by,(n>>3)*stencilSide+1.5*by);
   to.fillStyle=to.strokeStyle='#fff';
   // Seen through the one above, a colour would show at its edge.
   if(c<3){if(art[c])draw(art[c],0)}
   else for(const path of art)draw(path,2.4)
  });
  const seen=to.getImageData(0,0,w,h).data;
  for(let k=0;k<data.length;k+=4)data[k+c]=seen[k]
 }
 return [w,h,data]
}
// Two texels a layer, then the colour they throw on what is near.
const layerRows=2*mostLayers+1;
const packed=hex=>parseInt(hex.slice(1),16);
function packLayers(list,table,i,across){
 const at=(row,...v)=>table.set(v,4*(row*across+i)),light=[0,0,0,0];
 list.forEach(({stencil,colours,part,stuck,spread,size,turn,across:x,up},j)=>{
  const inks=stencils[stencil].art.length;
  at(2*j,...colours.map((_,n)=>packed(colours[n<inks?n:0])),stencil+64*part+256*stuck+512*spread);
  at(2*j+1,size,turn*Math.PI/180,x,up);
  // How much of the piece it covers, about.
  const share=(part===2?.3:1)*(stencil===0?1:stencil<firstEmblem?.55:spread?.35:.15);
  for(let c=0;c<3;c++){
   let mean=0;for(let n=0;n<inks;n++)mean+=(parseInt(colours[n].slice(1+2*c,3+2*c),16)/255)**2.2/inks;
   light[c]+=(mean-light[c])*(light[3]?share/(share+light[3]*(1-share)):1)
  }
  light[3]+=(1-light[3])*share
 });
 at(2*mostLayers,...light)
}
