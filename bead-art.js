// Material indices match materials.h. Pigment stays characteristic of
// each material, while transmitted light and reflections share the palette.
const beadKinds=[
 {name:'Maple',colour:'#ab6b42'},
 {name:'Blackwood',colour:'#30252c'},
 {name:'Cocobolo',colour:'#99413d'},
 {name:'Golden burl',colour:'#ad713c'},
 {name:'Redwood',colour:'#8f3938'},
 {name:'Jade',colour:'#21705d'},
 {name:'Ivory',colour:'#c5a27f'},
 {name:'Marble',colour:'#557795'},
 {name:'Obsidian',colour:'#231d37'},
 {name:'Diamond',colour:'#345579'},
 {name:'Steel',colour:'#414655'},
 {name:'Slime',colour:'#ff4214'},
 {name:'Soap',colour:'#f49ab8'},
 {name:'Glow',colour:'#9dff4f'},
 {name:'Nightlight',colour:'#ffb257'},
 {name:'Gift',colour:'#d8323c'},
 {name:'Ornament',colour:'#c81e2e'},
 {name:'Pumpkin',colour:'#f07a12'},
 {name:'Egg',colour:'#ffb3d1'},
 {name:'Tombstone',colour:'#7d8279'},
 {name:'Moai',colour:'#8a7a66'},
 {name:'Leaf lantern',colour:'#b98546'},
 {name:'Drink',colour:'#ff8a1f'},
 {name:'Specimen',colour:'#ff8a4a'},
 {name:'Fluff',colour:'#ff8fb8'},
 {name:'Bath bomb',colour:'#ff8fc4'},
 {name:'Bird',colour:'#ffc62e'},
];
// What a diamond may turn out to be: each gem of the Raycat quarry, worn as a
// skin. What the glass takes of each colour over one radius, by zone: a heart
// of some size with facets of its own, a clear band, and a rind that begins
// at some depth. Then the light that wanders in its milk and how much there
// is, how the zones stretch along its axis, how far it bends light and how
// rough its faces are.
const gemstones=[
 {name:'Clear diamond',colour:'#345579',ior:2.42},
 {name:'Cactus',colour:'#3fce7c',ior:1.55,heart:[.01,1.9,.7,.62],band:[.02,.2,.12,.88],rind:[4.6,.05,1.8],milk:[1.,1.05,.85,.16],axis:1,rough:.1,cut:'rough',loose:.12},
 {name:'Watermelon tourmaline',colour:'#ff5f9c',ior:1.55,heart:[.01,2.5,.75,.64],band:[.02,.5,.2,.82],rind:[4.4,.1,2.2],milk:[1.4,.8,.95,.18],axis:.2,rough:.05,cut:'prism',loose:.04},
 {name:'Amethyst',colour:'#a274f0',ior:1.5,heart:[.02,1.9,.3,.54],band:[.35,1.1,.03,.7],rind:[.9,2.4,.05],milk:[1.25,.85,1.5,.2],axis:.8,rough:.04,cut:'point',loose:.07},
 {name:'Wulfenite',colour:'#ff9f38',ior:1.7,heart:[.01,.35,3.4,.58],band:[.02,.55,2.4,.74],rind:[.03,1.3,3.],milk:[1.4,1.05,.6,.18],axis:1,rough:.03,cut:'plate',loose:.03},
 {name:'Rhodochrosite',colour:'#ff6152',ior:1.6,heart:[.01,.7,1.5,.55],band:[.02,1.6,1.7,.7],rind:[.03,2.6,2.],milk:[1.4,.78,.68,.18],axis:1,rough:.08,cut:'rough',loose:.12},
 {name:'Blue tear',colour:'#35b4f2',ior:1.6,heart:[.35,1.5,.02,.56],band:[1.4,.3,.03,.8],rind:[4.6,.25,.04],milk:[.65,1.05,1.5,.18],axis:1,rough:.09,cut:'rough',loose:.1},
 {name:'Bismuth',colour:'#a98a8f',ior:0,heart:[0,0,0,.5],band:[0,0,0,.7],rind:[0,0,0],milk:[1,1,1,0],axis:1,rough:.02,cut:'cube',loose:.02}
];
// Which of them a piece is, when nobody has chosen: its own number tells.
// Fluff has skins of its own, each in some colours. See pelts.
const fluffs=[
 {name:'Sugar cushion',colours:['#ff86b4','#8fe0c4','#c3a2ff','#ffb27d']},
 {name:'Bunny',colours:['#ffa9cb','#d3b5ff','#ffe3b0']},
 {name:'Lop-ear',colours:['#ffb795','#9fcfff','#ff94bd']},
 {name:'Cub',colours:['#ffc67a','#bf9dff','#ff9396']},
 {name:'Starfluff',colours:['#7fdcff','#ff94dc','#b4f59a','#ffcb7a']}
];
// The 67 bird, by strain. See bird.js.
const birdKind=26,birds=[
 {name:'Ember bird',colours:['#d9431c','#e8662a','#b92d2a']},
 {name:'Lagoon bird',colours:['#12a7a0','#2b8fe0','#1cc48a']},
 {name:'Blossom bird',colours:['#ff7fb4','#ff9ec4','#e86bd0']},
 {name:'Sunny bird',colours:['#ffc62e','#ffb13d','#ffe066']},
 {name:'Dusk pigeon',colours:['#8b8fa8','#a59ab8','#6f7f9c']},
 {name:'Violet bird',colours:['#8a55ff','#a06cf0','#6c4be0']}
];
const fluffKind=24,skinsOf={9:gemstones,[fluffKind]:fluffs,[birdKind]:birds};
const stoneOf=p=>{const n=skinsOf[p.kind]?.length;return !n?0:p.stone>=0?p.stone%n:Math.floor((p.look*.618034+.09)%1*n)};
// The jellies, each lit from inside in a colour of its own.
const slimeKind=11,jellies=['#ff4214','#e21cff','#1767ff','#22cf35','#12dcb4','#ffa514'];
// Bars of soap, in milky pastels.
const soapKind=12,bars=['#ff7fa8','#5fd6b0','#ffd25e','#8f9cff','#f6e7cf','#ff9d63'];
// Plastic that drinks light and gives it back green, and small lamps.
// Wrapped presents, and silvered glass from the tree.
const giftKind=15,ornamentKind=16,pumpkinKind=17,eggKind=18,tombKind=19,moaiKind=20,lanternKind=21,drinkKind=22,specimenKind=23,bombKind=25;
// What stands up in the water instead of rolling, and what no ice will hold.
// Whose outline is no ball's, and who draws it into the height of things. See stand.
const ownOutline=[11,15,17,18,19,20,21,22,23,24,birdKind];
const upright=kind=>kind>=pumpkinKind&&kind!==bombKind,neverIced=[slimeKind,soapKind,fluffKind,bombKind,birdKind];
const living=[slimeKind,fluffKind,birdKind];
const glowKind=13,lampKind=14,ownColours={[slimeKind]:jellies,[soapKind]:bars,
 [glowKind]:['#12d83a','#06c94a','#2fdc1c'],[lampKind]:['#ffa53d','#ff7a4d','#ffc94d','#8dff6a','#58c8ff'],
 [giftKind]:['#d62839','#1f8a4c','#f3ead8','#2f5fc4','#e58fb4','#e0a52e'],
 [ornamentKind]:['#c2101f','#d9a021','#0f7a3d','#1c3fb0','#c9ccd4','#8a1f8f','#e06a1c'],
 [pumpkinKind]:['#f0710c','#e85a08','#f59222','#e9dcc0','#f0710c','#5f7d4a','#d9480a'],
 [eggKind]:['#ff9ecb','#8fd8ff','#ffe07a','#a8ecb4','#c9adff','#ffb98a','#f6f0e2'],
 [tombKind]:['#7d8279','#6a6f76','#8b8473'],
 [moaiKind]:['#8a7a66','#7a7470','#96806a'],[lanternKind]:['#b98546','#a8906a','#b0713a'],
 [bombKind]:['#ff7fbd','#6fd6ff','#b98cff','#ffdf66','#86efac','#ffa46b','#ff6f91','#7f9bff'],
 [drinkKind]:['#ff3d6e','#2fb3e8','#ffb01f','#8fd13a'],
 // A starfish, an ammonite, a scarab, a goldfish, a toadstool, a strawberry, a
 // butterfly and a flower.
 [specimenKind]:['#ff7a2a','#a8774a','#12a06a','#ff6a12','#d8161c','#e0121e','#1f6cff','#ff7fa8']};
