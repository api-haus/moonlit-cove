// Who a slime or a fluff is: its name, the colour it loves and wears from head
// to foot, and what it collects. Three in four are somebody.
const fondHues=[['pink',332],['green',128],['blue',214],['yellow',47],['violet',272],['orange',24],['mint',162],['red',354],['turquoise',186],['peach',14],['lime',84],['lilac',292]];
const givenNames='Mochi Papaya Pip Juniper Biscuit Plum Taro Momo Clementine Fern Basil Sorbet Pudding Noodle Olive Peaches Yuzu Bao Dumpling Pickle Sprout Marzipan Fig Lychee Tofu Bubbles Nimbus Dewdrop Comet Waffle Gumdrop Miso Kiwi Maple Poppy Clover Truffle Churro Cosmo Mango Pebble Sesame Nutmeg Tapioca Dango Marigold Pistachio Quince Bramble Mallow Custard Sorrel Pomelo Tangerine Button Fizz Moss Ripple Sundae Crumpet Acorn Saffron Tulip'.split(' ');
const tinted=(h,s,l)=>'#'+[0,8,4].map(n=>{const k=(n+h/30)%12;return Math.round(255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')}).join('');
const people=new Map();
function personOf({look,kind,day}){
 if(kind!==slimeKind&&kind!==fluffKind)return null;
 const key=look+'/'+kind+'/'+day;
 if(people.has(key))return people.get(key);
 const roll=rolls(look,977),somebody=roll()<.75,[colour,hue]=fondHues[drawnOf(fondHues.map(h=>h[0]),roll(),day,'hue ')],h=(hue+14*roll()-7+360)%360;
 const loves=drawnOf(emblems.map(e=>e.name),roll(),day,'emblem '),dark=roll()<.35,near=(h+(roll()<.5?28:332))%360;
 const body=tinted(h,.82,.62),hair=dark?tinted(h,.6,.28):tinted(near,.88,.8),pale=tinted(h,.9,.9),spark=tinted((h+(roll()<.5?165:48))%360,.85,.66);
 const list=[{part:1,colours:[body,hair,pale]},{part:2,colours:[hair,body,pale]}];
 // The same colour in another tone, over a part of it.
 if(roll()<.45)list.push({part:1,stencil:[1,2,3,5,9,13][Math.floor(roll()*6)],size:.35+.35*roll(),colours:[tinted(h,.85,.74),body,pale]});
 // A hat in its own colours, more often than not.
 if(kind===slimeKind&&roll()<.6)list.push({part:3,colours:[dark?pale:hair,body,pale]});
 const many=roll()<.5;
 list.push({part:1,stencil:firstEmblem+loves,stuck:+(roll()<.65),spread:+many,size:many?.32:.26,up:many?0:.55,across:.3*roll()-.15,turn:Math.round(40*roll()-20),colours:[dark?pale:hair,spark,tinted(h,.7,.3)]});
 const who=somebody?{name:givenNames[Math.floor(roll()*givenNames.length)],loves:`Loves ${colour} and ${emblems[loves].fond}`,layers:list.map(layer=>({...plainLayer,...layer}))}:null;
 if(people.size>3000)people.clear();
 people.set(key,who);
 return who
}
// What a piece is called when nobody has named it, if it is anybody.
const titleOf=p=>personOf(p)?.name??(p.kind===moaiKind&&schemeOf(p)>=0&&schemes[schemeOf(p)].name.startsWith('Transgender')?'Mr Papaya Tiki Head the Second':'');
