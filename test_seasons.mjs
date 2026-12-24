// The almanac over whole years: every feast at its height on its day, quiet
// between them, and no day that jumps.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=name=>readFileSync(new URL('./'+name,import.meta.url),'utf8');
const {feasts,almanac,scenery,guise,easterOf,easterFrom,countryOf,upcoming,until}=new Function(read('seasons.js')+read('calendar.js')+'\nreturn {feasts,almanac,scenery,guise,easterOf,easterFrom,countryOf,upcoming,until}')();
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
for(const [name,share] of [['Specimen',.07],['Fluff',.1]])assert(Math.abs(quiet.filter(v=>v===name).length/997-share)<.02);
assert(quiet.every(v=>v==='Specimen'||v==='Fluff'));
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
console.log('Seasons passed');