// How a block of ice holds a piece: 0 not at all, 1 until it melts, 2 for good.
// When nobody has chosen, most is around what once lived, more of it in the cold.
const iceOf=({kind,ice,look},felt,cold)=>neverIced.includes(kind)||ice===-2?0:ice>0?2:
 +((look*.5698403+.37)%1<(kind===specimenKind?1:[pumpkinKind,eggKind,drinkKind].includes(kind)?.2:.03)*(1+cold));
// What a slime wears: 0 nothing, 1 a top hat, 2 a Santa hat, 3 a leprechaun's,
// 4 a witch's, 5 a straw hat with a hibiscus. When nobody has chosen, the
// season does, and now and then one simply likes hats.
const plainHats=[1,5,4,3];
const hatNames=['top','straw','witch','green'];
const hatOf=({kind,hat,look,day},felt)=>kind!==slimeKind||hat===-2?0:hat>=1?hat:festiveHat(look,felt)||((look*.3819660+.47)%1<rising('hats',day,.08,.3)+.3*scaleOf(hatNames,day,'hat ').pull?plainHats[drawnOf(hatNames,(look*.2360680+.3)%1,day,'hat ')]:0);
// Its hair, under any hat: 6 a swoop, 7 a quiff, 8 a bob, 9 dripping locks,
// 10 spikes, 11 two buns, 12 orange peel.
const hairOf=({kind,hair,look,day})=>kind!==slimeKind||hair===-2?0:hair>=6?hair:(look*.7548777+.11)%1<rising('hair',day,.15,.45)?6+drawnOf(['swoop','quiff','bob','locks','spikes','buns','peel'],(look*.5698403+.37)%1,day,'hair '):0;
// Colours a piece may wear instead of its own, all year round: stripes from the
// top down. chevrons lie over them from the left, inmost first; ring is a circle
// in the middle; wedge a triangle at the left. The first ones are flags.
const schemes=[
 {name:'Rainbow flag',stripes:['#e40303','#ff8c00','#ffed00','#008026','#004dff','#750787']},
 {name:'Progress flag',stripes:['#e40303','#ff8c00','#ffed00','#008026','#004dff','#750787'],chevrons:['#ffffff','#ffafc8','#74d7ee','#613915','#0a0a0a']},
 {name:'Transgender flag',stripes:['#5bcefa','#f5a9b8','#ffffff','#f5a9b8','#5bcefa']},
 {name:'Lesbian flag',stripes:['#d52d00','#ff9a56','#ffffff','#d362a4','#a30262']},
 {name:'Gay men’s flag',stripes:['#078d70','#26ceaa','#98e8c1','#ffffff','#7bade2','#5049cc','#3d1a78']},
 {name:'Bisexual flag',stripes:['#d60270','#d60270','#9b4f96','#0038a8','#0038a8']},
 {name:'Pansexual flag',stripes:['#ff218c','#ffd800','#21b1ff']},
 {name:'Nonbinary flag',stripes:['#fcf434','#ffffff','#9c59d1','#2c2c2c']},
 {name:'Asexual flag',stripes:['#0a0a0a','#a3a3a3','#ffffff','#800080']},
 {name:'Aromantic flag',stripes:['#3da542','#a7d379','#ffffff','#a9a9a9','#0a0a0a']},
 {name:'Aroace flag',stripes:['#e28c00','#eccd00','#ffffff','#62aedc','#203856']},
 {name:'Intersex flag',stripes:['#ffd800'],ring:'#7902aa'},
 {name:'Genderqueer flag',stripes:['#b57edc','#ffffff','#4a8123']},
 {name:'Genderfluid flag',stripes:['#ff76a4','#ffffff','#c011d7','#0a0a0a','#2f3cbe']},
 {name:'Agender flag',stripes:['#0a0a0a','#b9b9b9','#ffffff','#b8f483','#ffffff','#b9b9b9','#0a0a0a']},
 {name:'Bigender flag',stripes:['#c479a2','#eda5cd','#d6c7e8','#ffffff','#d6c7e8','#9ac7e8','#6d82d1']},
 {name:'Demisexual flag',stripes:['#ffffff','#ffffff','#6e0070','#d2d2d2','#d2d2d2'],wedge:'#0a0a0a'},
 {name:'Polysexual flag',stripes:['#f61cb9','#07d569','#1c92f6']},
 {name:'Omnisexual flag',stripes:['#fe9ace','#ff53bf','#200044','#6760fe','#8ea6ff']},
 {name:'Sunset',stripes:['#ffd36e','#ff9a5a','#ff5d73','#b04a9d','#4b3a8f']},
 {name:'Sherbet',stripes:['#ff9ecb','#ffd1a6','#fff3b8','#b8f0d0','#a9d8ff']},
 {name:'Aurora',stripes:['#1b2a6b','#1fa39a','#7df0a8','#6a7bff','#b04ae0']},
 {name:'Lagoon',stripes:['#eafff4','#7de8d8','#22b2c8','#1467a8','#123a78']},
 {name:'Forest',stripes:['#dff0a0','#8ccf5a','#3f9a55','#1f6650','#5a3d2b']},
 {name:'Embers',stripes:['#fff0a8','#ffb02e','#f4511e','#a31621','#2b0f1e']},
 {name:'Ukrainian flag',stripes:['#0057b7','#ffd700']},
 {name:'1978 Pride flag',stripes:['#ff69b4','#ff0000','#ff8e00','#ffff00','#008e00','#00c0c0','#400098','#8e008e']},
 {name:'Intersex Progress flag',stripes:['#e22016','#f28917','#efe524','#78b82a','#2c58a4','#6d2380'],chevrons:['#fdd817','#ffffff','#f4aec8','#7bcce5','#945516','#0a0a0a'],eye:'#66338b'},
 {name:'Two-Spirit flag',stripes:['#e50000','#ff8d00','#ffee00','#028121','#004cff','#770088'],badge:['feathers','#ffffff']},
 {name:'Disability Pride flag',stripes:['#595959'],slant:['#cf7280','#eede77','#e8e8e8','#7bc2e0','#3bb07d']},
 {name:'Polyamory flag',stripes:['#009fe3','#e50051','#340c46'],wedge:'#ffffff',badge:['heart','#fcbf00']},
 {name:'Sapphic flag',stripes:['#fe8ca9','#ffffff','#fe8ca9'],badge:['violets','#7b3fa8']},
 {name:'Abrosexual flag',stripes:['#65c286','#b4e4cc','#ffffff','#e796b7','#d9446e']},
 {name:'Demigirl flag',stripes:['#7f7f7f','#c4c4c4','#ffaec9','#ffffff','#ffaec9','#c4c4c4','#7f7f7f']},
 {name:'Demiboy flag',stripes:['#7f7f7f','#c4c4c4','#9ad9eb','#ffffff','#9ad9eb','#c4c4c4','#7f7f7f']},
 {name:'Neutrois flag',stripes:['#ffffff','#1f9f00','#0a0a0a']},
 {name:'Bear flag',stripes:['#623804','#d56300','#fedd63','#fee6b8','#ffffff','#555555','#0a0a0a']}
];
// Kept by number in what people have saved, so new ones go to the end.
const schemeNames=schemes.map(s=>s.name),flagNames=schemeNames.filter(n=>n.endsWith('flag')),plainNames=schemeNames.filter(n=>!n.endsWith('flag')),schemeWays=['Blended','Striped','Swirled','Stickers'];
// All of them in one picture, five to a row, each with a margin of its own edge.
const badges={
 heart(x,y){x=Math.abs(x-.2)/.13;y=-y/.13+.15;return x*x+(y-.75*Math.sqrt(x))**2<.75},
 violets:(x,y)=>[[-.17,.03],[0,-.05],[.17,.03]].some(([a,b])=>{const u=x-.875-a,v=y-b,r=Math.hypot(u,v);return r<.055+.04*Math.abs(Math.cos(2.5*Math.atan2(v,u)))}),
 feathers:(x,y)=>[-1,1].some(s=>{const u=x-.875-.16*s,v=y,a=.35*s,p=u*Math.cos(a)+v*Math.sin(a),q=v*Math.cos(a)-u*Math.sin(a);return (p/.075)**2+((q+.03)/.27)**2<1&&Math.abs(p)>.008||Math.abs(p)<.014&&q>0&&q<.36})
};
const flagWide=128,flagTall=80,flagEdge=8;
function flagSheet(){
 const across=5,w=across*flagWide,h=Math.ceil(schemes.length/across)*flagTall,data=new Uint8Array(4*w*h),fine=2;
 const rgb=hex=>[1,3,5].map(i=>(parseInt(hex.slice(i,i+2),16)/255)**2.2);
 schemes.forEach(({stripes,chevrons,ring,wedge,eye,slant,badge},n)=>{
  const bands=stripes.map(rgb),arrows=chevrons?.map(rgb),loop=ring&&rgb(ring),corner=wedge&&rgb(wedge),pupil=eye&&rgb(eye),across1=slant?.map(rgb),sign=badge&&rgb(badge[1]);
  const at=(u,v)=>{
   const x=1.75*u,y=Math.abs(v-.5),far=x+y;
   if(sign&&badges[badge[0]](x,v-.5))return sign;
   if(pupil&&Math.abs(Math.hypot(x-.17,y)-.085)<.025)return pupil;
   if(across1){const t=(x/1.75-v)*3.4/.62+2.5;if(t>=0&&t<5)return across1[Math.floor(t)]}
   if(corner&&x/.62+y/.5<1)return corner;
   if(arrows&&far<.86)return arrows[Math.max(0,Math.floor((far-.38)/.12)+1)]??arrows.at(-1);
   if(loop&&Math.abs(Math.hypot(1.75*(u-.5),v-.5)-.24)<.045)return loop;
   return bands[Math.min(bands.length-1,Math.floor(v*bands.length))]
  };
  for(let j=0;j<flagTall;j++)for(let i=0;i<flagWide;i++){
   const sum=[0,0,0],inside=(t,size)=>Math.max(0,Math.min(.9999,(t-flagEdge)/(size-2*flagEdge)));
   for(let s=0;s<fine*fine;s++)at(inside(i+(s%fine+.5)/fine,flagWide),inside(j+(Math.floor(s/fine)+.5)/fine,flagTall)).forEach((v,c)=>sum[c]+=v);
   const k=4*(((n/across|0)*flagTall+j)*w+n%across*flagWide+i);
   sum.forEach((v,c)=>data[k+c]=Math.round(255*(v/fine/fine)**(1/2.2)));data[k+3]=255
  }
 });
 return [w,h,data]
}
// Which one a piece wears, or -1, and how. One in eight has a flag of its own
// accord, and up to two in five when that tide is in. A piece somebody has painted keeps its paint. A flag
// dealt onto a grave could be read as a threat, so only a person paints those.
function schemeOf({kind,scheme,tint,look,day}){
 if(scheme>=0)return scheme;
 if(scheme<-1||tint!=null||kind===tombKind)return -1;
 const chance=(look*.4142136+.53)%1,pick=(look*.7320508+.29)%1,flags=Math.min(.5,rising('flags',day,.12,.42)+.2*scaleOf(flagNames,day,'flag ').pull);
 if(chance<flags)return schemeNames.indexOf(flagNames[drawnOf(flagNames,pick,day,'flag ')]);
 return chance>.94-.1*Math.min(1,scaleOf(plainNames,day,'scheme ').pull)?schemeNames.indexOf(plainNames[drawnOf(plainNames,pick,day,'scheme ')]):-1
}
const wayOf=({kind,way,look})=>{const n=way>=0?way:Math.floor((look*.2360680+.71)%1*4);return kind===22?Math.min(1,n):n};
const schemeLight=schemes.map(({stripes})=>[1,3,5].map(i=>stripes.reduce((sum,hex)=>sum+(parseInt(hex.slice(i,i+2),16)/255)**2.2,0)/stripes.length));
// How a piece is marked: 0 not at all, 1 painted, 2 cut in. When nobody has
// chosen, most wood, all lacquer and some stone is, and its number decides.
// Stone is cut as often as not, wood seldom.
function marksOf({kind,mark,look}){
 if(mark<-1||kind===9)return 0;
 if(mark>=0)return mark>=10?2:1;
 const roll=k=>Math.abs(Math.sin(look*12.9898+k)*43758.5453)%1,share=[.86,.86,.86,.86,.86,.4,.65,0,1][kind]||0;
 return roll(.5)>=share?0:roll(1.3)<(kind<5?.2:.55)?2:1
}
const coloursOf=p=>skinsOf[p.kind]?.[stoneOf(p)].colours??ownColours[p.kind];
const colourOf=p=>p.kind===9?gemstones[stoneOf(p)].colour:coloursOf(p)?.[Math.floor(p.look)%coloursOf(p).length]??beadKinds[p.kind].colour;
// How deep each of thirteen pairs of facets is cut, then how far the cut sits
// off the middle: axes, edges, corners. No two stones get the same.
const cuts={
 plain:[.9,.9,.84,.93,.93,.91,.91,.91,.91,.93,.93,.93,.93],
 rough:[.86,.86,.86,.9,.9,.9,.9,.9,.9,.92,.92,.92,.92],
 prism:[1.,1.,1.,1.,.86,1.,.86,1.,.86,.9,1.01,1.01,1.01],
 point:[.88,.88,.88,.9,.87,.9,.87,.9,.87,1.05,.99,.99,.99],
 plate:[.88,.88,.85,1.,1.,.95,.95,.95,.95,1.02,1.02,1.02,1.02],
 cube:[.845,.845,.845,1.01,1.01,1.01,1.01,1.01,1.01,1.05,1.05,1.05,1.05]
};
function cutStone(p){
 const {cut='plain',loose=0}=gemstones[stoneOf(p)];
 let seed=p.look*7919+17;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 rand();rand();
 return [...cuts[cut].map(w=>w+loose*rand()),...[0,1,2].map(()=>.3*loose*(rand()-.5))]
}
// The same, with its colours: what the bowl's table holds for one stone.
function stoneRows(p){
 const s=gemstones[stoneOf(p)],none=[0,0,0,0];
 return [...cutStone(p),...s.heart||none,...s.band||none,...s.rind||[0,0,0],s.rough||0,...s.milk||none]
}
const waterMoods=[
 {hue:221,shift:9,flow:1,saturation:82},
 {hue:173,shift:12,flow:.82,saturation:75},
 {hue:19,shift:10,flow:1.23,saturation:77},
 {hue:276,shift:12,flow:1.13,saturation:72},
];
const harmonies=[
 [0,0,0,0,0,0], [0,19,-21,37,-35,0], [0,180,0,180,0,180],
 [0,120,240,0,120,240], [0,53,115,174,233,293],
];
function paletteRGB(h,s,l){
 const a=s*Math.min(l,1-l);
 return [0,8,4].map(n=>{
  const k=(n+h/30+120)%12;
  return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1))))
 })
}
function makeBowlPalette(seed){
 const mood=waterMoods[(seed>>>12)%waterMoods.length],scheme=harmonies[(seed>>>20)%harmonies.length];
 const hue=mood.hue+((seed>>>3)%19-9)*mood.shift/9;
 const colors=scheme.map((offset,i)=>paletteRGB(hue+offset,mood.saturation/100,[.51,.58,.47,.65,.54,.61][i]));
 const lampColors=[colors[0],colors[scheme===harmonies[2]?0:1],colors[scheme===harmonies[4]?4:2]];
 return {colors,lampColors,flow:mood.flow}
}
