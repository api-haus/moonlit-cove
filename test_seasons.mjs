// The almanac over whole years: every feast at its height on its day, quiet
// between them, and no day that jumps.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=name=>readFileSync(new URL('./'+name,import.meta.url),'utf8');
const {occasions,occasionDay,occasionsOn,orthodoxOf,nextDay,feasts,almanac,scenery,guise,easterOf,easterFrom,countryOf,upcoming,until,dealtLayers,firstEmblem,slimeKind,fluffKind}=new Function(['seasons','tides','bead-art','merging','stencils','characters','occasions','calendar'].map(name=>read(name+'.js')).join('\n')+'\nreturn {occasions,occasionDay,occasionsOn,orthodoxOf,nextDay,feasts,almanac,scenery,guise,easterOf,easterFrom,countryOf,upcoming,until,dealtLayers,firstEmblem,slimeKind,fluffKind}')();
const on=(y,m,d)=>almanac(new Date(y,m-1,d,12));
for(const [y,m,d] of [[2024,3,31],[2025,4,20],[2026,4,5],[2027,3,28],[2030,4,21]])assert.equal(easterOf(y),Date.UTC(y,m-1,d));
for(const [id,m,d] of [['christmas',12,24],['christmas',1,1],['newyear',12,31],['valentine',2,14],['patrick',3,17],['halloween',10,31],['winter',1,15],['autumn',10,20]])
 for(const y of [2025,2026,2027])assert(on(y,m,d)[id]>.95,`${id} ${y}-${m}-${d} ${on(y,m,d)[id]}`);
assert(on(2026,4,5).easter===1);
assert(Object.values(on(2026,6,5)).every(v=>v===0));
for(const [m,d] of [[11,30],[1,21]])assert(on(2026,m,d).christmas<.02);
let before=on(2025,1,1);
for(let k=1;k<1500;k++){
 const now=almanac(new Date(2025,0,1+k,12));
 for(const {id} of feasts){assert(now[id]>=0&&now[id]<=1);assert(Math.abs(now[id]-before[id])<.6,id)}
 before=now
}
const eve=almanac(new Date(),'halloween'),plain=almanac(new Date(),'none');
assert(eve.halloween===1&&eve.autumn===1&&eve.christmas===0&&scenery(eve).iron===1);
assert(Object.values(plain).every(v=>v===0)&&scenery(plain).lit===0&&scenery(plain).lamps.every(v=>v===0));
const count=name=>Array.from({length:997},(_,i)=>guise(i,eve)).filter(v=>v===name).length/997;
assert(Math.abs(count('Pumpkin')-.18)<.02&&Math.abs(count('Tombstone')-.07)<.02);
const quiet=Array.from({length:997},(_,i)=>guise(i,plain)).filter(Boolean);
for(const [name,share] of [['Specimen',.07],['Fluff',.1],['Bath bomb',.012]])assert(Math.abs(quiet.filter(v=>v===name).length/997-share)<.2*share+.002);
assert(quiet.every(v=>['Specimen','Fluff','Bath bomb'].includes(v)));
// No creature is dealt a sticker over its face.
for(const kind of [slimeKind,fluffKind])for(let look=0;look<997;look++)for(const l of dealtLayers({look,kind,day:20812}))
 assert(l.stencil<firstEmblem?!l.stuck:l.spread||l.up>=.55&&l.size<=.3,JSON.stringify([look,kind,l]));
