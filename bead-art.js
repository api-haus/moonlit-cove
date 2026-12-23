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
];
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
