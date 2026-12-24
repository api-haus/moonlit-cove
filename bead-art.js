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
 {name:'Lop-ear',colours:['#ff8ea6','#e9b48a','#a9b6e8']},
 {name:'Grumble',colours:['#ff8a1e','#8d5cf0','#35b8c9']},
 {name:'Puff',colours:['#ff9ac2','#8fc8ff','#ffd27a','#a5e8b0']},
 {name:'Starfluff',colours:['#4fd8ff','#ff6ad0','#9dff6a','#ffb648']},
 {name:'Pup',colours:['#efe2c8','#c9a27a','#b9c3cc']},
 {name:'Cub',colours:['#b98a62','#9aa3ad','#e8a07a']}
];
const fluffKind=24,skinsOf={9:gemstones,[fluffKind]:fluffs};
const stoneOf=p=>{const n=skinsOf[p.kind]?.length;return !n?0:p.stone>=0?p.stone%n:Math.floor((p.look*.618034+.09)%1*n)};
// The jellies, each lit from inside in a colour of its own.
const slimeKind=11,jellies=['#ff4214','#e21cff','#1767ff','#22cf35','#12dcb4','#ffa514'];
// Bars of soap, in milky pastels.
const soapKind=12,bars=['#ff7fa8','#5fd6b0','#ffd25e','#8f9cff','#f6e7cf','#ff9d63'];
// Plastic that drinks light and gives it back green, and small lamps.
// Wrapped presents, and silvered glass from the tree.
const giftKind=15,ornamentKind=16,pumpkinKind=17,eggKind=18,tombKind=19,moaiKind=20,lanternKind=21,drinkKind=22,specimenKind=23;
const glowKind=13,lampKind=14,ownColours={[slimeKind]:jellies,[soapKind]:bars,
 [glowKind]:['#12d83a','#06c94a','#2fdc1c'],[lampKind]:['#ffa53d','#ff7a4d','#ffc94d','#8dff6a','#58c8ff'],
 [giftKind]:['#d62839','#1f8a4c','#f3ead8','#2f5fc4','#e58fb4','#e0a52e'],
 [ornamentKind]:['#c2101f','#d9a021','#0f7a3d','#1c3fb0','#c9ccd4','#8a1f8f','#e06a1c'],
 [pumpkinKind]:['#f0710c','#e85a08','#f59222','#e9dcc0','#f0710c','#5f7d4a','#d9480a'],
 [eggKind]:['#ff9ecb','#8fd8ff','#ffe07a','#a8ecb4','#c9adff','#ffb98a','#f6f0e2'],
 [tombKind]:['#7d8279','#6a6f76','#8b8473'],
 [moaiKind]:['#8a7a66','#7a7470','#96806a'],[lanternKind]:['#b98546','#a8906a','#b0713a'],
 [drinkKind]:['#ff3d6e','#2fb3e8','#ffb01f','#8fd13a'],
 // A starfish, an ammonite, a scarab, a goldfish, a toadstool, a strawberry, a
 // butterfly and a flower.
 [specimenKind]:['#ff7a2a','#a8774a','#12a06a','#ff6a12','#d8161c','#e0121e','#1f6cff','#ff7fa8']};
// How a block of ice holds a piece: 0 not at all, 1 until it melts, 2 for good.
// When nobody has chosen, most is around what once lived, more of it in the cold.
const iceOf=({kind,ice,look},felt,cold)=>kind===slimeKind||kind===soapKind||kind===fluffKind||ice===-2?0:ice>0?2:
 +((look*.5698403+.37)%1<(kind===specimenKind?1:[pumpkinKind,eggKind,drinkKind].includes(kind)?.2:.03)*(1+cold));
// What a slime wears: 0 nothing, 1 a top hat, 2 a Santa hat, 3 a leprechaun's,
// 4 a witch's, 5 a straw hat with a hibiscus; or hair: 6 a swoop, 7 a quiff,
// 8 a bob, 9 dripping locks, 10 spikes, 11 two buns. When nobody has chosen, the season does.
const hatOf=({kind,hat,look},felt)=>kind!==slimeKind||hat===-2?0:hat>=1?hat:festiveHat(look,felt)||slimeHair(look);
// One in eight of those without a hat has hair.
const slimeHair=look=>(look*.7548777+.11)%1<.125?6+Math.floor((look*.5698403+.37)%1*6):0;
// How a piece is marked: 0 not at all, 1 painted, 2 cut in. When nobody has
// chosen, most wood, all lacquer and some stone is, and its number decides.
// Stone is cut as often as not, wood seldom.
function marksOf({kind,mark,look}){
 if(mark<-1||kind===9)return 0;
 if(mark>=0)return mark>=10?2:1;
 const roll=k=>Math.abs(Math.sin(look*12.9898+k)*43758.5453)%1,share=[.86,.86,.86,.86,.86,.4,.65,0,1][kind]||0;
 return roll(.5)>=share?0:roll(1.3)<(kind<5?.2:.55)?2:1
}
const coloursOf=p=>p.kind===fluffKind?fluffs[stoneOf(p)].colours:ownColours[p.kind];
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
