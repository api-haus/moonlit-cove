// The year in the cove. A feast gathers for weeks, stands at its height for some
// days and then lets go, and the seasons turn underneath. Everything asks how
// strongly each is felt today, from 0 to 1, so that they fade into each other.
//
// span: when it begins, is full, begins to go and is gone, as [month, day], or
// as days from Easter.
const feasts=[
 {id:'christmas',name:'Christmas',hue:'#ff5a48',day:[12,25],cheer:'Merry Christmas',span:[[12,1],[12,20],[1,2],[1,20]],with:'winter',
  pieces:[['Gift',.07],['Ornament',.12]],hats:[1,2],lamps:['#ff1a0d','#ff850f','#14d924','#1240ff','#ff218c']},
 {id:'newyear',name:'New Year',hue:'#c4b0ff',day:[1,1],cheer:'Happy New Year',span:[[12,28],[12,31],[1,1],[1,6]],with:'winter',
  pieces:[['Ornament',.08],['Drink',.12]],hats:[1],lamps:['#ffc45c','#fff0c8','#ffc45c','#9fc4ff','#fff0c8']},
 {id:'valentine',name:'Valentine',hue:'#ff78a8',day:[2,14],cheer:'Happy Valentine’s Day',span:[[2,1],[2,12],[2,15],[2,21]],with:'winter',
  pieces:[['Gift',.05]],hats:[],lamps:['#ff1030','#ff4f8a','#ff1030','#ff9fc0','#ff2a5c']},
 {id:'patrick',name:'St Patrick',hue:'#3fd668',day:[3,17],cheer:'Happy St Patrick’s Day',span:[[3,1],[3,14],[3,18],[3,26]],with:'spring',
  pieces:[['Drink',.16]],hats:[3],lamps:['#12d92a','#ffc21f','#12d92a','#d8ffd0','#ffc21f']},
 {id:'easter',name:'Easter',hue:'#ffc0e4',day:0,cheer:'Happy Easter',span:[-24,-7,1,10],with:'spring',
  pieces:[['Egg',.18],['Moai',.08],['Leaf lantern',.04]],hats:[5],lamps:['#ff9ecf','#ffe27a','#9fe8c0','#a9b8ff','#ffc09a']},
 {id:'tiki',name:'Island summer',hue:'#ffc23a',span:[[6,10],[7,5],[8,10],[9,5]],
  pieces:[['Drink',.15],['Leaf lantern',.08],['Moai',.03]],hats:[5],lamps:['#ff8a1a','#ff4a10','#ffc23a','#12c8b0','#ff8a1a']},
 {id:'halloween',name:'Halloween',hue:'#ff8420',day:[10,31],cheer:'Happy Halloween',span:[[10,1],[10,24],[11,1],[11,9]],with:'autumn',
  pieces:[['Pumpkin',.18],['Tombstone',.07]],hats:[4],lamps:['#ff5a05','#8a1cff','#ff5a05','#3fe01a','#ff7a0a']},
 {id:'winter',name:'Winter',hue:'#8fc4ff',span:[[11,25],[12,20],[2,10],[3,8]]},
 {id:'spring',name:'Spring',hue:'#8fe0a0',span:[[3,5],[4,1],[5,1],[5,31]]},
 {id:'autumn',name:'Autumn',hue:'#e8a060',span:[[9,10],[10,10],[11,8],[12,3]]}
];
function easterOf(year){
 const a=year%19,b=year/100|0,c=year%100,h=(19*a+b-(b>>2)-((b-((b+8)/25|0)+1)/3|0)+15)%30;
 const l=(32+2*(b%4)+2*(c>>2)-h-c%4)%7,m=(a+11*h+22*l)/451|0,n=h+l-7*m+114;
 return Date.UTC(year,(n/31|0)-1,n%31+1)
}
// Some countries keep Easter by the older calendar. Theirs is taken from their
// holidays, once known: see calendar.js.
const easters={};
function easterFrom(holidays){
 for(const year of Object.keys(easters))delete easters[year];
 for(const [year,rows] of Object.entries(holidays))for(const [name,off] of [['Good Friday',2],['Easter Monday',-1],['Easter Sunday',0]]){
  const found=rows.find(r=>(r[2]||r[1])===name);
  if(found)easters[year]=Date.UTC(year,found[0].slice(0,2)-1,+found[0].slice(3)+off)
 }
}
// A day of some year on the clock of whoever looks: [month, day], or days from Easter.
function dayIn(year,d){
 if(typeof d!=='number')return new Date(year,d[0]-1,d[1]);
 const e=new Date(easters[year]??easterOf(year));
 return new Date(year,e.getUTCMonth(),e.getUTCDate()+d)
}
const dayOf=(f,year)=>dayIn(year,f.day);
// When a feast that begins in some year begins, is full, begins to go and is gone.
function spanOf(f,year){
 let last=-Infinity;
 return f.span.map(d=>{const t=+dayIn(year,d);return last=t<last?+dayIn(year+1,d):t})
}
// How strongly each is felt at a moment, on the clock of whoever looks. chosen
// is one to hold at its height with its season, one of occasions, 'none', or 'auto'.
function almanac(now,chosen='auto'){
 const felt={},day=864e5,at=+now;
 const soft=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t)};
 for(const f of feasts){
  felt[f.id]=0;
  if(chosen!=='auto'){
   felt[f.id]=+(f.id===chosen||f.id===feasts.find(x=>x.id===chosen)?.with);
   continue
  }
  // A span over the turn of the year may have begun in the last one.
  for(const year of [now.getFullYear()-1,now.getFullYear()]){
   const [from,full,fade,gone]=spanOf(f,year);
   felt[f.id]=Math.max(felt[f.id],Math.min(soft((at-from)/(full-from)),soft((gone-at)/(gone-fade-day))))
  }
 }
 if(chosen==='auto')for(const [o,s] of occasionsOn(numberOf(now)))felt[o.id]=s;
 if(occasionBy.has(chosen))felt[chosen]=occasionBy.get(chosen).strength;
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
 // The greater days hang up lights of their own, in the colours of their flag.
 for(const id in felt){
  const o=occasionBy.get(id),s=1.5*(felt[id]-.42);
  if(!o||s<=0||o.mood==='q')continue;
  sum+=s;most=Math.max(most,s);
  const hues=lightsOf(o);
  for(let i=0;i<15;i++)lamps[i]+=s*(parseInt(hues[Math.floor(i/3)*hues.length/5|0].slice(1+2*(i%3),3+2*(i%3)),16)/255)**2.2
 }
 return {cold:Math.max(w('christmas'),w('newyear'),w('winter')),heat:w('tiki'),snow:Math.max(w('christmas'),.8*w('newyear'),.4*w('winter')),
  leaves:Math.max(w('autumn'),.6*w('halloween')),petals:Math.max(w('easter'),.8*w('spring'))*(1-.8*w('patrick')),clovers:w('patrick'),hearts:w('valentine'),
  bats:w('halloween'),iron:w('halloween'),gloom:Math.max(w('halloween'),.25*w('autumn')),sparks:Math.max(w('newyear'),felt.burst||0),
  lit:most,lamps:lamps.map(v=>v/sum)}
}
// What a piece that was dealt becomes while a feast lasts, or null. Its own
// number decides, so the same ones turn first and turn back last. Some are
// fluff, a few small living things and now and then a bath bomb, all year.
function guise(look,felt){
 const chance=(look*.7548777+.11)%1;
 for(const f of feasts.filter(f=>f.pieces?.length&&felt[f.id]).sort((a,b)=>felt[b.id]-felt[a.id])){
  let from=0;
  for(const [name,share] of f.pieces){
   if(chance>=from&&chance<from+share*felt[f.id])return name;
   from+=share
  }
 }
 // Smaller days bring a few things as well, at most one in five between them.
 const brought=Object.keys(felt).flatMap(id=>felt[id]?(occasionBy.get(id)?.kinds??[]).map(([name,share])=>[name,share*felt[id]]):[]),all=brought.reduce((sum,[,s])=>sum+s,0);
 let at=(look*.2451223+.37)%1*Math.max(1,all/.2);
 for(const [name,share] of brought)if((at-=share)<0)return name;
 return chance>.93?'Specimen':chance>.83?'Fluff':chance>.818?'Bath bomb':null
}
// The hat a slime puts on by itself: about four in seven do, at the height.
function festiveHat(look,felt){
 const chance=(look*.6180340+.23)%1;
 for(const f of feasts.filter(f=>f.hats?.length&&felt[f.id]).sort((a,b)=>felt[b.id]-felt[a.id]))
  if(chance<.6*felt[f.id])return f.hats[look%f.hats.length];
 return 0
}