// Smaller days, on the dates that the world keeps them.
const dayOn=(name,y)=>new Date(occasionDay(occasions.find(o=>o.name.includes(name)),y)*864e5).toISOString().slice(0,10);
for(const [name,day] of [['International Transgender Day of Visibility','2027-03-31'],['Vyshyvanka','2027-05-20'],['Lunar New Year','2027-02-06'],['Spirit Day','2027-10-21'],['Pancake','2027-02-09'],['Ace Week','2027-10-24'],['Wear It Purple','2027-08-27']])assert.equal(dayOn(name,+day.slice(0,4)),day,name);
for(const [y,day] of [[2026,'2026-04-12'],[2027,'2027-05-02'],[2030,'2030-04-28']])assert.equal(new Date(orthodoxOf(y)*864e5).toISOString().slice(0,10),day);
for(let day=20813;day<20813+1500;day++){
 const list=occasionsOn(day),hush=Math.max(0,...list.filter(([o])=>o.mood==='q').map(([,s])=>s));
 for(const [o,s] of list){assert(s>0&&s<=1);assert(o.mood!=='b'||s<=1-Math.min(.85,1.6*hush)+1e-9,o.name)}
 for(const [o,s] of occasionsOn(day+1)){const last=list.find(([p])=>p===o)?.[1]??0;assert(Math.abs(s-last)<.75,`${o.name} jumps on ${day}`)}
}
assert(occasionsOn(20812).length===0);
// The calendar: what comes next, by the clock and the country of whoever looks.
const map=JSON.parse(read('days/zones.json')),days=JSON.parse(read('days/UA.json'));
for(const [zone,language,code] of [['Europe/Kiev','en-US','UA'],['Europe/Kyiv','ru','UA'],['Asia/Saigon','en','VN'],['Asia/Calcutta','en-US',null],['America/New_York','de','US'],['UTC','de-AT','AT'],['UTC','uk','UA']])assert.equal(countryOf(zone,language,map),code,zone+language);
const eve2=new Date(2026,11,24,21,30),ahead=upcoming(eve2,days);
assert.equal(ahead[0].name,'Christmas');assert.equal(ahead[0].off,'Christmas Day');assert.equal(until(ahead[0].at-eve2),'2 h 30 min');
assert(ahead.every((e,i)=>!i||e.at>ahead[i-1].at));assert(ahead.some(e=>e.off==='Independence Day'));
assert.deepEqual([until(5e3),until(65e3),until(3*864e5+36e5),until(40*864e5)],['5 s','1 min 05 s','3 d 1 h','40 days']);
// The older Easter, where the country keeps it.
easterFrom(days);
assert.equal(on(2027,5,2).easter,1);assert(on(2027,3,28).easter<.2);
assert.equal(+upcoming(new Date(2027,3,1),days).find(e=>e.id==='easter').at,+new Date(2027,4,2));
for(const code of map.countries)for(const rows of Object.values(JSON.parse(read(`days/${code}.json`))))assert(rows.length&&rows.every(([d,own])=>/^\d\d-\d\d$/.test(d)&&own),code);
// Themes come and go over the days. A flag is never rare, and nothing takes over.
const dealt=new Function(['seasons','tides','bead-art','merging','stencils','characters','occasions','toybox'].map(name=>read(name+'.js')).join('\n')+'\nreturn {plainPiece,schemeOf,flagNames,schemeNames,layersOf,stencils,personOf,tombKind,today}')();
const flagged=[];
for(let day=Math.max(dealt.today,20813),end=day+120;day<end;day+=6){
 const seen={};let flags=0,all=0,motifs=0;
 for(let look=0;look<997;look++)for(const kind of [0,3,6,9,11,20]){
  const piece={...dealt.plainPiece,look,kind,day},scheme=dealt.schemeOf(piece);
  all++;flags+=dealt.flagNames.includes(dealt.schemeNames[scheme]);
  for(const {stencil} of dealt.layersOf(piece))if(stencil){seen[stencil]=(seen[stencil]??0)+1;motifs++}
 }
 flagged.push(flags/all);
 assert(flags/all>=.1&&flags/all<.53,`flags on day ${day}: ${flags/all}`);
 assert(Object.keys(seen).length>dealt.stencils.length-5&&Math.max(...Object.values(seen))<.2*motifs,`motifs on day ${day}`)
}
assert(Math.max(...flagged)>1.5*Math.min(...flagged));
// On its day a flag leads, and the others stay about.
{
 const day=occasionDay(occasions.find(o=>o.name.includes('Transgender Day of Visibility')),2027),worn={};
 for(let look=0;look<997;look++)for(const kind of [0,3,6,9]){const at=dealt.schemeOf({...dealt.plainPiece,look,kind,day});if(at>=0)worn[dealt.schemeNames[at]]=(worn[dealt.schemeNames[at]]??0)+1}
 const all=Object.values(worn).reduce((a,b)=>a+b),top=Object.entries(worn).sort((a,b)=>b[1]-a[1]);
 console.log('31 March 2027:',(all/3988).toFixed(2),top.slice(0,4).join(' '),Object.keys(worn).length);
 assert(top[0][0]==='Transgender flag'&&top[0][1]<.4*all&&Object.keys(worn).length>20)
}
assert(dealt.schemeOf({...dealt.plainPiece,kind:dealt.tombKind,look:3})===-1&&!dealt.layersOf({...dealt.plainPiece,kind:dealt.tombKind}).length);
// Water between frames of uneven length must not break into waves one cell long.
const pool=new Function(read('flip.js')+'\nreturn createBowlFlow')()([1.6,1.18],112),lie=new Float32Array(50),was=new Float32Array(50);
for(let s=0;s<1400;s++){
 const dt=[1/60,1/40,.09,1/60][s*7%4],t=s*.03;
 for(let i=0;i<10;i++)lie.set([1.3*Math.sin(i*2.4)*(i+1)/10+.05*Math.sin(t+i),Math.cos(i*2.4)*(i+1)/10,.14,0,.3],5*i);
 if(!s)was.set(lie);
 pool.step(lie,was,dt,1)
}
let ragged=0,cells=0;
for(let j=2;j<pool.h-2;j++)for(let i=2;i<pool.w-2;i++,cells++){
 const at=k=>pool.pixels[4*k+2],k=j*pool.w+i;
 ragged+=(at(k)-.25*(at(k-1)+at(k+1)+at(k-pool.w)+at(k+pool.w)))**2
}
assert(Math.sqrt(ragged/cells)<.004,`waves one cell long: ${Math.sqrt(ragged/cells)}`);
console.log('Seasons passed');
