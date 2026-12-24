// The year in the cove. A feast gathers for weeks, stands at its height for some
// days and then lets go, and the seasons turn underneath. Everything asks how
// strongly each is felt today, from 0 to 1, so that they fade into each other.
//
// span: when it begins, is full, begins to go and is gone, as [month, day], or
// as days from Easter.
const feasts=[
 {id:'christmas',name:'Christmas',span:[[12,1],[12,20],[1,2],[1,20]],with:'winter',
  pieces:[['Gift',.07],['Ornament',.12]],hats:[1,2],lamps:['#ff1a0d','#ff850f','#14d924','#1240ff','#ff218c']},
 {id:'newyear',name:'New Year',span:[[12,28],[12,31],[1,1],[1,6]],with:'winter',
  pieces:[['Ornament',.08],['Drink',.12]],hats:[1],lamps:['#ffc45c','#fff0c8','#ffc45c','#9fc4ff','#fff0c8']},
 {id:'valentine',name:'Valentine',span:[[2,1],[2,12],[2,15],[2,21]],with:'winter',
  pieces:[['Gift',.05]],hats:[],lamps:['#ff1030','#ff4f8a','#ff1030','#ff9fc0','#ff2a5c']},
 {id:'patrick',name:'St Patrick',span:[[3,1],[3,14],[3,18],[3,26]],with:'spring',
  pieces:[['Drink',.16]],hats:[3],lamps:['#12d92a','#ffc21f','#12d92a','#d8ffd0','#ffc21f']},
 {id:'easter',name:'Easter',span:[-24,-7,1,10],with:'spring',
  pieces:[['Egg',.18],['Moai',.08],['Leaf lantern',.04]],hats:[5],lamps:['#ff9ecf','#ffe27a','#9fe8c0','#a9b8ff','#ffc09a']},
 {id:'tiki',name:'Island summer',span:[[6,10],[7,5],[8,10],[9,5]],
  pieces:[['Drink',.15],['Leaf lantern',.08],['Moai',.03]],hats:[5],lamps:['#ff8a1a','#ff4a10','#ffc23a','#12c8b0','#ff8a1a']},
 {id:'halloween',name:'Halloween',span:[[10,1],[10,24],[11,1],[11,9]],with:'autumn',
  pieces:[['Pumpkin',.18],['Tombstone',.07]],hats:[4],lamps:['#ff5a05','#8a1cff','#ff5a05','#3fe01a','#ff7a0a']},
 {id:'winter',name:'Winter',span:[[11,25],[12,20],[2,10],[3,8]]},
 {id:'spring',name:'Spring',span:[[3,5],[4,1],[5,1],[5,31]]},
 {id:'autumn',name:'Autumn',span:[[9,10],[10,10],[11,8],[12,3]]}
];
function easterOf(year){
 const a=year%19,b=year/100|0,c=year%100,h=(19*a+b-(b>>2)-((b-((b+8)/25|0)+1)/3|0)+15)%30;
 const l=(32+2*(b%4)+2*(c>>2)-h-c%4)%7,m=(a+11*h+22*l)/451|0,n=h+l-7*m+114;
 return Date.UTC(year,(n/31|0)-1,n%31+1)
}
// How strongly each is felt at a moment, on the clock of whoever looks. chosen
// is one to hold at its height with its season, 'none', or 'auto'.
function almanac(now,chosen='auto'){
 const felt={},day=864e5,at=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate(),now.getHours());
 const soft=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t)};
 for(const f of feasts){
  felt[f.id]=0;
  if(chosen!=='auto'){
   felt[f.id]=+(f.id===chosen||f.id===feasts.find(x=>x.id===chosen)?.with);
   continue
  }
  // A span over the turn of the year may have begun in the last one.
  for(const year of [now.getFullYear()-1,now.getFullYear()]){
   let last=-Infinity;
   const [from,full,fade,gone]=f.span.map(d=>{
    let t=typeof d==='number'?easterOf(year)+d*day:Date.UTC(year,d[0]-1,d[1]);
    if(t<last)t=Date.UTC(year+1,d[0]-1,d[1]);
    return last=t
   });
   felt[f.id]=Math.max(felt[f.id],Math.min(soft((at-from)/(full-from)),soft((gone-at)/(gone-fade-day))))
  }
 }
 return felt
}
// What that puts into the picture. lamps holds five colours, three numbers each.
function scenery(felt){
 const w=id=>felt[id]||0,lamps=new Float32Array(15);
 let sum=1e-6,most=0;
 for(const f of feasts)if(f.lamps&&w(f.id)){
  sum+=w(f.id);most=Math.max(most,w(f.id));
  f.lamps.forEach((hex,i)=>{for(let c=0;c<3;c++)lamps[3*i+c]+=w(f.id)*(parseInt(hex.slice(1+2*c,3+2*c),16)/255)**2.2})
 }
 return {cold:Math.max(w('christmas'),w('newyear'),w('winter')),heat:w('tiki'),snow:Math.max(w('christmas'),.8*w('newyear'),.4*w('winter')),
  leaves:Math.max(w('autumn'),.6*w('halloween')),petals:Math.max(w('easter'),.8*w('spring'))*(1-.8*w('patrick')),clovers:w('patrick'),hearts:w('valentine'),
  bats:w('halloween'),iron:w('halloween'),gloom:Math.max(w('halloween'),.25*w('autumn')),sparks:w('newyear'),
  lit:most,lamps:lamps.map(v=>v/sum)}
}
// What a piece that was dealt becomes while a feast lasts, or null. Its own
// number decides, so the same ones turn first and turn back last. Some are
// fluff, and a few small living things, all year.
function guise(look,felt){
 const chance=(look*.7548777+.11)%1;
 for(const f of feasts.filter(f=>f.pieces?.length&&felt[f.id]).sort((a,b)=>felt[b.id]-felt[a.id])){
  let from=0;
  for(const [name,share] of f.pieces){
   if(chance>=from&&chance<from+share*felt[f.id])return name;
   from+=share
  }
 }
 return chance>.93?'Specimen':chance>.83?'Fluff':null
}
// The hat a slime puts on by itself: about four in seven do, at the height.
function festiveHat(look,felt){
 const chance=(look*.6180340+.23)%1;
 for(const f of feasts.filter(f=>f.hats?.length&&felt[f.id]).sort((a,b)=>felt[b.id]-felt[a.id]))
  if(chance<.6*felt[f.id])return f.hats[look%f.hats.length];
 return 0
}
